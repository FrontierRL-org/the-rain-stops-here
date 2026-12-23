#!/usr/bin/env node
/**
 * Live OpenWorld geometry, traversal and visual audit.
 *
 * Reproduce against the already-running local build:
 *   node tools/audit-world.mjs
 *
 * Optional environment:
 *   RAIN_AUDIT_URL=http://127.0.0.1:4312
 *   LOCAL_BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
 */

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = resolve(process.cwd());
const BASE_URL = (process.env.RAIN_AUDIT_URL || 'http://127.0.0.1:4312').replace(/\/+$/, '');
const CHROME_PATH = process.env.LOCAL_BROWSER || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const REPORT_PATH = resolve(ROOT, 'proof/openworld-audit.json');
const CONTACT_SHEET_PATH = resolve(ROOT, 'proof/openworld-contact-sheet.png');
const VIEWPORT = Object.freeze({ width: 1366, height: 768 });

const CONFIG = Object.freeze({
  bfsStep: 0.25,
  connectorSampleStep: 0.30,
  connectorEndpointTolerance: 0.75,
  groundTolerance: 0.05,
  significantPropAxis: 0.15,
  significantPropVolume: 0.25,
  significantActorVolume: 0.10,
  significantActorAxis: 0.05,
});

const SOURCE_FILES = Object.freeze([
  'site/src/render/open-world.js',
  'site/src/render/game-render.js',
  'site/src/render/region-kit.js',
  'site/src/render/asset-kit.js',
  'site/src/content/anchors.js',
  'site/src/content/world.js',
]);

function sha256Buffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function sha256File(relativePath) {
  return sha256Buffer(readFileSync(resolve(ROOT, relativePath)));
}

function sourceLines(relativePath) {
  return readFileSync(resolve(ROOT, relativePath), 'utf8').split(/\r?\n/);
}

function findLine(relativePath, regex, afterRegex = null) {
  const lines = sourceLines(relativePath);
  let start = 0;
  if (afterRegex) {
    const after = lines.findIndex((line) => afterRegex.test(line));
    if (after >= 0) start = after;
  }
  for (let i = start; i < lines.length; i += 1) {
    if (regex.test(lines[i])) return i + 1;
  }
  return null;
}

function locate(relativePath, line, note = undefined) {
  return {
    file: relativePath,
    line,
    reference: line ? `${relativePath}:${line}` : relativePath,
    ...(note ? { note } : {}),
  };
}

/**
 * Runs entirely in the live browser so it inspects the same GameRenderer,
 * OpenWorld, Three.js scene graph and region modules a player is using.
 */
