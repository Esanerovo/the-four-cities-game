# Ten neighborhood NPC designs

Implemented roster for The Four Cities, 2026-10-11. All ten ordinary residents are physical, approachable NPCs in the playable Tideward map, separate from the nine named story characters.

| No. | NPC                | Proposed location                | Visual identity                                            | Interaction style                                           |
| --- | ------------------ | -------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------- |
| 1   | Market trader      | Market frontage                  | Rust blouse/headwrap, cream apron, goods basket            | Welcoming; market work and community directions             |
| 2   | Shop worker        | Quay House street                | Teal shirt, dark trousers, delivery satchel and parcel     | Relaxed; deliveries, residential and studio directions      |
| 3   | Yard loader        | Warehouse yard                   | Ochre reflective vest/cap, dark workwear, boots            | Practical; loading work and caution about unverified gossip |
| 4   | Caretaker          | Quay House entrance              | Sage polo, brown trousers, grey beard, keys                | Calm; visitor guidance and residential boundaries           |
| 5   | Studio assistant   | Studio 04 frontage               | Lilac shirt, indigo jeans, short afro, print portfolio     | Thoughtful; creative work and directions to Amara           |
| 6   | Counter clerk      | Post House counter               | Pale blue blouse, navy trousers, spectacles, folder        | Composed; inquiry procedure and directions to Kemi          |
| 7   | Workshop assistant | Workshop frontage                | Cream tee, navy coveralls at waist, rag/spanner            | Practical; repair work and directions to Malik              |
| 8   | Arcade attendant   | Arcade frontage                  | Plum polo with ochre trim, charcoal chinos, score notebook | Friendly; leisure chatter and local directions              |
| 9   | Receiving clerk    | Warehouse receiving desk         | Slate-blue work shirt, taupe cargo trousers, clipboard     | Organized; receiving procedure and paperwork guidance       |
| 10  | Food vendor        | Proposed small market food stall | Indigo headwrap, mustard blouse, waist apron, serving bowl | Warm; food-stall conversation and neighborhood chatter      |

## Reference sheets

- neighborhood-npcs.png: designs 1–3 (existing reference).
- neighborhood-npcs-04-07.png: designs 4–7.
- neighborhood-npcs-08-10.png: designs 8–10.

Each concept includes full body, face and isometric appearance reference. These are concept sheets, not transparent animation atlases. Existing named characters keep their own distinct identities. No trade, jobs, interior maps or rewards are implied by the proposed occupations.

## Integration direction

The resident profile system supplies role, location, palette, mood and authored replies. All ten use portrait-and-choices conversations, painted idle/walking sprites, and validated short routes. The seven buildings use their corresponding staff portraits and talking lifecycle. The food vendor walks along the existing market's west frontage; no new food-stall building or trading system was added. See docs/specs/TEN_RESIDENTS.md and PROJECT_STATUS.md for verification.

## Provenance

All new sheets use built-in image generation and the original three-person neighborhood sheet as a style reference. Prompts are saved in TEN_NPC_PROMPTS.md. Preserve existing references and original generated outputs.
