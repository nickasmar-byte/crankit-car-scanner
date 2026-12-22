import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  ExternalLink,
  ScanLine,
  Search,
  Trophy,
  Warehouse,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  normalizeLocalhostGuard,
  OperationType,
  signInWithGooglePopup,
  signOutUser,
} from './firebase';
import type {
  AuthPopupFallback,
  CatalogEntry,
  FriendEntry,
  LandmarkTelemetry,
  NearbyLandmark,
  SavedLandmark,
  SavedVehicle,
  ScanGeoTag,
  UserProfile,
  VehicleTelemetry,
} from './types';
import {
  computeBrandProgressForMake,
  type BrandAchievementProgress,
} from './data/usBrandModels';
import {
  findNewlyUnlockedRetroAchievement,
  type RetroAchievementProgress,
} from './data/retroAchievements';
import {
  findNewlyUnlockedMilestones,
  milestoneToToast,
  type AchievementToastPayload,
} from './data/milestoneAchievements';
import {
  buildProfileGarageSnapshot,
  FRIEND_CODE_RE,
  generateFriendCode,
  normalizeFriendCodeInput,
  parseUserProfileDoc,
} from './utils/social';
import { ScannerHud } from './components/ScannerHud';
import { AchievementUnlockOverlay } from './components/AchievementUnlockOverlay';
import {
  playLockChime,
  playRadarPing,
  triggerHaptic,
} from './sound';

const GarageView = React.lazy(() =>
  import('./components/GarageView').then((m) => ({ default: m.GarageView }))
);
const QuickLookupModal = React.lazy(() =>
  import('./components/QuickLookupModal').then((m) => ({
    default: m.QuickLookupModal,
  }))
);
const RetroChecklistModal = React.lazy(() =>
  import('./components/RetroChecklistModal').then((m) => ({
    default: m.RetroChecklistModal,
  }))
);
const VisionSettingsModal = React.lazy(() =>
  import('./components/VisionSettingsModal').then((m) => ({
    default: m.VisionSettingsModal,
  }))
);
const BrandChecklistModal = React.lazy(() =>
  import('./components/BrandChecklistModal').then((m) => ({
    default: m.BrandChecklistModal,
  }))
);
const PublicGarageModal = React.lazy(() =>
  import('./components/PublicGarageModal').then((m) => ({
    default: m.PublicGarageModal,
  }))
);

type ActiveTab = 'scanner' | 'garage';

const GEMINI_KEY_STORAGE = 'crankit_user_gemini_key';
const LEGACY_GEMINI_KEY_STORAGE = 'waink_user_gemini_key';
const RADAR_PREF_STORAGE = 'crankit_radar_enabled';
const LEGACY_RADAR_PREF_STORAGE = 'waink_radar_enabled';
const PUSH_PREF_STORAGE = 'crankit_push_enabled';
const LEGACY_PUSH_PREF_STORAGE = 'waink_push_enabled';
const GEOTAG_PREF_STORAGE = 'crankit_geotag_enabled';
const MOVE_THRESHOLD_METERS = 120;

function readStorageWithLegacy(primaryKey: string, legacyKey: string): string {
  try {
    const val = window.localStorage.getItem(primaryKey);
    if (val !== null) return val;
    const legacy = window.localStorage.getItem(legacyKey);
    if (legacy !== null) {
      window.localStorage.setItem(primaryKey, legacy);
      return legacy;
    }
    return '';
  } catch {
    return '';
  }
}

