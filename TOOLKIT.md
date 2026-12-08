# Toolkit

The tools for everything on your list, what each is for, and what it costs. Everything here has a free way in.
**Anything that asks for a card, a paid plan or an age you aren't is a stop:** that one goes to Mr. Sharp and your mom.

## The base kit (install once)

| Tool | What it's for | Cost |
|---|---|---|
| **VS Code** (code.visualstudio.com) | Your editor. Open this folder in it. Add the *Live Server* extension for a one-click preview. | Free |
| **Git** (git-scm.com) | Saves every version of your work. Commit when something works; you can always go back. | Free |
| **GitHub** (github.com) | Your repo online: backup, history, and hosting. Velocity's repo is **public** (8 Dec), so anyone can read it: nothing personal, no keys. 13+ to sign up. | Free |
| **Python 3** (python.org) | Runs `tools/serve.py`, and later your data scripts (the nightly price check). On Windows, tick "Add to PATH". | Free |
| **Node.js LTS** (nodejs.org) | Runs JavaScript outside the browser: build tools, scripts, a real server when you need one. | Free |
| **Chrome or Edge DevTools** | Right-click → Inspect. The Console shows your errors; the phone icon shows your page at phone width. | Free |

Five git commands cover almost everything:

```
git status                 what changed
git add -A                 stage everything
git commit -m "what and why"
git push                   send it to GitHub
git log --oneline          your history
```

## By project

### The Market redesign (board, movers, car pages)
- **What you already have:** the Market is plain HTML, CSS and JavaScript in `site/market/index.html`, reading
  `market.json` (your ten) and `fleet.json` (every car). No framework needed; change it in place.
- **Charts:** *Lightweight Charts* (TradingView's open-source library) gives the trading-terminal look in a few lines.
  *Chart.js* is the simpler all-rounder.
- **Fonts:** Google Fonts. A mono font (DM Mono is already in `site/assets/fonts`) for the ticker rows sells the
  terminal style.
- **Check your work** at phone width (375 px) and desktop (1440 px) in DevTools every time.

### The live market tracker (the 12 AM nightly check)
- **The job:** a script that runs every night, looks for new sales and listings for each car, and only changes a
  price when it finds new evidence with a link.
- **Where it runs:** *GitHub Actions* with a `schedule:` trigger (cron `0 7 * * *` is midnight in Arizona). It runs
  your Python script on GitHub's computers, commits the new `fleet.json`, and your site updates. Free minutes cover
  this easily.
- **Getting the data, the right way:**
  1. Read each site's **terms of use** and `robots.txt` before you collect anything. Some auction sites forbid
     scraping; for those, use only what they let you (an official API or feed) or skip them.
  2. Keep the **link to every sale** you use. Your Market already shows a source on every price; keep that rule.
  3. Be gentle: one request every few seconds, and only the pages you need.
- **The open question you're working out:** how much an asking price counts against a real sale. Try it in a
  spreadsheet first (Google Sheets): ten cars, real sales and asking prices, and see which blend matches what cars
  actually sold for.

### Car photo ID (point a camera, get the car)
- **Start small:** *Teachable Machine* (teachablemachine.withgoogle.com) trains an image-recognition model in your
  browser from photos you give it. Start with your ten cars, about 50 photos each, and export it for the web.
- **Run it in your page:** *TensorFlow.js* loads that exported model and runs it on the phone's camera, with nothing
  sent to a server.
- **Your design decisions:** name plus a link into the Registry (your pick); what it does when it isn't sure (top 3,
  or "take another shot"); and **blurring license plates and faces** before any photo is saved or shared.
- **Photos to train on:** your own shots from meets are best. Photos from Wikimedia Commons are fine with their credit
  kept; random photos from search results are not yours to use.

### Events near me
- **Map:** *Leaflet* with *OpenStreetMap* tiles. Free, no key.
- **Events:** start with a list you keep yourself (`events.json`: name, date, place, type, link). Cars and Coffee
  meets, track days, auctions, shows. Event sites with APIs need a key and an account; that is a Mr. Sharp question.
- **Decide first:** which kinds of events, and how far away counts as "near."
- **Privacy:** the user types a city or zip. Don't ask for or store anyone's exact location.

### Find Your Lane v2
- Plain HTML and JavaScript, like the original in `site/finder/`. The idea to test: show two cars, tap one, repeat;
  each pick nudges a style's score; a 1st-to-6th ranking at the end.
