import { useEffect, useState } from 'react'
import { lookupBarcode, searchFoods } from '../lib/foodDb.js'
import BarcodeScanner from './BarcodeScanner.jsx'

const k = (n) => Math.round(n).toLocaleString('cs-CZ')

export default function FoodSearch({ onPick }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [scanning, setScanning] = useState(false)
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const text = q.trim()
    if (text.length < 3) return
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      setStatus('loading')
      try {
        setResults(await searchFoods(text, ctrl.signal))
        setStatus('done')
      } catch (e) {
        if (e.name !== 'AbortError') setStatus('error')
      }
    }, 350)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [q])

  const pick = (food) => { onPick(food); setQ(''); setResults([]); setMsg('') }

  const byCode = async (value) => {
    const c = value.replace(/\D/g, '')
    if (c.length < 8) { setMsg('Čárový kód má 8 až 13 číslic.'); return }
    setMsg('Hledám…')
    try {
      const food = await lookupBarcode(c)
      if (food) { setCode(''); pick(food) } else setMsg(`Kód ${c} není v databázi. Zadej jídlo ručně níže.`)
    } catch {
      setMsg('Databázi se nepodařilo zavolat. Zkontroluj připojení.')
    }
  }

  return (
    <div className="food-search">
      <label>Vyhledat potravinu
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); if (e.target.value.trim().length < 3) { setResults([]); setStatus('idle') } }} placeholder="značka nebo název, např. Milka, Activia" autoComplete="off" />
      </label>
      {status === 'loading' && <p className="hint">Hledám…</p>}
      {status === 'error' && <p className="hint error">Hledání se nepovedlo. Zkontroluj připojení, nebo zadej jídlo ručně.</p>}
      {status === 'done' && results.length === 0 && <p className="hint">Nic nenalezeno. Zkus jiný název, nebo jídlo zadej ručně.</p>}
      {results.length > 0 && (
        <ul className="results">
          {results.map((r) => (
            <li key={r.code}>
              <button type="button" onClick={() => pick(r)}>
                <span className="r-main"><strong>{r.name}</strong><small>{r.brand}</small></span>
                <span className="r-kcal">{k(r.kcal)}<small>kcal/100 g</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="barcode-row">
        <button type="button" className="scan-btn" onClick={() => setScanning(true)}>📷 Skenovat kód</button>
        <input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="nebo zadej kód" aria-label="Čárový kód"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); byCode(code) } }} />
        <button type="button" className="scan-btn" disabled={!code} onClick={() => byCode(code)}>Najít</button>
      </div>
      {msg && <p className="hint" role="status">{msg}</p>}
      <p className="hint credit">Data: Open Food Facts. Hodnoty zadávají uživatelé, ověř je na obalu.</p>
      {scanning && <BarcodeScanner onClose={() => setScanning(false)} onDetect={(c) => { setScanning(false); byCode(c) }} />}
    </div>
  )
}
