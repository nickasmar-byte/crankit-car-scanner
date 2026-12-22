import type { RarityTier } from '../types';

export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatCompactUsd(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  }
  if (amount >= 10_000) {
    return `$${Math.round(amount / 1000)}K`;
  }
  return formatUsd(amount);
}

export function rarityClassName(tier: RarityTier): string {
  return `rarity-${tier.toLowerCase()}`;
}

export function securityTone(label: string): 'safe' | 'warn' | 'danger' {
  const upper = label.toUpperCase();
  if (upper.includes('NONE') || upper.includes('UNLOCKED')) return 'safe';
  if (
    upper.includes('ADVANCED') ||
    upper.includes('SMART') ||
    upper.includes('BIOMETRIC')
  ) {
    return 'danger';
  }
  return 'warn';
}

export async function captureCanvasThumbnail(
  source: HTMLVideoElement | HTMLImageElement,
  maxWidth = 360,
  quality = 0.62
): Promise<string | undefined> {
  try {
    const srcW =
      source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
    const srcH =
      source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
    if (!srcW || !srcH) return undefined;

    const scale = Math.min(1, maxWidth / srcW);
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(source, 0, 0, w, h);

    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length > 110_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.56);
    }
    if (dataUrl.length > 110_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.42);
    }
    if (dataUrl.length > 110_000) {
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = Math.max(1, Math.round(w * 0.65));
      smallCanvas.height = Math.max(1, Math.round(h * 0.65));
      const smallCtx = smallCanvas.getContext('2d');
      if (smallCtx) {
        smallCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
        dataUrl = smallCanvas.toDataURL('image/jpeg', 0.52);
      }
    }
    return dataUrl.length <= 115_000 ? dataUrl : undefined;
  } catch {
    return undefined;
  }
}

export async function captureFrameForVision(
  source: HTMLVideoElement | HTMLImageElement,
  maxWidth = 1024,
  quality = 0.8
): Promise<string> {
  const srcW =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcH =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!srcW || !srcH) {
    throw new Error('Camera frame not ready yet.');
  }

  const scale = Math.min(1, maxWidth / srcW);
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable.');
  }
  ctx.drawImage(source, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}
