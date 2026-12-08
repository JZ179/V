// engine.mjs — Blind Lap's maths: no screen, no storage, so scripts/velocity-lap/test.mjs can check every dollar by hand.
// A bar is [open, high, low, close, volume]. Prices are pretend-money prices; nothing here knows what the chart is.

export const FEE = 0.0005;        // each fill is 0.05% worse than the quote: the spread and the cost of being a small trader
export const WARM = 200;          // days of chart he can study before his first decision
export const LAP_DAYS = 40;       // trading days a lap runs after that
export const START_CASH = 10000;
export const ENOUGH = 30;         // trades before the scoreboard will say anything about skill
const O = 0, H = 1, L = 2, C = 3, V = 4;

export function sma(values, n) {
  const out = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= n) sum -= values[i - n];
    if (i >= n - 1) out[i] = sum / n;
  }
  return out;
}

// Average true range: how far this chart really moves in a day, gaps included. Simple average of the last n days.
export function atr(bars, i, n = 14) {
  if (i < n) return null;
  let sum = 0;
  for (let k = i - n + 1; k <= i; k++) {
    const pc = bars[k - 1][C];
    sum += Math.max(bars[k][H] - bars[k][L], Math.abs(bars[k][H] - pc), Math.abs(bars[k][L] - pc));
  }
  return sum / n;
}

// Relative strength over n days, simple averages: 100 means every day was up, 0 means every day was down.
export function rsi(bars, i, n = 14) {
  if (i < n) return null;
  let up = 0, down = 0;
  for (let k = i - n + 1; k <= i; k++) {
    const d = bars[k][C] - bars[k - 1][C];
    if (d > 0) up += d; else down -= d;
  }
  return up + down === 0 ? 50 : (100 * up) / (up + down);
}

// What the chart shows at the close of day i. Facts only: the conclusion is his.
export function read(bars, i) {
  const close = bars[i][C], closes = bars.slice(0, i + 1).map(b => b[C]);
  const m20 = sma(closes, 20)[i], m50 = sma(closes, 50)[i], m50then = i >= 10 ? sma(closes, 50)[i - 10] : null;
  const window = bars.slice(Math.max(0, i - 19), i + 1);
  const high = Math.max(...window.map(b => b[H])), low = Math.min(...window.map(b => b[L]));
  const vol20 = window.reduce((s, b) => s + b[V], 0) / window.length, a = atr(bars, i);
  return {
    close, m20, m50, high20: high, low20: low, atr: a,
    atrPct: a == null ? null : (100 * a) / close,
    rsi: rsi(bars, i),
    fromHigh: (100 * (close - high)) / high,
    fromLow: (100 * (close - low)) / low,
    aboveM50: m50 == null ? null : close > m50,
    m50Rising: m50 == null || m50then == null ? null : m50 > m50then,
    volRatio: vol20 ? bars[i][V] / vol20 : null,
    change: i ? (100 * (close - bars[i - 1][C])) / bars[i - 1][C] : 0,
  };
}

// Size a trade from what he is willing to lose. Returns { error } when the plan cannot be placed.
export function ticket({ side, price, stop, target, riskPct, equity }) {
  const long = side === 'long';
  if (!(stop > 0) || !(target > 0)) return { error: 'Set a stop and a target first.' };
  if (long ? stop >= price : stop <= price) return { error: long ? 'A long stop goes below the price.' : 'A short stop goes above the price.' };
  if (long ? target <= price : target >= price) return { error: long ? 'A long target goes above the price.' : 'A short target goes below the price.' };
  const perShare = Math.abs(price - stop), wantRisk = (equity * riskPct) / 100;
  const shares = Math.floor(Math.min(wantRisk / perShare, equity / price));
  if (shares < 1) return { error: 'This account is too small for that stop.' };
  const rr = Math.abs(target - price) / perShare;
  return { side, stop, target, riskPct, shares, position: shares * price, risk: shares * perShare, rr, breakEven: 100 / (1 + rr), capped: wantRisk / perShare > equity / price };
}

const fillIn = (side, p) => (side === 'long' ? p * (1 + FEE) : p * (1 - FEE));
const fillOut = (side, p) => (side === 'long' ? p * (1 - FEE) : p * (1 + FEE));

