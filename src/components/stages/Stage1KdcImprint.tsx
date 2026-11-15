import { useEffect, useState, type CSSProperties, type ComponentType, type ReactNode, type Ref } from 'react';
import { Award, BookOpen, Camera, MessageSquareQuote, Play } from 'lucide-react';
import type { MediaItem } from '../../types/newspaper';

export type Stage1BubbleSlot = 0 | 1 | 2 | 3 | 'cert';

export interface Stage1KdcImprintProps {
  progress: number;
  featuredMedia: MediaItem[];
  slideItems: MediaItem[];
  activePlatformIndex: number | null;
  passedPlatformCount: number;
  activeBubbleSlot: Stage1BubbleSlot | null;
  avatarCenterPct: number;
  isCertUnlocked: boolean;
  isActiveStage?: boolean;
  platformRefs?: (el: HTMLDivElement | null, idx: number) => void;
  certStationRef?: Ref<HTMLDivElement>;
  onOpenMedia: (mediaId: string) => void;
  onOpenSlide: (slideId: string) => void;
}

interface CompetencyPlatformSpec {
  id: string;
  label: string;
  leftClass: string;
  heightClass: string;
}

const COMPETENCY_PLATFORMS: CompetencyPlatformSpec[] = [
  {
    id: 'company-overview',
    label: 'Tổng quan công ty',
    leftClass: 'left-[14%] sm:left-[15%]',
    heightClass: 'h-[36px] sm:h-[44px]',
  },
  {
    id: 'kns-ai-curriculum',
    label: 'Chương trình KNS & AI',
    leftClass: 'left-[30%] sm:left-[31%]',
    heightClass: 'h-[62px] sm:h-[82px]',
  },
  {
    id: 'teaching-devices',
    label: 'Thiết bị dạy học',
    leftClass: 'left-[46%] sm:left-[47%]',
    heightClass: 'h-[44px] sm:h-[56px]',
  },
  {
    id: 'digital-pedagogy',
    label: 'Sư phạm số',
    leftClass: 'left-[62%] sm:left-[63%]',
    heightClass: 'h-[78px] sm:h-[102px]',
  },
];

interface TrainingMentorSpec {
  id: string;
  src: string;
  alt: string;
  quotes: [string, string];
  delay: string;
}

const TRAINING_MENTORS: TrainingMentorSpec[] = [
  {
    id: 'nu-1',
    src: '/media/training/mentors/mentor-01.webp',
    alt: 'Giảng viên tập huấn 1',
    quotes: [
      '“Các bạn ơi, giữ vệ sinh dùm chị”',
      '“Các bạn ơi, ồn quá, các đơn vị khác còn làm việc nữa nha”',
    ],
    delay: '0ms',
  },
  {
    id: 'nam-2',
    src: '/media/training/mentors/mentor-02.webp',
    alt: 'Giảng viên tập huấn 2',
    quotes: ['“Thẳng thắn nha”', '“Thầy hiểu ý em rồi nha”'],
    delay: '320ms',
  },
  {
    id: 'nu-3',
    src: '/media/training/mentors/mentor-03.webp',
    alt: 'Giảng viên tập huấn 3',
    quotes: ['“Ok, rồi tóm lại ý là gì?”', '“Các bạn hãy hybrid lên”'],
    delay: '640ms',
  },
  {
    id: 'nam-4',
    src: '/media/training/mentors/mentor-04.webp',
    alt: 'Giảng viên tập huấn 4',
    quotes: [
      '“Thử và sai nhé thầy cô”',
      '“Có vấn đề gì thì cứ liên hệ O èn Đi nha”',
    ],
    delay: '960ms',
  },
];

interface Stage1BubbleSpec {
  slot: Stage1BubbleSlot;
  content: ReactNode;
  bottomClass: string;
  isWide?: boolean;
  isGoldDazzle?: boolean;
}

const STAGE1_PODIUM_BUBBLES: Record<Stage1BubbleSlot, Stage1BubbleSpec> = {
  0: {
    slot: 0,
    content: (
      <>
        Wow! Công ty này bự he...
        <wbr />
        Chiên nghiệp, chiên nghiệp!
      </>
    ),
    bottomClass: 'bottom-[266px] sm:bottom-[312px]',
    isWide: true,
  },
  1: {
    slot: 1,
    content: '@.@ chóng mặt quớ!',
    bottomClass: 'bottom-[292px] sm:bottom-[350px]',
  },
  2: {
    slot: 2,
    content: 'Wifi ơi em đâu rồi! về đây về đây em hởi!!!',
    bottomClass: 'bottom-[274px] sm:bottom-[324px]',
    isWide: true,
  },
  3: {
    slot: 3,
    content: 'Xịn xịn...',
    bottomClass: 'bottom-[308px] sm:bottom-[370px]',
  },
  cert: {
    slot: 'cert',
    content: 'Hẹ hẹ hẹ...',
    bottomClass: 'bottom-[238px] sm:bottom-[280px]',
    isGoldDazzle: true,
  },
};

