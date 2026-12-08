# Velocity

**Velocity Media Co.**, Jax's car-media company: the Market, the Registry, Blind Lap, the Rulebook, Studio,
Velocity.X and the rest, moved into his own repo on 2026-12-07.

## Start here (5 minutes)

1. **Unzip this folder** somewhere you keep projects, and open it in your code editor.
2. **Give Gideon his brief.** Your coding assistant reads `AGENTS.md` / `CLAUDE.md` when it opens this folder, and
   both send it to `GIDEON.md`. If yours doesn't read files on its own, paste or upload `GIDEON.md` first thing.
   Then say: *"Read GIDEON.md and gideon/memory.md, then tell me where we left off."*
3. **Run the site.** In a terminal in this folder:

   ```
   python3 tools/serve.py
   ```

   (on Windows it may be `python tools/serve.py`; with Node instead: `node tools/serve.mjs`). Open
   **http://localhost:8080** and everything is there.
4. **Make it a repo and put it on GitHub.** In the same terminal:

   ```
   git init -b main
   git add -A
   git commit -m "Velocity moves into its own repo"
   ```

   Then create an empty **private** repo on GitHub and run the two lines it shows you
   (`git remote add origin …` and `git push -u origin main`). If you already have a repo, copy these files into it
   instead and commit.

## What's in here

| Folder | What |
|---|---|
| `GIDEON.md` | Gideon: who he is, how he works with you, and what's true about Velocity right now |
| `gideon/memory.md` | Gideon's running log. He adds to it as you build |
| `gideon/history.md` | Your whole conversation with Gideon so far, so nothing is lost |
| `gideon/designs/` | The plans you made together: Market redesign, Find Your Lane, car photo ID, events |
| `ROADMAP.md` | What's open, and the next step on each |
| `TOOLKIT.md` | The tools for everything you want to build, what each one is for, and what it costs |
| `site/` | Your Velocity pages. They run on your computer with no server |
| `site/my-data/` | What you saved on the old site: notes, playbook, laps, rulebook, studio builds |
| `founder-kit/`, `investor-pack/` | Your founder material, deal room and brand marks |
| `tools/` | `serve.py` / `serve.mjs`: run the site locally |

## Your saved work

Pages save into your browser as you use them. To keep that in the repo: open the home page, press
**Save my data**, and put the downloaded file in `site/my-data/` (it replaces `saved.json`). Then commit.

## What didn't come with it

- **Most Registry photos** (1.2 GB). The photos of your ten came along; for the other cars the photo spots stay
  empty, and every photo's credit and its page on Wikimedia Commons are still in `site/registry/cars.json`.
- **Messages, the Ledger and the Line** stay on velocity.debelloai.com. They need the server and the people on it.
  Your coins keep counting there.
- **Anything with a password or key.** None are in here, and none should be. See TOOLKIT.md for how to handle keys.
