# All-character 360° design views

Created 2026-10-12 with built-in image generation using the existing project character references. Seven selected painted sheets cover **21 characters × 8 angles = 168 full-body design views**. Each sheet is 1672×941 pixels with three character rows and eight angles per row.

Angles: front 0°, front-right 45°, right 90°, back-right 135°, back 180°, back-left 225°, left 270°, front-left 315°. View labels describe the illustrated rotation, not map movement keys. These are design references for faces, silhouettes, clothing, rear seams, headwrap/apron ties, and carried accessories. Separate transparent atlases derived from these sheets now provide the game's directional frames; these original sheets remain reference artwork.

| Sheet                                                                        | Characters                                            |
| ---------------------------------------------------------------------------- | ----------------------------------------------------- |
| [01-tega-efe-malik.png](01-tega-efe-malik.png)                               | Tega, Efe, Malik                                      |
| [02-amara-kemi-ifeoma.png](02-amara-kemi-ifeoma.png)                         | Amara, Kemi, Ifeoma                                   |
| [03-adrian-emeka-boma.png](03-adrian-emeka-boma.png)                         | Adrian, Emeka, Boma                                   |
| [04-market-shop-yard.png](04-market-shop-yard.png)                           | Market trader, Shop worker, Yard loader               |
| [05-caretaker-studio-counter.png](05-caretaker-studio-counter.png)           | Caretaker, Studio assistant, Counter clerk            |
| [06-workshop-arcade-receiving-v2.png](06-workshop-arcade-receiving-v2.png)   | Workshop assistant, Arcade attendant, Receiving clerk |
| [07-food-vendor-sparring-partners.png](07-food-vendor-sparring-partners.png) | Food vendor, Sparring partner 1, Sparring partner 2   |

## Coverage

All nine story identities are included, even Efe, Adrian and Emeka who currently appear only through records. All ten authored neighborhood residents are included, together with both new sparring partners. Repeated procedural transit passengers reuse generic people; they are not additional distinct cast identities. The red/blue sparring figures have proposed painted faces/builds; the live fight still uses simple code-drawn models.

## Inspection and preservation

Visually checked all seven selected sheets for roster coverage, eight views, full bodies/shoes, front/side/rear orientation, clothing palettes and readable labels. A targeted edit removed erroneous metal tools in rear views of the arcade attendant; use the **v2** sheet for that group. The first 06 sheet remains as a draft. Generated originals and all previous project artwork are preserved. Before production sprites, individually align proportions, accessory handedness and exact angle increments, then create separate transparent idle/walking/combat frames and test direction switching. The sheets provide visual guidance, not mechanically verified animation geometry.

[Exact generation and correction prompts](PROMPTS.md). No runtime source, story data or saved progress was changed. No new dependencies or external licensed artwork were used.

## Runtime integration — 2026-10-12

These original reference sheets now drive the selected 21 transparent runtime atlases in public/assets/characters/directional/. Each has eight directions and three poses. Exact runtime generation/correction prompts: SPRITE_PROMPTS.md. In the game, open Journal → Character designs to view the entire roster. Earlier reference-only statements describe the original design milestone.
