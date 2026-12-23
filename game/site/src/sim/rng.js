/**
 * Deterministic, non-security random streams for The Rain Stops Here.
 *
 * This module deliberately uses only integer arithmetic with well-defined
 * 64-bit bit masking. It is intended for reproducible world generation,
 * simulations and tests, never for secrets, tokens or cryptography.
 */

const MASK_64 = (1n << 64n) - 1n;
const FNV_OFFSET_64 = 0xcbf29ce484222325n;
const FNV_PRIME_64 = 0x100000001b3n;
const SPLITMIX_GAMMA = 0x9e3779b97f4a7c15n;
const TWO_POW_53 = 9007199254740992;

const UTF8_ENCODER = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

function utf8Bytes(text) {
  if (UTF8_ENCODER) return UTF8_ENCODER.encode(text);
  const out = [];
  for (let i = 0; i < text.length; i += 1) {
    let code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i += 1;
      }
    }
    if (code <= 0x7f) out.push(code);
    else if (code <= 0x7ff) out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    else if (code <= 0xffff) {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return Uint8Array.from(out);
}

function avalanche64(value) {
  let z = value & MASK_64;
  z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK_64;
  z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK_64;
  return (z ^ (z >> 31n)) & MASK_64;
}

/** Floor division that behaves correctly for negative coordinates. */
export function floorDiv(value, divisor) {
  if (!Number.isFinite(value) || !Number.isFinite(divisor) || divisor === 0) {
    throw new RangeError(`floorDiv requires finite values and a non-zero divisor`);
  }
  return Math.floor(value / divisor);
}

/** Euclidean remainder, always in [0, |divisor|). */
export function mod(value, divisor) {
  const d = Math.abs(divisor);
  if (!Number.isFinite(value) || !Number.isFinite(d) || d === 0) {
    throw new RangeError(`mod requires finite values and a non-zero divisor`);
  }
  return ((value % d) + d) % d;
}

/**
 * Normalize any supported seed into an injective, platform-independent key.
 * Integral strings are treated the same as JavaScript integer numbers.
 */
export function normalizeSeed(seed) {
  if (typeof seed === 'bigint') return `i:${seed.toString(10)}`;
  if (typeof seed === 'number') {
    if (!Number.isFinite(seed)) throw new TypeError('Seed numbers must be finite');
    if (Number.isInteger(seed)) return `i:${BigInt(seed).toString(10)}`;
    return `n:${seed.toPrecision(17)}`;
  }
  if (typeof seed === 'string') {
    const text = seed.normalize('NFC').trim();
    if (/^[+-]?\d+$/.test(text)) {
      try {
        // A numeric string only becomes canonical when it is a safe integer.
        const numeric = Number(text);
        if (Number.isSafeInteger(numeric)) return `i:${BigInt(numeric).toString(10)}`;
      } catch {
        // Fall through to the string representation.
      }
    }
    return `s:${text}`;
  }
  if (seed === undefined) return 's:undefined';
  if (seed === null) return 's:null';
  if (typeof seed === 'boolean') return `s:${seed}`;
  throw new TypeError(`Unsupported seed type: ${typeof seed}`);
}

/** Stable FNV-1a 64-bit hash followed by a SplitMix64-style avalanche. */
export function hashString64(text) {
  const bytes = utf8Bytes(String(text));
  let hash = FNV_OFFSET_64;
  for (const byte of bytes) {
    hash ^= BigInt(byte);
    hash = (hash * FNV_PRIME_64) & MASK_64;
  }
  return avalanche64(hash);
}

export function uint64ToHex(value) {
  return (BigInt(value) & MASK_64).toString(16).padStart(16, '0');
}

function canonicalPart(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('Derived keys require finite numbers');
    if (Number.isInteger(value)) return String(value);
    return value.toPrecision(17);
  }
  if (typeof value === 'bigint') return value.toString(10);
  if (Array.isArray(value)) return `[${value.map(canonicalPart).join(',')}]`;
  return String(value);
}

/**
 * Derive a stable 64-bit key from version, normalized root seed, stream name,
 * coordinates and persistent IDs. Coordinate order is significant; unordered
 * sets passed in `ids` are sorted so load order cannot change the result.
 */
export function deriveKey({
  version = 1,
  seed,
  stream = '',
  coords = [],
  ids = [],
} = {}) {
  if (!stream || typeof stream !== 'string') throw new TypeError('A stream name is required');
  if (!Array.isArray(coords)) throw new TypeError('coords must be an array');
  if (!Array.isArray(ids)) throw new TypeError('ids must be an array');
  const idPart = [...ids].map(canonicalPart).sort().join('\u001d');
  const coordPart = coords.map(canonicalPart).join('\u001d');
  const canonical = [
    `v=${canonicalPart(version)}`,
    `seed=${normalizeSeed(seed)}`,
    `stream=${stream}`,
    `coords=${coordPart}`,
    `ids=${idPart}`,
  ].join('\u001f');
  return hashString64(canonical);
}

export function deriveKeyHex(options) {
  return uint64ToHex(deriveKey(options));
}

/**
 * Construct an immutable SplittableRandom-style SplitMix64 stream.
 * `seed` is mixed once before output so nearby seeds diverge immediately.
 */
