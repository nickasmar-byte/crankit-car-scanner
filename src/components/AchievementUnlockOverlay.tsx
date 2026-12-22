import React, { useEffect, useState } from 'react';
import { Award, Crown, Sparkles, Trophy, X } from 'lucide-react';
import {
  RANK_META,
  type AchievementRank,
  type AchievementToastPayload,
} from '../data/milestoneAchievements';
import { playAchievementFanfare, triggerHaptic } from '../sound';

interface AchievementUnlockOverlayProps {
  achievement: AchievementToastPayload | null;
  soundEnabled: boolean;
  onComplete: () => void;
  onInspect?: (achievement: AchievementToastPayload) => void;
}

type AnimPhase = 'orb' | 'open' | 'closing';

export const RankMedalIcon: React.FC<{
  rank: AchievementRank;
  size?: number;
}> = ({ rank, size = 20 }) => {
  if (rank === 'platinum') return <Crown size={size} />;
  if (rank === 'gold') return <Trophy size={size} />;
  if (rank === 'silver') return <Sparkles size={size} />;
  return <Award size={size} />;
};

export const AchievementUnlockOverlay: React.FC<
  AchievementUnlockOverlayProps
> = ({ achievement, soundEnabled, onComplete, onInspect }) => {
  const [phase, setPhase] = useState<AnimPhase>('orb');

  useEffect(() => {
    if (!achievement) return;

    setPhase('orb');
    playAchievementFanfare(soundEnabled, achievement.rank);
    triggerHaptic(
      achievement.rank === 'platinum'
        ? [35, 45, 35, 45, 90]
        : achievement.rank === 'gold'
        ? [28, 45, 65]
        : [22, 35, 45],
      soundEnabled
    );

    const openTimer = window.setTimeout(() => setPhase('open'), 320);
    const closeTimer = window.setTimeout(() => setPhase('closing'), 4700);
    const doneTimer = window.setTimeout(() => onComplete(), 5250);

    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(closeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [achievement, soundEnabled, onComplete]);

  if (!achievement) return null;

  const rankMeta = RANK_META[achievement.rank];

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPhase('closing');
    window.setTimeout(() => onComplete(), 280);
  };

  return (
    <div
      className="x360-toast-stage"
      role="status"
      aria-live="polite"
      aria-label={`${rankMeta.label} Achievement Unlocked: ${achievement.title}`}
    >
      <div
        className={`x360-pill rank-${achievement.rank} phase-${phase}`}
        onClick={() => {
          if (onInspect) {
            onInspect(achievement);
          }
          onComplete();
        }}
      >
        {/* Expanding sonar ring on orb pop-in */}
        <span className="x360-halo-ring" aria-hidden="true" />
        {/* Diagonal metallic sweep sheen */}
        <span className="x360-sheen" aria-hidden="true" />

        {/* Left glowing metallic orb medallion */}
        <div className={`x360-orb rank-${achievement.rank}`}>
          <span className="x360-orb-ring" aria-hidden="true" />
          <span className="x360-orb-icon">
            <RankMedalIcon rank={achievement.rank} size={20} />
          </span>
        </div>

        {/* Expanding pill copy */}
        <div className="x360-copy">
          <div className="x360-eyebrow-row">
            <span className="x360-eyebrow">{achievement.eyebrow}</span>
            <span className={`rank-badge rank-${achievement.rank}`}>
              {rankMeta.label}
            </span>
            <span className="x360-pts">+{achievement.points} PTS</span>
          </div>
          <div className="x360-title">{achievement.title}</div>
          <div className="x360-sub">{achievement.subtitle}</div>
        </div>

        <button
          type="button"
          className="x360-close-btn"
          onClick={handleDismiss}
          aria-label="Dismiss achievement notification"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};
