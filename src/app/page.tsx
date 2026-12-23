import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { WORKOUTS, FILLER_CARDIO } from '@/lib/workout-data'
import {
  getSuggestedWorkout,
  getCompletedWorkoutKeys,
  calcYogaStreak,
  calcWeeklyCompletion,
  filterToThisWeek,
} from '@/lib/stats'
import { WorkoutKey, DayWorkout, Exercise } from '@/lib/types'
import { getWeekStart } from '@/lib/generate-plan'
import Header from '@/components/Header'
import StatsBar from '@/components/StatsBar'
import WorkoutView, { InitialSetLog } from '@/components/WorkoutView'
import FillerCardioView from '@/components/FillerCardioView'
import GeneratePlanButton from '@/components/GeneratePlanButton'
import WeeklyNotes from '@/components/WeeklyNotes'
import WorkoutWeekBar from '@/components/WorkoutWeekBar'
import TodayPicker from '@/components/TodayPicker'
import GuidedSessionView from '@/components/GuidedSessionView'
import Link from 'next/link'
import { DailyLog } from '@/lib/stats'
import { HOME_SESSIONS, isHomeSessionId, fitToTime } from '@/lib/home-sessions'
import { getTodaySuggestions, daysSinceYoga, Place } from '@/lib/suggestions'

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ workout?: string; do?: string; where?: string; mins?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const now = new Date()
  const logDate = now.toISOString().slice(0, 10)
  const weekStart = getWeekStart()

  const { workout: workoutParam, do: doParam, where: whereParam, mins: minsParam } = await searchParams
  const place: Place | null = whereParam === 'gym' || whereParam === 'home' ? whereParam : null
  const minutes = [15, 30, 45, 60].includes(Number(minsParam)) ? Number(minsParam) : null
  const pick = doParam === 'gym' || isHomeSessionId(doParam) ? doParam : null

  // ── Fetch last 60 days of daily logs ──────────────────────────────────────
  const sixtyDaysAgo = new Date(now)
  sixtyDaysAgo.setDate(now.getDate() - 60)

  const { data: recentLogs } = await supabase
    .from('daily_logs')
    .select('log_date, day_type, gym_completed, yoga_completed, workout_key, home_session, home_completed')
    .eq('user_id', user.id)
    .gte('log_date', sixtyDaysAgo.toISOString().slice(0, 10))

  const allLogs = (recentLogs ?? []) as DailyLog[]
  const todayLog = allLogs.find((l) => l.log_date === logDate) ?? null
  const yesterdayStr = new Date(Date.parse(logDate) - 86400000).toISOString().slice(0, 10)
  const yesterdayLog = allLogs.find((l) => l.log_date === yesterdayStr) ?? null
  const weekLogs = filterToThisWeek(allLogs)

  // ── Determine today's workout ─────────────────────────────────────────────
  const suggestedKey = getSuggestedWorkout(weekLogs)
  const completedKeys = getCompletedWorkoutKeys(weekLogs)

  // Allow overriding the suggested workout via ?workout=B (only uncompleted keys)
  const VALID_KEYS: WorkoutKey[] = ['A', 'B', 'C', 'D']
  const pickedKey = workoutParam && VALID_KEYS.includes(workoutParam as WorkoutKey) && !completedKeys.has(workoutParam as WorkoutKey)
    ? workoutParam as WorkoutKey
    : null
  // If a gym workout was already finished today, keep showing that one
  const doneTodayKey = todayLog?.gym_completed && todayLog.workout_key ? todayLog.workout_key : null
  const activeKey = doneTodayKey ?? pickedKey ?? suggestedKey

  const isFiller = activeKey === 'filler'

  // ── Load this week's AI-generated plan (if available) ────────────────────
  let hasPlan = false
  let aiWorkouts: Record<WorkoutKey, DayWorkout> | null = null

  if (!isFiller) {
    const { data: planRows } = await supabase
      .from('workout_plans')
      .select('workout_key, label, exercises')
      .eq('user_id', user.id)
      .eq('week_start', weekStart)

    if (planRows && planRows.length === 4) {
      hasPlan = true
      aiWorkouts = {} as Record<WorkoutKey, DayWorkout>
      for (const row of planRows) {
        aiWorkouts[row.workout_key as WorkoutKey] = {
          key: row.workout_key as WorkoutKey,
          label: row.label,
          type: 'gym',
          exercises: row.exercises as Exercise[],
        }
      }
    }
  }

  // Use AI plan if available, otherwise fall back to baseline
  const todayWorkout: DayWorkout = isFiller
    ? FILLER_CARDIO
    : (aiWorkouts?.[activeKey as WorkoutKey] ?? WORKOUTS[activeKey as WorkoutKey])

  // ── Fetch today's set logs ────────────────────────────────────────────────
  const { data: rawSetLogs } = await supabase
    .from('set_logs')
    .select('exercise_id, set_index, completed, actual_weight, actual_reps')
    .eq('user_id', user.id)
    .eq('log_date', logDate)

  const initialSetLogs: InitialSetLog[] = (rawSetLogs ?? []).map((r) => ({
    exercise_id: r.exercise_id,
    set_index: r.set_index,
    completed: r.completed,
    actual_weight: r.actual_weight,
    actual_reps: r.actual_reps,
  }))

  // ── Fetch today's yoga state ──────────────────────────────────────────────
  // ── Today's options ("What are we doing today?") ──────────────────────────
  const dow = now.getDay()
  const daysLeftThisWeek = dow === 0 ? 1 : 8 - dow
  const gymInProgressToday = initialSetLogs.some((l) => l.completed && !l.exercise_id.startsWith('h-'))
  const suggestions = getTodaySuggestions({
    place,
    minutes,
    nextGymKey: suggestedKey,
    nextGymLabel: suggestedKey === 'filler' ? '' : (aiWorkouts?.[suggestedKey] ?? WORKOUTS[suggestedKey]).label,
    gymMinutes: 40,
    gymDoneToday: !!doneTodayKey,
    gymInProgressToday: gymInProgressToday && !doneTodayKey,
    gymLeftThisWeek: 4 - completedKeys.size,
    daysLeftThisWeek,
    today: todayLog,
    yesterday: yesterdayLog,
    daysSinceYoga: daysSinceYoga(allLogs, logDate),
  })
  const homeSession = pick && pick !== 'gym' ? fitToTime(HOME_SESSIONS[pick], minutes) : null
  const backHref = `/?${new URLSearchParams({ ...(place ? { where: place } : {}), ...(minutes ? { mins: String(minutes) } : {}) })}`

  // ── Fetch this week's user note ───────────────────────────────────────────
  const { data: noteRow } = await supabase
    .from('user_notes')
    .select('note_text')
    .eq('user_id', user.id)
    .eq('week_start', weekStart)
    .maybeSingle()

  const currentNote = noteRow?.note_text ?? ''

  // ── Stats ─────────────────────────────────────────────────────────────────
  const yogaStreak = calcYogaStreak(allLogs)
  const weekly = calcWeeklyCompletion(weekLogs)

  // ── Workout picker options (uncompleted, excluding the active one) ──────────
  const pickerOptions = isFiller ? [] : (['A', 'B', 'C', 'D'] as WorkoutKey[])
    .filter((k) => !completedKeys.has(k) && k !== activeKey)
    .map((k) => ({ key: k, label: (aiWorkouts?.[k] ?? WORKOUTS[k]).label }))

  // ── Labels ────────────────────────────────────────────────────────────────
  const dateLabel = `${DAY_NAMES[now.getDay()]}, ${MONTH_NAMES[now.getMonth()]} ${now.getDate()}`
  const workoutBadge = isFiller
    ? 'Bonus Cardio 🏃'
    : `Workout ${activeKey} 💪`
  const badgeClass = isFiller
    ? 'bg-blue-900/50 text-blue-300 border-blue-800/60'
    : 'bg-orange-900/50 text-orange-300 border-orange-800/60'

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Header email={user.email ?? ''} />

      <main className="max-w-lg mx-auto px-4 py-5">
        {/* Date */}
        <div className="mb-5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h1 className="text-2xl font-bold text-white">{dateLabel}</h1>
            {pick === 'gym' && (
              <span className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${badgeClass}`}>
                {workoutBadge}
              </span>
            )}
          </div>
          {pick === 'gym' && (
            <p className="text-gray-400 text-sm">
              {todayWorkout.label}
              {hasPlan && <span className="ml-2 text-xs text-indigo-400 font-medium">✨ AI</span>}
            </p>
          )}
          {homeSession && (
            <p className="text-gray-400 text-sm">{homeSession.label} · about {homeSession.minutes} min</p>
          )}
        </div>

        {/* Stats */}
        <StatsBar
          yogaStreak={yogaStreak}
          weeklyCompletionPercent={weekly.percent}
          completedDays={weekly.completedDays}
          totalDays={weekly.totalDays}
        />

        {/* ── No pick yet: "What are we doing today?" ── */}
        {!pick && <TodayPicker suggestions={suggestions} place={place} minutes={minutes} />}

        {pick && (
          <Link href={backHref} className="inline-block text-sm text-gray-400 hover:text-gray-200 mb-4">
            ← Pick something else
          </Link>
        )}

        {/* ── Gym workout ── */}
        {pick === 'gym' && (
          <>
            <WorkoutWeekBar
              completedKeys={[...completedKeys]}
              suggestedKey={suggestedKey}
              activeKey={activeKey}
              activeLabel={todayWorkout.label}
              pickerOptions={pickerOptions}
            />

            {!isFiller && !hasPlan && <GeneratePlanButton />}

            {isFiller ? (
              <FillerCardioView exercises={todayWorkout.exercises} userId={user.id} logDate={logDate} />
            ) : (
              <WorkoutView
                key={activeKey}
                exercises={todayWorkout.exercises}
                workoutLabel={todayWorkout.label}
                userId={user.id}
                logDate={logDate}
                dayType="gym"
                workoutKey={activeKey as WorkoutKey}
                initialSetLogs={initialSetLogs}
                weekStart={weekStart}
              />
            )}

            {!isFiller && (
              <WeeklyNotes userId={user.id} weekStart={weekStart} initialNote={currentNote} />
            )}
          </>
        )}

        {/* ── Home strength / bike ── */}
        {homeSession && homeSession.kind === 'strength' && homeSession.exercises && (
          <WorkoutView
            key={`home-${homeSession.id}-${homeSession.minutes}`}
            exercises={homeSession.exercises}
            workoutLabel={homeSession.label}
            userId={user.id}
            logDate={logDate}
            dayType="home"
            homeSessionId={homeSession.id}
            initialSetLogs={initialSetLogs}
            weekStart={weekStart}
          />
        )}

        {/* ── Guided yoga / stretch ── */}
        {homeSession && homeSession.kind === 'guided' && (
          <GuidedSessionView
            key={homeSession.id}
            session={homeSession}
            userId={user.id}
            logDate={logDate}
            initialDone={!!todayLog?.home_completed && todayLog.home_session === homeSession.id}
          />
        )}
      </main>
    </div>
  )
}
