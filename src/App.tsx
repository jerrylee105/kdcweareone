import {
  type CSSProperties,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { TeacherAvatar } from './components/character/TeacherAvatar';
import { WeatherCanvas } from './components/character/WeatherCanvas';
import { JourneyHud } from './components/overlays/JourneyHud';
import { Stage0StartGate } from './components/stages/Stage0StartGate';
import {
  Stage1KdcImprint,
  type Stage1BubbleSlot,
} from './components/stages/Stage1KdcImprint';
import {
  STAGE2_STAR_ITEMS,
  Stage2Profession,
} from './components/stages/Stage2Profession';
import { Stage3Classroom } from './components/stages/Stage3Classroom';
import { CONTEST_CONFIG } from './config/contestConfig';
import rawMediaCatalog from './data/mediaCatalog.json';
import { INITIAL_TRIBUTE_CARDS } from './data/tributeCards';
import { TRAINING_MEDIA, TRAINING_SLIDES } from './data/trainingMedia';
import type {
  AvatarTier,
  GenderRole,
  MediaItem,
  StageId,
  TributeCard,
  WeatherMode,
} from './types/newspaper';
import { soundEngine } from './utils/soundEngine';
import {
  fetchApprovedTributes,
  submitTributeToSheet,
} from './utils/tributeSheetApi';

const Stage4BossArena = lazy(() =>
  import('./components/boss/Stage4BossArena').then((m) => ({
    default: m.Stage4BossArena,
  }))
);
const Stage5SkyTribute = lazy(() =>
  import('./components/stages/Stage5SkyTribute').then((m) => ({
    default: m.Stage5SkyTribute,
  }))
);
const MediaLightbox = lazy(() =>
  import('./components/overlays/MediaLightbox').then((m) => ({
    default: m.MediaLightbox,
  }))
);
const WishCardModal = lazy(() =>
  import('./components/overlays/WishCardModal').then((m) => ({
    default: m.WishCardModal,
  }))
);

const MEDIA_CATALOG = rawMediaCatalog as MediaItem[];

const STORAGE_KEYS = {
  gender: 'kdc_2011_gender',
  bossVictory: 'kdc_2011_boss_victory',
  sheetTributesCache: 'kdc_2011_sheet_tributes_cache_v1',
  pendingTributes: 'kdc_2011_pending_tributes_v1',
} as const;

const LETS_GO_RESET_PROGRESS = 0.042;
const LETS_GO_TRIGGER_PROGRESS = 0.058;
const STAGE0_POST_JUMP_PROGRESS = 0.195;

const AVATAR_INTRO_STYLES = `
@keyframes kdcAvatarIntro {
  from {
    opacity: 0;
    transform: translate3d(0, 14px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}
.kdc-avatar-intro {
  animation: kdcAvatarIntro 560ms ease-out both;
}
@media (prefers-reduced-motion: no-preference) {
  .kdc-avatar-intro {
    will-change: opacity, transform;
  }
}
@media (prefers-reduced-motion: reduce) {
  .kdc-avatar-intro {
    animation: none !important;
  }
}
`;

const STAGE_JUMP_TARGETS: Record<StageId, number> = {
  'stage-0-gate': 0.0,
  'stage-1-kdc': 0.195,
  'stage-2-career': 0.408,
  'stage-4-boss': 0.66,
  'stage-3-classroom': 0.732,
  'stage-5-tribute': 0.96,
};

const STAGE1_LOCK_START = 0.182;
const STAGE1_LOCK_END = 0.365;
const STAGE2_LOCK_START = 0.405;
const STAGE2_LOCK_END = 0.625;
const STAGE4_START = 0.64;
const STAGE3_START = 0.72;
const STAGE3_LOCK_START = 0.73;
const STAGE3_LOCK_END = 0.905;
const STAGE5_START = 0.915;

const STAGE2_WAYPOINTS: readonly [number, number][] = [
  [0.0, 6.5],
  [0.045, 7.5],
  [0.105, 13.0],
  [0.165, 18.5],
  [0.225, 24.0],
  [0.285, 29.5],
  [0.34, 34.5],
  [0.415, 42.0],
  [0.495, 53.0],
  [0.575, 64.0],
  [0.65, 47.0],
  [0.735, 75.5],
  [0.795, 59.5],
  [0.87, 86.0],
  [0.96, 86.5],
  [1.0, 92.0],
];

const STAGE2_SCHOOL_WINDOWS: readonly {
  index: number;
  start: number;
  end: number;
}[] = [
  { index: 0, start: 0.37, end: 0.455 },
  { index: 1, start: 0.455, end: 0.535 },
  { index: 2, start: 0.535, end: 0.615 },
  { index: 3, start: 0.695, end: 0.775 },
  { index: 4, start: 0.845, end: 0.985 },
];

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

interface Stage2JourneyState {
  u: number;
  centerX: number;
  pathDir: 1 | -1;
  isStarJumping: boolean;
  starJumpArcY: number;
  activeSchoolIndex: number | null;
  visitedSchoolMask: boolean[];
  isCheerPose: boolean;
}

/**
 * Quỹ đạo nhân vật trên Trang 3: Đêm hái 5 sao vào ba lô -> Mưa đi lòng vòng qua 5 điểm trường -> Sáng reo mừng tới đúng trường.
 */
function computeStage2Journey(p: number): Stage2JourneyState {
  const u = clamp01((p - STAGE2_LOCK_START) / (STAGE2_LOCK_END - STAGE2_LOCK_START));

  let centerX = STAGE2_WAYPOINTS[0][1];
  let pathDir: 1 | -1 = 1;
  for (let i = 0; i < STAGE2_WAYPOINTS.length - 1; i++) {
    const [u0, x0] = STAGE2_WAYPOINTS[i];
    const [u1, x1] = STAGE2_WAYPOINTS[i + 1];
    if (u >= u0 && (u <= u1 || i === STAGE2_WAYPOINTS.length - 2)) {
      const segT = clamp01((u - u0) / Math.max(0.0001, u1 - u0));
      centerX = lerpNum(x0, x1, segT);
      pathDir = x1 - x0 < -0.5 ? -1 : 1;
      break;
    }
  }

  let starJumpArcY = 0;
  for (const item of STAGE2_STAR_ITEMS) {
    const halfWindow = 0.025;
    if (Math.abs(u - item.uHit) < halfWindow) {
      const localT = (u - (item.uHit - halfWindow)) / (halfWindow * 2);
      starJumpArcY = Math.max(
        starJumpArcY,
        Math.round(38 * 4 * localT * (1 - localT))
      );
    }
  }

  let activeSchoolIndex: number | null = null;
  const visitedSchoolMask = [false, false, false, false, false];
  for (const win of STAGE2_SCHOOL_WINDOWS) {
    if (u >= win.start) {
      visitedSchoolMask[win.index] = true;
    }
    if (u >= win.start && u < win.end) {
      activeSchoolIndex = win.index;
    }
  }

  return {
    u,
    centerX,
    pathDir,
    isStarJumping: starJumpArcY > 4,
    starJumpArcY,
    activeSchoolIndex,
    visitedSchoolMask,
    isCheerPose: u >= 0.86 && u <= 0.975,
  };
}

/**
 * Khóa cố định khung hình Chặng 1 (0.182 -> 0.365), Chặng 2 (0.405 -> 0.625)
 * và Chặng 3 Lớp học Kỷ niệm (0.730 -> 0.905) trước khi chuyển sang Tri ân.
 */
function getHorizontalFraction(p: number): number {
  if (p <= STAGE1_LOCK_START) {
    return clamp01(p / STAGE1_LOCK_START) / 3;
  }
  if (p <= STAGE1_LOCK_END) {
    return 1 / 3;
  }
  if (p <= STAGE2_LOCK_START) {
    return (1 + clamp01((p - STAGE1_LOCK_END) / (STAGE2_LOCK_START - STAGE1_LOCK_END))) / 3;
  }
  if (p <= STAGE2_LOCK_END) {
    return 2 / 3;
  }
  if (p <= STAGE3_LOCK_START) {
    return (2 + clamp01((p - STAGE2_LOCK_END) / (STAGE3_LOCK_START - STAGE2_LOCK_END))) / 3;
  }
  return 1;
}

function getAvatarHorizontalOffsets(p: number, stage2CenterX: number) {
  if (p <= 0.135) {
    const walk = clamp01(p / 0.12);
    return { smPx: 12, smVw: 8 * walk, mdPx: 48, mdVw: 10 * walk };
  }
  if (p <= STAGE1_LOCK_START) {
    const t = (p - 0.135) / (STAGE1_LOCK_START - 0.135);
    return {
      smPx: lerpNum(12, -18, t),
      smVw: lerpNum(8, 0, t),
      mdPx: lerpNum(48, 12, t),
      mdVw: lerpNum(10, 0, t),
    };
  }
  if (p <= STAGE1_LOCK_END) {
    const u = (p - STAGE1_LOCK_START) / (STAGE1_LOCK_END - STAGE1_LOCK_START);
    return {
      smPx: lerpNum(-18, -56, u),
      smVw: lerpNum(0, 91.5, u),
      mdPx: lerpNum(12, -72, u),
      mdVw: lerpNum(0, 91.5, u),
    };
  }
  if (p <= STAGE2_LOCK_START) {
    const v = (p - STAGE1_LOCK_END) / (STAGE2_LOCK_START - STAGE1_LOCK_END);
    return {
      smPx: -56,
      smVw: lerpNum(91.5, 14.5, v),
      mdPx: -72,
      mdVw: lerpNum(91.5, 6.5, v),
    };
  }
  if (p <= STAGE2_LOCK_END) {
    return {
      smPx: -56,
      smVw: Math.max(14.5, Math.min(85.5, stage2CenterX)),
      mdPx: -72,
      mdVw: stage2CenterX,
    };
  }
  if (p < STAGE3_START) {
    return { smPx: -73, smVw: 3, mdPx: -94, mdVw: 6 };
  }
  const u3 = clamp01((p - STAGE3_LOCK_START) / (STAGE3_LOCK_END - STAGE3_LOCK_START));
  if (u3 <= 0.13) {
    const enterT = u3 / 0.13;
    return {
      smPx: -73,
      smVw: lerpNum(3, 15, enterT),
      mdPx: -94,
      mdVw: lerpNum(6, 14, enterT),
    };
  }
  if (u3 <= 0.95) {
    return { smPx: -73, smVw: 15, mdPx: -94, mdVw: 14 };
  }
  const exitT = (u3 - 0.95) / 0.05;
  return {
    smPx: -73,
    smVw: lerpNum(15, 21, exitT),
    mdPx: -94,
    mdVw: lerpNum(14, 20, exitT),
  };
}

function getStageForProgress(p: number): StageId {
  if (p < 0.16) return 'stage-0-gate';
  if (p < 0.385) return 'stage-1-kdc';
  if (p < STAGE4_START) return 'stage-2-career';
  if (p < STAGE3_START) return 'stage-4-boss';
  if (p < STAGE5_START) return 'stage-3-classroom';
  return 'stage-5-tribute';
}

function getWeatherForProgress(p: number): WeatherMode {
  if (p < 0.385) return 'clear';
  if (p < STAGE4_START) {
    const u = clamp01((p - STAGE2_LOCK_START) / (STAGE2_LOCK_END - STAGE2_LOCK_START));
    if (u < 0.35) return 'night';
    if (u < 0.855) return 'rain';
    return 'sunny';
  }
  if (p < STAGE3_START) return 'battle';
  if (p < STAGE5_START) return 'clear';
  return 'sky';
}

function readStoredBoolean(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === 'true';
  } catch {
    return fallback;
  }
}

