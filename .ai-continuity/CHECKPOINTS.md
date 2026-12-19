# Checkpoints and recovery

## 2026-12-19 • PUBLIC-VENUES-002 • b734293

b734293a5231a08a394d8fae10bcb6a3bb2b3fcb on codex/interactive-public-venues. Phase 2 is local only on codex/interactive-public-venues. Phase 1 was committed at 01dc843 and matches origin/main. No push or deployment. All 288 unit tests, typecheck, changed-file lint, production build and seven venue journeys passed. The waypoint, phone, Pause and vehicle checks passed. The separate custom-hire return check is intermittent on both builds. The passenger can exit safely but the keke and oncoming bus can then block each other. Traffic and vehicle physics were left unchanged.

## 2026-12-18 • v0.2.0-arcade-polish

Verified release baseline 92c916a9802f3bd4874d48fbafc4db4eac2711b9 on main, origin/main and the release tag. The baseline passed 275/275 unit tests.

## Phase 1 • 01dc8431b489147d3977cfd48daebdfa52052e07

Phase 1 is committed at 01dc843 on main and origin/main. It passed 280/280 unit tests.

## Local Stage 7 snapshot before Stage 8

2026-12-15. The working tree held 21 Stage 7 files on top of Game Feel. A separate index in the ignored artifacts folder captured tree 2f37ca5b87942706d6effa410a52a7835a88ac88. The binary patch artifacts/stage7-inventory.patch contains those changes relative to 7a87f6e. Both are local recovery aids. The user's normal Git index was left alone.

## Stage 7/8 committed checkpoint

- 2026-12-15 Stage 7 Inventory + Stage 8 Accessibility at `413707d`. Stage 9/10 cleanup (hash refresh, Effurun source fix, lint) at `bdf212a`. Both on `origin/main`. All 262 unit tests pass. Build, typecheck and lint clean. Physical phone review of Inventory and Settings outstanding.

## Last committed verified state

- 2026-12-14 Game Feel at `7a87f6e93b755af1e512512802b47075d70ec0d3`. Local main matches the release the user confirmed live on Vercel. Stage 7 is separate local work with no new commit.

- 2026-12-13 vehicle physics at `eae3502805b976f34b8a075529f8d55deb0699ef`. Local and GitHub main match. Vercel reports success, the game bundle includes the new impact handlers, and the focused checks passed on resume.

- 2026-12-13 PWA auto-update at `4832999224605f298af544776cdbb1afe11ede8e`. Local and remote `main` match. Local Edge and WebKit verified build replacement and offline startup. Vercel reports success and serves the updated worker. Physical phone verification remains open.

- 2026-12-12 interactive City Map at `cf82d30f568bc881482ab76432b3b38e3ef8c801`. The user verified mobile pan, pinch and district selection and confirmed the Vercel release. Local `main` and its recorded `origin/main` match. Stage 6 work is local above this checkpoint.

- 2026-12-12 cinematic Pause on `main` at `3ca97f3d66794ccb4035ef9cff59fd7e8cf3e38f`. The user confirmed the pushed release and mid-ride checkpoint behavior. Local `main` and its recorded `origin/main` match this commit. Stage 5 is a local working tree above it.

- 2026-12-12 free-look camera on `main` at `3f75123e83d406bc41435412393ac41a774ce57a`. The user confirmed the pushed Vercel build works. The cinematic Pause changes are a local working tree on top of this commit.

- 2026-12-12 collision release on `main` at `3e22e7bc1fcdcf7d5e6836e152dbd8a7b51a5a78`. User phone acceptance, GitHub branch hash and successful Vercel status verified. Local unit tests passed 238/240 with the two existing appearance and Effurun hash failures.

- 2026-12-05 camera release: private game source `527e22c` and public game-only `169a905` are pushed; the same Pages URL serves `index-BN05r0TL.js`. Local and live desktop/844×390 city-camera journeys, local combat/Free Roam/scene cleanup, repository-path WebKit/PWA and live WebKit passed. The 122-file package contains no source or internal records. A test-only live camera harness follow-up is in private source `8eabeee`; live cold-cache PWA and physical iPhone acceptance remain open. Preserve unrelated uncommitted world-scale edits in the workspace.

- 2026-12-04 Warri Chapter 1 release: private source `b42b11c` on `codex/character-stage4-generator` and public compiled-game commit `1296a79` on `main`. The stable Pages URL serves `index-CcBsKzj_.js`; local and live desktop/landscape-touch route, WebKit and PWA checks passed. The source passed 224 units, typecheck, lint and formatting. Physical iPhone review is pending. Restore this source commit and rebuild with `GAME_BASE_PATH=/the-four-cities-game/` to reproduce the public game; the source stays private.

- Private game source branch: `codex/character-stage4-generator`.
- Private source commit: `7758705d77e033001ac43349dbbe0fad6151f3f2`, pushed on 2026-12-01 after 207 unit tests, typecheck/build, lint, format and browser checks.
- Public compiled-game repository: `Esanerovo/the-four-cities-game`, commit `04a80442d456e6b2008daafadcfd38a560aeb684`, Pages HTTPS live and browser-tested. It contains built game files only.
- Recovery boundary: restore source from the private repository, then rebuild for `/the-four-cities-game/` before updating the public game repository. The user confirmed iPhone Home Screen landscape reopen and save persistence on 2026-12-01.

## Historical Stage 4 checkpoint

- Git branch: codex/character-stage4-generator.
- Commit: 1bd045b6bf117e738e3f5c7cdd8aceb3726cd814, deterministic NPC appearance selection.
- Stage 4 record: 169/169 unit tests and typecheck, lint, format and production build passed on 2026-11-15. The current audit independently reran the 169 tests.
- This commit has no .ai-continuity folder. CONT-001 records and tooling passed their local checks on 2026-11-15, but remain uncommitted. They are verified working-tree changes, not a new committed checkpoint.
- CONT-002 hospital visitor integration also passed its unit, build, desktop and phone-sized browser checks on 2026-11-15, but remains in the uncommitted working tree. No new committed or archive checkpoint was created.

## Recovery archives

- ../four-cities-character-stage1-baseline-2026-11-10.tar.gz exists; documented size 211,605,584 bytes and SHA-256 BA9A527A0FE1ABDAFA47A4B6C3B697D43A74BD6B10C065577EB79A6D427D775E. It predates Stages 2–4.
- ../four-cities-version-1-public-venues-2026-11-10.tar.gz exists; documented size 211,605,584 bytes. It predates the committed character stages.
- ../four-cities-campaign-acceptance-2026-11-08.tar.gz exists; documented size 211,576,185 bytes. It predates later Version 1.0 changes.

Archive existence and sizes were inspected in the current audit; their contents and hashes were not independently revalidated. Do not overwrite archives or use destructive Git recovery. Inspect Git diff and the records before choosing a recovery source.
