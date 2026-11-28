import { useMemo, useState } from 'react'
import { nowTime, toDateKey } from '../lib/date.js'
import { MUSCLES, muscleLabel, recommend } from '../lib/training.js'

const TYPES = ['Posilování', 'Běh', 'Chůze', 'Kolo', 'Plavání', 'Jóga', 'HIIT', 'Pilates', 'Jiné']
let keyN = 0
const nextKey = () => ++keyN
const blankSet = () => ({ reps: '', kg: '' })
const toEx = (key) => (x) => ({
  key: key(),
  name: x.name,
  sets: x.sets?.length ? x.sets.map((s) => ({ reps: String(s.reps ?? ''), kg: s.kg ? String(s.kg) : '' })) : [blankSet(), blankSet(), blankSet()],
})

export default function ExerciseForm({ date, plan, entries, onSave }) {
  const [f, setF] = useState({ type: 'Posilování', custom: '', duration: '', calories: '', notes: '', date, time: nowTime() })
  const [muscles, setMuscles] = useState(plan ? [plan.muscle] : [])
  const [exs, setExs] = useState(() => (plan ? plan.items.map(toEx(nextKey)) : []))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const strength = f.type === 'Posilování'

  const rec = useMemo(() => recommend(entries, toDateKey()), [entries])
  const known = useMemo(() => {
    const names = new Set(MUSCLES.flatMap((m) => m.exercises))
    entries.forEach((e) => e.exercises?.forEach((x) => names.add(x.name)))
    return [...names].sort((a, b) => a.localeCompare(b, 'cs'))
  }, [entries])
  const suggestions = MUSCLES.filter((m) => muscles.includes(m.id)).flatMap((m) => m.exercises).filter((n) => !exs.some((x) => x.name.toLowerCase() === n.toLowerCase())).slice(0, 10)

  const toggleMuscle = (id) => setMuscles((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))
  const addEx = (name = '') => setExs((l) => [...l, { key: nextKey(), name, sets: [blankSet(), blankSet(), blankSet()] }])
  const patchEx = (key, fn) => setExs((l) => l.map((x) => (x.key === key ? fn(x) : x)))
  const applyPlan = (p) => {
    setF((v) => ({ ...v, type: 'Posilování' }))
    setMuscles([p.muscle])
    setExs(p.items.map(toEx(nextKey)))
  }

  const submit = (e) => {
    e.preventDefault()
    const exercises = strength
      ? exs
          .map((x) => ({
            name: x.name.trim(),
            sets: x.sets.filter((s) => Number(s.reps) > 0).map((s) => ({ reps: Number(s.reps), kg: Number(String(s.kg).replace(',', '.')) || 0 })),
          }))
          .filter((x) => x.name && x.sets.length)
      : []
    onSave({
      type: 'exercise',
      name: (f.type === 'Jiné' ? f.custom.trim() : f.type) || 'Workout',
      muscles: strength ? muscles : [],
      exercises,
      duration: Number(f.duration),
      calories: Number(f.calories) || 0,
      notes: f.notes.trim(),
      source: 'manual',
      date: f.date,
      time: f.time,
    })
  }

  return (
    <form className="card form" onSubmit={submit}>
      <div className="chips" role="group" aria-label="Typ workoutu">
        {TYPES.map((t) => (
          <button type="button" key={t} className={f.type === t ? 'active' : ''} aria-pressed={f.type === t} onClick={() => setF({ ...f, type: t })}>{t}</button>
        ))}
      </div>
      {f.type === 'Jiné' && <label>Jaký workout<input required value={f.custom} onChange={set('custom')} placeholder="např. Tanec" /></label>}

      {strength && (
        <>
          {!rec.firstTime && (
            <div className="reco-inline">
              <span>💡 Doporučení na dnes</span>
              <div className="chips">
                {rec.picks.map((p) => (
                  <button type="button" key={p.muscle} onClick={() => applyPlan(p)}>{p.icon} {p.label}<small>{p.days == null ? 'nikdy' : `před ${p.days} d`}</small></button>
                ))}
              </div>
            </div>
          )}
          <fieldset>
            <legend>Partie</legend>
            <div className="chips">
              {MUSCLES.map((m) => (
                <button type="button" key={m.id} className={muscles.includes(m.id) ? 'active' : ''} aria-pressed={muscles.includes(m.id)} onClick={() => toggleMuscle(m.id)}>{m.icon} {m.label}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className="exlist">
            <legend>Cviky {muscles.length > 0 && <span className="sub">· {muscles.map(muscleLabel).join(', ')}</span>}</legend>
            {exs.map((x) => (
              <div className="ex-card" key={x.key}>
                <div className="ex-head">
                  <input list="known-exercises" value={x.name} onChange={(e) => patchEx(x.key, (v) => ({ ...v, name: e.target.value }))} placeholder="Název cviku" aria-label="Název cviku" />
                  <button type="button" className="icon-btn" aria-label="Odebrat cvik" onClick={() => setExs((l) => l.filter((v) => v.key !== x.key))}>✕</button>
                </div>
                {x.sets.map((s, i) => (
                  <div className="set-row" key={i}>
                    <span>Série {i + 1}</span>
                    <input type="number" inputMode="numeric" min="0" placeholder="opak." aria-label={`Série ${i + 1} opakování`} value={s.reps}
                      onChange={(e) => patchEx(x.key, (v) => ({ ...v, sets: v.sets.map((t, j) => (j === i ? { ...t, reps: e.target.value } : t)) }))} />
                    <input type="text" inputMode="decimal" placeholder="kg" aria-label={`Série ${i + 1} váha v kg`} value={s.kg}
                      onChange={(e) => patchEx(x.key, (v) => ({ ...v, sets: v.sets.map((t, j) => (j === i ? { ...t, kg: e.target.value } : t)) }))} />
                    <button type="button" className="icon-btn" aria-label={`Odebrat sérii ${i + 1}`} disabled={x.sets.length < 2}
                      onClick={() => patchEx(x.key, (v) => ({ ...v, sets: v.sets.filter((_, j) => j !== i) }))}>−</button>
                  </div>
                ))}
                <button type="button" className="link" onClick={() => patchEx(x.key, (v) => ({ ...v, sets: [...v.sets, { ...(v.sets[v.sets.length - 1] || blankSet()) }] }))}>＋ série</button>
              </div>
            ))}
            <datalist id="known-exercises">{known.map((n) => <option key={n} value={n} />)}</datalist>
            {suggestions.length > 0 && (
              <div className="chips suggest">
                {suggestions.map((n) => <button type="button" key={n} onClick={() => addEx(n)}>＋ {n}</button>)}
              </div>
            )}
            <button type="button" className="add-ex" onClick={() => addEx()}>＋ Přidat cvik</button>
          </fieldset>
        </>
      )}

      <div className="row2">
        <label>Délka (min)
          <input required type="number" inputMode="numeric" min="1" step="1" value={f.duration} onChange={set('duration')} />
        </label>
        <label>Spálené kcal
          <input type="number" inputMode="numeric" min="0" step="1" value={f.calories} onChange={set('calories')} placeholder="0" />
        </label>
      </div>
      <label>Poznámka (volitelné)
        <input value={f.notes} onChange={set('notes')} placeholder="např. 5 km, těžký den" />
      </label>
      <div className="row2">
        <label>Datum<input required type="date" value={f.date} onChange={set('date')} /></label>
        <label>Čas<input required type="time" value={f.time} onChange={set('time')} /></label>
      </div>
      <button className="primary" type="submit">Uložit workout</button>
    </form>
  )
}
