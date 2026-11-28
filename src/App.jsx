import { useState } from 'react'
import { useLocalStorage, DEFAULT_SETTINGS, newId } from './lib/storage.js'
import { toDateKey } from './lib/date.js'
import DayView from './components/DayView.jsx'
import AddEntry from './components/AddEntry.jsx'
import WeekChart from './components/WeekChart.jsx'
import BodyView from './components/BodyView.jsx'
import Analysis from './components/Analysis.jsx'
import Settings from './components/Settings.jsx'
import Icon from './components/Icons.jsx'

const TABS = [
  { id: 'day', label: 'Dnes', icon: 'day' },
  { id: 'add', label: 'Přidat', icon: 'add' },
  { id: 'week', label: 'Týden', icon: 'week' },
  { id: 'body', label: 'Tělo', icon: 'body' },
  { id: 'analysis', label: 'Přehled', icon: 'insight' },
]

export default function App() {
  const [tab, setTab] = useState('day')
  const [date, setDate] = useState(toDateKey())
  const [preset, setPreset] = useState(null)
  const [entries, setEntries] = useLocalStorage('fit.entries', [])
  const [body, setBody] = useLocalStorage('fit.body', [])
  const [settings, setSettings] = useLocalStorage('fit.settings', DEFAULT_SETTINGS)
  const goal = Number(settings.dailyGoal) || DEFAULT_SETTINGS.dailyGoal

  const addEntry = (entry) => {
    setEntries((prev) => [...prev, { ...entry, id: newId() }])
    setDate(entry.date)
    setTab('day')
  }
  const deleteEntry = (id) => setEntries((prev) => prev.filter((e) => e.id !== id))
  const addBody = (m) => setBody((prev) => [...prev, { ...m, id: newId() }])
  const deleteBody = (id) => setBody((prev) => prev.filter((m) => m.id !== id))

  const startAdd = (p) => { setPreset(p); setTab('add') }
  const openTab = (id) => { if (id === 'add') setPreset(null); setTab(id) }

  // import z Apple Zdraví: duplicity (podle externalId) se přeskočí, ruční záznamy se nepřepisují
  const importApple = ({ weights, heights, workouts }) => {
    const haveBody = new Set(body.map((b) => b.externalId).filter(Boolean))
    const manualWeightDays = new Set(body.filter((b) => b.weight > 0).map((b) => b.date))
    const haveEntries = new Set(entries.map((e) => e.externalId).filter(Boolean))

    const newWeights = weights.filter((w) => !haveBody.has(w.externalId) && !manualWeightDays.has(w.date))
    const newHeights = heights.filter((h) => !haveBody.has(h.externalId))
    const newWorkouts = workouts.filter((w) => !haveEntries.has(w.externalId))
    const total = weights.length + heights.length + workouts.length

    setBody((prev) => [
      ...prev,
      ...newWeights.map((w) => ({ ...w, source: 'apple', id: newId() })),
      ...newHeights.map((h) => ({ ...h, source: 'apple', id: newId() })),
    ])
    setEntries((prev) => [...prev, ...newWorkouts.map((w) => ({ ...w, type: 'exercise', source: 'apple', id: newId() }))])
    return {
      weights: newWeights.length,
      heights: newHeights.length,
      workouts: newWorkouts.length,
      skipped: total - newWeights.length - newHeights.length - newWorkouts.length,
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1>FitDeník</h1>
        <button className={`gear ${tab === 'settings' ? 'active' : ''}`} aria-label="Nastavení" aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => setTab('settings')}><Icon name="gear" size={22} /></button>
      </header>
      <main className="content">
        {tab === 'day' && (
          <DayView entries={entries} date={date} setDate={setDate} goal={goal} onDelete={deleteEntry} onAdd={startAdd} />
        )}
        {tab === 'add' && <AddEntry key={JSON.stringify(preset)} date={date} preset={preset} entries={entries} onSave={addEntry} />}
        {tab === 'week' && <WeekChart entries={entries} goal={goal} />}
        {tab === 'body' && <BodyView body={body} targetWeight={settings.targetWeight} onAdd={addBody} onDelete={deleteBody} />}
        {tab === 'analysis' && <Analysis entries={entries} body={body} goal={goal} targetWeight={settings.targetWeight} onPlan={(plan) => startAdd({ kind: 'exercise', plan })} />}
        {tab === 'settings' && (
          <Settings settings={settings} setSettings={setSettings} onImport={importApple} onClearData={() => { setEntries([]); setBody([]) }} />
        )}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => openTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
            <Icon name={t.icon} size={22} />
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
