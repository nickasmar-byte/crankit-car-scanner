export type RarityTier =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Exotic'
  | 'Legendary'
  | 'Mythic';

export type ScanSource =
  | 'camera_ai'
  | 'upload_ai'
  | 'street_range'
  | 'quick_lookup';

export interface VehicleTelemetry {
  make: string;
  model: string;
  year: number;
  trim: string;
  bodyType: string;
  era: string;
  estimatedValueLow: number;
  estimatedValueHigh: number;
  estimatedMarketValue: number;
  gtaSellValue: number;
  registrationCost: number;
  rarityTier: RarityTier;
  gtaCounterpart: string;
  access: string;
  security: string;
  tracker: string;
  modSpecialist: string;
  speedBar: number;
  accelBar: number;
  handlingBar: number;
  brakingBar: number;
  horsepower: number;
  zeroToSixty: string;
  topSpeedMph: number;
  drivetrain: string;
  engine: string;
  seats: number;
  conditionPct: number;
  streetNotes: string;
  scanSource: ScanSource;
  thumbnailDataUrl?: string;
  scanLocationName?: string;
  scanLat?: number;
  scanLng?: number;
}

export interface ScanGeoTag {
  scanLocationName: string;
  scanLat?: number;
  scanLng?: number;
}

export interface CatalogEntry extends VehicleTelemetry {
  id: string;
  demoImage?: string;
  demoLocation?: string;
}

export interface SavedVehicle extends VehicleTelemetry {
  id: string;
  ownerId: string;
  favorite: boolean;
  createdAt: Date | null;
}

export interface NearbyLandmark {
  placeId: string;
  name: string;
  category: string;
  address: string;
  distanceMeters: number;
  rating: number;
  userRatingCount: number;
  googleMapsUri?: string;
  lat: number;
  lng: number;
}

export interface LandmarkTelemetry {
  placeId: string;
  name: string;
  category: string;
  address: string;
  googleMapsUri?: string;
  distanceMeters: number;
  rating: number;
  userRatingCount: number;
  rarityTier: RarityTier;
  discoveryPoints: number;
  eraBuilt: string;
  gtaVibeTag: string;
  spotterBrief: string;
  scanMethod: 'camera_gps' | 'gps_checkin';
  thumbnailDataUrl?: string;
}

export interface SavedLandmark extends LandmarkTelemetry {
  id: string;
  ownerId: string;
  favorite: boolean;
  createdAt: Date | null;
}

export interface AuthPopupFallback {
  reason: string;
  standaloneUrl: string;
}

export interface PublicVehicleSummary {
  id: string;
  make: string;
  model: string;
  year: number;
  trim: string;
  rarityTier: RarityTier;
  estimatedMarketValue: number;
  horsepower: number;
  zeroToSixty: string;
  gtaCounterpart: string;
  scanLocationName?: string;
  thumbnailDataUrl?: string;
  createdAtIso: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  friendCode: string;
  isPublic: boolean;
  vehicleCount: number;
  landmarkCount: number;
  totalGarageValue: number;
  trophiesUnlocked: number;
  masteredBrands: string[];
  recentVehicles: PublicVehicleSummary[];
  updatedAt: Date | null;
}

export interface FriendEntry {
  friendUid: string;
  friendCode: string;
  addedAt: Date | null;
}
