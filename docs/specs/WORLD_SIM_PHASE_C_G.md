# World simulation upgrade: playable C–G increment

The active city is the fictional Tideward map. The attributed Warri/Effurun source extract remains offline and must not be presented as this playable street layout. The six outer districts are Motor Park, Freight, Market Extension, Civic, Northbank Homes and Creekside Docks, connected to the original Tideward core. The Meridian Trail already distributes its ordered investigation steps across those districts; this increment adds a visible next-lead marker and direction/distance guide.

## Scale and ground contact

The established standing person is 72 art pixels tall. `shared/vehicleScale.ts` holds aspect-preserving vehicle display dimensions and ground offsets; `shared/vehicleFootprint.ts` holds physical road footprints separately. Building solids remain at ground-level footprints, while the angled façade art and ground-foot depth ordering remain separate. Existing modern art has varied façades and building heights. This phase does not create missing motorcycle or large-bus artwork or claim surveyed world metres; route distance is shown as _map units_.

## Traffic and transport

Three existing services now use a shared route/fare definition in `shared/tidewardExpansion.ts`: blue-white minibus (free), western keke and eastern shared taxi. They dwell at named stops, start at staggered times, render 18 map units to the left of their authored road centreline for their current direction, and stop behind a same-direction vehicle based on full ground footprint. Both centre and lane-offset route segments are checked against solids at startup. The player can preview a destination, route distance, stop count, seat fare or whole-vehicle hire where offered, confirm or cancel, then ride the actual moving service and step out at its curb. Failed boarding cannot charge a fare. Existing pause, touch and keyboard controls and save shape are retained.

Fares are fictional gameplay values. The minibus is free. Keke starts at ₦15 and adds ₦5 for each additional 1,000 map units after the first 1,000; taxi starts at ₦60 and adds ₦15 under the same rule. A whole keke or taxi costs three times the seat fare. From the core, Motor Park is 960 map units: keke ₦15/₦45 hire and taxi ₦60/₦180 hire. Market Extension by keke is 4,120 map units: ₦35/₦105 hire. Creekside Docks by taxi is 6,000 map units: ₦135/₦405 hire.

Traffic remains a lightweight, authored-route simulation. It has no traffic lights, priority-based junction negotiation, dynamic rerouting, lane-change animation or collision-response physics for the vehicles. Turns follow route vertices and can look abrupt. The original core transport routes retain their prior behavior. Larger buses and motorcycle taxis are unavailable because suitable assets and routes do not exist. No live real-world fare claims are made.

## Evidence and next step

The shared tests cover route pricing, unreachable destinations, invalid origin, following distance, left-side lane placement and shifted route clearance. The browser journey check exercises desktop and phone-sized Edge: preview, cancellation without payment, confirmed free ride and Motor Park arrival. Existing keke/taxi boarding and phone interior controls were rerun. A CPU-profiler sample near Market Extension averaged 19.8 FPS on desktop Edge and 25.9 FPS in phone-sized Edge emulation, with profiler overhead; see `artifacts/city-people-performance-market.json`. These are browser emulations, not physical Android/iPhone or Safari tests. Mobile rendering performance still needs work.

Next: migrate only a chosen, licensed Warri subsection into the playable street graph after checking source geometry and rights; author appropriate real-road junction priorities and signals where present; add proper turning paths, route blockage response, bus/motorcycle assets only when their scale and route suitability are established; then measure performance on physical phones.

## Static building render pass — 2026-10-23

The Edge CPU sample identified repeated triangulation of static `Graphics` geometry as a prominent cost. Expanded modern building art now draws into a bounded render texture only when a building becomes visible or the camera angle/lighting changes; walking frames reuse that image. The building's ground footprint, depth value, doors and road geometry are unchanged. WebGL context restoration invalidates the snapshots for rebuilding. A before/after local Edge profiler sample near Market Extension measured 19.8 to 31.0 average FPS on desktop and 25.9 to 32.0 in phone-sized emulation. This is a short profiled sample, not a guaranteed device frame rate. The overview and west/north/east city-walker browser views remained visible and interactive. The rebuilt production game passed the modern-city presentation check and desktop/phone-sized transport ride check. The renderer may allocate more GPU memory as new buildings are visited, so a physical-phone memory/performance test is still needed.
