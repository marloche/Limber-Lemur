import type { Kind } from '../types';

/* Every skill as a ladder, easiest rung first. All cues are original text. */

export type Gear = 'Bar' | 'Floor' | 'Dip bars';
export const GEAR: Gear[] = ['Bar', 'Floor', 'Dip bars'];

/** What a skill mostly works. "Pick for me" rests whatever worked yesterday. */
export type Group = 'pull' | 'push' | 'legs' | 'core';

/** A timed warm-up or stretch. */
export interface Move {
  name: string;
  sec: number;
  cue: string;
}

export interface Rung {
  id: string;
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
  gear: Gear;
  works: Group;
  warm: Move[];
  cool: Move[];
  rungs: Rung[];
}

const reps = (id: string, name: string, sets: number, goal: number, cue: string, each?: Rung['each']): Rung => ({ id, name, kind: 'reps', sets, goal, cue, each });
const hold = (id: string, name: string, sets: number, goal: number, cue: string, each?: Rung['each']): Rung => ({ id, name, kind: 'hold', sets, goal, cue, each });

const armCircles: Move = { name: 'Arm circles', sec: 30, cue: 'Big slow circles. Go forward first, then change direction halfway.' };
const looseHang: Move = { name: 'Loose dead hang', sec: 20, cue: 'Hang from the bar and let your shoulders go soft.' };
const wristCircles: Move = { name: 'Wrist circles', sec: 30, cue: 'Lace your fingers together and roll your wrists both ways.' };
const wristRocks: Move = { name: 'Wrist rocks', sec: 40, cue: 'On hands and knees, lean gently forward, back and side to side.' };
const easyScaps: Move = { name: 'Easy scapular pulls', sec: 30, cue: 'Hang with straight arms and gently shrug your shoulders down and up.' };
const hollow: Move = { name: 'Hollow hold', sec: 20, cue: 'On your back, press your lower back down and lift arms and legs a little.' };
const plankShrugs: Move = { name: 'Shoulder shrugs in a plank', sec: 30, cue: 'Arms straight. Sink between your shoulders, then push the floor away.' };
const legSwings: Move = { name: 'Leg swings', sec: 30, cue: 'Hold on to something and swing one leg loosely. Switch legs halfway.' };
const ankleRocks: Move = { name: 'Ankle rocks', sec: 40, cue: 'Half kneeling, push your front knee past your toes. Switch halfway.' };
const deepSquat: Move = { name: 'Deep squat hold', sec: 30, cue: 'Sit low with your heels down and use your elbows to open your knees.' };
const seatedLifts: Move = { name: 'Seated leg lifts', sec: 30, cue: 'Sit with straight legs, hands beside your knees. Lift both heels.' };

const latBar: Move = { name: 'Lat stretch on the bar', sec: 30, cue: 'Hold the bar, sit your hips back and let your sides grow long.' };
const forearms: Move = { name: 'Forearm stretch', sec: 30, cue: 'Arm straight, pull your fingers back toward you. Switch halfway.' };
const doorway: Move = { name: 'Chest stretch at a doorway', sec: 30, cue: 'Forearms on the frame, then lean through until your chest opens.' };
const fold: Move = { name: 'Standing forward fold', sec: 30, cue: 'Soft knees. Hang your head and arms and breathe out slowly.' };
const cobra: Move = { name: 'Cobra stretch', sec: 30, cue: 'Lie on your front, press your chest up and keep your hips heavy.' };
const kneelingWrist: Move = { name: 'Kneeling wrist stretch', sec: 30, cue: 'Hands flat, fingers toward your knees. Sit back until you feel it.' };
const puppy: Move = { name: 'Puppy pose', sec: 30, cue: 'From your knees, slide your hands forward and let your chest sink.' };
const triceps: Move = { name: 'Triceps stretch', sec: 30, cue: 'Elbow up beside your ear, hand down your back. Switch halfway.' };
const calf: Move = { name: 'Calf stretch', sec: 30, cue: 'Lean on a wall, back leg straight, heel down. Switch halfway.' };
const figureFour: Move = { name: 'Figure-four stretch', sec: 30, cue: 'On your back, ankle over the other knee, pull in. Switch halfway.' };

const pullUp = reps('pull-up', 'Pull-up', 3, 8, 'Start from a dead hang and pull until your chin clears the bar.');

