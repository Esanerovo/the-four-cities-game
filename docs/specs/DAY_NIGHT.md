# Nigeria-time lighting and building references

Accepted 2026-10-12: create original visual style references for the seven existing buildings; add visible streetlights and an automatic day/night system tied to Nigeria time. Keep geometry, collision, routes, interactions, chapter saves and phone controls intact.

Acceptance: clock always uses West Africa Time (UTC+1), independently of device timezone; dawn 06:00–07:00, day 07:00–18:00, dusk 18:00–19:00, night 19:00–06:00; continuous transitions, amber streetlight pools and window illumination at night; readable characters, labels and menus; resynchronization after pause/backgrounding; desktop/compact/landscape and production verification. This is an artistic fixed daylight schedule, not an astronomical sunrise service.

Use the device's current timestamp without a backend. Pure shared lighting rules take an explicit timestamp. Scene lighting samples real time each second, even when gameplay is paused; returning from background catches up immediately. No sped-up game clock or saved time override. Reference boards propose building appearances; they do not replace buildings before the user chooses a style.

Static lamps are decorative and do not add new obstacles to validated walking routes. Original procedural light textures/effects use alpha blending, without requiring WebGL-only dynamic lights. Mobile layouts keep the WAT clock visible and controls readable. No additional dependencies or network service.
