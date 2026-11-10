# Tideward building style direction

Reference boards: homes-civic.png and market-freight.png, each 1536×1024, created with built-in image generation and visually inspected. playable-night.png shows the actual production game's implemented lighting, captured at 23:59 WAT in a browser test. Originals and prompts remain preserved.

Original design references for the seven buildings in The Four Cities, fictional Warri Chapter 1. Use painted low-rise forms that complement the approved NPCs: weathered plaster, corrugated metal roofs, shaded entrances and practical local signage. The reference styles are now implemented as original textured isometric geometry in the playable map. The boards remain concept art; the game samples their material swatches for seven cached building textures, rather than placing a complete board in the world.

| Building   | Appearance                                                                         | Place atmosphere         |
| ---------- | ---------------------------------------------------------------------------------- | ------------------------ |
| Quay House | Cream plaster, sage corrugated roof, veranda, louvered windows, plants and laundry | Quiet residential        |
| Studio 04  | Terracotta plaster, indigo signage, print displays and shaded entrance             | Creative and inquisitive |
| Post House | Blue-and-cream walls, shallow roof, covered waiting space and counter              | Orderly civic            |
| Arcade     | Plum-and-ochre storefront, score window and shaded frontage                        | Social leisure           |
| Market     | Ochre hall, pitched metal roof, rust-and-cream shade, baskets and crates           | Lively neighborly        |
| Workshop   | Sage-grey repair frontage, open shutter, shelves and rag                           | Practical repair         |
| Warehouse  | Taupe freight depot, loading door, receiving desk and orderly crates               | Busy receiving           |

Keep doorways clear, match the existing collision footprints, and retain distinct staff identities when implementing these forms. An outfit, building condition or atmosphere does not imply wrongdoing.

The playable map now has eighteen original code-drawn solar-style streetlights, blue night ambience, amber light pools and illuminated windows. Lighting follows the device timestamp converted to WAT (UTC+1), independently of device timezone. Dawn 06:00–07:00; day 07:00–18:00; dusk 18:00–19:00; night 19:00–06:00. This is a fixed artistic schedule, not calculated solar astronomy.

Generation prompts: PROMPTS.md. Runtime behavior: docs/specs/DAY_NIGHT.md. No purchased or external game assets, network clock, new dependencies or server.

Implementation: src/client/presentation/BuildingView.ts and src/shared/buildingDesign.ts. Matching night panes: DayNightView.ts. Acceptance criteria: docs/specs/BUILDING_DESIGNS.md. Final in-game views are under artifacts/building-_-day.png and artifacts/building-_-night.png.