async function inPageAudit(config) {
  const THREE = await import('three');
  const { WORLD_LAYOUT, REGION_WALK_AREAS } = await import('/src/render/open-world.js');
  const { ANCHOR_FALLBACKS } = await import('/src/content/anchors.js');
  const app = window.__rainApp;
  const renderer = app.renderer;
  const world = renderer.world;
  const state = app.state;
  const regionIds = Object.keys(WORLD_LAYOUT);
  const allState = { world: { unlocked: [...regionIds] } };
  world.updateAccess(allState, true);
  world.root.updateMatrixWorld(true);

  const round = (value, digits = 3) => {
    const factor = 10 ** digits;
    return Math.round(Number(value) * factor) / factor;
  };

  function polylineMetrics(points, x, z) {
    let best = Infinity;
    let bestY = 0;
    let bestPoint = null;
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1];
      const b = points[i];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len2 = dx * dx + dz * dz;
      const u = len2 > 1e-9 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2)) : 0;
      const px = a[0] + dx * u;
      const pz = a[1] + dz * u;
      const distance = Math.hypot(x - px, z - pz);
      if (distance < best) {
        best = distance;
        bestY = (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * u;
        bestPoint = [px, pz];
      }
    }
    return { dist: best, y: bestY, point: bestPoint };
  }

  function rectContains(rect, x, z, pad = 0) {
    return x >= rect.minX - pad && x <= rect.maxX + pad && z >= rect.minZ - pad && z <= rect.maxZ + pad;
  }

  function localBaseWalkable(regionId, x, z) {
    const layout = WORLD_LAYOUT[regionId];
    const lx = x - layout.x;
    const lz = z - layout.z;
    if (!REGION_WALK_AREAS[regionId].some((rect) => rectContains(rect, lx, lz, 0.05))) return false;
    if (world.obstacleAt(regionId, lx, lz)) return false;
    if (world.decorObstacleAt(regionId, x, z)) return false;
    return true;
  }

  function localWalkable(regionId, x, z, includeLinks = true) {
    if (localBaseWalkable(regionId, x, z)) return true;
    if (!includeLinks) return false;
    for (const link of world.localLinks) {
      if (link.region !== regionId) continue;
      if (polylineMetrics(link.points, x, z).dist <= link.width / 2 - 0.26) return true;
    }
    return false;
  }

  function localBfs(regionId, step, includeLinks = true) {
    const layout = WORLD_LAYOUT[regionId];
    const rects = REGION_WALK_AREAS[regionId];
    let minX = Math.min(...rects.map((rect) => rect.minX)) - 10;
    let maxX = Math.max(...rects.map((rect) => rect.maxX)) + 10;
    let minZ = Math.min(...rects.map((rect) => rect.minZ)) - 10;
    let maxZ = Math.max(...rects.map((rect) => rect.maxZ)) + 10;
    for (const link of world.localLinks) {
      if (link.region !== regionId) continue;
      for (const point of link.points) {
        minX = Math.min(minX, point[0] - layout.x - 3);
        maxX = Math.max(maxX, point[0] - layout.x + 3);
        minZ = Math.min(minZ, point[1] - layout.z - 3);
        maxZ = Math.max(maxZ, point[1] - layout.z + 3);
      }
    }
    const snap = (value) => Math.round(value / step) * step;
    let start = {
      x: snap(world.safeSpawns[regionId].x),
      z: snap(world.safeSpawns[regionId].z),
    };
    if (!localWalkable(regionId, start.x, start.z, includeLinks)) start = { ...world.safeSpawns[regionId] };
    const key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`;
    const queue = [[start.x, start.z]];
    const seen = new Map([[key(start.x, start.z), [start.x, start.z]]]);
    let head = 0;
    while (head < queue.length) {
      const [x, z] = queue[head];
      head += 1;
      for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const nx = round(x + dx, 6);
        const nz = round(z + dz, 6);
        if (nx < layout.x + minX || nx > layout.x + maxX || nz < layout.z + minZ || nz > layout.z + maxZ) continue;
        const k = key(nx, nz);
        if (seen.has(k)) continue;
        if (!localWalkable(regionId, nx, nz, includeLinks)) continue;
        seen.set(k, [nx, nz]);
        queue.push([nx, nz]);
      }
    }
    return queue;
  }

  function nearestPoint(points, x, z) {
    let bestDistance = Infinity;
    let best = null;
    for (const point of points) {
      const distance = Math.hypot(point[0] - x, point[1] - z);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = point;
      }
    }
    return {
      distance: round(bestDistance, 3),
      point: best ? { x: round(best[0], 3), z: round(best[1], 3) } : null,
    };
  }

  function chainVisible(object, root) {
    let current = object;
    while (current) {
      if (current.visible === false) return false;
      if (current === root) break;
      current = current.parent;
    }
    return true;
  }

  function visibleMeshBoxes(object, root) {
    object.updateWorldMatrix(true, true);
    const boxes = [];
    object.traverse((child) => {
      if (!child.isMesh || !chainVisible(child, root)) return;
      const box = new THREE.Box3().setFromObject(child);
      if (!box.isEmpty()) boxes.push(box);
    });
    return boxes;
  }

  function unionBoxes(boxes) {
    const result = new THREE.Box3();
    for (const box of boxes) result.union(box);
    return result;
  }

  function boxIntersection(a, b) {
    const dx = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
    const dy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
    const dz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
    return {
      ox: round(dx, 4),
      oy: round(dy, 4),
      oz: round(dz, 4),
      volume: dx > 0 && dy > 0 && dz > 0 ? round(dx * dy * dz, 4) : 0,
    };
  }

  function meshContactStats(boxesA, boxesB) {
    let hits = 0;
    let maxVolume = 0;
    let maxOverlap = null;
    for (const a of boxesA) {
      for (const b of boxesB) {
        const overlap = boxIntersection(a, b);
        if (overlap.ox > 0.02 && overlap.oy > 0.02 && overlap.oz > 0.02) {
          hits += 1;
          if (overlap.volume > maxVolume) {
            maxVolume = overlap.volume;
            maxOverlap = overlap;
          }
        }
      }
    }
    return {
      meshBoxHits: hits,
      maxMeshBoxVolume: maxVolume,
      maxMeshOverlap: maxOverlap,
    };
  }

  const bfsFull = {};
  const bfsBase = {};
  for (const regionId of regionIds) {
    bfsFull[regionId] = localBfs(regionId, config.bfsStep, true);
    bfsBase[regionId] = localBfs(regionId, config.bfsStep, false);
  }

  // ------------------------------------------------------------------ spawns
  const spawns = [];
  for (const regionId of regionIds) {
    const layout = WORLD_LAYOUT[regionId];
    const spawn = world.safeSpawns[regionId];
    const lx = spawn.x - layout.x;
    const lz = spawn.z - layout.z;
    const groundY = world.groundHeightAt(spawn.x, spawn.z);
    const localAtSpawn = world.regionAt(spawn.x, spawn.z);
    const obstacle = world.obstacleAt(regionId, lx, lz);
    const decor = world.decorObstacleAt(regionId, spawn.x, spawn.z);
    spawns.push({
      region: regionId,
      x: round(spawn.x, 3),
      z: round(spawn.z, 3),
      localX: round(lx, 3),
      localZ: round(lz, 3),
      groundY: round(groundY, 3),
      surfaceY: round(world.surfaceHeights[regionId], 3),
      regionAt: localAtSpawn,
      walkable: world.isWalkable(spawn.x, spawn.z, allState),
      localWalkable: localWalkable(regionId, spawn.x, spawn.z, true),
      obstacle: obstacle ? `${obstacle.anchorId ?? obstacle.region}:${obstacle.radius}` : null,
      decorObstacle: Boolean(decor),
      ok: world.isWalkable(spawn.x, spawn.z, allState) &&
        localAtSpawn === regionId && !obstacle && !decor,
    });
  }

  // ----------------------------------------------------------------- anchors
  const rendererAnchorKeys = Object.keys(renderer.anchors || {});
  const worldAnchorKeys = Object.keys(world.anchors || {});
  const anchorRows = [];
  for (const regionId of regionIds) {
    for (const anchor of Object.values(world.anchorsByRegion.get(regionId) || {})) {
      const nearest = nearestPoint(bfsFull[regionId], anchor.x, anchor.z);
      anchorRows.push({
        key: `${regionId}:${anchor.anchorId}`,
        region: regionId,
        anchorId: anchor.anchorId,
        x: round(anchor.x, 3),
        z: round(anchor.z, 3),
        radius: round(anchor.radius, 3),
        nearestWalkableDistance: nearest.distance,
        nearestWalkablePoint: nearest.point,
        ok: nearest.distance <= anchor.radius + 1e-6,
      });
    }
  }
  const expectedAnchorKeys = anchorRows.map((row) => row.key).sort();
  const rendererAnchorKeying = {
    rendererCount: rendererAnchorKeys.length,
    worldCount: worldAnchorKeys.length,
    expectedCount: expectedAnchorKeys.length,
    sameObject: renderer.anchors === world.anchors,
    allGloballyKeyed: rendererAnchorKeys.every((key) => {
      const [region, anchorId, ...rest] = key.split(':');
      return regionIds.includes(region) && Boolean(anchorId) && rest.length === 0;
    }),
    keysExactlyMatch: JSON.stringify([...rendererAnchorKeys].sort()) === JSON.stringify(expectedAnchorKeys),
    rendererMatchesWorldEntries: rendererAnchorKeys.every((key) => renderer.anchors[key] === world.anchors[key]),
    ok: rendererAnchorKeys.length === expectedAnchorKeys.length &&
      rendererAnchorKeys.every((key) => {
        const [region, anchorId, ...rest] = key.split(':');
        return regionIds.includes(region) && Boolean(anchorId) && rest.length === 0;
      }) &&
      JSON.stringify([...rendererAnchorKeys].sort()) === JSON.stringify(expectedAnchorKeys),
  };

  const fallbackAnchorKeys = [];
  for (const [regionId, anchors] of Object.entries(ANCHOR_FALLBACKS)) {
    for (const anchorId of Object.keys(anchors)) fallbackAnchorKeys.push(`${regionId}:${anchorId}`);
  }
  const liveAnchorSet = new Set(rendererAnchorKeys);
  const missingFallbackAliases = fallbackAnchorKeys.filter((key) => !liveAnchorSet.has(key)).sort();

  // --------------------------------------------------------------- connectors
  function resampleConnector(conn, step) {
    const samples = [];
    for (let i = 1; i < conn.points.length; i += 1) {
      const a = conn.points[i - 1];
      const b = conn.points[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.max(1, Math.ceil(length / step));
      for (let s = 0; s < count; s += 1) {
        const t = s / count;
        samples.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    const last = conn.points[conn.points.length - 1];
    samples.push([last[0], last[1]]);
    return samples;
  }

  const connectorRows = [];
  for (const conn of [...world.connections, ...world.localLinks]) {
    const samples = resampleConnector(conn, config.connectorSampleStep);
    const misses = [];
    for (let i = 0; i < samples.length; i += 1) {
      const [x, z] = samples[i];
      if (!world.isWalkable(x, z, allState)) {
        misses.push({ index: i, x: round(x, 3), z: round(z, 3) });
      }
    }
    const startPoint = conn.points[0];
    const endPoint = conn.points[conn.points.length - 1];
    const internal = Boolean(conn.internal);
    let startNearest;
    let endNearest;
    let startComponent = false;
    let endComponent = false;
    let startAnchorZones = [];
    let endAnchorZones = [];
    if (internal) {
      startNearest = nearestPoint(bfsBase[conn.region], startPoint[0], startPoint[1]);
      endNearest = nearestPoint(bfsBase[conn.region], endPoint[0], endPoint[1]);
      startAnchorZones = Object.values(world.anchorsByRegion.get(conn.region) || {})
        .filter((anchor) => Math.hypot(anchor.x - startPoint[0], anchor.z - startPoint[1]) <= anchor.radius)
        .map((anchor) => anchor.anchorId);
      endAnchorZones = Object.values(world.anchorsByRegion.get(conn.region) || {})
        .filter((anchor) => Math.hypot(anchor.x - endPoint[0], anchor.z - endPoint[1]) <= anchor.radius)
        .map((anchor) => anchor.anchorId);
      startComponent = startNearest.distance <= config.connectorEndpointTolerance || startAnchorZones.length > 0;
      endComponent = endNearest.distance <= config.connectorEndpointTolerance || endAnchorZones.length > 0;
    } else {
      startNearest = nearestPoint(bfsFull[conn.a], startPoint[0], startPoint[1]);
      endNearest = nearestPoint(bfsFull[conn.b], endPoint[0], endPoint[1]);
      startComponent = startNearest.distance <= config.connectorEndpointTolerance;
      endComponent = endNearest.distance <= config.connectorEndpointTolerance;
    }
    const startWalkable = world.isWalkable(startPoint[0], startPoint[1], allState);
    const endWalkable = world.isWalkable(endPoint[0], endPoint[1], allState);
    connectorRows.push({
      id: conn.id,
      internal,
      kind: conn.kind || (internal ? 'internal' : 'external'),
      a: internal ? conn.region : conn.a,
      b: internal ? conn.region : conn.b,
      width: conn.width,
      pointCount: conn.points.length,
      sampleCount: samples.length,
      missCount: misses.length,
      firstMisses: misses.slice(0, 5),
      centerlineWalkable: misses.length === 0,
      start: {
        x: round(startPoint[0], 3),
        z: round(startPoint[1], 3),
        walkable: startWalkable,
        componentDistance: startNearest.distance,
        nearestComponentPoint: startNearest.point,
        anchorZones: startAnchorZones,
        linked: startWalkable && startComponent,
      },
      end: {
        x: round(endPoint[0], 3),
        z: round(endPoint[1], 3),
        walkable: endWalkable,
        componentDistance: endNearest.distance,
        nearestComponentPoint: endNearest.point,
        anchorZones: endAnchorZones,
        linked: endWalkable && endComponent,
      },
      points: conn.points.map((point) => [round(point[0], 2), round(point[1], 2)]),
      ok: misses.length === 0 && startWalkable && endWalkable && startComponent && endComponent,
    });
  }

  // ------------------------------------------------------------ Purl grounding
  renderer.scene.updateMatrixWorld(true);
  const originalPurlPosition = renderer.purl.position.clone();
  const originalPurlYaw = renderer.purl.rotation.y;
  const purlGrounding = [];
  for (const row of spawns) {
    const ground = world.groundHeightAt(row.x, row.z);
    renderer.purl.position.set(row.x, ground + 0.025, row.z);
    renderer.purl.rotation.y = 0;
    renderer.purl.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(renderer.purl);
    const size = box.getSize(new THREE.Vector3());
    const clearance = box.min.y - ground;
    purlGrounding.push({
      region: row.region,
      rootY: round(renderer.purl.position.y, 3),
      groundY: round(ground, 3),
      minY: round(box.min.y, 3),
      clearance: round(clearance, 3),
      height: round(size.y, 3),
      grounded: Math.abs(clearance) <= config.groundTolerance,
    });
  }
  renderer.purl.position.copy(originalPurlPosition);
  renderer.purl.rotation.y = originalPurlYaw;
  renderer.purl.updateMatrixWorld(true);

  // ------------------------------------------------------ resident staging audit
  const originalState = state;
  const stateSnapshot = JSON.parse(JSON.stringify(originalState));
  const residentVariantSpecs = [
    {
      variant: 'station',
      setup(s) {
        s.station.hatchKnocked = true;
        s.residents.fen.state = 'resident';
        s.residents.fen.active = true;
        s.residents.fen.location = 'station';
        s.residents.rill.state = 'resident';
        s.residents.rill.active = true;
        s.residents.rill.trust = 1;
        s.story.V.cursor = 4;
        s.story.I.cursor = 2;
      },
    },
    {
      variant: 'ward',
      setup(s) {
        s.residents.fen.state = 'traveling';
        s.residents.fen.active = true;
        s.residents.fen.location = 'ward';
        s.story.I.cursor = 2;
        s.clues.invitation = true;
      },
    },
    {
      variant: 'canopy',
      setup(s) {
        s.residents.rill.state = 'traveling';
        s.residents.rill.active = true;
        s.residents.rill.trust = 1;
        s.story.III.cursor = 0;
      },
    },
    {
      variant: 'orchard',
      setup(s) {
        s.story.IV.cursor = 1;
      },
    },
  ];

  const residentRows = [];
  const residentExpected = [
    ['ilex', 'station'],
    ['fen', 'station'],
    ['rill', 'station'],
    ['spindle', 'station'],
    ['fen', 'ward'],
    ['spindle', 'ward'],
    ['rill', 'canopy'],
    ['sedge', 'orchard'],
  ];

  function resetResidentState(s) {
    s.station.hatchKnocked = false;
    s.story.I.cursor = 0;
    s.story.II.cursor = 0;
    s.story.III.cursor = 0;
    s.story.IV.cursor = 0;
    s.story.V.cursor = 0;
    s.clues.invitation = false;
    s.orchard.sedgePresent = false;
    for (const resident of Object.values(s.residents)) {
      resident.state = 'traveling';
      resident.active = false;
      resident.trust = 0;
    }
  }

  for (const spec of residentVariantSpecs) {
    const variantState = JSON.parse(JSON.stringify(stateSnapshot));
    resetResidentState(variantState);
    spec.setup(variantState);
    renderer.refreshResidents(variantState);
    renderer.rootActors.updateMatrixWorld(true);
    for (const [id, group] of renderer.residents) {
      group.userData.animate?.(0);
      group.updateMatrixWorld(true);
      const layout = WORLD_LAYOUT[group.userData.region];
      const x = group.position.x;
      const z = group.position.z;
      const lx = x - layout.x;
      const lz = z - layout.z;
      const ground = world.groundHeightAt(x, z);
      const box = new THREE.Box3().setFromObject(group);
      const size = box.getSize(new THREE.Vector3());
      const clearance = box.min.y - ground;
      residentRows.push({
        id,
        variant: spec.variant,
        region: group.userData.region,
        x: round(x, 3),
        z: round(z, 3),
        localX: round(lx, 3),
        localZ: round(lz, 3),
        groundY: round(ground, 3),
        rootY: round(group.position.y, 3),
        minY: round(box.min.y, 3),
        clearance: round(clearance, 3),
        size: { x: round(size.x, 3), y: round(size.y, 3), z: round(size.z, 3) },
        walkable: world.isWalkable(x, z, allState),
        obstacle: Boolean(world.obstacleAt(group.userData.region, lx, lz)),
        decorObstacle: Boolean(world.decorObstacleAt(group.userData.region, x, z)),
      });
    }
  }
  // Restore the resident map used by the live page.
  renderer.refreshResidents(originalState);
  const actualResidentPairs = new Set(residentRows.map((row) => `${row.id}:${row.region}`));
  const missingExpectedResidents = residentExpected
    .filter(([id, region]) => !actualResidentPairs.has(`${id}:${region}`))
    .map(([id, region]) => `${id}:${region}`);

  // --------------------------------------------------------- static region props
  const livingHabitatNames = new Set([
    'Sailback', 'Cuff beetle', 'Tile crab', 'Keelback', 'Stove diver', 'Bridle', 'Velvet awl',
    'Mirror moth', 'Piston limpet', 'Cartographer snail', 'Milk kite', 'Leaf fish',
    'Ember coast diver', 'Three-fan filter feeder',
  ]);
  const worldShellNames = {
    _common: [
      'Arch', 'Waterfall', 'Flooded dwelling', 'Moving ice floe',
    ],
    station: ['Raised station platform', 'Broken botanical canopy', 'Far answering balcony', 'Steps'],
    ward: ['Upper arcade', 'Ward approach', 'Maintenance bore', 'Grounded floating roof'],
    canopy: ['Broken elevated viaduct', 'Great canopy trunk'],
    lungworks: ['Immense pipe', 'Pressure mine mouth'],
    salt: ['Fluted salt column', 'Inverted pink fan', 'Dry municipal pool'],
    orchard: [],
    engine: ['Hydraulic weather deck', 'District-sized ascent ring', 'Gallery bridge'],
    sound: ['Outer Sound shore', 'Drying kelp line'],
    northIce: [],
    southCoast: ['Grounded glacier shelf', 'Basalt colony shore', 'Slick colony channel'],
  };

  const explicitAllowRules = [
    {
      region: 'station',
      a: 'Pressure hatch and drawer',
      b: 'Kettle room',
      id: 'workstation-threshold',
      reason: 'The kettle-room floor slab meets the hatch threshold at the shared workstation corner.',
    },
    {
      region: 'station',
      a: 'Kettle room',
      b: 'Calibration vane supports',
      id: 'aabb-only-clearance',
      reason: 'Only the coarse group bounds touch; the child mesh boxes do not intersect.',
    },
    {
      region: 'station',
      a: 'Bright gutter',
      b: 'Starter garden beds',
      id: 'irrigation-feed-touch',
      reason: 'The gutter visually feeds the bed reservoir at their shared corner.',
    },
    {
      region: 'lungworks',
      a: 'Pressure mine mouth',
      b: 'Immense pipe',
      id: 'pipe-enters-mine',
      reason: 'Authored pressure infrastructure enters the mine mouth; child mesh bounds do not contact.',
    },
    {
      region: 'canopy',
      a: 'Broken elevated viaduct',
      b: 'Great canopy trunk',
      id: 'tree-through-viaduct',
      reason: 'The living canopy trunk is intentionally authored to grow through broken railway masonry.',
    },
    {
      region: 'orchard',
      a: 'Upside-down orchard tree',
      b: 'Seed archive',
      id: 'organic-overgrowth-at-archive-rim',
      reason: 'An upside-down orchard tree grows into the archive rim; only a small crown edge overlaps the solid archive bounds.',
    },
    {
      region: 'orchard',
      a: 'Seed archive',
      b: 'Spare archive drawers',
      id: 'archive-mounted-drawers',
      reason: 'The spare drawers are mounted directly against the archive shell.',
    },
    {
      region: 'orchard',
      a: 'Upside-down orchard tree',
      b: 'Bloom tuner',
      id: 'tree-crown-overhang',
      reason: 'The tree crown overhangs the tuner without a child mesh-box intersection.',
    },
    {
      region: 'orchard',
      a: 'Upside-down orchard tree',
      b: 'Field bench',
      id: 'tree-crown-overhang',
      reason: 'The tree crown overhangs the bench without a child mesh-box intersection.',
    },
  ];
  const allowRuleByPair = new Map();
  for (const rule of explicitAllowRules) {
    const names = [rule.a, rule.b].sort();
    allowRuleByPair.set(`${rule.region}|${names[0]}|${names[1]}`, rule);
  }

  const actorOverlapAllowRules = [
    {
      actor: 'station-spawn',
      prop: 'Bright gutter',
      id: 'minor-foot-edge',
      reason: 'Only the lower foot/edge bounds graze the gutter lip; the spawn visual review shows Purl standing clear.',
    },
    {
      actor: 'spindle',
      prop: 'Station bench',
      id: 'feather-fan-graze',
      reason: 'The wide feather fan lightly grazes the east bench bound while the body and feet remain clear.',
    },
  ];
  const actorAllowMap = new Map(actorOverlapAllowRules.map((rule) => [`${rule.actor}|${rule.prop}`, rule]));

  const props = [];
  const excludedHabitat = [];
  let hiddenOrCarvedGroups = 0;
  for (const regionId of regionIds) {
    const root = world.regions.get(regionId).group;
    root.updateMatrixWorld(true);
    const counts = new Map();
    for (const child of root.children) {
      if (child.type !== 'Group' || !child.name) continue;
      const baseName = child.name;
      counts.set(baseName, (counts.get(baseName) ?? 0) + 1);
      const instanceName = `${baseName}#${counts.get(baseName)}`;
      if (livingHabitatNames.has(baseName)) {
        excludedHabitat.push({ region: regionId, name: instanceName, baseName });
        continue;
      }
      const meshBoxes = visibleMeshBoxes(child, root);
      if (meshBoxes.length === 0) {
        hiddenOrCarvedGroups += 1;
        continue;
      }
      const bounds = unionBoxes(meshBoxes);
      const shellSet = new Set([...worldShellNames._common, ...(worldShellNames[regionId] || [])]);
      props.push({
        region: regionId,
        name: instanceName,
        baseName,
        isWorldShell: shellSet.has(baseName),
        meshBoxes,
        bounds,
        min: bounds.min.clone(),
        max: bounds.max.clone(),
        size: bounds.getSize(new THREE.Vector3()),
      });
    }
  }

  const significantPairs = [];
  const minorTouches = [];
  const worldShellPairs = [];
  let pairsCompared = 0;
  for (let i = 0; i < props.length; i += 1) {
    for (let j = i + 1; j < props.length; j += 1) {
      const a = props[i];
      const b = props[j];
      if (a.region !== b.region) continue;
      pairsCompared += 1;
      const overlap = boxIntersection(a.bounds, b.bounds);
      if (overlap.ox <= 0 || overlap.oy <= 0 || overlap.oz <= 0) continue;
      const minAxis = Math.min(overlap.ox, overlap.oy, overlap.oz);
      const significant = minAxis >= config.significantPropAxis && overlap.volume >= config.significantPropVolume;
      if (!significant) {
        if (overlap.volume >= 0.05) {
          minorTouches.push({
            region: a.region,
            a: a.name,
            b: b.name,
            overlap,
            classification: 'minor-touch-below-threshold',
          });
        }
        continue;
      }
      const names = [a.baseName, b.baseName].sort();
      const rule = allowRuleByPair.get(`${a.region}|${names[0]}|${names[1]}`) || null;
      const record = {
        region: a.region,
        a: a.name,
        b: b.name,
        aBase: a.baseName,
        bBase: b.baseName,
        overlap,
        mesh: meshContactStats(a.meshBoxes, b.meshBoxes),
        classification: 'suspicious',
        rule: null,
      };
      if (rule) {
        record.classification = 'allowlisted-intentional';
        record.rule = { id: rule.id, reason: rule.reason };
        significantPairs.push(record);
      } else if (a.isWorldShell || b.isWorldShell) {
        record.classification = 'allowlisted-world-shell';
        record.rule = {
          id: 'world-shell-overlap',
          reason: 'Ground decks, structural shells, overhead spans, backdrop layers and moving ice matrices intentionally overlap props placed on or in them.',
        };
        worldShellPairs.push(record);
      } else {
        significantPairs.push(record);
      }
    }
  }
  const allowlistedPairs = significantPairs.filter((pair) => pair.classification === 'allowlisted-intentional');
  const suspiciousPairs = significantPairs.filter((pair) => pair.classification === 'suspicious');

  // -------------------------------------------------- actor-to-prop world boxes
  const nonShellPropsByRegion = new Map();
  for (const regionId of regionIds) {
    nonShellPropsByRegion.set(regionId, props.filter((prop) => prop.region === regionId && !prop.isWorldShell));
  }
  const actorPropOverlaps = [];

  function actorOverlaps(actor, regionId, actorBox, actorId) {
    const candidates = [];
    for (const prop of nonShellPropsByRegion.get(regionId) || []) {
      const overlap = boxIntersection(actorBox, prop.bounds);
      if (overlap.ox <= 0.01 || overlap.oy <= 0.01 || overlap.oz <= 0.01) continue;
      const meshHits = prop.meshBoxes.reduce(
        (count, box) => {
          const h = boxIntersection(actorBox, box);
          return count + (h.ox > 0.02 && h.oy > 0.02 && h.oz > 0.02 ? 1 : 0);
        },
        0,
      );
      const rule = actorAllowMap.get(`${actorId}|${prop.baseName}`) || null;
      const significant = Math.min(overlap.ox, overlap.oy, overlap.oz) >= config.significantActorAxis &&
        overlap.volume >= config.significantActorVolume;
      if (overlap.volume < 0.04 && meshHits === 0) continue;
      candidates.push({
        actor,
        region: regionId,
        prop: prop.name,
        propBase: prop.baseName,
        overlap,
        meshHits,
        significant,
        classification: rule ? 'allowlisted-intentional' : significant ? 'suspicious' : 'minor-touch-below-threshold',
        rule: rule ? { id: rule.id, reason: rule.reason } : null,
      });
    }
    candidates.sort((x, y) => y.overlap.volume - x.overlap.volume);
    actorPropOverlaps.push(...candidates);
  }

  for (const row of spawns) {
    const ground = world.groundHeightAt(row.x, row.z);
    const core = new THREE.Box3(
      new THREE.Vector3(row.x - 0.36, ground, row.z - 0.36),
      new THREE.Vector3(row.x + 0.36, ground + 1.05, row.z + 0.36),
    );
    actorOverlaps('Purl', row.region, core, `${row.region}-spawn`);
  }
  for (const resident of residentRows) {
    const layout = WORLD_LAYOUT[resident.region];
    const x = layout.x + resident.localX;
    const z = layout.z + resident.localZ;
    const group = renderer.rootActors.children.find(
      (candidate) =>
        candidate.userData.residentId === resident.id &&
        candidate.userData.region === resident.region &&
        Math.abs(candidate.position.x - x) < 0.05 &&
        Math.abs(candidate.position.z - z) < 0.05,
    );
    // The variant groups were replaced on restore, so reconstruct the same
    // visible local bounds from the recorded size and ground origin.
    const box = new THREE.Box3(
      new THREE.Vector3(
        resident.x - resident.size.x / 2,
        resident.minY,
        resident.z - resident.size.z / 2,
      ),
      new THREE.Vector3(
        resident.x + resident.size.x / 2,
        resident.minY + resident.size.y,
        resident.z + resident.size.z / 2,
      ),
    );
    void group;
    actorOverlaps(`${resident.id}@${resident.region}`, resident.region, box, resident.id);
  }

  return {
    meta: {
      regionIds,
      layout: WORLD_LAYOUT,
      walkAreas: REGION_WALK_AREAS,
      rendererAnchorsKeying: rendererAnchorKeying,
      fallbackAnchors: {
        total: fallbackAnchorKeys.length,
        live: fallbackAnchorKeys.length - missingFallbackAliases.length,
        missingAliases: missingFallbackAliases,
      },
      counts: {
        spawns: spawns.length,
        anchors: anchorRows.length,
        externalConnectors: world.connections.length,
        internalConnectors: world.localLinks.length,
        residentPlacements: residentRows.length,
        residentVariants: residentVariantSpecs.length,
        staticPropsVisible: props.length,
        hiddenOrCarvedGroups,
      },
    },
    spawns,
    anchors: anchorRows,
    connectors: connectorRows,
    purlGrounding,
    residents: {
      rows: residentRows,
      expectedCount: residentExpected.length,
      observedUniqueCount: actualResidentPairs.size,
      missingExpected: missingExpectedResidents,
    },
    staticProps: {
      visibleProps: props.length,
      propCountByRegion: Object.fromEntries(regionIds.map((id) => [
        id,
        props.filter((prop) => prop.region === id).length,
      ])),
      excludedLivingAndHabitat: excludedHabitat,
      worldShellSuppressedPairs: worldShellPairs,
      pairsCompared,
      significantPairs: significantPairs.length,
      allowlistedPairs,
      suspiciousPairs,
      minorTouches,
      rules: {
        significantAxis: config.significantPropAxis,
        significantVolume: config.significantPropVolume,
        worldShellNames,
        explicitAllowRules,
      },
    },
    actorPropOverlaps,
  };
}

