import { useEffect, useState } from 'react';
import type { AvatarTier, GenderRole, WeatherMode } from '../../types/newspaper';

export interface TeacherAvatarProps {
  gender: GenderRole;
  tier: AvatarTier;
  isMoving: boolean;
  facing: 'right' | 'left';
  weatherMode: WeatherMode;
  isCastingSkill?: boolean;
  jumpPose?: 'none' | 'grad-jump' | 'kdc-jump' | 'kdc-star';
  jumpOffsetY?: number;
  groundOffsetY?: number;
  specialPose?: 'none' | 'kdc-cert' | 'kdc-cheer';
  className?: string;
}

const WALK_FRAMES = ['-w1', '', '-w2', ''] as const;

const AVATAR_MOTION_STYLES = `
@keyframes kdcSpriteStride {
  0%, 100% { transform: translate3d(0, 0px, 0); }
  25%, 75% { transform: translate3d(0, -3px, 0); }
  50% { transform: translate3d(0, 0px, 0); }
}
@keyframes kdcSpriteIdle {
  0%, 100% { transform: translate3d(0, 0px, 0) scaleY(1); }
  50% { transform: translate3d(0, -2.5px, 0) scaleY(1.015); }
}
@keyframes kdcSpriteCheer {
  0%, 100% { transform: translate3d(0, 0px, 0) scale(1); }
  45% { transform: translate3d(0, -6px, 0) scale(1.025); }
}
@keyframes kdcShadowStride {
  0%, 100% { transform: scaleX(1) scaleY(1); opacity: 0.34; }
  25%, 75% { transform: scaleX(0.88) scaleY(0.88); opacity: 0.24; }
}
@keyframes kdcDustPuffA {
  0% { transform: translate3d(4px, 0, 0) scale(0.5); opacity: 0.78; }
  100% { transform: translate3d(-24px, -10px, 0) scale(1.35); opacity: 0; }
}
@keyframes kdcDustPuffB {
  0% { transform: translate3d(0px, -2px, 0) scale(0.45); opacity: 0.7; }
  100% { transform: translate3d(-30px, -4px, 0) scale(1.2); opacity: 0; }
}
@keyframes kdcAuraPulse {
  0%, 100% { transform: scale(0.95); opacity: 0.72; }
  50% { transform: scale(1.07); opacity: 1; }
}
@keyframes kdcAuraSpin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
.kdc-sprite-moving {
  animation: kdcSpriteStride 0.54s ease-in-out infinite;
  transform-origin: 50% 88%;
  will-change: transform;
}
.kdc-sprite-idle {
  animation: kdcSpriteIdle 2.4s ease-in-out infinite;
  transform-origin: 50% 90%;
  will-change: transform;
}
.kdc-sprite-cheer {
  animation: kdcSpriteCheer 0.62s ease-in-out infinite;
  transform-origin: 50% 90%;
  will-change: transform;
}
.kdc-shadow-moving {
  animation: kdcShadowStride 0.54s ease-in-out infinite;
}
.kdc-dust-a {
  animation: kdcDustPuffA 0.55s ease-out infinite;
}
.kdc-dust-b {
  animation: kdcDustPuffB 0.55s ease-out 0.22s infinite;
}
.kdc-aura-pulse {
  animation: kdcAuraPulse 1.8s ease-in-out infinite;
}
.kdc-aura-spin {
  animation: kdcAuraSpin 10s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .kdc-sprite-moving,
  .kdc-sprite-idle,
  .kdc-sprite-cheer,
  .kdc-shadow-moving,
  .kdc-dust-a,
  .kdc-dust-b,
  .kdc-aura-pulse,
  .kdc-aura-spin {
    animation: none !important;
  }
}
`;

