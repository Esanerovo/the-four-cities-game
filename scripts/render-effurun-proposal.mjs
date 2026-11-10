import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
const dir = 'art/effurun-map-proposal';
const raw = await readFile(dir + '/effurun-roads-source.json'),
  source = JSON.parse(raw);
const bbox = { west: 5.72, east: 5.835, south: 5.505, north: 5.59 };
const venues = [
  {
    id: 'home',
    number: 1,
    name: 'Tega’s home',
    area: 'Jakpa Road neighbourhood',
    lat: 5.5618,
    lon: 5.7666,
    story: 'Read Efe’s message; rest and prepare.',
    target: 'spawn',
  },
  {
    id: 'workshop',
    number: 2,
    name: 'Malik’s workshop',
    area: 'PTI neighbourhood',
    lat: 5.5703,
    lon: 5.7944,
    story: 'Ask Malik about the substituted van.',
    target: 'malik',
  },
  {
    id: 'recovery',
    number: 3,
    name: 'Recovery-van stop',
    area: 'Effurun Roundabout approaches',
    lat: 5.5711,
    lon: 5.7839,
    story: 'Inspect the recovery slip after Malik’s clue.',
    target: 'vehicle_note',
  },
  {
    id: 'warehouse',
    number: 4,
    name: 'W-17 freight depot',
    area: 'DSC Expressway corridor',
    lat: 5.5488,
    lon: 5.8115,
    story: 'Compare the cargo page with the van slip.',
    target: 'delivery_record',
  },
  {
    id: 'market',
    number: 5,
    name: 'Ifeoma’s meeting corner',
    area: 'Effurun Market area',
    lat: 5.5554,
    lon: 5.7865,
    story: 'Speak to the witness; protect her identity.',
    target: 'ifeoma',
  },
  {
    id: 'studio',
    number: 6,
    name: 'Studio 04 / Amara',
    area: 'Airport Road commercial corridor',
    lat: 5.5449,
    lon: 5.7709,
    story: 'Support stop: copies and the optional journalist branch.',
    target: 'amara',
  },
  {
    id: 'records',
    number: 7,
    name: 'Public records office / Kemi',
    area: 'Warri–Sapele Road corridor',
    lat: 5.5368,
    lon: 5.7776,
    story: 'Compare PM-04; choose Amara, Kemi or Boma.',
    target: 'meridian_record',
  },
  {
    id: 'boma',
    number: 8,
    name: 'Boma’s meeting point',
    area: 'Ogunu-side neighbourhood',
    lat: 5.55,
    lon: 5.738,
    story: 'Optional broker branch; leads to a later waterfront investigation.',
    target: 'boma',
  },
];
// Snap each fictional frontage proposal to an independently sourced nearby road.
const roadFrontage = (venue) => {
  const names = {
    home: /jakpa/i,
    workshop: null,
    recovery: /effurun.*(roundabout|sapele)/i,
    warehouse: /dsc/i,
    market: null,
    studio: /airport/i,
    records: /(warri|effurun).*sapele/i,
    boma: /ogunu/i,
  };
  const filter = names[venue.id],
    cos = Math.cos((venue.lat * Math.PI) / 180);
  let best = null;
  for (const e of source.elements) {
    if (!e.tags?.highway || !e.geometry?.length || (filter && !filter.test(e.tags.name ?? '')))
      continue;
    for (let i = 1; i < e.geometry.length; i++) {
      const a = e.geometry[i - 1],
        b = e.geometry[i],
        dx = (b.lon - a.lon) * cos,
        dy = b.lat - a.lat,
        sq = dx * dx + dy * dy;
      const t = sq
        ? Math.max(0, Math.min(1, ((venue.lon - a.lon) * cos * dx + (venue.lat - a.lat) * dy) / sq))
        : 0;
      const point = { lon: a.lon + (b.lon - a.lon) * t, lat: a.lat + (b.lat - a.lat) * t };
      const metres = Math.hypot((point.lon - venue.lon) * cos, point.lat - venue.lat) * 111320;
      if (!best || metres < best.metres)
        best = { ...point, metres, osmWay: e.id, roadName: e.tags.name ?? 'Mapped local street' };
    }
  }
  if (!best) throw new Error('No road frontage for ' + venue.id);
  return {
    ...venue,
    lat: best.lat,
    lon: best.lon,
    osmWay: best.osmWay,
    roadName: best.roadName,
    placement: 'Fictional candidate street access point; not a real business address',
  };
};
for (let i = 0; i < venues.length; i++) venues[i] = roadFrontage(venues[i]);
const centre = (e) => {
  if (e.lat !== undefined) return { lat: e.lat, lon: e.lon };
  const a = e.geometry ?? [];
  return {
    lat: a.reduce((s, p) => s + p.lat, 0) / a.length,
    lon: a.reduce((s, p) => s + p.lon, 0) / a.length,
  };
};
const round = source.elements.find((e) => e.tags?.name === 'Effurun Roundabout'),
  pti = source.elements.find((e) => e.id === 7956225499);
