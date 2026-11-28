import { useState } from 'react'
import AppleHealthImport from './AppleHealthImport.jsx'

const PRESETS = [1500, 1800, 2000, 2200, 2500]

export default function Settings({ settings, setSettings, onClearData, onImport }) {
  const [goal, setGoal] = useState(String(settings.dailyGoal))
  const [target, setTarget] = useState(settings.targetWeight ? String(settings.targetWeight) : '')
  const [saved, setSaved] = useState(false)
  const value = Number(goal)
  const valid = Number.isFinite(value) && value >= 500 && value <= 10000
  const t = Number(target.replace(',', '.'))
  const targetValid = target === '' || (t >= 20 && t <= 400)

  const submit = (e) => {
    e.preventDefault()
    if (!valid || !targetValid) return
    setSettings({ ...settings, dailyGoal: Math.round(value), targetWeight: target === '' ? null : t })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }
  const touch = (fn) => (e) => { fn(e.target.value); setSaved(false) }

  return (
    <section>
      <h1 className="page-title">Nastavení</h1>
      <form className="card form" onSubmit={submit}>
        <label>Denní cíl kalorií (kcal)
          <input type="number" inputMode="numeric" min="500" max="10000" step="1" required value={goal} onChange={touch(setGoal)} />
        </label>
        <div className="chips">
          {PRESETS.map((p) => (
            <button type="button" key={p} className={value === p ? 'active' : ''} onClick={() => { setGoal(String(p)); setSaved(false) }}>
              {p.toLocaleString('cs-CZ')}
            </button>
          ))}
        </div>
        {!valid && goal !== '' && <p className="hint error">Zadej hodnotu mezi 500 a 10 000 kcal.</p>}
        <label>Cílová váha (kg, volitelné)
          <input type="text" inputMode="decimal" value={target} onChange={touch(setTarget)} placeholder="např. 60" />
        </label>
        {!targetValid && <p className="hint error">Zadej váhu mezi 20 a 400 kg.</p>}
        <button className="primary" type="submit" disabled={!valid || !targetValid}>{saved ? '✓ Uloženo' : 'Uložit'}</button>
      </form>

      <h2>Apple Zdraví</h2>
      <AppleHealthImport onImport={onImport} />

      <h2>Data</h2>
      <div className="card">
        <p className="hint">Všechny záznamy jsou uložené jen v tomto prohlížeči (localStorage).</p>
        <button className="danger" onClick={() => confirm('Opravdu smazat všechny záznamy včetně váhy a výšky? Tuto akci nejde vrátit.') && onClearData()}>
          Smazat všechny záznamy
        </button>
      </div>
    </section>
  )
}
