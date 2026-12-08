# Events near me

**Started by Jax, 18 Oct 2026.** Type in an area; see car events happening near it.

## The basic flow
1. The user types a **city or zip code** (never a street address: enough to find events, and nobody shares where
   they live).
2. Velocity shows events near there, on a list and a map.
3. Tap an event for what it is, when and where, and a link.

## Still open (Jax decides)
1. **Which kinds of events?**
   - **Car events only:** car shows, Cars & Coffee meets, track days, auctions. Gideon's pick: it keeps Velocity
     focused, people search for it, and auctions tie into the Market, since that's where its prices come from.
   - Car events plus motorsport races and dealership launches.
   - Anything nearby (wider, but pulls Velocity away from cars).
2. **How far is "near"?** 10, 25 or 50 miles?
3. **Where the list comes from.** "Actively tracks" means checking a public event listing. If the best source needs
   an account or costs money, that goes to Mr. Sharp.

## First build step
Make `events.json` by hand with ten real car events near you (name, date, city, type, link) and put them on a
Leaflet map (TOOLKIT.md → Events near me). Then the search box.
