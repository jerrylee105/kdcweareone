import {
  BookOpen,
  Check,
  ClipboardList,
  Clapperboard,
  CloudRain,
  FileText,
  Presentation,
  School,
  Sparkles,
} from 'lucide-react';

export interface Stage2StarItem {
  id: string;
  label: string;
  shortLabel: string;
  xPct: number;
  topPct: number;
  uHit: number;
  badgeClass: string;
  Icon: typeof FileText;
}

export interface Stage2SchoolNode {
  index: number;
  step: number;
  name: string;
  xPct: number;
  topPct: number;
  bubbleText: string;
  emoji: string;
  isDestination?: boolean;
}

export const STAGE2_STAR_ITEMS: readonly Stage2StarItem[] = [
  {
    id: 'giao-an',
    label: 'Giáo án',
    shortLabel: 'Giáo án',
    xPct: 7.5,
    topPct: 21.5,
    uHit: 0.045,
    badgeClass: 'bg-sky-500 text-white border-sky-900',
    Icon: FileText,
  },
  {
    id: 'bai-giang',
    label: 'Bài giảng',
    shortLabel: 'Bài giảng',
    xPct: 13.0,
    topPct: 33.5,
    uHit: 0.105,
    badgeClass: 'bg-[#F4702F] text-white border-slate-900',
    Icon: Presentation,
  },
  {
    id: 'huong-dan',
    label: 'Hướng dẫn',
    shortLabel: 'Hướng dẫn',
    xPct: 18.5,
    topPct: 21.5,
    uHit: 0.165,
    badgeClass: 'bg-emerald-500 text-white border-emerald-950',
    Icon: BookOpen,
  },
  {
    id: 'phieu-hoat-dong',
    label: 'Phiếu hoạt động',
    shortLabel: 'Phiếu HĐ',
    xPct: 24.0,
    topPct: 33.5,
    uHit: 0.225,
    badgeClass: 'bg-violet-500 text-white border-violet-950',
    Icon: ClipboardList,
  },
  {
    id: 'video',
    label: 'Video',
    shortLabel: 'Video',
    xPct: 29.5,
    topPct: 21.5,
    uHit: 0.285,
    badgeClass: 'bg-rose-500 text-white border-rose-950',
    Icon: Clapperboard,
  },
];

export const STAGE2_SCHOOL_NODES: readonly Stage2SchoolNode[] = [
  {
    index: 0,
    step: 1,
    name: 'Điểm trường 1',
    xPct: 42.0,
    topPct: 43.0,
    bubbleText: 'Nhầm trường',
    emoji: '😅',
  },
  {
    index: 1,
    step: 2,
    name: 'Điểm trường 2',
    xPct: 53.0,
    topPct: 24.5,
    bubbleText: 'Đi trễ',
    emoji: '⏰',
  },
  {
    index: 2,
    step: 3,
    name: 'Điểm trường 3',
    xPct: 64.0,
    topPct: 43.0,
    bubbleText: 'Hư xe',
    emoji: '🔧',
  },
  {
    index: 3,
    step: 4,
    name: 'Điểm trường 4',
    xPct: 75.5,
    topPct: 24.5,
    bubbleText: 'Sai lịch',
    emoji: '📅',
  },
  {
    index: 4,
    step: 5,
    name: 'Điểm trường 5',
    xPct: 86.0,
    topPct: 40.5,
    bubbleText: 'Tới đúng trường rồi',
    emoji: '🎉',
    isDestination: true,
  },
];

const BAG_X_PCT = 16.5;
const BAG_TOP_PCT = 46.5;

interface Stage2BikeSegment {
  id: string;
  uStart: number;
  uEnd: number;
  dir: 1 | -1;
  kind: 'entry' | 'main' | 'detour';
  p0: readonly [number, number];
  c1: readonly [number, number];
  c2: readonly [number, number];
  p3: readonly [number, number];
}