async function capturePanels(page, audit) {
  const buffers = new Map();
  const connectorById = new Map(audit.connectors.map((conn) => [conn.id, conn]));
  const spawnById = new Map(audit.spawns.map((row) => [row.region, row]));

  async function prepare(spec) {
    await page.evaluate(async (capture) => {
      const { WORLD_LAYOUT } = await import('/src/render/open-world.js');
      const app = window.__rainApp;
      const state = app.state;
      const layout = WORLD_LAYOUT[capture.region];
      const regions = Object.keys(WORLD_LAYOUT);

      // Reset resident flags to a deterministic baseline.
      state.station.hatchKnocked = false;
      state.story.I.cursor = 0;
      state.story.II.cursor = 0;
      state.story.III.cursor = 0;
      state.story.IV.cursor = 0;
      state.story.V.cursor = 0;
      state.clues.invitation = false;
      state.orchard.sedgePresent = false;
      for (const resident of Object.values(state.residents)) {
        resident.state = 'traveling';
        resident.active = false;
        resident.trust = 0;
      }
      if (capture.preset === 'stationResidents') {
        state.station.hatchKnocked = true;
        state.residents.fen.state = 'resident';
        state.residents.fen.active = true;
        state.residents.fen.location = 'station';
        state.residents.rill.state = 'resident';
        state.residents.rill.active = true;
        state.residents.rill.trust = 1;
        state.story.V.cursor = 4;
        state.story.I.cursor = 2;
      } else if (capture.preset === 'wardResidents') {
        state.residents.fen.state = 'traveling';
        state.residents.fen.active = true;
        state.residents.fen.location = 'ward';
        state.story.I.cursor = 2;
        state.clues.invitation = true;
      } else if (capture.preset === 'canopyResidents') {
        state.residents.rill.state = 'traveling';
        state.residents.rill.active = true;
        state.residents.rill.trust = 1;
      } else if (capture.preset === 'orchardResidents') {
        state.story.IV.cursor = 1;
      }

      state.world.unlocked = [...new Set([...(state.world.unlocked || []), ...regions])];
      app.renderer.world.updateAccess(state, true);
      app.renderer.refreshResidents(state);
      state.player.region = capture.region;
      if (capture.spawn) {
        const safe = app.renderer.world.safeSpawns[capture.region];
        state.player.x = safe.x;
        state.player.z = safe.z;
      } else {
        state.player.x = layout.x + capture.local[0];
        state.player.z = layout.z + capture.local[1];
      }
      app.renderer.focusRegion(capture.region, state, { teleport: false });
      if (capture.span) {
        app.renderer.baseSpan = capture.span;
        app.renderer.cameraSpan = capture.span;
        app.renderer.applyCamera(0);
      }
      app.ui.showHUD(false);
    }, spec);
    await page.waitForTimeout(650);
    return page.locator('#world').screenshot({ type: 'png' });
  }

  const spawnPanels = [];
  for (const regionId of audit.meta.regionIds) {
    const buffer = await prepare({ region: regionId, preset: 'baseline', spawn: true });
    buffers.set(`spawn-${regionId}`, buffer);
    const spawn = spawnById.get(regionId);
    const purl = audit.purlGrounding.find((row) => row.region === regionId);
    spawnPanels.push({
      key: `spawn-${regionId}`,
      title: `${regionId} safe spawn`,
      note: `${spawn.x}, ${spawn.z} m · walkable ${spawn.walkable ? 'yes' : 'NO'} · Purl clearance ${purl.clearance.toFixed(3)} m`,
      badge: regionId === 'southCoast' && audit.actorPropOverlaps.some((row) =>
        row.actor === 'Purl' && row.region === 'southCoast' && row.classification === 'suspicious')
        ? 'VISUAL CHECK'
        : spawn.ok && purl.grounded ? 'OK' : 'FAIL',
      tone: regionId === 'southCoast' && audit.actorPropOverlaps.some((row) =>
        row.actor === 'Purl' && row.region === 'southCoast' && row.classification === 'suspicious')
        ? 'warn'
        : spawn.ok && purl.grounded ? 'ok' : 'bad',
      screenshot: buffer,
    });
  }

  buffers.set('station-residents', await prepare({
    region: 'station', preset: 'stationResidents', local: [1.5, 5.8], span: 17,
  }));
  buffers.set('ward-residents', await prepare({
    region: 'ward', preset: 'wardResidents', local: [-9.0, 3.8], span: 8.5,
  }));
  buffers.set('orchard-residents', await prepare({
    region: 'orchard', preset: 'orchardResidents', local: [7.2, 3.0], span: 9.5,
  }));
  buffers.set('engine-connector', await prepare({
    region: 'engine', preset: 'baseline', local: [0.0, 8.2], span: 16,
  }));
  buffers.set('southCoast-spawn-close', await prepare({
    region: 'southCoast', preset: 'baseline', spawn: true, span: 7.5,
  }));

  const connector = connectorById.get('engine-southCoast');
  const southOverlap = audit.actorPropOverlaps.find((row) =>
    row.actor === 'Purl' && row.region === 'southCoast' && row.classification === 'suspicious');

  const residentPanel = (key, title, filter) => {
    const rows = audit.residents.rows.filter(filter);
    const parts = [...new Set(rows.map((row) =>
      `${row.id} ${row.clearance >= 0 ? '+' : ''}${row.clearance.toFixed(3)}m`))];
    const suspicious = rows.some((row) =>
      row.id !== 'fen' && Math.abs(row.clearance) > CONFIG.groundTolerance);
    return {
      key,
      title,
      note: parts.join(' · '),
      badge: suspicious ? 'FLOAT CHECK' : 'GROUNDED',
      tone: suspicious ? 'warn' : 'ok',
      screenshot: buffers.get(key),
    };
  };

  const panels = [
    ...spawnPanels,
    residentPanel('station-residents', 'Station resident staging', (row) => row.variant === 'station'),
    residentPanel('ward-residents', 'Ward resident staging', (row) => row.variant === 'ward'),
    residentPanel('orchard-residents', 'Orchard Sedge staging', (row) => row.variant === 'orchard'),
    {
      key: 'engine-connector',
      title: 'Engine → SouthCoast connector start',
      note: connector
        ? `start ${connector.start.componentDistance.toFixed(2)} m from Engine local BFS · end ${connector.end.componentDistance.toFixed(2)} m · centerline misses ${connector.missCount}`
        : 'connector missing',
      badge: connector?.ok ? 'CONNECTED' : 'ENDPOINT FAIL',
      tone: connector?.ok ? 'ok' : 'bad',
      screenshot: buffers.get('engine-connector'),
    },
    {
      key: 'southCoast-spawn-close',
      title: 'SouthCoast safe spawn close-up',
      note: southOverlap
        ? `Purl core box overlaps ${southOverlap.prop} by ${southOverlap.overlap.volume} m³`
        : 'No significant Purl/prop box overlap',
      badge: southOverlap ? 'VISUAL CLIPPING' : 'CLEAR',
      tone: southOverlap ? 'bad' : 'ok',
      screenshot: buffers.get('southCoast-spawn-close'),
    },
  ];
  return { panels, buffers };
}

