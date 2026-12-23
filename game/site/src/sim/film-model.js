import {
  FILM_SLOTS, FILM_DURATION, FILM_FRAMES, FRAME_RATE, VOICE_CUES, MODES,
} from '../content/world.js';
import { endingSummary, chooseFilmSubtitle, voice } from './story.js';
import { sceneThreadId } from './story.js';

const controlChars = /[\u0000-\u001f\u007f-\u009f]/g;
const htmlChars = /[&<>"']/g;

export function sanitizeCredit(name, maxGraphemes = 32) {
  const clean = String(name || '').replace(controlChars, '').replace(/\s+/g, ' ').trim();
  const chars = [...clean];
  return chars.slice(0, maxGraphemes).join('');
}

export function escapePublicText(text) {
  return String(text || '').replace(htmlChars, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

function hasLedger(state, type, data = null) {
  return state.film.ledger.some((event) => event.type === type && (!data || Object.entries(data).every(([k, v]) => event[k] === v)));
}

function recordFor(state, sceneId) {
  const thread = sceneThreadId(sceneId);
  return state.story[thread]?.scenes?.[sceneId] || null;
}

export function recordVoiceEvent(state, cueId, take = {}) {
  const cue = VOICE_CUES[cueId];
  if (!cue) throw new Error(`Unknown voice cue ${cueId}`);
  const takes = state.film.takes[cueId] || {};
  const chosen = { ...(takes.take || {}), ...take };
  // A take only becomes film-eligible if its evidence passes the shared gate.
  const permitted = voice({
    cue: cueId,
    event: cue.event,
    actor: chosen.speaker || cue.speaker,
    present: Boolean(chosen.present),
    inCut: Boolean(chosen.inCut ?? true),
    decoded: Boolean(chosen.decoded),
    frames: chosen.frames || 0,
    approved: Boolean(chosen.approved),
    muted: Boolean(chosen.muted),
  });
  state.film.takes[cueId] = {
    take: { ...chosen, speaker: chosen.speaker || cue.speaker, maxFrames: cue.maxFrames, permitted },
    cueId,
  };
  if (permitted) state.clues.voiceEvents[cue.event] = {
    cueId, day: state.calendar.day, minute: state.calendar.minute, actor: cue.speaker,
  };
  return { ok: permitted, cueId };
}

export function evidenceFor(state, slot) {
  const e = state.engine;
  const p = state.plant;
  const s = state.station;
  switch (slot.act) {
    case 'first-salute':
      return {
        gesture: s.firstGesture || 'observe',
        line: s.firstGesture === 'raise'
          ? 'The red flag lifts against the empty third.'
          : s.firstGesture === 'decline'
            ? 'Only wind worries the loose end.'
            : 'A hand hovers beside the pole. Nothing moves across the cutting.',
      };
    case 'first-water':
      return {
        cause: p.firstCause || 'gutter',
        line: p.firstCause === 'cup'
          ? 'Purl pours from the cracked cup; six little leaves open.'
          : 'Water arrives through the cleared gutter; the first six leaves open.',
      };
    case 'pipe-weight':
      return {
        helper: state.station.kettlePiped ? 'ilex' : 'groove',
        line: state.station.kettlePiped ? 'A second hand takes the far end of the pipe.' : 'The pipe settles into the groove Purl fitted.',
      };
    case 'bell-room':
      return { method: state.mantle.fenChoice || 'arcade', line: 'Three impacts in glass travel through submerged pipe.' };
    case 'fen-stone':
      return {
        pebble: state.clues.pebbleAction || 'left',
        line: state.clues.pebbleAction === 'exchange'
          ? 'Two black stones meet; their ripples make one seam.'
          : 'One dark stone waits on the wet ledge.',
      };
    case 'home-accrues':
      return {
        phase: state.home.phase,
        services: state.home.servicesActive.length,
        line: state.home.servicesActive.length
          ? 'Warm windows spread from the old bench to new dwellings.'
          : 'One lamp strengthens. A bowl is set where a chair may later sit.',
      };
    case 'herd-prints':
      return { matched: state.migration.provisionalPlan !== null, line: 'Footprints in moss enlarge into the shadow of a walking hill.' };
    case 'migration-work':
      return { plan: state.migration.plan || 'standBack', line: migrationWorkLine(state.migration.plan) };
    case 'procession':
      return { outcome: state.migration.outcome || 'missed', line: processionLine(state.migration.outcome) };
    case 'flower-tests':
      return { tests: state.orchard.fieldTests || [], line: state.orchard.fieldTests.includes('moth') ? 'The moth reaches short of the throat and leaves safely. Brush and slide agree.' : 'The brush leaves dust without fruit. A matching slide mark closes the case.' };
    case 'drawers':
      return {
        sedge: state.orchard.sedgePresent,
        line: state.orchard.sedgePresent ? 'A drawer. Its twin. Hundreds more, every label sterile and identical.' : 'The last drawer closes with a carefully slowed hand.',
      };
    case 'last-bell':
      return { disposition: state.orchard.disposition || 'tend', line: lastBellLine(state.orchard.disposition) };
    case 'invariant-bird':
      return { clue: state.clues.drawings.includes('negative') ? 'negative' : 'rubbing', line: 'A brown bird lands beside the paper cup. Its toes reveal the transparent glass.' };
    case 'invariant-laugh':
      return { line: 'A two-note laugh sounds behind the door. The bird tilts its head.' };
    case 'two-contact':
      return { method: state.stationBench.attempts[0]?.mode || 'cord', line: 'The near contact catches. An echo returns too soon, then correctly late.' };
    case 'far-shape':
      return { responder: e.witness || 'none', line: e.witness === 'oru' ? 'The grass in the foreground practices a remembered interval.' : 'A chair turns slightly at the far gallery.' };
    case 'water-model':
      return { policy: e.waterPolicy || 'sky', line: waterPolicyLine(e.waterPolicy) };
    case 'levers':
      return { policy: e.waterPolicy || 'sky', line: e.waterPolicy === 'sky' ? 'A counterweight turns both far levers together; air leaves every pipe.' : e.waterPolicy === 'stairs' ? 'A fixed wheel holds still while water finds the passive bypass.' : 'The channels bend with the rain while the platform stays still.' };
    case 'wide-route':
      return { gesture: e.finalAction || 'rest', line: 'The old bench is surrounded by rooms now. The red latch still waits for inspection.' };
    case 'last-gesture':
      return { action: e.finalAction || 'rest', line: finalGestureLine(e.finalAction) };
    case 'reply':
      return { reply: e.finalReply || 'none', line: replyLine(e.finalReply) };
    case 'latch':
      return { released: e.finalReleased, line: e.finalReleased ? 'The latch gives one quiet click.' : 'No latch answers. The evening belongs to Purl.' };
    case 'home':
      return { cause: p.firstCause || 'gutter', line: p.firstCause === 'cup' ? 'Beside the gutter, the first six-handed plant still turns toward the house.' : 'The first plant still drinks from the water Purl cleared.' };
    case 'coda':
      return { coda: codaKind(state), line: codaLine(codaKind(state)) };
    default:
      return { line: slot.title };
  }
}

function migrationWorkLine(plan) {
  if (plan === 'raised') return 'A counterweight lifts the service girder clear of a future path.';
  if (plan === 'seasonal') return 'A tested gate waits for the clear interval between tides.';
  if (plan === 'ferry') return 'Reeds are woven into a hand ferry while the rails begin to rust.';
  if (plan === 'standBack') return 'The lever remains untouched. The path will choose itself.';
  return 'The model and real winch show the cost before the commitment.';
}

function processionLine(outcome) {
  if (outcome === 'survived') return 'Small feet test the new span, then families pass like a softened train.';
  if (outcome === 'lateRescue') return 'The heard moves inland; one late juvenile turns toward Purl’s boot and follows.';
  if (outcome === 'lostNest') return 'Empty impressions fade in the mud above a quiet nest.';
  return 'A mirror of water shows the herd already walking beyond the trestles.';
}

function lastBellLine(disposition) {
  if (disposition === 'press') return 'The white bloom is laid flat into paper while its room stays audible.';
  if (disposition === 'plantElsewhere') return 'A new seed enters the open square. The empty stand keeps its exact outline.';
  return 'Purl waters the living clone. A neighbor’s watering can finishes the left side.';
}

function waterPolicyLine(policy) {
  if (policy === 'stairs') return 'A band of water climbs the old municipal stairs and keeps them.';
  if (policy === 'rain') return 'The reservoir moves with the front; a map hangs by its smell.';
  return 'A high basin lightens the valley below and lets the low pools clear.';
}

function finalGestureLine(action) {
  if (action === 'rest') return 'Purl sets both hands on the bench and lets the moment arrive.';
  if (action === 'pass') return 'The pole passes into another pair of hands; there is only one flag.';
  return 'The stitched cloth rises into the empty air.';
}

function replyLine(reply) {
  if (reply === 'oru') return 'A far silhouette waves backward, pauses, then turns the gesture right.';
  if (reply === 'graduate') return 'A trained inspector lifts the object they carried.';
  return 'Nothing answers. A chair scrapes nearby and a lamp warms the rain.';
}

export function codaKind(state) {
  if (state.engine.finalReply !== 'none') return 'answered';
  if (['rest', 'pass'].includes(state.engine.finalAction) && state.home.inhabited >= 2) return 'company';
  return 'plant';
}

function codaLine(kind) {
  if (kind === 'answered') return 'At dawn, the far chair holds a trace of the answer.';
  if (kind === 'company') return 'Purl sleeps while the station clock reaches 6:12.';
  return 'Rain gathers in the first plant’s open leaves, then slips to a smaller leaf below.';
}

export function buildFilmEdit(state) {
  const summary = endingSummary(state);
  const credit = state.film.credit.mode === 'named'
    ? `An expedition by ${sanitizeCredit(state.film.credit.text)}`
    : 'An anonymous expedition.';
  const slots = FILM_SLOTS.map((slot) => {
    const evidence = evidenceFor(state, slot);
    return {
      ...slot,
      startFrame: slot.start * FRAME_RATE,
      endFrame: slot.end * FRAME_RATE,
      frames: (slot.end - slot.start) * FRAME_RATE,
      evidence,
      caption: evidence.line || slot.title,
      speaker: null,
      line: null,
      clean: true,
    };
  });
  const voiceCues = [];
  for (const cue of Object.values(VOICE_CUES)) {
    const take = state.film.takes[cue.id]?.take;
    if (!take) continue;
    const eventRecorded = Boolean(state.clues.voiceEvents[cue.event]);
    const ok = voice({
      cue: cue.id,
      event: cue.event,
      actor: take.speaker,
      present: Boolean(take.present) && eventRecorded,
      inCut: Boolean(take.inCut),
      decoded: Boolean(take.decoded),
      frames: take.frames,
      approved: Boolean(take.approved),
      muted: Boolean(take.muted),
    });
    if (!ok) continue;
    voiceCues.push({
      cueId: cue.id, speaker: cue.speaker, line: cue.line,
      startFrame: cue.frames[0], endFrame: cue.frames[1], frames: cue.frames[1] - cue.frames[0],
      takeId: take.takeId || `local-${cue.id}`,
    });
    const covering = slots.find((slot) => cue.start >= slot.start && cue.end <= slot.end);
    if (covering) {
      covering.speaker = cue.speaker;
      covering.line = cue.line;
    }
  }
  const subtitle = chooseFilmSubtitle(state);
  const factKey = {
    firstCause: state.plant.firstCause,
    gesture: state.station.firstGesture,
    fen: state.mantle.fenChoice,
    petal: state.flagRepaired,
    migration: state.migration.plan,
    outcome: state.migration.outcome,
    bulb: state.orchard.disposition,
    pattern: state.clues.oruLearned,
    witness: state.engine.witness,
    service: state.engine.service,
    policy: state.engine.waterPolicy,
    action: state.engine.finalAction,
    reply: state.engine.finalReply,
    latch: state.engine.finalReleased,
    creditMode: state.film.credit.mode,
    creditText: state.film.credit.text,
    creditRevision: state.film.credit.revision,
    version: state.gameVersion,
  };
  const id = `edit-${hashString(JSON.stringify(factKey))}`;
  const keywords = ['#AnimatedShortFilm', '#ScienceFiction', '#IndieGames'];
  const titleCore = choosePublicTitle(state, subtitle);
  const description = publicDescription(state, subtitle, keywords);
  return {
    id,
    version: 1,
    duration: FILM_DURATION,
    fps: FRAME_RATE,
    frames: FILM_FRAMES,
    audioSampleRate: 48000,
    audioFrames: FILM_DURATION * 48000,
    slots,
    voiceCues,
    credit,
    subtitle,
    summary,
    captions: buildVtt(slots, voiceCues),
    metadata: {
      title: titleCore,
      description,
      hashtags: keywords.concat('#TheRainStopsHere'),
      credit,
      subtitle,
      anonymous: state.film.credit.mode !== 'named',
      publicAlias: `expedition-${hashString(`${state.seed}:${state.runId}`).slice(0, 8)}`,
    },
    publicFrameCount: FILM_FRAMES,
    generatedFrom: {
      ledgerEvents: state.film.ledger.length,
      generation: state.generation,
      schema: state.schema,
      mode: state.mode,
    },
  };
}

export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function choosePublicTitle(state, subtitle) {
  if (state.engine.finalReply === 'oru') return 'A Light Across the Water | The Rain Stops Here — Animated Short Film';
  if (state.orchard.disposition && state.engine.finalCommitted) return 'Who Waters the Last Flower? | The Rain Stops Here';
  return `${subtitle} | The Rain Stops Here — Animated Short Film`;
}

export function publicDescription(state, subtitle = chooseFilmSubtitle(state), tags = []) {
  const opening = state.engine.finalReply === 'oru'
    ? 'Every evening a little stationkeeper raises a red flag over an empty railway. One wet afternoon, a light on the far bank starts getting the timing wrong.'
    : state.orchard.disposition
      ? 'A gardener finds an entire library organized by the shape of a mouth. In the last drawer is a flower nobody remembers how to feed.'
      : 'A small keeper raises a flag for a train that has not arrived. Across the valley, a strange garden keeps answering.';
  const middle = `A miniature animated film made from one journey through The Rain Stops Here, an original farming and exploration game. This cut is titled “${subtitle},” and its imagery, choices and silence come from a particular playthrough.`;
  const orderedTags = [];
  const seen = new Set();
  for (const tag of [...(tags || []), '#AnimatedShortFilm', '#ScienceFiction', '#IndieGames', '#TheRainStopsHere']) {
    if (!tag || typeof tag !== 'string') continue;
    const normalized = tag.replace(/\s+/g, '');
    if (normalized === '#TheRainStopsHere') continue;
    if (seen.has(normalized.toLowerCase())) continue;
    seen.add(normalized.toLowerCase());
    orderedTags.push(normalized);
  }
  const tagLine = [...orderedTags.slice(0, 3), '#TheRainStopsHere'].join(' ');
  return `${opening}\n\n${middle}\n\n${tagLine}`;
}

export function buildVtt(slots, voiceCues = []) {
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = (sec) => {
    const whole = Math.floor(sec);
    const ms = Math.round((sec - whole) * 1000);
    return `${pad(Math.floor(whole / 3600))}:${pad(Math.floor(whole / 60) % 60)}:${pad(whole % 60)}.${String(ms).padStart(3, '0')}`;
  };
  const lines = ['WEBVTT', ''];
  for (const slot of slots) {
    if (slot.clean && slot.start >= 25 && slot.start < 28) continue;
    if (!slot.caption) continue;
    lines.push(`${slot.id}`);
    lines.push(`${stamp(slot.start)} --> ${stamp(slot.end)}`);
    lines.push(slot.caption);
    lines.push('');
  }
  for (const cue of voiceCues) {
    lines.push(`${cue.cueId}-voice`);
    lines.push(`${stamp(cue.startFrame / FRAME_RATE)} --> ${stamp(cue.endFrame / FRAME_RATE)}`);
    lines.push(`${cue.speaker}: ${cue.line}`);
    lines.push('');
  }
  return lines.join('\n');
}

export function buildSrt(vtt) {
  const body = String(vtt || '').replace(/^WEBVTT\s*/, '');
  const blocks = body.split(/\n\s*\n/).filter((b) => b.includes('-->'));
  return blocks.map((block, i) => {
    const lines = block.trim().split('\n');
    const timeIndex = lines.findIndex((l) => l.includes('-->'));
    const time = lines[timeIndex].replace(/\./g, ',');
    return `${i + 1}\n${time}\n${lines.slice(timeIndex + 1).join('\n')}`;
  }).join('\n\n') + '\n';
}

export function validateEdit(edit) {
  const errors = [];
  if (edit.fps !== FRAME_RATE) errors.push('Reference cut must be 24 fps.');
  if (edit.duration !== FILM_DURATION) errors.push('Reference duration changed.');
  if (edit.frames !== FILM_FRAMES) errors.push('Reference frame count changed.');
  if (edit.slots.length !== 36) errors.push('Reference cut must have 36 slots.');
  let cursor = 0;
  for (const slot of edit.slots) {
    if (slot.startFrame !== cursor) errors.push(`Frame gap or overlap at ${slot.id}.`);
    if (slot.endFrame <= slot.startFrame) errors.push(`Empty or reversed slot ${slot.id}.`);
    cursor = slot.endFrame;
  }
  if (cursor !== FILM_FRAMES) errors.push('Final frame does not close the master.');
  if (new Set(edit.voiceCues.map((c) => c.cueId)).size !== edit.voiceCues.length) errors.push('Duplicate voice cue.');
  for (const cue of edit.voiceCues) {
    const ref = VOICE_CUES[cue.cueId];
    if (!ref) errors.push(`Unknown voice cue ${cue.cueId}.`);
    else if (cue.startFrame !== ref.frames[0] || cue.endFrame !== ref.frames[1]) errors.push(`Voice ${cue.cueId} moved off its slot.`);
  }
  if (!edit.metadata.description.trimEnd().endsWith('#TheRainStopsHere')) errors.push('Description must end with the game tag.');
  if ([...edit.metadata.title].length > 100) errors.push('Public title exceeds 100 characters.');
  if (!edit.credit || /[\u0000-\u001f\u007f]/.test(edit.credit)) errors.push('Credit contains control characters.');
  return { ok: errors.length === 0, errors };
}

export function buildPortableRecipe(state) {
  const edit = buildFilmEdit(state);
  const validation = validateEdit(edit);
  if (!validation.ok) throw new Error(validation.errors.join(' '));
  return {
    kind: 'rain-film-recipe',
    editId: edit.id,
    version: 1,
    generatedAt: new Date().toISOString(),
    capability: 'portable-browser-or-local-render',
    duration: edit.duration,
    fps: edit.fps,
    frames: edit.frames,
    audio: { sampleRate: 48000, channels: 2, totalSampleFrames: 16800000 },
    referenceEdl: edit,
    score: {
      kind: 'procedural',
      publicSeed: hashString(`score:${state.seed}:${state.runId}`).slice(0, 8),
      motifs: ['watch', 'house', 'herd', 'flower', 'answer'],
    },
    audioTakes: edit.voiceCues.map((cue) => ({
      cueId: cue.cueId, takeId: cue.takeId, language: 'en', cleared: true, exported: true,
    })),
    requiredOwnerAudio: [],
    includesSave: false,
  };
}

export function cleanExportFolderNames(state) {
  const alias = `expedition-${hashString(`${state.seed}:${state.runId}`).slice(0, 8)}`;
  return {
    root: alias,
    film: state.mode === 'oneWay' ? 'Film.mp4' : 'Film.webm',
    thumbnail: 'Thumbnail.png',
    poster: 'Poster.png',
    title: 'Title.txt',
    description: 'Description.txt',
    credits: 'Credits.txt',
    captions: 'Captions.vtt',
    srt: 'Captions.srt',
  };
}
