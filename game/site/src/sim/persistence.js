import { MODES, GAME_VERSION } from '../content/world.js';
import { SCHEMA_VERSION, assertValidStateNumbers } from './state.js';

const DB_NAME = 'the-rain-stops-here';
const DB_VERSION = 1;
const SLOT_STORE = 'slots';
const PROFILE_STORE = 'profile';
const JOURNAL_STORE = 'recovery';

function requestPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB request failed'));
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

export function canResume(input = {}) {
  if (!input || input.status !== 'resumable') return false;
  if (!Number.isFinite(input.revision) || !Number.isFinite(input.tokenRevision)) return false;
  if (input.revision !== input.tokenRevision) return false;
  if (!input.run || !input.tokenRun || input.run !== input.tokenRun) return false;
  if (input.lease !== 'free' && input.lease !== input.owner) return false;
  if (input.invalidated) return false;
  return true;
}

export function makeHeadFromState(state, owner = 'local') {
  return {
    slotId: state.slotId,
    runId: state.runId,
    seed: state.seed,
    mode: state.mode,
    status: state.status,
    revision: state.revision,
    tokenRevision: state.status === 'resumable' ? state.revision : null,
    tokenRun: state.status === 'resumable' ? state.runId : null,
    leaseOwner: state.leaseOwner || null,
    leaseExpiresAt: state.leaseExpiresAt || 0,
    name: state.home?.name || 'Expedition',
    day: state.calendar?.day || 1,
    minute: state.calendar?.minute || 0,
    updatedAt: state.updatedAt || new Date().toISOString(),
    gameVersion: GAME_VERSION,
    schema: SCHEMA_VERSION,
    state,
  };
}

export function validateImport(payload) {
  try {
    const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
    const state = data?.state || data;
    if (!state || typeof state !== 'object') return { ok: false, reason: 'No journey record was found.' };
    if (state.schema !== SCHEMA_VERSION) return { ok: false, reason: `Unsupported save schema ${state.schema}.` };
    if (!MODES[state.mode]) return { ok: false, reason: 'Unknown ticket type.' };
    if (state.mode === 'oneWay' || state.mode === 'wild' && state.restrictions?.oneWay) {
      return { ok: false, reason: 'One-Way Ticket journeys cannot be imported or copied.' };
    }
    if (!Number.isFinite(state.seed) || !state.player || !state.calendar || !state.story) {
      return { ok: false, reason: 'The journey record is incomplete.' };
    }
    if (state.calendar.minute < 0 || state.calendar.minute >= 1440 || state.calendar.day < 1 || state.calendar.day > 100000) {
      return { ok: false, reason: 'Calendar values are outside safe bounds.' };
    }
    if (Math.abs(state.player.x) > 1e7 || Math.abs(state.player.z) > 1e7) {
      return { ok: false, reason: 'Player position is outside safe bounds.' };
    }
    const bad = assertValidStateNumbers(state);
    if (bad.length) return { ok: false, reason: `Non-finite number at ${bad[0]}.` };
    const size = new Blob([JSON.stringify(state)]).size;
    if (size > 8 * 1024 * 1024) return { ok: false, reason: 'The save exceeds the 8 MiB import limit.' };
    return { ok: true, state: structuredClone(state) };
  } catch (error) {
    return { ok: false, reason: `Malformed save: ${error.message}` };
  }
}

export function migrateState(input) {
  if (!input || !Number.isFinite(input.schema)) throw new Error('Migration needs a versioned save.');
  if (input.schema > SCHEMA_VERSION) throw new Error(`Save schema ${input.schema} is newer than this game.`);
  if (input.schema < 1) throw new Error(`No migration path from schema ${input.schema}.`);
  return input;
}

export class SaveStore {
  constructor(options = {}) {
    this.owner = options.owner || `tab-${Math.random().toString(36).slice(2)}`;
    this.db = null;
    this.memory = options.memory || null;
    this.available = false;
    this.lastError = null;
  }

