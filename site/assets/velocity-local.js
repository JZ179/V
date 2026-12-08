/* velocity-local.js: Velocity on your own machine.
 *
 * On the old Velocity server, every page saved your work by calling /api/velocity/doc/<name>.
 * Here there is no server, so this file answers those calls itself:
 *
 *   GET  /api/velocity/doc/<name>  -> what you saved in this browser, or else my-data/saved.json
 *   PUT  /api/velocity/doc/<name>  -> saved in this browser (localStorage)
 *   GET  /api/velocity/me          -> your name, from my-data/profile.json
 *   POST /api/steve/message        -> "Make the case" notes, kept in your case log
 *
 * It loads before every page's own code, so the pages themselves did not have to change.
 * To move what you saved in the browser back into the repo, open the home page and press
 * "Save my data" — it downloads one file you put in site/my-data/.
 */
(function () {
  const KEY = 'velocity:doc:';
  const CASES = 'velocity:cases';
  const realFetch = window.fetch.bind(window);
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  };
  // Where my-data/ is, counted from the site root, so it works from any page depth.
  const root = (() => {
    const s = document.currentScript && document.currentScript.src;
    return s ? new URL('../', s) : new URL('/', location.href);
  })();

  // my-data/saved.json holds every page's saved work as { docs: { <name>: {...} } }. It came with the move,
  // and "Save my data" on the home page downloads a fresh one to put in its place.
  let saved;
  async function seed(name) {
    if (saved === undefined) {
      try {
        const r = await realFetch(new URL('my-data/saved.json', root), { cache: 'no-store' });
        saved = r.ok ? await r.json() : {};
      } catch { saved = {}; }
    }
    return (saved.docs && saved.docs[name]) || {};
  }

  // Photos that stayed behind (the Registry's 1.2 GB) leave an empty space, not a broken-image icon.
  document.addEventListener('error', e => {
    const el = e.target;
    if (el && el.tagName === 'IMG') { el.style.visibility = 'hidden'; el.alt = ''; }
  }, true);

  async function handle(url, init) {
    const method = ((init && init.method) || 'GET').toUpperCase();
    const doc = url.pathname.match(/^\/api\/velocity\/doc\/([a-z0-9-]{1,32})$/);
    if (doc) {
      const name = doc[1];
      if (method === 'GET') {
        const saved = store.get(KEY + name);
        return json({ ok: true, data: saved ? JSON.parse(saved) : await seed(name) });
      }
      if (method === 'PUT') {
        let body = {};
        try { body = JSON.parse(init.body || '{}'); } catch {}
        const data = Object.assign({}, body.data || {}, { _saved_at: Date.now() });
        return store.set(KEY + name, JSON.stringify(data))
          ? json({ ok: true, saved_at: data._saved_at })
          : json({ ok: false, detail: 'browser storage is full or blocked' }, 503);
      }
    }
    if (url.pathname === '/api/velocity/me') {
      const p = await seed('profile');
      return json({ ok: true, email: 'jax', name: p.name || 'Jax' });
    }
    if (url.pathname === '/api/steve/message' && method === 'POST') {
      let text = '';
      try { text = JSON.parse(init.body || '{}').text || ''; } catch {}
      const log = JSON.parse(store.get(CASES) || '[]');
      log.push({ at: new Date().toISOString(), text });
      store.set(CASES, JSON.stringify(log));
      return json({ ok: true });
    }
    return json({ ok: false, detail: 'that part lived on the old server' }, 404);
  }

  window.fetch = function (input, init) {
    const raw = typeof input === 'string' ? input : (input && input.url) || '';
    let url;
    try { url = new URL(raw, location.href); } catch { return realFetch(input, init); }
    if (url.origin === location.origin && url.pathname.startsWith('/api/')) return handle(url, init || {});
    return realFetch(input, init);
  };

  // Everything saved in this browser, as one object: { docs: {...}, cases: [...] }.
  window.velocityExport = function () {
    const docs = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith(KEY)) docs[k.slice(KEY.length)] = JSON.parse(localStorage.getItem(k));
      }
    } catch {}
    return { saved: new Date().toISOString(), docs, cases: JSON.parse(store.get(CASES) || '[]') };
  };
})();
