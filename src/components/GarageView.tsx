import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Car,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Landmark,
  LogOut,
  MapPin,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AuthPopupFallback,
  RarityTier,
  SavedLandmark,
  SavedVehicle,
  UserProfile,
} from '../types';
import {
  computeAllBrandProgress,
  computeBrandProgressForMake,
  type BrandAchievementProgress,
} from '../data/usBrandModels';
import {
  computeAllRetroProgress,
  getVehicleEraTag,
  type RetroAchievementProgress,
} from '../data/retroAchievements';
import {
  computeMilestoneAchievements,
  milestoneToToast,
  RANK_META,
  type AchievementRank,
  type AchievementToastPayload,
} from '../data/milestoneAchievements';
import { formatCompactUsd, formatUsd, rarityClassName } from '../utils/format';
import {
  buildGarageShareMessage,
  buildGarageShareUrl,
} from '../utils/social';
import { triggerHaptic } from '../sound';
import { ReadoutCard } from './ReadoutCard';
import { LandmarkReadoutCard } from './LandmarkReadoutCard';
import { BrandChecklistModal } from './BrandChecklistModal';
import { RetroChecklistModal } from './RetroChecklistModal';
import { PublicGarageModal } from './PublicGarageModal';
import { StockCarImage } from './StockCarImage';
import { ScrollablePillRow } from './ScrollablePillRow';
import { RankMedalIcon } from './AchievementUnlockOverlay';

interface GarageViewProps {
  user: User | null;
  userProfile: UserProfile | null;
  friendProfiles: UserProfile[];
  vehicles: SavedVehicle[];
  landmarks: SavedLandmark[];
  loading: boolean;
  soundEnabled: boolean;
  authFallback: AuthPopupFallback | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleFavorite: (v: SavedVehicle) => void;
  onDelete: (v: SavedVehicle) => void;
  onToggleLandmarkFavorite: (l: SavedLandmark) => void;
  onDeleteLandmark: (l: SavedLandmark) => void;
  onAddFriendByCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  onRemoveFriend: (friendUid: string) => Promise<void>;
  onPreviewAchievement?: (payload: AchievementToastPayload) => void;
  onBackToScanner: () => void;
}

const RARITY_RANK: Record<RarityTier, number> = {
  Common: 1,
  Uncommon: 2,
  Rare: 3,
  Exotic: 4,
  Legendary: 5,
  Mythic: 6,
};

type SectionKey = 'vehicles' | 'landmarks' | 'trophies' | 'friends';
type FilterKey = 'all' | 'starred' | 'exotic' | 'muscle' | 'utility';
type SortKey = 'newest' | 'value' | 'speed';

const LONG_PRESS_MS = 450;

