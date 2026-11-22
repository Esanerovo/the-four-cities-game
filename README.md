# The Four Cities

## Free Roam driving

Choose **Free Roam · Drive the city** on the start screen, or open Pause in Story mode and choose it there. This uses the existing Tideward city, traffic and painted vehicle art without advancing the chapter. Pause in Free Roam and choose **Return to Story** to resume the separate story save. Free Roam positions and the last driven vehicle save under `fourcities.freeRoam.v1`; existing story, expansion and activity saves have their own keys.

Walk near a parked car, van, taxi, blue-white minibus or keke and press **E / Interact** to enter. A stopped ordinary car or van can also be taken; public minibus, shared taxi and keke services remain boardable at their marked stops. When driving, **W / Up** accelerates, **S / Down** brakes and reverses, **A/D / Left/Right** steers, and **E / Interact** exits only after stopping beside a clear curb or marked entrance. On phones, use the left stick to steer and hold **Accelerate** or **Brake** on the right; tap **Exit** when stopped. The city camera follows the vehicle and turns through its eight painted views. Buildings and other solid map objects stop the vehicle.

This is the first local driving slice: vehicle motion uses a conservative rectangular Arcade body, and the existing five painted vehicle types share one handling model. Physical Android/iPhone driving performance and controls still need direct device testing.

**Explore central Warri:** after entering the game, select **Explore Warri** in the top bar. This separate district uses real OpenStreetMap road geometry and mapped building footprints. Choose a destination, then **Queue walk** (up to three destinations) or **Take shuttle** (free on-demand chapter service). **Cancel journey** stops immediately. WASD/arrows or the phone stick chooses streets at junctions; movement stays on the road network. Shift/Run uses energy. **Rotate view / C** gives eight angles. **Return to Tideward** resumes the original mission world.

At marked service stops, choose **Use place / E / Interact** for a meal, rest, printing or scanning. These use your existing money and needs. For the delivery route, take a shuttle, print a route copy, then use the scanning desk. **Review delivery record** accesses the chapter's existing archive conversation after you have found the recovery-van clue in Tideward. Nearby generic residents can be greeted. The 56 residents follow Nigeria-time home/work/social routines; eight ambient vehicles circulate.

The mapped district is finite (about 2.8 km across before game scaling). Nearby scenery loads as you travel; it is not an infinitely generated or complete replica of Warri. Shops, people and shuttle services are fictional. Building facades are generic; most mapped buildings have no enterable interior. The original seven furnished Tideward interiors remain available. [Map source, date and ODbL attribution](maps/warri/IMPORT.md).

The premium visual pass is now playable: painted buildings and vehicles with eight camera views, shared character lighting/shadows, refined interiors and gold/teal controls. Original characters and story remain. This is a 2.5D interpretation of the reference artwork; interiors retain geometric equipment.

At the boxing marker, press **E / Interact** to start. Time **three Punch presses** into a chain for a guard-breaking finisher; missing or waiting too long resets the chain. **Guard / B**, **Dodge / Space**, **Next target / Q** and camera angles remain available. Fighters guard, circle and evade. Nearby civilians keep clear and return to their routines after the fight; they are never damage targets. **End fight / E** leaves the encounter. Phone buttons use the same rules.

