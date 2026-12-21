import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Share2, Sparkles, X } from 'lucide-react';
import type { VehicleTelemetry } from '../types';
import {
  dataUrlToPngFile,
  renderCollectorCardDataUrl,
} from '../utils/collectorCard';

interface CollectorCardModalProps {
  vehicle: VehicleTelemetry;
  shareText: string;
  onClose: () => void;
}

export const CollectorCardModal: React.FC<CollectorCardModalProps> = ({
  vehicle,
  shareText,
  onClose,
}) => {
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(true);
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const safeFileName = `CrankIt-${vehicle.year}-${vehicle.make}-${vehicle.model}`
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64) + '.png';

  useEffect(() => {
    let active = true;
    setRendering(true);
    renderCollectorCardDataUrl(vehicle)
      .then((url) => {
        if (active) {
          setCardUrl(url);
          setRendering(false);
        }
      })
      .catch(() => {
        if (active) {
          setStatusMsg('Could not render Collector Card image.');
          setRendering(false);
        }
      });
    return () => {
      active = false;
    };
  }, [vehicle]);

  const handleDownload = () => {
    if (!cardUrl) return;
    const a = document.createElement('a');
    a.href = cardUrl;
    a.download = safeFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setStatusMsg('Saved PNG to downloads!');
    setTimeout(() => setStatusMsg(null), 2200);
  };

  const handleNativeShare = async () => {
    if (!cardUrl) return;
    const file = dataUrlToPngFile(cardUrl, safeFileName);
    if (
      file &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        const shareData: ShareData = {
          title: `CrankIt! — ${vehicle.year} ${vehicle.make} ${vehicle.model}`,
          text: shareText,
          files: [file],
        };
        if (
          typeof navigator.canShare !== 'function' ||
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share(shareData);
          return;
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    handleDownload();
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMsg('Clipboard unavailable on this browser.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share Collector Card"
    >
      <div
        className="modal-sheet modal-compact collector-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="garage-eyebrow">
              <Sparkles size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              CRANKIT! COLLECTOR CARD
            </span>
            <h2 className="modal-title">Share Your Spot</h2>
          </div>
          <button
            type="button"
            className="icon-btn-subtle"
            onClick={onClose}
            aria-label="Close collector card"
          >
            <X size={18} />
          </button>
        </div>

        <div className="collector-preview-frame">
          {rendering ? (
            <div className="collector-loading">Rendering Collector Card...</div>
          ) : cardUrl ? (
            <img
              src={cardUrl}
              alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} Collector Card`}
              className="collector-preview-img"
            />
          ) : (
            <div className="collector-loading">Preview unavailable</div>
          )}
        </div>

        {statusMsg && <p className="collector-status-note">{statusMsg}</p>}

        <div className="collector-actions">
          <button
            type="button"
            id="btn-share-collector-card"
            className="oneui-cta-primary"
            onClick={handleNativeShare}
            disabled={!cardUrl}
          >
            <Share2 size={17} /> Share Card
          </button>
          <button
            type="button"
            id="btn-download-collector-card"
            className="glass-circle-action"
            onClick={handleDownload}
            disabled={!cardUrl}
            aria-label="Download Collector Card PNG"
            title="Download PNG"
          >
            <Download size={18} />
          </button>
          <button
            type="button"
            id="btn-copy-spec-text"
            className="glass-circle-action"
            onClick={handleCopyText}
            aria-label="Copy text specs"
            title={copied ? 'Copied!' : 'Copy text specs'}
          >
            {copied ? <Check size={18} /> : <Copy size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
};
