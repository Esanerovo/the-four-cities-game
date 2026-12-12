import { menuAudio } from './MenuAudio';

/** Short synthesized training cues; safe when browser audio is unavailable or muted. */
export class GymAudio {
  private context: AudioContext | null = null;
  private muted = false;
  unlock(): void {
    if (this.muted || menuAudio.isMuted) return;
    try {
      this.context ??= new AudioContext();
      void this.context.resume().catch(() => {});
    } catch {
      this.muted = true;
    }
  }
  private tone(frequency: number, duration: number, type: OscillatorType, volume: number): void {
    if (this.muted || menuAudio.isMuted) return;
    try {
      this.context ??= new AudioContext();
      const audio = this.context;
      if (audio.state === 'suspended') void audio.resume().catch(() => {});
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(30, frequency * 0.65),
        audio.currentTime + duration,
      );
      gain.gain.setValueAtTime(volume, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + duration);
    } catch {
      this.muted = true;
    }
  }
  bell(): void {
    this.tone(760, 0.36, 'sine', 0.065);
    this.tone(1140, 0.26, 'sine', 0.04);
  }
  hit(): void {
    this.tone(155, 0.09, 'triangle', 0.095);
  }
  block(): void {
    this.tone(230, 0.055, 'sine', 0.045);
  }
  dispose(): void {
    void this.context?.close();
    this.context = null;
  }
}
