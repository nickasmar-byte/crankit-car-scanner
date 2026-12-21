import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Car,
  ExternalLink,
  Landmark,
  LogOut,
  MapPin,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AuthPopupFallback,
  RarityTier,
  SavedLandmark,
  SavedVehicle,
} from '../types';
import {
  computeAllBrandProgress,
  computeBrandProgressForMake,
  type BrandAchievementProgress,
} from '../data/usBrandModels';
import { formatUsd, rarityClassName } from '../utils/format';
import { triggerHaptic } from '../sound';
import { ReadoutCard } from './ReadoutCard';
import { LandmarkReadoutCard } from './LandmarkReadoutCard';
import { BrandChecklistModal } from './BrandChecklistModal';

interface GarageViewProps {
  user: User | null;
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

type SectionKey = 'vehicles' | 'landmarks' | 'trophies';
type FilterKey = 'all' | 'starred' | 'exotic' | 'muscle' | 'utility';
type SortKey = 'newest' | 'value' | 'speed';

const LONG_PRESS_MS = 450;

export const GarageView: React.FC<GarageViewProps> = ({
  user,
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
  onBackToScanner,
}) => {
  const [section, setSection] = useState<SectionKey>('vehicles');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [selectedVehicle, setSelectedVehicle] = useState<SavedVehicle | null>(null);
  const [selectedLandmark, setSelectedLandmark] = useState<SavedLandmark | null>(null);
  const [activeChecklistBrandId, setActiveChecklistBrandId] = useState<string | null>(null);
  const [pressingCardId, setPressingCardId] = useState<string | null>(null);
  const [showAllBrands, setShowAllBrands] = useState<boolean>(false);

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

  const activeChecklist: BrandAchievementProgress | null = useMemo(() => {
    if (!activeChecklistBrandId) return null;
    return allBrandProgress.find((b) => b.def.id === activeChecklistBrandId) || null;
  }, [activeChecklistBrandId, allBrandProgress]);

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
          <div className="garage-top-spacer" />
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

        <div className="garage-viewing-title">
          <h1 className="oneui-page-title">
            {section === 'vehicles'
              ? 'My Garage'
              : section === 'landmarks'
              ? 'Landmarks'
              : 'Trophies'}
          </h1>
          <p className="oneui-page-subtitle">
            {!user
              ? 'Sign in to sync scanned vehicles, landmarks & brand achievements'
              : section === 'vehicles'
              ? `${vehicles.length} ${
                  vehicles.length === 1 ? 'vehicle' : 'vehicles'
                } · ${formatUsd(totalValue)} total fleet value`
              : section === 'landmarks'
              ? `${landmarks.length} ${
                  landmarks.length === 1 ? 'landmark' : 'landmarks'
                } discovered · ${totalPoints.toLocaleString()} PTS`
              : `${unlockedBrands.length} of ${allBrandProgress.length} USA brands mastered`}
          </p>
        </div>

        {user && (
          <div className="garage-segment-row">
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
              <Trophy size={14} /> Trophies ({unlockedBrands.length})
            </button>
          </div>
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
            <div className="oneui-filter-scroll">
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
            </div>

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
                    <div className="car-card-thumb-wrap">
                      {v.thumbnailDataUrl ? (
                        <img
                          src={v.thumbnailDataUrl}
                          alt={`${v.year} ${v.make} ${v.model}`}
                          className="car-card-thumb"
                        />
                      ) : (
                        <div className="car-card-placeholder">
                          <Car size={24} />
                        </div>
                      )}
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
      ) : (
        /* TROPHIES & USA BRAND CHECKLISTS TAB */
        <div className="trophies-section">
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
    </main>
  );
};
