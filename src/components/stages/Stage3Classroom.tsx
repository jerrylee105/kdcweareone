import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FastForward,
  Images,
  Play,
  QrCode,
  Sparkles,
} from 'lucide-react';
import type { GenderRole, MediaItem } from '../../types/newspaper';
import { soundEngine } from '../../utils/soundEngine';

export interface Stage3ClassroomProps {
  progress: number;
  gender: GenderRole;
  isActiveStage: boolean;
  soundEnabled: boolean;
  classroomMedia: MediaItem[];
  onOpenMedia: (mediaId: string) => void;
  onInlineVideoPlayingChange?: (playing: boolean) => void;
  onAdvanceNextStage: () => void;
}

interface StudentSlotSpec {
  index: 1 | 2 | 3 | 4 | 5 | 6;
  spriteId: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  row: 'front' | 'back';
  smLeftPct: number;
  mdLeftPct: number;
}

const STUDENT_SLOTS: StudentSlotSpec[] = [
  { index: 1, spriteId: 1, name: 'Học sinh 1', row: 'front', smLeftPct: 37, mdLeftPct: 35 },
  { index: 2, spriteId: 2, name: 'Học sinh 2', row: 'back', smLeftPct: 46, mdLeftPct: 46 },
  { index: 3, spriteId: 4, name: 'Học sinh 3', row: 'front', smLeftPct: 57, mdLeftPct: 57 },
  { index: 4, spriteId: 3, name: 'Học sinh 4', row: 'back', smLeftPct: 66, mdLeftPct: 68 },
  { index: 5, spriteId: 5, name: 'Học sinh 5', row: 'front', smLeftPct: 77, mdLeftPct: 79 },
  { index: 6, spriteId: 6, name: 'Học sinh 6', row: 'back', smLeftPct: 85, mdLeftPct: 89 },
];

const STAGE3_ANIMATIONS = `
@keyframes kdcStage3Pop {
  0% { opacity: 0; transform: translate3d(0, 8px, 0) scale(0.92); }
  75% { opacity: 1; transform: translate3d(0, -2px, 0) scale(1.03); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes kdcStage3Cheer {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(0, -6px, 0); }
}
@keyframes kdcStage3QrPulse {
  0%, 100% { opacity: 0.45; transform: scale(0.95); }
  50% { opacity: 0.95; transform: scale(1.12); }
}
.kdc-stage3-pop {
  animation: kdcStage3Pop 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.kdc-stage3-cheer {
  animation: kdcStage3Cheer 520ms ease-in-out infinite;
}
.kdc-stage3-qr-pulse {
  animation: kdcStage3QrPulse 1.3s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  .kdc-stage3-pop,
  .kdc-stage3-cheer,
  .kdc-stage3-qr-pulse {
    animation: none !important;
  }
}
`;

