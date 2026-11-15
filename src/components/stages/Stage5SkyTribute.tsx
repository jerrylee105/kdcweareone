import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FastForward,
  Heart,
  PenTool,
  Sparkles,
} from 'lucide-react';
import type { GenderRole, TributeCard } from '../../types/newspaper';
import { soundEngine } from '../../utils/soundEngine';

export interface Stage5SkyTributeProps {
  progress: number;
  gender: GenderRole;
  isCurrentStage: boolean;
  isModalOpen: boolean;
  soundEnabled: boolean;
  tributeCards: TributeCard[];
  onOpenWishModal: () => void;
}

const STAGE5_STYLES = `
@keyframes kdcBalloonFloat {
  0%, 100% { transform: translate3d(0, 0px, 0); }
  50% { transform: translate3d(0, -10px, 0); }
}
@keyframes kdcCardPopup {
  0% { opacity: 0; transform: scale(0.92) translateY(10px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes kdcHandNudge {
  0%, 100% { transform: translate3d(0px, 0, 0); }
  50% { transform: translate3d(5px, 0, 0); }
}
@keyframes kdcFinaleTagIn {
  0% { opacity: 0; transform: translate3d(-50%, 18px, 0) scale(0.9); }
  100% { opacity: 1; transform: translate3d(-50%, 0, 0) scale(1); }
}
.kdc-balloon-bob {
  animation: kdcBalloonFloat 3.6s ease-in-out infinite;
  will-change: transform;
}
.kdc-card-popup {
  animation: kdcCardPopup 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.kdc-hand-nudge {
  animation: kdcHandNudge 1.15s ease-in-out infinite;
}
.kdc-finale-tag-in {
  animation: kdcFinaleTagIn 650ms cubic-bezier(0.22, 1, 0.36, 1) 420ms both;
}

/* Balloon & Finale Tag responsive geometry (Layout B: Large close balloons above + large foreground Tagline banner below) */
.stage5-balloon-kdc-idle {
  left: 8px;
  bottom: calc(74px + var(--ascent-sm, 0px));
  width: 84px;
}
.stage5-balloon-kdc-finale {
  --finale-w: min(142px, 41vw, 24dvh);
  left: calc(50% - var(--finale-w) - 10px);
  bottom: clamp(216px, 30dvh, 275px);
  width: var(--finale-w);
}
.stage5-balloon-kdi-idle {
  right: -150px;
  bottom: clamp(216px, 30dvh, 275px);
  width: 142px;
  opacity: 0;
}
.stage5-balloon-kdi-finale {
  --finale-w: min(142px, 41vw, 24dvh);
  right: calc(50% - var(--finale-w) - 10px);
  bottom: clamp(216px, 30dvh, 275px);
  width: var(--finale-w);
  opacity: 1;
}
.stage5-finale-tag {
  bottom: clamp(92px, 13.5dvh, 124px);
  left: 50%;
  transform: translate3d(-50%, 0, 0);
  width: min(344px, calc(100vw - 24px));
}

@media (min-width: 640px) {
  .stage5-balloon-kdc-idle {
    left: 18px;
    bottom: calc(98px + var(--ascent-lg, 0px));
    width: 138px;
  }
  .stage5-balloon-kdc-finale {
    --finale-w: min(232px, 33dvh);
    left: calc(50% - var(--finale-w) - 20px);
    bottom: clamp(240px, 30dvh, 282px);
    width: var(--finale-w);
  }
  .stage5-balloon-kdi-idle {
    right: -260px;
    bottom: clamp(240px, 30dvh, 282px);
    width: 232px;
    opacity: 0;
  }
  .stage5-balloon-kdi-finale {
    --finale-w: min(232px, 33dvh);
    right: calc(50% - var(--finale-w) - 20px);
    bottom: clamp(240px, 30dvh, 282px);
    width: var(--finale-w);
    opacity: 1;
  }
  .stage5-finale-tag {
    bottom: clamp(96px, 11.5dvh, 116px);
    width: min(500px, calc(100vw - 48px));
  }
}

@media (min-width: 1024px) {
  .stage5-balloon-kdc-idle {
    left: 22px;
    bottom: calc(102px + var(--ascent-lg, 0px));
    width: 158px;
  }
  .stage5-balloon-kdc-finale {
    --finale-w: min(300px, 36.5dvh);
    left: calc(50% - var(--finale-w) - 28px);
    bottom: clamp(210px, 27.5dvh, 270px);
    width: var(--finale-w);
  }
  .stage5-balloon-kdi-idle {
    right: -320px;
    bottom: clamp(210px, 27.5dvh, 270px);
    width: 300px;
    opacity: 0;
  }
  .stage5-balloon-kdi-finale {
    --finale-w: min(300px, 36.5dvh);
    right: calc(50% - var(--finale-w) - 28px);
    bottom: clamp(210px, 27.5dvh, 270px);
    width: var(--finale-w);
    opacity: 1;
  }
  .stage5-finale-tag {
    bottom: clamp(54px, 7.2dvh, 76px);
    width: min(580px, calc(100vw - 280px));
  }
}

@media (prefers-reduced-motion: reduce) {
  .kdc-balloon-bob,
  .kdc-card-popup,
  .kdc-hand-nudge,
  .kdc-finale-tag-in {
    animation: none !important;
  }
}
`;

