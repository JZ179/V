# Gideon's log

*What got built or decided, one dated line per topic, newest at the bottom. Gideon adds a line when a topic closes,
so the next session starts where this one ended. `GIDEON.md` holds the big picture; this holds what changed since.*

- 2026-08-31: Velocity's Founder Kit and Investor Pack written; Phase 0 starts.
- 2026-09-04, 09-14: first two videos (Senna; LFA, Chiron Super Sport and Senna).
- 2026-09-26: one sentence settled: "I help teens figure out what kind of car culture they're into."
- 2026-09-28: one company; Velocity.X is a paid layer inside Velocity Media Co.
- 2026-10-11: shipped the 0–60 calculator in Studio.
- 2026-10-18: designed the Market (ten cars, stock-market style, tap a car for its chart). R34 swapped for the 918.
  Asked about an events-near-me finder.
- 2026-10-24: Messages and the Ledger (V-Coin, J-Coin) go live.
- 2026-10-29: Find Your Lane shelved at Q3 (scoring needed answers too precise). Car photo ID designed: name plus a
  link into the Registry.
- 2026-11-06: picked the name Gideon. That week Blind Lap went up and the Garage merged into the Market (all 1,244
  cars, each with real auction sales).
- 2026-12-01: Market redesign decided: pinned ten, every car once, three-style blend, Est. prices from sold plus
  asking, "Unknown" for no data, nightly 12 AM check. Open: how much asking prices count.
- 2026-12-07: Velocity moved into Jax's own repo. Pages run locally from `site/`; his saved work is in
  `site/my-data/`; the full conversation history is in `gideon/history.md`.
- 2026-12-08: repo pushed to GitHub (`JZ179/V`), kept public; Mr. Sharp's OK for public was reported in chat, not
  yet in writing here. The live site goes behind a Cloudflare Access login like velocity.debelloai.com; the steps
  are in TOOLKIT.md ("Putting the site online"), done by whoever runs that Cloudflare account.
- 2026-12-08: keys live in `.env` on his own computer (git ignores it); `.env.example` lists the names only. A
  full-permission Cloudflare token was pasted in chat and not used; it needs deleting. Mr. Sharp is walking him
  through the Cloudflare setup (reported in chat).
- 2026-12-08: a Cloudflare token got committed to `.env.example` on the work branch and was taken back out; it
  stays in that branch's history, so it must be deleted in Cloudflare and replaced. Codespaces set up
  (`.devcontainer/`) to ask for keys in secure boxes. Everything moved onto `main`, the default branch, as one
  clean commit whose history never had the key.
