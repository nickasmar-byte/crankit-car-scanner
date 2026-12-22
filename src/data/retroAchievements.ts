import type { SavedVehicle } from '../types';

export interface EraMilestoneDef {
  id: string;
  eraLabel: string;
  achievementTitle: string;
  achievementSubtitle: string;
  minYear: number;
  maxYear: number;
  targetCount: number;
}

export interface EraMilestoneProgress {
  kind: 'era';
  def: EraMilestoneDef;
  scannedCount: number;
  totalCount: number;
  percent: number;
  unlocked: boolean;
  matchedVehicles: SavedVehicle[];
}

export interface RetroTargetEntry {
  displayName: string;
  stockMake: string;
  stockModel: string;
  stockYear: number;
  makes: string[];
  /** Optional model tokens (if omitted, any model from `makes` matches). */
  modelTokens?: string[];
  minYear?: number;
  maxYear?: number;
}

export interface RetroSetDef {
  id: string;
  categoryLabel: string;
  achievementTitle: string;
  achievementSubtitle: string;
  targets: RetroTargetEntry[];
}

export interface RetroSetTargetProgress {
  target: RetroTargetEntry;
  scanned: boolean;
  matchedVehicles: SavedVehicle[];
}

export interface RetroSetProgress {
  kind: 'set';
  def: RetroSetDef;
  scannedCount: number;
  totalCount: number;
  percent: number;
  unlocked: boolean;
  items: RetroSetTargetProgress[];
}

export type RetroAchievementProgress = EraMilestoneProgress | RetroSetProgress;

export const ERA_MILESTONES: EraMilestoneDef[] = [
  {
    id: 'era-pre-1960',
    eraLabel: 'PRE-1960',
    achievementTitle: 'Antique Time Capsule',
    achievementSubtitle: 'Spot any classic vehicle built before 1960',
    minYear: 1900,
    maxYear: 1959,
    targetCount: 1,
  },
  {
    id: 'era-1960s',
    eraLabel: '1960s',
    achievementTitle: 'Chrome & Tailfins',
    achievementSubtitle: 'Scan 3 different 1960s classics',
    minYear: 1960,
    maxYear: 1969,
    targetCount: 3,
  },
  {
    id: 'era-1970s',
    eraLabel: '1970s',
    achievementTitle: 'Disco & Muscle',
    achievementSubtitle: 'Scan 3 different 1970s classics',
    minYear: 1970,
    maxYear: 1979,
    targetCount: 3,
  },
  {
    id: 'era-1980s',
    eraLabel: '1980s',
    achievementTitle: 'Vice City Retro',
    achievementSubtitle: 'Scan 5 different 1980s vehicles',
    minYear: 1980,
    maxYear: 1989,
    targetCount: 5,
  },
  {
    id: 'era-1990s',
    eraLabel: '1990s',
    achievementTitle: '90s Street & Radwood',
    achievementSubtitle: 'Scan 5 different 1990s vehicles',
    minYear: 1990,
    maxYear: 1999,
    targetCount: 5,
  },
];

