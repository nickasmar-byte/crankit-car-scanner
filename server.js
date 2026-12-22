import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

try {
  process.loadEnvFile?.(path.join(__dirname, '.env'));
} catch (err) {
  if (err?.code !== 'ENOENT') throw err;
}

const app = express();
app.use(express.json({ limit: '10mb' }));

const RARITY_TIERS = ['Common', 'Uncommon', 'Rare', 'Exotic', 'Legendary', 'Mythic'];
const SCAN_SOURCES = ['camera_ai', 'upload_ai', 'street_range', 'quick_lookup'];

const VEHICLE_CATALOG = [
  {
    id: 'porsche-911-gt3',
    demoImage: '/demo-cars/porsche-gt3.jpg',
    demoLocation: 'Ocean Beach • Vice City',
    make: 'Porsche',
    model: '911 GT3',
    year: 2024,
    trim: '992 Track Package',
    bodyType: 'Supercar',
    era: 'Modern',
    estimatedValueLow: 215000,
    estimatedValueHigh: 258000,
    estimatedMarketValue: 236500,
    gtaSellValue: 44500,
    registrationCost: 9800,
    rarityTier: 'Exotic',
    gtaCounterpart: 'Pfister Comet S2',
    access: 'KEYLESS FOB',
    security: 'IMMOBILIZER',
    tracker: 'ADVANCED GPS',
    modSpecialist: 'Coastal Auto Care',
    speedBar: 8.6,
    accelBar: 8.9,
    handlingBar: 9.5,
    brakingBar: 9.4,
    horsepower: 502,
    zeroToSixty: '3.2s',
    topSpeedMph: 197,
    drivetrain: 'RWD',
    engine: '4.0L Naturally Aspirated Flat-6',
    seats: 2,
    conditionPct: 98,
    streetNotes: '9,000 RPM screamer parked on Ocean Beach. Needs a Key Cloner and top speed to outrun the GPS ping.',
  },
  {
    id: 'dodge-viper-gts',
    demoImage: '/demo-cars/dodge-viper.jpg',
    demoLocation: 'Crosstown Rooftop • Vice City',
    make: 'Dodge',
    model: 'Viper GTS',
    year: 1996,
    trim: '8.0L V10 Coupe',
    bodyType: 'Sports Classic',
    era: '90s Classic',
    estimatedValueLow: 68000,
    estimatedValueHigh: 94000,
    estimatedMarketValue: 81000,
    gtaSellValue: 18400,
    registrationCost: 3600,
    rarityTier: 'Rare',
    gtaCounterpart: "Bravado '96 Banshee",
    access: 'LOCKED',
    security: 'BASIC ALARM',
    tracker: 'NONE',
    modSpecialist: 'Vice Vinyl',
    speedBar: 7.9,
    accelBar: 7.8,
    handlingBar: 6.4,
    brakingBar: 6.8,
    horsepower: 450,
    zeroToSixty: '4.0s',
    topSpeedMph: 185,
    drivetrain: 'RWD',
    engine: '8.0L OHV V10',
    seats: 2,
    conditionPct: 92,
    streetNotes: 'No factory GPS tracker and pure analog muscle. Prime keeper candidate for Moses in Port Gellhorn.',
  },
  {
    id: 'ford-f150-raptor',
    demoImage: '/demo-cars/ford-raptor.jpg',
    demoLocation: 'Port Gellhorn • Leonida',
    make: 'Ford',
    model: 'F-150 Raptor',
    year: 2024,
    trim: '37 Performance Package',
    bodyType: 'Off-Road',
    era: 'Modern',
    estimatedValueLow: 76000,
    estimatedValueHigh: 95000,
    estimatedMarketValue: 85500,
    gtaSellValue: 19200,
    registrationCost: 4200,
    rarityTier: 'Rare',
    gtaCounterpart: 'Vapid Caracara 4x4',
    access: 'KEYLESS FOB',
    security: 'IMMOBILIZER',
    tracker: 'STANDARD',
    modSpecialist: 'Port Gellhorn Customs',
    speedBar: 6.4,
    accelBar: 6.9,
    handlingBar: 6.7,
    brakingBar: 6.2,
    horsepower: 450,
    zeroToSixty: '5.2s',
    topSpeedMph: 118,
    drivetrain: '4WD',
    engine: '3.5L Twin-Turbo EcoBoost V6',
    seats: 5,
    conditionPct: 95,
    streetNotes: 'High-clearance Fox Live Valve suspension with deep bed capacity. Eats gravel trails and swamp runs alive.',
  },
  {
    id: 'ferrari-296-gtb',
    make: 'Ferrari',
    model: '296 GTB',
    year: 2024,
    trim: 'Assetto Fiorano',
    bodyType: 'Supercar',
    era: 'Modern',
    estimatedValueLow: 345000,
    estimatedValueHigh: 410000,
    estimatedMarketValue: 378000,
    gtaSellValue: 68500,
    registrationCost: 11200,
    rarityTier: 'Legendary',
    gtaCounterpart: 'Grotti Itali RSX',
    access: 'BIOMETRIC',
    security: 'SMART SENTRY',
    tracker: 'ADVANCED GPS',
    modSpecialist: 'Coastal Auto Care',
    speedBar: 9.2,
    accelBar: 9.5,
    handlingBar: 9.3,
    brakingBar: 9.2,
    horsepower: 819,
    zeroToSixty: '2.7s',
    topSpeedMph: 205,
    drivetrain: 'RWD',
    engine: '3.0L Twin-Turbo V6 Hybrid',
    seats: 2,
    conditionPct: 99,
    streetNotes: 'Twin-turbo hybrid exotic spotted along Starfish Island. Heavy tracker heat—only Randy clears these.',
  },
  {
    id: 'lamborghini-revuelto',
    make: 'Lamborghini',
    model: 'Revuelto',
    year: 2025,
    trim: 'V12 HPEV',
    bodyType: 'Hypercar',
    era: 'Modern',
    estimatedValueLow: 640000,
    estimatedValueHigh: 780000,
    estimatedMarketValue: 710000,
    gtaSellValue: 124000,
    registrationCost: 14500,
    rarityTier: 'Legendary',
    gtaCounterpart: 'Pegassi Tempesta',
    access: 'BIOMETRIC',
    security: 'SMART SENTRY',
    tracker: 'ADVANCED GPS',
    modSpecialist: 'Coastal Auto Care',
    speedBar: 9.7,
    accelBar: 9.8,
    handlingBar: 9.0,
    brakingBar: 9.3,
    horsepower: 1001,
    zeroToSixty: '2.5s',
    topSpeedMph: 217,
    drivetrain: 'AWD',
    engine: '6.5L NA V12 Plug-In Hybrid',
    seats: 2,
    conditionPct: 99,
    streetNotes: '1,001 HP flagship bull. Instant five-figure street bounty if you can shake the satellite ping.',
  },
  {
    id: 'bugatti-chiron',
    make: 'Bugatti',
    model: 'Chiron Pur Sport',
    year: 2023,
    trim: 'W16 Quad-Turbo',
    bodyType: 'Hypercar',
    era: 'Modern',
    estimatedValueLow: 3600000,
    estimatedValueHigh: 4250000,
    estimatedMarketValue: 3925000,
    gtaSellValue: 380000,
    registrationCost: 25000,
    rarityTier: 'Mythic',
    gtaCounterpart: 'Truffade Thrax',
    access: 'BIOMETRIC',
    security: 'SMART SENTRY',
    tracker: 'ADVANCED GPS',
    modSpecialist: 'Leonida Auto World',
    speedBar: 10.0,
    accelBar: 9.9,
    handlingBar: 8.8,
    brakingBar: 9.5,
    horsepower: 1500,
    zeroToSixty: '2.3s',
    topSpeedMph: 261,
    drivetrain: 'AWD',
    engine: '8.0L Quad-Turbo W16',
    seats: 2,
    conditionPct: 100,
    streetNotes: 'Ultra-rare Mythic sighting. Fastest straight-line weapon on Leonida asphalt.',
  },
  {
    id: 'chevrolet-corvette-z06',
    make: 'Chevrolet',
    model: 'Corvette Z06',
    year: 2024,
    trim: '3LZ Z07 Package',
    bodyType: 'Supercar',
    era: 'Modern',
    estimatedValueLow: 128000,
    estimatedValueHigh: 162000,
    estimatedMarketValue: 145000,
    gtaSellValue: 31500,
    registrationCost: 7900,
    rarityTier: 'Exotic',
    gtaCounterpart: 'Invetero Coquette D10',
    access: 'KEYLESS FOB',
    security: 'IMMOBILIZER',
    tracker: 'ADVANCED GPS',
    modSpecialist: 'Coastal Auto Care',
    speedBar: 8.5,
    accelBar: 9.1,
    handlingBar: 9.0,
    brakingBar: 9.1,
    horsepower: 670,
    zeroToSixty: '2.6s',
    topSpeedMph: 195,
    drivetrain: 'RWD',
    engine: '5.5L Flat-Plane Crank V8',
    seats: 2,
    conditionPct: 97,
    streetNotes: 'Mid-engine American exotic with an Italian-style flat-plane howl.',
  },
  {
    id: 'mercedes-g63-amg',
    make: 'Mercedes-AMG',
    model: 'G 63',
    year: 2024,
    trim: 'G-Wagon Biturbo',
    bodyType: 'Luxury SUV',
    era: 'Modern',
    estimatedValueLow: 185000,
    estimatedValueHigh: 235000,
    estimatedMarketValue: 210000,
    gtaSellValue: 39000,
    registrationCost: 8500,
    rarityTier: 'Exotic',
    gtaCounterpart: 'Benefactor Dubsta',
    access: 'KEYLESS FOB',
    security: 'SMART SENTRY',
    tracker: 'ADVANCED GPS',
    modSpecialist: 'Vice Vinyl',
    speedBar: 6.9,
    accelBar: 7.4,
    handlingBar: 6.0,
    brakingBar: 6.8,
    horsepower: 577,
    zeroToSixty: '4.2s',
    topSpeedMph: 137,
    drivetrain: 'AWD',
    engine: '4.0L Twin-Turbo V8',
    seats: 5,
    conditionPct: 96,
    streetNotes: 'Vice City nightlife staple. Armored curb appeal with twin-turbo thrust.',
  },
  {
    id: 'dodge-challenger-hellcat',
    make: 'Dodge',
    model: 'Challenger SRT Hellcat',
    year: 2023,
    trim: 'Redeye Widebody',
    bodyType: 'Muscle',
    era: 'Modern',
    estimatedValueLow: 78000,
    estimatedValueHigh: 98000,
    estimatedMarketValue: 88000,
    gtaSellValue: 21500,
    registrationCost: 4800,
    rarityTier: 'Rare',
    gtaCounterpart: 'Bravado Gauntlet Hellfire',
    access: 'KEYLESS FOB',
    security: 'IMMOBILIZER',
    tracker: 'STANDARD',
    modSpecialist: 'Vice Vinyl',
    speedBar: 8.4,
    accelBar: 8.5,
    handlingBar: 6.1,
    brakingBar: 6.9,
    horsepower: 797,
    zeroToSixty: '3.4s',
    topSpeedMph: 203,
    drivetrain: 'RWD',
    engine: '6.2L Supercharged HEMI V8',
    seats: 5,
    conditionPct: 94,
    streetNotes: 'Supercharger whine loud enough to wake Vice Beach. Shreds rear tires on demand.',
  },
  {
    id: 'nissan-gtr-nismo',
    make: 'Nissan',
    model: 'GT-R',
    year: 2024,
    trim: 'NISMO',
    bodyType: 'Sports',
    era: 'Modern',
    estimatedValueLow: 210000,
    estimatedValueHigh: 255000,
    estimatedMarketValue: 232000,
    gtaSellValue: 42000,
    registrationCost: 9200,
    rarityTier: 'Exotic',
    gtaCounterpart: 'Annis Elegy RH8',
    access: 'KEYLESS FOB',
    security: 'IMMOBILIZER',
    tracker: 'ADVANCED GPS',
    modSpecialist: 'Coastal Auto Care',
    speedBar: 8.7,
    accelBar: 9.2,
    handlingBar: 8.8,
    brakingBar: 8.7,
    horsepower: 600,
    zeroToSixty: '2.5s',
    topSpeedMph: 205,
    drivetrain: 'AWD',
    engine: '3.8L Twin-Turbo V6',
    seats: 4,
    conditionPct: 96,
    streetNotes: 'Launch-control monster built to embarrass exotics twice its price.',
  },
  {
    id: 'toyota-gr-supra',
    make: 'Toyota',
    model: 'GR Supra',
    year: 2024,
    trim: '3.0 Premium MT',
    bodyType: 'Sports',
    era: 'Modern',
    estimatedValueLow: 52000,
    estimatedValueHigh: 64000,
    estimatedMarketValue: 58000,
    gtaSellValue: 14500,
    registrationCost: 3400,
    rarityTier: 'Rare',
    gtaCounterpart: 'Dinka Jester RR',
    access: 'KEYLESS FOB',
    security: 'IMMOBILIZER',
    tracker: 'STANDARD',
    modSpecialist: 'Coastal Auto Care',
    speedBar: 7.7,
    accelBar: 8.0,
    handlingBar: 8.3,
    brakingBar: 8.0,
    horsepower: 382,
    zeroToSixty: '3.9s',
    topSpeedMph: 155,
    drivetrain: 'RWD',
    engine: '3.0L Turbo Inline-6',
    seats: 2,
    conditionPct: 95,
    streetNotes: 'Tuner crowd favorite with huge aftermarket ceiling at Coastal Auto Care.',
  },
  {
    id: 'bmw-m3-competition',
    make: 'BMW',
    model: 'M3 Competition',
    year: 2024,
    trim: 'xDrive Sedan',
    bodyType: 'Sports Sedan',
    era: 'Modern',
    estimatedValueLow: 79000,
    estimatedValueHigh: 94000,
    estimatedMarketValue: 86500,
    gtaSellValue: 19800,
    registrationCost: 4600,
    rarityTier: 'Rare',
    gtaCounterpart: 'Ubermacht Sentinel GTS',
    access: 'KEYLESS FOB',
    security: 'IMMOBILIZER',
    tracker: 'STANDARD',
    modSpecialist: 'Coastal Auto Care',
    speedBar: 8.2,
    accelBar: 8.7,
    handlingBar: 8.6,
    brakingBar: 8.5,
    horsepower: 503,
    zeroToSixty: '3.2s',
    topSpeedMph: 180,
    drivetrain: 'AWD',
    engine: '3.0L Twin-Turbo Inline-6',
    seats: 5,
    conditionPct: 96,
    streetNotes: 'Four-door getaway rocket with all-wheel traction and room for the whole crew.',
  },
  {
    id: 'ford-mustang-dark-horse',
    make: 'Ford',
    model: 'Mustang Dark Horse',
    year: 2024,
    trim: '5.0L Track Pack',
    bodyType: 'Muscle',
    era: 'Modern',
    estimatedValueLow: 58000,
    estimatedValueHigh: 71000,
    estimatedMarketValue: 64500,
    gtaSellValue: 15600,
    registrationCost: 3700,
    rarityTier: 'Rare',
    gtaCounterpart: 'Vapid Dominator GT',
    access: 'KEYLESS FOB',
    security: 'IMMOBILIZER',
    tracker: 'STANDARD',
    modSpecialist: 'Vice Vinyl',
    speedBar: 7.8,
    accelBar: 8.0,
    handlingBar: 8.1,
    brakingBar: 8.2,
    horsepower: 500,
    zeroToSixty: '3.7s',
    topSpeedMph: 166,
    drivetrain: 'RWD',
    engine: '5.0L Coyote V8',
    seats: 4,
    conditionPct: 97,
    streetNotes: 'Sharpest Coyote Mustang ever built—balances classic muscle rumble with circuit grip.',
  },
  {
    id: 'honda-civic-type-r',
    make: 'Honda',
    model: 'Civic Type R',
    year: 2024,
    trim: 'FL5',
    bodyType: 'Hot Hatch',
    era: 'Modern',
    estimatedValueLow: 44000,
    estimatedValueHigh: 52000,
    estimatedMarketValue: 48000,
    gtaSellValue: 11800,
    registrationCost: 2600,
    rarityTier: 'Uncommon',
    gtaCounterpart: 'Dinka Blista Kanjo SJ',
    access: 'KEYLESS FOB',
    security: 'BASIC ALARM',
    tracker: 'STANDARD',
    modSpecialist: 'Coastal Auto Care',
    speedBar: 7.4,
    accelBar: 7.2,
    handlingBar: 8.9,
    brakingBar: 8.4,
    horsepower: 315,
    zeroToSixty: '4.9s',
    topSpeedMph: 171,
    drivetrain: 'FWD',
    engine: '2.0L VTEC Turbo I4',
    seats: 4,
    conditionPct: 95,
    streetNotes: 'Front-drive corner carver. Easy to blend into city traffic while staying razor fast.',
  },
  {
    id: 'toyota-camry',
    make: 'Toyota',
    model: 'Camry',
    year: 2022,
    trim: 'XSE V6',
    bodyType: 'Sedan',
    era: 'Modern',
    estimatedValueLow: 24000,
    estimatedValueHigh: 31000,
    estimatedMarketValue: 27500,
    gtaSellValue: 5400,
    registrationCost: 1400,
    rarityTier: 'Uncommon',
    gtaCounterpart: 'Karin Asterope GZ',
    access: 'LOCKED',
    security: 'BASIC ALARM',
    tracker: 'NONE',
    modSpecialist: 'Pay n Spray',
    speedBar: 5.8,
    accelBar: 6.1,
    handlingBar: 6.3,
    brakingBar: 6.5,
    horsepower: 301,
    zeroToSixty: '5.8s',
    topSpeedMph: 135,
    drivetrain: 'FWD',
    engine: '3.5L V6',
    seats: 5,
    conditionPct: 91,
    streetNotes: 'Clean low-profile daily. Zero heat from cops and cheap to register permanently.',
  },
  {
    id: 'chevrolet-impala-64',
    make: 'Chevrolet',
    model: 'Impala SS',
    year: 1964,
    trim: 'Lowrider Convertible',
    bodyType: 'Classic Muscle',
    era: '60s Classic',
    estimatedValueLow: 55000,
    estimatedValueHigh: 92000,
    estimatedMarketValue: 73500,
    gtaSellValue: 16500,
    registrationCost: 2900,
    rarityTier: 'Rare',
    gtaCounterpart: 'Declasse Voodoo Custom',
    access: 'LOCKED',
    security: 'NONE',
    tracker: 'NONE',
    modSpecialist: 'Vice Vinyl',
    speedBar: 5.4,
    accelBar: 5.2,
    handlingBar: 4.8,
    brakingBar: 4.5,
    horsepower: 340,
    zeroToSixty: '7.4s',
    topSpeedMph: 122,
    drivetrain: 'RWD',
    engine: '409 cu in Big-Block V8',
    seats: 6,
    conditionPct: 89,
    streetNotes: 'Pure chrome boulevard cruiser. Slim Jim opens it in seconds with zero tracker worry.',
  },
  {
    id: 'mazda-rx7-fd',
    make: 'Mazda',
    model: 'RX-7',
    year: 1995,
    trim: 'FD3S Twin-Turbo',
    bodyType: 'JDM Classic',
    era: '90s Classic',
    estimatedValueLow: 48000,
    estimatedValueHigh: 78000,
    estimatedMarketValue: 63000,
    gtaSellValue: 15800,
    registrationCost: 2800,
    rarityTier: 'Rare',
    gtaCounterpart: 'Annis ZR350',
    access: 'LOCKED',
    security: 'NONE',
    tracker: 'NONE',
    modSpecialist: 'Coastal Auto Care',
    speedBar: 7.4,
    accelBar: 7.5,
    handlingBar: 8.8,
    brakingBar: 7.8,
    horsepower: 255,
    zeroToSixty: '4.9s',
    topSpeedMph: 159,
    drivetrain: 'RWD',
    engine: '1.3L 13B Twin-Turbo Rotary',
    seats: 2,
    conditionPct: 90,
    streetNotes: 'Featherweight 90s rotary legend. Zero electronic tracker—street racers hunt these relentlessly.',
  },
  {
    id: 'tesla-cybertruck',
    make: 'Tesla',
    model: 'Cybertruck',
    year: 2024,
    trim: 'Cyberbeast Tri-Motor',
    bodyType: 'Electric Truck',
    era: 'Modern',
    estimatedValueLow: 92000,
    estimatedValueHigh: 112000,
    estimatedMarketValue: 102000,
    gtaSellValue: 22400,
    registrationCost: 5400,
    rarityTier: 'Exotic',
    gtaCounterpart: 'Coil Brickade EV',
    access: 'BIOMETRIC',
    security: 'SMART SENTRY',
    tracker: 'ADVANCED GPS',
    modSpecialist: 'Leonida Auto World',
    speedBar: 7.3,
    accelBar: 9.1,
    handlingBar: 6.2,
    brakingBar: 6.6,
    horsepower: 845,
    zeroToSixty: '2.6s',
    topSpeedMph: 130,
    drivetrain: 'AWD',
    engine: 'Tri-Motor Electric',
    seats: 5,
    conditionPct: 97,
    streetNotes: 'Stainless exoskeleton with 360 sentry cameras. Virtually impossible to grab stealthily.',
  },
  {
    id: 'honda-accord-2016',
    make: 'Honda',
    model: 'Accord',
    year: 2016,
    trim: 'Sport Sedan',
    bodyType: 'Sedan',
    era: '2010s',
    estimatedValueLow: 11500,
    estimatedValueHigh: 15800,
    estimatedMarketValue: 13650,
    gtaSellValue: 2900,
    registrationCost: 900,
    rarityTier: 'Common',
    gtaCounterpart: 'Dinka Sugoi',
    access: 'LOCKED',
    security: 'BASIC ALARM',
    tracker: 'NONE',
    modSpecialist: 'Pay n Spray',
    speedBar: 5.1,
    accelBar: 5.3,
    handlingBar: 6.0,
    brakingBar: 6.2,
    horsepower: 189,
    zeroToSixty: '7.5s',
    topSpeedMph: 126,
    drivetrain: 'FWD',
    engine: '2.4L DOHC i-VTEC I4',
    seats: 5,
    conditionPct: 86,
    streetNotes: 'Everyday commuter everywhere in Leonida. Cheap insurance, zero police attention.',
  },
  {
    id: 'jeep-wrangler-392',
    make: 'Jeep',
    model: 'Wrangler Rubicon 392',
    year: 2024,
    trim: 'Final Edition',
    bodyType: 'Off-Road',
    era: 'Modern',
    estimatedValueLow: 86000,
    estimatedValueHigh: 104000,
    estimatedMarketValue: 95000,
    gtaSellValue: 20500,
    registrationCost: 4500,
    rarityTier: 'Rare',
    gtaCounterpart: 'Canis Terminus',
    access: 'KEYLESS FOB',
    security: 'IMMOBILIZER',
    tracker: 'STANDARD',
    modSpecialist: 'Port Gellhorn Customs',
    speedBar: 6.3,
    accelBar: 7.7,
    handlingBar: 6.4,
    brakingBar: 6.1,
    horsepower: 470,
    zeroToSixty: '4.5s',
    topSpeedMph: 112,
    drivetrain: '4WD',
    engine: '6.4L HEMI V8',
    seats: 5,
    conditionPct: 95,
    streetNotes: 'V8 trail monster built for Grassrivers mud and beach dunes.',
  },
];

