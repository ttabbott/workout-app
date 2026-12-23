import { Exercise } from './types'

// ─── Home sessions ────────────────────────────────────────────────────────────
// Built only from the gear in home-equipment.ts:
// 8 / 12.5 / 20 lb dumbbells, adjustable bench, loop bands, long bands,
// wall band anchors, Peloton bike, 20 lb medicine ball.

export type HomeSessionId = 'core' | 'bands' | 'bike' | 'yoga' | 'stretch'
export type SessionKind = 'strength' | 'guided'

export interface Pose {
  id: string
  name: string
  seconds: number
  cue: string
}

export interface HomeSession {
  id: HomeSessionId
  label: string
  emoji: string
  kind: SessionKind
  minutes: number            // at the standard length
  blurb: string
  exercises?: Exercise[]     // strength + bike sessions (logged like gym sets)
  poses?: Pose[]             // guided yoga / stretch sessions
}

/** Uniform sets helper */
function sets(count: number, reps: string, weight?: number, note?: string) {
  return Array.from({ length: count }, () => ({
    reps,
    ...(weight ? { weight, unit: 'lbs' as const } : { unit: 'bodyweight' as const }),
    ...(note ? { note } : {}),
  }))
}

const CORE: HomeSession = {
  id: 'core',
  label: 'Home Core',
  emoji: '🔥',
  kind: 'strength',
  minutes: 22,
  blurb: 'Medicine ball, dumbbells, bench and a band.',
  exercises: [
    { id: 'h-core-dead-bug', name: 'Dead Bug', type: 'strength', setDetails: sets(3, '10 each side'), restSeconds: 30,
      notes: 'Low back pressed into the floor. Hold an 8 lb dumbbell over your chest to make it harder.' },
    { id: 'h-core-russian-twist', name: 'Medicine Ball Russian Twist', type: 'strength', setDetails: sets(3, '12 each side', 20), restSeconds: 30,
      notes: 'Use the 12.5 lb dumbbell if 20 lb is too heavy.' },
    { id: 'h-core-woodchop', name: 'Medicine Ball Woodchop', type: 'strength', setDetails: sets(3, '10 each side', 20), restSeconds: 30,
      notes: 'High over one shoulder to low by the opposite hip. Turn through your trunk.' },
    { id: 'h-core-pallof', name: 'Band Pallof Press (wall anchor)', type: 'strength', setDetails: sets(3, '10 each side'), restSeconds: 30,
      notes: 'Long band on the wall anchor at chest height. Press straight out and resist the twist.' },
    { id: 'h-core-bench-leg-raise', name: 'Bench Lying Leg Raise', type: 'strength', setDetails: sets(3, '12'), restSeconds: 30,
      notes: 'Lie on the flat bench and hold the top behind your head.' },
    { id: 'h-core-side-bend', name: 'Dumbbell Side Bend', type: 'strength', setDetails: sets(3, '12 each side', 20), restSeconds: 30 },
    { id: 'h-core-plank', name: 'Plank', type: 'strength', setDetails: sets(3, '45s'), restSeconds: 30 },
    { id: 'h-core-banded-bridge', name: 'Glute Bridge (loop band above knees)', type: 'strength', setDetails: sets(2, '15'), restSeconds: 30 },
  ],
}