- Prototype on paper first: ten pairs, try it on two friends, see if their results feel right.

### Velocity.X as a real phone app
- It's already a **PWA** (`site/velocity-x/manifest.webmanifest`): once it's hosted, "Add to Home Screen" makes it
  an app icon. That's the right first step.
- Later, if you want the app stores: *Expo* (React Native). The stores need a paid developer account and an adult
  signs, so that one goes to Mr. Sharp and your mom.

### Content: the 3–5 videos a week
- **Editing:** *DaVinci Resolve* (free, pro-level) or *CapCut* (fast, phone-friendly).
- **Music:** use the platform's own licensed sounds, or the YouTube Audio Library. A popular song you don't have
  rights to can get a video muted or taken down.
- **Footage:** your own clips. Re-uploading other people's videos gets channels struck.
- **Log every post** (date, car, platform, link, views after a week). That's your streak.

### Putting the site online (behind a login)
The repo is public, but the live site goes behind a **Cloudflare Access** login, the same way velocity.debelloai.com
works. **This part is done in the Cloudflare account that runs velocity.debelloai.com, by whoever owns it.** It's
the account that already has Access, so there's no new signup. Cloudflare moves its menus around sometimes; if a name
below doesn't match, Cloudflare's own docs for Pages and Access have the current steps.

1. **Host it on Cloudflare Pages.** Workers & Pages → Create → Pages → Connect to Git → `JZ179/V`.
   Production branch `main` · Framework preset *None* · Build command *(leave empty)* · Build output directory
   `site`. The pages link from the root (`/market/`, `/assets/…`), so the site must sit at the root of its own
   hostname, which Pages does. `site/404.html` becomes the not-found page by itself.
2. **Give it a hostname.** In the Pages project: Custom domains → add one under debelloai.com. Jax and Mr. Sharp
   pick the name.
3. **Put the gate in front of every address.** Zero Trust → Access → Applications → Add an application →
   Self-hosted. Add the custom hostname **and** the project's `<project>.pages.dev` address. Pages also makes a
   preview address for every deploy: turn on the Pages project's access policy setting so those are gated too.
   An address with no Access app in front of it is public.
4. **Decide who gets in.** Policy: Allow → Emails → the people Mr. Sharp approves. That list lives in Cloudflare
   only, **never in this repo**, because the repo is public.
5. **Check it.** Open each address in a private browser window. You should hit the Cloudflare login, not the site.

**The gate covers the website, not the repo.** Everything in this repo can still be read on GitHub by anyone,
including `gideon/history.md` and `site/my-data/`. So nothing private goes in a commit: no address, no school, no
contact details, no keys.

## Keys and passwords

Some services give you an **API key**. A key is a password: it never goes in code, a commit or a screenshot.
Put keys in a file called `.env`, and keep `.env` in `.gitignore` (it already is). If a key ever gets committed,
tell Mr. Sharp; deleting the file afterwards doesn't remove it from history.

- **Start from `.env.example`.** It lists the key names with no values. Run `cp .env.example .env`, then fill in
  `.env`. When a new key comes along, add its name (never its value) to `.env.example` too.
- **This repo is public**, so a key in any committed file is a key anyone can use.
- **Never paste a key into a chat**, including with Gideon. When Gideon needs a key, he opens a secure form, and
  even he never sees the value. A key that was pasted somewhere gets deleted and remade.
- **Keys for GitHub Actions** (like the nightly price check) go in the repo's Settings → Secrets and variables →
  Actions, never in a file.
- **Keys in Codespaces** go in Codespaces secrets, not a `.env`. Create the codespace with Code → Codespaces → "…"
  → **New with options**, and GitHub asks for each key in a secure box (the names come from
  `.devcontainer/devcontainer.json`). To change one later: github.com → Settings → Codespaces → Secrets.
- **`.env.example` is a label, `.env` is the drawer.** If a real value ever lands in `.env.example`, delete that key
  where it was made and make a new one; taking it out of the file doesn't take it out of history.

## Learning, when you want it

- **MDN Web Docs** (developer.mozilla.org): the reference for HTML, CSS and JavaScript.
- **freeCodeCamp**: free courses, start with Responsive Web Design and JavaScript.
- **Khan Academy**: coordinate plane, slope, linear functions. A chart is a function of time, and a screen is a
  coordinate plane.
