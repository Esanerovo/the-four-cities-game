# Ten resident integration

Accepted implementation: the ten approved neighborhood residents become physical, approachable NPCs, separate from the nine story identities. Preserve the five physical chapter NPCs, map collision, objectives, local saves and phone controls.

Acceptance criteria: ten registered residents and safe spawns/routes; correct painted idle/walking sprites and conversation portraits; role-specific replies and revisit recognition; all seven building counters use the appropriate staff portrait/talking lifecycle; journal lists all ten residents; no ambient progress/evidence/trust writes; meaningful geometry, art, desktop/mobile and chapter regression checks.

Residents are authored in maps/tideward.tmj and src/shared/neighborhoodLife.ts. Runtime art uses three transparent atlases under public/assets/characters/ and CSS crops of the approved concept portraits through residentPortrait.ts. StoryWorld owns movement and targeting; StoryPanel owns portrait menus and bounded session familiarity. No new dependencies or save schema are needed.

The scene has fifteen NPCs: five story characters plus ten residents. All use short validated routes or existing story positions. Building counters are outdoor conversations. Residents do not sell goods, issue rewards or grant mission evidence. One isometric facing is mirrored horizontally; full directional animation and interiors remain future work.

Verification and final results are recorded in PROJECT_STATUS.md. Sprite prompts are preserved in art/interaction-references/RESIDENT_SPRITE_PROMPTS.md. Original reference art is retained.
