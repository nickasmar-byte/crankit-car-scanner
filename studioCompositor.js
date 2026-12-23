import sharp from 'sharp';
import { GoogleAuth } from 'google-auth-library';
import { Storage } from '@google-cloud/storage';

const STUDIO_W = 500;
const STUDIO_H = 310;
const GCS_PREFIX = 'studio-v3/';

const vertexAuth = new GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/cloud-platform'],
});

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

function getVertexProject() {
  return (
    process.env.VERTEX_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    ''
  ).trim();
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

/**
 * Generates a 100% uniform, locked-angle dark Vice Sunset showroom studio photograph
 * for any car, truck, SUV, classic, or motorcycle using Vertex AI Gemini Flash Image,
 * and resizes it via sharp to a compact 500x310 catalog JPEG (~13KB).
 */
export async function generateUniformStudioVehicle({ make, model, year, bodyType }) {
  const project = getVertexProject();
  if (!project) return null;

  const client = await vertexAuth.getClient();
  const tokenResp = await client.getAccessToken();
  const accessToken = typeof tokenResp === 'string' ? tokenResp : tokenResp?.token;
  if (!accessToken) return null;

  const yearLabel = year && year >= 1900 ? `${year} ` : '';
  const typeHint = bodyType ? ` (${bodyType})` : '';
  const isMotorcycle = /motorcycle|bike|chopper|cruiser|harley|ducati|kawasaki|yamaha|scooter/i.test(
    `${make} ${model} ${bodyType}`
  );

  const vehicleSubject = isMotorcycle
    ? `a complete ${yearLabel}${make} ${model} motorcycle${typeHint}`
    : `a complete ${yearLabel}${make} ${model}${typeHint}`;

  const prompt = `Studio automotive catalog photograph of ${vehicleSubject}.
Strict uniform framing rules:
- Complete exterior vehicle fully visible from wheel to wheel, all doors, hood, and trunk fully closed, no rider or driver.
- Exact front three-quarter profile angled facing left, centered horizontally, filling approximately 78% of the frame width with balanced padding on all sides.
- Placed on a strictly uniform, minimal dark midnight-obsidian automotive showroom studio backdrop (#141222 upper wall fading cleanly into a smooth dark matte-satin floor #090a12) with a subtle, uniform cyan-to-magenta horizontal ambient glow along the low studio horizon behind the vehicle and a soft natural contact shadow directly under the tires.
- Clean overhead automotive softbox studio lighting, crisp photorealistic Forza Horizon / Gran Turismo garage thumbnail aesthetic.
- Strictly NO text, NO logos on the background, NO watermarks, NO props, NO other vehicles, NO people, NO close-ups of isolated parts or engines.`;

  const models = ['gemini-3.1-flash-lite-image', 'gemini-3.1-flash-image'];

  for (const modelName of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const url = `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(
        project
      )}/locations/global/publishers/google/models/${encodeURIComponent(
        modelName
      )}:generateContent`;

      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['IMAGE'],
            imageConfig: { aspectRatio: '4:3' },
          },
        }),
      });

      if (!resp.ok) {
        if (resp.status === 404 || resp.status === 429 || resp.status === 503) {
          continue;
        }
        return null;
      }

      const payload = await resp.json();
      const parts = payload?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p?.inlineData?.data);
      if (!imgPart?.inlineData?.data) continue;

      const rawBuf = Buffer.from(imgPart.inlineData.data, 'base64');
      const resized = await sharp(rawBuf)
        .resize(STUDIO_W, STUDIO_H, { fit: 'cover', position: 'center' })
        .jpeg({ quality: 86, mozjpeg: true })
        .toBuffer();

      if (resized.length > 1000) {
        return resized;
      }
    } catch {
      // Try next model or fall back cleanly
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}
