# Effurun geographic snapshot

Current status (2026-10-17): user requested removal of Effurun and excursion gameplay. The active build uses the original Tideward map only. The former Effurun derivative is now maps/effurun/effurun-archived.json, outside public assets; the importer regenerates that offline archive. Earlier implementation/source notes below are historical.

Imported 2026-10-17 by scripts/import-effurun.mjs. Road source is retained unchanged in art/effurun-map-proposal/effurun-roads-source.json, SHA-256 807d1b7a462124052325ccfb3b327d79fa7a6b5c62ab5f57a97149f2bdfe9dd7. Building source is retained unchanged in maps/effurun/buildings-source.json, SHA-256 d7b00675a05b787e72e69e80291c2ad4fc670e0e3cbe6c133cff8b26d2169449. Both retrieved from https://overpass-api.de/api/interpreter; original OSM/Overpass generator and copyright metadata remain in source files.

The building query is reproducible:

```overpass
[out:json][timeout:90];(
way["building"](around:650,5.5627147,5.7668614);
way["building"](around:650,5.5701809,5.7946095);
way["building"](around:600,5.5711682,5.7840131);
way["building"](around:650,5.5536271,5.8242547);
way["building"](around:650,5.5554004,5.7865001);
way["building"](around:650,5.5445327,5.7710864);
way["building"](around:650,5.5367591,5.7779785);
way["building"](around:650,5.557367,5.73187);
way["natural"="water"](5.50,5.71,5.595,5.835);
);out geom;
```

Road query/source details and the unchanged approved venue coordinates are in art/effurun-map-proposal/README.md and story-placement-proposal.json. Full retrieved ways are retained, so outer-road extents can exceed the original query box. The importer projects independent coordinates at 3 game units/metre and snaps approved fictional access points onto their source road within the safe connected component. Output: public/assets/world/effurun.json (28,549 nodes, 4,374 road ways, 2,391 footprints; 28,334 connected nodes). Source waterways are retained for provenance but omitted from this road-based terrain derivative, including incomplete multipolygon water relations. Buildings/city detail are incomplete; game frontage art is fictional.

Geographic database and adapted database © OpenStreetMap contributors, Open Database License 1.0: https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. Included source and derivative enable reconstruction. Original game code, character/vehicle art and photo-inspired shop dressing have separate provenance in ASSETS.md. No Google map/photographic pixels or Google-derived geocodes are bundled.
