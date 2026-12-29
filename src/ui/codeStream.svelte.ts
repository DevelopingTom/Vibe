import { highlight, SNIPPETS } from './content';

export interface Line {
  number: number;
  tokens: { text: string; kind: string }[];
}

/** Enough to fill the tallest editor; older lines are gone for good. */
const KEPT_LINES = 70;
/** Past this many characters in one go, nobody can tell that some were skipped. */
const MAX_WRITE = 3000;
const AVERAGE_LINE = 28;

/** Fake code that never ends: blocks are picked at random and typed one character at a time. */
export class CodeStream {
  lines = $state.raw<Line[]>([{ number: 1, tokens: [] }]);

  #source: string[] = [];
  #lastBlock = -1;
  #line = '';
  #typed = 0;
  /** Fractions of a character carried over between frames. */
  #carry = 0;

  constructor() {
    this.#line = this.#nextLine();
  }

  write(chars: number) {
    this.#carry += chars;
    let left = Math.floor(this.#carry);
    if (left < 1) return;
    this.#carry -= left;

    const done = this.lines.slice(0, -1);
    let number = this.lines.at(-1)!.number;
    if (left > MAX_WRITE) {
      number += Math.floor((left - MAX_WRITE) / AVERAGE_LINE);
      left = MAX_WRITE;
    }
    while (left > 0) {
      const rest = this.#line.length - this.#typed;
      if (left <= rest) {
        this.#typed += left;
        break;
      }
      left -= rest + 1; // the line break counts as a character
      done.push({ number: number++, tokens: highlight(this.#line) });
      this.#line = this.#nextLine();
      // Editors indent for you: blank space costs no keystroke.
      this.#typed = this.#line.length - this.#line.trimStart().length;
    }
    const current = { number, tokens: highlight(this.#line.slice(0, this.#typed)) };
    this.lines = [...done, current].slice(-KEPT_LINES);
  }

  #nextLine(): string {
    if (this.#source.length === 0) {
      let pick = Math.floor(Math.random() * (SNIPPETS.length - 1));
      if (pick >= this.#lastBlock && this.#lastBlock >= 0) pick++;
      this.#lastBlock = pick;
      this.#source = [...SNIPPETS[pick]!, ''];
    }
    return this.#source.shift()!;
  }
}
