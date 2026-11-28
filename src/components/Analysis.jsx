import { analyze } from '../lib/analysis.js'
import { toDateKey } from '../lib/date.js'
import { recommend } from '../lib/training.js'
import RecommendCard from './RecommendCard.jsx'

const fmt = (n, d = 0) => n.toLocaleString('cs-CZ', { maximumFractionDigits: d })
const ICON = { good: '✅', warn: '⚠️', info: '💡' }

export default function Analysis({ entries, body, goal, targetWeight, onPlan }) {
  const a = analyze({ entries, body, goal, targetWeight: Number(targetWeight) || 0, today: toDateKey() })
  const rec = recommend(entries, toDateKey())
  const empty = entries.length === 0 && body.length === 0

  if (empty) return <section><div className="card empty">Zatím není co vyhodnotit. Zapiš pár dní jídelníčku, workouty a váhu, nebo je naimportuj z Apple Zdraví v nastavení.</div></section>

  return (
    <section>
      <h1 className="page-title">Přehled</h1>
      <RecommendCard rec={rec} onUse={onPlan} />
      <h2>Poslední 2 týdny</h2>
      <div className="stats four">
        <div className="stat"><span>Ø příjem</span><strong>{a.nutrition.loggedDays ? fmt(a.nutrition.avgEaten) : '–'}</strong><small>kcal/den</small></div>
        <div className="stat"><span>Bílkoviny</span><strong>{a.nutrition.loggedDays ? fmt(a.nutrition.avgProtein) : '–'}</strong><small>g/den</small></div>
        <div className="stat"><span>Workouty</span><strong>{a.activity.count}</strong><small>za 7 dní</small></div>
        <div className="stat"><span>Série</span><strong>{a.streak}</strong><small>{a.streak === 1 ? 'den' : 'dní'} v řadě</small></div>
      </div>

      <h2>Vyhodnocení</h2>
      <ul className="insights">
        {a.insights.map((i, k) => (
          <li key={k} className={i.tone}>
            <span aria-hidden="true">{ICON[i.tone]}</span>
            <p>{i.text}</p>
          </li>
        ))}
      </ul>

      {a.meals.length > 0 && (
        <>
          <h2>Kdy jíš</h2>
          <div className="card bars">
            {a.meals.map((m) => (
              <div className="bar-row" key={m.id}>
                <span className="bar-label">{m.icon} {m.label}</span>
                <div className="bar-track"><div style={{ width: `${m.pct}%` }} /></div>
                <span className="bar-val">{fmt(m.pct)} %</span>
              </div>
            ))}
          </div>
        </>
      )}

      {a.activity.count > 0 && (
        <>
          <h2>Pohyb za 7 dní</h2>
          <div className="stats">
            <div className="stat"><span>Aktivních dnů</span><strong>{a.activity.days}</strong><small>ze 7</small></div>
            <div className="stat"><span>Celkem</span><strong>{fmt(a.activity.minutes)}</strong><small>minut</small></div>
            <div className="stat"><span>Spáleno</span><strong>{fmt(a.activity.kcal)}</strong><small>kcal</small></div>
          </div>
        </>
      )}

      <p className="hint disclaimer">Vyhodnocení je orientační, počítá se jen z toho, co máš zapsané. Nenahrazuje radu lékaře nebo nutričního terapeuta.</p>
    </section>
  )
}