export const RETRO_COLLECTOR_SETS: RetroSetDef[] = [
  {
    id: 'vice-80s-icons',
    categoryLabel: '80s VICE ICONS',
    achievementTitle: 'Ocean Drive Legend',
    achievementSubtitle: 'Scan all 8 iconic 1980s Vice City era legends',
    targets: [
      {
        displayName: 'Ferrari Testarossa',
        stockMake: 'Ferrari',
        stockModel: 'Testarossa',
        stockYear: 1986,
        makes: ['ferrari'],
        modelTokens: ['testarossa', '512 tr', '512tr', 'f512 m'],
        maxYear: 1996,
      },
      {
        displayName: 'Lamborghini Countach',
        stockMake: 'Lamborghini',
        stockModel: 'Countach',
        stockYear: 1985,
        makes: ['lamborghini'],
        modelTokens: ['countach'],
        maxYear: 1991,
      },
      {
        displayName: 'DeLorean DMC-12',
        stockMake: 'DeLorean',
        stockModel: 'DMC-12',
        stockYear: 1981,
        makes: ['delorean', 'dmc'],
        modelTokens: ['dmc-12', 'dmc 12', 'dmc12', 'delorean'],
      },
      {
        displayName: 'Porsche 911 Classic (930/964)',
        stockMake: 'Porsche',
        stockModel: '911 Turbo',
        stockYear: 1986,
        makes: ['porsche'],
        modelTokens: ['911', '930', '964', 'carrera', 'targa'],
        minYear: 1964,
        maxYear: 1994,
      },
      {
        displayName: 'BMW M3 (E30)',
        stockMake: 'BMW',
        stockModel: 'M3',
        stockYear: 1988,
        makes: ['bmw'],
        modelTokens: ['m3', 'e30'],
        minYear: 1982,
        maxYear: 1992,
      },
      {
        displayName: 'Buick Grand National / GNX',
        stockMake: 'Buick',
        stockModel: 'Grand National',
        stockYear: 1987,
        makes: ['buick'],
        modelTokens: ['grand national', 'gnx', 'regal t-type'],
        maxYear: 1988,
      },
      {
        displayName: 'Chevrolet Corvette (C4)',
        stockMake: 'Chevrolet',
        stockModel: 'Corvette',
        stockYear: 1988,
        makes: ['chevrolet', 'chevy'],
        modelTokens: ['corvette', 'c4', 'zr-1'],
        minYear: 1984,
        maxYear: 1996,
      },
      {
        displayName: 'Pontiac Firebird Trans Am',
        stockMake: 'Pontiac',
        stockModel: 'Firebird Trans Am',
        stockYear: 1985,
        makes: ['pontiac'],
        modelTokens: ['firebird', 'trans am', 'gta'],
        maxYear: 1992,
      },
    ],
  },
  {
    id: 'jdm-90s-legends',
    categoryLabel: '90s JDM LEGENDS',
    achievementTitle: 'Midnight Wangan King',
    achievementSubtitle: 'Scan all 8 golden-era Japanese tuner icons',
    targets: [
      {
        displayName: 'Mazda RX-7 (FC / FD)',
        stockMake: 'Mazda',
        stockModel: 'RX-7',
        stockYear: 1995,
        makes: ['mazda'],
        modelTokens: ['rx-7', 'rx7', 'fd3s', 'fc3s'],
        maxYear: 2002,
      },
      {
        displayName: 'Nissan Skyline GT-R (R32–R34)',
        stockMake: 'Nissan',
        stockModel: 'Skyline GT-R',
        stockYear: 1999,
        makes: ['nissan'],
        modelTokens: ['skyline', 'r32', 'r33', 'r34'],
        maxYear: 2002,
      },
      {
        displayName: 'Toyota Supra (Mk4)',
        stockMake: 'Toyota',
        stockModel: 'Supra',
        stockYear: 1994,
        makes: ['toyota'],
        modelTokens: ['supra', 'a80', 'mk4'],
        minYear: 1993,
        maxYear: 2002,
      },
      {
        displayName: 'Acura / Honda NSX (Gen 1)',
        stockMake: 'Acura',
        stockModel: 'NSX',
        stockYear: 1995,
        makes: ['acura', 'honda'],
        modelTokens: ['nsx', 'na1', 'na2'],
        minYear: 1990,
        maxYear: 2005,
      },
      {
        displayName: 'Honda S2000',
        stockMake: 'Honda',
        stockModel: 'S2000',
        stockYear: 2003,
        makes: ['honda'],
        modelTokens: ['s2000', 'ap1', 'ap2'],
        minYear: 1999,
        maxYear: 2009,
      },
      {
        displayName: 'Acura Integra (Gen 3 / Type R)',
        stockMake: 'Acura',
        stockModel: 'Integra Type R',
        stockYear: 1998,
        makes: ['acura', 'honda'],
        modelTokens: ['integra', 'dc2'],
        maxYear: 2001,
      },
      {
        displayName: 'Mitsubishi Lancer Evo / 3000GT',
        stockMake: 'Mitsubishi',
        stockModel: 'Lancer Evolution',
        stockYear: 1999,
        makes: ['mitsubishi'],
        modelTokens: ['evolution', 'evo', '3000gt', 'gto', 'eclipse'],
        maxYear: 2006,
      },
      {
        displayName: 'Nissan 300ZX / 240SX',
        stockMake: 'Nissan',
        stockModel: '300ZX',
        stockYear: 1994,
        makes: ['nissan'],
        modelTokens: ['300zx', 'z32', '240sx', 'silvia', 's13', 's14', 's15'],
        maxYear: 2002,
      },
    ],
  },
  {
    id: 'golden-age-muscle',
    categoryLabel: '60s–70s MUSCLE',
    achievementTitle: 'Detroit Iron Collector',
    achievementSubtitle: 'Scan all 8 Golden Age American V8 muscle classics',
    targets: [
      {
        displayName: 'Chevrolet Impala Classic',
        stockMake: 'Chevrolet',
        stockModel: 'Impala',
        stockYear: 1964,
        makes: ['chevrolet', 'chevy'],
        modelTokens: ['impala'],
        maxYear: 1979,
      },
      {
        displayName: 'Chevrolet Chevelle / Malibu SS',
        stockMake: 'Chevrolet',
        stockModel: 'Chevelle SS',
        stockYear: 1970,
        makes: ['chevrolet', 'chevy'],
        modelTokens: ['chevelle', 'malibu ss', 'el camino'],
        maxYear: 1979,
      },
      {
        displayName: 'Chevrolet Camaro Classic',
        stockMake: 'Chevrolet',
        stockModel: 'Camaro',
        stockYear: 1969,
        makes: ['chevrolet', 'chevy'],
        modelTokens: ['camaro', 'z28', 'z/28'],
        maxYear: 1981,
      },
      {
        displayName: 'Ford Mustang Classic',
        stockMake: 'Ford',
        stockModel: 'Mustang',
        stockYear: 1967,
        makes: ['ford', 'shelby'],
        modelTokens: ['mustang', 'gt350', 'gt500', 'boss 302', 'mach 1'],
        maxYear: 1978,
      },
      {
        displayName: 'Dodge Charger Classic',
        stockMake: 'Dodge',
        stockModel: 'Charger',
        stockYear: 1969,
        makes: ['dodge'],
        modelTokens: ['charger', 'daytona', 'super bee'],
        maxYear: 1978,
      },
      {
        displayName: 'Dodge Challenger Classic',
        stockMake: 'Dodge',
        stockModel: 'Challenger',
        stockYear: 1970,
        makes: ['dodge'],
        modelTokens: ['challenger'],
        maxYear: 1974,
      },
      {
        displayName: 'Pontiac GTO',
        stockMake: 'Pontiac',
        stockModel: 'GTO',
        stockYear: 1969,
        makes: ['pontiac'],
        modelTokens: ['gto', 'judge'],
        maxYear: 1974,
      },
      {
        displayName: "Plymouth Barracuda / Road Runner",
        stockMake: 'Plymouth',
        stockModel: 'Barracuda',
        stockYear: 1970,
        makes: ['plymouth'],
        modelTokens: ['barracuda', 'cuda', 'road runner', 'gtx', 'superbird'],
        maxYear: 1974,
      },
    ],
  },
  {
    id: 'defunct-marques',
    categoryLabel: 'EXTINCT BRANDS',
    achievementTitle: 'Ghost Marque Historian',
    achievementSubtitle: 'Spot 8 discontinued car brands still cruising the streets',
    targets: [
      {
        displayName: 'Pontiac (Any Model)',
        stockMake: 'Pontiac',
        stockModel: 'GTO',
        stockYear: 2006,
        makes: ['pontiac'],
      },
      {
        displayName: 'Oldsmobile (Any Model)',
        stockMake: 'Oldsmobile',
        stockModel: '442',
        stockYear: 1970,
        makes: ['oldsmobile'],
      },
      {
        displayName: 'Saturn (Any Model)',
        stockMake: 'Saturn',
        stockModel: 'Sky',
        stockYear: 2008,
        makes: ['saturn'],
      },
      {
        displayName: 'Plymouth (Any Model)',
        stockMake: 'Plymouth',
        stockModel: 'Prowler',
        stockYear: 1999,
        makes: ['plymouth'],
      },
      {
        displayName: 'Mercury (Any Model)',
        stockMake: 'Mercury',
        stockModel: 'Cougar',
        stockYear: 1968,
        makes: ['mercury'],
      },
      {
        displayName: 'Saab (Any Model)',
        stockMake: 'Saab',
        stockModel: '900 Turbo',
        stockYear: 1989,
        makes: ['saab'],
      },
      {
        displayName: 'Scion (Any Model)',
        stockMake: 'Scion',
        stockModel: 'FR-S',
        stockYear: 2014,
        makes: ['scion'],
      },
      {
        displayName: 'Hummer (H1 / H2 / H3)',
        stockMake: 'Hummer',
        stockModel: 'H1',
        stockYear: 2004,
        makes: ['hummer', 'am general'],
        maxYear: 2010,
      },
    ],
  },
  {
    id: 'classic-4x4-heritage',
    categoryLabel: 'VINTAGE 4x4',
    achievementTitle: 'Boxy Trail Legend',
    achievementSubtitle: 'Spot all 6 classic pre-2000 trucks & off-road icons',
    targets: [
      {
        displayName: 'Ford Bronco Classic',
        stockMake: 'Ford',
        stockModel: 'Bronco',
        stockYear: 1974,
        makes: ['ford'],
        modelTokens: ['bronco'],
        maxYear: 1996,
      },
      {
        displayName: 'Chevrolet C10 / K5 Blazer',
        stockMake: 'Chevrolet',
        stockModel: 'K5 Blazer',
        stockYear: 1976,
        makes: ['chevrolet', 'chevy', 'gmc'],
        modelTokens: ['c10', 'c/10', 'k10', 'k5', 'blazer', 'jimmy', 'c/k', 'apache'],
        maxYear: 1994,
      },
      {
        displayName: 'Jeep CJ / Grand Wagoneer / YJ',
        stockMake: 'Jeep',
        stockModel: 'Grand Wagoneer',
        stockYear: 1988,
        makes: ['jeep', 'willys'],
        modelTokens: ['cj', 'wagoneer', 'wrangler', 'cherokee', 'scrambler', 'comanche'],
        maxYear: 1996,
      },
      {
        displayName: 'Toyota Land Cruiser Classic',
        stockMake: 'Toyota',
        stockModel: 'Land Cruiser',
        stockYear: 1988,
        makes: ['toyota'],
        modelTokens: ['land cruiser', 'fj40', 'fj60', 'fj62', 'fj80'],
        maxYear: 1997,
      },
      {
        displayName: 'Land Rover Defender Classic',
        stockMake: 'Land Rover',
        stockModel: 'Defender',
        stockYear: 1995,
        makes: ['land rover'],
        modelTokens: ['defender', 'series ii', 'series iii', 'range rover'],
        maxYear: 1999,
      },
      {
        displayName: 'International Scout',
        stockMake: 'International',
        stockModel: 'Scout II',
        stockYear: 1977,
        makes: ['international', 'international harvester', 'ih'],
        modelTokens: ['scout'],
        maxYear: 1980,
      },
    ],
  },
];

