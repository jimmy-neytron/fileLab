export type ProcessingEffect = 'idle' | 'processing' | 'success' | 'partial';
export type WinterMode = 'auto' | 'on' | 'off';

/** Automatic seasonal effects: December 1 through January 7, local time. */
export function isWinterSeason(date = new Date()): boolean {
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 7);
}
export function winterEnabled(mode: WinterMode, date = new Date()): boolean {
  return mode === 'on' || (mode === 'auto' && isWinterSeason(date));
}
export function completionEffect(done: number, unsuccessful: number): ProcessingEffect {
  return done > 0 ? (unsuccessful > 0 ? 'partial' : 'success') : 'idle';
}
