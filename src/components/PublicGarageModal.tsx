import React from 'react';
import {
  Award,
  Car,
  Check,
  Download,
  Landmark,
  MapPin,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types';
import { formatCompactUsd, formatUsd, rarityClassName } from '../utils/format';
import { APK_DOWNLOAD_URL } from '../utils/social';

interface PublicGarageModalProps {
  profile: UserProfile | null;
  loading?: boolean;
  errorMsg?: string | null;
  isOwnProfile?: boolean;
  isAlreadyFriend?: boolean;
  isSignedIn?: boolean;
  addingFriend?: boolean;
  onAddFriend?: (code: string) => void;
  onSignIn?: () => void;
  onClose: () => void;
}

export const PublicGarageModal: React.FC<PublicGarageModalProps> = ({
  profile,
  loading = false,
  errorMsg = null,
  isOwnProfile = false,
  isAlreadyFriend = false,
  isSignedIn = false,
  addingFriend = false,
  onAddFriend,
  onSignIn,
  onClose,
}) => {
  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="CrankIt! Garage Profile"
    >
      <div
        className="modal-sheet modal-compact public-garage-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="garage-eyebrow">CRANKIT! GARAGE PROFILE</span>
            <h2 className="modal-title">
              {loading
                ? 'Loading Garage...'
                : profile
                ? `${profile.displayName}'s Garage`
                : 'Garage Not Found'}
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn-subtle"
            onClick={onClose}
            aria-label="Close profile"
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div className="garage-loading">Fetching spotter fleet...</div>
        ) : errorMsg || !profile ? (
          <div className="modal-alert">
            {errorMsg || 'This Garage profile is private or the friend code was not found.'}
          </div>
        ) : (
          <>
            {/* Profile Hero Strip */}
            <div className="public-profile-hero">
              {profile.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  className="public-profile-avatar"
                />
              ) : (
                <span className="public-profile-avatar fallback">
                  {profile.displayName[0]?.toUpperCase() || 'C'}
                </span>
              )}

              <div className="public-profile-info">
                <div className="public-profile-name-row">
                  <strong>{profile.displayName}</strong>
                  <span className="friend-code-chip">{profile.friendCode}</span>
                </div>
                <span className="public-profile-val">
                  Fleet Value: <strong>{formatUsd(profile.totalGarageValue)}</strong>
                </span>
              </div>
            </div>

            {/* Summary Stat Pills */}
            <div className="public-stats-row">
              <div className="public-stat-box">
                <Car size={14} className="geotag-pin-icon" />
                <strong>{profile.vehicleCount}</strong>
                <span>Cars</span>
              </div>
              <div className="public-stat-box">
                <Landmark size={14} className="geotag-pin-icon" />
                <strong>{profile.landmarkCount}</strong>
                <span>Landmarks</span>
              </div>
              <div className="public-stat-box">
                <Trophy size={14} className="tone-warn" />
                <strong>{profile.trophiesUnlocked}</strong>
                <span>Trophies</span>
              </div>
            </div>

            {/* Mastered Brands */}
            {profile.masteredBrands.length > 0 && (
              <div className="mastered-chip-row">
                {profile.masteredBrands.map((brand) => (
                  <span key={brand} className="brand-progress-pill mastered">
                    <Award size={11} /> {brand} Master
                  </span>
                ))}
              </div>
            )}

            {/* Add Friend CTA */}
            {!isOwnProfile && onAddFriend && (
              <div className="public-friend-action-row">
                {isAlreadyFriend ? (
                  <button
                    type="button"
                    className="oneui-cta-primary saved"
                    disabled
                  >
                    <Check size={17} /> Friends on CrankIt!
                  </button>
                ) : isSignedIn ? (
                  <button
                    type="button"
                    id="btn-add-friend-from-profile"
                    className="oneui-cta-primary"
                    disabled={addingFriend}
                    onClick={() => onAddFriend(profile.friendCode)}
                  >
                    <UserPlus size={17} />
                    {addingFriend ? 'Adding Friend...' : 'Add Friend to Track Fleet'}
                  </button>
                ) : (
                  onSignIn && (
                    <button
                      type="button"
                      className="oneui-cta-primary"
                      onClick={onSignIn}
                    >
                      <UserPlus size={17} /> Sign in to Add Friend
                    </button>
                  )
                )}
              </div>
            )}

            {/* Recent Scanned Vehicles */}
            <h3 className="trophy-group-heading" style={{ marginTop: 14 }}>
              RECENTLY SCANNED ({profile.recentVehicles.length})
            </h3>

            {profile.recentVehicles.length === 0 ? (
              <p className="lookup-empty">No vehicles scanned yet.</p>
            ) : (
              <div className="public-recent-list">
                {profile.recentVehicles.map((car) => (
                  <div key={car.id} className="public-recent-card">
                    <div className="public-recent-thumb-wrap">
                      {car.thumbnailDataUrl ? (
                        <img
                          src={car.thumbnailDataUrl}
                          alt={`${car.year} ${car.make} ${car.model}`}
                          className="car-card-thumb"
                        />
                      ) : (
                        <div className="car-card-placeholder">
                          <Car size={18} />
                        </div>
                      )}
                    </div>
                    <div className="public-recent-body">
                      <div className="public-recent-top">
                        <strong>
                          {car.year} {car.make} {car.model}
                        </strong>
                        <span className={`rarity-pill ${rarityClassName(car.rarityTier)}`}>
                          {car.rarityTier.toUpperCase()}
                        </span>
                      </div>
                      <span className="public-recent-meta">
                        {formatCompactUsd(car.estimatedMarketValue)} · {car.horsepower} HP ·{' '}
                        {car.zeroToSixty}
                      </span>
                      {car.scanLocationName && (
                        <span className="car-card-location">
                          <MapPin size={10} />
                          <span>{car.scanLocationName}</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Get CrankIt! App Banner for recipients who don't have it yet */}
        <div className="get-app-banner">
          <div className="get-app-left">
            <img
              src="/icons/badge-64.png"
              alt=""
              className="brand-app-icon"
              width={32}
              height={32}
              aria-hidden="true"
            />
            <div>
              <strong>Don&apos;t have CrankIt! yet?</strong>
              <span>Scan real cars, geo-tag spots &amp; battle friends</span>
            </div>
          </div>
          <a
            href={APK_DOWNLOAD_URL}
            className="oneui-pill-blue-sm"
            download="CrankIt-v1.0.0.apk"
          >
            <Download size={13} /> Get App
          </a>
        </div>
      </div>
    </div>
  );
};
