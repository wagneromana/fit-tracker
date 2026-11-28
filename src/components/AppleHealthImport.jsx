import { useRef, useState } from 'react'
import { parseHealthExport } from '../lib/appleHealth.js'

export default function AppleHealthImport({ onImport }) {
  const input = useRef(null)
  const [progress, setProgress] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setResult(null)
    setProgress(0)
    try {
      const data = await parseHealthExport(file, setProgress)
      setResult(onImport(data))
    } catch (err) {
      setError(`Soubor se nepodařilo přečíst (${err.message}). Vyber rozbalený export.xml.`)
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className="card">
      <p className="hint">
        Naimportuje váhu, výšku a workouty z Apple Zdraví. Na iPhonu: Zdraví → profil (kulatá ikona vpravo nahoře) → Exportovat všechna data.
        Export rozbal (v aplikaci Soubory klepni na export.zip) a tady vyber soubor <code>export.xml</code>. Import můžeš kdykoli zopakovat, duplicity se přeskočí.
      </p>
      <input ref={input} type="file" accept=".xml,text/xml,application/xml" hidden onChange={pick} />
      <button className="primary full" disabled={progress != null} onClick={() => input.current.click()}>
        {progress != null ? `Zpracovávám… ${Math.round(progress * 100)} %` : '⌚ Importovat export.xml'}
      </button>
      {result && (
        <p className="hint ok" role="status">
          ✓ Přidáno: {result.weights} měření váhy, {result.heights} měření výšky, {result.workouts} workoutů
          {result.skipped > 0 && ` (${result.skipped} už v deníku bylo)`}.
        </p>
      )}
      {error && <p className="hint error" role="alert">{error}</p>}
    </div>
  )
}
