/** A small advancing game clock shared by the city and its interiors. */
export const WORLD_CLOCK_KEY = 'fourcities.worldClock.v1';
export const WORLD_MINUTES_PER_REAL_MS = 1 / 15000;
export interface WorldClockState {
  version: 1;
  day: number;
  minute: number;
}
export function freshWorldClock(minute = 17 * 60): WorldClockState {
  return { version: 1, day: 0, minute: ((minute % 1440) + 1440) % 1440 };
}
export function parseWorldClock(raw: string | null, fallbackMinute = 17 * 60): WorldClockState {
  try {
    return readWorldClock(raw, fallbackMinute);
  } catch {
    return freshWorldClock(fallbackMinute);
  }
}
/** Strict reader for persistence: an invalid saved clock must not be silently replaced. */
export function readWorldClock(raw: string | null, fallbackMinute = 17 * 60): WorldClockState {
  if (!raw) return freshWorldClock(fallbackMinute);
  const value = JSON.parse(raw) as Partial<WorldClockState>;
  if (
    value?.version !== 1 ||
    !Number.isSafeInteger(value.day) ||
    Number(value.day) < 0 ||
    Number(value.day) > 100000 ||
    !Number.isFinite(value.minute) ||
    Number(value.minute) < 0 ||
    Number(value.minute) >= 1440
  )
    throw Error('Invalid world clock save');
  return { version: 1, day: Number(value.day), minute: Number(value.minute) };
}
export function advanceWorldClock(state: WorldClockState, realMs: number): WorldClockState {
  if (!Number.isFinite(realMs) || realMs <= 0) return state;
  const total = state.minute + Math.min(realMs, 1000) * WORLD_MINUTES_PER_REAL_MS;
  return { version: 1, day: state.day + Math.floor(total / 1440), minute: total % 1440 };
}
export function worldClockLabel(state: WorldClockState): string {
  const minute = Math.floor(state.minute);
  return (
    String(Math.floor(minute / 60)).padStart(2, '0') +
    ':' +
    String(minute % 60).padStart(2, '0') +
    ' · Day ' +
    (state.day + 1)
  );
}
