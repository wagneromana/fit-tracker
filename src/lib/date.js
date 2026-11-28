// Lokální datum ve formátu YYYY-MM-DD (ne UTC, aby se den nelámal o půlnoci posunutě)
export function toDateKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromDateKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key, n) {
  const d = fromDateKey(key)
  d.setDate(d.getDate() + n)
  return toDateKey(d)
}

export function nowTime() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function formatDayLong(key) {
  return fromDateKey(key).toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function formatDayShort(key) {
  return fromDateKey(key).toLocaleDateString('cs-CZ', { weekday: 'short' })
}
