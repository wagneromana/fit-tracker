import { useState } from 'react'
import { daySummary } from '../lib/stats.js'
import { MEALS, OTHER_MEAL, mealOf } from '../lib/meals.js'
import { fmtSets, muscleLabel } from '../lib/training.js'
import WeekStrip from './WeekStrip.jsx'

const fmt = (n) => Math.round(n).toLocaleString('cs-CZ')
const R = 34
const C = 2 * Math.PI * R
// referenční hodnoty pro malé pruhy v kartě: 500 kcal pohybu a 2 l pití denně
const BURN_REF = 500
const WATER_REF = 2000

export default function DayView({ entries, date, setDate, goal, onDelete, onAdd }) {
  const [cat, setCat] = useState('all')
  const s = daySummary(entries, date, goal)
  const over = s.remaining < 0
  const pct = Math.min(100, Math.max(0, (s.net / goal) * 100))
  const byTime = (a, b) => a.time.localeCompare(b.time)
  const drinkMl = s.food.filter((e) => mealOf(e) === 'drink').reduce((t, e) => t + (Number(e.amountMl) || 0), 0)
  const hasOther = s.food.some((e) => mealOf(e) === 'other')
  const groups = hasOther ? [...MEALS, OTHER_MEAL] : MEALS
  const hasData = (d) => entries.some((e) => e.date === d)

  const remove = (e) => {
    if (confirm(`Smazat záznam „${e.name}“?`)) onDelete(e.id)
  }

  const row = (e) => (
    <li key={e.id} className={e.type}>
      <div className="entry-main">
        <strong>{e.name}{e.muscles?.length > 0 && <span className="muted-inline"> · {e.muscles.map(muscleLabel).join(', ')}</span>}</strong>
        <small>
          {e.time}
          {e.type === 'food' && mealOf(e) === 'drink' && e.amountMl > 0 && ` · ${fmt(e.amountMl)} ml`}
          {e.type === 'food' && mealOf(e) !== 'drink' && (e.protein || e.carbs || e.fat) ? ` · B ${fmt(e.protein)} · S ${fmt(e.carbs)} · T ${fmt(e.fat)} g` : ''}
          {e.type === 'exercise' && ` · ${fmt(e.duration)} min`}
          {e.notes ? ` · ${e.notes}` : ''}
          {e.source === 'apple' && ' · ⌚ Apple Zdraví'}
        </small>
        {e.exercises?.length > 0 && (
          <div className="ex-lines">
            {e.exercises.map((x, i) => <div key={i}><span>{x.name}</span><b>{fmtSets(x.sets)}</b></div>)}
          </div>
        )}
      </div>
      {(e.type === 'food' || e.calories > 0) && <span className="entry-kcal">{e.type === 'food' ? '+' : '−'}{fmt(e.calories)}</span>}
      <button className="icon-btn" aria-label={`Smazat ${e.name}`} onClick={() => remove(e)}>✕</button>
    </li>
  )

  return (
    <section>
      <WeekStrip date={date} setDate={setDate} hasData={hasData} />

      <div className={`hero-dark ${over ? 'over' : ''}`}>
        <div className="hero-top">
          <div>
            <div className="hero-kicker">Energie</div>
            <div className="hero-label">{over ? 'Překročeno o' : 'Zbývá'}</div>
            <div className="hero-big">{fmt(Math.abs(s.remaining))} <small>kcal</small></div>
          </div>
          <div className="ring" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin="0" aria-valuemax="100" aria-label="Plnění denního cíle">
            <svg viewBox="0 0 80 80" width="84" height="84">
              <circle cx="40" cy="40" r={R} className="ring-bg" />
              <circle cx="40" cy="40" r={R} className="ring-fg" strokeDasharray={`${(pct / 100) * C} ${C}`} transform="rotate(-90 40 40)" />
            </svg>
            <span>{Math.round(pct)}<small>%</small></span>
          </div>
        </div>
        <div className="hero-formula">cíl {fmt(goal)} − snědeno {fmt(s.eaten)} + spáleno {fmt(s.burned)}</div>
        <div className="hero-metrics">
          <div><strong>{fmt(s.eaten)} <small>kcal</small></strong><span>Snědeno</span><i><b style={{ width: `${Math.min(100, (s.eaten / goal) * 100)}%` }} /></i></div>
          <div><strong>{fmt(s.burned)} <small>kcal</small></strong><span>Spáleno</span><i><b style={{ width: `${Math.min(100, (s.burned / BURN_REF) * 100)}%` }} /></i></div>
          <div><strong>{(drinkMl / 1000).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} <small>l</small></strong><span>Vypito</span><i><b style={{ width: `${Math.min(100, (drinkMl / WATER_REF) * 100)}%` }} /></i></div>
        </div>
      </div>

      <div className="macro-pills">
        <span>Bílkoviny <strong>{fmt(s.protein)} g</strong></span>
        <span>Sacharidy <strong>{fmt(s.carbs)} g</strong></span>
        <span>Tuky <strong>{fmt(s.fat)} g</strong></span>
      </div>

      <div className="chips cats" role="group" aria-label="Filtr záznamů">
        {[['all', 'Vše'], ['food', 'Jídelníček'], ['exercise', 'Workouty']].map(([id, label]) => (
          <button key={id} className={cat === id ? 'active' : ''} aria-pressed={cat === id} onClick={() => setCat(id)}>{label}</button>
        ))}
      </div>

      {cat !== 'exercise' && groups.map((m) => {
        const items = s.food.filter((e) => mealOf(e) === m.id).sort(byTime)
        const kcal = items.reduce((t, e) => t + (Number(e.calories) || 0), 0)
        return (
          <div className="group" key={m.id}>
            <div className="group-head">
              <h2><span aria-hidden="true">{m.icon}</span> {m.label}{kcal > 0 && <small>{fmt(kcal)} kcal</small>}</h2>
              {m.id !== 'other' && <button className="add-mini" aria-label={`Přidat: ${m.label}`} onClick={() => onAdd({ kind: 'food', meal: m.id })}>＋</button>}
            </div>
            {items.length > 0 && <ul className="entries">{items.map(row)}</ul>}
          </div>
        )
      })}

      {cat !== 'food' && (
        <div className="group">
          <div className="group-head">
            <h2><span aria-hidden="true">🏃</span> Workouty{s.burned > 0 && <small>{fmt(s.burned)} kcal</small>}</h2>
            <button className="add-mini" aria-label="Přidat workout" onClick={() => onAdd({ kind: 'exercise' })}>＋</button>
          </div>
          {s.exercise.length > 0 && <ul className="entries">{[...s.exercise].sort(byTime).map(row)}</ul>}
        </div>
      )}
    </section>
  )
}