const BANDS: HomeSession = {
  id: 'bands',
  label: 'Dumbbells & Bands Full Body',
  emoji: '💪',
  kind: 'strength',
  minutes: 35,
  blurb: 'Bench, dumbbells and bands. Upper, lower and core.',
  exercises: [
    { id: 'h-fb-goblet-squat', name: 'Goblet Squat (loop band above knees)', type: 'strength', setDetails: sets(3, '12', 20), restSeconds: 60 },
    { id: 'h-fb-incline-press', name: 'Incline Dumbbell Press (bench)', type: 'strength', setDetails: sets(3, '10', 20), restSeconds: 60 },
    { id: 'h-fb-row', name: 'One-Arm Dumbbell Row (bench)', type: 'strength', setDetails: sets(3, '10 each side', 20), restSeconds: 60 },
    { id: 'h-fb-seated-press', name: 'Seated Dumbbell Shoulder Press (bench upright)', type: 'strength', setDetails: sets(3, '10', 12.5), restSeconds: 60 },
    { id: 'h-fb-rdl', name: 'Dumbbell Romanian Deadlift', type: 'strength', setDetails: sets(3, '12', 20), restSeconds: 60 },
    { id: 'h-fb-band-pulldown', name: 'Band Lat Pulldown (wall anchor high)', type: 'strength', setDetails: sets(3, '15'), restSeconds: 45 },
    { id: 'h-fb-lateral-walk', name: 'Lateral Band Walk (loop band at ankles)', type: 'strength', setDetails: sets(2, '12 steps each way'), restSeconds: 30 },
    { id: 'h-fb-mb-squat-press', name: 'Medicine Ball Squat to Overhead Press', type: 'strength', setDetails: sets(2, '12', 20), restSeconds: 45 },
    { id: 'h-fb-curl', name: 'Dumbbell Curl', type: 'strength', setDetails: sets(2, '12', 12.5), restSeconds: 45 },
    { id: 'h-fb-band-pushdown', name: 'Band Triceps Pushdown (wall anchor high)', type: 'strength', setDetails: sets(2, '15'), restSeconds: 45 },
  ],
}

const BIKE: HomeSession = {
  id: 'bike',
  label: 'Peloton Ride',
  emoji: '🚴',
  kind: 'strength',
  minutes: 30,
  blurb: 'Cardio on the bike. Pick an easy ride or intervals.',
  exercises: [
    { id: 'h-bike-ride', name: 'Peloton Ride', type: 'cardio', duration: 30,
      intensity: 'Zone 2 (can still talk) or a 20–30 min interval class' },
    { id: 'h-bike-stretch', name: 'Post-Ride Stretch', type: 'cardio', duration: 5,
      intensity: 'Quads, hamstrings, hips and calves' },
  ],
}

const YOGA: HomeSession = {
  id: 'yoga',
  label: 'Yoga Flow',
  emoji: '🧘',
  kind: 'guided',
  minutes: 25,
  blurb: 'Guided poses with a timer for each one.',
  poses: [
    { id: 'y-child', name: "Child's Pose", seconds: 60, cue: 'Knees wide, arms long, breathe into your back.' },
    { id: 'y-catcow', name: 'Cat-Cow', seconds: 60, cue: 'Move slowly with your breath.' },
    { id: 'y-downdog', name: 'Downward Dog', seconds: 45, cue: 'Bend your knees as much as you need.' },
    { id: 'y-lunge-r', name: 'Low Lunge, right leg forward', seconds: 45, cue: 'Sink the hips, lift the chest.' },
    { id: 'y-lunge-l', name: 'Low Lunge, left leg forward', seconds: 45, cue: 'Sink the hips, lift the chest.' },
    { id: 'y-warrior-r', name: 'Warrior II, right side', seconds: 45, cue: 'Front knee over ankle, arms long.' },
    { id: 'y-warrior-l', name: 'Warrior II, left side', seconds: 45, cue: 'Front knee over ankle, arms long.' },
    { id: 'y-triangle-r', name: 'Triangle, right side', seconds: 30, cue: 'Reach long before you reach down.' },
    { id: 'y-triangle-l', name: 'Triangle, left side', seconds: 30, cue: 'Reach long before you reach down.' },
    { id: 'y-pigeon-r', name: 'Pigeon, right leg forward', seconds: 60, cue: 'Use a pillow under the hip if needed.' },
    { id: 'y-pigeon-l', name: 'Pigeon, left leg forward', seconds: 60, cue: 'Use a pillow under the hip if needed.' },
    { id: 'y-fold', name: 'Seated Forward Fold', seconds: 60, cue: 'Long spine first, then fold.' },
    { id: 'y-twist-r', name: 'Lying Twist, right', seconds: 45, cue: 'Shoulders stay down.' },
    { id: 'y-twist-l', name: 'Lying Twist, left', seconds: 45, cue: 'Shoulders stay down.' },
    { id: 'y-happybaby', name: 'Happy Baby', seconds: 45, cue: 'Rock gently side to side.' },
    { id: 'y-rest', name: 'Final Rest', seconds: 180, cue: 'Lie still and breathe.' },
  ],
}

