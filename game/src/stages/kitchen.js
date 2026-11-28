// The last stage, the Kitchen: the oven is preheated for Wattles. He comes in through the larder,
// Hettie Gristle's domain, where pots tumble off the bench into one aisle and Biscuit sniffs the
// sack store in the other while she makes her rounds with her rolling pin (a choice: hop the pots
// and skate the lard, or sneak the long way past the hound). Then the kitchen proper: two ovens
// blast heat across the aisles on a clear count, pots roll across the floor, butter on the tiles,
// and Gristle throws the carving knife and rearms at the knife block. Hide under the table or
// behind the flour sacks; the back door to freedom is at the far end.

export const KITCHEN_STAGE = {
  id: 'kitchen',
  name: 'The Kitchen',
  place: 'the kitchen',
  theme: 'kitchen',
  intro: 'Sneak past Hettie in the larder (or hop the pots), then dodge the knife and the oven blasts, out the back door!',
  bounds: { minX: -11, maxX: 11, minZ: -47, maxZ: 27 },
  start: { x: -6.5, z: 25, facing: Math.PI },
  exit: { x: 0, z: -45.6, w: 3.2, label: 'the back door' },
  endScene: { x: 0, z: -9 },
  par: 92,
  stars: [2000, 3600, 5000],
  farmer: {
    x: 4, z: -22, facing: 0,
    patrol: [[-4, -19], [6, -17.5], [6.5, -35], [-4.5, -36]],
    speeds: { patrol: 1.9, search: 2.5, chase: 4.6 },
    sight: { range: 10.5, halfAngle: 0.68 },
    throws: true,
    throwCooldown: 3.4,
    lungeReach: 2.5,
  },
  // Biscuit starts on his beat in the larder's sack store, then roams on into the kitchen and back.
  hound: {
    x: 6, z: 19, facing: Math.PI,
    patrol: [[6, 21], [2.6, 12], [6, 4], [6, -14], [-5, -18], [-3, -4], [3, 8], [8.4, 15]],
    speed: 4.3,
    smell: 6.8,
  },
  // Hettie Gristle (R6), the farmer's wife, keeps the larder: a second human seeker on a loop round
  // the bench through both aisles. Slower than Wattles on foot, a shorter sight cone, and a rolling
  // pin (a swipe, never a throw), so she presses the choice without making the larder a wall.
  cook: {
    x: 3.6, z: 11.5, facing: 0,
    patrol: [[6.5, 19.5], [-6.2, 19], [-6.4, 7.4], [5.8, 6.6]],
    speeds: { patrol: 1.5, search: 2.1, chase: 3.9 },
    sight: { range: 8, halfAngle: 0.58 },
    throws: false,
    lungeReach: 2.0,
  },
  props: [
    { type: 'floor', pattern: 'tiles' },
    { type: 'wall', x1: -11, z1: 27, x2: -11, z2: -47 },
    { type: 'wall', x1: 11, z1: 27, x2: 11, z2: -47 },
    { type: 'wall', x1: -11, z1: -47, x2: -1.6, z2: -47 },
    { type: 'wall', x1: 1.6, z1: -47, x2: 11, z2: -47 },
    // The larder (S4): Wattles slips in from the farmhouse through the door at the south-west.
    { type: 'wall', x1: -11, z1: 27, x2: -8.5, z2: 27, cut: true },
    { type: 'wall', x1: -4.5, z1: 27, x2: 11, z2: 27, cut: true },
    // The larder's long bench splits it into two aisles: the pot run (west) where pans tumble off the
    // bench and roll across, ending in a lard spill by the west door; and the sack store (east), the
    // long way round past hiding spots, where Biscuit sniffs about.
    { type: 'counter', x: -1.2, z: 13.5, w: 1.4, d: 13, name: 'the larder bench' },
    { type: 'gourd', x: -1.2, z: 16.5, y: 1.02, r: 0.26, color: 0xe8731c },
    { type: 'gourd', x: -1.1, z: 10.2, y: 1.02, r: 0.22, color: 0xd9b24a },
    { type: 'shelf', x: -10.2, z: 22.6, name: 'the jam shelf' },
    { type: 'crate', x: -10.1, z: 17.6, fill: 'apples', name: 'the apple crate' },
    { type: 'crate', x: -10.1, z: 12, fill: 'potatoes', name: 'the potato crate' },
    { type: 'shelf', x: -10.2, z: 6.8, name: 'the pickle shelf' },
    { type: 'potrack', x: -6, z: 12, y: 3.2, w: 2.6, rot: 0.1 },
    { type: 'basket', x: -9.4, z: 25.4, name: 'the corn basket' },
    { type: 'barrel', x: 9.8, z: 25.2, name: 'the cider barrel' },
    { type: 'sacks', x: 8.4, z: 21.6, name: 'the flour sacks' },
    { type: 'table', x: 4.6, z: 15.6, w: 3.2, d: 2.0, name: 'the pickling table' },
    { type: 'crate', x: 9.6, z: 12.4, fill: 'squash', name: 'the squash crate' },
    { type: 'crate', x: 5.2, z: 9.6, fill: 'corn', name: 'the corn crate' },
    { type: 'sacks', x: 1.8, z: 6.4, name: 'the oat sacks' },
    { type: 'shelf', x: 10.2, z: 5.2, name: 'the preserves shelf' },
    { type: 'window', x: 11, z: 17.5, facing: 'west' },
    // The larder wall into the kitchen, with a west door (end of the pot run) and an east door (end
    // of the sack store). Waist-high, like the farmhouse's half-wall: a bold turkey can flap it.
    { type: 'wall', x1: -11, z1: 2.5, x2: -8.5, z2: 2.5, cut: true },
    { type: 'wall', x1: -4.5, z1: 2.5, x2: 3.5, z2: 2.5, cut: true },
    { type: 'wall', x1: 7.5, z1: 2.5, x2: 11, z2: 2.5, cut: true },
    { type: 'backDoor', x: 0, z: -47, w: 3.2, name: 'the back door' },
    { type: 'window', x: -6, z: -47, name: 'the kitchen window' },
    { type: 'window', x: 6, z: -47 },
    // West-wall dressing behind the chase (reads as a Thanksgiving kitchen in the cover, R1): a
    // farm-view window, a NOVEMBER calendar with the big day circled, hanging pots and a fat pumpkin.
    { type: 'window', x: -11, z: -40.5, facing: 'east' },
    { type: 'calendar', x: -11, z: -32.5, y: 2.4, facing: 'east', name: 'the calendar' },
    { type: 'gourd', x: -9.9, z: -30.4, y: 0, r: 0.42, color: 0xe8731c },
    { type: 'counter', x: -10.3, z: -11, w: 1.4, d: 15, name: 'the counter' },
    { type: 'counter', x: 10.3, z: -8, w: 1.4, d: 11, stove: true, name: 'the stove' },
    { type: 'oven', x: 10.15, z: -25, facing: 'west', period: 5.2, offset: 0.5, name: 'the oven' },
    { type: 'oven', x: -10.15, z: -37, facing: 'east', period: 5.2, offset: 3.1, name: 'the big oven' },
    { type: 'fridge', x: 10.1, z: -41, name: 'the icebox' },
    { type: 'shelf', x: -10.2, z: -43, name: 'the pantry shelf' },
    { type: 'table', x: -2.5, z: -12.5, w: 4.4, d: 2.5, name: 'the kitchen table' },
    { type: 'chair', x: -5.4, z: -12, rot: 0.3 },
    { type: 'chair', x: 0.4, z: -13, rot: -0.2 },
    { type: 'chair', x: -2.5, z: -15.2, rot: 0 },
    { type: 'feastTable', x: -1, z: -31, w: 4, d: 2.2, name: 'the dinner table' },
    { type: 'chair', x: -1, z: -28.6, rot: 0 },
    { type: 'chair', x: -4, z: -31, rot: 1.6 },
    { type: 'chair', x: 2, z: -31, rot: -1.6 },
    { type: 'chalkboard', x: -3.7, y: 2.35, z: -46.78, rot: 0, name: 'the chalkboard' },
    { type: 'island', x: 6.4, z: -19.5, w: 3.4, d: 1.5, knifeBlock: true, name: 'the carving island' },
    { type: 'potrack', x: 2.6, z: -20, y: 3.2, w: 2.8 },
    { type: 'potrack', x: 6.6, z: -14, y: 3.2, w: 2.4, rot: 0.15 },
    { type: 'potrack', x: -7, z: -35, y: 3.1, w: 2.6, rot: 0.08 },
    { type: 'garland', x: 0, z: -46.5, y: 3.35, w: 7.5 },
    { type: 'gourd', x: -9.9, z: -6, y: 1.02, r: 0.26, color: 0xe8731c },
    { type: 'gourd', x: -9.7, z: -16, y: 1.02, r: 0.22, color: 0xd9b24a },
    { type: 'sacks', x: -8.6, z: -26.5, name: 'the flour sacks' },
    { type: 'sacks', x: 7.8, z: -43.4, name: 'the flour sacks' },
    { type: 'rug', x: -2.5, z: -12.5, w: 6.2, d: 4.2 },
    { type: 'barrel', x: 8.6, z: -16, name: 'the pickle barrel' },
    { type: 'basket', x: -8.5, z: -3, name: 'the corn basket' },
  ],
  hazards: [
    { type: 'potLane', z: -20.8, fromX: 9.2, toX: -9.5, period: 4.6, offset: 1.0 },
    { type: 'potLane', z: -39.6, fromX: -9.2, toX: 9.5, period: 4.2, offset: 2.6 },
    { type: 'slick', x: -3.5, z: -27, r: 1.5 },
    { type: 'slick', x: 4.5, z: -38, r: 1.3 },
    // The larder's pot run (S4): pans tumble off the bench and roll west, then back east, on a steady
    // beat, and a lard spill waits by the west door. (Listed after the kitchen's lanes so the shot
    // scenes keep addressing those by index.)
    { type: 'potLane', z: 15.2, fromX: -2.4, toX: -10.3, period: 3.8, offset: 0.4 },
    { type: 'potLane', z: 9.6, fromX: -10.3, toX: -2.4, period: 3.4, offset: 1.9 },
    { type: 'slick', x: -6.4, z: 4.9, r: 1.3 },
  ],
  pickups: [[-8.6, 19.8], [-4.6, 12.4], [2.6, 19], [8.2, 9], [-7.5, -6], [5.5, -12], [-6.5, -22], [7, -27.5], [-2, -34.5], [-6.5, -42]],
  powerups: [[-6, -31, 'dash']],
  goals: [
    { id: 'escape', text: 'Out the back door', points: 1000, main: true },
    { id: 'dodge', text: 'Dodge 3 carving knives', points: 450, stat: 'knivesDodged', target: 3 },
    { id: 'roast', text: 'Lure Gristle into an oven blast', points: 600, stat: 'farmerSinged', target: 1 },
    { id: 'hop', text: 'Hop over 3 rolling pots', points: 300, stat: 'potsHopped', target: 3 },
    { id: 'power', text: 'Grab the golden corn', points: 250, stat: 'powerups', target: 1 },
    { id: 'clean', text: 'Lose no lives', points: 500, stat: 'hits', never: true },
  ],
};
