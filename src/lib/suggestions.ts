import { WorkoutKey } from './types'
import { DailyLog } from './stats'
import { HOME_SESSIONS, HomeSessionId, fitToTime } from './home-sessions'

export type Place = 'gym' | 'home'
export type PickId = 'gym' | HomeSessionId

export interface Suggestion {
  id: PickId
  label: string
  emoji: string
  minutes: number
  reason: string
  status?: 'done' | 'in progress'
  score: number
}

export interface SuggestionInput {
  place: Place | null
  minutes: number | null
  nextGymKey: WorkoutKey | 'filler'
  nextGymLabel: string
  gymMinutes: number
  gymDoneToday: boolean
  gymInProgressToday: boolean
  gymLeftThisWeek: number
  daysLeftThisWeek: number      // including today
  today: DailyLog | null
  yesterday: DailyLog | null
  daysSinceYoga: number | null  // null = never
}

const LEG_DAY: WorkoutKey = 'C'
const CORE_DAY: WorkoutKey = 'D'

/** Ranks today's options. Highest score first. */
export function getTodaySuggestions(i: SuggestionInput): Suggestion[] {
  const out: Suggestion[] = []
  const yGym = i.yesterday?.gym_completed ? i.yesterday.workout_key : null
  const yHome = i.yesterday?.home_completed ? i.yesterday.home_session : null
  const doneHome = i.today?.home_completed ? i.today.home_session : null

  // ── Scheduled gym workout ──
  {
    let score = 50
    const reasons: string[] = []
    const allDone = i.nextGymKey === 'filler'
    if (allDone) { score = 10; reasons.push('All 4 gym workouts are done this week') }
    else if (i.gymLeftThisWeek >= i.daysLeftThisWeek) {
      score += 30
      reasons.push(`${i.gymLeftThisWeek} gym workouts left and ${i.daysLeftThisWeek} days in the week`)
    } else reasons.push(`Next up in your week`)
    if (i.place === 'home') score -= 100
    if (i.minutes && i.minutes < i.gymMinutes) { score -= 30; reasons.unshift(`Takes about ${i.gymMinutes} min`) }
    if (i.gymInProgressToday) { score += 100; reasons.unshift('You started this today') }
    if (i.gymDoneToday) score -= 80
    out.push({
      id: 'gym',
      label: allDone ? 'Bonus cardio at the gym' : `Gym: ${i.nextGymLabel}`,
      emoji: '🏋️',
      minutes: i.gymMinutes,
      reason: reasons[0],
      status: i.gymDoneToday ? 'done' : i.gymInProgressToday ? 'in progress' : undefined,
      score,
    })
  }

  const homeOnly: HomeSessionId[] = ['core', 'bands', 'bike']

  for (const id of Object.keys(HOME_SESSIONS) as HomeSessionId[]) {
    const s = fitToTime(HOME_SESSIONS[id], i.minutes)
    let score = 25
    const reasons: string[] = []

    if (i.place === 'gym' && homeOnly.includes(id)) continue
    if (i.place === 'home') score += 10

    switch (id) {
      case 'core':
        score += 5
        if (yGym === CORE_DAY || yHome === 'core') { score -= 25; reasons.push('You did core yesterday') }
        if (i.minutes && i.minutes <= 20) { score += 10; reasons.push('Fits a short window') }
        reasons.push('You asked for more core work')
        break
      case 'bands':
        if (i.gymDoneToday) { score -= 40; reasons.push('You already lifted today') }
        if (yGym) { score -= 10 }
        if (i.place === 'home' && i.gymLeftThisWeek > 0) { score += 18; reasons.push('Full-body lift without the gym') }
        reasons.push('Upper, lower and core with your home gear')
        break
      case 'bike':
        if (yGym === LEG_DAY) { score -= 15; reasons.push('Legs yesterday, so keep it easy if you ride') }
        if (i.gymDoneToday) { score += 5; reasons.push('Easy cardio on top of today\'s lift') }
        reasons.push('Cardio on the Peloton')
        break
      case 'yoga':
        if (i.today?.yoga_completed) { score -= 40 }
        if (i.daysSinceYoga === null || i.daysSinceYoga >= 3) { score += 15; reasons.push('No yoga in a few days') }
        if (yGym === LEG_DAY) { score += 8; reasons.unshift('Legs yesterday, so this helps recovery') }
        else if (yGym || yHome === 'bands') { score += 8; reasons.push('Recovery after yesterday\'s lift') }
        reasons.push('Flexibility and recovery')
        break
      case 'stretch':
        score -= 10
        if (i.minutes && i.minutes <= 15) { score += 30; reasons.push('Fits 15 minutes') }
        if (i.gymDoneToday || doneHome) { score += 25; reasons.push('Good cool-down after today\'s workout') }
        reasons.push('A quick reset')
        break
    }

    if (i.minutes && s.minutes > i.minutes + 5) { score -= 20; reasons.unshift(`Takes about ${s.minutes} min`) }
    const done =
      (id === 'yoga' || id === 'stretch')
        ? doneHome === id || (id === 'yoga' && !!i.today?.yoga_completed && !doneHome)
        : doneHome === id
    if (done) score -= 60

    out.push({ id, label: s.label, emoji: s.emoji, minutes: s.minutes, reason: reasons[0], status: done ? 'done' : undefined, score })
  }

  return out.sort((a, b) => b.score - a.score)
}

/** Days since yoga was last completed (0 = today), or null if never in the logs. */
export function daysSinceYoga(logs: DailyLog[], todayStr: string): number | null {
  const dates = logs
    .filter((l) => l.yoga_completed || l.home_session === 'yoga')
    .map((l) => l.log_date)
    .sort()
  const last = dates[dates.length - 1]
  if (!last) return null
  return Math.round((Date.parse(todayStr) - Date.parse(last)) / 86400000)
}
