/*
 * Every position the lemur can be drawn in, as joint angles. Original artwork.
 * The box is 100 × 100 with the floor at y 92. Angles are in degrees: 0 points right, 90 points down.
 * An arm is [shoulder to elbow, elbow to hand], a leg is [hip to knee, knee to foot], torso is shoulder to hip.
 */

type Point = [x: number, y: number];
type Joint = [near: number, far: number];

export interface Pose {
  /** The hand or foot that stays put. Everything else follows from it. */
  hand?: Point;
  foot?: Point;
  arm: Joint;
  leg: Joint;
  /** The arm and leg on the far side, when they do something else. */
  arm2?: Joint;
  leg2?: Joint;
  torso?: number;
  /** Bends the back. */
  arch?: number;
  /** Which side of the body the white belly is on. */
  belly?: number;
  /** Where the head sits as seen from the shoulders, how far, and how it is turned. */
  headAt?: number;
  headDist?: number;
  turn?: number;
  flip?: boolean;
  /** Direction, and which way it curls. */
  tail?: Joint;
  /** Facing us, hanging from `bar` or pressing on it. `gap` is how far the hands are above it. */
  front?: boolean;
  gap?: number;
  /** What it is done on: a bar, dip bars, a wall and a box or step. */
  bar?: Point;
  dip?: Point;
  wall?: number;
  box?: Point;
  /** Which way to move, for steps that look like their neighbor. */
  arrows?: [x: number, y: number, angle: number][];
  /** Lines that show a clap or a jump. */
  burst?: 'hands' | 'floor';
}

