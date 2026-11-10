import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { WarriGraph } from '../src/shared/warriWorld.ts';
const dir = 'art/effurun-map-proposal',
  source = JSON.parse(await readFile(dir + '/effurun-roads-source.json', 'utf8')),
  proposal = JSON.parse(await readFile(dir + '/story-placement-proposal.json', 'utf8'));
const W = 2100,
  H = 1400,
  box = { x: 60, y: 165, w: 1980, h: 945 },
  bbox = { west: 5.725, east: 5.833, south: 5.532, north: 5.582 },
  cos = Math.cos((5.56 * Math.PI) / 180),
  metreX = 111320 * cos,
  metreY = 111320,
  scale = Math.min(
    box.w / ((bbox.east - bbox.west) * metreX),
    box.h / ((bbox.north - bbox.south) * metreY),
  );
const project = (p) => ({
  x: box.x + (p.lon - bbox.west) * metreX * scale,
  y: box.y + (bbox.north - p.lat) * metreY * scale,
});
const escape = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const text = (x, y, s, size = 20, fill = '#24433f', attrs = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${attrs}>${escape(s)}</text>`;
const roads = source.elements.filter(
  (e) =>
    e.type === 'way' &&
    e.tags?.highway &&
    e.geometry?.length &&
    e.nodes?.length === e.geometry.length,
);
const allNodes = new Map();
for (const r of roads)
  r.nodes.forEach((id, i) => {
    const p = r.geometry[i];
    allNodes.set(String(id), { id: String(id), x: p.lon * metreX, y: p.lat * metreY, ...p });
  });
const graph = new WarriGraph({
  version: 1,
  width: 1,
  height: 1,
  attribution: proposal.attribution,
  nodes: [...allNodes.values()],
  roads: roads.map((r) => ({
    id: String(r.id),
    name: r.tags.name ?? '',
    kind: r.tags.highway,
    nodes: r.nodes.map(String),
  })),
  buildings: [],
});
const routeIds = proposal.venues.map((v) => {
  const road = roads.find((r) => r.id === v.osmWay),
    nodes = road.nodes.map(String).filter((id) => graph.connected.includes(id));
  return graph.nearest(
    { x: v.lon * metreX, y: v.lat * metreY },
    nodes.length ? nodes : graph.connected,
  );
});
const order = [0, 1, 2, 3, 4, 6],
  routes = [];
for (let i = 1; i < order.length; i++) {
  const path = graph.route(routeIds[order[i - 1]], routeIds[order[i]]);
  if (path.length < 2) throw new Error('Disconnected route proposal');
  routes.push(path.map((id) => allNodes.get(id)));
}
const pathFor = (points) =>
  points
    .map((p, i) => {
      const q = project(p);
      return `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`;
    })
    .join(' ');
let svg = `<svg id="board" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="font-family:Segoe UI,Arial,sans-serif"><defs><clipPath id="crop"><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="24"/></clipPath></defs><rect width="${W}" height="${H}" fill="#f4f1e6"/>`;
svg +=
  text(
    60,
    65,
    'THE FOUR CITIES / LOCATION REFERENCE 02',
    19,
    '#587264',
    'letter-spacing="3" font-weight="600"',
  ) +
  text(60, 120, 'EFFURUN–WARRI: A STORY YOU TRAVEL THROUGH', 39, '#173d36', 'font-weight="750"');
svg += `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="24" fill="#d9dfcc"/><g clip-path="url(#crop)">`;
for (const r of roads) {
  const major = ['trunk', 'primary', 'secondary', 'tertiary'].includes(r.tags.highway);
  svg += `<path d="${pathFor(r.geometry)}" stroke="${major ? '#f8f7ee' : '#bcc8b7'}" stroke-width="${major ? 12 : 3}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}
for (const r of roads.filter((r) =>
  ['trunk', 'primary', 'secondary', 'tertiary'].includes(r.tags.highway),
))
  svg += `<path d="${pathFor(r.geometry)}" stroke="#879e90" stroke-width="2" fill="none"/>`;
for (const route of routes)
  svg += `<path d="${pathFor(route)}" stroke="#e5a132" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>`;
for (const [name, lat, lon] of [
  ['JAKPA ROAD', 5.5636, 5.739],
  ['AIRPORT ROAD', 5.539, 5.748],
  ['DSC EXPRESSWAY', 5.544, 5.816],
  ['WARRI–SAPELE ROAD', 5.549, 5.785],
  ['REFINERY ROAD', 5.5694, 5.761],
  ['EFFURUN', 5.578, 5.778],
  ['PTI NEIGHBOURHOOD', 5.576, 5.798],
  ['OGUNU SIDE', 5.548, 5.731],
]) {
  const p = project({ lat, lon });
  svg += text(
    p.x,
    p.y,
    name,
    19,
    '#587362',
    'font-weight="700" paint-order="stroke" stroke="#d9dfcc" stroke-width="7"',
  );
}
for (const p of proposal.landmarks) {
  const q = project(p);
  svg += `<path d="M${q.x} ${q.y - 10}l10 10 -10 10 -10 -10Z" fill="#fffef7" stroke="#284f42" stroke-width="3"/>`;
}
const offsets = [
  [-290, -45],
  [40, -28],
  [-290, -74],
  [-325, 24],
  [-295, 26],
  [-295, -10],
  [35, 0],
  [40, 24],
];
const titles = [
  'Tega’s home',
  'Malik’s workshop',
  'Recovery van',
  'W-17 freight depot',
  'Ifeoma’s meeting corner',
  'Studio 04 / Amara',
  'Records desk / Kemi',
  'Boma’s meeting point',
];
const details = [
  'Rest • Food • Efe’s message',
  'Talk • Repair bay',
  'Inspect the recovery slip',
  'Check the cargo page',
  'Witness • Market activity',
  'Print • Scan • Journalist',
  'PM-04 • Investigator branch',
  'Optional broker branch',
];
const colors = [
  '#37684d',
  '#346e8b',
  '#b17425',
  '#7b533e',
  '#7e587a',
  '#28766d',
  '#3f6292',
  '#7d635b',
];
for (const [i, v] of proposal.venues.entries()) {
  const p = project(v),
    [dx, dy] = offsets[i],
    x = p.x + dx,
    y = p.y + dy,
    w = 280,
    h = 81;
  svg +=
    `<path d="M${p.x},${p.y}L${dx < 0 ? x + w : x},${y + 38}" stroke="${colors[i]}" stroke-width="2"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#fffdf5" stroke="${colors[i]}" stroke-width="2"/>` +
    text(x + 15, y + 32, titles[i], 22, colors[i], 'font-weight="750"') +
    text(x + 15, y + 59, details[i], 16, '#567365');
  svg +=
    `<circle cx="${p.x}" cy="${p.y}" r="21" fill="${colors[i]}" stroke="#fffdf5" stroke-width="5"/>` +
    text(p.x, p.y + 7, i + 1, 22, '#ffffff', 'text-anchor="middle" font-weight="800"');
}
const junction = project(proposal.landmarks[0]);
svg += text(
  junction.x - 110,
  junction.y - 48,
  'EFFURUN ROUNDABOUT',
  18,
  '#345c4c',
  'font-weight="750" paint-order="stroke" stroke="#d9dfcc" stroke-width="6"',
);
svg += '</g>';
svg +=
  `<path d="M1990 210v60m0-60 -9 17m9-17 9 17" stroke="#284f42" stroke-width="3"/>` +
  text(1982, 199, 'N', 20, '#284f42');
const bar = 1000 * scale;
svg +=
  `<path d="M100 1070h${bar}m-${bar} -7v14m${bar} -14v14" stroke="#244e41" stroke-width="4"/>` +
  text(100, 1100, '1 km', 17, '#244e41');
svg += text(60, 1168, 'MAIN INVESTIGATION', 19, '#637d6b', 'letter-spacing="2" font-weight="700"');
const steps = ['HOME', 'MALIK', 'VAN SLIP', 'W-17', 'IFEOMA', 'PM-04', 'CHOOSE CONTACT'];
steps.forEach((s, i) => {
  const x = 60 + i * 282;
  svg +=
    `<rect x="${x}" y="1190" width="258" height="62" rx="10" fill="${i === 6 ? '#dba549' : '#214f43'}"/>` +
    text(
      x + 129,
      1229,
      s,
      22,
      i === 6 ? '#183b32' : '#fff6de',
      'font-weight="700" text-anchor="middle"',
    );
  if (i < 6) svg += text(x + 265, 1230, '›', 28, '#b48636');
});
svg += text(
  60,
  1295,
  'Gold = connected source-road route proposal. Coloured pins = fictional game venues near real landmarks.',
  20,
  '#365d4b',
);
svg += text(
  60,
  1331,
  '© OpenStreetMap contributors · ODbL 1.0 | Coordinates retained from the 17 Oct 2026 proposal; market anchor is approximate.',
  17,
  '#667e6a',
);
svg += text(
  60,
  1365,
  'REFERENCE ONLY · Actual entrances, pedestrian safety and game transport routes remain to be authored.',
  17,
  '#667e6a',
);
svg += '</svg>';
await writeFile(dir + '/effurun-story-layout-v2.svg', svg);
await writeFile(
  dir + '/effurun-route-reference-v2.json',
  JSON.stringify(
    {
      note: 'Coordinate-based proposal, not verified navigation or implemented game routes',
      routeNodes: routes.map((r) => r.map((p) => p.id)),
      sourceSha256: proposal.sourceSha256,
    },
    null,
    2,
  ) + '\n',
);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent('<style>body{margin:0}</style>' + svg);
  await page.locator('#board').screenshot({ path: dir + '/effurun-story-layout-v2.png' });
} finally {
  await browser.close();
}
console.log(
  JSON.stringify({
    output: dir + '/effurun-story-layout-v2.png',
    roadWays: roads.length,
    connectedNodes: graph.connected.length,
    routeSections: routes.length,
  }),
);
