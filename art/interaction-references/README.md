# Interaction and ordinary NPC design proposal

These are original design references created for review on 2026-10-11. They do not change runtime behavior or replace game sprites.

## Suggested interaction preference

Use portrait-and-context choices for named chapter characters and building staff. Include the person's portrait, role, location and short mood label. Offer no more than three primary choices at once, with additional story choices when meaningful. Give choices specific to the encounter rather than displaying unavailable actions.

Use a shorter greeting and one or two responses for ordinary passersby. On compact phones, place these in a bottom sheet so dialogue does not compete with world labels. Keep a clear exit, keyboard focus and comfortably sized buttons. A wheel is an alternative for targets with several actual actions; it is not required for the current conversations.

Interaction-options.html is an editable, locally viewable comparison board. Its first two examples have simple illustrative button responses. Interaction-options.png is the rendered comparison. The landscape board presents concepts; its portrait placeholder is explicitly marked. Named story dialogue and existing local counter interactions remain as implemented.

## Ordinary NPC direction

- Market trader: warm face, rust blouse and headwrap, cream apron, dark skirt, practical shoes, relaxed greeting. Small baskets and striped shade connect them to the lively market frontage.
- Shop worker: teal short-sleeve shirt, charcoal trousers, delivery satchel and parcel, attentive relaxed posture. A modest residential or studio frontage fits their everyday deliveries.
- Yard loader: ochre cap and reflective vest, charcoal shirt, navy work trousers, sturdy boots, broad working silhouette. Freight crates and a clear loading path give the place a busy, watchful mood.

These are proposed appearances, not additions to the nine named story characters. Keep each ordinary resident's face distinct from the story cast. Later variants can change age, hair, build, clothing condition and accessories while retaining readable job silhouettes. Do not treat wardrobe or demeanor as proof of a character's motives.

## Provenance

NPC concept artwork uses the built-in image generation tool with the existing original painted character sheet as a style reference only. The interface comparison is original HTML/CSS rendered locally. The world background comes from this game's own screenshot. No external game assets or celebrity likenesses are used. See PROMPTS.md for the complete NPC generation prompt.

## Expanded ten-person roster

See TEN_NPCS.md for the implemented roster: trader, shop worker, loader, caretaker, studio assistant, counter clerk, workshop assistant, arcade attendant, receiving clerk and food vendor. All ten now appear in the game with safe routes and conversations. Portraits crop the three preserved concept sheets. Three transparent runtime sprite atlases provide fifty idle/walking frames; complete prompts and corrections are in RESIDENT_SPRITE_PROMPTS.md. These residents remain separate from the nine named story characters. The interface alternatives remain review concepts.
