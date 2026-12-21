import type { SavedVehicle } from '../types';

export interface BrandModelEntry {
  name: string;
  aliases?: string[];
}

export interface BrandChecklistDef {
  id: string;
  brand: string;
  aliases?: string[];
  achievementTitle: string;
  achievementSubtitle: string;
  models: BrandModelEntry[];
}

export interface BrandModelProgress {
  modelName: string;
  scanned: boolean;
  matchedVehicles: SavedVehicle[];
}

export interface BrandAchievementProgress {
  def: BrandChecklistDef;
  scannedCount: number;
  totalCount: number;
  percent: number;
  unlocked: boolean;
  items: BrandModelProgress[];
}

export const US_BRAND_CHECKLISTS: BrandChecklistDef[] = [
  {
    id: 'mini',
    brand: 'MINI',
    aliases: ['mini cooper'],
    achievementTitle: 'Go-Kart Syndicate',
    achievementSubtitle: 'Scan every USA MINI model',
    models: [
      { name: 'Cooper Hardtop', aliases: ['cooper', 'hardtop', 'cooper s', 'jcw', '3-door', '5-door', 'cooper se'] },
      { name: 'Cooper Clubman', aliases: ['clubman'] },
      { name: 'Cooper Countryman', aliases: ['countryman'] },
      { name: 'Cooper Convertible', aliases: ['convertible', 'cabrio'] },
    ],
  },
  {
    id: 'tesla',
    brand: 'Tesla',
    achievementTitle: 'Zero-Emission Hunter',
    achievementSubtitle: 'Scan every USA Tesla model',
    models: [
      { name: 'Model S', aliases: ['model s plaid'] },
      { name: 'Model 3', aliases: ['model 3 highland', 'model 3 performance'] },
      { name: 'Model X', aliases: ['model x plaid'] },
      { name: 'Model Y', aliases: ['model y juniper'] },
      { name: 'Cybertruck', aliases: ['cyberbeast'] },
    ],
  },
  {
    id: 'rivian',
    brand: 'Rivian',
    achievementTitle: 'Adventure Fleet Master',
    achievementSubtitle: 'Scan every USA Rivian model',
    models: [
      { name: 'R1T' },
      { name: 'R1S' },
      { name: 'R2' },
    ],
  },
  {
    id: 'lucid',
    brand: 'Lucid',
    aliases: ['lucid motors'],
    achievementTitle: 'Silicon Valley Sleeper',
    achievementSubtitle: 'Scan every USA Lucid model',
    models: [
      { name: 'Air', aliases: ['air sapphire', 'air touring', 'air pure', 'air grand touring'] },
      { name: 'Gravity' },
    ],
  },
  {
    id: 'porsche',
    brand: 'Porsche',
    achievementTitle: 'Stuttgart Collector',
    achievementSubtitle: 'Scan every USA Porsche model',
    models: [
      { name: '911', aliases: ['carrera', 'gt3', 'gt2', 'turbo s', 'targa', '992', '991', '997', '996', '993', '964'] },
      { name: '718 Cayman', aliases: ['cayman', 'gt4'] },
      { name: '718 Boxster', aliases: ['boxster', 'spyder'] },
      { name: 'Taycan' },
      { name: 'Panamera' },
      { name: 'Macan' },
      { name: 'Cayenne' },
    ],
  },
  {
    id: 'dodge',
    brand: 'Dodge',
    achievementTitle: 'Brotherhood of Muscle',
    achievementSubtitle: 'Scan every USA Dodge model',
    models: [
      { name: 'Challenger', aliases: ['hellcat', 'demon', 'redeye'] },
      { name: 'Charger', aliases: ['daytona', 'scat pack'] },
      { name: 'Durango' },
      { name: 'Hornet' },
      { name: 'Viper', aliases: ['viper gts', 'viper acr', 'srt-10'] },
    ],
  },
  {
    id: 'ford',
    brand: 'Ford',
    achievementTitle: 'Blue Oval Completionist',
    achievementSubtitle: 'Scan every USA Ford model',
    models: [
      { name: 'Mustang', aliases: ['dark horse', 'shelby', 'gt350', 'gt500', 'mach-e', 'mach 1'] },
      { name: 'F-150', aliases: ['f150', 'raptor', 'lightning', 'f-250', 'f-350', 'super duty'] },
      { name: 'Bronco', aliases: ['bronco raptor'] },
      { name: 'Bronco Sport' },
      { name: 'Explorer' },
      { name: 'Escape' },
      { name: 'Maverick' },
      { name: 'Ranger' },
      { name: 'Expedition' },
      { name: 'Edge' },
      { name: 'GT', aliases: ['ford gt'] },
    ],
  },
  {
    id: 'chevrolet',
    brand: 'Chevrolet',
    aliases: ['chevy'],
    achievementTitle: 'Bowtie Street King',
    achievementSubtitle: 'Scan every USA Chevrolet model',
    models: [
      { name: 'Corvette', aliases: ['stingray', 'z06', 'zr1', 'e-ray', 'c8', 'c7', 'c6'] },
      { name: 'Camaro', aliases: ['zl1', 'ss'] },
      { name: 'Silverado', aliases: ['silverado 1500', 'silverado 2500', 'silverado ev'] },
      { name: 'Colorado' },
      { name: 'Tahoe' },
      { name: 'Suburban' },
      { name: 'Blazer', aliases: ['blazer ev'] },
      { name: 'Equinox', aliases: ['equinox ev'] },
      { name: 'Traverse' },
      { name: 'Malibu' },
      { name: 'Trax' },
    ],
  },
  {
    id: 'toyota',
    brand: 'Toyota',
    achievementTitle: 'Reliability Syndicate',
    achievementSubtitle: 'Scan every USA Toyota model',
    models: [
      { name: 'Camry' },
      { name: 'Corolla', aliases: ['gr corolla', 'corolla cross'] },
      { name: 'Prius', aliases: ['prius prime'] },
      { name: 'GR Supra', aliases: ['supra'] },
      { name: 'GR86', aliases: ['86', 'gt86'] },
      { name: 'RAV4', aliases: ['rav4 prime'] },
      { name: 'Highlander', aliases: ['grand highlander'] },
      { name: '4Runner' },
      { name: 'Tacoma' },
      { name: 'Tundra' },
      { name: 'Sienna' },
      { name: 'Crown', aliases: ['crown signia'] },
      { name: 'Land Cruiser' },
    ],
  },
  {
    id: 'honda',
    brand: 'Honda',
    achievementTitle: 'VTEC Street Scholar',
    achievementSubtitle: 'Scan every USA Honda model',
    models: [
      { name: 'Civic', aliases: ['type r', 'civic si', 'fl5', 'fk8'] },
      { name: 'Accord' },
      { name: 'CR-V', aliases: ['crv'] },
      { name: 'HR-V', aliases: ['hrv'] },
      { name: 'Pilot' },
      { name: 'Passport' },
      { name: 'Odyssey' },
      { name: 'Ridgeline' },
      { name: 'Prologue' },
    ],
  },
  {
    id: 'nissan',
    brand: 'Nissan',
    achievementTitle: 'Z-Car & GT-R Tracker',
    achievementSubtitle: 'Scan every USA Nissan model',
    models: [
      { name: 'GT-R', aliases: ['gtr', 'r35', 'skyline'] },
      { name: 'Z', aliases: ['370z', '350z', '400z', 'nissan z'] },
      { name: 'Altima' },
      { name: 'Sentra' },
      { name: 'Versa' },
      { name: 'Rogue' },
      { name: 'Pathfinder' },
      { name: 'Murano' },
      { name: 'Armada' },
      { name: 'Frontier' },
      { name: 'Kicks' },
      { name: 'Leaf', aliases: ['ariya'] },
    ],
  },
  {
    id: 'mazda',
    brand: 'Mazda',
    achievementTitle: 'Zoom-Zoom Purist',
    achievementSubtitle: 'Scan every USA Mazda model',
    models: [
      { name: 'MX-5 Miata', aliases: ['miata', 'mx-5', 'mx5'] },
      { name: 'Mazda3', aliases: ['mazda 3'] },
      { name: 'CX-30', aliases: ['cx30'] },
      { name: 'CX-5', aliases: ['cx5'] },
      { name: 'CX-50', aliases: ['cx50'] },
      { name: 'CX-70', aliases: ['cx70'] },
      { name: 'CX-90', aliases: ['cx90', 'cx-9'] },
    ],
  },
  {
    id: 'subaru',
    brand: 'Subaru',
    achievementTitle: 'Boxer AWD Specialist',
    achievementSubtitle: 'Scan every USA Subaru model',
    models: [
      { name: 'WRX', aliases: ['sti', 'wrx sti'] },
      { name: 'BRZ' },
      { name: 'Impreza' },
      { name: 'Legacy' },
      { name: 'Crosstrek' },
      { name: 'Forester' },
      { name: 'Outback' },
      { name: 'Ascent' },
      { name: 'Solterra' },
    ],
  },
  {
    id: 'bmw',
    brand: 'BMW',
    achievementTitle: 'Autobahn Ace',
    achievementSubtitle: 'Scan every USA BMW model',
    models: [
      { name: '2 Series', aliases: ['m2', '230i', 'm240i', '228i'] },
      { name: '3 Series', aliases: ['m3', '330i', 'm340i', '328i', '335i'] },
      { name: '4 Series', aliases: ['m4', '430i', 'm440i'] },
      { name: '5 Series', aliases: ['m5', '530i', '540i', 'm550i', 'i5'] },
      { name: '7 Series', aliases: ['740i', '760i', 'i7'] },
      { name: '8 Series', aliases: ['m8', '840i', 'm850i'] },
      { name: 'Z4' },
      { name: 'X1', aliases: ['x2'] },
      { name: 'X3', aliases: ['x3 m', 'x4'] },
      { name: 'X5', aliases: ['x5 m', 'x6'] },
      { name: 'X7', aliases: ['xm'] },
      { name: 'i4' },
      { name: 'iX' },
    ],
  },
  {
    id: 'mercedes-benz',
    brand: 'Mercedes-Benz',
    aliases: ['mercedes', 'mercedes-amg', 'amg'],
    achievementTitle: 'Three-Pointed Star Boss',
    achievementSubtitle: 'Scan every USA Mercedes-Benz model',
    models: [
      { name: 'C-Class', aliases: ['c300', 'c43', 'c63'] },
      { name: 'E-Class', aliases: ['e350', 'e450', 'e53', 'e63', 'eqe'] },
      { name: 'S-Class', aliases: ['s500', 's580', 's63', 'maybach', 'eqs'] },
      { name: 'CLA', aliases: ['cla 250', 'cla 35', 'cla 45'] },
      { name: 'CLE', aliases: ['cle 300', 'cle 450', 'cle 53'] },
      { name: 'SL', aliases: ['sl 43', 'sl 55', 'sl 63'] },
      { name: 'AMG GT', aliases: ['gt 63', 'gt 55', 'gt r'] },
      { name: 'GLA', aliases: ['gla 250', 'gla 35', 'glb'] },
      { name: 'GLC', aliases: ['glc 300', 'glc 43', 'glc 63'] },
      { name: 'GLE', aliases: ['gle 350', 'gle 450', 'gle 53', 'gle 63'] },
      { name: 'GLS', aliases: ['gls 450', 'gls 580', 'gls 63'] },
      { name: 'G-Class', aliases: ['g 63', 'g63', 'g 550', 'g550', 'g-wagon', 'g580'] },
    ],
  },
  {
    id: 'audi',
    brand: 'Audi',
    achievementTitle: 'Quattro Ring Master',
    achievementSubtitle: 'Scan every USA Audi model',
    models: [
      { name: 'A3', aliases: ['s3', 'rs3'] },
      { name: 'A4', aliases: ['s4', 'rs4'] },
      { name: 'A5', aliases: ['s5', 'rs5'] },
      { name: 'A6', aliases: ['s6', 'rs6', 'rs 6'] },
      { name: 'A7', aliases: ['s7', 'rs7', 'rs 7'] },
      { name: 'A8', aliases: ['s8'] },
      { name: 'Q3', aliases: ['q4'] },
      { name: 'Q5', aliases: ['sq5'] },
      { name: 'Q7', aliases: ['sq7'] },
      { name: 'Q8', aliases: ['sq8', 'rs q8', 'rsq8'] },
      { name: 'e-tron GT', aliases: ['rs e-tron gt', 'etron'] },
      { name: 'R8' },
    ],
  },
  {
    id: 'jeep',
    brand: 'Jeep',
    achievementTitle: 'Trail Rated Legend',
    achievementSubtitle: 'Scan every USA Jeep model',
    models: [
      { name: 'Wrangler', aliases: ['rubicon', '392', '4xe'] },
      { name: 'Gladiator' },
      { name: 'Grand Cherokee', aliases: ['trackhawk', 'srt'] },
      { name: 'Compass' },
      { name: 'Wagoneer', aliases: ['wagoneer s'] },
      { name: 'Grand Wagoneer' },
    ],
  },
  {
    id: 'ram',
    brand: 'RAM',
    aliases: ['ram trucks'],
    achievementTitle: 'Heavy Duty Hauler',
    achievementSubtitle: 'Scan every USA RAM model',
    models: [
      { name: '1500', aliases: ['trx', 'rho', 'rebel', 'ram 1500'] },
      { name: '2500', aliases: ['power wagon', 'ram 2500'] },
      { name: '3500', aliases: ['ram 3500'] },
      { name: 'ProMaster' },
    ],
  },
  {
    id: 'gmc',
    brand: 'GMC',
    achievementTitle: 'Professional Grade',
    achievementSubtitle: 'Scan every USA GMC model',
    models: [
      { name: 'Sierra', aliases: ['sierra 1500', 'sierra 2500', 'sierra ev', 'denali'] },
      { name: 'Canyon' },
      { name: 'Yukon', aliases: ['yukon xl'] },
      { name: 'Acadia' },
      { name: 'Terrain' },
      { name: 'Hummer EV', aliases: ['hummer'] },
    ],
  },
  {
    id: 'cadillac',
    brand: 'Cadillac',
    achievementTitle: 'V-Series Prestige',
    achievementSubtitle: 'Scan every USA Cadillac model',
    models: [
      { name: 'CT4', aliases: ['ct4-v', 'blackwing'] },
      { name: 'CT5', aliases: ['ct5-v'] },
      { name: 'Escalade', aliases: ['escalade-v', 'escalade iq'] },
      { name: 'XT4' },
      { name: 'XT5' },
      { name: 'XT6' },
      { name: 'Lyriq', aliases: ['optiq', 'vistiq'] },
    ],
  },
  {
    id: 'lexus',
    brand: 'Lexus',
    achievementTitle: 'Takumi Craft Collector',
    achievementSubtitle: 'Scan every USA Lexus model',
    models: [
      { name: 'IS', aliases: ['is 300', 'is 350', 'is 500', 'is350', 'is500'] },
      { name: 'ES', aliases: ['es 350', 'es 300h', 'es350'] },
      { name: 'LS', aliases: ['ls 500', 'ls500'] },
      { name: 'RC', aliases: ['rc f', 'rc 350', 'rcf'] },
      { name: 'LC', aliases: ['lc 500', 'lc500'] },
      { name: 'UX', aliases: ['ux 300h', 'ux 250h'] },
      { name: 'NX', aliases: ['nx 350', 'nx 450h'] },
      { name: 'RX', aliases: ['rx 350', 'rx 500h'] },
      { name: 'GX', aliases: ['gx 550', 'gx 460', 'tx'] },
      { name: 'LX', aliases: ['lx 600', 'lx 700h'] },
      { name: 'RZ', aliases: ['rz 450e'] },
    ],
  },
  {
    id: 'hyundai',
    brand: 'Hyundai',
    achievementTitle: 'N-Line Street Spotter',
    achievementSubtitle: 'Scan every USA Hyundai model',
    models: [
      { name: 'Elantra', aliases: ['elantra n'] },
      { name: 'Sonata' },
      { name: 'Venue' },
      { name: 'Kona' },
      { name: 'Tucson' },
      { name: 'Santa Fe' },
      { name: 'Palisade' },
      { name: 'Santa Cruz' },
      { name: 'Ioniq 5', aliases: ['ioniq 5 n'] },
      { name: 'Ioniq 6' },
    ],
  },
  {
    id: 'kia',
    brand: 'Kia',
    achievementTitle: 'Tiger Nose Tracker',
    achievementSubtitle: 'Scan every USA Kia model',
    models: [
      { name: 'K4', aliases: ['forte'] },
      { name: 'K5' },
      { name: 'Soul' },
      { name: 'Seltos' },
      { name: 'Sportage' },
      { name: 'Sorento' },
      { name: 'Telluride' },
      { name: 'Carnival' },
      { name: 'EV6', aliases: ['ev6 gt'] },
      { name: 'EV9' },
    ],
  },
  {
    id: 'volkswagen',
    brand: 'Volkswagen',
    aliases: ['vw'],
    achievementTitle: 'Wolfsburg Classic',
    achievementSubtitle: 'Scan every USA Volkswagen model',
    models: [
      { name: 'Golf', aliases: ['gti', 'golf gti', 'golf r'] },
      { name: 'Jetta', aliases: ['gli', 'jetta gli'] },
      { name: 'Taos' },
      { name: 'Tiguan' },
      { name: 'Atlas', aliases: ['atlas cross sport'] },
      { name: 'ID.4', aliases: ['id4'] },
      { name: 'ID. Buzz', aliases: ['id buzz'] },
    ],
  },
  {
    id: 'acura',
    brand: 'Acura',
    achievementTitle: 'Precision Crafted',
    achievementSubtitle: 'Scan every USA Acura model',
    models: [
      { name: 'Integra', aliases: ['type s'] },
      { name: 'TLX' },
      { name: 'RDX' },
      { name: 'MDX' },
      { name: 'ZDX', aliases: ['adx'] },
    ],
  },
  {
    id: 'volvo',
    brand: 'Volvo',
    achievementTitle: 'Swedish Iron Icon',
    achievementSubtitle: 'Scan every USA Volvo model',
    models: [
      { name: 'S60' },
      { name: 'S90' },
      { name: 'V60', aliases: ['v90'] },
      { name: 'XC40', aliases: ['ex40', 'c40'] },
      { name: 'XC60' },
      { name: 'XC90' },
      { name: 'EX30' },
      { name: 'EX90' },
    ],
  },
  {
    id: 'genesis',
    brand: 'Genesis',
    achievementTitle: 'Athletic Elegance',
    achievementSubtitle: 'Scan every USA Genesis model',
    models: [
      { name: 'G70' },
      { name: 'G80' },
      { name: 'G90' },
      { name: 'GV60' },
      { name: 'GV70' },
      { name: 'GV80', aliases: ['gv80 coupe'] },
    ],
  },
  {
    id: 'chrysler',
    brand: 'Chrysler',
    achievementTitle: 'Pentastar Cruiser',
    achievementSubtitle: 'Scan every USA Chrysler model',
    models: [
      { name: '300', aliases: ['300c', '300s'] },
      { name: 'Pacifica' },
      { name: 'Voyager' },
    ],
  },
  {
    id: 'ferrari',
    brand: 'Ferrari',
    achievementTitle: 'Maranello Prancing Horse',
    achievementSubtitle: 'Scan every USA Ferrari model',
    models: [
      { name: '296 GTB', aliases: ['296', '296 gts'] },
      { name: 'Roma', aliases: ['roma spider'] },
      { name: 'SF90', aliases: ['sf90 stradale', 'sf90 spider', 'sf90 xx'] },
      { name: '12Cilindri', aliases: ['812', '812 superfast'] },
      { name: 'Purosangue' },
    ],
  },
  {
    id: 'lamborghini',
    brand: 'Lamborghini',
    achievementTitle: 'Sant Agata Bull Tamer',
    achievementSubtitle: 'Scan every USA Lamborghini model',
    models: [
      { name: 'Huracan', aliases: ['huracán', 'tecnica', 'sto', 'sterrato'] },
      { name: 'Temerario' },
      { name: 'Revuelto' },
      { name: 'Urus', aliases: ['urus se', 'urus performante'] },
    ],
  },
  {
    id: 'mclaren',
    brand: 'McLaren',
    achievementTitle: 'Woking Carbon Master',
    achievementSubtitle: 'Scan every USA McLaren model',
    models: [
      { name: 'Artura' },
      { name: '750S', aliases: ['720s', '765lt'] },
      { name: 'GTS', aliases: ['gt'] },
      { name: 'W1', aliases: ['p1', 'senna'] },
    ],
  },
  {
    id: 'aston-martin',
    brand: 'Aston Martin',
    achievementTitle: 'Gaydon Secret Agent',
    achievementSubtitle: 'Scan every USA Aston Martin model',
    models: [
      { name: 'Vantage' },
      { name: 'DB12', aliases: ['db11'] },
      { name: 'Vanquish', aliases: ['dbs'] },
      { name: 'DBX', aliases: ['dbx707'] },
    ],
  },
  {
    id: 'bugatti',
    brand: 'Bugatti',
    achievementTitle: 'Molsheim Mythic',
    achievementSubtitle: 'Scan every USA Bugatti model',
    models: [
      { name: 'Veyron' },
      { name: 'Chiron' },
      { name: 'Tourbillon' },
    ],
  },
];

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function findBrandChecklist(make: string): BrandChecklistDef | null {
  const target = norm(make);
  if (!target) return null;

  for (const def of US_BRAND_CHECKLISTS) {
    if (norm(def.brand) === target) return def;
    if (def.aliases?.some((a) => norm(a) === target)) return def;
  }

  for (const def of US_BRAND_CHECKLISTS) {
    const bn = norm(def.brand);
    if (target.includes(bn) || bn.includes(target)) return def;
    if (def.aliases?.some((a) => target.includes(norm(a)))) return def;
  }

  return null;
}

