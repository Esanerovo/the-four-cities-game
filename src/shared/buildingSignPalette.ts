/**
 * Bold sign palette for each building kit.
 * `band` is the sign background color; `accent` is the highlight strip.
 *
 * Lives in src/shared/ so unit tests can import it without pulling in Phaser.
 * diverseBuildingArt.ts re-exports this under the same name.
 */
export const SIGN_PALETTE: Record<string, { band: number; accent: number }> = {
  quay_house: { band: 0x1a2f3e, accent: 0x6ec6e0 }, // navy / sky-blue
  studio:     { band: 0x2a1a1a, accent: 0xe05cb5 }, // near-black / magenta
  post_house: { band: 0x1e2b1e, accent: 0xd4e88a }, // dark green / lime
  workshop:   { band: 0x1a2828, accent: 0x40c4b4 }, // dark teal / cyan
  market:     { band: 0x1a1500, accent: 0xf5a623 }, // near-black / amber
  arcade:     { band: 0x1f0a2a, accent: 0xd48af0 }, // deep purple / lavender
  warehouse:  { band: 0x1a1f22, accent: 0xd0dde0 }, // charcoal / ice-white
  gym:        { band: 0x1a0404, accent: 0xe85c3a }, // dark red / fire-orange
};
