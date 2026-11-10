# The Four Cities master plan

## Vision

Build an original 2D, isometric city action-adventure that grows from a reliable single-player prototype into an explorable city with people, vehicles, missions, factions, an economy, and optional cooperative multiplayer. The accepted story title is The Four Cities; Tideward is the first Warri neighborhood. The folder remains harborline.

The intended appeal is freedom to explore and interact with a living city. Existing games may inspire broad gameplay ideas, but no third-party maps, characters, dialogue, missions, music, branding, or proprietary code will be copied.

## Non-negotiable constraints

1. Keep a working build and verify the current milestone before expanding it.
2. Teach through small, complete changes, exact commands, and visible results.
3. Use Phaser 3, TypeScript, Vite, and Arcade Physics for the foundation. Explain a proposed major architectural change and obtain the user's approval first.
4. Keep useful single-player gameplay independent of an online server or account.
5. Add Tiled for authored maps when the placeholder map is stable. Use original or clearly licensed assets.
6. Later online gameplay uses Node.js, TypeScript, Colyseus, and PostgreSQL. Introduce Redis only for a measured need.
7. Online clients request actions; the server validates valuable and competitive outcomes.
8. Prefer free, practical tools and local development. Do not add subscriptions or cloud infrastructure for this milestone.
9. Use bounded NPC memory, relevance-based simulation, and deterministic ordinary NPC decisions. An LLM is not the default NPC controller.
10. Report only tests actually run. Performance and capacity claims require measurements.

## Historical first milestone

A visible scene larger than the viewport; one controllable placeholder character; normalized walking and sprinting; simple collision; smooth camera following within map limits; a nearby interaction; usable start and pause controls; and successful development and production workflows.

The first milestone intentionally has no NPC simulation, vehicles, damage, money, mission rewards, save data, accounts, or online server. Refreshing starts a new local session.

## Sources of truth

[ARCHITECTURE.md](ARCHITECTURE.md) owns module boundaries. [DECISIONS.md](DECISIONS.md) records important choices. [TASKS.md](TASKS.md) owns current acceptance criteria. [PROJECT_STATUS.md](PROJECT_STATUS.md) owns evidence and remaining work. Feature specifications are created when their implementation becomes relevant, not as empty promises.

## Accepted mobile scope — 2026-10-10

The user requested mobile phone play during M1. Include responsive portrait/landscape layouts, a captured touch thumbstick, Run toggle, nearby Interact, and Pause. Preserve keyboard play. Local Wi-Fi serving enables phone access without a hosted service; native app packaging is outside this milestone.

## Accepted chapter scope — 2026-10-11

The user's Warri Chapter 1 implementation prompt narrows current work to a complete grounded investigation, The Last Delivery, within the existing world. Nine characters, five physical story NPCs, guarded dialogue, missions, evidence journal and local saves are implemented. Retain all desktop/mobile foundation behavior. Warri / Roots, Lagos / Money, Port Harcourt / Contracts and Abuja / Power form the wider narrative plan; only Warri has a map. Optional driving, combat and online systems above are long-term ideas, not current dependencies or implemented features. See docs/story/WARRI_CHAPTER_1.md.