function normText(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenMatch(haystack: string, needle: string): boolean {
  const h = ` ${normText(haystack)} `;
  const n = normText(needle);
  if (!n) return false;
  if (h.includes(` ${n} `)) return true;
  if (n.length >= 4 && h.includes(n)) return true;
  return false;
}

function vehicleMatchesRetroTarget(v: SavedVehicle, target: RetroTargetEntry): boolean {
  const year = Number(v.year) || 0;
  if (typeof target.minYear === 'number' && year < target.minYear) return false;
  if (typeof target.maxYear === 'number' && year > target.maxYear) return false;

  const makeMatch = target.makes.some((m) => tokenMatch(v.make, m));
  if (!makeMatch) return false;

  if (!target.modelTokens || target.modelTokens.length === 0) {
    return true;
  }

  const combined = `${v.model} ${v.trim}`;
  return target.modelTokens.some((tok) => tokenMatch(combined, tok));
}

export function getVehicleEraTag(year: number): string | null {
  if (!Number.isFinite(year) || year <= 0 || year >= 2000) return null;
  if (year < 1960) return 'PRE-60s';
  const decade = Math.floor((year - 1900) / 10) * 10;
  return `'${decade}s`;
}

export function computeAllEraMilestones(
  vehicles: SavedVehicle[]
): EraMilestoneProgress[] {
  return ERA_MILESTONES.map((def) => {
    const uniqueByKey = new Map<string, SavedVehicle>();
    for (const v of vehicles) {
      const yr = Number(v.year) || 0;
      if (yr >= def.minYear && yr <= def.maxYear) {
        const key = `${normText(v.make)}|${normText(v.model)}`;
        if (!uniqueByKey.has(key)) {
          uniqueByKey.set(key, v);
        }
      }
    }
    const matchedVehicles = Array.from(uniqueByKey.values());
    const scannedCount = Math.min(def.targetCount, matchedVehicles.length);
    const percent = Math.min(
      100,
      Math.round((matchedVehicles.length / def.targetCount) * 100)
    );
    return {
      kind: 'era',
      def,
      scannedCount,
      totalCount: def.targetCount,
      percent,
      unlocked: matchedVehicles.length >= def.targetCount,
      matchedVehicles,
    };
  });
}

export function computeAllRetroSets(
  vehicles: SavedVehicle[]
): RetroSetProgress[] {
  return RETRO_COLLECTOR_SETS.map((def) => {
    const items: RetroSetTargetProgress[] = def.targets.map((target) => {
      const matchedVehicles = vehicles.filter((v) =>
        vehicleMatchesRetroTarget(v, target)
      );
      return {
        target,
        scanned: matchedVehicles.length > 0,
        matchedVehicles,
      };
    });
    const scannedCount = items.filter((i) => i.scanned).length;
    const totalCount = items.length;
    const percent = totalCount > 0 ? Math.round((scannedCount / totalCount) * 100) : 0;
    return {
      kind: 'set',
      def,
      scannedCount,
      totalCount,
      percent,
      unlocked: totalCount > 0 && scannedCount === totalCount,
      items,
    };
  });
}

export function computeAllRetroProgress(vehicles: SavedVehicle[]): {
  eras: EraMilestoneProgress[];
  sets: RetroSetProgress[];
  unlockedCount: number;
  totalCount: number;
} {
  const eras = computeAllEraMilestones(vehicles);
  const sets = computeAllRetroSets(vehicles);
  const unlockedCount =
    eras.filter((e) => e.unlocked).length + sets.filter((s) => s.unlocked).length;
  return {
    eras,
    sets,
    unlockedCount,
    totalCount: eras.length + sets.length,
  };
}

export function findNewlyUnlockedRetroAchievement(
  beforeVehicles: SavedVehicle[],
  afterVehicles: SavedVehicle[]
): RetroAchievementProgress | null {
  const before = computeAllRetroProgress(beforeVehicles);
  const after = computeAllRetroProgress(afterVehicles);

  const beforeUnlocked = new Set<string>([
    ...before.eras.filter((e) => e.unlocked).map((e) => e.def.id),
    ...before.sets.filter((s) => s.unlocked).map((s) => s.def.id),
  ]);

  for (const s of after.sets) {
    if (s.unlocked && !beforeUnlocked.has(s.def.id)) return s;
  }
  for (const e of after.eras) {
    if (e.unlocked && !beforeUnlocked.has(e.def.id)) return e;
  }
  return null;
}
