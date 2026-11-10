# Reference building integration

Accepted 2026-10-12: implement all seven approved reference designs in the playable neighborhood. Use their plaster/metal/timber material swatches as runtime textures on original projected geometry, with role-specific roofs, facades, signs and frontage details. Keep the reference originals intact.

Acceptance: seven distinct textured designs; cream/sage veranda residence, terracotta studio, blue/cream civic frontage, plum/ochre arcade, ochre market, sage-grey workshop and taupe freight warehouse; pitched corrugated roofs except stepped arcade parapet; open-looking shop/repair/loading fronts; consistent night-lit windows; actual door markers and staff remain reachable; foreground NPCs correctly render in front of facades; chapter, WAT lighting and phone controls preserve behavior. Building footprints, collisions, routes and save schema stay unchanged.

Canvas builds seven cached textures at startup, rendered as Phaser sprites. This adapts the approved designs to the existing map dimensions; it is not a claim that the detailed reference pictures are imported as full 3D models. Materials are runtime crops of original artwork, not edited/exported source images. No dependencies, interior scenes, trading or new obstacles.