const STRETCH: HomeSession = {
  id: 'stretch',
  label: 'Stretch & Mobility',
  emoji: '🤸',
  kind: 'guided',
  minutes: 12,
  blurb: 'A quick reset. Good after a ride or on a busy day.',
  poses: [
    { id: 's-neck', name: 'Neck Rolls', seconds: 30, cue: 'Slow circles both ways.' },
    { id: 's-dislocates', name: 'Band Shoulder Pass-Throughs (long band)', seconds: 45, cue: 'Wide grip, arms straight, over and back.' },
    { id: 's-chest', name: 'Band Chest Stretch (wall anchor)', seconds: 45, cue: 'Hold the band behind you and turn away gently.' },
    { id: 's-hamstring-r', name: 'Band Hamstring Stretch, right', seconds: 45, cue: 'Lie down, band around the foot, leg straight up.' },
    { id: 's-hamstring-l', name: 'Band Hamstring Stretch, left', seconds: 45, cue: 'Lie down, band around the foot, leg straight up.' },
    { id: 's-hipflexor-r', name: 'Hip Flexor Lunge, right', seconds: 45, cue: 'Squeeze the back glute.' },
    { id: 's-hipflexor-l', name: 'Hip Flexor Lunge, left', seconds: 45, cue: 'Squeeze the back glute.' },
    { id: 's-fig4-r', name: 'Figure-4 Stretch, right', seconds: 45, cue: 'Ankle over knee, pull the leg in.' },
    { id: 's-fig4-l', name: 'Figure-4 Stretch, left', seconds: 45, cue: 'Ankle over knee, pull the leg in.' },
    { id: 's-quad', name: 'Standing Quad Stretch (each side)', seconds: 60, cue: '30 seconds per leg, hold the bench for balance.' },
    { id: 's-child', name: "Child's Pose", seconds: 60, cue: 'Breathe and let go.' },
  ],
}

export const HOME_SESSIONS: Record<HomeSessionId, HomeSession> = {
  core: CORE,
  bands: BANDS,
  bike: BIKE,
  yoga: YOGA,
  stretch: STRETCH,
}

export const HOME_SESSION_IDS = Object.keys(HOME_SESSIONS) as HomeSessionId[]

export function isHomeSessionId(v: string | undefined): v is HomeSessionId {
  return !!v && (HOME_SESSION_IDS as string[]).includes(v)
}

/**
 * Fit a strength session to the time available by trimming sets.
 * 15 min → 2 sets each and fewer exercises; 45+ min → one extra set on the first 3.
 */
export function fitToTime(session: HomeSession, minutes: number | null): HomeSession {
  if (!minutes || !session.exercises) return session
  if (session.id === 'bike') {
    const ride = Math.max(10, minutes - 5)
    return {
      ...session,
      minutes: ride + 5,
      exercises: session.exercises.map((e) => (e.id === 'h-bike-ride' ? { ...e, duration: ride } : e)),
    }
  }
  if (minutes <= 15) {
    const keep = session.exercises.slice(0, 4).map((e) => ({ ...e, setDetails: e.setDetails?.slice(0, 2) }))
    return { ...session, minutes: 15, exercises: keep }
  }
  if (minutes >= 45 && session.minutes < 45) {
    const more = session.exercises.map((e, i) =>
      i < 3 && e.setDetails ? { ...e, setDetails: [...e.setDetails, e.setDetails[e.setDetails.length - 1]] } : e
    )
    return { ...session, minutes: session.minutes + 8, exercises: more }
  }
  return session
}
