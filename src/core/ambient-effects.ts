export type WinterMode = 'auto' | 'on' | 'off';

/** Automatic seasonal effects: December 1 through January 7, local time. */
export function isWinterSeason(date = new Date()): boolean {
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 7);
}
export function winterEnabled(mode: WinterMode, date = new Date()): boolean {
  return mode === 'on' || (mode === 'auto' && isWinterSeason(date));
}
