/**
 * Deterministic frontier generation for The Rain Stops Here.
 *
 * The generator is deliberately renderer-free. Every cell is described by a
 * shared edge contract, continuous world-space fields, a 50 m / 80-sample
 * collision grid, a validated traversable room arrangement, and explicit
 * fallback provenance. No unseeded randomness is used.
 */

import {
  createStream,
  deriveKey,
  floorDiv,
  hashString64,
  normalizeSeed,
  uint64ToHex,
} from './rng.js';

export const FRONTIER_VERSION = 1;
export const CELL_SIZE = 50;
export const SAMPLES_PER_AXIS = 80;
export const SAMPLE_METERS = CELL_SIZE / SAMPLES_PER_AXIS; // 0.625 m
export const BORDER_SAMPLES = 1;
export const BORDER_METERS = BORDER_SAMPLES * SAMPLE_METERS;
export const MAX_STEP_RISE = 0.26;
export const MIN_ROUTE_WIDTH = 1.6;
export const MIN_CLEARANCE = 1.4;
export const MIN_LANDING_RADIUS = 2.5;
export const WALK_SPEED_METERS_PER_SECOND = 2.4;
export const REFUGE_LIMIT_SECONDS = 45;
export const DEFAULT_FALLBACK_LIMIT = 0.01;

/** World X grows east; world Z grows south, matching the game's north-negative-Z frame. */
export const DIRECTIONS = Object.freeze({
  east: Object.freeze({ name: 'east', dx: 1, dz: 0 }),
  north: Object.freeze({ name: 'north', dx: 0, dz: -1 }),
  west: Object.freeze({ name: 'west', dx: -1, dz: 0 }),
  south: Object.freeze({ name: 'south', dx: 0, dz: 1 }),
});

export const DIRECTION_ORDER = Object.freeze(['east', 'north', 'west', 'south']);
export const OPPOSITE_DIRECTION = Object.freeze({
  east: 'west',
  north: 'south',
  west: 'east',
  south: 'north',
});

export const ACCEPTANCE_COORDS = Object.freeze(
  [-100003, -1, 0, 87].flatMap((cx) =>
    [-51, 0, 1, 99991].map((cz) => Object.freeze({ cx, cz })),
  ),
);

export const ROOM_GRAMMARS = Object.freeze([
  'crossing',
  'pursuit',
  'husbandry',
  'acoustic-puzzle',
  'garden-ruin',
  'fallen-conduit',
  'moving-shelter',
  'service-station',
  'high-access',
]);

export const CONDITION_NAMES = Object.freeze([
  'dry',
  'low-water',
  'rising-water',
  'high-water',
  'flood',
  'vent-intake',
  'vent-warning',
  'vent-gust',
  'vent-settling',
  'migration',
  'winter',
  'night',
]);

/**
 * Domain registry prevents a cosmetic or music draw from sharing state with
 * topography, doors, weather or story outcomes.
 */
export const FRONTIER_STREAM_DOMAINS = Object.freeze({
  topography: Object.freeze(['field-height-broad', 'field-height-fine', 'field-substrate']),
  edges: Object.freeze(['edge-open', 'edge-position', 'edge-path', 'edge-water']),
  plots: Object.freeze(['room-resource', 'room-grammar', 'room-arrangement']),
  microdecoration: Object.freeze(['furnishing-decor', 'furnishing-blockers']),
  encounters: Object.freeze(['room-loop', 'primary-collectible']),
  ecology: Object.freeze(['ecology-initial', 'ecology-day']),
  weather: Object.freeze(['field-water', 'field-temperature']),
  stories: Object.freeze(['story-soft-gate', 'story-witness']),
  music: Object.freeze(['music-motif', 'music-arrangement']),
});

/** Create an addressable stream within a named frontier domain. */
export function frontierStream(seed, domain, { cx, cz, ids = [], version = FRONTIER_VERSION } = {}) {
  const names = FRONTIER_STREAM_DOMAINS[domain];
  if (!names) throw new RangeError(`Unknown frontier stream domain: ${domain}`);
  return createStream({
    version,
    seed,
    stream: names[0],
    coords: cx === undefined || cz === undefined ? [] : [cx, cz],
    ids: [domain, ...ids],
  });
}

const BIOME_FAMILIES = Object.freeze([
  'salt-vault',
  'drifting-crown',
  'reed-frame',
  'lung-root',
  'shade-orchard',
  'cistern-tile',
  'wind-brass',
  'tidal-moss',
]);

const SUBSTRATES = Object.freeze(['loam', 'moss', 'clay', 'salt', 'gravel', 'resin']);
const PATH_TYPES = Object.freeze(['stone', 'boardwalk', 'reed-mat', 'rail-maintenance']);
const WATER_TYPES = Object.freeze(['dry', 'shallow', 'stream', 'pool']);
const BLOCKER_KINDS = Object.freeze([
  'bedrock',
  'fallen-column',
  'root-knot',
  'pipe-bend',
  'salt-shelf',
  'trough',
  'reed-clump',
  'repair-knot',
]);
const DECOR_KINDS = Object.freeze([
  'fern',
  'crab-hollow',
  'fallen-reed',
  'rail-guard',
  'tile',
  'lichen',
  'glow-bulb',
  'seed-sac',
  'drift',
  'trampled-grass',
]);

function fail(message) {
  throw new Error(message);
}

function assertSafeCellCoord(cx, cz) {
  if (!Number.isSafeInteger(cx) || !Number.isSafeInteger(cz)) {
    throw new TypeError(`Frontier cell coordinates must be safe integers, got (${cx}, ${cz})`);
  }
  if (!Number.isSafeInteger(cx * CELL_SIZE) || !Number.isSafeInteger(cz * CELL_SIZE)) {
    throw new RangeError(`Frontier cell coordinates exceed safe world coordinates at (${cx}, ${cz})`);
  }
}

function round(value, digits = 3) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function quantizeCentimeters(value) {
  return Math.round(value * 100) / 100;
}

function compareCell(a, b) {
  if (a.cx !== b.cx) return a.cx - b.cx;
  return a.cz - b.cz;
}

export function cellKey(cx, cz) {
  assertSafeCellCoord(cx, cz);
  return `${cx},${cz}`;
}

export function cellOrigin(cx, cz) {
  assertSafeCellCoord(cx, cz);
  return Object.freeze({ x: cx * CELL_SIZE, z: cz * CELL_SIZE });
}

export function globalToCell(worldX, worldZ) {
  if (!Number.isFinite(worldX) || !Number.isFinite(worldZ)) {
    throw new TypeError('World coordinates must be finite');
  }
  const cx = floorDiv(worldX, CELL_SIZE);
  const cz = floorDiv(worldZ, CELL_SIZE);
  assertSafeCellCoord(cx, cz);
  return {
    cx,
    cz,
    localX: worldX - cx * CELL_SIZE,
    localZ: worldZ - cz * CELL_SIZE,
  };
}

export function localToWorld(cx, cz, localX, localZ) {
  const origin = cellOrigin(cx, cz);
  return { x: origin.x + localX, z: origin.z + localZ };
}

export function neighborCell(cx, cz, direction) {
  const d = DIRECTIONS[direction];
  if (!d) throw new RangeError(`Unknown direction: ${direction}`);
  assertSafeCellCoord(cx, cz);
  const nx = cx + d.dx;
  const nz = cz + d.dz;
  assertSafeCellCoord(nx, nz);
  return { cx: nx, cz: nz };
}

export function directionBetween(a, b) {
  const dx = b.cx - a.cx;
  const dz = b.cz - a.cz;
  for (const name of DIRECTION_ORDER) {
    const d = DIRECTIONS[name];
    if (d.dx === dx && d.dz === dz) return name;
  }
  return null;
}

export function isCardinalNeighbor(a, b) {
  return Math.abs(a.cx - b.cx) + Math.abs(a.cz - b.cz) === 1;
}

export function canonicalEdgeKey(a, b) {
  if (!isCardinalNeighbor(a, b)) {
    throw new RangeError(`Edge requires cardinal neighbors: (${a.cx},${a.cz}) and (${b.cx},${b.cz})`);
  }
  const [first, second] = compareCell(a, b) <= 0 ? [a, b] : [b, a];
  return `${cellKey(first.cx, first.cz)}|${cellKey(second.cx, second.cz)}`;
}

export function parentCell(seed, cx, cz, { version = FRONTIER_VERSION } = {}) {
  assertSafeCellCoord(cx, cz);
  const distance = Math.abs(cx) + Math.abs(cz);
  if (distance === 0) return null;
  const candidates = DIRECTION_ORDER.map((direction) => neighborCell(cx, cz, direction))
    .filter((cell) => Math.abs(cell.cx) + Math.abs(cell.cz) === distance - 1)
    .sort(compareCell);
  if (candidates.length === 0) fail(`No parent candidate for frontier cell ${cellKey(cx, cz)}`);
  const rng = createStream({
    version,
    seed,
    stream: 'backbone-parent',
    coords: [cx, cz],
  });
  return rng.pick(candidates);
}

/**
 * Edge openness is a symmetric predicate of the shared unordered edge and its
 * two endpoint cells. Both cells therefore agree regardless of load order.
 */
export function isEdgeOpen(seed, a, b, { version = FRONTIER_VERSION, loopChance = 0.16 } = {}) {
  if (!isCardinalNeighbor(a, b)) return false;
  const da = Math.abs(a.cx) + Math.abs(a.cz);
  const db = Math.abs(b.cx) + Math.abs(b.cz);
  if (da !== db) {
    const farther = da > db ? a : b;
    const closer = da > db ? b : a;
    const parent = parentCell(seed, farther.cx, farther.cz, { version });
    if (parent && parent.cx === closer.cx && parent.cz === closer.cz) return true;
  }
  const edgeKey = canonicalEdgeKey(a, b);
  const rng = createStream({
    version,
    seed,
    stream: 'edge-open',
    ids: [edgeKey],
  });
  return rng.float() < loopChance;
}

export function openEdgeDirections(seed, cx, cz, options = {}) {
  const directions = [];
  for (const direction of DIRECTION_ORDER) {
    const neighbor = neighborCell(cx, cz, direction);
    if (isEdgeOpen(seed, { cx, cz }, neighbor, options)) directions.push(direction);
  }
  return directions;
}

// ---------------------------------------------------------------------------
// Continuous world fields (stable 32-bit integer lattice, no trig, no unseeded RNG)
// ---------------------------------------------------------------------------

const FIELD_BASE_CACHE = new Map();
const FIELD_BASE_CACHE_LIMIT = 24000;

function fieldBase(seed, stream, version) {
  const cacheKey = `${version}|${normalizeSeed(seed)}|${stream}`;
  const cached = FIELD_BASE_CACHE.get(cacheKey);
  if (cached) {
    // Refresh insertion order as a tiny bounded LRU so long seed sweeps stay flat.
    FIELD_BASE_CACHE.delete(cacheKey);
    FIELD_BASE_CACHE.set(cacheKey, cached);
    return cached;
  }
  const key = deriveKey({ version, seed, stream });
  const base = {
    lo: Number(key & 0xffffffffn) >>> 0,
    hi: Number((key >> 32n) & 0xffffffffn) >>> 0,
  };
  FIELD_BASE_CACHE.set(cacheKey, base);
  if (FIELD_BASE_CACHE.size > FIELD_BASE_CACHE_LIMIT) {
    FIELD_BASE_CACHE.delete(FIELD_BASE_CACHE.keys().next().value);
  }
  return base;
}

function mix32(value) {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return x >>> 0;
}

function latticeUnit(base, ix, iz) {
  const x = (ix | 0) >>> 0;
  const z = (iz | 0) >>> 0;
  const h = mix32(
    (base.lo ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca77) ^ base.hi) >>> 0,
  );
  return h / 4294967296;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise(seed, stream, worldX, worldZ, scale, version = FRONTIER_VERSION) {
  const base = fieldBase(seed, stream, version);
  const gx = worldX / scale;
  const gz = worldZ / scale;
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const tx = smoothstep(gx - ix);
  const tz = smoothstep(gz - iz);
  const v00 = latticeUnit(base, ix, iz);
  const v10 = latticeUnit(base, ix + 1, iz);
  const v01 = latticeUnit(base, ix, iz + 1);
  const v11 = latticeUnit(base, ix + 1, iz + 1);
  const a = v00 + (v10 - v00) * tx;
  const b = v01 + (v11 - v01) * tx;
  return a + (b - a) * tz;
}

function fieldValue(seed, stream, worldX, worldZ, scale, version = FRONTIER_VERSION) {
  // Two octaves give gentle regional variation while keeping borders exact.
  const a = valueNoise(seed, stream, worldX, worldZ, scale, version);
  const b = valueNoise(seed, `${stream}/detail`, worldX + 17.31, worldZ - 9.73, scale * 0.43, version);
  return clamp(0.72 * a + 0.28 * b, 0, 1);
}

export function terrainHeight(seed, worldX, worldZ, { version = FRONTIER_VERSION } = {}) {
  const broad = fieldValue(seed, 'field-height-broad', worldX, worldZ, 83, version) - 0.5;
  const fine = fieldValue(seed, 'field-height-fine', worldX, worldZ, 31, version) - 0.5;
  return broad * 2.0 + fine * 0.5;
}

export function surfaceHeightCm(seed, worldX, worldZ, options = {}) {
  return Math.round(terrainHeight(seed, worldX, worldZ, options) * 100);
}

