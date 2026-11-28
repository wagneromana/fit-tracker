import { addDays, fromDateKey, toDateKey } from '../lib/date.js'

const weekOf = (key) => {
  const dow = (fromDateKey(key).getDay() + 6) % 7 // pondělí = 0
  return Array.from({ length: 7 }, (_, i) => addDays(key, i - dow))
}

export default function WeekStrip({ date, setDate, hasData }) {
  const today = toDateKey()
  const days = weekOf(date)
  const month = fromDateKey(date).toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' })
  return (
    <div className="weekstrip">
      <div className="weekstrip-head">
        <h1 className="page-title">{date === today ? 'Dnes' : fromDateKey(date).toLocaleDateString('cs-CZ', { weekday: 'long' })}</h1>
        <div className="weekstrip-nav">
          <button aria-label="Předchozí týden" onClick={() => setDate(addDays(date, -7))}>‹</button>
          <span>{month}</span>
          <button aria-label="Další týden" onClick={() => setDate(addDays(date, 7))}>›</button>
        </div>
      </div>
      <div className="days" role="group" aria-label="Dny v týdnu">
        {days.map((d) => {
          const dt = fromDateKey(d)
          return (
            <button key={d} className={`day ${d === date ? 'sel' : ''} ${d === today ? 'today' : ''}`} aria-pressed={d === date} aria-label={dt.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => setDate(d)}>
              <span>{dt.toLocaleDateString('cs-CZ', { weekday: 'short' })}</span>
              <strong>{dt.getDate()}</strong>
              <i className={hasData(d) ? 'on' : ''} />
            </button>
          )
        })}
      </div>
      {date !== today && <button className="link" onClick={() => setDate(today)}>zpět na dnešek</button>}
    </div>
  )
}
