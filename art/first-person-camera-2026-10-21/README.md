# First-person city camera references

`first-person-walk.png` shows an eye-height exploration view, street depth, NPCs, public transport, location cue, map, reticle and touch controls. `first-person-interaction.png` shows a nearby resident dialogue panel while preserving the street view. These are original layout and composition references for The Four Cities, not gameplay captures or imported third-party art.

The editable source is `first-person-reference.html`; `node scripts/render-first-person-reference.mjs` renders both PNGs in Edge at 1600×900. All shapes, labels and controls were authored for this project. The built-in image generator was attempted for a stylized concept but failed with a connection error, so no AI-generated raster was used.

These references do not imply that the current isometric Phaser renderer can display eye-level streets without new work. A playable mode would require its own perspective renderer, façades, character billboards, camera look input, interaction targeting and mobile performance verification.
