#!/usr/bin/env node
/**
 * Capture and audit every one of the 36 fixed film slots.
 *
 * Outputs:
 *   proof/film-coverage/Fxx-act-mid.png  (36 clean 1280x720 frames)
 *   proof/film-coverage/coverage-report.json
 *   proof/film-coverage/coverage-report.md
 *   proof/film-coverage-contact.png      (6x6 labelled contact sheet)
 */

import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argValue = (name) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : null;
};
const externalOrigin = argValue('--origin') || process.env.FILM_ORIGIN || null;
const edit = JSON.parse(await readFile(resolve(root, 'proof/film/work/Edit.private.json'), 'utf8'));
const out = resolve(root, 'proof/film-coverage');
const contactPath = resolve(root, 'proof/film-coverage-contact.png');
await mkdir(out, { recursive: true });

const chrome = process.env.LOCAL_BROWSER || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const thresholds = Object.freeze({
  blankLumaStd: 3,
  blankUniqueColors: 12,
  duplicateMeanAbsDiff255: 2.5,
  duplicateHamming: 4,
  staticMeanAbsDiff255: 0.2,
  lowMotionMeanAbsDiff255: 1.0,
  cardTextSafeMarginPx: 24,
});
const CARD_ACTS = new Set(['title', 'credit', 'maker', 'subtitle']);

let server = null;
let origin = externalOrigin;
if (!origin) {
  server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  origin = await new Promise((resolveUrl, reject) => {
    const timer = setTimeout(() => reject(new Error('Server did not start.')), 10000);
    let stdout = '';
    let stderr = '';
    server.stdout.on('data', (chunk) => {
      stdout += chunk;
      const match = stdout.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (match) {
        clearTimeout(timer);
        resolveUrl(match[0].slice(0, -1));
      }
    });
    server.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    server.on('exit', (code) => {
      if (code && !stdout.match(/http:\/\/127\.0\.0\.1:\d+\//)) {
        clearTimeout(timer);
        reject(new Error(`Server exited ${code}: ${stderr}`));
      }
    });
  });
}

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');
const round = (value, places = 4) => Number(Number(value).toFixed(places));
const EXPECTED_PRE_EDIT_SHA256 = '27b768a32951ff328e1946d7c05aa9b77f818851150ea84f36ab953d99019b18';
const currentToolPath = resolve(root, 'tools/film-coverage.mjs');
const currentToolBuffer = await readFile(currentToolPath);
const preEditArchivePath = join(out, 'film-coverage.pre-edit.mjs');
let preEditArchive = null;
try {
  const buffer = await readFile(preEditArchivePath);
  const digest = sha256(buffer);
  preEditArchive = {
    file: 'proof/film-coverage/film-coverage.pre-edit.mjs',
    bytes: buffer.length,
    sha256: digest,
    expectedOriginalSha256: EXPECTED_PRE_EDIT_SHA256,
    matchesOriginalDigest: digest === EXPECTED_PRE_EDIT_SHA256,
  };
} catch {
  preEditArchive = null;
}
const tooling = {
  currentTool: {
    file: 'tools/film-coverage.mjs',
    bytes: currentToolBuffer.length,
    sha256: sha256(currentToolBuffer),
  },
  preEditArchive,
};

function compareSignatures(a, b) {
  if (!a || !b || a.length !== b.length) return { meanAbsDiff: 255, changedPct: 100 };
  let sum = 0;
  let channels = 0;
  let changedPixels = 0;
  const pixels = Math.floor(a.length / 4);
  for (let pixel = 0; pixel < pixels; pixel += 1) {
    const offset = pixel * 4;
    const diff = (
      Math.abs(a[offset] - b[offset])
      + Math.abs(a[offset + 1] - b[offset + 1])
      + Math.abs(a[offset + 2] - b[offset + 2])
    ) / 3;
    sum += Math.abs(a[offset] - b[offset])
      + Math.abs(a[offset + 1] - b[offset + 1])
      + Math.abs(a[offset + 2] - b[offset + 2]);
    channels += 3;
    if (diff > 10) changedPixels += 1;
  }
  return {
    meanAbsDiff: sum / Math.max(1, channels),
    changedPct: (changedPixels / Math.max(1, pixels)) * 100,
  };
}

function differenceHash(signature, width = 64, height = 36) {
  // Resize the 64x36 RGB signature to a 9x8 gray field, then compare horizontal
  // neighbours. It catches identical compositions even when colours move slightly.
  const gray = new Float64Array(9 * 8);
  for (let cy = 0; cy < 8; cy += 1) {
    for (let cx = 0; cx < 9; cx += 1) {
      let total = 0;
      let count = 0;
      const x0 = Math.floor(cx * width / 9);
      const x1 = Math.max(x0 + 1, Math.floor((cx + 1) * width / 9));
      const y0 = Math.floor(cy * height / 8);
      const y1 = Math.max(y0 + 1, Math.floor((cy + 1) * height / 8));
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const offset = (y * width + x) * 4;
          total += 0.2126 * signature[offset] + 0.7152 * signature[offset + 1] + 0.0722 * signature[offset + 2];
          count += 1;
        }
      }
      gray[cy * 9 + cx] = total / Math.max(1, count);
    }
  }
  let bits = 0n;
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      bits = (bits << 1n) | (gray[y * 9 + x] > gray[y * 9 + x + 1] ? 1n : 0n);
    }
  }
  return bits.toString(16).padStart(16, '0');
}