  async open() {
    if (this.memory || !globalThis.indexedDB) {
      this.available = true;
      this.memory = this.memory || { slots: new Map(), profile: {}, recovery: new Map() };
      return this;
    }
    try {
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(SLOT_STORE)) db.createObjectStore(SLOT_STORE, { keyPath: 'slotId' });
          if (!db.objectStoreNames.contains(PROFILE_STORE)) db.createObjectStore(PROFILE_STORE, { keyPath: 'id' });
          if (!db.objectStoreNames.contains(JOURNAL_STORE)) db.createObjectStore(JOURNAL_STORE, { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        req.onblocked = () => reject(new Error('Database upgrade is blocked by another tab.'));
      });
      this.available = true;
    } catch (error) {
      this.lastError = error;
      this.available = false;
      this.memory = { slots: new Map(), profile: {}, recovery: new Map() };
    }
    return this;
  }

  async listSlots() {
    await this.ensure();
    if (!this.db) {
      return [...this.memory.slots.values()]
        .map(({ state, ...head }) => ({ ...head, slotId: head.slotId, state: undefined }))
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    }
    const tx = this.db.transaction(SLOT_STORE, 'readonly');
    const rows = await requestPromise(tx.objectStore(SLOT_STORE).getAll());
    return rows.map(({ state, ...head }) => head).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }

  async getSlot(slotId) {
    await this.ensure();
    if (!this.db) return this.memory.slots.get(slotId) || null;
    const tx = this.db.transaction(SLOT_STORE, 'readonly');
    return requestPromise(tx.objectStore(SLOT_STORE).get(slotId));
  }

  async create(state) {
    await this.ensure();
    const head = makeHeadFromState(state, this.owner);
    if (!this.db) {
      if (this.memory.slots.has(state.slotId)) throw new Error('A journey already uses that slot.');
      this.memory.slots.set(state.slotId, structuredClone(head));
      return head;
    }
    const tx = this.db.transaction(SLOT_STORE, 'readwrite');
    const store = tx.objectStore(SLOT_STORE);
    const existing = await requestPromise(store.get(state.slotId));
    if (existing) {
      tx.abort();
      throw new Error('A journey already uses that slot.');
    }
    store.put(head);
    await txDone(tx);
    return head;
  }

  // Atomic compare-and-swap head. Revision, owner, run ID and status are all
  // checked in the same read-write transaction as the write.
  async commit(state, options = {}) {
    await this.ensure();
    const expectedRevision = options.expectedRevision ?? state.revision;
    const owner = options.owner || this.owner;
    const now = Date.now();
    const nextState = structuredClone(state);
    nextState.revision = expectedRevision + 1;
    nextState.updatedAt = new Date().toISOString();
    nextState.leaseOwner = owner;
    nextState.leaseExpiresAt = now + 15000;
    const write = (head) => {
      if (!head) throw new Error('Journey head is missing.');
      if (head.runId !== state.runId) throw new Error('Stale run ID.');
      if (head.revision !== expectedRevision) throw new Error('Stale save revision.');
      if (head.status === 'memorial' || head.status === 'retired') {
        if (head.status === 'memorial') throw new Error('A memorial cannot resume.');
      }
      if (head.leaseOwner && head.leaseOwner !== owner && head.leaseExpiresAt > now) {
        throw new Error('Another tab currently owns this journey.');
      }
      if (state.mode === 'oneWay' && head.status === 'memorial') throw new Error('One-Way Ticket is permanently closed.');
      const next = makeHeadFromState(nextState, owner);
      next.lastCommittedRevision = head.revision;
      next.updatedAt = now;
      head.state = undefined;
      return next;
    };
    if (!this.db) {
      const old = this.memory.slots.get(state.slotId);
      const next = write(old);
      this.memory.slots.set(state.slotId, structuredClone(next));
      state.revision = nextState.revision;
      state.updatedAt = nextState.updatedAt;
      state.leaseOwner = owner;
      state.leaseExpiresAt = nextState.leaseExpiresAt;
      return next;
    }
    const tx = this.db.transaction(SLOT_STORE, 'readwrite');
    const store = tx.objectStore(SLOT_STORE);
    try {
      const old = await requestPromise(store.get(state.slotId));
      const next = write(old);
      store.put(next);
      await txDone(tx);
      state.revision = nextState.revision;
      state.updatedAt = nextState.updatedAt;
      state.leaseOwner = owner;
      state.leaseExpiresAt = nextState.leaseExpiresAt;
      return next;
    } catch (error) {
      try { tx.abort(); } catch {}
      throw error;
    }
  }

  async markResumable(state) {
    await this.ensure();
    const head = await this.getSlot(state.slotId);
    if (!head) return this.create(state);
    const tx = this.db?.transaction(SLOT_STORE, 'readwrite') || null;
    const nextState = structuredClone(state);
    nextState.status = 'resumable';
    const expected = head.revision;
    const next = makeHeadFromState(nextState, this.owner);
    next.revision = expected + 1;
    next.tokenRevision = next.revision;
    next.tokenRun = nextState.runId;
    next.leaseOwner = null;
    next.leaseExpiresAt = 0;
    next.updatedAt = new Date().toISOString();
    if (!this.db) {
      this.memory.slots.set(state.slotId, structuredClone(next));
    } else {
      const store = tx.objectStore(SLOT_STORE);
      const old = await requestPromise(store.get(state.slotId));
      if (!old || old.revision !== expected) {
        tx.abort();
        throw new Error('Stale save revision while making the journey resumable.');
      }
      store.put(next);
      await txDone(tx);
    }
    state.revision = next.revision;
    state.status = 'resumable';
    state.leaseOwner = null;
    state.updatedAt = next.updatedAt;
    return next;
  }

  async resume(slotId, owner = this.owner) {
    await this.ensure();
    const old = await this.getSlot(slotId);
    if (!old) throw new Error('Journey not found.');
    if (!canResume({
      status: old.status,
      revision: old.revision,
      tokenRevision: old.tokenRevision,
      run: old.runId,
      tokenRun: old.tokenRun,
      lease: old.leaseOwner || 'free',
      owner,
    })) throw new Error('This continuation has already been used or closed.');
    const state = structuredClone(old.state);
    state.status = 'active';
    state.revision = old.revision;
    state.runId = old.runId;
    const head = await this.commit(state, { expectedRevision: old.revision, owner });
    return head;
  }

  async markMemorial(slotId, finalState) {
    await this.ensure();
    const head = await this.getSlot(slotId);
    if (!head) throw new Error('Journey not found.');
    const nextState = structuredClone(finalState);
    nextState.status = 'memorial';
    const expected = head.revision;
    const next = makeHeadFromState(nextState, this.owner);
    next.revision = expected + 1;
    next.tokenRevision = null;
    next.tokenRun = null;
    next.leaseOwner = null;
    next.leaseExpiresAt = 0;
    next.status = 'memorial';
    next.updatedAt = new Date().toISOString();
    if (!this.db) {
      this.memory.slots.set(slotId, structuredClone(next));
    } else {
      const tx = this.db.transaction(SLOT_STORE, 'readwrite');
      const store = tx.objectStore(SLOT_STORE);
      const old = await requestPromise(store.get(slotId));
      if (!old || old.revision !== expected) {
        tx.abort();
        throw new Error('Stale revision while closing the journey.');
      }
      store.put(next);
      await txDone(tx);
    }
    finalState.status = 'memorial';
    finalState.revision = next.revision;
    return next;
  }

  async updateStateFromHead(head) {
    const updated = structuredClone(head.state);
    Object.assign(updated, {
      revision: head.revision, status: head.status, updatedAt: head.updatedAt,
      leaseOwner: head.leaseOwner, leaseExpiresAt: head.leaseExpiresAt,
    });
    return updated;
  }

  async rename(slotId, name) {
    await this.ensure();
    const head = await this.getSlot(slotId);
    if (!head) throw new Error('Journey not found.');
    const clean = String(name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 48) || 'Expedition';
    const next = { ...head, name: clean, state: { ...head.state, home: { ...head.state.home, name: clean, named: true } } };
    if (!this.db) this.memory.slots.set(slotId, structuredClone(next));
    else {
      const tx = this.db.transaction(SLOT_STORE, 'readwrite');
      tx.objectStore(SLOT_STORE).put(next);
      await txDone(tx);
    }
    return next;
  }

  async delete(slotId) {
    await this.ensure();
    if (!this.db) {
      this.memory.slots.delete(slotId);
      return true;
    }
    const tx = this.db.transaction(SLOT_STORE, 'readwrite');
    tx.objectStore(SLOT_STORE).delete(slotId);
    await txDone(tx);
    return true;
  }

  async copyOrdinary(slotId, newSlotId = `copy-${Date.now().toString(36)}`) {
    await this.ensure();
    const old = await this.getSlot(slotId);
    if (!old) throw new Error('Journey not found.');
    if (old.mode === 'oneWay' || old.state.mode === 'oneWay') throw new Error('A One-Way journey cannot be copied.');
    if (await this.getSlot(newSlotId)) throw new Error('That copy slot already exists.');
    const state = structuredClone(old.state);
    state.slotId = newSlotId;
    state.runId = `copy-${Math.random().toString(36).slice(2)}`;
    state.revision = 0;
    state.status = 'active';
    state.updatedAt = new Date().toISOString();
    const head = makeHeadFromState(state, this.owner);
    if (!this.db) this.memory.slots.set(newSlotId, structuredClone(head));
    else {
      const tx = this.db.transaction(SLOT_STORE, 'readwrite');
      tx.objectStore(SLOT_STORE).add(head);
      await txDone(tx);
    }
    return head;
  }

  async getProfile() {
    await this.ensure();
    if (!this.db) return this.memory.profile.profile || { id: 'profile', achievements: [], filmHistory: [] };
    const tx = this.db.transaction(PROFILE_STORE, 'readonly');
    return (await requestPromise(tx.objectStore(PROFILE_STORE).get('profile'))) || { id: 'profile', achievements: [], filmHistory: [] };
  }

  async saveProfile(profile) {
    await this.ensure();
    const record = { id: 'profile', ...profile };
    if (!this.db) {
      this.memory.profile.profile = structuredClone(record);
      return record;
    }
    const tx = this.db.transaction(PROFILE_STORE, 'readwrite');
    tx.objectStore(PROFILE_STORE).put(record);
    await txDone(tx);
    return record;
  }

  async saveRecoveryJournal(slotId, record) {
    await this.ensure();
    const id = `${slotId}:recovery`;
    if (!this.db) {
      this.memory.recovery.set(id, structuredClone({ id, ...record }));
      return;
    }
    const tx = this.db.transaction(JOURNAL_STORE, 'readwrite');
    tx.objectStore(JOURNAL_STORE).put({ id, slotId, ...record });
    await txDone(tx);
  }

  async clearRecoveryJournal(slotId) {
    await this.ensure();
    const id = `${slotId}:recovery`;
    if (!this.db) {
      this.memory.recovery.delete(id);
      return;
    }
    const tx = this.db.transaction(JOURNAL_STORE, 'readwrite');
    tx.objectStore(JOURNAL_STORE).delete(id);
    await txDone(tx);
  }

  async ensure() {
    if (!this.db && !this.memory) await this.open();
  }
}

export function exportState(state) {
  // Deliberately omit leases and local machine labels from the portable copy.
  const copy = structuredClone(state);
  delete copy.leaseOwner;
  delete copy.leaseExpiresAt;
  copy.revision = 0;
  copy.status = 'active';
  return JSON.stringify({ kind: 'rain-state-export', schema: SCHEMA_VERSION, gameVersion: GAME_VERSION, state: copy }, null, 2);
}
