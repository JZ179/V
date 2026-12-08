# Car photo ID

**Started by Jax, 29 Oct 2026.** Point your phone at a car; Velocity tells you what it is.

## Decided
- **It lives in Velocity.X.** People already do this at car meets.
- **The result is the name plus a link into the Registry** (specs, sources, "Make the case"). That's what makes it a
  Velocity feature and not something any app could do. *(Other options were: name only; name plus a Market price.)*

## Still open (Jax decides)
1. **When it isn't sure** (blurry shot, half a car, a rare one-off it has never seen): guess anyway, show its top 3
   guesses, or say "not sure, take another shot"? Same lesson as Find Your Lane: vague input gives wrong answers, so
   the honest move matters.
2. **Privacy rule, before anything ships:** photos catch license plates, faces and where they were taken. Decide:
   recognise on the phone and never upload, blur plates and faces before anything is saved, and drop the photo's
   location data.
3. **Which cars first.** Your ten is a good start: about 50 photos each.

## First build step
Train an image-recognition model on your ten (TOOLKIT.md → Car photo ID), load it in a page with the camera, and get
one right answer from one real photo on your phone. Then the "not sure" rule, then the Registry link.
