import { addDays } from './date.js'

const num = (v) => Number(v) || 0

export function daySummary(entries, dateKey, goal) {
  const day = entries.filter((e) => e.date === dateKey)
  const food = day.filter((e) => e.type === 'food')
  const exercise = day.filter((e) => e.type === 'exercise')
  const eaten = food.reduce((s, e) => s + num(e.calories), 0)
  const burned = exercise.reduce((s, e) => s + num(e.calories), 0)
  return {
    eaten,
    burned,
    net: eaten - burned,
    remaining: goal - eaten + burned,
    protein: food.reduce((s, e) => s + num(e.protein), 0),
    carbs: food.reduce((s, e) => s + num(e.carbs), 0),
    fat: food.reduce((s, e) => s + num(e.fat), 0),
    food,
    exercise,
  }
}

// Posledních 7 dní končících dnem endKey (včetně)
export function weekSeries(entries, endKey, goal) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(endKey, i - 6)
    const { eaten, burned, net } = daySummary(entries, date, goal)
    return { date, eaten, burned, net }
  })
}
