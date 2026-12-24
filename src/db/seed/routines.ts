import type { Routine, RoutineItem } from '../../types';

const reps = (exerciseId: string, sets: number, n: number, restSec: number, perSide = false): RoutineItem => ({
  exerciseId, sets, reps: n, restSec, perSide,
});
const hold = (exerciseId: string, sets: number, sec: number, restSec: number, perSide = false): RoutineItem => ({
  exerciseId, sets, holdSec: sec, restSec, perSide,
});

// updatedAt 0 marks "never edited". Starter ids are stable so a newer seed never adds a duplicate.
export const SEED_ROUTINES: Routine[] = [
  {
    id: 'starter-full-body-beginner',
    name: 'Full-body beginner',
    description: 'Push, pull, legs and core in about 20 minutes. A table or low bar for rows.',
    starter: true,
    updatedAt: 0,
    items: [
      reps('incline-push-up', 3, 8, 60),
      reps('bodyweight-squat', 3, 10, 60),
      reps('inverted-row', 3, 8, 60),
      reps('glute-bridge', 2, 12, 45),
      hold('plank', 2, 20, 45),
      reps('dead-bug', 2, 8, 30),
      hold('standing-forward-fold', 1, 30, 0),
    ],
  },
  {
    id: 'starter-morning-mobility',
    name: 'Morning mobility',
    description: 'About 10 minutes to loosen up hips, spine and shoulders.',
    starter: true,
    updatedAt: 0,
    items: [
      reps('cat-cow', 1, 10, 5),
      hold('standing-forward-fold', 1, 45, 5),
      hold('cross-body-shoulder', 1, 30, 5, true),
      reps('worlds-greatest-stretch', 1, 4, 5, true),
      reps('open-book', 1, 6, 5, true),
      reps('leg-swings', 1, 10, 5, true),
      hold('arm-circles', 1, 40, 5),
      hold('half-kneeling-hip-flexor', 1, 30, 5, true),
      hold('deep-squat-hold', 1, 45, 5),
      hold('childs-pose', 1, 45, 0),
    ],
  },
  {
    id: 'starter-post-workout-stretch',
    name: 'Post-workout stretch',
    description: 'Gentle holds to cool down after training.',
    starter: true,
    updatedAt: 0,
    items: [
      hold('standing-forward-fold', 1, 45, 5),
      hold('half-kneeling-hip-flexor', 1, 30, 5, true),
      hold('standing-quad-stretch', 1, 30, 5, true),
      hold('figure-four', 1, 30, 5, true),
      hold('calf-wall-stretch', 1, 30, 5, true),
      hold('doorway-chest-stretch', 1, 30, 5),
      hold('cross-body-shoulder', 1, 30, 5, true),
      hold('cobra', 1, 30, 5),
      hold('childs-pose', 1, 45, 0),
    ],
  },
  {
    id: 'starter-split-push',
    name: 'Split · Push',
    description: 'Push day of a push/pull/legs split.',
    starter: true,
    updatedAt: 0,
    items: [
      reps('push-up', 3, 10, 75),
      reps('pike-push-up', 3, 8, 75),
      reps('bench-dip', 3, 10, 60),
      reps('diamond-push-up', 2, 6, 60),
      hold('plank', 2, 30, 45),
    ],
  },
  {
    id: 'starter-split-pull',
    name: 'Split · Pull',
    description: 'Pull day. Needs a pull-up bar and a low bar or sturdy table.',
    starter: true,
    updatedAt: 0,
    items: [
      hold('dead-hang', 2, 20, 60),
      reps('scapular-pull-up', 3, 8, 60),
      reps('negative-pull-up', 3, 4, 90),
      reps('inverted-row', 3, 10, 75),
      hold('superman-hold', 2, 20, 45),
    ],
  },
  {
    id: 'starter-split-legs',
    name: 'Split · Legs',
    description: 'Leg day of the split, with core to finish.',
    starter: true,
    updatedAt: 0,
    items: [
      reps('bodyweight-squat', 3, 15, 60),
      reps('split-squat', 3, 8, 60, true),
      reps('single-leg-glute-bridge', 3, 8, 45, true),
      hold('wall-sit', 2, 40, 60),
      reps('calf-raise', 3, 15, 45),
      hold('side-plank', 2, 20, 30, true),
    ],
  },
];
