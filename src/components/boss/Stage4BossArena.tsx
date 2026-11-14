import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Flame,
  HeartHandshake,
  RotateCcw,
  Shield,
  Sparkles,
  Waves,
} from 'lucide-react';
import type { GenderRole, PressureMonster, SkillId } from '../../types/newspaper';
import { soundEngine } from '../../utils/soundEngine';

export interface Stage4BossArenaProps {
  active: boolean;
  gender: GenderRole;
  defeatedComplete: boolean;
  onVictory: () => void;
  onSkip: () => void;
  soundEnabled: boolean;
}

interface SkillMeta {
  id: SkillId;
  accentBg: string;
  beamFrom: string;
  beamTo: string;
}

const MONSTER_SPRITES: Record<string, string> = {
  'loi-mon': '/workart/props/monster-loi-mon.webp',
  'nang-mua': '/workart/props/monster-nang-mua.webp',
  'bao-cong-nghe': '/workart/props/monster-bao-cong-nghe.webp',
  'bo-ngo': '/workart/props/monster-bo-ngo.webp',
  'qua-tai': '/workart/props/monster-qua-tai.webp',
};

const PRESSURE_MONSTERS: PressureMonster[] = [
  {
    id: 'loi-mon',
    name: 'Quái Vật Lối Mòn',
    subtitle: 'Áp lực bài giảng cũ kỹ, ngại đổi mới',
    taunt: '"Dạy theo lối cũ cho an toàn, đổi mới làm chi cho vất vả?"',
    counterSkillId: 'sang-tao',
    skillName: 'Sáng tạo',
    skillTagline: 'Tia sáng Đổi mới AI',
    victoryQuote:
      'AI không thay thế người thầy — chính sự sáng tạo của thầy cô biến AI thành đôi cánh cho từng tiết học!',
    color: '#64748B',
  },
  {
    id: 'nang-mua',
    name: 'Quái Vật Nắng Mưa Đường Xa',
    subtitle: 'Trưa nắng gắt, chiều mưa rào trên đường đến lớp',
    taunt: '"Đường xa nắng gió thế này, bước chân có chùn lại không?"',
    counterSkillId: 'no-luc',
    skillName: 'Nỗ lực',
    skillTagline: 'Khiên Bền bỉ',
    victoryQuote:
      'Nắng có rát, mưa có giăng, chỉ cần nhớ ánh mắt háo hức của học trò là người thầy lại vững tay chèo!',
    color: '#0284C7',
  },
  {
    id: 'bao-cong-nghe',
    name: 'Quái Vật Bão Công Nghệ',
    subtitle: 'Thiết bị trục trặc, công cụ số thay đổi từng ngày',
    taunt: '"Mạng chập chờn, phần mềm mới liên tục — xoay xở kịp sao?"',
    counterSkillId: 'linh-hoat',
    skillName: 'Linh hoạt',
    skillTagline: 'Sóng Thích ứng Số',
    victoryQuote:
      'Bình tĩnh làm chủ tình huống: công nghệ có đổi thay từng ngày, bản lĩnh sư phạm vẫn dẫn lối lớp học!',
    color: '#06B6D4',
  },
  {
    id: 'bo-ngo',
    name: 'Quái Vật Bỡ Ngỡ Ban Đầu',
    subtitle: 'Nỗi lo ngày đầu rời giảng đường đứng bục giảng',
    taunt: '"Mới ra trường còn nhiều bỡ ngỡ, liệu có đủ vững vàng?"',
    counterSkillId: 'tin-tuong',
    skillName: 'Tin tưởng',
    skillTagline: 'Ngọn lửa Vững tin',
    victoryQuote:
      'Ai cũng từng có buổi đứng lớp đầu tiên đầy hồi hộp — tin vào bản thân, mọi bỡ ngỡ sẽ hóa trưởng thành!',
    color: '#8B5CF6',
  },
  {
    id: 'qua-tai',
    name: 'Quái Vật Quá Tải Cô Đơn',
    subtitle: 'Deadline giáo án khuya & áp lực một mình xoay xở',
    taunt: '"Một mình giữa núi giáo án và lịch dạy, làm sao đi đường dài?"',
    counterSkillId: 'doan-ket',
    skillName: 'Đoàn kết',
    skillTagline: 'Cộng hưởng Sóng Cam KDC',
    victoryQuote:
      'Ở KDC Education, bạn chưa bao giờ đơn độc — sau mỗi người thầy là cả đại gia đình Sóng Cam sát cánh!',
    color: '#F4702F',
  },
];

