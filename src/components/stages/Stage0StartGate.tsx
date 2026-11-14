import type { Ref } from 'react';
import { Play, Sparkles, UserCheck } from 'lucide-react';
import type { GenderRole } from '../../types/newspaper';

export interface Stage0StartGateProps {
  gender: GenderRole;
  onSelectGender: (g: GenderRole) => void;
  progress: number;
  isLetsGoHit: boolean;
  isLetsGoBumping: boolean;
  letsGoRef?: Ref<HTMLDivElement>;
}

const STAGE0_INTRO_STYLES = `
@keyframes kdcStage0BgFade {
  from {
    opacity: 0;
    transform: scale(1.03);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
@keyframes kdcStage0FlyIn {
  from {
    opacity: 0;
    transform: translate3d(0, 22px, 0) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}
.kdc-stage0-bg {
  animation: kdcStage0BgFade 750ms cubic-bezier(0.22, 1, 0.36, 1) both;
  will-change: opacity, transform;
}
.kdc-stage0-fly {
  animation: kdcStage0FlyIn 560ms cubic-bezier(0.22, 1, 0.36, 1) both;
  will-change: opacity, transform;
}
@media (prefers-reduced-motion: reduce) {
  .kdc-stage0-bg,
  .kdc-stage0-fly {
    animation: none !important;
  }
}
`;

