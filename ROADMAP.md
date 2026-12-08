# Roadmap

What's open, in the order that makes most sense. Your call on all of it. The plans behind each are in
`gideon/designs/`.

## 1 · Market redesign
**Where it is:** designed (your decisions, 1 Dec). Nothing built yet.
**Next step:** build the new board in `site/market/`: your ten pinned under "My Ten", every other car once below it in
the same thin ticker rows, with search and a make filter. Get that working before the style pass.
**Then:** the Movers strip (card style), the car page (spec-sheet clean), "Est." prices and "Unknown."
**Still yours to decide:** how much an asking price counts against a real sale.

## 2 · Live market tracker (12 AM nightly)
**Where it is:** on your tracker since October; designed with the Market note.
**Next step:** a Python script that updates one car's prices from one source and keeps the link. Then ten cars.
Then GitHub Actions runs it every night (TOOLKIT.md).

## 3 · Car photo ID
**Where it is:** designed on 29 Oct: name plus a link into the Registry.
**Next step:** train a model on your ten cars (TOOLKIT.md) and get one right answer from one photo on your phone.
**Still yours to decide:** what it does when it isn't sure; how plates and faces get blurred.

## 4 · Events near me
**Where it is:** idea, 18 Oct.
**Next step:** decide which kinds of events, then make `events.json` with ten real ones near you and put them on a map.

## 5 · Find Your Lane v2
**Where it is:** shelved by you on 29 Oct, because the scoring only worked if people answered precisely.
**Next step (when you want it):** test "pick between two cars" on paper with two friends.

## 6 · The posting machine
**Where it is:** goal 3–5 short videos a week; two on the record, from September.
**Next step:** post one this week and log it. The streak starts at one.

## Your tracker
- [ ] get the live market tracker for cars working
- [ ] form 2 ideas or bring 2 ideas to life