function HotAirBalloonRider({
  brand,
  gender,
  facing,
}: {
  brand: 'kdc' | 'kdi';
  gender: GenderRole;
  facing: 'right' | 'left';
}) {
  const balloonSrc =
    brand === 'kdc' ? '/workart/props/kdc-balloon.webp' : '/workart/props/kdi-balloon.webp';
  const balloonAlt =
    brand === 'kdc' ? 'Khinh khí cầu Sóng Cam KDC' : 'Khinh khí cầu Xanh Dương KDI Education';
  const teacherSrc = `/workart/char/${gender}-${brand}.webp`;
  const teacherAlt =
    brand === 'kdc'
      ? gender === 'male'
        ? 'Thầy giáo áo cam KDC'
        : 'Cô giáo áo cam KDC'
      : gender === 'male'
        ? 'Thầy giáo áo xanh dương KDI Education'
        : 'Cô giáo áo xanh dương KDI Education';

  return (
    <div className="kdc-balloon-bob relative w-full aspect-[247/380]">
      <img
        src={balloonSrc}
        alt={balloonAlt}
        decoding="async"
        className="relative z-10 w-full h-full object-contain drop-shadow-[0_12px_18px_rgba(15,23,42,0.38)]"
      />

      {/* Teacher visibly seated inside the upper wicker basket opening */}
      <div className="absolute bottom-[15.5%] left-1/2 -translate-x-1/2 z-20 w-[44%] h-[21%] overflow-hidden flex items-start justify-center">
        <img
          src={teacherSrc}
          alt={teacherAlt}
          decoding="async"
          className={`w-[92%] aspect-[320/360] object-contain object-top select-none pointer-events-none drop-shadow-[0_4px_6px_rgba(15,23,42,0.28)] ${
            facing === 'left' ? '-scale-x-100' : ''
          }`}
        />
      </div>

      {/* Front Wicker Basket Rim Strip */}
      <div
        aria-hidden="true"
        className="absolute bottom-[13.5%] left-1/2 -translate-x-1/2 z-30 w-[39%] h-[4.5%] bg-[#C87D3B] border-2 border-[#451A03] rounded-b-sm shadow-sm"
      />
    </div>
  );
}

