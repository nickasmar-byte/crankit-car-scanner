import type {
  PublicVehicleSummary,
  RarityTier,
  SavedLandmark,
  SavedVehicle,
  UserProfile,
} from '../types';
import { computeAllBrandProgress } from '../data/usBrandModels';
import { computeAllRetroProgress } from '../data/retroAchievements';
import { computeMilestoneAchievements } from '../data/milestoneAchievements';

export const APP_PUBLIC_ORIGIN = 'https://crankit.cloud.run';
export const APK_DOWNLOAD_URL = 'https://crankit.cloud.run/downloads/CrankIt-v1.0.0.apk';

const FRIEND_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const FRIEND_CODE_RE = /^CRK-[A-Z2-9]{6}$/;

/** Generates a human-friendly unique friend code like CRK-7K9P2X (no 0/O/1/I). */
export function generateFriendCode(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += FRIEND_CODE_ALPHABET[bytes[i] % FRIEND_CODE_ALPHABET.length];
  }
  return `CRK-${code}`;
}

/** Normalizes user-typed friend codes ("7k9p2x" or "crk-7k9p2x" -> "CRK-7K9P2X"). */
export function normalizeFriendCodeInput(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.startsWith('CRK') && cleaned.length === 9) {
    return `CRK-${cleaned.slice(3)}`;
  }
  if (cleaned.length === 6) {
    return `CRK-${cleaned}`;
  }
  return raw.trim().toUpperCase();
}

export function buildGarageShareUrl(friendCode: string): string {
  const origin =
    typeof window !== 'undefined' &&
    window.location.origin.startsWith('https://')
      ? window.location.origin
      : APP_PUBLIC_ORIGIN;
  return `${origin}/?garage=${encodeURIComponent(friendCode)}`;
}

export function buildGarageShareMessage(profile: UserProfile): string {
  const profileUrl = buildGarageShareUrl(profile.friendCode);
  return [
    `Check out ${profile.displayName}'s CrankIt! Garage (${profile.vehicleCount} cars · ${profile.trophiesUnlocked} trophies)!`,
    `Garage Link: ${profileUrl}`,
    `Friend Code: ${profile.friendCode}`,
    `Don't have CrankIt! yet? Download the Android app here: ${APK_DOWNLOAD_URL}`,
  ].join('\n');
}

const RAW_COORD_RE = /(°\s*[NS]|^-?\d+\.\d+\s*,)/i;
const SAFE_JPEG_DATA_URL_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

function sanitizePublicLocationName(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().slice(0, 120);
  if (!trimmed || RAW_COORD_RE.test(trimmed)) return undefined;
  return trimmed;
}