function clampNum(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function cleanStr(value, maxLen, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function computeRarity(marketValue) {
  if (marketValue >= 1000000) return 'Mythic';
  if (marketValue >= 320000) return 'Legendary';
  if (marketValue >= 100000) return 'Exotic';
  if (marketValue >= 48000) return 'Rare';
  if (marketValue >= 18000) return 'Uncommon';
  return 'Common';
}

function normalizeVehicle(raw, scanSource) {
  const market = Math.round(clampNum(raw.estimatedMarketValue, 500, 50000000, 28000));
  const low = Math.round(
    clampNum(raw.estimatedValueLow, 500, market, Math.round(market * 0.88))
  );
  const high = Math.round(
    clampNum(raw.estimatedValueHigh, market, 60000000, Math.round(market * 1.12))
  );
  const sell = Math.round(
    clampNum(raw.gtaSellValue, 500, 10000000, Math.round(market * 0.2))
  );
  const reg = Math.round(
    clampNum(raw.registrationCost, 250, 500000, Math.min(25000, Math.round(market * 0.05)))
  );
  const rarity = RARITY_TIERS.includes(raw.rarityTier)
    ? raw.rarityTier
    : computeRarity(market);
  const safeSource = SCAN_SOURCES.includes(scanSource) ? scanSource : 'quick_lookup';

  return {
    make: cleanStr(raw.make, 60, 'Unknown'),
    model: cleanStr(raw.model, 80, 'Vehicle'),
    year: Math.round(clampNum(raw.year, 1900, 2030, 2022)),
    trim: cleanStr(raw.trim, 80, 'Standard'),
    bodyType: cleanStr(raw.bodyType, 40, 'Sedan'),
    era: cleanStr(raw.era, 40, 'Modern'),
    estimatedValueLow: low,
    estimatedValueHigh: high,
    estimatedMarketValue: market,
    gtaSellValue: sell,
    registrationCost: reg,
    rarityTier: rarity,
    gtaCounterpart: cleanStr(raw.gtaCounterpart, 80, 'Leonida Street Spec'),
    access: cleanStr(raw.access, 40, 'LOCKED'),
    security: cleanStr(raw.security, 40, 'BASIC ALARM'),
    tracker: cleanStr(raw.tracker, 40, 'STANDARD'),
    modSpecialist: cleanStr(raw.modSpecialist, 60, 'Coastal Auto Care'),
    speedBar: Number(clampNum(raw.speedBar, 0, 10, 6.2).toFixed(1)),
    accelBar: Number(clampNum(raw.accelBar, 0, 10, 6.0).toFixed(1)),
    handlingBar: Number(clampNum(raw.handlingBar, 0, 10, 6.5).toFixed(1)),
    brakingBar: Number(clampNum(raw.brakingBar, 0, 10, 6.4).toFixed(1)),
    horsepower: Math.round(clampNum(raw.horsepower, 0, 5000, 240)),
    zeroToSixty: cleanStr(raw.zeroToSixty, 20, '6.4s'),
    topSpeedMph: Math.round(clampNum(raw.topSpeedMph, 0, 400, 130)),
    drivetrain: cleanStr(raw.drivetrain, 20, 'FWD'),
    engine: cleanStr(raw.engine, 80, 'Inline-4'),
    seats: Math.round(clampNum(raw.seats, 1, 20, 5)),
    conditionPct: Math.round(clampNum(raw.conditionPct, 0, 100, 92)),
    streetNotes: cleanStr(
      raw.streetNotes,
      300,
      'Vehicle scanned and appraised via CrankIt! street telemetry.'
    ),
    scanSource: safeSource,
  };
}

async function callGeminiAppraisal({ apiKey, imageDataUrl, quickQuery }) {
  const parts = [];
  if (imageDataUrl) {
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(imageDataUrl);
    if (!match) {
      throw new Error('Invalid image payload format.');
    }
    parts.push({
      inlineData: {
        mimeType: match[1],
        data: match[2],
      },
    });
    parts.push({
      text: `You are CrankIt!, an automotive vision appraisal scanner styled after an open-world street racing phone vehicle scanner.
Inspect this camera frame carefully.
1. If there is NO real vehicle (car, truck, SUV, van, motorcycle, boat) clearly visible in the frame, return ONLY JSON:
{"detected": false, "reason": "No vehicle detected in reticle. Point your camera at a car and frame the full body."}
2. If a vehicle IS visible, identify its exact real-world Make, Model, estimated Year, Trim, realistic 2026 US market value (USD), real-world performance specs, visual exterior condition %, and CrankIt! street telemetry (GTA counterpart name, street sell value ~18-24% of market, registration fee, simulated access/security/tracker status based on its era/class, and recommended mod shop).
Return ONLY valid JSON with this exact shape:
{
  "detected": true,
  "make": "Porsche",
  "model": "911 GT3",
  "year": 2024,
  "trim": "992",
  "bodyType": "Supercar",
  "era": "Modern",
  "estimatedValueLow": 210000,
  "estimatedValueHigh": 255000,
  "estimatedMarketValue": 232000,
  "gtaSellValue": 44000,
  "registrationCost": 9500,
  "rarityTier": "Exotic",
  "gtaCounterpart": "Pfister Comet S2",
  "access": "KEYLESS FOB",
  "security": "IMMOBILIZER",
  "tracker": "ADVANCED GPS",
  "modSpecialist": "Coastal Auto Care",
  "speedBar": 8.6,
  "accelBar": 8.9,
  "handlingBar": 9.4,
  "brakingBar": 9.3,
  "horsepower": 502,
  "zeroToSixty": "3.2s",
  "topSpeedMph": 197,
  "drivetrain": "RWD",
  "engine": "4.0L Flat-6",
  "seats": 2,
  "conditionPct": 96,
  "streetNotes": "One punchy sentence about this car in Vice City / street spotter tone."
}
Rarity tiers MUST be one of: Common (<$18k), Uncommon ($18k-$48k), Rare ($48k-$100k), Exotic ($100k-$320k), Legendary ($320k-$1M), Mythic ($1M+).`,
    });
  } else {
    parts.push({
      text: `You are CrankIt!, an automotive appraisal engine for real-time street vehicle scanning.
Appraise this vehicle query: "${quickQuery}"
If the query is not a recognizable vehicle, return ONLY JSON: {"detected": false, "reason": "Could not match that query to a known vehicle."}
Otherwise return ONLY valid JSON with: detected: true, make, model, year, trim, bodyType, era, estimatedValueLow, estimatedValueHigh, estimatedMarketValue (realistic 2026 US USD value), gtaSellValue, registrationCost, rarityTier (Common|Uncommon|Rare|Exotic|Legendary|Mythic), gtaCounterpart, access, security, tracker, modSpecialist, speedBar (0-10), accelBar (0-10), handlingBar (0-10), brakingBar (0-10), horsepower, zeroToSixty, topSpeedMph, drivetrain, engine, seats, conditionPct (90-98), streetNotes (1 punchy sentence).`,
    });
  }

  return runGeminiJson(apiKey, parts);
}

async function runGeminiJson(apiKey, parts) {
  const preferredModels = [
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-3.1-flash-lite',
    'gemini-3-flash-preview',
    'gemini-flash-latest',
  ];

  async function requestModel(modelName) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          modelName
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        let parsedMsg = errText;
        try {
          const errJson = JSON.parse(errText);
          parsedMsg = errJson?.error?.message || errText;
        } catch {
          // keep raw errText
        }

        if (
          resp.status === 401 ||
          resp.status === 403 ||
          /api[_ ]key|permission denied/i.test(parsedMsg)
        ) {
          throw new Error('INVALID_API_KEY');
        }

        const err = new Error(
          `Vision API (${modelName}, ${resp.status}): ${parsedMsg.slice(0, 180)}`
        );
        err.status = resp.status;
        throw err;
      }

      const payload = await resp.json();
      const respParts = payload?.candidates?.[0]?.content?.parts || [];
      const textPart =
        [...respParts].reverse().find((p) => typeof p?.text === 'string' && !p.thought) ||
        respParts.find((p) => typeof p?.text === 'string');
      const rawText = textPart?.text;
      if (!rawText) {
        throw new Error('Empty response from Vision AI.');
      }
      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      return JSON.parse(cleaned);
    } finally {
      clearTimeout(timer);
    }
  }

  let lastError = null;
  const tried = new Set();

  for (const modelName of preferredModels) {
    tried.add(modelName);
    try {
      return await requestModel(modelName);
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_API_KEY') {
        throw err;
      }
      lastError = err;
      const status = typeof err === 'object' && err !== null ? err.status : undefined;
      if (status === 404 || status === 429 || status === 503) {
        continue;
      }
      throw err;
    }
  }

  // Dynamic fallback: query available generateContent Flash models for this key
  try {
    const listResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey
      )}`
    );
    if (listResp.ok) {
      const listJson = await listResp.json();
      const candidates = (listJson.models || [])
        .filter(
          (m) =>
            Array.isArray(m.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes('generateContent') &&
            typeof m.name === 'string' &&
            /gemini/i.test(m.name) &&
            !/embedding|tts|imagen|veo|audio|live|robotics/i.test(m.name)
        )
        .map((m) => m.name.replace(/^models\//, ''))
        .sort((a, b) => {
          const aFlash = /flash/i.test(a) ? 0 : 1;
          const bFlash = /flash/i.test(b) ? 0 : 1;
          return aFlash - bFlash || b.localeCompare(a);
        })
        .filter((name) => !tried.has(name));

      for (const discovered of candidates.slice(0, 3)) {
        try {
          return await requestModel(discovered);
        } catch (err) {
          if (err instanceof Error && err.message === 'INVALID_API_KEY') {
            throw err;
          }
          lastError = err;
        }
      }
    }
  } catch {
    // Ignore discovery failure and throw lastError
  }

  throw lastError || new Error('No compatible Gemini Vision model is available for this API key.');
}

const LANDMARK_PLACE_TYPES = [
  'historical_landmark',
  'tourist_attraction',
];
const LANDMARK_PRIMARY_SET = new Set(LANDMARK_PLACE_TYPES);

const PLACE_ID_RE = /^[A-Za-z0-9_-]{1,256}$/;

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function computeLandmarkRarity(ratingCount, rating) {
  if (ratingCount >= 50000) return { rarityTier: 'Mythic', discoveryPoints: 15000 };
  if (ratingCount >= 15000) return { rarityTier: 'Legendary', discoveryPoints: 7500 };
  if (ratingCount >= 4000) return { rarityTier: 'Exotic', discoveryPoints: 3500 };
  if (ratingCount >= 1000) return { rarityTier: 'Rare', discoveryPoints: 1800 };
  if (ratingCount >= 200 || rating >= 4.5) return { rarityTier: 'Uncommon', discoveryPoints: 900 };
  return { rarityTier: 'Common', discoveryPoints: 450 };
}

function sanitizeGoogleMapsUri(uri) {
  if (typeof uri !== 'string') return undefined;
  const trimmed = uri.trim();
  if (!trimmed || trimmed.length > 512) return undefined;
  if (trimmed.startsWith('https://maps.google.com/') || trimmed.startsWith('https://www.google.com/maps/')) {
    return trimmed;
  }
  return undefined;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'crankit-car-scanner' });
});

app.get('/api/config', (_req, res) => {
  res.json({
    aiVisionConfigured: Boolean(process.env.GEMINI_API_KEY),
    landmarkRadarConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY),
  });
});

app.get('/api/catalog', (_req, res) => {
  res.json({ vehicles: VEHICLE_CATALOG });
});

const US_STATE_ABBR = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA',
  Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC',
  Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL',
  Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA',
  Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN',
  Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV',
  'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY',
  'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK',
  Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC',
  'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT',
  Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI',
  Wyoming: 'WY',
};

function formatCoordFallback(lat, lng) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
}

app.post('/api/geotag', async (req, res) => {
  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  if (
    !Number.isFinite(lat) ||
    Math.abs(lat) > 90 ||
    !Number.isFinite(lng) ||
    Math.abs(lng) > 180
  ) {
    return res.status(400).json({ error: 'Valid GPS coordinates are required.' });
  }

  const roundedLat = Math.round(lat * 100000) / 100000;
  const roundedLng = Math.round(lng * 100000) / 100000;
  const fallbackName = formatCoordFallback(roundedLat, roundedLng);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      roundedLat
    )}&lon=${encodeURIComponent(roundedLng)}&zoom=14&addressdetails=1`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'CrankIt-CarScanner/1.0 (https://waink-scanner-464262783406.us-east1.run.app)',
        Accept: 'application/json',
      },
    });
    if (!resp.ok) {
      return res.json({
        scanLocationName: fallbackName,
        scanLat: roundedLat,
        scanLng: roundedLng,
      });
    }
    const data = await resp.json();
    const addr = data?.address || {};
    const area = addr.neighbourhood || addr.suburb || addr.quarter || '';
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.municipality ||
      addr.hamlet ||
      addr.county ||
      '';
    const rawState = addr.state || '';
    const state = US_STATE_ABBR[rawState] || rawState;
    const country = addr.country_code ? String(addr.country_code).toUpperCase() : '';

    const parts = [];
    if (area && area !== city) parts.push(area);
    if (city) parts.push(city);
    if (state) parts.push(state);
    else if (country && country !== 'US') parts.push(country);

    const formatted = cleanStr(parts.join(', '), 120, fallbackName);
    return res.json({
      scanLocationName: formatted,
      scanLat: roundedLat,
      scanLng: roundedLng,
    });
  } catch {
    return res.json({
      scanLocationName: fallbackName,
      scanLat: roundedLat,
      scanLng: roundedLng,
    });
  } finally {
    clearTimeout(timer);
  }
});