function readStoredGender(): GenderRole {
  if (typeof window === 'undefined') return 'female';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.gender);
    return raw === 'male' || raw === 'female' ? raw : 'female';
  } catch {
    return 'female';
  }
}

function readStoredTributeList(storageKey: string): TributeCard[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TributeCard =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.sender === 'string' &&
        typeof item.role === 'string' &&
        typeof item.recipient === 'string' &&
        typeof item.message === 'string'
    );
  } catch {
    return [];
  }
}

function writeStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function checkIsMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 768 ||
    (window.innerWidth <= 950 && window.innerHeight <= 500)
  );
}

export default function App() {
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    checkIsMobileViewport()
  );

  useEffect(() => {
    const syncViewport = () => {
      setIsMobileViewport(checkIsMobileViewport());
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  // Persistent interactive states
  const [gender, setGender] = useState<GenderRole>(() => readStoredGender());
  const [bossVictory, setBossVictory] = useState<boolean>(() =>
    readStoredBoolean(STORAGE_KEYS.bossVictory, false)
  );
  const [sheetTributeCards, setSheetTributeCards] = useState<TributeCard[]>(() =>
    readStoredTributeList(STORAGE_KEYS.sheetTributesCache)
  );
  const [pendingTributeCards, setPendingTributeCards] = useState<TributeCard[]>(() =>
    readStoredTributeList(STORAGE_KEYS.pendingTributes)
  );
  const lastSheetFetchRef = useRef<number>(0);
  const isFetchingSheetRef = useRef<boolean>(false);
  const isFlushingPendingRef = useRef<boolean>(false);

  // Audio controls
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [bgmPlaying, setBgmPlaying] = useState<boolean>(false);

  // Overlays & modals
  const [isGalleryOpen, setIsGalleryOpen] = useState<boolean>(false);
  const [galleryScope, setGalleryScope] = useState<
    'all' | 'training' | 'training-slides' | 'classroom'
  >('all');
  const [activeMediaId, setActiveMediaId] = useState<string | null>(null);
  const [isWishModalOpen, setIsWishModalOpen] = useState<boolean>(false);
  const [isStage3InlineVideoPlaying, setIsStage3InlineVideoPlaying] = useState<boolean>(false);

  const isModalOpen = isGalleryOpen || isWishModalOpen;

  // Smooth scroll-to-play state
  const [smoothProgress, setSmoothProgress] = useState<number>(0);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [facing, setFacing] = useState<'right' | 'left'>('right');
  const [isGateTransforming, setIsGateTransforming] = useState<boolean>(false);
  const [letsGoHit, setLetsGoHit] = useState<boolean>(false);
  const [letsGoBumping, setLetsGoBumping] = useState<boolean>(false);
  const [jumpPose, setJumpPose] = useState<'none' | 'grad-jump' | 'kdc-jump'>('none');
  const [jumpOffsetY, setJumpOffsetY] = useState<number>(0);
  const [avatarIntroActive, setAvatarIntroActive] = useState<boolean>(
    () => typeof window === 'undefined' || window.scrollY <= 40
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const maxTrackXRef = useRef<number>(0);
  const letsGoRef = useRef<HTMLDivElement | null>(null);
  const avatarBoxRef = useRef<HTMLDivElement | null>(null);

  const targetProgressRef = useRef<number>(0);
  const smoothProgressRef = useRef<number>(0);
  const isMovingRef = useRef<boolean>(false);
  const facingRef = useRef<'right' | 'left'>('right');
  const rafIdRef = useRef<number | null>(null);
  const isModalOpenRef = useRef<boolean>(isModalOpen);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const letsGoHitRef = useRef<boolean>(false);
  const jumpRafRef = useRef<number | null>(null);
  const bumpTimerRef = useRef<number | null>(null);
  const gateTimerRef = useRef<number | null>(null);
  const scrollToProgressRef = useRef<(targetP: number) => void>(() => {});

  // Stage 1 Training Hub platform jump & certificate station state
  const [stage1GroundY, setStage1GroundY] = useState<number>(0);
  const [stage1ArcY, setStage1ArcY] = useState<number>(0);
  const [stage1Jumping, setStage1Jumping] = useState<boolean>(false);
  const [stage1CertPose, setStage1CertPose] = useState<boolean>(false);
  const [activePlatformIndex, setActivePlatformIndex] = useState<number | null>(null);
  const [passedPlatformCount, setPassedPlatformCount] = useState<number>(0);
  const [stage1BubbleSlot, setStage1BubbleSlot] = useState<Stage1BubbleSlot | null>(null);
  const [stage1AvatarCenterPct, setStage1AvatarCenterPct] = useState<number>(18);

  const stage1PlatformElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const stage1CertElRef = useRef<HTMLDivElement | null>(null);
  const certCelebratedRef = useRef<boolean>(false);
  const stage2CheeredRef = useRef<boolean>(false);
  const stage1PhysicsRef = useRef({
    groundY: 0,
    arcY: 0,
    jumping: false,
    certPose: false,
    activeIdx: null as number | null,
    passedCount: 0,
    bubbleSlot: null as Stage1BubbleSlot | null,
    centerPct: 18,
  });
  const handleStage1PlatformRef = (el: HTMLDivElement | null, idx: number) => {
    stage1PlatformElsRef.current[idx] = el;
  };

  const holdRafIdRef = useRef<number | null>(null);
  const holdDirectionRef = useRef<1 | -1 | null>(null);
  const holdLastTickRef = useRef<number>(0);
  const holdVirtualScrollYRef = useRef<number>(0);
  const holdStartTimeRef = useRef<number>(0);
  const isPointerHoldRef = useRef<boolean>(false);
  const suppressClickUntilRef = useRef<number>(0);
  const activeArrowKeyRef = useRef<string | null>(null);
  const lastStepTimeRef = useRef<number>(0);
  const lastStepTargetRef = useRef<number>(0);

  isModalOpenRef.current = isModalOpen;
  soundEnabledRef.current = soundEnabled;

  // Sync sound engine enabled state
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Cleanup timers/animation frames and bind MP3 background music (/media/bgmusic.mp3)
  useEffect(() => {
    const unsubscribeBgm = soundEngine.subscribeBgmState(setBgmPlaying);
    soundEngine.initAutoBgm();

    return () => {
      unsubscribeBgm();
      if (gateTimerRef.current !== null) {
        window.clearTimeout(gateTimerRef.current);
      }
      if (bumpTimerRef.current !== null) {
        window.clearTimeout(bumpTimerRef.current);
      }
      if (jumpRafRef.current !== null) {
        window.cancelAnimationFrame(jumpRafRef.current);
        jumpRafRef.current = null;
      }
      if (holdRafIdRef.current !== null) {
        window.cancelAnimationFrame(holdRafIdRef.current);
        holdRafIdRef.current = null;
      }
      soundEngine.setStarHarvestMusicActive(false);
      soundEngine.toggleAmbientBgm(false);
    };
  }, []);

  // Hạ nhẹ âm lượng nhạc nền khi người dùng mở xem video tư liệu hoặc phát video trực tiếp trong slide
  useEffect(() => {
    const activePool =
      galleryScope === 'training'
        ? TRAINING_MEDIA
        : galleryScope === 'training-slides'
          ? TRAINING_SLIDES
          : MEDIA_CATALOG;
    const activeItem = activeMediaId
      ? activePool.find((item) => item.id === activeMediaId)
      : null;
    soundEngine.setBgmDucked(
      Boolean((isGalleryOpen && activeItem?.type === 'video') || isStage3InlineVideoPlaying)
    );
  }, [isGalleryOpen, galleryScope, activeMediaId, isStage3InlineVideoPlaying]);

  // Persist user progress and custom cards
  useEffect(() => {
    writeStorage(STORAGE_KEYS.gender, gender);
  }, [gender]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.bossVictory, String(bossVictory));
  }, [bossVictory]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.sheetTributesCache, JSON.stringify(sheetTributeCards));
  }, [sheetTributeCards]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.pendingTributes, JSON.stringify(pendingTributeCards));
  }, [pendingTributeCards]);

  const syncTributesFromSheet = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastSheetFetchRef.current < 12000) return;
    if (isFetchingSheetRef.current) return;

    isFetchingSheetRef.current = true;
    try {
      const items = await fetchApprovedTributes();
      lastSheetFetchRef.current = Date.now();
      setSheetTributeCards(items);
    } catch {
      // Giữ nguyên dữ liệu cache gần nhất nếu Google Sheet tạm thời gián đoạn
    } finally {
      isFetchingSheetRef.current = false;
    }
  }, []);

  useEffect(() => {
    void syncTributesFromSheet(true);
  }, [syncTributesFromSheet]);

  useEffect(() => {
    if (pendingTributeCards.length === 0 || isFlushingPendingRef.current) return;
    let cancelled = false;
    isFlushingPendingRef.current = true;

    (async () => {
      const stillPending: TributeCard[] = [];
      const syncedApproved: TributeCard[] = [];

      for (const item of pendingTributeCards) {
        const res = await submitTributeToSheet(item);
        if (cancelled) return;
        if (res.synced) {
          if (res.approved) {
            syncedApproved.push(res.card);
          }
        } else {
          stillPending.push(item);
        }
      }

      if (cancelled) return;
      if (syncedApproved.length > 0) {
        setSheetTributeCards((prev) => {
          const seen = new Set(syncedApproved.map((c) => c.id));
          return [...syncedApproved, ...prev.filter((c) => !seen.has(c.id))];
        });
      }
      if (stillPending.length !== pendingTributeCards.length) {
        setPendingTributeCards(stillPending);
      }
    })().finally(() => {
      isFlushingPendingRef.current = false;
    });

    return () => {
      cancelled = true;
    };
  }, [pendingTributeCards]);

  // Measure horizontal track overflow dynamically for mobile (390x844) & desktop (1440x900)
  useEffect(() => {
    const updateTrackMetrics = () => {
      const el = trackRef.current;
      if (!el) return;
      maxTrackXRef.current = Math.max(0, el.scrollWidth - el.clientWidth);
    };

    updateTrackMetrics();
    const observer = new ResizeObserver(updateTrackMetrics);
    if (trackRef.current) {
      observer.observe(trackRef.current);
    }
    window.addEventListener('resize', updateTrackMetrics);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateTrackMetrics);
    };
  }, []);

  // Máy trạng thái nhảy nhấn "Let's go!" -> biến hình đồng phục KDC -> đi tiếp (và reset khi tua lùi)
  const syncStage0LetsGoSequence = useCallback((p: number) => {
    // Trường hợp 1: Tua lùi về đầu trang -> reset nút Let's go! và mặc lại đồ tốt nghiệp
    if (p < LETS_GO_RESET_PROGRESS) {
      if (jumpRafRef.current !== null) {
        window.cancelAnimationFrame(jumpRafRef.current);
        jumpRafRef.current = null;
      }
      if (bumpTimerRef.current !== null) {
        window.clearTimeout(bumpTimerRef.current);
        bumpTimerRef.current = null;
      }
      if (gateTimerRef.current !== null) {
        window.clearTimeout(gateTimerRef.current);
        gateTimerRef.current = null;
      }
      if (letsGoHitRef.current) {
        letsGoHitRef.current = false;
        setLetsGoHit(false);
      }
      setLetsGoBumping(false);
      setJumpPose('none');
      setJumpOffsetY(0);
      setIsGateTransforming(false);
      return;
    }

    // Trường hợp 2: Nhảy cóc thẳng qua Chặng 1..5 -> giữ đồng bộ trang phục KDC & tắt hào quang chuyển hình
    if (p > 0.145) {
      if (!letsGoHitRef.current && jumpRafRef.current === null && targetProgressRef.current > 0.145) {
        letsGoHitRef.current = true;
        setLetsGoHit(true);
      }
      if (p > 0.22) {
        setIsGateTransforming(false);
      }
      if (!letsGoHitRef.current) return;
    }

    // Trường hợp 3: Nhân vật bước tới dưới nút "Let's go!" -> bật nhảy chạm nút, đổi đồ KDC rồi đi tiếp
    if (
      p >= LETS_GO_TRIGGER_PROGRESS &&
      p <= 0.14 &&
      !letsGoHitRef.current &&
      jumpRafRef.current === null
    ) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        letsGoHitRef.current = true;
        setLetsGoHit(true);
        if (soundEnabledRef.current) {
          soundEngine.playGateTransform();
        }
        if (targetProgressRef.current < 0.145 && holdDirectionRef.current === null) {
          scrollToProgressRef.current(STAGE0_POST_JUMP_PROGRESS);
        }
        return;
      }

      const btnRect = letsGoRef.current?.getBoundingClientRect();
      const avRect = avatarBoxRef.current?.getBoundingClientRect();
      const measuredLift =
        btnRect && avRect ? Math.round(avRect.top - btnRect.bottom + 14) : 115;
      const liftPx = Math.max(64, Math.min(240, measuredLift));

      const durationMs = 560;
      const startTime = performance.now();
      let hitTriggered = false;
      setJumpPose('grad-jump');

      const animateJump = (now: number) => {
        if (smoothProgressRef.current < LETS_GO_RESET_PROGRESS) {
          jumpRafRef.current = null;
          return;
        }

        const t = clamp01((now - startTime) / durationMs);
        setJumpOffsetY(Math.round(liftPx * Math.sin(Math.PI * t)));

        if (!hitTriggered && t >= 0.46) {
          hitTriggered = true;
          letsGoHitRef.current = true;
          setLetsGoHit(true);
          setJumpPose('kdc-jump');
          setLetsGoBumping(true);
          setIsGateTransforming(true);
          if (soundEnabledRef.current) {
            soundEngine.playGateTransform();
          }
          if (bumpTimerRef.current !== null) {
            window.clearTimeout(bumpTimerRef.current);
          }
          bumpTimerRef.current = window.setTimeout(() => {
            setLetsGoBumping(false);
          }, 320);
          if (gateTimerRef.current !== null) {
            window.clearTimeout(gateTimerRef.current);
          }
          gateTimerRef.current = window.setTimeout(() => {
            setIsGateTransforming(false);
          }, 720);
        }

        if (t < 1) {
          jumpRafRef.current = window.requestAnimationFrame(animateJump);
          return;
        }

        jumpRafRef.current = null;
        setJumpPose('none');
        setJumpOffsetY(0);

        if (
          !isModalOpenRef.current &&
          holdDirectionRef.current === null &&
          facingRef.current === 'right' &&
          targetProgressRef.current < 0.145 &&
          smoothProgressRef.current >= LETS_GO_RESET_PROGRESS
        ) {
          scrollToProgressRef.current(STAGE0_POST_JUMP_PROGRESS);
        }
      };

      jumpRafRef.current = window.requestAnimationFrame(animateJump);
    }
  }, []);

  // 60fps lerp animation loop driven by native scroll container (pauses cleanly when settled or modal open)
  const runLerpLoop = useCallback(() => {
    if (isModalOpenRef.current) {
      rafIdRef.current = null;
      return;
    }

    const target = targetProgressRef.current;
    const current = smoothProgressRef.current;
    const diff = target - current;

    if (Math.abs(diff) <= 0.00035) {
      if (current !== target) {
        smoothProgressRef.current = target;
        setSmoothProgress(target);
        syncStage0LetsGoSequence(target);
      }
      if (isMovingRef.current) {
        isMovingRef.current = false;
        setIsMoving(false);
      }
      rafIdRef.current = null;
      return;
    }

    const next = current + diff * 0.12;
    smoothProgressRef.current = next;
    setSmoothProgress(next);
    syncStage0LetsGoSequence(next);

    const nextFacing: 'right' | 'left' = diff >= 0 ? 'right' : 'left';
    if (facingRef.current !== nextFacing) {
      facingRef.current = nextFacing;
      setFacing(nextFacing);
    }
    if (!isMovingRef.current) {
      isMovingRef.current = true;
      setIsMoving(true);
    }

    rafIdRef.current = window.requestAnimationFrame(runLerpLoop);
  }, [syncStage0LetsGoSequence]);

  const scheduleLerp = useCallback(() => {
    if (isModalOpenRef.current) return;
    if (rafIdRef.current === null) {
      rafIdRef.current = window.requestAnimationFrame(runLerpLoop);
    }
  }, [runLerpLoop]);

  useEffect(() => {
    const syncTargetFromScroll = () => {
      if (isModalOpenRef.current) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      targetProgressRef.current = clamp01(window.scrollY / maxScroll);
      scheduleLerp();
    };

    syncTargetFromScroll();
    window.addEventListener('scroll', syncTargetFromScroll, { passive: true });
    window.addEventListener('resize', syncTargetFromScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', syncTargetFromScroll);
      window.removeEventListener('resize', syncTargetFromScroll);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [scheduleLerp]);

  const stopContinuousMove = useCallback(() => {
    const wasHolding =
      holdDirectionRef.current !== null || holdRafIdRef.current !== null;
    const wasPointerHold = isPointerHoldRef.current;

    if (holdRafIdRef.current !== null) {
      window.cancelAnimationFrame(holdRafIdRef.current);
      holdRafIdRef.current = null;
    }
    holdDirectionRef.current = null;
    isPointerHoldRef.current = false;

    // Suppress trailing onClick after a genuine pointer hold (>= 180ms)
    if (
      wasHolding &&
      wasPointerHold &&
      performance.now() - holdStartTimeRef.current >= 180
    ) {
      suppressClickUntilRef.current = performance.now() + 260;
    }
  }, []);

  const startContinuousMove = useCallback(
    (direction: 1 | -1, isPointer: boolean) => {
      if (isModalOpenRef.current) return;

      if (holdRafIdRef.current !== null) {
        window.cancelAnimationFrame(holdRafIdRef.current);
        holdRafIdRef.current = null;
      }

      lastStepTimeRef.current = 0;
      holdDirectionRef.current = direction;
      isPointerHoldRef.current = isPointer;
      if (isPointer) {
        holdStartTimeRef.current = performance.now();
        suppressClickUntilRef.current = 0;
      }

      const nextFacing: 'right' | 'left' = direction > 0 ? 'right' : 'left';
      if (facingRef.current !== nextFacing) {
        facingRef.current = nextFacing;
        setFacing(nextFacing);
      }

      holdVirtualScrollYRef.current = window.scrollY;
      holdLastTickRef.current = performance.now();
      const holdMinProgress = 0;

      const tick = (now: number) => {
        if (isModalOpenRef.current || holdDirectionRef.current === null) {
          holdRafIdRef.current = null;
          return;
        }

        const dt = Math.min(0.05, Math.max(0, (now - holdLastTickRef.current) / 1000));
        holdLastTickRef.current = now;

        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const minY = holdMinProgress * maxScroll;
        const deltaY = holdDirectionRef.current * 0.055 * maxScroll * dt;
        const nextY = Math.max(
          minY,
          Math.min(maxScroll, holdVirtualScrollYRef.current + deltaY)
        );
        holdVirtualScrollYRef.current = nextY;

        window.scrollTo(0, nextY);
        targetProgressRef.current = clamp01(nextY / maxScroll);
        scheduleLerp();

        if (
          (holdDirectionRef.current > 0 && nextY >= maxScroll) ||
          (holdDirectionRef.current < 0 && nextY <= minY)
        ) {
          holdRafIdRef.current = null;
          return;
        }

        holdRafIdRef.current = window.requestAnimationFrame(tick);
      };

      holdRafIdRef.current = window.requestAnimationFrame(tick);
    },
    [scheduleLerp]
  );

  // Reset discrete step accumulator whenever manual wheel or touch takes over
  useEffect(() => {
    const resetStepChain = () => {
      lastStepTimeRef.current = 0;
    };
    window.addEventListener('wheel', resetStepChain, { passive: true });
    window.addEventListener('touchstart', resetStepChain, { passive: true });
    return () => {
      window.removeEventListener('wheel', resetStepChain);
      window.removeEventListener('touchstart', resetStepChain);
    };
  }, []);

  // Keyboard arrow navigation (ArrowRight/ArrowDown forward, ArrowLeft/ArrowUp back)
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false;
      return (
        el.isContentEditable ||
        el.tagName === 'INPUT' ||
        el.tagName === 'TEXTAREA' ||
        el.tagName === 'SELECT'
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isModalOpenRef.current || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target) || isTypingTarget(document.activeElement)) return;

      let direction: 1 | -1 | null = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        direction = 1;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        direction = -1;
      }
      if (direction === null) return;

      e.preventDefault();
      if (e.repeat || activeArrowKeyRef.current === e.key) return;
      activeArrowKeyRef.current = e.key;
      startContinuousMove(direction, false);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === activeArrowKeyRef.current) {
        activeArrowKeyRef.current = null;
        stopContinuousMove();
      }
    };

    const handleWindowBlur = () => {
      activeArrowKeyRef.current = null;
      stopContinuousMove();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [startContinuousMove, stopContinuousMove]);

  // Pause lerp & continuous hold cleanly while modal is open and resume once closed
  useEffect(() => {
    if (isModalOpen) {
      activeArrowKeyRef.current = null;
      stopContinuousMove();
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (isMovingRef.current) {
        isMovingRef.current = false;
        setIsMoving(false);
      }
    } else {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      targetProgressRef.current = clamp01(window.scrollY / maxScroll);
      scheduleLerp();
    }
  }, [isModalOpen, scheduleLerp, stopContinuousMove]);

  const scrollToProgress = useCallback(
    (targetP: number, instant = false) => {
      stopContinuousMove();
      lastStepTimeRef.current = 0;
      const clamped = clamp01(targetP);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      window.scrollTo({
        top: Math.round(clamped * maxScroll),
        behavior: instant || prefersReducedMotion ? 'auto' : 'smooth',
      });

      if (instant || prefersReducedMotion) {
        targetProgressRef.current = clamped;
        smoothProgressRef.current = clamped;
        setSmoothProgress(clamped);
        syncStage0LetsGoSequence(clamped);
      }
    },
    [stopContinuousMove, syncStage0LetsGoSequence]
  );

  scrollToProgressRef.current = scrollToProgress;

  const handleStepMove = useCallback(
    (direction: 1 | -1) => {
      if (isModalOpenRef.current) return;
      if (performance.now() <= suppressClickUntilRef.current) {
        suppressClickUntilRef.current = 0;
        return;
      }

      const nextFacing: 'right' | 'left' = direction > 0 ? 'right' : 'left';
      if (facingRef.current !== nextFacing) {
        facingRef.current = nextFacing;
        setFacing(nextFacing);
      }

      const inStage1 =
        smoothProgressRef.current >= 0.18 && smoothProgressRef.current < STAGE1_LOCK_END + 0.005;
      const inStage2 =
        smoothProgressRef.current >= STAGE2_LOCK_START - 0.005 &&
        smoothProgressRef.current < STAGE2_LOCK_END + 0.005;
      const inStage3 =
        smoothProgressRef.current >= STAGE3_START && smoothProgressRef.current < STAGE5_START;
      const inStage5 = smoothProgressRef.current >= STAGE5_START;
      const stepDelta = inStage2
        ? 0.008
        : inStage3
          ? 0.0125
          : inStage1
            ? 0.0175
            : inStage5
              ? 0.02
              : 0.0325;
      const now = performance.now();
      const base =
        now - lastStepTimeRef.current < 480
          ? lastStepTargetRef.current
          : targetProgressRef.current;
      const minFloor = 0;
      const nextTarget = Math.max(minFloor, clamp01(base + direction * stepDelta));
      scrollToProgress(nextTarget);
      lastStepTimeRef.current = now;
      lastStepTargetRef.current = nextTarget;
    },
    [scrollToProgress]
  );

  const handleHoldMoveStart = useCallback(
    (direction: 1 | -1) => {
      startContinuousMove(direction, true);
    },
    [startContinuousMove]
  );

  const handleHoldMoveStop = useCallback(() => {
    stopContinuousMove();
  }, [stopContinuousMove]);

  // Derived stage, weather, Stage 2 detour state, and avatar tier
  const currentStage = getStageForProgress(smoothProgress);

  useEffect(() => {
    if (currentStage === 'stage-5-tribute') {
      void syncTributesFromSheet(false);
    }
  }, [currentStage, syncTributesFromSheet]);
  const weatherMode = getWeatherForProgress(smoothProgress);
  const tier: AvatarTier =
    smoothProgress < LETS_GO_RESET_PROGRESS || (!letsGoHit && smoothProgress < 0.12)
      ? 'graduate'
      : smoothProgress >= STAGE4_START && bossVictory
        ? 'elite-teacher'
        : 'kdc-teacher';

  const inStage2Locked =
    smoothProgress >= STAGE2_LOCK_START && smoothProgress <= STAGE2_LOCK_END;
  const stage2State = computeStage2Journey(smoothProgress);
  const stage3Progress = clamp01(
    (smoothProgress - STAGE3_LOCK_START) / (STAGE3_LOCK_END - STAGE3_LOCK_START)
  );
  const avatarOffsets = getAvatarHorizontalOffsets(smoothProgress, stage2State.centerX);

  const effectiveFacing: 'right' | 'left' =
    currentStage === 'stage-3-classroom'
      ? 'right'
      : inStage2Locked && stage2State.pathDir < 0
        ? facing === 'right'
          ? 'left'
          : 'right'
        : facing;

  const effectiveIsMoving =
    isMoving &&
    !(currentStage === 'stage-3-classroom' && stage3Progress > 0.13 && stage3Progress <= 0.95);

  useEffect(() => {
    if (!inStage2Locked || stage2State.u < 0.75) {
      stage2CheeredRef.current = false;
      return;
    }
    if (stage2State.isCheerPose && !stage2CheeredRef.current) {
      stage2CheeredRef.current = true;
      if (soundEnabled) {
        soundEngine.playGateTransform();
      }
    }
  }, [inStage2Locked, stage2State.u, stage2State.isCheerPose, soundEnabled]);

  const isStage2StarHarvestMusic =
    !isMobileViewport &&
    !isModalOpen &&
    smoothProgress >= STAGE2_LOCK_START - 0.01 &&
    smoothProgress < STAGE2_LOCK_START + 0.35 * (STAGE2_LOCK_END - STAGE2_LOCK_START);

  useEffect(() => {
    soundEngine.setStarHarvestMusicActive(isStage2StarHarvestMusic);
  }, [isStage2StarHarvestMusic]);

  useEffect(() => {
    if (avatarIntroActive && smoothProgress > 0.015) {
      setAvatarIntroActive(false);
    }
  }, [avatarIntroActive, smoothProgress]);

  const isHorizontalWorld =
    currentStage !== 'stage-4-boss' && currentStage !== 'stage-5-tribute';

  // Khóa cố định khung hình Chặng 1, Chặng 2 và Chặng Kỷ niệm
  const horizontalFraction = getHorizontalFraction(smoothProgress);
  const trackTranslateX = Math.round(horizontalFraction * maxTrackXRef.current * 10) / 10;

  const stage0Progress = clamp01(smoothProgress / 0.16);
  const stage1Progress =
    smoothProgress <= STAGE1_LOCK_END
      ? 0
      : clamp01((smoothProgress - STAGE1_LOCK_END) / (STAGE2_LOCK_START - STAGE1_LOCK_END));
  const stage2Progress = stage2State.u;
  const stage5Progress = clamp01((smoothProgress - STAGE5_START) / (1 - STAGE5_START));

  const stage3ClassroomMedia = useMemo(() => {
    const featuredClassroomPhotos = MEDIA_CATALOG.filter(
      (m) => m.category === 'classroom' && m.type === 'photo' && m.featured
    );
    const otherClassroomPhotos = MEDIA_CATALOG.filter(
      (m) => m.category === 'classroom' && m.type === 'photo' && !m.featured
    );
    const classroomVideos = MEDIA_CATALOG.filter(
      (m) => m.category === 'classroom' && m.type === 'video'
    );
    return [...featuredClassroomPhotos, ...otherClassroomPhotos, ...classroomVideos];
  }, []);

  const allTributeCards = useMemo(() => {
    const combined = [
      ...pendingTributeCards,
      ...sheetTributeCards,
      ...INITIAL_TRIBUTE_CARDS,
    ];
    const seen = new Set<string>();
    return combined.filter((card) => {
      if (seen.has(card.id)) return false;
      seen.add(card.id);
      return true;
    });
  }, [pendingTributeCards, sheetTributeCards]);

  // Handlers
  const handleSelectGender = useCallback(
    (nextGender: GenderRole) => {
      setGender(nextGender);
      if (soundEnabled) soundEngine.playPopupOpen();
    },
    [soundEnabled]
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) soundEngine.playPopupOpen();
      return next;
    });
  }, []);

  const handleToggleBgm = useCallback(() => {
    const active = soundEngine.toggleAmbientBgm();
    setBgmPlaying(active);
  }, []);

  const handleJumpToStage = useCallback(
    (stage: StageId) => {
      lastStepTimeRef.current = 0;
      if (soundEnabled) soundEngine.playPopupOpen();
      scrollToProgress(STAGE_JUMP_TARGETS[stage], true);
    },
    [scrollToProgress, soundEnabled]
  );

  const handleOpenTrainingMedia = useCallback(
    (mediaId: string) => {
      if (soundEnabled) soundEngine.playPopupOpen();
      setIsWishModalOpen(false);
      setGalleryScope('training');
      setActiveMediaId(mediaId);
      setIsGalleryOpen(true);
    },
    [soundEnabled]
  );

  const handleOpenTrainingSlide = useCallback(
    (slideId: string) => {
      if (soundEnabled) soundEngine.playPopupOpen();
      setIsWishModalOpen(false);
      setGalleryScope('training-slides');
      setActiveMediaId(slideId);
      setIsGalleryOpen(true);
    },
    [soundEnabled]
  );

  const handleOpenClassroomMedia = useCallback(
    (mediaId: string) => {
      if (soundEnabled) soundEngine.playPopupOpen();
      setIsWishModalOpen(false);
      setGalleryScope('classroom');
      setActiveMediaId(mediaId);
      setIsGalleryOpen(true);
    },
    [soundEnabled]
  );

  const handleAdvanceFromStage3 = useCallback(() => {
    if (soundEnabled) soundEngine.playPopupOpen();
    scrollToProgress(STAGE_JUMP_TARGETS['stage-5-tribute'], true);
  }, [scrollToProgress, soundEnabled]);

  const handleOpenWishModal = useCallback(() => {
    if (soundEnabled) soundEngine.playPopupOpen();
    setIsGalleryOpen(false);
    setActiveMediaId(null);
    setIsWishModalOpen(true);
  }, [soundEnabled]);

  const handleBossVictory = useCallback(() => {
    setBossVictory(true);
    if (soundEnabled) soundEngine.playPopupOpen();
    scrollToProgress(STAGE_JUMP_TARGETS['stage-3-classroom'], true);
  }, [scrollToProgress, soundEnabled]);

  const handleBossSkip = useCallback(() => {
    if (soundEnabled) soundEngine.playPopupOpen();
    scrollToProgress(STAGE_JUMP_TARGETS['stage-3-classroom'], true);
  }, [scrollToProgress, soundEnabled]);

  const handleAddTributeCard = useCallback(
    async (
      cardInput: Omit<TributeCard, 'id'>
    ): Promise<{ synced: boolean; approved: boolean }> => {
      const created: TributeCard = {
        ...cardInput,
        id: `wish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        isUserCreated: true,
      };
      if (soundEnabled) soundEngine.playHeartPop();

      const res = await submitTributeToSheet(created);
      if (res.synced) {
        if (res.approved) {
          setSheetTributeCards((prev) => [
            res.card,
            ...prev.filter((c) => c.id !== res.card.id),
          ]);
        }
      } else {
        setPendingTributeCards((prev) => [
          created,
          ...prev.filter((c) => c.id !== created.id),
        ]);
      }

      return { synced: res.synced, approved: res.approved };
    },
    [soundEnabled]
  );

  // Stage 1 Training Hub: DOM-measured parabolic jump physics across 4 varying-height platforms + KDC Cert station
  useLayoutEffect(() => {
    const applyState = (next: {
      groundY: number;
      arcY: number;
      jumping: boolean;
      certPose: boolean;
      activeIdx: number | null;
      passedCount: number;
      bubbleSlot: Stage1BubbleSlot | null;
      centerPct: number;
    }) => {
      const prev = stage1PhysicsRef.current;
      if (
        prev.groundY === next.groundY &&
        prev.arcY === next.arcY &&
        prev.jumping === next.jumping &&
        prev.certPose === next.certPose &&
        prev.activeIdx === next.activeIdx &&
        prev.passedCount === next.passedCount &&
        prev.bubbleSlot === next.bubbleSlot &&
        prev.centerPct === next.centerPct
      ) {
        return;
      }
      stage1PhysicsRef.current = next;
      setStage1GroundY(next.groundY);
      setStage1ArcY(next.arcY);
      setStage1Jumping(next.jumping);
      setStage1CertPose(next.certPose);
      setActivePlatformIndex(next.activeIdx);
      setPassedPlatformCount(next.passedCount);
      setStage1BubbleSlot(next.bubbleSlot);
      setStage1AvatarCenterPct(next.centerPct);
    };

    const syncStage1PlatformAndCert = () => {
      if (smoothProgress < 0.165 || smoothProgress > STAGE2_LOCK_START + 0.01) {
        certCelebratedRef.current = false;
        applyState({
          groundY: 0,
          arcY: 0,
          jumping: false,
          certPose: false,
          activeIdx: null,
          passedCount: 0,
          bubbleSlot: null,
          centerPct: stage1PhysicsRef.current.centerPct,
        });
        return;
      }

      if (smoothProgress > STAGE1_LOCK_END + 0.001) {
        applyState({
          groundY: 0,
          arcY: 0,
          jumping: false,
          certPose: false,
          activeIdx: null,
          passedCount: 4,
          bubbleSlot: null,
          centerPct: stage1PhysicsRef.current.centerPct,
        });
        return;
      }

      const avRect = avatarBoxRef.current?.getBoundingClientRect();
      const rects = stage1PlatformElsRef.current;
      const certEl = stage1CertElRef.current;
      if (
        !avRect ||
        rects.length < 4 ||
        !rects[0] ||
        !rects[1] ||
        !rects[2] ||
        !rects[3] ||
        !certEl
      ) {
        return;
      }

      const pRects = [
        rects[0].getBoundingClientRect(),
        rects[1].getBoundingClientRect(),
        rects[2].getBoundingClientRect(),
        rects[3].getBoundingClientRect(),
      ];
      const certRect = certEl.getBoundingClientRect();
      const heights = pRects.map((r) => Math.max(24, Math.round(r.height - 2)));
      const x = avRect.left + avRect.width * 0.5;
      const centerPct =
        Math.round((x / Math.max(1, window.innerWidth)) * 10000) / 100;

      const evalArc = (u: number, fromY: number, toY: number, peakLift: number) => {
        const c = clamp01(u);
        const groundY = Math.round(fromY + (toY - fromY) * c);
        const arcY = Math.round(peakLift * 4 * c * (1 - c));
        return { groundY, arcY, jumping: arcY > 4 };
      };

      const lead0 = Math.min(48, Math.max(22, pRects[0].width * 0.55));
      const padIn = (r: DOMRect) => Math.min(16, r.width * 0.24);
      const land0 = pRects[0].left + padIn(pRects[0]);

      const gapJumpStarts = [
        pRects[0].right - padIn(pRects[0]),
        pRects[1].right - padIn(pRects[1]),
        pRects[2].right - padIn(pRects[2]),
      ];
      const gapJumpEnds = [
        pRects[1].left + padIn(pRects[1]),
        pRects[2].left + padIn(pRects[2]),
        pRects[3].left + padIn(pRects[3]),
      ];

      const exitStart = pRects[3].right - Math.min(12, pRects[3].width * 0.22);
      const certGap = Math.max(12, certRect.left - pRects[3].right);
      const trail = Math.min(48, Math.max(14, certGap - 6));
      const exitEnd = pRects[3].right + trail;

      let groundY = 0;
      let arcY = 0;
      let jumping = false;
      let certPose = false;
      let activeIdx: number | null = null;
      let passedCount = 0;
      let bubbleSlot: Stage1BubbleSlot | null = null;

      if (x < pRects[0].left - lead0) {
        // Floor before Platform 1
        bubbleSlot = null;
      } else if (x < land0) {
        const u =
          (x - (pRects[0].left - lead0)) /
          Math.max(1, land0 - (pRects[0].left - lead0));
        ({ groundY, arcY, jumping } = evalArc(u, 0, heights[0], 26));
        activeIdx = 0;
        passedCount = 0;
        bubbleSlot = u >= 0.45 ? 0 : null;
      } else if (x < gapJumpStarts[0]) {
        groundY = heights[0];
        activeIdx = 0;
        passedCount = 0;
        bubbleSlot = 0;
      } else if (x < gapJumpEnds[0]) {
        const u =
          (x - gapJumpStarts[0]) / Math.max(1, gapJumpEnds[0] - gapJumpStarts[0]);
        ({ groundY, arcY, jumping } = evalArc(u, heights[0], heights[1], 28));
        activeIdx = u < 0.5 ? 0 : 1;
        passedCount = u < 0.5 ? 0 : 1;
        bubbleSlot = u < 0.5 ? 0 : 1;
      } else if (x < gapJumpStarts[1]) {
        groundY = heights[1];
        activeIdx = 1;
        passedCount = 1;
        bubbleSlot = 1;
      } else if (x < gapJumpEnds[1]) {
        const u =
          (x - gapJumpStarts[1]) / Math.max(1, gapJumpEnds[1] - gapJumpStarts[1]);
        ({ groundY, arcY, jumping } = evalArc(u, heights[1], heights[2], 28));
        activeIdx = u < 0.5 ? 1 : 2;
        passedCount = u < 0.5 ? 1 : 2;
        bubbleSlot = u < 0.5 ? 1 : 2;
      } else if (x < gapJumpStarts[2]) {
        groundY = heights[2];
        activeIdx = 2;
        passedCount = 2;
        bubbleSlot = 2;
      } else if (x < gapJumpEnds[2]) {
        const u =
          (x - gapJumpStarts[2]) / Math.max(1, gapJumpEnds[2] - gapJumpStarts[2]);
        ({ groundY, arcY, jumping } = evalArc(u, heights[2], heights[3], 28));
        activeIdx = u < 0.5 ? 2 : 3;
        passedCount = u < 0.5 ? 2 : 3;
        bubbleSlot = u < 0.5 ? 2 : 3;
      } else if (x < exitStart) {
        groundY = heights[3];
        activeIdx = 3;
        passedCount = 3;
        bubbleSlot = 3;
      } else if (x < exitEnd) {
        const u = (x - exitStart) / Math.max(1, exitEnd - exitStart);
        ({ groundY, arcY, jumping } = evalArc(u, heights[3], 0, 26));
        activeIdx = u < 0.5 ? 3 : null;
        passedCount = u < 0.5 ? 3 : 4;
        bubbleSlot = u < 0.5 ? 3 : null;
      } else {
        passedCount = 4;
        if (x < certRect.left - 32) {
          certCelebratedRef.current = false;
        }
        if (x >= certRect.left - 4 && x <= certRect.right + 6) {
          certPose = true;
          bubbleSlot = 'cert';
          if (!certCelebratedRef.current) {
            certCelebratedRef.current = true;
            if (soundEnabled) {
              soundEngine.playGateTransform();
            }
          }
        }
      }

      applyState({
        groundY,
        arcY,
        jumping,
        certPose,
        activeIdx,
        passedCount,
        bubbleSlot,
        centerPct,
      });
    };

    syncStage1PlatformAndCert();
    window.addEventListener('resize', syncStage1PlatformAndCert);
    return () => {
      window.removeEventListener('resize', syncStage1PlatformAndCert);
    };
  }, [smoothProgress, soundEnabled]);

  const effectiveJumpPose = stage1Jumping
    ? 'kdc-jump'
    : inStage2Locked && stage2State.isStarJumping
      ? 'kdc-star'
      : jumpPose;
  const effectiveJumpOffsetY = stage1Jumping
    ? stage1ArcY
    : inStage2Locked && stage2State.isStarJumping
      ? stage2State.starJumpArcY
      : jumpOffsetY;

  const shouldMountStage4 = smoothProgress >= STAGE2_LOCK_END - 0.04;
  const shouldMountStage5 = smoothProgress >= STAGE3_LOCK_END - 0.05;

  if (isMobileViewport) {
    return (
      <div
        data-mobile-blocker="true"
        className="fixed inset-0 z-[9999] flex min-h-[100dvh] w-full items-center justify-center bg-white px-6 text-center"
      >
        <p className="max-w-md text-base font-medium leading-relaxed text-slate-800">
          Vui lòng truy cập màn hình desktop/laptop để trải nghiệm tốt nhất. Xin cảm ơn
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[1400vh] w-full">
      {/* Fixed interactive stage viewport */}
      <main className="fixed inset-0 overflow-hidden bg-[#FFF7ED]">
        {/* Layer 1: Horizontal World Track (Stages 0..3) */}
        <div
          aria-hidden={!isHorizontalWorld}
          className={`absolute inset-0 transition-opacity duration-300 ${
            isHorizontalWorld
              ? 'z-10 opacity-100 pointer-events-auto'
              : '-z-10 opacity-0 pointer-events-none'
          }`}
        >
          <div
            ref={trackRef}
            className="flex h-full w-full will-change-transform"
            style={{
              transform: `translate3d(${-trackTranslateX}px, 0, 0)`,
            }}
          >
            <div className="h-full w-full shrink-0">
              <Stage0StartGate
                gender={gender}
                onSelectGender={handleSelectGender}
                progress={stage0Progress}
                isLetsGoHit={letsGoHit}
                isLetsGoBumping={letsGoBumping}
                letsGoRef={letsGoRef}
              />
            </div>

            <div className="h-full w-full shrink-0">
              <Stage1KdcImprint
                progress={stage1Progress}
                featuredMedia={TRAINING_MEDIA}
                slideItems={TRAINING_SLIDES}
                activePlatformIndex={activePlatformIndex}
                passedPlatformCount={passedPlatformCount}
                activeBubbleSlot={stage1BubbleSlot}
                avatarCenterPct={stage1AvatarCenterPct}
                isCertUnlocked={
                  stage1CertPose ||
                  (passedPlatformCount >= 4 && smoothProgress >= STAGE1_LOCK_END - 0.025)
                }
                isActiveStage={currentStage === 'stage-1-kdc' && !isModalOpen}
                platformRefs={handleStage1PlatformRef}
                certStationRef={stage1CertElRef}
                onOpenMedia={handleOpenTrainingMedia}
                onOpenSlide={handleOpenTrainingSlide}
              />
            </div>

            <div className="h-full w-full shrink-0">
              <Stage2Profession
                progress={stage2Progress}
                avatarCenterPct={stage2State.centerX}
                activeSchoolIndex={inStage2Locked ? stage2State.activeSchoolIndex : null}
                visitedSchoolMask={stage2State.visitedSchoolMask}
              />
            </div>

            <div className="h-full w-full shrink-0">
              <Stage3Classroom
                progress={stage3Progress}
                gender={gender}
                isActiveStage={currentStage === 'stage-3-classroom' && !isModalOpen}
                soundEnabled={soundEnabled}
                classroomMedia={stage3ClassroomMedia}
                onOpenMedia={handleOpenClassroomMedia}
                onInlineVideoPlayingChange={setIsStage3InlineVideoPlaying}
                onAdvanceNextStage={handleAdvanceFromStage3}
              />
            </div>
          </div>
        </div>

        {/* Ground-rail TeacherAvatar (visible on Stages 0..3; hidden on Stage 4 Boss & Stage 5 Balloon) */}
        {isHorizontalWorld && (
          <>
            <style>{AVATAR_INTRO_STYLES}</style>
            <div
              ref={avatarBoxRef}
              data-avatar-box="true"
              onAnimationEnd={(e) => {
                if (e.target === e.currentTarget) setAvatarIntroActive(false);
              }}
              className={`pointer-events-none fixed bottom-[76px] left-[calc(var(--av-sm-px)+var(--av-sm-vw))] z-20 sm:bottom-[84px] sm:left-[calc(var(--av-md-px)+var(--av-md-vw))] ${
                avatarIntroActive ? 'kdc-avatar-intro' : ''
              }`}
              style={
                {
                  '--av-sm-px': `${avatarOffsets.smPx.toFixed(1)}px`,
                  '--av-sm-vw': `${avatarOffsets.smVw.toFixed(3)}vw`,
                  '--av-md-px': `${avatarOffsets.mdPx.toFixed(1)}px`,
                  '--av-md-vw': `${avatarOffsets.mdVw.toFixed(3)}vw`,
                  ...(avatarIntroActive ? { animationDelay: '550ms' } : {}),
                  ...(isMoving && smoothProgress < STAGE5_START
                    ? { willChange: 'left' }
                    : {}),
                } as CSSProperties
              }
            >
              <TeacherAvatar
                gender={gender}
                tier={tier}
                isMoving={effectiveIsMoving}
                facing={effectiveFacing}
                weatherMode={weatherMode}
                className={
                  currentStage === 'stage-3-classroom'
                    ? 'w-[146px] h-[187px] sm:w-[187px] sm:h-[229px]'
                    : undefined
                }
                isCastingSkill={
                  isGateTransforming ||
                  stage1CertPose ||
                  (inStage2Locked && stage2State.isCheerPose)
                }
                jumpPose={effectiveJumpPose}
                jumpOffsetY={effectiveJumpOffsetY}
                groundOffsetY={stage1GroundY}
                specialPose={
                  stage1CertPose
                    ? 'kdc-cert'
                    : inStage2Locked && stage2State.isCheerPose
                      ? 'kdc-cheer'
                      : 'none'
                }
              />
            </div>
          </>
        )}

        {/* Layer 2: Stage 4 Boss Arena (progress 0.64..0.72) */}
        {shouldMountStage4 && (
          <div
            aria-hidden={currentStage !== 'stage-4-boss'}
            className={`absolute inset-0 overflow-y-auto transition-opacity duration-300 ${
              currentStage === 'stage-4-boss'
                ? 'z-10 opacity-100 pointer-events-auto'
                : '-z-10 opacity-0 pointer-events-none'
            }`}
          >
            <Suspense fallback={null}>
              <Stage4BossArena
                active={currentStage === 'stage-4-boss' && !isModalOpen}
                gender={gender}
                defeatedComplete={bossVictory}
                onVictory={handleBossVictory}
                onSkip={handleBossSkip}
                soundEnabled={soundEnabled}
              />
            </Suspense>
          </div>
        )}

        {/* Layer 3: Stage 5 Sky Tribute & Hot Air Balloon (progress 0.915..1.00) */}
        {shouldMountStage5 && (
          <div
            aria-hidden={currentStage !== 'stage-5-tribute'}
            className={`absolute inset-0 overflow-hidden transition-opacity duration-300 ${
              currentStage === 'stage-5-tribute'
                ? 'z-10 opacity-100 pointer-events-auto'
                : '-z-10 opacity-0 pointer-events-none'
            }`}
          >
            <Suspense fallback={null}>
              <Stage5SkyTribute
                progress={stage5Progress}
                gender={gender}
                isCurrentStage={currentStage === 'stage-5-tribute'}
                isModalOpen={isModalOpen}
                soundEnabled={soundEnabled}
                tributeCards={allTributeCards}
                onOpenWishModal={handleOpenWishModal}
              />
            </Suspense>
          </div>
        )}

        {/* Dynamic atmospheric WeatherCanvas overlay */}
        <div className="pointer-events-none absolute inset-0 z-[25]">
          <WeatherCanvas weatherMode={weatherMode} paused={isModalOpen} />
        </div>

        {/* Top & Bottom HUD */}
        <JourneyHud
          progress={smoothProgress}
          currentStage={currentStage}
          soundEnabled={soundEnabled}
          bgmPlaying={bgmPlaying}
          onJumpToStage={handleJumpToStage}
          onToggleSound={handleToggleSound}
          onToggleBgm={handleToggleBgm}
          onStepMove={handleStepMove}
          onHoldMoveStart={handleHoldMoveStart}
          onHoldMoveStop={handleHoldMoveStop}
        />

        {/* Lazy-loaded Modals & Lightbox */}
        {isGalleryOpen && (
          <Suspense fallback={null}>
            <MediaLightbox
              isOpen={isGalleryOpen}
              items={
                galleryScope === 'training-slides'
                  ? TRAINING_SLIDES
                  : galleryScope === 'training'
                    ? TRAINING_MEDIA
                    : galleryScope === 'classroom'
                      ? stage3ClassroomMedia
                      : MEDIA_CATALOG
              }
              activeItemId={activeMediaId}
              scope={galleryScope}
              onSelectItem={(id) => {
                if (id && soundEnabled) soundEngine.playPopupOpen();
                setActiveMediaId(id);
              }}
              onClose={() => {
                setIsGalleryOpen(false);
                setActiveMediaId(null);
              }}
            />
          </Suspense>
        )}

        {isWishModalOpen && (
          <Suspense fallback={null}>
            <WishCardModal
              isOpen={isWishModalOpen}
              teamName={CONTEST_CONFIG.teamName}
              onClose={() => setIsWishModalOpen(false)}
              onAddCard={handleAddTributeCard}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
}
