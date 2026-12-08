// spot.js — Spot a car, the one screen behind both doors: the Spot tab on /velocity-x/ and the Spot button on the
// Velocity.X board on his dashboard (web/home-next/vr/boards/velocity-x.js). build-velocity-x-app.py publishes it beside
// the page as /velocity-x/spot.js. The server half is server/routes/spot.py.
//
// The photo is redrawn on a canvas before it leaves the phone: that sizes it for reading and sheds the GPS a phone writes
// into every picture. Nothing lives on the device, like the rest of the app.
//
// "Take a photo" is a real viewfinder (getUserMedia), not <input capture>. That attribute is a hint: computers and plenty of
// phone browsers ignore it and open the file picker, which is exactly what Colton got on 6 Nov. The hint survives only as
// the fallback for a browser with no camera API at all.
//
//   mountSpot(el, { get, readOnly, newTab })
//     get       (url) => parsed JSON or null. The board's ctx.get, so Colton's read-only look reads Jax's spots.
//     readOnly  no camera, no confirm, no remove
//     newTab    open the Garage in a new tab (the board); the page's own tab otherwise
const API = '/api/velocity';
const LONGEST_EDGE = 1568;
const CSS = `
.vs{--vs-o:#ff6a00;--vs-tx:#eceef2;--vs-mu:#9aa0ae;--vs-ln:rgba(255,255,255,.14);--vs-pn:rgba(255,255,255,.05);color:var(--vs-tx);font-size:15px;line-height:1.5;text-align:left}
.vs *{box-sizing:border-box}
.vs h3{font-size:21px;line-height:1.15;letter-spacing:-.02em;font-weight:800;margin:2px 0 3px}
.vs .vs-k{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:var(--vs-o)}
.vs .vs-m{color:var(--vs-mu);font-size:13.5px}
.vs .vs-h{font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:700;color:var(--vs-mu);margin:18px 0 8px}
.vs-card{border:1px solid var(--vs-ln);background:var(--vs-pn);border-radius:14px;padding:14px;margin-top:12px}
.vs-cap{border:1px dashed var(--vs-ln);border-radius:16px;padding:22px 16px;text-align:center}
.vs-cap p{margin:0 0 14px;color:var(--vs-mu)}
.vs-big{font-size:22px;font-weight:800;letter-spacing:-.02em;margin:0 0 4px}
.vs-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;padding:0 16px;border-radius:12px;border:1px solid var(--vs-ln);background:var(--vs-pn);color:var(--vs-tx);font:inherit;font-weight:700;cursor:pointer;text-decoration:none;margin-top:8px;position:relative;overflow:hidden}
.vs-btn.go{background:var(--vs-o);border-color:var(--vs-o);color:#140a02;font-weight:800}
.vs-btn:hover{border-color:var(--vs-o)}
.vs-btn:focus-within,.vs-btn:focus-visible{outline:2px solid var(--vs-o);outline-offset:2px}
.vs-btn input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}
.vs-shot{position:relative;border-radius:14px;overflow:hidden;background:#000;line-height:0}
.vs-shot img{display:block;width:100%;max-height:52vh;object-fit:contain}
.vs-sweep{position:absolute;left:0;right:0;height:26%;top:-26%;background:linear-gradient(180deg,transparent,rgba(255,106,0,.34));border-bottom:2px solid var(--vs-o);animation:vs-sw 1.5s ease-in-out infinite}
@keyframes vs-sw{to{top:100%}}
@media (prefers-reduced-motion:reduce){.vs-sweep{display:none}}
.vs-status{margin-top:12px;font-weight:700}
.vs-rows{margin-top:10px;border-top:1px solid var(--vs-ln)}
.vs-row{display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-bottom:1px solid var(--vs-ln);font-size:14px}
.vs-row span{color:var(--vs-mu);flex:none}
.vs-row b{text-align:right;font-weight:600;overflow-wrap:anywhere}
.vs ul{margin:6px 0 0;padding-left:18px}.vs li{margin:2px 0}
.vs-alt{display:block;width:100%;min-height:48px;text-align:left;padding:9px 12px;border-radius:10px;border:1px solid var(--vs-ln);background:transparent;color:var(--vs-tx);font:inherit;cursor:pointer;margin-top:6px}
.vs-alt:hover{border-color:var(--vs-o)}
.vs-alt b{display:block;font-weight:700}.vs-alt small{color:var(--vs-mu);font-size:12.5px}
.vs-other{display:flex;gap:8px;margin-top:8px}
.vs-other input{flex:1;min-width:0;min-height:48px;border-radius:10px;border:1px solid var(--vs-ln);background:rgba(0,0,0,.25);color:var(--vs-tx);font:inherit;font-size:16px;padding:0 12px}
.vs-other .vs-btn{width:auto;margin:0;flex:none}
.vs-link{background:none;border:0;color:var(--vs-mu);font:inherit;font-size:13.5px;text-decoration:underline;cursor:pointer;min-height:44px;padding:0 4px}
.vs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.vs-t{padding:0;border:1px solid var(--vs-ln);border-radius:10px;overflow:hidden;background:var(--vs-pn);color:var(--vs-tx);font:inherit;cursor:pointer;text-align:left}
.vs-t:hover{border-color:var(--vs-o)}
.vs-t img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:#000}
.vs-t div{padding:6px 8px 8px;font-size:12px;line-height:1.25;font-weight:600;overflow-wrap:anywhere}
.vs-err{color:#ffb4a3;font-weight:700;margin-top:10px}
.vs-cam{position:fixed;inset:0;z-index:100;background:#000;display:flex;flex-direction:column;color:#fff;font:15px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}
.vs-cam video{flex:1;min-height:0;width:100%;object-fit:contain;background:#000}
.vs-cam-bar{flex:none;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:14px 16px calc(14px + env(safe-area-inset-bottom));background:#000}
.vs-cam-hint{position:absolute;top:calc(14px + env(safe-area-inset-top));left:16px;right:16px;text-align:center;font-weight:700;text-shadow:0 1px 6px #000}
.vs-cam-txt{min-height:48px;min-width:48px;padding:0 10px;background:none;border:0;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.vs-cam-txt.l{justify-self:start}.vs-cam-txt.r{justify-self:end}
.vs-shutter{width:72px;height:72px;border-radius:50%;border:4px solid #fff;background:#ff6a00;background-clip:content-box;padding:4px;cursor:pointer}
.vs-shutter:disabled{opacity:.4}
.vs-shutter:focus-visible,.vs-cam-txt:focus-visible{outline:2px solid #fff;outline-offset:3px}
`;
const CONF = { sure: 'This is', pretty_sure: 'Pretty sure this is', best_guess: 'Best guess' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nameOf = c => [c?.make, c?.model].filter(Boolean).join(' ');

function title(r) {
  if (r.state === 'waiting') return 'Reading…';
  if (r.state === 'failed') return 'Could not read';
  if (r.pick_name) return r.pick_name;
  return r.result?.is_car ? nameOf(r.result.best) : 'No car';
}

// Redraw at reading size. HEIC only decodes where the browser can, which is why the error below offers the camera.
async function toJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, LONGEST_EDGE / Math.max(im.naturalWidth, im.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.85));
    if (!blob) throw new Error('no blob');
    return blob;
  } finally { URL.revokeObjectURL(url); }
}

