# Neighborhood people and building interactions

Accepted scope: contextual outdoor interactions for the existing Tideward district, with reusable ordinary NPC customization and an atmosphere specific to each place.

## Acceptance criteria

- Existing market trader, shop worker and yard loader are approachable and have distinct clothing, local identity, work replies and neighborhood knowledge.
- Every authored building has a reachable, nearby entrance interaction with a staff response, visual atmosphere and local guidance.
- Movement pauses during conversations. Residents stop, face the player in their model, then resume their route on closing. Keyboard focus, Escape and phone buttons work.
- Range and walls still govern targeting; visiting a building does not bypass collision or investigation prerequisites.
- Local conversation does not grant evidence, rewards or trust. A bounded three-resident session familiarity remembers repeat greetings and resets on New game/reload.
- Check all entrances, conversation lifecycle, compact/landscape layout, chapter traversal, existing mobile controls and production build.

## Implementation

src/shared/neighborhoodLife.ts defines three resident profiles, seven place profiles, validated entrance targets and pure story-aware context. New profiles specify role, place, mood, dialogue and outfit palette. The resident clothing choices are apron, everyday shirt and reflective vest/cap. Place details are plants, signs, awnings and freight crates.

StoryWorld creates resident targets that follow moving actors and building targets positioned fourteen ground pixels outside each building's south wall. Residents use a 48-pixel interaction radius; doorways use 36 pixels. Both use the existing nearest eligible target and line-of-sight rules. Neither ignores building solids. Named characters and evidence points retain their existing targeting and dialogue.

StoryPanel renders local work, place and context choices. A session Set tracks returning visitors with only the registered resident/building IDs accepted. The New game action clears it. StoryStore and the save schema are unchanged. Conversations have no timer, random text generation, online service or permanent NPC memory.

IsometricView uses original geometric resident textures from residentArt.ts, role labels and decorative building frontage details. These decorations do not create new collision obstacles. Named character portraits/sprites are preserved. Neighborhood identity panels use role and mood labels without borrowing a named character's portrait.

## Practical limits

Buildings support entrance/counter interactions outdoors; interiors and moving building staff are not implemented. Trade, jobs, money, inventory and vehicle services are not functional. Resident clothing is authored by a reusable profile, not a player-facing character editor. Greetings and replies are authored English text, without voiced audio or simulated crowds. Phone verification uses Edge touch emulation; physical phone/Safari verification remains open.

## Verification

Run node tests/neighborhood-life.smoke.mjs against development for market resident/revisit, market counter, pause/close, unchanged saves and 1024x768, 320x568, 844x390 layouts. Mobile layouts use real tap activation after keyboard travel. Run node tests/neighborhood-tour.smoke.mjs for actual ground traversal to every building and the remaining resident roles. Existing mobile tests cover real thumbstick travel. Unit tests validate all doorway geometry, wall/range rejection, missing/blocked profile errors and context that cannot mutate progress.
