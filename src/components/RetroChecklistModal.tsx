import React from 'react';
import { Award, Check, Circle, Clock, Trophy, X } from 'lucide-react';
import type { RetroAchievementProgress } from '../data/retroAchievements';
import type { SavedVehicle } from '../types';
import { formatUsd } from '../utils/format';
import { StockCarImage } from './StockCarImage';

interface RetroChecklistModalProps {
  progress: RetroAchievementProgress;
  onSelectVehicle?: (vehicle: SavedVehicle) => void;
  onClose: () => void;
}

export const RetroChecklistModal: React.FC<RetroChecklistModalProps> = ({
  progress,
  onSelectVehicle,
  onClose,
}) => {
  const isEra = progress.kind === 'era';
  const eyebrow = isEra ? 'ERA MILESTONE' : 'RETRO COLLECTOR SET';
  const heading = isEra ? progress.def.eraLabel : progress.def.categoryLabel;
  const title = progress.def.achievementTitle;
  const subtitle = isEra
    ? `${progress.matchedVehicles.length} of ${progress.totalCount} unique ${progress.def.eraLabel} vehicles scanned (${progress.percent}%)`
    : `${progress.scannedCount} of ${progress.totalCount} classic icons scanned (${progress.percent}%)`;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} Retro Achievement`}
    >
      <div
        className="modal-sheet modal-compact checklist-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" aria-hidden="true" />

        <div className="modal-header">
          <div>
            <span className="garage-eyebrow">{eyebrow}</span>
            <h2 className="modal-title">{heading}</h2>
          </div>
          <button
            type="button"
            id="btn-close-retro-checklist"
            className="icon-btn-subtle"
            onClick={onClose}
            aria-label="Close retro checklist"
          >
            <X size={18} />
          </button>
        </div>

        {/* Achievement Hero Card */}
        <div className={`trophy-hero-card ${progress.unlocked ? 'unlocked' : ''}`}>
          <div className={`trophy-emblem ${progress.unlocked ? 'unlocked' : ''}`}>
            {progress.unlocked ? (
              <Trophy size={22} />
            ) : isEra ? (
              <Clock size={22} />
            ) : (
              <Award size={22} />
            )}
          </div>
          <div className="trophy-hero-copy">
            <span className="trophy-status-tag">
              {progress.unlocked ? 'RETRO TROPHY UNLOCKED' : 'IN PROGRESS'}
            </span>
            <h3 className="trophy-hero-title">{title}</h3>
            <p className="trophy-hero-sub">{subtitle}</p>
          </div>
        </div>

        <div className="checklist-progress-wrap">
          <div className="oneui-bar-track" aria-hidden="true">
            <div
              className={`oneui-bar-fill ${progress.unlocked ? 'fill-gold' : ''}`}
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>

        {progress.kind === 'set' ? (
          <div className="checklist-items">
            {progress.items.map((item) => {
              const sample = item.matchedVehicles[0];
              return (
                <button
                  key={item.target.displayName}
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
                        {item.target.displayName}
                      </span>
                      <span className="checklist-model-sub">
                        {sample
                          ? `${sample.year} ${sample.make} ${sample.model} · ${formatUsd(
                              sample.estimatedMarketValue
                            )}`
                          : 'Not yet spotted in Garage'}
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
                        alt={item.target.displayName}
                        className="checklist-mini-thumb"
                        iconSize={14}
                      />
                    </div>
                  ) : (
                    <span className="checklist-missing-tag">HUNT</span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="checklist-items">
            {progress.matchedVehicles.length === 0 ? (
              <p className="lookup-empty">
                {progress.def.achievementSubtitle}. Any car you scan from{' '}
                {progress.def.minYear <= 1900
                  ? `before ${progress.def.maxYear + 1}`
                  : `${progress.def.minYear}–${progress.def.maxYear}`}{' '}
                automatically counts here!
              </p>
            ) : (
              progress.matchedVehicles.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="checklist-row checked"
                  disabled={!onSelectVehicle}
                  onClick={() => {
                    if (onSelectVehicle) {
                      onClose();
                      onSelectVehicle(v);
                    }
                  }}
                >
                  <div className="checklist-row-left">
                    <span className="check-circle done" aria-hidden="true">
                      <Check size={13} />
                    </span>
                    <div className="checklist-row-text">
                      <span className="checklist-model-name">
                        {v.year} {v.make} {v.model}
                      </span>
                      <span className="checklist-model-sub">
                        {v.trim} · {formatUsd(v.estimatedMarketValue)}
                      </span>
                    </div>
                  </div>

                  <div className="checklist-mini-thumb-wrap">
                    <StockCarImage
                      make={v.make}
                      model={v.model}
                      year={v.year}
                      bodyType={v.bodyType}
                      alt={`${v.year} ${v.make} ${v.model}`}
                      className="checklist-mini-thumb"
                      iconSize={14}
                    />
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