function PointingRightHandIcon() {
  return (
    <svg
      viewBox="0 0 36 28"
      className="w-7 h-5 sm:w-8 sm:h-6 kdc-hand-nudge drop-shadow-[0_2px_0_#1E293B] shrink-0"
      aria-hidden="true"
    >
      {/* Wrist cuff */}
      <rect
        x="1.5"
        y="8.5"
        width="6"
        height="11"
        rx="2"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2"
      />
      {/* Palm & curled fingers */}
      <path
        d="M7.5 8.5 H20.5 C21.8 8.5 22.8 9.2 22.8 10.2 H32.2 C33.8 10.2 34.8 11.2 34.8 12.6 C34.8 14 33.8 15 32.2 15 H22.5 C23.3 15.6 23.6 16.9 22.6 17.8 C23.2 18.6 22.9 19.9 21.8 20.6 C22.1 21.6 21.3 22.8 19.8 23 H11.5 C9.2 23 7.5 21.6 7.5 19.4 Z"
        fill="#FDBA74"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 15.2 H22.2 M17.5 18 H21.6 M17.5 20.6 H20.8"
        stroke="#0F172A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Stage5SkyTribute({
  progress,
  gender,
  isCurrentStage,
  isModalOpen,
  soundEnabled,
  tributeCards,
  onOpenWishModal,
}: Stage5SkyTributeProps) {
  const p = Math.max(0, Math.min(1, progress));
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFinale, setIsFinale] = useState(false);

  const prevStageActiveRef = useRef(isCurrentStage);
  const prevCardCountRef = useRef(tributeCards.length);

  // Reset back to cards carousel cleanly whenever re-entering Stage 5 from another stage
  useEffect(() => {
    const wasActive = prevStageActiveRef.current;
    prevStageActiveRef.current = isCurrentStage;
    if (!wasActive && isCurrentStage) {
      setIsFinale(false);
      setActiveIndex(0);
    }
  }, [isCurrentStage]);

  // Jump right to newly created card at index 0 when user submits WishCardModal
  useEffect(() => {
    if (tributeCards.length > prevCardCountRef.current) {
      setIsFinale(false);
      setActiveIndex(0);
    }
    prevCardCountRef.current = tributeCards.length;
  }, [tributeCards.length]);

  const safeMaxIdx = Math.max(0, tributeCards.length - 1);
  const safeIndex = Math.max(0, Math.min(safeMaxIdx, activeIndex));
  const prevCard = safeIndex > 0 ? tributeCards[safeIndex - 1] : null;
  const activeCard = tributeCards[safeIndex] ?? null;
  const nextCard = safeIndex < safeMaxIdx ? tributeCards[safeIndex + 1] : null;
  const isLastCard = tributeCards.length === 0 || safeIndex >= safeMaxIdx;

  const triggerFinale = () => {
    if (soundEnabled) soundEngine.playGateTransform();
    setIsFinale(true);
  };

  const handlePrevCard = () => {
    if (safeIndex <= 0) return;
    if (soundEnabled) soundEngine.playPopupOpen();
    setActiveIndex(safeIndex - 1);
  };

  const handleNextCard = () => {
    if (isLastCard) {
      triggerFinale();
      return;
    }
    if (soundEnabled) soundEngine.playPopupOpen();
    setActiveIndex(safeIndex + 1);
  };

  // Capture ArrowLeft / ArrowRight when viewing cards so card slide navigates without scrolling away
  useEffect(() => {
    if (!isCurrentStage || isModalOpen || isFinale) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        if (safeIndex > 0) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (soundEnabled) soundEngine.playPopupOpen();
          setActiveIndex((prev) => Math.max(0, prev - 1));
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (safeIndex >= Math.max(0, tributeCards.length - 1)) {
          if (soundEnabled) soundEngine.playGateTransform();
          setIsFinale(true);
        } else {
          if (soundEnabled) soundEngine.playPopupOpen();
          setActiveIndex((prev) => Math.min(Math.max(0, tributeCards.length - 1), prev + 1));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isCurrentStage, isModalOpen, isFinale, safeIndex, tributeCards.length, soundEnabled]);

  const kdiGender: GenderRole = gender === 'male' ? 'female' : 'male';
  const ascentSm = Math.round(p * 26);
  const ascentLg = Math.round(p * 72);

  return (
    <section
      aria-label="Chặng 6: Bầu Trời Tri Ân & Kết Thúc WE ARE ONE"
      className="relative w-full h-full min-h-[100dvh] overflow-hidden bg-indigo-950 flex flex-col select-none"
    >
      <style>{STAGE5_STYLES}</style>

      {/* Sunset Sky Backdrop + Dual KDC & KDI Balloons Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/workart/bg/stage5-sky.webp"
          alt=""
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 ease-out"
          style={{
            transform: isFinale
              ? 'scale(1.08) translate3d(0, 12px, 0)'
              : `scale(1.05) translate3d(0, ${Math.round(p * 14)}px, 0)`,
          }}
        />
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${
            isFinale
              ? 'bg-gradient-to-b from-indigo-950/15 via-transparent to-amber-950/15'
              : 'bg-gradient-to-b from-indigo-950/25 via-transparent to-amber-950/25'
          }`}
        />

        {/* KDC Orange Balloon (left -> center-left on finale) */}
        <div
          data-stage5-balloon-kdc="true"
          className={`absolute z-10 transition-all duration-[1200ms] ease-out ${
            isFinale ? 'stage5-balloon-kdc-finale' : 'stage5-balloon-kdc-idle'
          }`}
          style={
            {
              '--ascent-sm': `${ascentSm}px`,
              '--ascent-lg': `${ascentLg}px`,
            } as React.CSSProperties
          }
        >
          <HotAirBalloonRider brand="kdc" gender={gender} facing="right" />
        </div>

        {/* KDI Blue Balloon with KDI logo & blue-shirt teacher (enters from right -> center-right on finale) */}
        <div
          data-stage5-balloon-kdi="true"
          className={`absolute z-10 transition-all duration-[1200ms] ease-out ${
            isFinale ? 'stage5-balloon-kdi-finale' : 'stage5-balloon-kdi-idle'
          }`}
        >
          <HotAirBalloonRider brand="kdi" gender={kdiGender} facing="left" />
        </div>

        {/* Finale Foreground Tagline Banner below the two large centered balloons */}
        {isFinale && (
          <div
            data-stage5-finale-tag="true"
            className="kdc-finale-tag-in stage5-finale-tag absolute z-20 rounded-2xl sm:rounded-3xl border-[3px] border-slate-900 bg-gradient-to-b from-[#FFFDF9]/97 via-[#FFF7ED]/97 to-[#EFF6FF]/97 px-4 py-3 sm:px-7 sm:py-4 lg:px-9 lg:py-5 text-center shadow-[0_16px_38px_rgba(15,23,42,0.45),0_6px_0_#0F172A] backdrop-blur-md"
          >
            <div className="mb-1 sm:mb-1.5 flex items-center justify-center gap-2 sm:gap-2.5">
              <span className="inline-block h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-[#F4702F] border border-slate-900" />
              <Sparkles
                className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 text-amber-500 shrink-0"
                aria-hidden="true"
              />
              <span className="inline-block h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-[#134E9B] border border-slate-900" />
            </div>

            <p className="text-[13.5px] sm:text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug whitespace-nowrap">
              Hết một “kỳ hạn” - Vạn dặm “kỳ tích”
              <span className="sr-only"> - </span>
            </p>
            <p className="mt-1 sm:mt-1.5">
              <span className="inline-block text-[26px] sm:text-4xl lg:text-[46px] font-black tracking-wider bg-gradient-to-r from-[#F4702F] from-32% via-[#EA580C] via-48% to-[#134E9B] to-68% bg-clip-text text-transparent drop-shadow-[0_2px_0_rgba(15,23,42,0.1)] leading-[1.08]">
                WE ARE ONE
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Stage 5 Foreground Interactive Content (completely fades out & clears on Finale) */}
      <div
        data-stage5-foreground="true"
        className={`relative z-20 flex-1 flex flex-col items-center justify-between pt-12 sm:pt-3 pb-20 sm:pb-24 px-3 sm:px-6 transition-all duration-500 ${
          isFinale
            ? 'opacity-0 pointer-events-none scale-95'
            : 'opacity-100 pointer-events-auto scale-100'
        }`}
      >
        {/* Top cluster: Signboard + Dedicated "Viết lời tri ân" button with pointing hand */}
        <div className="flex flex-col items-center gap-2.5 sm:gap-3 w-full max-w-2xl">
          <div
            data-stage5-signboard="true"
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-amber-300/85 shadow-[0_4px_0_#0F172A] text-white max-w-[calc(100vw-24px)] sm:max-w-xl"
          >
            <img
              src="/kdc_logo_orange.webp"
              alt="KDC"
              className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded-full bg-white p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#FCD1A6] leading-none">
                Tri ân
              </h2>
              <p className="mt-0.5 text-[11px] sm:text-sm font-extrabold leading-snug text-white">
                <span className="block">Kính người “thắp lửa” soi đường</span>
                <span className="block">Thương mình “giữ lửa” kiên cường chẳng phai.</span>
              </p>
            </div>
          </div>

          {/* Dedicated Write Tribute CTA Button with pointing hand icon */}
          <div className="inline-flex items-center gap-2 sm:gap-2.5 rounded-full bg-slate-950/45 backdrop-blur-sm pl-2.5 pr-1 py-1 border border-white/25 shadow-lg">
            <PointingRightHandIcon />
            <button
              type="button"
              data-stage5-write-btn="true"
              onClick={onOpenWishModal}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-1.5 sm:py-2 rounded-full bg-[#F4702F] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-black border-2 border-slate-900 shadow-[0_3px_0_#1E293B] active:translate-y-0.5 transition-all cursor-pointer"
            >
              <PenTool className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span>Viết lời tri ân</span>
            </button>
          </div>
        </div>

        {/* Center Hero Slide Popup for Tribute Cards */}
        <div
          data-stage5-cards-popup="true"
          className="my-auto flex flex-col items-center w-full max-w-4xl py-2"
        >
          {/* Counter + Quick Finale Trigger Bar */}
          <div className="mb-2 sm:mb-3 flex items-center justify-between gap-2 w-full max-w-md sm:max-w-lg rounded-full border-2 border-slate-900 bg-[#FFFDF8]/95 backdrop-blur-md px-3 py-1 sm:px-4 sm:py-1.5 shadow-[0_4px_0_#1E293B]">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F4702F] text-white border border-slate-900 shadow-xs">
                <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              </span>
              <p className="text-[11px] sm:text-xs font-black text-slate-900 whitespace-nowrap">
                Lời tri ân •{' '}
                <span className="tabular-nums">
                  {tributeCards.length > 0 ? safeIndex + 1 : 0} / {tributeCards.length}
                </span>
              </p>
            </div>

            <button
              type="button"
              data-stage5-quick-finale="true"
              onClick={triggerFinale}
              aria-label="Kết thúc nhanh"
              className="inline-flex items-center gap-1 rounded-full border-2 border-slate-900 bg-[#F4702F] hover:bg-[#EA580C] px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-black text-white whitespace-nowrap shadow-[0_2px_0_#1E293B] active:translate-y-0.5 cursor-pointer transition-all"
            >
              <span>Kết thúc nhanh</span>
              <FastForward className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            </button>
          </div>

          {/* Hero Slide Row: Prev Button + Left Preview + Enlarged Center Card Popup + Right Preview + Next Button */}
          {activeCard ? (
            <div className="flex items-center justify-center gap-1.5 sm:gap-3 w-full">
              <button
                type="button"
                data-stage5-prev="true"
                onClick={handlePrevCard}
                disabled={safeIndex === 0}
                aria-label="Thiệp trước"
                className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border-2 border-slate-900 shadow-[0_3px_0_#1E293B] transition ${
                  safeIndex === 0
                    ? 'bg-slate-200/80 text-slate-400 cursor-not-allowed'
                    : 'bg-white/95 hover:bg-orange-50 text-slate-900 cursor-pointer active:translate-y-0.5'
                }`}
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>

              {/* Left Blurred Preview Card (only on xl >= 1280px so left balloon keeps clear sky) */}
              <div
                aria-hidden="true"
                onClick={prevCard ? handlePrevCard : undefined}
                className={`hidden xl:flex flex-col justify-between w-[144px] h-[168px] shrink-0 rounded-2xl border-2 border-amber-900/70 bg-amber-50/85 p-3 shadow-md transition-all ${
                  prevCard
                    ? 'opacity-65 scale-95 -rotate-2 cursor-pointer hover:opacity-90'
                    : 'invisible pointer-events-none'
                }`}
              >
                {prevCard && (
                  <>
                    <div className="text-[11px] font-extrabold text-slate-900 truncate">
                      {prevCard.sender}
                    </div>
                    <p className="text-[10.5px] text-slate-700 whitespace-pre-line line-clamp-4 leading-snug">
                      {prevCard.message}
                    </p>
                    <span className="text-[10px] font-bold text-[#F4702F] truncate">
                      {prevCard.recipient}
                    </span>
                  </>
                )}
              </div>

              {/* Center Enlarged Popup Tribute Card */}
              <article
                key={activeCard.id}
                data-stage5-active-card="true"
                className="kdc-card-popup relative w-full max-w-[292px] sm:max-w-[470px] min-h-[192px] sm:min-h-[232px] rounded-3xl border-[3px] border-slate-900 bg-gradient-to-b from-[#FFFDF9] to-[#FFF3E3] p-3.5 sm:p-5 shadow-[0_14px_32px_rgba(15,23,42,0.42),0_5px_0_#451A03] flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full shrink-0 border-2 border-slate-900 shadow-[0_0_8px_rgba(244,112,47,0.55)]"
                      style={{ backgroundColor: activeCard.accentColor || '#F4702F' }}
                    />
                    <span className="text-sm sm:text-base font-black text-slate-900 truncate">
                      {activeCard.sender}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-orange-100 border border-orange-300 text-[#9A3412] text-[10px] sm:text-xs font-extrabold shrink-0">
                    {activeCard.isUserCreated ? 'Mới gửi' : activeCard.role}
                  </span>
                </div>

                <p className="text-xs sm:text-sm font-extrabold text-[#EA580C]">
                  Gửi tới: {activeCard.recipient}
                </p>

                <blockquote className="my-auto text-[12.5px] sm:text-[15px] font-semibold text-slate-800 leading-relaxed whitespace-pre-line break-words">
                  {activeCard.message}
                </blockquote>

                <div className="flex items-center justify-between pt-2 border-t border-amber-900/15 text-[11px] font-bold text-slate-500">
                  <span>Bấm ▶ để {isLastCard ? 'bay lên bầu trời' : 'xem thiệp tiếp'}</span>
                  <span className="tabular-nums text-[#F4702F]">
                    {safeIndex + 1}/{tributeCards.length}
                  </span>
                </div>
              </article>

              {/* Right Blurred Preview Card */}
              <div
                aria-hidden="true"
                onClick={nextCard ? handleNextCard : undefined}
                className={`hidden xl:flex flex-col justify-between w-[144px] h-[168px] shrink-0 rounded-2xl border-2 border-amber-900/70 bg-amber-50/85 p-3 shadow-md transition-all ${
                  nextCard
                    ? 'opacity-65 scale-95 rotate-2 cursor-pointer hover:opacity-90'
                    : 'invisible pointer-events-none'
                }`}
              >
                {nextCard && (
                  <>
                    <div className="text-[11px] font-extrabold text-slate-900 truncate">
                      {nextCard.sender}
                    </div>
                    <p className="text-[10.5px] text-slate-700 whitespace-pre-line line-clamp-4 leading-snug">
                      {nextCard.message}
                    </p>
                    <span className="text-[10px] font-bold text-[#F4702F] truncate">
                      {nextCard.recipient}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                data-stage5-next="true"
                onClick={handleNextCard}
                aria-label={isLastCard ? 'Bay lên bầu trời kết thúc' : 'Thiệp tiếp theo'}
                className="inline-flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border-2 border-slate-900 bg-[#F4702F] hover:bg-[#EA580C] text-white shadow-[0_3px_0_#1E293B] cursor-pointer transition active:translate-y-0.5"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Bottom spacer keeps Hero Slide vertically balanced above HUD & left mobile balloon */}
        <div className="h-6 sm:h-4 shrink-0" aria-hidden="true" />
      </div>
    </section>
  );
}