function formatDuration(sec?: number): string {
  if (!sec || sec <= 0) return 'Video';
  const total = Math.round(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

const OBJECT_POSITION_CLASS: Record<'top' | 'center' | 'bottom', string> = {
  top: 'object-top',
  center: 'object-center',
  bottom: 'object-bottom',
};

function getMediaObjectPositionClass(pos?: MediaItem['objectPosition']): string {
  return pos ? OBJECT_POSITION_CLASS[pos] : 'object-center';
}

export function Stage3Classroom({
  progress,
  gender,
  isActiveStage,
  soundEnabled,
  classroomMedia,
  onOpenMedia,
  onInlineVideoPlayingChange,
  onAdvanceNextStage,
}: Stage3ClassroomProps) {
  const u = Math.max(0, Math.min(1, progress));
  const [galleryClosedByUser, setGalleryClosedByUser] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const callTitleCap = gender === 'male' ? 'Thầy' : 'Cô';
  const callTitleLow = gender === 'male' ? 'thầy' : 'cô';

  const questionMap: Record<1 | 2 | 3 | 4, string> = {
    1: `“${callTitleCap} ơi, môn này là học cái gì vại?”`,
    2: `“Học cái này để làm gì vậy ${callTitleLow}?”`,
    3: `“Môn này có lấy điểm không ${callTitleLow}?”`,
    4: `“Khi nào chơi máy tính bảng dị ${callTitleLow}?”`,
  };

  const activeAskingStudent: 1 | 2 | 3 | 4 | null =
    u >= 0.14 && u < 0.28
      ? 1
      : u >= 0.28 && u < 0.42
        ? 2
        : u >= 0.42 && u < 0.56
          ? 3
          : u >= 0.56 && u < 0.7
            ? 4
            : null;

  const isUnisonPhase = isActiveStage && (galleryClosedByUser || u >= 0.92);
  const showGalleryPanel = isActiveStage && !isUnisonPhase && u >= 0.76;
  const isQrGlowPhase = !isUnisonPhase && u >= 0.68;
  const isTeacherPromptPhase = isQrGlowPhase && !showGalleryPanel;

  const activeVoiceCue: string | null = !isActiveStage
    ? null
    : isUnisonPhase
      ? 'unison'
      : isTeacherPromptPhase
        ? `teacher:${gender}`
        : activeAskingStudent !== null
          ? `student:${gender}:${activeAskingStudent}`
          : null;

  const lastVoiceCueRef = useRef<string | null>(null);

  useEffect(() => {
    soundEngine.preloadClassroomVoices(gender);
  }, [gender]);

  useEffect(() => {
    if (!isActiveStage || !soundEnabled) {
      lastVoiceCueRef.current = null;
      soundEngine.stopClassroomVoice();
      return;
    }

    if (activeVoiceCue === lastVoiceCueRef.current) return;
    lastVoiceCueRef.current = activeVoiceCue;

    if (activeVoiceCue === null) {
      if (u < 0.12) {
        soundEngine.stopClassroomVoice();
      }
      return;
    }

    if (activeVoiceCue === 'unison') {
      soundEngine.playClassroomUnison();
      return;
    }

    if (activeVoiceCue.startsWith('teacher:')) {
      soundEngine.playClassroomVoice(`/media/voices/stage3-teacher-${gender}.mp3`);
      return;
    }

    if (activeAskingStudent !== null) {
      soundEngine.playClassroomVoice(
        `/media/voices/stage3-${gender}-student-${activeAskingStudent}.mp3`
      );
    }
  }, [activeVoiceCue, activeAskingStudent, gender, isActiveStage, soundEnabled, u]);

  useEffect(() => {
    return () => {
      soundEngine.stopClassroomVoice();
    };
  }, []);

  // Reset trạng thái slide & đóng gallery nếu người dùng tua lùi hoặc rời chặng
  useEffect(() => {
    if (!isActiveStage || u < 0.68) {
      setGalleryClosedByUser(false);
      setSlideIndex(0);
    }
  }, [isActiveStage, u]);

  // Đảm bảo nhạc nền không bị hạ âm lượng kẹt khi đổi slide hoặc đóng gallery
  useEffect(() => {
    onInlineVideoPlayingChange?.(false);
    return () => {
      onInlineVideoPlayingChange?.(false);
    };
  }, [slideIndex, showGalleryPanel, onInlineVideoPlayingChange]);

  // Chuyển cảnh tự động sau 2.8s khi lớp đồng thanh "Năm sau học tiếp nha Thầy/Cô!"
  useEffect(() => {
    if (!isUnisonPhase || !isActiveStage) return;
    const timer = window.setTimeout(() => {
      onAdvanceNextStage();
    }, 2800);
    return () => {
      window.clearTimeout(timer);
    };
  }, [isUnisonPhase, isActiveStage, onAdvanceNextStage]);

  const maxIndex = Math.max(0, classroomMedia.length - 1);
  const safeIndex = Math.max(0, Math.min(maxIndex, slideIndex));
  const prevItem = safeIndex > 0 ? classroomMedia[safeIndex - 1] : null;
  const currentItem = classroomMedia[safeIndex] ?? null;
  const nextItem = safeIndex < maxIndex ? classroomMedia[safeIndex + 1] : null;
  const isLastSlide = classroomMedia.length === 0 || safeIndex >= maxIndex;

  const handleCloseGallery = () => {
    onInlineVideoPlayingChange?.(false);
    if (soundEnabled) {
      soundEngine.playGateTransform();
    }
    setGalleryClosedByUser(true);
  };

  const handlePrevSlide = () => {
    if (safeIndex <= 0) return;
    if (soundEnabled) soundEngine.playPopupOpen();
    setSlideIndex(safeIndex - 1);
  };

  const handleNextSlide = () => {
    if (isLastSlide) {
      handleCloseGallery();
      return;
    }
    if (soundEnabled) soundEngine.playPopupOpen();
    setSlideIndex(safeIndex + 1);
  };

  return (
    <section
      aria-label="Chặng 5: Kỷ niệm Lớp học KDC Education"
      className="relative w-full h-full min-h-[100dvh] overflow-hidden select-none"
    >
      <style>{STAGE3_ANIMATIONS}</style>

      {/* Lớp nền phòng học Cutaway tỉ lệ người thật + dải đáy đồng bộ thanh HUD */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-amber-100">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[24px] sm:h-[30px] bg-gradient-to-b from-[#4B2E22] to-[#2D1A12] border-t border-[#3A2218]"
        />
        <div className="absolute inset-x-0 top-0 bottom-[22px] sm:bottom-[28px] overflow-hidden">
          <img
            src="/workart/bg/stage3-classroom.webp"
            alt="Phòng học Kỷ niệm KDC Education"
            decoding="async"
            className="w-full h-full object-cover object-bottom"
          />
        </div>
      </div>

      {/* Bảng Tiêu đề đầu trang: Kỷ niệm / Từ phút khó đỡ, Thành mùa khó quên */}
      <div className="relative z-20 pt-12 sm:pt-3 px-3 flex flex-col items-center pointer-events-none">
        <div
          data-stage3-signboard="true"
          className="inline-flex items-center gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-amber-300/85 shadow-[0_4px_0_#0F172A] text-white max-w-[344px] sm:max-w-lg"
        >
          <img
            src="/kdc_logo_orange.webp"
            alt="KDC"
            className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded-full bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#FCD1A6] leading-none">
              Kỷ niệm
            </h2>
            <p className="mt-0.5 text-[11px] sm:text-sm font-extrabold leading-snug text-white">
              Từ phút khó đỡ, Thành mùa khó quên
            </p>
          </div>
        </div>
      </div>

      {/* Gallery hình ảnh và video dạng Hero Slide x1.5 cân vị trí hướng lên vùng trần lớp học */}
      {showGalleryPanel && currentItem && (
        <div className="pointer-events-none absolute inset-x-0 top-[112px] sm:top-[clamp(148px,calc(47dvh-229px),285px)] z-30 flex flex-col items-center px-2 sm:px-6">
          <div
            data-stage3-gallery-panel="true"
            className="pointer-events-auto flex flex-col items-center w-full max-w-[1320px]"
          >
            {/* Thanh điều khiển phía trên: bộ đếm slide + nút kết thúc nhanh */}
            <div className="kdc-stage3-pop mb-1.5 sm:mb-2.5 lg:mb-3 flex items-center justify-between gap-2 w-full max-w-2xl lg:max-w-3xl rounded-full border-2 border-slate-900 bg-[#FFFDF8]/95 backdrop-blur-md px-2.5 py-1 sm:px-4 sm:py-1.5 lg:px-5 shadow-[0_4px_0_#1E293B]">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="inline-flex h-6 w-6 sm:h-7 sm:w-7 lg:h-8 lg:w-8 shrink-0 items-center justify-center rounded-full bg-[#F4702F] text-white border border-slate-900 shadow-xs">
                  <Images className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                </span>
                <p className="text-[11px] sm:text-xs lg:text-sm font-black text-slate-900 whitespace-nowrap">
                  <span className="hidden sm:inline">Khoảnh khắc lớp học • </span>
                  <span className="tabular-nums">
                    {safeIndex + 1} / {classroomMedia.length}
                  </span>
                </p>
              </div>

              <button
                type="button"
                data-stage3-quick-finish="true"
                data-stage3-close-gallery="true"
                onClick={handleCloseGallery}
                aria-label="Kết thúc nhanh"
                className="inline-flex items-center gap-1 rounded-full border-2 border-slate-900 bg-[#F4702F] hover:bg-[#EA580C] px-2.5 sm:px-3.5 lg:px-4 py-0.5 sm:py-1 text-[11px] sm:text-xs lg:text-sm font-black text-white whitespace-nowrap shadow-[0_2px_0_#1E293B] active:translate-y-0.5 cursor-pointer transition-all"
              >
                <span>Kết thúc nhanh</span>
                <FastForward className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              </button>
            </div>

            {/* Hàng Hero Slide: Nút trái + Hình bên trái + Hình trung tâm + Hình bên phải + Nút phải */}
            <div className="kdc-stage3-pop flex items-center justify-center gap-1.5 sm:gap-2 lg:gap-2.5 xl:gap-4 2xl:gap-5 w-full">
            <button
              type="button"
              data-stage3-slide-prev="true"
              onClick={handlePrevSlide}
              disabled={safeIndex === 0}
              aria-label="Ảnh trước"
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 lg:h-12 lg:w-12 2xl:h-[52px] 2xl:w-[52px] shrink-0 items-center justify-center rounded-full border-2 border-slate-900 bg-white text-slate-900 shadow-[0_3px_0_#1E293B] transition hover:bg-orange-50 active:translate-y-0.5 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:active:translate-y-0"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" aria-hidden="true" />
            </button>

            {/* Hình xem trước bên trái */}
            <div
              data-stage3-slide-side="left"
              className="w-[72px] h-[96px] sm:w-[96px] sm:h-[76px] md:w-[104px] md:h-[80px] lg:w-[144px] lg:h-[110px] xl:w-[236px] xl:h-[178px] 2xl:w-[270px] 2xl:h-[204px] shrink-0"
            >
              {prevItem ? (
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label={`Xem slide trước: ${prevItem.caption}`}
                  className="group relative w-full h-full overflow-hidden rounded-xl border-2 border-slate-900/80 bg-slate-900 opacity-65 hover:opacity-95 scale-95 transition-all shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F4702F]"
                >
                  <img
                    src={prevItem.thumb}
                    alt={prevItem.caption}
                    decoding="async"
                    className={`w-full h-full object-cover ${getMediaObjectPositionClass(prevItem.objectPosition)}`}
                  />
                  {prevItem.type === 'video' && (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center bg-slate-950/30"
                      >
                        <span className="w-6 h-6 rounded-full bg-[#F4702F] border border-white flex items-center justify-center text-white shadow">
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        </span>
                      </span>
                      <span className="hidden sm:inline-block absolute bottom-1 right-1 rounded bg-slate-950/85 px-1 py-0.2 text-[9px] font-bold tabular-nums text-white">
                        {formatDuration(prevItem.durationSec)}
                      </span>
                    </>
                  )}
                </button>
              ) : (
                <div aria-hidden="true" className="w-full h-full opacity-0 pointer-events-none" />
              )}
            </div>

            {/* Hình / Video trung tâm */}
            <div
              data-stage3-slide-center="true"
              data-slide-index={safeIndex}
              className="relative w-[220px] h-[156px] sm:w-[340px] sm:h-[214px] md:w-[416px] md:h-[262px] lg:w-[552px] lg:h-[340px] max-h-[38dvh] shrink-0 overflow-hidden rounded-2xl border-[3px] border-slate-900 bg-slate-950 shadow-[0_10px_24px_rgba(15,23,42,0.42)]"
            >
              {currentItem.type === 'video' ? (
                <video
                  key={currentItem.id}
                  src={currentItem.src}
                  poster={currentItem.thumb}
                  controls
                  playsInline
                  preload="metadata"
                  onPlay={() => {
                    soundEngine.stopClassroomVoice();
                    onInlineVideoPlayingChange?.(true);
                  }}
                  onPause={() => onInlineVideoPlayingChange?.(false)}
                  onEnded={() => onInlineVideoPlayingChange?.(false)}
                  className="w-full h-full object-contain bg-slate-950"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenMedia(currentItem.id)}
                  aria-label={`Phóng to: ${currentItem.caption}`}
                  className="group relative w-full h-full block cursor-zoom-in focus:outline-none overflow-hidden"
                >
                  {currentItem.height > currentItem.width && (
                    <img
                      aria-hidden="true"
                      src={currentItem.thumb}
                      alt=""
                      decoding="async"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45"
                    />
                  )}
                  <img
                    key={currentItem.id}
                    src={currentItem.src}
                    alt={currentItem.caption}
                    decoding="async"
                    className={`relative z-10 w-full h-full ${
                      currentItem.height > currentItem.width
                        ? 'object-contain'
                        : `object-cover ${getMediaObjectPositionClass(currentItem.objectPosition)}`
                    } group-hover:scale-[1.02] transition-transform duration-200`}
                  />
                </button>
              )}
            </div>

            {/* Hình xem trước bên phải */}
            <div
              data-stage3-slide-side="right"
              className="w-[72px] h-[96px] sm:w-[96px] sm:h-[76px] md:w-[104px] md:h-[80px] lg:w-[144px] lg:h-[110px] xl:w-[236px] xl:h-[178px] 2xl:w-[270px] 2xl:h-[204px] shrink-0"
            >
              {nextItem ? (
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label={`Xem slide kế tiếp: ${nextItem.caption}`}
                  className="group relative w-full h-full overflow-hidden rounded-xl border-2 border-slate-900/80 bg-slate-900 opacity-65 hover:opacity-95 scale-95 transition-all shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F4702F]"
                >
                  <img
                    src={nextItem.thumb}
                    alt={nextItem.caption}
                    decoding="async"
                    className={`w-full h-full object-cover ${getMediaObjectPositionClass(nextItem.objectPosition)}`}
                  />
                  {nextItem.type === 'video' && (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center bg-slate-950/30"
                      >
                        <span className="w-6 h-6 rounded-full bg-[#F4702F] border border-white flex items-center justify-center text-white shadow">
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        </span>
                      </span>
                      <span className="hidden sm:inline-block absolute bottom-1 right-1 rounded bg-slate-950/85 px-1 py-0.2 text-[9px] font-bold tabular-nums text-white">
                        {formatDuration(nextItem.durationSec)}
                      </span>
                    </>
                  )}
                </button>
              ) : (
                <div aria-hidden="true" className="w-full h-full opacity-0 pointer-events-none" />
              )}
            </div>

            <button
              type="button"
              data-stage3-slide-next="true"
              onClick={handleNextSlide}
              aria-label={isLastSlide ? 'Hoàn tất gallery' : 'Ảnh tiếp theo'}
              className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 lg:h-12 lg:w-12 2xl:h-[52px] 2xl:w-[52px] shrink-0 items-center justify-center rounded-full border-2 border-slate-900 shadow-[0_3px_0_#1E293B] transition active:translate-y-0.5 cursor-pointer ${
                isLastSlide
                  ? 'bg-[#F4702F] hover:bg-[#EA580C] text-white'
                  : 'bg-white hover:bg-orange-50 text-slate-900'
              }`}
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" aria-hidden="true" />
            </button>
            </div>
          </div>
        </div>
      )}

      {/* Không gian sân khấu lớp học: Nhóm 6 học sinh + Bubble chat hỏi đáp + Đồng thanh */}
      <div className="pointer-events-none absolute inset-0 z-[18]">
        {/* Bubble chat câu nói của Thầy/Cô giáo viên phía trên vị trí nhân vật bên trái */}
        {isTeacherPromptPhase && (
          <div
            data-stage3-teacher-bubble="true"
            className="kdc-stage3-pop absolute left-2 sm:left-[3.5%] bottom-[268px] sm:bottom-[322px] z-30 max-w-[210px] sm:max-w-[310px]"
          >
            <div className="relative rounded-2xl border-[2.5px] border-slate-900 bg-[#FFF7ED] px-3 py-2 sm:px-4 sm:py-2.5 shadow-[0_6px_0_#1E293B]">
              <div className="flex items-center gap-1.5 text-xs sm:text-base font-black leading-snug text-slate-900">
                <QrCode className="w-4 h-4 sm:w-5 sm:h-5 text-[#F4702F] shrink-0" aria-hidden="true" />
                <span>“Bây giờ các bạn mở máy ra quét mã”</span>
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-2 left-10 sm:left-20 h-3.5 w-3.5 rotate-45 border-r-[2.5px] border-b-[2.5px] border-slate-900 bg-[#FFF7ED]"
              />
            </div>
          </div>
        )}

        {/* Bubble chat đồng thanh lớn khi tất cả 6 học sinh cùng giơ tay sau lúc tắt Gallery */}
        {isUnisonPhase && (
          <div
            data-stage3-unison-bubble="true"
            className="kdc-stage3-pop absolute left-1/2 sm:left-[62%] -translate-x-1/2 bottom-[256px] sm:bottom-[358px] z-40 w-[88vw] max-w-[295px] sm:max-w-[470px]"
          >
            <div className="relative rounded-3xl border-[3px] border-emerald-900 bg-gradient-to-br from-emerald-50 via-amber-50 to-orange-50 px-4 py-3 sm:px-6 sm:py-4 shadow-[0_8px_0_#064E3B] text-center">
              <div className="inline-flex items-center justify-center gap-2 text-sm sm:text-xl md:text-2xl font-black text-emerald-950 leading-snug">
                <Sparkles className="w-4 h-4 sm:w-6 sm:h-6 text-[#F4702F] shrink-0" aria-hidden="true" />
                <span>“Năm sau học tiếp nha {callTitleCap}!”</span>
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-2.5 left-[64%] sm:left-1/2 -translate-x-1/2 h-4 w-4 rotate-45 border-r-[3px] border-b-[3px] border-emerald-900 bg-amber-50"
              />
            </div>
          </div>
        )}

        {/* Nhóm 6 học sinh ngồi ngay ngắn vào bàn (2 hàng so le chiều sâu, tỉ lệ cân đối với giáo viên) */}
        {STUDENT_SLOTS.map((student) => {
          const isAsking = activeAskingStudent === student.index;
          const isRaised = isAsking || isUnisonPhase;
          const spriteSrc = `/workart/props/stage3-student-${student.spriteId}-${
            isRaised ? 'raise' : 'sit'
          }.webp`;
          const activeQuestion =
            isAsking && student.index <= 4
              ? questionMap[student.index as 1 | 2 | 3 | 4]
              : null;

          return (
            <div
              key={student.index}
              data-stage3-student={student.index}
              data-student-pose={isRaised ? 'raise' : 'sit'}
              className={`absolute -translate-x-1/2 [left:var(--st-sm-left)] sm:[left:var(--st-md-left)] ${
                student.row === 'back'
                  ? 'z-[17] bottom-[114px] sm:bottom-[102px]'
                  : 'z-[19] bottom-[68px] sm:bottom-[56px]'
              }`}
              style={
                {
                  '--st-sm-left': `${student.smLeftPct}%`,
                  '--st-md-left': `${student.mdLeftPct}%`,
                } as React.CSSProperties
              }
            >
              <div className="relative flex flex-col items-center">
                {/* Bubble chat của từng học sinh 1..4 khi giơ tay hỏi */}
                {activeQuestion && (
                  <div
                    data-stage3-student-bubble={student.index}
                    className={`kdc-stage3-pop absolute bottom-[92%] sm:bottom-[93%] z-40 w-[182px] sm:w-[268px] ${
                      student.index === 1
                        ? 'left-0 -translate-x-[16%] sm:left-1/2 sm:-translate-x-1/2'
                        : student.index >= 4
                          ? 'right-0 translate-x-[10%] sm:right-auto sm:left-1/2 sm:-translate-x-1/2'
                          : 'left-1/2 -translate-x-1/2'
                    }`}
                  >
                    <div className="relative rounded-2xl border-[2.5px] border-slate-900 bg-white px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-[0_5px_0_#1E293B]">
                      <p className="text-[11px] sm:text-sm font-extrabold text-slate-900 leading-snug text-center">
                        {activeQuestion}
                      </p>
                      <span
                        aria-hidden="true"
                        className={`absolute -bottom-2 -translate-x-1/2 h-3 w-3 rotate-45 border-r-[2.5px] border-b-[2.5px] border-slate-900 bg-white ${
                          student.index >= 4 ? 'left-[76%] sm:left-1/2' : 'left-1/2'
                        }`}
                      />
                    </div>
                  </div>
                )}

                {/* Hiệu ứng máy tính bảng phát sáng quét mã nằm đúng vị trí chiếc tablet trên bàn */}
                {isQrGlowPhase && (
                  <div
                    aria-hidden="true"
                    className="kdc-stage3-qr-pulse absolute left-[32%] bottom-[25%] sm:bottom-[26%] z-20 flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-sky-400/40 ring-2 ring-cyan-300 text-white shadow-[0_0_8px_rgba(56,189,248,0.85)]"
                  >
                    <QrCode className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  </div>
                )}

                {/* Sprite học sinh ngồi bàn / giơ tay (tỉ lệ cân đối với giáo viên và lớp học) */}
                <div
                  className={`${isRaised ? 'kdc-stage3-cheer' : ''} ${
                    student.row === 'back'
                      ? 'w-[100px] h-[115px] sm:w-[210px] sm:h-[242px]'
                      : 'w-[110px] h-[126px] sm:w-[228px] sm:h-[262px]'
                  }`}
                >
                  <img
                    src={spriteSrc}
                    alt={student.name}
                    decoding="async"
                    draggable={false}
                    className="w-full h-full object-contain object-bottom drop-shadow-[0_4px_6px_rgba(15,23,42,0.28)]"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
