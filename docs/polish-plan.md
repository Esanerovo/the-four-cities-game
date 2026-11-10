# Campaign polish implementation plan — 2026-11-04

This plan follows the current source and the baseline in `polish-audit.md`. Preserve the fictional Tideward world, all existing art and controls, and every valid saved game. Work in small, verifiable stages; record the actual check result after each stage and make a new named checkpoint without replacing earlier archives.

1. **Warri route and blockers.** Play the current Chapter 1 → W-17 → witness/contact → Meridian → Motor Park route in a browser; repair demonstrated blockers or misleading objectives. Check reload, doors, collisions, transport and touch where the route uses them.
2. **One campaign journal.** Add a read-only projection of `CityCampaignStore` to the existing journal and objective UI. Show each city's active step, discovered clues, completed steps, contact and ending choice. Retain the existing city save key/schema and avoid duplicate progression events. Test old/new/damaged saves and travel unlocks.
3. **Later-city identity and purposeful interactions.** Vary the three maps' road/district composition and architecture within current navigation contracts. Add a small number of explicit mission-critical entry/exit locations and city-specific actions, saving any new choice via a versioned migration. Check return position, camera, controls and collision.
4. **Combat and gym.** Run the outdoor and indoor combat flows, fix observed input/hit/recovery issues, improve distinct boxing/MMA feedback and member activities, and verify outfit restoration on every exit path.
5. **Time and mobile.** Define WAT lighting versus saved gameplay schedule policy, verify pause and scene changes, improve phone-sized touch/landscape/safe-area behaviour where measured. Physical device results must be labelled separately from emulation.
6. **Loading and performance.** Profile startup and active scenes, then split or defer assets where measurements show a benefit. Keep browser loading and visual quality intact.
7. **Campaign acceptance.** Play new-game through all four cities, final choice, Warri return and reload; test a supported older save and a damaged save. Run the five project scripts and relevant browser smokes. Record browser/device coverage, FPS and bundle measurements, known limits, and a final checkpoint reference.

For each implementation stage: inspect the relevant paths, change only what is required, build and test, verify in the running browser, create a distinct checkpoint, and update project status with what was actually observed.

## Status — 2026-11-05

- Stages 1–3: Warri Chapter 1, district counters, Motor Park transport, later-city journal, objectives, contact dialogue, distinct city roads/facades and three records rooms are implemented and checked in browser. The complete Meridian route is not yet covered by one continuous browser test.
- Stage 4: Existing outdoor combat and boxing/MMA gym checks pass; additional grounded MMA art and richer member equipment activity remain open.
- Stage 5: Clock policy and damaged-clock recovery are implemented; phone-sized portrait/landscape touch flows pass in emulated Edge. Physical rotation and sustained device performance remain unverified.
- Stage 6: Deferred 7.52 MB of gym outfit requests from city startup and measured short browser frame samples. The production JavaScript chunk still exceeds 500 KB.
- Stage 7: A physical later-city journey from a valid completed Warri checkpoint reaches the final decision, Warri return and reload. Chapter 1 and Warri district transport pass separately. A single fresh-save run through every Warri and later-city stage remains an acceptance gap.

## Status — 2026-11-08

- Stage 7's browser acceptance gap is closed. `npm.cmd run test:campaign` starts a new game and uses keyboard movement and in-world interactions through Chapter 1, all three W-17 district counters, the witness and Amara choice, all six Meridian Trail counters, ally handoff, the Motor Park coach, all 18 later-city leads, the three records offices, the Abuja decision, Warri return and reload. No story, Trail or city progress is seeded during this run.
- The separate seeded later-city smoke remains useful for a shorter regression check. Physical Android/iPhone input, rotation and sustained performance still require a real device.
