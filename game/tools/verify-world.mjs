#!/usr/bin/env node
/**
 * Headless frontier verification CLI.
 *
 * Default sweep:
 *   node tools/verify-world.mjs --start 0 --count 1000
 *
 * Single failing-seed replay:
 *   node tools/verify-world.mjs --seed 612 --cx 0 --cz 0
 */

import { availableParallelism } from 'node:os';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

import {
  ACCEPTANCE_COORDS,
  FRONTIER_VERSION,
  ResidentWorld,
  auditCapsuleTraversal,
  auditRegionalAccess,
  auditSeed,
  cellFingerprint,
  cloneCell,
  generateSampleWorld,
  generateValidatedCell,
  neighborCell,
  simulateEcology,
  stableStringify,
  tryGenerateValidatedCell,
  validateCell,
  validatePortSeam,
} from '../site/src/sim/frontier.js';

const WORKER_URL = new URL(import.meta.url);
const DEFAULT_REPORT = 'proof/frontier-verify.json';

function parseSeedArgument(raw) {
  if (/^[+-]?\d+$/.test(raw)) {
    const asNumber = Number(raw);
    if (Number.isSafeInteger(asNumber)) return asNumber;
  }
  return raw;
}

function parseArguments(argv) {
  const args = {
    start: 0,
    count: 1000,
    report: DEFAULT_REPORT,
    workers: 0,
    noWorkers: false,
    seed: null,
    cx: 0,
    cz: 0,
    full: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value after ${flag}`);
      i += 1;
      return argv[i];
    };
    if (flag === '--help' || flag === '-h') args.help = true;
    else if (flag === '--start') args.start = Number(next());
    else if (flag === '--count') args.count = Number(next());
    else if (flag === '--report') args.report = next();
    else if (flag === '--workers') args.workers = Number(next());
    else if (flag === '--no-workers') args.noWorkers = true;
    else if (flag === '--seed') args.seed = parseSeedArgument(next());
    else if (flag === '--cx') args.cx = Number(next());
    else if (flag === '--cz') args.cz = Number(next());
    else if (flag === '--full') args.full = true;
    else throw new Error(`Unknown argument: ${flag}`);
  }
  if (!Number.isSafeInteger(args.start)) throw new Error('--start must be a safe integer');
  if (!Number.isSafeInteger(args.count) || args.count <= 0) throw new Error('--count must be a positive integer');
  if (!Number.isSafeInteger(args.cx) || !Number.isSafeInteger(args.cz)) {
    throw new Error('--cx and --cz must be safe integers');
  }
  if (!Number.isInteger(args.workers) || args.workers < 0) throw new Error('--workers must be >= 0');
  return args;
}

function baseView(cell) {
  return {
    ...cell,
    collision: { ...cell.collision, heightHash: null },
    validation: null,
    fallback: null,
  };
}

function nextOpenNeighbor(seed, cell) {
  const direction = cell.openEdges[0];
  return direction ? neighborCell(cell.cx, cell.cz, direction) : null;
}

function runWorkerSweep() {
  const { start, count, workerIndex, workerCount, sweepEvery, version } = workerData;
  for (let index = workerIndex; index < count; index += workerCount) {
    const seed = start + index;
    const sweep = sweepEvery > 0 && index % sweepEvery === 0;
    let result;
    try {
      const audit = auditSeed(seed, { validate: true, sweep, version });
      const validCells = audit.cells;
      const rawForward = generateSampleWorld(seed, { validate: false, version }).cells;
      const rawReversed = generateSampleWorld(seed, {
        coords: [...ACCEPTANCE_COORDS].reverse(),
        validate: false,
        version,
      }).cells;
      const rawVsRaw = stableStringify(rawForward) === stableStringify(rawReversed);
      const baseVsValidated = validCells.length === rawForward.length &&
        stableStringify(validCells.map(baseView)) === stableStringify(rawForward.map(baseView));

      const templateCounts = new Map();
      for (const cell of validCells) {
        const key = `${cell.grammar.id}:${cell.grammar.arrangement}`;
        templateCounts.set(key, (templateCounts.get(key) ?? 0) + 1);
      }

      let seamsChecked = 0;
      let seamFailures = 0;
      const seamCoordinates = [];
      for (const cell of validCells.slice(0, 2)) {
        const neighbor = nextOpenNeighbor(seed, cell);
        if (neighbor) seamCoordinates.push([{ cx: cell.cx, cz: cell.cz }, neighbor]);
      }
      for (const [a, b] of seamCoordinates) {
        seamsChecked += 1;
        const seam = validatePortSeam(seed, a, b, { version });
        if (!seam.ok) seamFailures += 1;
      }

      result = {
        index,
        seed: String(seed),
        ok: audit.ok && rawVsRaw && baseVsValidated && seamFailures === 0,
        cellCount: validCells.length,
        failureCount: audit.failures.length + (rawVsRaw ? 0 : 1) + (baseVsValidated ? 0 : 1),
        failures: [
          ...audit.failures.slice(0, 2),
          ...(rawVsRaw ? [] : [{ seed: String(seed), failedRules: ['independent generation changed canonical content'] }]),
          ...(baseVsValidated ? [] : [{ seed: String(seed), failedRules: ['raw and validated base records disagree'] }]),
        ],
        fallbackCount: audit.fallbackCount,
        signature: audit.signature,
        templateCounts: [...templateCounts.entries()],
        rawVsRaw,
        baseVsValidated,
        seamsChecked,
        seamFailures,
        sweep,
      };
    } catch (error) {
      result = {
        index,
        seed: String(seed),
        ok: false,
        cellCount: 0,
        failureCount: 1,
        failures: [{
          seed: String(seed),
          failedRules: [error.message],
          details: error.details ?? null,
        }],
        fallbackCount: 0,
        signature: null,
        templateCounts: [],
        rawVsRaw: false,
        baseVsValidated: false,
        seamsChecked: 0,
        seamFailures: 0,
        sweep,
      };
    }
    parentPort.postMessage({ type: 'seed', result });
  }
  parentPort.postMessage({ type: 'done', workerIndex });
}

function runEcologyAudit(start) {
  const coords = [
    { cx: 0, cz: 0 },
    { cx: 1, cz: 0 },
    { cx: 0, cz: 1 },
    { cx: 1, cz: 1 },
  ];
  let checkedSeeds = 0;
  let runs = 0;
  let failures = 0;
  const firstFailure = [];
  for (let seed = start; seed < start + 100; seed += 1) {
    const { cells } = generateSampleWorld(seed, { coords, validate: false });
    for (const harvesting of [false, true]) {
      const run = simulateEcology(seed, cells, { days: 30, harvesting });
      runs += 1;
      if (!run.ok) {
        failures += 1;
        if (firstFailure.length < 3) firstFailure.push({ seed: String(seed), harvesting, violations: run.violations });
      }
    }
    checkedSeeds += 1;
  }
  return {
    seeds: checkedSeeds,
    runs,
    days: 30,
    harvestingVariants: 2,
    failures,
    firstFailure,
    ok: failures === 0,
  };
}

function runResidentCacheAudit(start) {
  const world = new ResidentWorld(start, { cacheLimit: 16 });
  const sizes = [];
  for (let i = 0; i < 1000; i += 1) {
    if (i % 50 === 49) world.visit(0, 0);
    world.visit(i, (i % 7) - 3);
    sizes.push(world.statsSnapshot().residentCells);
  }
  const stats = world.statsSnapshot();
  const warm = sizes.slice(100);
  return {
    visits: stats.visits,
    travelSteps: 1000,
    homeReturns: 20,
    homeReturnsEvery: 50,
    cacheLimit: 16,
    maxResidentCells: stats.maxResidentCells,
    residentCellsAfterWarmup: stats.residentCells,
    maxAfterWarmup: Math.max(...warm),
    loads: stats.loads,
    cacheHits: stats.cacheHits,
    evictions: stats.evictions,
    serializedDeltaBytes: stats.serializedDeltas,
    bounded: stats.maxResidentCells <= 16 && Math.max(...warm) <= 16,
    ok: stats.maxResidentCells <= 16 && Math.max(...warm) <= 16,
  };
}

function runInjectionAudit(start) {
  const valid = generateValidatedCell(start, 2, -3);
  const results = [];
  const check = (name, fn, condition) => {
    let actual;
    try {
      actual = fn();
    } catch (error) {
      actual = { ok: false, errors: [error.message], error };
    }
    const passed = Boolean(condition(actual));
    results.push({ name, passed, observed: passed ? 'rejected-or-repaired' : actual.errors?.[0] ?? 'unexpected pass' });
  };

  check('bad port position', () => {
    const cell = cloneCell(valid);
    cell.ports[0].world.x += 1;
    cell.ports[0].local.x += 1;
    return validateCell(start, cell);
  }, (r) => r.ok === false);

  check('blocked apron', () => {
    const cell = cloneCell(valid);
    cell.nodes.find((node) => node.kind === 'apron').local.x = 0.1;
    return validateCell(start, cell);
  }, (r) => r.ok === false);

  check('duplicate grammar/node id', () => {
    const cell = cloneCell(valid);
    cell.nodes[1].id = cell.nodes[0].id;
    return validateCell(start, cell);
  }, (r) => r.ok === false);

  check('missing exit', () => {
    const cell = cloneCell(valid);
    cell.ports.pop();
    return validateCell(start, cell);
  }, (r) => r.ok === false);

  check('hidden story lock', () => {
    const cell = cloneCell(valid);
    cell.markers.storyAccess.hardStoryGate = 'needs-injected-key';
    return validateCell(start, cell);
  }, (r) => r.ok === false);

  check('inaccessible landmark', () => {
    const cell = cloneCell(valid);
    const landmark = cell.nodes.find((node) => node.kind === 'landmark');
    cell.blockers.push({
      id: 'blocker:injected-chair',
      kind: 'inaccessible-chair',
      local: { ...landmark.local },
      radius: 0.5,
      height: 1,
    });
    return validateCell(start, cell);
  }, (r) => r.ok === false);

  check('repair into maintenance fallback', () => {
    const repaired = generateValidatedCell(start, 1, 1, {
      transformCell(cell, meta) {
        if (meta.stage === 'normal') cell.ports = [];
      },
    });
    return {
      ok: repaired.validation.ok && repaired.fallback.used && repaired.fallback.stage === 'maintenance-gallery',
    };
  }, (r) => r.ok === true);

  check('missing fallback is rejected before publication', () => {
    const rejected = tryGenerateValidatedCell(start, 1, 1, {
      transformCell(cell) {
        cell.ports = [];
      },
    });
    return { ok: rejected.ok === false && rejected.cell === null && Boolean(rejected.error?.replayCommand) };
  }, (r) => r.ok === true);

  return {
    checks: results.length,
    passed: results.filter((entry) => entry.passed).length,
    results,
    ok: results.every((entry) => entry.passed),
  };
}

function runSingleCell(args) {
  const { seed, cx, cz, version = FRONTIER_VERSION } = args;
  const started = performance.now();
  const generated = tryGenerateValidatedCell(seed, cx, cz, { version });
  if (!generated.ok) {
    const output = {
      ok: false,
      error: generated.error,
      replayCommand: generated.error?.replayCommand ?? null,
    };
    console.log(JSON.stringify(output, null, 2));
    process.exitCode = 1;
    return;
  }
  const cell = generated.cell;
  const capsule = auditCapsuleTraversal(cell);
  const access = auditRegionalAccess(cell);
  const ok = cell.validation.ok && capsule.ok && access.ok;
  const output = {
    ok,
    version: cell.version,
    seed: cell.seedKey,
    coords: { cx, cz },
    grammar: cell.grammar,
    openEdges: cell.openEdges,
    fallback: cell.fallback,
    validation: {
      ok: cell.validation.ok,
      errors: cell.validation.errors,
      metrics: cell.validation.metrics,
    },
    capsule: {
      ok: capsule.ok,
      corridorsTested: capsule.corridorsTested,
      doorwayCount: capsule.doorwayCount,
      sweptSamples: capsule.sweptSamples,
      failures: capsule.failures.slice(0, 3),
    },
    access: { ok: access.ok, conditions: access.conditions.length },
    fingerprint: cellFingerprint(cell),
    replayCommand: `node tools/verify-world.mjs --seed ${JSON.stringify(String(seed))} --cx ${cx} --cz ${cz}`,
    durationMs: Number((performance.now() - started).toFixed(2)),
  };
  if (args.full) output.cell = cell;
  const text = JSON.stringify(output, null, 2);
  console.log(text);
  if (args.report !== DEFAULT_REPORT) {
    const reportPath = resolve(args.report);
    mkdirSync(dirname(reportPath), { recursive: true });
    writeFileSync(reportPath, `${text}\n`);
  } else {
    const reportPath = resolve('proof/frontier-cell-replay.json');
    mkdirSync(dirname(reportPath), { recursive: true });
    writeFileSync(reportPath, `${text}\n`);
  }
  if (!ok) process.exitCode = 1;
}

async function runSweep(args) {
  const started = performance.now();
  const seedRecords = new Array(args.count);
  const workerCount = args.noWorkers
    ? 1
    : Math.min(8, args.workers || Math.min(8, availableParallelism()), args.count);
  const sweepCountTarget = Math.min(25, args.count);
  const sweepEvery = sweepCountTarget > 0 ? Math.max(1, Math.floor(args.count / sweepCountTarget)) : 0;
  let completed = 0;
  let doneWorkers = 0;

  const handleRecord = (record) => {
    seedRecords[record.index] = record;
    completed += 1;
    if (completed % 25 === 0 || completed === args.count) {
      console.log(`verified ${completed}/${args.count} seeds`);
    }
  };

  if (workerCount === 1) {
    // Run the same compact path on the main thread when workers are disabled.
    // Use a small inline loop equivalent to the worker body to avoid relying on worker globals.
    for (let index = 0; index < args.count; index += 1) {
      const seed = args.start + index;
      const sweep = sweepEvery > 0 && index % sweepEvery === 0;
      let record;
      try {
        const audit = auditSeed(seed, { validate: true, sweep });
        const rawForward = generateSampleWorld(seed, { validate: false }).cells;
        const rawReversed = generateSampleWorld(seed, {
          coords: [...ACCEPTANCE_COORDS].reverse(),
          validate: false,
        }).cells;
        const rawVsRaw = stableStringify(rawForward) === stableStringify(rawReversed);
        const baseVsValidated = audit.cells.length === rawForward.length &&
          stableStringify(audit.cells.map(baseView)) === stableStringify(rawForward.map(baseView));
        const templateCounts = new Map();
        for (const cell of audit.cells) {
          const key = `${cell.grammar.id}:${cell.grammar.arrangement}`;
          templateCounts.set(key, (templateCounts.get(key) ?? 0) + 1);
        }
        let seamsChecked = 0;
        let seamFailures = 0;
        for (const cell of audit.cells.slice(0, 2)) {
          const neighbor = nextOpenNeighbor(seed, cell);
          if (!neighbor) continue;
          seamsChecked += 1;
          if (!validatePortSeam(seed, { cx: cell.cx, cz: cell.cz }, neighbor).ok) seamFailures += 1;
        }
        record = {
          index,
          seed: String(seed),
          ok: audit.ok && rawVsRaw && baseVsValidated && seamFailures === 0,
          cellCount: audit.cells.length,
          failureCount: audit.failures.length + (rawVsRaw ? 0 : 1) + (baseVsValidated ? 0 : 1),
          failures: audit.failures.slice(0, 2),
          fallbackCount: audit.fallbackCount,
          signature: audit.signature,
          templateCounts: [...templateCounts.entries()],
          rawVsRaw,
          baseVsValidated,
          seamsChecked,
          seamFailures,
          sweep,
        };
      } catch (error) {
        record = {
          index,
          seed: String(seed),
          ok: false,
          cellCount: 0,
          failureCount: 1,
          failures: [{ seed: String(seed), failedRules: [error.message], details: error.details ?? null }],
          fallbackCount: 0,
          signature: null,
          templateCounts: [],
          rawVsRaw: false,
          baseVsValidated: false,
          seamsChecked: 0,
          seamFailures: 0,
          sweep,
        };
      }
      handleRecord(record);
    }
  } else {
    await new Promise((resolveSweep, rejectSweep) => {
      let settled = false;
      const workers = [];
      const failOnce = (error) => {
        if (settled) return;
        settled = true;
        for (const worker of workers) worker.terminate();
        rejectSweep(error);
      };
      for (let workerIndex = 0; workerIndex < workerCount; workerIndex += 1) {
        const worker = new Worker(WORKER_URL, {
          workerData: {
            frontierWorker: true,
            start: args.start,
            count: args.count,
            workerIndex,
            workerCount,
            sweepEvery,
            version: FRONTIER_VERSION,
          },
        });
        workers.push(worker);
        worker.on('message', (message) => {
          if (message?.type === 'seed' && message.result) handleRecord(message.result);
          else if (message?.type === 'done') {
            doneWorkers += 1;
            if (doneWorkers === workerCount && !settled) {
              settled = true;
              resolveSweep();
            }
          }
        });
        worker.on('error', failOnce);
        worker.on('exit', (code) => {
          if (code !== 0 && !settled) failOnce(new Error(`frontier worker exited with code ${code}`));
        });
      }
    });
  }

  const results = seedRecords.filter(Boolean);
  const failures = results.flatMap((record) => record.failures || []);
  const invalidSeeds = results.filter((record) => !record.ok).length;
  const fallbackCells = results.reduce((sum, record) => sum + record.fallbackCount, 0);
  const cellsChecked = results.reduce((sum, record) => sum + record.cellCount, 0);
  const signatures = new Set(results.map((record) => record.signature).filter(Boolean));
  const templateCounts = new Map();
  for (const record of results) {
    for (const [key, count] of record.templateCounts) {
      templateCounts.set(key, (templateCounts.get(key) ?? 0) + count);
    }
  }
  const templateCells = [...templateCounts.values()].reduce((sum, count) => sum + count, 0);
  const maxTemplateEntry = [...templateCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? ['none', 0];
  const templateShare = templateCells > 0 ? maxTemplateEntry[1] / templateCells : 1;
  const determinismFailures = results.filter((record) => !record.rawVsRaw || !record.baseVsValidated).length;
  const seamsChecked = results.reduce((sum, record) => sum + record.seamsChecked, 0);
  const seamFailures = results.reduce((sum, record) => sum + record.seamFailures, 0);
  const sweepSeeds = results.filter((record) => record.sweep).length;
  const fallbackRate = cellsChecked > 0 ? fallbackCells / cellsChecked : 1;
  const signatureDiversity = results.length > 0 ? signatures.size / results.length : 0;

  console.log('running 30-day ecology audit on 100 seeds...');
  const ecology = runEcologyAudit(args.start);
  console.log('running bounded 1,000-visit resident cache audit...');
  const residentCache = runResidentCacheAudit(args.start);
  console.log('running deliberate defect injection audit...');
  const injections = runInjectionAudit(args.start);

  const ok = invalidSeeds === 0 &&
    failures.length === 0 &&
    fallbackRate < 0.01 &&
    signatureDiversity >= 0.95 &&
    templateShare < 0.35 &&
    determinismFailures === 0 &&
    seamFailures === 0 &&
    sweepSeeds >= Math.min(25, args.count) &&
    ecology.ok &&
    residentCache.ok &&
    injections.ok;
  const durationMs = Number((performance.now() - started).toFixed(2));
  const report = {
    kind: 'the-rain-stops-here-frontier-report',
    title: 'Frontier acceptance verification',
    version: FRONTIER_VERSION,
    generatedAt: new Date().toISOString(),
    ok,
    start: args.start,
    count: args.count,
    completedSeeds: results.length,
    workers: workerCount,
    durationMs,
    replayCommand: `node tools/verify-world.mjs --start ${args.start} --count ${args.count}`,
    totals: {
      cellsChecked,
      invalidSeeds,
      failures: failures.length,
      fallbackCells,
      fallbackRate,
      fallbackTarget: 0.01,
      uniqueSignatures: signatures.size,
      signatureDiversity,
      signatureTarget: 0.95,
      maxTemplate: maxTemplateEntry[0],
      maxTemplateShare: templateShare,
      templateTarget: 0.35,
      determinismFailures,
      seamsChecked,
      seamFailures,
      capsuleSweepSeeds: sweepSeeds,
      capsuleSweepTarget: Math.min(25, args.count),
    },
    acceptance: {
      A: {
        seeds: results.length,
        cellsPerSeed: ACCEPTANCE_COORDS.length,
        independentGenerationFailures: determinismFailures,
        ok: determinismFailures === 0 && invalidSeeds === 0,
      },
      B: { seamChecks: seamsChecked, seamFailures, ok: seamFailures === 0 },
      D: { dryBypassAndAccessAuditedPerCell: true, ok: invalidSeeds === 0 },
      E: {
        capsuleSweepSeeds: sweepSeeds,
        capsuleRadiusMeters: 0.21,
        cellsSwept: sweepSeeds * ACCEPTANCE_COORDS.length,
        corridorDirections: 'Every generated corridor is swept in both directions; every port leg is swept separately.',
        ok: sweepSeeds >= Math.min(25, args.count) && invalidSeeds === 0,
      },
      F: {
        ecology,
        routeSignatureDiversity: signatureDiversity,
        maxTemplateShare: templateShare,
        ok: ecology.ok && signatureDiversity >= 0.95 && templateShare < 0.35,
      },
      G: residentCache,
      H: injections,
    },
    criteria: {
      fallbackUnderOnePercent: fallbackRate < 0.01,
      diversityAtLeastNinetyFivePercent: signatureDiversity >= 0.95,
      noTemplateOverThirtyFivePercent: templateShare < 0.35,
      allCellsValid: invalidSeeds === 0,
      allInjectedDefectsRejectedOrRepaired: injections.ok,
    },
    firstFailures: failures.slice(0, 20),
    pathNote: 'Only the compact summary is retained here; each failure includes seed, coords, rules and a replay command.',
  };

  const reportPath = resolve(args.report);
  mkdirSync(dirname(reportPath), { recursive: true });
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({
    ok,
    report: reportPath,
    seeds: results.length,
    cellsChecked,
    invalidSeeds,
    fallbackRate,
    signatureDiversity,
    maxTemplateShare: templateShare,
    ecologyOk: ecology.ok,
    residentCacheOk: residentCache.ok,
    injectionChecks: `${injections.passed}/${injections.checks}`,
    durationMs,
  }, null, 2));
  if (!ok) process.exitCode = 1;
}

function printHelp() {
  console.log(`The Rain Stops Here — frontier verification

Usage:
  node tools/verify-world.mjs --start 0 --count 1000 [--workers 8] [--report proof/frontier-verify.json]
  node tools/verify-world.mjs --seed 612 --cx 0 --cz 0 [--full]

Options:
  --start N       first integer seed (default 0)
  --count N       number of consecutive seeds (default 1000)
  --workers N     parallel workers (default up to 8; --no-workers disables)
  --report PATH   JSON report path (default proof/frontier-verify.json)
  --seed S        single-cell replay mode (accepts strings)
  --cx N --cz N   integer cell coordinates for single-cell replay
  --full          include the complete cell record in single-cell output
  --help          show this help
`);
}

if (!isMainThread && workerData?.frontierWorker) {
  runWorkerSweep();
} else {
  try {
    const args = parseArguments(process.argv.slice(2));
    if (args.help) {
      printHelp();
    } else if (args.seed !== null) {
      runSingleCell(args);
    } else {
      await runSweep(args);
    }
  } catch (error) {
    console.error(`frontier verification failed to start: ${error.message}`);
    process.exitCode = 1;
  }
}
