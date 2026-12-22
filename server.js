import express from 'express';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleAuth } from 'google-auth-library';

let studioCompositorPromise = null;
function loadStudioCompositor() {
  if (!studioCompositorPromise) {
    studioCompositorPromise = import('./studioCompositor.js');
  }
  return studioCompositorPromise;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

try {
  process.loadEnvFile?.(path.join(__dirname, '.env'));
} catch (err) {
  if (err?.code !== 'ENOENT') throw err;
}

const app = express();
app.use(compression({ threshold: 1024 }));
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

async function callGeminiAppraisal({ req, headerKey, imageDataUrl, quickQuery }) {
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

  return runVisionJson({ req, headerKey, parts });
}

const vertexAuth = new GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/cloud-platform'],
});

function getVertexConfig() {
  const project = (
    process.env.VERTEX_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    ''
  ).trim();
  if (!project) return null;
  const location = (process.env.VERTEX_LOCATION || 'global').trim() || 'global';
  return { project, location };
}

function isSharedVisionConfigured() {
  return Boolean(getVertexConfig() || (process.env.GEMINI_API_KEY || '').trim());
}

function parseGeminiJsonPayload(payload) {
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
}

async function runVertexJson(parts) {
  const cfg = getVertexConfig();
  if (!cfg) {
    throw new Error('Vertex AI is not configured on this server.');
  }

  const client = await vertexAuth.getClient();
  const tokenResp = await client.getAccessToken();
  const accessToken = typeof tokenResp === 'string' ? tokenResp : tokenResp?.token;
  if (!accessToken) {
    throw new Error('Unable to acquire Google Cloud access token for Vertex AI.');
  }

  const host =
    cfg.location === 'global'
      ? 'aiplatform.googleapis.com'
      : `${cfg.location}-aiplatform.googleapis.com`;

  const vertexModels = [
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-3.1-flash-lite',
    'gemini-3.8-flash',
    'gemini-3-flash-preview',
  ];

  let lastError = null;
  for (const modelName of vertexModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const url = `https://${host}/v1/projects/${encodeURIComponent(
        cfg.project
      )}/locations/${encodeURIComponent(
        cfg.location
      )}/publishers/google/models/${encodeURIComponent(modelName)}:generateContent`;

      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        let parsedMsg = errText;
        try {
          const errJson = JSON.parse(errText);
          parsedMsg = errJson?.error?.message || errText;
        } catch {
          // keep raw errText
        }
        const err = new Error(
          `Vertex Vision (${modelName}, ${resp.status}): ${parsedMsg.slice(0, 180)}`
        );
        err.status = resp.status;
        lastError = err;
        if (resp.status === 404 || resp.status === 429 || resp.status === 503) {
          continue;
        }
        throw err;
      }

      const payload = await resp.json();
      return parseGeminiJsonPayload(payload);
    } catch (err) {
      lastError = err;
      const status = typeof err === 'object' && err !== null ? err.status : undefined;
      if (status === 404 || status === 429 || status === 503) {
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error('No compatible Vertex AI Gemini Vision model responded.');
}

async function runVisionJson({ req, headerKey, parts }) {
  const hasVertex = Boolean(getVertexConfig());
  const serverApiKey = (process.env.GEMINI_API_KEY || '').trim();

  // If the user explicitly provided their own AI Studio API key, try it first;
  // if that key returns 402 (depleted prepayment credits) and Vertex AI is enabled,
  // seamlessly fall back to Vertex AI so scans never break on stale cached keys.
  if (headerKey) {
    try {
      return await runGeminiJson(headerKey, parts);
    } catch (err) {
      const status = typeof err === 'object' && err !== null ? err.status : undefined;
      if ((status === 402 || status === 429) && hasVertex) {
        const limit = checkSharedScanRateLimit(req);
        if (!limit.allowed) {
          const rlErr = new Error(
            'Shared scanner hourly limit reached. Try again shortly.'
          );
          rlErr.status = 429;
          rlErr.retryAfterSec = limit.retryAfterSec;
          throw rlErr;
        }
        return runVertexJson(parts);
      }
      throw err;
    }
  }

  if (hasVertex) {
    const limit = checkSharedScanRateLimit(req);
    if (!limit.allowed) {
      const rlErr = new Error(
        'Shared scanner hourly limit reached. Try again shortly or add your own Gemini key in Settings.'
      );
      rlErr.status = 429;
      rlErr.retryAfterSec = limit.retryAfterSec;
      throw rlErr;
    }
    return runVertexJson(parts);
  }

  if (serverApiKey) {
    const limit = checkSharedScanRateLimit(req);
    if (!limit.allowed) {
      const rlErr = new Error(
        'Shared scanner hourly limit reached. Try again shortly or add your own Gemini key in Settings.'
      );
      rlErr.status = 429;
      rlErr.retryAfterSec = limit.retryAfterSec;
      throw rlErr;
    }
    return runGeminiJson(serverApiKey, parts);
  }

  const err = new Error('NEEDS_API_KEY');
  throw err;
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
      return parseGeminiJsonPayload(payload);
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
    aiVisionConfigured: isSharedVisionConfigured(),
    landmarkRadarConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY),
  });
});

