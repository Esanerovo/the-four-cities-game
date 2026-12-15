/**
 * Smoke test: every building kit used in Tideward and the gym has a sign-palette
 * entry with a valid non-zero band and accent colour.
 *
 * This guards against a kit being added to MODERN_ROLE_STYLE (or the gym) without
 * a corresponding entry in SIGN_PALETTE, which would silently produce no sign.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { SIGN_PALETTE } from '../src/shared/buildingSignPalette.ts';

/** All kits that go through drawDiverseBuilding in the authored Tideward map + gym. */
const EXPECTED_KITS = [
  'quay_house',
  'studio',
  'post_house',
  'workshop',
  'market',
  'arcade',
  'warehouse',
  'gym',
] as const;

test('every Tideward building kit and gym has a sign palette entry', () => {
  for (const kit of EXPECTED_KITS) {
    assert.ok(
      Object.hasOwn(SIGN_PALETTE, kit),
      `SIGN_PALETTE is missing an entry for kit "${kit}"`,
    );
  }
});

test('every sign palette entry has non-zero band and accent colours', () => {
  for (const kit of EXPECTED_KITS) {
    const entry = SIGN_PALETTE[kit];
    assert.ok(entry, `No palette entry for "${kit}"`);
    assert.ok(entry.band > 0, `band colour for "${kit}" must be non-zero`);
    assert.ok(entry.accent > 0, `accent colour for "${kit}" must be non-zero`);
    assert.notEqual(
      entry.band,
      entry.accent,
      `band and accent for "${kit}" should be visually distinct`,
    );
  }
});

test('sign palette has no unexpected extra entries that would go unreviewed', () => {
  const actual = Object.keys(SIGN_PALETTE).sort();
  const expected = [...EXPECTED_KITS].sort();
  assert.deepEqual(actual, expected, 'SIGN_PALETTE keys differ from expected kits');
});
