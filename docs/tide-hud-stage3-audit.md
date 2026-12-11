# TIDE HUD Stage 3 — audit and proposed design

Status: **proposal for approval**. No gameplay HUD code has been changed.

## Deployment baseline — 2026-12-10

- `vercel.json` uses `/((?!.*\\.).*)` for the SPA fallback. Local pattern checks route `/` and extensionless game paths to `index.html`, while `.png`, `.js`, `.css`, `.webmanifest` and `sw.js` paths do not match. This is a configuration check, not a live Vercel response check.
- With `GAME_BASE_PATH` unset, `vite.config.ts` uses `/`. The production HTML references root `/assets/...` files. The PWA emits `dist/sw.js`, retains the relative manifest, and precaches the small HTML/JS/CSS shell. Large world images are outside the precache.
- `npm run build` passed, including typecheck and service-worker generation. The existing large-chunk advisory remains. The unit baseline is **232 passed, 2 failed out of 234**: the appearance catalogue snapshot and Effurun retained-source hash checks. No files related to those failures are changed in this audit.

## Current gameplay HUD

| Part              | Current implementation                                                                                                                                                                                                                              | Design constraint                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Minimap           | `MobileHUD.ts` creates SVG road rectangles, route polyline, pin and compass inside `#mobile-mini-map-svg`. It updates the map orientation and objective about every 160 ms, and tapping the map sets or clears a road-snapped waypoint.             | Preserve route, compass, tap and announcement behavior; restyle the container and SVG colors only.       |
| Objective         | `StoryPanel.ts` writes the chapter objective. `MobileHUD.ts` reads that text or a transport message and writes `#mobile-objective-text`. Touch hides the desktop chapter tracker; Free Roam can show destination guidance in the same compact card. | Keep the mission, ride and distance text as the source of truth; do not duplicate the tracker on phones. |
| Joystick          | `TouchControls.ts` captures a pointer on `#thumbstick`, moves `#stick-knob`, applies sensitivity and releases on pause/rotation. CSS positions and paints the circular control.                                                                     | Keep the pointer target, dead area, sensitivity and movement math unchanged.                             |
| Action buttons    | DOM buttons in `index.html`; `TouchControls.ts` changes enabled/pressed/hidden states for walking, driving and combat. The on-foot row is Run, Camera and Interact.                                                                                 | Keep IDs, labels for assistive technology, minimum hit targets and mode switching.                       |
| Camera separation | `NeighborhoodScene.ts` creates a fixed Phaser UI camera at scroll 0, zoom 1 and rotation 0; the moving city camera ignores the UI layer. The visible minimap, objective and touch controls are DOM above the canvas.                                | Restyle only the fixed DOM/UI layer. Never parent HUD controls to a world camera or change camera logic. |

The 2026-12-10 local production screenshots at **844×390** and **667×250** showed no page errors and all on-foot controls within the viewport. At 844×390, the map is 58 px, objective 260×40 px, stick 86 px and buttons 52/52/82×52 px. At 667×250, they shrink to 48 px, 210×40 px, 70 px and the same button row; its bottom edge is 9 px above the viewport edge. The masthead uses 46 px of the short screen. Existing CSS uses `env(safe-area-inset-*)` and measured mobile viewport height.

## Proposed TIDE style

1. **Shared tokens:** use dark charcoal (`#10191d`) and translucent smoked glass for HUD panels; warm amber (`#e7bd68`) for navigation and available actions; burnt orange (`#bd6138`) for active/urgent states; warm off-white for text. Keep contrast legible over both day and night streets, and avoid additional blur on low-power phones where a solid translucent fill works.
2. **Minimap:** retain its circular footprint and live SVG. Give it a thin amber heading ring, charcoal inner field, quieter road color and a distinct amber route/pin. Keep the compass and waypoint tap target. Do not redraw or rotate the DOM container with the world.
3. **Objective:** make a compact smoked-glass mission card aligned beside the map, with a small amber eyebrow, readable main line and orange transport/urgent cue. Keep full mission information available in the existing Journal and accessible text; avoid relying on color alone. Ensure long destination text does not cover the Pause or action row.
4. **Joystick:** restyle the existing ring and knob with charcoal/amber surfaces and a restrained active glow. Use CSS paint/pseudo-elements without changing the pointer-capture rectangle or movement curve.
5. **Actions:** use consistent circular silhouettes for Run and Camera, with a wider rounded Interact control. Pair simple icons with short visible labels and keep explicit accessible names and pressed/disabled states. Apply the same tokens to driving and combat controls without changing their bindings or mode logic.
6. **Safe layout:** preserve the measured landscape rules and all four `env(safe-area-inset-*)` edges. Keep the 44 px minimum hit area at short heights, separate controls from the masthead and mission card, and allow the existing Pause/overlay layout to remain reachable.

## Proposed acceptance checks after approval

- Compare on-foot, driving and combat HUD at desktop, 844×390 and 667×250 landscape touch; inspect day and night screenshots for contrast.
- Measure every button and control against viewport/safe-area bounds, confirm the map remains tappable and waypoint/mission text remains correct.
- Rotate all eight city views and verify the HUD stays upright and screen-fixed. Exercise Run, Camera, Interact, Pause/resume and mode transitions with keyboard and touch.
- Run typecheck, lint, format, the full existing unit suite with its two known failures identified separately, production build, mobile layout/WebKit and relevant gameplay browser regressions. Verify saves and PWA paths are unchanged.

Implementation boundary after approval: `src/style.css`, `src/mobile-layout.css` and limited `index.html` markup; touch `MobileHUD.ts` only for presentation or accessibility metadata if needed. No camera, map, animation, traffic, mission-routing or save logic changes.