app.get('/api/catalog', (_req, res) => {
  res.json({ vehicles: VEHICLE_CATALOG });
});

const WIKIMEDIA_UA = 'CrankIt-CarScanner/1.0 (https://crankit.cloud.run)';
const ALLOWED_STOCK_IMAGE_HOSTS = new Set([
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
]);
const STOCK_CACHE_MAX = 350;
const STOCK_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const STOCK_FALLBACK_TTL_MS = 2 * 60 * 60 * 1000;
const stockPhotoCache = new Map();
const stockPhotoInflight = new Map();

const BAD_PHOTO_NAME_RE =
  /interior|engine|wheel|rim|badge|emblem|logo|rear|back|dash|seat|cockpit|detail|wreck|crash|police|taxi|burned|diagram|blueprint|flag|symbol|wordmark|icon|map|chart|patent|sketch|key|fob|trunk|boot|door|mirror|headlight|taillight|\.svg/i;
const SPECIAL_VARIANT_RE = /\b(6x6|limo|limousine|hearse|race|racing|rally|concept|nascar|dtm|gt3\s*cup|gt4|f1|ambulance|fire\s*truck)\b/i;
const TRIM_STRIP_RE =
  /\b(competition|redeye|widebody|pur\s*sport|rubicon\s*392|rubicon|dark\s*horse|nismo|type\s*r|srt\s*hellcat|hellcat|track\s*pack|final\s*edition|cyberbeast|xdrive|biturbo|assetto\s*fiorano|performance|limited|touring|platinum|denali|high\s*country|king\s*ranch|lariat|xlt|xse|xle|se|le|lx|ex|ltz|lt|ls|ss|gt|rs|st|sv|sr|sl|awd|4wd|4x4|fwd|rwd|hybrid|phev|ev)\b/gi;

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildStudioFallbackSvg(make, model, year, bodyType) {
  const bt = (bodyType || '').toLowerCase();
  const isTruck = /truck|pickup|off-road|cybertruck/.test(bt);
  const isSuv = /suv|crossover|van|wagon/.test(bt);
  const isSuper = /super|hyper|coupe|sport|muscle|classic/.test(bt);

  let carPath =
    'M58 182 L68 152 Q78 138 112 132 L162 112 Q198 100 258 102 L318 112 Q358 122 396 140 L432 148 Q446 152 446 172 L446 184 L416 184 A30 30 0 0 0 356 184 L154 184 A30 30 0 0 0 94 184 Z';
  let glassPath =
    'M138 132 L176 116 Q210 107 254 108 L302 116 L328 134 Z';

  if (isTruck) {
    carPath =
      'M52 182 L54 134 L196 134 L214 102 L322 102 L354 132 L434 140 Q448 144 448 172 L448 184 L418 184 A32 32 0 0 0 354 184 L156 184 A32 32 0 0 0 92 184 Z';
    glassPath = 'M222 108 L314 108 L340 132 L212 132 Z';
  } else if (isSuv) {
    carPath =
      'M58 182 L64 142 L94 104 L306 102 L354 132 L432 142 Q446 148 446 172 L446 184 L416 184 A31 31 0 0 0 354 184 L156 184 A31 31 0 0 0 94 184 Z';
    glassPath = 'M106 110 L298 109 L338 133 L94 133 Z';
  } else if (isSuper) {
    carPath =
      'M54 184 L74 156 Q96 144 142 138 L196 114 Q236 104 288 112 L348 132 L428 148 Q448 154 446 176 L444 184 L414 184 A29 29 0 0 0 356 184 L154 184 A29 29 0 0 0 96 184 Z';
    glassPath = 'M162 136 L204 118 Q242 110 282 116 L326 134 Z';
  }

  const label = escapeXml(`${year ? `${year} ` : ''}${make} ${model}`.trim().slice(0, 36));
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 310" width="500" height="310">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#141122"/>
      <stop offset="55%" stop-color="#19132b"/>
      <stop offset="100%" stop-color="#101828"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="62%" r="48%">
      <stop offset="0%" stop-color="#ff2a85" stop-opacity="0.28"/>
      <stop offset="60%" stop-color="#00e5ff" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="body" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#2ee8ff" stop-opacity="0.88"/>
      <stop offset="52%" stop-color="#ff4ea3" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#ff9948" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="500" height="310" fill="url(#bg)"/>
  <ellipse cx="250" cy="204" rx="215" ry="72" fill="url(#glow)"/>
  <ellipse cx="250" cy="212" rx="188" ry="11" fill="#06070d" opacity="0.72"/>
  <path d="${carPath}" fill="#1b1a2e" stroke="url(#body)" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="${glassPath}" fill="#0d1324" stroke="rgba(255,255,255,0.22)" stroke-width="1.6"/>
  <circle cx="124" cy="184" r="24" fill="#0d0e17" stroke="url(#body)" stroke-width="3"/>
  <circle cx="124" cy="184" r="10" fill="rgba(255,255,255,0.22)"/>
  <circle cx="386" cy="184" r="24" fill="#0d0e17" stroke="url(#body)" stroke-width="3"/>
  <circle cx="386" cy="184" r="10" fill="rgba(255,255,255,0.22)"/>
  <text x="250" y="266" text-anchor="middle" fill="#e8ecff" font-family="system-ui,-apple-system,sans-serif" font-size="16" font-weight="700" letter-spacing="0.4" opacity="0.9">${label}</text>
  <text x="250" y="286" text-anchor="middle" fill="#8fa2c9" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="600" letter-spacing="1.6">CRANKIT! STUDIO</text>
</svg>`;
  return {
    buffer: Buffer.from(svg, 'utf8'),
    contentType: 'image/svg+xml; charset=utf-8',
    isFallback: true,
  };
}

function isAllowedWikimediaUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_STOCK_IMAGE_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

function tokenizeVehicleName(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

function unwantedSpecialVariant(candidateTitle, requestedFull) {
  const match = SPECIAL_VARIANT_RE.exec(candidateTitle);
  if (!match) return false;
  return !new RegExp(`\\b${match[1].replace(/\s+/g, '\\s*')}\\b`, 'i').test(requestedFull);
}

async function resolveWikimediaStockUrl(make, model, year) {
  const fullRequested = `${year ? `${year} ` : ''}${make} ${model}`.trim();
  const makeTokens = tokenizeVehicleName(make);
  const modelTokens = tokenizeVehicleName(model);
  const requiredTokens = [...new Set([...makeTokens, ...modelTokens])];

  // Tier 1: Wikimedia Commons exterior front-angle photo matching year + make + model
  try {
    const commonsQuery = year
      ? `${year} ${make} ${model} front`
      : `${make} ${model} front`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
        commonsQuery
      )}&gsrlimit=8&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=500&format=json&origin=*`;
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': WIKIMEDIA_UA },
      });
      if (resp.ok) {
        const data = await resp.json();
        const pages = Object.values(data?.query?.pages || {}).sort(
          (a, b) => (a.index || 0) - (b.index || 0)
        );
        let bestUrl = null;
        let bestScore = -1;

        for (const p of pages) {
          const info = p?.imageinfo?.[0];
          const thumbUrl = info?.thumburl;
          const title = String(p?.title || '');
          if (!thumbUrl || !isAllowedWikimediaUrl(thumbUrl)) continue;
          if (
            info.mime !== 'image/jpeg' &&
            info.mime !== 'image/png' &&
            info.mime !== 'image/webp'
          ) {
            continue;
          }
          if (!info.width || !info.height || info.width < 400 || info.height < 220) continue;
          const ratio = info.width / info.height;
          if (ratio < 1.1 || ratio > 2.4) continue;
          if (BAD_PHOTO_NAME_RE.test(title)) continue;
          if (unwantedSpecialVariant(title, fullRequested)) continue;

          const lowerTitle = title.toLowerCase();
          const hasMake = makeTokens.some((t) => lowerTitle.includes(t));
          const hasModel = modelTokens.some((t) => lowerTitle.includes(t));
          if (!hasMake && !hasModel) continue;
          if (modelTokens.length > 0 && !hasModel) continue;

          let score = 0;
          if (hasMake) score += 3;
          if (hasModel) score += 4;
          if (year && lowerTitle.includes(String(year))) score += 4;
          if (/\bfront\b/i.test(title)) score += 3;
          if (ratio >= 1.25 && ratio <= 1.9) score += 2;
          if (score > bestScore) {
            bestScore = score;
            bestUrl = thumbUrl;
          }
        }

        if (bestUrl && bestScore >= 7) {
          return bestUrl;
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fall through to Wikipedia lookup
  }

  // Tier 2: Wikipedia article pageimage cascade
  const baseModel = model.replace(TRIM_STRIP_RE, ' ').replace(/\s+/g, ' ').trim();
  const wikiQueries = [`${make} ${model}`];
  if (baseModel && baseModel.toLowerCase() !== model.toLowerCase()) {
    wikiQueries.push(`${make} ${baseModel}`);
  }
  if (year && year < 2005) {
    wikiQueries.unshift(`${year} ${make} ${model}`);
  }

  for (const q of wikiQueries) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        q
      )}&gsrlimit=5&prop=pageimages&piprop=thumbnail|name&pithumbsize=500&format=json&origin=*`;
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': WIKIMEDIA_UA },
      });
      if (!resp.ok) continue;
      const data = await resp.json();
      const pages = Object.values(data?.query?.pages || {}).sort(
        (a, b) => (a.index || 0) - (b.index || 0)
      );

      let bestUrl = null;
      let bestScore = -1;

      for (const p of pages) {
        const thumb = p?.thumbnail;
        const src = thumb?.source;
        const imgName = String(p?.pageimage || '');
        const pageTitle = String(p?.title || '');
        if (!src || !isAllowedWikimediaUrl(src)) continue;
        if (BAD_PHOTO_NAME_RE.test(imgName)) continue;
        if (unwantedSpecialVariant(pageTitle, fullRequested)) continue;
        if (unwantedSpecialVariant(imgName, fullRequested)) continue;
        if (thumb.width && thumb.height && thumb.width < thumb.height) continue;

        const lowerTitle = pageTitle.toLowerCase();
        const lowerImg = imgName.toLowerCase();
        const titleMatches = requiredTokens.filter((t) => lowerTitle.includes(t)).length;
        const hasAny =
          titleMatches > 0 || requiredTokens.some((t) => lowerImg.includes(t));
        if (!hasAny) continue;

        let score = titleMatches * 4 - (p.index || 0);
        if (year && (lowerTitle.includes(String(year)) || lowerImg.includes(String(year)))) {
          score += 3;
        }
        if (score > bestScore) {
          bestScore = score;
          bestUrl = src;
        }
      }

      if (bestUrl) return bestUrl;
    } catch {
      // Try next query
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

async function fetchStockPhotoPayload(make, model, year, bodyType, gcsKey) {
  const {
    compositeCarOntoStudio,
    readStudioCacheFromGcs,
    writeStudioCacheToGcs,
  } = await loadStudioCompositor();

  const gcsCached = await readStudioCacheFromGcs(gcsKey);
  if (gcsCached) {
    return gcsCached;
  }

  const imageUrl = await resolveWikimediaStockUrl(make, model, year);
  if (imageUrl && isAllowedWikimediaUrl(imageUrl)) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const resp = await fetch(imageUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': WIKIMEDIA_UA },
      });
      if (resp.ok) {
        const ct = resp.headers.get('content-type') || 'image/jpeg';
        if (/^image\/(jpeg|png|webp)/i.test(ct)) {
          const ab = await resp.arrayBuffer();
          if (ab.byteLength > 1000 && ab.byteLength <= 1_500_000) {
            const rawBuf = Buffer.from(ab);
            try {
              const studioBuf = await compositeCarOntoStudio(rawBuf);
              if (studioBuf && studioBuf.length > 1000) {
                writeStudioCacheToGcs(gcsKey, studioBuf);
                return {
                  buffer: studioBuf,
                  contentType: 'image/jpeg',
                  isFallback: false,
                };
              }
            } catch (compErr) {
              console.warn(
                'Studio compositing fallback to raw stock photo:',
                compErr instanceof Error ? compErr.message : compErr
              );
            }
            return {
              buffer: rawBuf,
              contentType: ct.split(';')[0].trim(),
              isFallback: false,
            };
          }
        }
      }
    } catch {
      // Fall back to studio SVG
    } finally {
      clearTimeout(timer);
    }
  }

  return buildStudioFallbackSvg(make, model, year, bodyType);
}

app.get('/api/stock-photo', async (req, res) => {
  const make = cleanStr(req.query?.make, 50, '');
  const model = cleanStr(req.query?.model, 70, '');
  const bodyType = cleanStr(req.query?.bodyType, 40, '');
  const rawYear = Number(req.query?.year);
  const year =
    Number.isFinite(rawYear) && rawYear >= 1900 && rawYear <= 2030
      ? Math.round(rawYear)
      : 0;

  if (!make && !model) {
    return res.status(400).json({ error: 'Vehicle make or model is required.' });
  }

  const gcsKey = `${year}|${make.toLowerCase()}|${model.toLowerCase()}`;
  const cacheKey = `${gcsKey}|${bodyType.toLowerCase()}`;
  const now = Date.now();
  const cached = stockPhotoCache.get(cacheKey);
  if (cached && now - cached.cachedAt < cached.ttlMs) {
    // Refresh LRU order
    stockPhotoCache.delete(cacheKey);
    stockPhotoCache.set(cacheKey, cached);
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    return res.send(cached.buffer);
  }

  try {
    let inflight = stockPhotoInflight.get(gcsKey);
    if (!inflight) {
      inflight = fetchStockPhotoPayload(make, model, year, bodyType, gcsKey).finally(() => {
        stockPhotoInflight.delete(gcsKey);
      });
      stockPhotoInflight.set(gcsKey, inflight);
    }

    const result = await inflight;
    if (stockPhotoCache.size >= STOCK_CACHE_MAX) {
      const oldestKey = stockPhotoCache.keys().next().value;
      if (oldestKey !== undefined) stockPhotoCache.delete(oldestKey);
    }
    stockPhotoCache.set(cacheKey, {
      ...result,
      cachedAt: Date.now(),
      ttlMs: result.isFallback ? STOCK_FALLBACK_TTL_MS : STOCK_CACHE_TTL_MS,
    });

    res.setHeader('Content-Type', result.contentType);
    res.setHeader(
      'Cache-Control',
      result.isFallback
        ? 'public, max-age=3600'
        : 'public, max-age=86400, stale-while-revalidate=604800'
    );
    return res.send(result.buffer);
  } catch (err) {
    console.error('Stock photo error:', err);
    const fallback = buildStudioFallbackSvg(make, model, year, bodyType);
    res.setHeader('Content-Type', fallback.contentType);
    res.setHeader('Cache-Control', 'public, max-age=600');
    return res.send(fallback.buffer);
  }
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
    const visionAvailable = Boolean(headerKey || isSharedVisionConfigured());

    if (visionAvailable && typeof imageDataUrl === 'string' && imageDataUrl.startsWith('data:image/')) {
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(imageDataUrl);
      if (!match) {
        return res.status(400).json({ status: 'error', message: 'Invalid camera frame payload.' });
      }

      try {
        const aiRes = await runVisionJson({
          req,
          headerKey,
          parts: [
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
          ],
        });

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
        if (err && typeof err === 'object' && err.status === 429 && err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
          return res.status(429).json({
            status: 'error',
            message: err.message,
          });
        }
        throw err;
      }
    }

    // GPS Proximity Check-In fallback when no Vision backend is configured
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
    const visionAvailable = Boolean(headerKey || isSharedVisionConfigured());

    if (typeof quickQuery === 'string' && quickQuery.trim()) {
      const q = quickQuery.trim().toLowerCase();
      const localMatch = VEHICLE_CATALOG.find(
        (v) =>
          `${v.year} ${v.make} ${v.model} ${v.trim} ${v.gtaCounterpart}`
            .toLowerCase()
            .includes(q) ||
          `${v.make} ${v.model}`.toLowerCase().includes(q)
      );

      if (localMatch && !visionAvailable) {
        return res.json({
          status: 'ok',
          vehicle: normalizeVehicle(localMatch, 'quick_lookup'),
        });
      }

      if (visionAvailable) {
        try {
          const aiRes = await callGeminiAppraisal({
            req,
            headerKey,
            quickQuery: quickQuery.trim(),
          });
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
          if (err && typeof err === 'object' && err.status === 429 && err.retryAfterSec) {
            res.setHeader('Retry-After', String(err.retryAfterSec));
            return res.status(429).json({
              status: 'error',
              message: err.message,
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
      if (!visionAvailable) {
        return res.json({
          status: 'needs_api_key',
          message:
            'Connect a free Gemini API key in Vision Settings to identify real cars live through your camera, or use Quick Lookup / Street Range.',
        });
      }

      try {
        const aiRes = await callGeminiAppraisal({ req, headerKey, imageDataUrl });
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
        if (err && typeof err === 'object' && err.status === 429 && err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
          return res.status(429).json({
            status: 'error',
            message: err.message,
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
app.get('/sw.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(distDir, 'sw.js'));
});
app.use(
  '/assets',
  express.static(path.join(distDir, 'assets'), {
    maxAge: '365d',
    immutable: true,
  })
);
app.use(
  express.static(distDir, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (
        filePath.includes(`${path.sep}icons${path.sep}`) ||
        filePath.includes(`${path.sep}demo-cars${path.sep}`)
      ) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  })
);
app.get('*', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(port, host, () => {
  console.log(`CrankIt! Scanner listening on http://localhost:${port}`);
});
