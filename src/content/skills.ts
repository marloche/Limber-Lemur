import type { Kind } from '../types';
import type { PoseId } from '../ui/poses';

/* Every skill as a ladder, easiest step first. All cues are original text. */

export type Gear = 'Bar' | 'Floor' | 'Dip bars';

export type Level = 1 | 2 | 3;
export const LEVELS: { level: Level; name: string }[] = [
  { level: 1, name: 'Easier' },
  { level: 2, name: 'Hard' },
  { level: 3, name: 'Very hard' },
];

/** What a skill mostly works. "Pick for me" rests whatever worked yesterday. */
export type Group = 'pull' | 'push' | 'legs' | 'core';

/** A timed warm-up or stretch. */
export interface Move {
  name: string;
  pose: PoseId;
  sec: number;
  cue: string;
}

export interface Rung {
  /** Saved places and bests point at this, so it never changes. */
  id: string;
  pose: PoseId;
  name: string;
  kind: Kind;
  sets: number;
  /** Reps or seconds per set. */
  goal: number;
  cue: string;
  /** Done one side at a time, and which limb that is. */
  each?: 'arm' | 'leg';
}

export interface Skill {
  id: string;
  name: string;
  level: Level;
  gear: Gear;
  works: Group;
  warm: Move[];
  cool: Move[];
  rungs: Rung[];
}

/** Every rung by id. A movement on two ladders is the same rung. */
export const RUNGS = new Map<string, Rung>();
function make(rung: Rung): Rung {
  if (RUNGS.has(rung.id)) throw new Error(`${rung.id} is written twice`);
  RUNGS.set(rung.id, rung);
  return rung;
}
const reps = (id: string, pose: PoseId, name: string, sets: number, goal: number, cue: string, each?: Rung['each']) => make({ id, pose, name, kind: 'reps', sets, goal, cue, each });
const hold = (id: string, pose: PoseId, name: string, sets: number, goal: number, cue: string, each?: Rung['each']) => make({ id, pose, name, kind: 'hold', sets, goal, cue, each });
/** A rung from a ladder further up this file. */
function again(id: string): Rung {
  const rung = RUNGS.get(id);
  if (!rung) throw new Error(`${id} is not on an earlier ladder`);
  return rung;
}

/** Every warm-up and stretch by name. */
export const MOVES = new Map<string, Move>();
function move(name: string, pose: PoseId, sec: number, cue: string): Move {
  const m = { name, pose, sec, cue };
  MOVES.set(name, m);
  return m;
}

const armCircles = move('Arm circles', 'armcircles', 30, 'Big slow circles. Go forward first, then change direction halfway.');
const looseHang = move('Loose dead hang', 'deadhang', 20, 'Hang from the bar and let your shoulders go soft.');
const wristCircles = move('Wrist circles', 'wristcircles', 30, 'Lace your fingers together and roll your wrists both ways.');
const wristRocks = move('Wrist rocks', 'wristrocks', 40, 'On hands and knees, lean gently forward, back and side to side.');
const easyScaps = move('Easy scapular pulls', 'scap', 30, 'Hang with straight arms and gently shrug your shoulders down and up.');
const hollow = move('Hollow hold', 'hollow', 20, 'On your back, press your lower back down and lift arms and legs a little.');
const plankShrugs = move('Shoulder shrugs in a plank', 'plank', 30, 'Arms straight. Sink between your shoulders, then push the floor away.');
const easyPushUps = move('Easy push-ups', 'easypush', 30, 'Slow and smooth, on your knees if you like. Nothing hard yet.');
const easyBridge = move('Easy glute bridges', 'glute', 30, 'On your back, feet flat. Lift your hips and lower them slowly.');
const catCow = move('Cat and cow', 'catcow', 30, 'On hands and knees, round your back up, then let it sink. Go slowly.');
const legSwings = move('Leg swings', 'legswings', 30, 'Hold on to something and swing one leg loosely. Switch legs halfway.');
const ankleRocks = move('Ankle rocks', 'anklerocks', 40, 'Half kneeling, push your front knee past your toes. Switch halfway.');
const deepSquat = move('Deep squat hold', 'deepsquat', 30, 'Sit low with your heels down and use your elbows to open your knees.');
const seatedLifts = move('Seated leg lifts', 'seatedlifts', 30, 'Sit with straight legs, hands beside your knees. Lift both heels.');