function vehicleMatchesBrand(v: SavedVehicle, def: BrandChecklistDef): boolean {
  const matched = findBrandChecklist(v.make);
  return matched?.id === def.id;
}

function matchModelEntry(v: SavedVehicle, def: BrandChecklistDef): string | null {
  const haystack = ` ${norm(`${v.model} ${v.trim}`)} `;
  const modelOnly = ` ${norm(v.model)} `;

  // Sort entries longest-token-first so "Bronco Sport" matches before "Bronco"
  // and "Cooper Clubman" matches before "Cooper Hardtop"
  const sorted = [...def.models].sort((a, b) => {
    const aLen = norm(a.name).length;
    const bLen = norm(b.name).length;
    return bLen - aLen;
  });

  // Pass 1: exact model name token match in model field
  for (const entry of sorted) {
    const n = norm(entry.name);
    if (modelOnly.includes(` ${n} `)) return entry.name;
  }

  // Pass 2: alias match in model or trim (longest alias first)
  const aliasPairs: { modelName: string; alias: string }[] = [];
  for (const entry of def.models) {
    aliasPairs.push({ modelName: entry.name, alias: norm(entry.name) });
    for (const a of entry.aliases || []) {
      aliasPairs.push({ modelName: entry.name, alias: norm(a) });
    }
  }
  aliasPairs.sort((a, b) => b.alias.length - a.alias.length);

  for (const pair of aliasPairs) {
    if (!pair.alias) continue;
    if (haystack.includes(` ${pair.alias} `)) {
      return pair.modelName;
    }
  }

  // Pass 3: prefix/substring match for alphanumeric codes like "911", "F-150", "X5"
  for (const pair of aliasPairs) {
    if (pair.alias.length < 2) continue;
    if (norm(v.model).startsWith(pair.alias)) {
      return pair.modelName;
    }
  }

  return null;
}