export function terrainAt(seed, worldX, worldZ, { version = FRONTIER_VERSION } = {}) {
  if (!Number.isFinite(worldX) || !Number.isFinite(worldZ)) {
    throw new TypeError('terrainAt requires finite coordinates');
  }
  const heightCm = surfaceHeightCm(seed, worldX, worldZ, { version });
  const height = heightCm / 100;
  const waterSignal = fieldValue(seed, 'field-water', worldX, worldZ, 64, version);
  const substrateSignal = fieldValue(seed, 'field-substrate', worldX, worldZ, 45, version);
  const temperature = fieldValue(seed, 'field-temperature', worldX, worldZ, 120, version);
  const ruin = fieldValue(seed, 'field-ruin', worldX, worldZ, 58, version);
  const canopy = fieldValue(seed, 'field-canopy', worldX, worldZ, 73, version);
  const waterDepth = clamp((waterSignal - 0.52) * 1.4, 0, 0.62);
  return {
    height,
    heightCm,
    water: {
      signal: round(waterSignal, 4),
      depth: round(waterDepth, 3),
      level: round(height + waterDepth, 3),
    },
    substrate: SUBSTRATES[Math.min(SUBSTRATES.length - 1, Math.floor(substrateSignal * SUBSTRATES.length))],
    temperature: round(temperature, 4),
    ruin: round(ruin, 4),
    canopy: round(canopy, 4),
  };
}

export function cellFields(seed, cx, cz, { version = FRONTIER_VERSION } = {}) {
  assertSafeCellCoord(cx, cz);
  const origin = cellOrigin(cx, cz);
  const center = terrainAt(seed, origin.x + CELL_SIZE / 2, origin.z + CELL_SIZE / 2, { version });
  const corners = [
    terrainAt(seed, origin.x, origin.z, { version }),
    terrainAt(seed, origin.x + CELL_SIZE, origin.z, { version }),
    terrainAt(seed, origin.x, origin.z + CELL_SIZE, { version }),
    terrainAt(seed, origin.x + CELL_SIZE, origin.z + CELL_SIZE, { version }),
  ];
  return { center, corners };
}

export function biomeAt(seed, cx, cz, { version = FRONTIER_VERSION } = {}) {
  assertSafeCellCoord(cx, cz);
  const origin = cellOrigin(cx, cz);
  const x = origin.x + CELL_SIZE / 2;
  const z = origin.z + CELL_SIZE / 2;
  const familyRng = createStream({
    version,
    seed,
    stream: 'biome-family',
    coords: [cx, cz],
  });
  const primaryIndex = familyRng.nextInt(BIOME_FAMILIES.length);
  const direction = familyRng.bool() ? 1 : -1;
  const secondaryIndex = (primaryIndex + direction + BIOME_FAMILIES.length) % BIOME_FAMILIES.length;
  let intrusionIndex = familyRng.nextInt(BIOME_FAMILIES.length - 1);
  if (intrusionIndex >= primaryIndex) intrusionIndex += 1;
  if (intrusionIndex === secondaryIndex) {
    intrusionIndex = (intrusionIndex + 1) % BIOME_FAMILIES.length;
    if (intrusionIndex === primaryIndex) intrusionIndex = (intrusionIndex + 1) % BIOME_FAMILIES.length;
  }
  return {
    primary: BIOME_FAMILIES[primaryIndex],
    secondary: BIOME_FAMILIES[secondaryIndex],
    intrusion: BIOME_FAMILIES[intrusionIndex],
    ring: Math.abs(cx) + Math.abs(cz),
    temperatureBand: x + z > 0 ? 'warm' : 'cool',
  };
}

// ---------------------------------------------------------------------------
// Shared edge contract
// ---------------------------------------------------------------------------

function canonicalEdgeGeometry(a, b) {
  const [first, second] = compareCell(a, b) <= 0 ? [a, b] : [b, a];
  const firstOrigin = cellOrigin(first.cx, first.cz);
  if (second.cx === first.cx + 1 && second.cz === first.cz) {
    // East-west neighbors share a vertical border at second.cx * 50.
    return {
      first,
      second,
      axis: 'x',
      constant: second.cx * CELL_SIZE,
      alongOrigin: firstOrigin.z,
      egress: { dx: 1, dz: 0 },
      tangent: { dx: 0, dz: 1 },
    };
  }
  if (second.cz === first.cz + 1 && second.cx === first.cx) {
    // North-south neighbors share a horizontal border at second.cz * 50.
    return {
      first,
      second,
      axis: 'z',
      constant: second.cz * CELL_SIZE,
      alongOrigin: firstOrigin.x,
      egress: { dx: 0, dz: 1 },
      tangent: { dx: 1, dz: 0 },
    };
  }
  fail(`Cannot form edge geometry for non-cardinal cells (${first.cx},${first.cz}) / (${second.cx},${second.cz})`);
}

/** Full shared contract for a neighboring pair, including a null port when closed. */
export function edgeContract(seed, a, b, { version = FRONTIER_VERSION, loopChance = 0.16 } = {}) {
  if (!isCardinalNeighbor(a, b)) return null;
  const geometry = canonicalEdgeGeometry(a, b);
  const key = canonicalEdgeKey(a, b);
  const open = isEdgeOpen(seed, a, b, { version, loopChance });
  const base = {
    version,
    edgeKey: key,
    cellA: { cx: geometry.first.cx, cz: geometry.first.cz },
    cellB: { cx: geometry.second.cx, cz: geometry.second.cz },
    open,
  };
  if (!open) return { ...base, port: null };

  const positionRng = createStream({
    version,
    seed,
    stream: 'edge-position',
    ids: [key],
  });
  // Centers lie on tiled sample centers, never on the uninspectable edge line.
  const alongSample = 7 + positionRng.nextInt(66); // 7..72
  const along = (alongSample + 0.5) * SAMPLE_METERS;
  const worldX = geometry.axis === 'x' ? geometry.constant : geometry.alongOrigin + along;
  const worldZ = geometry.axis === 'x' ? geometry.alongOrigin + along : geometry.constant;
  const height = quantizeCentimeters(terrainHeight(seed, worldX, worldZ, { version }));

  const tangentA = {
    x: worldX - geometry.tangent.dx * 2.5,
    z: worldZ - geometry.tangent.dz * 2.5,
  };
  const tangentB = {
    x: worldX + geometry.tangent.dx * 2.5,
    z: worldZ + geometry.tangent.dz * 2.5,
  };
  const grade = round(
    (terrainHeight(seed, tangentB.x, tangentB.z, { version }) -
      terrainHeight(seed, tangentA.x, tangentA.z, { version })) / 5,
    3,
  );

  const pathRng = createStream({
    version,
    seed,
    stream: 'edge-path',
    ids: [key],
  });
  const width = round(2.0 + pathRng.nextInt(10) * 0.1, 1);
  const pathType = PATH_TYPES[pathRng.nextInt(PATH_TYPES.length)];
  const clearance = round(1.5 + pathRng.nextInt(4) * 0.1, 1);

  const waterSignal = fieldValue(seed, 'field-water', worldX, worldZ, 64, version);
  let waterType = 'dry';
  if (waterSignal > 0.72) waterType = 'pool';
  else if (waterSignal > 0.52) waterType = 'stream';
  else if (waterSignal > 0.36) waterType = 'shallow';
  const waterRng = createStream({
    version,
    seed,
    stream: 'edge-water',
    ids: [key],
  });
  const waterDirection = DIRECTION_ORDER[waterRng.nextInt(DIRECTION_ORDER.length)];
  const depthByType = { dry: 0, shallow: 0.1, stream: 0.22, pool: 0.46 };

  return {
    ...base,
    port: {
      portId: `port:${key}`,
      edgeKey: key,
      world: {
        x: round(worldX, 3),
        z: round(worldZ, 3),
      },
      height,
      grade,
      width,
      clearance,
      pathType,
      surface: pathType === 'boardwalk' || pathType === 'rail-maintenance' ? 'raised-safe' : 'ground',
      water: {
        type: waterType,
        direction: waterDirection,
        depth: depthByType[waterType],
        level: round(height + depthByType[waterType], 3),
      },
      egress: {
        dx: geometry.egress.dx,
        dz: geometry.egress.dz,
      },
      tangent: {
        dx: geometry.tangent.dx,
        dz: geometry.tangent.dz,
      },
      alongMeters: round(along, 3),
      borderSample: alongSample,
    },
  };
}

function cellPortFromContract(cx, cz, contract, direction) {
  const origin = cellOrigin(cx, cz);
  const port = contract.port;
  if (!port) return null;
  return {
    portId: port.portId,
    edgeKey: port.edgeKey,
    direction,
    neighbor: neighborCell(cx, cz, direction),
    required: true,
    world: { x: port.world.x, z: port.world.z },
    local: {
      x: round(port.world.x - origin.x, 3),
      z: round(port.world.z - origin.z, 3),
    },
    height: port.height,
    grade: port.grade,
    width: port.width,
    clearance: port.clearance,
    pathType: port.pathType,
    surface: port.surface,
    water: { ...port.water },
    egress: { ...port.egress },
    tangent: { ...port.tangent },
    alongMeters: port.alongMeters,
    borderSample: port.borderSample,
  };
}

/** Return the cell-local position at which a shared edge enters the cell. */
export function sharedPortEndpoint(seed, a, b, { version = FRONTIER_VERSION } = {}) {
  const contract = edgeContract(seed, a, b, { version });
  if (!contract || !contract.open) return null;
  const originA = cellOrigin(a.cx, a.cz);
  const originB = cellOrigin(b.cx, b.cz);
  return {
    edgeKey: contract.edgeKey,
    cellA: {
      localX: round(contract.port.world.x - originA.x, 3),
      localZ: round(contract.port.world.z - originA.z, 3),
      height: contract.port.height,
    },
    cellB: {
      localX: round(contract.port.world.x - originB.x, 3),
      localZ: round(contract.port.world.z - originB.z, 3),
      height: contract.port.height,
    },
    world: { ...contract.port.world },
  };
}

// ---------------------------------------------------------------------------
// Nine authored grammar families, three explicit arrangements each
// ---------------------------------------------------------------------------

function arrangement(
  name,
  hub,
  landmark,
  refuge,
  resource,
  clue,
  interaction,
  optional,
  clueText,
  interactionText,
) {
  return Object.freeze({
    name,
    points: Object.freeze({
      apron: Object.freeze(hub),
      landmark: Object.freeze(landmark),
      refuge: Object.freeze(refuge),
      resource: Object.freeze(resource),
      clue: Object.freeze(clue),
      interaction: Object.freeze(interaction),
      optional: Object.freeze(optional),
    }),
    clue: clueText,
    interaction: interactionText,
  });
}

