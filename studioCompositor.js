import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as ort from 'onnxruntime-web';
import { Storage } from '@google-cloud/storage';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_PATH = path.join(__dirname, 'models', 'u2netp.onnx');
const MODEL_SIZE = 320;
const STUDIO_W = 500;
const STUDIO_H = 310;
const FLOOR_Y = 266;
const MAX_CAR_W = 416;
const MAX_CAR_H = 208;
const GCS_PREFIX = 'studio-v1/';

const STUDIO_BG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="${STUDIO_W}" height="${STUDIO_H}" viewBox="0 0 ${STUDIO_W} ${STUDIO_H}">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#141222"/>
      <stop offset="65%" stop-color="#1c1730"/>
      <stop offset="72%" stop-color="#131020"/>
      <stop offset="100%" stop-color="#090a12"/>
    </linearGradient>
    <radialGradient id="topSoftbox" cx="50%" cy="2%" r="58%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.11"/>
      <stop offset="55%" stop-color="#d8dcff" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="horizonGlow" cx="50%" cy="69%" r="56%">
      <stop offset="0%" stop-color="#ff3b9a" stop-opacity="0.20"/>
      <stop offset="42%" stop-color="#28dcff" stop-opacity="0.11"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="horizonLine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#28dcff" stop-opacity="0"/>
      <stop offset="22%" stop-color="#28dcff" stop-opacity="0.26"/>
      <stop offset="52%" stop-color="#ff3b9a" stop-opacity="0.34"/>
      <stop offset="80%" stop-color="#ff9948" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#ff9948" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="floorSheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.05"/>
      <stop offset="35%" stop-color="#ffffff" stop-opacity="0.015"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.18"/>
    </linearGradient>
  </defs>
  <rect width="${STUDIO_W}" height="${STUDIO_H}" fill="url(#wall)"/>
  <rect width="${STUDIO_W}" height="${STUDIO_H}" fill="url(#topSoftbox)"/>
  <ellipse cx="250" cy="214" rx="244" ry="92" fill="url(#horizonGlow)"/>
  <rect x="0" y="216" width="${STUDIO_W}" height="${STUDIO_H - 216}" fill="url(#floorSheen)"/>
  <rect x="0" y="216" width="${STUDIO_W}" height="1.5" fill="url(#horizonLine)"/>