/** Builds a compact, privacy-safe summary of the user's Garage for /userProfiles/{uid}. */
export function buildProfileGarageSnapshot(
  vehicles: SavedVehicle[],
  landmarks: SavedLandmark[],
  friendCount = 0
): {
  vehicleCount: number;
  landmarkCount: number;
  totalGarageValue: number;
  trophiesUnlocked: number;
  masteredBrands: string[];
  recentVehicles: PublicVehicleSummary[];
} {
  const sorted = [...vehicles].sort(
    (a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)
  );
  const totalGarageValue = Math.round(
    vehicles.reduce((sum, v) => sum + (Number(v.estimatedMarketValue) || 0), 0)
  );

  const brandProgress = computeAllBrandProgress(vehicles);
  const masteredBrands = brandProgress
    .filter((b) => b.unlocked)
    .map((b) => b.def.brand.slice(0, 40))
    .slice(0, 40);
  const retroProgress = computeAllRetroProgress(vehicles);
  const milestoneProgress = computeMilestoneAchievements({
    vehicles,
    landmarks,
    friendCount,
  });
  const totalTrophiesUnlocked = Math.min(
    100,
    masteredBrands.length + retroProgress.unlockedCount + milestoneProgress.unlockedCount
  );

  // Keep up to 12 most recent vehicles; cap thumbnail payload so profile doc stays fast & light
  const recentVehicles: PublicVehicleSummary[] = sorted.slice(0, 12).map((v, idx) => {
    const entry: PublicVehicleSummary = {
      id: v.id.slice(0, 64),
      make: v.make.slice(0, 60),
      model: v.model.slice(0, 80),
      year: Math.round(v.year),
      trim: v.trim.slice(0, 80),
      rarityTier: v.rarityTier,
      estimatedMarketValue: Math.round(v.estimatedMarketValue),
      horsepower: Math.round(v.horsepower),
      zeroToSixty: v.zeroToSixty.slice(0, 20),
      gtaCounterpart: v.gtaCounterpart.slice(0, 80),
      createdAtIso: v.createdAt ? v.createdAt.toISOString() : new Date().toISOString(),
    };
    const safeLoc = sanitizePublicLocationName(v.scanLocationName);
    if (safeLoc) {
      entry.scanLocationName = safeLoc;
    }
    // Include strictly validated JPEG thumbnails for top 8 recent cars (<= 45KB each)
    if (
      idx < 8 &&
      typeof v.thumbnailDataUrl === 'string' &&
      v.thumbnailDataUrl.length <= 45_000 &&
      SAFE_JPEG_DATA_URL_RE.test(v.thumbnailDataUrl)
    ) {
      entry.thumbnailDataUrl = v.thumbnailDataUrl;
    }
    return entry;
  });

  return {
    vehicleCount: vehicles.length,
    landmarkCount: landmarks.length,
    totalGarageValue,
    trophiesUnlocked: totalTrophiesUnlocked,
    masteredBrands,
    recentVehicles,
  };
}

export function parseUserProfileDoc(
  uid: string,
  data: Record<string, unknown>
): UserProfile {
  const rawRecent = Array.isArray(data.recentVehicles) ? data.recentVehicles : [];
  const recentVehicles: PublicVehicleSummary[] = rawRecent
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 12)
    .map((item) => {
      const rawThumb = item.thumbnailDataUrl;
      const safeThumb =
        typeof rawThumb === 'string' &&
        rawThumb.length <= 45_000 &&
        SAFE_JPEG_DATA_URL_RE.test(rawThumb)
          ? rawThumb
          : undefined;

      return {
        id: String(item.id || ''),
        make: String(item.make || ''),
        model: String(item.model || ''),
        year: Number(item.year || 2022),
        trim: String(item.trim || ''),
        rarityTier: (item.rarityTier || 'Common') as RarityTier,
        estimatedMarketValue: Number(item.estimatedMarketValue || 0),
        horsepower: Number(item.horsepower || 0),
        zeroToSixty: String(item.zeroToSixty || ''),
        gtaCounterpart: String(item.gtaCounterpart || ''),
        scanLocationName: sanitizePublicLocationName(item.scanLocationName),
        thumbnailDataUrl: safeThumb,
        createdAtIso: String(item.createdAtIso || ''),
      };
    });

  const rawMastered = Array.isArray(data.masteredBrands) ? data.masteredBrands : [];
  const updatedAtObj = data.updatedAt as { toDate?: () => Date } | null | undefined;
  const safePhotoUrl =
    typeof data.photoURL === 'string' &&
    data.photoURL.startsWith('https://') &&
    data.photoURL.length <= 512
      ? data.photoURL
      : undefined;

  return {
    uid: String(data.uid || uid),
    displayName: String(data.displayName || 'CrankIt! Spotter'),
    photoURL: safePhotoUrl,
    friendCode: String(data.friendCode || ''),
    isPublic: data.isPublic !== false,
    vehicleCount: Number(data.vehicleCount || 0),
    landmarkCount: Number(data.landmarkCount || 0),
    totalGarageValue: Number(data.totalGarageValue || 0),
    trophiesUnlocked: Number(data.trophiesUnlocked || 0),
    masteredBrands: rawMastered.map((b) => String(b)).slice(0, 40),
    recentVehicles,
    updatedAt:
      updatedAtObj && typeof updatedAtObj.toDate === 'function'
        ? updatedAtObj.toDate()
        : null,
  };
}