function buildConnectorSchematic(audit) {
  const width = 460;
  const height = 255;
  const bounds = { minX: -112, maxX: 310, minZ: -104, maxZ: 118 };
  const pad = 14;
  const xScale = (width - pad * 2) / (bounds.maxX - bounds.minX);
  const zScale = (height - pad * 2) / (bounds.maxZ - bounds.minZ);
  const tx = (x) => pad + (x - bounds.minX) * xScale;
  const ty = (z) => pad + (z - bounds.minZ) * zScale;

  const regions = audit.meta.regionIds.map((id) => {
    const layout = audit.meta.layout[id];
    const rects = audit.meta.walkAreas[id];
    const minX = layout.x + Math.min(...rects.map((rect) => rect.minX));
    const maxX = layout.x + Math.max(...rects.map((rect) => rect.maxX));
    const minZ = layout.z + Math.min(...rects.map((rect) => rect.minZ));
    const maxZ = layout.z + Math.max(...rects.map((rect) => rect.maxZ));
    return `<g>
      <rect x="${tx(minX).toFixed(1)}" y="${ty(minZ).toFixed(1)}" width="${((maxX - minX) * xScale).toFixed(1)}" height="${((maxZ - minZ) * zScale).toFixed(1)}" rx="3" fill="#23344f" stroke="#48607e" stroke-width="1"/>
      <text x="${tx((minX + maxX) / 2).toFixed(1)}" y="${ty((minZ + maxZ) / 2).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="8.5" fill="#cbd8e8">${id}</text>
    </g>`;
  }).join('');
  const lines = audit.connectors.map((conn) => {
    const points = conn.points.map(([x, z]) => `${tx(x).toFixed(1)},${ty(z).toFixed(1)}`).join(' ');
    const color = conn.ok ? (conn.internal ? '#70d6c2' : '#e2ac52') : '#ff665c';
    const start = conn.points[0];
    const end = conn.points[conn.points.length - 1];
    return `<g>
      <polyline points="${points}" fill="none" stroke="#0d1420" stroke-width="${conn.ok ? 4 : 6}" stroke-linejoin="round" stroke-linecap="round" opacity=".8"/>
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width="${conn.ok ? 2 : 3}" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${tx(start[0]).toFixed(1)}" cy="${ty(start[1]).toFixed(1)}" r="${conn.ok ? 2.4 : 4}" fill="${color}"/>
      <circle cx="${tx(end[0]).toFixed(1)}" cy="${ty(end[1]).toFixed(1)}" r="${conn.ok ? 2.4 : 4}" fill="${color}"/>
      ${conn.ok ? '' : `<text x="${tx(start[0] + 3).toFixed(1)}" y="${ty(start[1] - 2).toFixed(1)}" font-size="8.5" fill="#ff8b82">${conn.id} start +${conn.start.componentDistance.toFixed(2)}m</text>`}
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="100%" role="img" aria-label="Open world connector schematic">
    <rect width="${width}" height="${height}" rx="8" fill="#0d1420"/>
    ${regions}
    ${lines}
  </svg>`;
}

async function renderContactSheet(browser, audit, capture) {
  const sheetPage = await browser.newPage({ viewport: { width: 1960, height: 900 }, deviceScaleFactor: 1 });
  const schematicPanel = {
    key: 'connector-schematic',
    title: '11 external + 3 internal connector topology',
    note: 'Gold = external · teal = internal · red = failing endpoint/local-component link',
    badge: audit.connectors.every((conn) => conn.ok) ? '14/14 LINKED' : `${audit.connectors.filter((conn) => conn.ok).length}/14 LINKED`,
    tone: audit.connectors.every((conn) => conn.ok) ? 'ok' : 'bad',
    schematic: buildConnectorSchematic(audit),
  };
  const panels = [...capture.panels, schematicPanel];
  const cards = panels.map((panel, index) => {
    const imageMarkup = panel.schematic
      ? `<div class="shot schematic">${panel.schematic}</div>`
      : `<img class="shot" alt="${escapeHtml(panel.title)}" src="data:image/png;base64,${panel.screenshot.toString('base64')}">`;
    return `<article class="card">
      <div class="shot-wrap">
        ${imageMarkup}
        <span class="index">${String(index + 1).padStart(2, '0')}</span>
        <span class="badge ${panel.tone}">${escapeHtml(panel.badge)}</span>
      </div>
      <div class="caption">
        <strong>${escapeHtml(panel.title)}</strong>
        <span>${escapeHtml(panel.note)}</span>
      </div>
    </article>`;
  }).join('');

  const badConnectors = audit.connectors.filter((conn) => !conn.ok).length;
  const badSpawns = audit.spawns.filter((row) => !row.ok).length;
  const badAnchors = audit.anchors.filter((row) => !row.ok).length;
  const badResidents = audit.residents.rows.filter((row) => !row.walkable || row.obstacle || row.decorObstacle).length;
  const suspiciousProps = audit.staticProps.suspiciousPairs.length;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 26px 28px 30px; background: #111824; color: #f2dfbb; font-family: Georgia, "Times New Roman", serif; }
    header { display:flex; align-items:flex-end; justify-content:space-between; gap:24px; margin-bottom:18px; border-bottom:1px solid #38475e; padding-bottom:14px; }
    h1 { margin:0; font-size:31px; font-weight:600; letter-spacing:.01em; }
    .sub { margin-top:6px; color:#a9b8c9; font:14px ui-sans-serif, system-ui, sans-serif; }
    .summary { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:7px; max-width:850px; }
    .pill { padding:6px 9px; border-radius:999px; font:700 11px ui-sans-serif, system-ui, sans-serif; letter-spacing:.05em; text-transform:uppercase; background:#263951; color:#e9d3ac; }
    .pill.bad { background:#632d2d; color:#ffc2bb; }
    .pill.ok { background:#21493f; color:#b8f2dc; }
    .grid { display:grid; grid-template-columns:repeat(4, 1fr); gap:15px; }
    .card { min-width:0; background:#1b2638; border:1px solid #34465f; border-radius:10px; overflow:hidden; box-shadow:0 8px 24px rgba(0,0,0,.22); }
    .shot-wrap { position:relative; aspect-ratio:16/9; background:#0b111b; overflow:hidden; }
    .shot { width:100%; height:100%; object-fit:cover; display:block; }
    .shot.schematic { padding:2px; }
    .index { position:absolute; left:8px; top:8px; padding:3px 6px; border-radius:5px; background:rgba(8,13,21,.82); color:#f0dfbd; font:700 11px ui-monospace, monospace; }
    .badge { position:absolute; right:8px; top:8px; padding:4px 7px; border-radius:5px; font:800 10px ui-sans-serif, system-ui, sans-serif; letter-spacing:.06em; }
    .badge.ok { background:#22604d; color:#d2fff0; }
    .badge.warn { background:#725522; color:#ffe1a2; }
    .badge.bad { background:#812f30; color:#ffd5d0; }
    .caption { min-height:54px; padding:8px 10px 9px; display:flex; flex-direction:column; gap:3px; }
    .caption strong { font-size:13px; line-height:1.15; color:#f6e6c7; }
    .caption span { font:10.5px/1.25 ui-sans-serif, system-ui, sans-serif; color:#9fb0c5; }
    footer { margin-top:14px; color:#8194ad; font:10.5px ui-sans-serif, system-ui, sans-serif; display:flex; justify-content:space-between; gap:20px; }
  </style></head><body>
    <header>
      <div>
        <h1>The Rain Stops Here · OpenWorld anatomy</h1>
        <div class="sub">Live rendered contact sheet · QA station seed 612 · ${escapeHtml(new Date().toISOString())}</div>
      </div>
      <div class="summary">
        <span class="pill ${badSpawns ? 'bad' : 'ok'}">${audit.spawns.length - badSpawns}/${audit.spawns.length} spawns walkable</span>
        <span class="pill ${badAnchors ? 'bad' : 'ok'}">${audit.anchors.length - badAnchors}/${audit.anchors.length} anchors reachable</span>
        <span class="pill ${badConnectors ? 'bad' : 'ok'}">${audit.connectors.length - badConnectors}/${audit.connectors.length} connectors linked</span>
        <span class="pill ${badResidents ? 'bad' : 'ok'}">${audit.residents.rows.length - badResidents}/${audit.residents.rows.length} resident stagings walkable</span>
        <span class="pill ${suspiciousProps ? 'bad' : 'ok'}">${suspiciousProps} suspicious prop overlaps</span>
      </div>
    </header>
    <section class="grid">${cards}</section>
    <footer>
      <span>Screenshots are the live Three.js canvas at 1366×768; HUD hidden for geometry inspection.</span>
      <span>World-box audit: 80×80 samples per 50 m frontier cell are separate from this OpenWorld container audit.</span>
    </footer>
  </body></html>`;
  await sheetPage.setContent(html, { waitUntil: 'load' });
  await sheetPage.evaluate(async () => {
    await document.fonts?.ready;
    await Promise.all([...document.images].map((image) => image.complete
      ? Promise.resolve()
      : new Promise((resolveImage, rejectImage) => {
          image.addEventListener('load', resolveImage, { once: true });
          image.addEventListener('error', rejectImage, { once: true });
        })));
  });
  await sheetPage.screenshot({ path: CONTACT_SHEET_PATH, fullPage: true, type: 'png' });
  await sheetPage.close();
  return { panels: panels.map(({ screenshot, schematic, ...rest }) => rest) };
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function buildAssertions(audit, browserErrors, contactSheet) {
  const spawnsOk = audit.spawns.filter((row) => row.ok).length;
  const anchorsOk = audit.anchors.filter((row) => row.ok).length;
  const external = audit.connectors.filter((conn) => !conn.internal);
  const internal = audit.connectors.filter((conn) => conn.internal);
  const centerlineClean = audit.connectors.filter((conn) => conn.centerlineWalkable).length;
  const linked = audit.connectors.filter((conn) => conn.start.linked && conn.end.linked).length;
  const residentWalkable = audit.residents.rows.filter((row) =>
    row.walkable && !row.obstacle && !row.decorObstacle).length;
  const purlGrounded = audit.purlGrounding.filter((row) => row.grounded).length;
  const residentGroundingSuspicious = audit.residents.rows.filter((row) =>
    row.id !== 'fen' && Math.abs(row.clearance) > CONFIG.groundTolerance);
  const suspiciousActor = audit.actorPropOverlaps.filter((row) => row.classification === 'suspicious');
  const suspiciousProps = audit.staticProps.suspiciousPairs;
  return [
    {
      id: 'renderer-anchor-global-keying',
      ok: audit.meta.rendererAnchorsKeying.ok,
      expected: `${audit.meta.counts.anchors} keys matching region:anchor`,
      actual: audit.meta.rendererAnchorsKeying,
    },
    {
      id: 'safe-spawns-walkable',
      ok: spawnsOk === audit.spawns.length && audit.spawns.length === 10,
      expected: '10/10 safe spawns walkable, inside region, clear of collision blockers',
      actual: `${spawnsOk}/${audit.spawns.length}`,
      rows: audit.spawns.filter((row) => !row.ok),
    },
    {
      id: 'anchors-reachable-within-interaction-radius',
      ok: anchorsOk === audit.anchors.length,
      expected: 'all live region anchors reachable within their authored radius',
      actual: `${anchorsOk}/${audit.anchors.length}`,
      failures: audit.anchors.filter((row) => !row.ok),
    },
    {
      id: 'connector-counts',
      ok: external.length === 11 && internal.length === 3,
      expected: '11 external + 3 internal connectors',
      actual: `${external.length} external + ${internal.length} internal`,
    },
    {
      id: 'connector-centerlines-walkable',
      ok: centerlineClean === audit.connectors.length,
      expected: 'every resampled centerline point walkable',
      actual: `${centerlineClean}/${audit.connectors.length}`,
      failures: audit.connectors.filter((conn) => !conn.centerlineWalkable),
    },
    {
      id: 'connector-endpoints-linked-to-local-components',
      ok: linked === audit.connectors.length,
      expected: `both endpoints within ${CONFIG.connectorEndpointTolerance} m of their local BFS component (internal links may terminate in an interaction-radius anchor zone)`,
      actual: `${linked}/${audit.connectors.length}`,
      failures: audit.connectors.filter((conn) => !conn.start.linked || !conn.end.linked),
    },
    {
      id: 'resident-staging-positions-walkable',
      ok: residentWalkable === audit.residents.rows.length && audit.residents.missingExpected.length === 0,
      expected: '8 distinct resident staging placements, all walkable and outside collision blockers',
      actual: `${residentWalkable}/${audit.residents.rows.length}`,
      missingExpected: audit.residents.missingExpected,
      failures: audit.residents.rows.filter((row) => !row.walkable || row.obstacle || row.decorObstacle),
    },
    {
      id: 'purl-grounded-at-all-safe-spawns',
      ok: purlGrounded === audit.purlGrounding.length,
      expected: `|clearance| <= ${CONFIG.groundTolerance} m at 10/10 safe spawns`,
      actual: `${purlGrounded}/${audit.purlGrounding.length}`,
      rangeMeters: {
        min: Math.min(...audit.purlGrounding.map((row) => row.clearance)),
        max: Math.max(...audit.purlGrounding.map((row) => row.clearance)),
      },
    },
    {
      id: 'resident-grounding-no-suspicious-float',
      ok: residentGroundingSuspicious.length === 0,
      expected: 'Ilex, Sedge and Rill within ±0.05 m; Fen documented as intentional water-skimming hover',
      actual: residentGroundingSuspicious.length === 0
        ? 'no unexpected clearance'
        : residentGroundingSuspicious.map((row) => `${row.id}@${row.region}: ${row.clearance} m`).join(', '),
      intentionalHoverCases: audit.residents.rows
        .filter((row) => row.id === 'fen')
        .map((row) => ({ id: row.id, region: row.region, clearance: row.clearance })),
      suspicious: residentGroundingSuspicious,
    },
    {
      id: 'safe-spawn-visual-clearance',
      ok: suspiciousActor.length === 0,
      expected: 'no significant unallowed actor/prop world-box overlap at spawns or resident staging',
      actual: suspiciousActor.length === 0
        ? 'no suspicious overlap'
        : `${suspiciousActor.length} suspicious actor/prop overlap(s)`,
      overlaps: suspiciousActor,
      allowlisted: audit.actorPropOverlaps.filter((row) => row.classification === 'allowlisted-intentional'),
      minor: audit.actorPropOverlaps.filter((row) => row.classification === 'minor-touch-below-threshold'),
    },
    {
      id: 'named-static-props-no-suspicious-world-box-overlap',
      ok: suspiciousProps.length === 0,
      expected: `no unallowed static-prop box intersection ≥ ${CONFIG.significantPropAxis} m on each axis and ≥ ${CONFIG.significantPropVolume} m³`,
      actual: `${suspiciousProps.length} suspicious, ${audit.staticProps.allowlistedPairs.length} explicit allowlisted, ${audit.staticProps.worldShellSuppressedPairs.length} world-shell overlaps`,
      suspicious: suspiciousProps,
    },
    {
      id: 'browser-console-and-request-health',
      ok: browserErrors.console.length === 0 &&
        browserErrors.page.length === 0 &&
        browserErrors.requestFailures.length === 0 &&
        browserErrors.externalRequests.length === 0,
      expected: 'zero console errors, page errors, failed requests or external requests',
      actual: {
        console: browserErrors.console.length,
        page: browserErrors.page.length,
        requestFailures: browserErrors.requestFailures.length,
        externalRequests: browserErrors.externalRequests.length,
      },
    },
    {
      id: 'contact-sheet-generated',
      ok: contactSheet.created === true,
      expected: 'representative live-rendered contact sheet exists',
      actual: contactSheet,
    },
  ];
}

function nearestLocationForProp(baseName) {
  const escaped = baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const line = findLine('site/src/render/region-kit.js', new RegExp(`['\"]${escaped}['\"]`));
  return line ? locate('site/src/render/region-kit.js', line, `named prop “${baseName}”`) : null;
}

function buildFindings(audit, assertions) {
  const findings = [];

  for (const conn of audit.connectors) {
    if (conn.ok) continue;
    const badEnds = [];
    if (!conn.start.linked) {
      badEnds.push({
        endpoint: 'start',
        position: { x: conn.start.x, z: conn.start.z },
        componentDistance: conn.start.componentDistance,
        nearestComponentPoint: conn.start.nearestComponentPoint,
        region: conn.a,
      });
    }
    if (!conn.end.linked) {
      badEnds.push({
        endpoint: 'end',
        position: { x: conn.end.x, z: conn.end.z },
        componentDistance: conn.end.componentDistance,
        nearestComponentPoint: conn.end.nearestComponentPoint,
        region: conn.b,
      });
    }
    if (conn.missCount > 0) {
      badEnds.push({
        endpoint: 'centerline',
        missedSamples: conn.missCount,
        firstMisses: conn.firstMisses,
      });
    }
    const idLine = findLine('site/src/render/open-world.js', new RegExp(`id:\\s*['\"]${conn.id}['\"]`));
    const pointsLine = idLine
      ? findLine('site/src/render/open-world.js', /points:\s*\[/, new RegExp(`id:\\s*['\"]${conn.id}['\"]`))
      : null;
    const suggestionParts = [];
    for (const bad of badEnds.filter((entry) => entry.endpoint !== 'centerline')) {
      suggestionParts.push(
        `Move the ${bad.endpoint} endpoint (${bad.position.x}, ${bad.position.z}) into ${bad.region}'s local component; the nearest audited BFS point is (${bad.nearestComponentPoint?.x}, ${bad.nearestComponentPoint?.z}), ${bad.componentDistance} m away.`,
      );
    }
    if (conn.id === 'engine-southCoast') {
      suggestionParts.push('The leading [276, 0] point lies 3.25 m north of the Engine walk deck; start the alignment at the deck edge [276, -3.25] (or add a matching landing across that gap) so the spline does not fold back on itself.');
    }
    if (conn.missCount > 0) suggestionParts.push('Keep the centerline inside an unlocked connector swath or region for every resampled point.');
    findings.push({
      id: `connector-${conn.id}-link`,
      severity: 'high',
      category: 'connector',
      title: `${conn.id} does not link both endpoint local components`,
      evidence: {
        connector: conn.id,
        centerlineWalkable: conn.centerlineWalkable,
        start: conn.start,
        end: conn.end,
        badEnds,
      },
      sourceLocations: [
        locate('site/src/render/open-world.js', idLine, 'connection definition'),
        locate('site/src/render/open-world.js', pointsLine, 'centerline control points'),
      ].filter((entry) => entry.line),
      suggestion: suggestionParts.join(' '),
      visualPanel: conn.id === 'engine-southCoast' ? 'Engine → SouthCoast connector start' : undefined,
    });
  }

  for (const row of audit.residents.rows) {
    if (row.id === 'fen' || Math.abs(row.clearance) <= CONFIG.groundTolerance) continue;
    const gLine = findLine('site/src/render/asset-kit.js', /const g = addGroup\(root, 0, 0\.48, 0\);/, /function createSpindle/);
    const animateLine = findLine('site/src/render/asset-kit.js', /g\.position\.y = 0\.48 \+/, /function createSpindle/);
    const renderPlacementLine = findLine('site/src/render/game-render.js', /group\.position\.set\(layout\.x \+ item\.at\[0\], ground/, /refreshResidents/);
    findings.push({
      id: `resident-${row.id}-${row.region}-float`,
      severity: 'medium',
      category: 'grounding',
      title: `${row.id} at ${row.region} floats ${row.clearance.toFixed(3)} m above the surface`,
      evidence: {
        resident: row,
        acceptableBandMeters: [-CONFIG.groundTolerance, CONFIG.groundTolerance],
      },
      sourceLocations: [
        locate('site/src/render/asset-kit.js', gLine, 'Spindle visual root offset'),
        locate('site/src/render/asset-kit.js', animateLine, 'Spindle animated Y offset'),
        locate('site/src/render/game-render.js', renderPlacementLine, 'resident staged at region ground'),
      ].filter((entry) => entry.line),
      suggestion: 'Spindle is staged with the correct root Y, but its sprite geometry begins about 0.17 m above that root. Lower the inner Spindle group from 0.48 m to about 0.31 m and reduce the animation baseline to match, or explicitly render a grounded feather/hoof contact if hovering is intended.',
      visualPanel: row.region === 'station' ? 'Station resident staging' : 'Ward resident staging',
    });
  }

  for (const overlap of audit.actorPropOverlaps.filter((row) => row.classification === 'suspicious')) {
    const regionId = overlap.region;
    const isSpawn = overlap.actor === 'Purl';
    const layoutLine = findLine('site/src/render/open-world.js', new RegExp(`^\\s*${regionId}:\\s*\\{`), /export const WORLD_LAYOUT/);
    const obstacleLine = findLine('site/src/render/open-world.js', new RegExp(`^\\s*${regionId}:\\s*\\[`), /const OBSTACLE_DEFS/);
    findings.push({
      id: `actor-overlap-${isSpawn ? 'spawn' : overlap.actor}-${regionId}-${overlap.propBase.toLowerCase().replaceAll(' ', '-')}`,
      severity: isSpawn ? 'high' : 'medium',
      category: 'visual-overlap',
      title: `${overlap.actor} at ${regionId} intersects ${overlap.prop} in the rendered geometry`,
      evidence: overlap,
      sourceLocations: [
        locate('site/src/render/open-world.js', layoutLine, 'region spawn/anchor layout'),
        locate('site/src/render/open-world.js', obstacleLine, 'region obstacle definitions'),
        nearestLocationForProp(overlap.propBase),
      ].filter(Boolean),
      suggestion: isSpawn
        ? 'Increase the associated obstacle radius so computeSafeSpawns rejects candidates inside the visible prop, or move the authored desired spawn to open deck space; rerun this audit after the live rebuild.'
        : 'Move the resident staging offset clear of the named prop or increase its local clearance.',
      visualPanel: regionId === 'southCoast' ? 'SouthCoast safe spawn close-up' : undefined,
    });
  }

  for (const pair of audit.staticProps.suspiciousPairs) {
    findings.push({
      id: `prop-overlap-${pair.region}-${pair.aBase.toLowerCase().replaceAll(' ', '-')}-${pair.bBase.toLowerCase().replaceAll(' ', '-')}`,
      severity: 'medium',
      category: 'prop-intersection',
      title: `${pair.region}: ${pair.a} intersects ${pair.b} in world boxes`,
      evidence: pair,
      sourceLocations: [
        nearestLocationForProp(pair.aBase),
        nearestLocationForProp(pair.bBase),
      ].filter(Boolean),
      suggestion: pair.mesh.meshBoxHits > 0
        ? `Separate these authored props or explicitly document the contact. Their child mesh bounds also touch (${pair.mesh.meshBoxHits} hit(s), max ${pair.mesh.maxMeshBoxVolume} m³).`
        : 'Coarse group bounds overlap, but child mesh boxes do not; either re-space the groups for a clean box audit or add a reviewed intentional-contact rule.',
    });
  }

  if (audit.meta.fallbackAnchors.missingAliases.length > 0) {
    findings.push({
      id: 'fallback-anchor-aliases-not-live',
      severity: 'info',
      category: 'coverage',
      title: 'Some anchor fallback aliases are not present in the live global anchor map',
      evidence: audit.meta.fallbackAnchors,
      sourceLocations: [locate('site/src/content/anchors.js', 1, 'fallback anchor contracts')],
      suggestion: 'Keep aliases only if gameplay can request them; otherwise document that current command branches use the live canonical IDs (for example gallery/chair and lead/feeding aliases).',
    });
  }

  return findings;
}

function summarizeAllowlist(audit) {
  return {
    intentionalHabitatActors: {
      rule: 'Living creatures and habitat actors are excluded from static prop-to-prop tests and reviewed as inhabited scenery.',
      names: [...new Set(audit.staticProps.excludedLivingAndHabitat.map((row) => row.baseName))].sort(),
      instances: audit.staticProps.excludedLivingAndHabitat.length,
    },
    worldShell: {
      rule: 'Ground decks, structural shells, overhead spans, backdrop layers and moving ice matrices intentionally overlap props placed in or on them.',
      significantSuppressedPairs: audit.staticProps.worldShellSuppressedPairs.length,
      names: audit.staticProps.rules.worldShellNames,
    },
    explicitPropPairs: audit.staticProps.allowlistedPairs.map((pair) => ({
      region: pair.region,
      a: pair.a,
      b: pair.b,
      overlap: pair.overlap,
      mesh: pair.mesh,
      rule: pair.rule,
    })),
    actorTouches: audit.actorPropOverlaps.filter((row) =>
      row.classification === 'allowlisted-intentional' || row.classification === 'minor-touch-below-threshold'),
    intentionalResidentHover: audit.residents.rows
      .filter((row) => row.id === 'fen')
      .map((row) => ({
        id: row.id,
        region: row.region,
        clearance: row.clearance,
        rule: 'Fen is a water-skimming being built around a floating ear; the asset intentionally hovers at about 0.34 m instead of planting feet.',
        sourceLocations: [
          locate('site/src/render/asset-kit.js',
            findLine('site/src/render/asset-kit.js', /const hover = addGroup\(root, 0, 0\.9, 0\);/, /function createFen/),
            'Fen hover group'),
          locate('site/src/render/asset-kit.js',
            findLine('site/src/render/asset-kit.js', /hover\.position\.y = 0\.9 \+/, /function createFen/),
            'Fen hover animation'),
        ].filter((entry) => entry.line),
      })),
  };
}

function buildReport(audit, browserErrors, contactSheet, browserVersion) {
  const assertions = buildAssertions(audit, browserErrors, contactSheet);
  const findings = buildFindings(audit, assertions);
  const connectorCounts = {
    external: audit.connectors.filter((conn) => !conn.internal).length,
    internal: audit.connectors.filter((conn) => conn.internal).length,
    centerlineSamples: audit.connectors.reduce((sum, conn) => sum + conn.sampleCount, 0),
    centerlineMisses: audit.connectors.reduce((sum, conn) => sum + conn.missCount, 0),
    linked: audit.connectors.filter((conn) => conn.start.linked && conn.end.linked).length,
  };
  const suspiciousActor = audit.actorPropOverlaps.filter((row) => row.classification === 'suspicious');
  const failedConnectors = audit.connectors.filter((conn) => !conn.ok);
  const southCoastSpawnOverlap = suspiciousActor.some((row) =>
    row.actor === 'Purl' && row.region === 'southCoast');
  const spindleClearances = audit.residents.rows.filter((row) => row.id === 'spindle').map((row) => row.clearance);
  const residentSummary = ['ilex', 'rill', 'sedge', 'spindle', 'fen'].map((id) => {
    const values = [...new Set(audit.residents.rows.filter((row) => row.id === id).map((row) => row.clearance))];
    return values.length ? `${id} ${values.map((value) => `${value >= 0 ? '+' : ''}${value.toFixed(3)} m`).join('/')}` : null;
  }).filter(Boolean);
  return {
    schema: 'the-rain-stops-here/openworld-audit/v1',
    title: 'OpenWorld seam, reachability, staging and overlap audit',
    generatedAt: new Date().toISOString(),
    ok: assertions.every((assertion) => assertion.ok),
    command: 'node tools/audit-world.mjs',
    liveUrl: `${BASE_URL}/?qa=station&seed=612`,
    browser: {
      name: 'Google Chrome (Playwright Core headless)',
      version: browserVersion,
      viewport: VIEWPORT,
      executable: CHROME_PATH,
    },
    sourceHashes: Object.fromEntries(SOURCE_FILES.map((file) => [file, sha256File(file)])),
    thresholds: CONFIG,
    headline: {
      spawnsWalkable: `${audit.spawns.filter((row) => row.ok).length}/${audit.spawns.length}`,
      anchorsReachable: `${audit.anchors.filter((row) => row.ok).length}/${audit.anchors.length}`,
      connectorsWalkable: `${audit.connectors.filter((conn) => conn.centerlineWalkable).length}/${audit.connectors.length}`,
      connectorsLinkedBothEnds: `${connectorCounts.linked}/${audit.connectors.length}`,
      residentStagingWalkable: `${audit.residents.rows.filter((row) => row.walkable && !row.obstacle && !row.decorObstacle).length}/${audit.residents.rows.length}`,
      purlGrounded: `${audit.purlGrounding.filter((row) => row.grounded).length}/${audit.purlGrounding.length}`,
      staticPropsVisible: audit.staticProps.visibleProps,
      significantStaticPropPairs: audit.staticProps.significantPairs,
      allowlistedStaticPropPairs: audit.staticProps.allowlistedPairs.length + audit.staticProps.worldShellSuppressedPairs.length,
      suspiciousStaticPropPairs: audit.staticProps.suspiciousPairs.length,
      suspiciousActorPropOverlaps: suspiciousActor.length,
      findings: findings.length,
    },
    assertions,
    connectorCounts,
    intentionalCases: summarizeAllowlist(audit),
    findings,
    world: audit,
    browserErrors,
    contactSheet: {
      path: 'proof/openworld-contact-sheet.png',
      ...contactSheet,
      sha256: contactSheet.created ? sha256File('proof/openworld-contact-sheet.png') : null,
    },
    visualReview: {
      evidence: 'proof/openworld-contact-sheet.png',
      method: 'Live Three.js canvas captures arranged into a labeled contact sheet; geometry metrics are from the same loaded page.',
      notes: [
        'Panels 01–10 show Purl at all ten computed safe spawns.',
        `Panels 11–13 expose station, Ward and Red Orchard resident staging. Measured clearances: ${residentSummary.join('; ')}. Fen’s positive clearance is the documented water-skimming hover; Spindle is ${spindleClearances.length && spindleClearances.every((value) => Math.abs(value) <= CONFIG.groundTolerance) ? 'now grounded within tolerance' : 'outside the grounded tolerance and flagged'}.`,
        failedConnectors.length === 0
          ? 'Panel 14 isolates the Engine → SouthCoast connector start; the centerline begins inside the Engine local BFS component and the landing reads clear in the live capture.'
          : `Panel 14 isolates the Engine → SouthCoast connector start; ${failedConnectors.map((conn) => conn.id).join(', ')} still fails an endpoint/component link.`,
        southCoastSpawnOverlap
          ? 'Panel 15 isolates the SouthCoast safe spawn and shows the flagged tunnel/wall overlap.'
          : 'Panel 15 isolates the SouthCoast safe spawn; Purl reads clear of the tunnel and no significant actor/prop overlap remains.',
        `Panel 16 maps all eleven external and three internal centerlines; ${failedConnectors.length ? 'red marks a failed endpoint link' : 'all fourteen links pass'}.`,
        'Transparent/rig-like skiff bounds, tree crowns, overhead roofs, structural decks and living habitat actors are treated as intentional only where called out in intentionalCases.',
      ],
    },
    limitations: [
      'This is a headless Chrome/OpenGL check at 1366×768, not a physical touch-device or GPU-variance test.',
      'Static prop overlap detection uses visible-child world AABBs; significant pairs receive child mesh-AABB contact counts, but this is not a triangle-level intersection solver.',
      'The audit calls the game’s live renderer methods and temporarily exercises all-unlocked state only inside a disposable QA page/browser context.',
    ],
  };
}

async function main() {
  if (typeof chromium.launch !== 'function') throw new Error('playwright-core is unavailable; no installation is attempted.');
  const serverCheck = await fetch(`${BASE_URL}/`);
  if (!serverCheck.ok) throw new Error(`Live server returned ${serverCheck.status} at ${BASE_URL}`);

  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME_PATH,
    args: ['--force-device-scale-factor=1'],
  });
  const browserErrors = {
    console: [],
    page: [],
    requestFailures: [],
    externalRequests: [],
  };
  let page;
  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    page = await context.newPage();
    page.on('console', (message) => {
      if (message.type() === 'error') browserErrors.console.push(message.text());
    });
    page.on('pageerror', (error) => browserErrors.page.push(error.message));
    page.on('requestfailed', (request) => {
      browserErrors.requestFailures.push(`${request.method()} ${request.url()} ${request.failure()?.errorText || ''}`.trim());
    });
    page.on('request', (request) => {
      const url = request.url();
      if (!url.startsWith('data:') && !url.startsWith('blob:') && !url.startsWith(BASE_URL)) {
        browserErrors.externalRequests.push(url);
      }
    });

    await page.goto(`${BASE_URL}/?qa=station&seed=612`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => Boolean(
        window.__rainApp?.state?.player &&
        window.__rainApp?.renderer?.world &&
        window.__rainApp?.view === 'play' &&
        document.querySelector('#loading')?.hidden,
      ),
      null,
      { timeout: 30000 },
    );
    await page.waitForTimeout(500);

    const audit = await page.evaluate(inPageAudit, CONFIG);
    const capture = await capturePanels(page, audit);
    await page.close();
    page = null;

    let contactSheet = { created: false, path: 'proof/openworld-contact-sheet.png', panels: [] };
    try {
      const rendered = await renderContactSheet(browser, audit, capture);
      contactSheet = { created: true, ...rendered };
    } catch (error) {
      contactSheet.error = error.message;
    }

    const report = buildReport(audit, browserErrors, contactSheet, browser.version());
    mkdirSync(dirname(REPORT_PATH), { recursive: true });
    writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`);

    console.log(JSON.stringify({
      ok: report.ok,
      report: REPORT_PATH,
      contactSheet: report.contactSheet.created ? CONTACT_SHEET_PATH : null,
      headline: report.headline,
      failedAssertions: report.assertions.filter((assertion) => !assertion.ok).map((assertion) => assertion.id),
      findings: report.findings.map((finding) => ({
        id: finding.id,
        severity: finding.severity,
        title: finding.title,
        source: finding.sourceLocations?.[0]?.reference || null,
      })),
    }, null, 2));
    if (!report.ok) process.exitCode = 1;
  } finally {
    if (page && !page.isClosed()) await page.close().catch(() => {});
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
