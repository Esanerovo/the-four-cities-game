# Mobile landscape and startup

## Correction: automatic landscape — 2026-10-16

Supersedes the optional portrait hint described below. Automatically rotate the entire game page by 90 degrees when a touch-capable browser viewport is portrait, with swapped logical dimensions and inverse thumbstick coordinates. Remove the manual landscape/Keep portrait buttons. Request native fullscreen and landscape independently on Start touch release (keyboard click supported); a rejected fullscreen request must not prevent trying orientation lock. A successful native viewport change removes the page rotation. Phaser uses explicit logical host dimensions with Scale.NONE and ResizeObserver, avoiding rotated bounding-box dimensions. Preserve movement, action buttons, pause and state across native/manual viewport rotation. Browser page rotation cannot alter OS settings or guarantee native orientation lock.

Verify denied fullscreen+lock, missing lock API, and resolved lock without viewport change; each must already have playable landscape dimensions and correctly mapped real touch movement. Capture actual portrait-sideways and native-wide references. Physical devices remain unverified.

Acceptance: display a branded startup screen immediately, with real Phaser asset progress and recoverable asset-load error/reload. Reveal the existing playable Start menu after scene initialization. Detect touch-capable mobile browsers, request fullscreen/landscape on the player's Start gesture, and handle unsupported/rejected APIs without breaking entry. A nonblocking portrait hint offers manual rotation, landscape retry and Keep portrait. Resizing preserves game state and existing pause/input handling. Desktop does not request orientation changes. No AI service or dependency is needed for deterministic device detection.

References are screenshots of the actual loading screen, Start menu and landscape gameplay, not conceptual images. Verify at 844×390 and portrait 390×844; test refusal explicitly using browser stubs. Physical Android/iPhone orientation lock and Safari compatibility remain separate device checks. Browser security and user settings may prevent automatic rotation.
