// Stage 1, the Farmyard: Wattles has squeezed out of the pen and must cross the yard to the gap in
// the north fence by the old oak. Haystacks and the pumpkin patch to hide in, mud the farmer slips
// in, rakes that bonk whoever steps on them, fences only the turkey can flap over. Gristle patrols
// and only lunges with the knife here: the gentle first lesson.

export const FARMYARD_STAGE = {
  id: 'farmyard',
  name: 'The Farmyard',
  place: 'the farmyard',
  theme: 'farm',
  intro: 'Out of the pen! Cross the yard to the gap by the old oak. Hide in hay, flap over fences.',
  bounds: { minX: -17, maxX: 17, minZ: -66, maxZ: 3 },
  start: { x: -9, z: -2, facing: Math.PI },
  exit: { x: 6, z: -64.5, w: 5, label: 'the gap by the old oak' },
  endScene: { x: 0, z: -20 },
  par: 85,
  stars: [1900, 3300, 4600],
  farmer: {
    x: 1, z: -27, facing: 0,
    patrol: [[-5, -20], [7, -26], [2, -36], [-9, -31]],
    speeds: { patrol: 1.7, search: 2.3, chase: 4.35 },
    sight: { range: 9.5, halfAngle: 0.62 },
    throws: false,
    lungeReach: 2.4,
  },
  hound: null,
  props: [
    // The pen Wattles broke out of, behind the start.
    { type: 'fence', x1: -14, z1: 1.5, x2: -4, z2: 1.5 },
    { type: 'fence', x1: -14, z1: 1.5, x2: -14, z2: -1 },
    { type: 'sign', x: -4.5, z: 0.6, text: 'PEN', name: 'the pen' },
    // The red barn on the east side and the chicken coop on the west.
    { type: 'barn', x: 12.6, z: -22, w: 8.5, d: 13, name: 'the barn' },
    { type: 'coop', x: -13.2, z: -19, w: 5, d: 3.6, name: 'the chicken coop' },
    { type: 'well', x: -2, z: -11, name: 'the well' },
    { type: 'cart', x: 4.5, z: -8.5, name: 'the hay cart' },
    // Haystacks to hide in.
    { type: 'haystack', x: -6, z: -14, name: 'a haystack' },
    { type: 'haystack', x: 4.2, z: -18.5, name: 'a haystack' },
    { type: 'haystack', x: -10.5, z: -28, name: 'a haystack' },
    { type: 'haystack', x: 9.5, z: -38.5, name: 'a haystack' },
    { type: 'haystack', x: -3.5, z: -47, name: 'a haystack' },
    { type: 'haystack', x: 11, z: -55, name: 'a haystack' },
    // The middle fence with its gate, and the north fence with the gap that is the exit.
    { type: 'fence', x1: -17, z1: -34, x2: -3, z2: -34 },
    { type: 'fence', x1: 1, z1: -34, x2: 7.5, z2: -34 },
    { type: 'gate', x: -1, z: -34, w: 4, name: 'the yard gate' },
    { type: 'fence', x1: -6, z1: -50, x2: 17, z2: -50 },
    { type: 'fence', x1: -17, z1: -65.5, x2: 3.5, z2: -65.5 },
    { type: 'fence', x1: 8.5, z1: -65.5, x2: 17, z2: -65.5 },
    { type: 'hayBale', x: -9, z: -42, along: 'x' },
    { type: 'hayBale', x: 2, z: -43, along: 'z' },
    { type: 'hayBale', x: -13, z: -58, along: 'x' },
    // Pumpkin patches to crouch in.
    { type: 'pumpkins', x: -12.5, z: -45, name: 'the pumpkin patch' },
    { type: 'pumpkins', x: 13, z: -45.5, name: 'the pumpkin patch' },
    { type: 'pumpkins', x: -1, z: -58, name: 'the pumpkin patch' },
    // Autumn trees around the edges, the old oak by the exit.
    { type: 'tree', x: -15, z: -7, s: 1.1, leaf: 0xd9622b },
    { type: 'tree', x: 15, z: -4, s: 1.2, leaf: 0xe8a33a },
    { type: 'tree', x: -15.5, z: -38, s: 1.0, leaf: 0xc2452d },
    { type: 'tree', x: -15, z: -54, s: 1.15, leaf: 0xe8a33a },
    { type: 'tree', x: 12.5, z: -62.5, s: 1.45, leaf: 0xd9622b, name: 'the old oak' },
    { type: 'tree', x: -9, z: -63, s: 1.0, leaf: 0xc2452d },
    { type: 'scarecrow', x: 6, z: -45, name: 'the scarecrow' },
  ],
  hazards: [
    { type: 'mud', x: 0.5, z: -23, r: 2.3 },
    { type: 'mud', x: -6, z: -39, r: 2.0 },
    { type: 'mud', x: 5, z: -57.5, r: 2.4 },
    { type: 'rake', x: 3, z: -30, rot: 0.6 },
    { type: 'rake', x: -9, z: -51.5, rot: -0.4 },
    { type: 'rake', x: 8, z: -60, rot: 1.2 },
  ],
  pickups: [[-12, -9], [1.5, -15], [-7.5, -24], [12, -33], [-13.5, -49], [1, -61]],
  powerups: [[-1, -30, 'dash']],
  goals: [
    { id: 'escape', text: 'Reach the gap by the old oak', points: 1000, main: true },
    { id: 'corn', text: 'Peck up 5 corn cobs', points: 300, stat: 'corn', target: 5 },
    { id: 'slip', text: 'Make Gristle slip in the mud', points: 400, stat: 'farmerSlips', target: 1 },
    { id: 'power', text: 'Grab the golden corn', points: 250, stat: 'powerups', target: 1 },
    { id: 'hide', text: 'Hide while he walks past', points: 250, stat: 'hiddenPasses', target: 1 },
    { id: 'unseen', text: 'Never get spotted', points: 600, stat: 'spotted', never: true },
  ],
};
