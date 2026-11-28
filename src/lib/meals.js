export const MEALS = [
  { id: 'breakfast', label: 'Snídaně', icon: '🥣', placeholder: 'např. Ovesná kaše' },
  { id: 'lunch', label: 'Oběd', icon: '🍝', placeholder: 'např. Kuřecí s rýží' },
  { id: 'snack', label: 'Svačina', icon: '🍎', placeholder: 'např. Jogurt s ovocem' },
  { id: 'dinner', label: 'Večeře', icon: '🍽️', placeholder: 'např. Zeleninový salát' },
  { id: 'drink', label: 'Pití', icon: '🥤', placeholder: 'např. Voda' },
]
// záznamy z doby před rozdělením na jídla nemají `meal`
export const OTHER_MEAL = { id: 'other', label: 'Jiné', icon: '🍴' }

export const mealOf = (e) => (MEALS.some((m) => m.id === e.meal) ? e.meal : 'other')

export function suggestMeal(time) {
  const h = Number(time.slice(0, 2))
  if (h < 10) return 'breakfast'
  if (h < 11.5) return 'snack'
  if (h < 14.5) return 'lunch'
  if (h < 17) return 'snack'
  return 'dinner'
}