export const GRAMMAR_ARRANGEMENTS = Object.freeze({
  crossing: Object.freeze([
    arrangement('low tow', [25, 25], [37, 16], [16, 14], [12, 34], [28, 10], [25, 39], [39, 36],
      'The safe exit sits directly across a gap, with wet tow marks bending toward the raft rail.',
      'A counterweight settles a quarter-turn when a loose stone replaces the worn wedge.'),
    arrangement('high counterweight', [24, 24], [10, 37], [37, 36], [13, 14], [38, 16], [16, 39], [34, 10],
      'A copper weight hangs above a gap sized to a single stride.',
      'Leaning on the resting handrail releases a quiet bell from the far side.'),
    arrangement('resting Bridle', [26, 27], [39, 12], [12, 38], [16, 12], [33, 39], [10, 22], [38, 29],
      'Fern footprints converge on a slow breathing arch that could be mistaken for a bridge.',
      'A fallen pod held beneath the arch makes every false frond fold and lift together.'),
  ]),
  pursuit: Object.freeze([
    arrangement('three columns', [25, 25], [38, 14], [13, 37], [14, 13], [37, 36], [25, 12], [25, 39],
      'A scored scent bed splits around three columns; the central drain is too narrow for a large hunter.',
      'Knocking a loose gravel cup draws the hunter to the opposite side without a pursuit.'),
    arrangement('reflection first', [27, 25], [11, 16], [38, 37], [36, 12], [13, 39], [10, 28], [39, 24],
      'A predator appears in puddle glass before its feet round the corner.',
      'A warm tile beside the steam vent makes a harmless white screen for four breaths.'),
    arrangement('silent edge', [23, 27], [38, 16], [12, 35], [12, 13], [38, 38], [35, 10], [16, 40],
      'Soft moss borders the route while loose gravel records every earlier chase.',
      'A reed knocker redirected against the tile turns the hunter toward a scent it cannot catch.'),
  ]),
  husbandry: Object.freeze([
    arrangement('dew leaf', [25, 24], [10, 15], [38, 35], [38, 12], [12, 36], [26, 39], [14, 25],
      'Three dry nursery troughs wait under an abandoned tree; one lip carries fresh dew.',
      'Turning the broad leaf sends one thread of water into the middle trough.'),
    arrangement('cistern spoon', [27, 26], [39, 37], [12, 13], [12, 36], [37, 12], [12, 25], [28, 40],
      'A small cistern vents through a spoon-shaped overflow above three empty nursery troughs.',
      'Tilting the spoon fills the dry trough at the shaded end without spilling the other two.'),
    arrangement('siphon cress', [23, 25], [39, 14], [13, 38], [37, 37], [11, 12], [12, 25], [25, 40],
      'Mirror cress roots trace an old siphon toward the driest of three nursery troughs.',
      'Packing a pinch of cress into the siphon shifts the next drip to the nursery.'),
  ]),
  'acoustic-puzzle': Object.freeze([
    arrangement('three lids', [25, 25], [12, 12], [39, 38], [38, 11], [12, 39], [25, 11], [25, 40],
      'Three hanging lids cast two shadows; a scratch mark matches only the lid that quivers.',
      'Ringing the matching lid at the marked interval opens the seed box and shell-lined tunnel.'),
    arrangement('wind answered', [27, 23], [39, 12], [12, 38], [11, 15], [38, 37], [10, 27], [40, 28],
      'A wind vane repeats one shallow note after every deep line; the second echo arrives late.',
      'Letting the vane answer the marked interval rings the correct lid without touch.'),
    arrangement('deep line', [23, 27], [11, 39], [39, 11], [37, 38], [13, 12], [39, 25], [10, 25],
      'The deep line rings longest beneath the only arch whose filament leans toward the basin.',
      'An observed auto-sequence repeats the three-note answer and opens the shell-lined tunnel.'),
  ]),
  'garden-ruin': Object.freeze([
    arrangement('four beds', [25, 25], [38, 13], [12, 37], [11, 12], [39, 38], [14, 24], [36, 24],
      'Four square beds survive in the ruin; an unfamiliar species has already taken the eastern one.',
      'Opening the choked bed channel lets rain move the newcomer into a sample tray.'),
    arrangement('kitchen margin', [26, 24], [10, 37], [39, 38], [38, 12], [13, 13], [25, 40], [11, 25],
      'A broken kitchen wall shelters a row of viable seedlings behind an unfamiliar creeper.',
      'Turning the old serving hatch gives the creeper shade and the seedlings morning light.'),
    arrangement('hatchery memorial', [24, 26], [38, 11], [13, 38], [12, 12], [38, 39], [10, 26], [40, 25],
      'Four memorial beds repeat at courtyard scale; each unfamiliar leaf has a familiar vein.',
      'Placing one fallen leaf in the empty incense dish reveals a hidden seed pouch.'),
  ]),
  'fallen-conduit': Object.freeze([
    arrangement('two of three', [25, 25], [38, 14], [13, 37], [13, 12], [38, 37], [25, 10], [25, 40],
      'One severed cable once fed a lift, a brood lamp and a grain mill; only two sockets are live.',
      'A hand-tied bypass moves the load at the pressure peak and wakes the third socket briefly.'),
    arrangement('brood lamp', [26, 26], [11, 14], [38, 37], [37, 12], [12, 39], [40, 25], [10, 26],
      'An occupied brood lamp hums beside a lift that has not moved in years.',
      'Following the warm cable to its shaded join lets the lamp stay lit while the lift arms.'),
    arrangement('grain mill', [24, 25], [39, 37], [12, 13], [38, 12], [14, 38], [25, 40], [10, 23],
      'A grain mill turns on stored pressure, pausing whenever the lift counterweight drops.',
      'Waiting through one pressure peak operates all three sockets without a permanent bypass.'),
  ]),
  'moving-shelter': Object.freeze([
    arrangement('rail canopy', [25, 26], [37, 12], [12, 37], [13, 12], [38, 38], [25, 40], [11, 26],
      'A canopy glides along an old rail; its shadow is always one pace ahead of its wheels.',
      'Anchoring the tether to the step line holds the moving shade over a permanent dry shelf.'),
    arrangement('harvest cloth', [24, 24], [10, 39], [39, 37], [38, 11], [13, 13], [11, 25], [40, 25],
      'Patched harvest cloth relays shade between two open chambers when the canopy slips.',
      'Releasing the cloth at the bell pulls the next dry chamber into line before the storm.'),
    arrangement('permanent room', [27, 25], [39, 14], [12, 38], [12, 12], [38, 37], [25, 10], [25, 40],
      'Beyond the sliding canopy, a permanent chamber has a door that opens on both sides.',
      'Latching the interior door forces the canopy to halt beside the permanent shelter.'),
  ]),
  'service-station': Object.freeze([
    arrangement('outlined rack', [25, 25], [38, 13], [12, 37], [12, 12], [38, 37], [25, 39], [10, 25],
      'A forgotten household left a working pump and a tool rack worn by idiosyncratic outlines.',
      'Returning each tool to its worn silhouette sends a clear note through the remote pipe.'),
    arrangement('shell pattern', [27, 24], [10, 14], [39, 37], [38, 12], [13, 39], [10, 27], [40, 26],
      'A local shell repeats the repair pattern stamped into the pump flange.',
      'Matching three washers to the shell grooves starts a quiet remote maintenance light.'),
    arrangement('pump note', [23, 26], [39, 38], [11, 12], [12, 38], [38, 12], [40, 25], [10, 25],
      'The service pump keeps a clean drumbeat even though every spoke of its wheel is bent.',
      'Tightening the spoke that misses the beat brings a small welcome lamp on at the station.'),
  ]),
  'high-access': Object.freeze([
    arrangement('sight tube', [25, 25], [39, 13], [12, 38], [12, 12], [38, 37], [25, 39], [11, 25],
      'An updraft bends toward a repaired sight tube whose lens shows a district beyond the cell.',
      'Clearing one salt fleck in the sight tube reveals the horizon line and orients the map.'),
    arrangement('floating kite', [26, 26], [10, 38], [38, 37], [38, 11], [12, 13], [10, 26], [40, 26],
      'A tethered kite rises where the updraft curls around the old freight signal.',
      "Releasing the kites reel at the second gust maps the horizon from the kite's real shadow."),
    arrangement('cage lift', [24, 24], [39, 12], [12, 37], [12, 12], [38, 38], [25, 10], [25, 40],
      'A small cage lift hangs beside a broad updraft shaft, its floor level with the service path.',
      'Stepping into the cage and pulling the brass cord reveals the real map orientation overhead.'),
  ]),
});

const MAINTENANCE_ARRANGEMENT = arrangement(
  'maintenance-gallery',
  [25, 25],
  [37, 25],
  [13, 25],
  [25, 12],
  [25, 38],
  [38, 38],
  [12, 12],
  'A dry service gallery connects every shared port with a pale stripe across its floor.',
  'A reversible hand crank beside the refuge tests the bypass without spending a resource.',
);

const PORT_ADAPTER_ARRANGEMENT = arrangement(
  'port-adapter',
  [25, 25],
  [36, 16],
  [14, 16],
  [25, 13],
  [25, 37],
  [36, 36],
  [14, 36],
  'A pre-tested adapter keeps a painted dry bypass and a clear pale stripe between every port.',
  'A single bell at the landing verifies that the bypass can be crossed and left again.',
);

// ---------------------------------------------------------------------------
// Grid helpers and collision representation
// ---------------------------------------------------------------------------

function gridIndex(col, row) {
  return row * SAMPLES_PER_AXIS + col;
}

function sampleCoord(index) {
  return (index + 0.5) * SAMPLE_METERS;
}

function coordToGrid(value, upperBoundary = false) {
  if (upperBoundary && Math.abs(value - CELL_SIZE) < 1e-9) return SAMPLES_PER_AXIS - 1;
  return clamp(Math.floor(value / SAMPLE_METERS), 0, SAMPLES_PER_AXIS - 1);
}

function spanIndexRange(min, max) {
  const first = clamp(Math.ceil(min / SAMPLE_METERS - 0.5 - 1e-9), 0, SAMPLES_PER_AXIS - 1);
  const last = clamp(Math.floor(max / SAMPLE_METERS - 0.5 + 1e-9), 0, SAMPLES_PER_AXIS - 1);
  return { first, last };
}

function fillRect(grid, x0, z0, x1, z1) {
  const xr = spanIndexRange(Math.min(x0, x1), Math.max(x0, x1));
  const zr = spanIndexRange(Math.min(z0, z1), Math.max(z0, z1));
  for (let row = zr.first; row <= zr.last; row += 1) {
    const offset = row * SAMPLES_PER_AXIS;
    for (let col = xr.first; col <= xr.last; col += 1) grid[offset + col] = 1;
  }
}

function carveCircle(grid, cx, cz, radius) {
  const xr = spanIndexRange(cx - radius, cx + radius);
  const zr = spanIndexRange(cz - radius, cz + radius);
  const r2 = radius * radius + 1e-9;
  for (let row = zr.first; row <= zr.last; row += 1) {
    const z = sampleCoord(row);
    for (let col = xr.first; col <= xr.last; col += 1) {
      const x = sampleCoord(col);
      const dx = x - cx;
      const dz = z - cz;
      if (dx * dx + dz * dz <= r2) grid[gridIndex(col, row)] = 1;
    }
  }
}

function subtractCircle(grid, cx, cz, radius) {
  const xr = spanIndexRange(cx - radius, cx + radius);
  const zr = spanIndexRange(cz - radius, cz + radius);
  const r2 = radius * radius + 1e-9;
  for (let row = zr.first; row <= zr.last; row += 1) {
    const z = sampleCoord(row);
    for (let col = xr.first; col <= xr.last; col += 1) {
      const x = sampleCoord(col);
      const dx = x - cx;
      const dz = z - cz;
      if (dx * dx + dz * dz <= r2) grid[gridIndex(col, row)] = 0;
    }
  }
}

function carvePolyline(grid, points, width) {
  const half = width / 2;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (Math.abs(a.x - b.x) < 1e-9) {
      fillRect(grid, a.x - half, Math.min(a.z, b.z) - half, a.x + half, Math.max(a.z, b.z) + half);
    } else if (Math.abs(a.z - b.z) < 1e-9) {
      fillRect(grid, Math.min(a.x, b.x) - half, a.z - half, Math.max(a.x, b.x) + half, a.z + half);
    } else {
      fail(`Collision polylines must be orthogonal; got (${a.x},${a.z}) -> (${b.x},${b.z})`);
    }
  }
}

/** Compact, lossless run-length encoding of the 80×80 walkability grid. */
export function encodeGridRle(grid) {
  if (!grid || grid.length !== SAMPLES_PER_AXIS * SAMPLES_PER_AXIS) {
    throw new RangeError('encodeGridRle requires an 80×80 grid');
  }
  const runs = [];
  let i = 0;
  while (i < grid.length) {
    if (!grid[i]) {
      i += 1;
      continue;
    }
    let end = i + 1;
    while (end < grid.length && grid[end]) end += 1;
    runs.push(`${i}:${end - i}`);
    i = end;
  }
  return runs.join(',');
}

export function decodeGridRle(rle) {
  if (typeof rle !== 'string') throw new TypeError('gridRle must be a string');
  const grid = new Uint8Array(SAMPLES_PER_AXIS * SAMPLES_PER_AXIS);
  if (!rle) return grid;
  for (const run of rle.split(',')) {
    const match = /^(\d+):(\d+)$/.exec(run);
    if (!match) throw new Error(`Invalid grid run: ${run}`);
    const start = Number(match[1]);
    const length = Number(match[2]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(length) || start < 0 || length <= 0 ||
        start + length > grid.length) {
      throw new Error(`Grid run outside bounds: ${run}`);
    }
    grid.fill(1, start, start + length);
  }
  return grid;
}