// Orders fill at the next open: nobody trades the close they have only just seen. A gap past the stop or target cancels it.
export function enter(plan, bar, day) {
  const open = bar[O], long = plan.side === 'long';
  if (long ? open <= plan.stop || open >= plan.target : open >= plan.stop || open <= plan.target) return { cancelled: true, open };
  return { ...plan, day, entry: fillIn(plan.side, open), exit: null };
}

function closed(t, price, reason, day) {
  const exit = fillOut(t.side, price);
  const pnl = (t.side === 'long' ? exit - t.entry : t.entry - exit) * t.shares;
  const riskPaid = Math.abs(t.entry - t.stop) * t.shares;
  return { ...t, exit, exitDay: day, reason, pnl, r: pnl / riskPaid };
}

export const closeAt = (t, price, reason, day) => closed(t, price, reason, day);

// Walk one day. A gap through a level fills at the open, not the level; a day that touches both counts as the stop,
// because a daily bar cannot say which came first and pretending otherwise flatters every test.
export function step(t, bar, day) {
  const long = t.side === 'long', fresh = t.day === day;
  if (!fresh) {
    if (long ? bar[O] <= t.stop : bar[O] >= t.stop) return closed(t, bar[O], 'stop', day);
    if (long ? bar[O] >= t.target : bar[O] <= t.target) return closed(t, bar[O], 'target', day);
  }
  if (long ? bar[L] <= t.stop : bar[H] >= t.stop) return closed(t, t.stop, 'stop', day);
  if (long ? bar[H] >= t.target : bar[L] <= t.target) return closed(t, t.target, 'target', day);
  return t;
}

export function rng(seed) {   // mulberry32: the same lap always gets the same comparison
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The honest comparison: the same stop and target distances from a coin-flip side on a random day of the same lap.
// What is left over once that is subtracted is whatever his reading of the chart added.
export function randomEntries(bars, first, last, stopPct, targetPct, n, seed) {
  const r = rng(seed), out = [];
  for (let k = 0; k < n; k++) {
    const side = r() < 0.5 ? 'long' : 'short', d = first + Math.floor(r() * Math.max(1, last - first));
    const open = bars[d][O], sign = side === 'long' ? 1 : -1;
    let t = enter({ side, stop: open * (1 - sign * stopPct), target: open * (1 + sign * targetPct), shares: 1 }, bars[d], d);
    if (t.cancelled) continue;
    for (let i = d; i <= last && t.exit == null; i++) t = step(t, bars[i], i);
    if (t.exit == null) t = closed(t, bars[last][C], 'end', last);
    out.push(t.r);
  }
  const mean = out.reduce((s, x) => s + x, 0) / (out.length || 1);
  const sd = Math.sqrt(out.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, out.length - 1));
  return { mean, sd, n: out.length };
}

export function stats(trades) {
  const n = trades.length, wins = trades.filter(t => t.r > 0), losses = trades.filter(t => t.r <= 0);
  const sum = xs => xs.reduce((s, x) => s + x, 0), totalR = sum(trades.map(t => t.r));
  const won = sum(wins.map(t => t.pnl)), lost = -sum(losses.map(t => t.pnl));
  let peak = 0, run = 0, maxDraw = 0;
  for (const t of trades) { run += t.pnl; peak = Math.max(peak, run); maxDraw = Math.max(maxDraw, peak - run); }
  return {
    n, wins: wins.length, winRate: n ? (100 * wins.length) / n : 0,
    avgWin: wins.length ? sum(wins.map(t => t.r)) / wins.length : 0,
    avgLoss: losses.length ? sum(losses.map(t => t.r)) / losses.length : 0,
    expectancy: n ? totalR / n : 0, totalR, pnl: won - lost, maxDraw,
    profitFactor: lost > 0 ? won / lost : null,
  };
}

// Better than random entries? Only says so past ENOUGH trades, and only past about 1.64 standard errors (1 in 20 by luck).
export function verdict(trades) {
  const withBase = trades.filter(t => t.base && t.base.n > 1), n = withBase.length;
  const gain = withBase.reduce((s, t) => s + t.r - t.base.mean, 0);
  const se = Math.sqrt(withBase.reduce((s, t) => s + t.base.sd ** 2, 0));
  const z = se ? gain / se : 0, edge = n ? gain / n : 0;
  if (n < ENOUGH) return { kind: 'early', n, need: ENOUGH - n, z, edge };
  return { kind: z >= 1.64 ? 'ahead' : z <= -1.64 ? 'behind' : 'luck', n, need: 0, z, edge };
}
