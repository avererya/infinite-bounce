const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod', 'Vg'];

/** Format large numbers: 999, 1.23K, 45.6M ... then scientific beyond Dc. */
export function formatNumber(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return n > 0 ? '∞' : n < 0 ? '-∞' : '0';
  if (n < 0) return '-' + formatNumber(-n, digits);
  if (n < 1000) {
    if (n >= 100) return Math.floor(n).toString();
    if (n >= 10) return trim(n.toFixed(Math.min(digits, 1)));
    return trim(n.toFixed(digits));
  }
  const exp = Math.floor(Math.log10(n) / 3);
  if (exp >= SUFFIXES.length) {
    const e = Math.floor(Math.log10(n));
    return `${(n / Math.pow(10, e)).toFixed(digits)}e${e}`;
  }
  let scaled = n / Math.pow(1000, exp);
  let s = scaled.toFixed(digits);
  // handle rounding up to 1000.00
  if (parseFloat(s) >= 1000 && exp + 1 < SUFFIXES.length) {
    scaled /= 1000;
    return trim(scaled.toFixed(digits)) + SUFFIXES[exp + 1];
  }
  s = trim(s);
  return s + SUFFIXES[exp];
}

function trim(s: string): string {
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

export function formatMoney(n: number): string {
  return '$' + formatNumber(n);
}

export function formatDuration(seconds: number): string {
  seconds = Math.max(0, Math.floor(seconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
