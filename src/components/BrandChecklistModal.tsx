import React from 'react';
import { Award, Check, Circle, Trophy, X } from 'lucide-react';
import type { BrandAchievementProgress } from '../data/usBrandModels';
import type { SavedVehicle } from '../types';
import { formatUsd } from '../utils/format';
import { StockCarImage } from './StockCarImage';

interface BrandChecklistModalProps {
  progress: BrandAchievementProgress;
  onSelectVehicle?: (vehicle: SavedVehicle) => void;
  onClose: () => void;
}

export const BrandChecklistModal: React.FC<BrandChecklistModalProps> = ({
  progress,
  onSelectVehicle,
  onClose,
}) => {
  const { def, scannedCount, totalCount, percent, unlocked, items } = progress;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${def.brand} USA Model Checklist`}
    >
      <div
        className="modal-sheet modal-compact checklist-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" aria-hidden="true" />

        <div className="modal-header">
          <div>
            <span className="garage-eyebrow">USA BRAND MASTERY</span>
            <h2 className="modal-title">{def.brand}</h2>
          </div>
          <button
            type="button"
            id="btn-close-checklist"
            className="icon-btn-subtle"
            onClick={onClose}
            aria-label="Close brand checklist"
          >
            <X size={18} />
          </button>
        </div>

        {/* Achievement Trophy Hero Squircle */}
        <div
          className={`trophy-hero-card ${unlocked ? 'unlocked' : ''}`}
        >
          <div className={`trophy-emblem ${unlocked ? 'unlocked' : ''}`}>
            {unlocked ? <Trophy size={22} /> : <Award size={22} />}
          </div>
          <div className="trophy-hero-copy">
            <span className="trophy-status-tag">
              {unlocked ? 'ACHIEVEMENT UNLOCKED' : 'IN PROGRESS'}
            </span>
            <h3 className="trophy-hero-title">{def.achievementTitle}</h3>
            <p className="trophy-hero-sub">
              {scannedCount} of {totalCount} USA models scanned ({percent}%)
            </p>
          </div>
        </div>

        {/* Smooth One UI Progress Bar */}
        <div className="checklist-progress-wrap">
          <div className="oneui-bar-track" aria-hidden="true">
            <div
              className={`oneui-bar-fill ${unlocked ? 'fill-gold' : ''}`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {/* Integrated Model Checklist */}
        <div className="checklist-items">
          {items.map((item) => {
            const sample = item.matchedVehicles[0];
            return (
              <button
                key={item.modelName}
                type="button"
                className={`checklist-row ${item.scanned ? 'checked' : ''}`}
                disabled={!sample || !onSelectVehicle}
                onClick={() => {
                  if (sample && onSelectVehicle) {
                    onClose();
                    onSelectVehicle(sample);
                  }
                }}
              >
                <div className="checklist-row-left">
                  <span
                    className={`check-circle ${item.scanned ? 'done' : ''}`}
                    aria-hidden="true"
                  >
                    {item.scanned ? <Check size={13} /> : <Circle size={12} />}
                  </span>
                  <div className="checklist-row-text">
                    <span className="checklist-model-name">
                      {def.brand} {item.modelName}
                    </span>
                    <span className="checklist-model-sub">
                      {sample
                        ? `${sample.year} ${sample.trim} · ${formatUsd(
                            sample.estimatedMarketValue
                          )}`
                        : 'Not yet scanned in Garage'}
                    </span>
                  </div>
                </div>

                {sample ? (
                  <div className="checklist-mini-thumb-wrap">
                    <StockCarImage
                      make={sample.make}
                      model={sample.model}
                      year={sample.year}
                      bodyType={sample.bodyType}
                      alt={`${def.brand} ${item.modelName}`}
                      className="checklist-mini-thumb"
                      iconSize={14}
                    />
                  </div>
                ) : (
                  <span className="checklist-missing-tag">
                    {item.scanned ? 'SCANNED' : 'MISSING'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
