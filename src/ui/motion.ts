import { ticketsPerSecond } from '../engine/game';
import type { GameState } from '../engine/state';

/** The player asked their system for less motion: no blur, no fast scrolling. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Tickets per second from which each view turns into a blur. */
export const CODE_BLUR_FROM = 1_000;
/** Sooner than code: past this, cards would only flicker. */
export const TICKETS_BLUR_FROM = 10;

/** 0 while things can be followed, then 1 and slowly rising with output. */
export function blurIntensity(s: GameState, from: number): number {
  const perSecond = ticketsPerSecond(s);
  if (calm || perSecond.lt(from)) return 0;
  return Math.min(12, 1 + perSecond.div(from).log10());
}