const landmarks = [
  { name: 'Effurun Roundabout', ...centre(round), source: 'OpenStreetMap way ' + round.id },
  { name: 'PTI (mapped campus point)', ...centre(pti), source: 'OpenStreetMap node ' + pti.id },
  {
    name: 'Effurun Market area*',
    lat: 5 + 33 / 60 + 19 / 3600,
    lon: 5 + 47 / 60 + 11 / 3600,
    source: '2019 GPS sampling study, approximate main-road point; not a verified gate',
  },
];
const meta = {
  title: 'Effurun–Warri story placement proposal',
  status: 'REFERENCE PROPOSAL — not integrated gameplay',
  bbox,
  downloaded: '2026-10-17',
  source: 'https://overpass-api.de/api/interpreter',
  sourceSha256: createHash('sha256').update(raw).digest('hex'),
  attribution: '© OpenStreetMap contributors · ODbL 1.0',
  landmarks,
  venues,
  notes: [
    'Road geometry is from OSM, not traced or exported from Google Maps.',
    'All eight story venues are fictional candidate neighbourhood placements, not verified real addresses or chosen building entrances.',
    'Gold numbered pins are proposed story venues; white diamonds are geographic reference anchors.',
    'Main story order is 1 → 2 → 3 → 4 → 5 → 7, then a chosen contact. Studio 04 is a support stop; dashed links are not road-navigation routes.',
    'Real map extent and landmark names remain distinguishable from original story fiction.',
  ],
};
await writeFile(dir + '/story-placement-proposal.json', JSON.stringify(meta, null, 2));
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const W = 1900,
  H = 1320,
  map = { x: 45, y: 195, w: 1270, h: 940 },
  cos = Math.cos((5.56 * Math.PI) / 180),
  scale = Math.min(
    map.w / ((bbox.east - bbox.west) * 111320 * cos),
    map.h / ((bbox.north - bbox.south) * 111320),
  );