const SKILL_META: Record<SkillId, SkillMeta> = {
  'sang-tao': {
    id: 'sang-tao',
    accentBg: 'from-amber-400 to-orange-500',
    beamFrom: '#FBBF24',
    beamTo: '#38BDF8',
  },
  'no-luc': {
    id: 'no-luc',
    accentBg: 'from-sky-400 to-blue-600',
    beamFrom: '#38BDF8',
    beamTo: '#F9AA71',
  },
  'linh-hoat': {
    id: 'linh-hoat',
    accentBg: 'from-cyan-400 to-teal-500',
    beamFrom: '#22D3EE',
    beamTo: '#34D399',
  },
  'tin-tuong': {
    id: 'tin-tuong',
    accentBg: 'from-violet-400 to-purple-600',
    beamFrom: '#A78BFA',
    beamTo: '#FCD1A6',
  },
  'doan-ket': {
    id: 'doan-ket',
    accentBg: 'from-[#F4702F] to-[#EA580C]',
    beamFrom: '#F4702F',
    beamTo: '#FCD1A6',
  },
};

const ALL_MONSTER_IDS = PRESSURE_MONSTERS.map((m) => m.id);

const CONFETTI_PIECES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${4 + ((i * 19) % 92)}%`,
  delay: `${(i % 7) * 0.14}s`,
  duration: `${1.8 + (i % 5) * 0.35}s`,
  color: ['#F4702F', '#F9AA71', '#FCD1A6', '#38BDF8', '#FBBF24', '#34D399'][i % 6],
  size: i % 3 === 0 ? 10 : 7,
  rotate: `${(i * 47) % 360}deg`,
}));

function SkillIcon({ skillId, className }: { skillId: SkillId; className?: string }) {
  switch (skillId) {
    case 'sang-tao':
      return <Sparkles className={className} />;
    case 'no-luc':
      return <Shield className={className} />;
    case 'linh-hoat':
      return <Waves className={className} />;
    case 'tin-tuong':
      return <Flame className={className} />;
    case 'doan-ket':
      return <HeartHandshake className={className} />;
  }
}

export function Stage4BossArena({
  active,
  gender,
  defeatedComplete,
  onVictory,
  onSkip,
  soundEnabled,
}: Stage4BossArenaProps) {
  const [defeatedIds, setDefeatedIds] = useState<string[]>(() =>
    defeatedComplete ? [...ALL_MONSTER_IDS] : []
  );
  const [impactMonsterId, setImpactMonsterId] = useState<string | null>(null);
  const [wrongSkillId, setWrongSkillId] = useState<SkillId | null>(null);
  const [wrongMessage, setWrongMessage] = useState<string | null>(null);
  const [beamState, setBeamState] = useState<{
    skillId: SkillId;
    fromColor: string;
    toColor: string;
    label: string;
    key: number;
  } | null>(null);
  const [lastVictoryQuote, setLastVictoryQuote] = useState<{
    monsterName: string;
    quote: string;
    skillName: string;
    color: string;
  } | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);

  const timersRef = useRef<number[]>([]);
  const prevDefeatedCompleteRef = useRef<boolean>(defeatedComplete);

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearScheduledTimers();
    };
  }, []);

  // Sync with external defeatedComplete prop unless user explicitly pressed "Chơi lại"
  useEffect(() => {
    const prev = prevDefeatedCompleteRef.current;
    prevDefeatedCompleteRef.current = defeatedComplete;

    if (defeatedComplete && !isReplaying) {
      setDefeatedIds([...ALL_MONSTER_IDS]);
    } else if (prev && !defeatedComplete) {
      setIsReplaying(false);
      setDefeatedIds([]);
      setImpactMonsterId(null);
      setWrongSkillId(null);
      setWrongMessage(null);
      setLastVictoryQuote(null);
    }
  }, [defeatedComplete, isReplaying]);

  const defeatedCount = defeatedIds.length;
  const allDefeated = defeatedCount === PRESSURE_MONSTERS.length;

  const currentTargetMonster =
    PRESSURE_MONSTERS.find((m) => !defeatedIds.includes(m.id)) ??
    PRESSURE_MONSTERS[PRESSURE_MONSTERS.length - 1];
  const displayMonster = impactMonsterId
    ? (PRESSURE_MONSTERS.find((m) => m.id === impactMonsterId) ?? currentTargetMonster)
    : currentTargetMonster;
  const isImpactingActiveMonster = impactMonsterId === displayMonster.id;

  const heroSpriteSrc = `/workart/char/${gender}-${allDefeated ? 'elite' : 'kdc'}.webp`;

  const handleCastSkill = (skillIndex: number) => {
    if (allDefeated) return;
    const castMonster = PRESSURE_MONSTERS[skillIndex];
    if (!castMonster) return;

    const clickedSkillId = castMonster.counterSkillId;

    // Phải bấm ĐÚNG chiêu khắc chế của quái vật đang đứng trước mặt mới diệt được
    if (clickedSkillId !== currentTargetMonster.counterSkillId) {
      if (soundEnabled) {
        soundEngine.playSkillMiss();
      }
      setWrongSkillId(clickedSkillId);
      setWrongMessage('Chưa đúng chiêu khắc chế! Hãy thử tuyệt chiêu khác nhé!');

      const clearWrongIconTimer = window.setTimeout(() => {
        setWrongSkillId((prev) => (prev === clickedSkillId ? null : prev));
      }, 480);
      const clearWrongMsgTimer = window.setTimeout(() => {
        setWrongMessage(null);
      }, 1700);
      timersRef.current.push(clearWrongIconTimer, clearWrongMsgTimer);
      return;
    }

    const meta = SKILL_META[clickedSkillId];
    const defeatedTarget = currentTargetMonster;

    setWrongSkillId(null);
    setWrongMessage(null);

    if (soundEnabled) {
      soundEngine.playSkillCast(skillIndex);
    }

    setImpactMonsterId(defeatedTarget.id);
    setBeamState({
      skillId: defeatedTarget.counterSkillId,
      fromColor: meta.beamFrom,
      toColor: meta.beamTo,
      label: defeatedTarget.skillName,
      key: Date.now() + skillIndex,
    });

    const clearBeamTimer = window.setTimeout(() => {
      setBeamState(null);
      setImpactMonsterId(null);
    }, 460);
    timersRef.current.push(clearBeamTimer);

    const updatedDefeated = defeatedIds.includes(defeatedTarget.id)
      ? defeatedIds
      : [...defeatedIds, defeatedTarget.id];
    setDefeatedIds(updatedDefeated);
    setLastVictoryQuote({
      monsterName: defeatedTarget.name,
      quote: defeatedTarget.victoryQuote,
      skillName: defeatedTarget.skillName,
      color: defeatedTarget.color,
    });

    if (updatedDefeated.length === PRESSURE_MONSTERS.length) {
      setIsReplaying(false);
      const victoryAudioTimer = window.setTimeout(() => {
        if (soundEnabled) {
          soundEngine.playBossVictory();
        }
      }, 220);
      timersRef.current.push(victoryAudioTimer);
    }
  };

  const handleReplay = () => {
    clearScheduledTimers();
    setIsReplaying(true);
    setDefeatedIds([]);
    setImpactMonsterId(null);
    setWrongSkillId(null);
    setWrongMessage(null);
    setBeamState(null);
    setLastVictoryQuote(null);
    if (soundEnabled) {
      soundEngine.playGateTransform();
    }
  };

  // Keyboard shortcuts 1..5 ONLY when active is true and no input/textarea is focused
  const castRef = useRef(handleCastSkill);
  castRef.current = handleCastSkill;

  useEffect(() => {
    if (!active || allDefeated) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;

      const target = e.target as HTMLElement | null;
      const activeEl = document.activeElement as HTMLElement | null;
      const isTypingTarget = (el: HTMLElement | null) =>
        Boolean(
          el &&
            (el.tagName === 'INPUT' ||
              el.tagName === 'TEXTAREA' ||
              el.tagName === 'SELECT' ||
              el.isContentEditable)
        );

      if (isTypingTarget(target) || isTypingTarget(activeEl)) return;

      const keyNum = Number(e.key);
      if (keyNum >= 1 && keyNum <= 5) {
        e.preventDefault();
        castRef.current(keyNum - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active, allDefeated]);

  return (
    <section
      aria-label="Đấu trường áp lực — Bấm nút “play” ngay - Thổi bay giới hạn"
      className="relative w-full max-w-full min-h-full overflow-x-hidden flex flex-col px-3 sm:px-6 pt-12 sm:pt-3 pb-24 text-white bg-slate-950"
    >
      {/* Full-bleed illustrated 2D RPG backdrop */}
      <img
        src="/workart/bg/stage4-arena.webp"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />

      {/* Light atmospheric gradient so sunset arena artwork shines clearly */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-slate-950/35 via-slate-950/10 to-slate-950/50"
      />

      {/* Scoped lightweight CSS keyframes for beams, hit flash, recoil, wobble, shake & confetti */}
      <style>{`
        @keyframes kdc-boss-float {
          0%, 100% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(0, -5px, 0); }
        }
        @keyframes kdc-boss-hero-cast {
          0% { transform: translate3d(0, 0, 0) scale(1); }
          35% { transform: translate3d(12px, -4px, 0) scale(1.06); }
          100% { transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes kdc-boss-monster-wobble {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          25% { transform: translate3d(0, -6px, 0) rotate(-2.2deg); }
          75% { transform: translate3d(0, 2px, 0) rotate(2deg); }
        }
        @keyframes kdc-boss-recoil {
          0% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
          18% { transform: translate3d(14px, -6px, 0) rotate(7deg) scale(0.94); }
          42% { transform: translate3d(-8px, 3px, 0) rotate(-5deg) scale(1.03); }
          68% { transform: translate3d(7px, -2px, 0) rotate(3deg) scale(0.98); }
          100% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        }
        @keyframes kdc-boss-hit-flash {
          0% { filter: brightness(2.4) drop-shadow(0 0 18px #FFFFFF) drop-shadow(0 0 28px #F4702F); }
          45% { filter: brightness(1.75) drop-shadow(0 0 14px #FCD1A6) drop-shadow(0 0 22px #F4702F); }
          100% { filter: brightness(1) drop-shadow(0 10px 14px rgba(0,0,0,0.45)); }
        }
        @keyframes kdc-boss-flash-ring {
          0% { transform: scale(0.45); opacity: 0.95; }
          65% { transform: scale(1.35); opacity: 0.65; }
          100% { transform: scale(1.75); opacity: 0; }
        }
        @keyframes kdc-boss-beam {
          0% { transform: scaleX(0.08); opacity: 0.95; }
          60% { transform: scaleX(1.04); opacity: 1; }
          100% { transform: scaleX(1); opacity: 0; }
        }
        @keyframes kdc-boss-shake {
          0%, 100% { transform: translate3d(0, 0, 0); }
          20% { transform: translate3d(-6px, 0, 0); }
          40% { transform: translate3d(6px, 0, 0); }
          60% { transform: translate3d(-4px, 0, 0); }
          80% { transform: translate3d(4px, 0, 0); }
        }
        @keyframes kdc-boss-confetti {
          0% { transform: translate3d(0, -18px, 0) rotate(0deg); opacity: 0; }
          15% { opacity: 1; }
          100% { transform: translate3d(0, 290px, 0) rotate(320deg); opacity: 0; }
        }
        .kdc-animate-float {
          animation: kdc-boss-float 2.8s ease-in-out infinite;
        }
        .kdc-animate-hero-cast {
          animation: kdc-boss-hero-cast 0.42s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .kdc-animate-monster-wobble {
          animation: kdc-boss-monster-wobble 2.9s ease-in-out infinite;
        }
        .kdc-animate-recoil {
          animation: kdc-boss-recoil 0.48s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .kdc-animate-hit-flash {
          animation: kdc-boss-hit-flash 0.48s ease-out;
        }
        .kdc-animate-burst {
          animation: kdc-boss-flash-ring 0.48s ease-out forwards;
        }
        .kdc-animate-beam {
          transform-origin: left center;
          animation: kdc-boss-beam 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .kdc-animate-shake {
          animation: kdc-boss-shake 0.42s ease-in-out;
        }
        .kdc-animate-confetti {
          animation-name: kdc-boss-confetti;
          animation-timing-function: cubic-bezier(0.2, 0.6, 0.4, 1);
          animation-iteration-count: infinite;
        }
      `}</style>

      {/* Top-left quick skip button */}
      <div className="fixed top-2.5 left-2.5 sm:top-3.5 sm:left-4 z-30">
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full border-2 border-slate-900 bg-slate-900/85 hover:bg-slate-800 text-[11px] sm:text-xs font-bold text-slate-100 shadow-[0_3px_0_#0F172A] transition cursor-pointer whitespace-nowrap"
        >
          <span>Qua nhanh</span>
          <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
        </button>
      </div>

      {/* Centered Top Signboard */}
      <div className="relative z-20 flex flex-col items-center pointer-events-none">
        <div
          data-stage4-signboard="true"
          className="inline-flex items-center gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-amber-300/85 shadow-[0_4px_0_#0F172A] text-white max-w-[344px] sm:max-w-lg"
        >
          <img
            src="/kdc_logo_orange.webp"
            alt="KDC"
            className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded-full bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#FCD1A6] leading-none">
              Đấu trường áp lực
            </h2>
            <p className="mt-0.5 text-[11px] sm:text-sm font-extrabold leading-snug text-white">
              Bấm nút “play” ngay - Thổi bay giới hạn
            </p>
          </div>
        </div>
      </div>

      {/* Confetti celebration overlay when all 5 defeated */}
      {allDefeated && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-20" aria-hidden="true">
          {CONFETTI_PIECES.map((piece) => (
            <span
              key={piece.id}
              className="absolute top-0 rounded-sm kdc-animate-confetti"
              style={{
                left: piece.left,
                width: `${piece.size}px`,
                height: `${piece.size * 1.4}px`,
                backgroundColor: piece.color,
                animationDelay: piece.delay,
                animationDuration: piece.duration,
                transform: `rotate(${piece.rotate})`,
              }}
            />
          ))}
        </div>
      )}

      {/* Frameless Main Arena & Centered Skill Dock directly on background */}
      <div className="relative z-10 my-auto w-full max-w-5xl mx-auto flex flex-col gap-3 sm:gap-5 pt-2 sm:pt-4">
        {!allDefeated ? (
          <>
            <div className="relative flex flex-col gap-2.5 sm:gap-4 px-1 sm:px-4">
              {/* Dynamic Combat Feedback Banner: Wrong-skill alert OR Victory Quote (ABOVE duel row) */}
              {wrongMessage ? (
                <div
                  data-stage4-wrong-feedback="true"
                  role="status"
                  aria-live="polite"
                  className="mx-auto max-w-xl w-full rounded-xl border border-rose-400/65 bg-rose-950/80 px-3.5 py-2 text-center text-xs sm:text-sm font-bold text-rose-100 backdrop-blur-md shadow-lg"
                >
                  {wrongMessage}
                </div>
              ) : lastVictoryQuote ? (
                <div
                  data-stage4-resolution-banner="true"
                  role="status"
                  aria-live="polite"
                  className="mx-auto max-w-2xl w-full rounded-xl sm:rounded-2xl border-l-4 border-[#F4702F] border border-amber-300/25 bg-slate-950/75 px-3.5 py-2 sm:px-4 sm:py-2.5 shadow-md backdrop-blur-md"
                >
                  <div className="flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide text-[#F9AA71]">
                    <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">
                      Hóa giải {lastVictoryQuote.monsterName} · {lastVictoryQuote.skillName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] sm:text-sm font-medium text-amber-50 leading-snug text-center">
                    “{lastVictoryQuote.quote}”
                  </p>
                </div>
              ) : null}

              {/* Mobile-friendly Monster Taunt Card directly above the duel row */}
              <div className="sm:hidden rounded-xl bg-slate-950/75 border border-white/15 px-3 py-2 text-center backdrop-blur-sm">
                <p className="text-[11px] text-slate-200 leading-snug">
                  {displayMonster.subtitle}
                </p>
                <p className="mt-0.5 text-xs italic font-medium text-amber-100 leading-snug">
                  {displayMonster.taunt}
                </p>
              </div>

              {/* Duel Stage Row: Hero vs Active Monster directly on the glowing arena bridge */}
              <div
                data-stage4-duel-row="true"
                className="relative grid grid-cols-[88px_1fr_98px] sm:grid-cols-[175px_1fr_195px] items-end gap-2 sm:gap-6 min-h-[120px] sm:min-h-[235px]"
              >
                {/* KDC TEACHER HERO */}
                <div className="relative flex flex-col items-center">
                  <div
                    className={`relative w-20 h-24 sm:w-40 sm:h-48 flex items-center justify-center ${
                      beamState !== null ? 'kdc-animate-hero-cast' : 'kdc-animate-float'
                    }`}
                  >
                    {beamState !== null && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-1 rounded-full bg-[#F4702F]/35 blur-md animate-pulse pointer-events-none"
                      />
                    )}
                    <img
                      src={heroSpriteSrc}
                      alt={gender === 'male' ? 'Thầy giáo KDC Education' : 'Cô giáo KDC Education'}
                      decoding="async"
                      draggable={false}
                      className="relative z-10 w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_12px_16px_rgba(0,0,0,0.55)]"
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className="-mt-1 w-14 sm:w-24 h-2.5 rounded-full bg-black/55 blur-[2px]"
                  />
                  <span className="mt-1.5 px-2.5 py-0.5 sm:px-3.5 sm:py-1 rounded-full bg-slate-950/85 border border-[#F4702F]/75 text-[10px] sm:text-xs font-extrabold text-[#FCD1A6] shadow-md whitespace-nowrap">
                    {gender === 'male' ? 'Thầy KDC' : 'Cô KDC'}
                  </span>
                </div>

                {/* CENTER TAUNT CARD & ENERGY BEAM */}
                <div className="relative flex flex-col items-center justify-center text-center min-w-0 px-1 self-center">
                  {beamState && (
                    <div
                      key={beamState.key}
                      className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none z-20"
                    >
                      <span className="mb-1 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-[#FCD1A6]/70 text-[10px] sm:text-xs font-extrabold text-[#FCD1A6] shadow-md whitespace-nowrap">
                        {beamState.label}
                      </span>
                      <div
                        className="h-3 sm:h-4 w-full rounded-full kdc-animate-beam shadow-[0_0_26px_rgba(244,112,47,0.95)]"
                        style={{
                          background: `linear-gradient(90deg, ${beamState.fromColor}, #FFFFFF, ${beamState.toColor})`,
                        }}
                      />
                    </div>
                  )}

                  <div className="hidden sm:block rounded-2xl bg-slate-950/75 border border-white/20 px-5 py-3.5 max-w-md w-full backdrop-blur-md shadow-xl">
                    <div className="text-sm font-extrabold uppercase tracking-wider text-[#F9AA71]">
                      {displayMonster.name}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-200 leading-snug">
                      {displayMonster.subtitle}
                    </p>
                    <p className="mt-1.5 text-sm italic font-medium text-amber-100 leading-snug break-words">
                      {displayMonster.taunt}
                    </p>
                  </div>
                </div>

                {/* ACTIVE MONSTER */}
                <div className="relative flex flex-col items-center">
                  {isImpactingActiveMonster && (
                    <>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#F4702F]/60 via-white/75 to-amber-300/60 blur-lg pointer-events-none z-20"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-4 border-[#F4702F] kdc-animate-burst pointer-events-none z-20"
                      />
                    </>
                  )}
                  <div
                    className={`relative w-20 h-20 sm:w-44 sm:h-44 flex items-center justify-center ${
                      isImpactingActiveMonster
                        ? 'kdc-animate-recoil'
                        : 'kdc-animate-monster-wobble'
                    }`}
                  >
                    <img
                      src={MONSTER_SPRITES[displayMonster.id]}
                      alt={displayMonster.name}
                      decoding="async"
                      draggable={false}
                      className={`w-full h-full object-contain select-none pointer-events-none ${
                        isImpactingActiveMonster
                          ? 'kdc-animate-hit-flash'
                          : 'drop-shadow-[0_12px_16px_rgba(0,0,0,0.55)]'
                      }`}
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className="-mt-1 w-14 sm:w-28 h-2.5 rounded-full bg-black/55 blur-[2px]"
                  />
                  <span
                    data-stage4-monster-name="true"
                    className="mt-1.5 px-2.5 py-0.5 sm:px-3.5 sm:py-1 rounded-full bg-slate-950/85 border border-amber-300/60 text-[10px] sm:text-xs font-extrabold text-[#FCD1A6] shadow-md text-center max-w-[122px] sm:max-w-none leading-tight sm:whitespace-nowrap"
                  >
                    {displayMonster.name}
                  </span>
                </div>
              </div>
            </div>

            {/* 5 MINIMAL CENTERED SKILL BUTTONS (Badge + Name ONLY, NO tagline, NO hints) */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 max-w-4xl w-full mx-auto">
              {PRESSURE_MONSTERS.map((monster, idx) => {
                const meta = SKILL_META[monster.counterSkillId];
                const isDefeated = defeatedIds.includes(monster.id);
                const isWrong = wrongSkillId === monster.counterSkillId;
                const isLastOddMobile = idx === 4 ? 'col-span-2 sm:col-span-1' : '';

                return (
                  <button
                    key={monster.counterSkillId}
                    type="button"
                    data-stage4-skill={monster.counterSkillId}
                    onClick={() => handleCastSkill(idx)}
                    className={`group flex flex-row sm:flex-col items-center justify-center gap-2 rounded-2xl px-3 py-2.5 sm:px-3.5 sm:py-3.5 text-center border backdrop-blur-md transition-all cursor-pointer ${isLastOddMobile} ${
                      isWrong
                        ? 'kdc-animate-shake bg-rose-950/80 border-rose-400 ring-2 ring-rose-400/70 text-rose-100 shadow-lg'
                        : isDefeated
                          ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-100/90 hover:bg-emerald-900/65'
                          : 'bg-slate-950/75 border-white/25 hover:border-[#F9AA71] hover:bg-slate-900/90 text-white active:scale-[0.97] shadow-md'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br ${meta.accentBg} text-white shadow-sm shrink-0`}
                    >
                      <SkillIcon
                        skillId={monster.counterSkillId}
                        className="w-4 h-4 sm:w-5 sm:h-5"
                      />
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold leading-tight text-center">
                      {monster.skillName}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          /* FRAMELESS VICTORY CELEBRATION VIEW */
          <div className="relative z-10 p-4 sm:p-7 flex flex-col items-center text-center gap-2.5 sm:gap-3.5">
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#F4702F]/40 via-amber-300/35 to-[#FCD1A6]/30 blur-xl scale-125 pointer-events-none"
              />
              <div className="relative w-24 h-28 sm:w-36 sm:h-44 kdc-animate-float">
                <img
                  src={heroSpriteSrc}
                  alt={
                    gender === 'male'
                      ? 'Thầy giáo Ưu tú KDC Education'
                      : 'Cô giáo Ưu tú KDC Education'
                  }
                  decoding="async"
                  draggable={false}
                  className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_10px_14px_rgba(0,0,0,0.5)]"
                />
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-gradient-to-r from-[#F4702F] via-[#F9AA71] to-amber-400 text-slate-950 text-[11px] sm:text-sm font-extrabold tracking-wide shadow-[0_0_24px_rgba(244,112,47,0.65)]">
              <Award className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span>THĂNG CẤP: GIÁO VIÊN ƯU TÚ KDC EDUCATION</span>
            </div>

            <h3 className="text-base sm:text-2xl font-extrabold text-white max-w-xl leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              Vững Vàng Bản Lĩnh — Bừng Sáng Sóng Cam 20/11!
            </h3>

            {lastVictoryQuote && (
              <p className="text-xs sm:text-sm text-amber-100/95 max-w-xl italic bg-slate-950/70 border border-amber-300/30 rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 backdrop-blur-md">
                “{lastVictoryQuote.quote}”
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-0.5 sm:pt-1">
              <button
                type="button"
                onClick={onVictory}
                className="inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-[#F4702F] to-[#EA580C] hover:from-[#fb7d3e] hover:to-[#F4702F] text-white font-extrabold text-sm sm:text-base shadow-[0_8px_24px_rgba(244,112,47,0.55)] transition transform hover:-translate-y-0.5 cursor-pointer"
              >
                <span>Bước Vào Lớp Học Kỷ Niệm</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {defeatedComplete && (
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 sm:py-3 rounded-2xl border border-white/25 bg-slate-900/80 hover:bg-slate-800/90 text-white font-bold text-sm transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Chơi lại</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
