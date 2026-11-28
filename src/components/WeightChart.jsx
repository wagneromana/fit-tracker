import { useState } from 'react'
import { useWidth } from '../lib/useWidth.js'
import { addDays, fromDateKey } from '../lib/date.js'

const H = 200
const M = { top: 14, right: 12, bottom: 26, left: 40 }
const RANGES = [
  { id: 30, label: '30 dní' },
  { id: 90, label: '3 měsíce' },
  { id: 365, label: 'Rok' },
  { id: 0, label: 'Vše' },
]
const fmtKg = (n) => n.toLocaleString('cs-CZ', { maximumFractionDigits: 1 })
const fmtDate = (k) => fromDateKey(k).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: '2-digit' })

export default function WeightChart({ series, today, target }) {
  const [range, setRange] = useState(90)
  const [sel, setSel] = useState(null)
  const [ref, W] = useWidth()

  const from = range ? addDays(today, -range) : ''
  const pts = series.filter((p) => p.date >= from)
  if (pts.length < 2) {
    return <div className="card empty">Pro graf zapiš alespoň dvě měření váhy{range ? ' v tomto období' : ''}.<div className="chips center">{RANGES.map((r) => <button key={r.id} className={range === r.id ? 'active' : ''} onClick={() => setRange(r.id)}>{r.label}</button>)}</div></div>
  }

  const t = (k) => fromDateKey(k).getTime()
  const t0 = t(pts[0].date)
  const t1 = t(pts[pts.length - 1].date)
  const ws = pts.map((p) => p.weight).concat(target > 0 ? [target] : [])
  const lo = Math.floor(Math.min(...ws) - 0.5)
  const hi = Math.ceil(Math.max(...ws) + 0.5)
  const step = hi - lo > 12 ? 5 : hi - lo > 6 ? 2 : 1
  const yMin = Math.floor(lo / step) * step
  const yMax = Math.ceil(hi / step) * step
  const iw = W - M.left - M.right
  const ih = H - M.top - M.bottom
  const x = (k) => M.left + (t1 === t0 ? iw / 2 : ((t(k) - t0) / (t1 - t0)) * iw)
  const y = (v) => M.top + ih - ((v - yMin) / (yMax - yMin)) * ih
  const ticks = []
  for (let v = yMin; v <= yMax; v += step) ticks.push(v)
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date)},${y(p.weight)}`).join('')
  const show = sel != null && pts[sel] ? pts[sel] : pts[pts.length - 1]
  const dots = pts.length <= 40

  return (
    <div className="card chart-card">
      <div className="chips" role="group" aria-label="Období grafu">
        {RANGES.map((r) => (
          <button key={r.id} className={range === r.id ? 'active' : ''} aria-pressed={range === r.id} onClick={() => { setRange(r.id); setSel(null) }}>{r.label}</button>
        ))}
      </div>
      <div className="chart-readout"><strong>{fmtKg(show.weight)} kg</strong> <span>{fmtDate(show.date)}</span></div>
      <div ref={ref} className="chart-wrap">
        <svg width={W} height={H} role="img" aria-label={`Vývoj váhy, poslední hodnota ${fmtKg(pts[pts.length - 1].weight)} kg`}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={M.left} x2={W - M.right} y1={y(v)} y2={y(v)} className="grid" />
              <text x={M.left - 6} y={y(v)} className="axis" textAnchor="end" dominantBaseline="middle">{v}</text>
            </g>
          ))}
          {target > 0 && <line x1={M.left} x2={W - M.right} y1={y(target)} y2={y(target)} className="goal-line" />}
          <path d={d} className="line-weight" />
          {pts.map((p, i) => (
            <g key={p.date}>
              {(dots || i === pts.length - 1) && <circle cx={x(p.date)} cy={y(p.weight)} r={sel === i ? 5 : 3} className="dot-weight" />}
              <rect x={x(p.date) - Math.max(6, iw / pts.length / 2)} y={0} width={Math.max(12, iw / pts.length)} height={H} fill="transparent"
                onMouseEnter={() => setSel(i)} onClick={() => setSel(i)} />
            </g>
          ))}
          <text x={M.left} y={H - 6} className="axis">{fmtDate(pts[0].date)}</text>
          <text x={W - M.right} y={H - 6} className="axis" textAnchor="end">{fmtDate(pts[pts.length - 1].date)}</text>
        </svg>
      </div>
      {target > 0 && <div className="legend"><span><i className="sw goal" />Cílová váha {fmtKg(target)} kg</span></div>}
    </div>
  )
}