function hammingDistance(a, b) {
  let value = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let count = 0;
  while (value) {
    count += Number(value & 1n);
    value >>= 1n;
  }
  return count;
}

const errors = [];
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: chrome,
    args: ['--use-angle=metal', '--enable-webgl'],
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('requestfailed', (request) => errors.push(`requestfailed: ${request.url()}`));

  await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await page.evaluate(async (filmEdit) => {
    const { FilmStage } = await import('./src/film/film-stage.js');
    const { createInitialState } = await import('./src/sim/state.js');
    document.getElementById('film-layer').hidden = false;
    const stage = new FilmStage(
      document.getElementById('film-canvas'),
      filmEdit,
      createInitialState({ seed: 612 }),
    );
    stage.resize(1280, 720);
    window.__coverageStage = stage;

    window.__coverageAnalyze = async (dataUrl) => {
      const image = new Image();
      image.src = dataUrl;
      await image.decode();

      const sampleW = 96;
      const sampleH = 54;
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = sampleW;
      sampleCanvas.height = sampleH;
      const sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true });
      sampleContext.imageSmoothingEnabled = true;
      sampleContext.imageSmoothingQuality = 'high';
      sampleContext.drawImage(image, 0, 0, sampleW, sampleH);
      const pixels = sampleContext.getImageData(0, 0, sampleW, sampleH).data;

      const total = sampleW * sampleH;
      const luma = new Float32Array(total);
      const histogram = new Uint32Array(32);
      const colors = new Map();
      let sumLuma = 0;
      let sumLumaSq = 0;
      let sumSaturation = 0;
      let centerSum = 0;
      let centerSq = 0;
      let centerCount = 0;
      for (let y = 0; y < sampleH; y += 1) {
        for (let x = 0; x < sampleW; x += 1) {
          const index = y * sampleW + x;
          const offset = index * 4;
          const r = pixels[offset];
          const g = pixels[offset + 1];
          const b = pixels[offset + 2];
          const value = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          luma[index] = value;
          sumLuma += value;
          sumLumaSq += value * value;
          histogram[Math.min(31, Math.floor(value / 8))] += 1;
          sumSaturation += (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
          const key = ((r >> 5) << 10) | ((g >> 5) << 5) | (b >> 5);
          colors.set(key, (colors.get(key) ?? 0) + 1);
          if (x >= sampleW * 0.2 && x < sampleW * 0.8 && y >= sampleH * 0.18 && y < sampleH * 0.82) {
            centerSum += value;
            centerSq += value * value;
            centerCount += 1;
          }
        }
      }
      let dominant = 0;
      for (const count of colors.values()) if (count > dominant) dominant = count;
      let entropy = 0;
      for (const count of histogram) {
        if (!count) continue;
        const probability = count / total;
        entropy -= probability * Math.log2(probability);
      }
      let edgeSum = 0;
      let edgeCount = 0;
      for (let y = 0; y < sampleH; y += 1) {
        for (let x = 0; x < sampleW; x += 1) {
          const current = luma[y * sampleW + x];
          if (x + 1 < sampleW) {
            edgeSum += Math.abs(current - luma[y * sampleW + x + 1]);
            edgeCount += 1;
          }
          if (y + 1 < sampleH) {
            edgeSum += Math.abs(current - luma[(y + 1) * sampleW + x]);
            edgeCount += 1;
          }
        }
      }
      const meanLuma = sumLuma / total;
      const lumaStd = Math.sqrt(Math.max(0, sumLumaSq / total - meanLuma * meanLuma));
      const centerMean = centerSum / Math.max(1, centerCount);
      const centerStd = Math.sqrt(Math.max(0, centerSq / Math.max(1, centerCount) - centerMean * centerMean));

      // Compact 64x36 RGB signature shared by every similarity check.
      const signatureCanvas = document.createElement('canvas');
      signatureCanvas.width = 64;
      signatureCanvas.height = 36;
      const signatureContext = signatureCanvas.getContext('2d', { willReadFrequently: true });
      signatureContext.imageSmoothingEnabled = true;
      signatureContext.imageSmoothingQuality = 'high';
      signatureContext.drawImage(image, 0, 0, 64, 36);
      const signature = Array.from(signatureContext.getImageData(0, 0, 64, 36).data);

      return {
        stats: {
          meanLuma: Number(meanLuma.toFixed(3)),
          lumaStd: Number(lumaStd.toFixed(3)),
          centerMean: Number(centerMean.toFixed(3)),
          centerStd: Number(centerStd.toFixed(3)),
          edgeEnergy: Number((edgeSum / Math.max(1, edgeCount)).toFixed(3)),
          entropyBits: Number(entropy.toFixed(3)),
          uniqueColors: colors.size,
          dominantShare: Number((dominant / total).toFixed(4)),
          saturation: Number((sumSaturation / total).toFixed(4)),
        },
        signature,
      };
    };

    window.__coverageCardBounds = async (dataUrl) => {
      const image = new Image();
      image.src = dataUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
      let minX = width;
      let minY = height;
      let maxX = -1;
      let maxY = -1;
      let count = 0;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const offset = (y * width + x) * 4;
          const r = data[offset];
          const g = data[offset + 1];
          const b = data[offset + 2];
          if (r > 190 && g > 180 && b > 140 && Math.max(r, g, b) - Math.min(r, g, b) < 95) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            count += 1;
          }
        }
      }
      if (maxX < 0) return { count: 0, margins: null, minMargin: null };
      const margins = {
        left: minX,
        right: width - 1 - maxX,
        top: minY,
        bottom: height - 1 - maxY,
      };
      return {
        count,
        bbox: { minX, minY, maxX, maxY, width, height },
        margins,
        minMargin: Math.min(...Object.values(margins)),
      };
    };
  }, edit);

  const results = [];
  const sheetFrames = [];
  for (const slot of edit.slots) {
    const duration = slot.end - slot.start;
    const mid = (slot.start + slot.end) / 2;
    const sampleTimes = [
      slot.start + duration * 0.12,
      mid,
      slot.end - duration * 0.12,
    ].map((value) => Number(value.toFixed(4)));
    const sampled = await page.evaluate(async (times) => {
      const frames = [];
      for (const time of times) {
        window.__coverageStage.renderAt(time);
        const dataUrl = window.__coverageStage.canvas.toDataURL('image/png');
        const analysis = await window.__coverageAnalyze(dataUrl);
        frames.push({ time, dataUrl, stats: analysis.stats, signature: analysis.signature });
      }
      return frames;
    }, sampleTimes);

    const startToMid = compareSignatures(sampled[0].signature, sampled[1].signature);
    const midToEnd = compareSignatures(sampled[1].signature, sampled[2].signature);
    const startToEnd = compareSignatures(sampled[0].signature, sampled[2].signature);
    const maxDiff = Math.max(startToMid.meanAbsDiff, midToEnd.meanAbsDiff, startToEnd.meanAbsDiff);
    const maxChangedPct = Math.max(startToMid.changedPct, midToEnd.changedPct, startToEnd.changedPct);
    const variation = {
      startToMid: {
        meanAbsDiff: round(startToMid.meanAbsDiff),
        changedPct: round(startToMid.changedPct, 2),
      },
      midToEnd: {
        meanAbsDiff: round(midToEnd.meanAbsDiff),
        changedPct: round(midToEnd.changedPct, 2),
      },
      startToEnd: {
        meanAbsDiff: round(startToEnd.meanAbsDiff),
        changedPct: round(startToEnd.changedPct, 2),
      },
      maxMeanAbsDiff: round(maxDiff),
      maxChangedPct: round(maxChangedPct, 2),
    };

    const midFrame = sampled[1];
    const cardBounds = CARD_ACTS.has(slot.act)
      ? await page.evaluate(async (dataUrl) => window.__coverageCardBounds(dataUrl), midFrame.dataUrl)
      : null;
    const buffer = Buffer.from(midFrame.dataUrl.split(',')[1], 'base64');
    const name = `${slot.id}-${slot.act}-${String(mid).replace('.', '_')}s.png`;
    await writeFile(join(out, name), buffer);
    const stats = midFrame.stats;
    const blankReason = stats.lumaStd < thresholds.blankLumaStd
      ? 'flat-luma'
      : stats.uniqueColors < thresholds.blankUniqueColors
        ? 'too-few-colors'
        : (stats.meanLuma < 6 && stats.lumaStd < 6)
          ? 'near-black'
          : null;
    const result = {
      index: results.length,
      id: slot.id,
      act: slot.act,
      title: slot.title,
      start: slot.start,
      end: slot.end,
      time: mid,
      sampleTimes,
      file: name,
      bytes: buffer.length,
      sha256: sha256(buffer),
      stats,
      blank: Boolean(blankReason),
      blankReason,
      variation,
      static: maxDiff < thresholds.staticMeanAbsDiff255,
      lowMotion: maxDiff >= thresholds.staticMeanAbsDiff255 && maxDiff < thresholds.lowMotionMeanAbsDiff255,
      cardBounds,
      dHash: differenceHash(midFrame.signature),
      signature: midFrame.signature,
    };
    results.push(result);
    sheetFrames.push({
      id: slot.id,
      act: slot.act,
      time: mid,
      dataUrl: midFrame.dataUrl,
      status: blankReason ? 'BLANK' : 'OK',
      variation: variation.maxMeanAbsDiff,
    });
  }

  // Pairwise similarity and a nearest neighbour for every slot.
  const pairs = [];
  const nearestBySlot = new Map();
  for (let i = 0; i < results.length; i += 1) {
    for (let j = i + 1; j < results.length; j += 1) {
      const diff = compareSignatures(results[i].signature, results[j].signature);
      const hamming = hammingDistance(results[i].dHash, results[j].dHash);
      const pair = {
        a: results[i].id,
        b: results[j].id,
        aAct: results[i].act,
        bAct: results[j].act,
        meanAbsDiff: round(diff.meanAbsDiff),
        similarity: round(1 - diff.meanAbsDiff / 255, 6),
        changedPct: round(diff.changedPct, 2),
        dHashHamming: hamming,
        duplicateCandidate: diff.meanAbsDiff < thresholds.duplicateMeanAbsDiff255
          || (diff.meanAbsDiff < 5 && hamming <= thresholds.duplicateHamming),
      };
      pairs.push(pair);
      for (const [self, other] of [[i, j], [j, i]]) {
        const previous = nearestBySlot.get(results[self].id);
        if (!previous || diff.meanAbsDiff < previous.meanAbsDiff) {
          nearestBySlot.set(results[self].id, {
            other: results[other].id,
            otherAct: results[other].act,
            meanAbsDiff: round(diff.meanAbsDiff),
            similarity: round(1 - diff.meanAbsDiff / 255, 6),
            dHashHamming: hamming,
          });
        }
      }
    }
  }
  pairs.sort((left, right) => left.meanAbsDiff - right.meanAbsDiff || left.dHashHamming - right.dHashHamming);
  for (const result of results) {
    result.nearest = nearestBySlot.get(result.id) ?? null;
    delete result.signature;
  }

  const blankFrames = results.filter((result) => result.blank);
  const duplicateCandidates = pairs.filter((pair) => pair.duplicateCandidate);
  const staticSlots = results.filter((result) => result.static);
  const unexpectedStaticSlots = staticSlots.filter((result) => !CARD_ACTS.has(result.act));
  const lowMotionSlots = results.filter((result) => result.lowMotion && !CARD_ACTS.has(result.act));
  const duplicateHashes = results.filter(
    (result, index, all) => all.findIndex((other) => other.sha256 === result.sha256) !== index,
  );
  const expectedIds = Array.from({ length: 36 }, (_, index) => `F${String(index).padStart(2, '0')}`);
  const actualIds = results.map((result) => result.id);
  const exact36 = results.length === 36 && expectedIds.every((id, index) => id === actualIds[index]);
  const uniqueActCount = new Set(results.map((result) => result.act)).size;
  const exactUniqueActs = uniqueActCount === 36 && new Set(results.map((result) => result.act)).size === results.length;
  const uniqueHashes = new Set(results.map((result) => result.sha256)).size;
  const cardMarginWarnings = results.filter(
    (result) => result.cardBounds?.minMargin !== null
      && result.cardBounds?.minMargin !== undefined
      && result.cardBounds.minMargin < thresholds.cardTextSafeMarginPx,
  );

  const issues = [];
  const warnings = [];
  if (!exact36) issues.push(`Slot sequence is not exactly F00…F35 (${results.length} frames).`);
  if (!exactUniqueActs) issues.push(`Expected 36 distinct acts, found ${uniqueActCount}.`);
  if (errors.length) issues.push(`${errors.length} browser/runtime error(s).`);
  if (!preEditArchive) {
    issues.push('Pre-edit coverage tool archive is missing from proof/film-coverage/.');
  } else if (!preEditArchive.matchesOriginalDigest) {
    issues.push('Pre-edit coverage tool archive does not match the recorded original SHA-256.');
  }
  for (const frame of blankFrames) issues.push(`${frame.id} ${frame.act}: blank frame (${frame.blankReason}).`);
  for (const pair of duplicateCandidates) {
    issues.push(`${pair.a}/${pair.b}: duplicate candidate (${pair.meanAbsDiff}/255, dHash ${pair.dHashHamming}).`);
  }
  if (duplicateHashes.length) issues.push(`${duplicateHashes.length} frame(s) share byte-identical PNG hashes.`);
  for (const frame of unexpectedStaticSlots) {
    issues.push(`${frame.id} ${frame.act}: non-card slot has no measurable motion (${frame.variation.maxMeanAbsDiff}/255).`);
  }
  for (const frame of cardMarginWarnings) {
    const side = Object.entries(frame.cardBounds.margins).sort((left, right) => left[1] - right[1])[0][0];
    warnings.push(`${frame.id} ${frame.act}: bright text reaches within ${frame.cardBounds.minMargin}px of the ${side} edge (guideline ${thresholds.cardTextSafeMarginPx}px).`);
  }

  // Build the labelled 6x6 sheet from the same clean frames in memory.
  const sheetData = await page.evaluate(async ({ frames, columns, rows, tileWidth, imageHeight, labelHeight }) => {
    const canvas = document.createElement('canvas');
    canvas.width = columns * tileWidth;
    canvas.height = rows * (imageHeight + labelHeight);
    const context = canvas.getContext('2d');
    context.fillStyle = '#10182a';
    context.fillRect(0, 0, canvas.width, canvas.height);
    for (let index = 0; index < frames.length; index += 1) {
      const frame = frames[index];
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = column * tileWidth;
      const y = row * (imageHeight + labelHeight);
      const image = new Image();
      image.src = frame.dataUrl;
      await image.decode();
      context.drawImage(image, x, y, tileWidth, imageHeight);
      context.fillStyle = frame.status === 'OK' ? '#0b1325' : '#6b1721';
      context.fillRect(x, y + imageHeight, tileWidth, labelHeight);
      context.fillStyle = '#f3e5c5';
      context.font = '700 17px "Avenir Next", "Helvetica Neue", sans-serif';
      context.textBaseline = 'middle';
      const label = `${frame.id} · ${frame.act} · ${Number(frame.time.toFixed(1))}s`;
      context.fillText(label, x + 10, y + imageHeight + labelHeight / 2 + 1, tileWidth - 94);
      context.textAlign = 'right';
      context.fillStyle = frame.variation >= 0.2 ? '#8fe0c0' : '#e2ac52';
      context.fillText(`Δ${Number(frame.variation).toFixed(2)}`, x + tileWidth - 10, y + imageHeight + labelHeight / 2 + 1);
      context.textAlign = 'left';
      context.strokeStyle = frame.status === 'OK' ? '#54766f' : '#e64632';
      context.lineWidth = 2;
      context.strokeRect(x + 1, y + 1, tileWidth - 2, imageHeight + labelHeight - 2);
    }
    return canvas.toDataURL('image/png');
  }, {
    frames: sheetFrames,
    columns: 6,
    rows: 6,
    tileWidth: 400,
    imageHeight: 225,
    labelHeight: 30,
  });
  const contactBuffer = Buffer.from(sheetData.split(',')[1], 'base64');
  await writeFile(contactPath, contactBuffer);

  const startedAt = new Date().toISOString();
  const report = {
    schema: 'rain-film-coverage-v2',
    generatedAt: startedAt,
    origin,
    viewport: { width: 1280, height: 720 },
    expected: { slots: 36, columns: 6, rows: 6, uniqueActs: 36 },
    thresholds,
    summary: {
      ok: issues.length === 0,
      frameCount: results.length,
      uniqueActCount,
      exact36,
      exactUniqueActs,
      nonBlankCount: results.length - blankFrames.length,
      blankCount: blankFrames.length,
      uniquePngHashes: uniqueHashes,
      duplicateCandidateCount: duplicateCandidates.length,
      staticCount: staticSlots.length,
      staticActs: staticSlots.map((result) => result.act),
      unexpectedStaticCount: unexpectedStaticSlots.length,
      lowMotionNonCardCount: lowMotionSlots.length,
      runtimeErrors: errors.length,
      warningCount: warnings.length,
      minBytes: Math.min(...results.map((result) => result.bytes)),
      maxBytes: Math.max(...results.map((result) => result.bytes)),
      contactSheet: {
        file: 'proof/film-coverage-contact.png',
        width: 2400,
        height: 1530,
        bytes: contactBuffer.length,
        sha256: sha256(contactBuffer),
      },
    },
    checks: {
      exact36,
      uniqueActs: exactUniqueActs,
      nonBlank: blankFrames.length === 0,
      noDuplicateCandidates: duplicateCandidates.length === 0,
      uniquePngHashes: uniqueHashes === 36,
      noRuntimeErrors: errors.length === 0,
      noUnexpectedStatic: unexpectedStaticSlots.length === 0,
      cardTextSafeMargins: cardMarginWarnings.length === 0,
      preEditArchiveMatchesOriginal: Boolean(preEditArchive?.matchesOriginalDigest),
    },
    tooling,
    issues,
    warnings,
    blankFrames: blankFrames.map((frame) => ({ id: frame.id, act: frame.act, reason: frame.blankReason })),
    duplicateCandidates,
    closestPairs: pairs.slice(0, 16),
    staticSlots: staticSlots.map((frame) => ({
      id: frame.id,
      act: frame.act,
      expectedCard: CARD_ACTS.has(frame.act),
      maxMeanAbsDiff: frame.variation.maxMeanAbsDiff,
    })),
    lowMotionSlots: lowMotionSlots.map((frame) => ({
      id: frame.id,
      act: frame.act,
      maxMeanAbsDiff: frame.variation.maxMeanAbsDiff,
      maxChangedPct: frame.variation.maxChangedPct,
    })),
    results,
    errors,
  };
  await writeFile(join(out, 'coverage-report.json'), `${JSON.stringify(report, null, 2)}\n`);

  const tableRows = results.map((result) => (
    `| ${result.id} | \`${result.act}\` | ${result.time}s | ${result.bytes} | \`${result.sha256.slice(0, 12)}\` | `
    + `${result.stats.meanLuma.toFixed(1)} / ${result.stats.lumaStd.toFixed(1)} | ${result.stats.uniqueColors} | `
    + `${result.variation.maxMeanAbsDiff.toFixed(2)} / ${result.variation.maxChangedPct.toFixed(1)}% | `
    + `${result.nearest?.other ?? '—'} (${result.nearest?.meanAbsDiff ?? '—'}) |`
  )).join('\n');
  const duplicateText = duplicateCandidates.length
    ? duplicateCandidates.map((pair) => `- ${pair.a}/${pair.b}: mean diff ${pair.meanAbsDiff}/255, similarity ${pair.similarity}, dHash Hamming ${pair.dHashHamming}`).join('\n')
    : '- None under the configured thresholds.';
  const staticText = staticSlots.length
    ? staticSlots.map((frame) => `- ${frame.id} \`${frame.act}\`: max mean diff ${frame.variation.maxMeanAbsDiff}/255${CARD_ACTS.has(frame.act) ? ' (authored text card)' : ' (UNEXPECTED)'}`).join('\n')
    : '- None.';
  const lowMotionText = lowMotionSlots.length
    ? lowMotionSlots.map((frame) => `- ${frame.id} \`${frame.act}\`: max mean diff ${frame.variation.maxMeanAbsDiff}/255, changed pixels ${frame.variation.maxChangedPct}%`).join('\n')
    : '- None.';
  const markdown = `# Film coverage audit

Generated: ${startedAt}  
Origin: ${origin}  
Viewport: 1280×720  
Frames: **${results.length}/36** · Unique acts: **${uniqueActCount}/36** · Nonblank: **${results.length - blankFrames.length}/36** · Unique PNG hashes: **${uniqueHashes}/36**

## Result

Automated coverage: **${issues.length === 0 ? 'PASS' : 'REVIEW'}**

- Exact F00–F35 sequence: ${exact36 ? 'yes' : 'no'}
- All 36 act IDs distinct: ${exactUniqueActs ? 'yes' : 'no'}
- Blank frames: ${blankFrames.length}
- Duplicate candidates: ${duplicateCandidates.length}
- Static slots: ${staticSlots.length} (${staticSlots.map((frame) => frame.act).join(', ') || 'none'})
- Unexpected non-card static slots: ${unexpectedStaticSlots.length}
- Runtime errors: ${errors.length}
- Contact sheet: \`proof/film-coverage-contact.png\` (2400×1530, ${contactBuffer.length} bytes, SHA-256 \`${sha256(contactBuffer)}\`)

## Automated issues

${issues.length ? issues.map((issue) => `- ${issue}`).join('\n') : '- None.'}

## Tool provenance

- Current capture tool: \`tools/film-coverage.mjs\`, ${tooling.currentTool.bytes} bytes, SHA-256 \`${tooling.currentTool.sha256}\`.
- Pre-edit capture tool archive: \`proof/film-coverage/film-coverage.pre-edit.mjs\`, ${preEditArchive?.bytes ?? 'missing'} bytes, SHA-256 \`${preEditArchive?.sha256 ?? 'missing'}\`.
- Recorded pre-edit original SHA-256: \`${EXPECTED_PRE_EDIT_SHA256}\`; archive match: **${preEditArchive?.matchesOriginalDigest ? 'yes' : 'no'}**.

## Layout warnings

${warnings.length ? warnings.map((warning) => `- ${warning}`).join('\n') : '- None.'}

## Duplicate candidates

${duplicateText}

## Static slots

${staticText}

## Low-motion non-card slots (review)

${lowMotionText}

## Frame table

Mean luma / standard deviation are on a 96×54 downsample. Variation is the largest mean RGB difference (0–255) among the 12%/50%/88% samples inside the slot; changed pixels use an 8-bit threshold.

| Slot | Act | Mid | Bytes | SHA-256 | Luma mean/std | Colors | Motion Δ / changed | Nearest frame (Δ) |
| --- | --- | ---: | ---: | --- | --- | ---: | --- | --- |
${tableRows}

## Clean-frame files

Each row above names a clean 1280×720 PNG in \`proof/film-coverage/\`; the contact sheet adds only its caption strip outside the clean frame.
`;
  await writeFile(join(out, 'coverage-report.md'), markdown);

  console.log(JSON.stringify({
    ok: report.summary.ok,
    count: report.summary.frameCount,
    uniqueActCount: report.summary.uniqueActCount,
    nonBlankCount: report.summary.nonBlankCount,
    uniquePngHashes: report.summary.uniquePngHashes,
    duplicateCandidateCount: report.summary.duplicateCandidateCount,
    staticActs: report.summary.staticActs,
    warningCount: report.summary.warningCount,
    minBytes: report.summary.minBytes,
    contactSheet: report.summary.contactSheet,
    tooling,
    issues,
    warnings,
    out,
  }, null, 2));
  if (!report.summary.ok) process.exitCode = 1;
} finally {
  await browser?.close();
  if (server) server.kill('SIGTERM');
}

