import Decimal from 'break_infinity.js';

const SUFFIXES = ['', 'K', 'M', 'B', 'T'];

/** 0.756 → "0.75", 12.5 → "12.5", 1234 → "1.23K", beyond trillions → "1.23e15". */
export function format(value: Decimal | number): string {
  const d = new Decimal(value);
  if (d.lt(1000)) {
    const scale = d.lt(10) ? 100 : 10;
    const n = Math.floor(d.toNumber() * scale + 1e-6) / scale;
    return n >= 100 ? String(Math.floor(n)) : String(n);
  }
  // Truncate rather than round, so a price never looks affordable too early.
  const mantissa = (scale: number) =>
    (Math.floor(d.mantissa * 100 + 1e-6) / 10 ** (2 - scale)).toFixed(2 - scale);
  if (d.lt(1e15)) return mantissa(d.exponent % 3) + SUFFIXES[Math.floor(d.exponent / 3)];
  return `${mantissa(0)}e${d.exponent}`;
}

/** Cents matter at the start: 0.5 → "$0.50", 1234 → "$1.23K". */
export function formatMoney(value: Decimal | number): string {
  const d = new Decimal(value);
  // Truncated too, for the same reason.
  if (d.lt(100)) return `$${(Math.floor(d.toNumber() * 100 + 1e-6) / 100).toFixed(2)}`;
  return `$${format(d)}`;
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return `${Math.floor(seconds)}s`;
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

export function formatPoints(points: number): string {
  return `${points} Project Point${points === 1 ? '' : 's'}`;
}
