import { ROOM_ENTRY, ROOM_SIZE, type InteriorDefinition, type InteriorProp } from '../interiors.ts';
import type { LaterCity } from './cityCampaign.ts';
import { cityDistrictMap, cityEntranceFacade } from './cityDistrictMap.ts';

const rooms: Partial<Record<LaterCity, Record<string, InteriorDefinition>>> = {
  lagos: {
    corporate: {
      id: 'city-lagos-corporate',
      name: 'Aster Ledger House',
      atmosphere:
        'A public records desk and a glass-walled filing office. Ask before reviewing documents.',
      floor: 0xb8c4c1,
      wall: 0x7b9b9c,
      props: [
        [
          'registry',
          'Registry terminal',
          'machine',
          205,
          225,
          95,
          38,
          46,
          0x567686,
          'The public filing lists a Meridian subcontractor beside the payee. Personal data stays redacted.',
        ],
        [
          'desk',
          'Reception desk',
          'counter',
          50,
          290,
          120,
          42,
          45,
          0x967d63,
          'Visitors sign in here before requesting a permitted registry extract.',
        ],
        [
          'files',
          'Filing cabinets',
          'cabinet',
          355,
          165,
          92,
          35,
          90,
          0x6c7b83,
          'Numbered company filings are kept behind the staff desk.',
        ],
      ].map(roomProp('city-lagos-corporate')),
      people: [
        {
          id: 'lagos-clerk',
          role: 'Registry clerk',
          design: 'counter_clerk',
          x: 370,
          y: 292,
          reply:
            'The public extract can be checked at the terminal. We do not release private names.',
          route: [{ x: 370, y: 292 }],
        },
      ],
    },
  },
  port_harcourt: {
    contractors: {
      id: 'city-port-harcourt-contractors',
      name: 'Jetty Works Office',
      atmosphere:
        'Project schedules, site plans and a staffed inspection counter fill the contractor office.',
      floor: 0xaeb9aa,
      wall: 0x799381,
      props: [
        [
          'schedule',
          'Contract summary',
          'table',
          205,
          225,
          105,
          42,
          36,
          0x866f52,
          'The permitted schedule was revised after the Lagos payment. The change needs a source check.',
        ],
        [
          'plans',
          'Site plan shelf',
          'shelf',
          50,
          165,
          115,
          35,
          85,
          0x607b76,
          'Marked material routes connect the office to the work yard.',
        ],
        [
          'counter',
          'Inspection counter',
          'counter',
          345,
          290,
          120,
          42,
          48,
          0x776d57,
          'A staff member checks visitor requests against the public project summary.',
        ],
      ].map(roomProp('city-port-harcourt-contractors')),
      people: [
        {
          id: 'ph-clerk',
          role: 'Project clerk',
          design: 'street_worker',
          x: 370,
          y: 260,
          reply: 'You may compare the public schedule. The private tender files are not open.',
          route: [{ x: 370, y: 260 }],
        },
      ],
    },
  },
  abuja: {
    administrative: {
      id: 'city-abuja-administrative',
      name: 'Public Records Centre',
      atmosphere:
        'A quiet public reading room with an indexed procurement archive and a staffed desk.',
      floor: 0xc9c4b4,
      wall: 0xa7a99b,
      props: [
        [
          'index',
          'Procurement index',
          'machine',
          205,
          225,
          100,
          40,
          45,
          0x66768b,
          'The public index shows a revised Meridian approval, with private witness names withheld.',
        ],
        [
          'archive',
          'Archive shelves',
          'shelf',
          50,
          160,
          115,
          35,
          90,
          0x8a8b80,
          'The indexed volumes are arranged by department and date.',
        ],
        [
          'meeting',
          'Review table',
          'table',
          345,
          285,
          120,
          45,
          35,
          0x8d765d,
          'Visitors can compare checked records here without removing originals.',
        ],
      ].map(roomProp('city-abuja-administrative')),
      people: [
        {
          id: 'abuja-clerk',
          role: 'Records officer',
          design: 'counter_clerk',
          x: 375,
          y: 275,
          reply:
            'Check the public index first. Protect witness names when you prepare the account.',
          route: [{ x: 375, y: 275 }],
        },
      ],
    },
  },
};

function roomProp(roomId: string) {
  return (value: (string | number)[], index: number): InteriorProp => ({
    id: roomId + '-prop-' + (index + 1),
    name: String(value[1]),
    kind: value[2] as InteriorProp['kind'],
    x: Number(value[3]),
    y: Number(value[4]),
    width: Number(value[5]),
    depth: Number(value[6]),
    height: Number(value[7]),
    color: Number(value[8]),
    description: String(value[9]),
  });
}

export function cityMissionInterior(
  city: LaterCity,
  districtId: string,
): InteriorDefinition | null {
  const room = rooms[city]?.[districtId];
  if (!room) return null;
  const building = cityDistrictMap(city).buildings.find(
    (item) => item.id === districtId + ':landmark',
  );
  if (!building) throw Error('Missing exterior for ' + room.id);
  const side = cityEntranceFacade(building).side;
  return {
    ...room,
    entry: {
      x: Math.round(((building.door.x - building.x) / building.width) * ROOM_SIZE.width),
      y: side === 'south' ? ROOM_ENTRY.y : ROOM_SIZE.height - ROOM_ENTRY.y,
    },
  };
}