export function mountSpot(el, opts = {}) {
  if (!document.getElementById('vs-css')) { const st = document.createElement('style'); st.id = 'vs-css'; st.textContent = CSS; document.head.append(st); }
  const RO = !!opts.readOnly;
  const get = opts.get || (u => fetch(u, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null));
  // redirect:'manual' because the only redirect here is Access sending an expired sign-in to its login page. Followed, that is
  // a cross-origin hop the browser kills as a bare network error, which reads as bad signal when it is not.
  const send = async (url, init) => {
    const r = await fetch(url, { redirect: 'manual', ...init });
    if (r.type === 'opaqueredirect') throw Object.assign(new Error('signed out'), { status: 401 });
    if (!r.ok) throw Object.assign(new Error('http'), { status: r.status });
    return r.json();
  };
  // An upload that dies with no response at all says nothing about why. Colton hit this from a real browser on 6 Nov while every
  // test passed, so on that failure the page measures it: a tiny POST and the real one again, each without following a redirect,
  // written to his spot-diag doc through the doc route, which is a different kind of request.
  const probe = async (body) => {
    try {
      const fd = new FormData(); fd.append('file', body, 'spot.jpg');
      const r = await fetch(`${API}/spot`, { method: 'POST', body: fd, redirect: 'manual' });
      return `${r.type} ${r.status}`;
    } catch (e) { return `${e.name}: ${e.message}`; }
  };
  async function diagnose(err, blob) {
    const d = { at: new Date().toISOString(), error: `${err.name}: ${err.message}`, ua: navigator.userAgent, online: navigator.onLine, host: location.host, size: blob.size, type: blob.type };
    d.tiny = await probe(new Blob(['not a photo'], { type: 'image/jpeg' }));
    d.real = await probe(blob);
    d.get = await fetch(`${API}/me`, { cache: 'no-store', redirect: 'manual' }).then(r => `${r.type} ${r.status}`, e => `${e.name}: ${e.message}`);
    d.report = await fetch(`${API}/doc/spot-diag`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: d }) }).then(r => `${r.status}`, e => `${e.name}: ${e.message}`);
    return d;
  }
  const target = opts.newTab ? ' target="_blank" rel="noopener"' : '';
  let spots = [], open = null, preview = '', held = null, timer = 0, listTimer = 0, cam = null, changing = false, sendErr = '', sendDetail = '', asked = false;
  el.classList.add('vs');
  const live = () => el.isConnected;

  function capture() {
    if (RO) return '';
    return `<div class="vs-cap"><div class="vs-big">Spot a car</div><p>Get the whole car in the shot. Gideon will tell you what it is.</p>
      ${navigator.mediaDevices?.getUserMedia ? '<button type="button" class="vs-btn go" data-act="camera">Take a photo</button>'
        : '<label class="vs-btn go">Take a photo<input type="file" accept="image/*" capture="environment" data-file aria-label="Take a photo of a car"></label>'}
      <label class="vs-btn">Choose from my photos<input type="file" accept="image/*" data-file aria-label="Choose a photo of a car"></label>
      ${sendErr ? `<div class="vs-err" role="alert">${esc(sendErr)}</div>${sendDetail ? `<div class="vs-m" style="margin-top:6px;overflow-wrap:anywhere">${esc(sendDetail)}</div>` : ''}${held ? '<button type="button" class="vs-btn" data-act="retry">Try sending it again</button>' : ''}` : ''}</div>`;
  }

  function grid() {
    if (!spots.length) return RO ? '<p class="vs-m">No spots yet.</p>' : '';
    return `<div class="vs-h">${RO ? 'His spots' : 'Your spots'}</div><div class="vs-grid">${spots.map(s =>
      `<button type="button" class="vs-t" data-open="${esc(s.id)}"><img loading="lazy" src="${esc(s.photo)}" alt=""><div>${esc(title(s))}</div></button>`).join('')}</div>`;
  }

  function rows(list) { const got = list.filter(x => x[1]); return got.length ? `<div class="vs-rows">${got.map(x => `<div class="vs-row"><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('')}</div>` : ''; }
  const garage = (id, label) => id ? `<a class="vs-btn" href="/registry/#${encodeURIComponent(id)}"${target}>${esc(label)}</a>` : '';

  function reading(r) {
    if (r.state === 'waiting') {
      const late = Date.now() - r.at > 60000;
      return `<div class="vs-status" role="status">${late ? 'This one is taking a while.' : 'Reading the car…'}</div>
        ${late ? '<p class="vs-m">The photo is saved. The answer will land in your spots as soon as it is read, so you can keep shooting.</p>' : ''}`;
    }
    if (r.state === 'failed') return '<div class="vs-card"><div class="vs-big">Could not read this one</div><p class="vs-m">Try another shot, closer in and with more light.</p></div>';
    const R = r.result || {};
    if (!R.is_car) return `<div class="vs-card"><div class="vs-big">No car in this one</div><p class="vs-m">${esc(R.retake || 'Try again with the whole car in the shot.')}</p></div>`;
    const alt = /^alt\d$/.test(r.pick || '') ? (R.alternates || [])[+r.pick[3]] : null;
    const other = r.pick === 'other';
    if (alt || other) {
      return `<div class="vs-card"><div class="vs-k">You said it is</div><h3>${esc(r.pick_name)}</h3>${alt?.years ? `<div class="vs-m">${esc(alt.years)}</div>` : ''}
        ${garage(alt?.registry?.id, 'Open in the Garage ›')}${RO ? '' : '<button type="button" class="vs-link" data-act="change">Change</button>'}</div>`;
    }
    const b = R.best || {}, reg = R.registry, sub = [b.generation, b.years, b.variant].filter(Boolean).join(' · ');
    return `<div class="vs-card"><div class="vs-k">${r.pick === 'best' ? 'You confirmed' : esc(CONF[R.confidence] || 'Best guess')}</div><h3>${esc(nameOf(b))}</h3>${sub ? `<div class="vs-m">${esc(sub)}</div>` : ''}
        ${R.this_car ? `<p style="margin:10px 0 0">${esc(R.this_car)}</p>` : ''}
        ${R.tells?.length ? `<div class="vs-h">What gave it away</div><ul>${R.tells.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        ${R.retake ? `<p class="vs-m" style="margin:10px 0 0"><b>To be sure:</b> ${esc(R.retake)}</p>` : ''}</div>
      ${reg ? `<div class="vs-card"><div class="vs-k">From the Garage</div>${reg.why ? `<p style="margin:8px 0 0">${esc(reg.why)}</p>` : ''}
          ${rows([['Engine', reg.engine], ['Power', reg.power], ['Top speed', reg.top_speed], ['Acceleration', reg.accel], ['Built', reg.built]])}
          ${garage(reg.id, `Open ${reg.name} in the Garage ›`)}</div>`
        : (R.specs?.engine || R.specs?.power || R.specs?.drive) ? `<div class="vs-card"><div class="vs-k">Roughly</div>${rows([['Engine', R.specs.engine], ['Power', R.specs.power], ['Drive', R.specs.drive]])}
          <p class="vs-m" style="margin:10px 0 0">Not in the Garage yet, so these are from memory and not checked against a source.</p></div>` : ''}
      ${RO ? '' : confirm(r, R)}`;
  }

  function confirm(r, R) {
    if (r.pick === 'best' && !changing) return '<button type="button" class="vs-link" data-act="change">Change</button>';
    const alts = R.alternates || [];
    return `<div class="vs-card"><div class="vs-k">Is that right?</div>
      <button type="button" class="vs-btn go" data-pick="best">Yes, that's it</button>
      ${alts.length ? '<div class="vs-h">Or was it one of these?</div>' : ''}
      ${alts.map((a, i) => `<button type="button" class="vs-alt" data-pick="alt${i}"><b>${esc(nameOf(a))}</b><small>${esc([a.years, a.why].filter(Boolean).join(' · '))}</small></button>`).join('')}
      ${asked ? `<form class="vs-other" data-form><input maxlength="80" aria-label="What was it?" placeholder="What was it?" required><button class="vs-btn" type="submit">Save</button></form>`
        : '<button type="button" class="vs-link" data-act="ask">None of these</button>'}</div>`;
  }

  function paint() {
    if (!live() || cam) return;   // the viewfinder is on screen; closing it repaints
    clearTimeout(listTimer);
    if (!open) {
      el.innerHTML = capture() + grid();
      // He can keep shooting while one is read; its tile changes when the answer lands.
      if (spots.some(s => s.state === 'waiting')) listTimer = setTimeout(() => refreshList().then(() => { if (!open && !el.querySelector('[data-form]')) paint(); }), 3000);
      return;
    }
    const src = preview || open.photo;
    el.innerHTML = `<div class="vs-shot"><img src="${esc(src)}" alt="Your photo">${open.state === 'waiting' ? '<div class="vs-sweep"></div>' : ''}</div>
      ${reading(open)}
      ${RO ? '' : '<button type="button" class="vs-btn" data-act="another">Spot another car</button>'}
      <button type="button" class="vs-link" data-act="back">${RO ? 'Back to his spots' : 'Back to your spots'}</button>
      ${RO || open.state === 'waiting' ? '' : '<button type="button" class="vs-link" data-act="remove">Remove this photo</button>'}`;
  }

  async function refreshList() {
    const j = await get(`${API}/spots`);
    if (j && Array.isArray(j.spots)) spots = j.spots;
  }

  async function poll(id) {
    clearTimeout(timer);
    if (!live() || open?.id !== id || open.state !== 'waiting') return;
    const j = await get(`${API}/spot/${id}`);
    if (!live() || open?.id !== id) return;
    if (j) { const was = open.state; open = j; if (was !== j.state) { await refreshList(); paint(); } else if (Date.now() - j.at > 60000) paint(); }
    if (open.state === 'waiting') timer = setTimeout(() => poll(id), Date.now() - open.at > 60000 ? 6000 : 1500);
  }

  async function upload(blob) {
    sendErr = ''; sendDetail = ''; held = blob;
    if (preview) URL.revokeObjectURL(preview);
    preview = URL.createObjectURL(blob);
    const fd = new FormData(); fd.append('file', blob, 'spot.jpg');
    const sending = open = { id: '', state: 'waiting', at: Date.now(), photo: preview }; paint();
    try {
      const rec = await send(`${API}/spot`, { method: 'POST', body: fd });
      held = null; spots = [rec, ...spots.filter(s => s.id !== rec.id)];
      if (open === sending) { open = rec; paint(); poll(rec.id); } else if (!open) paint();   // he has moved on: leave him where he is
    } catch (e) {
      if (open === sending) open = null;
      sendErr = e.status === 401 ? 'Your sign-in ran out. Reload this page and sign in again.' : e.status === 429 ? 'That is a lot of cars for one day. Try again tomorrow.'
        : e.status === 404 || e.status === 405 ? 'Spot is not switched on yet. Tell Mr. Sharp.' : e.status === 415 ? 'That file is not a photo Gideon can read.'
          : 'That did not send. Check your signal and try again.';
      if (e.status) held = null;
      if (!open) paint();
      if (!e.status) {
        const d = await diagnose(e, blob);
        sendDetail = `${d.error} · small test: ${d.tiny} · same photo again: ${d.real} · saved: ${d.report}`;
        if (/ 415$/.test(d.tiny) && /^basic 200$/.test(d.real)) { sendErr = 'It sent on the second try. Look in your spots.'; held = null; await refreshList(); }
        if (!open) paint();
      }
    }
  }

  // ---- the viewfinder: on document.body, so nothing the page or the dashboard sheet does can clip it ----
  function camError(e) {
    return e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'The camera is blocked for this site. Allow it in your browser settings, then try again, or choose a photo below.'
      : e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError' ? 'This device has no camera. Choose a photo below instead.'
        : e?.name === 'NotReadableError' ? 'Another app is using the camera. Close it and try again, or choose a photo below.'
          : 'The camera did not start. Try again, or choose a photo below.';
  }
  function closeCam() {
    if (!cam) return;
    clearInterval(cam.watch);
    document.removeEventListener('visibilitychange', cam.onVis);
    removeEventListener('keydown', cam.onKey);
    cam.stream?.getTracks().forEach(t => t.stop());
    cam.ui.remove();
    cam = null;
  }
  async function startStream(c) {
    c.stream?.getTracks().forEach(t => t.stop());
    c.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: c.facing }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (cam !== c) { c.stream.getTracks().forEach(t => t.stop()); return; }
    const v = c.ui.querySelector('video');
    v.srcObject = c.stream;
    await v.play().catch(() => {});
    c.ui.querySelector('.vs-shutter').disabled = false;
    const cams = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter(d => d.kind === 'videoinput');
    c.ui.querySelector('[data-cam=flip]').hidden = cams.length < 2;
  }
  async function openCam() {
    sendErr = '';
    const ui = document.createElement('div');
    ui.className = 'vs-cam'; ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-modal', 'true'); ui.setAttribute('aria-label', 'Camera');
    ui.innerHTML = `<video playsinline muted autoplay></video><div class="vs-cam-hint">Get the whole car in the shot</div>
      <div class="vs-cam-bar"><button type="button" class="vs-cam-txt l" data-cam="close">Cancel</button>
      <button type="button" class="vs-shutter" data-cam="shoot" aria-label="Take the photo" disabled></button>
      <button type="button" class="vs-cam-txt r" data-cam="flip" hidden>Flip</button></div>`;
    document.body.append(ui);
    const c = cam = { ui, stream: null, facing: 'environment' };
    const fail = e => { closeCam(); sendErr = camError(e); paint(); };
    const shut = () => { closeCam(); paint(); };
    // He can leave by route or by closing the sheet; the camera light must not stay on behind him.
    c.watch = setInterval(() => { if (!live()) closeCam(); }, 500);
    c.onKey = e => { if (e.key === 'Escape') shut(); };
    addEventListener('keydown', c.onKey);
    c.onVis = () => { if (document.visibilityState === 'visible' && !c.stream?.active) { ui.querySelector('.vs-shutter').disabled = true; startStream(c).catch(fail); } };
    document.addEventListener('visibilitychange', c.onVis);
    ui.addEventListener('click', async e => {
      const act = e.target.closest('[data-cam]')?.dataset.cam;
      if (act === 'close') shut();
      else if (act === 'flip') { c.facing = c.facing === 'environment' ? 'user' : 'environment'; ui.querySelector('.vs-shutter').disabled = true; startStream(c).catch(fail); }
      else if (act === 'shoot') {
        const v = ui.querySelector('video');
        if (!v.videoWidth) return;
        const k = Math.min(1, LONGEST_EDGE / Math.max(v.videoWidth, v.videoHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
        cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
        const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.85));
        closeCam();
        if (blob) upload(blob); else { sendErr = 'That shot did not save. Try again.'; paint(); }
      }
    });
    startStream(c).catch(fail);
  }

  async function pick(p, name) {
    const rec = await send(`${API}/spot/${open.id}/confirm`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pick: p, name: name || '' }) });
    open = rec; changing = false; asked = false; spots = spots.map(s => s.id === rec.id ? rec : s); paint();
  }

  el.addEventListener('change', async e => {
    const inp = e.target.closest('[data-file]'); if (!inp || !inp.files?.[0]) return;
    const file = inp.files[0];
    try { await upload(await toJpeg(file)); }
    catch { sendErr = 'This browser could not open that photo. Try another one.'; open = null; paint(); }
  });
  el.addEventListener('submit', e => {
    if (!e.target.closest('[data-form]')) return;
    e.preventDefault();
    pick('other', e.target.querySelector('input').value).catch(() => {});
  });
  el.addEventListener('click', async e => {
    const t = e.target.closest('[data-open],[data-pick],[data-act]'); if (!t) return;
    if (t.dataset.open) {
      open = spots.find(s => s.id === t.dataset.open) || null; preview = ''; changing = false; asked = false; paint();
      if (open) { el.scrollIntoView({ block: 'start' }); poll(open.id); }
    } else if (t.dataset.pick) {
      try { await pick(t.dataset.pick); } catch { t.textContent = 'That did not save. Tap to try again.'; }
    } else if (t.dataset.act === 'retry') { upload(held); }
    else if (t.dataset.act === 'camera') { openCam(); }
    else if (t.dataset.act === 'ask') { asked = true; paint(); el.querySelector('[data-form] input')?.focus(); }
    else if (t.dataset.act === 'change') { open = { ...open, pick: null, pick_name: '' }; changing = true; paint(); }
    else if (t.dataset.act === 'another' || t.dataset.act === 'back') { clearTimeout(timer); open = null; preview = ''; sendErr = ''; await refreshList(); paint(); }
    else if (t.dataset.act === 'remove') {
      if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Remove it for good? Tap again.'; return; }
      try { await send(`${API}/spot/${open.id}`, { method: 'DELETE' }); spots = spots.filter(s => s.id !== open.id); open = null; preview = ''; paint(); }
      catch { t.textContent = 'That did not remove. Tap to try again.'; }
    }
  });

  paint();
  refreshList().then(() => { if (!open) paint(); });
}
