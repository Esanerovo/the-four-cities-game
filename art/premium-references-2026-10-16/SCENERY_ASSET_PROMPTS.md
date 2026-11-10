# Premium scenery runtime prompts

Only the vehicles atlas is loaded by gameplay. The foliage generation and background-removal edit retained opaque haze and were rejected. The first draft is preserved as DRAFT-foliage-background.png; original generated files are also preserved. Runtime trees use layered native geometry instead. Background-removal edit source: C:\Users\USER\.codex\generated_images\01a12529-b8be-7573-ae12-e30b3113c26f\exec-a55c9a5d-c1f1-4d9e-bbc8-68d208d16aff.png.

Background-removal prompt: Edit this 2x2 scenery atlas. Preserve the four same objects and their detailed painterly style, but REMOVE ALL background and all coloured haze/glow completely. Empty pixels must be genuinely transparent alpha everywhere, including between leaves and between cells. No replacement backdrop, no green gradient, no shadows outside objects, no checkerboard painted into pixels. Keep exactly two rows and two columns in same order (oil palm, broadleaf tree, palm cluster, potted plant). Scale each object down enough to leave60pixels of clear transparent gutter around ALL sides of its own cell. Fully restore any leaf tips/trunk bases/pot edges previously touching image borders. Nothing may cross cell boundaries; generous transparent horizontal and vertical gaps. This is game sprite cutout extraction, not a studio painting. Maintain full foliage/plant texture and all four complete objects.

Built-in imagegen, 2026-10-16. The approved city/day-night concept was the style reference. Original generated files preserved; PNG copies unchanged. Read-only alpha crops produce JSON metadata.

## Vehicles

Original: C:\Users\USER\.codex\generated_images\01a12529-b8be-7573-ae12-e30b3113c26f\exec-6bd0b26f-28de-45b3-9fc7-0e6077d33d74.png

Use case: stylized-concept.
Production transparent vehicle sprite atlas, original premium 2.5D Nigerian city game. Input image is art style / blue-white minibus reference only.
EXACTLY FIVE ROWS, EIGHT COLUMNS =40 isolated whole vehicles. WIDE sheet, consistent equal cells, generous real transparent gutters around EVERY vehicle. No clipping anywhere. No text, labels, grid, pavement, ground slab, shadows outside vehicle, people outside vehicles, scenery or logos. Genuine alpha transparency. Full vehicles including all wheels, mirrors, bumper and roof. Orthographic elevated isometric camera pitch constant.
Every ROW shows the SAME vehicle in eight rotations. Reading order columns: 1 front-right (front bumper lower-right),2 straight FRONT (front bumper toward bottom),3 front-left,4 true LEFT side(front toward left),5 back-left,6 straight REAR,7 back-right,8 true RIGHT side(front toward right). This must be a complete circle, no repeated same-angle vehicles. Preserve geometry/design/color per row.
Row1: Nigerian minibus, BLUE lower body and WHITE roof/upper body, rectangular but rounded corners, believable glazing/door/wheels/headlights, clean modest wear, dark seats through windows.
Row2: teal-green shared taxi sedan, muted cream roof sign WITHOUT TEXT, realistic wheels/glass.
Row3: yellow Nigerian keke three-wheel auto-rickshaw with black canopy roof, correct three-wheeled proportions and open passenger cabin.
Row4: muted burgundy everyday sedan, dark glass, no roof sign.
Row5: silver-grey compact cargo van, rear double doors, solid cargo panels and front cab glass.
Premium painterly semi-realistic game art: rich material texture, nuanced painted metal highlights, window reflections, rubber tyres and visible wheel hubs, deep occlusion within vehicle. Dignified believable everyday transport, not rusty wrecks, not plastic low-poly boxes. Neutral daylight for runtime tinting, no light beams or night glow. Vehicles centered in their cells. Side views can be wider than front views but vehicle body scale stays consistent. Strong small-size game readability.

## Foliage

Original: C:\Users\USER\.codex\generated_images\01a12529-b8be-7573-ae12-e30b3113c26f\exec-09c7f555-5543-4641-b9e7-a1689181ad9f.png

Use case: stylized-concept. Production transparent scenery sprite atlas for an original premium painterly isometric Nigerian city game. Reference image gives art style only. EXACTLY TWO ROWS and TWO COLUMNS, FOUR complete isolated objects, generous40px fully transparent gutters on all sides. No outside shadows, ground slabs, scenery, buildings, people, labels, logos or text. True transparent alpha background. Entire object including pot/roots/trunk/leaf tips must fit, NO cropping. Elevated isometric orthographic view, neutral daylight, rich natural materials, realistic painterly foliage with layered leaf clusters and fine highlight/shadow, NOT plastic low-poly toy shapes or lollipop spheres.
Top-left: complete mature Nigerian oil palm with slender textured trunk and beautiful arching green fronds, visible trunk base.
Top-right: full broadleaf tropical street tree with textured branching trunk, irregular lush canopy of distinct small leaf clusters, some natural gaps and layered green light.
Bottom-left: cluster of three modest tropical palms with narrow trunks and natural asymmetric green fronds, no pot, shared small ground-contact base WITHOUT ground slab.
Bottom-right: leafy ornamental plant in warm terracotta pot, clear rim and rich foliage. All are game-ready cutouts matching carefully painted Warri street reference.
