import { useState } from 'react'
import FoodForm from './FoodForm.jsx'
import ExerciseForm from './ExerciseForm.jsx'

export default function AddEntry({ date, preset, entries, onSave }) {
  const [kind, setKind] = useState(preset?.kind ?? 'food')
  return (
    <section>
      <h1 className="page-title">Přidat</h1>
      <div className="segmented" role="tablist">
        <button role="tab" aria-selected={kind === 'food'} className={kind === 'food' ? 'active' : ''} onClick={() => setKind('food')}>🍽️ Jídelníček</button>
        <button role="tab" aria-selected={kind === 'exercise'} className={kind === 'exercise' ? 'active' : ''} onClick={() => setKind('exercise')}>🏃 Workout</button>
      </div>
      {kind === 'food' ? <FoodForm date={date} initialMeal={preset?.meal} onSave={onSave} /> : <ExerciseForm date={date} plan={preset?.plan} entries={entries} onSave={onSave} />}
    </section>
  )
}
