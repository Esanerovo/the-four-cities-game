type MenuCue = 'hover' | 'down' | 'up' | 'confirm' | 'back';

import { controlSettings, onPreferences, updateControlSettings } from './ControlSettings';

/** Original Web Audio tones. One context and one sequencer serve every scene menu. */
class MenuAudio {
  private context: AudioContext | null = null;
  private bus: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private menuVisible = false;
  private introPlayed = false;
  private muted = controlSettings.muted;
  constructor() {
    onPreferences(() => {
      const wasMuted = this.muted;
      this.muted = controlSettings.muted;
      if (this.bus && this.context)
        this.bus.gain.setTargetAtTime(this.level, this.context.currentTime, 0.02);
      if (this.muted) this.stopMusic();
      else if (wasMuted && this.menuVisible) {
        this.unlock();
        this.startMusic();
      }
    });
  }
  private get level() {
    return this.muted ? 0 : 0.42 * controlSettings.volume;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (!this.context) {
      const Audio = window.AudioContext;
      if (!Audio) return;
      this.context = new Audio();
      this.bus = this.context.createGain();
      this.bus.gain.value = this.level;
      this.bus.connect(this.context.destination);
    }
    if (this.context.state !== 'running') void this.context.resume();
    if (!this.introPlayed && this.menuVisible) {
      this.introPlayed = true;
      this.note(196, 0.12, 'triangle', 0.2);
      this.note(294, 0.17, 'triangle', 0.14, 0.13);
      this.note(392, 0.36, 'sine', 0.13, 0.25);
    }
    if (this.menuVisible) this.startMusic();
  }

  showMenu(visible: boolean): void {
    this.menuVisible = visible;
    if (!visible) {
      this.stopMusic();
      return;
    }
    if (this.context && !this.muted) this.startMusic();
  }

  setMuted(muted: boolean): void {
    updateControlSettings({ muted });
  }

  cue(kind: MenuCue): void {
    if (this.muted || !this.context) return;
    const frequencies: Record<MenuCue, number> = {
      hover: 440,
      down: 220,
      up: 330,
      confirm: 523,
      back: 196,
    };
    this.note(frequencies[kind], kind === 'confirm' ? 0.23 : 0.08, 'triangle', 0.12);
    if (kind === 'confirm') this.note(784, 0.22, 'sine', 0.09, 0.09);
  }

  private startMusic(): void {
    if (this.musicTimer !== null || !this.context || this.muted) return;
    const playBeat = () => {
      if (!this.menuVisible || this.muted) return;
      const bass = [98, 98, 146.83, 110][Math.floor(this.musicStep / 4) % 4];
      this.note(bass, 0.31, 'triangle', 0.075);
      if (this.musicStep % 4 === 2) this.note(bass * 2, 0.12, 'sine', 0.035);
      this.musicStep++;
    };
    playBeat();
    this.musicTimer = window.setInterval(playBeat, 440);
  }

  private stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private note(
    frequency: number,
    duration: number,
    wave: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (!this.context || !this.bus || this.muted) return;
    const now = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(this.bus);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
  }
}

export const menuAudio = new MenuAudio();
