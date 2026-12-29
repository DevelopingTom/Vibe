/** Bright flash that dies out very fast, to celebrate a purchase. */
export function glow(element: Element | null | undefined, rgb = '77 155 255') {
  element?.animate(
    [
      {
        backgroundColor: `rgb(${rgb} / 0.4)`,
        boxShadow: `inset 0 0 0 1px rgb(${rgb}), inset 0 0 24px rgb(${rgb} / 0.7), 0 0 22px rgb(${rgb} / 0.7)`,
      },
      {
        backgroundColor: `rgb(${rgb} / 0)`,
        boxShadow: `inset 0 0 0 1px rgb(${rgb} / 0), inset 0 0 24px rgb(${rgb} / 0), 0 0 22px rgb(${rgb} / 0)`,
      },
    ],
    { duration: 450, easing: 'cubic-bezier(0, 0, 0.2, 1)' },
  );
}
