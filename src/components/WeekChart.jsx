import { useState } from 'react'
import { useWidth } from '../lib/useWidth.js'
import { weekSeries } from '../lib/stats.js'
import { addDays, formatDayLong, formatDayShort, fromDateKey, toDateKey } from '../lib/date.js'

const fmt = (n) => Math.round(n).toLocaleString('cs-CZ')
const H = 230
const M = { top: 16, right: 8, bottom: 28, left: 44 }

function niceMax(v) {
  const raw = v / 5
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)
  return { max: Math.ceil(v / step) * step, step }
}

// sloupec se zaoblenými horními rohy (4px), ukotvený k základně
function barPath(x, y, w, h, r = 4) {
  if (h <= 0) return ''
  r = Math.min(r, w / 2, h)
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

export default function WeekChart({ entries, goal }) {
  const today = toDateKey()
  const [end, setEnd] = useState(today)
  const [active, setActive] = useState(null)
  const [ref, W] = useWidth()
  const data = weekSeries(entries, end, goal)

  const { max, step } = niceMax(Math.max(goal, ...data.map((d) => Math.max(d.eaten, d.burned))) * 1.05)
  const iw = W - M.left - M.right
  const ih = H - M.top - M.bottom
  const y = (v) => M.top + ih - (v / max) * ih
  const band = iw / 7
  const barW = Math.min(18, (band - 10) / 2)
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step)

  const loggedDays = data.filter((d) => d.eaten > 0 || d.burned > 0)
  const avg = (k) => (loggedDays.length ? loggedDays.reduce((s, d) => s + d[k], 0) / loggedDays.length : 0)
  const a = active != null ? data[active] : null

  const rangeLabel = `${fromDateKey(data[0].date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' })} – ${fromDateKey(end).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' })}`

  return (
    <section>
      <h1 className="page-title">Týden</h1>
      <div className="daynav">
        <button aria-label="Předchozí týden" onClick={() => { setEnd(addDays(end, -7)); setActive(null) }}>‹</button>
        <div className="daynav-title">
          <strong>{end === today ? 'Posledních 7 dní' : rangeLabel}</strong>
          {end !== today && <button className="link" onClick={() => setEnd(today)}>zpět na aktuální týden</button>}
        </div>
        <button aria-label="Další týden" disabled={end >= today} onClick={() => { setEnd(addDays(end, 7)); setActive(null) }}>›</button>
      </div>

      <div className="stats">
        <div className="stat"><span>Ø snědeno</span><strong>{fmt(avg('eaten'))}</strong><small>kcal/den</small></div>
        <div className="stat"><span>Ø spáleno</span><strong>{fmt(avg('burned'))}</strong><small>kcal/den</small></div>
        <div className="stat"><span>Ø bilance</span><strong>{fmt(avg('net'))}</strong><small>z cíle {fmt(goal)}</small></div>
      </div>

      <div className="card chart-card">
        <div className="legend">
          <span><i className="sw food" />Snědeno</span>
          <span><i className="sw exercise" />Spáleno</span>
          <span><i className="sw goal" />Denní cíl</span>
        </div>
        <div ref={ref} className="chart-wrap" onMouseLeave={() => setActive(null)}>
          <svg width={W} height={H} role="img" aria-label="Snědené a spálené kalorie za posledních 7 dní">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} className="grid" />
                <text x={M.left - 6} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">{fmt(t)}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const cx = M.left + band * i + band / 2
              return (
                <g key={d.date}>
                  {active === i && <rect x={cx - band / 2 + 2} y={M.top} width={band - 4} height={ih} className="hover-band" rx="6" />}
                  <path d={barPath(cx - barW - 1, y(d.eaten), barW, y(0) - y(d.eaten))} className="bar food" />
                  <path d={barPath(cx + 1, y(d.burned), barW, y(0) - y(d.burned))} className="bar exercise" />
                  <text x={cx} y={H - 8} textAnchor="middle" className={`axis ${d.date === today ? 'today' : ''}`}>{formatDayShort(d.date)}</text>
                  <rect x={cx - band / 2} y={0} width={band} height={H} fill="transparent"
                    onMouseEnter={() => setActive(i)} onClick={() => setActive(active === i ? null : i)} />
                </g>
              )
            })}
            <line x1={M.left} x2={W - M.right} y1={y(goal)} y2={y(goal)} className="goal-line" />
            <line x1={M.left} x2={W - M.right} y1={y(0)} y2={y(0)} className="baseline" />
          </svg>
          {a && (
            <div className={`tooltip ${active < 4 ? 'right' : 'left'}`}
              style={active < 4 ? { left: M.left + band * (active + 1) } : { right: W - (M.left + band * active) }}>
              <strong>{formatDayLong(a.date)}</strong>
              <div><i className="sw food" />Snědeno <b>{fmt(a.eaten)}</b></div>
              <div><i className="sw exercise" />Spáleno <b>{fmt(a.burned)}</b></div>
              <div className="tt-net">Bilance <b>{fmt(a.net)}</b> / cíl {fmt(goal)}</div>
            </div>
          )}
        </div>
      </div>

      <h2>Po dnech</h2>
      <table className="week-table">
        <thead><tr><th>Den</th><th>Snědeno</th><th>Spáleno</th><th>Bilance</th></tr></thead>
        <tbody>
          {[...data].reverse().map((d) => (
            <tr key={d.date}>
              <td>{fromDateKey(d.date).toLocaleDateString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric' })}</td>
              <td>{fmt(d.eaten)}</td>
              <td>{fmt(d.burned)}</td>
              <td className={d.net > goal ? 'over' : ''}>{fmt(d.net)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