app.post('/api/landmarks/nearby', async (req, res) => {
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!mapsKey) {
    return res.status(500).json({
      error: 'Landmark Radar is not configured on the server (missing GOOGLE_MAPS_API_KEY).',
    });
  }

  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  if (
    !Number.isFinite(lat) ||
    Math.abs(lat) > 90 ||
    !Number.isFinite(lng) ||
    Math.abs(lng) > 180
  ) {
    return res.status(400).json({ error: 'Valid GPS latitude and longitude are required.' });
  }

  const radius = Math.min(Math.max(Number(req.body?.radiusMeters) || 1500, 200), 3000);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const resp = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': mapsKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.shortFormattedAddress,places.formattedAddress,places.location,places.primaryType,places.primaryTypeDisplayName,places.googleMapsUri,places.rating,places.userRatingCount',
        'X-Goog-Maps-Solution-ID': 'gmp_git_agentskills_v1',
      },
      body: JSON.stringify({
        includedPrimaryTypes: LANDMARK_PLACE_TYPES,
        maxResultCount: 10,
        rankPreference: 'DISTANCE',
        locationRestriction: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius,
          },
        },
      }),
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return res.status(resp.status).json({
        error: data?.error?.message || `Google Places API error (${resp.status}).`,
      });
    }

    const landmarks = (data?.places || [])
      .filter(
        (p) =>
          p?.id &&
          p?.displayName?.text &&
          p?.location &&
          LANDMARK_PRIMARY_SET.has(p.primaryType)
      )
      .map((p) => {
        const pLat = Number(p.location.latitude);
        const pLng = Number(p.location.longitude);
        const dist = haversineMeters(lat, lng, pLat, pLng);
        return {
          placeId: String(p.id).replace(/^places\//, '').slice(0, 256),
          name: cleanStr(p.displayName.text, 140, 'Landmark'),
          category: cleanStr(
            p.primaryTypeDisplayName?.text ||
              (typeof p.primaryType === 'string'
                ? p.primaryType.replace(/_/g, ' ')
                : ''),
            80,
            'Landmark'
          ),
          address: cleanStr(
            p.shortFormattedAddress || p.formattedAddress || '',
            240,
            'Nearby Landmark'
          ),
          distanceMeters: dist,
          rating: Number(clampNum(p.rating, 0, 5, 0).toFixed(1)),
          userRatingCount: Math.round(clampNum(p.userRatingCount, 0, 10000000, 0)),
          googleMapsUri: sanitizeGoogleMapsUri(p.googleMapsUri),
          lat: pLat,
          lng: pLng,
        };
      })
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    return res.json({ landmarks });
  } catch (err) {
    console.error('Nearby landmarks error:', err);
    return res.status(502).json({
      error: 'Unable to reach Google Places API for nearby landmarks.',
    });
  } finally {
    clearTimeout(timer);
  }
});

