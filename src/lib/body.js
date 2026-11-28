import { addDays } from './date.js'

// jedna váha na den (poslední zadaná), seřazeno podle data
export function weightSeries(body) {
  const byDate = new Map()
  ;[...body].sort((a, b) => a.date.localeCompare(b.date)).forEach((b) => {
    if (b.weight > 0) byDate.set(b.date, { date: b.date, weight: b.weight })
  })
  return [...byDate.values()]
}

export function latestHeight(body) {
  const withH = body.filter((b) => b.height > 0).sort((a, b) => a.date.localeCompare(b.date))
  return withH.length ? withH[withH.length - 1].height : null
}

export const bmi = (kg, cm) => (kg > 0 && cm > 0 ? kg / (cm / 100) ** 2 : null)

export function bmiCategory(v) {
  if (v < 18.5) return 'pod normou'
  if (v < 25) return 'v normě'
  if (v < 30) return 'mírně nad normou'
  return 'výrazně nad normou'
}

// změna oproti nejbližšímu měření nejpozději před `days` dny
export function changeOver(series, today, days) {
  if (series.length < 2) return null
  const cutoff = addDays(today, -days)
  const past = [...series].reverse().find((p) => p.date <= cutoff)
  const last = series[series.length - 1]
  return past && past.date !== last.date ? last.weight - past.weight : null
}

// lineární trend (kg/týden) z měření za posledních `days` dní
export function trendPerWeek(series, today, days = 30) {
  const from = addDays(today, -days)
  const pts = series.filter((p) => p.date >= from)
  if (pts.length < 3) return null
  const t0 = new Date(pts[0].date).getTime()
  const xs = pts.map((p) => (new Date(p.date).getTime() - t0) / 86400000)
  if (xs[xs.length - 1] < 7) return null
  const n = pts.length
  const mx = xs.reduce((s, v) => s + v, 0) / n
  const my = pts.reduce((s, p) => s + p.weight, 0) / n
  const den = xs.reduce((s, x) => s + (x - mx) ** 2, 0)
  if (!den) return null
  const slope = xs.reduce((s, x, i) => s + (x - mx) * (pts[i].weight - my), 0) / den
  return slope * 7
}
