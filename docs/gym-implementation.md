# Iron Quay Boxing Gym — implementation record

Updated 2026-11-02. This extends the existing Tideward game. The gym is a fictional venue south of the park; the pre-existing outdoor sparring activity and story coordinates remain.

## Implemented

- A labelled, solid gym exterior has a north-facing front door. Entry requires E or touch Interact. Exit selects a clear point in front of the building and blocks re-entry until the player leaves the door zone. The existing city save is preserved; a separate `fourcities.gym.v1` save records discovery, coach introductions, completions, best result, first-completion badges, and exterior position/facing. Live fight state is not saved.
- A separate angled top-down interior has a central four-post rope ring, an MMA mat, reception, water, lockers and 14 equipment pieces. Solid equipment and posts have distinct Arcade ground footprints. Ring ropes and equipment depth-sort by projected ground Y. The player uses the existing directional art and lower-body collider.
- Each saved game selects exactly eight non-trainer members from twelve named candidates with a stable seed and variable woman/man mix. They have dialogue, assigned stations and animated activity cues. Attendance follows an advancing gym game clock: late night is quiet and evening is busy. Members fade in/out over three seconds as attendance changes, and scheduling pauses during sparring. Their train/rest/drink movement is throttled and checked against solid equipment; movement recovers from a prolonged blockage.
- Coach Bayo starts boxing; Coach Zuri starts MMA. Both offer guide, accept and decline choices. The first accepted session presents its guide before the fight. The header has a persisted keyboard-remapping screen.
- Shared fight data defines windup, active and recovery phases, directional range/arc hit checks, health/stamina, guard, dodge, scoring, bounded arena movement, an AI coach, two timed rounds with a rest, results and a first-completion badge. Boxing has jab/cross/hook/uppercut. MMA has punches, low/body kicks, a clinch-to-takedown action, a timed grounded state and evade/stand-up. The fight display shows round, time, health, stamina, per-round scores and feedback. Synthesized bell/hit/block cues and brief camera impact shake are enabled where supported.
- Dedicated phone combat buttons work alongside the existing multi-touch movement stick. The existing virtual-landscape phone presentation remains in use.

## Important limits

- The residents reuse the existing directional character atlases. Their activity cues are lightweight overlays, not bespoke gym clothing, body builds or fully authored exercise animation sheets. Tega now has separate generated boxing and MMA walking/combat atlases, loaded only during the matching accepted session; these do not include bespoke kicking or ground frames.
- A saved advancing game clock now drives gym attendance and Tideward venue crowds. Existing Nigeria wall-clock lighting remains separate, so visual daylight and attendance can disagree. Member arrivals use a three-second fade at their assigned station; an authored walk through the entrance is still needed.
- MMA clinch and ground play is a compact training mechanic, not a full positional grappling system. There is no extended knee/reversal or ground-and-pound sequence.
- The existing pause overlay resumes play; quitting a gym session is available from its fight display after resuming. A separate gym-specific Esc submenu is not implemented.
- The gym has bell, hit and block sounds. Footstep and breathing cues, hit-stop, flash and pooled sweat particles are not implemented.
- Full physical Android/iPhone testing and a sustained mid-range-device FPS measurement are still needed. A 2.5-second emulated Edge sample measured 60 FPS in both portrait-virtual-landscape and native landscape; that is not a device guarantee. Off-screen resident art animation is skipped; their behaviour continues at 10 Hz.

## Validation

- `node --test tests/gym.test.ts` checks safe exit, two-round timing, active/in-range scoring, stamina spend, both simulated modes reaching results, save migration and badge-once behavior, eight stable residents, variable mix, attendance and equipment clearance.
- `tests/gym.smoke.mjs` uses Edge to check confirmed entry, scene load, coach dialogues, remapped jab, boxing/MMA start, pause/resume, safe exit and re-entry lock.
- `tests/gym.mobile.smoke.mjs` uses phone-size touch emulation for portrait and landscape entry, combat button layout, Jab input, and simultaneous move/held guard/release. Screenshots are in `artifacts/gym-*`.
- `tests/gym.production.smoke.mjs` checks the built game's gym entry/exit without development telemetry. The existing production browser smoke checks map loading, input, pause/resume and resize.
- On 2026-11-02, 138 project-wide unit tests, typecheck, lint, formatting and production build passed after the outfit update. Desktop gym flow confirmed the boxing/MMA texture switches and restoration; portrait and landscape touch emulation, production gym entry/exit and five production browser checks passed. A short emulated phone sample measured 60 FPS in both orientations after the outfit update. A prior concurrent browser run timed out on a trainer approach; the same mobile smoke passed when rerun alone. Physical phone performance remains unverified. The production build reports a large JavaScript chunk warning.

## Phone play

From `harborline`, run `npm.cmd run dev:mobile` for development or run `npm.cmd run build` then `npm.cmd run preview:mobile` for the built game. Use `ipconfig` to find the computer's Wi-Fi IPv4 address and open `http://<that-address>:5173/` (development) or `http://<that-address>:4173/` (preview) on a phone on the same Wi-Fi. Permit the local server through Windows Firewall if needed. Enter Tideward, travel to the **IRON QUAY BOXING GYM · ENTER** label south of the park, and interact at its north-facing door. Check the entry/exit prompt, both coach conversations, portrait rotation and landscape controls, holding Guard while moving, and pausing/resuming a round.
