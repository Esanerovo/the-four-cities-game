import { roomFor, type InteriorDefinition } from './interiors.ts';
import { district, type DistrictId } from './tidewardExpansion.ts';
import { ACTIVITY_FIXTURES, activityVenue, type ActivityVenueId } from './citySimulation.ts';

const EQUIPMENT: Record<Exclude<DistrictId, 'core'>, [string, string]> = {
  motor: [
    'Authorized shift board',
    'The dispatcher helps compare W-17 against the loading-shift board.',
  ],
  freight: [
    'Receiving terminal & duplicate invoice',
    'Receiving staff assist with the permitted W-17 / PM-04 invoice comparison. Originals stay here.',
  ],
  market: [
    'Public relocation notice',
    'The traders’ representative explains the displayed Meridian relocation terms and arranges a resident introduction.',
  ],
  civic: [
    'Public index & copy station',
    'The clerk compares the PM-04 intake index and prints a redacted working copy. Private names stay covered.',
  ],
  homes: [
    'Arranged meeting table',
    'The host is ready to speak. Ask permission before recording an account.',
  ],
  docks: [
    'Dispatch desk & driver route sheet',
    'The liaison arranges the driver now; you do not have to wait for a real-world shift.',
  ],
};
/** Keep proven room collision/patrol geometry, author purpose-specific fixtures and generic staff. */
export function expansionRoom(id: Exclude<DistrictId, 'core'>): InteriorDefinition {
  const d = district(id),
    base = roomFor(d.room)!;
  const [name, description] = EQUIPMENT[id];
  return {
    ...base,
    name: d.name + ' · ' + d.role,
    atmosphere: description,
    props: base.props.map((p, i) =>
      i === 1
        ? {
            ...p,
            name,
            description,
            kind:
              id === 'homes' ? 'table' : id === 'freight' || id === 'civic' ? 'machine' : 'counter',
          }
        : p,
    ),
    people: base.people.map((p, i) => ({
      ...p,
      id: id + '-staff-' + i,
      role: i === 0 ? d.role : id === 'docks' ? 'Arranged driver' : 'Local assistant',
      reply: description,
    })),
  };
}

export function activityRoom(id: ActivityVenueId): InteriorDefinition {
  const venue = activityVenue(id);
  const base = roomFor(venue.room);
  if (!base) throw new Error('Missing activity room: ' + venue.room);
  const fixtures = ACTIVITY_FIXTURES[id];
  return {
    ...base,
    id: 'activity-' + id,
    name: venue.name,
    atmosphere: venue.description,
    props: base.props.map((prop, index) => {
      const [name, kind, description] = fixtures[index];
      return { ...prop, id: 'activity-' + id + '-prop-' + index, name, kind, description };
    }),
    people: base.people.map((person, index) => ({
      ...person,
      id: 'activity-' + id + '-staff-' + index,
      role:
        index === 0
          ? venue.staff
          : id === 'hospital'
            ? 'Care assistant'
            : id === 'airport'
              ? 'Passenger service assistant'
              : 'Local visitor',
      reply: venue.description,
    })),
  };
}
