import { useCallback, useEffect, useRef, useState } from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';
import type { StageId } from '../../types/newspaper';

export interface JourneyHudProps {
  /** Tiến độ hành trình: hỗ trợ thang 0..1 hoặc 0..100 */
  progress: number;
  currentStage: StageId;
  soundEnabled: boolean;
  bgmPlaying: boolean;
  onJumpToStage: (stage: StageId) => void;
  onToggleSound: () => void;
  onToggleBgm: () => void;
  onStepMove: (direction: 1 | -1) => void;
  onHoldMoveStart: (direction: 1 | -1) => void;
  onHoldMoveStop: () => void;
}

const STATIONS: { id: StageId; label: string }[] = [
  { id: 'stage-0-gate', label: 'Khởi hành' },
  { id: 'stage-1-kdc', label: 'Dấu ấn' },
  { id: 'stage-2-career', label: 'Chuyện nghề' },
  { id: 'stage-4-boss', label: 'Rèn luyện' },
  { id: 'stage-3-classroom', label: 'Kỷ niệm' },
  { id: 'stage-5-tribute', label: 'Tri ân' },
];

export function JourneyHud({
  progress,
  currentStage,
  soundEnabled,
  bgmPlaying,
  onJumpToStage,
  onToggleSound,
  onToggleBgm,
  onStepMove,
  onHoldMoveStart,
  onHoldMoveStop,
}: JourneyHudProps) {
  // Chuẩn hóa tiến độ cho cả thang 0..1 (chuẩn scroll) và 0..100 (phần trăm)
  const rawPct =
    progress > 1
      ? progress
      : progress === 1 && currentStage !== 'stage-5-tribute'
        ? 1
        : progress * 100;
  const pct = Math.max(0, Math.min(100, Math.round(rawPct)));
  const currentIdx = STATIONS.findIndex((s) => s.id === currentStage);

  const activeStationRef = useRef<HTMLButtonElement | null>(null);
  const prevStageRef = useRef<StageId>(currentStage);
  const [holdingDirection, setHoldingDirection] = useState<1 | -1 | null>(null);

  useEffect(() => {
    activeStationRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [currentStage]);

  const stopHold = useCallback(() => {
    setHoldingDirection(null);
    onHoldMoveStop();
  }, [onHoldMoveStop]);

  const startHold = useCallback(
    (direction: 1 | -1) => {
      setHoldingDirection(direction);
      onHoldMoveStart(direction);
    },
    [onHoldMoveStart]
  );

  // Đảm bảo thả giữ ngay cả khi nút di chuyển đổi/unmount giữa chặng hoặc con trỏ rời màn hình
  useEffect(() => {
    if (holdingDirection === null) return;

    const handleGlobalStop = () => {
      stopHold();
    };

    window.addEventListener('pointerup', handleGlobalStop);
    window.addEventListener('pointercancel', handleGlobalStop);
    window.addEventListener('blur', handleGlobalStop);
    return () => {
      window.removeEventListener('pointerup', handleGlobalStop);
      window.removeEventListener('pointercancel', handleGlobalStop);
      window.removeEventListener('blur', handleGlobalStop);
    };
  }, [holdingDirection, stopHold]);

  useEffect(() => {
    const prevStage = prevStageRef.current;
    prevStageRef.current = currentStage;
    if (
      prevStage !== currentStage &&
      currentStage === 'stage-4-boss' &&
      holdingDirection !== null
    ) {
      stopHold();
    }
  }, [currentStage, holdingDirection, stopHold]);

  const isBossStage = currentStage === 'stage-4-boss';
  const isAtStart = progress <= 0.0005;
  const isAtEnd = pct >= 100;

  useEffect(() => {
    if (
      (holdingDirection === 1 && isAtEnd) ||
      (holdingDirection === -1 && isAtStart)
    ) {
      stopHold();
    }
  }, [holdingDirection, isAtEnd, isAtStart, stopHold]);

  return (
    <>
      {/* Nút điều khiển nổi không khung ở góc trên bên phải */}
      <div className="fixed top-2.5 right-2.5 z-30 flex items-center gap-1.5 sm:top-3.5 sm:right-4 sm:gap-2">
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Tắt tiếng động' : 'Bật tiếng động'}
          aria-pressed={soundEnabled}
          title={soundEnabled ? 'Tiếng động: Đang bật' : 'Tiếng động: Đang tắt'}
          className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-slate-900 shadow-[0_3px_0_#1E293B] transition active:translate-y-0.5 active:shadow-[0_1px_0_#1E293B] sm:h-10 sm:w-10 ${
            soundEnabled
              ? 'bg-white/95 text-[#F4702F] hover:bg-orange-50'
              : 'bg-slate-100/95 text-slate-400 hover:text-slate-600'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4 sm:h-4.5 sm:w-4.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4 sm:h-4.5 sm:w-4.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          data-bgm-toggle="true"
          onClick={onToggleBgm}
          aria-label={bgmPlaying ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
          aria-pressed={bgmPlaying}
          title={bgmPlaying ? 'Nhạc nền: Đang phát' : 'Nhạc nền: Đang tắt'}
          className={`relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-slate-900 shadow-[0_3px_0_#1E293B] transition active:translate-y-0.5 active:shadow-[0_1px_0_#1E293B] sm:h-10 sm:w-10 ${
            bgmPlaying
              ? 'bg-[#FFF5EB] text-[#F4702F] hover:bg-orange-100'
              : 'bg-slate-100/95 text-slate-400 hover:text-slate-600'
          }`}
        >
          <Music className="h-4 w-4 sm:h-4.5 sm:w-4.5" aria-hidden="true" />
          {!bgmPlaying && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-5 w-0.5 rotate-45 rounded-full bg-slate-500"
            />
          )}
        </button>
      </div>

      {/* Nút điều khiển "◀ Đi lại" ở góc dưới bên trái */}
      <div
        className={`fixed left-2.5 z-30 select-none ${
          isBossStage
            ? 'bottom-10 sm:left-4'
            : 'bottom-11 sm:left-5 sm:bottom-12'
        }`}
        onContextMenu={(e) => e.preventDefault()}
      >
        <button
          type="button"
          data-hud-step-back="true"
          disabled={isAtStart}
          aria-label="Đi lại trước"
          title={
            isAtStart
              ? 'Đang ở đầu hành trình'
              : 'Đi lại trước (nhấn hoặc giữ để lùi liên tục)'
          }
          onClick={() => onStepMove(-1)}
          onPointerDown={() => startHold(-1)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          className={`relative inline-flex touch-none items-center justify-center border-2 border-slate-900 bg-[#F4702F] text-white transition ${
            isBossStage
              ? 'h-7 rounded-full px-2.5 text-[11px] font-black shadow-[0_2px_0_#1E293B]'
              : 'h-10 rounded-xl px-3 text-xs font-extrabold shadow-[0_4px_0_#1E293B] sm:h-11 sm:px-4 sm:text-sm'
          } ${
            isAtStart
              ? 'cursor-default opacity-45'
              : 'cursor-pointer hover:bg-[#e15f20] active:translate-y-1 active:shadow-none'
          }`}
        >
          <span>◀ Đi lại</span>
        </button>
      </div>

      {/* Nút điều khiển "Đi qua ▶" ở góc dưới bên phải */}
      <div
        className={`fixed right-2.5 z-30 select-none ${
          isBossStage
            ? 'bottom-10 sm:right-4'
            : 'bottom-11 sm:right-5 sm:bottom-12'
        }`}
        onContextMenu={(e) => e.preventDefault()}
      >
        {!isBossStage && pct < 4 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 animate-pulse rounded-2xl border-2 border-[#F4702F]"
          />
        )}
        <button
          type="button"
          data-hud-step-forward="true"
          disabled={isAtEnd}
          aria-label="Đi qua tiếp"
          title={
            isAtEnd
              ? 'Đã hoàn thành hành trình'
              : 'Đi qua tiếp (nhấn hoặc giữ để đi liên tục)'
          }
          onClick={() => onStepMove(1)}
          onPointerDown={() => startHold(1)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          className={`relative inline-flex touch-none items-center justify-center border-2 border-slate-900 bg-[#F4702F] text-white transition ${
            isBossStage
              ? 'h-7 rounded-full px-2.5 text-[11px] font-black shadow-[0_2px_0_#1E293B]'
              : 'h-10 rounded-xl px-3 text-xs font-extrabold shadow-[0_4px_0_#1E293B] sm:h-11 sm:px-4 sm:text-sm'
          } ${
            isAtEnd
              ? 'cursor-default opacity-45'
              : 'cursor-pointer hover:bg-[#e15f20] active:translate-y-1 active:shadow-none'
          }`}
        >
          <span>Đi qua ▶</span>
        </button>
      </div>

      {/* Thanh lộ trình siêu gọn một dòng sát mép dưới */}
      <nav
        aria-label="Lộ trình Chuyến Đò Số"
        className="fixed bottom-1.5 left-1/2 z-30 flex max-w-[96vw] -translate-x-1/2 items-center gap-1.5 rounded-full border-2 border-slate-900 bg-white/95 px-2 py-1 shadow-[0_2px_0_#1E293B] backdrop-blur-sm"
      >
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {STATIONS.map((station, idx) => {
            const isCurrent = station.id === currentStage;
            const isPassed = currentIdx > -1 && idx < currentIdx;

            return (
              <button
                key={station.id}
                ref={isCurrent ? activeStationRef : undefined}
                type="button"
                onClick={() => onJumpToStage(station.id)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold transition sm:px-2.5 sm:text-[11px] ${
                  isCurrent
                    ? 'bg-[#F4702F] text-white'
                    : isPassed
                      ? 'bg-orange-100 text-[#C94D12] hover:bg-orange-200'
                      : 'bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-slate-900'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    isCurrent ? 'bg-white' : isPassed ? 'bg-[#F4702F]' : 'bg-slate-400'
                  }`}
                />
                <span>{station.label}</span>
              </button>
            );
          })}
        </div>

        <div
          className="flex shrink-0 items-center gap-1 border-l border-slate-200 pl-1.5"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Tiến độ hành trình"
        >
          <span className="hidden h-1.5 w-10 overflow-hidden rounded-full bg-orange-100 sm:inline-block">
            <span
              className="block h-full rounded-full bg-[#F4702F] transition-[width] duration-300 ease-out"
              style={{ width: `${pct}%` }}
            />
          </span>
          <span className="min-w-[2rem] text-right text-[10px] font-black tabular-nums text-[#F4702F] sm:text-[11px]">
            {pct}%
          </span>
        </div>
      </nav>
    </>
  );
}
