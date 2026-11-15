/**
 * Web Audio API sound synthesizer (SFX) & HTML5 MP3 background music engine (/media/bgmusic.mp3).
 */

import type { GenderRole } from '../types/newspaper';

type WebAudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

const SKILL_BASE_FREQS = [392.0, 440.0, 523.25, 587.33, 659.25] as const;

const BGM_SRC = '/media/bgmusic.mp3';
const BGM_NORMAL_VOLUME = 0.35;
const BGM_DUCKED_VOLUME = 0.06;

const STAR_HARVEST_SRC = '/media/htamme.mp3';
const STAR_HARVEST_VOLUME = 0.55;

export interface SoundDebugState {
  bgmPlaying: boolean;
  starPlaying: boolean;
  starCurrentTime: number;
  starHarvestZoneActive: boolean;
  classroomVoicePlaying: boolean;
}

type SoundDebugWindow = Window & {
  __kdcSoundDebug?: () => SoundDebugState;
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  private bgmAudio: HTMLAudioElement | null = null;
  private starAudio: HTMLAudioElement | null = null;
  private starHarvestZoneActive = false;
  private bgmDesired = false;
  private bgmDucked = false;
  private unlockBound = false;
  private bgmListeners = new Set<(playing: boolean) => void>();

  private voiceCache = new Map<string, HTMLAudioElement>();
  private activeVoices = new Set<HTMLAudioElement>();
  private unisonTimerId: number | null = null;
  private pendingVoiceAction: (() => void) | null = null;
  private voiceUnlockBound = false;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    try {
      if (!this.ctx) {
        const win = window as WebAudioWindow;
        const AudioCtx = window.AudioContext || win.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }

      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(options: {
    freq: number;
    endFreq?: number;
    type?: OscillatorType;
    gain: number;
    delay?: number;
    duration: number;
    attack?: number;
    destination?: AudioNode;
  }): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + (options.delay ?? 0);
      const attack = options.attack ?? 0.015;
      const dur = Math.max(0.05, options.duration);
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = options.type ?? 'sine';
      osc.frequency.setValueAtTime(options.freq, now);
      if (options.endFreq && options.endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(options.endFreq, now + dur * 0.85);
      }

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(options.gain, now + attack);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gainNode);
      gainNode.connect(options.destination ?? ctx.destination);

      osc.onended = () => {
        try {
          osc.disconnect();
          gainNode.disconnect();
        } catch {
          // Ignore cleanup errors on closed contexts
        }
      };

      osc.start(now);
      osc.stop(now + dur + 0.03);
    } catch {
      // Fail silently if Web Audio scheduling is blocked
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopClassroomVoice();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /** Bright upward chord for KDC Sóng Cam gate transformation */
  playGateTransform(): void {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, i) => {
      this.playTone({
        freq,
        type: i % 2 === 0 ? 'triangle' : 'sine',
        gain: 0.055,
        delay: i * 0.055,
        duration: 0.48,
        attack: 0.015,
      });
    });
  }

  /** Soft UI chime for opening modals, articles, or selecting targets */
  playPopupOpen(): void {
    if (!this.enabled) return;
    this.playTone({
      freq: 783.99,
      type: 'sine',
      gain: 0.055,
      delay: 0,
      duration: 0.14,
      attack: 0.008,
    });
    this.playTone({
      freq: 1046.5,
      type: 'sine',
      gain: 0.06,
      delay: 0.05,
      duration: 0.2,
      attack: 0.008,
    });
  }

  /** Energetic laser/magic cast ascending in pitch across skills 0..4 */
  playSkillCast(index: number): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const safeIdx = Math.max(0, Math.min(4, Math.floor(Number.isFinite(index) ? index : 0)));
    const baseFreq = SKILL_BASE_FREQS[safeIdx];

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gainNode = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.1, now + 0.16);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(baseFreq * 2.2, now);
      filter.frequency.exponentialRampToValueAtTime(baseFreq * 6, now + 0.18);

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(0.065, now + 0.014);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.onended = () => {
        try {
          osc.disconnect();
          filter.disconnect();
          gainNode.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      };

      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // Fallback pure tone if filter path fails
    }

    // Crisp ascending magic impact shimmer
    this.playTone({
      freq: baseFreq * 2,
      endFreq: baseFreq * 2.5,
      type: 'triangle',
      gain: 0.055,
      delay: 0.06,
      duration: 0.22,
      attack: 0.01,
    });
  }

  /** Low muffled double-thud when casting a non-matching skill against a monster */
  playSkillMiss(): void {
    if (!this.enabled) return;
    this.playTone({
      freq: 220,
      endFreq: 165,
      type: 'triangle',
      gain: 0.055,
      delay: 0,
      duration: 0.16,
      attack: 0.008,
    });
    this.playTone({
      freq: 165,
      endFreq: 130,
      type: 'triangle',
      gain: 0.045,
      delay: 0.09,
      duration: 0.18,
      attack: 0.008,
    });
  }

  /** Uplifting fanfare arpeggio when all 5 Pressure Monsters are purified */
  playBossVictory(): void {
    if (!this.enabled) return;
    const fanfare = [
      { freq: 523.25, delay: 0.0, dur: 0.16 },
      { freq: 659.25, delay: 0.1, dur: 0.16 },
      { freq: 783.99, delay: 0.2, dur: 0.16 },
      { freq: 1046.5, delay: 0.31, dur: 0.22 },
      { freq: 783.99, delay: 0.46, dur: 0.14 },
      { freq: 1046.5, delay: 0.58, dur: 0.68 },
      { freq: 1318.51, delay: 0.58, dur: 0.72 },
      { freq: 1567.98, delay: 0.62, dur: 0.75 },
    ];

    fanfare.forEach((n, idx) => {
      this.playTone({
        freq: n.freq,
        type: idx >= 5 ? 'triangle' : 'sine',
        gain: idx >= 5 ? 0.05 : 0.065,
        delay: n.delay,
        duration: n.dur,
        attack: 0.012,
      });
    });
  }

  /** Warm bell ping for heart counter & tribute interactions */
  playHeartPop(): void {
    if (!this.enabled) return;
    this.playTone({
      freq: 659.25,
      endFreq: 698.46,
      type: 'sine',
      gain: 0.065,
      delay: 0,
      duration: 0.34,
      attack: 0.01,
    });
    this.playTone({
      freq: 1318.51,
      type: 'sine',
      gain: 0.025,
      delay: 0.015,
      duration: 0.28,
      attack: 0.01,
    });
  }

  private notifyBgmListeners(): void {
    const playing = this.isBgmPlaying();
    this.bgmListeners.forEach((listener) => {
      listener(playing);
    });
  }

  private createTrackedLoopAudio(src: string, initialVolume: number): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;

    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = initialVolume;

    const sync = () => this.notifyBgmListeners();
    audio.addEventListener('play', sync);
    audio.addEventListener('pause', sync);
    audio.addEventListener('ended', sync);
    return audio;
  }

  private ensureBgmAudio(): HTMLAudioElement | null {
    if (!this.bgmAudio) {
      this.bgmAudio = this.createTrackedLoopAudio(
        BGM_SRC,
        this.bgmDucked ? BGM_DUCKED_VOLUME : BGM_NORMAL_VOLUME
      );
    }
    return this.bgmAudio;
  }

  private ensureStarAudio(): HTMLAudioElement | null {
    if (!this.starAudio) {
      this.starAudio = this.createTrackedLoopAudio(
        STAR_HARVEST_SRC,
        this.bgmDucked ? BGM_DUCKED_VOLUME : STAR_HARVEST_VOLUME
      );
    }
    return this.starAudio;
  }

  private tryPlayTrack(audio: HTMLAudioElement): void {
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      void p
        .then(() => {
          this.unbindUnlockListeners();
          this.notifyBgmListeners();
        })
        .catch(() => {
          if (this.bgmDesired) {
            this.bindUnlockListeners();
          }
          this.notifyBgmListeners();
        });
    } else {
      this.unbindUnlockListeners();
      this.notifyBgmListeners();
    }
  }

  private syncActiveMusicTrack(): void {
    if (!this.bgmDesired) {
      this.unbindUnlockListeners();
      if (this.starAudio && !this.starAudio.paused) {
        this.starAudio.pause();
      }
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
      this.notifyBgmListeners();
      return;
    }

    if (this.starHarvestZoneActive) {
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
      const star = this.ensureStarAudio();
      if (!star) return;
      star.volume = this.bgmDucked ? BGM_DUCKED_VOLUME : STAR_HARVEST_VOLUME;
      if (star.paused) {
        this.tryPlayTrack(star);
      } else {
        this.notifyBgmListeners();
      }
      return;
    }

    // Ra khỏi giai đoạn hái sao -> ngắt hẳn /media/htamme.mp3 và tua về đầu
    if (this.starAudio) {
      if (!this.starAudio.paused) {
        this.starAudio.pause();
      }
      this.starAudio.currentTime = 0;
    }

    const bgm = this.ensureBgmAudio();
    if (!bgm) return;
    bgm.volume = this.bgmDucked ? BGM_DUCKED_VOLUME : BGM_NORMAL_VOLUME;
    if (bgm.paused) {
      this.tryPlayTrack(bgm);
    } else {
      this.notifyBgmListeners();
    }
  }

  private handleUnlockEvent = (event: Event): void => {
    if (!this.bgmDesired) {
      this.unbindUnlockListeners();
      return;
    }

    const target = event.target as Element | null;
    if (target?.closest?.('[data-bgm-toggle]')) {
      return;
    }

    this.syncActiveMusicTrack();
  };

  private bindUnlockListeners(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    window.addEventListener('pointerdown', this.handleUnlockEvent, true);
    window.addEventListener('keydown', this.handleUnlockEvent, true);
    window.addEventListener('touchstart', this.handleUnlockEvent, true);
  }

  private unbindUnlockListeners(): void {
    if (!this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = false;
    window.removeEventListener('pointerdown', this.handleUnlockEvent, true);
    window.removeEventListener('keydown', this.handleUnlockEvent, true);
    window.removeEventListener('touchstart', this.handleUnlockEvent, true);
  }

  isBgmPlaying(): boolean {
    const bgmPlaying = Boolean(this.bgmAudio && !this.bgmAudio.paused && !this.bgmAudio.ended);
    const starPlaying = Boolean(this.starAudio && !this.starAudio.paused && !this.starAudio.ended);
    return bgmPlaying || starPlaying;
  }

  getDebugAudioState(): SoundDebugState {
    return {
      bgmPlaying: Boolean(this.bgmAudio && !this.bgmAudio.paused && !this.bgmAudio.ended),
      starPlaying: Boolean(this.starAudio && !this.starAudio.paused && !this.starAudio.ended),
      starCurrentTime: this.starAudio?.currentTime ?? 0,
      starHarvestZoneActive: this.starHarvestZoneActive,
      classroomVoicePlaying: Array.from(this.activeVoices).some(
        (audio) => !audio.paused && !audio.ended
      ),
    };
  }

  private getOrCreateVoiceAudio(src: string): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;

    let audio = this.voiceCache.get(src) ?? null;
    if (!audio) {
      audio = new Audio(src);
      audio.preload = 'auto';
      const created = audio;
      created.addEventListener('ended', () => {
        this.activeVoices.delete(created);
      });
      created.addEventListener('error', () => {
        this.activeVoices.delete(created);
      });
      this.voiceCache.set(src, created);
    }
    return audio;
  }

  private handleVoiceUnlockEvent = (): void => {
    this.unbindVoiceUnlockListeners();
    const action = this.pendingVoiceAction;
    this.pendingVoiceAction = null;
    if (this.enabled && action) {
      action();
    }
  };

  private bindVoiceUnlockListeners(): void {
    if (this.voiceUnlockBound || typeof window === 'undefined') return;
    this.voiceUnlockBound = true;
    window.addEventListener('pointerdown', this.handleVoiceUnlockEvent, true);
    window.addEventListener('keydown', this.handleVoiceUnlockEvent, true);
    window.addEventListener('touchstart', this.handleVoiceUnlockEvent, true);
  }

  private unbindVoiceUnlockListeners(): void {
    if (!this.voiceUnlockBound || typeof window === 'undefined') return;
    this.voiceUnlockBound = false;
    window.removeEventListener('pointerdown', this.handleVoiceUnlockEvent, true);
    window.removeEventListener('keydown', this.handleVoiceUnlockEvent, true);
    window.removeEventListener('touchstart', this.handleVoiceUnlockEvent, true);
  }

  preloadClassroomVoices(gender: GenderRole): void {
    const sources = [
      `/media/voices/stage3-${gender}-student-1.mp3`,
      `/media/voices/stage3-${gender}-student-2.mp3`,
      `/media/voices/stage3-${gender}-student-3.mp3`,
      `/media/voices/stage3-${gender}-student-4.mp3`,
      `/media/voices/stage3-teacher-${gender}.mp3`,
      '/media/voices/stage3-unison-girl.mp3',
      '/media/voices/stage3-unison-boy.mp3',
    ];
    sources.forEach((src) => {
      this.getOrCreateVoiceAudio(src);
    });
  }

  stopClassroomVoice(): void {
    if (this.unisonTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.unisonTimerId);
      this.unisonTimerId = null;
    }
    this.pendingVoiceAction = null;
    this.unbindVoiceUnlockListeners();

    this.activeVoices.forEach((audio) => {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore pause/seek errors on uninitialized audio elements
      }
    });
    this.activeVoices.clear();
  }

  private startSingleVoice(src: string, volume: number, onBlockedRetry?: () => void): void {
    const audio = this.getOrCreateVoiceAudio(src);
    if (!audio) return;

    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // Ignore reset errors before playback
    }
    audio.volume = Math.max(0, Math.min(1, volume));
    this.activeVoices.add(audio);

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      void playPromise.catch(() => {
        this.activeVoices.delete(audio);
        if (this.enabled && onBlockedRetry) {
          this.pendingVoiceAction = onBlockedRetry;
          this.bindVoiceUnlockListeners();
        }
      });
    }
  }

  playClassroomVoice(src: string, volume = 1.0): void {
    if (!this.enabled) return;
    this.stopClassroomVoice();
    this.startSingleVoice(src, volume, () => {
      this.playClassroomVoice(src, volume);
    });
  }

  playClassroomUnison(): void {
    if (!this.enabled) return;
    this.stopClassroomVoice();
    this.startSingleVoice('/media/voices/stage3-unison-girl.mp3', 0.95, () => {
      this.playClassroomUnison();
    });
    if (typeof window !== 'undefined') {
      this.unisonTimerId = window.setTimeout(() => {
        this.unisonTimerId = null;
        if (!this.enabled) return;
        this.startSingleVoice('/media/voices/stage3-unison-boy.mp3', 0.95, () => {
          this.playClassroomUnison();
        });
      }, 35);
    }
  }

  subscribeBgmState(listener: (playing: boolean) => void): () => void {
    this.bgmListeners.add(listener);
    listener(this.isBgmPlaying());
    return () => {
      this.bgmListeners.delete(listener);
    };
  }

  setBgmDucked(ducked: boolean): void {
    this.bgmDucked = ducked;
    if (this.bgmAudio) {
      this.bgmAudio.volume = ducked ? BGM_DUCKED_VOLUME : BGM_NORMAL_VOLUME;
    }
    if (this.starAudio) {
      this.starAudio.volume = ducked ? BGM_DUCKED_VOLUME : STAR_HARVEST_VOLUME;
    }
  }

  setStarHarvestMusicActive(active: boolean): void {
    if (this.starHarvestZoneActive === active) return;
    this.starHarvestZoneActive = active;
    this.syncActiveMusicTrack();
  }

  /**
   * Tự động phát nhạc nền /media/bgmusic.mp3 ngay khi mở web; nếu trình duyệt chặn autoplay,
   * tự động phát ngay ở thao tác chạm/cuộn/bấm phím đầu tiên.
   */
  initAutoBgm(): void {
    if (typeof window !== 'undefined') {
      (window as SoundDebugWindow).__kdcSoundDebug = () => this.getDebugAudioState();
    }
    this.bgmDesired = true;
    this.syncActiveMusicTrack();
  }

  /**
   * Bật/tắt nhạc nền & nhạc khúc hái sao.
   */
  toggleAmbientBgm(on?: boolean): boolean {
    const next = typeof on === 'boolean' ? on : !this.isBgmPlaying();
    this.bgmDesired = next;
    this.syncActiveMusicTrack();
    return next;
  }
}

export const soundEngine = new SoundEngine();
