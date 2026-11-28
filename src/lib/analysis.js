import { addDays } from './date.js'
import { daySummary } from './stats.js'
import { MEALS, OTHER_MEAL, mealOf } from './meals.js'
import { bmi, bmiCategory, changeOver, latestHeight, trendPerWeek, weightSeries } from './body.js'

const avg = (arr) => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0)
const cs = (n, d = 0) => n.toLocaleString('cs-CZ', { maximumFractionDigits: d })

export function analyze({ entries, body, goal, targetWeight, today }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, -13 + i))
  const sums = days.map((date) => ({ date, ...daySummary(entries, date, goal) }))
  const fed = sums.filter((s) => s.eaten > 0)
  const insights = []

  // --- jídlo ---
  const avgEaten = avg(fed.map((s) => s.eaten))
  const avgBurned = avg(sums.map((s) => s.burned))
  const avgProtein = avg(fed.map((s) => s.protein))
  const budget = goal + avgBurned
  const ratio = avgEaten / budget

  const series = weightSeries(body)
  const lastW = series.length ? series[series.length - 1].weight : null
  const height = latestHeight(body)
  const bmiVal = lastW && height ? bmi(lastW, height) : null

  if (fed.length < 3) {
    insights.push({ tone: 'info', text: 'Za posledních 14 dní máš zapsaná jídla jen u ' + fed.length + ' dnů. Pro smysluplné vyhodnocení jídelníčku zapiš alespoň 3 dny.' })
  } else {
    if (ratio > 1.08) insights.push({ tone: 'warn', text: `V průměru jíš o ${cs(avgEaten - budget)} kcal denně víc, než je tvůj cíl (včetně spálených kalorií).` })
    else if (ratio < 0.7) insights.push({ tone: 'warn', text: `V průměru jíš jen ${cs(avgEaten)} kcal denně, což je výrazně pod tvým cílem. Dlouhodobě nízký příjem může vést k únavě a horší regeneraci.` })
    else insights.push({ tone: 'good', text: `Příjem energie (Ø ${cs(avgEaten)} kcal/den) se drží kolem tvého cíle.` })

    if (lastW) {
      const gkg = avgProtein / lastW
      if (gkg < 1) insights.push({ tone: 'info', text: `Bílkoviny: Ø ${cs(avgProtein)} g denně, tedy ${cs(gkg, 1)} g na kg váhy. Při pravidelném cvičení se obvykle doporučuje zhruba 1,2–2 g/kg.` })
      else insights.push({ tone: 'good', text: `Bílkoviny: Ø ${cs(avgProtein)} g denně, tedy ${cs(gkg, 1)} g na kg váhy.` })
    }
  }

  // rozložení kalorií podle jídel
  const inWindow = entries.filter((e) => e.type === 'food' && e.date >= days[0] && e.date <= today)
  const meals = [...MEALS, OTHER_MEAL].map((m) => ({
    ...m,
    kcal: inWindow.filter((e) => mealOf(e) === m.id).reduce((s, e) => s + (Number(e.calories) || 0), 0),
  }))
  const mealTotal = meals.reduce((s, m) => s + m.kcal, 0)
  meals.forEach((m) => { m.pct = mealTotal ? (m.kcal / mealTotal) * 100 : 0 })
  const dinner = meals.find((m) => m.id === 'dinner')
  if (mealTotal && dinner.pct > 45) insights.push({ tone: 'info', text: `Večeře tvoří ${cs(dinner.pct)} % kalorií. Zkus část energie přesunout na dřívější jídla, pokud ti večer nesvědčí.` })
  const bfDays = new Set(inWindow.filter((e) => mealOf(e) === 'breakfast').map((e) => e.date)).size
  if (fed.length >= 5 && bfDays < fed.length / 2) insights.push({ tone: 'info', text: `Snídani máš zapsanou jen ve ${bfDays} z ${fed.length} dnů s jídelníčkem.` })

  // pití
  const drinks = entries.filter((e) => e.type === 'food' && mealOf(e) === 'drink' && e.date >= days[0] && e.date <= today)
  const mlByDay = days.map((d) => drinks.filter((e) => e.date === d).reduce((s, e) => s + (Number(e.amountMl) || 0), 0)).filter((v) => v > 0)
  const avgMl = avg(mlByDay)
  if (mlByDay.length >= 3) {
    if (avgMl < 1500) insights.push({ tone: 'warn', text: `Pití: Ø ${cs(avgMl / 1000, 1)} l denně (ve dnech, kdy ho zapisuješ). Běžné doporučení je kolem 2 l, při sportu víc.` })
    else insights.push({ tone: 'good', text: `Pití: Ø ${cs(avgMl / 1000, 1)} l denně.` })
  }

  // --- workouty ---
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, -6 + i))
  const wk = entries.filter((e) => e.type === 'exercise' && week.includes(e.date))
  const wkMin = wk.reduce((s, e) => s + (Number(e.duration) || 0), 0)
  const wkKcal = wk.reduce((s, e) => s + (Number(e.calories) || 0), 0)
  const wkDays = new Set(wk.map((e) => e.date)).size
  if (wk.length === 0) insights.push({ tone: 'warn', text: 'Za posledních 7 dní nemáš zapsaný žádný workout.' })
  else if (wkMin >= 150) insights.push({ tone: 'good', text: `Za týden ${cs(wkMin)} min pohybu. Doporučení WHO je alespoň 150 min středně intenzivní aktivity týdně.` })
  else insights.push({ tone: 'info', text: `Za týden ${cs(wkMin)} min pohybu. Doporučení WHO je alespoň 150 min týdně, zbývá ${cs(150 - wkMin)} min.` })

  // --- váha ---
  const trend = trendPerWeek(series, today, 30)
  const change30 = changeOver(series, today, 30)
  if (lastW && trend != null) {
    const pctWeek = Math.abs(trend) / lastW * 100
    if (pctWeek > 1) insights.push({ tone: 'warn', text: `Váha se mění rychle: ${trend > 0 ? '+' : '−'}${cs(Math.abs(trend), 2)} kg týdně. Rychlejší změna než asi 1 % váhy týdně už bývá náročná na tělo.` })
    else if (Math.abs(trend) < 0.05) insights.push({ tone: 'info', text: 'Váha se za poslední měsíc prakticky nemění.' })
    else insights.push({ tone: 'info', text: `Trend váhy: ${trend > 0 ? '+' : '−'}${cs(Math.abs(trend), 2)} kg týdně (za posledních 30 dní).` })
  } else if (series.length < 3) {
    insights.push({ tone: 'info', text: 'Pro trend váhy zapiš alespoň 3 měření rozložená do více než týdne.' })
  }
  if (lastW && targetWeight > 0) {
    const diff = lastW - targetWeight
    if (Math.abs(diff) < 0.3) insights.push({ tone: 'good', text: 'Cílovou váhu máš splněnou. 🎉' })
    else {
      let eta = ''
      if (trend != null && Math.sign(trend) === -Math.sign(diff) && Math.abs(trend) >= 0.05) eta = ` Při současném tempu to vychází zhruba na ${Math.ceil(Math.abs(diff / trend))} týdnů.`
      insights.push({ tone: 'info', text: `Do cílové váhy ${cs(targetWeight, 1)} kg zbývá ${cs(Math.abs(diff), 1)} kg ${diff > 0 ? 'dolů' : 'nahoru'}.${eta}` })
    }
  }
  if (bmiVal) insights.push({ tone: 'info', text: `BMI ${cs(bmiVal, 1)} (${bmiCategory(bmiVal)}). BMI je jen orientační, nezohledňuje podíl svalů a tuku.` })

  // --- pravidelnost ---
  let streak = 0
  const has = (d) => entries.some((e) => e.date === d)
  for (let d = has(today) ? today : addDays(today, -1); has(d) && streak < 365; d = addDays(d, -1)) streak++

  return {
    nutrition: { avgEaten, avgBurned, avgProtein, loggedDays: fed.length, goal },
    meals: mealTotal ? meals.filter((m) => m.kcal > 0) : [],
    activity: { count: wk.length, minutes: wkMin, kcal: wkKcal, days: wkDays },
    weight: { last: lastW, trend, change30, bmi: bmiVal, height },
    streak,
    insights,
    avgMl,

  }
}
