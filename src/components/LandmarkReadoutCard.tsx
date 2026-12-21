import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Compass,
  ExternalLink,
  Landmark,
  MapPin,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { LandmarkTelemetry } from '../types';
import { rarityClassName } from '../utils/format';

interface LandmarkReadoutCardProps {
  landmark: LandmarkTelemetry;
  isSaving: boolean;
  isSaved: boolean;
  onSave?: () => void;
  onScanNext?: () => void;
  onClose?: () => void;
  mode?: 'hud' | 'modal';
}

function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${Math.round(meters)} m`;
}

export const LandmarkReadoutCard: React.FC<LandmarkReadoutCardProps> = ({
  landmark,
  isSaving,
  isSaved,
  onSave,
  onScanNext,
  onClose,
  mode = 'hud',
}) => {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const lines = [
      `CrankIt! LANDMARK // ${landmark.name}`,
      `Category: ${landmark.category} | Rarity: ${landmark.rarityTier.toUpperCase()}`,
      `Discovery Bounty: +${landmark.discoveryPoints.toLocaleString()} PTS | Distance: ${formatDistance(landmark.distanceMeters)}`,
      `Location: ${landmark.address}`,
      landmark.googleMapsUri ? `Maps: ${landmark.googleMapsUri}` : '',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unsupported
    }
  };

  return (
    <section
      className={`oneui-sheet ${mode === 'modal' ? 'oneui-sheet-modal' : ''}`}
      aria-label="Landmark Scan Readout"
    >
      <div className="sheet-handle" aria-hidden="true" />

      <div className="sheet-header">
        <div className="sheet-header-left">
          <div className="sheet-badges">
            <span className="ai-lock-badge">
              <Sparkles size={13} />
              {landmark.scanMethod === 'camera_gps'
                ? 'Landmark Verified'
                : 'GPS Proximity Lock'}
            </span>
            <span className={`rarity-pill ${rarityClassName(landmark.rarityTier)}`}>
              {landmark.rarityTier.toUpperCase()}
            </span>
          </div>

          <h2 className="sheet-title">{landmark.name}</h2>
          <p className="sheet-subtitle">
            {landmark.category} ·{' '}
            <span className="sheet-gta-tag">{landmark.address}</span>
          </p>
        </div>

        <div className="sheet-header-right">
          {landmark.thumbnailDataUrl && (
            <img
              src={landmark.thumbnailDataUrl}
              alt={landmark.name}
              className="sheet-thumb"
            />
          )}
          {mode === 'modal' && onClose && (
            <button
              type="button"
              id="btn-close-landmark"
              className="glass-circle-sm"
              onClick={onClose}
              aria-label="Close landmark readout"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Discovery Bounty Squircle */}
      <div className="valuation-squircle">
        <div className="val-main">
          <span className="val-hero">
            +{landmark.discoveryPoints.toLocaleString()} PTS
          </span>
          <span className="val-caption">
            CrankIt! Landmark Discovery Bounty
          </span>
        </div>

        <div className="val-side">
          <div className="val-side-row">
            <span className="val-side-label">
              <MapPin size={13} /> Range
            </span>
            <span className="val-side-num">
              {formatDistance(landmark.distanceMeters)}
            </span>
          </div>
          <div className="val-side-row">
            <span className="val-side-label">
              <Star size={13} /> Rating
            </span>
            <span className="val-side-num">
              {landmark.rating > 0
                ? `${landmark.rating.toFixed(1)} (${landmark.userRatingCount.toLocaleString()})`
                : 'Unrated'}
            </span>
          </div>
        </div>
      </div>

      {/* 2x2 Landmark Metadata Tiles */}
      <div className="status-tiles-grid">
        <div className="status-tile">
          <span className="tile-icon tone-neutral">
            <Clock size={15} />
          </span>
          <div className="tile-text">
            <span className="tile-k">Era</span>
            <span className="tile-v">{landmark.eraBuilt}</span>
          </div>
        </div>

        <div className="status-tile">
          <span className="tile-icon tone-safe">
            <Landmark size={15} />
          </span>
          <div className="tile-text">
            <span className="tile-k">Type</span>
            <span className="tile-v">{landmark.category}</span>
          </div>
        </div>

        <div className="status-tile">
          <span className="tile-icon tone-warn">
            <Compass size={15} />
          </span>
          <div className="tile-text">
            <span className="tile-k">Leonida Tag</span>
            <span className="tile-v">{landmark.gtaVibeTag}</span>
          </div>
        </div>

        <div className="status-tile">
          <span className="tile-icon ai-sparkle-tint">
            <Sparkles size={15} />
          </span>
          <div className="tile-text">
            <span className="tile-k">Verification</span>
            <span className="tile-v">
              {landmark.scanMethod === 'camera_gps' ? 'Camera + GPS' : 'GPS Check-In'}
            </span>
          </div>
        </div>
      </div>

      {landmark.spotterBrief && (
        <p className="sheet-notes">{landmark.spotterBrief}</p>
      )}

      <div className="landmark-attribution-row">
        <span className="maps-attrib">Place data via Google Maps</span>
        {landmark.googleMapsUri && (
          <a
            href={landmark.googleMapsUri}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link-blue"
          >
            Open in Google Maps <ExternalLink size={12} />
          </a>
        )}
      </div>

      <div className="sheet-actions">
        {onSave && (
          <button
            type="button"
            id="btn-save-landmark"
            className={`oneui-cta-primary ${isSaved ? 'saved' : ''}`}
            onClick={onSave}
            disabled={isSaving || isSaved}
          >
            {isSaved ? (
              <>
                <Check size={18} /> Saved Discovery
              </>
            ) : isSaving ? (
              'Saving...'
            ) : (
              <>
                <Bookmark size={17} /> Save Discovery
              </>
            )}
          </button>
        )}

        <button
          type="button"
          id="btn-share-landmark"
          className="glass-circle-action"
          onClick={handleShare}
          aria-label="Copy landmark discovery"
          title={copied ? 'Copied!' : 'Copy landmark discovery'}
        >
          {copied ? <Check size={18} /> : <Share2 size={18} />}
        </button>

        {onScanNext && (
          <button
            type="button"
            id="btn-landmark-next"
            className="glass-circle-action"
            onClick={onScanNext}
            aria-label="Back to scanner"
            title="Scan Next"
          >
            <RotateCcw size={18} />
          </button>
        )}
      </div>
    </section>
  );
};
