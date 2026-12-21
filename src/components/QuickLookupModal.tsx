import React, { useMemo, useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import type { CatalogEntry } from '../types';
import { formatUsd, rarityClassName } from '../utils/format';

interface QuickLookupModalProps {
  catalog: CatalogEntry[];
  aiVisionReady: boolean;
  isLoading: boolean;
  errorMsg: string | null;
  onSelectTarget: (targetId: string) => void;
  onSubmitCustomQuery: (query: string) => void;
  onClose: () => void;
}

export const QuickLookupModal: React.FC<QuickLookupModalProps> = ({
  catalog,
  aiVisionReady,
  isLoading,
  errorMsg,
  onSelectTarget,
  onSubmitCustomQuery,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((c) =>
      `${c.year} ${c.make} ${c.model} ${c.trim} ${c.bodyType} ${c.gtaCounterpart}`
        .toLowerCase()
        .includes(q)
    );
  }, [catalog, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onSubmitCustomQuery(query.trim());
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Vehicle Lookup"
    >
      <div
        className="modal-sheet modal-compact"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="garage-eyebrow">INSTANT APPRAISAL</span>
            <h2 className="modal-title">Quick Vehicle Lookup</h2>
          </div>
          <button
            type="button"
            className="icon-btn-subtle"
            onClick={onClose}
            aria-label="Close lookup"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="lookup-form">
          <div className="lookup-input-wrap">
            <Search size={16} />
            <input
              id="input-quick-lookup"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. 2024 Porsche 911 GT3, Hellcat, Supra..."
              autoFocus
            />
          </div>
          <button
            type="submit"
            id="btn-lookup-submit"
            className="btn-amber-sm"
            disabled={isLoading || !query.trim()}
          >
            {isLoading ? 'SCANNING...' : aiVisionReady ? 'AI APPRAISE' : 'FIND'}
          </button>
        </form>

        {errorMsg && (
          <div className="modal-alert" role="alert">
            {errorMsg}
          </div>
        )}

        <div className="lookup-list">
          {matches.map((item) => (
            <button
              key={item.id}
              type="button"
              className="lookup-row"
              onClick={() => onSelectTarget(item.id)}
              disabled={isLoading}
            >
              <div className="lookup-row-left">
                <span className="lookup-name">
                  {item.year} {item.make} {item.model}
                </span>
                <span className="lookup-sub">
                  {item.bodyType} • GTA: {item.gtaCounterpart}
                </span>
              </div>
              <div className="lookup-row-right">
                <span className="mono-val val-amber">
                  {formatUsd(item.estimatedMarketValue)}
                </span>
                <span
                  className={`rarity-tag ${rarityClassName(item.rarityTier)}`}
                >
                  {item.rarityTier.toUpperCase()}
                </span>
              </div>
            </button>
          ))}
          {matches.length === 0 && (
            <div className="lookup-empty">
              <Sparkles size={18} />
              <p>
                Not in the offline quick list. Press{' '}
                <strong>{aiVisionReady ? 'AI APPRAISE' : 'FIND'}</strong> to run
                a custom lookup.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