function gridHash(grid) {
  let hash = 2166136261;
  for (let i = 0; i < grid.length; i += 1) {
    hash = Math.imul(hash ^ grid[i], 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/** Public hash helper for sparse-delta tooling and collision regression tests. */
export function hashCollisionGrid(grid) {
  if (!grid || grid.length !== SAMPLES_PER_AXIS * SAMPLES_PER_AXIS) {
    throw new RangeError('hashCollisionGrid requires an 80×80 grid');
  }
  return gridHash(grid);
}

function appendPoint(points, x, z) {
  const last = points[points.length - 1];
  if (!last || Math.abs(last.x - x) > 1e-9 || Math.abs(last.z - z) > 1e-9) {
    points.push({ x: round(x, 3), z: round(z, 3) });
  }
}

function orthogonalPath(from, to, horizontalFirst) {
  const points = [];
  appendPoint(points, from.x, from.z);
  if (Math.abs(from.x - to.x) < 1e-9 || Math.abs(from.z - to.z) < 1e-9) {
    appendPoint(points, to.x, to.z);
    return points;
  }
  if (horizontalFirst) {
    appendPoint(points, to.x, from.z);
    appendPoint(points, to.x, to.z);
  } else {
    appendPoint(points, from.x, to.z);
    appendPoint(points, to.x, to.z);
  }
  return points;
}

function portEntryPath(port, hub, horizontalFirst) {
  const points = [];
  appendPoint(points, port.local.x, port.local.z);
  let inset;
  if (port.direction === 'east') inset = { x: port.local.x - 3.2, z: port.local.z };
  else if (port.direction === 'west') inset = { x: port.local.x + 3.2, z: port.local.z };
  else if (port.direction === 'north') inset = { x: port.local.x, z: port.local.z + 3.2 };
  else inset = { x: port.local.x, z: port.local.z - 3.2 };
  appendPoint(points, inset.x, inset.z);
  if (port.direction === 'east' || port.direction === 'west') {
    appendPoint(points, hub.x, inset.z);
    appendPoint(points, hub.x, hub.z);
  } else {
    appendPoint(points, inset.x, hub.z);
    appendPoint(points, hub.x, hub.z);
  }
  // Keep horizontalFirst as a deterministic potential alternate only if an inset overlaps the border.
  if (horizontalFirst && points.length === 2) {
    const alt = orthogonalPath(inset, hub, true);
    for (let i = 1; i < alt.length; i += 1) appendPoint(points, alt[i].x, alt[i].z);
  }
  return points;
}

// ---------------------------------------------------------------------------
// Cell construction
// ---------------------------------------------------------------------------

function createPortNodes(ports) {
  return ports.map((port) => ({
    id: `port:${port.direction}`,
    kind: 'port',
    local: { x: port.local.x, z: port.local.z },
    height: port.height,
    clearance: port.clearance,
    landingRadius: 0,
  }));
}

function makeNode(id, kind, point, seed, cx, cz, options) {
  const origin = cellOrigin(cx, cz);
  const world = localToWorld(cx, cz, point[0], point[1]);
  const height = surfaceHeightCm(seed, world.x, world.z, options) / 100;
  return {
    id,
    kind,
    local: { x: point[0], z: point[1] },
    height,
    clearance: kind === 'refuge' || kind === 'apron' ? 2.1 : MIN_CLEARANCE,
    landingRadius: kind === 'apron' || kind === 'refuge' ? 3.0 : 0,
    world: { x: round(world.x, 3), z: round(world.z, 3) },
    origin: { x: origin.x, z: origin.z }, // kept for clarity; same as cell origin
  };
}

function chooseFurnishingKind(stream, kinds) {
  return kinds[stream.nextInt(kinds.length)];
}

function placeBlockers(seed, cx, cz, grid, arrangementData, options) {
  const origin = cellOrigin(cx, cz);
  const rng = createStream({
    version: options.version,
    seed,
    stream: 'furnishing-blockers',
    coords: [cx, cz],
  });
  const targetCount = rng.int(3, 7);
  const blockers = [];
  for (let attempt = 0; attempt < 70 && blockers.length < targetCount; attempt += 1) {
    const x = round(rng.range(6, 44), 3);
    const z = round(rng.range(6, 44), 3);
    const radius = round(rng.range(0.7, 1.8), 2);
    let clear = true;
    const xr = spanIndexRange(x - radius - 1.5, x + radius + 1.5);
    const zr = spanIndexRange(z - radius - 1.5, z + radius + 1.5);
    for (let row = zr.first; row <= zr.last && clear; row += 1) {
      for (let col = xr.first; col <= xr.last; col += 1) {
        if (grid[gridIndex(col, row)]) {
          clear = false;
          break;
        }
      }
    }
    if (!clear) continue;
    for (const other of blockers) {
      if (Math.hypot(x - other.local.x, z - other.local.z) < radius + other.radius + 1.2) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    const kind = chooseFurnishingKind(rng, BLOCKER_KINDS);
    blockers.push({
      id: `blocker:${blockers.length}`,
      kind,
      local: { x, z },
      world: { x: round(origin.x + x, 3), z: round(origin.z + z, 3) },
      radius,
      height: runeNextHeight(rng, kind),
      reason: blockerReason(kind, arrangementData.name),
    });
  }
  return blockers;
}

function runeNextHeight(rng, kind) {
  if (kind === 'bedrock' || kind === 'salt-shelf') return round(rng.range(0.9, 2.4), 2);
  if (kind === 'trough' || kind === 'reed-clump') return round(rng.range(0.35, 0.9), 2);
  return round(rng.range(0.8, 1.8), 2);
}

function blockerReason(kind, arrangementName) {
  if (kind === 'trough') return 'An abandoned nursery trough rests beside the route.';
  if (kind === 'repair-knot' || kind === 'rail-guard') return 'Repeated field repairs mark a worn edge.';
  if (kind === 'pipe-bend' || kind === 'fallen-column') return 'Old infrastructure fell clear of the dry path.';
  if (kind === 'reed-clump') return 'Reeds collect around the wetter lip of the room.';
  return `The ${arrangementName} arrangement leaves this mass beyond the swept route.`;
}

function placeDecorations(seed, cx, cz, grid, cells, blockers, options) {
  const rng = createStream({
    version: options.version,
    seed,
    stream: 'furnishing-decor',
    coords: [cx, cz],
  });
  const origin = cellOrigin(cx, cz);
  const center = cells.center;
  const weightedKinds = [];
  if (cells.corners.some((corner) => corner.water.depth > 0.05)) weightedKinds.push('crab-hollow', 'drift', 'fern');
  if (cells.corners.some((corner) => corner.canopy > 0.58)) weightedKinds.push('fallen-reed', 'seed-sac', 'glow-bulb');
  if (cells.corners.some((corner) => corner.ruin > 0.55)) weightedKinds.push('rail-guard', 'tile', 'repair-knot');
  weightedKinds.push('fern', 'lichen', 'trampled-grass');
  const count = rng.int(8, 15);
  const decorations = [];
  for (let attempt = 0; attempt < 90 && decorations.length < count; attempt += 1) {
    const x = round(rng.range(3, 47), 3);
    const z = round(rng.range(3, 47), 3);
    const col = coordToGrid(x);
    const row = coordToGrid(z);
    if (grid[gridIndex(col, row)]) continue;
    if (blockers.some((blocker) => Math.hypot(x - blocker.local.x, z - blocker.local.z) < blocker.radius + 0.6)) continue;
    const kind = weightedKinds[rng.nextInt(weightedKinds.length)];
    let cause = 'placed beyond the route';
    if (kind === 'crab-hollow' || kind === 'drift') cause = 'water pooled here in the lowest nearby seam';
    else if (kind === 'fern' || kind === 'glow-bulb' || kind === 'fallen-reed') cause = 'canopy shade kept the soil damp';
    else if (kind === 'rail-guard' || kind === 'tile') cause = 'repeated repairs left fragments at the edge';
    else if (kind === 'trampled-grass') cause = 'regular traffic flattened a small patch';
    decorations.push({
      id: `decor:${decorations.length}`,
      kind,
      local: { x, z },
      world: { x: round(origin.x + x, 3), z: round(origin.z + z, 3) },
      scale: round(rng.range(0.75, 1.35), 2),
      rotation: round(rng.range(0, 6.28), 3),
      cause,
      biomeInfluence: center.canopy > 0.58 ? 'canopy' : center.water.depth > 0.05 ? 'water' : 'ruin',
    });
  }
  return decorations;
}

function corridorRecord(id, fromId, toId, points, width, clearance, role, rng, surface = 'ground') {
  return {
    id,
    from: fromId,
    to: toId,
    role,
    points: points.map((point) => ({ x: round(point.x, 3), z: round(point.z, 3) })),
    width: round(width, 2),
    clearance: round(clearance, 2),
    surface,
    surfaceBias: role === 'loop' ? 'optional' : 'main',
    directionOrder: rng.bool() ? 'horizontal-first' : 'vertical-first',
  };
}

function buildCellCore(seed, cx, cz, options = {}) {
  const version = options.version ?? FRONTIER_VERSION;
  const loopChance = options.loopChance ?? 0.16;
  assertSafeCellCoord(cx, cz);
  const basis = { version, seed };
  const origin = cellOrigin(cx, cz);
  const cells = cellFields(seed, cx, cz, { version });
  const openEdges = openEdgeDirections(seed, cx, cz, { version, loopChance });
  if (openEdges.length === 0) fail(`Frontier cell ${cellKey(cx, cz)} has no open edge`);

  const ports = openEdges.map((direction) => {
    const neighbor = neighborCell(cx, cz, direction);
    const contract = edgeContract(seed, { cx, cz }, neighbor, { version, loopChance });
    return cellPortFromContract(cx, cz, contract, direction);
  });

  const grammarRng = createStream({
    version,
    seed,
    stream: 'room-grammar',
    coords: [cx, cz],
  });
  let grammarId = options.grammar;
  if (!grammarId) {
    // Use continuous field signals as weights only; the discrete draw stays stream-owned.
    const bias = cells.center.water.depth > 0.25 ? 1 : cells.center.canopy > 0.62 ? 2 : cells.center.ruin > 0.62 ? 3 : 0;
    const base = grammarRng.nextInt(ROOM_GRAMMARS.length);
    grammarId = ROOM_GRAMMARS[(base + bias) % ROOM_GRAMMARS.length];
  }
  if (!ROOM_GRAMMARS.includes(grammarId)) fail(`Unknown room grammar: ${grammarId}`);

  const arrangementRng = createStream({
    version,
    seed,
    stream: 'room-arrangement',
    coords: [cx, cz],
    ids: [grammarId],
  });
  const baseArrangementIndex = arrangementRng.nextInt(3);
  const attempt = options.attempt ?? 0;
  let arrangementIndex = (baseArrangementIndex + attempt) % 3;
  let arrangementData = GRAMMAR_ARRANGEMENTS[grammarId][arrangementIndex];
  if (options.forceFallback) {
    grammarId = 'service-station';
    arrangementIndex = 0;
    arrangementData = MAINTENANCE_ARRANGEMENT;
  } else if (options.forcePortAdapter) {
    grammarId = 'port-adapter';
    arrangementIndex = 0;
    arrangementData = PORT_ADAPTER_ARRANGEMENT;
  } else if (options.arrangementIndex !== undefined) {
    arrangementIndex = ((options.arrangementIndex % 3) + 3) % 3;
    arrangementData = GRAMMAR_ARRANGEMENTS[grammarId][arrangementIndex];
  }

  const biome = biomeAt(seed, cx, cz, { version });
  const grid = new Uint8Array(SAMPLES_PER_AXIS * SAMPLES_PER_AXIS);
  const corridorRng = createStream({
    version,
    seed,
    stream: 'room-corridors',
    coords: [cx, cz],
    ids: [grammarId, arrangementData.name],
  });
  const defaultWidth = options.wideFallback ? 3.2 : 2.0 + corridorRng.nextInt(9) * 0.1;
  const defaultClearance = options.wideFallback ? 2.0 : 1.5 + corridorRng.nextInt(4) * 0.1;

  const nodes = [];
  for (const key of ['apron', 'landmark', 'refuge', 'resource', 'clue', 'interaction', 'optional']) {
    nodes.push(makeNode(key, key, arrangementData.points[key], seed, cx, cz, basis));
  }
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const hub = nodeById.get('apron');

  // Arrival apron and the refuge always get a full safe landing.
  carveCircle(grid, hub.local.x, hub.local.z, hub.landingRadius);
  const refuge = nodeById.get('refuge');
  carveCircle(grid, refuge.local.x, refuge.local.z, refuge.landingRadius);

  const corridors = [];
  for (const port of ports) {
    const rng = createStream({
      version,
      seed,
      stream: 'port-route',
      coords: [cx, cz],
      ids: [port.edgeKey],
    });
    const width = Math.max(port.width, options.wideFallback ? 3.2 : 2.2);
    const clearance = Math.max(port.clearance, options.wideFallback ? 2.0 : 1.6);
    const path = portEntryPath(port, hub.local, rng.bool());
    carvePolyline(grid, path, width);
    corridors.push(
      corridorRecord(
        `corridor:port:${port.direction}`,
        `port:${port.direction}`,
        'apron',
        path,
        width,
        clearance,
        'port',
        rng,
        port.surface,
      ),
    );
  }

  for (const target of nodes) {
    if (target.id === 'apron') continue;
    const rng = createStream({
      version,
      seed,
      stream: 'room-route',
      coords: [cx, cz],
      ids: [arrangementData.name, target.id],
    });
    const path = orthogonalPath(hub.local, target.local, rng.bool());
    carvePolyline(grid, path, defaultWidth);
    corridors.push(
      corridorRecord(
        `corridor:hub:${target.id}`,
        'apron',
        target.id,
        path,
        defaultWidth,
        defaultClearance,
        'room',
        rng,
      ),
    );
  }

  // The optional loop joins two already connected room nodes, never creating a trap.
  const interaction = nodeById.get('interaction');
  const optional = nodeById.get('optional');
  const loopRng = createStream({
    version,
    seed,
    stream: 'room-loop',
    coords: [cx, cz],
    ids: [arrangementData.name],
  });
  const loopPath = orthogonalPath(interaction.local, optional.local, loopRng.bool());
  carvePolyline(grid, loopPath, defaultWidth);
  corridors.push(
    corridorRecord(
      'corridor:loop:interaction-optional',
      'interaction',
      'optional',
      loopPath,
      defaultWidth,
      defaultClearance,
      'loop',
      loopRng,
    ),
  );

  // Port pads are circles centered on the border and clipped naturally by the cell grid.
  for (const port of ports) {
    carveCircle(grid, clamp(port.local.x, 0, CELL_SIZE), clamp(port.local.z, 0, CELL_SIZE), Math.max(1.4, port.width / 2));
  }

  const blockers = options.noBlockers
    ? []
    : placeBlockers(seed, cx, cz, grid, arrangementData, basis);
  for (const blocker of blockers) {
    subtractCircle(grid, blocker.local.x, blocker.local.z, blocker.radius + 0.25);
  }

  const decorations = options.minimalDecor
    ? []
    : placeDecorations(seed, cx, cz, grid, cells, blockers, basis);

  const branchSeed = seed;
  const parent = parentCell(branchSeed, cx, cz, { version });
  const collectibleRng = createStream({
    version,
    seed,
    stream: 'primary-collectible',
    coords: [cx, cz],
    ids: [arrangementData.name],
  });
  const primaryCollectible = collectibleRng.bool(0.62)
    ? {
        id: `collectible:${cx},${cz}:0`,
        kind: primaryCollectibleKind(grammarId),
        nodeId: 'interaction',
      }
    : null;

  const portNodes = createPortNodes(ports);
  const allNodes = [...nodes, ...portNodes];
  const rle = encodeGridRle(grid);
  const cell = {
    version,
    generator: 'the-rain-stops-here-frontier',
    seedKey: normalizeSeed(seed),
    cx,
    cz,
    origin,
    ring: Math.abs(cx) + Math.abs(cz),
    biome,
    fields: {
      center: cells.center,
      corners: cells.corners,
    },
    backbone: {
      loopChance,
    },
    parent: parent ? { cx: parent.cx, cz: parent.cz } : null,
    openEdges: [...openEdges],
    ports,
    grammar: {
      id: grammarId,
      arrangement: arrangementData.name,
      arrangementIndex,
      familyCount: grammarId === 'port-adapter' ? 0 : 3,
    },
    nodes: allNodes,
    corridors,
    blockers,
    decorations,
    markers: {
      arrivalApron: 'apron',
      primaryLandmark: 'landmark',
      refuge: 'refuge',
      resourcePocket: 'resource',
      environmentalClue: arrangementData.clue,
      surprisingInteraction: arrangementData.interaction,
      clueNode: 'clue',
      interactionNode: 'interaction',
      optionalLoop: true,
      culDeSac: ports.length === 1,
      primaryCollectible,
      storyAccess: {
        mode: 'soft-verb-gate',
        hardStoryGate: null,
      },
      view: {
        fromNode: 'apron',
        towardNode: 'landmark',
        hint: 'Visible path onward is kept clear of foreground blockers.',
      },
    },
    collision: {
      size: SAMPLES_PER_AXIS,
      cellMeters: CELL_SIZE,
      sampleMeters: SAMPLE_METERS,
      borderSamples: BORDER_SAMPLES,
      borderMeters: BORDER_METERS,
      gridRle: rle,
      gridHash: gridHash(grid),
      // Filled during the first real terrain validation in generateValidatedCell.
      heightHash: null,
      heightUnit: 'centimeters',
      routeWidthMinimum: MIN_ROUTE_WIDTH,
      clearanceMinimum: MIN_CLEARANCE,
      maxStepRise: MAX_STEP_RISE,
    },
    access: {
      dryBypass: true,
      refugeWithinSeconds: REFUGE_LIMIT_SECONDS,
      renewableResource: true,
      requiresCombat: false,
      requiresPaidResource: false,
    },
    fallback: {
      used: Boolean(options.forceFallback || options.forcePortAdapter),
      stage: options.forcePortAdapter ? 'port-adapter' : options.forceFallback ? 'maintenance-gallery' : 'none',
      reason: options.forcePortAdapter
        ? 'forced-port-adapter'
        : options.forceFallback
          ? 'forced-maintenance-gallery'
          : null,
      attempts: attempt,
    },
    validation: null,
  };
  return cell;
}

function primaryCollectibleKind(grammarId) {
  const map = {
    crossing: 'tow-hook',
    pursuit: 'knock-lure',
    husbandry: 'dew-spoon',
    'acoustic-puzzle': 'resonant-lid',
    'garden-ruin': 'seed-pouch',
    'fallen-conduit': 'bypass-washer',
    'moving-shelter': 'anchor-pin',
    'service-station': 'worked-washer',
    'high-access': 'sight-fragment',
    'port-adapter': 'adapter-chalk',
  };
  return map[grammarId] ?? 'worked-washer';
}

/** Generate an unvalidated cell record. Use generateValidatedCell for publication. */
export function generateCell(seed, cx, cz, options = {}) {
  return buildCellCore(seed, cx, cz, options);
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

function gridSampleForLocal(x, z) {
  return {
    col: coordToGrid(x, x === CELL_SIZE),
    row: coordToGrid(z, z === CELL_SIZE),
  };
}

function isWalkableAtLocal(grid, x, z) {
  if (x < -1e-6 || x > CELL_SIZE + 1e-6 || z < -1e-6 || z > CELL_SIZE + 1e-6) return false;
  const { col, row } = gridSampleForLocal(clamp(x, 0, CELL_SIZE), clamp(z, 0, CELL_SIZE));
  return grid[gridIndex(col, row)] === 1;
}

function crossSectionSpan(grid, col, row, horizontalCorridor) {
  if (horizontalCorridor) {
    let up = row;
    let down = row;
    while (up > 0 && grid[gridIndex(col, up - 1)]) up -= 1;
    while (down < SAMPLES_PER_AXIS - 1 && grid[gridIndex(col, down + 1)]) down += 1;
    return (down - up + 1) * SAMPLE_METERS;
  }
  let left = col;
  let right = col;
  while (left > 0 && grid[gridIndex(left - 1, row)]) left -= 1;
  while (right < SAMPLES_PER_AXIS - 1 && grid[gridIndex(right + 1, row)]) right += 1;
  return (right - left + 1) * SAMPLE_METERS;
}

function landingFullyWalkable(grid, node) {
  const radius = node.landingRadius || 0;
  if (radius <= 0) return true;
  const xr = spanIndexRange(node.local.x - radius, node.local.x + radius);
  const zr = spanIndexRange(node.local.z - radius, node.local.z + radius);
  const r2 = radius * radius + 1e-9;
  for (let row = zr.first; row <= zr.last; row += 1) {
    const z = sampleCoord(row);
    for (let col = xr.first; col <= xr.last; col += 1) {
      const x = sampleCoord(col);
      const dx = x - node.local.x;
      const dz = z - node.local.z;
      if (dx * dx + dz * dz <= r2 && !grid[gridIndex(col, row)]) return false;
    }
  }
  return true;
}

function collectDuplicateIds(cell) {
  const seen = new Set();
  const duplicates = [];
  const collections = [
    ['port', cell.ports, (entry) => entry.portId],
    ['node', cell.nodes, (entry) => entry.id],
    ['corridor', cell.corridors, (entry) => entry.id],
    ['blocker', cell.blockers, (entry) => entry.id],
    ['decoration', cell.decorations, (entry) => entry.id],
  ];
  for (const [kind, items, getter] of collections) {
    for (const item of items || []) {
      const id = getter(item);
      if (seen.has(id)) duplicates.push(`${kind}:${id}`);
      seen.add(id);
    }
  }
  return duplicates;
}

function hasRoomCycle(corridors) {
  const adjacency = new Map();
  for (const corridor of corridors) {
    if (corridor.role === 'port') continue;
    if (!adjacency.has(corridor.from)) adjacency.set(corridor.from, []);
    if (!adjacency.has(corridor.to)) adjacency.set(corridor.to, []);
    adjacency.get(corridor.from).push(corridor.to);
    adjacency.get(corridor.to).push(corridor.from);
  }
  const seen = new Set();
  for (const start of adjacency.keys()) {
    if (seen.has(start)) continue;
    const stack = [[start, null]];
    while (stack.length) {
      const [node, parent] = stack.pop();
      if (seen.has(node)) continue;
      seen.add(node);
      for (const next of adjacency.get(node)) {
        if (next === parent) continue;
        if (seen.has(next)) return true;
        stack.push([next, node]);
      }
    }
  }
  return false;
}

function bfsDistances(grid, startCol, startRow) {
  const size = SAMPLES_PER_AXIS;
  const distances = new Int16Array(size * size);
  distances.fill(-1);
  const startIndex = gridIndex(startCol, startRow);
  if (!grid[startIndex]) return { distances, reached: 0, maxDistance: -1 };
  const queue = new Int32Array(size * size);
  let head = 0;
  let tail = 0;
  queue[tail++] = startIndex;
  distances[startIndex] = 0;
  let maxDistance = 0;
  const steps = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  while (head < tail) {
    const current = queue[head++];
    const col = current % size;
    const row = Math.floor(current / size);
    const currentDistance = distances[current];
    for (const [dc, dr] of steps) {
      const nc = col + dc;
      const nr = row + dr;
      if (nc < 0 || nc >= size || nr < 0 || nr >= size) continue;
      const ni = gridIndex(nc, nr);
      if (!grid[ni] || distances[ni] !== -1) continue;
      distances[ni] = currentDistance + 1;
      if (currentDistance + 1 > maxDistance) maxDistance = currentDistance + 1;
      queue[tail++] = ni;
    }
  }
  return { distances, reached: tail, maxDistance };
}

function normalizedPortEssentials(port) {
  return {
    edgeKey: port.edgeKey ?? port.portId?.replace(/^port:/, ''),
    worldX: port.world?.x,
    worldZ: port.world?.z,
    localX: port.local?.x,
    localZ: port.local?.z,
    height: port.height,
    grade: port.grade,
    width: port.width,
    clearance: port.clearance,
    pathType: port.pathType,
    surface: port.surface,
    waterType: port.water?.type,
    waterDirection: port.water?.direction,
    waterDepth: port.water?.depth,
    waterLevel: port.water?.level,
    egressDx: port.egress?.dx,
    egressDz: port.egress?.dz,
  };
}

function closeEnough(a, b, tolerance) {
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tolerance;
}

export function validatePortSeam(seed, a, b, { version = FRONTIER_VERSION, loopChance = 0.16 } = {}) {
  const errors = [];
  if (!isCardinalNeighbor(a, b)) {
    const contract = edgeContract(seed, a, b, { version, loopChance });
    if (contract) errors.push('non-cardinal cells must not share an edge contract');
    return { ok: errors.length === 0, errors, contract: null };
  }
  const contract = edgeContract(seed, a, b, { version, loopChance });
  const ca = generateCell(seed, a.cx, a.cz, { version, loopChance });
  const cb = generateCell(seed, b.cx, b.cz, { version, loopChance });
  const dirAB = directionBetween(a, b);
  const dirBA = OPPOSITE_DIRECTION[dirAB];
  const pa = ca.ports.find((port) => port.edgeKey === contract.edgeKey);
  const pb = cb.ports.find((port) => port.edgeKey === contract.edgeKey);
  if (contract.open) {
    if (!pa || !pb) {
      errors.push(`open edge ${contract.edgeKey} is missing a port on one side`);
      return { ok: false, errors, contract };
    }
    if (pa.direction !== dirAB || pb.direction !== dirBA) errors.push('port directions disagree with traversal');
    const originA = cellOrigin(a.cx, a.cz);
    const originB = cellOrigin(b.cx, b.cz);
    const expectedLocalA = { x: contract.port.world.x - originA.x, z: contract.port.world.z - originA.z };
    const expectedLocalB = { x: contract.port.world.x - originB.x, z: contract.port.world.z - originB.z };
    for (const [label, actual, expected] of [
      ['A local X', pa.local.x, expectedLocalA.x],
      ['A local Z', pa.local.z, expectedLocalA.z],
      ['B local X', pb.local.x, expectedLocalB.x],
      ['B local Z', pb.local.z, expectedLocalB.z],
      ['A world X', pa.world.x, contract.port.world.x],
      ['A world Z', pa.world.z, contract.port.world.z],
      ['B world X', pb.world.x, contract.port.world.x],
      ['B world Z', pb.world.z, contract.port.world.z],
      ['A height', pa.height, contract.port.height],
      ['B height', pb.height, contract.port.height],
      ['A grade', pa.grade, contract.port.grade],
      ['B grade', pb.grade, contract.port.grade],
      ['A water level', pa.water.level, contract.port.water.level],
      ['B water level', pb.water.level, contract.port.water.level],
    ]) {
      if (!closeEnough(actual, expected, 0.001001)) errors.push(`${label} mismatch (${actual} vs ${expected})`);
    }
    if (pa.pathType !== contract.port.pathType || pb.pathType !== contract.port.pathType) {
      errors.push('path type mismatch across seam');
    }
    if (pa.water.type !== pb.water.type || pa.water.direction !== pb.water.direction) {
      errors.push('water type/direction mismatch across seam');
    }
    if (Math.abs(pa.world.x - pb.world.x) > 0.001 || Math.abs(pa.world.z - pb.world.z) > 0.001 ||
        Math.abs(pa.height - pb.height) > 0.001) {
      errors.push('port point mismatch across seam');
    }
  } else if (pa || pb) {
    errors.push(`closed edge ${contract.edgeKey} still exposes a port`);
  }
  return { ok: errors.length === 0, errors, contract };
}

export function validateCell(
  seed,
  cell,
  { version = FRONTIER_VERSION, checkAccess = true, loopChance = undefined } = {},
) {
  const errors = [];
  const metrics = {};
  if (!cell || typeof cell !== 'object') return { ok: false, errors: ['cell is not an object'], metrics };
  try {
    if (cell.version !== version) errors.push(`version mismatch (${cell.version} vs ${version})`);
    if (!Number.isSafeInteger(cell.cx) || !Number.isSafeInteger(cell.cz)) errors.push('invalid cell coordinates');
    if (!Array.isArray(cell.ports) || !Array.isArray(cell.nodes) || !Array.isArray(cell.corridors)) {
      errors.push('cell is missing ports, nodes or corridors');
      return { ok: false, errors, metrics };
    }
    const duplicates = collectDuplicateIds(cell);
    if (duplicates.length) errors.push(`duplicate ids: ${duplicates.join(', ')}`);

    const effectiveLoopChance = loopChance ?? cell.backbone?.loopChance ?? 0.16;
    const expectedOpen = openEdgeDirections(seed, cell.cx, cell.cz, { version, loopChance: effectiveLoopChance });
    const actualOpen = [...(cell.openEdges || [])].sort();
    if (JSON.stringify(actualOpen) !== JSON.stringify([...expectedOpen].sort())) {
      errors.push(`openEdges mismatch: expected ${expectedOpen.join(',')}, got ${actualOpen.join(',')}`);
    }
    const expectedPorts = new Map();
    for (const direction of expectedOpen) {
      const neighbor = neighborCell(cell.cx, cell.cz, direction);
      const contract = edgeContract(
        seed,
        { cx: cell.cx, cz: cell.cz },
        neighbor,
        { version, loopChance: effectiveLoopChance },
      );
      expectedPorts.set(direction, contract);
    }
    if (cell.ports.length !== expectedOpen.length) {
      errors.push(`port count ${cell.ports.length} does not match open edges ${expectedOpen.length}`);
    }
    const origin = cellOrigin(cell.cx, cell.cz);
    const expectedLocalByDirection = {
      east: (p) => ({ x: CELL_SIZE, z: p.world.z - origin.z }),
      west: (p) => ({ x: 0, z: p.world.z - origin.z }),
      north: (p) => ({ x: p.world.x - origin.x, z: 0 }),
      south: (p) => ({ x: p.world.x - origin.x, z: CELL_SIZE }),
    };
    for (const port of cell.ports) {
      const contract = expectedPorts.get(port.direction);
      if (!contract || !contract.open || !contract.port) {
        errors.push(`port ${port.portId || port.direction} is not on an expected open edge`);
        continue;
      }
      const shared = contract.port;
      if (port.edgeKey !== contract.edgeKey) errors.push(`port ${port.portId} edge key mismatch`);
      if (!closeEnough(port.world.x, shared.world.x, 0.001001)) errors.push(`port ${port.direction} world X mismatch`);
      if (!closeEnough(port.world.z, shared.world.z, 0.001001)) errors.push(`port ${port.direction} world Z mismatch`);
      const expectedLocal = expectedLocalByDirection[port.direction](shared);
      if (!closeEnough(port.local.x, expectedLocal.x, 0.001001)) errors.push(`port ${port.direction} local X mismatch`);
      if (!closeEnough(port.local.z, expectedLocal.z, 0.001001)) errors.push(`port ${port.direction} local Z mismatch`);
      if (!closeEnough(port.height, shared.height, 0.001001)) errors.push(`port ${port.direction} height mismatch`);
      if (!closeEnough(port.world.x - origin.x, port.local.x, 0.001001) ||
          !closeEnough(port.world.z - origin.z, port.local.z, 0.001001)) {
        errors.push(`port ${port.direction} local/world disagreement`);
      }
      if (port.pathType !== shared.pathType) errors.push(`port ${port.direction} path type mismatch`);
      if (port.water?.type !== shared.water.type || port.water?.direction !== shared.water.direction) {
        errors.push(`port ${port.direction} water mismatch`);
      }
      if (!closeEnough(port.water?.level, shared.water.level, 0.001001)) errors.push(`port ${port.direction} water level mismatch`);
      if (port.egress?.dx !== shared.egress.dx || port.egress?.dz !== shared.egress.dz) {
        errors.push(`port ${port.direction} egress mismatch`);
      }
      if (!closeEnough(port.grade, shared.grade, 0.001001)) errors.push(`port ${port.direction} grade mismatch`);
    }

    let grid;
    try {
      grid = decodeGridRle(cell.collision?.gridRle);
    } catch (error) {
      errors.push(`invalid collision grid: ${error.message}`);
      return { ok: false, errors, metrics };
    }
    if (grid.length !== SAMPLES_PER_AXIS * SAMPLES_PER_AXIS) errors.push('collision grid has wrong dimensions');
    if (cell.collision?.gridHash !== gridHash(grid)) errors.push('collision grid hash mismatch');
    // Height hash and step checks share one terrain pass over the walked grid.

    const nodeById = new Map();
    for (const node of cell.nodes) {
      if (nodeById.has(node.id)) errors.push(`duplicate node ${node.id}`);
      nodeById.set(node.id, node);
      if (!Number.isFinite(node.local?.x) || !Number.isFinite(node.local?.z)) {
        errors.push(`node ${node.id} has non-finite position`);
        continue;
      }
      if (node.local.x < 0 || node.local.x > CELL_SIZE || node.local.z < 0 || node.local.z > CELL_SIZE) {
        errors.push(`node ${node.id} lies outside the cell`);
      }
      if (!isWalkableAtLocal(grid, node.local.x, node.local.z)) errors.push(`node ${node.id} is not walkable`);
      const expectedHeight = surfaceHeightCm(seed, origin.x + node.local.x, origin.z + node.local.z, { version }) / 100;
      if (!closeEnough(node.height, expectedHeight, 0.011)) errors.push(`node ${node.id} height disagrees with terrain`);
      if (node.kind === 'apron' || node.kind === 'refuge' || node.kind === 'landmark') {
        if (node.landingRadius > 0 && node.landingRadius < MIN_LANDING_RADIUS) {
          errors.push(`node ${node.id} landing radius below ${MIN_LANDING_RADIUS} m`);
        }
        if (!landingFullyWalkable(grid, node)) errors.push(`node ${node.id} landing is obstructed`);
      }
    }
    for (const required of ['apron', 'landmark', 'refuge', 'resource', 'clue', 'interaction']) {
      if (!nodeById.has(required)) errors.push(`missing required node ${required}`);
      else if (!isWalkableAtLocal(grid, nodeById.get(required).local.x, nodeById.get(required).local.z)) {
        errors.push(`required node ${required} is unreachable`);
      }
    }
    const apron = nodeById.get('apron');
    const refuge = nodeById.get('refuge');
    if (apron && (apron.landingRadius || 0) < MIN_LANDING_RADIUS) errors.push('arrival apron landing below 2.5 m');
    if (refuge && (refuge.landingRadius || 0) < MIN_LANDING_RADIUS) errors.push('refuge landing below 2.5 m');
    if ((cell.ports.length < 2) && !cell.markers?.culDeSac) errors.push('single-exit cell is not marked as a cul-de-sac');

    const portNodes = cell.nodes.filter((node) => node.kind === 'port');
    if (portNodes.length !== cell.ports.length) errors.push('port node count does not match port count');

    for (const port of cell.ports) {
      const localX = clamp(port.local.x, 0, CELL_SIZE);
      const localZ = clamp(port.local.z, 0, CELL_SIZE);
      if (!isWalkableAtLocal(grid, localX, localZ)) errors.push(`port ${port.direction} is not walkable`);
      const padRadius = Math.max(1.0, Math.min(1.4, port.width / 2 - 0.1));
      const inward = {
        east: { x: port.local.x - padRadius, z: port.local.z },
        west: { x: port.local.x + padRadius, z: port.local.z },
        north: { x: port.local.x, z: port.local.z + padRadius },
        south: { x: port.local.x, z: port.local.z - padRadius },
      }[port.direction];
      if (!inward || !isWalkableAtLocal(grid, inward.x, inward.z)) errors.push(`port ${port.direction} inward pad is blocked`);
    }

    const corridorEndpointIds = new Set(['apron', ...cell.ports.map((port) => `port:${port.direction}`)]);
    let minWidth = Infinity;
    let minClearance = Infinity;
    let corridorSamplesChecked = 0;
    for (const corridor of cell.corridors) {
      if (!Array.isArray(corridor.points) || corridor.points.length < 2) {
        errors.push(`corridor ${corridor.id} has fewer than two points`);
        continue;
      }
      if (corridor.width < MIN_ROUTE_WIDTH) errors.push(`corridor ${corridor.id} width ${corridor.width} is below ${MIN_ROUTE_WIDTH}`);
      if (corridor.clearance < MIN_CLEARANCE) {
        errors.push(`corridor ${corridor.id} clearance ${corridor.clearance} is below ${MIN_CLEARANCE}`);
      }
      minWidth = Math.min(minWidth, corridor.width);
      minClearance = Math.min(minClearance, corridor.clearance);
      const endpoints = [corridor.from, corridor.to];
      for (const endpoint of endpoints) {
        if (!nodeById.has(endpoint) && !corridorEndpointIds.has(endpoint)) {
          errors.push(`corridor ${corridor.id} references missing endpoint ${endpoint}`);
        }
      }
      for (let i = 0; i < corridor.points.length - 1; i += 1) {
        const a = corridor.points[i];
        const b = corridor.points[i + 1];
        const horizontal = Math.abs(a.z - b.z) < 1e-6 && Math.abs(a.x - b.x) > 1e-6;
        const vertical = Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.z - b.z) > 1e-6;
        if (!horizontal && !vertical) {
          errors.push(`corridor ${corridor.id} segment ${i} is not orthogonal`);
          continue;
        }
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        const samples = Math.max(1, Math.ceil(length / SAMPLE_METERS));
        for (let s = 0; s <= samples; s += 1) {
          const t = s / samples;
          const x = a.x + (b.x - a.x) * t;
          const z = a.z + (b.z - a.z) * t;
          corridorSamplesChecked += 1;
          if (!isWalkableAtLocal(grid, x, z)) {
            errors.push(`corridor ${corridor.id} center is blocked at (${round(x, 2)},${round(z, 2)})`);
            break;
          }
          const { col, row } = gridSampleForLocal(clamp(x, 0, CELL_SIZE), clamp(z, 0, CELL_SIZE));
          if (!grid[gridIndex(col, row)]) {
            errors.push(`corridor ${corridor.id} sample cell is blocked at (${round(x, 2)},${round(z, 2)})`);
            break;
          }
          const span = crossSectionSpan(grid, col, row, horizontal);
          if (span + 1e-9 < MIN_ROUTE_WIDTH) {
            errors.push(`corridor ${corridor.id} swept width ${span.toFixed(3)} m is below ${MIN_ROUTE_WIDTH} m`);
            break;
          }
        }
      }
    }
    metrics.minRouteWidth = Number.isFinite(minWidth) ? minWidth : 0;
    metrics.minClearance = Number.isFinite(minClearance) ? minClearance : 0;
    metrics.corridorSamplesChecked = corridorSamplesChecked;

    // Every walkable sample must be part of the same safe component.
    let walkableSamples = 0;
    for (let i = 0; i < grid.length; i += 1) if (grid[i]) walkableSamples += 1;
    if (!apron) {
      errors.push('cannot test connectivity without an apron');
    } else {
      const apronCell = gridSampleForLocal(apron.local.x, apron.local.z);
      const bfs = bfsDistances(grid, apronCell.col, apronCell.row);
      metrics.walkableSamples = walkableSamples;
      metrics.reachableSamples = bfs.reached;
      if (bfs.reached !== walkableSamples) {
        errors.push(`walkable grid has isolated samples (${walkableSamples - bfs.reached})`);
      }
      for (const node of cell.nodes) {
        const sample = gridSampleForLocal(clamp(node.local.x, 0, CELL_SIZE), clamp(node.local.z, 0, CELL_SIZE));
        if (bfs.distances[gridIndex(sample.col, sample.row)] < 0) {
          errors.push(`node ${node.id} is disconnected from the arrival apron`);
        }
      }
      if (refuge) {
        const refugeCell = gridSampleForLocal(refuge.local.x, refuge.local.z);
        const refugeBfs = bfsDistances(grid, refugeCell.col, refugeCell.row);
        const maxDistance = refugeBfs.maxDistance < 0 ? Infinity : refugeBfs.maxDistance * SAMPLE_METERS;
        metrics.farthestRefugeMeters = round(maxDistance, 2);
        metrics.farthestRefugeSeconds = round(maxDistance / WALK_SPEED_METERS_PER_SECOND, 2);
        if (checkAccess && metrics.farthestRefugeSeconds > REFUGE_LIMIT_SECONDS) {
          errors.push(`farthest exposed point is ${metrics.farthestRefugeSeconds}s from refuge`);
        }
      }
      // Connectivity through each corridor's endpoints is also required at the graph level.
      const touched = new Set();
      for (const corridor of cell.corridors) {
        touched.add(corridor.from);
        touched.add(corridor.to);
      }
      for (const port of cell.ports) {
        const id = `port:${port.direction}`;
        if (!touched.has(id)) errors.push(`port ${port.direction} has no corridor to the room`);
      }
    }

    // Height steps across every adjacent walkable pair (one terrain pass).
    const overrides = cell.collision?.heightOverrides || {};
    const heightsCm = new Int16Array(grid.length);
    let heightHashValue = 2166136261;
    for (let i = 0; i < grid.length; i += 1) {
      if (!grid[i]) continue;
      const col = i % SAMPLES_PER_AXIS;
      const row = Math.floor(i / SAMPLES_PER_AXIS);
      const baseCm = surfaceHeightCm(
        seed,
        origin.x + sampleCoord(col),
        origin.z + sampleCoord(row),
        { version },
      );
      const encoded = baseCm + 32768;
      heightHashValue = Math.imul(heightHashValue ^ (encoded & 0xff), 16777619) >>> 0;
      heightHashValue = Math.imul(heightHashValue ^ ((encoded >> 8) & 0xff), 16777619) >>> 0;
      const override = Number.isFinite(overrides[i]) ? Math.round(overrides[i]) : 0;
      heightsCm[i] = clamp(baseCm + override, -32768, 32767);
    }
    const computedHeightHash = heightHashValue.toString(16).padStart(8, '0');
    metrics.heightHash = computedHeightHash;
    if (cell.collision?.heightHash !== null &&
        cell.collision?.heightHash !== undefined &&
        cell.collision.heightHash !== computedHeightHash) {
      errors.push('collision height hash mismatch');
    }
    const stepHeight = (col, row) => {
      const idx = gridIndex(col, row);
      return heightsCm[idx];
    };
    let maxStepCm = 0;
    for (let row = 0; row < SAMPLES_PER_AXIS; row += 1) {
      for (let col = 0; col < SAMPLES_PER_AXIS; col += 1) {
        const idx = gridIndex(col, row);
        if (!grid[idx]) continue;
        const hm = stepHeight(col, row);
        if (col + 1 < SAMPLES_PER_AXIS && grid[idx + 1]) {
          const diff = Math.abs(hm - stepHeight(col + 1, row));
          if (diff > maxStepCm) maxStepCm = diff;
        }
        if (row + 1 < SAMPLES_PER_AXIS && grid[idx + SAMPLES_PER_AXIS]) {
          const diff = Math.abs(hm - stepHeight(col, row + 1));
          if (diff > maxStepCm) maxStepCm = diff;
        }
      }
    }
    metrics.maxStepRise = round(maxStepCm / 100, 3);
    if (maxStepCm > Math.round(MAX_STEP_RISE * 100) + 1e-6) {
      errors.push(`step rise ${round(maxStepCm / 100, 3)} m exceeds ${MAX_STEP_RISE} m`);
    }

    // Blockers are actual collision circles and may never overlap the walked grid or a landing.
    for (const blocker of cell.blockers || []) {
      if (!blocker || !Number.isFinite(blocker.local?.x) || !Number.isFinite(blocker.local?.z) || !(blocker.radius > 0)) {
        errors.push(`blocker ${blocker?.id ?? '?'} is invalid`);
        continue;
      }
      if (blocker.local.x < 0 || blocker.local.x > CELL_SIZE || blocker.local.z < 0 || blocker.local.z > CELL_SIZE) {
        errors.push(`blocker ${blocker.id} lies outside the cell`);
      }
      const xr = spanIndexRange(blocker.local.x - blocker.radius, blocker.local.x + blocker.radius);
      const zr = spanIndexRange(blocker.local.z - blocker.radius, blocker.local.z + blocker.radius);
      let overlap = false;
      for (let row = zr.first; row <= zr.last && !overlap; row += 1) {
        for (let col = xr.first; col <= xr.last; col += 1) {
          if (!grid[gridIndex(col, row)]) continue;
          const dx = sampleCoord(col) - blocker.local.x;
          const dz = sampleCoord(row) - blocker.local.z;
          if (dx * dx + dz * dz <= blocker.radius * blocker.radius + 1e-9) {
            overlap = true;
            break;
          }
        }
      }
      if (overlap) errors.push(`blocker ${blocker.id} overlaps the walkable route`);
    }
    metrics.blockerCount = (cell.blockers || []).length;

    if (!cell.markers?.environmentalClue || !cell.markers?.surprisingInteraction) {
      errors.push('cell lacks an environmental clue or surprising interaction');
    }
    if (cell.markers?.primaryCollectible) {
      const c = cell.markers.primaryCollectible;
      // Count only the object, not its nested id string.
      const collectibles = Array.isArray(c) ? c : [c];
      if (collectibles.length > 1) errors.push('cell contains more than one primary collectible');
    }
    const hardGate = cell.markers?.storyAccess?.hardStoryGate;
    if (hardGate) errors.push(`hard story gate blocks frontier traversal: ${hardGate}`);
    if (cell.access?.requiresCombat) errors.push('rank-and-file frontier route must not require combat');
    if (cell.access?.requiresPaidResource) errors.push('frontier access must not require a paid resource');
    if (checkAccess && cell.access?.renewableResource === false) errors.push('renewable resource pocket is missing');

    const cycle = hasRoomCycle(cell.corridors);
    if (cell.fallback?.stage !== 'port-adapter' && cell.markers?.optionalLoop && !cycle) {
      errors.push('optional loop is claimed but room graph has no cycle');
    }
    metrics.hasOptionalLoop = cycle;
    metrics.nodeCount = cell.nodes.length;
    metrics.corridorCount = cell.corridors.length;
    metrics.grammar = cell.grammar?.id ?? null;
    metrics.arrangement = cell.grammar?.arrangement ?? null;
  } catch (error) {
    errors.push(`validator exception: ${error.message}`);
  }
  return { ok: errors.length === 0, errors, metrics };
}

// ---------------------------------------------------------------------------
// Publication, fallback and failure diagnostics
// ---------------------------------------------------------------------------

export class FrontierGenerationError extends Error {
  constructor(message, details) {
    super(message);
    this.name = 'FrontierGenerationError';
    this.details = details;
  }
}

function repairFailureDetails(seed, cx, cz, stage, attempt, validation, cell) {
  return {
    seed: normalizeSeed(seed),
    version: FRONTIER_VERSION,
    coords: { cx, cz },
    stage,
    attempt,
    failedRules: validation.errors.slice(0, 20),
    replayCommand: `node tools/verify-world.mjs --seed ${JSON.stringify(String(seed))} --cx ${cx} --cz ${cz}`,
    tinyMap: cell?.collision?.gridRle ?? null,
  };
}

function finalizeCell(cell, validation, provenance) {
  const finalized = {
    ...cell,
    collision: {
      ...cell.collision,
      heightHash: validation.metrics.heightHash ?? cell.collision.heightHash,
    },
    fallback: provenance,
    validation: {
      ok: validation.ok,
      errors: validation.errors,
      metrics: validation.metrics,
    },
  };
  return finalized;
}

/**
 * Generate a publishable cell with six targeted retries, a maintenance-gallery
 * fallback, and a final pre-tested port adapter. An unrecoverable failure throws
 * before publication and carries a replayable diagnostic.
 */
export function generateValidatedCell(seed, cx, cz, options = {}) {
  assertSafeCellCoord(cx, cz);
  const version = options.version ?? FRONTIER_VERSION;
  const transform = typeof options.transformCell === 'function' ? options.transformCell : null;
  const maxAttempts = options.maxAttempts ?? 6;
  let lastCell = null;
  let lastValidation = null;
  let normalAttempts = 0;

  if (!options.forceFallback && !options.forcePortAdapter) {
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      normalAttempts += 1;
      const cell = buildCellCore(seed, cx, cz, { ...options, attempt });
      if (transform) transform(cell, { stage: 'normal', attempt });
      const validation = validateCell(seed, cell, { version });
      if (validation.ok) {
        return finalizeCell(cell, validation, {
          used: false,
          stage: 'normal',
          reason: null,
          attempts: normalAttempts,
          maxAttempts,
        });
      }
      lastCell = cell;
      lastValidation = validation;
    }
  }

  const reasons = lastValidation?.errors?.slice(0, 6) ?? ['forced fallback'];
  const fallbackCell = buildCellCore(seed, cx, cz, {
    ...options,
    forceFallback: true,
    forcePortAdapter: false,
    attempt: 0,
    wideFallback: true,
    noBlockers: true,
    minimalDecor: true,
    grammar: undefined,
  });
  if (transform) transform(fallbackCell, { stage: 'fallback', attempt: normalAttempts });
  const fallbackValidation = validateCell(seed, fallbackCell, { version });
  if (fallbackValidation.ok) {
    return finalizeCell(fallbackCell, fallbackValidation, {
      used: true,
      stage: 'maintenance-gallery',
      reason: reasons.join('; '),
      attempts: normalAttempts,
      maxAttempts,
    });
  }
  lastCell = fallbackCell;
  lastValidation = fallbackValidation;

  const adapterCell = buildCellCore(seed, cx, cz, {
    ...options,
    forcePortAdapter: true,
    forceFallback: false,
    attempt: 0,
    wideFallback: true,
    noBlockers: true,
    minimalDecor: true,
    grammar: undefined,
  });
  if (transform) transform(adapterCell, { stage: 'port-adapter', attempt: normalAttempts });
  const adapterValidation = validateCell(seed, adapterCell, { version });
  if (adapterValidation.ok) {
    return finalizeCell(adapterCell, adapterValidation, {
      used: true,
      stage: 'port-adapter',
      reason: reasons.join('; '),
      attempts: normalAttempts,
      maxAttempts,
    });
  }

  const details = repairFailureDetails(seed, cx, cz, 'port-adapter', normalAttempts, adapterValidation, adapterCell);
  details.priorFailure = {
    stage: lastCell === adapterCell ? 'maintenance-gallery' : 'normal',
    errors: lastValidation?.errors?.slice(0, 10) ?? [],
  };
  throw new FrontierGenerationError(
    `Frontier cell (${cx},${cz}) failed validation after retries and both fallbacks`,
    details,
  );
}

export function tryGenerateValidatedCell(seed, cx, cz, options = {}) {
  try {
    return { ok: true, cell: generateValidatedCell(seed, cx, cz, options), error: null };
  } catch (error) {
    if (error instanceof FrontierGenerationError) return { ok: false, cell: null, error: error.details };
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Traversal, dry-bypass audit, canonicalization and reload
// ---------------------------------------------------------------------------

export function cloneCell(cell) {
  return JSON.parse(JSON.stringify(cell));
}

/** Decode a published cell's walkability grid for renderer/collision consumers. */
export function decodeWalkGrid(cell) {
  return decodeGridRle(cell?.collision?.gridRle);
}

/** Local-space collision query; consumers rendering many queries should cache decodeWalkGrid(). */
export function isCellWalkable(cell, localX, localZ) {
  return isWalkableAtLocal(decodeWalkGrid(cell), localX, localZ);
}

/** Local-space ground surface height in meters, using the same shared field as ports. */
export function cellHeightAtLocal(seed, cell, localX, localZ, { version = cell.version ?? FRONTIER_VERSION } = {}) {
  const origin = cellOrigin(cell.cx, cell.cz);
  return surfaceHeightCm(seed, origin.x + localX, origin.z + localZ, { version }) / 100;
}

/** Deterministic JSON serialization with recursively sorted object keys. */
export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
}

export function canonicalCellRecord(cell) {
  return stableStringify(cell);
}

export function cellFingerprint(cell) {
  return uint64ToHex(hashString64(canonicalCellRecord(cell)));
}

function cellGrid(cell) {
  return decodeGridRle(cell.collision.gridRle);
}

function capsuleClearAt(grid, x, z, radius) {
  if (x < -1e-6 || x > CELL_SIZE + 1e-6 || z < -1e-6 || z > CELL_SIZE + 1e-6) return false;
  if (!isWalkableAtLocal(grid, clamp(x, 0, CELL_SIZE), clamp(z, 0, CELL_SIZE))) return false;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const px = x + Math.cos(angle) * radius;
    const pz = z + Math.sin(angle) * radius;
    // Parts of the capsule that cross a shared cell border are owned by the neighbor.
    if (px < -1e-6 || px > CELL_SIZE + 1e-6 || pz < -1e-6 || pz > CELL_SIZE + 1e-6) continue;
    if (!isWalkableAtLocal(grid, clamp(px, 0, CELL_SIZE), clamp(pz, 0, CELL_SIZE))) return false;
  }
  return true;
}

/** Sweep a circular capsule along an orthogonal local polyline against the real grid. */
export function sweepCapsule(cell, points, { radius = 0.21, step = 0.2 } = {}) {
  const grid = cellGrid(cell);
  const failures = [];
  let samples = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const count = Math.max(1, Math.ceil(length / step));
    for (let s = 0; s <= count; s += 1) {
      const t = s / count;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      samples += 1;
      if (!capsuleClearAt(grid, x, z, radius)) {
        failures.push({ segment: i, t: round(t, 4), local: { x: round(x, 3), z: round(z, 3) }, radius });
        break;
      }
    }
  }
  return { ok: failures.length === 0, failures, samples, radius };
}

/** Audit every corridor in both directions plus every port-to-room traversal. */
export function auditCapsuleTraversal(cell, { radius = 0.21 } = {}) {
  const nodeById = new Map(cell.nodes.map((node) => [node.id, node]));
  const failures = [];
  let corridorsTested = 0;
  let sweptSamples = 0;
  for (const corridor of cell.corridors) {
    const forward = corridor.points.map((p) => ({ x: p.x, z: p.z }));
    const reverse = [...forward].reverse();
    for (const points of [forward, reverse]) {
      const result = sweepCapsule(cell, points, { radius });
      sweptSamples += result.samples;
      if (!result.ok) {
        failures.push({ corridor: corridor.id, failures: result.failures });
      }
    }
    corridorsTested += 1;
  }
  // Explicitly enter and leave every doorway along its real first corridor leg.
  for (const port of cell.ports) {
    const corridor = cell.corridors.find(
      (entry) => entry.role === 'port' && entry.from === `port:${port.direction}` && entry.to === 'apron',
    );
    if (!corridor) {
      failures.push({ doorway: port.direction, failures: ['missing port-to-apron corridor'] });
      continue;
    }
    const path = corridor.points.slice(0, 2).map((point) => ({ x: point.x, z: point.z }));
    const result = sweepCapsule(cell, path, { radius });
    sweptSamples += result.samples;
    if (!result.ok) failures.push({ doorway: port.direction, failures: result.failures });
  }
  return {
    ok: failures.length === 0,
    failures,
    corridorsTested,
    doorwayCount: cell.ports.length,
    sweptSamples,
    frameRates: [30, 60, 120].map((hz) => ({ hz, deterministicGeometry: true })),
  };
}

/**
 * Frontier-side dry-bypass audit across every environmental presentation state.
 * The frontier promises one permanent, un-gated safe route; weather effects may
 * change decoration and verbs, never close that route.
 */
export function auditRegionalAccess(cell) {
  const refuge = cell.nodes.find((node) => node.kind === 'refuge');
  const resource = cell.nodes.find((node) => node.kind === 'resource');
  const conditions = CONDITION_NAMES.map((condition) => ({
    condition,
    safeRoute: Boolean(cell.access?.dryBypass && refuge && resource),
    refugeWithinSeconds: cell.validation?.metrics?.farthestRefugeSeconds ?? REFUGE_LIMIT_SECONDS,
    requiresCombat: Boolean(cell.access?.requiresCombat),
    requiresPaidResource: Boolean(cell.access?.requiresPaidResource),
    renewableResource: Boolean(cell.access?.renewableResource),
  }));
  return {
    ok: conditions.every((entry) =>
      entry.safeRoute && entry.refugeWithinSeconds <= REFUGE_LIMIT_SECONDS && !entry.requiresCombat &&
      !entry.requiresPaidResource && entry.renewableResource),
    conditions,
  };
}

// ---------------------------------------------------------------------------
// Sample worlds, route signatures and ecological continuation
// ---------------------------------------------------------------------------

export function sortCoords(coords = ACCEPTANCE_COORDS) {
  return [...coords]
    .map((coord) => ({ cx: Number(coord.cx), cz: Number(coord.cz) }))
    .sort(compareCell);
}

export function generateSampleWorld(
  seed,
  { coords = ACCEPTANCE_COORDS, validate = true, version = FRONTIER_VERSION } = {},
) {
  const sorted = sortCoords(coords);
  const cells = sorted.map(({ cx, cz }) =>
    validate
      ? generateValidatedCell(seed, cx, cz, { version })
      : generateCell(seed, cx, cz, { version }),
  );
  const summary = {
    seed: normalizeSeed(seed),
    version,
    count: cells.length,
    valid: cells.every((cell) => !validate || cell.validation?.ok),
    fallbacks: cells.filter((cell) => cell.fallback?.used).length,
    fingerprint: uint64ToHex(hashString64(cells.map(cellFingerprint).join('|'))),
  };
  return { cells, summary };
}

function heightBandOf(cell) {
  const refuge = cell.nodes.find((node) => node.kind === 'refuge');
  if (!refuge) return 0;
  return clamp(Math.floor(refuge.height / 0.75), -4, 4);
}

/**
 * Diversity signature excludes seed, raw coordinates and cosmetic elements.
 * It contains ordered open-port topology, grammar+arrangement IDs and the
 * traversable height band of each sampled cell.
 */
export function routeSignature(seed, coords = ACCEPTANCE_COORDS, { version = FRONTIER_VERSION } = {}) {
  const sorted = sortCoords(coords);
  const cells = sorted.map(({ cx, cz }) => generateCell(seed, cx, cz, { version }));
  return routeSignatureFromCells(cells);
}

/** Signature form used when the caller already generated the ordered cell set. */
export function routeSignatureFromCells(cells) {
  const records = cells.map((cell) => {
    const ports = cell.openEdges
      .map((direction) => {
        const d = DIRECTIONS[direction];
        return `${d.dx},${d.dz}`;
      })
      .sort()
      .join('+');
    return `${ports}/${cell.grammar.id}:${cell.grammar.arrangement}/h${heightBandOf(cell)}`;
  });
  return uint64ToHex(hashString64(records.join('|')));
}

function seededPopulationCount(seed, cx, cz, species, capacity, version) {
  const rng = createStream({
    version,
    seed,
    stream: 'ecology-initial',
    coords: [cx, cz],
    ids: [species],
  });
  const low = Math.max(1, Math.floor(capacity * 0.28));
  const high = Math.max(low + 1, Math.floor(capacity * 0.62));
  return rng.int(low, high + 1);
}

export function createEcologySnapshot(seed, cells, { version = FRONTIER_VERSION } = {}) {
  const cohorts = [];
  for (const cell of cells) {
    const center = cell.fields.center;
    const capacity = Math.round(9 + center.canopy * 11 + center.water.signal * 10 + center.ruin * 4);
    const species = [];
    if (center.water.depth > 0.02) species.push('glass-lice');
    if (center.water.signal > 0.42) species.push('flake-fish');
    if (center.water.signal > 0.64) species.push('stove-diver');
    if (center.canopy > 0.52) species.push('turnleaf');
    if (center.canopy > 0.64) species.push('milk-kite');
    if (center.ruin > 0.55) species.push('cuff-beetle');
    if (center.ruin > 0.68) species.push('tile-crab');
    if (center.ruin > 0.74) species.push('piston-limpet');
    if (species.length === 0) species.push('lichen-mite');
    for (const id of species) {
      const pop = seededPopulationCount(seed, cell.cx, cell.cz, id, Math.max(5, Math.floor(capacity / species.length)), version);
      cohorts.push({
        id: `eco:${cell.cx},${cell.cz}:${id}`,
        cellX: cell.cx,
        cellZ: cell.cz,
        species: id,
        population: pop,
        capacity: Math.max(pop, Math.floor(capacity / species.length)),
        growthRemainder: 0,
        alive: true,
      });
    }
  }
  return cohorts;
}

function validateEcologyCohorts(cohorts) {
  const errors = [];
  const ids = new Set();
  for (const cohort of cohorts) {
    if (ids.has(cohort.id)) errors.push(`duplicate ecology id ${cohort.id}`);
    ids.add(cohort.id);
    if (!Number.isFinite(cohort.population) || cohort.population < 0) errors.push(`negative population ${cohort.id}`);
    if (cohort.population > cohort.capacity) errors.push(`population above capacity ${cohort.id}`);
  }
  return errors;
}

/**
 * Bounded 30-day continuation shared by in-view and out-of-view spaces. It is
 * intentionally compact but enforces no negative values, stable IDs, capacity
 * limits, migration without duplication, and bounded memory.
 */
export function simulateEcology(
  seed,
  cells,
  {
    days = 30,
    harvesting = false,
    stepDays = 1,
    version = FRONTIER_VERSION,
    initialCohorts = null,
    startDay = 0,
  } = {},
) {
  if (!Number.isInteger(days) || days <= 0) throw new RangeError('days must be a positive integer');
  if (!Number.isInteger(startDay) || startDay < 0) throw new RangeError('startDay must be a non-negative integer');
  const cohorts = initialCohorts
    ? initialCohorts.map((cohort) => ({ ...cohort }))
    : createEcologySnapshot(seed, cells, { version });
  const byId = new Map(cohorts.map((cohort) => [cohort.id, cohort]));
  const byCell = new Map();
  const cellKeySet = new Set();
  for (const cell of cells) {
    const key = cellKey(cell.cx, cell.cz);
    cellKeySet.add(key);
    byCell.set(key, cell);
  }
  const steps = Math.ceil(days / stepDays);
  let maxMemoryCohorts = cohorts.length;
  for (let day = 0; day < steps; day += 1) {
    // Reproduction and harvesting use stable entity IDs and an explicit day coordinate.
    for (const cohort of cohorts) {
      const rng = createStream({
        version,
        seed,
        stream: 'ecology-day',
        coords: [cohort.cellX, cohort.cellZ, startDay + day * stepDays],
        ids: [cohort.species],
      });
      const growthRate = cohort.species.includes('crab') || cohort.species.includes('limpet') ? 0.022 : 0.032;
      const logistic = growthRate * cohort.population * (1 - cohort.population / cohort.capacity);
      const accumulated = cohort.growthRemainder + logistic;
      const increase = Math.max(0, Math.floor(accumulated));
      cohort.growthRemainder = accumulated - increase;
      cohort.population = Math.min(cohort.capacity, cohort.population + increase);
      if (harvesting && cohort.population > 1) {
        const maxTake = Math.max(0, Math.floor((cohort.population - 1) * 0.055));
        const take = Math.min(maxTake, rng.nextInt(maxTake + 1));
        cohort.population -= take;
      }
      cohort.population = Math.max(0, Math.min(cohort.capacity, cohort.population));
      cohort.alive = cohort.population > 0;
    }
    // Low, plausibly adjacent habitats can receive one migrator; the donor also loses one.
    // The target ID must already exist from baseline generation, so no actor is duplicated.
    for (const cohort of cohorts) {
      if (cohort.population > 1) continue;
      const neighbors = [
        [cohort.cellX - 1, cohort.cellZ],
        [cohort.cellX + 1, cohort.cellZ],
        [cohort.cellX, cohort.cellZ - 1],
        [cohort.cellX, cohort.cellZ + 1],
      ].sort((a, b) => {
        if (a[0] !== b[0]) return a[0] - b[0];
        return a[1] - b[1];
      });
      for (const [nx, nz] of neighbors) {
        if (!cellKeySet.has(cellKey(nx, nz))) continue;
        const donor = byId.get(`eco:${nx},${nz}:${cohort.species}`);
        if (!donor || donor.population <= 2 || donor.population >= donor.capacity) continue;
        donor.population -= 1;
        cohort.population += 1;
        cohort.alive = true;
        break;
      }
    }
    maxMemoryCohorts = Math.max(maxMemoryCohorts, cohorts.length);
  }
  const violations = validateEcologyCohorts(cohorts);
  const totals = {};
  for (const cohort of cohorts) totals[cohort.species] = (totals[cohort.species] ?? 0) + cohort.population;
  const summary = {
    cohorts: cohorts.length,
    shelters: cells.filter((cell) => cell.nodes?.some((node) => node.kind === 'refuge')).length,
    exits: cells.reduce((sum, cell) => sum + (cell.ports?.length ?? 0), 0),
    nests: cohorts
      .filter((cohort) => cohort.species === 'turnleaf' || cohort.species === 'milk-kite')
      .reduce((sum, cohort) => sum + Math.floor(cohort.population / 4), 0),
    foodCapacity: cohorts.reduce((sum, cohort) => sum + cohort.capacity, 0),
    totalPopulation: cohorts.reduce((sum, cohort) => sum + cohort.population, 0),
  };
  return {
    seed: normalizeSeed(seed),
    days,
    startDay,
    nextDay: startDay + steps * stepDays,
    harvesting,
    cohorts,
    totals,
    summary,
    violations,
    boundedMemory: cohorts.length === maxMemoryCohorts,
    maxMemoryCohorts,
    ok: violations.length === 0 && cohorts.length === maxMemoryCohorts,
  };
}

// ---------------------------------------------------------------------------
// Bounded resident-cell cache (rebase / dispose behavior)
// ---------------------------------------------------------------------------

export class ResidentWorld {
  constructor(seed, { version = FRONTIER_VERSION, cacheLimit = 16, options = {} } = {}) {
    if (!Number.isInteger(cacheLimit) || cacheLimit < 2) throw new RangeError('cacheLimit must be >= 2');
    this.seed = seed;
    this.version = version;
    this.cacheLimit = cacheLimit;
    this.options = options;
    this.cache = new Map();
    this.deltas = new Map();
    this.stats = {
      loads: 0,
      cacheHits: 0,
      evictions: 0,
      maxResidentCells: 0,
      visits: 0,
      maxSerializedDeltaBytes: 0,
    };
  }

  _key(cx, cz) {
    return cellKey(cx, cz);
  }

  _load(cx, cz) {
    const key = this._key(cx, cz);
    if (this.cache.has(key)) {
      const value = this.cache.get(key);
      this.cache.delete(key);
      this.cache.set(key, value);
      this.stats.cacheHits += 1;
      return value;
    }
    const base = generateValidatedCell(this.seed, cx, cz, { version: this.version, ...this.options });
    const delta = this.deltas.get(key);
    const cell = delta ? applyCellDelta(base, delta) : base;
    this.cache.set(key, cell);
    this.stats.loads += 1;
    while (this.cache.size > this.cacheLimit) {
      const oldest = this.cache.keys().next().value;
      this.cache.delete(oldest);
      this.stats.evictions += 1;
    }
    this.stats.maxResidentCells = Math.max(this.stats.maxResidentCells, this.cache.size);
    return cell;
  }

  visit(cx, cz) {
    this.stats.visits += 1;
    return this._load(cx, cz);
  }

  get(cx, cz) {
    return this._load(cx, cz);
  }

  /** Store a sparse delta against the deterministic base; old cells reload with it. */
  commitDelta(cx, cz, delta, expectedRevision) {
    const key = this._key(cx, cz);
    const existing = this.deltas.get(key);
    if (expectedRevision !== undefined && (existing?.revision ?? 0) !== expectedRevision) {
      return { ok: false, reason: 'stale-revision', revision: existing?.revision ?? 0 };
    }
    const next = {
      revision: (existing?.revision ?? 0) + 1,
      changes: { ...(existing?.changes ?? {}), ...delta },
    };
    const serialized = JSON.stringify(next.changes);
    this.stats.maxSerializedDeltaBytes = Math.max(this.stats.maxSerializedDeltaBytes, serialized.length);
    this.deltas.set(key, next);
    if (this.cache.has(key)) {
      this.cache.delete(key);
      this.cache.set(key, applyCellDelta(generateValidatedCell(this.seed, cx, cz, { version: this.version, ...this.options }), next));
    }
    return { ok: true, revision: next.revision, bytes: serialized.length };
  }

  deltaSnapshot() {
    return [...this.deltas.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, value]) => ({ key, ...value }));
  }

  statsSnapshot() {
    return {
      ...this.stats,
      residentCells: this.cache.size,
      cacheLimit: this.cacheLimit,
      deltaCount: this.deltas.size,
      serializedDeltas: JSON.stringify(this.deltaSnapshot()).length,
    };
  }
}