export function createStream({
  version = 1,
  seed,
  stream = 'main',
  coords = [],
  ids = [],
  key,
} = {}) {
  let baseKey = key === undefined ? deriveKey({ version, seed, stream, coords, ids }) : BigInt(key);
  baseKey &= MASK_64;
  let state = avalanche64(baseKey);
  let draws = 0;
  const streamMeta = {
    version: canonicalPart(version),
    seed: seed === undefined ? undefined : normalizeSeed(seed),
    stream,
    coords: coords.map(canonicalPart),
    ids: [...ids].map(canonicalPart).sort(),
    key: uint64ToHex(baseKey),
  };

  function nextU64() {
    state = (state + SPLITMIX_GAMMA) & MASK_64;
    draws += 1;
    let z = state;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK_64;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK_64;
    return (z ^ (z >> 31n)) & MASK_64;
  }

  const api = {
    get meta() {
      return { ...streamMeta, coords: [...streamMeta.coords], ids: [...streamMeta.ids] };
    },
    get draws() {
      return draws;
    },
    get stateHex() {
      return uint64ToHex(state);
    },
    nextU64,
    nextU32() {
      return Number((nextU64() >> 32n) & 0xffffffffn);
    },
    nextInt(maxExclusive) {
      if (!Number.isSafeInteger(maxExclusive) || maxExclusive <= 0) {
        throw new RangeError('nextInt(maxExclusive) requires a positive safe integer');
      }
      // Rejection sampling removes modulo bias for small ranges.
      const bound = BigInt(maxExclusive);
      const ceiling = ((1n << 64n) / bound) * bound;
      let value;
      do value = nextU64(); while (value >= ceiling);
      return Number(value % bound);
    },
    int(min, maxExclusive) {
      if (!Number.isSafeInteger(min) || !Number.isSafeInteger(maxExclusive) || maxExclusive <= min) {
        throw new RangeError('int(min, maxExclusive) requires safe integers with min < maxExclusive');
      }
      return min + api.nextInt(maxExclusive - min);
    },
    float() {
      return Number(nextU64() >> 11n) / TWO_POW_53;
    },
    range(min, max) {
      if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) {
        throw new RangeError('range(min, max) requires finite values with min <= max');
      }
      return min + (max - min) * api.float();
    },
    bool(probability = 0.5) {
      if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
        throw new RangeError('bool(probability) requires 0 <= probability <= 1');
      }
      if (probability === 0) return false;
      if (probability === 1) return true;
      return api.float() < probability;
    },
    pick(items) {
      if (!items || typeof items.length !== 'number' || items.length === 0) return undefined;
      return items[api.nextInt(items.length)];
    },
    shuffle(items) {
      if (!items || typeof items.length !== 'number') throw new TypeError('shuffle requires an iterable indexable');
      const copy = Array.from(items);
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = api.nextInt(i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
    weighted(items, weightOf = (item) => item.weight ?? 1) {
      if (!items || items.length === 0) return undefined;
      let total = 0;
      for (const item of items) {
        const weight = Number(weightOf(item));
        if (!Number.isFinite(weight) || weight < 0) throw new RangeError('weights must be finite and >= 0');
        total += weight;
      }
      if (total <= 0) return undefined;
      let target = api.float() * total;
      for (const item of items) {
        target -= Number(weightOf(item));
        if (target < 0) return item;
      }
      return items[items.length - 1];
    },
    fork(name, { coords = [], ids = [], version } = {}) {
      return createStream({
        version: version === undefined ? streamMeta.version : version,
        // The derived parent key, not the raw state, is the stable fork anchor.
        seed: `stream:${streamMeta.key}`,
        stream: `${streamMeta.stream}/${name}`,
        coords,
        ids,
      });
    },
    clone() {
      const copy = createStream({
        version: streamMeta.version,
        seed: streamMeta.seed === undefined ? `stream:${streamMeta.key}` : streamMeta.seed,
        stream: streamMeta.stream,
        coords: streamMeta.coords,
        ids: streamMeta.ids,
        key: baseKey,
      });
      copy.restore(state, draws);
      return copy;
    },
    snapshot() {
      return {
        version: streamMeta.version,
        seed: streamMeta.seed,
        stream: streamMeta.stream,
        coords: [...streamMeta.coords],
        ids: [...streamMeta.ids],
        key: uint64ToHex(baseKey),
        state: uint64ToHex(state),
        draws,
      };
    },
    restore(nextState, nextDraws = 0) {
      const parsed = typeof nextState === 'string' ? BigInt(`0x${nextState}`) : BigInt(nextState);
      if (parsed < 0n || parsed > MASK_64) throw new RangeError('Invalid SplitMix64 state');
      if (!Number.isSafeInteger(nextDraws) || nextDraws < 0) throw new RangeError('Invalid draw count');
      state = parsed;
      draws = nextDraws;
    },
  };
  return api;
}

/** Fixed values for cross-runtime regression checks. */
export const RNG_TEST_VECTORS = Object.freeze({
  splitmix64: Object.freeze([
    '0xe220a8397b1dcdaf',
    '0x6e789e6aa1b965f4',
    '0x06c45d188009454f',
    '0xf88bb8a8724c81ec',
    '0x1b39896a51a8749b',
  ]),
});

/** Raw SplitMix64 helper used to pin the algorithm independently in tests. */
export function splitmix64Sequence(seed, count = 5) {
  let state = BigInt(seed) & MASK_64;
  const result = [];
  for (let i = 0; i < count; i += 1) {
    state = (state + SPLITMIX_GAMMA) & MASK_64;
    result.push(avalanche64(state));
  }
  return result;
}
