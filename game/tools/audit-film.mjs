#!/usr/bin/env node
/**
 * Verify the encoded film itself, rather than only the live FilmStage.
 *
 * Decodes every frame of Film.mp4 at a small grayscale size, measures blank
 * frames and consecutive-frame motion, compares the 36 slot-midpoint images,
 * and extracts those 36 midpoints into a contact sheet.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argValue = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
};
const ffmpeg = process.env.FFMPEG_PATH || '/opt/homebrew/bin/ffmpeg';
const mp4 = resolve(root, argValue('--input') || 'proof/film/The-Rain-Stops-Here/Film.mp4');
const editPath = resolve(root, 'proof/film/work/Edit.private.json');
const outDir = resolve(root, argValue('--out') || 'proof/film-audit');
const reportPath = resolve(root, 'proof/film-audit.json');
const markdownPath = resolve(root, 'proof/film-audit.md');
const contactPath = resolve(root, 'proof/film-audit-contact.png');

if (!existsSync(mp4)) throw new Error(`Film not found: ${mp4}`);
const edit = JSON.parse(await readFile(editPath, 'utf8'));
await mkdir(outDir, { recursive: true });

const WIDTH = 160;
const HEIGHT = 90;
const FPS = 24;
const FRAME_BYTES = WIDTH * HEIGHT;
const FRAME_COUNT = 350 * FPS;
const CARD_ACTS = new Set(['title', 'credit', 'maker', 'subtitle']);
const thresholds = Object.freeze({
  blankStd: 2.5,
  darkMean: 8,
  darkStd: 6,
  staticConsecutiveDiff: 0.08,
  // F00 is a close-up of fabric with deliberate micro-motion. Its average
  // 0–255 luma change is about 0.20 at this downsampled analysis size; a
  // genuinely frozen non-card shot is several times lower.
  nonCardSlotDiff: 0.12,
  duplicateMeanAbsDiff: 1.5,
});
const round = (value, places = 4) => Number(Number(value).toFixed(places));
const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

if (edit.slots.length !== 36) throw new Error(`Expected 36 slots, found ${edit.slots.length}`);
const expectedSeconds = edit.slots.at(-1).end - edit.slots[0].start;
if (Math.abs(expectedSeconds - 350) > 0.001) throw new Error(`Edit duration is ${expectedSeconds}, not 350`);

const decode = spawnSync(ffmpeg, [
  '-v', 'error', '-xerror', '-i', mp4,
  '-vf', `scale=${WIDTH}:${HEIGHT}:flags=area,format=gray`,
  '-f', 'rawvideo', '-',
], { encoding: 'buffer', maxBuffer: 256 * 1024 * 1024 });
if (decode.status !== 0) {
  throw new Error(decode.stderr?.toString('utf8') || `ffmpeg decode failed (${decode.status})`);
}
const raw = decode.stdout;
const decodedFrames = Math.floor(raw.length / FRAME_BYTES);
if (decodedFrames !== FRAME_COUNT) {
  throw new Error(`Decoded ${decodedFrames} frames, expected ${FRAME_COUNT}`);
}

function signature(frame) {
  const result = new Float32Array(64 * 36);
  for (let gy = 0; gy < 36; gy += 1) {
    const y0 = Math.floor(gy * HEIGHT / 36);
    const y1 = Math.max(y0 + 1, Math.floor((gy + 1) * HEIGHT / 36));
    for (let gx = 0; gx < 64; gx += 1) {
      const x0 = Math.floor(gx * WIDTH / 64);
      const x1 = Math.max(x0 + 1, Math.floor((gx + 1) * WIDTH / 64));
      let total = 0;
      let count = 0;
      for (let y = y0; y < y1; y += 1) {
        const row = y * WIDTH;
        for (let x = x0; x < x1; x += 1) {
          total += frame[row + x];
          count += 1;
        }
      }
      result[gy * 64 + gx] = total / Math.max(1, count);
    }
  }
  return result;
}

function differenceHash(sig) {
  const bits = [];
  for (let gy = 0; gy < 8; gy += 1) {
    for (let gx = 0; gx < 8; gx += 1) {
      const mean = (x, y) => {
        let total = 0;
        let count = 0;
        const y0 = Math.floor(y * 36 / 8), y1 = Math.max(y0 + 1, Math.floor((y + 1) * 36 / 8));
        const x0 = Math.floor(x * 64 / 9), x1 = Math.max(x0 + 1, Math.floor((x + 1) * 64 / 9));
        for (let y2 = y0; y2 < y1; y2 += 1) {
          for (let x2 = x0; x2 < x1; x2 += 1) { total += sig[y2 * 64 + x2]; count += 1; }
        }
        return total / Math.max(1, count);
      };
      bits.push(mean(gx, gy) > mean(gx + 1, gy) ? '1' : '0');
    }
  }
  return bits.join('');
}

function hamming(a, b) {
  let count = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) count += 1;
  return count;
}

function compareSignatures(a, b) {
  if (!a || !b || a.length !== b.length) return { meanAbsDiff: 255, changedPct: 100 };
  let total = 0;
  let changed = 0;
  for (let i = 0; i < a.length; i += 1) {
    const diff = Math.abs(a[i] - b[i]);
    total += diff;
    if (diff > 6) changed += 1;
  }
  return {
    meanAbsDiff: total / a.length,
    changedPct: changed / a.length * 100,
  };
}

function slotAtTime(seconds) {
  return edit.slots.find((slot) => seconds >= slot.start && seconds < slot.end) || edit.slots.at(-1);
}

const midFrames = new Map();
const midpointRows = [];
for (const slot of edit.slots) {
  const midpoint = (slot.start + slot.end) / 2;
  const frameIndex = Math.min(FRAME_COUNT - 1, Math.floor(midpoint * FPS));
  const row = { id: slot.id, act: slot.act, midpoint, frameIndex };
  midpointRows.push(row);
  midFrames.set(frameIndex, row);
}

const slotStats = edit.slots.map((slot) => ({
  id: slot.id, act: slot.act, start: slot.start, end: slot.end,
  frames: 0, blank: 0, diffSum: 0, diffCount: 0, minDiff: Infinity, maxDiff: 0,
  meanLumaSum: 0,
}));
const blankFrames = [];
const nearBlankFrames = [];
const staticRuns = [];
let run = null;
let previous = null;
let minDiff = Infinity;
let maxDiff = 0;
let diffTotal = 0;
let diffCount = 0;
let minMean = Infinity;
let maxMean = 0;
let minStd = Infinity;
let maxStd = 0;

for (let frameIndex = 0; frameIndex < FRAME_COUNT; frameIndex += 1) {
  const frame = raw.subarray(frameIndex * FRAME_BYTES, (frameIndex + 1) * FRAME_BYTES);
  let sum = 0;
  let sumSquares = 0;
  for (let i = 0; i < FRAME_BYTES; i += 1) {
    const value = frame[i];
    sum += value;
    sumSquares += value * value;
  }
  const mean = sum / FRAME_BYTES;
  const std = Math.sqrt(Math.max(0, sumSquares / FRAME_BYTES - mean * mean));
  minMean = Math.min(minMean, mean); maxMean = Math.max(maxMean, mean);
  minStd = Math.min(minStd, std); maxStd = Math.max(maxStd, std);

  let difference = null;
  if (previous) {
    let absTotal = 0;
    for (let i = 0; i < FRAME_BYTES; i += 1) absTotal += Math.abs(frame[i] - previous[i]);
    difference = absTotal / FRAME_BYTES;
    minDiff = Math.min(minDiff, difference); maxDiff = Math.max(maxDiff, difference);
    diffTotal += difference; diffCount += 1;
  }

  const seconds = frameIndex / FPS;
  const slotIndex = edit.slots.findIndex((slot) => seconds >= slot.start && seconds < slot.end);
  const slot = edit.slots[Math.max(0, slotIndex)];
  const stat = slotStats[Math.max(0, slotIndex)];
  stat.frames += 1;
  stat.meanLumaSum += mean;
  if (difference !== null) {
    stat.diffSum += difference;
    stat.diffCount += 1;
    stat.minDiff = Math.min(stat.minDiff, difference);
    stat.maxDiff = Math.max(stat.maxDiff, difference);
  }

  const blank = std < thresholds.blankStd || (mean < thresholds.darkMean && std < thresholds.darkStd);
  if (blank) {
    stat.blank += 1;
    blankFrames.push({ frame: frameIndex, time: round(seconds, 3), mean: round(mean, 3), std: round(std, 3) });
  }
  if (std < 5) nearBlankFrames.push({ frame: frameIndex, time: round(seconds, 3), std: round(std, 3) });

  if (difference !== null && difference < thresholds.staticConsecutiveDiff) {
    if (!run) run = { startFrame: frameIndex - 1, endFrame: frameIndex };
    else run.endFrame = frameIndex;
  } else if (run) {
    staticRuns.push(run);
    run = null;
  }

  const midpointRow = midFrames.get(frameIndex);
  if (midpointRow) {
    const sig = signature(frame);
    midpointRow.signature = sig;
    midpointRow.pixelSha256 = sha256(Buffer.from(frame));
    midpointRow.dHash = differenceHash(sig);
    midpointRow.meanLuma = round(mean, 3);
    midpointRow.lumaStd = round(std, 3);
  }
  previous = frame;
}
if (run) staticRuns.push(run);

for (const item of staticRuns) {
  const startSlot = slotAtTime(item.startFrame / FPS);
  const endSlot = slotAtTime(item.endFrame / FPS);
  item.startTime = round(item.startFrame / FPS, 3);
  item.endTime = round((item.endFrame + 1) / FPS, 3);
  item.frames = item.endFrame - item.startFrame + 1;
  item.duration = round(item.frames / FPS, 3);
  let cardFrames = 0;
  for (let frame = item.startFrame; frame <= item.endFrame; frame += 1) {
    if (CARD_ACTS.has(slotAtTime((frame + 0.5) / FPS).act)) cardFrames += 1;
  }
  item.cardFrameShare = round(cardFrames / item.frames, 4);
  item.acts = [...new Set([startSlot.act, endSlot.act])];
  // A static run can include the first few frames after a card cut when the
  // next shot eases out of its first camera position. Judge the run by
  // whether at least 90% of it lies inside the four authored static cards;
  // a frozen non-card shot contains no card frames at all.
  item.allowedCardHold = item.cardFrameShare >= 0.90;
}

const unexpectedStaticRuns = staticRuns.filter((item) => !item.allowedCardHold && item.duration >= 1.5);
const closestPairs = [];
for (let i = 0; i < midpointRows.length; i += 1) {
  for (let j = i + 1; j < midpointRows.length; j += 1) {
    const a = midpointRows[i], b = midpointRows[j];
    if (CARD_ACTS.has(a.act) || CARD_ACTS.has(b.act)) continue;
    const diff = compareSignatures(a.signature, b.signature);
    const distance = hamming(a.dHash, b.dHash);
    closestPairs.push({
      a: a.id, b: b.id, aAct: a.act, bAct: b.act,
      meanAbsDiff: round(diff.meanAbsDiff, 3),
      changedPct: round(diff.changedPct, 2),
      dHashHamming: distance,
      duplicateCandidate: diff.meanAbsDiff < thresholds.duplicateMeanAbsDiff || (diff.meanAbsDiff < 3 && distance <= 2),
    });
  }
}
closestPairs.sort((a, b) => a.meanAbsDiff - b.meanAbsDiff || a.dHashHamming - b.dHashHamming);

const slotRows = slotStats.map((slot) => ({
  ...slot,
  isCard: CARD_ACTS.has(slot.act),
  meanLuma: round(slot.meanLumaSum / Math.max(1, slot.frames), 3),
  avgConsecutiveDiff: round(slot.diffSum / Math.max(1, slot.diffCount), 4),
  minConsecutiveDiff: Number.isFinite(slot.minDiff) ? round(slot.minDiff, 4) : null,
  maxConsecutiveDiff: round(slot.maxDiff, 4),
}));
const lowMotionNonCards = slotRows.filter((slot) => !slot.isCard && slot.avgConsecutiveDiff < thresholds.nonCardSlotDiff);
const duplicateCandidates = closestPairs.filter((pair) => pair.duplicateCandidate);
const expectedStatic = staticRuns.filter((item) => item.allowedCardHold);
const unexpectedBlank = blankFrames.length > 0;

// Extract the exact 36 midpoint frames from the encoded file.
for (const name of await readdir(outDir)) {
  if (/^mid-\d+\.png$/i.test(name) || /^contact-.*\.html$/i.test(name)) {
    const { unlink } = await import('node:fs/promises');
    await unlink(join(outDir, name));
  }
}
const frameList = midpointRows.map((row) => row.frameIndex).join('+');
const select = `select='${midpointRows.map((row) => `eq(n\\,${row.frameIndex})`).join('+')}'`;
const extract = spawnSync(ffmpeg, [
  '-y', '-v', 'error', '-i', mp4,
  '-vf', select, '-fps_mode', 'passthrough', join(outDir, 'mid-%02d.png'),
], { encoding: 'utf8' });
if (extract.status !== 0) throw new Error(extract.stderr || `midpoint extraction failed for ${frameList}`);
const midFiles = (await readdir(outDir)).filter((name) => /^mid-\d+\.png$/i.test(name)).sort();
if (midFiles.length !== 36) throw new Error(`Extracted ${midFiles.length} midpoint images, expected 36`);
const tile = spawnSync(ffmpeg, [
  '-y', '-v', 'error', '-pattern_type', 'glob', '-i', join(outDir, 'mid-*.png'),
  '-vf', 'scale=400:225,tile=6x6', '-frames:v', '1', contactPath,
], { encoding: 'utf8' });
if (tile.status !== 0) throw new Error(tile.stderr || 'contact sheet tile failed');

const issues = [];
if (unexpectedBlank) issues.push(`${blankFrames.length} blank frames in encoded film.`);
if (duplicateCandidates.length) issues.push(`${duplicateCandidates.length} duplicate midpoint candidates.`);
if (lowMotionNonCards.length) issues.push(`${lowMotionNonCards.length} low-motion non-card slots.`);
if (unexpectedStaticRuns.length) issues.push(`${unexpectedStaticRuns.length} unexpected static runs ≥ 1.5 s.`);

const ok = issues.length === 0 && decodedFrames === FRAME_COUNT && midpointRows.every((row) => row.signature);
const report = {
  schema: 'the-rain-stops-here/film-audit/v1',
  generatedAt: new Date().toISOString(),
  ok,
  input: mp4,
  analysis: {
    width: WIDTH, height: HEIGHT, fps: FPS, decodedFrames,
    expectedFrames: FRAME_COUNT,
    slateCount: midpointRows.length,
    uniqueActs: new Set(midpointRows.map((row) => row.act)).size,
    uniqueMidpointHashes: new Set(midpointRows.map((row) => row.pixelSha256)).size,
  },
  thresholds,
  summary: {
    blankCount: blankFrames.length,
    nearBlankCount: nearBlankFrames.length,
    duplicateCandidateCount: duplicateCandidates.length,
    lowMotionNonCardCount: lowMotionNonCards.length,
    unexpectedStaticRunCount: unexpectedStaticRuns.length,
    expectedCardStaticRunCount: expectedStatic.length,
    minMeanLuma: round(minMean, 3),
    maxMeanLuma: round(maxMean, 3),
    minLumaStd: round(minStd, 3),
    maxLumaStd: round(maxStd, 3),
    minConsecutiveDiff: round(minDiff, 4),
    maxConsecutiveDiff: round(maxDiff, 4),
    avgConsecutiveDiff: round(diffTotal / Math.max(1, diffCount), 4),
    closestNonCardPair: closestPairs[0] || null,
  },
  midpointRows: midpointRows.map((row) => ({
    id: row.id, act: row.act, midpoint: row.midpoint, frameIndex: row.frameIndex,
    meanLuma: row.meanLuma, lumaStd: row.lumaStd,
    pixelSha256: row.pixelSha256, dHash: row.dHash,
  })),
  slotRows,
  blankFrames,
  nearBlankFrames,
  duplicateCandidates,
  lowMotionNonCards,
  staticRuns,
  unexpectedStaticRuns,
  closestPairs: closestPairs.slice(0, 20),
  contactSheet: {
    file: contactPath.slice(root.length + 1),
    files: midFiles.map((name) => join(outDir.slice(root.length + 1), name)),
  },
  issues,
};
await writeFile(reportPath, JSON.stringify(report, null, 2));

const markdown = `# Encoded film audit

Command: \`node tools/audit-film.mjs\`  
Input: \`${mp4.slice(root.length + 1)}\`  
Result: **${ok ? 'PASS' : 'FAIL'}**

- Decoded **${decodedFrames.toLocaleString()} / ${FRAME_COUNT.toLocaleString()}** frames at ${FPS} fps.
- Blank frames: **${blankFrames.length}**; near-blank: ${nearBlankFrames.length}.
- Slot midpoints: **${new Set(midpointRows.map((row) => row.act)).size}/36 distinct acts**, **${new Set(midpointRows.map((row) => row.pixelSha256)).size}/36 unique pixel hashes**.
- Duplicate midpoint candidates: **${duplicateCandidates.length}**; low-motion non-card slots: **${lowMotionNonCards.length}**; unexpected static runs ≥1.5 s: **${unexpectedStaticRuns.length}**.
- Consecutive-frame difference: min ${round(minDiff, 4)}, max ${round(maxDiff, 4)}, average ${round(diffTotal / Math.max(1, diffCount), 4)} on a 0–255 luma scale.
- Closest non-card pair: ${closestPairs[0] ? `${closestPairs[0].a}/${closestPairs[0].b} at ${closestPairs[0].meanAbsDiff}/255, ${closestPairs[0].changedPct}% pixels changed` : 'n/a'}.

The 36 exact midpoint frames extracted from the MP4 are in \`proof/film-audit/\`; their 6×6 contact sheet is \`proof/film-audit-contact.png\`. Only title, credit, maker and subtitle cards are allowed to hold still. Rain, camera drift, actors and scene motion must remain visible in every other slot.
`;
await writeFile(markdownPath, markdown);
console.log(JSON.stringify({ ok, report: reportPath, markdown: markdownPath, contactSheet: contactPath, summary: report.summary, issues }, null, 2));
if (!ok) process.exitCode = 1;