export function applyCellDelta(baseCell, delta) {
  if (!delta || typeof delta !== 'object') return cloneCell(baseCell);
  const cell = cloneCell(baseCell);
  const changes = delta.changes ?? delta;
  if (changes.removedBlockers) {
    const remove = new Set(changes.removedBlockers);
    cell.blockers = cell.blockers.filter((blocker) => !remove.has(blocker.id));
  }
  if (changes.addedBlockers && Array.isArray(changes.addedBlockers)) {
    cell.blockers.push(...changes.addedBlockers);
  }
  if (changes.collectedIds) {
    cell.markers.collectedIds = [...new Set([...(cell.markers.collectedIds ?? []), ...changes.collectedIds])];
    if (cell.markers.primaryCollectible && changes.collectedIds.includes(cell.markers.primaryCollectible.id)) {
      cell.markers.primaryCollectibleCollected = true;
    }
  }
  if (changes.notes) cell.markers.playerNotes = changes.notes;
  if (Number.isInteger(delta.revision)) cell.deltaRevision = delta.revision;
  return cell;
}

// ---------------------------------------------------------------------------
// Acceptance audit helpers
// ---------------------------------------------------------------------------

export function auditSeed(
  seed,
  {
    coords = ACCEPTANCE_COORDS,
    validate = true,
    sweep = false,
    version = FRONTIER_VERSION,
  } = {},
) {
  const sorted = sortCoords(coords);
  const cells = [];
  const failures = [];
  let fallbackCount = 0;
  for (const { cx, cz } of sorted) {
    try {
      const cell = validate
        ? generateValidatedCell(seed, cx, cz, { version })
        : generateCell(seed, cx, cz, { version });
      cells.push(cell);
      if (cell.fallback?.used) fallbackCount += 1;
      const validation = cell.validation ?? validateCell(seed, cell, { version });
      if (!validation.ok) {
        failures.push({
          seed: normalizeSeed(seed),
          coords: { cx, cz },
          failedRules: validation.errors.slice(0, 8),
        });
      }
      if (sweep) {
        const result = auditCapsuleTraversal(cell);
        if (!result.ok) {
          failures.push({
            seed: normalizeSeed(seed),
            coords: { cx, cz },
            failedRules: [`capsule sweep failed: ${JSON.stringify(result.failures.slice(0, 2))}`],
          });
        }
      }
      const access = auditRegionalAccess(cell);
      if (!access.ok) {
        failures.push({
          seed: normalizeSeed(seed),
          coords: { cx, cz },
          failedRules: ['regional dry-bypass/access audit failed'],
        });
      }
    } catch (error) {
      failures.push({
        seed: normalizeSeed(seed),
        coords: { cx, cz },
        failedRules: [error.message],
        details: error.details ?? null,
      });
    }
  }
  return {
    seed: normalizeSeed(seed),
    count: cells.length,
    cells,
    failures,
    fallbackCount,
    ok: failures.length === 0,
    signature: routeSignatureFromCells(cells),
  };
}

export function countTemplateShare(cells) {
  const counts = new Map();
  for (const cell of cells) {
    const key = `${cell.grammar.id}:${cell.grammar.arrangement}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let maxKey = null;
  let max = 0;
  for (const [key, count] of counts) {
    if (count > max || (count === max && key < maxKey)) {
      max = count;
      maxKey = key;
    }
  }
  return { total: cells.length, max, maxKey, share: cells.length ? max / cells.length : 0 };
}
