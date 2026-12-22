import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Landmark,
  MapPin,
  Radar,
  RefreshCw,
  Search,
  Sparkles,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CatalogEntry,
  LandmarkTelemetry,
  NearbyLandmark,
  ScanGeoTag,
  VehicleTelemetry,
} from '../types';
import {
  captureCanvasThumbnail,
  captureFrameForVision,
} from '../utils/format';
import {
  playLockChime,
  playRejectBlip,
  playScanPulse,
  triggerHaptic,
} from '../sound';
import { ReadoutCard } from './ReadoutCard';
import { LandmarkReadoutCard } from './LandmarkReadoutCard';

type ViewMode = 'camera' | 'range';

interface ScannerHudProps {
  rangeTargets: CatalogEntry[];
  aiVisionReady: boolean;
  geminiKey: string;
  soundEnabled: boolean;
  tapToScan: boolean;
  geoTagEnabled: boolean;
  radarEnabled: boolean;
  radarError: string | null;
  nearbyLandmarks: NearbyLandmark[];
  activeAlertLandmark: NearbyLandmark | null;
  lockedLandmark: NearbyLandmark | null;
  user: User | null;
  activeScan: VehicleTelemetry | null;
  activeLandmarkScan: LandmarkTelemetry | null;
  isSaving: boolean;
  isSaved: boolean;
  onCaptureGeoTag: () => Promise<ScanGeoTag | null>;
  onScanComplete: (vehicle: VehicleTelemetry) => void;
  onLandmarkScanComplete: (landmark: LandmarkTelemetry) => void;
  onClearScan: () => void;
  onSaveScan: () => void;
  onSaveLandmarkScan: () => void;
  onToggleSound: () => void;
  onToggleRadar: () => void;
  onRetryRadar: () => void;
  onSelectLandmarkToScan: (landmark: NearbyLandmark) => void;
  onClearLockedLandmark: () => void;
  onDismissLandmarkAlert: () => void;
  onOpenLookup: () => void;
  onOpenSettings: () => void;
  onSignInClick: () => void;
}

const HOLD_DURATION_MS = 950;

function formatDistanceShort(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}