const STAGE1_STYLES = `
@keyframes kdcOrbitX {
  0% { transform: translate3d(calc(-1 * var(--rx)), 0, 0); }
  100% { transform: translate3d(var(--rx), 0, 0); }
}
@keyframes kdcOrbitY {
  0% { transform: translate3d(0, calc(-1 * var(--ry)), 0); }
  100% { transform: translate3d(0, var(--ry), 0); }
}
@keyframes kdcPortraitSway {
  0%, 100% { transform: translate3d(0px, 0px, 0) rotate(-1deg); }
  50% { transform: translate3d(0px, -4px, 0) rotate(1deg); }
}
@keyframes kdcPortraitTalk {
  0%, 100% { transform: translate3d(0px, -2px, 0) scale(1.04); }
  50% { transform: translate3d(0px, -7px, 0) scale(1.07); }
}
@keyframes kdcBubblePop {
  0% { opacity: 0; transform: translate3d(0, 4px, 0) scale(0.97); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes kdcGoldBorderDazzle {
  0%, 100% {
    border-color: #FDE047;
    box-shadow:
      0 0 0 2px #FEF9C3,
      0 0 14px rgba(254, 240, 138, 1),
      0 0 30px rgba(250, 204, 21, 0.96),
      0 0 52px rgba(245, 158, 11, 0.82),
      0 6px 0 #B45309;
  }
  50% {
    border-color: #FFFBEB;
    box-shadow:
      0 0 0 3px #FDE047,
      0 0 22px rgba(255, 251, 235, 1),
      0 0 42px rgba(253, 224, 71, 1),
      0 0 68px rgba(245, 158, 11, 0.95),
      0 6px 0 #B45309;
  }
}
@keyframes kdcGoldSparkTwinkle {
  0%, 100% { transform: scale(0.85) rotate(0deg); opacity: 0.8; }
  50% { transform: scale(1.2) rotate(18deg); opacity: 1; }
}
.kdc-orbit-x,
.kdc-orbit-y {
  animation-duration: var(--orbit-half, 4s);
  animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  animation-iteration-count: infinite;
  animation-direction: alternate;
  will-change: transform;
}
.kdc-orbit-x { animation-name: kdcOrbitX; }
.kdc-orbit-y { animation-name: kdcOrbitY; }
.kdc-portrait-sway { animation: kdcPortraitSway 3.4s ease-in-out infinite; will-change: transform; }
.kdc-portrait-talk { animation: kdcPortraitTalk 0.9s ease-in-out infinite; will-change: transform; }
.kdc-bubble-pop { animation: kdcBubblePop 240ms ease-out both; }
.kdc-s1-bubble-compact { --bubble-edge: 112px; }
.kdc-s1-bubble-wide { --bubble-edge: 156px; }
@media (min-width: 640px) {
  .kdc-s1-bubble-compact { --bubble-edge: 156px; }
  .kdc-s1-bubble-wide { --bubble-edge: 212px; }
}
.kdc-gold-dazzle-bubble {
  border-color: #FDE047;
  box-shadow:
    0 0 0 2px #FEF9C3,
    0 0 16px rgba(254, 240, 138, 1),
    0 0 32px rgba(250, 204, 21, 0.96),
    0 0 54px rgba(245, 158, 11, 0.84),
    0 6px 0 #B45309;
  animation:
    kdcBubblePop 220ms ease-out both,
    kdcGoldBorderDazzle 1.1s ease-in-out 220ms infinite;
}
.kdc-gold-spark {
  animation: kdcGoldSparkTwinkle 1s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  .kdc-orbit-x,
  .kdc-orbit-y {
    animation-play-state: paused !important;
  }
  .kdc-portrait-sway,
  .kdc-portrait-talk,
  .kdc-bubble-pop,
  .kdc-gold-dazzle-bubble,
  .kdc-gold-spark {
    animation: none !important;
  }
}
`;

function GoogleDriveLogo() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
      <path fill="#0066DA" d="M8.1 3.5h7.8l-3.9 6.8L8.1 3.5z" opacity="0.2" />
      <path fill="#00AC47" d="M8.3 3.5 2 14.5l3.7 6 6.3-11z" />
      <path fill="#FFBA00" d="M15.7 3.5H8.3l6.3 11H22z" />
      <path fill="#0066DA" d="M5.7 20.5h12.6L22 14.5H9.4z" />
    </svg>
  );
}

function GoogleSitesLogo() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
      <path
        fill="#4758B8"
        d="M5 2h10l5 5v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"
      />
      <path fill="#8C9EFF" d="M15 2v5h5z" />
      <rect x="7" y="9.2" width="10" height="2.4" rx="0.6" fill="#FFFFFF" />
      <rect x="7" y="13" width="6" height="5.5" rx="0.6" fill="#FFFFFF" />
      <rect x="14.2" y="13" width="2.8" height="5.5" rx="0.6" fill="#C5CAE9" />
    </svg>
  );
}

