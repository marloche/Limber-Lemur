import type { Exercise } from '../../types';

type Seed = Omit<Exercise, 'origin'>;

// Cues are original wording. Progressions run easier → harder through `nextId`.
const SEEDS: Seed[] = [
  // Push
  { id: 'wall-push-up', name: 'Wall push-up', category: 'push', targets: ['chest', 'shoulders', 'triceps'], kind: 'reps', defaultReps: 12, unilateral: false, nextId: 'incline-push-up',
    cue: 'Hands on the wall at shoulder height. Keep heels to head in one line and bring your chest to the wall.' },
  { id: 'incline-push-up', name: 'Incline push-up', category: 'push', targets: ['chest', 'shoulders', 'triceps'], kind: 'reps', defaultReps: 10, unilateral: false, nextId: 'push-up',
    cue: 'Hands on a bench or counter. Squeeze your glutes so the hips don\'t sag, and lower until your chest nearly touches.' },
  { id: 'push-up', name: 'Push-up', category: 'push', targets: ['chest', 'shoulders', 'triceps', 'abs'], kind: 'reps', defaultReps: 10, unilateral: false, nextId: 'diamond-push-up',
    cue: 'Hands a bit wider than shoulders, elbows angled back about 45°. Lower as one solid plank, then press the floor away.' },
  { id: 'diamond-push-up', name: 'Diamond push-up', category: 'push', targets: ['triceps', 'chest'], kind: 'reps', defaultReps: 8, unilateral: false,
    cue: 'Thumbs and index fingers touch under your chest. Elbows brush your ribs on the way down.' },
  { id: 'pike-push-up', name: 'Pike push-up', category: 'push', targets: ['shoulders', 'triceps'], kind: 'reps', defaultReps: 8, unilateral: false,
    cue: 'Hips high in an upside-down V. Lower the top of your head toward a spot just in front of your hands.' },
  { id: 'bench-dip', name: 'Bench dip', category: 'push', targets: ['triceps', 'shoulders'], kind: 'reps', defaultReps: 10, unilateral: false,
    cue: 'Hands on a sturdy edge behind you, shoulders down away from your ears. Bend the elbows straight back, not out.' },

  // Pull
  { id: 'dead-hang', name: 'Dead hang', category: 'pull', targets: ['forearms', 'back', 'shoulders'], kind: 'hold', defaultSec: 20, unilateral: false, nextId: 'scapular-pull-up',
    cue: 'Bar needed. Full grip, arms straight, body still. Breathe slowly and let the shoulders open.' },
  { id: 'scapular-pull-up', name: 'Scapular pull-up', category: 'pull', targets: ['back', 'shoulders'], kind: 'reps', defaultReps: 8, unilateral: false, nextId: 'negative-pull-up',
    cue: 'From a straight-arm hang, pull your shoulder blades down and together to rise an inch. Arms stay straight.' },
  { id: 'negative-pull-up', name: 'Negative pull-up', category: 'pull', targets: ['back', 'biceps'], kind: 'reps', defaultReps: 5, unilateral: false, nextId: 'pull-up',
    cue: 'Jump or step to chin over the bar, then lower for 3 to 5 seconds until your arms are straight.' },
  { id: 'pull-up', name: 'Pull-up', category: 'pull', targets: ['back', 'biceps', 'forearms'], kind: 'reps', defaultReps: 5, unilateral: false,
    cue: 'Palms away. Start each rep by pulling the shoulders down, then drive the elbows toward your hips.' },
  { id: 'inverted-row', name: 'Inverted row', category: 'pull', targets: ['back', 'biceps'], kind: 'reps', defaultReps: 8, unilateral: false,
    cue: 'Under a sturdy table or low bar, body straight. Pull your chest up to it and pause for a beat.' },

  // Legs
  { id: 'bodyweight-squat', name: 'Bodyweight squat', category: 'legs', targets: ['quads', 'glutes'], kind: 'reps', defaultReps: 12, unilateral: false, nextId: 'split-squat',
    cue: 'Feet about shoulder width. Sit back and down with your chest up and knees tracking over your toes.' },
  { id: 'split-squat', name: 'Split squat', category: 'legs', targets: ['quads', 'glutes'], kind: 'reps', defaultReps: 8, unilateral: true, nextId: 'bulgarian-split-squat',
    cue: 'Long stance, back heel up. Drop the back knee straight down toward the floor; the front heel stays planted.' },
  { id: 'bulgarian-split-squat', name: 'Bulgarian split squat', category: 'legs', targets: ['quads', 'glutes'], kind: 'reps', defaultReps: 8, unilateral: true,
    cue: 'Back foot laces-down on a bench. Lower under control until the front thigh is about level with the floor.' },
  { id: 'reverse-lunge', name: 'Reverse lunge', category: 'legs', targets: ['quads', 'glutes', 'hamstrings'], kind: 'reps', defaultReps: 8, unilateral: true,
    cue: 'Step back and lower both knees to about 90°. Push through the front heel to stand tall again.' },
  { id: 'glute-bridge', name: 'Glute bridge', category: 'legs', targets: ['glutes', 'hamstrings'], kind: 'reps', defaultReps: 12, unilateral: false, nextId: 'single-leg-glute-bridge',
    cue: 'On your back, knees bent, feet flat. Press through the heels and lift until shoulders, hips and knees line up.' },
  { id: 'single-leg-glute-bridge', name: 'Single-leg glute bridge', category: 'legs', targets: ['glutes', 'hamstrings'], kind: 'reps', defaultReps: 8, unilateral: true,
    cue: 'One foot down, the other leg up. Keep the hips level as you lift; don\'t let one side drop.' },
  { id: 'wall-sit', name: 'Wall sit', category: 'legs', targets: ['quads'], kind: 'hold', defaultSec: 30, unilateral: false,
    cue: 'Back flat on the wall, thighs about level, knees over ankles. Keep breathing.' },
  { id: 'calf-raise', name: 'Calf raise', category: 'legs', targets: ['calves'], kind: 'reps', defaultReps: 15, unilateral: false,
    cue: 'Rise as high as you can onto the balls of your feet, pause at the top, then lower slowly.' },

  // Core
  { id: 'plank', name: 'Plank', category: 'core', targets: ['abs', 'shoulders'], kind: 'hold', defaultSec: 30, unilateral: false,
    cue: 'On your forearms, elbows under shoulders. Tuck the tailbone a little and squeeze the glutes so the lower back stays neutral.' },
  { id: 'side-plank', name: 'Side plank', category: 'core', targets: ['obliques', 'shoulders'], kind: 'hold', defaultSec: 20, unilateral: true,
    cue: 'Elbow under shoulder, feet stacked or staggered. Lift the hips until your body makes one straight line.' },
  { id: 'hollow-hold', name: 'Hollow hold', category: 'core', targets: ['abs'], kind: 'hold', defaultSec: 20, unilateral: false,
    cue: 'Lower back pressed into the floor. Arms and legs reach long and low; bend the knees to make it easier.' },
  { id: 'dead-bug', name: 'Dead bug', category: 'core', targets: ['abs'], kind: 'reps', defaultReps: 10, unilateral: false,
    cue: 'On your back, arms up, knees over hips. Slowly reach the opposite arm and leg away without the lower back lifting.' },
  { id: 'bird-dog', name: 'Bird dog', category: 'core', targets: ['lower-back', 'abs', 'glutes'], kind: 'reps', defaultReps: 8, unilateral: true,
    cue: 'On hands and knees. Reach one arm forward and the opposite leg back, hold a breath, and keep the hips square.' },
  { id: 'superman-hold', name: 'Superman hold', category: 'core', targets: ['lower-back', 'glutes'], kind: 'hold', defaultSec: 20, unilateral: false,
    cue: 'Face down. Lift arms, chest and legs a few inches; look at the floor to keep the neck long.' },

  // Mobility (moving)
  { id: 'cat-cow', name: 'Cat-cow', category: 'mobility', targets: ['spine'], kind: 'reps', defaultReps: 10, unilateral: false,
    cue: 'On hands and knees. Round up one vertebra at a time, then let the belly drop and lift the chest. Move with your breath.' },
  { id: 'worlds-greatest-stretch', name: 'World\'s greatest stretch', category: 'mobility', targets: ['hips', 'spine', 'hamstrings'], kind: 'reps', defaultReps: 5, unilateral: true,
    cue: 'Long lunge, hand inside the front foot. Rotate and reach the other arm to the ceiling, then back down.' },
  { id: 'open-book', name: 'Open book', category: 'mobility', targets: ['spine', 'chest'], kind: 'reps', defaultReps: 8, unilateral: true,
    cue: 'On your side, knees bent and stacked. Sweep the top arm open across your body; follow it with your eyes.' },
  { id: 'leg-swings', name: 'Leg swings', category: 'mobility', targets: ['hips', 'hamstrings'], kind: 'reps', defaultReps: 10, unilateral: true,
    cue: 'Hold a wall for balance. Swing one leg forward and back, letting the range grow a little each time.' },
  { id: 'arm-circles', name: 'Arm circles', category: 'mobility', targets: ['shoulders'], kind: 'hold', defaultSec: 30, unilateral: false,
    cue: 'Arms out to the sides. Start with small circles and grow them; switch direction halfway.' },
  { id: 'deep-squat-hold', name: 'Deep squat hold', category: 'mobility', targets: ['hips', 'ankles'], kind: 'hold', defaultSec: 30, unilateral: false,
    cue: 'Sink as low as you comfortably can with heels down. Hold something for balance and gently push the knees out.' },

  // Stretch (static holds)
  { id: 'standing-forward-fold', name: 'Standing forward fold', category: 'stretch', targets: ['hamstrings', 'lower-back'], kind: 'hold', defaultSec: 30, unilateral: false,
    cue: 'Hinge at the hips with soft knees and let your head hang heavy. No bouncing.' },
  { id: 'half-kneeling-hip-flexor', name: 'Half-kneeling hip flexor', category: 'stretch', targets: ['hips', 'quads'], kind: 'hold', defaultSec: 30, unilateral: true,
    cue: 'One knee down. Tuck the tailbone and squeeze that side\'s glute, then shift forward until the front of the hip opens.' },
  { id: 'standing-quad-stretch', name: 'Standing quad stretch', category: 'stretch', targets: ['quads'], kind: 'hold', defaultSec: 30, unilateral: true,
    cue: 'Hold one ankle behind you, knees side by side, and press the hip slightly forward. Hold a wall for balance.' },
  { id: 'figure-four', name: 'Figure-four stretch', category: 'stretch', targets: ['glutes', 'hips'], kind: 'hold', defaultSec: 30, unilateral: true,
    cue: 'On your back, cross one ankle over the other knee. Pull the bottom thigh toward you until the outer hip stretches.' },
  { id: 'childs-pose', name: 'Child\'s pose', category: 'stretch', targets: ['lower-back', 'shoulders', 'hips'], kind: 'hold', defaultSec: 45, unilateral: false,
    cue: 'Knees wide, sit back toward your heels, arms long in front. Breathe into your back.' },
  { id: 'doorway-chest-stretch', name: 'Doorway chest stretch', category: 'stretch', targets: ['chest', 'shoulders'], kind: 'hold', defaultSec: 30, unilateral: false,
    cue: 'Forearms on the door frame at shoulder height. Step through slowly until the chest opens; don\'t arch your back.' },
  { id: 'cross-body-shoulder', name: 'Cross-body shoulder stretch', category: 'stretch', targets: ['shoulders'], kind: 'hold', defaultSec: 30, unilateral: true,
    cue: 'Bring one straight arm across your chest and hug it in with the other. Keep that shoulder down.' },
  { id: 'calf-wall-stretch', name: 'Calf wall stretch', category: 'stretch', targets: ['calves', 'ankles'], kind: 'hold', defaultSec: 30, unilateral: true,
    cue: 'Hands on the wall, one leg back with the heel down and toes forward. Lean in until the calf stretches.' },
  { id: 'cobra', name: 'Cobra', category: 'stretch', targets: ['abs', 'spine'], kind: 'hold', defaultSec: 30, unilateral: false,
    cue: 'Face down, hands under shoulders. Press up only as far as feels easy, hips staying on the floor.' },
];

export const SEED_EXERCISES: Exercise[] = SEEDS.map((e) => ({ ...e, origin: 'seed' }));