// Đường cong sơ đồ đồng bộ 100% giữa line SVG và tọa độ chạy của xe máy Honda Dream trắng
const STAGE2_BIKE_SEGMENTS: readonly Stage2BikeSegment[] = [
  {
    id: 'entry-1',
    uStart: 0.35,
    uEnd: 0.415,
    dir: 1,
    kind: 'entry',
    p0: [22.5, 46.5],
    c1: [29.0, 47.2],
    c2: [36.0, 46.8],
    p3: [42.0, 46.2],
  },
  {
    id: 'main-1-2',
    uStart: 0.415,
    uEnd: 0.495,
    dir: 1,
    kind: 'main',
    p0: [42.0, 46.2],
    c1: [45.5, 37.5],
    c2: [49.0, 30.0],
    p3: [53.0, 27.8],
  },
  {
    id: 'main-2-3',
    uStart: 0.495,
    uEnd: 0.575,
    dir: 1,
    kind: 'main',
    p0: [53.0, 27.8],
    c1: [57.5, 26.0],
    c2: [61.0, 37.5],
    p3: [64.0, 46.2],
  },
  {
    id: 'detour-3-back',
    uStart: 0.575,
    uEnd: 0.65,
    dir: -1,
    kind: 'detour',
    p0: [64.0, 46.2],
    c1: [59.5, 54.0],
    c2: [51.0, 54.0],
    p3: [47.0, 49.0],
  },
  {
    id: 'main-loop-4',
    uStart: 0.65,
    uEnd: 0.735,
    dir: 1,
    kind: 'main',
    p0: [47.0, 49.0],
    c1: [55.0, 54.0],
    c2: [68.5, 39.0],
    p3: [75.5, 27.8],
  },
  {
    id: 'detour-4-back',
    uStart: 0.735,
    uEnd: 0.795,
    dir: -1,
    kind: 'detour',
    p0: [75.5, 27.8],
    c1: [71.5, 18.8],
    c2: [63.5, 18.2],
    p3: [59.5, 22.8],
  },
  {
    id: 'main-loop-5',
    uStart: 0.795,
    uEnd: 0.87,
    dir: 1,
    kind: 'main',
    p0: [59.5, 22.8],
    c1: [66.5, 17.5],
    c2: [79.0, 31.5],
    p3: [86.0, 43.8],
  },
];

interface Stage2BikeState {
  visible: boolean;
  xPct: number;
  topPct: number;
  facingLeft: boolean;
  tiltDeg: number;
  parked: boolean;
}

