import { calm } from './motion';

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

/** Something new to buy: it lands slightly too big and bright, once it is in sight. */
export function appear(element: HTMLElement) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      const rgb = '77 155 255';
      const scale = calm ? 1 : 1.08;
      element.animate(
        [
          {
            transform: `scale(${scale})`,
            backgroundColor: `rgb(${rgb} / 0.45)`,
            boxShadow: `inset 0 0 0 1px rgb(${rgb}), inset 0 0 30px rgb(${rgb} / 0.8)`,
          },
          {
            transform: 'scale(1)',
            backgroundColor: `rgb(${rgb} / 0.3)`,
            boxShadow: `inset 0 0 0 1px rgb(${rgb} / 0.8), inset 0 0 24px rgb(${rgb} / 0.6)`,
            offset: 0.35,
          },
          {
            transform: 'scale(1)',
            backgroundColor: `rgb(${rgb} / 0)`,
            boxShadow: `inset 0 0 0 1px rgb(${rgb} / 0), inset 0 0 24px rgb(${rgb} / 0)`,
          },
        ],
        { duration: 1400, easing: 'ease-out' },
      );
    },
    { threshold: 0.6 },
  );
  observer.observe(element);
}