const latBar = move('Lat stretch on the bar', 'latbar', 30, 'Hold the bar, sit your hips back and let your sides grow long.');
const forearms = move('Forearm stretch', 'forearms', 30, 'Arm straight, pull your fingers back toward you. Switch halfway.');
const doorway = move('Chest stretch at a doorway', 'doorway', 30, 'Forearms on the frame, then lean through until your chest opens.');
const fold = move('Standing forward fold', 'fold', 30, 'Soft knees. Hang your head and arms and breathe out slowly.');
const cobra = move('Cobra stretch', 'cobra', 30, 'Lie on your front, press your chest up and keep your hips heavy.');
const kneelingWrist = move('Kneeling wrist stretch', 'kneelwrist', 30, 'Hands flat, fingers toward your knees. Sit back until you feel it.');
const puppy = move('Puppy pose', 'puppy', 30, 'From your knees, slide your hands forward and let your chest sink.');
const triceps = move('Triceps stretch', 'triceps', 30, 'Elbow up beside your ear, hand down your back. Switch halfway.');
const calf = move('Calf stretch', 'calf', 30, 'Lean on a wall, back leg straight, heel down. Switch halfway.');
const figureFour = move('Figure-four stretch', 'figurefour', 30, 'On your back, ankle over the other knee, pull in. Switch halfway.');
const quad = move('Standing quad stretch', 'quad', 30, 'Hold a wall, pull one heel to your seat, knees together. Switch halfway.');
const child = move("Child's pose", 'child', 30, 'Sit back on your heels, arms long in front, forehead down.');
const straddleFold = move('Seated straddle fold', 'straddlefold', 30, 'Sit with your legs wide and walk your hands forward. Long back.');
const neck = move('Neck tilts', 'neck', 30, 'Tip one ear toward your shoulder and breathe. Switch halfway.');

