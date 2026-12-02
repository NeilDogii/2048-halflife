// C-major pentatonic frequencies across 3 octaves (C4 to E6)
const PENTATONIC_SCALE = [
  261.63, // 4
  293.66, // 8
  329.63, // 16
  392.0, // 32
  440.0, // 64
  523.25, // 128
  587.33, // 256
  659.25, // 512
  783.99, // 1024
  880.0, // 2048
  1046.5, // 4096
  1174.66, // 8192
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Subtle low thud when tiles slide without merging.
   */
  public playSlide() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.065);
  }

  /**
   * Harmonic pentatonic chime scaled to the merged tile's value.
   * Multiple simultaneous merges are slightly staggered for a crisp arpeggio feel.
   */
  public playMerge(mergedValues: number[]) {
    const ctx = this.getContext();
    if (!ctx || mergedValues.length === 0) return;

    const sorted = [...mergedValues].sort((a, b) => a - b);

    sorted.forEach((val, idx) => {
      const tier = Math.max(0, Math.round(Math.log2(val)) - 2);
      const freq =
        PENTATONIC_SCALE[Math.min(tier, PENTATONIC_SCALE.length - 1)];

      const start = ctx.currentTime + idx * 0.035;
      const duration = Math.min(0.32, 0.14 + tier * 0.015);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = val >= 128 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, start + 0.04);

      const peakGain = Math.min(0.18, 0.09 + tier * 0.008);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.01);
    });
  }

  /**
   * Short downward pitch sweep when a tile decays down a tier.
   */
  public playDecay() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);

    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.21);
  }

  /**
   * Low descending three-note cadence on game over.
   */
  public playGameOver() {
    const ctx = this.getContext();
    if (!ctx) return;

    const notes = [293.66, 246.94, 196.0];
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.3);
    });
  }
}

export const synth = new SoundEngine();