export function TeacherAvatar({
  gender,
  tier,
  isMoving,
  facing,
  weatherMode,
  isCastingSkill = false,
  jumpPose = 'none',
  jumpOffsetY = 0,
  groundOffsetY = 0,
  specialPose = 'none',
  className = 'w-28 h-36 sm:w-36 sm:h-44',
}: TeacherAvatarProps) {
  const variant =
    tier === 'graduate'
      ? 'grad'
      : weatherMode === 'rain'
        ? 'rain'
        : tier === 'elite-teacher'
          ? 'elite'
          : 'kdc';

  const isElite = tier === 'elite-teacher';
  const isJumping = jumpPose !== 'none';
  const isSpecialPose = !isJumping && specialPose !== 'none';
  const isCheering = !isJumping && specialPose === 'kdc-cheer';
  const [walkStep, setWalkStep] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Preload all 3 frames of the active sprite (plus kdc/jump/cert/star/cheer frames when relevant)
  useEffect(() => {
    const targets = [
      `/workart/char/${gender}-${variant}.webp`,
      `/workart/char/${gender}-${variant}-w1.webp`,
      `/workart/char/${gender}-${variant}-w2.webp`,
    ];
    if (variant === 'grad') {
      targets.push(
        `/workart/char/${gender}-kdc.webp`,
        `/workart/char/${gender}-kdc-w1.webp`,
        `/workart/char/${gender}-kdc-w2.webp`,
      );
    }
    if (variant === 'kdc' || variant === 'rain' || isJumping || isCheering) {
      targets.push(
        `/workart/char/${gender}-kdc-jump.webp`,
        `/workart/char/${gender}-kdc-cert.webp`,
        `/workart/char/${gender}-kdc-star.webp`,
        `/workart/char/${gender}-kdc-cheer.webp`,
      );
    }
    if (variant === 'grad' || isJumping) {
      targets.push(
        `/workart/char/${gender}-grad-jump.webp`,
        `/workart/char/${gender}-kdc-jump.webp`,
      );
    }
    const imgs = targets.map((src) => {
      const img = new Image();
      img.src = src;
      return img;
    });
    return () => {
      imgs.length = 0;
    };
  }, [gender, variant, isJumping, isCheering]);

  // Real 3-frame walk cycle: -w1 -> idle -> -w2 -> idle every 135ms
  useEffect(() => {
    if (!isMoving || isJumping || isSpecialPose || prefersReducedMotion) {
      setWalkStep(0);
      return;
    }
    setWalkStep(0);
    const timer = window.setInterval(() => {
      setWalkStep((prev) => (prev + 1) % WALK_FRAMES.length);
    }, 135);
    return () => window.clearInterval(timer);
  }, [isMoving, isJumping, isSpecialPose, prefersReducedMotion]);

  const frameSuffix =
    isMoving && !prefersReducedMotion ? WALK_FRAMES[walkStep] : '';
  const spriteSrc = isJumping
    ? `/workart/char/${gender}-${jumpPose}.webp`
    : isSpecialPose
      ? `/workart/char/${gender}-${specialPose}.webp`
      : `/workart/char/${gender}-${variant}${frameSuffix}.webp`;

  const shadowScale = isJumping
    ? Math.max(0.48, 1 - jumpOffsetY / 280)
    : 1;
  const shadowOpacity = isJumping
    ? Math.max(0.14, 0.34 - jumpOffsetY / 700)
    : undefined;

  return (
    <div
      className={`relative inline-flex items-end justify-center select-none pointer-events-none ${className}`}
      aria-label={gender === 'male' ? 'Thầy giáo KDC' : 'Cô giáo KDC'}
    >
      <style>{AVATAR_MOTION_STYLES}</style>

      {/* Directional Flip Wrapper (sprites face right by default) */}
      <div
        className="relative w-full h-full flex items-end justify-center transition-transform duration-150"
        style={{
          transform: facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)',
        }}
      >
        {/* Ground Elevation Wrapper (lifts both ground shadow & avatar onto platforms cleanly) */}
        <div
          className="relative w-full h-full flex items-end justify-center"
          style={{
            transform:
              groundOffsetY > 0
                ? `translate3d(0, ${-Math.round(groundOffsetY)}px, 0)`
                : undefined,
            willChange: groundOffsetY > 0 || isJumping ? 'transform' : undefined,
          }}
        >
          {/* Ground Contact Shadow Ellipse (pinned to current floor/platform surface) */}
          <div className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 w-[62%] h-3">
            <div
              className={`w-full h-full rounded-full bg-slate-950/35 blur-[1.5px] transition-transform duration-75 ${
                isMoving && !isJumping && !isSpecialPose ? 'kdc-shadow-moving' : ''
              }`}
              style={
                isJumping
                  ? {
                      transform: `scale(${shadowScale.toFixed(3)})`,
                      opacity: Number(shadowOpacity?.toFixed(2)),
                    }
                  : undefined
              }
            />
          </div>

          {/* Animated Cartoon Dust Puffs behind shoes while moving on ground/platform */}
          {isMoving && !isJumping && !isSpecialPose && (
            <div className="absolute bottom-1.5 left-1 z-0 pointer-events-none">
              <span className="kdc-dust-a block w-3.5 h-3.5 rounded-full bg-amber-100/85 border border-amber-900/20" />
              <span className="kdc-dust-b block -mt-2 ml-1.5 w-2.5 h-2.5 rounded-full bg-white/80 border border-slate-700/15" />
            </div>
          )}

          {/* Jump Vertical Translation Wrapper */}
          <div
            className="relative w-full h-full flex items-end justify-center"
            style={{
              transform:
                jumpOffsetY > 0
                  ? `translate3d(0, ${-Math.round(jumpOffsetY)}px, 0)`
                  : undefined,
              willChange: isJumping ? 'transform' : undefined,
            }}
          >
            {/* Elite Golden-Orange Aura behind sprite */}
            {isElite && (
              <div className="kdc-aura-pulse absolute inset-1 z-0 flex items-center justify-center pointer-events-none">
                <div className="w-[84%] h-[78%] rounded-full bg-gradient-to-t from-[#F4702F]/35 via-amber-300/40 to-yellow-200/25 blur-md" />
                <div className="kdc-aura-spin absolute w-[88%] aspect-square rounded-full border-2 border-dashed border-[#F4702F]/60" />
              </div>
            )}

            {/* Glowing #F4702F Casting / Certificate Ring */}
            {isCastingSkill && (
              <div className="kdc-aura-pulse absolute inset-0 z-0 flex items-center justify-center pointer-events-none">
                <div className="w-[94%] aspect-square rounded-full border-[3px] border-[#F4702F] bg-[#F4702F]/20 shadow-[0_0_22px_rgba(244,112,47,0.75)]" />
                <div className="absolute w-[78%] aspect-square rounded-full border-2 border-sky-300/85" />
              </div>
            )}

            {/* WorkArt 2D Game Character Sprite */}
            <img
              src={spriteSrc}
              alt={gender === 'male' ? 'Thầy giáo KDC' : 'Cô giáo KDC'}
              decoding="async"
              className={`relative z-10 w-full h-full object-contain object-bottom select-none pointer-events-none drop-shadow-[0_6px_10px_rgba(15,23,42,0.28)] ${
                isJumping
                  ? ''
                  : isCheering
                    ? 'kdc-sprite-cheer'
                    : isSpecialPose
                      ? 'kdc-sprite-idle'
                      : isMoving
                        ? 'kdc-sprite-moving'
                        : 'kdc-sprite-idle'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