export function computeBrandProgress(
  def: BrandChecklistDef,
  vehicles: SavedVehicle[]
): BrandAchievementProgress {
  const brandVehicles = vehicles.filter((v) => vehicleMatchesBrand(v, def));
  const map = new Map<string, SavedVehicle[]>();
  for (const m of def.models) {
    map.set(m.name, []);
  }

  for (const v of brandVehicles) {
    const matchedName = matchModelEntry(v, def);
    if (matchedName && map.has(matchedName)) {
      map.get(matchedName)!.push(v);
    }
  }

  const items: BrandModelProgress[] = def.models.map((m) => {
    const matchedVehicles = map.get(m.name) || [];
    return {
      modelName: m.name,
      scanned: matchedVehicles.length > 0,
      matchedVehicles,
    };
  });

  const scannedCount = items.filter((i) => i.scanned).length;
  const totalCount = items.length;
  const percent = totalCount > 0 ? Math.round((scannedCount / totalCount) * 100) : 0;

  return {
    def,
    scannedCount,
    totalCount,
    percent,
    unlocked: totalCount > 0 && scannedCount === totalCount,
    items,
  };
}

export function computeAllBrandProgress(
  vehicles: SavedVehicle[]
): BrandAchievementProgress[] {
  return US_BRAND_CHECKLISTS.map((def) => computeBrandProgress(def, vehicles));
}

export function computeBrandProgressForMake(
  make: string,
  vehicles: SavedVehicle[]
): BrandAchievementProgress | null {
  const def = findBrandChecklist(make);
  if (!def) return null;
  return computeBrandProgress(def, vehicles);
}
