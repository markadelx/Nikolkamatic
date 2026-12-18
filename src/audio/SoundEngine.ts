import { BrushType } from '../types';

/**
 * Pure Web Audio API tactile ASMR synthesizer — zero external MP3 assets.
 * Automatically respects browser autoplay policies and unmutes smoothly on user gesture.
 */
class StudioSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;

  // Continuous stroke voice nodes
  private activeSource: AudioBufferSourceNode | null = null;
  private activeFilter: BiquadFilterNode | null = null;
  private activeGain: GainNode | null = null;
  private activeBrush: BrushType | null = null;
  private lastGlitterTime = 0;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.ensureContext();
    } else {
      this.stopStroke();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.noiseBuffer && this.ctx) {
      this.noiseBuffer = this.createPinkNoiseBuffer(this.ctx, 2.5);
    }
    return this.ctx;
  }

  /** Paul Kellet pink-noise approximation for warm organic paper/brush hiss */
  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  public startStroke(brush: BrushType): void {
    if (!this.enabled || brush === 'gradient' || brush === 'eyedropper') return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    this.stopStroke();

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (brush === 'watercolor' || brush === 'smudge' || brush === 'airbrush') {
      filter.type = 'lowpass';
      filter.frequency.value = 540;
      filter.Q.value = 0.8;
    } else if (brush === 'crayon') {
      filter.type = 'bandpass';
      filter.frequency.value = 1480;
      filter.Q.value = 1.4;
    } else if (brush === 'eraser') {
      filter.type = 'bandpass';
      filter.frequency.value = 680;
      filter.Q.value = 0.9;
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 2100;
      filter.Q.value = 1.1;
    }

    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.activeSource = src;
    this.activeFilter = filter;
    this.activeGain = gain;
    this.activeBrush = brush;
  }

  public modulateStroke(speed: number, pressure: number): void {
    if (!this.enabled || !this.ctx || !this.activeGain || !this.activeFilter) return;
    const now = this.ctx.currentTime;
    const clampedSpeed = Math.max(0, Math.min(1, speed / 34));
    const safeP = Math.max(0.1, Math.min(1, pressure));
    const brush = this.activeBrush;

    if (brush === 'watercolor' || brush === 'smudge' || brush === 'airbrush') {
      const targetGain = 0.015 + clampedSpeed * 0.095 * (0.6 + safeP * 0.5);
      const targetFreq = 320 + clampedSpeed * 680;
      this.activeGain.gain.setTargetAtTime(targetGain, now, 0.04);
      this.activeFilter.frequency.setTargetAtTime(targetFreq, now, 0.05);
    } else if (brush === 'crayon') {
      const targetGain = 0.018 + clampedSpeed * 0.14 * (0.55 + safeP * 0.65);
      const targetFreq = 1050 + clampedSpeed * 1250 + safeP * 280;
      this.activeGain.gain.setTargetAtTime(targetGain, now, 0.025);
      this.activeFilter.frequency.setTargetAtTime(targetFreq, now, 0.03);
    } else if (brush === 'glitter' || brush === 'metallic') {
      const targetGain = 0.01 + clampedSpeed * 0.06;
      this.activeGain.gain.setTargetAtTime(targetGain, now, 0.035);
      this.activeFilter.frequency.setTargetAtTime(2400 + clampedSpeed * 1600, now, 0.04);
      // Occasional crystalline shimmer ping
      if (brush === 'glitter' && clampedSpeed > 0.12 && now - this.lastGlitterTime > 0.13) {
        this.lastGlitterTime = now;
        this.playShimmerTick();
      }
    } else {
      const targetGain = 0.01 + clampedSpeed * 0.08 * (0.6 + safeP * 0.5);
      const targetFreq = 1550 + clampedSpeed * 1300;
      this.activeGain.gain.setTargetAtTime(targetGain, now, 0.03);
      this.activeFilter.frequency.setTargetAtTime(targetFreq, now, 0.035);
    }
  }

  public stopStroke(): void {
    const ctx = this.ctx;
    if (this.activeGain && ctx) {
      this.activeGain.gain.cancelScheduledValues(ctx.currentTime);
      this.activeGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.035);
    }
    if (this.activeSource) {
      const src = this.activeSource;
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // Already stopped
        }
      }, 120);
    }
    this.activeSource = null;
    this.activeFilter = null;
    this.activeGain = null;
    this.activeBrush = null;
  }

  private playShimmerTick(): void {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 1800 + Math.random() * 1900;
    osc.frequency.setValueAtTime(base, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.016, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** Soft wooden/ceramic tactile click for palette & tool selection */
  public playClick(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.035);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Gentle muted liquid pop for Fade / Gradient Fill */
  public playPop(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.055);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.11);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Soft harmonic chime when generating a new page */
  public playChime(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.04, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }
}

export const soundEngine = new StudioSoundEngine();
