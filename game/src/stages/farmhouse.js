// Stage 3, the Farmhouse: indoors at last. Wattles slips in through the mudroom, where Hettie Gristle
// is doing the wash, a cart of cans rolls across the boards and soap suds slick the floor by the west
// door, while Biscuit noses round the laundry on the east side (skate the suds or sneak past them).
// Then a cluttered parlour and pantry to cross to the kitchen door. Polished floorboards and spilled
// butter send everyone skidding, more cans roll across the hall, and Gristle hunts the tight space
// with a keen eye. Hide under the tables or behind the sacks. Still no knife throwing: he saves that
// for the kitchen.
export const FARMHOUSE_STAGE = {
  id: 'farmhouse',
  name: 'The Farmhouse',
  place: 'the farmhouse',
  theme: 'house',
  intro: 'In through the mudroom past Hettie\u2019s wash (skate the suds or sneak by), then cross the parlour to the kitchen door. Mind the rolling cans.',
  bounds: { minX: -11, maxX: 11, minZ: -44, maxZ: 25.5 },
  start: { x: -6.5, z: 23.5, facing: Math.PI },
  exit: { x: 0, z: -42.6, w: 3.2, label: 'the kitchen door' },
  endScene: { x: -2, z: -18 },
  par: 100,
  stars: [2000, 3600, 5000],
  farmer: {
    x: 3, z: -20, facing: 0,
    patrol: [[-4, -16], [5, -18], [6, -33], [-5, -34]],
    speeds: { patrol: 1.9, search: 2.6, chase: 4.6 },
    sight: { range: 10.5, halfAngle: 0.66 },
    throws: false,
    lungeReach: 2.5,
  },
  // Biscuit starts in the mudroom's laundry corner, then roams on into the parlour and back.
  hound: {
    x: 5, z: 17, facing: Math.PI,
    patrol: [[5, 19.5], [2.5, 8], [5, -6], [-4, -15], [6, -30], [-5, -33], [-3, -1], [7, 12]],
    speed: 4.2,
    smell: 6.0,
  },
  // Hettie Gristle (R6) is doing the wash: she makes her rounds of the mudroom - wash tub, laundry
  // sacks, folding table - with a short sight cone and her rolling pin, slower than Wattles on foot.
  cook: {
    x: 2, z: 13, facing: 0,
    patrol: [[-1.5, 19], [6, 16.6], [4.6, 7.2], [-6.2, 9.2]],
    speeds: { patrol: 1.5, search: 2.1, chase: 3.9 },
    sight: { range: 8, halfAngle: 0.58 },
    throws: false,
    lungeReach: 2.0,
  },
  props: [
    { type: 'floor', pattern: 'boards' },
    { type: 'wall', x1: -11, z1: 25.5, x2: -11, z2: -44 },
    { type: 'wall', x1: 11, z1: 25.5, x2: 11, z2: -44 },
    { type: 'wall', x1: -11, z1: -44, x2: -1.6, z2: -44 },
    { type: 'wall', x1: 1.6, z1: -44, x2: 11, z2: -44 },
    // The mudroom (S4): in from the yard through the door at the south-west.
    { type: 'wall', x1: -11, z1: 25.5, x2: -8.5, z2: 25.5, cut: true },
    { type: 'wall', x1: -4.5, z1: 25.5, x2: 11, z2: 25.5, cut: true },
    { type: 'counter', x: -10.3, z: 15.5, w: 1.4, d: 6, name: 'the boot bench' },
    { type: 'shelf', x: -10.2, z: 21.8, name: 'the coat rack' },
    { type: 'barrel', x: -3.4, z: 18.6, name: 'the wash tub' },
    { type: 'crate', x: -9.9, z: 8.6, fill: 'potatoes', name: 'the potato crate' },
    { type: 'crate', x: -2.6, z: 11.2, fill: 'apples', name: 'the apple crate' },
    { type: 'sacks', x: 7.6, z: 21, name: 'the laundry sacks' },
    { type: 'shelf', x: 10.2, z: 15.6, name: 'the linen press' },
    { type: 'table', x: 4.2, z: 10.6, w: 3.6, d: 2.0, name: 'the folding table' },
    { type: 'crate', x: 8.6, z: 5.8, fill: 'squash', name: 'the squash crate' },
    { type: 'basket', x: 0.6, z: 20.6, name: 'the peg basket' },
    { type: 'window', x: -11, z: 12, facing: 'east' },
    { type: 'window', x: 11, z: 21.4, facing: 'west' },
    { type: 'rug', x: 3.6, z: 16.2, w: 4.6, d: 3 },
    // The mudroom wall into the parlour: a west door past the suds and an east door past the laundry.
    { type: 'wall', x1: -11, z1: 2.5, x2: -8.5, z2: 2.5, cut: true },
    { type: 'wall', x1: -4.5, z1: 2.5, x2: 2.5, z2: 2.5, cut: true },
    { type: 'wall', x1: 6.5, z1: 2.5, x2: 11, z2: 2.5, cut: true },
    // A half-wall divides the parlour from the pantry hall, with a wide doorway.
    { type: 'wall', x1: -11, z1: -24, x2: -3.5, z2: -24, cut: true },
    { type: 'wall', x1: 3.5, z1: -24, x2: 11, z2: -24, cut: true },
    { type: 'backDoor', x: 0, z: -44, w: 3.2, name: 'the kitchen door' },
    { type: 'window', x: -6, z: -44 },
    { type: 'window', x: 6, z: -44 },
    { type: 'counter', x: -10.3, z: -9, w: 1.4, d: 12, name: 'the dresser' },
    { type: 'counter', x: 10.3, z: -32, w: 1.4, d: 10, name: 'the sideboard' },
    { type: 'shelf', x: -10.2, z: -38, name: 'the pantry shelf' },
    { type: 'shelf', x: 9.6, z: -14, name: 'the bookshelf' },
    { type: 'table', x: -3, z: -11, w: 4.2, d: 2.4, name: 'the dining table' },
    { type: 'chair', x: -5.6, z: -10.5, rot: 0.3 },
    { type: 'chair', x: -0.2, z: -11.5, rot: -0.2 },
    { type: 'island', x: 3.5, z: -31, w: 4.4, d: 1.7, name: 'the kitchen island' },
    { type: 'sacks', x: -7.5, z: -29, name: 'the flour sacks' },
    { type: 'sacks', x: 7, z: -39, name: 'the potato sacks' },
    { type: 'rug', x: -3, z: -11, w: 6, d: 4 },
    { type: 'rug', x: 2, z: -36, w: 5, d: 3.4 },
    { type: 'barrel', x: 8.6, z: -6, name: 'the apple barrel' },
    { type: 'basket', x: -8.5, z: -3, name: 'the wood basket' },
  ],
  hazards: [
    { type: 'potLane', z: -19.5, fromX: 9.5, toX: -9.5, period: 4.4, offset: 0.8 },
    { type: 'slick', x: -3, z: -11, r: 2.0 },
    { type: 'slick', x: 2, z: -36, r: 1.7 },
    // The mudroom (S4): a cart of cans rolls across on a steady beat, and soap suds by the west door.
    { type: 'potLane', z: 14.4, fromX: 9.4, toX: -8.8, period: 4.0, offset: 2.2 },
    { type: 'slick', x: -6.5, z: 5.4, r: 1.6 },
    { type: 'slick', x: 6.2, z: 18.4, r: 1.1 },
  ],
  pickups: [[-8.2, 19.4], [0.4, 13.2], [6.8, 8.4], [-7.5, -4], [4, -10], [-6, -20], [6.5, -26], [-2, -33], [5, -40]],
  powerups: [[0, -27, 'cloak']],
  goals: [
    { id: 'escape', text: 'Reach the kitchen door', points: 1000, main: true },
    { id: 'hop', text: 'Hop 2 rolling cans', points: 300, stat: 'potsHopped', target: 2 },
    { id: 'corn', text: 'Peck up 5 corn cobs', points: 300, stat: 'corn', target: 5 },
    { id: 'slip', text: 'Make Gristle skid over', points: 450, stat: 'farmerSlips', target: 1 },
    { id: 'power', text: 'Grab the feather cloak', points: 250, stat: 'powerups', target: 1 },
    { id: 'clean', text: 'Lose no lives', points: 500, stat: 'hits', never: true },
  ],
};
