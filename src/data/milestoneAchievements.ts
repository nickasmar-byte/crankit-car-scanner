import type { SavedLandmark, SavedVehicle } from '../types';
import {
  computeAllBrandProgress,
  US_BRAND_CHECKLISTS,
  type BrandAchievementProgress,
} from './usBrandModels';
import type { RetroAchievementProgress } from './retroAchievements';

export type AchievementRank = 'bronze' | 'silver' | 'gold' | 'platinum';

export type MilestoneTrackId = 'scans' | 'brands' | 'friends' | 'landmarks';

export interface MilestoneAchievementDef {
  id: string;
  track: MilestoneTrackId;
  rank: AchievementRank;
  points: number;
  title: string;
  description: string;
  target: number;
  unitLabel: string;
}

export interface MilestoneAchievementProgress {
  def: MilestoneAchievementDef;
  current: number;
  target: number;
  percent: number;
  unlocked: boolean;
}

export interface MilestoneTrackSummary {
  id: MilestoneTrackId;
  title: string;
  subtitle: string;
  items: MilestoneAchievementProgress[];
  unlockedCount: number;
}

export interface AchievementToastPayload {
  id: string;
  rank: AchievementRank;
  points: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  brandProgress?: BrandAchievementProgress;
  retroProgress?: RetroAchievementProgress;
}

export const RANK_META: Record<
  AchievementRank,
  { label: string; points: number }
> = {
  bronze: { label: 'BRONZE', points: 15 },
  silver: { label: 'SILVER', points: 30 },
  gold: { label: 'GOLD', points: 50 },
  platinum: { label: 'PLATINUM', points: 100 },
};

const TOTAL_US_BRANDS = US_BRAND_CHECKLISTS.length;

export const MILESTONE_ACHIEVEMENTS: MilestoneAchievementDef[] = [
  // 1. Vehicle Scans
  {
    id: 'scans-1',
    track: 'scans',
    rank: 'bronze',
    points: 15,
    title: 'First Ignition',
    description: 'Complete your 1st vehicle scan',
    target: 1,
    unitLabel: 'scan',
  },
  {
    id: 'scans-25',
    track: 'scans',
    rank: 'silver',
    points: 30,
    title: 'Quarter-Century Spotter',
    description: 'Scan 25 vehicles into your Garage',
    target: 25,
    unitLabel: 'scans',
  },
  {
    id: 'scans-50',
    track: 'scans',
    rank: 'gold',
    points: 50,
    title: 'Half-Ton Collector',
    description: 'Scan 50 vehicles into your Garage',
    target: 50,
    unitLabel: 'scans',
  },
  {
    id: 'scans-100',
    track: 'scans',
    rank: 'platinum',
    points: 100,
    title: 'Street Centurion',
    description: 'Scan 100 vehicles into your Garage',
    target: 100,
    unitLabel: 'scans',
  },

  // 2. Manufacturer Complete Sets
  {
    id: 'brands-1',
    track: 'brands',
    rank: 'silver',
    points: 30,
    title: 'Showroom Finisher',
    description: 'Complete 1 manufacturer’s full USA lineup',
    target: 1,
    unitLabel: 'brand set',
  },
  {
    id: 'brands-5',
    track: 'brands',
    rank: 'gold',
    points: 50,
    title: 'Multi-Marque Mogul',
    description: 'Complete 5 manufacturers’ full USA lineups',
    target: 5,
    unitLabel: 'brand sets',
  },
  {
    id: 'brands-all',
    track: 'brands',
    rank: 'platinum',
    points: 100,
    title: 'Ultimate Car Encyclopedia',
    description: `Complete all ${TOTAL_US_BRANDS} USA manufacturer lineups`,
    target: TOTAL_US_BRANDS,
    unitLabel: 'brand sets',
  },

  // 3. Friends Added
  {
    id: 'friends-1',
    track: 'friends',
    rank: 'bronze',
    points: 15,
    title: 'Co-Pilot',
    description: 'Add your 1st friend using a Friend Code',
    target: 1,
    unitLabel: 'friend',
  },
  {
    id: 'friends-5',
    track: 'friends',
    rank: 'silver',
    points: 30,
    title: 'Street Crew',
    description: 'Link 5 friends to track each other’s Garages',
    target: 5,
    unitLabel: 'friends',
  },
  {
    id: 'friends-15',
    track: 'friends',
    rank: 'gold',
    points: 50,
    title: 'Vice Syndicate',
    description: 'Grow your linked spotter network to 15 friends',
    target: 15,
    unitLabel: 'friends',
  },
  {
    id: 'friends-25',
    track: 'friends',
    rank: 'platinum',
    points: 100,
    title: 'Citywide Network',
    description: 'Link 25 friends across CrankIt!',
    target: 25,
    unitLabel: 'friends',
  },

  // 4. Nearby Landmark Scans
  {
    id: 'landmarks-1',
    track: 'landmarks',
    rank: 'bronze',
    points: 15,
    title: 'First Discovery',
    description: 'Complete your 1st "Nearby Scan" landmark',
    target: 1,
    unitLabel: 'nearby scan',
  },
  {
    id: 'landmarks-10',
    track: 'landmarks',
    rank: 'silver',
    points: 30,
    title: 'Local Guide',
    description: 'Scan 10 nearby real-world landmarks',
    target: 10,
    unitLabel: 'nearby scans',
  },
  {
    id: 'landmarks-50',
    track: 'landmarks',
    rank: 'gold',
    points: 50,
    title: 'Vice Sightseer',
    description: 'Scan 50 nearby real-world landmarks',
    target: 50,
    unitLabel: 'nearby scans',
  },
  {
    id: 'landmarks-100',
    track: 'landmarks',
    rank: 'platinum',
    points: 100,
    title: 'World Atlas Legend',
    description: 'Scan 100 nearby real-world landmarks',
    target: 100,
    unitLabel: 'nearby scans',
  },
];

