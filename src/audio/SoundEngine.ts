import type { ZoneId } from '../world/terrainMath';
import { christmasConfig } from '../config/christmasConfig';

export type MusicTheme = 'intro' | 'village' | 'cave' | 'workshop' | 'memory' | 'summit';

class ChristmasSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private started = false;
  private muted = false;
  private masterVol = 0.72;
  private musicVol = 0.68;
  private sfxVol = 0.85;
  private currentTheme: MusicTheme = 'intro';
  private chordTimer: number | null = null;
  private stepIdx = 0;
  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioUrl: string | null = null;

  public init(): void {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.windGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.windGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.applyVolumes();
    this.createNoiseBuffer();
    this.startWindAmbience();
    this.startMusicLoop();
    this.started = true;
  }

  public setVolumes(muted: boolean, master: number, music: number, sfx: number): void {
    this.muted = muted;
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain || !this.windGain) return;
    const now = this.ctx.currentTime;
    const effMaster = this.muted ? 0 : this.masterVol;
    this.masterGain.gain.setTargetAtTime(effMaster, now, 0.08);
    this.musicGain.gain.setTargetAtTime(this.musicVol * 0.45, now, 0.12);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.7, now, 0.06);
    this.windGain.gain.setTargetAtTime(this.musicVol * 0.14, now, 0.2);

    if (this.customAudioEl) {
      this.customAudioEl.volume = this.muted ? 0 : Math.min(1, this.masterVol * this.musicVol);
    }
  }

  public setZone(zone: ZoneId): void {
    let next: MusicTheme = 'village';
    if (zone === 'mountain-gate') next = 'intro';
    else if (zone === 'frozen-lake') next = 'cave';
    else if (zone === 'pine-forest') next = 'workshop';
    else if (zone === 'warm-cabin') next = 'memory';
    else if (zone === 'grand-palace') next = 'summit';

    if (next !== this.currentTheme) {
      this.currentTheme = next;
      this.syncCustomTrackForTheme(next);
    }
    if (this.ctx && this.windGain) {
      const windLevel =
        zone === 'grand-palace'
          ? 0.22
          : zone === 'frozen-lake'
            ? 0.18
            : zone === 'warm-cabin'
              ? 0.08
              : 0.11;
      this.windGain.gain.setTargetAtTime(windLevel * this.musicVol, this.ctx.currentTime, 0.8);
    }
  }

  public setTheme(theme: MusicTheme): void {
    if (theme !== this.currentTheme) {
      this.currentTheme = theme;
      this.syncCustomTrackForTheme(theme);
    }
  }

  private syncCustomTrackForTheme(theme: MusicTheme): void {
    const map: Record<MusicTheme, string | undefined> = {
      intro: christmasConfig.audio.introMusicUrl,
      village: christmasConfig.audio.villageMusicUrl,
      cave: christmasConfig.audio.villageMusicUrl,
      workshop: christmasConfig.audio.villageMusicUrl,
      memory: christmasConfig.audio.memoryMusicUrl,
      summit: christmasConfig.audio.finaleMusicUrl,
    };
    const url = map[theme];
    if (url && url !== this.customAudioUrl) {
      this.customAudioUrl = url;
      if (this.customAudioEl) {
        this.customAudioEl.pause();
      }
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = this.muted ? 0 : Math.min(1, this.masterVol * this.musicVol);
      void audio.play().catch(() => undefined);
      this.customAudioEl = audio;
    } else if (!url && this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl = null;
      this.customAudioUrl = null;
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.035 * white) / 1.035;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    this.noiseBuffer = buf;
  }

  private startWindAmbience(): void {
    if (!this.ctx || !this.noiseBuffer || !this.windGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 1.6;

    // Gentle LFO breathing wind
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    src.connect(filter);
    filter.connect(this.windGain);
    src.start();
    lfo.start();
  }

  private startMusicLoop(): void {
    if (this.chordTimer !== null) return;

    const progressions: Record<MusicTheme, number[][]> = {
      intro: [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0],  // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0],  // G6
      ],
      village: [
        [261.63, 329.63, 392.0, 523.25], // C
        [196.0, 246.94, 293.66, 392.0],  // G
        [220.0, 261.63, 329.63, 440.0],  // Am
        [174.61, 220.0, 261.63, 349.23], // F
      ],
      cave: [
        [246.94, 293.66, 369.99, 493.88], // Bm
        [196.0, 246.94, 293.66, 369.99],  // Gmaj7
        [220.0, 277.18, 329.63, 440.0],   // A
        [164.81, 196.0, 246.94, 329.63],  // Em
      ],
      workshop: [
        [293.66, 369.99, 440.0, 587.33], // D
        [246.94, 293.66, 369.99, 493.88], // Bm
        [196.0, 246.94, 293.66, 440.0],  // G9
        [220.0, 277.18, 329.63, 440.0],  // A
      ],
      memory: [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G7sus
        [164.81, 196.0, 246.94, 293.66], // Em7
        [220.0, 261.63, 329.63, 392.0],  // Am7
      ],
      summit: [
        [261.63, 329.63, 392.0, 493.88, 659.25], // Cmaj9
        [174.61, 220.0, 261.63, 329.63, 523.25], // Fmaj9
        [220.0, 261.63, 329.63, 392.0, 587.33],  // Am11
        [196.0, 246.94, 293.66, 392.0, 587.33],  // G6
      ],
    };

    const tick = () => {
      if (!this.ctx || !this.musicGain || this.customAudioEl) {
        this.chordTimer = window.setTimeout(tick, 2200);
        return;
      }
      if (this.ctx.state === 'running' && !this.muted) {
        const prog = progressions[this.currentTheme];
        const chord = prog[this.stepIdx % prog.length];
        this.playWarmChord(chord, this.currentTheme);
        // Play delicate celesta arpeggio notes
        const melodyNote = chord[(this.stepIdx * 2 + 1) % chord.length] * 2;
        this.playCelestaNote(melodyNote, 0.35, 1.8);
        if (this.currentTheme === 'summit' || this.currentTheme === 'memory') {
          this.playCelestaNote(chord[chord.length - 1] * 2, 1.15, 2.2);
        }
        this.stepIdx++;
      }
      const interval = this.currentTheme === 'workshop' ? 1850 : 2800;
      this.chordTimer = window.setTimeout(tick, interval);
    };

    tick();
  }

  private playWarmChord(freqs: number[], theme: MusicTheme): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const dur = theme === 'workshop' ? 2.1 : 3.2;

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(theme === 'cave' ? 900 : 1400, now);

      const peak = idx === 0 ? 0.14 : 0.085;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  private playCelestaNote(freq: number, delaySec: number, dur = 1.4): void {
    if (!this.ctx || !this.musicGain) return;
    const start = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.075, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.25;

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.musicGain);

    osc.start(start);
    osc2.start(start);
    osc.stop(start + dur + 0.05);
    osc2.stop(start + dur + 0.05);
  }

  public playFootstep(onIce: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (onIce) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920 + Math.random() * 260, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.07);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.09);
      return;
    }

    // Crisp snow crunch
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100 + Math.random() * 400, now);
    filter.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 1.5, 0.16);
  }

  public playMagicChime(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.init();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.playSfxTone(f, i * 0.075, 0.9, 0.11);
    });
  }

  public playPortalWhoosh(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.init();
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((f, i) => {
      this.playSfxTone(f, i * 0.06, 1.3, 0.09);
    });
  }

  public playDoorCreak(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.init();
    this.playSfxTone(145, 0, 0.35, 0.12);
    this.playSfxTone(190, 0.12, 0.3, 0.09);
  }

  public playGiftFanfare(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.init();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      this.playSfxTone(f, i * 0.11, 2.2, 0.14);
    });
  }

  public playBellHit(ratio = 0.2): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.init();
    const pitchLift = 1 + ratio * 0.25;
    this.playSfxTone(880 * pitchLift, 0, 0.65, 0.16);
    this.playSfxTone(1318.5 * pitchLift, 0.02, 0.55, 0.11);
    this.playSfxTone(1760 * pitchLift, 0.05, 0.45, 0.08);
  }

  public playBellShatter(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.init();
    [740, 587, 440, 311].forEach((f, i) => {
      this.playSfxTone(f, i * 0.055, 0.55, 0.18);
    });
    if (this.noiseBuffer && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1600, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      src.start(now, 0, 0.48);
    }
  }

  public playComicPunch(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.22);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
    // Comic boing accent
    this.playSfxTone(620, 0.06, 0.28, 0.12);
  }

  public playCameraShutter(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.init();
    this.playSfxTone(1480, 0, 0.06, 0.11);
    this.playSfxTone(1860, 0.055, 0.08, 0.11);
  }

  private playSfxTone(freq: number, delay: number, dur: number, amp: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(amp, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
}

export const soundEngine = new ChristmasSoundEngine();
