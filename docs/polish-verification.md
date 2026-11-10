# Campaign polish verification — 2026-11-05

## Full campaign acceptance update — 2026-11-08

`npm.cmd run test:campaign` now starts with a **fresh, empty browser save** and plays the complete available route in one Edge session. It walks and interacts through Malik, the vehicle and delivery records, the Market/Freight/Creekside W-17 leads, Ifeoma's witness account, the Amara choice, all six Meridian Trail records, the ally handoff and the Motor Park coach. In the same save it completes all 18 ordered leads in Lagos, Port Harcourt and Abuja, including each mission office, saves the Abuja source-protection decision, returns to Warri, reloads and verifies the Warri and city campaign records. The test does not seed or edit mission progress. Its walking helper reads the existing solid map geometry to choose reachable ground routes and sends normal keyboard input. The successful run produced no browser errors.

New test files are `tests/warriCampaignJourney.smoke.mjs`, `tests/world-navigation.mjs` and `tests/later-city-journey.mjs`; `package.json` exposes the full route as `test:campaign`. This closes the single-save coverage gap recorded below. The shorter `campaignJourney.smoke.mjs` still checks later cities from a valid completed-Warri checkpoint.

Current project checks: `npm.cmd test` passed 148/148, `npm.cmd run typecheck` passed, `npm.cmd run lint` passed, `npm.cmd run format:check` passed and `npm.cmd run build` passed. Vite built 105 modules and emitted the same 1,604.18 KB JavaScript chunk (443.15 KB gzip) with the >500 KB advisory. No production gameplay source, art, save schema or map geometry changed in this acceptance update. This browser route uses desktop keyboard input; earlier emulated touch checks remain separate, and no physical Android/iPhone test was performed.

The newly built game is served by `npm.cmd run preview:mobile` at `http://192.168.0.4:4173/` on the current Wi-Fi network. An HTTP check returned 200 and the game title. This is a local-network link while the preview process stays running, not a public hosted URL or physical-phone play result. The new source checkpoint is `../four-cities-campaign-acceptance-2026-11-08.tar.gz`; the earlier archives remain in place.

## What changed

| Area             | Work completed                                                                                                                                                                                                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Campaign journal | A read-only projection of validated city saves adds Lagos, Port Harcourt, Abuja, checked findings, current steps and the saved Abuja choice to the existing journal. The city objective sidebar now follows the next district and landmark.                                                                            |
| Choices          | Existing Warri Amara/Kemi/Boma choice changes later-city introductions. Ifeoma and Malik trust flags determine optional source-context dialogue with the first local contact in each city. Public records stay accessible in every branch. The final choice is saved and reflected in the journal and return dialogue. |
| Later cities     | Each city has different secondary roads, facade details, ambient roles and local dialogue. One staffed mission office per city has a real record interaction behind a marked entrance. Exterior buildings remain solid. Entry, exit, player position, input and camera are preserved.                                  |
| Time and saves   | Real WAT lighting and the saved advancing activity schedule are explained in the startup screen and `polish-time.md`. A damaged activity-clock save is retained without a silent write until explicit New game. The city save remains version 1; supported legacy discovery data migrates in memory.                   |
| Loading          | Four boxing/MMA outfit atlases, eight files totaling 7.52 MB encoded, now load on gym entry rather than before city play. The gym's actual outfit textures still appear in boxing and MMA.                                                                                                                             |
| Tests            | Added journal/office/clock assertions, a physical later-city movement journey, three focused office routes, a startup-request profiler and updated two-fighter combat checks.                                                                                                                                          |

Main source files touched: `src/shared/story/cityJournal.ts`, `cityCampaign.ts`, `cityDistrictMap.ts`, `cityMissionInteriors.ts`, `src/shared/worldClock.ts`, `src/client/story/StoryPanel.ts`, `CityCampaignStore.ts`, `src/client/scenes/NeighborhoodScene.ts`, `CityCampaignScene.ts`, `InteriorScene.ts`, `GymInteriorScene.ts`, `src/client/presentation/directionalArt.ts`, `src/client/systems/WorldClockStore.ts`, `ExpandedTideward.ts`, and `index.html`. Test and documentation files were added or updated under `tests/`, `scripts/` and `docs/`. No established art was replaced and no save key changed.

The final save-recovery pass also found and fixed a startup failure when a browser denies all local-storage access. `CityCampaignStore` and `WorldClockStore` now catch that access, show session-only warnings and keep the game playable. Their reset paths remain session-only when storage is unavailable. `node tests/storage-ui.smoke.mjs` passed both the damaged-save and unavailable-storage cases; `node tests/storyTrail.smoke.mjs` passed a supported older district-save migration.

## Baseline and final checks

