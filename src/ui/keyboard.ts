import { game } from './game.svelte';

/** Any key writes code, whatever view is open. */
export function onkeydown(event: KeyboardEvent) {
  // Holding a key down is not typing.
  if (event.repeat) return;
  // Leave shortcuts alone, but AltGr (reported as Ctrl+Alt on Windows) types characters.
  const shortcut = event.ctrlKey || event.altKey || event.metaKey;
  if (shortcut && !event.getModifierState('AltGraph')) return;
  // "Dead" is an accent key such as ^ on a French keyboard.
  const { key } = event;
  if (key.length !== 1 && !['Enter', 'Backspace', 'Dead'].includes(key)) return;
  if (document.querySelector('dialog[open]')) return;
  // Enter and Space still activate a button reached with Tab.
  const onButton = event.target instanceof Element && event.target.closest('button');
  if (onButton && (key === 'Enter' || key === ' ')) return;
  event.preventDefault(); // no page scroll or quick find while typing
  game.typeKey();
}

/**
 * A button clicked with the mouse must not keep the focus,
 * or the next Space typed would press it again.
 */
export function onmousedown(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('button')) event.preventDefault();
}