// Sliding-window rate limit for shared server-side Gemini scans (25 scans/hour per IP).
// Bypassed when the user supplies their own x-gemini-api-key header.
const SHARED_SCAN_WINDOW_MS = 60 * 60 * 1000;
const SHARED_SCAN_MAX_PER_WINDOW = 25;
const sharedScanHits = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function checkSharedScanRateLimit(req) {
  const ip = getClientIp(req);
  const now = Date.now();
  const recent = (sharedScanHits.get(ip) || []).filter(
    (ts) => now - ts < SHARED_SCAN_WINDOW_MS
  );
  if (recent.length >= SHARED_SCAN_MAX_PER_WINDOW) {
    sharedScanHits.set(ip, recent);
    const retryAfterSec = Math.max(
      60,
      Math.ceil((SHARED_SCAN_WINDOW_MS - (now - recent[0])) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  sharedScanHits.set(ip, recent);
  if (sharedScanHits.size > 5000) {
    // Bound memory on long-lived instances
    for (const [k, list] of sharedScanHits.entries()) {
      if (!list.length || now - list[list.length - 1] >= SHARED_SCAN_WINDOW_MS) {
        sharedScanHits.delete(k);
      }
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

app.post('/api/scan-landmark', async (req, res) => {
  try {
    const { imageDataUrl, landmark } = req.body || {};
    if (!landmark || typeof landmark !== 'object') {
      return res.status(400).json({ status: 'error', message: 'Nearby landmark metadata is required.' });
    }

    const placeId = String(landmark.placeId || '').replace(/^places\//, '').trim();
    if (!PLACE_ID_RE.test(placeId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid landmark Place ID.' });
    }

    const name = cleanStr(landmark.name, 140, 'Landmark');
    const category = cleanStr(landmark.category, 80, 'Landmark');
    const address = cleanStr(landmark.address, 240, 'Nearby Location');
    const distanceMeters = Math.round(clampNum(landmark.distanceMeters, 0, 50000, 0));
    const rating = Number(clampNum(landmark.rating, 0, 5, 0).toFixed(1));
    const userRatingCount = Math.round(clampNum(landmark.userRatingCount, 0, 10000000, 0));
    const googleMapsUri = sanitizeGoogleMapsUri(landmark.googleMapsUri);

    const defaults = computeLandmarkRarity(userRatingCount, rating);
    const headerKey =
      typeof req.headers['x-gemini-api-key'] === 'string'
        ? req.headers['x-gemini-api-key'].trim()
        : '';
    const usingSharedKey = !headerKey && Boolean(process.env.GEMINI_API_KEY);
    const apiKey = (headerKey || process.env.GEMINI_API_KEY || '').trim();

    if (apiKey && typeof imageDataUrl === 'string' && imageDataUrl.startsWith('data:image/')) {
      if (usingSharedKey) {
        const limit = checkSharedScanRateLimit(req);
        if (!limit.allowed) {
          res.setHeader('Retry-After', String(limit.retryAfterSec));
          return res.status(429).json({
            status: 'error',
            message:
              'Shared scanner hourly limit reached. Try again shortly or add your own free Gemini key in Settings for unlimited scans.',
          });
        }
      }
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(imageDataUrl);
      if (!match) {
        return res.status(400).json({ status: 'error', message: 'Invalid camera frame payload.' });
      }

      try {
        const aiRes = await runGeminiJson(apiKey, [
          {
            inlineData: {
              mimeType: match[1],
              data: match[2],
            },
          },
          {
            text: `You are CrankIt!, a real-world landmark discovery scanner styled after an open-world street spotter app.
The user's GPS is near this real landmark: "${name}" (category: ${category}).
Look at the live camera photo:
1. Decide if the camera appears to be pointed at a real outdoor landmark, building, sign, bridge, monument, venue, sculpture, park, or scenic view (as opposed to an indoor wall, floor, keyboard, or covered lens). If it clearly does NOT show a landmark/outdoor site/venue, return ONLY JSON:
{"verified": false, "reason": "No landmark framed — step outside or point your camera directly at ${name} and scan again."}
2. If verified, return ONLY JSON with CrankIt! game-layer discovery metadata (do NOT invent addresses or coordinates):
{
  "verified": true,
  "rarityTier": "Common|Uncommon|Rare|Exotic|Legendary|Mythic",
  "discoveryPoints": 2500,
  "eraBuilt": "e.g. 1937 Art Deco or Modern Era",
  "gtaVibeTag": "Fun street-spotter counterpart vibe name (max 4 words)",
  "spotterBrief": "Two punchy, informative sentences about why this spot is iconic in CrankIt! street spotter tone."
}`,
          },
        ]);

        if (aiRes?.verified === false) {
          return res.json({
            status: 'no_landmark',
            message:
              aiRes.reason ||
              `Point your camera directly at ${name} to lock the landmark scan.`,
          });
        }

        const rarityTier = RARITY_TIERS.includes(aiRes?.rarityTier)
          ? aiRes.rarityTier
          : defaults.rarityTier;
        const discoveryPoints = Math.round(
          clampNum(aiRes?.discoveryPoints, 100, 100000, defaults.discoveryPoints)
        );

        return res.json({
          status: 'ok',
          landmark: {
            placeId,
            name,
            category,
            address,
            googleMapsUri,
            distanceMeters,
            rating,
            userRatingCount,
            rarityTier,
            discoveryPoints,
            eraBuilt: cleanStr(aiRes?.eraBuilt, 60, 'Historic & Iconic'),
            gtaVibeTag: cleanStr(aiRes?.gtaVibeTag, 80, 'Leonida Sightseeing'),
            spotterBrief: cleanStr(
              aiRes?.spotterBrief,
              400,
              `${name} locked in person via live CrankIt! camera optics and GPS proximity.`
            ),
            scanMethod: 'camera_gps',
          },
        });
      } catch (err) {
        if (err instanceof Error && err.message === 'INVALID_API_KEY') {
          return res.json({
            status: 'invalid_api_key',
            message: 'Gemini API key was rejected. Check your key in Vision Settings.',
          });
        }
        throw err;
      }
    }

    // GPS Proximity Check-In fallback when no Gemini API key is configured
    return res.json({
      status: 'ok',
      landmark: {
        placeId,
        name,
        category,
        address,
        googleMapsUri,
        distanceMeters,
        rating,
        userRatingCount,
        rarityTier: defaults.rarityTier,
        discoveryPoints: defaults.discoveryPoints,
        eraBuilt: 'Verified GPS Landmark',
        gtaVibeTag: 'Leonida POI',
        spotterBrief: `${name} logged via precise GPS proximity (${distanceMeters}m away). Add a Gemini key in Settings for live camera visual verification and custom lore.`,
        scanMethod: 'gps_checkin',
      },
    });
  } catch (err) {
    console.error('Landmark scan error:', err);
    return res.status(500).json({
      status: 'error',
      message: err instanceof Error ? err.message : 'Landmark scan failed. Please retry.',
    });
  }
});

app.post('/api/scan', async (req, res) => {
  try {
    const { targetId, quickQuery, imageDataUrl, scanSource } = req.body || {};

    if (typeof targetId === 'string' && targetId.trim()) {
      const found = VEHICLE_CATALOG.find((v) => v.id === targetId.trim());
      if (!found) {
        return res.status(404).json({ status: 'error', message: 'Target not found in catalog.' });
      }
      return res.json({
        status: 'ok',
        vehicle: normalizeVehicle(found, scanSource || 'street_range'),
      });
    }

    const headerKey =
      typeof req.headers['x-gemini-api-key'] === 'string'
        ? req.headers['x-gemini-api-key'].trim()
        : '';
    const usingSharedKey = !headerKey && Boolean(process.env.GEMINI_API_KEY);
    const apiKey = (headerKey || process.env.GEMINI_API_KEY || '').trim();

    if (typeof quickQuery === 'string' && quickQuery.trim()) {
      const q = quickQuery.trim().toLowerCase();
      const localMatch = VEHICLE_CATALOG.find(
        (v) =>
          `${v.year} ${v.make} ${v.model} ${v.trim} ${v.gtaCounterpart}`
            .toLowerCase()
            .includes(q) ||
          `${v.make} ${v.model}`.toLowerCase().includes(q)
      );

      if (localMatch && !apiKey) {
        return res.json({
          status: 'ok',
          vehicle: normalizeVehicle(localMatch, 'quick_lookup'),
        });
      }

      if (apiKey) {
        if (usingSharedKey) {
          const limit = checkSharedScanRateLimit(req);
          if (!limit.allowed) {
            res.setHeader('Retry-After', String(limit.retryAfterSec));
            return res.status(429).json({
              status: 'error',
              message:
                'Shared scanner hourly limit reached. Try again shortly or add your own free Gemini key in Settings for unlimited lookups.',
            });
          }
        }
        try {
          const aiRes = await callGeminiAppraisal({ apiKey, quickQuery: quickQuery.trim() });
          if (aiRes?.detected === false) {
            if (localMatch) {
              return res.json({
                status: 'ok',
                vehicle: normalizeVehicle(localMatch, 'quick_lookup'),
              });
            }
            return res.json({
              status: 'no_vehicle',
              message: aiRes.reason || 'Could not match that vehicle query.',
            });
          }
          return res.json({
            status: 'ok',
            vehicle: normalizeVehicle(aiRes, 'quick_lookup'),
          });
        } catch (err) {
          if (localMatch) {
            return res.json({
              status: 'ok',
              vehicle: normalizeVehicle(localMatch, 'quick_lookup'),
            });
          }
          if (err instanceof Error && err.message === 'INVALID_API_KEY') {
            return res.json({
              status: 'invalid_api_key',
              message: 'Your Gemini API key was rejected. Check or update it in Vision Settings.',
            });
          }
          throw err;
        }
      }

      return res.json({
        status: 'no_vehicle',
        message:
          'No exact match in the offline catalog. Add a free Gemini API key in Vision Settings to appraise any vehicle worldwide.',
      });
    }

    if (typeof imageDataUrl === 'string' && imageDataUrl.startsWith('data:image/')) {
      if (scanSource === 'upload_ai') {
        return res.status(400).json({
          status: 'error',
          message: 'Photo uploads are disabled. Scan vehicles live through your camera.',
        });
      }
      if (!apiKey) {
        return res.json({
          status: 'needs_api_key',
          message:
            'Connect a free Gemini API key in Vision Settings to identify real cars live through your camera, or use Quick Lookup / Street Range.',
        });
      }
      if (usingSharedKey) {
        const limit = checkSharedScanRateLimit(req);
        if (!limit.allowed) {
          res.setHeader('Retry-After', String(limit.retryAfterSec));
          return res.status(429).json({
            status: 'error',
            message:
              'Shared scanner hourly limit reached. Try again shortly or add your own free Gemini key in Settings for unlimited scans.',
          });
        }
      }

      try {
        const aiRes = await callGeminiAppraisal({ apiKey, imageDataUrl });
        if (!aiRes || aiRes.detected === false) {
          return res.json({
            status: 'no_vehicle',
            message:
              aiRes?.reason ||
              'No target lock — center the full vehicle inside the reticle and scan again.',
          });
        }
        return res.json({
          status: 'ok',
          vehicle: normalizeVehicle(aiRes, 'camera_ai'),
        });
      } catch (err) {
        if (err instanceof Error && err.message === 'INVALID_API_KEY') {
          return res.json({
            status: 'invalid_api_key',
            message: 'Gemini API key was rejected. Double-check your key in Vision Settings.',
          });
        }
        throw err;
      }
    }

    return res.status(400).json({
      status: 'error',
      message: 'Provide a camera frame, Street Range target, or vehicle lookup query.',
    });
  } catch (err) {
    console.error('Scan error:', err);
    return res.status(500).json({
      status: 'error',
      message: err instanceof Error ? err.message : 'Scanner telemetry failed. Please retry.',
    });
  }
});

const distDir = path.join(__dirname, 'dist');
app.get('/.well-known/assetlinks.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(path.join(distDir, '.well-known', 'assetlinks.json'));
});
app.get('/downloads/CrankIt-v1.0.0.apk', (_req, res) => {
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', 'attachment; filename="CrankIt-v1.0.0.apk"');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(path.join(distDir, 'downloads', 'CrankIt-v1.0.0.apk'));
});
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(port, host, () => {
  console.log(`CrankIt! Scanner listening on http://localhost:${port}`);
});
