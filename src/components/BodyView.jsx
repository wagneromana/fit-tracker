import { useState } from 'react'
import { toDateKey, fromDateKey } from '../lib/date.js'
import { bmi, bmiCategory, changeOver, latestHeight, weightSeries } from '../lib/body.js'
import WeightChart from './WeightChart.jsx'

const n1 = (n) => n.toLocaleString('cs-CZ', { maximumFractionDigits: 1 })
const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${n1(Math.abs(n))}`

export default function BodyView({ body, targetWeight, onAdd, onDelete }) {
  const today = toDateKey()
  const [f, setF] = useState({ date: today, weight: '', height: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const weight = Number(f.weight.replace(',', '.'))
  const height = Number(f.height.replace(',', '.'))
  const valid = (weight >= 20 && weight <= 400) || (height >= 80 && height <= 250)
  const bad = (f.weight && !(weight >= 20 && weight <= 400)) || (f.height && !(height >= 80 && height <= 250))

  const series = weightSeries(body)
  const last = series[series.length - 1]
  const h = latestHeight(body)
  const b = last && h ? bmi(last.weight, h) : null
  const c30 = changeOver(series, today, 30)
  const sinceStart = series.length > 1 ? last.weight - series[0].weight : null
  const history = [...body].sort((a, b) => b.date.localeCompare(a.date) || 0)

  const submit = (e) => {
    e.preventDefault()
    if (!valid || bad) return
    onAdd({ date: f.date, weight: weight >= 20 ? weight : undefined, height: height >= 80 ? height : undefined, source: 'manual' })
    setF({ date: f.date, weight: '', height: '' })
  }

  return (
    <section>
      <h1 className="page-title">Tělo</h1>
      <div className="hero-dark">
        <div className="hero-top">
          <div>
            <div className="hero-kicker">Aktuální váha</div>
            <div className="hero-big">{last ? n1(last.weight) : '–'} <small>kg</small></div>
          </div>
          {c30 != null && <div className={`delta ${c30 > 0 ? 'up' : 'down'}`}>{signed(c30)} kg<small>za 30 dní</small></div>}
        </div>
        <div className="hero-metrics">
          <div><strong>{h ? n1(h) : '–'} <small>cm</small></strong><span>Výška</span></div>
          <div><strong>{b ? n1(b) : '–'}</strong><span>BMI</span></div>
          <div><strong>{b ? bmiCategory(b) : '–'}</strong><span>Zařazení</span></div>
        </div>
      </div>
      {sinceStart != null && <p className="hint center">Od prvního měření ({fromDateKey(series[0].date).toLocaleDateString('cs-CZ')}): <strong>{signed(sinceStart)} kg</strong></p>}

      <h2>Vývoj váhy</h2>
      <WeightChart series={series} today={today} target={Number(targetWeight) || 0} />

      <h2>Nové měření</h2>
      <form className="card form" onSubmit={submit}>
        <div className="row3 two-one">
          <label>Váha (kg)<input type="text" inputMode="decimal" value={f.weight} onChange={set('weight')} placeholder="např. 62,5" /></label>
          <label>Výška (cm)<input type="text" inputMode="decimal" value={f.height} onChange={set('height')} placeholder={h ? String(h) : '168'} /></label>
          <label>Datum<input required type="date" max={today} value={f.date} onChange={set('date')} /></label>
        </div>
        {bad && <p className="hint error">Váha má být 20–400 kg a výška 80–250 cm.</p>}
        <p className="hint">Stačí vyplnit jen váhu, nebo jen výšku (např. když se změní).</p>
        <button className="primary" type="submit" disabled={!valid || bad}>Uložit měření</button>
      </form>

      {history.length > 0 && (
        <>
          <h2>Historie</h2>
          <ul className="entries">
            {history.map((m) => (
              <li key={m.id}>
                <div className="entry-main">
                  <strong>{[m.weight && `${n1(m.weight)} kg`, m.height && `${n1(m.height)} cm`].filter(Boolean).join(' · ')}</strong>
                  <small>{fromDateKey(m.date).toLocaleDateString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' })}{m.source === 'apple' && ' · ⌚ Apple Zdraví'}</small>
                </div>
                <button className="icon-btn" aria-label="Smazat měření" onClick={() => confirm('Smazat toto měření?') && onDelete(m.id)}>✕</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