</svg>`;

let studioBgPromise = null;
let sessionPromise = null;
let inferenceTail = Promise.resolve();
let gcsBucket = undefined;

function getGcsBucket() {
  if (gcsBucket !== undefined) return gcsBucket;
  const bucketName = (process.env.STUDIO_CACHE_BUCKET || '').trim();
  if (!bucketName) {
    gcsBucket = null;
    return null;
  }
  try {
    const storage = new Storage();
    gcsBucket = storage.bucket(bucketName);
  } catch (err) {
    console.warn('Studio GCS cache unavailable:', err instanceof Error ? err.message : err);
    gcsBucket = null;
  }
  return gcsBucket;
}

function toSafeObjectKey(cacheKey) {
  return (
    GCS_PREFIX +
    String(cacheKey)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 120) +
    '.jpg'
  );
}

export async function readStudioCacheFromGcs(cacheKey) {
  const bucket = getGcsBucket();
  if (!bucket) return null;
  try {
    const file = bucket.file(toSafeObjectKey(cacheKey));
    const [exists] = await file.exists();
    if (!exists) return null;
    const [buf] = await file.download();
    if (buf && buf.length > 1000) {
      return { buffer: buf, contentType: 'image/jpeg', isFallback: false };
    }
  } catch {
    // Non-fatal: proceed to render on cache miss/error
  }
  return null;
}

export function writeStudioCacheToGcs(cacheKey, buffer) {
  const bucket = getGcsBucket();
  if (!bucket || !buffer || buffer.length < 1000) return;
  const file = bucket.file(toSafeObjectKey(cacheKey));
  file
    .save(buffer, {
      contentType: 'image/jpeg',
      resumable: false,
      metadata: {
        cacheControl: 'public, max-age=2592000',
      },
    })
    .catch((err) => {
      console.warn('Studio GCS cache write skipped:', err instanceof Error ? err.message : err);
    });
}

function getStudioBackground() {
  if (!studioBgPromise) {
    studioBgPromise = sharp(Buffer.from(STUDIO_BG_SVG)).png().toBuffer();
  }
  return studioBgPromise;
}

function getSegmentationSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      // Keep single-threaded WASM inside Cloud Run to minimize memory footprint
      ort.env.wasm.numThreads = 1;
      const modelBytes = await fs.readFile(MODEL_PATH);
      return ort.InferenceSession.create(modelBytes, {
        executionProviders: ['wasm'],
      });
    })().catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

function enqueueInference(fn) {
  const run = inferenceTail.then(fn, fn);
  inferenceTail = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function runSegmentationMask(imgBuf, origW, origH) {
  const session = await getSegmentationSession();

  const { data: rgb } = await sharp(imgBuf)
    .resize(MODEL_SIZE, MODEL_SIZE, { fit: 'fill' })
    .removeAlpha()
    .toColorspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = MODEL_SIZE * MODEL_SIZE;
  const floatData = new Float32Array(3 * pixels);
  const mean0 = 0.485;
  const mean1 = 0.456;
  const mean2 = 0.406;
  const std0 = 0.229;
  const std1 = 0.224;
  const std2 = 0.225;

  for (let i = 0; i < pixels; i++) {
    floatData[i] = (rgb[i * 3] / 255 - mean0) / std0;
    floatData[pixels + i] = (rgb[i * 3 + 1] / 255 - mean1) / std1;
    floatData[2 * pixels + i] = (rgb[i * 3 + 2] / 255 - mean2) / std2;
  }

  const tensor = new ort.Tensor('float32', floatData, [1, 3, MODEL_SIZE, MODEL_SIZE]);
  const outputs = await session.run({ [session.inputNames[0]]: tensor });
  const rawMask = outputs[session.outputNames[0]].data;

  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < rawMask.length; i++) {
    const v = rawMask[i];
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const range = max - min || 1;
  const maskBytes = Buffer.alloc(pixels);
  for (let i = 0; i < pixels; i++) {
    let v = (rawMask[i] - min) / range;
    // Crisp soft-threshold eliminates faint sky/road wisps while keeping smooth edges
    v = Math.min(1, Math.max(0, (v - 0.36) / 0.36));
    maskBytes[i] = Math.round(v * 255);
  }

  // Must use fit: 'fill' so square mask maps 1:1 back onto original aspect ratio
  const { data: fullMask, info: maskInfo } = await sharp(maskBytes, {
    raw: { width: MODEL_SIZE, height: MODEL_SIZE, channels: 1 },
  })
    .resize(origW, origH, { fit: 'fill', kernel: 'cubic' })
    .toColourspace('b-w')
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });

  return { fullMask, maskChannels: maskInfo.channels };
}

/**
 * Cuts out the vehicle from a raw stock photo, tightly crops and normalizes its size,
 * and places it onto our uniform Vice Sunset dark studio showroom floor with contact shadow.
 */
export async function compositeCarOntoStudio(rawImageBuffer) {
  const normalizedImg = await sharp(rawImageBuffer)
    .rotate()
    .resize({ width: 640, height: 480, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 92 })
    .toBuffer();

  const meta = await sharp(normalizedImg).metadata();
  const origW = meta.width || 0;
  const origH = meta.height || 0;
  if (origW < 80 || origH < 50) {
    throw new Error('Source image too small for studio compositing.');
  }

  const [{ fullMask, maskChannels }, bgBuf, origRaw] = await Promise.all([
    enqueueInference(() => runSegmentationMask(normalizedImg, origW, origH)),
    getStudioBackground(),
    sharp(normalizedImg)
      .removeAlpha()
      .toColorspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ]);

  const origRgb = origRaw.data;
  const rgbChannels = origRaw.info.channels;
  const rgba = Buffer.alloc(origW * origH * 4);

  let minX = origW;
  let minY = origH;
  let maxX = 0;
  let maxY = 0;
  let fgPixels = 0;

  for (let y = 0; y < origH; y++) {
    for (let x = 0; x < origW; x++) {
      const idx = y * origW + x;
      const a = fullMask[idx * maskChannels];
      rgba[idx * 4] = origRgb[idx * rgbChannels];
      rgba[idx * 4 + 1] = origRgb[idx * rgbChannels + 1];
      rgba[idx * 4 + 2] = origRgb[idx * rgbChannels + 2];
      rgba[idx * 4 + 3] = a;
      if (a > 140) {
        fgPixels++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  const fgRatio = fgPixels / (origW * origH);
  // Sanity check: if segmentation failed (almost empty or whole rectangle), keep safe fallback
  if (fgRatio < 0.06 || fgRatio > 0.94 || maxX <= minX + 20 || maxY <= minY + 15) {
    return null;
  }

  const pad = 3;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const cropW = Math.min(origW - left, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(origH - top, maxY - minY + 1 + pad * 2);

  const scale = Math.min(MAX_CAR_W / cropW, MAX_CAR_H / cropH);
  const targetW = Math.max(1, Math.round(cropW * scale));
  const targetH = Math.max(1, Math.round(cropH * scale));

  const cutoutPng = await sharp(rgba, {
    raw: { width: origW, height: origH, channels: 4 },
  })
    .extract({ left, top, width: cropW, height: cropH })
    .resize(targetW, targetH, { fit: 'fill' })
    .png()
    .toBuffer();

  const placeLeft = Math.round((STUDIO_W - targetW) / 2);
  const placeTop = Math.max(18, Math.round(FLOOR_Y - targetH));

  // Dual-layer studio contact shadow sized to the cropped car's exact width
  const outerRx = Math.round(targetW * 0.48);
  const innerRx = Math.round(targetW * 0.41);
  const shadowSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${STUDIO_W}" height="${STUDIO_H}">
    <defs>
      <radialGradient id="shOuter" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#000000" stop-opacity="0.72"/>
        <stop offset="62%" stop-color="#000000" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="shCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#000000" stop-opacity="0.92"/>
        <stop offset="70%" stop-color="#000000" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="${Math.round(STUDIO_W / 2)}" cy="${FLOOR_Y - 4}" rx="${outerRx}" ry="19" fill="url(#shOuter)"/>
    <ellipse cx="${Math.round(STUDIO_W / 2)}" cy="${FLOOR_Y - 7}" rx="${innerRx}" ry="9" fill="url(#shCore)"/>
  </svg>`;
  const shadowBuf = await sharp(Buffer.from(shadowSvg)).png().toBuffer();

  return sharp(bgBuf)
    .composite([
      { input: shadowBuf, left: 0, top: 0 },
      { input: cutoutPng, left: placeLeft, top: placeTop },
    ])
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}