const project = (p) => ({
  x: map.x + (p.lon - bbox.west) * 111320 * cos * scale,
  y: map.y + (bbox.north - p.lat) * 111320 * scale,
});
const text = (x, y, s, size = 17, fill = '#e5ebd9', extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const paths = [];
for (const e of source.elements) {
  if (!e.tags?.highway || !e.geometry?.length) continue;
  const major = ['trunk', 'primary', 'secondary', 'tertiary'].includes(e.tags.highway);
  const d = e.geometry
    .map((p, i) => {
      const q = project(p);
      return `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`;
    })
    .join(' ');
  paths.push({ d, major, kind: e.tags.highway });
}
let svg = `<svg id="board" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="font-family:Segoe UI,Arial,sans-serif"><defs><clipPath id="mapclip"><rect x="${map.x}" y="${map.y}" width="${map.w}" height="${map.h}" rx="20"/></clipPath></defs><rect width="${W}" height="${H}" fill="#102b2c"/><rect x="25" y="25" width="1850" height="1270" rx="26" fill="none" stroke="#597168"/>`;
svg +=
  text(55, 77, 'THE FOUR CITIES  /  THE LAST DELIVERY', 20, '#d8bc7c', 'letter-spacing="3"') +
  text(55, 137, 'EFFURUN–WARRI · STORY IN REAL GEOGRAPHY', 36, '#fff1cd', 'font-weight="700"') +
  text(
    55,
    173,
    'North-up coordinate-based road reference · Proposed fictional story venues · For layout review',
    20,
    '#b9cbbf',
  );
svg += `<rect x="${map.x}" y="${map.y}" width="${map.w}" height="${map.h}" rx="20" fill="#254b47"/><g clip-path="url(#mapclip)">`;
for (let lon = 5.72; lon <= 5.83; lon += 0.01) {
  const p = project({ lon, lat: bbox.north });
  svg += `<path d="M${p.x},${map.y}V${map.y + map.h}" stroke="#376057" stroke-width="1"/>`;
}
for (let lat = 5.53; lat <= 5.59; lat += 0.01) {
  const p = project({ lon: bbox.west, lat });
  svg += `<path d="M${map.x},${p.y}H${map.x + map.w}" stroke="#376057" stroke-width="1"/>`;
}
for (const p of paths.filter((p) => !p.major))
  svg += `<path d="${p.d}" fill="none" stroke="#638078" stroke-width="1.1" opacity=".85"/>`;
for (const p of paths.filter((p) => p.major))
  svg += `<path d="${p.d}" fill="none" stroke="#a6b5a0" stroke-width="${p.kind === 'trunk' ? 6 : 4}" stroke-linecap="round" stroke-linejoin="round"/>`;
const sequence = [venues[0], venues[1], venues[2], venues[3], venues[4], venues[6]]
  .map((p, i) => {
    const q = project(p);
    return `${i ? 'L' : 'M'}${q.x},${q.y}`;
  })
  .join(' ');
svg += `<path d="${sequence}" fill="none" stroke="#e4b85f" stroke-width="2" stroke-dasharray="5 10" opacity=".45"/>`;
const labels = [
  ['JAKPA ROAD', 5.5612, 5.756],
  ['AIRPORT ROAD', 5.5405, 5.7565],
  ['DSC CORRIDOR', 5.542, 5.8125],
  ['WARRI–SAPELE RD', 5.5488, 5.781],
  ['REFINERY ROAD', 5.5695, 5.766],
  ['NPA EXPRESSWAY', 5.577, 5.7535],
  ['OGUNU SIDE', 5.55, 5.727],
  ['EFFURUN', 5.582, 5.792],
  ['CENTRAL WARRI', 5.529, 5.745],
];
for (const [s, lat, lon] of labels) {
  const p = project({ lat, lon });
  svg += text(
    p.x,
    p.y,
    s,
    15,
    '#d8e3ce',
    'font-weight="600" paint-order="stroke" stroke="#254b47" stroke-width="5"',
  );
}
for (const [i, a] of landmarks.entries()) {
  const p = project(a);
  svg += `<path d="M${p.x},${p.y - 8}l8,8 -8,8 -8,-8Z" fill="#eaf3df" stroke="#102b2c" stroke-width="2"/>`;
  const dx = i === 0 ? -155 : 15,
    dy = i === 2 ? 25 : -15;
  svg += text(
    p.x + dx,
    p.y + dy,
    a.name,
    15,
    '#f8ffe9',
    'paint-order="stroke" stroke="#254b47" stroke-width="5"',
  );
}
for (const v of venues) {
  const p = project(v);
  svg +=
    `<circle cx="${p.x}" cy="${p.y}" r="19" fill="#f0c56f" stroke="#112e2e" stroke-width="4"/>` +
    text(p.x, p.y + 6, v.number, 19, '#17342f', 'font-weight="800" text-anchor="middle"');
}
svg += '</g>';
svg +=
  `<path d="M1275 235v60m0-60 -9 17m9-17 9 17" stroke="#edddb2" stroke-width="3"/>` +
  text(1266, 222, 'N', 17, '#edddb2');
const bar = 1000 * scale;
svg +=
  `<path d="M80 1095h${bar}m-${bar} -7v14m${bar} -14v14" stroke="#edddb2" stroke-width="3"/>` +
  text(80, 1125, '1 km · geographic distance', 15, '#d0ddc8');
svg += text(1350, 222, 'PROPOSED STORY JOURNEY', 22, '#eac275', 'font-weight="700"');
for (const [i, v] of venues.entries()) {
  const y = 268 + i * 98;
  svg +=
    `<circle cx="1370" cy="${y - 5}" r="16" fill="#edc16e"/>` +
    text(1370, y + 1, v.number, 16, '#17342f', 'text-anchor="middle" font-weight="800"') +
    text(1398, y, v.name, 20, '#fff0c8', 'font-weight="700"') +
    text(1398, y + 25, v.area, 16, '#b9d0bc');
  const words = v.story.split(' ');
  let line = '',
    lines = [];
  for (const word of words) {
    if ((line + ' ' + word).length > 48) {
      lines.push(line);
      line = word;
    } else line += (line ? ' ' : '') + word;
  }
  lines.push(line);
  for (const [j, line] of lines.entries()) svg += text(1398, y + 47 + j * 18, line, 14, '#d6dfd0');
}
svg +=
  text(1350, 1100, '● 1–8  Fictional venue proposals', 17, '#edc16e') +
  text(1350, 1128, '◇ Real geographic anchors', 17, '#e5eddd') +
  text(
    55,
    1185,
    'REAL ROADS STAY IN PLACE. THE STORY MOVES INTO THEIR NEIGHBOURHOODS.',
    23,
    '#f5deb2',
    'font-weight="700"',
  );
svg += text(
  55,
  1220,
  'Main story: 1 → 2 → 3 → 4 → 5 → 7 → chosen contact. Dotted links are not driving routes; venue entrances are still to be authored.',
  17,
  '#bcd0bf',
);
svg += text(
  55,
  1253,
  'Roads: © OpenStreetMap contributors · ODbL 1.0 · Extract retrieved 17 Oct 2026.  *Market area: approximate published GPS survey point (2019).',
  15,
  '#9cb8a7',
);
svg += '</svg>';
await writeFile(dir + '/effurun-story-layout.svg', svg);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.setContent('<style>body{margin:0}</style>' + svg);
  await page.locator('#board').screenshot({ path: dir + '/effurun-story-layout.png' });
} finally {
  await browser.close();
}
console.log(
  JSON.stringify({
    roads: paths.length,
    venues: venues.length,
    anchors: landmarks.length,
    sourceSha256: meta.sourceSha256,
    output: dir + '/effurun-story-layout.png',
  }),
);
