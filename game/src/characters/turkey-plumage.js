// Unlockable plumage: recolour schemes for Wattles' body, breast, tail bands and feather tips, earned
// with stars like the hats. 'classic' is the default bronze bird; the others are won as the star total
// climbs, giving another reason to replay for a better rating. Each scheme is just five hex colours
// the turkey model paints onto its own (cloned) materials, so one bird can wear any of them.
export const TURKEY_PLUMAGE = [
  { id: 'classic', name: 'Classic bronze', stars: 0, body: 0x6b4126, breast: 0x8a5532, band1: 0x5b3420, band2: 0xb86a2c, tip: 0xf3e2b8 },
  { id: 'snow', name: 'First frost', stars: 3, body: 0xdbe2ea, breast: 0xf1f4f7, band1: 0x9aa6b4, band2: 0xc6d0d9, tip: 0xffffff },
  { id: 'ember', name: 'Ember', stars: 6, body: 0x7a2d19, breast: 0xc24a1e, band1: 0x561d10, band2: 0xe87a1c, tip: 0xffd27a },
  { id: 'teal', name: 'Midnight teal', stars: 9, body: 0x1f3a4a, breast: 0x2d6c7c, band1: 0x15303a, band2: 0x3fa6b6, tip: 0xbdeef5 },
  { id: 'berry', name: 'Cranberry', stars: 12, body: 0x6f2a52, breast: 0xbe3f86, band1: 0x45203c, band2: 0xe87ac2, tip: 0xffd6f0 },
];

/** The plumage scheme for an id, or the default bronze. */
export function plumageById(id) {
  return TURKEY_PLUMAGE.find((scheme) => scheme.id === id) ?? TURKEY_PLUMAGE[0];
}
