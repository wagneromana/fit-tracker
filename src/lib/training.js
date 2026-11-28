import { addDays, fromDateKey } from './date.js'

export const MUSCLES = [
  { id: 'legs', label: 'Nohy', icon: '🦵', exercises: ['Dřep', 'Výpady', 'Rumunský mrtvý tah', 'Leg press', 'Zakopávání', 'Předkopávání', 'Výpony na lýtka'] },
  { id: 'glutes', label: 'Hýždě', icon: '🍑', exercises: ['Hip thrust', 'Bulharský dřep', 'Odkopávání na kladce', 'Sumo mrtvý tah', 'Glute bridge', 'Abdukce v sedě'] },
  { id: 'back', label: 'Záda', icon: '🔙', exercises: ['Přítah činky v předklonu', 'Stahování kladky k hrudi', 'Přítah na kladce vsedě', 'Shyby', 'Jednoruční přítah', 'Hyperextenze'] },
  { id: 'chest', label: 'Prsa', icon: '💪', exercises: ['Tlak s činkou na lavici', 'Tlak s jednoručkami', 'Rozpažky', 'Kliky', 'Tlak na šikmé lavici'] },
  { id: 'shoulders', label: 'Ramena', icon: '🏋️', exercises: ['Tlak s jednoručkami nad hlavu', 'Upažování', 'Předpažování', 'Face pull', 'Arnold press'] },
  { id: 'biceps', label: 'Biceps', icon: '💪', exercises: ['Zdvih s jednoručkami', 'Zdvih s činkou', 'Kladivové zdvihy', 'Scott curl'] },
  { id: 'triceps', label: 'Triceps', icon: '💪', exercises: ['Dipy na lavičce', 'Triceps na kladce', 'Francouzský tlak', 'Kickback'] },
  { id: 'core', label: 'Břicho', icon: '🔥', exercises: ['Plank', 'Zkracovačky', 'Zvedání nohou', 'Russian twist', 'Dead bug'] },
  { id: 'full', label: 'Celé tělo', icon: '⚡', exercises: ['Mrtvý tah', 'Kettlebell swing', 'Thruster', 'Burpees'] },
]

export const muscleLabel = (id) => MUSCLES.find((m) => m.id === id)?.label ?? id

const GROUP_BY_NAME = new Map(MUSCLES.flatMap((m) => m.exercises.map((x) => [x.toLowerCase(), m.id])))
export const exerciseGroup = (name) => GROUP_BY_NAME.get(name.trim().toLowerCase())

const validSets = (sets) => (sets || []).filter((s) => Number(s.reps) > 0)

// [{reps:10,kg:40},{reps:10,kg:40},{reps:8,kg:40}] -> "2×10 @ 40 kg, 8 @ 40 kg"
export function fmtSets(sets) {
  const out = []
  for (const s of validSets(sets)) {
    const key = `${s.reps}|${s.kg || 0}`
    const last = out[out.length - 1]
    if (last && last.key === key) last.n++
    else out.push({ key, n: 1, reps: s.reps, kg: s.kg || 0 })
  }
  return out.map((g) => `${g.n > 1 ? `${g.n}×` : ''}${g.reps}${g.kg > 0 ? ` @ ${String(g.kg).replace('.', ',')} kg` : ''}`).join(', ')
}

function progressionHint(sets) {
  const best = [...validSets(sets)].sort((a, b) => (b.kg || 0) - (a.kg || 0) || b.reps - a.reps)[0]
  if (!best) return ''
  const kg = best.kg || 0
  if (kg > 0) {
    return best.reps >= 12
      ? `Minule ${best.reps} opakování, zkus ${String(kg + 2.5).replace('.', ',')} kg`
      : `Zkus ${best.reps + 1} opakování, nebo přidej 1–2 kg`
  }
  return best.reps >= 15 ? 'Zkus přidat zátěž' : `Zkus ${best.reps + 1} opakování`
}

const daysBetween = (a, b) => Math.round((fromDateKey(b) - fromDateKey(a)) / 86400000)

// Doporučení, co trénovat dál: partie, které jsi dlouho nedělala nebo mají málo sérií za týden.
export function recommend(entries, today) {
  const ws = entries
    .filter((e) => e.type === 'exercise' && e.date <= today && (e.muscles?.length || e.exercises?.length))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
  if (!ws.length) return { firstTime: true, picks: [], resting: [] }

  const since = addDays(today, -6)
  const st = Object.fromEntries(MUSCLES.map((m) => [m.id, { last: null, sets7: 0, names: new Map() }]))
  const perf = new Map() // název cviku -> poslední provedení

  for (const w of ws) {
    const touched = new Set(w.muscles || [])
    for (const x of w.exercises || []) {
      const g = exerciseGroup(x.name) || (w.muscles?.length === 1 ? w.muscles[0] : null)
      const sets = validSets(x.sets)
      perf.set(x.name.toLowerCase(), { name: x.name, sets, date: w.date })
      if (g && st[g]) {
        touched.add(g)
        st[g].names.set(x.name.toLowerCase(), w.date)
        if (w.date >= since) st[g].sets7 += sets.length
      }
    }
    touched.forEach((g) => { if (st[g]) st[g].last = w.date })
  }

  const cands = MUSCLES.filter((m) => m.id !== 'full').map((m) => {
    const s = st[m.id]
    const days = s.last ? daysBetween(s.last, today) : null
    const score = Math.min(days ?? 30, 14) + (s.sets7 < 8 ? 3 : 0) + (s.sets7 === 0 ? 1 : 0)
    return { m, s, days, score }
  })
  const resting = cands.filter((c) => c.days != null && c.days <= 1).map((c) => c.m)
  let pool = cands.filter((c) => c.days == null || c.days >= 2)
  if (!pool.length) pool = cands
  pool.sort((a, b) => b.score - a.score)

  const picks = pool.slice(0, 3).map(({ m, s, days }) => {
    const recent = [...s.names].sort((a, b) => b[1].localeCompare(a[1])).slice(0, 4).map(([n]) => perf.get(n))
    const items = recent.map((p) => ({ name: p.name, last: fmtSets(p.sets), hint: progressionHint(p.sets), sets: p.sets.map((x) => ({ ...x })) }))
    for (const name of m.exercises) {
      if (items.length >= 5) break
      if (!s.names.has(name.toLowerCase())) items.push({ name, last: '', hint: 'nový cvik pro změnu', sets: [] })
    }
    const when = days == null ? 'zatím jsi ji netrénovala' : days === 0 ? 'dnes' : `naposledy před ${days} ${days === 1 ? 'dnem' : days < 5 ? 'dny' : 'dny'}`
    return { muscle: m.id, label: m.label, icon: m.icon, days, sets7: s.sets7, reason: `${when}, ${s.sets7} sérií za 7 dní`, items }
  })
  return { firstTime: false, picks, resting }
}
