import { ticketsPerSecond } from '../engine/game';
import type { GameState } from '../engine/state';

/** The player asked their system for less motion: no blur, no fast scrolling. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Tickets per second from which code and tickets turn into a blur. */
const BLUR_FROM = 10;

/** 0 while things can be followed, then 1 and slowly rising with output. */
export function blurIntensity(s: GameState): number {
  const perSecond = ticketsPerSecond(s);
  if (calm || perSecond.lt(BLUR_FROM)) return 0;
  return Math.min(12, 1 + perSecond.div(BLUR_FROM).log10());
}
