import React, { useState } from 'react';
import {
  Bell,
  Check,
  ExternalLink,
  KeyRound,
  MapPin,
  Radar,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';

interface VisionSettingsModalProps {
  serverVisionReady: boolean;
  geminiKey: string;
  tapToScan: boolean;
  soundEnabled: boolean;
  geoTagEnabled: boolean;
  geoTagStatusText: string;
  radarEnabled: boolean;
  radarStatusText: string;
  pushEnabled: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  onSaveGeminiKey: (key: string) => void;
  onToggleTapToScan: () => void;
  onToggleSound: () => void;
  onToggleGeoTag: () => void;
  onToggleRadar: () => void;
  onRefreshRadar: () => void;
  onTogglePush: () => void;
  onClose: () => void;
}

export const VisionSettingsModal: React.FC<VisionSettingsModalProps> = ({
  serverVisionReady,
  geminiKey,
  tapToScan,
  soundEnabled,
  geoTagEnabled,
  geoTagStatusText,
  radarEnabled,
  radarStatusText,
  pushEnabled,
  notificationPermission,
  onSaveGeminiKey,
  onToggleTapToScan,
  onToggleSound,
  onToggleGeoTag,
  onToggleRadar,
  onRefreshRadar,
  onTogglePush,
  onClose,
}) => {
  const [draftKey, setDraftKey] = useState(geminiKey);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveGeminiKey(draftKey.trim());
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1600);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Scanner Settings"
    >
      <div
        className="modal-sheet modal-compact"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="garage-eyebrow">SCANNER CONFIGURATION</span>
            <h2 className="modal-title">Vision &amp; Location Settings</h2>
          </div>
          <button
            type="button"
            className="icon-btn-subtle"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        {/* Opt-In Location Features Section */}
        <div className="settings-section">
          <div className="settings-status-row">
            <span className="settings-label">
              <Radar size={15} /> Location &amp; Landmark Radar
            </span>
            <span
              className={`status-badge ${
                radarEnabled || geoTagEnabled ? 'ok' : 'pending'
              }`}
            >
              {radarEnabled ? 'RADAR ON' : geoTagEnabled ? 'GEO-TAG ON' : 'OFF'}
            </span>
          </div>

          <div className="settings-toggles">
            <label className="toggle-row">
              <div>
                <span className="toggle-title">
                  <MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  Geo-Tag Vehicle Scans
                </span>
                <span className="toggle-sub">
                  {geoTagEnabled && geoTagStatusText
                    ? geoTagStatusText
                    : 'Opt in to stamp where each scan took place and save it on the stats page'}
                </span>
              </div>
              <input
                id="toggle-geotag-scans"
                type="checkbox"
                checked={geoTagEnabled}
                onChange={onToggleGeoTag}
              />
            </label>

            <label className="toggle-row">
              <div>
                <span className="toggle-title">Precise Location Landmark Radar</span>
                <span className="toggle-sub">
                  Detect nearby historical landmarks and tourist attractions as
                  you move
                </span>
              </div>
              <input
                id="toggle-landmark-radar"
                type="checkbox"
                checked={radarEnabled}
                onChange={onToggleRadar}
              />
            </label>

            <label className="toggle-row">
              <div>
                <span className="toggle-title">
                  <Bell size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  &ldquo;Nearby Scan Detected&rdquo; Push Alerts
                </span>
                <span className="toggle-sub">
                  {notificationPermission === 'unsupported'
                    ? 'System push notifications are unavailable on this browser (in-app Now Bar alerts still work)'
                    : notificationPermission === 'denied'
                    ? 'Notifications are blocked in browser settings — in-app Now Bar alerts will still appear'
                    : 'Trigger a phone notification when you enter range of a scannable landmark'}
                </span>
              </div>
              <input
                id="toggle-push-alerts"
                type="checkbox"
                checked={pushEnabled && notificationPermission === 'granted'}
                disabled={notificationPermission === 'unsupported'}
                onChange={onTogglePush}
              />
            </label>
          </div>

          {radarEnabled && (
            <div className="radar-status-footer">
              <span className="radar-status-note">{radarStatusText}</span>
              <button
                type="button"
                id="btn-refresh-radar"
                className="oneui-pill-glass-sm"
                onClick={onRefreshRadar}
              >
                <RefreshCw size={12} /> Scan Area
              </button>
            </div>
          )}
        </div>

        {/* Gemini Vision Key Section */}
        <div className="settings-section">
          <div className="settings-status-row">
            <span className="settings-label">
              <Sparkles size={15} /> Live Camera AI Vision
            </span>
            <span
              className={`status-badge ${
                serverVisionReady || Boolean(geminiKey) ? 'ok' : 'pending'
              }`}
            >
              {serverVisionReady
                ? 'ACTIVE'
                : geminiKey
                ? 'KEY ACTIVE'
                : 'NEEDS KEY'}
            </span>
          </div>
          <p className="settings-help">
            {serverVisionReady
              ? 'Real-time vehicle identification is active on this scanner. You can optionally override with your own Gemini API key below.'
              : 'To identify any real car live through your phone camera, paste a free Gemini API key from Google AI Studio. Stored only in your browser.'}
          </p>

          <form onSubmit={handleSave} className="key-form">
            <div className="lookup-input-wrap">
              <KeyRound size={15} />
              <input
                id="input-gemini-key"
                type="password"
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="AIza..."
                autoComplete="off"
              />
            </div>
            <button type="submit" id="btn-save-key" className="btn-amber-sm">
              {savedToast ? (
                <>
                  <Check size={14} /> Saved
                </>
              ) : (
                'Save Key'
              )}
            </button>
          </form>

          <div className="key-footer-links">
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-link-amber"
            >
              Get a free Gemini API key <ExternalLink size={12} />
            </a>
            {geminiKey && (
              <button
                type="button"
                className="text-link-muted"
                onClick={() => {
                  setDraftKey('');
                  onSaveGeminiKey('');
                }}
              >
                Clear key
              </button>
            )}
          </div>
        </div>

        <div className="settings-toggles">
          <label className="toggle-row">
            <div>
              <span className="toggle-title">Single-Tap Scan Mode</span>
              <span className="toggle-sub">
                Tap once instead of holding the shutter for 1 second
              </span>
            </div>
            <input
              id="toggle-tap-mode"
              type="checkbox"
              checked={tapToScan}
              onChange={onToggleTapToScan}
            />
          </label>

          <label className="toggle-row">
            <div>
              <span className="toggle-title">Scanner Audio &amp; Haptics</span>
              <span className="toggle-sub">
                Sonar lock-on chime and vibration on target lock or nearby
                landmark alert
              </span>
            </div>
            <input
              id="toggle-sound-mode"
              type="checkbox"
              checked={soundEnabled}
              onChange={onToggleSound}
            />
          </label>
        </div>
      </div>
    </div>
  );
};
