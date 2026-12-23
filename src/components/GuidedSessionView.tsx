'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { HomeSession } from '@/lib/home-sessions'

interface Props {
  session: HomeSession
  userId: string
  logDate: string
  initialDone: boolean
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function GuidedSessionView({ session, userId, logDate, initialDone }: Props) {
  const poses = session.poses ?? []
  const router = useRouter()
  const [current, setCurrent] = useState<number | null>(null)
  const [left, setLeft] = useState(0)
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(initialDone)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Countdown; moves to the next pose automatically
  useEffect(() => {
    if (!running || current === null) return
    if (left <= 0) {
      if (current + 1 < poses.length) {
        setCurrent(current + 1)
        setLeft(poses[current + 1].seconds)
      } else {
        setRunning(false)
      }
      return
    }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [running, left, current, poses])

  function startAt(i: number) {
    setCurrent(i)
    setLeft(poses[i].seconds)
    setRunning(true)
  }

  async function markDone() {
    setSaving(true)
    setError(null)
    const supabase = createClient()
    const next = !done
    const { error } = await supabase.from('daily_logs').upsert(
      {
        user_id: userId,
        log_date: logDate,
        day_type: 'home',
        home_session: next ? session.id : null,
        home_completed: next,
        yoga_completed: next, // keeps the yoga / mobility streak going
      },
      { onConflict: 'user_id,log_date' }
    )
    setSaving(false)
    if (error) { setError('Couldn\'t save. Try again.'); return }
    setDone(next)
    setRunning(false)
    router.refresh()
  }

  const totalMin = Math.round(poses.reduce((a, p) => a + p.seconds, 0) / 60)

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
      <div className="p-5">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-3xl">{session.emoji}</span>
          <div>
            <h2 className="text-white font-semibold text-lg">{session.label}</h2>
            <p className="text-gray-400 text-sm">{poses.length} poses · about {totalMin} min</p>
          </div>
        </div>

        {current !== null && (
          <div className="mb-4 rounded-xl bg-indigo-950/50 border border-indigo-700/60 p-4 text-center">
            <p className="text-xs uppercase tracking-widest text-indigo-300 mb-1">
              {current + 1} of {poses.length}
            </p>
            <p className="text-white font-semibold text-lg">{poses[current].name}</p>
            <p className="text-4xl font-bold text-white my-2 tabular-nums">{fmt(left)}</p>
            <p className="text-sm text-gray-300">{poses[current].cue}</p>
            <div className="flex justify-center gap-2 mt-3">
              <button
                onClick={() => setRunning((r) => !r)}
                className="px-4 py-2 rounded-lg bg-gray-800 text-gray-200 text-sm font-medium"
              >
                {running ? 'Pause' : 'Resume'}
              </button>
              {current + 1 < poses.length && (
                <button
                  onClick={() => startAt(current + 1)}
                  className="px-4 py-2 rounded-lg bg-gray-800 text-gray-200 text-sm font-medium"
                >
                  Next →
                </button>
              )}
            </div>
          </div>
        )}

        {current === null && !done && (
          <button
            onClick={() => startAt(0)}
            className="w-full py-3 mb-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
          >
            ▶ Start guided session
          </button>
        )}

        <ol className="flex flex-col gap-1.5 mb-5">
          {poses.map((p, i) => (
            <li key={p.id}>
              <button
                onClick={() => startAt(i)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left text-sm transition-colors ${
                  current === i ? 'bg-indigo-900/40 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <span>{p.name}</span>
                <span className="text-xs text-gray-500 tabular-nums">{fmt(p.seconds)}</span>
              </button>
            </li>
          ))}
        </ol>

        {error && <p className="text-sm text-red-400 mb-2">{error}</p>}

        <button
          onClick={markDone}
          disabled={saving}
          className={`w-full py-4 rounded-xl font-semibold text-base transition-all disabled:opacity-60 ${
            done
              ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-900/40'
              : 'bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700'
          }`}
        >
          {saving ? 'Saving…' : done ? `✓ ${session.label} done` : 'Mark done'}
        </button>
      </div>
    </div>
  )
}