function segmentToSvgPath(seg: Stage2BikeSegment): string {
  return `M ${seg.p0[0]} ${seg.p0[1]} C ${seg.c1[0]} ${seg.c1[1]}, ${seg.c2[0]} ${seg.c2[1]}, ${seg.p3[0]} ${seg.p3[1]}`;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function computeBikeState(u: number): Stage2BikeState {
  if (u < 0.35) {
    const start = STAGE2_BIKE_SEGMENTS[0].p0;
    return {
      visible: false,
      xPct: start[0],
      topPct: start[1],
      facingLeft: false,
      tiltDeg: 0,
      parked: false,
    };
  }

  const lastSeg = STAGE2_BIKE_SEGMENTS[STAGE2_BIKE_SEGMENTS.length - 1];
  if (u >= lastSeg.uEnd) {
    return {
      visible: true,
      xPct: lastSeg.p3[0],
      topPct: lastSeg.p3[1],
      facingLeft: false,
      tiltDeg: 0,
      parked: true,
    };
  }

  const seg =
    STAGE2_BIKE_SEGMENTS.find((item) => u >= item.uStart && u <= item.uEnd) ??
    STAGE2_BIKE_SEGMENTS[0];
  const t = clamp01((u - seg.uStart) / Math.max(0.0001, seg.uEnd - seg.uStart));
  const mt = 1 - t;

  const xPct =
    mt * mt * mt * seg.p0[0] +
    3 * mt * mt * t * seg.c1[0] +
    3 * mt * t * t * seg.c2[0] +
    t * t * t * seg.p3[0];
  const topPct =
    mt * mt * mt * seg.p0[1] +
    3 * mt * mt * t * seg.c1[1] +
    3 * mt * t * t * seg.c2[1] +
    t * t * t * seg.p3[1];

  const dx =
    3 * mt * mt * (seg.c1[0] - seg.p0[0]) +
    6 * mt * t * (seg.c2[0] - seg.c1[0]) +
    3 * t * t * (seg.p3[0] - seg.c2[0]);
  const dy =
    3 * mt * mt * (seg.c1[1] - seg.p0[1]) +
    6 * mt * t * (seg.c2[1] - seg.c1[1]) +
    3 * t * t * (seg.p3[1] - seg.c2[1]);

  const rawAngle = (Math.atan2(dy, Math.max(4, Math.abs(dx))) * 180) / Math.PI;
  const tiltDeg = Math.max(-14, Math.min(14, rawAngle));

  return {
    visible: true,
    xPct,
    topPct,
    facingLeft: seg.dir < 0,
    tiltDeg,
    parked: false,
  };
}

const STAGE2_ANIMATIONS = `
@keyframes kdcStarTwinkle {
  0%, 100% { transform: scale(1) rotate(0deg); filter: drop-shadow(0 0 6px rgba(251, 191, 36, 0.72)); }
  50% { transform: scale(1.1) rotate(6deg); filter: drop-shadow(0 0 12px rgba(251, 191, 36, 0.98)); }
}
@keyframes kdcRainSheet {
  0% { background-position: 0px 0px; }
  100% { background-position: -32px 64px; }
}
@keyframes kdcBubblePop {
  0% { transform: translateY(6px) scale(0.92); opacity: 0.4; }
  100% { transform: translateY(0px) scale(1); opacity: 1; }
}
@keyframes kdcBikeRide {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-1.5px); }
}
@keyframes kdcBikeStall {
  0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
  30% { transform: translate(-1px, -1px) rotate(-3deg); }
  65% { transform: translate(1px, 0.5px) rotate(2.5deg); }
}
@keyframes kdcSchoolBounce {
  0% { transform: scale(1); }
  45% { transform: scale(var(--sch-hi)); }
  72% { transform: scale(calc(var(--sch-lo) - 0.04)); }
  100% { transform: scale(var(--sch-lo)); }
}
.kdc-star-twinkle {
  animation: kdcStarTwinkle 2.1s ease-in-out infinite;
}
.kdc-local-rain {
  background-image: repeating-linear-gradient(
    108deg,
    transparent 0px,
    transparent 13px,
    rgba(186, 230, 253, 0.28) 13px,
    rgba(186, 230, 253, 0.28) 14.5px
  );
  background-size: 64px 64px;
  animation: kdcRainSheet 0.42s linear infinite;
}
.kdc-bubble-pop {
  animation: kdcBubblePop 200ms ease-out both;
}
.kdc-bike-ride {
  animation: kdcBikeRide 260ms ease-in-out infinite;
}
.kdc-bike-stalled {
  animation: kdcBikeStall 340ms ease-in-out infinite;
}
.kdc-school-active-bounce {
  --sch-lo: 1.22;
  --sch-hi: 1.28;
  transform: scale(var(--sch-lo));
  animation: kdcSchoolBounce 520ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}
.kdc-bubble-anchor {
  --bubble-edge: 124px;
}
@media (min-width: 640px) {
  .kdc-school-active-bounce {
    --sch-lo: 1.32;
    --sch-hi: 1.4;
  }
  .kdc-bubble-anchor {
    --bubble-edge: 176px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .kdc-star-twinkle,
  .kdc-local-rain,
  .kdc-bubble-pop,
  .kdc-bike-ride,
  .kdc-bike-stalled,
  .kdc-school-active-bounce {
    animation: none !important;
  }
}
`;

export interface Stage2ProfessionProps {
  progress: number;
  avatarCenterPct: number;
  activeSchoolIndex: number | null;
  visitedSchoolMask: readonly boolean[];
}

export function Stage2Profession({
  progress,
  avatarCenterPct,
  activeSchoolIndex,
  visitedSchoolMask,
}: Stage2ProfessionProps) {
  const u = clamp01(progress);

  const collectedMask = STAGE2_STAR_ITEMS.map((item) => u >= item.uHit + 0.036);
  const collectedCount = collectedMask.filter(Boolean).length;
  const activeSchool =
    activeSchoolIndex !== null ? (STAGE2_SCHOOL_NODES[activeSchoolIndex] ?? null) : null;
  const isRainingZone = u >= 0.35 && u < 0.855;
  const bikeState = computeBikeState(u);

  return (
    <section
      aria-label="Trang 3: Chuyện nghề — Đêm cày giáo án, Sáng ngủ quên"
      className="relative w-full h-full min-h-[100dvh] overflow-hidden flex flex-col justify-start"
    >
      <style>{STAGE2_ANIMATIONS}</style>

      {/* Nền tranh minh họa 2D: Tối bên trái (Đêm cày giáo án) -> Mưa ở giữa -> Sáng nắng bên phải */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-slate-950">
        {/* Dải gạch đá sát đáy đồng bộ với Trang 2 để giữ thanh điều hướng dưới */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[24px] sm:h-[30px] bg-gradient-to-b from-[#4B2E22] to-[#2D1A12] border-t border-[#3A2218]"
        />

        <div className="absolute inset-x-0 top-0 bottom-[22px] sm:bottom-[28px] overflow-hidden">
          <img
            src="/workart/bg/stage2-journey.webp?v=3"
            alt=""
            decoding="async"
            className="w-full h-full object-cover object-bottom"
          />

          {/* Lớp mưa rào cục bộ ở khu vực sơ đồ 5 điểm trường */}
          <div
            aria-hidden="true"
            className={`kdc-local-rain absolute inset-y-0 left-[34%] right-[18%] transition-opacity duration-300 ${
              isRainingZone ? 'opacity-90' : 'opacity-35'
            }`}
            style={{
              maskImage:
                'linear-gradient(90deg, transparent 0%, black 12%, black 85%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(90deg, transparent 0%, black 12%, black 85%, transparent 100%)',
            }}
          />
        </div>
      </div>

      {/* Bảng Tiêu đề căn giữa đầu trang (đồng bộ kiểu bảng Trang 2) */}
      <div className="relative z-20 pt-12 sm:pt-3 px-3 flex flex-col items-center gap-1.5 pointer-events-none">
        <div
          data-stage2-signboard="true"
          className="inline-flex items-center gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-amber-300/85 shadow-[0_4px_0_#0F172A] text-white max-w-[338px] sm:max-w-lg"
        >
          <img
            src="/kdc_logo_orange.webp"
            alt="KDC"
            className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded-full bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#FCD1A6] leading-none">
              Chuyện nghề
            </h2>
            <p className="mt-0.5 text-[11px] sm:text-sm font-extrabold leading-snug text-white">
              Đêm cày giáo án, Sáng ngủ quên
            </p>
          </div>
        </div>
      </div>

      {/* Không gian tương tác chính trên toàn màn hình */}
      <div className="pointer-events-none absolute inset-0 z-[18]">
        {/* ================= KHU VỰC 1: HÁI SAO & NẠP 5 HỌC LIỆU VÀO BA LÔ ================= */}
        {STAGE2_STAR_ITEMS.map((item, idx) => {
          const isCollected = collectedMask[idx];
          const dropStart = item.uHit - 0.012;
          const dropEnd = item.uHit + 0.048;
          const isDropping = u >= dropStart && u <= dropEnd;
          const dropT = isDropping ? clamp01((u - dropStart) / (dropEnd - dropStart)) : 0;
          const easeT = 1 - (1 - dropT) * (1 - dropT);
          const curX = lerp(item.xPct, BAG_X_PCT, easeT);
          const curY = lerp(item.topPct + 3, BAG_TOP_PCT + 1, dropT * dropT) - Math.sin(Math.PI * dropT) * 4;
          const IconComp = item.Icon;

          return (
            <div key={item.id}>
              {/* Ngôi sao trên bầu trời đêm */}
              <div
                data-stage2-star={item.id}
                data-collected={isCollected ? 'true' : 'false'}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 transition-opacity duration-200"
                style={{
                  left: `${item.xPct}%`,
                  top: `${item.topPct}%`,
                  opacity: isCollected ? 0.45 : 1,
                }}
              >
                <div
                  className={`relative flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 ${
                    isCollected
                      ? 'bg-emerald-950/85 border-emerald-400 text-emerald-300'
                      : 'kdc-star-twinkle bg-indigo-950/85 border-amber-300 text-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                  }`}
                >
                  {isCollected ? (
                    <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" aria-hidden="true" />
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      className="w-5 h-5 sm:w-6 sm:h-6 fill-amber-300 stroke-amber-900"
                      strokeWidth="1.4"
                      aria-hidden="true"
                    >
                      <path d="M12 2.4l2.8 5.7 6.3.9-4.55 4.44 1.07 6.26L12 16.75 6.38 19.7l1.07-6.26L2.9 9l6.3-.9L12 2.4z" />
                    </svg>
                  )}
                  <span
                    className={`absolute -bottom-1 -right-1 w-4 h-4 sm:w-4.5 sm:h-4.5 rounded-full border flex items-center justify-center ${item.badgeClass}`}
                  >
                    <IconComp className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
                  </span>
                </div>

                <span className="max-w-[46px] sm:max-w-none text-center rounded-md bg-slate-950/85 border border-amber-200/35 px-1 sm:px-1.5 py-[1px] text-[7.5px] sm:text-[10px] font-bold leading-tight text-amber-100 whitespace-normal sm:whitespace-nowrap">
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.shortLabel}</span>
                </span>
              </div>

              {/* Icon học liệu thả rơi từ ngôi sao bay vào Ba lô */}
              {isDropping && (
                <div
                  data-stage2-dropping={item.id}
                  className="absolute z-30 flex items-center gap-1 rounded-full border-2 border-slate-900 bg-white px-2 py-0.5 shadow-[0_4px_12px_rgba(251,191,36,0.6)]"
                  style={{
                    left: `${curX.toFixed(2)}%`,
                    top: `${curY.toFixed(2)}%`,
                    transform: `translate(-50%, -50%) scale(${(1.08 - 0.35 * dropT).toFixed(2)})`,
                  }}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center border ${item.badgeClass}`}
                  >
                    <IconComp className="w-2.5 h-2.5" aria-hidden="true" />
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-black text-slate-900 whitespace-nowrap">
                    {item.label}
                  </span>
                </div>
              )}
            </div>
          );
        })}

        {/* Ba lô đi dạy KDC thu gom 5 học liệu */}
        <div
          data-stage2-backpack="true"
          data-collected-count={collectedCount}
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-amber-300/80 bg-slate-950/88 px-1.5 py-1.5 sm:px-3 sm:py-2 shadow-[0_6px_18px_rgba(15,23,42,0.75)] backdrop-blur-sm w-[122px] sm:w-[214px]"
          style={{ left: `${BAG_X_PCT}%`, top: `${BAG_TOP_PCT}%` }}
        >
          <div className="flex items-center justify-between gap-1 sm:gap-1.5">
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              {/* SVG Ba lô cam-xanh đen KDC */}
              <svg
                viewBox="0 0 36 38"
                className="w-[18px] h-[18px] sm:w-8 sm:h-8 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M12 9V6.5a5.5 5.5 0 0 1 12 0V9"
                  fill="none"
                  stroke="#FCD1A6"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <rect
                  x="6"
                  y="9"
                  width="24"
                  height="25"
                  rx="7"
                  fill="#1E293B"
                  stroke="#F8FAFC"
                  strokeWidth="1.6"
                />
                <path
                  d="M7 16c0-4 2-6 11-6s11 2 11 6v3H7v-3z"
                  fill="#F4702F"
                />
                <rect
                  x="10"
                  y="21"
                  width="16"
                  height="9"
                  rx="2.5"
                  fill="#334155"
                  stroke="#FDBA74"
                  strokeWidth="1.2"
                />
                <circle cx="18" cy="18.5" r="1.6" fill="#FDE68A" />
              </svg>
              <div className="leading-tight">
                <p className="text-[8px] sm:text-[10.5px] font-black text-amber-200 uppercase tracking-tight sm:tracking-wide whitespace-nowrap">
                  Ba lô KDC
                </p>
                <p className="hidden sm:block text-[10px] font-bold text-slate-300 whitespace-nowrap">
                  {collectedCount === 5 ? 'Đủ 5/5 học liệu!' : `Đã nạp ${collectedCount}/5`}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8.5px] sm:text-[10px] font-black border ${
                collectedCount === 5
                  ? 'bg-emerald-400 text-slate-950 border-emerald-950'
                  : 'bg-[#F4702F] text-white border-slate-900'
              }`}
            >
              {collectedCount}/5
            </span>
          </div>

          <div className="mt-1.5 grid grid-cols-5 gap-1">
            {STAGE2_STAR_ITEMS.map((item, idx) => {
              const IconComp = item.Icon;
              const isInBag = collectedMask[idx];
              return (
                <div
                  key={item.id}
                  title={item.label}
                  className={`h-5 sm:h-6 rounded-md border flex items-center justify-center transition-all ${
                    isInBag
                      ? `${item.badgeClass} shadow-[0_2px_6px_rgba(251,191,36,0.35)] scale-100`
                      : 'bg-slate-800/75 text-slate-500 border-slate-700 scale-95'
                  }`}
                >
                  <IconComp className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Khung chúc mừng ngay dưới Ba lô khi hái đủ 5/5 học liệu */}
        {collectedCount === 5 && (
          <div
            data-stage2-night-success="true"
            className="absolute z-[24] -translate-x-1/2 -translate-y-1/2 w-[228px] sm:w-[304px]"
            style={{ left: 'clamp(120px, 16.5%, calc(100% - 120px))', top: '57.2%' }}
          >
            <div className="kdc-bubble-pop rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-950/95 via-slate-900/95 to-emerald-950/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-[0_5px_16px_rgba(16,185,129,0.45)] text-center">
              <div className="flex items-center justify-center gap-1.5 text-[10px] sm:text-xs font-black leading-snug text-white">
                <Sparkles
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Cày đêm chuẩn bị bài{' '}
                  <span className="inline-block whitespace-nowrap text-emerald-300">
                    THÀNH CÔNG!
                  </span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ================= KHU VỰC 2: SƠ ĐỒ 5 ĐIỂM TRƯỜNG & XE HONDA DREAM TRẮNG ================= */}
        {/* Đường nối sơ đồ 5 điểm trường + vệt tiến độ xe máy Honda Dream trắng */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full"
        >
          {STAGE2_BIKE_SEGMENTS.map((seg) => {
            const strokeColor =
              seg.kind === 'entry'
                ? '#FDBA74'
                : seg.kind === 'detour'
                  ? '#38BDF8'
                  : '#F8FAFC';
            const strokeWidth = seg.kind === 'main' ? '3' : '2.5';
            const dashArray =
              seg.kind === 'entry' ? '6 6' : seg.kind === 'detour' ? '5 5' : '8 6';
            const baseOpacity = seg.kind === 'entry' ? 0.75 : seg.kind === 'detour' ? 0.85 : 0.82;
            const segProgress = clamp01(
              (u - seg.uStart) / Math.max(0.0001, seg.uEnd - seg.uStart)
            );
            const pathD = segmentToSvgPath(seg);

            return (
              <g key={seg.id}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dashArray}
                  vectorEffect="non-scaling-stroke"
                  opacity={baseOpacity}
                />
                {segProgress > 0 && (
                  <path
                    d={pathD}
                    pathLength={1}
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth="3.5"
                    strokeDasharray="1"
                    strokeDashoffset={1 - segProgress}
                    vectorEffect="non-scaling-stroke"
                    opacity={0.92}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Xe máy Honda Dream trắng chạy bám đường line sơ đồ theo nhân vật */}
        {bikeState.visible && (
          <div
            data-stage2-motorbike="true"
            data-bike-dir={bikeState.facingLeft ? 'left' : 'right'}
            className="absolute z-[35] pointer-events-none"
            style={{
              left: `${bikeState.xPct.toFixed(2)}%`,
              top: `${bikeState.topPct.toFixed(2)}%`,
              transform: `translate(-50%, -82%) scaleX(${bikeState.facingLeft ? -1 : 1}) rotate(${bikeState.tiltDeg.toFixed(1)}deg)`,
            }}
          >
            <img
              src="/workart/props/honda-dream-white.webp"
              alt="Xe máy Honda Dream trắng đi dạy"
              decoding="async"
              className={`block w-10 sm:w-14 h-auto drop-shadow-[0_4px_8px_rgba(15,23,42,0.75)] ${
                activeSchoolIndex === 2
                  ? 'kdc-bike-stalled'
                  : bikeState.parked
                    ? ''
                    : 'kdc-bike-ride'
              }`}
            />
          </div>
        )}

        {/* Huy hiệu chỉ trạng thái Trời Mưa & Áo mưa trên sơ đồ */}
        {isRainingZone && (
          <div className="hidden sm:inline-flex items-center gap-1.5 absolute top-[15%] left-[58.5%] -translate-x-1/2 rounded-full bg-slate-900/85 border border-sky-300/75 px-3 py-0.5 text-[10px] font-bold text-sky-200 shadow-md">
            <CloudRain className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
            <span>Mưa rào — Mặc áo mưa đi vòng giữa các điểm trường</span>
          </div>
        )}

        {/* 5 Điểm trường trên sơ đồ: chỉ hiển thị Điểm trường 1..5 và bounce to khi nhân vật tới */}
        {STAGE2_SCHOOL_NODES.map((node) => {
          const isActive = activeSchoolIndex === node.index;
          const isVisited = Boolean(visitedSchoolMask[node.index]);

          return (
            <div
              key={node.step}
              data-school-node={node.step}
              data-active={isActive ? 'true' : 'false'}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center ${
                isActive ? 'z-30' : 'z-10'
              }`}
              style={{ left: `${node.xPct}%`, top: `${node.topPct}%` }}
            >
              <div
                className={`relative rounded-xl border-2 px-1 py-1 sm:px-3 sm:py-1.5 text-center transition-colors ${
                  isActive
                    ? 'kdc-school-active-bounce ring-4 ring-amber-300 shadow-[0_8px_20px_rgba(244,112,47,0.65)]'
                    : 'shadow-[0_4px_0_#1E293B]'
                } ${
                  node.isDestination && (isActive || isVisited)
                    ? 'bg-gradient-to-b from-amber-200 to-amber-300 border-slate-900 text-slate-950'
                    : isActive
                      ? 'bg-[#F4702F] border-slate-950 text-white'
                      : isVisited
                        ? 'bg-amber-50/95 border-slate-900 text-slate-900'
                        : node.isDestination
                          ? 'bg-amber-100/95 border-slate-900 text-slate-900'
                          : 'bg-slate-900/90 border-sky-300/70 text-slate-100'
                }`}
              >
                <div className="flex items-center justify-center gap-0.5 sm:gap-1.5">
                  {node.isDestination ? (
                    <Sparkles
                      className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 ${
                        isActive ? 'text-emerald-700' : 'text-[#F4702F]'
                      }`}
                      aria-hidden="true"
                    />
                  ) : (
                    <School
                      className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 ${
                        isActive
                          ? 'text-amber-100'
                          : isVisited
                            ? 'text-[#F4702F]'
                            : 'text-sky-300'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-[7.5px] sm:text-xs font-black leading-none whitespace-nowrap tracking-tight">
                    {node.name}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Bubble Chat cỡ lớn ngay trên đầu nhân vật khi tới từng Điểm trường */}
        {activeSchool !== null && (
          <div
            key={activeSchool.step}
            data-stage2-bubble="true"
            data-school-step={activeSchool.step}
            className="kdc-bubble-anchor absolute bottom-[238px] sm:bottom-[280px] z-40 w-max max-w-[calc(100vw-16px)] -translate-x-1/2"
            style={{
              left: `clamp(var(--bubble-edge), ${avatarCenterPct.toFixed(2)}%, calc(100% - var(--bubble-edge)))`,
            }}
          >
            <div
              className={`kdc-bubble-pop relative rounded-2xl sm:rounded-3xl border-[3px] border-slate-900 px-4 py-2.5 sm:px-6 sm:py-3.5 shadow-[0_7px_0_#1E293B] whitespace-nowrap ${
                activeSchool.isDestination
                  ? 'bg-gradient-to-b from-amber-200 to-yellow-100 text-slate-950 ring-2 ring-[#F4702F]'
                  : 'bg-white text-slate-900'
              }`}
            >
              <div className="flex items-center gap-2 sm:gap-2.5 text-base sm:text-xl md:text-2xl font-black tracking-tight">
                <span aria-hidden="true" className="text-lg sm:text-2xl leading-none">
                  {activeSchool.emoji}
                </span>
                <span>{activeSchool.bubbleText}</span>
              </div>
              {/* Mũi nhọn trỏ xuống đầu nhân vật */}
              <span
                aria-hidden="true"
                className={`absolute -bottom-2.5 sm:-bottom-3 ${
                  activeSchool.isDestination ? 'left-[76%] sm:left-1/2' : 'left-1/2'
                } -translate-x-1/2 w-4 h-4 sm:w-5 sm:h-5 rotate-45 border-r-[3px] border-b-[3px] border-slate-900 ${
                  activeSchool.isDestination ? 'bg-yellow-100' : 'bg-white'
                }`}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