function GoogleFormsLogo() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
      <path
        fill="#7248B9"
        d="M5 2h10l5 5v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"
      />
      <path fill="#B39DDB" d="M15 2v5h5z" />
      <circle cx="8" cy="11" r="1.1" fill="#FFFFFF" />
      <rect x="10.5" y="10.1" width="6.5" height="1.8" rx="0.9" fill="#FFFFFF" />
      <circle cx="8" cy="14.5" r="1.1" fill="#FFFFFF" />
      <rect x="10.5" y="13.6" width="6.5" height="1.8" rx="0.9" fill="#FFFFFF" />
      <circle cx="8" cy="18" r="1.1" fill="#FFFFFF" />
      <rect x="10.5" y="17.1" width="4.5" height="1.8" rx="0.9" fill="#FFFFFF" />
    </svg>
  );
}

function CapCutLogo() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="5.5"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="1.6"
      />
      <path
        d="M5.5 7.5a1.5 1.5 0 0 1 1.5-1.5h5.2L19 9.8v2.1L7.3 6.2H7a.4.4 0 0 0-.4.4v3.1L5.5 10.3V7.5z"
        fill="#0F172A"
      />
      <path
        d="M5.5 16.5A1.5 1.5 0 0 0 7 18h5.2L19 14.2v-2.1L7.3 17.8H7a.4.4 0 0 1-.4-.4v-3.1l-1.1-.6v2.8z"
        fill="#0F172A"
      />
      <path
        d="M5.2 8.2 18.8 15.8l-.9 1.6L4.3 9.8l.9-1.6zm13.6 0L5.2 15.8l-.9-1.6L17.9 6.6l.9 1.6z"
        fill="#0F172A"
      />
    </svg>
  );
}

function GeminiAiLogo() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="kdcGeminiGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="52%" stopColor="#9B72CB" />
          <stop offset="100%" stopColor="#F4702F" />
        </linearGradient>
      </defs>
      <path
        fill="url(#kdcGeminiGrad)"
        d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10z"
      />
    </svg>
  );
}

function AntigravityLogo() {
  return (
    <img
      src="/workart/props/logo-antigravity.webp"
      alt=""
      decoding="async"
      className="w-6 h-6 sm:w-8 sm:h-8 object-contain select-none pointer-events-none"
    />
  );
}

function PlsLogo() {
  return (
    <img
      src="/workart/props/logo-pls.webp"
      alt=""
      decoding="async"
      className="w-[44px] h-5 sm:w-[74px] sm:h-7 object-contain select-none pointer-events-none"
    />
  );
}

interface OrbitToolSpec {
  id: string;
  label: string;
  Logo: ComponentType;
  sizeClass: string;
}

interface OrbitGroupSpec {
  id: string;
  anchorClass: string;
  radiiClass: string;
  halfSec: number;
  yPhaseOffsetSec: number;
  tools: OrbitToolSpec[];
}

const ORBIT_GROUPS: OrbitGroupSpec[] = [
  {
    id: 'left-orbit',
    anchorClass: 'left-[22%] top-[59.5%] sm:left-[max(20%,calc(50%-410px))] sm:top-[64px]',
    radiiClass: '[--rx:62px] [--ry:27px] sm:[--rx:82px] sm:[--ry:26px]',
    halfSec: 4.0,
    yPhaseOffsetSec: -2.0,
    tools: [
      { id: 'drive', label: 'Google Drive', Logo: GoogleDriveLogo, sizeClass: 'w-8 h-8 sm:w-11 sm:h-11' },
      { id: 'sites', label: 'Google Sites', Logo: GoogleSitesLogo, sizeClass: 'w-8 h-8 sm:w-11 sm:h-11' },
      { id: 'forms', label: 'Google Forms', Logo: GoogleFormsLogo, sizeClass: 'w-8 h-8 sm:w-11 sm:h-11' },
      { id: 'pls', label: 'PLS KDC Education', Logo: PlsLogo, sizeClass: 'w-[50px] h-8 sm:w-[82px] sm:h-11 px-1' },
    ],
  },
  {
    id: 'right-orbit',
    anchorClass: 'right-[22%] top-[59.5%] sm:right-[max(20%,calc(50%-410px))] sm:top-[64px]',
    radiiClass: '[--rx:54px] [--ry:26px] sm:[--rx:76px] sm:[--ry:25px]',
    halfSec: 3.6,
    yPhaseOffsetSec: -5.4,
    tools: [
      { id: 'gemini', label: 'Gemini AI', Logo: GeminiAiLogo, sizeClass: 'w-8 h-8 sm:w-11 sm:h-11' },
      { id: 'antigravity', label: 'Antigravity', Logo: AntigravityLogo, sizeClass: 'w-8 h-8 sm:w-11 sm:h-11' },
      { id: 'capcut', label: 'CapCut', Logo: CapCutLogo, sizeClass: 'w-8 h-8 sm:w-11 sm:h-11' },
    ],
  },
];