function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function readNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('scanner');
  const [user, setUser] = useState<User | null>(null);
  const [authFallback, setAuthFallback] = useState<AuthPopupFallback | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [serverVisionReady, setServerVisionReady] = useState<boolean>(false);
  const [geminiKey, setGeminiKey] = useState<string>(() =>
    readStorageWithLegacy(GEMINI_KEY_STORAGE, LEGACY_GEMINI_KEY_STORAGE)
  );

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [tapToScan, setTapToScan] = useState<boolean>(false);

  // Opt-in Geo-Tagging for vehicle scans (default OFF)
  const [geoTagEnabled, setGeoTagEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(GEOTAG_PREF_STORAGE) === '1';
    } catch {
      return false;
    }
  });
  const [geoTagStatusText, setGeoTagStatusText] = useState<string>(
    'Geo-tagging enabled — your scan spot will appear on the stats page'
  );

  // Opt-in Precise Location Landmark Radar state
  const [radarEnabled, setRadarEnabled] = useState<boolean>(
    () => readStorageWithLegacy(RADAR_PREF_STORAGE, LEGACY_RADAR_PREF_STORAGE) === '1'
  );
  const [pushEnabled, setPushEnabled] = useState<boolean>(
    () => readStorageWithLegacy(PUSH_PREF_STORAGE, LEGACY_PUSH_PREF_STORAGE) === '1'
  );
  const [notifPerm, setNotifPerm] = useState<
    NotificationPermission | 'unsupported'
  >(readNotificationPermission);

  const [nearbyLandmarks, setNearbyLandmarks] = useState<NearbyLandmark[]>([]);
  const [activeAlertLandmark, setActiveAlertLandmark] =
    useState<NearbyLandmark | null>(null);
  const [lockedLandmark, setLockedLandmark] = useState<NearbyLandmark | null>(null);
  const [radarError, setRadarError] = useState<string | null>(null);
  const [radarStatusText, setRadarStatusText] = useState<string>(
    'Waiting for GPS lock...'
  );

  const lastQueryCoordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastCoordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const haltedErrorRef = useRef<boolean>(false);
  const inFlightRadarRef = useRef<boolean>(false);
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  const [activeScan, setActiveScan] = useState<VehicleTelemetry | null>(null);
  const [activeLandmarkScan, setActiveLandmarkScan] =
    useState<LandmarkTelemetry | null>(null);
  const [savedThisScan, setSavedThisScan] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Unified Xbox 360-style Achievement Unlock Queue & Inspection Modals
  const [achievementQueue, setAchievementQueue] = useState<
    AchievementToastPayload[]
  >([]);
  const [inspectingAchievement, setInspectingAchievement] =
    useState<BrandAchievementProgress | null>(null);
  const [inspectingRetro, setInspectingRetro] =
    useState<RetroAchievementProgress | null>(null);

  const enqueueAchievements = useCallback((items: AchievementToastPayload[]) => {
    if (!items.length) return;
    setAchievementQueue((prev) => [...prev, ...items]);
  }, []);

  const shiftAchievementQueue = useCallback(() => {
    setAchievementQueue((prev) => prev.slice(1));
  }, []);

  const [garageVehicles, setGarageVehicles] = useState<SavedVehicle[]>([]);
  const [garageLandmarks, setGarageLandmarks] = useState<SavedLandmark[]>([]);
  const [garageLoading, setGarageLoading] = useState<boolean>(false);

  // Public Profile, Unique Friend Code & Friends Tracker state
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [friendEntries, setFriendEntries] = useState<FriendEntry[]>([]);
  const [friendProfiles, setFriendProfiles] = useState<UserProfile[]>([]);
  const [sharedGarageOpen, setSharedGarageOpen] = useState<boolean>(false);
  const [sharedGarageLoading, setSharedGarageLoading] = useState<boolean>(false);
  const [sharedGarageError, setSharedGarageError] = useState<string | null>(null);
  const [sharedGarageProfile, setSharedGarageProfile] = useState<UserProfile | null>(
    null
  );
  const [addingSharedFriend, setAddingSharedFriend] = useState<boolean>(false);
  const lastProfileSyncSigRef = useRef<string>('');

  const [lookupOpen, setLookupOpen] = useState<boolean>(false);
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  useEffect(() => {
    normalizeLocalhostGuard();
  }, []);

  // Load shared public Garage when opened via ?garage=CRK-XXXXXX
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rawParam = new URLSearchParams(window.location.search).get('garage');
    if (!rawParam) return;

    const code = normalizeFriendCodeInput(rawParam);
    setSharedGarageOpen(true);
    setSharedGarageLoading(true);
    setSharedGarageError(null);

    let active = true;
    (async () => {
      try {
        if (!FRIEND_CODE_RE.test(code)) {
          if (active) {
            setSharedGarageError('Invalid Garage friend code link.');
            setSharedGarageLoading(false);
          }
          return;
        }
        const codeSnap = await getDoc(doc(db, 'friendCodes', code));
        if (!codeSnap.exists()) {
          if (active) {
            setSharedGarageError(`No CrankIt! Garage found for code ${code}.`);
            setSharedGarageLoading(false);
          }
          return;
        }
        const targetUid = String(codeSnap.data()?.uid || '');
        if (!targetUid) {
          if (active) {
            setSharedGarageError('Garage profile link is incomplete.');
            setSharedGarageLoading(false);
          }
          return;
        }
        const profSnap = await getDoc(doc(db, 'userProfiles', targetUid));
        if (!profSnap.exists()) {
          if (active) {
            setSharedGarageError('This Garage profile is private or unavailable.');
            setSharedGarageLoading(false);
          }
          return;
        }
        if (active) {
          setSharedGarageProfile(
            parseUserProfileDoc(targetUid, profSnap.data() as Record<string, unknown>)
          );
        }
      } catch {
        if (active) {
          setSharedGarageError('Could not load this shared Garage profile.');
        }
      } finally {
        if (active) setSharedGarageLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((r) => r.json())
      .then((d) => {
        if (active) setServerVisionReady(Boolean(d.aiVisionConfigured));
      })
      .catch(() => {});

    fetch('/api/catalog')
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.vehicles)) {
          setCatalog(d.vehicles);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Fetch real nearby landmarks via Google Places API (New) proxy (no retry loops on 4xx/429)
  const queryNearbyLandmarks = useCallback(
    async (lat: number, lng: number, force = false) => {
      if (inFlightRadarRef.current) return;
      if (haltedErrorRef.current && !force) return;

      if (!force && lastQueryCoordsRef.current) {
        const moved = haversineDistance(
          lastQueryCoordsRef.current.lat,
          lastQueryCoordsRef.current.lng,
          lat,
          lng
        );
        if (moved < MOVE_THRESHOLD_METERS) return;
      }

      inFlightRadarRef.current = true;
      setRadarStatusText('Checking real landmarks nearby...');
      if (force) {
        haltedErrorRef.current = false;
        setRadarError(null);
      }

      try {
        const resp = await fetch('/api/landmarks/nearby', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng, radiusMeters: 1500 }),
        });
        const data = await resp.json().catch(() => ({}));

        if (!resp.ok) {
          if (resp.status === 400 || resp.status === 403 || resp.status === 429) {
            haltedErrorRef.current = true;
          }
          const errMsg =
            data?.error || `Nearby landmark radar error (${resp.status}).`;
          setRadarError(errMsg);
          setRadarStatusText(errMsg);
          return;
        }

        lastQueryCoordsRef.current = { lat, lng };
        const found: NearbyLandmark[] = Array.isArray(data.landmarks)
          ? data.landmarks
          : [];
        setNearbyLandmarks(found);
        setRadarError(null);

        if (found.length === 0) {
          setRadarStatusText('GPS locked · No landmarks within 1.5 km');
          setActiveAlertLandmark(null);
          return;
        }

        const closest = found[0];
        const distStr =
          closest.distanceMeters >= 1000
            ? `${(closest.distanceMeters / 1000).toFixed(1)} km`
            : `${closest.distanceMeters} m`;
        setRadarStatusText(
          `${found.length} nearby · Closest: ${closest.name} (${distStr})`
        );

        // Notify once per unique landmark per session
        const freshTarget =
          found.find((lm) => !notifiedIdsRef.current.has(lm.placeId)) || null;
        if (freshTarget) {
          notifiedIdsRef.current.add(freshTarget.placeId);
          setActiveAlertLandmark(freshTarget);
          playRadarPing(soundEnabled);
          triggerHaptic([18, 35, 22], soundEnabled);

          if (
            pushEnabled &&
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              const dLabel =
                freshTarget.distanceMeters >= 1000
                  ? `${(freshTarget.distanceMeters / 1000).toFixed(1)} km`
                  : `${freshTarget.distanceMeters} m`;
              new Notification('CrankIt! · Nearby Scan Detected', {
                body: `${freshTarget.name} (${dLabel} away) — Point your camera to scan!`,
                tag: `crankit-landmark-${freshTarget.placeId}`,
                icon: '/icons/icon-192.png',
                badge: '/icons/badge-64.png',
              });
            } catch {
              // Ignore notification failure on restricted mobile webviews
            }
          }
        } else if (force) {
          setActiveAlertLandmark(closest);
        }
      } catch {
        setRadarError('Unable to reach Landmark Radar service.');
        setRadarStatusText('Connection error');
      } finally {
        inFlightRadarRef.current = false;
      }
    },
    [pushEnabled, soundEnabled]
  );

  // Manage live high-accuracy GPS watch when radarEnabled is ON
  useEffect(() => {
    try {
      window.localStorage.setItem(RADAR_PREF_STORAGE, radarEnabled ? '1' : '0');
    } catch {
      // ignore
    }

    if (!radarEnabled) {
      setNearbyLandmarks([]);
      setActiveAlertLandmark(null);
      setLockedLandmark(null);
      setRadarError(null);
      setRadarStatusText('Landmark Radar paused');
      lastQueryCoordsRef.current = null;
      haltedErrorRef.current = false;
      return;
    }

    if (!navigator.geolocation) {
      setRadarError('Precise GPS location is not supported on this browser.');
      setRadarStatusText('GPS unsupported');
      return;
    }

    setRadarStatusText('Acquiring precise GPS signal...');
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        lastCoordsRef.current = { lat, lng };
        queryNearbyLandmarks(lat, lng, false);
      },
      (geoErr) => {
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setRadarError(
            'Location permission denied. Allow precise location in browser settings to detect nearby landmarks.'
          );
          setRadarStatusText('Location permission denied');
        } else {
          setRadarError('Unable to acquire GPS signal. Try moving outdoors.');
          setRadarStatusText('GPS signal unavailable');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 15000,
        timeout: 15000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [radarEnabled, queryNearbyLandmarks]);

  const handleToggleRadar = () => {
    setRadarEnabled((prev) => !prev);
  };

  const handleRefreshRadar = () => {
    if (lastCoordsRef.current) {
      queryNearbyLandmarks(
        lastCoordsRef.current.lat,
        lastCoordsRef.current.lng,
        true
      );
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          lastCoordsRef.current = { lat, lng };
          queryNearbyLandmarks(lat, lng, true);
        },
        () => {
          setRadarError('Could not read GPS position yet. Check location permission.');
        },
        { enableHighAccuracy: true, timeout: 12000 }
      );
    }
  };

  const handleTogglePush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPerm('unsupported');
      return;
    }
    if (pushEnabled && Notification.permission === 'granted') {
      setPushEnabled(false);
      try {
        window.localStorage.setItem(PUSH_PREF_STORAGE, '0');
      } catch {
        // ignore
      }
      return;
    }

    const perm =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      setPushEnabled(true);
      try {
        window.localStorage.setItem(PUSH_PREF_STORAGE, '1');
      } catch {
        // ignore
      }
    }
  };

  const handleToggleGeoTag = () => {
    const next = !geoTagEnabled;
    setGeoTagEnabled(next);
    try {
      window.localStorage.setItem(GEOTAG_PREF_STORAGE, next ? '1' : '0');
    } catch {
      // ignore
    }
    if (!next) {
      setGeoTagStatusText('Off — scans are not geo-tagged');
      return;
    }
    if (!navigator.geolocation) {
      setGeoTagStatusText('GPS not supported on this browser');
      return;
    }
    setGeoTagStatusText('Checking GPS permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        lastCoordsRef.current = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setGeoTagStatusText('GPS verified — live scans will be geo-tagged');
      },
      (err) => {
        setGeoTagStatusText(
          err.code === 1
            ? 'Location permission blocked — allow GPS in browser settings'
            : 'Enabled — waiting for GPS signal on next scan'
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  };

  const captureScanGeoTag = useCallback(async (): Promise<ScanGeoTag | null> => {
    if (!geoTagEnabled) return null;

    let coords = lastCoordsRef.current;
    if (navigator.geolocation) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 4500,
            maximumAge: 30000,
          });
        });
        coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        lastCoordsRef.current = coords;
      } catch {
        // Fall back to recent cached GPS fix if one-shot timed out
      }
    }

    if (!coords) return null;

    try {
      const resp = await fetch('/api/geotag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat: coords.lat, lng: coords.lng }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (typeof data.scanLocationName === 'string' && data.scanLocationName) {
          return {
            scanLocationName: data.scanLocationName.slice(0, 120),
            scanLat: typeof data.scanLat === 'number' ? data.scanLat : undefined,
            scanLng: typeof data.scanLng === 'number' ? data.scanLng : undefined,
          };
        }
      }
    } catch {
      // Fallback below
    }

    const rLat = Math.round(coords.lat * 100000) / 100000;
    const rLng = Math.round(coords.lng * 100000) / 100000;
    const ns = rLat >= 0 ? 'N' : 'S';
    const ew = rLng >= 0 ? 'E' : 'W';
    return {
      scanLocationName: `${Math.abs(rLat).toFixed(4)}° ${ns}, ${Math.abs(rLng).toFixed(4)}° ${ew}`,
      scanLat: rLat,
      scanLng: rLng,
    };
  }, [geoTagEnabled]);

  // Gate Firestore onSnapshot strictly inside onAuthStateChanged with ownerId filter
  useEffect(() => {
    let unsubVehicles: Unsubscribe | null = null;
    let unsubLandmarks: Unsubscribe | null = null;
    let unsubProfile: Unsubscribe | null = null;
    let unsubFriends: Unsubscribe | null = null;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubVehicles?.();
      unsubLandmarks?.();
      unsubProfile?.();
      unsubFriends?.();
      unsubVehicles = null;
      unsubLandmarks = null;
      unsubProfile = null;
      unsubFriends = null;
      lastProfileSyncSigRef.current = '';
      setUser(currentUser);

      if (!currentUser) {
        setGarageVehicles([]);
        setGarageLandmarks([]);
        setUserProfile(null);
        setFriendEntries([]);
        setFriendProfiles([]);
        setGarageLoading(false);
        return;
      }

      setAuthFallback(null);
      setGarageLoading(true);

      const vq = query(
        collection(db, 'scannedVehicles'),
        where('ownerId', '==', currentUser.uid)
      );

      unsubVehicles = onSnapshot(
        vq,
        (snap) => {
          const items: SavedVehicle[] = snap.docs.map((docSnap) => {
            const data = docSnap.data();
            const ts = data.createdAt as Timestamp | null | undefined;
            return {
              id: docSnap.id,
              ownerId: String(data.ownerId || currentUser.uid),
              make: String(data.make || ''),
              model: String(data.model || ''),
              year: Number(data.year || 2022),
              trim: String(data.trim || ''),
              bodyType: String(data.bodyType || 'Sedan'),
              era: String(data.era || 'Modern'),
              estimatedValueLow: Number(data.estimatedValueLow || 0),
              estimatedValueHigh: Number(data.estimatedValueHigh || 0),
              estimatedMarketValue: Number(data.estimatedMarketValue || 0),
              gtaSellValue: Number(data.gtaSellValue || 0),
              registrationCost: Number(data.registrationCost || 0),
              rarityTier: (data.rarityTier || 'Common') as SavedVehicle['rarityTier'],
              gtaCounterpart: String(data.gtaCounterpart || ''),
              access: String(data.access || 'LOCKED'),
              security: String(data.security || 'NONE'),
              tracker: String(data.tracker || 'NONE'),
              modSpecialist: String(data.modSpecialist || 'Coastal Auto Care'),
              speedBar: Number(data.speedBar || 0),
              accelBar: Number(data.accelBar || 0),
              handlingBar: Number(data.handlingBar || 0),
              brakingBar: Number(data.brakingBar || 0),
              horsepower: Number(data.horsepower || 0),
              zeroToSixty: String(data.zeroToSixty || '0.0s'),
              topSpeedMph: Number(data.topSpeedMph || 0),
              drivetrain: String(data.drivetrain || 'RWD'),
              engine: String(data.engine || ''),
              seats: Number(data.seats || 2),
              conditionPct: Number(data.conditionPct || 90),
              streetNotes: String(data.streetNotes || ''),
              scanSource: (data.scanSource || 'quick_lookup') as SavedVehicle['scanSource'],
              thumbnailDataUrl:
                typeof data.thumbnailDataUrl === 'string'
                  ? data.thumbnailDataUrl
                  : undefined,
              scanLocationName:
                typeof data.scanLocationName === 'string'
                  ? data.scanLocationName
                  : undefined,
              scanLat:
                typeof data.scanLat === 'number' ? data.scanLat : undefined,
              scanLng:
                typeof data.scanLng === 'number' ? data.scanLng : undefined,
              favorite: Boolean(data.favorite),
              createdAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
            };
          });
          setGarageVehicles(items);
          setGarageLoading(false);
        },
        (err) => {
          setGarageLoading(false);
          setBannerError('Unable to load Garage vehicles. Please sign in again.');
          try {
            handleFirestoreError(err, OperationType.LIST, 'scannedVehicles');
          } catch {
            // Logged in structured JSON format
          }
        }
      );

      const lq = query(
        collection(db, 'scannedLandmarks'),
        where('ownerId', '==', currentUser.uid)
      );

      unsubLandmarks = onSnapshot(
        lq,
        (snap) => {
          const items: SavedLandmark[] = snap.docs.map((docSnap) => {
            const data = docSnap.data();
            const ts = data.createdAt as Timestamp | null | undefined;
            return {
              id: docSnap.id,
              ownerId: String(data.ownerId || currentUser.uid),
              placeId: String(data.placeId || ''),
              name: String(data.name || ''),
              category: String(data.category || 'Landmark'),
              address: String(data.address || ''),
              googleMapsUri:
                typeof data.googleMapsUri === 'string'
                  ? data.googleMapsUri
                  : undefined,
              distanceMeters: Number(data.distanceMeters || 0),
              rating: Number(data.rating || 0),
              userRatingCount: Number(data.userRatingCount || 0),
              rarityTier: (data.rarityTier || 'Common') as SavedLandmark['rarityTier'],
              discoveryPoints: Number(data.discoveryPoints || 0),
              eraBuilt: String(data.eraBuilt || ''),
              gtaVibeTag: String(data.gtaVibeTag || ''),
              spotterBrief: String(data.spotterBrief || ''),
              scanMethod: (data.scanMethod || 'gps_checkin') as SavedLandmark['scanMethod'],
              thumbnailDataUrl:
                typeof data.thumbnailDataUrl === 'string'
                  ? data.thumbnailDataUrl
                  : undefined,
              favorite: Boolean(data.favorite),
              createdAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
            };
          });
          setGarageLandmarks(items);
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, 'scannedLandmarks');
          } catch {
            // Logged in structured JSON format
          }
        }
      );

      // Ensure unique Friend Code & public Garage profile exist atomically for this user
      const profileRef = doc(db, 'userProfiles', currentUser.uid);
      (async () => {
        try {
          const existing = await getDoc(profileRef);
          if (!existing.exists()) {
            const displayName = (
              currentUser.displayName?.trim() || 'CrankIt! Spotter'
            ).slice(0, 60);

            for (let attempt = 0; attempt < 4; attempt++) {
              const candidate = generateFriendCode();
              const codeRef = doc(db, 'friendCodes', candidate);
              try {
                const codeSnap = await getDoc(codeRef);
                if (codeSnap.exists()) continue;

                const initialProfile: Record<string, unknown> = {
                  uid: currentUser.uid,
                  displayName,
                  friendCode: candidate,
                  isPublic: true,
                  vehicleCount: 0,
                  landmarkCount: 0,
                  totalGarageValue: 0,
                  trophiesUnlocked: 0,
                  masteredBrands: [],
                  recentVehicles: [],
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                };
                if (
                  currentUser.photoURL &&
                  currentUser.photoURL.startsWith('https://') &&
                  currentUser.photoURL.length <= 512
                ) {
                  initialProfile.photoURL = currentUser.photoURL;
                }

                const batch = writeBatch(db);
                batch.set(codeRef, {
                  uid: currentUser.uid,
                  friendCode: candidate,
                  createdAt: serverTimestamp(),
                });
                batch.set(profileRef, initialProfile);
                await batch.commit();
                break;
              } catch {
                // Retry on rare code collision
              }
            }
          }
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.CREATE, 'userProfiles');
          } catch {
            // Logged
          }
        }
      })();

      unsubProfile = onSnapshot(
        profileRef,
        (snap) => {
          if (snap.exists()) {
            setUserProfile(
              parseUserProfileDoc(
                currentUser.uid,
                snap.data() as Record<string, unknown>
              )
            );
          }
        },
        () => {}
      );

      const friendsCol = collection(db, 'users', currentUser.uid, 'friends');
      unsubFriends = onSnapshot(
        friendsCol,
        (snap) => {
          const list: FriendEntry[] = snap.docs.map((d) => {
            const data = d.data();
            const ts = data.addedAt as Timestamp | null | undefined;
            return {
              friendUid: String(data.friendUid || d.id),
              friendCode: String(data.friendCode || ''),
              addedAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
            };
          });
          setFriendEntries(list);
        },
        () => {}
      );
    });

    return () => {
      unsubVehicles?.();
      unsubLandmarks?.();
      unsubProfile?.();
      unsubFriends?.();
      unsubAuth();
    };
  }, []);

  // Keep the user's public Garage profile synced when their fleet, landmarks, or friends change
  useEffect(() => {
    if (!user || !userProfile || garageLoading) return;
    const snap = buildProfileGarageSnapshot(
      garageVehicles,
      garageLandmarks,
      friendEntries.length
    );
    const sig = JSON.stringify({
      vc: snap.vehicleCount,
      lc: snap.landmarkCount,
      tv: snap.totalGarageValue,
      tu: snap.trophiesUnlocked,
      rv: snap.recentVehicles.map((r) => `${r.id}:${r.scanLocationName || ''}`),
    });
    if (sig === lastProfileSyncSigRef.current) return;
    lastProfileSyncSigRef.current = sig;

    const updatePayload: Record<string, unknown> = {
      displayName: (
        user.displayName?.trim() ||
        userProfile.displayName?.trim() ||
        'CrankIt! Spotter'
      ).slice(0, 60),
      isPublic: userProfile.isPublic,
      vehicleCount: snap.vehicleCount,
      landmarkCount: snap.landmarkCount,
      totalGarageValue: snap.totalGarageValue,
      trophiesUnlocked: snap.trophiesUnlocked,
      masteredBrands: snap.masteredBrands,
      recentVehicles: snap.recentVehicles,
      updatedAt: serverTimestamp(),
    };
    if (
      user.photoURL &&
      user.photoURL.startsWith('https://') &&
      user.photoURL.length <= 512
    ) {
      updatePayload.photoURL = user.photoURL;
    }

    updateDoc(doc(db, 'userProfiles', user.uid), updatePayload).catch(() => {
      // Non-fatal background sync error
    });
  }, [
    user,
    userProfile,
    garageVehicles,
    garageLandmarks,
    friendEntries.length,
    garageLoading,
  ]);

  // Live onSnapshot listeners for each added friend's public profile
  useEffect(() => {
    if (!user || friendEntries.length === 0) {
      setFriendProfiles([]);
      return;
    }

    const profileMap = new Map<string, UserProfile>();
    const unsubs: Unsubscribe[] = [];

    for (const entry of friendEntries.slice(0, 30)) {
      const unsub = onSnapshot(
        doc(db, 'userProfiles', entry.friendUid),
        (snap) => {
          if (snap.exists()) {
            profileMap.set(
              entry.friendUid,
              parseUserProfileDoc(
                entry.friendUid,
                snap.data() as Record<string, unknown>
              )
            );
          } else {
            profileMap.delete(entry.friendUid);
          }
          setFriendProfiles(Array.from(profileMap.values()));
        },
        () => {
          profileMap.delete(entry.friendUid);
          setFriendProfiles(Array.from(profileMap.values()));
        }
      );
      unsubs.push(unsub);
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [user, friendEntries]);

  const handleAddFriendByCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        return { ok: false, message: 'Sign in with Google first to add friends.' };
      }

      const code = normalizeFriendCodeInput(rawCode);
      if (!FRIEND_CODE_RE.test(code)) {
        return {
          ok: false,
          message: 'Enter a valid Friend Code like CRK-7K9P2X.',
        };
      }

      if (userProfile?.friendCode === code) {
        return { ok: false, message: "That's your own Friend Code!" };
      }

      try {
        const codeSnap = await getDoc(doc(db, 'friendCodes', code));
        if (!codeSnap.exists()) {
          return { ok: false, message: `No spotter found for code ${code}.` };
        }
        const friendUid = String(codeSnap.data()?.uid || '');
        if (!friendUid || friendUid === currentUser.uid) {
          return { ok: false, message: 'Cannot add this Friend Code.' };
        }

        if (friendEntries.some((f) => f.friendUid === friendUid)) {
          return {
            ok: true,
            message: `You're already friends with ${code}!`,
          };
        }

        const friendProfileSnap = await getDoc(doc(db, 'userProfiles', friendUid));
        const friendName = friendProfileSnap.exists()
          ? String(friendProfileSnap.data()?.displayName || 'Friend')
          : 'Friend';

        await setDoc(doc(db, 'users', currentUser.uid, 'friends', friendUid), {
          friendUid,
          friendCode: code,
          addedAt: serverTimestamp(),
        });

        const unlockedFriendMilestones = findNewlyUnlockedMilestones(
          {
            vehicles: garageVehicles,
            landmarks: garageLandmarks,
            friendCount: friendEntries.length,
          },
          {
            vehicles: garageVehicles,
            landmarks: garageLandmarks,
            friendCount: friendEntries.length + 1,
          }
        );

        if (unlockedFriendMilestones.length > 0) {
          enqueueAchievements(unlockedFriendMilestones.map(milestoneToToast));
        } else {
          triggerHaptic([16, 28, 22], soundEnabled);
        }

        return {
          ok: true,
          message: `Added ${friendName} (${code}) to your Friends list!`,
        };
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, 'users/friends');
        } catch {
          // Logged
        }
        return {
          ok: false,
          message: 'Could not link that Friend Code right now. Please retry.',
        };
      }
    },
    [
      userProfile,
      friendEntries,
      garageVehicles,
      garageLandmarks,
      enqueueAchievements,
      soundEnabled,
    ]
  );

  const handleRemoveFriend = useCallback(async (friendUid: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', currentUser.uid, 'friends', friendUid));
    } catch (err) {
      setBannerError('Could not remove friend.');
      try {
        handleFirestoreError(err, OperationType.DELETE, 'users/friends');
      } catch {
        // Logged
      }
    }
  }, []);

  const rangeTargets = useMemo(
    () => catalog.filter((c) => Boolean(c.demoImage)),
    [catalog]
  );

  const aiVisionReady = serverVisionReady || Boolean(geminiKey.trim());

  const handleSaveGeminiKey = (nextKey: string) => {
    setGeminiKey(nextKey);
    try {
      if (nextKey) {
        window.localStorage.setItem(GEMINI_KEY_STORAGE, nextKey);
      } else {
        window.localStorage.removeItem(GEMINI_KEY_STORAGE);
      }
    } catch {
      // Ignore storage failures
    }
  };

  const handleSignIn = useCallback(async (): Promise<User | null> => {
    setBannerError(null);
    setAuthFallback(null);
    const result = await signInWithGooglePopup();
    if (result.fallback) {
      setAuthFallback(result.fallback);
      return null;
    }
    if (result.errorMessage) {
      setBannerError(result.errorMessage);
      return null;
    }
    return result.user;
  }, []);

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Sign-out failed.');
    }
  };

  const handleSaveScanToGarage = async () => {
    if (!activeScan || isSaving || savedThisScan) return;
    setBannerError(null);
    setIsSaving(true);

    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        currentUser = await handleSignIn();
      }
      if (!currentUser) {
        setIsSaving(false);
        return;
      }

      const beforeProgress = computeBrandProgressForMake(
        activeScan.make,
        garageVehicles
      );

      const docData: Record<string, unknown> = {
        ownerId: currentUser.uid,
        make: activeScan.make.slice(0, 60),
        model: activeScan.model.slice(0, 80),
        year: Math.round(activeScan.year),
        trim: activeScan.trim.slice(0, 80),
        bodyType: activeScan.bodyType.slice(0, 40),
        era: activeScan.era.slice(0, 40),
        estimatedValueLow: Number(activeScan.estimatedValueLow),
        estimatedValueHigh: Number(activeScan.estimatedValueHigh),
        estimatedMarketValue: Number(activeScan.estimatedMarketValue),
        gtaSellValue: Number(activeScan.gtaSellValue),
        registrationCost: Number(activeScan.registrationCost),
        rarityTier: activeScan.rarityTier,
        gtaCounterpart: activeScan.gtaCounterpart.slice(0, 80),
        access: activeScan.access.slice(0, 40),
        security: activeScan.security.slice(0, 40),
        tracker: activeScan.tracker.slice(0, 40),
        modSpecialist: activeScan.modSpecialist.slice(0, 60),
        speedBar: Number(activeScan.speedBar),
        accelBar: Number(activeScan.accelBar),
        handlingBar: Number(activeScan.handlingBar),
        brakingBar: Number(activeScan.brakingBar),
        horsepower: Number(activeScan.horsepower),
        zeroToSixty: activeScan.zeroToSixty.slice(0, 20),
        topSpeedMph: Number(activeScan.topSpeedMph),
        drivetrain: activeScan.drivetrain.slice(0, 20),
        engine: activeScan.engine.slice(0, 80),
        seats: Math.round(activeScan.seats),
        conditionPct: Math.round(activeScan.conditionPct),
        streetNotes: activeScan.streetNotes.slice(0, 300),
        scanSource: activeScan.scanSource,
        favorite: false,
        createdAt: serverTimestamp(),
      };

      if (
        activeScan.thumbnailDataUrl &&
        activeScan.thumbnailDataUrl.length <= 120_000
      ) {
        docData.thumbnailDataUrl = activeScan.thumbnailDataUrl;
      }

      if (
        typeof activeScan.scanLocationName === 'string' &&
        activeScan.scanLocationName.trim().length > 0
      ) {
        docData.scanLocationName = activeScan.scanLocationName.trim().slice(0, 120);
        if (
          typeof activeScan.scanLat === 'number' &&
          Number.isFinite(activeScan.scanLat) &&
          Math.abs(activeScan.scanLat) <= 90 &&
          typeof activeScan.scanLng === 'number' &&
          Number.isFinite(activeScan.scanLng) &&
          Math.abs(activeScan.scanLng) <= 180
        ) {
          docData.scanLat = Math.round(activeScan.scanLat * 100000) / 100000;
          docData.scanLng = Math.round(activeScan.scanLng * 100000) / 100000;
        }
      }

      try {
        const docRef = await addDoc(collection(db, 'scannedVehicles'), docData);
        setSavedThisScan(true);

        // Check newly unlocked milestones, brand mastery, and retro trophies
        const simulatedNext: SavedVehicle = {
          ...activeScan,
          id: docRef.id,
          ownerId: currentUser.uid,
          favorite: false,
          createdAt: new Date(),
        };
        const nextVehicles = [...garageVehicles, simulatedNext];
        const afterProgress = computeBrandProgressForMake(
          activeScan.make,
          nextVehicles
        );
        const newlyUnlockedRetro = findNewlyUnlockedRetroAchievement(
          garageVehicles,
          nextVehicles
        );
        const newlyUnlockedMilestones = findNewlyUnlockedMilestones(
          {
            vehicles: garageVehicles,
            landmarks: garageLandmarks,
            friendCount: friendEntries.length,
          },
          {
            vehicles: nextVehicles,
            landmarks: garageLandmarks,
            friendCount: friendEntries.length,
          }
        );

        const toasts: AchievementToastPayload[] = newlyUnlockedMilestones.map(
          milestoneToToast
        );

        if (beforeProgress && !beforeProgress.unlocked && afterProgress?.unlocked) {
          toasts.push({
            id: `brand-${afterProgress.def.id}-${Date.now()}`,
            rank: 'gold',
            points: 50,
            eyebrow: 'BRAND MASTERY',
            title: afterProgress.def.achievementTitle,
            subtitle: `All ${afterProgress.totalCount} USA ${afterProgress.def.brand} models scanned`,
            brandProgress: afterProgress,
          });
        }

        if (newlyUnlockedRetro) {
          toasts.push({
            id: `retro-${newlyUnlockedRetro.def.id}-${Date.now()}`,
            rank: newlyUnlockedRetro.kind === 'set' ? 'gold' : 'silver',
            points: newlyUnlockedRetro.kind === 'set' ? 50 : 30,
            eyebrow:
              newlyUnlockedRetro.kind === 'era'
                ? 'ERA MILESTONE'
                : 'RETRO COLLECTOR SET',
            title: newlyUnlockedRetro.def.achievementTitle,
            subtitle: newlyUnlockedRetro.def.achievementSubtitle,
            retroProgress: newlyUnlockedRetro,
          });
        }

        if (toasts.length > 0) {
          enqueueAchievements(toasts);
        } else {
          triggerHaptic([18, 25, 35], soundEnabled);
        }
      } catch (err) {
        setBannerError('Could not save vehicle to Garage.');
        handleFirestoreError(err, OperationType.CREATE, 'scannedVehicles');
      }
    } catch {
      // Structured error already logged
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveLandmarkToGarage = async () => {
    if (!activeLandmarkScan || isSaving || savedThisScan) return;
    setBannerError(null);
    setIsSaving(true);

    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        currentUser = await handleSignIn();
      }
      if (!currentUser) {
        setIsSaving(false);
        return;
      }

      const docData: Record<string, unknown> = {
        ownerId: currentUser.uid,
        placeId: activeLandmarkScan.placeId.slice(0, 256),
        name: activeLandmarkScan.name.slice(0, 140),
        category: activeLandmarkScan.category.slice(0, 80),
        address: activeLandmarkScan.address.slice(0, 240),
        distanceMeters: Number(activeLandmarkScan.distanceMeters),
        rating: Number(activeLandmarkScan.rating),
        userRatingCount: Math.round(activeLandmarkScan.userRatingCount),
        rarityTier: activeLandmarkScan.rarityTier,
        discoveryPoints: Math.round(activeLandmarkScan.discoveryPoints),
        eraBuilt: activeLandmarkScan.eraBuilt.slice(0, 60),
        gtaVibeTag: activeLandmarkScan.gtaVibeTag.slice(0, 80),
        spotterBrief: activeLandmarkScan.spotterBrief.slice(0, 400),
        scanMethod: activeLandmarkScan.scanMethod,
        favorite: false,
        createdAt: serverTimestamp(),
      };

      if (
        activeLandmarkScan.googleMapsUri &&
        activeLandmarkScan.googleMapsUri.length <= 512
      ) {
        docData.googleMapsUri = activeLandmarkScan.googleMapsUri;
      }

      if (
        activeLandmarkScan.thumbnailDataUrl &&
        activeLandmarkScan.thumbnailDataUrl.length <= 120_000
      ) {
        docData.thumbnailDataUrl = activeLandmarkScan.thumbnailDataUrl;
      }

      try {
        const docRef = await addDoc(collection(db, 'scannedLandmarks'), docData);
        setSavedThisScan(true);

        const simulatedLandmark: SavedLandmark = {
          ...activeLandmarkScan,
          id: docRef.id,
          ownerId: currentUser.uid,
          favorite: false,
          createdAt: new Date(),
        };
        const unlockedLandmarkMilestones = findNewlyUnlockedMilestones(
          {
            vehicles: garageVehicles,
            landmarks: garageLandmarks,
            friendCount: friendEntries.length,
          },
          {
            vehicles: garageVehicles,
            landmarks: [...garageLandmarks, simulatedLandmark],
            friendCount: friendEntries.length,
          }
        );

        if (unlockedLandmarkMilestones.length > 0) {
          enqueueAchievements(unlockedLandmarkMilestones.map(milestoneToToast));
        } else {
          triggerHaptic([18, 25, 35], soundEnabled);
        }
      } catch (err) {
        setBannerError('Could not save landmark discovery.');
        handleFirestoreError(err, OperationType.CREATE, 'scannedLandmarks');
      }
    } catch {
      // Structured error already logged
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleFavorite = async (v: SavedVehicle) => {
    const path = `scannedVehicles/${v.id}`;
    try {
      await updateDoc(doc(db, 'scannedVehicles', v.id), {
        favorite: !v.favorite,
      });
    } catch (err) {
      setBannerError('Could not update favorite status.');
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        // Logged
      }
    }
  };

  const handleDeleteVehicle = async (v: SavedVehicle) => {
    const path = `scannedVehicles/${v.id}`;
    try {
      await deleteDoc(doc(db, 'scannedVehicles', v.id));
    } catch (err) {
      setBannerError('Could not remove vehicle from Garage.');
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        // Logged
      }
    }
  };

  const handleToggleLandmarkFavorite = async (l: SavedLandmark) => {
    const path = `scannedLandmarks/${l.id}`;
    try {
      await updateDoc(doc(db, 'scannedLandmarks', l.id), {
        favorite: !l.favorite,
      });
    } catch (err) {
      setBannerError('Could not update landmark star.');
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        // Logged
      }
    }
  };

  const handleDeleteLandmark = async (l: SavedLandmark) => {
    const path = `scannedLandmarks/${l.id}`;
    try {
      await deleteDoc(doc(db, 'scannedLandmarks', l.id));
    } catch (err) {
      setBannerError('Could not remove landmark.');
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        // Logged
      }
    }
  };

  const handleQuickLookup = async (opts: { targetId?: string; quickQuery?: string }) => {
    setLookupLoading(true);
    setLookupError(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (geminiKey.trim()) {
        headers['X-Gemini-Api-Key'] = geminiKey.trim();
      }
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...opts,
          scanSource: 'quick_lookup',
        }),
      });
      const data = await res.json();
      if (data.status === 'ok' && data.vehicle) {
        setLookupOpen(false);
        setActiveTab('scanner');
        setActiveLandmarkScan(null);
        setLockedLandmark(null);
        setActiveScan(data.vehicle);
        setSavedThisScan(false);
        playLockChime(data.vehicle.rarityTier, soundEnabled);
        triggerHaptic([20, 30, 40], soundEnabled);
      } else {
        setLookupError(data.message || 'Could not appraise that vehicle.');
      }
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : 'Lookup request failed.'
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const totalCollectionCount = garageVehicles.length + garageLandmarks.length;
  const showFloatingNav = !(
    activeTab === 'scanner' &&
    (activeScan || activeLandmarkScan)
  );

  return (
    <div className="app-frame">
      {bannerError && (
        <div className="global-toast" role="alert">
          <span>{bannerError}</span>
          <button type="button" onClick={() => setBannerError(null)}>
            Dismiss
          </button>
        </div>
      )}

      <AchievementUnlockOverlay
        key={achievementQueue[0]?.id || 'idle'}
        achievement={achievementQueue[0] || null}
        soundEnabled={soundEnabled}
        onComplete={shiftAchievementQueue}
        onInspect={(item) => {
          if (item.brandProgress) {
            setInspectingAchievement(item.brandProgress);
          } else if (item.retroProgress) {
            setInspectingRetro(item.retroProgress);
          }
        }}
      />

      {authFallback && activeTab === 'scanner' && (
        <div className="global-toast auth-toast" role="alert">
          <span>{authFallback.reason}</span>
          <a
            href={authFallback.standaloneUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="oneui-pill-blue-sm"
          >
            <ExternalLink size={13} /> Open in Browser
          </a>
        </div>
      )}

      {activeTab === 'scanner' ? (
        <ScannerHud
          rangeTargets={rangeTargets}
          aiVisionReady={aiVisionReady}
          geminiKey={geminiKey}
          soundEnabled={soundEnabled}
          tapToScan={tapToScan}
          geoTagEnabled={geoTagEnabled}
          radarEnabled={radarEnabled}
          radarError={radarError}
          nearbyLandmarks={nearbyLandmarks}
          activeAlertLandmark={activeAlertLandmark}
          lockedLandmark={lockedLandmark}
          user={user}
          activeScan={activeScan}
          activeLandmarkScan={activeLandmarkScan}
          isSaving={isSaving}
          isSaved={savedThisScan}
          onCaptureGeoTag={captureScanGeoTag}
          onScanComplete={(vehicle) => {
            setActiveLandmarkScan(null);
            setActiveScan(vehicle);
            setSavedThisScan(false);
          }}
          onLandmarkScanComplete={(landmark) => {
            setActiveScan(null);
            setActiveLandmarkScan(landmark);
            setSavedThisScan(false);
          }}
          onClearScan={() => {
            setActiveScan(null);
            setActiveLandmarkScan(null);
            setLockedLandmark(null);
            setSavedThisScan(false);
          }}
          onSaveScan={handleSaveScanToGarage}
          onSaveLandmarkScan={handleSaveLandmarkToGarage}
          onToggleSound={() => setSoundEnabled((s) => !s)}
          onToggleRadar={handleToggleRadar}
          onRetryRadar={handleRefreshRadar}
          onSelectLandmarkToScan={(lm) => {
            setLockedLandmark(lm);
            setActiveAlertLandmark(null);
          }}
          onClearLockedLandmark={() => setLockedLandmark(null)}
          onDismissLandmarkAlert={() => setActiveAlertLandmark(null)}
          onOpenLookup={() => {
            setLookupError(null);
            setLookupOpen(true);
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onSignInClick={() => {
            if (user) {
              setActiveTab('garage');
            } else {
              handleSignIn();
            }
          }}
        />
      ) : (
        <React.Suspense
          fallback={
            <main className="oneui-garage">
              <div className="garage-loading">Opening Garage…</div>
            </main>
          }
        >
          <GarageView
            user={user}
            userProfile={userProfile}
            friendProfiles={friendProfiles}
            vehicles={garageVehicles}
            landmarks={garageLandmarks}
            loading={garageLoading}
            soundEnabled={soundEnabled}
            authFallback={authFallback}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onToggleFavorite={handleToggleFavorite}
            onDelete={handleDeleteVehicle}
            onToggleLandmarkFavorite={handleToggleLandmarkFavorite}
            onDeleteLandmark={handleDeleteLandmark}
            onAddFriendByCode={handleAddFriendByCode}
            onRemoveFriend={handleRemoveFriend}
            onPreviewAchievement={(payload) => setAchievementQueue([payload])}
            onBackToScanner={() => setActiveTab('scanner')}
          />
        </React.Suspense>
      )}

      {/* One UI 8.5 Signature Floating Liquid Glass Capsule Navigation */}
      {showFloatingNav && (
        <div className="floating-nav-dock">
          <nav className="floating-nav-pill" aria-label="Primary navigation">
            <button
              type="button"
              id="nav-scanner"
              className={`floating-tab ${activeTab === 'scanner' ? 'active' : ''}`}
              onClick={() => setActiveTab('scanner')}
            >
              <ScanLine size={17} />
              <span>Scanner</span>
            </button>
            <button
              type="button"
              id="nav-garage"
              className={`floating-tab ${activeTab === 'garage' ? 'active' : ''}`}
              onClick={() => setActiveTab('garage')}
            >
              <Warehouse size={17} />
              <span>
                Garage
                {user && totalCollectionCount > 0
                  ? ` · ${totalCollectionCount}`
                  : ''}
              </span>
            </button>
          </nav>

          {activeTab === 'garage' && (
            <button
              type="button"
              id="nav-garage-search"
              className="floating-search-fab"
              onClick={() => {
                setLookupError(null);
                setLookupOpen(true);
              }}
              aria-label="Quick vehicle lookup"
            >
              <Search size={19} />
            </button>
          )}
        </div>
      )}

      <React.Suspense fallback={null}>
        {lookupOpen && (
          <QuickLookupModal
            catalog={catalog}
            aiVisionReady={aiVisionReady}
            isLoading={lookupLoading}
            errorMsg={lookupError}
            onSelectTarget={(id) => handleQuickLookup({ targetId: id })}
            onSubmitCustomQuery={(q) => handleQuickLookup({ quickQuery: q })}
            onClose={() => setLookupOpen(false)}
          />
        )}

        {settingsOpen && (
          <VisionSettingsModal
            serverVisionReady={serverVisionReady}
            geminiKey={geminiKey}
            tapToScan={tapToScan}
            soundEnabled={soundEnabled}
            geoTagEnabled={geoTagEnabled}
            geoTagStatusText={geoTagStatusText}
            radarEnabled={radarEnabled}
            radarStatusText={radarStatusText}
            pushEnabled={pushEnabled}
            notificationPermission={notifPerm}
            onSaveGeminiKey={handleSaveGeminiKey}
            onToggleTapToScan={() => setTapToScan((t) => !t)}
            onToggleSound={() => setSoundEnabled((s) => !s)}
            onToggleGeoTag={handleToggleGeoTag}
            onToggleRadar={handleToggleRadar}
            onRefreshRadar={handleRefreshRadar}
            onTogglePush={handleTogglePush}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {inspectingAchievement && (
          <BrandChecklistModal
            progress={inspectingAchievement}
            onClose={() => setInspectingAchievement(null)}
          />
        )}

        {inspectingRetro && (
          <RetroChecklistModal
            progress={inspectingRetro}
            onClose={() => setInspectingRetro(null)}
          />
        )}

        {sharedGarageOpen && (
          <PublicGarageModal
            profile={sharedGarageProfile}
            loading={sharedGarageLoading}
            errorMsg={sharedGarageError}
            isOwnProfile={
              Boolean(sharedGarageProfile) && sharedGarageProfile?.uid === user?.uid
            }
            isAlreadyFriend={
              Boolean(sharedGarageProfile) &&
              friendEntries.some((f) => f.friendUid === sharedGarageProfile?.uid)
            }
            isSignedIn={Boolean(user)}
            addingFriend={addingSharedFriend}
            onAddFriend={async (code) => {
              setAddingSharedFriend(true);
              const res = await handleAddFriendByCode(code);
              if (!res.ok) setSharedGarageError(res.message);
              setAddingSharedFriend(false);
            }}
            onSignIn={() => {
              handleSignIn();
            }}
            onClose={() => {
              setSharedGarageOpen(false);
              setSharedGarageProfile(null);
              setSharedGarageError(null);
              try {
                const url = new URL(window.location.href);
                url.searchParams.delete('garage');
                window.history.replaceState({}, '', url.pathname + url.search);
              } catch {
                // ignore
              }
            }}
          />
        )}
      </React.Suspense>
    </div>
  );
}
