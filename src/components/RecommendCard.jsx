import { useState } from 'react'

export default function RecommendCard({ rec, onUse }) {
  const [i, setI] = useState(0)
  if (rec.firstTime) {
    return (
      <div className="card reco">
        <h3>💡 Co jet dál</h3>
        <p className="hint">Zapiš silový trénink s partiemi a cviky (Přidat → Workout → Posilování). Podle toho ti začnu doporučovat, co trénovat dál a jak zvýšit zátěž.</p>
      </div>
    )
  }
  const pick = rec.picks[i]
  return (
    <div className="card reco">
      <h3>💡 Co jet dál</h3>
      <div className="chips" role="group" aria-label="Doporučené partie">
        {rec.picks.map((p, k) => (
          <button key={p.muscle} type="button" className={k === i ? 'active' : ''} aria-pressed={k === i} onClick={() => setI(k)}>{p.icon} {p.label}</button>
        ))}
      </div>
      <p className="reco-reason"><strong>{pick.label}</strong>: {pick.reason}.</p>
      <ul className="reco-list">
        {pick.items.map((x) => (
          <li key={x.name}>
            <strong>{x.name}</strong>
            <small>{x.last ? `minule ${x.last} · ` : ''}{x.hint}</small>
          </li>
        ))}
      </ul>
      {rec.resting.length > 0 && <p className="hint">Odpočívají (trénované včera nebo dnes): {rec.resting.map((m) => m.label).join(', ')}.</p>}
      {onUse && <button type="button" className="primary full" onClick={() => onUse(pick)}>Naplánovat tento trénink</button>}
    </div>
  )
}