const PINNED_JITTER: readonly [number, number][] = [
  [-3.2, -2],
  [2.7, 3],
  [-2.0, -3],
  [3.4, 2],
  [-1.7, 4],
  [2.3, -1],
  [-2.8, 2],
];

function shuffleWithOrganicJitter<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.map((item, idx) => {
    const [rot, dy] = PINNED_JITTER[idx % PINNED_JITTER.length];
    return { item, rot, dy };
  });
}

function Stage1ClusterTag({
  label,
  Icon,
  testId,
}: {
  label: string;
  Icon: ComponentType<{ className?: string }>;
  testId: string;
}) {
  return (
    <div
      data-stage1-tag={testId}
      className="mb-2 inline-flex items-center gap-1.5 rounded-full border-2 border-slate-900 bg-gradient-to-r from-[#F4702F] to-[#EA580C] px-3.5 py-1 text-white shadow-[0_3px_0_#1E293B]"
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-[#FEF08A]" aria-hidden="true" />
      <span className="text-[11px] sm:text-xs font-black tracking-wide whitespace-nowrap">
        {label}
      </span>
    </div>
  );
}

function PinnedWallCard({
  item,
  rot,
  dy,
  dataAttr,
  cardClass,
  aspectClass,
  isHighlighted = false,
  onClick,
}: {
  item: MediaItem;
  rot: number;
  dy: number;
  dataAttr: 'slide' | 'photo';
  cardClass: string;
  aspectClass: string;
  isHighlighted?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-slide-card={dataAttr === 'slide' ? item.id : undefined}
      data-training-card={dataAttr === 'photo' ? item.id : undefined}
      data-highlighted={isHighlighted ? 'true' : 'false'}
      aria-label={item.caption}
      onClick={onClick}
      className={`group relative bg-white rounded-lg sm:rounded-xl border-2 hover:-translate-y-1 transition-all duration-300 text-left cursor-pointer opacity-100 ${
        isHighlighted
          ? 'border-[#EA580C] ring-2 ring-[#FDE047] shadow-[0_4px_0_#9A3412,0_0_18px_rgba(253,224,71,0.8)] z-10'
          : 'border-slate-900 shadow-[0_4px_0_rgba(15,23,42,0.5)]'
      } ${cardClass}`}
      style={{ transform: `translate3d(0, ${dy}px, 0) rotate(${rot}deg)${isHighlighted ? ' scale(1.035)' : ''}` }}
    >
      <span
        aria-hidden="true"
        className="absolute -top-1.5 sm:-top-2 left-1/2 -translate-x-1/2 w-5 sm:w-8 h-2 sm:h-2.5 bg-amber-200/90 border border-amber-700/35 rotate-[-2deg] shadow-xs pointer-events-none"
      />
      <div className={`relative ${aspectClass} w-full overflow-hidden rounded bg-slate-100 border border-slate-300`}>
        <img
          src={item.thumb}
          alt={item.caption}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {item.type === 'video' && (
          <span className="absolute inset-0 flex items-center justify-center bg-slate-900/25">
            <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#F4702F] border-2 border-white flex items-center justify-center text-white shadow">
              <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current ml-0.5" />
            </span>
          </span>
        )}
      </div>
    </button>
  );
}

export function Stage1KdcImprint({
  progress,
  featuredMedia,
  slideItems,
  activePlatformIndex,
  passedPlatformCount,
  activeBubbleSlot,
  avatarCenterPct,
  isCertUnlocked,
  isActiveStage = true,
  platformRefs,
  certStationRef,
  onOpenMedia,
  onOpenSlide,
}: Stage1KdcImprintProps) {
  const p = Math.max(0, Math.min(1, progress));
  const [randomSlides] = useState(() => shuffleWithOrganicJitter(slideItems));
  const [randomPhotos] = useState(() => shuffleWithOrganicJitter(featuredMedia));
  const activeBubbleSpec =
    activeBubbleSlot !== null ? STAGE1_PODIUM_BUBBLES[activeBubbleSlot] : null;

  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [timerEpoch, setTimerEpoch] = useState<number>(0);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);

  useEffect(() => {
    if (!isActiveStage) return;
    const id = window.setInterval(() => {
      setTurnIndex((prev) => (prev + 1) % 8);
    }, 2600);
    return () => window.clearInterval(id);
  }, [isActiveStage, timerEpoch]);

  useEffect(() => {
    if (!isActiveStage) return;
    const id = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % Math.max(1, randomSlides.length));
    }, 1800);
    return () => window.clearInterval(id);
  }, [isActiveStage, randomSlides.length]);

  const speakerIdx = turnIndex % 4;
  const roundIdx = turnIndex >= 4 ? 1 : 0;
  const activeMentor = TRAINING_MENTORS[speakerIdx];
  const activeQuote = activeMentor.quotes[roundIdx];

  const handleSelectMentor = (idx: number) => {
    setTurnIndex((prev) => {
      if (prev % 4 === idx) {
        return (prev >= 4 ? 0 : 4) + idx;
      }
      return idx;
    });
    setTimerEpoch((c) => c + 1);
  };

  return (
    <section
      aria-label="Chặng 1: KDC Training Hub"
      className="relative w-full h-full min-h-[100dvh] overflow-hidden flex flex-col justify-start"
    >
      <style>{STAGE1_STYLES}</style>

      {/* Full-Bleed Cutaway KDC Training Hub Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-amber-50">
        {/* Continuous terracotta stone base strip behind bottom nav matching Stage 0 height */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[24px] sm:h-[30px] bg-gradient-to-b from-[#4B2E22] to-[#2D1A12] border-t border-[#3A2218]"
        />

        {/* Training Hub interior canvas lifted identically above bottom nav */}
        <div className="absolute inset-x-0 top-0 bottom-[22px] sm:bottom-[28px] overflow-hidden">
          <img
            src="/workart/bg/stage1-hub.webp?v=2"
            alt=""
            decoding="async"
            className="w-[106%] max-w-none h-full object-cover object-bottom"
            style={{
              transform: `translate3d(${-(p * 3.5).toFixed(2)}%, 0, 0)`,
            }}
          />

          {/* Architectural Cutaway Entry Pillar smoothing transition from Stage 0 KDC facade */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-6 sm:w-10 bg-gradient-to-r from-[#5A2816]/75 via-[#C24E1E]/35 to-transparent"
          />
        </div>
      </div>

      {/* Top-Center In-World Signboard */}
      <div className="relative z-20 pt-12 sm:pt-3 px-3 flex justify-center pointer-events-none">
        <div
          data-stage1-signboard="true"
          className="inline-flex items-center gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl bg-gradient-to-b from-amber-800 to-amber-950 border-2 border-slate-900 shadow-[0_4px_0_#1E293B] text-white max-w-[340px] sm:max-w-lg"
        >
          <img
            src="/kdc_logo_orange.webp"
            alt="KDC"
            className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded-full bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#FCD1A6] leading-none">
              Dấu ấn KDC
            </p>
            <p className="mt-0.5 text-[10.5px] sm:text-sm font-extrabold leading-snug">
              Ngày đầu “bắt sóng” - Chóng mặt “nạp file”
            </p>
          </div>
        </div>
      </div>

      {/* Floating Orbital Digital Application Bubbles (Left 4 CW, Right 3 CCW) */}
      <div
        className="pointer-events-none absolute inset-0 z-[18] overflow-hidden"
        aria-label="Ứng dụng số được tập huấn tại KDC"
      >
        {ORBIT_GROUPS.map((group) => {
          const periodSec = group.halfSec * 2;
          return (
            <div
              key={group.id}
              className={`absolute w-0 h-0 ${group.anchorClass} ${group.radiiClass} select-none`}
              style={{ '--orbit-half': `${group.halfSec}s` } as CSSProperties}
            >
              {group.tools.map((tool, idx) => {
                const LogoComp = tool.Logo;
                const xDelaySec = -(idx * (periodSec / group.tools.length));
                const yDelaySec = xDelaySec + group.yPhaseOffsetSec;
                return (
                  <div
                    key={tool.id}
                    className="kdc-orbit-y absolute left-0 top-0"
                    style={{ animationDelay: `${yDelaySec.toFixed(2)}s` }}
                  >
                    <div
                      className="kdc-orbit-x"
                      style={{ animationDelay: `${xDelaySec.toFixed(2)}s` }}
                    >
                      <div
                        data-tool-badge={tool.id}
                        aria-label={tool.label}
                        title={tool.label}
                        className={`-translate-x-1/2 -translate-y-1/2 ${tool.sizeClass} rounded-2xl bg-gradient-to-b from-white via-amber-50/95 to-orange-50/90 border-2 border-[#3B1D0E] shadow-[0_4px_0_#3B1D0E,0_8px_18px_rgba(244,112,47,0.2)] flex items-center justify-center`}
                      >
                        <LogoComp />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* 3-Column Training Showcase: Zone A Left (Slides) — Zone C Center (Mentors + Short 2-Line Bubble) — Zone B Right (Photos) */}
      <div className="relative z-20 pt-1 sm:pt-1.5 px-2 sm:px-5 lg:px-7 w-full grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 sm:gap-5 lg:gap-9 items-start">
        {/* Khu vực C: Chính giữa (Desktop: cột giữa; Mobile: hàng đầu) — Phóng to hơn 1 chút, bubble giữ gọn ngắt 2 hàng */}
        <div
          data-stage1-mentors="true"
          className="col-span-2 sm:col-span-1 order-1 sm:order-2 justify-self-center sm:mt-[10px] flex flex-col items-center"
        >
          <Stage1ClusterTag
            testId="leader-quotes"
            label="Câu nói huyền thoại của leader"
            Icon={MessageSquareQuote}
          />
          <div
            data-mentor-bubble="true"
            aria-live="polite"
            className="relative w-[308px] sm:w-[386px] min-h-[58px] sm:min-h-[76px] flex items-center justify-center rounded-2xl bg-[#FFFBEB]/98 border-2 border-slate-900 px-3.5 sm:px-4 py-2 sm:py-2.5 shadow-[0_4px_0_#1E293B] text-center"
          >
            <p
              key={turnIndex}
              className="kdc-bubble-pop text-[15.5px] sm:text-[20px] font-extrabold text-slate-900 leading-[1.32] text-balance"
            >
              {activeQuote}
            </p>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-[240px] sm:w-[340px] h-0"
            >
              <span
                className="absolute top-0 -translate-x-1/2 w-3 h-3 rotate-45 bg-[#FFFBEB] border-r-2 border-b-2 border-slate-900 transition-[left] duration-200"
                style={{ left: `${12.5 + speakerIdx * 25}%` }}
              />
            </div>
          </div>

          <div className="mt-2.5 sm:mt-3 w-[240px] sm:w-[340px] grid grid-cols-4 gap-2 sm:gap-3 justify-items-center">
            {TRAINING_MENTORS.map((mentor, idx) => {
              const isSpeaking = idx === speakerIdx;
              return (
                <button
                  key={mentor.id}
                  type="button"
                  data-mentor-card={mentor.id}
                  data-speaking={isSpeaking ? 'true' : 'false'}
                  aria-label={mentor.alt}
                  aria-pressed={isSpeaking}
                  onClick={() => handleSelectMentor(idx)}
                  style={{ animationDelay: isSpeaking ? '0ms' : mentor.delay }}
                  className={`${
                    isSpeaking ? 'kdc-portrait-talk' : 'kdc-portrait-sway'
                  } relative w-[51px] h-[82px] sm:w-[73px] sm:h-[118px] rounded-lg overflow-hidden border-2 bg-[#F1FCFE] transition-all duration-200 cursor-pointer select-none ${
                    isSpeaking
                      ? 'border-[#EA580C] ring-2 ring-[#FDE047] shadow-[0_4px_0_#9A3412,0_0_16px_rgba(253,224,71,0.75)] opacity-100'
                      : 'border-slate-900 shadow-[0_3px_0_#1E293B] opacity-90 hover:opacity-100'
                  }`}
                >
                  <img
                    src={mentor.src}
                    alt={mentor.alt}
                    decoding="async"
                    className="w-full h-full object-cover object-top pointer-events-none select-none"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Khu vực A: Cân đối bên trái tâm (2 cột × 3 hàng slide tập huấn, lần lượt nổi viền vàng) */}
        <div
          data-stage1-slides="true"
          className="col-span-1 order-2 sm:order-1 justify-self-end sm:mt-[60px] w-full sm:w-[min(27vw,calc((100dvh-396px)*0.88))] sm:max-w-[400px] flex flex-col items-center"
        >
          <Stage1ClusterTag
            testId="curriculum"
            label="Chương trình đào tạo"
            Icon={BookOpen}
          />
          <div className="w-full grid grid-cols-2 gap-1.5 sm:gap-2.5 pt-1">
            {randomSlides.map(({ item, rot, dy }, idx) => (
              <PinnedWallCard
                key={item.id}
                item={item}
                rot={rot}
                dy={dy}
                dataAttr="slide"
                cardClass="p-0.5 sm:p-1.5 pb-1 sm:pb-2"
                aspectClass="aspect-video"
                isHighlighted={idx === activeSlideIdx}
                onClick={() => {
                  setActiveSlideIdx(idx);
                  onOpenSlide(item.id);
                }}
              />
            ))}
          </div>
        </div>

        {/* Khu vực B: Cân đối bên phải tâm (3 cột × 3 hàng hình/video tập huấn random, giữ khoảng hở phía trên Trạm Chứng Nhận) */}
        <div
          data-stage1-photos="true"
          className="col-span-1 order-3 sm:order-3 justify-self-start sm:mt-[60px] w-full sm:w-[min(27.5vw,calc((100dvh-396px)*0.9))] sm:max-w-[404px] flex flex-col items-center"
        >
          <Stage1ClusterTag
            testId="memories"
            label="Khoảnh khắc đáng nhớ"
            Icon={Camera}
          />
          <div className="w-full grid grid-cols-3 gap-1.5 sm:gap-2.5 pt-1">
            {randomPhotos.map(({ item, rot, dy }) => (
              <PinnedWallCard
                key={item.id}
                item={item}
                rot={rot}
                dy={dy}
                dataAttr="photo"
                cardClass="w-full p-0.5 sm:p-1 pb-1 sm:pb-1.5"
                aspectClass="aspect-[1.22/1]"
                onClick={() => onOpenMedia(item.id)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Lower Interactive Track: 4 Varying-Height WorkArt Oak & Gold Podiums + KDC Certificate Station */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[76px] sm:bottom-[84px] z-[15] h-[160px]"
        aria-label="Chuỗi 4 bục năng lực và trạm nhận chứng nhận KDC"
      >
        {COMPETENCY_PLATFORMS.map((plat, idx) => {
          const isCurrent = activePlatformIndex === idx;
          const isCompleted = idx < passedPlatformCount;
          const isLit = isCurrent || isCompleted;

          const deckBackground = isCurrent
            ? 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 55%, #D97706 100%)'
            : isCompleted
              ? 'linear-gradient(180deg, #FDE68A 0%, #EA580C 60%, #9A3412 100%)'
              : 'linear-gradient(180deg, #FCD1A6 0%, #D97736 55%, #9A4A1E 100%)';

          return (
            <div
              key={plat.id}
              ref={(el) => platformRefs?.(el, idx)}
              data-platform-id={plat.id}
              data-platform-idx={idx}
              data-active={isCurrent ? 'true' : 'false'}
              data-completed={isCompleted ? 'true' : 'false'}
              className={`absolute bottom-0 ${plat.leftClass} w-[13.5%] sm:w-[12.5%] ${plat.heightClass} flex flex-col justify-between transition-all duration-200`}
            >
              {/* Soft Ground Contact Shadow under Plinth */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-[106%] h-2.5 rounded-full bg-[#2D1A12]/45 blur-[1.5px]"
              />

              {/* Top Bevelled Stage Plank (Avatar lands cleanly at the top edge) */}
              <div
                className={`relative z-10 h-[11px] sm:h-[14px] w-full rounded-t-[7px] border-2 border-[#3B1D0E] transition-all duration-200 ${
                  isCurrent
                    ? 'ring-2 ring-[#FEF08A] shadow-[0_0_16px_rgba(253,224,71,0.75)]'
                    : ''
                }`}
                style={{ background: deckBackground }}
              >
                <div className="h-[2.5px] w-full rounded-t bg-white/55" />
              </div>

              {/* Recessed Oak Timber Pillar Body */}
              <div
                className="relative z-10 flex-1 w-[88%] mx-auto border-x-2 border-[#3B1D0E] flex items-center justify-center overflow-hidden"
                style={{
                  background:
                    'linear-gradient(90deg, #8C421E 0%, #B85D2B 18%, #C96B35 50%, #9E4B22 85%, #733416 100%)',
                }}
              >
                <div
                  aria-hidden="true"
                  className="inset-x-1.5 sm:inset-x-2.5 inset-y-1 sm:inset-y-1.5 absolute rounded-xs border border-[#5A2816]/70 bg-gradient-to-b from-[#7C3718]/55 to-[#4A1F0D]/65"
                />
                <div
                  aria-hidden="true"
                  className={`relative z-10 h-[4px] sm:h-[5px] w-[58%] rounded-full transition-all duration-200 ${
                    isCurrent
                      ? 'bg-[#FEF08A] shadow-[0_0_10px_rgba(254,240,138,0.95)]'
                      : isCompleted
                        ? 'bg-[#FDBA74] shadow-[0_0_6px_rgba(253,186,116,0.75)]'
                        : 'bg-amber-200/30'
                  }`}
                />
              </div>

              {/* Grounded Timber Plinth Base */}
              <div
                aria-hidden="true"
                className="relative z-10 h-[5px] sm:h-[7px] w-[96%] mx-auto rounded-b-[3px] border-2 border-[#3B1D0E] bg-gradient-to-b from-[#7C3A1D] to-[#4B210E]"
              />

              {/* Crisp 2-Line Label Pill directly beneath floor line in fascia zone (does not alter block height!) */}
              <div
                data-podium-label={plat.id}
                className={`absolute top-full mt-[1px] sm:mt-1 left-1/2 -translate-x-1/2 w-max max-w-[60px] sm:max-w-[148px] px-1 sm:px-2.5 py-[1px] sm:py-0.5 rounded-md border border-[#3B1D0E] text-center leading-tight shadow transition-colors ${
                  isCurrent
                    ? 'bg-[#FEF08A] text-slate-950'
                    : isLit
                      ? 'bg-[#451A03] border-amber-300 text-amber-100'
                      : 'bg-[#451A03]/92 border-amber-400/50 text-amber-50'
                }`}
              >
                <span
                  className={`block text-[6px] sm:text-[9px] font-bold leading-none ${
                    isCurrent ? 'text-amber-900' : 'text-[#FCD1A6]'
                  }`}
                >
                  Tập huấn
                </span>
                <span className="mt-0.5 block text-[7px] sm:text-[10px] font-black leading-[1.05] sm:whitespace-nowrap whitespace-normal">
                  {plat.label}
                </span>
              </div>
            </div>
          );
        })}

        {/* Final Certificate Pedestal Station at Right End of Training Hub */}
        <div
          ref={certStationRef}
          data-cert-station="true"
          data-unlocked={isCertUnlocked ? 'true' : 'false'}
          className="absolute bottom-0 left-[75%] sm:left-[77%] w-[14%] sm:w-[12%] flex flex-col items-center"
        >
          {/* Elevated Certificate Arch Banner hovering cleanly above teacher head */}
          <div
            className={`mb-[148px] sm:mb-[184px] -translate-x-5 sm:translate-x-0 inline-flex flex-col items-center gap-0.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl border-2 border-slate-900 shadow-[0_4px_0_#1E293B] transition-all duration-300 ${
              activeBubbleSlot === 'cert' ? 'opacity-0 scale-95' : 'opacity-100'
            } ${
              isCertUnlocked
                ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-slate-950 scale-105 ring-4 ring-[#FDE047]/65'
                : 'bg-white/95 text-slate-900'
            }`}
          >
            <div className="flex items-center gap-1">
              <Award
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  isCertUnlocked ? 'text-[#B45309]' : 'text-[#F4702F]'
                }`}
              />
              <span className="text-[8.5px] sm:text-[10.5px] font-black uppercase tracking-wide whitespace-nowrap">
                {isCertUnlocked ? 'Nhận Chứng Nhận!' : 'Trạm Chứng Nhận'}
              </span>
            </div>
          </div>

          {/* Low Oak & Gold Stage Mat on Floor */}
          <div
            className={`w-full h-[11px] sm:h-[13px] rounded-t-[7px] border-2 border-[#3B1D0E] transition-all duration-200 ${
              isCertUnlocked ? 'ring-2 ring-[#FEF08A] shadow-[0_0_14px_rgba(253,224,71,0.75)]' : ''
            }`}
            style={{
              background: isCertUnlocked
                ? 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 60%, #D97706 100%)'
                : 'linear-gradient(180deg, #FCD1A6 0%, #EA580C 60%, #9A3412 100%)',
            }}
          >
            <div className="h-[2.5px] w-full rounded-t bg-white/55" />
          </div>
          <div
            className="absolute top-full mt-1.5 left-1/2 -translate-x-1/2 w-max px-1.5 sm:px-2 py-0.5 rounded-md bg-slate-900 border border-[#FDE047]/70 text-[#FDE047] text-[8.5px] sm:text-[10px] font-black whitespace-nowrap shadow"
          >
            Chứng nhận KDC 🎓
          </div>
        </div>
      </div>

      {/* Bubble Chat cỡ lớn theo từng bục tập huấn & bục Chứng nhận KDC */}
      {activeBubbleSpec !== null && (
        <div
          key={String(activeBubbleSpec.slot)}
          data-stage1-podium-bubble={String(activeBubbleSpec.slot)}
          className={`pointer-events-none absolute ${activeBubbleSpec.bottomClass} ${
            activeBubbleSpec.isWide ? 'kdc-s1-bubble-wide' : 'kdc-s1-bubble-compact'
          } z-40 w-max max-w-[min(calc(100vw-24px),300px)] sm:max-w-[420px] md:max-w-[460px] -translate-x-1/2`}
          style={{
            left: `clamp(var(--bubble-edge), ${avatarCenterPct.toFixed(2)}%, calc(100% - var(--bubble-edge)))`,
          }}
        >
          <div
            className={`relative rounded-2xl sm:rounded-3xl px-4 py-2.5 sm:px-6 sm:py-3.5 text-center ${
              activeBubbleSpec.isGoldDazzle
                ? 'kdc-gold-dazzle-bubble border-[3.5px] sm:border-4 border-[#FDE047] bg-gradient-to-b from-[#FFFDF2] via-[#FEF9C3] to-[#FDE68A] text-[#451A03]'
                : 'kdc-bubble-pop border-[3px] border-slate-900 bg-white text-slate-900 shadow-[0_7px_0_#1E293B]'
            }`}
          >
            {activeBubbleSpec.isGoldDazzle && (
              <>
                <span
                  aria-hidden="true"
                  className="kdc-gold-spark pointer-events-none absolute -top-2.5 -left-2 text-sm sm:text-base leading-none text-[#FEF08A] drop-shadow-[0_0_6px_rgba(250,204,21,1)]"
                >
                  ✦
                </span>
                <span
                  aria-hidden="true"
                  style={{ animationDelay: '450ms' }}
                  className="kdc-gold-spark pointer-events-none absolute -top-2.5 -right-2 text-sm sm:text-base leading-none text-[#FEF08A] drop-shadow-[0_0_6px_rgba(250,204,21,1)]"
                >
                  ✦
                </span>
              </>
            )}
            <p className="text-base sm:text-xl md:text-2xl font-black tracking-tight leading-snug text-balance">
              {activeBubbleSpec.content}
            </p>
            <span
              aria-hidden="true"
              className={`absolute -bottom-2.5 sm:-bottom-3 left-1/2 -translate-x-1/2 w-4 h-4 sm:w-5 sm:h-5 rotate-45 ${
                activeBubbleSpec.isGoldDazzle
                  ? 'border-r-[3.5px] border-b-[3.5px] sm:border-r-4 sm:border-b-4 border-[#FDE047] bg-[#FDE68A] shadow-[3px_3px_10px_rgba(250,204,21,0.95)]'
                  : 'border-r-[3px] border-b-[3px] border-slate-900 bg-white'
              }`}
            />
          </div>
        </div>
      )}
    </section>
  );
}
