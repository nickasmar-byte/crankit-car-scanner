import type { RarityTier } from './types';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function triggerHaptic(pattern: number | number[], enabled: boolean): void {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported vibrate
    }
  }
}

export function playScanPulse(progress01: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420 + progress01 * 520, now);
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

export function playLockChime(rarity: RarityTier, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes =
    rarity === 'Mythic' || rarity === 'Legendary'
      ? [659.25, 880, 1174.66, 1318.51]
      : rarity === 'Exotic' || rarity === 'Rare'
      ? [587.33, 880, 1174.66]
      : [523.25, 783.99];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + idx * 0.055;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.065, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.24);
  });
}

export function playRadarPing(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [880, 1318.51].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.09;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.055, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.26);
  });
}

export function playAchievementFanfare(
  enabled: boolean,
  rank: 'bronze' | 'silver' | 'gold' | 'platinum' = 'gold'
): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Signature Xbox 360-inspired two-tone glassy bell "bleep-bloop!"
  // First bright pop (B5), followed cleanly by a shimmering major-third/octave resolve
  const playBell = (
    freq: number,
    startOffset: number,
    duration: number,
    peakGain: number,
    type: OscillatorType = 'sine'
  ) => {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc.type = type;
    overtone.type = 'triangle';
    const t0 = now + startOffset;
    osc.frequency.setValueAtTime(freq, t0);
    overtone.frequency.setValueAtTime(freq * 2, t0);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

    overtoneGain.gain.setValueAtTime(0.0001, t0);
    overtoneGain.gain.linearRampToValueAtTime(peakGain * 0.28, t0 + 0.01);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0005, t0 + duration * 0.65);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    gain.connect(ctx.destination);
    overtoneGain.connect(ctx.destination);

    osc.start(t0);
    overtone.start(t0);
    osc.stop(t0 + duration + 0.03);
    overtone.stop(t0 + duration + 0.03);
  };

  // Classic crisp low-high "bleep-bloop" core
  playBell(587.33, 0.0, 0.24, 0.11, 'sine');     // D5 pop
  playBell(880.0, 0.095, 0.48, 0.125, 'sine');   // A5 signature ring

  // Metallic tier harmonic flourish
  if (rank === 'silver') {
    playBell(1174.66, 0.19, 0.52, 0.085, 'sine'); // D6 sparkle
  } else if (rank === 'gold') {
    playBell(1174.66, 0.18, 0.54, 0.09, 'sine');  // D6
    playBell(1479.98, 0.26, 0.62, 0.075, 'sine'); // F#6 warm gold chord
  } else if (rank === 'platinum') {
    playBell(1174.66, 0.17, 0.56, 0.095, 'sine'); // D6
    playBell(1479.98, 0.24, 0.62, 0.085, 'sine'); // F#6
    playBell(1760.0, 0.32, 0.78, 0.09, 'sine');   // A6 prismatic diamond shimmer
  }
}

export function playRejectBlip(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.linearRampToValueAtTime(140, now + 0.14);
  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.17);
}
