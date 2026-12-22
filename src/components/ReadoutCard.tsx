import React, { useState } from 'react';
import {
  BadgeCheck,
  Banknote,
  Bookmark,
  Camera,
  Check,
  FileText,
  Gauge,
  KeyRound,
  MapPin,
  Maximize2,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { VehicleTelemetry } from '../types';
import {
  formatCompactUsd,
  formatUsd,
  rarityClassName,
  securityTone,
} from '../utils/format';
import { CollectorCardModal } from './CollectorCardModal';
import { StockCarImage } from './StockCarImage';

interface ReadoutCardProps {
  vehicle: VehicleTelemetry;
  isSaving: boolean;
  isSaved: boolean;
  onSave?: () => void;
  onScanNext?: () => void;
  onClose?: () => void;
  mode?: 'hud' | 'modal';
}

const STAT_ROWS: {
  key: keyof Pick<
    VehicleTelemetry,
    'speedBar' | 'accelBar' | 'handlingBar' | 'brakingBar'
  >;
  label: string;
}[] = [
  { key: 'speedBar', label: 'Speed' },
  { key: 'accelBar', label: 'Accel' },
  { key: 'handlingBar', label: 'Handling' },
  { key: 'brakingBar', label: 'Braking' },
];

export const ReadoutCard: React.FC<ReadoutCardProps> = ({
  vehicle,
  isSaving,
  isSaved,
  onSave,
  onScanNext,
  onClose,
  mode = 'hud',
}) => {
  const [shareOpen, setShareOpen] = useState(false);
  const [photoExpanded, setPhotoExpanded] = useState(false);

  const shareText = [
    `CrankIt! // ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.trim})`,
    `Market Value: ${formatUsd(vehicle.estimatedMarketValue)} (${formatCompactUsd(vehicle.estimatedValueLow)} - ${formatCompactUsd(vehicle.estimatedValueHigh)})`,
    `Rarity: ${vehicle.rarityTier} | GTA Match: ${vehicle.gtaCounterpart}`,
    `Specs: ${vehicle.horsepower} HP | 0-60 ${vehicle.zeroToSixty} | Top ${vehicle.topSpeedMph} MPH | ${vehicle.drivetrain}`,
    `Telemetry: Access ${vehicle.access} | Security ${vehicle.security} | Tracker ${vehicle.tracker}`,
    vehicle.scanLocationName ? `Spotted At: ${vehicle.scanLocationName}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const accessTone = securityTone(vehicle.access);
  const securityClass = securityTone(vehicle.security);
  const trackerTone = securityTone(vehicle.tracker);

  return (
    <section
      className={`oneui-sheet ${mode === 'modal' ? 'oneui-sheet-modal' : ''}`}
      aria-label="Vehicle Scan Readout"
    >
      <div className="sheet-handle" aria-hidden="true" />

      <div className="sheet-header">
        <div className="sheet-header-left">
          <div className="sheet-badges">
            <span className="ai-lock-badge">
              <Sparkles size={13} />
              Target Locked
            </span>
            <span className={`rarity-pill ${rarityClassName(vehicle.rarityTier)}`}>
              {vehicle.rarityTier.toUpperCase()}
            </span>
          </div>

          <h2 className="sheet-title">
            {vehicle.make} {vehicle.model}
          </h2>
          <p className="sheet-subtitle">
            {vehicle.year} · {vehicle.trim} ·{' '}
            <span className="sheet-gta-tag">GTA: {vehicle.gtaCounterpart}</span>
          </p>
        </div>

        <div className="sheet-header-right">
          <div className="sheet-thumb-wrap">
            <StockCarImage
              make={vehicle.make}
              model={vehicle.model}
              year={vehicle.year}
              bodyType={vehicle.bodyType}
              alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
              className="sheet-thumb"
              iconSize={18}
            />
          </div>
          {mode === 'modal' && onClose && (
            <button
              type="button"
              id="btn-close-readout"
              className="glass-circle-sm"
              onClick={onClose}
              aria-label="Close readout"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Valuation Squircle Card */}
      <div className="valuation-squircle">
        <div className="val-main">
          <span className="val-hero">
            {formatUsd(vehicle.estimatedMarketValue)}
          </span>
          <span className="val-caption">
            Est. Market Value · {formatCompactUsd(vehicle.estimatedValueLow)} –{' '}
            {formatCompactUsd(vehicle.estimatedValueHigh)}
          </span>
        </div>

        <div className="val-side">
          <div className="val-side-row">
            <span className="val-side-label">
              <Banknote size={13} /> Sell
            </span>
            <span className="val-side-num">
              {formatUsd(vehicle.gtaSellValue)}
            </span>
          </div>
          <div className="val-side-row">
            <span className="val-side-label">
              <FileText size={13} /> Register
            </span>
            <span className="val-side-num">
              {formatUsd(vehicle.registrationCost)}
            </span>
          </div>
        </div>
      </div>

      {vehicle.scanLocationName && (
        <div className="geotag-stat-strip">
          <span className="geotag-stat-left">
            <MapPin size={14} className="geotag-pin-icon" />
            <span className="geotag-stat-text">
              Spotted at <strong>{vehicle.scanLocationName}</strong>
            </span>
          </span>
          {typeof vehicle.scanLat === 'number' &&
            typeof vehicle.scanLng === 'number' && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${vehicle.scanLat},${vehicle.scanLng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="geotag-map-link"
              >
                Map
              </a>
            )}
        </div>
      )}

      {/* 2x2 One UI Squircle Status Tiles */}
      <div className="status-tiles-grid">
        <div className="status-tile">
          <span className={`tile-icon tone-${accessTone}`}>
            <KeyRound size={15} />
          </span>
          <div className="tile-text">
            <span className="tile-k">Access</span>
            <span className="tile-v">{vehicle.access}</span>
          </div>
        </div>

        <div className="status-tile">
          <span className={`tile-icon tone-${securityClass}`}>
            <Shield size={15} />
          </span>
          <div className="tile-text">
            <span className="tile-k">Security</span>
            <span className="tile-v">{vehicle.security}</span>
          </div>
        </div>

        <div className="status-tile">
          <span className={`tile-icon tone-${trackerTone}`}>
            <MapPin size={15} />
          </span>
          <div className="tile-text">
            <span className="tile-k">Tracker</span>
            <span className={`tile-v tone-${trackerTone}`}>
              {vehicle.tracker}
            </span>
          </div>
        </div>

        <div className="status-tile">
          <span className="tile-icon tone-neutral">
            <BadgeCheck size={15} />
          </span>
          <div className="tile-text">
            <span className="tile-k">Condition</span>
            <span className="tile-v">
              {vehicle.conditionPct}% · {vehicle.seats} Seats
            </span>
          </div>
        </div>
      </div>

      {/* Samsung Health-Style Smooth Pill Bars */}
      <div className="oneui-bars">
        {STAT_ROWS.map((row) => {
          const val = vehicle[row.key];
          const pct = Math.min(100, Math.max(0, (val / 10) * 100));
          return (
            <div key={row.key} className="oneui-bar-row">
              <span className="oneui-bar-label">{row.label}</span>
              <div className="oneui-bar-track" aria-hidden="true">
                <div className="oneui-bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <span className="oneui-bar-num">{val.toFixed(1)}</span>
            </div>
          );
        })}
      </div>

      {/* Compact Spec Pill Row */}
      <div className="spec-pills-row">
        <span className="spec-pill">{vehicle.horsepower} HP</span>
        <span className="spec-pill">{vehicle.zeroToSixty}</span>
        <span className="spec-pill">{vehicle.topSpeedMph} MPH</span>
        <span className="spec-pill">{vehicle.drivetrain}</span>
      </div>

      <div className="sheet-meta-strip">
        <span className="sheet-meta-item">
          <Gauge size={13} /> {vehicle.engine}
        </span>
        <span className="sheet-meta-item">
          <Wrench size={13} /> {vehicle.modSpecialist}
        </span>
      </div>

      {vehicle.streetNotes && (
        <p className="sheet-notes">{vehicle.streetNotes}</p>
      )}

      {/* One UI Pill CTA + Circular Glass Secondary Actions */}
      <div className="sheet-actions">
        {onSave && (
          <button
            type="button"
            id="btn-save-garage"
            className={`oneui-cta-primary ${isSaved ? 'saved' : ''}`}
            onClick={onSave}
            disabled={isSaving || isSaved}
          >
            {isSaved ? (
              <>
                <Check size={18} /> Saved to Garage
              </>
            ) : isSaving ? (
              'Saving...'
            ) : (
              <>
                <Bookmark size={17} /> Save to Garage
              </>
            )}
          </button>
        )}

        <button
          type="button"
          id="btn-share-spec"
          className="glass-circle-action"
          onClick={() => setShareOpen(true)}
          aria-label="Share Collector Card"
          title="Share Collector Card"
        >
          <Share2 size={18} />
        </button>

        {onScanNext && (
          <button
            type="button"
            id="btn-scan-next"
            className="glass-circle-action"
            onClick={onScanNext}
            aria-label="Scan next vehicle"
            title="Scan Next"
          >
            <RotateCcw size={18} />
          </button>
        )}
      </div>

      {/* User's Actual Spotted Photo at the Bottom of Stats */}
      {vehicle.thumbnailDataUrl && (
        <div className="spotted-photo-section">
          <div className="spotted-photo-header">
            <span className="spotted-photo-label">
              <Camera size={13} /> YOUR SPOTTED PHOTO
            </span>
            <button
              type="button"
              className="spotted-photo-expand-btn"
              onClick={() => setPhotoExpanded(true)}
              aria-label="View full spotted photo"
            >
              <Maximize2 size={12} /> Full View
            </button>
          </div>
          <button
            type="button"
            className="spotted-photo-frame"
            onClick={() => setPhotoExpanded(true)}
            aria-label={`Inspect your captured photo of ${vehicle.year} ${vehicle.make} ${vehicle.model}`}
          >
            <img
              src={vehicle.thumbnailDataUrl}
              alt={`Your spotted photo of ${vehicle.year} ${vehicle.make} ${vehicle.model}`}
              className="spotted-photo-img"
            />
          </button>
        </div>
      )}

      {photoExpanded && vehicle.thumbnailDataUrl && (
        <div
          className="spotted-lightbox-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setPhotoExpanded(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Spotted photo full view"
        >
          <div
            className="spotted-lightbox-inner"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="spotted-lightbox-close"
              onClick={() => setPhotoExpanded(false)}
              aria-label="Close full photo"
            >
              <X size={20} />
            </button>
            <img
              src={vehicle.thumbnailDataUrl}
              alt={`Spotted ${vehicle.year} ${vehicle.make} ${vehicle.model}`}
              className="spotted-lightbox-img"
            />
            <div className="spotted-lightbox-caption">
              <strong>
                {vehicle.year} {vehicle.make} {vehicle.model}
              </strong>
              {vehicle.scanLocationName && (
                <span>
                  <MapPin size={12} /> {vehicle.scanLocationName}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {shareOpen && (
        <CollectorCardModal
          vehicle={vehicle}
          shareText={shareText}
          onClose={() => setShareOpen(false)}
        />
      )}
    </section>
  );
};