export const SKILLS: Skill[] = [
  {
    id: 'pullup', name: 'Pull-up', gear: 'Bar', works: 'pull', warm: [armCircles, looseHang], cool: [latBar, forearms],
    rungs: [
      hold('dead-hang', 'Dead hang', 3, 30, 'Hang with straight arms and hands just outside your shoulders.'),
      reps('scapular-pull-up', 'Scapular pull-up', 3, 8, 'Keep your arms straight. Pull your shoulders down, then let them rise.'),
      reps('negative-pull-up', 'Negative pull-up', 3, 5, 'Step up to the top, then take five seconds to lower.'),
      pullUp,
    ],
  },
  {
    id: 'muscleup', name: 'Muscle-up', gear: 'Bar', works: 'pull', warm: [armCircles, wristCircles, easyScaps], cool: [latBar, doorway],
    rungs: [
      pullUp,
      reps('chest-to-bar-pull-up', 'Chest-to-bar pull-up', 3, 5, 'Pull fast and lean back a little, until your chest touches the bar.'),
      reps('straight-bar-dip', 'Straight-bar dip', 3, 8, 'On top of the bar, lower until it meets your lower chest, then press up.'),
      reps('negative-muscle-up', 'Negative muscle-up', 3, 3, 'Start above the bar. Roll slowly down through the turn into a hang.'),
      reps('muscle-up', 'Muscle-up', 3, 1, 'Pull high, bring your chest over the bar, then press out.'),
    ],
  },
  {
    id: 'frontlever', name: 'Front lever', gear: 'Bar', works: 'pull', warm: [easyScaps, hollow], cool: [latBar, forearms],
    rungs: [
      hold('tuck-lever', 'Tuck lever', 3, 15, 'Knees to your chest, back flat, arms straight.'),
      hold('advanced-tuck-lever', 'Advanced tuck', 3, 12, 'Open your hips until your thighs point straight up.'),
      hold('one-leg-lever', 'One-leg lever', 3, 8, 'Stretch one leg out and keep the other tucked.', 'leg'),
      hold('straddle-lever', 'Straddle lever', 3, 8, 'Both legs straight and spread wide. Keep your hips level.'),
      hold('front-lever', 'Front lever', 3, 5, 'Legs together, your body one flat line under the bar.'),
    ],
  },
  {
    id: 'toes', name: 'Toes to bar', gear: 'Bar', works: 'core', warm: [looseHang, legSwings], cool: [fold, cobra],
    rungs: [
      reps('hanging-knee-raise', 'Hanging knee raise', 3, 10, 'Bring your knees above your hips without swinging.'),
      reps('hanging-leg-raise', 'Hanging leg raise', 3, 8, 'Legs straight, up to hip height. Lower slowly.'),
      reps('knees-to-elbows', 'Knees to elbows', 3, 6, 'Curl your hips up until your knees touch your elbows.'),
      reps('toes-to-bar', 'Toes to bar', 3, 5, 'Straight legs, all the way up to the bar.'),
    ],
  },
  {
    id: 'handstand', name: 'Handstand', gear: 'Floor', works: 'push', warm: [wristRocks, plankShrugs, hollow], cool: [kneelingWrist, puppy],
    rungs: [
      hold('pike-hold', 'Pike hold', 3, 30, 'Hands and feet down, hips high, shoulders over your wrists.'),
      reps('wall-walk', 'Wall walk', 3, 3, 'Walk your feet up the wall and your hands in, then back out.'),
      hold('chest-to-wall-hold', 'Chest-to-wall hold', 3, 30, 'Face the wall. Push the floor away, ribs in, toes light on the wall.'),
      reps('toe-pulls', 'Toe pulls', 3, 5, 'Leave the wall one foot at a time and balance with your fingers.'),
      hold('free-handstand', 'Free handstand', 5, 10, 'Kick up gently. Press your fingertips down when you tip forward.'),
    ],
  },
  {
    id: 'hspu', name: 'Handstand push-up', gear: 'Floor', works: 'push', warm: [wristRocks, armCircles], cool: [puppy, triceps],
    rungs: [
      reps('pike-push-up', 'Pike push-up', 3, 8, 'Hips high. Lower the top of your head in front of your hands.'),
      reps('feet-up-pike-push-up', 'Feet-up pike push-up', 3, 8, 'The same with your feet on a chair or a step.'),
      reps('wall-negative', 'Wall negative', 3, 4, 'From a wall handstand, take five seconds to lower your head.'),
      reps('handstand-push-up', 'Handstand push-up', 3, 3, 'Feet on the wall. Head to the floor, then press back up.'),
    ],
  },
  {
    id: 'onearm', name: 'One-arm push-up', gear: 'Floor', works: 'push', warm: [wristRocks, armCircles], cool: [doorway, kneelingWrist],
    rungs: [
      reps('incline-push-up', 'Incline push-up', 3, 12, 'Hands on something sturdy. Keep one straight line, head to heels.'),
      reps('push-up', 'Push-up', 3, 12, 'Lower as one piece until your chest is just off the floor.'),
      reps('diamond-push-up', 'Diamond push-up', 3, 10, 'Thumbs and index fingers touching, elbows close to your ribs.'),
      reps('archer-push-up', 'Archer push-up', 3, 6, 'Shift over one arm while the other slides out straight.', 'arm'),
      reps('one-arm-incline', 'One-arm incline', 3, 5, 'One hand on a bench or step, feet wide.', 'arm'),
      reps('one-arm-push-up', 'One-arm push-up', 3, 3, 'Feet wide, free hand behind you. Resist the twist.', 'arm'),
    ],
  },
  {
    id: 'pistol', name: 'Pistol squat', gear: 'Floor', works: 'legs', warm: [ankleRocks, deepSquat], cool: [calf, figureFour],
    rungs: [
      reps('bodyweight-squat', 'Squat', 3, 15, 'Sit all the way down with your heels on the floor.'),
      reps('split-squat', 'Split squat', 3, 10, 'Long stance. Drop the back knee straight down.', 'leg'),
      reps('assisted-pistol', 'Assisted pistol', 3, 6, 'Hold a doorframe and sit down on one leg.', 'leg'),
      reps('negative-pistol', 'Negative pistol', 3, 4, 'Take five seconds to lower, then stand up on both feet.', 'leg'),
      reps('pistol-squat', 'Pistol squat', 3, 3, 'One leg, all the way down and up, the other one straight ahead.', 'leg'),
    ],
  },
  {
    id: 'dip', name: 'Dip', gear: 'Dip bars', works: 'push', warm: [armCircles, plankShrugs], cool: [doorway, triceps],
    rungs: [
      hold('support-hold', 'Support hold', 3, 20, 'Arms locked, shoulders down, knees bent so your feet stay up.'),
      reps('feet-assisted-dip', 'Feet-assisted dip', 3, 8, 'Leave your feet on the floor and help as little as you can.'),
      reps('negative-dip', 'Negative dip', 3, 5, 'Jump up, then take five seconds to lower.'),
      reps('dip', 'Dip', 3, 8, 'Knees bent. Lower until your shoulders reach your elbows.'),
    ],
  },
  {
    id: 'lsit', name: 'L-sit', gear: 'Dip bars', works: 'core', warm: [wristRocks, seatedLifts], cool: [fold, kneelingWrist],
    rungs: [
      hold('feet-assisted-hold', 'Feet-assisted hold', 3, 20, 'Arms locked, hips off the floor, heels resting lightly.'),
      hold('tuck-hold', 'Tuck hold', 3, 15, 'Push down hard and lift your knees to your chest.'),
      hold('one-leg-l-sit', 'One-leg L-sit', 3, 10, 'Stretch one leg out, keep the other tucked.', 'leg'),
      hold('l-sit', 'L-sit', 3, 10, 'Both legs straight out at hip height, toes pointed.'),
    ],
  },
  {
    id: 'planche', name: 'Planche', gear: 'Dip bars', works: 'push', warm: [wristRocks, plankShrugs], cool: [kneelingWrist, doorway],
    rungs: [
      hold('planche-lean', 'Planche lean', 3, 15, 'In a push-up position, lean your shoulders past your hands.'),
      hold('frog-stand', 'Frog stand', 3, 15, 'Knees resting on your elbows, feet off the floor.'),
      hold('tuck-planche', 'Tuck planche', 3, 10, 'Arms straight, knees to your chest, hips as high as your shoulders.'),
      hold('advanced-tuck-planche', 'Advanced tuck', 3, 8, 'Flatten your back and open your hips.'),
      hold('straddle-planche', 'Straddle planche', 3, 5, 'Legs straight and wide, body level.'),
      hold('planche', 'Planche', 3, 3, 'Legs together, arms locked, body level with the floor.'),
    ],
  },
];

const byId = new Map(SKILLS.map((s) => [s.id, s]));
export const skillById = (id: string | undefined): Skill | undefined => (id === undefined ? undefined : byId.get(id));

/** Every rung by id. A movement on two ladders is the same rung. */
export const RUNGS: Map<string, Rung> = new Map(SKILLS.flatMap((s) => s.rungs).map((r) => [r.id, r]));