export const ScannerHud: React.FC<ScannerHudProps> = ({
  rangeTargets,
  aiVisionReady,
  geminiKey,
  soundEnabled,
  tapToScan,
  geoTagEnabled,
  radarEnabled,
  radarError,
  nearbyLandmarks,
  activeAlertLandmark,
  lockedLandmark,
  user,
  activeScan,
  activeLandmarkScan,
  isSaving,
  isSaved,
  onCaptureGeoTag,
  onScanComplete,
  onLandmarkScanComplete,
  onClearScan,
  onSaveScan,
  onSaveLandmarkScan,
  onToggleSound,
  onToggleRadar,
  onRetryRadar,
  onSelectLandmarkToScan,
  onClearLockedLandmark,
  onDismissLandmarkAlert,
  onOpenLookup,
  onOpenSettings,
  onSignInClick,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('camera');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [zoom, setZoom] = useState<number>(1);
  const [rangeIndex, setRangeIndex] = useState<number>(0);
  const [nearbySheetOpen, setNearbySheetOpen] = useState<boolean>(false);

  const [holdProgress, setHoldProgress] = useState<number>(0);
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [hudNotice, setHudNotice] = useState<{
    kind: 'info' | 'needs_key' | 'error';
    message: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const rangeImgRef = useRef<HTMLImageElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const lastPulseStepRef = useRef<number>(-1);
  const scanTriggeredRef = useRef<boolean>(false);

  const hasReadout = Boolean(activeScan || activeLandmarkScan);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraReady(false);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera unavailable — switched to Street Range.');
      setViewMode('range');
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
    } catch {
      setCameraError('Camera access unavailable — using Street Range.');
      setViewMode('range');
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    if (viewMode === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [viewMode, startCamera, stopCamera]);

  // Ensure live camera is active when locking onto a real-world landmark
  useEffect(() => {
    if (lockedLandmark && viewMode !== 'camera') {
      setViewMode('camera');
    }
  }, [lockedLandmark, viewMode]);

  const currentRangeTarget =
    rangeTargets.length > 0
      ? rangeTargets[rangeIndex % rangeTargets.length]
      : null;

  const executeScan = useCallback(async () => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setHudNotice(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (geminiKey.trim()) {
        headers['X-Gemini-Api-Key'] = geminiKey.trim();
      }

      // Landmark Scan Mode (GPS + Live Camera)
      if (lockedLandmark) {
        let frameDataUrl: string | undefined;
        let thumbDataUrl: string | undefined;

        if (viewMode === 'camera' && videoRef.current && cameraReady) {
          frameDataUrl = await captureFrameForVision(videoRef.current, 1024, 0.8);
          thumbDataUrl = await captureCanvasThumbnail(videoRef.current, 360, 0.6);
        }

        const res = await fetch('/api/scan-landmark', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            imageDataUrl: frameDataUrl,
            landmark: lockedLandmark,
          }),
        });
        const data = await res.json();

        if (data.status === 'ok' && data.landmark) {
          const scanned: LandmarkTelemetry = {
            ...data.landmark,
            thumbnailDataUrl: thumbDataUrl,
          };
          playLockChime(scanned.rarityTier, soundEnabled);
          triggerHaptic([24, 40, 48], soundEnabled);
          onLandmarkScanComplete(scanned);
        } else if (data.status === 'invalid_api_key') {
          playRejectBlip(soundEnabled);
          setHudNotice({
            kind: 'needs_key',
            message:
              data.message ||
              'Your Gemini API key was rejected. Check Vision Settings.',
          });
        } else {
          playRejectBlip(soundEnabled);
          triggerHaptic([45, 30, 45], soundEnabled);
          setHudNotice({
            kind: 'error',
            message:
              data.message ||
              `Point your camera directly at ${lockedLandmark.name} and try again.`,
          });
        }
        return;
      }

      // Vehicle Scan Mode (Live Camera or Street Range)
      let payload: Record<string, unknown> = {};
      let thumbDataUrl: string | undefined;

      if (viewMode === 'range' && currentRangeTarget) {
        payload = {
          targetId: currentRangeTarget.id,
          scanSource: 'street_range',
        };
        if (rangeImgRef.current && rangeImgRef.current.complete) {
          thumbDataUrl = await captureCanvasThumbnail(rangeImgRef.current, 640, 0.72);
        }
      } else if (viewMode === 'camera' && videoRef.current && cameraReady) {
        const frameDataUrl = await captureFrameForVision(videoRef.current, 1024, 0.8);
        thumbDataUrl = await captureCanvasThumbnail(videoRef.current, 640, 0.72);
        payload = {
          imageDataUrl: frameDataUrl,
          scanSource: 'camera_ai',
        };
      } else {
        setHudNotice({
          kind: 'error',
          message: 'Camera is still warming up. Hold steady or try Street Range.',
        });
        playRejectBlip(soundEnabled);
        return;
      }

      // Start opt-in geo-tag lookup in parallel so scanning never slows down
      const geoTagPromise: Promise<ScanGeoTag | null> =
        geoTagEnabled && viewMode === 'camera'
          ? onCaptureGeoTag().catch(() => null)
          : Promise.resolve(
              geoTagEnabled &&
                viewMode === 'range' &&
                currentRangeTarget?.demoLocation
                ? { scanLocationName: currentRangeTarget.demoLocation }
                : null
            );

      const [res, geoTag] = await Promise.all([
        fetch('/api/scan', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        }),
        geoTagPromise,
      ]);
      const data = await res.json();

      if (data.status === 'ok' && data.vehicle) {
        const scanned: VehicleTelemetry = {
          ...data.vehicle,
          thumbnailDataUrl: thumbDataUrl,
          ...(geoTag
            ? {
                scanLocationName: geoTag.scanLocationName,
                ...(typeof geoTag.scanLat === 'number' &&
                typeof geoTag.scanLng === 'number'
                  ? { scanLat: geoTag.scanLat, scanLng: geoTag.scanLng }
                  : {}),
              }
            : {}),
        };
        playLockChime(scanned.rarityTier, soundEnabled);
        triggerHaptic([24, 40, 48], soundEnabled);
        onScanComplete(scanned);
      } else if (data.status === 'needs_api_key' || data.status === 'invalid_api_key') {
        playRejectBlip(soundEnabled);
        setHudNotice({
          kind: 'needs_key',
          message:
            data.message ||
            'Add a free Gemini API key in Vision Settings to scan live camera cars.',
        });
      } else {
        playRejectBlip(soundEnabled);
        triggerHaptic([45, 30, 45], soundEnabled);
        setHudNotice({
          kind: 'error',
          message:
            data.message || 'No vehicle detected. Frame the full car and try again.',
        });
      }
    } catch (err) {
      playRejectBlip(soundEnabled);
      setHudNotice({
        kind: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to reach scanner service.',
      });
    } finally {
      setIsAnalyzing(false);
      setHoldProgress(0);
      setIsHolding(false);
    }
  }, [
    isAnalyzing,
    geminiKey,
    lockedLandmark,
    viewMode,
    currentRangeTarget,
    cameraReady,
    geoTagEnabled,
    soundEnabled,
    onCaptureGeoTag,
    onScanComplete,
    onLandmarkScanComplete,
  ]);

  const cancelHold = useCallback(() => {
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setIsHolding(false);
    if (!scanTriggeredRef.current) {
      setHoldProgress(0);
    }
  }, []);

  const beginHold = useCallback(() => {
    if (isAnalyzing || hasReadout) return;
    setHudNotice(null);

    if (tapToScan) {
      setHoldProgress(1);
      triggerHaptic(18, soundEnabled);
      playScanPulse(0.7, soundEnabled);
      executeScan();
      return;
    }

    scanTriggeredRef.current = false;
    lastPulseStepRef.current = -1;
    holdStartRef.current = performance.now();
    setIsHolding(true);
    triggerHaptic(12, soundEnabled);

    const step = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(pct);

      const pulseStep = Math.floor(pct * 5);
      if (pulseStep > lastPulseStepRef.current && pct < 1) {
        lastPulseStepRef.current = pulseStep;
        playScanPulse(pct, soundEnabled);
      }

      if (pct >= 1) {
        scanTriggeredRef.current = true;
        holdRafRef.current = null;
        executeScan();
        return;
      }
      holdRafRef.current = requestAnimationFrame(step);
    };

    holdRafRef.current = requestAnimationFrame(step);
  }, [isAnalyzing, hasReadout, tapToScan, soundEnabled, executeScan]);

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        cancelAnimationFrame(holdRafRef.current);
      }
    };
  }, []);

  const ringRadius = 37;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - (isAnalyzing ? 1 : holdProgress));
  const reticleTighten = isAnalyzing ? 1 : holdProgress;

  return (
    <div className="scanner-shell">
      {/* Full-bleed viewport media */}
      <div className="viewfinder-stage">
        {viewMode === 'camera' && (
          <video
            ref={videoRef}
            className={`viewfinder-media ${hasReadout ? 'dimmed' : ''}`}
            style={{ transform: `scale(${zoom})` }}
            playsInline
            muted
            autoPlay
          />
        )}

        {viewMode === 'range' && currentRangeTarget?.demoImage && (
          <img
            ref={rangeImgRef}
            src={currentRangeTarget.demoImage}
            alt={`${currentRangeTarget.make} ${currentRangeTarget.model}`}
            className={`viewfinder-media ${hasReadout ? 'dimmed' : ''}`}
            style={{ transform: `scale(${zoom})` }}
          />
        )}

        <div className="viewfinder-vignette" aria-hidden="true" />
      </div>

      {/* Top One UI Liquid Glass bar */}
      {!hasReadout ? (
        <header className="oneui-top-bar">
          <div className="glass-brand-pill has-app-icon">
            <img
              src="/icons/badge-64.png"
              alt=""
              className="brand-app-icon"
              width={24}
              height={24}
              aria-hidden="true"
            />
            <span
              className={`live-dot ${
                viewMode === 'camera' && cameraReady ? 'live' : ''
              }`}
              aria-hidden="true"
            />
            <h1 className="brand-title">CrankIt!</h1>
            <span className="brand-sep">·</span>
            <span className="brand-mode">
              {lockedLandmark
                ? 'Landmark'
                : viewMode === 'camera'
                ? cameraReady
                  ? 'Live'
                  : 'Starting'
                : 'Range'}
            </span>
          </div>

          <div className="oneui-top-actions">
            <button
              type="button"
              id="btn-toggle-radar"
              className={`glass-circle-btn ${radarEnabled ? 'radar-active' : ''}`}
              onClick={onToggleRadar}
              aria-label={
                radarEnabled
                  ? 'Disable Nearby Landmark Radar'
                  : 'Enable Nearby Landmark Radar'
              }
              title={
                radarEnabled
                  ? 'Landmark Radar Active (tap to pause)'
                  : 'Enable Precise Location Landmark Radar'
              }
            >
              <Radar size={18} />
            </button>

            <button
              type="button"
              id="btn-quick-lookup"
              className="glass-circle-btn"
              onClick={onOpenLookup}
              aria-label="Quick car lookup"
              title="Quick Lookup"
            >
              <Search size={18} />
            </button>

            <button
              type="button"
              id="btn-toggle-sound"
              className="glass-circle-btn"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              title={soundEnabled ? 'Sound On' : 'Sound Off'}
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>

            <button
              type="button"
              id="btn-vision-settings"
              className={`glass-circle-btn ${aiVisionReady ? 'ai-ready' : ''}`}
              onClick={onOpenSettings}
              aria-label="Vision & Radar Settings"
              title="Vision & Radar Settings"
            >
              <Sparkles size={18} />
            </button>

            <button
              type="button"
              id="btn-account-chip"
              className="glass-circle-btn"
              onClick={onSignInClick}
              aria-label={user ? 'Open Garage profile' : 'Sign in with Google'}
              title={user ? user.displayName || 'Garage' : 'Sign In'}
            >
              {user ? (
                user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Account'}
                    className="avatar-circle-img"
                  />
                ) : (
                  <span className="avatar-circle-initial">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </span>
                )
              ) : (
                <UserIcon size={18} />
              )}
            </button>
          </div>
        </header>
      ) : (
        <header className="oneui-top-bar">
          <button
            type="button"
            id="btn-back-to-camera"
            className="glass-circle-btn"
            onClick={onClearScan}
            aria-label="Back to camera"
          >
            <ChevronLeft size={21} />
          </button>
          <div className="glass-brand-pill compact">
            <Sparkles size={13} className="ai-sparkle-tint" />
            <span className="brand-mode">
              {activeLandmarkScan ? 'CrankIt! Landmark' : 'CrankIt! Appraisal'}
            </span>
          </div>
          <div style={{ width: 40 }} aria-hidden="true" />
        </header>
      )}

      {/* One UI 8.5 Floating Now Bar: "Nearby Scan Detected" */}
      {!hasReadout && !lockedLandmark && activeAlertLandmark && (
        <div className="nowbar-alert" role="status" aria-live="polite">
          <div className="nowbar-left">
            <span className="nowbar-pulse-dot" aria-hidden="true" />
            <div className="nowbar-copy">
              <span className="nowbar-eyebrow">NEARBY SCAN DETECTED</span>
              <span className="nowbar-name">
                {activeAlertLandmark.name} ·{' '}
                {formatDistanceShort(activeAlertLandmark.distanceMeters)}
              </span>
            </div>
          </div>

          <div className="nowbar-actions">
            {nearbyLandmarks.length > 1 && (
              <button
                type="button"
                id="btn-nearby-list"
                className="nowbar-count-pill"
                onClick={() => setNearbySheetOpen(true)}
              >
                +{nearbyLandmarks.length - 1}
              </button>
            )}
            <button
              type="button"
              id="btn-scan-detected-landmark"
              className="oneui-pill-blue-sm"
              onClick={() => onSelectLandmarkToScan(activeAlertLandmark)}
            >
              Scan
            </button>
            <button
              type="button"
              className="nowbar-close"
              onClick={onDismissLandmarkAlert}
              aria-label="Dismiss nearby landmark alert"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Active Landmark Target Lock Bar */}
      {!hasReadout && lockedLandmark && (
        <div className="nowbar-alert locked-mode">
          <div className="nowbar-left">
            <Landmark size={17} className="ai-sparkle-tint" />
            <div className="nowbar-copy">
              <span className="nowbar-eyebrow">LANDMARK TARGET LOCKED</span>
              <span className="nowbar-name">
                {lockedLandmark.name} ·{' '}
                {formatDistanceShort(lockedLandmark.distanceMeters)}
              </span>
            </div>
          </div>
          <button
            type="button"
            id="btn-exit-landmark-mode"
            className="oneui-pill-glass-sm"
            onClick={onClearLockedLandmark}
          >
            Cars
          </button>
        </div>
      )}

      {/* Visible Maps / GPS Radar Alert Banner */}
      {!hasReadout && radarError && (
        <div className="radar-error-banner" role="alert">
          <span>{radarError}</span>
          <button
            type="button"
            className="text-link-blue"
            onClick={onRetryRadar}
          >
            Retry
          </button>
        </div>
      )}

      {/* Street Range target switcher pill (hidden when Now Bar is active) */}
      {viewMode === 'range' &&
        !hasReadout &&
        !activeAlertLandmark &&
        !lockedLandmark &&
        currentRangeTarget && (
          <div className="range-glass-pill">
            <button
              type="button"
              id="btn-range-prev"
              className="range-nav-btn"
              onClick={() =>
                setRangeIndex(
                  (prev) => (prev - 1 + rangeTargets.length) % rangeTargets.length
                )
              }
              aria-label="Previous street car"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="range-pill-text">
              <span className="range-loc">
                {currentRangeTarget.demoLocation || 'Street Range'}
              </span>
              <span className="range-sub">
                Target {(rangeIndex % rangeTargets.length) + 1} of{' '}
                {rangeTargets.length}
              </span>
            </div>
            <button
              type="button"
              id="btn-range-next"
              className="range-nav-btn"
              onClick={() =>
                setRangeIndex((prev) => (prev + 1) % rangeTargets.length)
              }
              aria-label="Next street car"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}

      {/* Galaxy AI Rounded Focus Reticle */}
      {!hasReadout && (
        <div
          className={`reticle-layer ${isHolding || isAnalyzing ? 'locking' : ''} ${
            lockedLandmark ? 'landmark-reticle' : ''
          }`}
          aria-hidden="true"
        >
          <div className="reticle-status-pill">
            <Sparkles size={13} className="ai-sparkle-tint" />
            {isAnalyzing ? (
              <span>
                {lockedLandmark
                  ? `Verifying ${lockedLandmark.name}...`
                  : 'Appraising vehicle...'}
              </span>
            ) : isHolding ? (
              <span>Scanning target · {Math.round(holdProgress * 100)}%</span>
            ) : lockedLandmark ? (
              <span>
                Point at {lockedLandmark.name} ·{' '}
                {tapToScan ? 'Tap to scan' : 'Hold to scan'}
              </span>
            ) : (
              <span>
                {tapToScan
                  ? 'Framing vehicle · Tap to scan'
                  : 'Framing vehicle · Hold to scan'}
              </span>
            )}
          </div>

          <div
            className="oneui-reticle-box"
            style={{
              transform: `scale(${1 - reticleTighten * 0.06})`,
            }}
          >
            <span className="r-corner tl" />
            <span className="r-corner tr" />
            <span className="r-corner bl" />
            <span className="r-corner br" />
            {(isHolding || isAnalyzing) && <div className="oneui-scan-wave" />}
          </div>
        </div>
      )}

      {/* Samsung Camera Floating Zoom Capsule */}
      {!hasReadout && (
        <div className="zoom-glass-pill">
          {[1, 1.5, 2].map((z) => (
            <button
              key={z}
              type="button"
              className={`zoom-chip ${zoom === z ? 'active' : ''}`}
              onClick={() => setZoom(z)}
            >
              {z}x
            </button>
          ))}
        </div>
      )}

      {/* Inline Liquid Glass Notice */}
      {hudNotice && !hasReadout && (
        <div className="glass-notice-card" role="alert">
          <p>{hudNotice.message}</p>
          <div className="notice-actions">
            {hudNotice.kind === 'needs_key' && (
              <button
                type="button"
                id="btn-notice-vision"
                className="oneui-pill-blue-sm"
                onClick={() => {
                  setHudNotice(null);
                  onOpenSettings();
                }}
              >
                <Sparkles size={14} /> Enable AI Vision
              </button>
            )}
            <button
              type="button"
              id="btn-notice-lookup"
              className="oneui-pill-glass-sm"
              onClick={() => {
                setHudNotice(null);
                onOpenLookup();
              }}
            >
              Quick Lookup
            </button>
            <button
              type="button"
              className="oneui-pill-glass-sm"
              onClick={() => setHudNotice(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {cameraError && viewMode === 'range' && !hasReadout && !hudNotice && (
        <div className="camera-fallback-glass">
          <span>{cameraError}</span>
          <button
            type="button"
            className="text-link-blue"
            onClick={() => setViewMode('camera')}
          >
            Retry Camera
          </button>
        </div>
      )}

      {/* Post-Scan One UI 8.5 Liquid Glass Bottom Sheet */}
      {activeScan && (
        <div className="sheet-overlay">
          <ReadoutCard
            vehicle={activeScan}
            isSaving={isSaving}
            isSaved={isSaved}
            onSave={onSaveScan}
            onScanNext={onClearScan}
            onClose={onClearScan}
            mode="hud"
          />
        </div>
      )}

      {activeLandmarkScan && (
        <div className="sheet-overlay">
          <LandmarkReadoutCard
            landmark={activeLandmarkScan}
            isSaving={isSaving}
            isSaved={isSaved}
            onSave={onSaveLandmarkScan}
            onScanNext={onClearScan}
            onClose={onClearScan}
            mode="hud"
          />
        </div>
      )}

      {/* Samsung Camera Shutter Deck */}
      {!hasReadout && (
        <div className="shutter-deck">
          <button
            type="button"
            id="btn-flip-camera"
            className="shutter-side-col"
            onClick={() => {
              if (viewMode === 'camera') {
                setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'));
              } else if (rangeTargets.length > 0) {
                setRangeIndex((prev) => (prev + 1) % rangeTargets.length);
              }
            }}
          >
            <span className="shutter-side-circle">
              {viewMode === 'camera' ? (
                <RefreshCw size={20} />
              ) : (
                <ChevronRight size={22} />
              )}
            </span>
            <span className="shutter-side-label">
              {viewMode === 'camera' ? 'Flip Lens' : 'Next Car'}
            </span>
          </button>

          <button
            type="button"
            id="btn-crankit-trigger"
            className={`oneui-shutter ${isHolding || isAnalyzing ? 'active' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              beginHold();
            }}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            onContextMenu={(e) => e.preventDefault()}
            disabled={isAnalyzing}
            aria-label={
              lockedLandmark
                ? `Scan ${lockedLandmark.name}`
                : tapToScan
                ? 'Tap to scan vehicle'
                : 'Hold to scan vehicle'
            }
          >
            <svg className="shutter-svg" viewBox="0 0 88 88" aria-hidden="true">
              <defs>
                <linearGradient id="viceSunsetGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#9b2cff" />
                  <stop offset="38%" stopColor="#ff2a85" />
                  <stop offset="72%" stopColor="#ff7a45" />
                  <stop offset="100%" stopColor="#3ef2ff" />
                </linearGradient>
              </defs>
              <circle className="shutter-ring-track" cx="44" cy="44" r={ringRadius} />
              <circle
                className="shutter-ring-progress"
                cx="44"
                cy="44"
                r={ringRadius}
                stroke="url(#viceSunsetGrad)"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="shutter-white-core" />
          </button>

          <button
            type="button"
            id="btn-switch-source"
            className="shutter-side-col"
            onClick={() => {
              setHudNotice(null);
              if (nearbyLandmarks.length > 0 && viewMode === 'camera') {
                setNearbySheetOpen(true);
              } else {
                onClearLockedLandmark();
                setViewMode((prev) => (prev === 'camera' ? 'range' : 'camera'));
              }
            }}
          >
            <span className="shutter-side-circle">
              {nearbyLandmarks.length > 0 && viewMode === 'camera' ? (
                <Landmark size={20} />
              ) : viewMode === 'camera' ? (
                <MapPin size={20} />
              ) : (
                <Camera size={20} />
              )}
            </span>
            <span className="shutter-side-label">
              {nearbyLandmarks.length > 0 && viewMode === 'camera'
                ? `Nearby (${nearbyLandmarks.length})`
                : viewMode === 'camera'
                ? 'Street Range'
                : 'Live Cam'}
            </span>
          </button>
        </div>
      )}

      {/* Nearby Landmarks Picker Sheet */}
      {nearbySheetOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setNearbySheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Nearby Landmarks"
        >
          <div
            className="modal-sheet modal-compact"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="garage-eyebrow">NEARBY SCAN RADAR</span>
                <h2 className="modal-title">Landmarks Around You</h2>
              </div>
              <button
                type="button"
                className="icon-btn-subtle"
                onClick={() => setNearbySheetOpen(false)}
                aria-label="Close nearby landmarks"
              >
                <X size={18} />
              </button>
            </div>

            <div className="lookup-list">
              {nearbyLandmarks.map((lm) => (
                <button
                  key={lm.placeId}
                  type="button"
                  className="lookup-row"
                  onClick={() => {
                    setNearbySheetOpen(false);
                    onSelectLandmarkToScan(lm);
                  }}
                >
                  <div className="lookup-row-left">
                    <span className="lookup-name">{lm.name}</span>
                    <span className="lookup-sub">
                      {lm.category} · {lm.address}
                    </span>
                  </div>
                  <div className="lookup-row-right">
                    <span className="mono-val val-amber">
                      {formatDistanceShort(lm.distanceMeters)}
                    </span>
                    <span className="lookup-sub">Tap to Scan</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="landmark-attribution-row" style={{ marginTop: 12 }}>
              <span className="maps-attrib">Place data via Google Maps</span>
              <button
                type="button"
                className="text-link-blue"
                onClick={() => {
                  setNearbySheetOpen(false);
                  onClearLockedLandmark();
                  setViewMode((prev) => (prev === 'camera' ? 'range' : 'camera'));
                }}
              >
                Switch to {viewMode === 'camera' ? 'Street Range' : 'Live Cam'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
