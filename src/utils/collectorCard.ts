import type { VehicleTelemetry } from '../types';
import { formatCompactUsd, formatUsd } from './format';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function rarityColors(tier: VehicleTelemetry['rarityTier']): {
  bg: string;
  text: string;
  border: string;
} {
  switch (tier) {
    case 'Mythic':
      return { bg: 'rgba(255, 42, 133, 0.34)', text: '#ffe4f2', border: '#ff5ca8' };
    case 'Legendary':
      return { bg: 'rgba(255, 184, 108, 0.25)', text: '#ffd599', border: '#ffb86c' };
    case 'Exotic':
      return { bg: 'rgba(255, 42, 133, 0.25)', text: '#ff96ca', border: '#ff2a85' };
    case 'Rare':
      return { bg: 'rgba(181, 107, 255, 0.28)', text: '#dfc0ff', border: '#b56bff' };
    case 'Uncommon':
      return { bg: 'rgba(62, 242, 178, 0.22)', text: '#70f7c8', border: '#3ef2b2' };
    default:
      return { bg: 'rgba(255, 255, 255, 0.14)', text: '#e5dcf0', border: 'rgba(255,255,255,0.28)' };
  }
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export async function renderCollectorCardDataUrl(
  vehicle: VehicleTelemetry
): Promise<string> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // 1. Vice Sunset Twilight Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#19082c');
  bg.addColorStop(0.35, '#2b0d42');
  bg.addColorStop(0.68, '#1a0a24');
  bg.addColorStop(1, '#09040f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ambient sunset glow orbs
  const glowTop = ctx.createRadialGradient(W * 0.2, H * 0.08, 20, W * 0.2, H * 0.08, 620);
  glowTop.addColorStop(0, 'rgba(155, 44, 255, 0.42)');
  glowTop.addColorStop(0.55, 'rgba(255, 42, 133, 0.16)');
  glowTop.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, W, H);

  const glowBottom = ctx.createRadialGradient(W * 0.85, H * 0.88, 20, W * 0.85, H * 0.88, 560);
  glowBottom.addColorStop(0, 'rgba(255, 115, 64, 0.34)');
  glowBottom.addColorStop(0.5, 'rgba(255, 42, 133, 0.14)');
  glowBottom.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowBottom;
  ctx.fillRect(0, 0, W, H);

  // Outer Liquid Glass Card Frame
  const pad = 44;
  const cardX = pad;
  const cardY = pad;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
  const cardFill = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  cardFill.addColorStop(0, 'rgba(34, 16, 52, 0.82)');
  cardFill.addColorStop(1, 'rgba(15, 9, 24, 0.94)');
  ctx.fillStyle = cardFill;
  ctx.fill();

  const frameStroke = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  frameStroke.addColorStop(0, 'rgba(155, 44, 255, 0.85)');
  frameStroke.addColorStop(0.5, 'rgba(255, 42, 133, 0.9)');
  frameStroke.addColorStop(1, 'rgba(255, 184, 108, 0.85)');
  ctx.lineWidth = 3;
  ctx.strokeStyle = frameStroke;
  ctx.stroke();
  ctx.restore();

  // 2. Top Brand Row (CrankIt! Icon + Title + Rarity Pill)
  const innerX = cardX + 44;
  const innerW = cardW - 88;
  let y = cardY + 42;

  try {
    const iconImg = await loadImage('/icons/icon-192.png');
    ctx.save();
    drawRoundedRect(ctx, innerX, y, 64, 64, 18);
    ctx.clip();
    ctx.drawImage(iconImg, innerX, y, 64, 64);
    ctx.restore();
  } catch {
    // Icon optional
  }

  ctx.font = '800 38px "Plus Jakarta Sans", Inter, sans-serif';
  const brandGrad = ctx.createLinearGradient(innerX + 82, y, innerX + 320, y + 40);
  brandGrad.addColorStop(0, '#ffffff');
  brandGrad.addColorStop(0.65, '#ffd4ec');
  brandGrad.addColorStop(1, '#ffc38b');
  ctx.fillStyle = brandGrad;
  ctx.textBaseline = 'top';
  ctx.fillText('CrankIt!', innerX + 82, y + 2);

  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#3ef2ff';
  ctx.fillText('COLLECTOR CARD', innerX + 84, y + 46);

  // Rarity Pill (Top Right)
  const rStyle = rarityColors(vehicle.rarityTier);
  const rarityLabel = vehicle.rarityTier.toUpperCase();
  ctx.font = '800 22px "Plus Jakarta Sans", Inter, sans-serif';
  const rTextW = ctx.measureText(rarityLabel).width;
  const rPillW = rTextW + 44;
  const rPillH = 46;
  const rPillX = innerX + innerW - rPillW;
  const rPillY = y + 9;
  drawRoundedRect(ctx, rPillX, rPillY, rPillW, rPillH, 999);
  ctx.fillStyle = rStyle.bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = rStyle.border;
  ctx.stroke();
  ctx.fillStyle = rStyle.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rarityLabel, rPillX + rPillW / 2, rPillY + rPillH / 2 + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  y += 90;

  // 3. Vehicle Photo Frame with Cyan/Pink Scanner Reticle Corners
  const photoH = 420;
  ctx.save();
  drawRoundedRect(ctx, innerX, y, innerW, photoH, 32);
  ctx.clip();

  if (vehicle.thumbnailDataUrl) {
    try {
      const carImg = await loadImage(vehicle.thumbnailDataUrl);
      drawCoverImage(ctx, carImg, innerX, y, innerW, photoH);
    } catch {
      const ph = ctx.createLinearGradient(innerX, y, innerX + innerW, y + photoH);
      ph.addColorStop(0, '#2a1242');
      ph.addColorStop(1, '#12081c');
      ctx.fillStyle = ph;
      ctx.fillRect(innerX, y, innerW, photoH);
    }
  } else {
    const ph = ctx.createLinearGradient(innerX, y, innerX + innerW, y + photoH);
    ph.addColorStop(0, '#2a1242');
    ph.addColorStop(1, '#12081c');
    ctx.fillStyle = ph;
    ctx.fillRect(innerX, y, innerW, photoH);
  }

  // Subtle photo gradient scrim for crisp contrast
  const scrim = ctx.createLinearGradient(innerX, y, innerX, y + photoH);
  scrim.addColorStop(0, 'rgba(18, 6, 32, 0.25)');
  scrim.addColorStop(0.6, 'rgba(0, 0, 0, 0.02)');
  scrim.addColorStop(1, 'rgba(14, 6, 24, 0.65)');
  ctx.fillStyle = scrim;
  ctx.fillRect(innerX, y, innerW, photoH);

  // Cyan laser scan accent line across lower third of photo
  const beamY = y + photoH - 64;
  const beamGrad = ctx.createLinearGradient(innerX, beamY, innerX + innerW, beamY);
  beamGrad.addColorStop(0, 'rgba(62, 242, 255, 0)');
  beamGrad.addColorStop(0.2, 'rgba(255, 42, 133, 0.75)');
  beamGrad.addColorStop(0.5, 'rgba(62, 242, 255, 0.95)');
  beamGrad.addColorStop(0.8, 'rgba(255, 115, 64, 0.75)');
  beamGrad.addColorStop(1, 'rgba(62, 242, 255, 0)');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(innerX, beamY, innerW, 3);

  // Corner brackets inside photo
  const bPad = 24;
  const bLen = 40;
  ctx.strokeStyle = 'rgba(255, 236, 248, 0.9)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  // TL
  ctx.beginPath();
  ctx.moveTo(innerX + bPad, y + bPad + bLen);
  ctx.lineTo(innerX + bPad, y + bPad);
  ctx.lineTo(innerX + bPad + bLen, y + bPad);
  ctx.stroke();
  // TR
  ctx.beginPath();
  ctx.moveTo(innerX + innerW - bPad - bLen, y + bPad);
  ctx.lineTo(innerX + innerW - bPad, y + bPad);
  ctx.lineTo(innerX + innerW - bPad, y + bPad + bLen);
  ctx.stroke();
  // BL
  ctx.beginPath();
  ctx.moveTo(innerX + bPad, y + photoH - bPad - bLen);
  ctx.lineTo(innerX + bPad, y + photoH - bPad);
  ctx.lineTo(innerX + bPad + bLen, y + photoH - bPad);
  ctx.stroke();
  // BR
  ctx.beginPath();
  ctx.moveTo(innerX + innerW - bPad - bLen, y + photoH - bPad);
  ctx.lineTo(innerX + innerW - bPad, y + photoH - bPad);
  ctx.lineTo(innerX + innerW - bPad, y + photoH - bPad - bLen);
  ctx.stroke();
  ctx.restore();

  // Photo border
  drawRoundedRect(ctx, innerX, y, innerW, photoH, 32);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 186, 224, 0.3)';
  ctx.stroke();

  y += photoH + 30;

  // 4. Vehicle Title & Subtitle
  ctx.font = '800 52px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#ffffff';
  const titleText = truncateText(ctx, `${vehicle.make} ${vehicle.model}`, innerW);
  ctx.fillText(titleText, innerX, y);
  y += 62;

  ctx.font = '600 25px Inter, sans-serif';
  ctx.fillStyle = '#c9b7d8';
  const sub = `${vehicle.year}${vehicle.trim ? ` · ${vehicle.trim}` : ''} · GTA: ${vehicle.gtaCounterpart}`;
  ctx.fillText(truncateText(ctx, sub, innerW), innerX, y);
  y += 46;

  // 5. Valuation Card (Est. Market Value + Sell / Register)
  const valH = 136;
  drawRoundedRect(ctx, innerX, y, innerW, valH, 28);
  const valGrad = ctx.createLinearGradient(innerX, y, innerX + innerW, y + valH);
  valGrad.addColorStop(0, 'rgba(139, 44, 245, 0.24)');
  valGrad.addColorStop(0.55, 'rgba(255, 42, 133, 0.18)');
  valGrad.addColorStop(1, 'rgba(255, 115, 64, 0.22)');
  ctx.fillStyle = valGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 166, 218, 0.3)';
  ctx.stroke();

  ctx.font = '800 54px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(formatUsd(vehicle.estimatedMarketValue), innerX + 28, y + 20);

  ctx.font = '500 21px Inter, sans-serif';
  ctx.fillStyle = '#cbb8da';
  ctx.fillText(
    `Est. Market Value · ${formatCompactUsd(vehicle.estimatedValueLow)} – ${formatCompactUsd(vehicle.estimatedValueHigh)}`,
    innerX + 28,
    y + 88
  );

  // Right side divider + Sell / Condition
  const divX = innerX + innerW - 280;
  ctx.strokeStyle = 'rgba(255, 196, 228, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(divX, y + 24);
  ctx.lineTo(divX, y + valH - 24);
  ctx.stroke();

  ctx.font = '600 21px Inter, sans-serif';
  ctx.fillStyle = '#c0b2cc';
  ctx.fillText('Sell', divX + 24, y + 32);
  ctx.fillText('Condition', divX + 24, y + 78);

  ctx.font = '700 23px "JetBrains Mono", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(formatUsd(vehicle.gtaSellValue), innerX + innerW - 26, y + 30);
  ctx.fillText(`${vehicle.conditionPct}%`, innerX + innerW - 26, y + 76);
  ctx.textAlign = 'left';

  y += valH + 18;

  // 6. Optional Spotted At Geo-Tag Bar
  if (vehicle.scanLocationName) {
    const geoH = 54;
    drawRoundedRect(ctx, innerX, y, innerW, geoH, 18);
    ctx.fillStyle = 'rgba(62, 242, 255, 0.11)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(62, 242, 255, 0.34)';
    ctx.stroke();

    ctx.font = '700 22px Inter, sans-serif';
    ctx.fillStyle = '#3ef2ff';
    ctx.fillText('📍', innerX + 20, y + 14);
    ctx.fillStyle = '#f8f5fc';
    ctx.fillText(
      truncateText(ctx, `Spotted at ${vehicle.scanLocationName}`, innerW - 76),
      innerX + 58,
      y + 15
    );
    y += geoH + 22;
  } else {
    y += 10;
  }

  // 7. 4 Vice Sunset Stat Bars
  const bars: Array<{ label: string; value: number }> = [
    { label: 'Speed', value: vehicle.speedBar },
    { label: 'Accel', value: vehicle.accelBar },
    { label: 'Handling', value: vehicle.handlingBar },
    { label: 'Braking', value: vehicle.brakingBar },
  ];

  const barLabelW = 135;
  const barNumW = 68;
  const barTrackX = innerX + barLabelW;
  const barTrackW = innerW - barLabelW - barNumW;
  const barH = 14;

  for (const row of bars) {
    ctx.font = '600 23px Inter, sans-serif';
    ctx.fillStyle = '#c8b6d8';
    ctx.fillText(row.label, innerX, y - 4);

    drawRoundedRect(ctx, barTrackX, y + 4, barTrackW, barH, 999);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fill();

    const pct = Math.min(1, Math.max(0.06, row.value / 10));
    const fillW = Math.max(20, barTrackW * pct);
    drawRoundedRect(ctx, barTrackX, y + 4, fillW, barH, 999);
    const fillGrad = ctx.createLinearGradient(barTrackX, y, barTrackX + barTrackW, y);
    fillGrad.addColorStop(0, '#9b2cff');
    fillGrad.addColorStop(0.55, '#ff2a85');
    fillGrad.addColorStop(1, '#ff8a4c');
    ctx.fillStyle = fillGrad;
    ctx.fill();

    ctx.font = '700 23px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(row.value.toFixed(1), innerX + innerW, y - 4);
    ctx.textAlign = 'left';

    y += 42;
  }

  y += 12;

  // 8. 4 Compact Spec Pills
  const specs = [
    `${vehicle.horsepower} HP`,
    vehicle.zeroToSixty,
    `${vehicle.topSpeedMph} MPH`,
    vehicle.drivetrain,
  ];
  const pillGap = 14;
  const pillW = (innerW - pillGap * 3) / 4;
  const pillH = 54;
  specs.forEach((txt, idx) => {
    const px = innerX + idx * (pillW + pillGap);
    drawRoundedRect(ctx, px, y, pillW, pillH, 999);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 196, 228, 0.2)';
    ctx.stroke();

    ctx.font = '700 22px Inter, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, px + pillW / 2, y + pillH / 2 + 1);
  });
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // 9. Footer Watermark
  const footerY = cardY + cardH - 58;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(255, 200, 232, 0.65)';
  ctx.fillText(`${vehicle.engine} · ${vehicle.modSpecialist}`, innerX, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff7ec2';
  ctx.fillText('SCANNED WITH CRANKIT!', innerX + innerW, footerY);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}

export function dataUrlToPngFile(dataUrl: string, filename: string): File | null {
  try {
    const parts = dataUrl.split(',');
    const byteString = atob(parts[1] || '');
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    return new File([ab], filename, { type: 'image/png' });
  } catch {
    return null;
  }
}
