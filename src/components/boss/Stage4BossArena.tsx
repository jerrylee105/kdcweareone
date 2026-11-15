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
    taunt: '"Dạy theo lối cũ cho an toàn,\nđổi mới làm chi cho vất vả?"',
    counterSkillId: 'sang-tao',
    skillName: 'Sáng tạo',
    skillTagline: 'Tia sáng Đổi mới AI',
    victoryQuote:
      'Lối mòn dẫu êm ả, nhưng kết quả nhạt nhòa.\nĐổi mới tuy vất vả, ươm mầm những tài hoa.',
    color: '#64748B',
  },
  {
    id: 'nang-mua',
    name: 'Quái Vật Nắng Mưa Đường Xa',
    taunt: '"Đường xa nắng gió thế này,\nbước chân có chùn lại không?"',
    counterSkillId: 'no-luc',
    skillName: 'Nỗ lực',
    skillTagline: 'Khiên Bền bỉ',
    victoryQuote:
      'Chân dẫu mỏi trước đường xa nắng gió,\nDạ chẳng chùn vì trò nhỏ chờ mong.',
    color: '#0284C7',
  },
  {
    id: 'bao-cong-nghe',
    name: 'Quái Vật Bão Công Nghệ',
    taunt: '"Mạng chập chờn, phần mềm mới liên tục —\nxoay xở kịp sao?"',
    counterSkillId: 'linh-hoat',
    skillName: 'Linh hoạt',
    skillTagline: 'Sóng Thích ứng Số',
    victoryQuote:
      'Mạng dẫu chập chờn, thầy tùy cơ ứng biến.\nPhần mềm dẫu cải tiến, thầy vững bước tiên phong.',
    color: '#06B6D4',
  },
  {
    id: 'bo-ngo',
    name: 'Quái Vật Bỡ Ngỡ Ban Đầu',
    taunt: '"Mới ra trường còn nhiều bỡ ngỡ,\nliệu có đủ vững vàng?"',
    counterSkillId: 'tin-tuong',
    skillName: 'Tin tưởng',
    skillTagline: 'Ngọn lửa Vững tin',
    victoryQuote:
      'Buổi đầu bỡ ngỡ, ai chẳng hoang mang,\nTự tin đối diện, vững vàng vươn lên.',
    color: '#8B5CF6',
  },
  {
    id: 'qua-tai',
    name: 'Quái Vật Quá Tải Cô Đơn',
    taunt: '"Giáo án, lịch dạy bủa vây,\nmột thân gánh vác, ai hay nhọc nhằn?"',
    counterSkillId: 'doan-ket',
    skillName: 'Đoàn kết',
    skillTagline: 'Cộng hưởng Sóng Cam KDC',
    victoryQuote:
      'Thật sự thì ở KDC Education,\nthầy cô không cần phải nỗ lực một mình —\nsau thầy cô luôn có cả một đại gia đình KDC!\nCùng học, cùng chơi, cùng làm, cùng lớn.',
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
    quoteKey: number;
  } | null>(null);
  const [isWaitingNextMonster, setIsWaitingNextMonster] = useState(false);
  const [introAnimEpoch, setIntroAnimEpoch] = useState(0);
  const [isReplaying, setIsReplaying] = useState(false);

  const timersRef = useRef<number[]>([]);
  const prevDefeatedCompleteRef = useRef<boolean>(defeatedComplete);
  const prevActiveRef = useRef<boolean>(active);

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearScheduledTimers();
    };
  }, []);

  useEffect(() => {
    const prevActive = prevActiveRef.current;
    prevActiveRef.current = active;
    if (!prevActive && active) {
      setIntroAnimEpoch((c) => c + 1);
    }
  }, [active]);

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
      setIsWaitingNextMonster(false);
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
  const hideMonsterIntro = impactMonsterId !== null || isWaitingNextMonster;

  const heroSpriteSrc = `/workart/char/${gender}-${allDefeated ? 'elite' : 'kdc'}.webp`;

  const handleCastSkill = (skillIndex: number) => {
    if (allDefeated || impactMonsterId !== null || isWaitingNextMonster) return;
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

    const updatedDefeated = defeatedIds.includes(defeatedTarget.id)
      ? defeatedIds
      : [...defeatedIds, defeatedTarget.id];
    setDefeatedIds(updatedDefeated);

    if (updatedDefeated.length === PRESSURE_MONSTERS.length) {
      setIsReplaying(false);
      setLastVictoryQuote({
        monsterName: defeatedTarget.name,
        quote: defeatedTarget.victoryQuote,
        skillName: defeatedTarget.skillName,
        color: defeatedTarget.color,
        quoteKey: Date.now(),
      });
      const clearBeamTimer = window.setTimeout(() => {
        setBeamState(null);
        setImpactMonsterId(null);
      }, 460);
      const victoryAudioTimer = window.setTimeout(() => {
        if (soundEnabled) {
          soundEngine.playBossVictory();
        }
      }, 220);
      timersRef.current.push(clearBeamTimer, victoryAudioTimer);
    } else {
      const showResolutionTimer = window.setTimeout(() => {
        setLastVictoryQuote({
          monsterName: defeatedTarget.name,
          quote: defeatedTarget.victoryQuote,
          skillName: defeatedTarget.skillName,
          color: defeatedTarget.color,
          quoteKey: Date.now(),
        });
      }, 220);

      const clearBeamTimer = window.setTimeout(() => {
        setBeamState(null);
        setImpactMonsterId(null);
        setIsWaitingNextMonster(true);
      }, 460);

      const showNextMonsterTimer = window.setTimeout(() => {
        setIsWaitingNextMonster(false);
      }, 1150);

      timersRef.current.push(showResolutionTimer, clearBeamTimer, showNextMonsterTimer);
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
    setIsWaitingNextMonster(false);
    setIntroAnimEpoch((c) => c + 1);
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
      className={`relative w-full max-w-full min-h-full overflow-x-hidden flex flex-col px-3 sm:px-6 pt-12 sm:pt-3 text-white bg-slate-950 ${
        !allDefeated ? 'sm:h-full sm:overflow-hidden pb-20 sm:pb-0' : 'pb-24'
      }`}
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
        @keyframes kdc-boss-resolution-in {
          0% { opacity: 0; transform: translate3d(0, -10px, 0) scale(0.97); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes kdc-boss-monster-intro-in {
          0% { opacity: 0; transform: translate3d(0, 12px, 0) scale(0.97); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes kdc-boss-monster-text-in {
          0% { opacity: 0; transform: translate3d(0, 6px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes kdc-boss-monster-spawn {
          0% { opacity: 0; transform: translate3d(14px, 0, 0) scale(0.92); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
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
        .kdc-animate-resolution-in {
          animation: kdc-boss-resolution-in 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .kdc-animate-monster-intro {
          animation: kdc-boss-monster-intro-in 680ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .kdc-animate-monster-taunt {
          animation: kdc-boss-monster-text-in 680ms cubic-bezier(0.22, 1, 0.36, 1) 140ms both;
        }
        .kdc-animate-monster-spawn {
          animation: kdc-boss-monster-spawn 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .kdc-animate-resolution-in,
          .kdc-animate-monster-intro,
          .kdc-animate-monster-taunt,
          .kdc-animate-monster-spawn {
            animation: none !important;
          }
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

      {/* Arena Layout when battling OR Frameless Victory View when all 5 defeated */}
      {!allDefeated ? (
        <div className="relative z-10 flex-1 w-full flex flex-col gap-3 sm:block min-h-0 pt-2 sm:pt-0">
          {/* Top Sky Zone: Emerald Resolution Banner OR Amber Wrong-Skill Alert */}
          <div
            data-stage4-sky-info="true"
            className="mt-2.5 sm:mt-4 w-full max-w-3xl mx-auto px-2 sm:px-4 z-20"
          >
            {wrongMessage ? (
              <div
                data-stage4-wrong-feedback="true"
                role="status"
                aria-live="polite"
                className="mx-auto max-w-2xl w-full rounded-2xl border-2 border-amber-400/80 bg-amber-950/90 px-4 py-2.5 sm:px-5 sm:py-3 text-center text-sm sm:text-[19px] lg:text-[21px] font-bold text-amber-100 backdrop-blur-md shadow-[0_10px_24px_rgba(245,158,11,0.22)]"
              >
                {wrongMessage}
              </div>
            ) : lastVictoryQuote ? (
              <div
                key={lastVictoryQuote.quoteKey}
                data-stage4-resolution-banner="true"
                role="status"
                aria-live="polite"
                className="kdc-animate-resolution-in mx-auto max-w-3xl w-full rounded-2xl border-2 border-emerald-400/80 bg-gradient-to-br from-emerald-950/92 via-teal-950/90 to-slate-950/92 px-4 py-2.5 sm:px-6 sm:py-3 shadow-[0_10px_28px_rgba(16,185,129,0.28)] backdrop-blur-md"
              >
                <div className="flex items-center justify-center gap-2 text-xs sm:text-[16px] lg:text-[17px] font-extrabold uppercase tracking-wide text-emerald-300">
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300 shrink-0" />
                  <span className="truncate">
                    Hóa giải{' '}
                    {lastVictoryQuote.monsterName
                      .replace(/^Quái\s+Vật\s+/i, '')
                      .toLocaleLowerCase('vi-VN')}{' '}
                    bằng {lastVictoryQuote.skillName.toLocaleLowerCase('vi-VN')}
                  </span>
                </div>
                <p className="mt-1 text-sm sm:text-[19px] lg:text-[21px] font-medium text-emerald-50 leading-snug text-center whitespace-pre-line">
                  “{lastVictoryQuote.quote}”
                </p>
              </div>
            ) : null}
          </div>

          {/* Duel Stage Row anchored directly on top of the cyan laser floor */}
          <div
            data-stage4-duel-row="true"
            className="relative sm:absolute sm:inset-x-0 sm:bottom-[max(118px,calc(23.5%-34px))] z-10 w-full max-w-5xl mx-auto px-1 sm:px-6 grid grid-cols-[88px_1fr_98px] sm:grid-cols-[175px_1fr_195px] items-end gap-2 sm:gap-6 min-h-[120px] sm:min-h-[210px] pointer-events-none"
          >
            {/* Monster Intro Speech Bubble anchored right above Monster's head (Crimson/Rose challenger theme) */}
            <div
              data-stage4-monster-intro="true"
              className={`col-span-3 mb-2 sm:mb-0 sm:col-span-1 sm:absolute sm:right-6 sm:bottom-[calc(100%+10px)] sm:w-[550px] lg:w-[600px] sm:max-w-[calc(100%-3rem)] z-20 transition-opacity duration-200 ${
                hideMonsterIntro ? 'opacity-0 invisible' : 'opacity-100 visible'
              }`}
            >
              <div
                key={hideMonsterIntro ? 'monster-intro-waiting' : `${displayMonster.id}-${introAnimEpoch}`}
                style={!hideMonsterIntro && defeatedCount === 0 ? { animationDelay: '220ms' } : undefined}
                className={`${
                  !hideMonsterIntro ? 'kdc-animate-monster-intro ' : ''
                }relative rounded-2xl border-2 border-rose-400/80 bg-gradient-to-br from-[#2B0B17]/94 via-[#1B0D24]/94 to-slate-950/95 px-3.5 py-2.5 sm:px-6 sm:py-3.5 text-center backdrop-blur-md shadow-[0_10px_28px_rgba(244,63,94,0.28)]`}
              >
                <div className="text-base sm:text-[20px] lg:text-[21px] font-extrabold uppercase tracking-wider text-rose-300">
                  {displayMonster.name}
                </div>
                <p
                  style={!hideMonsterIntro && defeatedCount === 0 ? { animationDelay: '360ms' } : undefined}
                  className={`${
                    !hideMonsterIntro ? 'kdc-animate-monster-taunt ' : ''
                  }mt-1 text-[13.5px] sm:text-[19px] lg:text-[21px] italic font-medium text-rose-50 leading-relaxed whitespace-pre-line break-words`}
                >
                  {displayMonster.taunt}
                </p>
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute -bottom-2 right-[89px] w-4 h-4 rotate-45 bg-slate-950 border-r-2 border-b-2 border-rose-400/80"
                />
              </div>
            </div>

            {/* KDC TEACHER HERO */}
            <div className="relative flex flex-col items-center">
              <div
                className={`relative w-20 h-24 sm:w-40 sm:h-44 2xl:w-44 2xl:h-52 flex items-end justify-center ${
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
                  className="relative z-10 w-full h-full object-contain object-bottom select-none pointer-events-none drop-shadow-[0_12px_16px_rgba(0,0,0,0.55)]"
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

            {/* CENTER ARENA BEAM LANE (free of text overlap) */}
            <div className="relative self-stretch flex items-center justify-center pb-8 min-w-0 px-1">
              {beamState && (
                <div
                  key={beamState.key}
                  className="w-full flex flex-col items-center pointer-events-none z-20"
                >
                  <span className="mb-1.5 px-3 py-0.5 rounded-full bg-slate-950/90 border border-[#FCD1A6]/75 text-xs sm:text-sm font-extrabold text-[#FCD1A6] shadow-md whitespace-nowrap">
                    {beamState.label}
                  </span>
                  <div
                    className="h-3.5 sm:h-4 w-full rounded-full kdc-animate-beam shadow-[0_0_26px_rgba(244,112,47,0.95)]"
                    style={{
                      background: `linear-gradient(90deg, ${beamState.fromColor}, #FFFFFF, ${beamState.toColor})`,
                    }}
                  />
                </div>
              )}
            </div>

            {/* ACTIVE MONSTER */}
            <div
              className={`relative flex flex-col items-center transition-opacity duration-200 ${
                isWaitingNextMonster ? 'opacity-0' : 'opacity-100'
              }`}
            >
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
                key={isWaitingNextMonster ? 'monster-waiting' : `monster-${displayMonster.id}-${introAnimEpoch}`}
                className={`${!isWaitingNextMonster ? 'kdc-animate-monster-spawn ' : ''}flex flex-col items-center`}
              >
                <div
                  className={`relative w-20 h-20 sm:w-40 sm:h-40 2xl:w-44 2xl:h-48 flex items-end justify-center ${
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
                    className={`w-full h-full object-contain object-bottom select-none pointer-events-none ${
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
              </div>
              <span
                key={isWaitingNextMonster ? 'monster-name-waiting' : `monster-name-${displayMonster.id}-${introAnimEpoch}`}
                data-stage4-monster-name="true"
                style={!isWaitingNextMonster && defeatedCount === 0 ? { animationDelay: '220ms' } : undefined}
                className={`${
                  !isWaitingNextMonster ? 'kdc-animate-monster-intro ' : ''
                }mt-1.5 px-2.5 py-0.5 sm:px-3.5 sm:py-1 rounded-full bg-slate-950/85 border border-amber-300/60 text-[10px] sm:text-xs font-extrabold text-[#FCD1A6] shadow-md text-center max-w-[122px] sm:max-w-none leading-tight sm:whitespace-nowrap`}
              >
                {displayMonster.name}
              </span>
            </div>
          </div>

          {/* 5 SKILLS DOCKED BELOW CYAN LASER FLOOR (above bottom nav) */}
          <div
            data-stage4-skill-dock="true"
            className="sm:absolute sm:inset-x-0 sm:bottom-[48px] xl:bottom-[56px] z-20 w-full px-1 sm:px-6"
          >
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
                    className={`group flex flex-row items-center justify-center gap-2 sm:gap-2.5 rounded-2xl px-3 py-2.5 xl:py-3 text-center border backdrop-blur-md transition-all cursor-pointer ${isLastOddMobile} ${
                      isWrong
                        ? 'kdc-animate-shake bg-rose-950/80 border-rose-400 ring-2 ring-rose-400/70 text-rose-100 shadow-lg'
                        : isDefeated
                          ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-100/90 hover:bg-emerald-900/65'
                          : 'bg-slate-950/80 border-white/25 hover:border-[#F9AA71] hover:bg-slate-900/95 text-white active:scale-[0.97] shadow-md'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br ${meta.accentBg} text-white shadow-sm shrink-0`}
                    >
                      <SkillIcon
                        skillId={monster.counterSkillId}
                        className="w-4 h-4 sm:w-4.5 sm:h-4.5"
                      />
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold leading-tight text-center whitespace-nowrap">
                      {monster.skillName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 my-auto w-full max-w-5xl mx-auto flex flex-col gap-3 sm:gap-5 pt-2 sm:pt-4">
          {/* FRAMELESS VICTORY CELEBRATION VIEW */}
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
                      ? 'Thầy giáo Nâng cao KDC Education'
                      : 'Cô giáo Nâng cao KDC Education'
                  }
                  decoding="async"
                  draggable={false}
                  className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_10px_14px_rgba(0,0,0,0.5)]"
                />
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-gradient-to-r from-[#F4702F] via-[#F9AA71] to-amber-400 text-slate-950 text-[11px] sm:text-sm font-extrabold tracking-wide shadow-[0_0_24px_rgba(244,112,47,0.65)]">
              <Award className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span>THĂNG CẤP: GIÁO VIÊN NÂNG CAO KDC EDUCATION</span>
            </div>

            <h3 className="text-base sm:text-2xl font-extrabold text-white max-w-2xl leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              Vững vàng bản lĩnh - Bừng sáng chuyên môn
            </h3>

            <p
              data-stage4-victory-quote="true"
              className="text-xs sm:text-sm lg:text-base text-amber-100/95 max-w-2xl italic whitespace-pre-line bg-slate-950/70 border border-amber-300/30 rounded-2xl px-3.5 py-2 sm:px-5 sm:py-2.5 backdrop-blur-md"
            >
              “{lastVictoryQuote?.quote ?? PRESSURE_MONSTERS[PRESSURE_MONSTERS.length - 1].victoryQuote}”
            </p>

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
        </div>
      )}
    </section>
  );
}
