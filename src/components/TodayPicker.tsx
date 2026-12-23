'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Suggestion, Place } from '@/lib/suggestions'

interface Props {
  suggestions: Suggestion[]
  place: Place | null
  minutes: number | null
}

const TIMES = [15, 30, 45, 60]

function qs(params: Record<string, string | number | null | undefined>) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== '') p.set(k, String(v))
  const s = p.toString()
  return s ? `/?${s}` : '/'
}

export default function TodayPicker({ suggestions, place, minutes }: Props) {
  const router = useRouter()

  function setPlace(next: Place) {
    router.push(qs({ where: place === next ? null : next, mins: minutes }))
  }
  function setMinutes(next: number) {
    router.push(qs({ where: place, mins: minutes === next ? null : next }))
  }

  const topId = suggestions.find((s) => s.status !== 'done')?.id

  return (
    <section className="mb-5">
      <h2 className="text-xl font-bold text-white mb-1">What are we doing today?</h2>
      <p className="text-sm text-gray-400 mb-4">Pick one. Your week adjusts to whatever you choose.</p>

      {/* Where + how long */}
      <div className="flex flex-wrap gap-2 mb-4">
        {(['gym', 'home'] as Place[]).map((p) => (
          <button
            key={p}
            onClick={() => setPlace(p)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              place === p
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-gray-900 border-gray-700 text-gray-300 hover:border-gray-500'
            }`}
          >
            {p === 'gym' ? '🏋️ Gym' : '🏠 Home'}
          </button>
        ))}
        <span className="w-px bg-gray-800 mx-1" />
        {TIMES.map((t) => (
          <button
            key={t}
            onClick={() => setMinutes(t)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              minutes === t
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-gray-900 border-gray-700 text-gray-300 hover:border-gray-500'
            }`}
          >
            {t === 60 ? '60+ min' : `${t} min`}
          </button>
        ))}
      </div>

      {/* Suggestions */}
      <div className="flex flex-col gap-2">
        {suggestions.map((s) => {
          const isTop = s.id === topId
          return (
            <Link
              key={s.id}
              href={qs({ do: s.id, where: place, mins: minutes })}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition-all active:scale-[0.98] ${
                s.status === 'done'
                  ? 'bg-emerald-950/40 border-emerald-800/50'
                  : isTop
                  ? 'bg-indigo-950/50 border-indigo-600/70'
                  : 'bg-gray-900 border-gray-800 hover:border-gray-600'
              }`}
            >
              <span className="text-2xl">{s.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-white font-semibold text-sm truncate">{s.label}</span>
                  {isTop && (
                    <span className="text-[10px] uppercase tracking-wider font-bold text-indigo-300 bg-indigo-900/60 px-1.5 py-0.5 rounded">
                      Suggested
                    </span>
                  )}
                  {s.status && (
                    <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-300">
                      {s.status === 'done' ? '✓ Done' : 'In progress'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400 truncate">{s.reason}</p>
              </div>
              <span className="text-xs text-gray-500 whitespace-nowrap">~{s.minutes} min</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
