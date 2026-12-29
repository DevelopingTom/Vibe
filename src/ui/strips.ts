import { highlight, SNIPPETS, TICKETS } from './content';

/** Images looped by SpeedBlur once the real thing goes too fast to be read. */

export const CODE_COLUMN = 470;

const CODE_COLORS: Record<string, string> = {
  keyword: '#c792ea',
  string: '#f0a77b',
  call: '#f3d98b',
  number: '#9bdc8f',
  comment: '#7f9474',
};

function newCanvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return { element, ctx: element.getContext('2d')! };
}

export function drawCode(): HTMLCanvasElement {
  const lineHeight = 22;
  const lines = SNIPPETS.flatMap((block) => [...block, '']);
  const { element, ctx } = newCanvas(CODE_COLUMN, lines.length * lineHeight);
  ctx.font = "14px 'Cascadia Code', Consolas, Menlo, monospace";
  lines.forEach((line, i) => {
    let x = 0;
    for (const { text, kind } of highlight(line)) {
      ctx.fillStyle = CODE_COLORS[kind] ?? '#e3e8f3';
      ctx.fillText(text, x, (i + 0.7) * lineHeight);
      x += ctx.measureText(text).width;
    }
  });
  return element;
}

export function drawTickets(color: string): HTMLCanvasElement {
  const pitch = 52;
  const { element, ctx } = newCanvas(280, TICKETS.length * 2 * pitch);
  ctx.font = "15px 'Segoe UI', system-ui, sans-serif";
  for (let i = 0; i < TICKETS.length * 2; i++) {
    // Missing cards leave gaps, which is what makes the movement visible.
    if (i % 7 === 3 || i % 7 === 4) continue;
    const y = i * pitch;
    ctx.fillStyle = '#06090f';
    ctx.fillRect(0, y, 280, pitch - 8);
    ctx.fillStyle = color;
    ctx.fillRect(0, y, 4, pitch - 8);
    // A step of 5 shuffles the order without repeating a title nearby.
    ctx.fillText(TICKETS[(i * 5) % TICKETS.length]!, 14, y + 28);
  }
  return element;
}
