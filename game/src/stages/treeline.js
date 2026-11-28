// Stage 5, the Treeline: out the kitchen door at last, a moonlit dash through the kitchen garden and
// down the lane to the woods and freedom. No stealth now, just speed and nerve: Gristle sprints right
// behind hurling the carving knife, Biscuit bays at the turkey's heels, mud and rakes wait to trip a
// careless run, and the garden's pumpkin beds offer a gamble (duck in and let him overshoot, or keep
// sprinting). Reach the gap in the treeline. The finale.
export const TREELINE_STAGE = {
  id: 'treeline',
  name: 'The Treeline',
  place: 'the lane',
  theme: 'night',
  intro: 'Out through the kitchen garden and down the lane! Freedom is the gap in the trees. Sprint, dodge the knife, do not look back.',
  bounds: { minX: -11, maxX: 11, minZ: -60, maxZ: 35 },
  start: { x: 0, z: 28.5, facing: Math.PI },
  exit: { x: 0, z: -56.5, w: 5, label: 'the treeline' },
  endScene: { x: 0, z: -28 },
  par: 72,
  stars: [1500, 2900, 4300],
  // Gristle bursts out of the kitchen door a few strides behind (a breath longer than the old lane
  // gave, as the run is now longer), Biscuit at his side.
  farmer: {
    x: 0, z: 33.1, facing: Math.PI,
    patrol: [[-4, 27], [4, 25], [0, 21]],
    speeds: { patrol: 2.2, search: 2.8, chase: 4.7 },
    sight: { range: 11.5, halfAngle: 0.72 },
    throws: true,
    throwCooldown: 2.8,
    lungeReach: 2.4,
  },
  hound: {
    x: 3.5, z: 33.8, facing: Math.PI,
    patrol: [[3, 26], [-3, 24], [2, 18]],
    speed: 4.9,
    smell: 8.5,
  },
  props: [
    // The kitchen garden (S4): picket-fenced beds either side of the path, crates of the harvest, a
    // barrow and a scarecrow; pumpkin beds to duck into while Gristle overshoots.
    { type: 'sign', x: -2.6, z: 30.4, text: 'GARDEN', name: 'the kitchen garden' },
    { type: 'fence', x1: -10.5, z1: 34, x2: -10.5, z2: 2 },
    { type: 'fence', x1: 10.5, z1: 34, x2: 10.5, z2: 2 },
    { type: 'fence', x1: -10.5, z1: 2, x2: -8, z2: 2 },
    { type: 'fence', x1: 8, z1: 2, x2: 10.5, z2: 2 },
    { type: 'pumpkins', x: -5.2, z: 22.5, name: 'the pumpkin bed' },
    { type: 'pumpkins', x: 5.6, z: 14.5, name: 'the pumpkin bed' },
    { type: 'pumpkins', x: -4.8, z: 6.5, name: 'the pumpkin bed' },
    { type: 'crate', x: 4.4, z: 25, fill: 'squash' },
    { type: 'crate', x: 5.4, z: 25.4, fill: 'corn' },
    { type: 'crate', x: -6.8, z: 15.4, fill: 'apples' },
    { type: 'crate', x: -5.8, z: 15, fill: 'potatoes' },
    { type: 'crate', x: 6.6, z: 6.2, fill: 'squash' },
    { type: 'cart', x: -7, z: 28, name: 'the garden barrow' },
    { type: 'scarecrow', x: 7.2, z: 20, name: 'the garden scarecrow' },
    { type: 'haystack', x: 7.4, z: 29.6, name: 'a haystack' },
    { type: 'tree', x: -9.4, z: 18, s: 1.15, leaf: 0x6a4432 },
    { type: 'tree', x: 9.3, z: 10, s: 1.2, leaf: 0x7a4a2d },
    { type: 'sign', x: 3, z: -3, text: 'WOODS', name: 'the lane' },
    // Fences line the lane.
    { type: 'fence', x1: -8, z1: 2, x2: -8, z2: -52 },
    { type: 'fence', x1: 8, z1: 2, x2: 8, z2: -52 },
    // A wood of autumn trees down both sides, closing in toward the treeline.
    { type: 'tree', x: -9.5, z: -6, s: 1.2, leaf: 0x7a4a2d },
    { type: 'tree', x: 9.6, z: -8, s: 1.3, leaf: 0x6a4432 },
    { type: 'tree', x: -10, z: -16, s: 1.1, leaf: 0x7a5038 },
    { type: 'tree', x: 10, z: -18, s: 1.2, leaf: 0x6a4a3a },
    { type: 'tree', x: -9.6, z: -27, s: 1.3, leaf: 0x5a4a3a },
    { type: 'tree', x: 9.8, z: -29, s: 1.1, leaf: 0x7a4a2d },
    { type: 'tree', x: -10, z: -38, s: 1.25, leaf: 0x6a4432 },
    { type: 'tree', x: 10, z: -40, s: 1.2, leaf: 0x5a4a3a },
    // The treeline itself: a dense row with a gap at the exit.
    { type: 'tree', x: -6, z: -55, s: 1.5, leaf: 0x4a4038 },
    { type: 'tree', x: -3, z: -57, s: 1.4, leaf: 0x5a463a },
    { type: 'tree', x: 4, z: -57, s: 1.5, leaf: 0x4a4038 },
    { type: 'tree', x: 7, z: -55, s: 1.4, leaf: 0x5a463a },
    { type: 'tree', x: 10, z: -54, s: 1.3, leaf: 0x4a4038 },
    { type: 'tree', x: -10, z: -54, s: 1.3, leaf: 0x5a463a },
    { type: 'haystack', x: -4, z: -20, name: 'a haystack' },
    { type: 'haystack', x: 5, z: -36, name: 'a haystack' },
    { type: 'scarecrow', x: 6, z: -24, name: 'the scarecrow' },
  ],
  hazards: [
    // The kitchen garden (S4): a muddy bed edge and a rake left on the path.
    { type: 'mud', x: -2.4, z: 19.5, r: 1.9 },
    { type: 'rake', x: 2.2, z: 10.5, rot: 0.4 },
    { type: 'mud', x: 2.5, z: -14, r: 2.2 },
    { type: 'mud', x: -3, z: -30, r: 2.3 },
    { type: 'mud', x: 2, z: -44, r: 2.2 },
    { type: 'rake', x: -2, z: -10, rot: 0.5 },
    { type: 'rake', x: 3.5, z: -40, rot: -0.5 },
  ],
  pickups: [[-3, 24.5], [3.4, 17], [-2.6, 9], [-3, -8], [3, -22], [-2, -34], [3, -48]],
  powerups: [[0, -25, 'dash']],
  goals: [
    { id: 'escape', text: 'Reach the treeline', points: 1200, main: true },
    { id: 'dodge', text: 'Dodge 3 carving knives', points: 450, stat: 'knivesDodged', target: 3 },
    { id: 'corn', text: 'Grab 5 corn on the run', points: 260, stat: 'corn', target: 5 },
    { id: 'slip', text: 'Make Gristle skid over', points: 400, stat: 'farmerSlips', target: 1 },
    { id: 'power', text: 'Grab the golden corn', points: 250, stat: 'powerups', target: 1 },
    { id: 'clean', text: 'Lose no lives', points: 500, stat: 'hits', never: true },
  ],
};
