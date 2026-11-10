export type DayPhase = 'Dawn' | 'Day' | 'Dusk' | 'Night';
export interface NigeriaLighting {
  clock: string;
  phase: DayPhase;
  night: number;
  twilight: number;
}
const MINUTE_MS = 60_000;
const NIGERIA_OFFSET_MS = 60 * MINUTE_MS;
const smooth = (value: number) => value * value * (3 - 2 * value);
/** Fixed artistic daylight schedule in WAT (UTC+1), independent of host timezone. */
export function nigeriaLighting(epochMs: number): NigeriaLighting {
  if (!Number.isFinite(epochMs)) throw new Error('Lighting requires a finite timestamp.');
  const date = new Date(epochMs + NIGERIA_OFFSET_MS);
  if (!Number.isFinite(date.getTime())) throw new Error('Lighting timestamp is out of range.');
  const hours = date.getUTCHours(),
    minutes = date.getUTCMinutes();
  const time = hours * 60 + minutes + date.getUTCSeconds() / 60;
  const dawn = time >= 360 && time < 420;
  const dusk = time >= 1080 && time < 1140;
  const phase: DayPhase = dawn
    ? 'Dawn'
    : dusk
      ? 'Dusk'
      : time >= 420 && time < 1080
        ? 'Day'
        : 'Night';
  const progress = dawn ? (time - 360) / 60 : dusk ? (time - 1080) / 60 : 0;
  return {
    clock: String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ' WAT',
    phase,
    night: dawn ? 1 - smooth(progress) : dusk ? smooth(progress) : phase === 'Night' ? 1 : 0,
    twilight: dawn || dusk ? Math.sin(progress * Math.PI) : 0,
  };
}