const DATA = {
  deadhang: { front: true, bar: [50, 8], arm: [-58, -66], leg: [86, 92] },
  scap: { front: true, bar: [50, 10], arm: [-46, -84], leg: [86, 92] },
  negative: { front: true, bar: [50, 24], arm: [-8, -100], leg: [70, 110] },
  pullup: { front: true, bar: [50, 32], arm: [42, -84], leg: [70, 112] },
  c2b: { front: true, bar: [50, 42], arm: [70, -60], leg: [70, 112] },
  onearmpull: { front: true, bar: [50, 32], arm: [42, -84], arm2: [110, 70], leg: [84, 92] },
  muscleup: { front: true, bar: [50, 58], arm: [64, 100], leg: [84, 92] },
  bardip: { front: true, bar: [50, 50], arm: [28, 118], leg: [84, 92] },
  negmuscle: { front: true, bar: [50, 36], arm: [16, -70], leg: [84, 92] },
  tucklever: { hand: [48, 8], arm: [-72, -72], torso: 2, leg: [-118, 20], bar: [48, 8], turn: -90 },
  advtuck: { hand: [44, 8], arm: [-72, -72], torso: 0, leg: [-88, 8], bar: [44, 8], turn: -90 },
  onelever: { hand: [40, 8], arm: [-74, -74], torso: 0, leg: [0, 0], leg2: [-112, 15], bar: [40, 8], turn: -90 },
  straddle: { hand: [40, 8], arm: [-74, -74], torso: 0, leg: [12, 12], leg2: [-16, -16], bar: [40, 8], turn: -90 },
  frontlever: { hand: [40, 8], arm: [-74, -74], torso: 0, leg: [0, 0], bar: [40, 8], turn: -90 },
  backlever: { hand: [46, 8], arm: [-68, -80], torso: 2, leg: [0, 0], headAt: 170, belly: -1, tail: [-120, 1], bar: [46, 8], turn: 35, flip: true },
  toes: { hand: [64, 8], arm: [-58, -58], torso: 72, leg: [-76, -76], bar: [64, 8], tail: [150, 1] },
  wipers: { front: true, bar: [50, 8], arm: [-58, -66], leg: [-24, -24], leg2: [-24, -24], tail: [150, 1] },
  pikehold: { hand: [78, 92], arm: [68, 68], torso: 205, leg: [97, 97], headAt: 50, tail: [-120, 1], turn: 70 },
  wallwalk: { hand: [28, 92], arm: [104, 104], torso: -46, leg: [-36, -36], belly: -1, tail: [-170, 1], wall: 84, turn: 0, flip: true },
  chestwall: { hand: [56, 92], arm: [94, 94], torso: -86, leg: [-78, -78], belly: -1, tail: [-170, 1], wall: 74, turn: 0, flip: true },
  toepulls: { hand: [48, 92], arm: [90, 90], torso: -88, leg: [-94, -94], leg2: [-58, -58], belly: -1, tail: [-170, 1], wall: 76, turn: 0, flip: true },
  handstand: { hand: [50, 92], arm: [90, 90], torso: -90, leg: [-90, -90], belly: -1, tail: [-170, 1], turn: 0, flip: true },
  headstand: { hand: [58, 92], arm: [42, 102], torso: -90, leg: [-90, -90], belly: -1, headAt: 95, tail: [-170, 1], turn: 0, flip: true },
  hspu: { hand: [48, 92], arm: [150, 62], torso: -84, leg: [-80, -80], belly: -1, headDist: 10, tail: [-170, 1], wall: 74, turn: 0, flip: true },
  walk: { hand: [60, 92], arm: [72, 72], arm2: [112, 108], torso: -96, leg: [-108, -62], leg2: [-70, -120], belly: -1, tail: [-190, 1], turn: 0, flip: true },
  press: { hand: [46, 92], arm: [90, 90], torso: -78, leg: [12, 12], belly: -1, tail: [-150, 1], turn: 0, flip: true },
  onearm: { hand: [74, 92], arm: [92, 88], arm2: [-160, 60], torso: 152, leg: [152, 152], tail: [-120, 1], turn: -4 },
  clap: { hand: [70, 80], arm: [100, 20], torso: 158, leg: [146, 146], tail: [-120, 1], turn: -6, burst: 'hands' },
  pistol: { foot: [52, 92], arm: [-4, -4], torso: 106, leg: [-14, 116], leg2: [4, 4], tail: [-160, 1] },
  shrimp: { foot: [62, 92], arm: [6, 6], arm2: [120, 160], torso: 112, leg: [14, 100], leg2: [116, -172], tail: [-150, 1] },
  bridge: { hand: [78, 92], arm: [82, 82], torso: 180, arch: -9, leg: [138, 92], headAt: 38, belly: -1, tail: [120, -1], turn: 120, flip: true },
  elbow: { hand: [50, 92], arm: [152, 94], torso: 183, leg: [183, 183], tail: [-100, 1], turn: -6 },
  support: { hand: [52, 60], arm: [94, 90], torso: 92, leg: [62, 165], dip: [52, 60] },
  dip: { hand: [54, 60], arm: [166, 48], torso: 96, leg: [60, 170], dip: [54, 60] },
  lsitfeet: { hand: [42, 74], arm: [96, 92], torso: 92, leg: [34, 34], dip: [42, 74] },
  lsittuck: { hand: [46, 72], arm: [98, 94], torso: 92, leg: [-28, 110], dip: [46, 72] },
  lsitone: { hand: [42, 74], arm: [96, 92], torso: 92, leg: [0, 0], leg2: [-30, 110], dip: [42, 74] },
  lsit: { hand: [42, 74], arm: [96, 92], torso: 92, leg: [0, 0], dip: [42, 74] },
  vsit: { hand: [38, 76], arm: [112, 108], torso: 72, leg: [-62, -62], dip: [38, 76], tail: [160, 1] },
  planche: { hand: [60, 74], arm: [108, 104], torso: 180, leg: [180, 180], dip: [60, 74], tail: [-110, 1], turn: -8 },
  hang1: { front: true, bar: [50, 8], arm: [-58, -80], arm2: [110, 80], leg: [86, 92] },
  kneeraise: { hand: [46, 8], arm: [-90, -90], torso: 94, leg: [-24, 100], bar: [46, 8] },
  legraise: { hand: [40, 8], arm: [-90, -90], torso: 92, leg: [2, 2], bar: [40, 8] },
  kneeselbows: { hand: [56, 8], arm: [-74, -74], torso: 62, leg: [-104, 50], bar: [56, 8], tail: [150, 1] },
  feetdip: { hand: [50, 60], arm: [140, 62], torso: 96, leg: [40, 82], dip: [50, 60] },
  negdip: { hand: [48, 60], arm: [140, 62], torso: 94, leg: [58, 168], dip: [48, 60], arrows: [[86, 40, 90]] },
  squat: { foot: [50, 92], arm: [-4, -4], torso: 108, leg: [-12, 114] },
  split: { foot: [66, 92], arm: [70, 40], torso: 92, leg: [4, 94], leg2: [108, 176], tail: [-160, 1] },
  assistpistol: { foot: [44, 92], arm: [-6, -6], torso: 104, leg: [-14, 116], leg2: [6, 6], tail: [-160, 1], wall: 86 },
  negpistol: { foot: [48, 92], arm: [-4, -4], torso: 102, leg: [18, 108], leg2: [12, 12], tail: [-160, 1], arrows: [[16, 56, 90]] },
  assistshrimp: { foot: [58, 92], arm: [2, 2], torso: 108, leg: [14, 100], leg2: [116, -176], tail: [-150, 1], wall: 88 },
  toeshrimp: { foot: [62, 92], arm: [4, 4], torso: 108, leg: [16, 102], leg2: [104, 158], tail: [-150, 1] },
  negshrimp: { foot: [58, 92], arm: [6, 6], arm2: [120, 150], torso: 104, leg: [34, 104], leg2: [108, -164], tail: [-150, 1], arrows: [[90, 50, 90]] },
  pushup: { hand: [74, 92], arm: [172, 70], torso: 164, leg: [164, 164], tail: [-110, 1], turn: -4 },
  fastpush: { hand: [72, 92], arm: [100, 82], torso: 154, leg: [154, 154], tail: [-120, 1], turn: -4, arrows: [[34, 46, -90]] },
  handsoff: { hand: [72, 84], arm: [96, 80], torso: 158, leg: [146, 146], tail: [-120, 1], turn: -6, arrows: [[30, 46, -90]] },
  diamond: { hand: [70, 92], arm: [118, 62], torso: 156, leg: [156, 156], tail: [-120, 1], turn: -4 },
  archerpush: { hand: [62, 92], arm: [172, 70], arm2: [34, 34], torso: 164, leg: [164, 164], tail: [-110, 1], turn: -4 },
  incline: { hand: [72, 80], arm: [92, 88], torso: 140, leg: [140, 140], tail: [-140, 1], box: [72, 82], turn: -8 },
  oneincline: { hand: [72, 80], arm: [92, 88], arm2: [-170, 70], torso: 140, leg: [140, 140], tail: [-140, 1], box: [72, 82], turn: -8 },
  headfrog: { hand: [64, 92], arm: [38, 104], torso: -112, leg: [50, 150], headAt: 95, belly: -1, tail: [-170, 1], turn: 0, flip: true },
  headtuck: { hand: [60, 92], arm: [40, 102], torso: -96, leg: [34, 170], headAt: 95, belly: -1, tail: [-170, 1], turn: 0, flip: true },
  headone: { hand: [58, 92], arm: [42, 102], torso: -90, leg: [-90, -90], leg2: [24, 160], headAt: 95, belly: -1, tail: [-170, 1], turn: 0, flip: true },
  elbowtoe: { hand: [56, 92], arm: [152, 94], torso: 170, leg: [150, 150], tail: [-100, 1], turn: -6 },
  elbowone: { hand: [54, 92], arm: [152, 94], torso: 176, leg: [180, 180], leg2: [148, 148], tail: [-100, 1], turn: -6 },
  elbowstrad: { hand: [50, 92], arm: [152, 94], torso: 183, leg: [172, 172], leg2: [198, 198], tail: [-100, 1], turn: -6 },
  glute: { foot: [28, 92], arm: [172, 176], torso: 208, leg: [196, 96], headAt: -20, headDist: 13, belly: -1, tail: [-120, 1], turn: -90 },
  table: { hand: [70, 92], arm: [90, 90], torso: 152, leg: [178, 92], headAt: -30, belly: -1, tail: [110, 1], turn: -60 },
  raisedbridge: { hand: [80, 92], arm: [84, 84], torso: 190, arch: -9, leg: [150, 96], headAt: 38, belly: -1, tail: [100, -1], box: [26, 82], turn: 120, flip: true },
  standbridge: { foot: [34, 92], arm: [20, 44], torso: 140, arch: -5, leg: [128, 96], headAt: 20, belly: -1, tail: [80, -1], turn: 130, flip: true, arrows: [[90, 26, 70]] },
  pikepush: { hand: [80, 92], arm: [40, 108], torso: 214, leg: [97, 97], headAt: 62, tail: [-120, 1], turn: 70 },
  feetuppike: { hand: [70, 92], arm: [72, 96], torso: -112, leg: [138, 138], belly: -1, headAt: 88, tail: [-150, 1], box: [28, 66], turn: 0, flip: true },
  wallneg: { hand: [46, 92], arm: [128, 66], torso: -85, leg: [-80, -80], headDist: 12, belly: -1, tail: [-170, 1], wall: 74, turn: 0, flip: true, arrows: [[90, 40, 90]] },
  thighslap: { hand: [58, 78], arm: [150, 160], torso: 162, leg: [152, 152], tail: [-110, 1], turn: -6, burst: 'hands' },
  halfsuper: { hand: [96, 58], arm: [-4, -4], torso: 156, leg: [150, 150], tail: [-120, 1], turn: -6, burst: 'hands' },
  superman: { hand: [97, 60], arm: [-6, -6], torso: 176, leg: [184, 184], tail: [-100, 1], turn: -8, burst: 'floor' },
  assistdragon: { foot: [44, 92], arm: [-4, -4], torso: 106, leg: [-6, 114], leg2: [58, 2], tail: [-160, 1], wall: 88 },
  dragonstep: { foot: [46, 92], arm: [-6, -6], torso: 102, leg: [24, 110], leg2: [62, 12], tail: [-160, 1], box: [26, 84] },
  negdragon: { foot: [46, 92], arm: [-6, -6], torso: 102, leg: [20, 110], leg2: [60, 8], tail: [-160, 1], arrows: [[16, 56, 90]] },
  dragon: { foot: [48, 92], arm: [-10, -10], torso: 112, leg: [-12, 116], leg2: [56, 0], tail: [-160, 1] },
  walltaps: { hand: [54, 92], arm: [92, 92], arm2: [16, -140], torso: -87, leg: [-80, -80], belly: -1, tail: [-170, 1], wall: 74, turn: 0, flip: true },
  handsteps: { hand: [54, 92], arm: [80, 80], arm2: [100, 96], torso: -92, leg: [-92, -92], belly: -1, tail: [-170, 1], turn: 0, flip: true, arrows: [[82, 84, 0]] },
  seated: { hand: [54, 92], arm: [62, 74], torso: 98, leg: [-20, -20], tail: [170, 1] },
  feetuppress: { hand: [66, 92], arm: [98, 94], torso: -104, leg: [128, 128], belly: -1, tail: [-150, 1], box: [38, 62], turn: 0, flip: true },
  wallpress: { hand: [36, 92], arm: [92, 92], torso: -74, leg: [22, 22], belly: -1, tail: [-150, 1], wall: 18, turn: 0, flip: true },
  pressneg: { hand: [46, 92], arm: [90, 90], torso: -84, leg: [-24, -24], belly: -1, tail: [-160, 1], turn: 0, flip: true, arrows: [[84, 56, 90]] },
  elbowfinger: { hand: [48, 92], arm: [152, 94], arm2: [20, 62], torso: 183, leg: [183, 183], tail: [-100, 1], turn: -10 },
  elbowoastrad: { hand: [48, 92], arm: [152, 94], arm2: [-14, -14], torso: 183, leg: [172, 172], leg2: [198, 198], tail: [-100, 1], turn: -6 },
  elbowoa: { hand: [48, 92], arm: [152, 94], arm2: [-14, -14], torso: 183, leg: [183, 183], tail: [-100, 1], turn: -6 },
  lhang: { hand: [40, 8], arm: [-90, -90], torso: 90, leg: [0, 0], bar: [40, 8] },
  tuckpull: { hand: [50, 30], arm: [62, -84], torso: 92, leg: [-24, 104], bar: [50, 30], turn: -10 },
  onelegpull: { hand: [46, 30], arm: [62, -84], torso: 92, leg: [0, 0], leg2: [-26, 104], bar: [46, 30], turn: -10 },
  lsitpull: { hand: [46, 30], arm: [62, -84], torso: 92, leg: [0, 0], bar: [46, 30], turn: -10 },
  wide: { front: true, bar: [50, 26], arm: [2, -58], leg: [70, 112] },
  chinhold: { front: true, bar: [50, 32], arm: [42, -84], leg: [86, 92] },
  archerpull: { front: true, bar: [44, 32], arm2: [138, 264], arm: [-9, -9], leg: [86, 92] },
  typewriter: { front: true, bar: [50, 36], arm: [24, -62], leg: [72, 110], arrows: [[20, 20, 180], [80, 20, 0]] },
  fastpull: { front: true, bar: [50, 32], arm: [42, -84], leg: [80, 100], arrows: [[18, 66, -90]] },
  offpull: { front: true, bar: [50, 34], arm: [30, -70], gap: 8, leg: [80, 100], arrows: [[18, 70, -90]] },
  clappull: { front: true, bar: [50, 22], arm: [-58, -132], gap: 24, leg: [80, 100] },
  oaassist: { front: true, bar: [50, 32], arm: [42, -84], arm2: [40, -14], leg: [84, 92] },
  oahold: { front: true, bar: [50, 32], arm: [42, -84], arm2: [150, 160], leg: [70, 112] },
  oaneg: { front: true, bar: [50, 18], arm: [-24, -96], arm2: [110, 70], leg: [84, 92], arrows: [[16, 56, 90]] },
  kneewipers: { front: true, bar: [50, 8], arm: [-58, -66], leg: [-24, 60], leg2: [-24, 60], tail: [150, 1] },
  halfwipers: { front: true, bar: [50, 8], arm: [-58, -66], leg: [-54, -54], leg2: [-54, -54], tail: [150, 1], arrows: [[84, 66, -60]] },
  skincat: { hand: [44, 8], arm: [-86, -86], torso: -26, leg: [-150, 60], headAt: 128, bar: [44, 8], tail: [40, 1], turn: 40, flip: true, arrows: [[84, 40, -120]] },
  german: { hand: [40, 8], arm: [-118, -112], torso: 96, leg: [98, 104], bar: [40, 8], tail: [160, 1] },
  backtuck: { hand: [46, 8], arm: [-68, -80], torso: 2, leg: [112, 10], headAt: 170, belly: -1, tail: [-60, 1], bar: [46, 8], turn: 35, flip: true },
  backstrad: { hand: [46, 8], arm: [-68, -80], torso: 2, leg: [12, 12], leg2: [-14, -14], headAt: 170, belly: -1, tail: [-120, 1], bar: [46, 8], turn: 35, flip: true },
  highl: { hand: [40, 76], arm: [98, 94], torso: 88, leg: [-30, -30], dip: [40, 76] },
  tuckv: { hand: [38, 76], arm: [110, 106], torso: 74, leg: [-70, 40], dip: [38, 76], tail: [160, 1] },
  stradv: { hand: [38, 76], arm: [112, 108], torso: 72, leg: [-44, -44], leg2: [-70, -70], dip: [38, 76], tail: [160, 1] },
  flptuck: { hand: [46, 20], arm: [-160, -46], torso: 2, leg: [-112, 20], bar: [46, 20], turn: -90, arrows: [[88, 60, -90]] },
  flpadv: { hand: [44, 20], arm: [-160, -46], torso: 0, leg: [-88, 8], bar: [44, 20], turn: -90, arrows: [[88, 60, -90]] },
  flpone: { hand: [38, 20], arm: [-160, -46], torso: 0, leg: [0, 0], leg2: [-108, 15], bar: [38, 20], turn: -90, arrows: [[60, 66, -90]] },
  flpull: { hand: [38, 20], arm: [-160, -46], torso: 0, leg: [0, 0], bar: [38, 20], turn: -90, arrows: [[60, 66, -90]] },
  lean: { hand: [62, 92], arm: [114, 114], torso: 153, leg: [153, 153], tail: [-120, 1], turn: -4, arrows: [[28, 46, 0]] },
  frog: { hand: [62, 92], arm: [132, 72], torso: 200, leg: [52, 196], tail: [-120, 1], turn: -4 },
  tuckpl: { hand: [54, 74], arm: [106, 102], torso: 184, leg: [32, 186], tail: [-110, 1], dip: [54, 74], turn: -8 },
  advtuckpl: { hand: [56, 74], arm: [108, 104], torso: 180, leg: [84, 182], tail: [-110, 1], dip: [56, 74], turn: -8 },
  straddlepl: { hand: [60, 74], arm: [108, 104], torso: 180, leg: [168, 168], leg2: [194, 194], tail: [-110, 1], dip: [60, 74], turn: -8 },
  pseudo: { hand: [58, 92], arm: [176, 104], torso: 166, leg: [166, 166], tail: [-110, 1], turn: -4 },
  plptuck: { hand: [54, 74], arm: [172, 80], torso: 184, leg: [40, 190], tail: [-110, 1], dip: [54, 74], turn: -8, arrows: [[28, 28, -90]] },
  plpadv: { hand: [56, 74], arm: [172, 80], torso: 180, leg: [84, 182], tail: [-110, 1], dip: [56, 74], turn: -8, arrows: [[28, 28, -90]] },
  plpstrad: { hand: [60, 74], arm: [172, 80], torso: 180, leg: [168, 168], leg2: [194, 194], tail: [-110, 1], dip: [60, 74], turn: -8, arrows: [[28, 28, -90]] },
  planchepush: { hand: [60, 74], arm: [172, 80], torso: 180, leg: [180, 180], tail: [-110, 1], dip: [60, 74], turn: -8, arrows: [[28, 28, -90]] },
  longhs: { hand: [50, 92], arm: [90, 90], torso: -90, leg: [-90, -90], belly: -1, tail: [-170, 1], turn: 0, flip: true },
  stradhs: { hand: [50, 92], arm: [90, 90], torso: -90, leg: [-34, -34], leg2: [-146, -146], belly: -1, tail: [-170, 1], turn: 0, flip: true },
  fingerhs: { hand: [48, 92], arm: [90, 90], arm2: [40, 74], torso: -88, leg: [-50, -50], leg2: [-132, -132], belly: -1, tail: [-170, 1], turn: 0, flip: true },
  oahs: { hand: [46, 92], arm: [88, 90], arm2: [4, 4], torso: -88, leg: [-50, -50], leg2: [-132, -132], belly: -1, tail: [-170, 1], turn: 0, flip: true },
  chestpush: { hand: [54, 92], arm: [148, 60], torso: -80, leg: [-76, -76], headDist: 10, belly: -1, tail: [-170, 1], wall: 80, turn: 0, flip: true, arrows: [[22, 60, -90]] },
  freeneg: { hand: [52, 92], arm: [130, 66], torso: -92, leg: [-88, -88], headDist: 12, belly: -1, tail: [-170, 1], turn: 0, flip: true, arrows: [[82, 46, 90]] },
  freehspu: { hand: [52, 92], arm: [152, 62], torso: -96, leg: [-88, -88], headDist: 10, belly: -1, tail: [-170, 1], turn: 0, flip: true, arrows: [[82, 46, -90]] },
  barpike: { hand: [74, 76], arm: [40, 108], torso: 218, leg: [100, 100], headAt: 62, tail: [-120, 1], dip: [74, 76], turn: 70 },
  feetupbar: { hand: [70, 78], arm: [60, 104], torso: -118, leg: [140, 140], belly: -1, headAt: 86, tail: [-150, 1], dip: [70, 78], box: [24, 54], turn: 0, flip: true },
  deepneg: { hand: [46, 76], arm: [140, 60], torso: -84, leg: [-80, -80], belly: -1, tail: [-170, 1], dip: [46, 76], wall: 80, turn: 0, flip: true, arrows: [[92, 40, 90]] },
  deephspu: { hand: [48, 72], arm: [168, 36], torso: -84, leg: [-80, -80], belly: -1, tail: [-170, 1], dip: [48, 72], wall: 80, turn: 0, flip: true, arrows: [[92, 46, -90]] },
  bentpl: { hand: [60, 92], arm: [176, 78], torso: 182, leg: [182, 182], tail: [-110, 1], turn: -6 },
  ninetyneg: { hand: [58, 92], arm: [160, 72], torso: 216, leg: [216, 216], tail: [-90, 1], turn: 10, arrows: [[20, 60, 90]] },
  ninety: { hand: [60, 92], arm: [168, 74], torso: 200, leg: [200, 200], tail: [-90, 1], turn: 0, arrows: [[20, 80, -90]] },
  rearsup: { hand: [70, 92], arm: [88, 92], torso: 156, leg: [150, 150], headAt: -30, belly: -1, tail: [100, 1], turn: -60 },
  highv: { hand: [34, 78], arm: [118, 112], torso: 56, leg: [-86, -86], dip: [34, 78], tail: [170, 1] },
  halfmanna: { hand: [36, 78], arm: [126, 118], torso: 36, leg: [-112, -112], dip: [36, 78], tail: [100, 1] },
  manna: { hand: [44, 78], arm: [130, 118], torso: 8, leg: [-152, -152], headAt: 200, dip: [44, 78], tail: [90, 1], turn: -50 },

  // resting
  sit: { foot: [66, 92], arm: [60, 84], torso: 98, leg: [-34, 96], tail: [-170, 1] },

  // warm-ups
  armcircles: { foot: [50, 92], arm: [-64, -64], arm2: [116, 116], torso: 92, leg: [90, 90], arrows: [[84, 34, 60]] },
  wristcircles: { foot: [46, 92], arm: [52, -24], torso: 92, leg: [90, 90], arrows: [[84, 34, 60]] },
  wristrocks: { hand: [72, 92], arm: [90, 90], torso: 150, leg: [90, 180], tail: [-130, 1], turn: 6, arrows: [[34, 40, 180], [62, 40, 0]] },
  hollow: { hand: [92, 66], arm: [-22, -22], torso: 168, leg: [192, 194], headAt: -8, belly: -1, tail: [-130, 1], turn: -90 },
  plank: { hand: [72, 92], arm: [92, 88], torso: 154, leg: [154, 154], tail: [-120, 1], turn: -4, arrows: [[20, 46, 90], [38, 46, -90]] },
  legswings: { foot: [50, 92], arm: [-4, -4], torso: 93, leg: [90, 90], leg2: [38, 34], tail: [-170, 1], wall: 84 },
  anklerocks: { foot: [62, 92], arm: [64, 30], torso: 96, leg: [16, 116], leg2: [108, 176], tail: [-160, 1], arrows: [[88, 60, 0]] },
  deepsquat: { foot: [50, 92], arm: [44, -40], torso: 112, leg: [-14, 114] },
  seatedlifts: { hand: [54, 92], arm: [62, 74], torso: 98, leg: [-20, -20], tail: [170, 1], arrows: [[88, 60, -90]] },
  catcow: { hand: [74, 92], arm: [90, 90], torso: 150, arch: -5, leg: [90, 180], headAt: 10, tail: [-150, 1], turn: 40, arrows: [[54, 36, -90]] },
  easypush: { hand: [72, 92], arm: [130, 60], torso: 158, leg: [158, 158], tail: [-120, 1], turn: -4, arrows: [[20, 50, 90], [38, 50, -90]] },

  // stretches
  latbar: { hand: [80, 34], arm: [-22, -22], torso: 146, leg: [72, 96], bar: [80, 34], tail: [-160, 1], turn: 30 },
  forearms: { foot: [44, 92], arm: [-4, -4], arm2: [46, -34], torso: 92, leg: [90, 90] },
  doorway: { foot: [40, 92], arm: [4, -88], torso: 100, leg: [96, 96], wall: 73 },
  fold: { foot: [44, 92], arm: [146, 84], torso: -140, leg: [92, 92], tail: [-160, 1], turn: 80 },
  cobra: { hand: [68, 92], arm: [118, 74], torso: 132, leg: [172, 178], tail: [-120, 1], turn: -28 },
  kneelwrist: { hand: [76, 92], arm: [56, 62], torso: 152, leg: [46, 180], tail: [-140, 1], turn: 10, arrows: [[30, 44, 180]] },
  puppy: { hand: [92, 91], arm: [26, 10], torso: 204, leg: [92, 180], headAt: -8, tail: [-130, 1], turn: 16 },
  triceps: { foot: [50, 92], arm: [-112, 88], arm2: [-140, -20], torso: 92, leg: [90, 90] },
  calf: { foot: [16, 92], arm: [-8, -14], torso: 116, leg: [128, 128], leg2: [36, 100], tail: [-170, 1], wall: 84 },
  figurefour: { hand: [52, 66], arm: [214, 220], torso: 180, leg: [-72, 200], leg2: [-104, 10], headAt: -10, belly: -1, tail: [-165, 1], turn: -90 },
  quad: { foot: [50, 92], arm: [104, 116], arm2: [-4, -4], torso: 92, leg: [90, 90], leg2: [100, -112], wall: 84 },
  child: { hand: [94, 91], arm: [30, 8], torso: 174, leg: [24, 180], headAt: 0, tail: [-160, 1], turn: 22 },
  straddlefold: { hand: [86, 88], arm: [22, 12], torso: 146, leg: [4, 4], leg2: [-6, -6], tail: [180, 1], turn: 40 },
  neck: { foot: [66, 92], arm: [60, 84], torso: 98, leg: [-34, 96], tail: [-170, 1], turn: 24, arrows: [[84, 30, 60]] },
} satisfies Record<string, Pose>;

export type PoseId = keyof typeof DATA;
export const POSES: Record<PoseId, Pose> = DATA;