export const SKILLS: Skill[] = [
  /* ---------- easier ---------- */

  {
    id: 'pullup', name: 'Pull-up', level: 1, gear: 'Bar', works: 'pull', warm: [armCircles, looseHang], cool: [latBar, forearms],
    rungs: [
      hold('dead-hang', 'deadhang', 'Dead hang', 3, 30, 'Hang with straight arms and hands just outside your shoulders.'),
      reps('scapular-pull-up', 'scap', 'Scapular pull-up', 3, 8, 'Keep your arms straight. Pull your shoulders down, then let them rise.'),
      reps('negative-pull-up', 'negative', 'Negative pull-up', 3, 5, 'Step up to the top, then take five seconds to lower.'),
      reps('pull-up', 'pullup', 'Pull-up', 3, 8, 'Start from a dead hang and pull until your chin clears the bar.'),
    ],
  },
  {
    id: 'dip', name: 'Dip', level: 1, gear: 'Dip bars', works: 'push', warm: [armCircles, plankShrugs], cool: [doorway, triceps],
    rungs: [
      hold('support-hold', 'support', 'Support hold', 3, 20, 'Arms locked, shoulders down, knees bent so your feet stay up.'),
      reps('feet-assisted-dip', 'feetdip', 'Feet-assisted dip', 3, 8, 'Leave your feet on the floor and help as little as you can.'),
      reps('negative-dip', 'negdip', 'Negative dip', 3, 5, 'Jump up, then take five seconds to lower.'),
      reps('dip', 'dip', 'Dip', 3, 8, 'Knees bent. Lower until your shoulders reach your elbows.'),
    ],
  },
  {
    id: 'toes', name: 'Toes to bar', level: 1, gear: 'Bar', works: 'core', warm: [looseHang, legSwings], cool: [fold, cobra],
    rungs: [
      reps('hanging-knee-raise', 'kneeraise', 'Hanging knee raise', 3, 10, 'Bring your knees above your hips without swinging.'),
      reps('hanging-leg-raise', 'legraise', 'Hanging leg raise', 3, 8, 'Legs straight, up to hip height. Lower slowly.'),
      reps('knees-to-elbows', 'kneeselbows', 'Knees to elbows', 3, 6, 'Curl your hips up until your knees touch your elbows.'),
      reps('toes-to-bar', 'toes', 'Toes to bar', 3, 5, 'Straight legs, all the way up to the bar.'),
    ],
  },
  {
    id: 'lsit', name: 'L-sit', level: 1, gear: 'Dip bars', works: 'core', warm: [wristRocks, seatedLifts], cool: [fold, kneelingWrist],
    rungs: [
      hold('feet-assisted-hold', 'lsitfeet', 'Feet-assisted hold', 3, 20, 'Arms locked, hips off the floor, heels resting lightly.'),
      hold('tuck-hold', 'lsittuck', 'Tuck hold', 3, 15, 'Push down hard and lift your knees to your chest.'),
      hold('one-leg-l-sit', 'lsitone', 'One-leg L-sit', 3, 10, 'Stretch one leg out, keep the other tucked.', 'leg'),
      hold('l-sit', 'lsit', 'L-sit', 3, 10, 'Both legs straight out at hip height, toes pointed.'),
    ],
  },
  {
    id: 'pistol', name: 'Pistol squat', level: 1, gear: 'Floor', works: 'legs', warm: [ankleRocks, deepSquat], cool: [calf, figureFour],
    rungs: [
      reps('bodyweight-squat', 'squat', 'Squat', 3, 15, 'Sit all the way down with your heels on the floor.'),
      reps('split-squat', 'split', 'Split squat', 3, 10, 'Long stance. Drop the back knee straight down.', 'leg'),
      reps('assisted-pistol', 'assistpistol', 'Assisted pistol', 3, 6, 'Hold a doorframe and sit down on one leg.', 'leg'),
      reps('negative-pistol', 'negpistol', 'Negative pistol', 3, 4, 'Take five seconds to lower, then stand up on both feet.', 'leg'),
      reps('pistol-squat', 'pistol', 'Pistol squat', 3, 3, 'One leg, all the way down and up, the other one straight ahead.', 'leg'),
    ],
  },
  {
    id: 'shrimp', name: 'Shrimp squat', level: 1, gear: 'Floor', works: 'legs', warm: [ankleRocks, deepSquat], cool: [quad, calf],
    rungs: [
      again('split-squat'),
      reps('assisted-shrimp', 'assistshrimp', 'Assisted shrimp', 3, 5, 'Hold a doorframe, one foot behind you, and lower the back knee.', 'leg'),
      reps('toe-down-shrimp', 'toeshrimp', 'Toe-down shrimp', 3, 5, 'Same squat with no hands. Let the back toes touch at the bottom.', 'leg'),
      reps('negative-shrimp', 'negshrimp', 'Negative shrimp', 3, 4, 'Hold your back foot and take five seconds to lower.', 'leg'),
      reps('shrimp-squat', 'shrimp', 'Shrimp squat', 3, 4, 'Hold your back foot. Touch the knee down softly, then stand.', 'leg'),
    ],
  },
  {
    id: 'clap', name: 'Clap push-up', level: 1, gear: 'Floor', works: 'push', warm: [wristRocks, easyPushUps], cool: [doorway, forearms],
    rungs: [
      reps('push-up', 'pushup', 'Push-up', 3, 12, 'Lower as one piece until your chest is just off the floor.'),
      reps('fast-push-up', 'fastpush', 'Fast push-up', 3, 6, 'Lower with control, then press up as fast as you can.'),
      reps('hands-off-push-up', 'handsoff', 'Hands-off push-up', 3, 5, 'Press hard enough for your hands to leave the floor. Land soft.'),
      reps('clap-push-up', 'clap', 'Clap push-up', 3, 5, 'Push high, clap once, and land with bent elbows.'),
    ],
  },
  {
    id: 'headstand', name: 'Headstand', level: 1, gear: 'Floor', works: 'push', warm: [wristRocks, plankShrugs], cool: [neck, puppy],
    rungs: [
      hold('knees-on-elbows', 'headfrog', 'Knees on elbows', 3, 20, 'Head and hands make a triangle. Rest your knees on your elbows.'),
      hold('tuck-headstand', 'headtuck', 'Tuck headstand', 3, 15, 'Lift your knees off your elbows and stack your hips over your head.'),
      hold('one-leg-headstand', 'headone', 'One-leg headstand', 3, 10, 'Straighten one leg up and keep the other tucked.', 'leg'),
      hold('headstand', 'headstand', 'Headstand', 3, 30, 'Both legs up, squeeze, and keep pushing through your hands.'),
    ],
  },
  {
    id: 'elbow', name: 'Elbow lever', level: 1, gear: 'Floor', works: 'core', warm: [wristRocks, hollow], cool: [kneelingWrist, cobra],
    rungs: [
      hold('toes-down-lever', 'elbowtoe', 'Toes-down lever', 3, 15, 'Elbows in your belly. Lean forward and take weight off your toes.'),
      hold('one-leg-elbow-lever', 'elbowone', 'One-leg lever', 3, 10, 'Lift one leg level and keep the other toes down.', 'leg'),
      hold('straddle-elbow-lever', 'elbowstrad', 'Straddle lever', 3, 10, 'Both legs up and wide. Look forward, not down.'),
      hold('elbow-lever', 'elbow', 'Elbow lever', 3, 10, 'Legs together, body level, balanced on your elbows.'),
    ],
  },
  {
    id: 'bridge', name: 'Bridge', level: 1, gear: 'Floor', works: 'push', warm: [catCow, wristRocks, easyBridge], cool: [child, kneelingWrist],
    rungs: [
      reps('glute-bridge', 'glute', 'Glute bridge', 3, 12, 'On your back, feet flat. Push your hips up and squeeze.'),
      hold('table-bridge', 'table', 'Table bridge', 3, 20, 'Hands under shoulders, hips up, body flat like a table.'),
      hold('raised-bridge', 'raisedbridge', 'Raised bridge', 3, 10, 'Feet on a step, hands by your ears. Push up and open your shoulders.'),
      hold('bridge', 'bridge', 'Bridge', 3, 15, 'Push the floor away and press your chest over your hands.'),
      reps('stand-to-bridge', 'standbridge', 'Stand to bridge', 3, 2, 'Lean back slowly, hips forward, and reach for the floor behind you.'),
    ],
  },

  /* ---------- hard ---------- */

  {
    id: 'handstand', name: 'Handstand', level: 2, gear: 'Floor', works: 'push', warm: [wristRocks, plankShrugs, hollow], cool: [kneelingWrist, puppy],
    rungs: [
      hold('pike-hold', 'pikehold', 'Pike hold', 3, 30, 'Hands and feet down, hips high, shoulders over your wrists.'),
      reps('wall-walk', 'wallwalk', 'Wall walk', 3, 3, 'Walk your feet up the wall and your hands in, then back out.'),
      hold('chest-to-wall-hold', 'chestwall', 'Chest-to-wall hold', 3, 30, 'Face the wall. Push the floor away, ribs in, toes light on the wall.'),
      reps('toe-pulls', 'toepulls', 'Toe pulls', 3, 5, 'Leave the wall one foot at a time and balance with your fingers.'),
      hold('free-handstand', 'handstand', 'Free handstand', 5, 10, 'Kick up gently. Press your fingertips down when you tip forward.'),
    ],
  },
  {
    id: 'hspu', name: 'Handstand push-up', level: 2, gear: 'Floor', works: 'push', warm: [wristRocks, armCircles], cool: [puppy, triceps],
    rungs: [
      reps('pike-push-up', 'pikepush', 'Pike push-up', 3, 8, 'Hips high. Lower the top of your head in front of your hands.'),
      reps('feet-up-pike-push-up', 'feetuppike', 'Feet-up pike push-up', 3, 8, 'The same with your feet on a chair or a step.'),
      reps('wall-negative', 'wallneg', 'Wall negative', 3, 4, 'From a wall handstand, take five seconds to lower your head.'),
      reps('handstand-push-up', 'hspu', 'Handstand push-up', 3, 3, 'Feet on the wall. Head to the floor, then press back up.'),
    ],
  },
  {
    id: 'onearm', name: 'One-arm push-up', level: 2, gear: 'Floor', works: 'push', warm: [wristRocks, armCircles], cool: [doorway, kneelingWrist],
    rungs: [
      reps('incline-push-up', 'incline', 'Incline push-up', 3, 12, 'Hands on something sturdy. Keep one straight line, head to heels.'),
      again('push-up'),
      reps('diamond-push-up', 'diamond', 'Diamond push-up', 3, 10, 'Thumbs and index fingers touching, elbows close to your ribs.'),
      reps('archer-push-up', 'archerpush', 'Archer push-up', 3, 6, 'Shift over one arm while the other slides out straight.', 'arm'),
      reps('one-arm-incline', 'oneincline', 'One-arm incline', 3, 5, 'One hand on a bench or step, feet wide.', 'arm'),
      reps('one-arm-push-up', 'onearm', 'One-arm push-up', 3, 3, 'Feet wide, free hand behind you. Resist the twist.', 'arm'),
    ],
  },
  {
    id: 'superman', name: 'Superman push-up', level: 2, gear: 'Floor', works: 'push', warm: [wristRocks, easyPushUps, hollow], cool: [doorway, kneelingWrist],
    rungs: [
      again('clap-push-up'),
      reps('thigh-slap-push-up', 'thighslap', 'Thigh-slap push-up', 3, 4, 'Push high, slap your thighs, and get your hands back in time.'),
      reps('half-superman', 'halfsuper', 'Half superman', 3, 3, 'Toes stay down. Push up and throw both arms forward.'),
      reps('superman-push-up', 'superman', 'Superman push-up', 3, 3, 'Hands and feet leave the floor together. Stretch out long, land soft.'),
    ],
  },
  {
    id: 'dragon', name: 'Dragon squat', level: 2, gear: 'Floor', works: 'legs', warm: [ankleRocks, deepSquat, legSwings], cool: [quad, figureFour],
    rungs: [
      reps('assisted-dragon', 'assistdragon', 'Assisted dragon', 3, 5, 'Hold a doorframe. One leg threads behind and out to the front.', 'leg'),
      reps('dragon-to-step', 'dragonstep', 'Dragon to a step', 3, 4, 'Lower only until you touch a step or a stack of books.', 'leg'),
      reps('negative-dragon', 'negdragon', 'Negative dragon', 3, 3, 'Take five seconds to lower, then stand up on both feet.', 'leg'),
      reps('dragon-squat', 'dragon', 'Dragon squat', 3, 3, 'All the way down with the back leg threaded through, then stand.', 'leg'),
    ],
  },
  {
    id: 'walk', name: 'Handstand walk', level: 2, gear: 'Floor', works: 'push', warm: [wristRocks, plankShrugs], cool: [kneelingWrist, puppy],
    rungs: [
      reps('wall-shoulder-taps', 'walltaps', 'Wall shoulder taps', 3, 6, 'Facing the wall, shift over one hand and tap your shoulder.', 'arm'),
      again('free-handstand'),
      reps('first-hand-steps', 'handsteps', 'First hand steps', 3, 4, 'Lean a little, then take small steps. Count every hand.'),
      reps('handstand-walk', 'walk', 'Handstand walk', 3, 12, 'Small quick steps, legs together, eyes between your hands.'),
    ],
  },
  {
    id: 'press', name: 'Press to handstand', level: 2, gear: 'Floor', works: 'push', warm: [wristRocks, seatedLifts], cool: [straddleFold, kneelingWrist],
    rungs: [
      reps('seated-leg-lifts', 'seated', 'Seated leg lifts', 3, 10, 'Legs straight, hands beside your knees. Lift both heels high.'),
      reps('feet-up-press', 'feetuppress', 'Feet-up press', 3, 4, 'Start with your feet on a step, lean your shoulders forward, float up.'),
      reps('wall-press', 'wallpress', 'Wall press', 3, 3, 'Back close to the wall for safety. Lift your hips over your hands.'),
      reps('press-negative', 'pressneg', 'Press negative', 3, 3, 'From a handstand, lower your legs wide as slowly as you can.'),
      reps('press-to-handstand', 'press', 'Press to handstand', 3, 1, 'Lean, let your hips rise, then your legs. No jump.'),
    ],
  },
  {
    id: 'oaelbow', name: 'One-arm elbow lever', level: 2, gear: 'Floor', works: 'core', warm: [wristRocks, hollow], cool: [kneelingWrist, doorway],
    rungs: [
      again('elbow-lever'),
      hold('fingertip-elbow-lever', 'elbowfinger', 'Fingertip lever', 3, 8, 'Shift onto one elbow and help with the other fingertips.', 'arm'),
      hold('one-arm-straddle-lever', 'elbowoastrad', 'One-arm straddle', 3, 6, 'Free hand off, legs wide for balance.', 'arm'),
      hold('one-arm-elbow-lever', 'elbowoa', 'One-arm elbow lever', 3, 5, 'One elbow in your side, free arm reaching forward.', 'arm'),
    ],
  },
  {
    id: 'muscleup', name: 'Muscle-up', level: 2, gear: 'Bar', works: 'pull', warm: [armCircles, wristCircles, easyScaps], cool: [latBar, doorway],
    rungs: [
      again('pull-up'),
      reps('chest-to-bar-pull-up', 'c2b', 'Chest-to-bar pull-up', 3, 5, 'Pull fast and lean back a little, until your chest touches the bar.'),
      reps('straight-bar-dip', 'bardip', 'Straight-bar dip', 3, 8, 'On top of the bar, lower until it meets your lower chest, then press up.'),
      reps('negative-muscle-up', 'negmuscle', 'Negative muscle-up', 3, 3, 'Start above the bar. Roll slowly down through the turn into a hang.'),
      reps('muscle-up', 'muscleup', 'Muscle-up', 3, 1, 'Pull high, bring your chest over the bar, then press out.'),
    ],
  },
  {
    id: 'lsitpull', name: 'L-sit pull-up', level: 2, gear: 'Bar', works: 'pull', warm: [easyScaps, seatedLifts], cool: [latBar, fold],
    rungs: [
      hold('l-sit-hang', 'lhang', 'L-sit hang', 3, 15, 'Hang with straight legs held at hip height.'),
      reps('tuck-pull-up', 'tuckpull', 'Tuck pull-up', 3, 6, 'Keep your knees at hip height through every rep.'),
      reps('one-leg-l-pull-up', 'onelegpull', 'One-leg L pull-up', 3, 4, 'One leg straight out, the other tucked.', 'leg'),
      reps('l-sit-pull-up', 'lsitpull', 'L-sit pull-up', 3, 5, 'Both legs straight and level, from hang to chin over the bar.'),
    ],
  },
  {
    id: 'typewriter', name: 'Typewriter pull-up', level: 2, gear: 'Bar', works: 'pull', warm: [armCircles, easyScaps], cool: [latBar, forearms],
    rungs: [
      reps('wide-pull-up', 'wide', 'Wide pull-up', 3, 8, 'Hands well outside your shoulders. Pull your elbows to your ribs.'),
      hold('chin-over-bar-hold', 'chinhold', 'Chin-over-bar hold', 3, 15, 'Stay at the top with your chin over the bar.'),
      reps('archer-pull-up', 'archerpull', 'Archer pull-up', 3, 4, 'Pull to one hand while the other arm goes straight.', 'arm'),
      reps('typewriter-pull-up', 'typewriter', 'Typewriter pull-up', 3, 3, 'Stay at the top and slide from hand to hand. Left and right is one.'),
    ],
  },
  {
    id: 'clappull', name: 'Clap pull-up', level: 2, gear: 'Bar', works: 'pull', warm: [armCircles, easyScaps], cool: [latBar, forearms],
    rungs: [
      reps('fast-pull-up', 'fastpull', 'Fast pull-up', 3, 5, 'From a still hang, pull as fast as you can.'),
      again('chest-to-bar-pull-up'),
      reps('hands-off-pull-up', 'offpull', 'Hands-off pull-up', 3, 3, 'Pull so hard that you can let go for a moment, then catch the bar.'),
      reps('clap-pull-up', 'clappull', 'Clap pull-up', 3, 3, 'Let go at the top, clap, and catch with bent arms.'),
    ],
  },
  {
    id: 'wipers', name: 'Windshield wipers', level: 2, gear: 'Bar', works: 'core', warm: [looseHang, hollow], cool: [cobra, latBar],
    rungs: [
      again('toes-to-bar'),
      reps('bent-knee-wipers', 'kneewipers', 'Bent-knee wipers', 3, 6, 'Knees up and bent. Roll them side to side. Both sides is one.'),
      reps('half-wipers', 'halfwipers', 'Half wipers', 3, 5, 'Legs straight up, tip them halfway to each side.'),
      reps('windshield-wipers', 'wipers', 'Windshield wipers', 3, 4, 'Straight legs, all the way side to side. Both sides is one.'),
    ],
  },
  {
    id: 'backlever', name: 'Back lever', level: 2, gear: 'Bar', works: 'pull', warm: [armCircles, easyScaps, hollow], cool: [doorway, forearms],
    rungs: [
      reps('skin-the-cat', 'skincat', 'Skin the cat', 3, 3, 'Tuck, roll your hips through your arms, then come back the same way.'),
      hold('german-hang', 'german', 'German hang', 3, 15, 'Hang with your arms behind you. Ease in and stop if it pinches.'),
      hold('tuck-back-lever', 'backtuck', 'Tuck back lever', 3, 12, 'Face down, knees tucked, back level.'),
      hold('straddle-back-lever', 'backstrad', 'Straddle back lever', 3, 8, 'Legs straight and wide, hips level.'),
      hold('back-lever', 'backlever', 'Back lever', 3, 5, 'Legs together, body one straight line, facing the floor.'),
    ],
  },
  {
    id: 'vsit', name: 'V-sit', level: 2, gear: 'Dip bars', works: 'core', warm: [wristRocks, seatedLifts], cool: [straddleFold, kneelingWrist],
    rungs: [
      again('l-sit'),
      hold('high-l-sit', 'highl', 'High L-sit', 3, 8, 'From an L-sit, lift your legs as high as they go.'),
      hold('tuck-v-sit', 'tuckv', 'Tuck V-sit', 3, 10, 'Hips forward, knees tucked up to your chest.'),
      hold('straddle-v-sit', 'stradv', 'Straddle V-sit', 3, 6, 'Hips past your hands, legs wide and high.'),
      hold('v-sit', 'vsit', 'V-sit', 3, 5, 'Legs together and steep, hips pushed forward.'),
    ],
  },

  /* ---------- very hard ---------- */

  {
    id: 'frontlever', name: 'Front lever', level: 3, gear: 'Bar', works: 'pull', warm: [easyScaps, hollow], cool: [latBar, forearms],
    rungs: [
      hold('tuck-lever', 'tucklever', 'Tuck lever', 3, 15, 'Knees to your chest, back flat, arms straight.'),
      hold('advanced-tuck-lever', 'advtuck', 'Advanced tuck', 3, 12, 'Open your hips until your thighs point straight up.'),
      hold('one-leg-lever', 'onelever', 'One-leg lever', 3, 8, 'Stretch one leg out and keep the other tucked.', 'leg'),
      hold('straddle-lever', 'straddle', 'Straddle lever', 3, 8, 'Both legs straight and spread wide. Keep your hips level.'),
      hold('front-lever', 'frontlever', 'Front lever', 3, 5, 'Legs together, your body one flat line under the bar.'),
    ],
  },
  {
    id: 'flpull', name: 'Front lever pull-up', level: 3, gear: 'Bar', works: 'pull', warm: [easyScaps, hollow], cool: [latBar, forearms],
    rungs: [
      reps('tuck-lever-pull-up', 'flptuck', 'Tuck lever pull-up', 3, 5, 'Stay level and pull the bar to your belly.'),
      reps('advanced-tuck-pull-up', 'flpadv', 'Advanced tuck pull-up', 3, 4, 'Back flat, thighs up. Do not let your hips drop.'),
      reps('one-leg-lever-pull-up', 'flpone', 'One-leg lever pull-up', 3, 3, 'One leg long, one tucked, still level.', 'leg'),
      reps('front-lever-pull-up', 'flpull', 'Front lever pull-up', 3, 2, 'Full lever, bar to your belly and back.'),
    ],
  },
  {
    id: 'onearmpull', name: 'One-arm pull-up', level: 3, gear: 'Bar', works: 'pull', warm: [armCircles, easyScaps], cool: [latBar, forearms],
    rungs: [
      hold('one-arm-hang', 'hang1', 'One-arm hang', 3, 20, 'Shoulder pulled down, body still.', 'arm'),
      again('archer-pull-up'),
      reps('assisted-one-arm', 'oaassist', 'Assisted one-arm', 3, 4, 'Hold your pulling wrist, or a towel over the bar.', 'arm'),
      hold('one-arm-top-hold', 'oahold', 'One-arm top hold', 3, 8, 'Jump up and hold your chin over the bar with one arm.', 'arm'),
      reps('one-arm-negative', 'oaneg', 'One-arm negative', 3, 2, 'Lower for five seconds without dropping.', 'arm'),
      reps('one-arm-pull-up', 'onearmpull', 'One-arm pull-up', 3, 1, 'From a still hang, one arm, chin over the bar.', 'arm'),
    ],
  },
  {
    id: 'planche', name: 'Planche', level: 3, gear: 'Dip bars', works: 'push', warm: [wristRocks, plankShrugs], cool: [kneelingWrist, doorway],
    rungs: [
      hold('planche-lean', 'lean', 'Planche lean', 3, 15, 'In a push-up position, lean your shoulders past your hands.'),
      hold('frog-stand', 'frog', 'Frog stand', 3, 15, 'Knees resting on your elbows, feet off the floor.'),
      hold('tuck-planche', 'tuckpl', 'Tuck planche', 3, 10, 'Arms straight, knees to your chest, hips as high as your shoulders.'),
      hold('advanced-tuck-planche', 'advtuckpl', 'Advanced tuck', 3, 8, 'Flatten your back and open your hips.'),
      hold('straddle-planche', 'straddlepl', 'Straddle planche', 3, 5, 'Legs straight and wide, body level.'),
      hold('planche', 'planche', 'Planche', 3, 3, 'Legs together, arms locked, body level with the floor.'),
    ],
  },
  {
    id: 'planchepush', name: 'Planche push-up', level: 3, gear: 'Dip bars', works: 'push', warm: [wristRocks, plankShrugs], cool: [kneelingWrist, doorway],
    rungs: [
      reps('pseudo-planche-push-up', 'pseudo', 'Pseudo planche push-up', 3, 8, 'Hands by your hips, lean forward and stay forward.'),
      reps('tuck-planche-push-up', 'plptuck', 'Tuck planche push-up', 3, 5, 'Hips stay as high as your shoulders all the way.'),
      reps('advanced-tuck-planche-push-up', 'plpadv', 'Advanced tuck push-up', 3, 3, 'Back flat, thighs under your hips.'),
      reps('straddle-planche-push-up', 'plpstrad', 'Straddle push-up', 3, 2, 'Legs wide and level, down and up.'),
      reps('planche-push-up', 'planchepush', 'Planche push-up', 3, 1, 'Legs together, body level, full bend and lockout.'),
    ],
  },
  {
    id: 'oahs', name: 'One-arm handstand', level: 3, gear: 'Floor', works: 'push', warm: [wristRocks, plankShrugs, hollow], cool: [kneelingWrist, puppy],
    rungs: [
      hold('long-handstand', 'longhs', 'Long handstand', 3, 30, 'Still and stacked, with only your fingers working.'),
      again('wall-shoulder-taps'),
      hold('straddle-handstand', 'stradhs', 'Straddle handstand', 3, 20, 'Legs wide and low. Shift your weight from hand to hand.'),
      hold('fingertip-handstand', 'fingerhs', 'Fingertip handstand', 3, 10, 'All weight on one hand, the other helps with fingertips.', 'arm'),
      hold('one-arm-handstand', 'oahs', 'One-arm handstand', 3, 5, 'Lift the last finger and keep pushing tall.', 'arm'),
    ],
  },
  {
    id: 'freehspu', name: 'Free handstand push-up', level: 3, gear: 'Floor', works: 'push', warm: [wristRocks, armCircles], cool: [puppy, triceps],
    rungs: [
      again('handstand-push-up'),
      reps('chest-to-wall-push-up', 'chestpush', 'Chest-to-wall push-up', 3, 4, 'Face the wall. Lean forward as you lower, toes light.'),
      reps('free-negative', 'freeneg', 'Free negative', 3, 3, 'No wall. Lower for three seconds, then come down.'),
      reps('free-handstand-push-up', 'freehspu', 'Free handstand push-up', 3, 2, 'Balance first, then bend. Shoulders forward, elbows in.'),
    ],
  },
  {
    id: 'deephspu', name: 'Deep handstand push-up', level: 3, gear: 'Dip bars', works: 'push', warm: [wristRocks, armCircles, plankShrugs], cool: [puppy, triceps],
    rungs: [
      reps('bar-pike-push-up', 'barpike', 'Pike push-up on bars', 3, 6, 'Hands on the low bars. Lower your head between them.'),
      reps('feet-up-bar-pike', 'feetupbar', 'Feet-up on bars', 3, 5, 'The same with your feet on a chair.'),
      reps('deep-negative', 'deepneg', 'Deep negative', 3, 3, 'Feet on the wall. Lower your head below the bars, slowly.'),
      reps('deep-handstand-push-up', 'deephspu', 'Deep handstand push-up', 3, 3, 'Shoulders down to your hands, then press all the way up.'),
    ],
  },
  {
    id: 'ninety', name: '90-degree push-up', level: 3, gear: 'Floor', works: 'push', warm: [wristRocks, plankShrugs, armCircles], cool: [kneelingWrist, doorway],
    rungs: [
      again('pseudo-planche-push-up'),
      again('free-handstand-push-up'),
      hold('bent-arm-planche', 'bentpl', 'Bent-arm planche', 3, 5, 'Elbows bent and close to you, body level, nothing touching.'),
      reps('ninety-negative', 'ninetyneg', '90-degree negative', 3, 2, 'From a handstand, lower until your body is level.'),
      reps('ninety-push-up', 'ninety', '90-degree push-up', 3, 1, 'Handstand, down to level, and press back up.'),
    ],
  },
  {
    id: 'manna', name: 'Manna', level: 3, gear: 'Dip bars', works: 'core', warm: [wristRocks, seatedLifts], cool: [straddleFold, doorway],
    rungs: [
      hold('rear-support', 'rearsup', 'Rear support', 3, 20, 'Hands behind you, hips pushed high, chest open.'),
      again('v-sit'),
      hold('high-v-sit', 'highv', 'High V-sit', 3, 5, 'Legs straight up, hips well in front of your hands.'),
      hold('half-manna', 'halfmanna', 'Half manna', 3, 3, 'Legs past vertical, hips level with your shoulders.'),
      hold('manna', 'manna', 'Manna', 3, 2, 'Hips high, legs level above your head.'),
    ],
  },
];

const byId = new Map(SKILLS.map((s) => [s.id, s]));
export const skillById = (id: string | undefined): Skill | undefined => (id === undefined ? undefined : byId.get(id));
