# Warri Chapter 1 QA — 2026-10-11

## Environment and results

Windows, Node 24.21.0, npm 11.19.0, Git 2.56.0.windows.2. Browser checks use Playwright 1.64.0 and installed headless Microsoft Edge. Stack remains Phaser 3.90.0, TypeScript 6.0.3, Vite 8.3.4; dependency lock unchanged.

| Check                                       | Actual result                                                                                               |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| npm.cmd test                                | 36 passed, zero failures                                                                                    |
| npm.cmd run typecheck                       | Passed                                                                                                      |
| npm.cmd run lint                            | Passed after window.localStorage correction in browser tests                                                |
| npm.cmd run build                           | Passed; Phaser bundle-size advisory, no build error                                                         |
| test:browser, development                   | 12 groups passed                                                                                            |
| test:mobile, development                    | 12 groups passed at three layouts                                                                           |
| test:presentation, development              | Reduced motion and eight immediate pause/resume cycles passed                                               |
| test:chapter, development                   | Four groups passed: actual traversal/keyboard choices, gated records/witness, outcome/journal, reload/reset |
| test:npc, development                       | Physical Malik, talk pause, close/resume passed                                                             |
| node tests/touch-story.smoke.mjs            | Real thumbstick travel to Ifeoma, touch disclosure and portrait-to-landscape dialogue passed                |
| test:story-ui, development                  | All three contacts at three phone layouts, journal and reload passed                                        |
| test:story-ui, production                   | All three contact outcomes at the same layouts passed                                                       |
| test:mobile, production                     | 12 groups passed at three layouts                                                                           |
| node tests/storage-ui.smoke.mjs, production | Corrupt-save preservation/reset and unavailable-storage session play passed                                 |
| test:browser, production                    | Five groups passed; no runtime errors                                                                       |

The full chapter test uses ordinary keyboard navigation and visible dialogue controls, starting fresh. Outcome layout tests inject a valid versioned public save checkpoint to exercise supported continuation. They do not use developer game mutation, teleporting or production telemetry. Unit tests complete all three full logical branches and reject early/conflicting/duplicate progression.

## Repeat checks and fixes

Initial save tests exposed a TypeScript parameter-property construct unsupported by Node's native stripping; the store constructor now explicitly assigns its injected storage field. A mobile journal assertion initially searched for a title without its status suffix; corrected to the actual visible heading. Test lint errors for an undeclared localStorage reference were fixed using window.localStorage. Two walking repeats overshot coarse input waypoints, selecting Malik instead of the slip or stopping beyond warehouse range; waypoints were tightened and the entire mission repeated successfully. An NPC repeat during formatting/hot reload timed out; the stable repeat passed.

## Reproduce

In one terminal run npm.cmd run dev (or dev:mobile for LAN). In a second terminal, from the game folder:

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npm.cmd run test:browser
npm.cmd run test:mobile
npm.cmd run test:presentation
npm.cmd run test:chapter
npm.cmd run test:npc
npm.cmd run test:story-ui
node tests/touch-story.smoke.mjs
node tests/storage-ui.smoke.mjs
npm.cmd run build
```

Do not edit application source while browser checks run. For production, start npm.cmd run preview, set GAME_URL to http://127.0.0.1:4173, then run test:browser, test:mobile, test:story-ui and storage-ui; clear the variable afterwards. Full traversal and touch-story use development read-only positional assertions and should not be run against production.

## Limits

No physical phone, iOS Safari, low-end device performance benchmark, external hosting, account/backend, Tiled editor session or second-mission fieldwork was tested. The compass gives direction, not obstacle-aware navigation. Saves restore story but not position. Screenshots are ignored local artifacts, not shipped assets. No claim of final art, audio or a complete multi-city game.

## Final visual review

Reviewed compact phone outcome, landscape witness dialogue and scrolling journal screenshots. Fixed modal selector specificity so focused choice text stays light on its dark background. All three production outcome layouts were repeated with an explicit computed-text-color assertion, and the rotated physical witness conversation passed again. Final formatting/source-reference results are completed below.

Final npm.cmd run format:check and npm.cmd run lint passed; npm.cmd test repeated with all 36 passing. The complete source reference was refreshed after the final documentation update.

## Isometric regression — 2026-10-11

The camera update passed 39 unit tests, lint, type checking/build, the dedicated isometric screen-right check, 12 development desktop groups, all four full chapter groups, physical NPC lifecycle, 12 development mobile groups, rotated touch witness conversation and two presentation checks. The production build passed five desktop groups, 12 mobile groups, all three saved contact outcomes/reloads and two storage failure/reset cases. Geometry and story save schema were unchanged. See docs/specs/ISOMETRIC_VIEW.md for the paired-key test adjustment and remaining physical-device/art limits. Final formatting passed after source-reference refresh.
