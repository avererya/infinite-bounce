/**
 * Numeric rules for money-like amounts (cash, Cores, prices, statistics).  v0.3.2.
 *
 * Representation: IEEE-754 doubles everywhere (no big-number library). Reasoning, measured in docs/REPORT-v0.3.2.md §13:
 *  - every price in the game (cash prices, merge prices, Core prices of every skill rank) stays far below 1e300 and the largest Core
 *    price (Starting Balls rank 49 ≈ 5e15, Starting Tier rank 20 ≈ 2e13) is below 2^53 ≈ 9.007e15, so every price is an exact integer;
 *  - balances may legitimately grow beyond 2^53 (extended-run strategies reach 1e17+ Cores). Above 2^53 a double is still an exact
 *    representation of SOME integer, with a relative spacing of 2^-52 ≈ 2.2e-16 (e.g. 16 Cores at 1e17). That is the only precision
 *    loss and it is far below anything shown in the UI (4 significant digits);
 *  - the range limit is MAX_AMOUNT = 1e300 (Number.MAX_VALUE ≈ 1.8e308 leaves headroom so sums can never overflow to Infinity).
 *
 * Precision rule for spending (the only place where rounding could matter for gameplay):
 *  - the new balance is the exact difference rounded to the nearest representable value, so the charge is exact up to half a
 *    spacing of the balance (≤ 1.1e-16 of the balance);
 *  - a purchase is NEVER free: if the cost is smaller than the balance's spacing (balance − cost rounds back to the balance), the
 *    balance is lowered by one representable step instead (the smallest possible charge at that magnitude);
 *  - affordability is an exact comparison (balance >= cost) of two doubles, so it never rounds in the player's favour.
 * Saves reject NaN/Infinity/negative values and clamp at MAX_AMOUNT; nothing below MAX_AMOUNT is ever clamped (the old 1e15 Core
 * clamp is gone).
 */

/** largest value cash, Cores and statistics may reach; far below Number.MAX_VALUE so a sum of two can never become Infinity */
export const MAX_AMOUNT = 1e300;
/** integers are exact up to here (2^53 − 1); above it amounts are rounded to 2^-52 relative precision */
export const EXACT_LIMIT = Number.MAX_SAFE_INTEGER;

const f64 = new Float64Array(1);
const u64 = new BigUint64Array(f64.buffer);

/** the largest double strictly below x (x finite and > 0) */
export function nextDown(x: number): number {
  if (!(x > 0) || !Number.isFinite(x)) return x > 0 ? Number.MAX_VALUE : 0;
  f64[0] = x;
  u64[0] -= 1n;
  return f64[0];
}

/** spacing between x and the next smaller double (how much one representable step is worth at this magnitude) */
export function ulpBelow(x: number): number { return x > 0 && Number.isFinite(x) ? x - nextDown(x) : 0; }

/** balance − cost under the precision rule above (cost must already be known affordable: cost <= balance) */
export function subtractAmount(balance: number, cost: number): number {
  if (!(cost > 0)) return balance;
  const r = balance - cost;
  if (r < balance) return Math.max(0, r);
  return Math.max(0, nextDown(balance)); // cost below the balance's precision: still charge the smallest representable step
}

/** a + b, never above MAX_AMOUNT; non-finite or negative increments are ignored */
export function addAmount(a: number, b: number): number {
  if (!(b > 0) || !Number.isFinite(b)) return a;
  return Math.min(MAX_AMOUNT, a + b);
}

/** true for a usable stored amount: a finite number in [0, MAX_AMOUNT] */
export function isAmount(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= MAX_AMOUNT;
}

/**
 * Sanitize an untrusted stored amount: NaN / ±Infinity / non-numbers fall back to `fallback`, negatives become 0, values above
 * MAX_AMOUNT are clamped to it. `integer` floors (Cores are whole numbers; flooring a double above 2^53 is the identity).
 */
export function sanitizeAmount(x: unknown, fallback = 0, integer = false): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) return fallback; // NaN / ±Infinity are corrupt, never stored
  const v = Math.min(MAX_AMOUNT, Math.max(0, x));
  return integer ? Math.floor(v) : v;
}
