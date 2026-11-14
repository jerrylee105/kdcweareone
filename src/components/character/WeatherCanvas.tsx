import { useEffect, useRef } from 'react';
import type { WeatherMode } from '../../types/newspaper';

export interface WeatherCanvasProps {
  weatherMode: WeatherMode;
  paused: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

const SUNNY_COLORS = ['#FEF08A', '#FCD1A6', '#F9AA71', '#FFFBEB'];
const NIGHT_COLORS = ['#E0F2FE', '#38BDF8', '#FCD1A6', '#FFFFFF'];
const SKY_COLORS = ['#F4702F', '#F9AA71', '#FCD1A6', '#FDA4AF', '#FEF08A'];

function createParticles(
  mode: WeatherMode,
  width: number,
  height: number,
): Particle[] {
  const isCompact = width < 640;
  if (mode === 'rain') {
    const count = isCompact ? 42 : 76;
    return Array.from({ length: count }, () => ({
      x: Math.random() * (width + 140),
      y: Math.random() * height,
      vx: -3.2 - Math.random() * 1.4,
      vy: 13 + Math.random() * 6,
      size: 14 + Math.random() * 12,
      alpha: 0.28 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      color: '#BAE6FD',
    }));
  }
  if (mode === 'sunny') {
    const count = isCompact ? 20 : 34;
    return Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.85,
      vx: 0.25 + Math.random() * 0.35,
      vy: -0.25 - Math.random() * 0.3,
      size: 2.5 + Math.random() * 4.5,
      alpha: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      color: SUNNY_COLORS[Math.floor(Math.random() * SUNNY_COLORS.length)],
    }));
  }
  if (mode === 'night') {
    const count = isCompact ? 22 : 34;
    return Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.68,
      vx: (Math.random() - 0.5) * 0.12,
      vy: (Math.random() - 0.5) * 0.08,
      size: 1.4 + Math.random() * 2.2,
      alpha: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      color: NIGHT_COLORS[Math.floor(Math.random() * NIGHT_COLORS.length)],
    }));
  }
  if (mode === 'sky') {
    const count = isCompact ? 24 : 38;
    return Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -0.65 - Math.random() * 0.9,
      size: 3 + Math.random() * 4,
      alpha: 0.4 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      color: SKY_COLORS[Math.floor(Math.random() * SKY_COLORS.length)],
    }));
  }
  return [];
}

export function WeatherCanvas({ weatherMode, paused }: WeatherCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const shouldStop =
      paused ||
      document.hidden ||
      weatherMode === 'clear' ||
      weatherMode === 'battle';

    const clearCanvas = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    if (shouldStop) {
      clearCanvas();
      return;
    }

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const syncCanvasSize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncCanvasSize();
    let particles = createParticles(weatherMode, width, height);
    let rafId = 0;
    let frameCount = 0;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);
      frameCount += 1;

      if (weatherMode === 'rain') {
        ctx.lineCap = 'round';
        for (const p of particles) {
          if (animate) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.y > height) {
              p.y = -p.size;
              p.x = Math.random() * (width + 140);
            }
            if (p.x < -30) {
              p.x = width + 40;
            }
          }
          ctx.strokeStyle = `rgba(186, 230, 253, ${p.alpha})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.15, p.y + p.size);
          ctx.stroke();
        }
      } else if (weatherMode === 'sunny') {
        for (const p of particles) {
          if (animate) {
            p.x += p.vx + Math.sin(frameCount * 0.02 + p.phase) * 0.22;
            p.y += p.vy;
            if (p.y < -12) p.y = height * 0.85;
            if (p.x > width + 12) p.x = -12;
          }
          const twinkle =
            0.7 + 0.3 * Math.sin(frameCount * 0.04 + p.phase);
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (weatherMode === 'night') {
        // Delicate AI constellation lines
        ctx.lineWidth = 0.85;
        for (let i = 0; i < particles.length; i++) {
          const a = particles[i];
          if (animate) {
            a.x += a.vx;
            a.y += a.vy;
            if (a.x < 0) a.x = width;
            if (a.x > width) a.x = 0;
            if (a.y < 0) a.y = height * 0.68;
            if (a.y > height * 0.68) a.y = 0;
          }
          for (let j = i + 1; j < particles.length; j++) {
            const b = particles[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 11500) {
              const lineAlpha = (1 - distSq / 11500) * 0.16;
              ctx.strokeStyle = `rgba(125, 211, 252, ${lineAlpha})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
        // Twinkling constellation nodes
        for (const p of particles) {
          const twinkle =
            0.55 + 0.45 * Math.sin(frameCount * 0.05 + p.phase);
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (weatherMode === 'sky') {
        for (const p of particles) {
          if (animate) {
            p.x += p.vx + Math.sin(frameCount * 0.03 + p.phase) * 0.45;
            p.y += p.vy;
            if (p.y < -15) {
              p.y = height + 10;
              p.x = Math.random() * width;
            }
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(frameCount * 0.02 + p.phase);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    };

    const tick = () => {
      if (paused || document.hidden) {
        rafId = 0;
        return;
      }
      renderFrame(true);
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!paused && !prefersReducedMotion && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      syncCanvasSize();
      particles = createParticles(weatherMode, width, height);
      if (prefersReducedMotion) renderFrame(false);
    };

    if (prefersReducedMotion) {
      renderFrame(false);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('resize', handleResize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', handleResize);
      clearCanvas();
    };
  }, [weatherMode, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
