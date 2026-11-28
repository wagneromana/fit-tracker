import { useState } from 'react'
import { nowTime } from '../lib/date.js'
import { MEALS, suggestMeal } from '../lib/meals.js'
import FoodSearch from './FoodSearch.jsx'

const r1 = (n) => String(Math.round(n * 10) / 10)

export default function FoodForm({ date, initialMeal, onSave }) {
  const [f, setF] = useState(() => {
    const time = nowTime()
    return { meal: initialMeal || suggestMeal(time), name: '', calories: '', grams: '', amountMl: '', protein: '', carbs: '', fat: '', date, time }
  })
  const [base, setBase] = useState(null) // vybraná potravina z databáze (hodnoty na 100 g)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const apply = (food, grams) => setF((prev) => ({
    ...prev,
    grams: String(grams),
    calories: String(Math.round((food.kcal * grams) / 100)),
    protein: r1((food.protein * grams) / 100),
    carbs: r1((food.carbs * grams) / 100),
    fat: r1((food.fat * grams) / 100),
  }))
  const pickFood = (food) => {
    setBase(food)
    const grams = food.serving || 100
    setF((prev) => ({ ...prev, name: [food.brand, food.name].filter(Boolean).join(' – ') }))
    apply(food, grams)
  }
  const setGrams = (e) => {
    const g = e.target.value
    if (base && Number(g) > 0) apply(base, Number(g))
    else setF({ ...f, grams: g })
  }
  const meal = MEALS.find((m) => m.id === f.meal)
  const drink = f.meal === 'drink'

  const submit = (e) => {
    e.preventDefault()
    onSave({
      type: 'food',
      meal: f.meal,
      name: f.name.trim(),
      calories: Number(f.calories) || 0,
      amountMl: drink ? Number(f.amountMl) || 0 : 0,
      protein: Number(f.protein) || 0,
      carbs: Number(f.carbs) || 0,
      fat: Number(f.fat) || 0,
      date: f.date,
      time: f.time,
    })
  }

  return (
    <form className="card form" onSubmit={submit}>
      <div className="chips" role="group" aria-label="Jídlo během dne">
        {MEALS.map((m) => (
          <button type="button" key={m.id} className={f.meal === m.id ? 'active' : ''} aria-pressed={f.meal === m.id} onClick={() => setF({ ...f, meal: m.id })}>
            {m.icon} {m.label}
          </button>
        ))}
      </div>
      {!drink && <FoodSearch onPick={pickFood} />}
      <label>{drink ? 'Název nápoje' : 'Název jídla'}
        <input required value={f.name} onChange={set('name')} placeholder={meal.placeholder} />
      </label>
      {base && !drink && (
        <label>Množství (g){base.serving > 0 && <span className="sub"> · porce {base.serving} g</span>}
          <input type="number" inputMode="decimal" min="1" step="1" value={f.grams} onChange={setGrams} />
          <span className="sub">{Math.round(base.kcal)} kcal / 100 g · hodnoty níže se přepočítají, můžeš je upravit</span>
        </label>
      )}
      <div className="row2">
        <label>Kalorie (kcal)
          <input required={!drink} type="number" inputMode="numeric" min="0" step="1" value={f.calories} onChange={set('calories')} placeholder={drink ? '0' : ''} />
        </label>
        {drink && (
          <label>Množství (ml)
            <input type="number" inputMode="numeric" min="0" step="10" value={f.amountMl} onChange={set('amountMl')} placeholder="250" />
          </label>
        )}
      </div>
      {!drink && (
        <fieldset className="row3">
          <legend>Makroživiny (g)</legend>
          <label>Bílkoviny<input type="number" inputMode="decimal" min="0" step="0.1" value={f.protein} onChange={set('protein')} /></label>
          <label>Sacharidy<input type="number" inputMode="decimal" min="0" step="0.1" value={f.carbs} onChange={set('carbs')} /></label>
          <label>Tuky<input type="number" inputMode="decimal" min="0" step="0.1" value={f.fat} onChange={set('fat')} /></label>
        </fieldset>
      )}
      <div className="row2">
        <label>Datum<input required type="date" value={f.date} onChange={set('date')} /></label>
        <label>Čas<input required type="time" value={f.time} onChange={set('time')} /></label>
      </div>
      <button className="primary" type="submit">Uložit – {meal.label.toLowerCase()}</button>
    </form>
  )
}
