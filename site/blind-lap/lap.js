// lap.js — Blind Lap's screen, shared by /blind-lap/ and the dashboard board (boards/blind-lap.js), as spot.js is.
// Real candles, name and dates hidden, pretend money. He plans each trade before the next day shows, and the scoreboard
// holds him against random entries on the same charts. The maths is engine.mjs. Nothing here touches real money or a broker.
import { WARM, LAP_DAYS, START_CASH, ENOUGH, FEE, sma, read, ticket, enter, step, closeAt, randomEntries, stats, verdict } from './engine.js?v=d398c92f';

const DOC = '/api/velocity/doc/blind-lap', LS = 'velocity-blind-lap';
const O = 0, H = 1, L = 2, C = 3, V = 4;
const UP = '#45d483', DOWN = '#ff6b6b', ACC = '#f2760c', M20 = '#ffc24b', M50 = '#6ea8ff';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const cents = x => Math.round(x * 100) / 100;
const money = x => `$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const signed = x => `${x < 0 ? '−' : '+'}${money(x)}`;
const whole = x => `$${Math.round(x).toLocaleString('en-US')}`;
const rs = x => `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(2)}R`;
const pct = (x, d = 1) => `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(d)}%`;
const fresh = () => ({ v: 1, equity: START_CASH, refills: 0, setups: [], trades: [], laps: [], cur: null, seen: [], at: 0 });

const CSS = `
.b-lap{--up:${UP};--down:${DOWN};--acc:${ACC};color:var(--text,#eceef2);font-family:var(--font,inherit);font-variant-numeric:tabular-nums}
.b-lap *{box-sizing:border-box}
.b-lap button{font:inherit;color:inherit;cursor:pointer}
.b-lap button:focus-visible,.b-lap input:focus-visible,.b-lap select:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.b-lap .lp-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-bottom:12px}
.b-lap .lp-name{font-size:21px;font-weight:800;letter-spacing:-.01em}
.b-lap .lp-paper{font-size:12px;color:var(--dim,#a0a6b4);border:1px solid var(--line,#2a2e38);border-radius:99px;padding:3px 10px}
.b-lap .lp-tabs{display:flex;gap:4px;margin-left:auto}
.b-lap .lp-tabs button{background:none;border:0;border-bottom:2px solid transparent;padding:10px 12px;min-height:44px;color:var(--dim,#a0a6b4);font-size:14px}
.b-lap .lp-tabs button[aria-selected=true]{color:var(--text,#eceef2);border-bottom-color:var(--acc);font-weight:600}
.b-lap .lp-grid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:14px;align-items:start}
.b-lap .lp-card{background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:14px}
.b-lap .lp-card+.lp-card{margin-top:12px}
.b-lap .lp-h{font-size:12px;font-weight:600;color:var(--dim,#a0a6b4);margin:0 0 8px;letter-spacing:.02em}
.b-lap .lp-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-bottom:8px;font-size:13px;color:var(--dim,#a0a6b4)}
.b-lap .lp-bar b{color:var(--text,#eceef2);font-weight:650}
.b-lap .lp-chips{display:flex;flex-wrap:wrap;gap:6px}
.b-lap .lp-bar .lp-chips{margin-left:auto}
.b-lap .lp-chip{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:0 11px;min-height:36px;font-size:13px;color:var(--dim,#a0a6b4)}
.b-lap .lp-chip[aria-pressed=true]{background:rgba(242,118,12,.16);border-color:var(--acc);color:var(--text,#eceef2)}
.b-lap canvas{display:block;width:100%;height:var(--lap-chart,clamp(320px,58vh,620px));touch-action:pan-y;border-radius:8px}
.b-lap canvas.lp-grab{touch-action:none}
.b-lap .lp-ohlc{min-height:20px;font-size:12.5px;color:var(--dim,#a0a6b4);margin-top:6px}
.b-lap .lp-rows{display:grid;gap:7px;font-size:13.5px}
.b-lap .lp-rows div{display:flex;justify-content:space-between;gap:12px}
.b-lap .lp-rows span:first-child{color:var(--dim,#a0a6b4)}
.b-lap .lp-rows span:last-child{text-align:right}
.b-lap .lp-go{width:100%;min-height:48px;border-radius:10px;border:0;background:var(--acc);color:#14100b;font-weight:750;font-size:15px}
.b-lap .lp-go:disabled{opacity:.45;cursor:default}
.b-lap .lp-sec{width:100%;min-height:44px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);font-size:14px}
.b-lap .lp-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.b-lap .lp-side{min-height:52px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);font-weight:700;font-size:15px}
.b-lap .lp-side small{display:block;font-weight:400;font-size:11.5px;color:var(--dim,#a0a6b4)}
.b-lap .lp-f{display:block;font-size:12.5px;color:var(--dim,#a0a6b4);margin:12px 0 5px}
.b-lap input,.b-lap select{width:100%;min-height:44px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.25);color:var(--text,#eceef2);font:inherit;font-size:16px;padding:0 10px}
.b-lap select option{color:#111}
.b-lap .lp-sum{font-size:13.5px;line-height:1.5;margin:12px 0;padding:10px 12px;border-radius:9px;background:rgba(255,255,255,.04)}
.b-lap .lp-err{color:#ffb3a8;font-size:13.5px;margin:10px 0}
.b-lap .lp-note{font-size:13.5px;line-height:1.45;border-left:3px solid var(--acc);padding:6px 0 6px 10px;margin-bottom:12px}
.b-lap .lp-reveal h3{font-size:22px;margin:0 0 2px;letter-spacing:-.01em}
.b-lap .lp-reveal p{margin:0 0 12px;color:var(--dim,#a0a6b4);font-size:14px}
.b-lap .lp-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:0 0 4px}
.b-lap .lp-tile{background:rgba(255,255,255,.04);border-radius:10px;padding:10px 12px}
.b-lap .lp-tile b{display:block;font-size:20px;font-weight:750}
.b-lap .lp-tile span{font-size:12px;color:var(--dim,#a0a6b4)}
.b-lap .lp-verdict h3{font-size:24px;margin:0 0 6px;letter-spacing:-.01em}
.b-lap .lp-verdict p{margin:0;color:var(--dim,#a0a6b4);font-size:14.5px;line-height:1.5;max-width:62ch}
.b-lap .lp-meter{height:8px;border-radius:9px;background:rgba(255,255,255,.08);margin:12px 0 2px;overflow:hidden}
.b-lap .lp-meter i{display:block;height:100%;background:var(--acc)}
.b-lap table{width:100%;border-collapse:collapse;font-size:13.5px}
.b-lap th{font-weight:500;color:var(--dim,#a0a6b4);text-align:right;padding:6px 8px;font-size:12px}
.b-lap td{padding:9px 8px;text-align:right;border-top:1px solid rgba(255,255,255,.07)}
.b-lap th:first-child,.b-lap td:first-child{text-align:left}
.b-lap .lp-scroll{overflow-x:auto}
.b-lap .lp-j{padding:10px 0;border-top:1px solid rgba(255,255,255,.07);font-size:13.5px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px}
.b-lap .lp-j small{grid-column:1/-1;color:var(--dim,#a0a6b4);font-size:12.5px}
.b-lap .lp-how{font-size:14.5px;line-height:1.55;max-width:70ch}
.b-lap .lp-how h3{font-size:15px;margin:18px 0 4px}
.b-lap .lp-how h3:first-child{margin-top:0}
.b-lap .lp-how p{margin:0 0 8px;color:var(--dim,#a0a6b4)}
.b-lap .lp-eq{display:block;width:100%;height:110px}
@media (min-width:981px){.b-lap .lp-grid>:first-child{position:sticky;top:0}}
@media (max-width:980px){.b-lap .lp-grid{grid-template-columns:minmax(0,1fr)}.b-lap canvas{height:340px}}
@media (max-width:520px){.b-lap .lp-tabs{margin-left:0;width:100%}.b-lap .lp-tabs button{flex:1}}
`;

export function mountLap(el, { readOnly = false, as = null } = {}) {
  if (!document.getElementById('b-lap')) { const st = document.createElement('style'); st.id = 'b-lap'; st.textContent = CSS; document.head.append(st); }
  const base = new URL('./', import.meta.url);
  const docUrl = DOC + (as ? `?as=${encodeURIComponent(as)}` : '');
  let S = fresh(), bars = null, tab = readOnly ? 'score' : 'lap', plan = null, note = '', err = '', saveState = '', saveTimer = null;
  let zoom = window.innerWidth < 600 ? 60 : 120, drawing = false, hover = null, drag = null, canvas = null, ro = null, manifest = null, busy = false;
  el.innerHTML = '<div class="b-lap"><p style="color:var(--dim)">Opening…</p></div>';
  const root = el.firstElementChild;

  // ── saved state: every move is saved, so a bad trade cannot be refreshed away ──
  function save() {
    if (readOnly) return;
    S.at = Date.now(); store.set(LS, JSON.stringify(S));
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const r = await fetch(DOC, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: S }), redirect: 'manual' });
        saveState = r.ok ? '' : 'Not saved to your account yet. It will try again on your next move.';
      } catch { saveState = 'Not saved to your account yet. It will try again on your next move.'; }
      const m = root.querySelector('[data-save]'); if (m) m.textContent = saveState;
    }, 700);
  }
  async function load() {
    let remote = null, local = null;
    try { const r = await fetch(docUrl, { cache: 'no-store' }); if (r.ok) { const j = await r.json(); remote = j.data || j; } } catch {}
    if (!readOnly) try { local = JSON.parse(store.get(LS) || 'null'); } catch {}
    const pick = [remote, local].filter(d => d && d.v === 1).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
    if (pick) S = { ...fresh(), ...pick };
    manifest = await fetch(new URL('lap.json', base)).then(r => r.json());
  }

  // ── a lap ──
  async function chart(cur) {
    const raw = await fetch(new URL(`charts/${cur.chart}.json`, base)).then(r => r.json());
    return raw.map(b => [cents(b[O] * cur.scale), cents(b[H] * cur.scale), cents(b[L] * cur.scale), cents(b[C] * cur.scale), b[V]]);
  }
  async function newLap() {
    const recent = new Set(S.seen.slice(-12));
    const pool = manifest.charts.filter(c => !recent.has(c.id) && c.days > WARM + LAP_DAYS + 2);
    const c = pool[Math.floor(Math.random() * pool.length)];
    const d0 = WARM + Math.floor(Math.random() * (c.days - WARM - LAP_DAYS - 1));
    const raw = await fetch(new URL(`charts/${c.id}.json`, base)).then(r => r.json());
    const level = Math.exp(Math.log(20) + Math.random() * Math.log(20));   // $20 to $400, whatever the real price was
    S.seen = [...S.seen, c.id].slice(-40);
    S.cur = { chart: c.id, d0, day: 0, scale: level / raw[d0][C], lines: [], open: null, pending: null, closing: false, here: [], reveal: null, n: S.laps.length + 1 };
    bars = await chart(S.cur);
    plan = null; note = ''; err = '';
    save();
  }
  const today = () => S.cur.d0 + S.cur.day;

  function record(t) {
    const stopPct = Math.abs(t.entry - t.stop) / t.entry, targetPct = Math.abs(t.target - t.entry) / t.entry;
    const b = randomEntries(bars, S.cur.d0 + 1, S.cur.d0 + LAP_DAYS, stopPct, targetPct, 200, (S.cur.chart * 7919 + t.day * 31) >>> 0);
    const row = { lap: S.cur.n, side: t.side, setup: t.setup, why: t.why, riskPct: t.riskPct, rr: +t.rr.toFixed(2), shares: t.shares, entry: cents(t.entry), exit: cents(t.exit), stop: t.stop, target: t.target,
      reason: t.reason, pnl: cents(t.pnl), r: +t.r.toFixed(3), days: t.exitDay - t.day + 1, base: { mean: +b.mean.toFixed(3), sd: +b.sd.toFixed(3), n: b.n }, equity: cents(S.equity + t.pnl) };
    S.equity = row.equity; S.trades.push(row); S.cur.here.push(S.trades.length - 1);
    const what = { stop: 'Stopped out', target: 'Target hit', closed: 'You closed it', end: 'The lap ended' }[t.reason];
    note = `${what} at ${money(t.exit)}. ${signed(t.pnl)}, ${rs(t.r)}.`;
  }

  // One trading day, in the order it happens: the open fills any order, then the day runs against the stop and target.
  function nextDay() {
    const c = S.cur, i = today() + 1, b = bars[i];
    note = '';
    if (c.pending) {
      const t = enter(c.pending, b, i); c.pending = null;
      if (t.cancelled) note = `It opened at ${money(t.open)}, already past your stop or target, so the order was cancelled.`;
      else { c.open = t; note = `Filled at ${money(t.entry)}.`; }
    }
    if (c.open && c.closing) { const t = closeAt(c.open, b[O], 'closed', i); c.open = null; c.closing = false; record(t); }
    if (c.open) { const t = step(c.open, b, i); if (t.exit != null) { c.open = null; record(t); } else c.open = t; }
    c.day++;
    if (c.day >= LAP_DAYS) return finish();
    save();
  }
  async function finish() {
    const c = S.cur, i = today();
    if (c.open) { const t = closeAt(c.open, bars[i][C], 'end', i); c.open = null; record(t); }
    c.pending = null;
    const hold = (100 * (bars[i][C] - bars[c.d0][C])) / bars[c.d0][C];
    const trades = c.here.map(k => S.trades[k]), pnl = trades.reduce((s, t) => s + t.pnl, 0);
    let who = {};
    try { const r = await fetch(new URL(`reveal/${c.chart}.json`, base)).then(x => x.json()); who = { ticker: r.ticker, name: r.name, from: r.dates[c.d0 + 1], to: r.dates[i] }; } catch {}
    c.reveal = { ...who, hold, pnl, count: trades.length, pctOf: (100 * pnl) / (S.equity - pnl || 1) };
    S.laps.push({ n: c.n, ticker: who.ticker || '?', from: who.from || '', to: who.to || '', hold: +hold.toFixed(2), pnl: cents(pnl), count: trades.length });
    if (S.equity < 1000) { S.equity = START_CASH; S.refills++; note = 'That account is finished, so here is a new $10,000. The record below keeps all of it.'; }
    save();
  }

  // ── the chart ──
  function draw() {
    if (!canvas || !bars || !S.cur) return;
    const dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const last = today(), first = Math.max(0, last - zoom + 1), axis = 62, vh = Math.round(h * 0.17), ph = h - vh - 22, n = last - first + 1;
    const cw = (w - axis) / (n + 1), shown = bars.slice(first, last + 1), c = S.cur;
    const levels = [...c.lines, ...(c.open ? [c.open.stop, c.open.target] : []), ...(c.pending ? [c.pending.stop, c.pending.target] : []), ...(plan ? [plan.stop, plan.target].filter(x => x > 0) : [])];
    let lo = Math.min(...shown.map(b => b[L]), ...levels), hi = Math.max(...shown.map(b => b[H]), ...levels);
    const pad = (hi - lo) * 0.05 || 1; lo -= pad; hi += pad;
    const y = p => 8 + ((hi - p) / (hi - lo)) * (ph - 8), x = i => (i - first + 0.5) * cw;
    g.font = '11px system-ui,sans-serif'; g.textBaseline = 'middle';
    // price grid
    const step10 = (hi - lo) / 5, mag = 10 ** Math.floor(Math.log10(step10)), nice = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= step10);
    for (let p = Math.ceil(lo / nice) * nice; p < hi; p += nice) {
      g.strokeStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(0, y(p)); g.lineTo(w - axis, y(p)); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText(p.toFixed(nice < 1 ? 2 : 0), w - axis + 6, y(p));
    }
    // volume, faint, along the bottom
    const vmax = Math.max(...shown.map(b => b[V]), 1);
    shown.forEach((b, k) => { const hh = (b[V] / vmax) * vh; g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x(first + k) - cw * 0.35, h - 22 - hh, Math.max(1, cw * 0.7), hh); });
    // candles: an up day is hollow and a down day is solid, so they read without the colours
    shown.forEach((b, k) => {
      const X = x(first + k), up = b[C] >= b[O], col = up ? UP : DOWN, top = y(Math.max(b[O], b[C])), bot = y(Math.min(b[O], b[C])), bw = Math.max(1, cw * 0.66);
      g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(X, y(b[H])); g.lineTo(X, top); g.moveTo(X, bot); g.lineTo(X, y(b[L])); g.stroke();
      if (up && bw >= 3) g.strokeRect(X - bw / 2, top, bw, Math.max(1, bot - top));
      else { g.fillStyle = col; g.fillRect(X - bw / 2, top, bw, Math.max(1, bot - top)); }
    });
    // moving averages
    const closes = bars.slice(0, last + 1).map(b => b[C]);
    [[20, M20], [50, M50]].forEach(([d, col]) => {
      const m = sma(closes, d); g.strokeStyle = col; g.lineWidth = 1.4; g.beginPath(); let on = false;
      for (let i = first; i <= last; i++) { if (m[i] == null) continue; on ? g.lineTo(x(i), y(m[i])) : g.moveTo(x(i), y(m[i])); on = true; }
      g.stroke();
    });
    // levels carry their name in words, not only a colour
    const level = (p, col, label, dash) => {
      if (!(p > lo && p < hi)) return;
      g.strokeStyle = col; g.lineWidth = 1.2; g.setLineDash(dash || []); g.beginPath(); g.moveTo(0, y(p)); g.lineTo(w - axis, y(p)); g.stroke(); g.setLineDash([]);
      const t = `${label} ${p.toFixed(2)}`, tw = g.measureText(t).width + 10;
      g.fillStyle = 'rgba(11,13,18,.88)'; g.fillRect(4, y(p) - 9, tw, 18); g.fillStyle = col; g.fillText(t, 9, y(p));
    };
    c.lines.forEach(p => level(p, 'rgba(255,255,255,.65)', 'line', [5, 4]));
    const act = c.open || c.pending || plan;
    if (act) { level(act.stop, DOWN, 'stop', [3, 3]); level(act.target, UP, 'target', [3, 3]); }
    if (c.open) level(c.open.entry, ACC, c.open.side === 'long' ? 'long from' : 'short from');
    // the lap so far, and the crosshair
    if (c.d0 >= first) { g.strokeStyle = 'rgba(242,118,12,.5)'; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(x(c.d0) + cw / 2, 0); g.lineTo(x(c.d0) + cw / 2, h - 22); g.stroke(); g.setLineDash([]); }
    g.fillStyle = 'rgba(255,255,255,.5)'; g.textAlign = 'center';
    let room = Infinity;   // right to left, skipping any label that would run into the last one drawn
    for (let i = last; i >= first; i -= Math.ceil(n / 5)) {
      const X = Math.min(x(i), w - axis - 26), t = i > c.d0 ? `day ${i - c.d0}` : i === c.d0 ? 'lap start' : `${i - c.d0}`;
      if (X + g.measureText(t).width / 2 + 10 < room) { g.fillText(t, X, h - 9); room = X - g.measureText(t).width / 2; }
    }
    g.textAlign = 'left';
    if (hover != null && hover >= first && hover <= last) { g.strokeStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x(hover), 0); g.lineTo(x(hover), h - 22); g.stroke(); }
    canvas._y = y; canvas._p = py => hi - ((py - 8) / (ph - 8)) * (hi - lo); canvas._i = px => Math.min(last, Math.max(first, first + Math.floor(px / cw)));
    const box = root.querySelector('[data-ohlc]');
    if (box) {
      const i = hover != null && hover >= first && hover <= last ? hover : last, b = bars[i], ch = i ? (100 * (b[C] - bars[i - 1][C])) / bars[i - 1][C] : 0;
      box.textContent = `${i > c.d0 ? `Day ${i - c.d0}` : i === c.d0 ? 'Lap start' : `${c.d0 - i} days before`} · open ${b[O].toFixed(2)} · high ${b[H].toFixed(2)} · low ${b[L].toFixed(2)} · close ${b[C].toFixed(2)} · ${pct(ch)}`;
    }
  }
  function bindCanvas() {
    canvas = root.querySelector('canvas'); if (!canvas) return;
    ro?.disconnect(); ro = new ResizeObserver(draw); ro.observe(canvas);
    const at = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    canvas.addEventListener('pointerdown', e => {
      if (!canvas._y) return;
      const p = at(e);
      if (plan && !drawing) for (const k of ['stop', 'target']) if (plan[k] > 0 && Math.abs(canvas._y(plan[k]) - p.y) < 16) { drag = k; canvas.setPointerCapture(e.pointerId); return; }
      if (drawing) {
        const near = S.cur.lines.findIndex(v => Math.abs(canvas._y(v) - p.y) < 12);
        if (near >= 0) S.cur.lines.splice(near, 1); else S.cur.lines.push(cents(canvas._p(p.y)));
        save(); draw();
      }
    });
    canvas.addEventListener('pointermove', e => {
      if (!canvas._i) return;
      const p = at(e);
      if (drag) { plan[drag] = cents(canvas._p(p.y)); const f = root.querySelector(`[data-f=${drag}]`); if (f) f.value = plan[drag].toFixed(2); summary(); draw(); return; }
      hover = canvas._i(p.x); draw();
    });
    canvas.addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('pointerleave', () => { if (!drag) { hover = null; draw(); } });
  }

  // ── the screens ──
  function paint() {
    root.innerHTML = `<div class="lp-top"><span class="lp-name">Blind Lap</span><span class="lp-paper">Pretend money</span>
      <div class="lp-tabs" role="tablist">${readOnly ? '' : `<button role="tab" data-tab="lap" aria-selected="${tab === 'lap'}">Lap</button>`}<button role="tab" data-tab="score" aria-selected="${tab === 'score'}">Scoreboard</button><button role="tab" data-tab="how" aria-selected="${tab === 'how'}">How it works</button></div></div>
      <div data-body>${tab === 'lap' ? lapHtml() : tab === 'score' ? scoreHtml() : howHtml()}</div>`;
    canvas = null;
    if (tab === 'lap' && S.cur) { bindCanvas(); draw(); }
    if (tab === 'score') drawEquity();
  }
  function lapHtml() {
    const c = S.cur;
    if (!c) return `<div class="lp-card lp-how"><h3>Think you can read a chart?</h3>
      <p>You get a real chart from the last 16 years with the name and the dates hidden. Study it, plan a trade, and step forward one day at a time. You cannot see tomorrow and you cannot undo today.</p>
      <p>When the lap ends you find out what it was. After ${ENOUGH} trades, the scoreboard says whether your reads beat random entries on the same charts.</p>
      <button class="lp-go" data-a="new" style="margin-top:6px">Start with ${whole(S.equity)}</button></div>`;
    if (c.reveal) return `<div class="lp-grid"><div class="lp-card">${chartHtml()}</div><div>${revealHtml()}</div></div>`;
    return `<div class="lp-grid"><div class="lp-card">${chartHtml()}</div><div>
      ${note ? `<div class="lp-note" role="status">${esc(note)}</div>` : ''}
      <div class="lp-card" data-side>${sideHtml()}</div>
      <div class="lp-card">${readHtml()}</div></div></div>`;
  }
  function chartHtml() {
    const c = S.cur;
    return `<div class="lp-bar"><span>Lap ${c.n}</span><b>${c.reveal ? 'Finished' : `Day ${c.day} of ${LAP_DAYS}`}</b><span>Account <b>${money(S.equity)}</b></span>
      <span style="color:${M20}">20-day</span><span style="color:${M50}">50-day</span>
      <span class="lp-chips">${[60, 120, 250].map(z => `<button class="lp-chip" data-z="${z}" aria-pressed="${zoom === z}">${z}</button>`).join('')}${c.reveal ? '' : `<button class="lp-chip" data-a="line" aria-pressed="${drawing}">Draw a line</button>`}</span></div>
      <canvas role="img" aria-label="Candlestick chart of the hidden stock so far"></canvas><div class="lp-ohlc" data-ohlc></div><div class="lp-ohlc" data-save>${esc(saveState)}</div>`;
  }
  function readHtml() {
    const f = read(bars, today());
    const trend = f.aboveM50 == null ? 'Not enough days yet' : `${f.aboveM50 ? 'Above' : 'Below'} its 50-day average, which is ${f.m50Rising ? 'rising' : 'falling'}`;
    return `<p class="lp-h">The read, at today's close</p><div class="lp-rows">
      <div><span>Today</span><span>${pct(f.change)} to ${money(f.close)}</span></div>
      <div><span>Trend</span><span>${trend}</span></div>
      <div><span>20-day high</span><span>${pct(f.fromHigh)} from it</span></div>
      <div><span>20-day low</span><span>${pct(f.fromLow)} from it</span></div>
      <div><span>Typical day</span><span>${money(f.atr)} (${f.atrPct.toFixed(1)}%)</span></div>
      <div><span>RSI (up-day strength)</span><span>${f.rsi == null ? '' : f.rsi.toFixed(0)} of 100</span></div>
      <div><span>Volume</span><span>${f.volRatio == null ? '' : f.volRatio.toFixed(1)}× its average</span></div></div>`;
  }
  function sideHtml() {
    const c = S.cur;
    const days = `<div class="lp-two" style="margin-top:12px"><button class="lp-go" data-a="next">Next day</button><button class="lp-sec" data-a="five">5 days</button></div>`;
    if (c.open) {
      const now = bars[today()][C], t = c.open, un = (t.side === 'long' ? now - t.entry : t.entry - now) * t.shares, r = un / (Math.abs(t.entry - t.stop) * t.shares);
      return `<p class="lp-h">In a trade</p><div class="lp-rows">
        <div><span>${t.side === 'long' ? 'Long' : 'Short'}</span><span>${t.shares} shares from ${money(t.entry)}</span></div>
        <div><span>Stop</span><span>${money(t.stop)}</span></div><div><span>Target</span><span>${money(t.target)}</span></div>
        <div><span>Right now</span><span><b>${signed(un)}</b> (${rs(r)})</span></div><div><span>Your reason</span><span>${esc(t.setup)}</span></div></div>
        ${c.closing ? '<p class="lp-sum">Closing at the next open.</p>' : '<button class="lp-sec" data-a="close" style="margin-top:12px">Close at the next open</button>'}${days}`;
    }
    if (c.pending) return `<p class="lp-h">Order in</p><p class="lp-sum" style="margin-top:0">${c.pending.side === 'long' ? 'Buying' : 'Shorting'} ${c.pending.shares} shares at the next open. Stop ${money(c.pending.stop)}, target ${money(c.pending.target)}.</p><button class="lp-sec" data-a="cancel">Cancel it</button>${days}`;
    if (plan) return planHtml();
    return `<p class="lp-h">What do you see?</p><div class="lp-two"><button class="lp-side" data-side-pick="long">Long<small>it goes up from here</small></button><button class="lp-side" data-side-pick="short">Short<small>it goes down from here</small></button></div>
      <p class="lp-sum">Or do nothing. Sitting out is a real decision, and it costs nothing.</p>
      <div class="lp-two"><button class="lp-go" data-a="next">Next day</button><button class="lp-sec" data-a="five">5 days</button></div>`;
  }
  function planHtml() {
    const sets = S.setups.map(s => `<option${plan.setup === s ? ' selected' : ''}>${esc(s)}</option>`).join('');
    return `<p class="lp-h">Plan: ${plan.side === 'long' ? 'long' : 'short'}, before you see tomorrow</p>
      <label class="lp-f" for="lp-stop">Stop: where you admit you were wrong. Drag it on the chart, or:</label>
      <input id="lp-stop" data-f="stop" type="number" step="0.01" inputmode="decimal" value="${plan.stop ? plan.stop.toFixed(2) : ''}">
      <div class="lp-chips" style="margin-top:6px">${[1, 1.5, 2, 3].map(k => `<button class="lp-chip" data-stop="${k}">${k}× a typical day</button>`).join('')}</div>
      <label class="lp-f" for="lp-target">Target: where you take the win</label>
      <input id="lp-target" data-f="target" type="number" step="0.01" inputmode="decimal" value="${plan.target ? plan.target.toFixed(2) : ''}">
      <div class="lp-chips" style="margin-top:6px">${[1, 2, 3].map(k => `<button class="lp-chip" data-rr="${k}">${k}:1</button>`).join('')}</div>
      <span class="lp-f">How much of the account to risk</span>
      <div class="lp-chips">${[0.5, 1, 2, 5].map(k => `<button class="lp-chip" data-risk="${k}" aria-pressed="${plan.riskPct === k}">${k}%</button>`).join('')}</div>
      <label class="lp-f" for="lp-setup">Your reason, named. The scoreboard tracks each one.</label>
      ${S.setups.length ? `<select id="lp-setup" data-f="setup">${sets}<option value="__new"${plan.typing ? ' selected' : ''}>A new one…</option></select>` : ''}
      ${!S.setups.length || plan.typing ? `<input ${S.setups.length ? 'style="margin-top:6px"' : 'id="lp-setup"'} data-f="newsetup" maxlength="40" placeholder="Bounce off support, breakout…" value="${esc(plan.newsetup || '')}">` : ''}
      <label class="lp-f" for="lp-why">What you see, in one line</label>
      <input id="lp-why" data-f="why" maxlength="140" value="${esc(plan.why || '')}">
      <div data-sum>${summaryHtml()}</div>
      <div class="lp-two"><button class="lp-go" data-a="place" ${planReady().ok ? '' : 'disabled'}>Place it</button><button class="lp-sec" data-a="drop">Never mind</button></div>`;
  }
  function planTicket() { return ticket({ side: plan.side, price: bars[today()][C], stop: plan.stop, target: plan.target, riskPct: plan.riskPct, equity: S.equity }); }
  function planReady() { const t = planTicket(), name = (plan.typing || !S.setups.length ? plan.newsetup : plan.setup) || ''; return { t, name: name.trim(), ok: !t.error && !!name.trim() }; }
  function summaryHtml() {
    const { t, name } = planReady();
    if (t.error) return `<p class="lp-err">${esc(t.error)}</p>`;
    return `<p class="lp-sum">${plan.side === 'long' ? 'Buy' : 'Short'} <b>${t.shares} shares</b>, about ${whole(t.position)}${t.capped ? ', all the cash you have' : ''}. If the stop hits you lose about <b>${whole(t.risk)}</b>. If the target hits you make about <b>${whole(t.risk * t.rr)}</b>. At ${t.rr.toFixed(1)}:1 you only need to be right <b>${t.breakEven.toFixed(0)}%</b> of the time to break even.${name ? '' : ' Name your reason to place it.'}</p>`;
  }
  function summary() {
    const s = root.querySelector('[data-sum]'); if (s) s.innerHTML = summaryHtml();
    const b = root.querySelector('[data-a=place]'); if (b) b.disabled = !planReady().ok;
  }
  function revealHtml() {
    const r = S.cur.reveal, hold = r.hold;
    return `<div class="lp-card lp-reveal"><p class="lp-h">It was</p><h3>${esc(r.name || 'A hidden chart')}</h3><p>${r.ticker && r.ticker !== r.name ? `${esc(r.ticker)} · ` : ''}${r.from ? `${esc(r.from)} to ${esc(r.to)}` : ''}</p>
      ${note ? `<div class="lp-note" role="status">${esc(note)}</div>` : ''}
      <div class="lp-tiles"><div class="lp-tile"><b>${r.count ? signed(r.pnl) : '$0.00'}</b><span>you, ${r.count} trade${r.count === 1 ? '' : 's'}</span></div><div class="lp-tile"><b>${pct(hold)}</b><span>just holding the whole lap</span></div></div>
      <button class="lp-go" data-a="new" style="margin-top:12px">Next lap</button><button class="lp-sec" data-tab="score" style="margin-top:8px">Scoreboard</button></div>`;
  }
  function scoreHtml() {
    const s = stats(S.trades), v = verdict(S.trades);
    const you = s.expectancy, base = S.trades.length ? S.trades.reduce((a, t) => a + (t.base?.mean || 0), 0) / S.trades.length : 0;
    const say = {
      early: [`${v.n} of ${ENOUGH} trades. Too early to say.`, `Anyone can have a good ten trades. So far you average ${rs(you)} a trade and random entries on the same charts average ${rs(base)}. Keep the same reasons going and this will have an answer.`],
      ahead: ['You are beating random entries.', `Over ${v.n} trades you average ${rs(v.edge)} more than a coin flip with your stops. Luck does that about 1 time in 20, so the real test is doing it again over your next ${ENOUGH}.`],
      luck: ['Too close to call against random entries.', `Over ${v.n} trades you are ${Math.abs(v.edge).toFixed(2)}R a trade ${v.edge < 0 ? 'behind' : 'ahead of'} a coin flip with your stops. That gap is small enough to be luck. Check the table below: one of your reasons may be carrying the others.`],
      behind: ['Random entries are beating this.', `Over ${v.n} trades, a coin flip with your stops does ${rs(-v.edge)} a trade better. That is worth knowing with pretend money. Check the table below for which reason is costing you.`],
    }[v.kind];
    const rows = [...new Set(S.trades.map(t => t.setup))].map(name => { const ts = S.trades.filter(t => t.setup === name), q = stats(ts), w = verdict(ts); return { name, q, w }; }).sort((a, b) => b.q.n - a.q.n);
    const laps = S.laps.length, holdAvg = laps ? S.laps.reduce((a, l) => a + l.hold, 0) / laps : 0;
    return `<div class="lp-card lp-verdict"><h3>${esc(say[0])}</h3><p>${esc(say[1])}</p>${v.kind === 'early' ? `<div class="lp-meter" role="img" aria-label="${v.n} of ${ENOUGH} trades"><i style="width:${(100 * v.n) / ENOUGH}%"></i></div>` : ''}</div>
      <div class="lp-card"><div class="lp-tiles">
        <div class="lp-tile"><b>${money(S.equity)}</b><span>account, from ${whole(START_CASH)}${S.refills ? ` · ${S.refills} new account${S.refills === 1 ? '' : 's'}` : ''}</span></div>
        <div class="lp-tile"><b>${s.n ? `${s.winRate.toFixed(0)}%` : '–'}</b><span>win rate, ${s.wins} of ${s.n}</span></div>
        <div class="lp-tile"><b>${s.n ? rs(s.expectancy) : '–'}</b><span>average per trade</span></div>
        <div class="lp-tile"><b>${s.n ? `${rs(s.avgWin)} / ${rs(s.avgLoss)}` : '–'}</b><span>average win / loss</span></div>
        <div class="lp-tile"><b>${s.n ? money(s.maxDraw) : '–'}</b><span>worst drop from a peak</span></div>
        <div class="lp-tile"><b>${laps ? pct(holdAvg) : '–'}</b><span>holding each chart, per lap</span></div></div>
        ${S.trades.length > 1 ? '<canvas class="lp-eq" data-eq role="img" aria-label="Your account after each trade" style="height:110px;margin-top:12px"></canvas>' : ''}</div>
      ${rows.length ? `<div class="lp-card"><p class="lp-h">By reason</p><div class="lp-scroll"><table><thead><tr><th>Reason</th><th>Trades</th><th>Win rate</th><th>Average</th><th>Against random</th></tr></thead><tbody>
        ${rows.map(({ name, q, w }) => `<tr><td>${esc(name)}</td><td>${q.n}</td><td>${q.winRate.toFixed(0)}%</td><td>${rs(q.expectancy)}</td><td>${w.kind === 'early' ? `${w.need} more to say` : w.kind === 'ahead' ? 'ahead' : w.kind === 'behind' ? 'behind' : 'too close'}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
      ${S.trades.length ? `<div class="lp-card"><p class="lp-h">Your trades, newest first</p>${S.trades.slice(-40).reverse().map(t => `<div class="lp-j"><span>${t.side === 'long' ? 'Long' : 'Short'} · ${esc(t.setup)} · lap ${t.lap}</span><b>${signed(t.pnl)} (${rs(t.r)})</b>${t.why ? `<small>${esc(t.why)}</small>` : ''}</div>`).join('')}</div>` : '<div class="lp-card"><p style="margin:0;color:var(--dim,#a0a6b4)">No trades yet.</p></div>'}`;
  }
  function drawEquity() {
    const cv = root.querySelector('[data-eq]'); if (!cv) return;
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ys = [START_CASH, ...S.trades.map(t => t.equity)], lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
    const X = i => (i / (ys.length - 1)) * (w - 2) + 1, Y = v => 8 + ((hi - v) / span) * (h - 16);
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, Y(START_CASH)); g.lineTo(w, Y(START_CASH)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = ACC; g.lineWidth = 2; g.beginPath(); ys.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.stroke();
  }
  function howHtml() {
    return `<div class="lp-card lp-how">
      <h3>Why the name and dates are hidden</h3><p>If you can see it is Nvidia in 2023, you already know what happens next. Hidden, the only thing you have is the chart, which is the skill you are testing. Prices are shifted too, so the level gives nothing away.</p>
      <h3>R: the one number that matters</h3><p>R is what you planned to lose. Risk $100 and make $300 and that trade is +3R. Lose your $100 and it is −1R. It lets a small trade and a big trade count the same, so a lucky big bet cannot hide a bad method.</p>
      <h3>Break-even is a ratio</h3><p>If you win ${'$'}3 for every ${'$'}1 you risk, you need to be right 1 time in 4: 1 ÷ (1 + 3) = 25%. At 1:1 you need 50%. People obsess over win rate, but a trader who is right 35% of the time at 3:1 beats one who is right 60% of the time at 1:2.</p>
      <h3>Why random entries are the test</h3><p>Every time you trade, the scoreboard runs 200 coin-flip trades on the same chart with your stop and target distances. Stops and targets can make a method look good by themselves. Whatever you beat that by is what your reading added.</p>
      <h3>Why ${ENOUGH} trades</h3><p>Ten good trades in a row happens to people with no method at all. Past ${ENOUGH}, luck starts to thin out, and the scoreboard only speaks up when your lead is big enough that luck would do it about 1 time in 20.</p>
      <h3>How the fills work</h3><p>Orders fill at the next open, because nobody trades a close they have only just seen. Each fill is ${(FEE * 100).toFixed(2)}% worse than the price. If it gaps through your stop you get the gap, not your stop. If one day touches both your stop and your target, it counts as the stop, because a daily candle cannot say which came first.</p>
      <h3>What this leaves out</h3><p>Taxes. Companies that went under and left the market, so this list is kinder than real life. Trading during the day. And the big one: how it feels when the money is real. Everyone reads a chart better when it costs nothing.</p>
      <p>This is pretend money from start to finish.</p></div>`;
  }

  // ── what he does ──
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || busy) return;
    const d = b.dataset, c = S.cur;
    if (d.tab) { tab = d.tab; return paint(); }
    if (d.z) { zoom = +d.z; root.querySelectorAll('[data-z]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return draw(); }
    if (d.sidePick) {
      const close = bars[today()][C], a = read(bars, today()).atr, sign = d.sidePick === 'long' ? 1 : -1;
      plan = { side: d.sidePick, stop: cents(close - sign * 2 * a), target: cents(close + sign * 4 * a), riskPct: 1, setup: S.setups[S.setups.length - 1] || '', newsetup: '', typing: false, why: '' };
      return paint();
    }
    if (d.stop && plan) { const close = bars[today()][C], a = read(bars, today()).atr; plan.stop = cents(close - (plan.side === 'long' ? 1 : -1) * d.stop * a); root.querySelector('[data-f=stop]').value = plan.stop.toFixed(2); summary(); return draw(); }
    if (d.rr && plan) { const close = bars[today()][C]; plan.target = cents(close + (plan.side === 'long' ? 1 : -1) * d.rr * Math.abs(close - plan.stop)); root.querySelector('[data-f=target]').value = plan.target.toFixed(2); summary(); return draw(); }
    if (d.risk && plan) { plan.riskPct = +d.risk; root.querySelectorAll('[data-risk]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return summary(); }
    switch (d.a) {
      case 'new': busy = true; try { await newLap(); tab = 'lap'; paint(); } finally { busy = false; } return;
      case 'line': drawing = !drawing; b.setAttribute('aria-pressed', String(drawing)); canvas?.classList.toggle('lp-grab', drawing || !!plan); return;
      case 'next': busy = true; try { await Promise.resolve(nextDay()); paint(); } finally { busy = false; } return;
      case 'five': busy = true; try {
        for (let k = 0; k < 5 && S.cur && !S.cur.reveal; k++) { const had = S.trades.length, was = !!S.cur.open, waiting = !!S.cur.pending; await Promise.resolve(nextDay()); if (S.trades.length !== had || was !== !!S.cur.open || waiting !== !!S.cur.pending) break; }
        paint(); } finally { busy = false; } return;
      case 'close': c.closing = true; save(); return paint();
      case 'cancel': c.pending = null; save(); return paint();
      case 'drop': plan = null; return paint();
      case 'place': {
        const { t, name, ok } = planReady(); if (!ok) return;
        if (!S.setups.includes(name)) S.setups.push(name);
        c.pending = { ...t, setup: name, why: (plan.why || '').trim() };
        plan = null; note = ''; save(); return paint();
      }
    }
  });
  root.addEventListener('input', e => {
    const k = e.target.dataset.f; if (!k || !plan) return;
    if (k === 'stop' || k === 'target') { plan[k] = +e.target.value; summary(); draw(); return; }
    if (k === 'setup') { plan.typing = e.target.value === '__new'; plan.setup = plan.typing ? '' : e.target.value; root.querySelector('[data-side]').innerHTML = planHtml(); return; }
    if (k === 'newsetup') { plan.newsetup = e.target.value; return summary(); }
    if (k === 'why') plan.why = e.target.value;
  });

  (async () => {
    try { await load(); if (S.cur) bars = await chart(S.cur); paint(); }
    catch { root.innerHTML = '<p style="color:var(--dim,#a0a6b4)">Blind Lap could not open. Reload to try again.</p>'; }
  })();
}