The pre-change baseline was 144/144 unit tests with typecheck, lint, formatting and build passing. The final project checks were run from `harborline` with Node 24.21.0 and npm 11.19.0:

| Command                    | Result                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------ |
| `npm.cmd test`             | Passed, 148/148                                                                            |
| `npm.cmd run typecheck`    | Passed                                                                                     |
| `npm.cmd run lint`         | Passed after correcting test-script globals                                                |
| `npm.cmd run format:check` | Passed after formatting the clock store and test scripts                                   |
| `npm.cmd run build`        | Passed, Vite 8.3.4, 105 modules, JS 1,604.18 KB / 443.15 KB gzip; >500 KB advisory remains |

Browser checks that passed: `npm.cmd run test:chapter`, `node tests/chapterDistrict.smoke.mjs`, `node tests/district-journey.smoke.mjs` (desktop and phone-sized), `node tests/cityCampaign.smoke.mjs` (1280×800 and 844×390), `node tests/campaignJourney.smoke.mjs`, `node tests/cityContacts.smoke.mjs` (trusted and guarded witness branches), all three variants of `tests/cityOffice.smoke.mjs`, its phone-sized touch variant, `node tests/combat.smoke.mjs`, `node tests/gym.smoke.mjs`, `node tests/gym.mobile.smoke.mjs` (portrait and landscape), and `node tests/gym.production.smoke.mjs`. The built game also passed the Lagos office check through the Wi-Fi preview address with an 844×390 touch browser.

At the time of the earlier pass, the later-city journey started from a **validated completed Warri checkpoint**. It physically moved and used minibuses through all 18 later-city leads, entered the three offices, chose the Abuja source-protection ending, returned to Warri and reloaded the save. Chapter 1 and Warri W-17 counters were then verified in separate browser tests. The 2026-11-08 acceptance run above now covers the uninterrupted new-game-to-ending route. No physical Android or iPhone was connected. Emulated Edge touch, rotation layout and FPS are not physical handset results.

## Measured loading and frame samples

The repeatable browser startup profiler is `node scripts/profile-startup-assets.mjs`. In fresh Edge contexts it found 190 requests before the deferred load, including eight gym files totaling 7.52 MB encoded. Afterward it found 182 requests and zero gym files on the city startup path. Single desktop/phone-sized menu-to-play timings were 9.50/6.58 seconds before and 7.99/5.88 seconds after; run-to-run variability prevents treating those times as a reliable speed guarantee.

`scripts/profile-city-people.mjs` sampled four seconds of requestAnimationFrame intervals in the development game. At Market Extension it measured 60.1 FPS desktop and 60.1 FPS phone-sized emulation, with 0 frames over 33 ms in each sample. At the core it measured 56.3 FPS desktop (13 frames over 33 ms) and 59.8 FPS phone-sized (1 frame over 33 ms). Samples are saved in `artifacts/city-people-performance-market.json` and `artifacts/city-people-performance-core.json`. They do not establish sustained performance or battery/thermal behaviour. The production JavaScript chunk and several 2.47–3.13 MB PNGs remain optimization targets.

## Remaining work and risks

- The full fresh-save route covers the Amara and source-protection choices. Kemi/Boma and the public-record ending retain focused tests; those alternative full routes have not each been played from a new save.
- Three later-city offices are purposeful but most venues remain outdoor conversations. NPCs use simple local pacing, and city-specific activities are still modest.
- Boxing/MMA state, scoring, outfits and two-round flow work, but bespoke grounded, clinch and takedown art is limited. The game is a 2D training game, not a UFC simulation.
- WAT controls lighting while the saved activity clock controls schedules. The startup text explains the distinction; the clocks can intentionally show night lighting with daytime activity schedules.
- Built JavaScript remains over the warning threshold. The short browser frame samples and emulated touch checks do not replace physical-device testing.
- Local browser saves do not sync automatically between computers, browsers or phones.

## Run locally and on a phone

From `C:\Users\USER\Documents\ChatGPT\Banking\harborline`:

1. Run `npm.cmd install` if dependencies are missing.
2. Run `npm.cmd run dev` and open `http://127.0.0.1:5173/` on this computer.
3. For the built game, run `npm.cmd run build`, then `npm.cmd run preview:mobile`. On the same Wi-Fi network, open the `Network:` address printed by Vite on the phone. At verification time it was `http://192.168.0.4:4173/`; the address can change.
4. Start the game from the loading menu. On a phone, use landscape when the browser allows it; the game retains its sideways fallback where rotation cannot be requested. The preview command must remain running and the local firewall must allow the connection.

## Checkpoint

The prior recoverable archive was not replaced. The new checkpoint is `../four-cities-campaign-polish-2026-11-06.tar.gz`; it excludes dependencies, generated build output, browser artifacts and Git internals. Its existence and contents are verified after creation.