export const GarageView: React.FC<GarageViewProps> = ({
  user,
  userProfile,
  friendProfiles,
  vehicles,
  landmarks,
  loading,
  soundEnabled,
  authFallback,
  onSignIn,
  onSignOut,
  onToggleFavorite,
  onDelete,
  onToggleLandmarkFavorite,
  onDeleteLandmark,
  onAddFriendByCode,
  onRemoveFriend,
  onPreviewAchievement,
  onBackToScanner,
}) => {
  const [section, setSection] = useState<SectionKey>('vehicles');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [selectedVehicle, setSelectedVehicle] = useState<SavedVehicle | null>(null);
  const [selectedLandmark, setSelectedLandmark] = useState<SavedLandmark | null>(null);
  const [activeChecklistBrandId, setActiveChecklistBrandId] = useState<string | null>(null);
  const [activeRetroId, setActiveRetroId] = useState<string | null>(null);
  const [trophySubTab, setTrophySubTab] = useState<'milestones' | 'modern' | 'retro'>('milestones');
  const [pressingCardId, setPressingCardId] = useState<string | null>(null);
  const [showAllBrands, setShowAllBrands] = useState<boolean>(false);

  // Share My Garage & Friends UI state
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [friendCodeDraft, setFriendCodeDraft] = useState<string>('');
  const [addingFriend, setAddingFriend] = useState<boolean>(false);
  const [friendFeedback, setFriendFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [inspectingProfile, setInspectingProfile] = useState<UserProfile | null>(null);

  const pressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressFiredRef = useRef<boolean>(false);

  const totalValue = useMemo(
    () => vehicles.reduce((acc, v) => acc + v.estimatedMarketValue, 0),
    [vehicles]
  );

  const totalPoints = useMemo(
    () => landmarks.reduce((acc, l) => acc + l.discoveryPoints, 0),
    [landmarks]
  );

  const allBrandProgress = useMemo(
    () => computeAllBrandProgress(vehicles),
    [vehicles]
  );

  const unlockedBrands = useMemo(
    () => allBrandProgress.filter((b) => b.unlocked),
    [allBrandProgress]
  );

  const inProgressBrands = useMemo(
    () =>
      allBrandProgress
        .filter((b) => !b.unlocked && b.scannedCount > 0)
        .sort((a, b) => b.percent - a.percent || b.scannedCount - a.scannedCount),
    [allBrandProgress]
  );

  const retroProgress = useMemo(
    () => computeAllRetroProgress(vehicles),
    [vehicles]
  );

  const milestoneProgress = useMemo(
    () =>
      computeMilestoneAchievements({
        vehicles,
        landmarks,
        friendCount: friendProfiles.length,
      }),
    [vehicles, landmarks, friendProfiles.length]
  );

  const totalUnlockedTrophies =
    milestoneProgress.unlockedCount +
    unlockedBrands.length +
    retroProgress.unlockedCount;

  const activeChecklist: BrandAchievementProgress | null = useMemo(() => {
    if (!activeChecklistBrandId) return null;
    return allBrandProgress.find((b) => b.def.id === activeChecklistBrandId) || null;
  }, [activeChecklistBrandId, allBrandProgress]);

  const activeRetro: RetroAchievementProgress | null = useMemo(() => {
    if (!activeRetroId) return null;
    const eraMatch = retroProgress.eras.find((e) => e.def.id === activeRetroId);
    if (eraMatch) return eraMatch;
    return retroProgress.sets.find((s) => s.def.id === activeRetroId) || null;
  }, [activeRetroId, retroProgress]);

  const filteredVehicles = useMemo(() => {
    const list = vehicles.filter((v) => {
      if (filter === 'starred') return v.favorite;
      if (filter === 'exotic') return RARITY_RANK[v.rarityTier] >= 4;
      if (filter === 'muscle') {
        const bt = v.bodyType.toLowerCase();
        return bt.includes('muscle') || bt.includes('classic');
      }
      if (filter === 'utility') {
        const bt = v.bodyType.toLowerCase();
        return bt.includes('suv') || bt.includes('truck') || bt.includes('off-road');
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sort === 'value') return b.estimatedMarketValue - a.estimatedMarketValue;
      if (sort === 'speed') return b.speedBar - a.speedBar;
      const tA = a.createdAt ? a.createdAt.getTime() : 0;
      const tB = b.createdAt ? b.createdAt.getTime() : 0;
      return tB - tA;
    });
  }, [vehicles, filter, sort]);

  const sortedLandmarks = useMemo(() => {
    return [...landmarks].sort((a, b) => {
      const tA = a.createdAt ? a.createdAt.getTime() : 0;
      const tB = b.createdAt ? b.createdAt.getTime() : 0;
      return tB - tA;
    });
  }, [landmarks]);

  // Aggregate newest scans across all added friends
  const recentFriendFeed = useMemo(() => {
    const items: Array<{
      friend: UserProfile;
      car: UserProfile['recentVehicles'][number];
    }> = [];
    for (const friend of friendProfiles) {
      for (const car of friend.recentVehicles.slice(0, 4)) {
        items.push({ friend, car });
      }
    }
    return items
      .sort(
        (a, b) =>
          (Date.parse(b.car.createdAtIso || '') || 0) -
          (Date.parse(a.car.createdAtIso || '') || 0)
      )
      .slice(0, 12);
  }, [friendProfiles]);

  const sortedFriends = useMemo(() => {
    return [...friendProfiles].sort(
      (a, b) => b.totalGarageValue - a.totalGarageValue
    );
  }, [friendProfiles]);

  const handleShareMyGarage = async () => {
    if (!userProfile) return;
    const text = buildGarageShareMessage(userProfile);
    const url = buildGarageShareUrl(userProfile.friendCode);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${userProfile.displayName}'s CrankIt! Garage`,
          text,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setShareFeedback('Garage link & app download copied!');
      setTimeout(() => setShareFeedback(null), 2400);
    } catch {
      setShareFeedback(url);
      setTimeout(() => setShareFeedback(null), 3500);
    }
  };

  const handleCopyFriendCode = async () => {
    if (!userProfile?.friendCode) return;
    try {
      await navigator.clipboard.writeText(userProfile.friendCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSubmitFriendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendCodeDraft.trim() || addingFriend) return;
    setAddingFriend(true);
    setFriendFeedback(null);
    const res = await onAddFriendByCode(friendCodeDraft.trim());
    setFriendFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setFriendCodeDraft('');
    }
    setAddingFriend(false);
  };

  const cancelLongPress = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    pressOriginRef.current = null;
    setPressingCardId(null);
  };

  const startLongPress = (
    e: React.PointerEvent,
    vehicle: SavedVehicle,
    brandProgress: BrandAchievementProgress | null
  ) => {
    if (!brandProgress) return;
    cancelLongPress();
    longPressFiredRef.current = false;
    pressOriginRef.current = { x: e.clientX, y: e.clientY };
    setPressingCardId(vehicle.id);

    pressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      pressTimerRef.current = null;
      setPressingCardId(null);
      triggerHaptic(24, soundEnabled);
      setActiveChecklistBrandId(brandProgress.def.id);
    }, LONG_PRESS_MS);
  };

  const handleCardPointerMove = (e: React.PointerEvent) => {
    if (!pressOriginRef.current) return;
    const dx = Math.abs(e.clientX - pressOriginRef.current.x);
    const dy = Math.abs(e.clientY - pressOriginRef.current.y);
    if (dx > 10 || dy > 10) {
      cancelLongPress();
    }
  };

  return (
    <main className="oneui-garage">
      {/* One UI Signature Top Viewing Area */}
      <header className="oneui-garage-hero">
        <div className="garage-top-row">
          {user && userProfile ? (
            <button
              type="button"
              id="btn-share-my-garage"
              className="oneui-pill-blue-sm"
              onClick={handleShareMyGarage}
            >
              <Share2 size={13} /> Share My Garage
            </button>
          ) : (
            <div className="garage-top-spacer" />
          )}

          <div className="garage-profile-actions">
            {user ? (
              <>
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Profile'}
                    className="garage-avatar-lg"
                  />
                ) : (
                  <span className="garage-avatar-fallback">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </span>
                )}
                <button
                  type="button"
                  id="btn-garage-signout"
                  className="oneui-circle-subtle"
                  onClick={onSignOut}
                  aria-label="Sign out"
                  title="Sign Out"
                >
                  <LogOut size={17} />
                </button>
              </>
            ) : (
              <button
                type="button"
                id="btn-garage-signin"
                className="oneui-pill-blue-sm"
                onClick={onSignIn}
              >
                Sign in with Google
              </button>
            )}
          </div>
        </div>

        {shareFeedback && (
          <div className="share-garage-feedback" role="status">
            <Check size={14} /> {shareFeedback}
          </div>
        )}

        <div className="garage-viewing-title">
          <h1 className="oneui-page-title">
            {section === 'vehicles'
              ? 'My Garage'
              : section === 'landmarks'
              ? 'Landmarks'
              : section === 'trophies'
              ? 'Trophies'
              : 'Friends'}
          </h1>
          <p className="oneui-page-subtitle">
            {!user
              ? 'Sign in to sync scanned vehicles, landmarks, trophies & friends'
              : section === 'vehicles'
              ? `${vehicles.length} ${
                  vehicles.length === 1 ? 'vehicle' : 'vehicles'
                } · ${formatUsd(totalValue)} total fleet value`
              : section === 'landmarks'
              ? `${landmarks.length} ${
                  landmarks.length === 1 ? 'landmark' : 'landmarks'
                } discovered · ${totalPoints.toLocaleString()} PTS`
              : section === 'trophies'
              ? `${milestoneProgress.unlockedCount}/${milestoneProgress.totalCount} ranks · ${unlockedBrands.length} brands · ${retroProgress.unlockedCount} retro`
              : `${friendProfiles.length} ${
                  friendProfiles.length === 1 ? 'friend' : 'friends'
                } linked${
                  userProfile ? ` · Your code: ${userProfile.friendCode}` : ''
                }`}
          </p>
        </div>

        {user && (
          <ScrollablePillRow
            wrapperClassName="segment-scroll-wrap"
            scrollClassName="garage-segment-row"
            ariaLabel="Garage sections"
          >
            <button
              type="button"
              id="tab-garage-vehicles"
              className={`garage-segment-pill ${
                section === 'vehicles' ? 'active' : ''
              }`}
              onClick={() => setSection('vehicles')}
            >
              <Car size={14} /> Vehicles ({vehicles.length})
            </button>
            <button
              type="button"
              id="tab-garage-landmarks"
              className={`garage-segment-pill ${
                section === 'landmarks' ? 'active' : ''
              }`}
              onClick={() => setSection('landmarks')}
            >
              <Landmark size={14} /> Landmarks ({landmarks.length})
            </button>
            <button
              type="button"
              id="tab-garage-trophies"
              className={`garage-segment-pill ${
                section === 'trophies' ? 'active' : ''
              }`}
              onClick={() => setSection('trophies')}
            >
              <Trophy size={14} /> Trophies ({totalUnlockedTrophies})
            </button>
            <button
              type="button"
              id="tab-garage-friends"
              className={`garage-segment-pill ${
                section === 'friends' ? 'active' : ''
              }`}
              onClick={() => setSection('friends')}
            >
              <Users size={14} /> Friends ({friendProfiles.length})
            </button>
          </ScrollablePillRow>
        )}
      </header>

      {/* One-Handed Interaction Area */}
      {!user ? (
        <section className="oneui-empty-squircle">
          <div className="empty-badge-circle">
            <Car size={28} />
          </div>
          <h2>Sync Your Fleet &amp; Trophies</h2>
          <p>
            Sign in with Google to save cars and real-world landmarks from the
            CrankIt! scanner, track USA brand checklists, and unlock mastery
            achievements.
          </p>
          <div className="empty-cta-row">
            <button
              type="button"
              id="btn-garage-signin-cta"
              className="oneui-cta-primary"
              onClick={onSignIn}
            >
              Sign in with Google
            </button>
            <button
              type="button"
              className="oneui-pill-glass-lg"
              onClick={onBackToScanner}
            >
              Scanner
            </button>
          </div>
          {authFallback && (
            <div className="popup-fallback-squircle">
              <p>{authFallback.reason}</p>
              <a
                href={authFallback.standaloneUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="oneui-pill-blue-sm"
              >
                <ExternalLink size={14} /> Open in Browser to Sign In
              </a>
            </div>
          )}
        </section>
      ) : section === 'vehicles' ? (
        <>
          <div className="oneui-filter-row">
            <ScrollablePillRow
              wrapperClassName="filter-scroll-wrap"
              scrollClassName="oneui-filter-scroll"
              ariaLabel="Filter vehicles"
            >
              {(
                [
                  ['all', 'All'],
                  ['starred', 'Starred'],
                  ['exotic', 'Exotic+'],
                  ['muscle', 'Classic'],
                  ['utility', 'Trucks'],
                ] as [FilterKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`oneui-filter-chip ${filter === key ? 'active' : ''}`}
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </ScrollablePillRow>

            <select
              id="select-garage-sort"
              className="oneui-sort-pill"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort garage"
            >
              <option value="newest">Newest</option>
              <option value="value">Highest Value</option>
              <option value="speed">Fastest</option>
            </select>
          </div>

          {vehicles.length > 0 && (
            <p className="longpress-hint">
              Long-press any car (or tap its brand badge) for its USA model checklist
            </p>
          )}

          {loading ? (
            <div className="garage-loading">Loading your Garage...</div>
          ) : filteredVehicles.length === 0 ? (
            <section className="oneui-empty-squircle">
              <div className="empty-badge-circle">
                <Car size={26} />
              </div>
              <h2>
                {vehicles.length === 0
                  ? 'No Vehicles Scanned Yet'
                  : 'No Matches Here'}
              </h2>
              <p>
                {vehicles.length === 0
                  ? 'Point the CrankIt! scanner at any street car or Street Range target and tap Save to Garage.'
                  : 'Try another filter chip to view the rest of your saved fleet.'}
              </p>
              <button
                type="button"
                className="oneui-cta-primary"
                onClick={onBackToScanner}
              >
                Open Scanner
              </button>
            </section>
          ) : (
            <div className="oneui-garage-list">
              {filteredVehicles.map((v) => {
                const brandProgress = computeBrandProgressForMake(v.make, vehicles);
                return (
                  <article
                    key={v.id}
                    className={`oneui-car-card ${
                      pressingCardId === v.id ? 'pressing' : ''
                    }`}
                    onPointerDown={(e) => startLongPress(e, v, brandProgress)}
                    onPointerMove={handleCardPointerMove}
                    onPointerUp={cancelLongPress}
                    onPointerLeave={cancelLongPress}
                    onPointerCancel={cancelLongPress}
                    onContextMenu={(e) => {
                      if (brandProgress) e.preventDefault();
                    }}
                    onClick={() => {
                      if (longPressFiredRef.current) {
                        longPressFiredRef.current = false;
                        return;
                      }
                      setSelectedVehicle(v);
                    }}
                  >
                    <div className="car-card-thumb-wrap stock-catalog-thumb">
                      <StockCarImage
                        make={v.make}
                        model={v.model}
                        year={v.year}
                        bodyType={v.bodyType}
                        alt={`${v.year} ${v.make} ${v.model}`}
                        className="car-card-thumb"
                        iconSize={24}
                      />
                    </div>

                    <div className="car-card-content">
                      <div className="car-card-top">
                        <div className="car-card-titles">
                          <h3 className="car-card-name">
                            {v.make} {v.model}
                          </h3>
                          <p className="car-card-meta">
                            {v.horsepower} HP · {v.zeroToSixty} · {v.gtaCounterpart}
                          </p>
                          {v.scanLocationName && (
                            <p className="car-card-location">
                              <MapPin size={11} />
                              <span>{v.scanLocationName}</span>
                            </p>
                          )}
                        </div>

                        <div
                          className="car-card-icons"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className={`car-star-btn ${v.favorite ? 'starred' : ''}`}
                            onClick={() => onToggleFavorite(v)}
                            aria-label={v.favorite ? 'Remove star' : 'Star vehicle'}
                          >
                            <Star
                              size={16}
                              fill={v.favorite ? 'currentColor' : 'none'}
                            />
                          </button>
                          <button
                            type="button"
                            className="car-star-btn danger"
                            onClick={() => onDelete(v)}
                            aria-label="Remove from garage"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="car-card-bottom">
                        <div className="car-card-badges">
                          <span
                            className={`rarity-pill ${rarityClassName(v.rarityTier)}`}
                          >
                            {v.rarityTier.toUpperCase()}
                          </span>
                          {(() => {
                            const eraTag = getVehicleEraTag(v.year);
                            if (!eraTag) return null;
                            const matchingEra = retroProgress.eras.find(
                              (e) => v.year >= e.def.minYear && v.year <= e.def.maxYear
                            );
                            return (
                              <button
                                type="button"
                                className="retro-era-pill"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (matchingEra) {
                                    setActiveRetroId(matchingEra.def.id);
                                  }
                                }}
                                title={`View ${eraTag} Retro Milestone`}
                              >
                                <Clock size={9} /> {eraTag}
                              </button>
                            );
                          })()}
                          {brandProgress && (
                            <button
                              type="button"
                              className={`brand-progress-pill ${
                                brandProgress.unlocked ? 'mastered' : ''
                              }`}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveChecklistBrandId(brandProgress.def.id);
                              }}
                              title={`View ${brandProgress.def.brand} USA model checklist`}
                            >
                              {brandProgress.unlocked && <Trophy size={10} />}
                              {brandProgress.scannedCount}/{brandProgress.totalCount}
                            </button>
                          )}
                        </div>
                        <span className="car-card-price">
                          {formatUsd(v.estimatedMarketValue)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : section === 'landmarks' ? (
        loading ? (
          <div className="garage-loading">Loading discovered landmarks...</div>
        ) : sortedLandmarks.length === 0 ? (
          <section className="oneui-empty-squircle">
            <div className="empty-badge-circle">
              <Landmark size={26} />
            </div>
            <h2>No Landmarks Discovered Yet</h2>
            <p>
              Turn on the Landmark Radar icon in the scanner to get &ldquo;Nearby
              Scan Detected&rdquo; alerts around real-world historical landmarks
              and tourist attractions.
            </p>
            <button
              type="button"
              className="oneui-cta-primary"
              onClick={onBackToScanner}
            >
              Open Scanner
            </button>
          </section>
        ) : (
          <div className="oneui-garage-list">
            {sortedLandmarks.map((l) => (
              <article
                key={l.id}
                className="oneui-car-card"
                onClick={() => setSelectedLandmark(l)}
              >
                <div className="car-card-thumb-wrap">
                  {l.thumbnailDataUrl ? (
                    <img
                      src={l.thumbnailDataUrl}
                      alt={l.name}
                      className="car-card-thumb"
                    />
                  ) : (
                    <div className="car-card-placeholder">
                      <Landmark size={24} />
                    </div>
                  )}
                </div>

                <div className="car-card-content">
                  <div className="car-card-top">
                    <div className="car-card-titles">
                      <h3 className="car-card-name">{l.name}</h3>
                      <p className="car-card-meta">
                        {l.category} · {l.address}
                      </p>
                    </div>

                    <div
                      className="car-card-icons"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className={`car-star-btn ${l.favorite ? 'starred' : ''}`}
                        onClick={() => onToggleLandmarkFavorite(l)}
                        aria-label={l.favorite ? 'Remove star' : 'Star landmark'}
                      >
                        <Star
                          size={16}
                          fill={l.favorite ? 'currentColor' : 'none'}
                        />
                      </button>
                      <button
                        type="button"
                        className="car-star-btn danger"
                        onClick={() => onDeleteLandmark(l)}
                        aria-label="Remove landmark"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="car-card-bottom">
                    <span
                      className={`rarity-pill ${rarityClassName(l.rarityTier)}`}
                    >
                      {l.rarityTier.toUpperCase()}
                    </span>
                    <span className="car-card-price">
                      +{l.discoveryPoints.toLocaleString()} PTS
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : section === 'trophies' ? (
        /* TROPHIES: MILESTONES (BRONZE–PLATINUM) + MODERN BRANDS + RETRO & CLASSICS */
        <div className="trophies-section">
          <div
            className="trophy-subtoggle-row three-col"
            role="tablist"
            aria-label="Trophy categories"
          >
            <button
              type="button"
              id="subtab-trophies-milestones"
              role="tab"
              aria-selected={trophySubTab === 'milestones'}
              className={`trophy-subtoggle-pill ${
                trophySubTab === 'milestones' ? 'active' : ''
              }`}
              onClick={() => setTrophySubTab('milestones')}
            >
              <Award size={13} /> Ranks ({milestoneProgress.unlockedCount})
            </button>
            <button
              type="button"
              id="subtab-trophies-modern"
              role="tab"
              aria-selected={trophySubTab === 'modern'}
              className={`trophy-subtoggle-pill ${
                trophySubTab === 'modern' ? 'active' : ''
              }`}
              onClick={() => setTrophySubTab('modern')}
            >
              <Trophy size={13} /> Brands ({unlockedBrands.length})
            </button>
            <button
              type="button"
              id="subtab-trophies-retro"
              role="tab"
              aria-selected={trophySubTab === 'retro'}
              className={`trophy-subtoggle-pill ${
                trophySubTab === 'retro' ? 'active' : ''
              }`}
              onClick={() => setTrophySubTab('retro')}
            >
              <Sparkles size={13} /> Retro ({retroProgress.unlockedCount})
            </button>
          </div>

          {trophySubTab === 'milestones' ? (
            <>
              {/* Score + Bronze / Silver / Gold / Platinum Summary Card */}
              <section className="milestone-summary-card">
                <div className="milestone-summary-top">
                  <div>
                    <span className="garage-eyebrow">SPOTTER SCORE</span>
                    <div className="milestone-score-num">
                      {milestoneProgress.earnedPoints} / {milestoneProgress.totalPoints}{' '}
                      <span style={{ fontSize: 13, color: '#6af6ff' }}>PTS</span>
                    </div>
                  </div>
                  <span className="milestone-score-sub">
                    Tap any rank to preview pop-up
                  </span>
                </div>

                <div className="milestone-rank-strip">
                  {(['bronze', 'silver', 'gold', 'platinum'] as AchievementRank[]).map(
                    (rank) => {
                      const rc = milestoneProgress.rankCounts[rank];
                      const sampleForRank =
                        milestoneProgress.all.find(
                          (m) => m.def.rank === rank && m.unlocked
                        ) || milestoneProgress.all.find((m) => m.def.rank === rank);
                      return (
                        <button
                          key={rank}
                          type="button"
                          className="milestone-rank-pill"
                          onClick={() => {
                            if (onPreviewAchievement && sampleForRank) {
                              onPreviewAchievement(milestoneToToast(sampleForRank));
                            }
                          }}
                          title={`Preview ${RANK_META[rank].label} achievement pop-up`}
                        >
                          <span className={`milestone-rank-dot rank-${rank}`}>
                            <RankMedalIcon rank={rank} size={12} />
                          </span>
                          <strong>
                            {rc.unlocked}/{rc.total}
                          </strong>
                          <span className={`rank-badge rank-${rank}`}>
                            {RANK_META[rank].label}
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
              </section>

              {/* Four Tiered Achievement Tracks */}
              {milestoneProgress.tracks.map((track) => (
                <div key={track.id} className="trophy-group">
                  <h2 className="trophy-group-heading">
                    {track.title} ({track.unlockedCount}/{track.items.length})
                  </h2>
                  <div className="milestone-track-list">
                    {track.items.map((item) => {
                      const fillClass =
                        item.def.rank === 'gold'
                          ? 'fill-gold'
                          : item.def.rank === 'platinum'
                          ? 'fill-platinum'
                          : item.def.rank === 'silver'
                          ? 'fill-silver'
                          : 'fill-bronze';
                      return (
                        <button
                          key={item.def.id}
                          type="button"
                          className={`milestone-row-card rank-${item.def.rank} ${
                            item.unlocked ? 'unlocked' : ''
                          }`}
                          onClick={() => {
                            if (onPreviewAchievement) {
                              onPreviewAchievement(milestoneToToast(item));
                            }
                          }}
                        >
                          <span
                            className={`milestone-medal rank-${item.def.rank} ${
                              item.unlocked ? 'unlocked' : ''
                            }`}
                          >
                            <RankMedalIcon rank={item.def.rank} size={18} />
                          </span>

                          <div className="milestone-row-body">
                            <div className="milestone-row-top">
                              <span className="milestone-row-title-group">
                                <span className="milestone-row-title">
                                  {item.def.title}
                                </span>
                                <span className={`rank-badge rank-${item.def.rank}`}>
                                  {RANK_META[item.def.rank].label}
                                </span>
                              </span>
                              <span className="milestone-row-count">
                                {item.unlocked
                                  ? `+${item.def.points} PTS`
                                  : `${item.current}/${item.target}`}
                              </span>
                            </div>

                            <p className="milestone-row-desc">
                              {item.def.description}
                            </p>

                            <div className="oneui-bar-track" style={{ marginTop: 4 }}>
                              <div
                                className={`oneui-bar-fill ${fillClass}`}
                                style={{ width: `${item.percent}%` }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </>
          ) : trophySubTab === 'modern' ? (
            <>
              {unlockedBrands.length > 0 && (
                <div className="trophy-group">
                  <h2 className="trophy-group-heading">Unlocked Mastery</h2>
                  <div className="trophy-grid">
                    {unlockedBrands.map((b) => (
                      <button
                        key={b.def.id}
                        type="button"
                        className="trophy-card unlocked"
                        onClick={() => setActiveChecklistBrandId(b.def.id)}
                      >
                        <div className="trophy-card-top">
                          <span className="trophy-emblem unlocked">
                            <Trophy size={18} />
                          </span>
                          <span className="trophy-pct-pill unlocked">100%</span>
                        </div>
                        <h3 className="trophy-card-brand">{b.def.brand}</h3>
                        <p className="trophy-card-title">{b.def.achievementTitle}</p>
                        <span className="trophy-card-count">
                          All {b.totalCount} USA models scanned
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {inProgressBrands.length > 0 && (
                <div className="trophy-group">
                  <h2 className="trophy-group-heading">In Progress</h2>
                  <div className="trophy-grid">
                    {inProgressBrands.map((b) => (
                      <button
                        key={b.def.id}
                        type="button"
                        className="trophy-card"
                        onClick={() => setActiveChecklistBrandId(b.def.id)}
                      >
                        <div className="trophy-card-top">
                          <span className="trophy-emblem">
                            <Award size={18} />
                          </span>
                          <span className="trophy-pct-pill">
                            {b.scannedCount}/{b.totalCount}
                          </span>
                        </div>
                        <h3 className="trophy-card-brand">{b.def.brand}</h3>
                        <p className="trophy-card-title">{b.def.achievementTitle}</p>
                        <div className="oneui-bar-track" style={{ marginTop: 8 }}>
                          <div
                            className="oneui-bar-fill"
                            style={{ width: `${b.percent}%` }}
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {unlockedBrands.length === 0 && inProgressBrands.length === 0 && (
                <section className="oneui-empty-squircle">
                  <div className="empty-badge-circle">
                    <Trophy size={26} />
                  </div>
                  <h2>Start a Brand Mastery Hunt</h2>
                  <p>
                    Scan every USA model from any car brand—like all 4 MINI models or
                    all 5 Teslas—to unlock its Mastery Trophy.
                  </p>
                  <button
                    type="button"
                    className="oneui-cta-primary"
                    onClick={onBackToScanner}
                  >
                    Open Scanner
                  </button>
                </section>
              )}

              <div className="trophy-group">
                <div className="trophy-group-header-row">
                  <h2 className="trophy-group-heading">
                    All USA Brand Checklists ({allBrandProgress.length})
                  </h2>
                  <button
                    type="button"
                    className="text-link-blue"
                    onClick={() => setShowAllBrands((s) => !s)}
                  >
                    {showAllBrands ? 'Hide' : 'Browse All'}
                  </button>
                </div>

                {showAllBrands && (
                  <div className="trophy-grid">
                    {allBrandProgress.map((b) => (
                      <button
                        key={b.def.id}
                        type="button"
                        className={`trophy-card ${b.unlocked ? 'unlocked' : ''}`}
                        onClick={() => setActiveChecklistBrandId(b.def.id)}
                      >
                        <div className="trophy-card-top">
                          <span className="trophy-card-brand">{b.def.brand}</span>
                          <span
                            className={`trophy-pct-pill ${
                              b.unlocked ? 'unlocked' : ''
                            }`}
                          >
                            {b.scannedCount}/{b.totalCount}
                          </span>
                        </div>
                        <p className="trophy-card-title">{b.def.achievementTitle}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Era & Decade Milestones */}
              <div className="trophy-group">
                <h2 className="trophy-group-heading">
                  Era &amp; Decade Milestones ({retroProgress.eras.filter((e) => e.unlocked).length}/
                  {retroProgress.eras.length})
                </h2>
                <div className="trophy-grid">
                  {retroProgress.eras.map((era) => (
                    <button
                      key={era.def.id}
                      type="button"
                      className={`trophy-card retro-card ${
                        era.unlocked ? 'unlocked' : ''
                      }`}
                      onClick={() => setActiveRetroId(era.def.id)}
                    >
                      <div className="trophy-card-top">
                        <span
                          className={`trophy-emblem ${
                            era.unlocked ? 'unlocked' : ''
                          }`}
                        >
                          {era.unlocked ? <Trophy size={18} /> : <Clock size={18} />}
                        </span>
                        <span
                          className={`trophy-pct-pill ${
                            era.unlocked ? 'unlocked' : ''
                          }`}
                        >
                          {era.unlocked
                            ? '100%'
                            : `${era.scannedCount}/${era.totalCount}`}
                        </span>
                      </div>
                      <h3 className="trophy-card-brand">{era.def.eraLabel}</h3>
                      <p className="trophy-card-title">
                        {era.def.achievementTitle}
                      </p>
                      <div className="oneui-bar-track" style={{ marginTop: 8 }}>
                        <div
                          className={`oneui-bar-fill ${
                            era.unlocked ? 'fill-gold' : ''
                          }`}
                          style={{ width: `${era.percent}%` }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Curated Classic Collector Sets */}
              <div className="trophy-group">
                <h2 className="trophy-group-heading">
                  Curated Classic Sets ({retroProgress.sets.filter((s) => s.unlocked).length}/
                  {retroProgress.sets.length})
                </h2>
                <div className="trophy-grid">
                  {retroProgress.sets.map((set) => (
                    <button
                      key={set.def.id}
                      type="button"
                      className={`trophy-card retro-card ${
                        set.unlocked ? 'unlocked' : ''
                      }`}
                      onClick={() => setActiveRetroId(set.def.id)}
                    >
                      <div className="trophy-card-top">
                        <span
                          className={`trophy-emblem ${
                            set.unlocked ? 'unlocked' : ''
                          }`}
                        >
                          {set.unlocked ? <Trophy size={18} /> : <Award size={18} />}
                        </span>
                        <span
                          className={`trophy-pct-pill ${
                            set.unlocked ? 'unlocked' : ''
                          }`}
                        >
                          {set.unlocked
                            ? '100%'
                            : `${set.scannedCount}/${set.totalCount}`}
                        </span>
                      </div>
                      <h3 className="trophy-card-brand">{set.def.categoryLabel}</h3>
                      <p className="trophy-card-title">
                        {set.def.achievementTitle}
                      </p>
                      <div className="oneui-bar-track" style={{ marginTop: 8 }}>
                        <div
                          className={`oneui-bar-fill ${
                            set.unlocked ? 'fill-gold' : ''
                          }`}
                          style={{ width: `${set.percent}%` }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        /* FRIENDS & UNIQUE FRIEND CODE TAB */
        <div className="friends-section">
          {/* Your Friend Code & Share Garage Card */}
          <section className="friend-code-hero-card">
            <div className="friend-code-hero-top">
              <div>
                <span className="garage-eyebrow">YOUR UNIQUE FRIEND CODE</span>
                <div className="friend-code-display">
                  {userProfile?.friendCode || 'Generating...'}
                </div>
              </div>
              <button
                type="button"
                id="btn-copy-friend-code"
                className="oneui-pill-glass-sm"
                onClick={handleCopyFriendCode}
                disabled={!userProfile?.friendCode}
              >
                {copiedCode ? (
                  <>
                    <Check size={13} /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={13} /> Copy Code
                  </>
                )}
              </button>
            </div>
            <p className="friend-code-help">
              Share your code or Garage link so friends can track your latest car
              scans, total fleet value, and download CrankIt! if they don&apos;t
              have it yet.
            </p>
            <div className="friend-code-actions">
              <button
                type="button"
                className="oneui-cta-primary"
                onClick={handleShareMyGarage}
                disabled={!userProfile}
              >
                <Share2 size={16} /> Share My Garage
              </button>
              {userProfile && (
                <button
                  type="button"
                  className="oneui-pill-glass-lg"
                  onClick={() => setInspectingProfile(userProfile)}
                >
                  Preview
                </button>
              )}
            </div>
          </section>

          {/* Add a Friend by Code */}
          <section className="add-friend-card">
            <h2 className="trophy-group-heading">Add a Friend by Code</h2>
            <form onSubmit={handleSubmitFriendCode} className="lookup-form">
              <div className="lookup-input-wrap">
                <UserPlus size={15} />
                <input
                  id="input-friend-code"
                  type="text"
                  value={friendCodeDraft}
                  onChange={(e) => setFriendCodeDraft(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. CRK-7K9P2X)"
                  maxLength={12}
                  autoCapitalize="characters"
                  autoCorrect="off"
                />
              </div>
              <button
                type="submit"
                id="btn-submit-friend-code"
                className="btn-amber-sm"
                disabled={addingFriend || !friendCodeDraft.trim()}
              >
                {addingFriend ? 'Adding...' : 'Add'}
              </button>
            </form>
            {friendFeedback && (
              <p
                className={`friend-feedback-msg ${
                  friendFeedback.ok ? 'ok' : 'err'
                }`}
              >
                {friendFeedback.text}
              </p>
            )}
          </section>

          {/* Recent Scans Across Friends */}
          {recentFriendFeed.length > 0 && (
            <div className="trophy-group">
              <h2 className="trophy-group-heading">
                Recent Friend Scans ({recentFriendFeed.length})
              </h2>
              <div className="public-recent-list">
                {recentFriendFeed.map(({ friend, car }) => (
                  <button
                    key={`${friend.uid}-${car.id}`}
                    type="button"
                    className="public-recent-card clickable"
                    onClick={() => setInspectingProfile(friend)}
                  >
                    <div className="public-recent-thumb-wrap stock-catalog-thumb">
                      <StockCarImage
                        make={car.make}
                        model={car.model}
                        year={car.year}
                        alt={`${car.year} ${car.make} ${car.model}`}
                        className="car-card-thumb"
                        iconSize={18}
                      />
                    </div>
                    <div className="public-recent-body">
                      <span className="friend-feed-byline">
                        {friend.displayName} spotted
                      </span>
                      <div className="public-recent-top">
                        <strong>
                          {car.year} {car.make} {car.model}
                        </strong>
                        <span
                          className={`rarity-pill ${rarityClassName(
                            car.rarityTier
                          )}`}
                        >
                          {car.rarityTier.toUpperCase()}
                        </span>
                      </div>
                      <span className="public-recent-meta">
                        {formatCompactUsd(car.estimatedMarketValue)} ·{' '}
                        {car.horsepower} HP
                        {car.scanLocationName ? ` · ${car.scanLocationName}` : ''}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Friends Collection Leaderboard */}
          <div className="trophy-group">
            <h2 className="trophy-group-heading">
              Friends Collections ({sortedFriends.length})
            </h2>
            {sortedFriends.length === 0 ? (
              <section className="oneui-empty-squircle">
                <div className="empty-badge-circle">
                  <Users size={26} />
                </div>
                <h2>No Friends Linked Yet</h2>
                <p>
                  Enter a friend&apos;s code above or tap{' '}
                  <strong>Share My Garage</strong> to send them your profile
                  link and app download.
                </p>
              </section>
            ) : (
              <div className="friends-list">
                {sortedFriends.map((friend) => (
                  <article
                    key={friend.uid}
                    className="friend-fleet-card"
                    onClick={() => setInspectingProfile(friend)}
                  >
                    {friend.photoURL ? (
                      <img
                        src={friend.photoURL}
                        alt={friend.displayName}
                        className="friend-fleet-avatar"
                      />
                    ) : (
                      <span className="friend-fleet-avatar fallback">
                        {friend.displayName[0]?.toUpperCase() || 'F'}
                      </span>
                    )}
                    <div className="friend-fleet-body">
                      <div className="friend-fleet-top">
                        <strong>{friend.displayName}</strong>
                        <span className="friend-code-chip">
                          {friend.friendCode}
                        </span>
                      </div>
                      <span className="friend-fleet-stats">
                        {friend.vehicleCount} cars · {friend.trophiesUnlocked}{' '}
                        trophies · {formatUsd(friend.totalGarageValue)}
                      </span>
                      {friend.recentVehicles[0] && (
                        <span className="friend-fleet-latest">
                          Latest: {friend.recentVehicles[0].year}{' '}
                          {friend.recentVehicles[0].make}{' '}
                          {friend.recentVehicles[0].model}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="car-star-btn danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveFriend(friend.uid);
                      }}
                      aria-label={`Remove ${friend.displayName}`}
                      title="Remove friend"
                    >
                      <Trash2 size={15} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {selectedVehicle && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedVehicle(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <ReadoutCard
              vehicle={selectedVehicle}
              isSaving={false}
              isSaved={true}
              onClose={() => setSelectedVehicle(null)}
              mode="modal"
            />
          </div>
        </div>
      )}

      {selectedLandmark && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedLandmark(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <LandmarkReadoutCard
              landmark={selectedLandmark}
              isSaving={false}
              isSaved={true}
              onClose={() => setSelectedLandmark(null)}
              mode="modal"
            />
          </div>
        </div>
      )}

      {activeChecklist && (
        <BrandChecklistModal
          progress={activeChecklist}
          onSelectVehicle={(v) => setSelectedVehicle(v)}
          onClose={() => setActiveChecklistBrandId(null)}
        />
      )}

      {activeRetro && (
        <RetroChecklistModal
          progress={activeRetro}
          onSelectVehicle={(v) => setSelectedVehicle(v)}
          onClose={() => setActiveRetroId(null)}
        />
      )}

      {inspectingProfile && (
        <PublicGarageModal
          profile={inspectingProfile}
          isOwnProfile={inspectingProfile.uid === user?.uid}
          isAlreadyFriend={friendProfiles.some(
            (f) => f.uid === inspectingProfile.uid
          )}
          isSignedIn={Boolean(user)}
          onClose={() => setInspectingProfile(null)}
        />
      )}
    </main>
  );
};