export function Stage0StartGate({
  gender,
  onSelectGender,
  progress,
  isLetsGoHit,
  isLetsGoBumping,
  letsGoRef,
}: Stage0StartGateProps) {
  const p = Math.max(0, Math.min(1, progress));

  return (
    <section
      aria-label="Chặng 0: Cổng Khởi Hành Sóng Cam"
      className="relative w-full h-full min-h-[100dvh] overflow-hidden flex flex-col justify-start sm:justify-center"
    >
      <style>{STAGE0_INTRO_STYLES}</style>

      {/* Full-Bleed Modern HCMC WorkArt Backdrop */}
      <div className="kdc-stage0-bg pointer-events-none absolute inset-0 overflow-hidden bg-sky-200">
        {/* Dải chân tường đá/đất lót mép dưới cùng phía sau thanh lộ trình */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[24px] sm:h-[30px] bg-gradient-to-b from-[#4B2E22] to-[#2D1A12] border-t border-[#3A2218]"
        />

        {/* Desktop & Tablet (sm+): smooth horizontal parallax wrapper lifted cleanly above bottom nav */}
        <div
          className="hidden sm:block absolute inset-x-0 top-0 bottom-[28px] w-[112%] max-w-none h-[calc(100%-28px)]"
          style={{
            transform: `translate3d(${-(p * 6).toFixed(2)}%, 0, 0)`,
          }}
        >
          <img
            src="/workart/bg/stage0-campus.webp"
            alt=""
            decoding="async"
            className="w-full h-full object-cover object-bottom"
          />
        </div>

        {/* Mobile (< 640px): smooth dynamic panning across HCMC landmarks lifted cleanly above bottom nav */}
        <img
          src="/workart/bg/stage0-campus.webp"
          alt=""
          decoding="async"
          className="sm:hidden absolute inset-x-0 top-0 bottom-[22px] w-full h-[calc(100%-22px)] object-cover"
          style={{
            objectPosition: `${(10 + p * 80).toFixed(1)}% bottom`,
          }}
        />

        {/* Subtle sky readability gradient at very top */}
        <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-sky-950/20 via-transparent to-transparent" />

        {/* Architectural right-edge blend into Stage 1 Training Hub entrance */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-14 bg-gradient-to-r from-transparent via-[#7C3A21]/18 to-[#5A2816]/45"
        />
      </div>

      {/* Floating WorkArt Title & Game Controls */}
      <div className="relative z-20 pt-16 sm:pt-14 pb-36 sm:pb-44 px-3 sm:px-6 max-w-4xl mx-auto w-full flex flex-col items-center gap-3.5 sm:gap-4">
        {/* 1.5x Top Ribbon Badge */}
        <div
          className="kdc-stage0-fly max-w-[94vw] inline-flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 px-4 sm:px-6 py-1.5 sm:py-2 rounded-full bg-white/95 border-2 border-slate-900 shadow-[0_4px_0_#1E293B] text-[15.5px] sm:text-[18px] font-black tracking-wide text-[#C2410C] uppercase text-center leading-snug"
          style={{ animationDelay: '100ms' }}
        >
          <img
            src="/kdc_logo_orange.webp"
            alt="Logo KDC Education"
            className="w-7 h-7 sm:w-[30px] sm:h-[30px] object-contain shrink-0"
          />
          <span>Báo Tường Số 20/11 · KDC Education</span>
        </div>

        {/* SINGLE WorkArt Hero Title Floating Directly on the Sky */}
        <div className="text-center select-none px-2">
          <h1
            className="kdc-stage0-fly text-xl sm:text-5xl font-black uppercase tracking-wide text-white leading-[1.15]"
            style={{
              animationDelay: '240ms',
              WebkitTextStroke: '2px #1E293B',
              paintOrder: 'stroke fill',
              textShadow: '0 4px 0 #1E293B, 0 8px 18px rgba(15,23,42,0.35)',
            }}
          >
            “LOAD” NGÀN BỠ NGỠ
          </h1>

          <div
            className="kdc-stage0-fly mt-2.5 sm:mt-3.5 inline-block"
            style={{ animationDelay: '380ms' }}
          >
            <div className="-rotate-1 px-5 sm:px-7 py-1.5 sm:py-2 rounded-2xl bg-[#F4702F] border-[3px] border-slate-900 shadow-[0_5px_0_#1E293B]">
              <span
                className="block text-base sm:text-3xl font-black uppercase tracking-wide text-[#FDE047] leading-[1.15]"
                style={{
                  WebkitTextStroke: '1.5px #1E293B',
                  paintOrder: 'stroke fill',
                  textShadow: '0 2px 0 #1E293B',
                }}
              >
                “CODE” VẠN YÊU THƯƠNG
              </span>
            </div>
          </div>

          <div
            className="kdc-stage0-fly mt-3 sm:mt-4 flex justify-center"
            style={{ animationDelay: '520ms' }}
          >
            <div className="inline-block max-w-[352px] sm:max-w-3xl px-4 sm:px-6 py-1.5 sm:py-2 rounded-2xl sm:rounded-full bg-[#FFFBEB]/96 border-2 border-slate-900 shadow-[0_4px_0_#1E293B]">
              <p className="text-[13px] sm:text-[17px] font-extrabold text-[#0F172A] tracking-normal leading-snug text-center">
                Nắng mưa rèn chí kiên cường - Trò cười, thầy vững, dặm đường nở hoa
              </p>
            </div>
          </div>
        </div>

        {/* Tactile Arcade Character Selector Pills */}
        <div
          className="kdc-stage0-fly flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
          style={{ animationDelay: '660ms' }}
          role="group"
          aria-label="Chọn nhân vật Thầy hoặc Cô giáo KDC"
        >
          <button
            type="button"
            onClick={() => onSelectGender('male')}
            aria-pressed={gender === 'male'}
            className={`inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-extrabold border-2 border-slate-900 transition-all cursor-pointer ${
              gender === 'male'
                ? 'bg-[#F4702F] text-white shadow-[0_4px_0_#1E293B] -translate-y-0.5'
                : 'bg-white/95 text-slate-800 hover:bg-orange-50 shadow-[0_3px_0_#1E293B]'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Thầy giáo KDC</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectGender('female')}
            aria-pressed={gender === 'female'}
            className={`inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-extrabold border-2 border-slate-900 transition-all cursor-pointer ${
              gender === 'female'
                ? 'bg-[#F4702F] text-white shadow-[0_4px_0_#1E293B] -translate-y-0.5'
                : 'bg-white/95 text-slate-800 hover:bg-orange-50 shadow-[0_3px_0_#1E293B]'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Cô giáo KDC</span>
          </button>
        </div>

        {/* Non-clickable In-World Arcade Target Block ("Let's go!") — triggered when character jumps into it */}
        <div
          className="kdc-stage0-fly pointer-events-none select-none"
          style={{ animationDelay: '800ms' }}
        >
          <div
            ref={letsGoRef}
            data-letsgo-target="true"
            data-hit={isLetsGoHit ? 'true' : 'false'}
            data-bumping={isLetsGoBumping ? 'true' : 'false'}
            aria-hidden="true"
            className={`relative pointer-events-none select-none inline-flex items-center gap-2.5 px-7 sm:px-8 py-2.5 sm:py-3 rounded-full text-white text-base sm:text-lg font-black tracking-wide border-[3px] border-slate-900 transition-all duration-200 ease-out ${
              isLetsGoBumping
                ? '-translate-y-3.5 scale-105 bg-gradient-to-r from-[#F59E0B] via-[#F4702F] to-[#EA580C] shadow-[0_8px_0_#1E293B,0_0_26px_rgba(253,224,71,0.9)] ring-4 ring-[#FDE047]/80'
                : isLetsGoHit
                  ? 'translate-y-0.5 bg-gradient-to-r from-[#F59E0B] via-[#F4702F] to-[#EA580C] shadow-[0_3px_0_#1E293B,0_0_16px_rgba(253,224,71,0.55)] ring-2 ring-[#FDE047]/65'
                  : 'bg-[#F4702F] shadow-[0_6px_0_#1E293B]'
            }`}
          >
            {isLetsGoBumping && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-full border-2 border-[#FDE047] animate-ping opacity-75"
              />
            )}
            <Sparkles className="w-5 h-5 text-[#FDE047]" />
            <span>{isLetsGoHit && !isLetsGoBumping ? "Let's go! ✨" : "Let's go!"}</span>
            {(!isLetsGoHit || isLetsGoBumping) && <Play className="w-4 h-4 fill-current" />}
          </div>
        </div>
      </div>
    </section>
  );
}
