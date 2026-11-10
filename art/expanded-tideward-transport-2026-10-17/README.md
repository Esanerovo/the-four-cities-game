# Expanded Tideward — transport-led map references

Status: CONCEPT REFERENCES ONLY — the playable map is unchanged.

The user requested references for expanding the original map so that transport services become useful. Preserve the restored Tideward starting neighbourhood as the core of one continuous world. Do not reintroduce the withdrawn Effurun mode, map-switching menus, health bars or energy indicators.

## References

- expanded-city.png: illustrated whole-city proposal with the original core, Northbank Homes, Market Extension, Motor Park, Freight District, Civic Quarter and Creekside Docks. Blue routes suggest district minibuses, amber local keke feeders and teal taxi ranks. These are illustrative route overlays, not validated game road geometry or a real-world navigation map. Exact original-core geometry must be retained in an eventual implementation; the generated boundary is indicative only.
- transport-hub.png: closer Motor Park concept with distinct blue-white minibus boarding, keke feeder bays and a taxi rank. These are original illustrated residents and buildings, not copied real people or screenshots.

## Recommended playable design

Keep the original chapter and its existing map positions during the expansion. Connect new districts through streets with pavements, transport stops, local walking links and useful destinations. Spread later jobs, deliveries, shopping and public services across those districts. Minibuses should connect district hubs; keke should cover smaller local streets and the final leg from a bus stop; taxis should provide more expensive direct trips. Walking must remain a viable option, with affordable/free public transport available to avoid money locks. Avoid making every vehicle repeat the same loop.

An enlarged map alone is insufficient: current walking is 180 units/s while existing minibus/keke/taxi speeds are 140/120/155. Proposed starting balance, not implemented: walking stays 180, minibus 720, keke 540 and taxi 900 units/s; buses dwell about 4–6 seconds rather than the present 12, with visible destination signs and manageable service intervals. Final values need handling, traffic, boarding and frame-rate checks. Target long trips feeling substantially faster by vehicle, without forcing travel through arbitrary barriers or needs meters.

Nearby scenery/NPC activity should stream in bounded areas so a larger map does not require drawing the entire city every frame. This is a proposal, not a measured implementation promise.

## Provenance

Generated 2026-10-17 with the built-in image-generation tool. Existing art/premium-references-2026-10-16/01-city-day-night.png was the style reference for both images. The generated overview was additionally the place/layout-context reference for the hub. Original generation outputs are unchanged copies from:

- C:/Users/USER/.codex/generated_images/01a12529-b8be-7573-ae12-e30b3113c26f/exec-0e36c441-c3df-4714-815d-f9932a31403d.png
- C:/Users/USER/.codex/generated_images/01a12529-b8be-7573-ae12-e30b3113c26f/exec-700d6a76-a438-4933-84b8-246975a3d55d.png

Exact generation prompts are in PROMPTS.md. Both images were inspected visually. No runtime code, saves, map data or transport settings were changed, and no gameplay checks were required for this reference-only delivery.