const TRACK_META: Record<
  MilestoneTrackId,
  { title: string; subtitle: string }
> = {
  scans: {
    title: 'Vehicle Scans',
    subtitle: 'Log real-world cars into your Garage',
  },
  brands: {
    title: 'Manufacturer Sets',
    subtitle: 'Finish complete USA brand checklists',
  },
  friends: {
    title: 'Spotter Network',
    subtitle: 'Add friends by Friend Code',
  },
  landmarks: {
    title: 'Nearby Landmarks',
    subtitle: 'Scan "Nearby Scan Detected" real-world spots',
  },
};

export interface MilestoneSnapshotInput {
  vehicles: SavedVehicle[];
  landmarks: SavedLandmark[];
  friendCount: number;
}

export function computeMilestoneAchievements({
  vehicles,
  landmarks,
  friendCount,
}: MilestoneSnapshotInput): {
  all: MilestoneAchievementProgress[];
  tracks: MilestoneTrackSummary[];
  unlockedCount: number;
  totalCount: number;
  earnedPoints: number;
  totalPoints: number;
  rankCounts: Record<AchievementRank, { unlocked: number; total: number }>;
} {
  const completedBrands = computeAllBrandProgress(vehicles).filter(
    (b) => b.unlocked
  ).length;

  const countsByTrack: Record<MilestoneTrackId, number> = {
    scans: vehicles.length,
    brands: completedBrands,
    friends: Math.max(0, Math.floor(friendCount)),
    landmarks: landmarks.length,
  };

  const all: MilestoneAchievementProgress[] = MILESTONE_ACHIEVEMENTS.map((def) => {
    const rawCurrent = countsByTrack[def.track] || 0;
    const current = Math.min(def.target, rawCurrent);
    const percent =
      def.target > 0 ? Math.min(100, Math.round((rawCurrent / def.target) * 100)) : 0;
    return {
      def,
      current,
      target: def.target,
      percent,
      unlocked: rawCurrent >= def.target,
    };
  });

  const trackOrder: MilestoneTrackId[] = ['scans', 'brands', 'friends', 'landmarks'];
  const tracks: MilestoneTrackSummary[] = trackOrder.map((id) => {
    const items = all.filter((a) => a.def.track === id);
    return {
      id,
      title: TRACK_META[id].title,
      subtitle: TRACK_META[id].subtitle,
      items,
      unlockedCount: items.filter((i) => i.unlocked).length,
    };
  });

  const rankCounts: Record<AchievementRank, { unlocked: number; total: number }> = {
    bronze: { unlocked: 0, total: 0 },
    silver: { unlocked: 0, total: 0 },
    gold: { unlocked: 0, total: 0 },
    platinum: { unlocked: 0, total: 0 },
  };

  let unlockedCount = 0;
  let earnedPoints = 0;
  let totalPoints = 0;

  for (const item of all) {
    rankCounts[item.def.rank].total += 1;
    totalPoints += item.def.points;
    if (item.unlocked) {
      unlockedCount += 1;
      earnedPoints += item.def.points;
      rankCounts[item.def.rank].unlocked += 1;
    }
  }

  return {
    all,
    tracks,
    unlockedCount,
    totalCount: all.length,
    earnedPoints,
    totalPoints,
    rankCounts,
  };
}

export function milestoneToToast(
  m: MilestoneAchievementProgress
): AchievementToastPayload {
  return {
    id: `milestone-${m.def.id}-${Date.now()}`,
    rank: m.def.rank,
    points: m.def.points,
    eyebrow: 'ACHIEVEMENT UNLOCKED',
    title: m.def.title,
    subtitle: m.def.description,
  };
}

export function findNewlyUnlockedMilestones(
  before: MilestoneSnapshotInput,
  after: MilestoneSnapshotInput
): MilestoneAchievementProgress[] {
  const prev = computeMilestoneAchievements(before);
  const next = computeMilestoneAchievements(after);
  const prevUnlocked = new Set(
    prev.all.filter((a) => a.unlocked).map((a) => a.def.id)
  );
  return next.all.filter((a) => a.unlocked && !prevUnlocked.has(a.def.id));
}