[Tega 360° running reference](http://127.0.0.1:4174/tega-run-360.html) shows six dedicated run poses in eight directions with pause, slow motion and stepping. Offline: art/motion-references/tega-run-eight-directions.gif. The complete running cycle is integrated into gameplay: hold Shift on keyboard or toggle Run on phone, then move.

**If the play link stops:** double-click **Start Game.cmd** in this folder. It starts the built game in a hidden background process, or reuses the healthy server already running on 4174. It prints the computer and current same-Wi-Fi phone addresses. Keep this computer on; this is local serving, not a published website. Server output is saved in artifacts/game-server.log.

[Tega 360° walking reference](http://127.0.0.1:4174/tega-walk-360.html) shows all eight directions moving together, with pause, slow motion and step control. The offline animated copy is art/motion-references/tega-leg-walk-eight-directions.gif and does not require a server. Tega now has eight walking leg phases in each direction, including knee bends, passing feet and toe-off. Run uses its own six-phase cycle, with forward lean, knee drive and airborne strides.

Buildings are **solid**. Tega and pedestrians stay on the street and cannot walk through walls or enter rooms. Approach a marked frontage and press E / Interact to speak with staff, ask about services, or continue a story lead from outside. Public venue crowds keep walking on the sidewalks. Indoor room assets from an earlier prototype remain in the source archive but are not part of the playable game.

[Walking and running motion references](http://127.0.0.1:4174/motion-references.html) show current artwork moving side by side with eight directions, three characters, slow motion and frame stepping. Tega has separate eight-phase walking and six-phase running cycles; the sparring partners retain their existing contact poses.

The city now has an **all-around camera** and **City view** overview. Open **Camera** for rotate left/right, Reset view, and City view/Street view. **C** turns the exploration view right by 45°; **[** turns left. Eight views cover the full circle, while walking remains relative to the screen. Buildings show side/rear details and rooftop tanks; five vehicle types show their fronts, sides and backs with the city rotation. Blue-white minibuses, public rides, Nigeria-time lights and the chapter remain available. This is a consistent 2.5D implementation of the approved reference direction; the painted reference boards remain concepts.

Selected **C — Crowd aware**: combat automatically focuses on all living fighters. Phone controls use circular Punch / Guard / Dodge, a separate **Next target** button (Q cycles opponents then auto), and **End fight** (E). Run returns after fighting. Red rings show locked targets; red arrows warn of non-selected attackers winding up. The warm street courtyard includes raised shopfronts, awnings and a blue-white parked minibus. Four angles and the optional victory orbit remain available. This is an original simplified 2.5D interpretation of the selected concept.

Combat now has close framing, four camera angles and an optional 360° victory replay. In sparring use **Space / Dodge**, **Q / Lock**, **C / Angle** alongside **F / Punch** and **B / Guard**. Guard or dodge a nearby strike, then punch while COUNTER READY appears for extra damage. After winning, choose **Watch victory replay**; **Enter / Skip replay** returns to the street. Phone buttons expose the same actions. Replay freezes the world; pause, rotation and New game are supported. The combat arena uses simplified 2.5D scenery and directional fight poses.

Characters now face eight directions and use directional walking poses. Open **Journal → Character designs** to inspect all 21 characters, rotate through the eight views and change between idle/two walking contacts. The player, street NPCs and sparring partners use these designs in the game. Efe, Adrian and Emeka retain their existing story roles.

Optional melee practice is available at the **BOXING** marker on the east side of Quayside Park, above the noticeboard. Approach and press E / tap Interact to begin. Use F / Punch to attack and B / Guard to toggle defence. Move away from amber strike warnings. Two sparring opponents have health bars; victory or knockout recovers after three gameplay seconds. Leave the park or Interact at the marker to end sparring. Chapter progress is preserved. Phone combat uses the left thumbstick and right-side buttons; rotation and two-finger input are supported. Physical Android/iPhone/Safari testing remains open. See docs/specs/COMBAT.md.

An isometric single-player browser story game set in a fictional interpretation of Warri. **Chapter 1: The Last Delivery** is a complete small playable investigation in the existing Tideward neighborhood. You play Tega, a 29-year-old logistics fixer, following the missing Efe's last delivery. The original Harborline folder and Phaser 3 / TypeScript / Vite foundation remain in place.

Talk to five named NPCs, follow six objectives, collect records and testimony, choose what to disclose, and choose one of three contacts for the next lead. Three ambient citizens follow short routes. A journal distinguishes evidence from rumor. Story progress saves locally when browser storage is available.

## Run on Windows

Open PowerShell and enter:

```powershell
Set-Location -LiteralPath 'C:\Users\USER\Documents\ChatGPT\Banking\harborline'
npm.cmd ci
npm.cmd run dev
```

Open [the game](http://127.0.0.1:5173). Leave the terminal running; Ctrl+C stops the server. Installation needs internet on a fresh machine. Node 24 is required; the lockfile pins dependencies. To edit in VS Code, run `code .` in this folder.

Desktop: WASD/arrows move in screen directions, Shift runs, E interacts with the nearest eligible target, Escape pauses or closes a conversation. Journal opens evidence and objectives. Dialogue buttons support Tab, Shift+Tab and Enter. Conversations pause movement.

A standard-mapping controller also works: the left stick or D-pad navigates menus and moves Tega, A confirms or interacts, B goes back, Start pauses, and the third face button rotates the camera. The title's **Settings** panel tunes touch-stick sensitivity, button opacity, vibration and a left-handed layout; those preferences are saved in this browser. On touch screens a compact map/objective HUD and a Camera button sit alongside the thumbstick. **New Game** asks for confirmation before replacing this browser's story save.

## Play on a phone

Connect the computer and phone to the same Wi-Fi, then run `npm.cmd run dev:mobile` in this folder. Keep that terminal open and enter the exact **Network** URL Vite prints in the phone browser; **Local** is for the computer. If port 5173 is occupied, Vite selects another free port and prints the correct URL. If the computer changes Wi-Fi or receives a new IPv4 address, press Ctrl+C and restart the command to get a fresh link. The link works only while the server runs and the devices can communicate on the local network.

If no **Network** URL appears, check that Wi-Fi is connected and run `ipconfig` to find the active Wi-Fi IPv4 address. If Windows Firewall asks on a trusted private network, allow Node.js on **Private networks**; do not disable the firewall or enable router port forwarding. If the computer opens the **Network** URL but the phone cannot, compare the phone's Wi-Fi IP range with the computer's and check the router for guest-network or device-isolation settings. Drag the thumbstick, tap Run to toggle speed, and tap Interact near a person or document. Portrait, compact portrait and landscape layouts are supported.

## Complete The Last Delivery

1. Follow the objective direction toward Malik's workshop in the northeast. Ask about Efe; show the delivery reference or protect Malik to learn about the van. Asking who asked questions adds an optional rumor; return to the vehicle question afterwards.
2. Read the recovery slip beside the parked van, then W-17 at the warehouse dispatch desk in the southeast.
3. Talk to Ifeoma near the market. Sharing the reference while protecting identities earns trust and direct testimony. Withholding details gives a guarded account instead; both progress the investigation.
4. Return to the warehouse's public contractor file and compare PM-04 with W-17. Adrian appears in its development letter; Emeka in an unverified callback transcript.
5. Share redacted copies with Amara, send copies to Kemi, or ask Boma for help. Each unlocks a different lead and completes this mission. You can also make this pending decision through Journal after closing the file.

The direction guide uses Up/Down/Left/Right relative to the isometric screen. It is a compass, not a route planner: walk around buildings using streets. The noticeboard still provides neighborhood orientation. Journal shows current/completed objectives, evidence sources and reliability. After completion, exploration remains open and **The Meridian Trail** is listed as available; its fieldwork is not implemented in this slice.

## Saves

One story save per browser origin uses `fourcities.story.v1`. Reloading restores flags, evidence and trust but returns Tega to the starting location. Different ports, devices and browsers have separate saves. No account or cloud sync exists. Unavailable storage leaves the session playable with a warning. Invalid or newer saves are preserved and automatic saving is disabled until Journal → New game… → Start a new game. This confirmation replaces only this game's save.

## Verify and build

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run format:check
npm.cmd run build
npm.cmd run preview
```

Production preview opens at [port 4173](http://127.0.0.1:4173). It serves the last build. For phone preview use `npm.cmd run preview:mobile`. See [TESTING.md](TESTING.md) and [chapter QA](docs/story/QA.md) for browser commands.

## Project records

Streetlights and windows now illuminate automatically at night using Nigeria time (WAT, UTC+1), independent of your device timezone. The clock is visible above the mission tracker. Dawn is 06:00–07:00, day 07:00–18:00, dusk 18:00–19:00, and night 19:00–06:00; this is a fixed artistic schedule. New game does not change real-world time. See [lighting implementation](docs/specs/DAY_NIGHT.md) and [building style references](art/building-references/README.md).

- [Current status](PROJECT_STATUS.md), [tasks](TASKS.md), [architecture](ARCHITECTURE.md).
- [Chapter flow, characters and outcomes](docs/story/WARRI_CHAPTER_1.md).
- [Technical implementation](docs/story/TECHNICAL_ARCHITECTURE.md), [changed files](docs/story/CHANGELOG.md).
- [Asset provenance](ASSETS.md), [setup](docs/SETUP.md), [complete generated source](docs/SOURCE_REFERENCE.md).

This is a tested vertical slice with original geometric scenery and painted character artwork. It has no combat, drivable vehicles, voiced dialogue, multiplayer, backend, accounts, or maps for Lagos, Port Harcourt or Abuja. The parked van is an investigation prop.

The current diamond view includes visible building walls, six painted story actors, and ten painted neighborhood residents. Walk close and use E or the phone's Interact button to talk; building frontages provide staff conversations. The Journal lists all nineteen story/resident identities. See [ten-resident implementation](docs/specs/TEN_RESIDENTS.md) and [isometric implementation](docs/specs/ISOMETRIC_VIEW.md) for details and QA.

## Public transport

Walk to a marked BUS stop at Quayside, Market, Freight Yard or Post House. A minibus, shared taxi or keke stops for boarding. Press E or tap Interact to board. During a ride, use Interact to request the next stop (again to cancel). You get off at its safe curb; walking resumes. When already at a later stop, Interact gets off immediately. Pause freezes rides. Trips are free and do not change the investigation save. Cars and delivery vans are moving ambient traffic. Original visual references: art/transport-references/.

## Purpose-specific building exteriors — 2026-10-16

The seven named city places now use seven distinct exterior sets: Quay House (residential), Studio 04 (print/photo studio), Post House (post office), Arcade (game hall), Market (produce stalls), Workshop (mechanic garage), and Warehouse (freight depot). Five new unchanged transparent PNG atlases add 40 views; the existing home/market supply 16 more. CityOrbitView selects these by building identity at all eight yaws, with existing footprint anchors, foreground fade, depth and day/night tint. Doorways and furnished interiors retain their original associations. Generic commercial artwork remains available for combat scenery.

Built-in image generation; exact prompts, original sources and saved asset paths: art/premium-references-2026-10-16/NAMED_BUILDING_PROMPTS.md. Acceptance: docs/specs/NAMED_BUILDING_EXTERIORS.md. Metadata is derived by read-only alpha inspection; generated PNG pixels are not modified.

## Daily life and nearby activities

Use the Life button to check energy, hunger (higher means well fed), mood, wallet, snacks and document copies. Low energy limits running; walking and story conversations always remain available. Eat a carried snack from Life, or Interact with local vendors/caretaker/appropriate equipment for food, rest, friendly chats, print/scan practice and leisure. Working residents offer small paid shop-help activities. Tap a nearby NPC to select them, or continue using E/Interact.

Timed activities form a queue of up to three nearby tasks. Cancel activities to move immediately. Pause/menus freeze timers; leaving the location cancels without payment. Completed life progress saves separately from story progress. New game resets both. Needs do not decay while away. These are initial life-simulation mechanics in the existing neighborhood; the generated reference art and full real-Warri expansion remain separate from the runtime.
