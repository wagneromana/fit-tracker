// Import z exportu Apple Zdraví (Zdraví → profil → Exportovat všechna data → export.zip → rozbalit → export.xml).
// Soubor mívá stovky MB, proto se čte po částech a hledají se jen potřebné záznamy.

const WORKOUT_NAMES = {
  Running: 'Běh', Walking: 'Chůze', Hiking: 'Turistika', Cycling: 'Kolo', Swimming: 'Plavání',
  Yoga: 'Jóga', Pilates: 'Pilates', HighIntensityIntervalTraining: 'HIIT', Rowing: 'Veslování',
  Elliptical: 'Eliptical', FunctionalStrengthTraining: 'Posilování', TraditionalStrengthTraining: 'Posilování',
  CoreTraining: 'Core', Dance: 'Tanec', Tennis: 'Tenis', Badminton: 'Badminton', Climbing: 'Lezení',
  StairClimbing: 'Schody', MixedCardio: 'Kardio', Cooldown: 'Protažení', FlexibilityTraining: 'Protažení',
}

const ATTR = /(\w+)="([^"]*)"/g
const parseAttrs = (s) => {
  const o = {}
  for (const m of s.matchAll(ATTR)) o[m[1]] = m[2]
  return o
}

const dateOf = (s) => s.slice(0, 10)
const timeOf = (s) => s.slice(11, 16)

const toKg = (v, unit) => (unit === 'lb' ? v * 0.45359237 : unit === 'g' ? v / 1000 : v)
const toCm = (v, unit) => (unit === 'm' ? v * 100 : unit === 'in' ? v * 2.54 : unit === 'ft' ? v * 30.48 : v)
const toMin = (v, unit) => (unit === 'sec' || unit === 's' ? v / 60 : unit === 'hr' || unit === 'h' ? v * 60 : v)
const toKcal = (v, unit) => (unit === 'kJ' ? v / 4.184 : v)

function workoutFrom(block) {
  const head = block.match(/^<Workout\b([^>]*?)\/?>/)
  if (!head) return null
  const a = parseAttrs(head[1])
  if (!a.startDate) return null
  let kcal = a.totalEnergyBurned ? toKcal(Number(a.totalEnergyBurned), a.totalEnergyBurnedUnit) : null
  if (kcal == null) {
    // novější iOS dává energii do potomka WorkoutStatistics
    const st = block.match(/<WorkoutStatistics\b[^>]*ActiveEnergyBurned[^>]*>/)
    if (st) {
      const s = parseAttrs(st[0])
      if (s.sum) kcal = toKcal(Number(s.sum), s.unit)
    }
  }
  const type = (a.workoutActivityType || '').replace('HKWorkoutActivityType', '')
  const minutes = toMin(Number(a.duration) || 0, a.durationUnit)
  return {
    name: WORKOUT_NAMES[type] || 'Jiné',
    duration: Math.max(1, Math.round(minutes)),
    calories: Math.round(kcal || 0),
    date: dateOf(a.startDate),
    time: timeOf(a.startDate),
    externalId: `apple:workout:${a.startDate}:${type}`,
  }
}

export async function parseHealthExport(file, onProgress = () => {}) {
  const weights = new Map() // date -> kg (poslední záznam dne)
  const heights = new Map() // date -> cm
  const workouts = []

  const recordRe = /<Record\b[^>]*type="HKQuantityTypeIdentifier(BodyMass|Height)"[^>]*\/>/g
  const workoutRe = /<Workout\b[^>]*\/>|<Workout\b[^>]*>[\s\S]*?<\/Workout>/g

  const reader = file.stream().getReader()
  const decoder = new TextDecoder('utf-8')
  let buf = ''
  let read = 0

  const scan = (final) => {
    let lastEnd = 0
    for (const m of buf.matchAll(recordRe)) {
      lastEnd = Math.max(lastEnd, m.index + m[0].length)
      const a = parseAttrs(m[0])
      const v = Number(a.value)
      if (!a.startDate || !(v > 0)) continue
      const d = dateOf(a.startDate)
      if (m[1] === 'BodyMass') weights.set(d, { kg: toKg(v, a.unit), at: a.startDate })
      else heights.set(d, toCm(v, a.unit))
    }
    for (const m of buf.matchAll(workoutRe)) {
      lastEnd = Math.max(lastEnd, m.index + m[0].length)
      const w = workoutFrom(m[0])
      if (w) workouts.push(w)
    }
    if (final) { buf = ''; return }
    // zbytek ořízneme, ale rozpracovaný záznam na konci necháme na další část
    let cut = Math.max(lastEnd, buf.length - 16)
    for (const tag of ['<Record ', '<Workout ']) {
      const i = buf.lastIndexOf(tag)
      if (i >= lastEnd && i < cut) cut = i
    }
    buf = buf.slice(cut)
  }

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    read += value.length
    buf += decoder.decode(value, { stream: true })
    scan(false)
    onProgress(Math.min(1, read / file.size))
  }
  buf += decoder.decode()
  scan(true)
  onProgress(1)

  return {
    weights: [...weights].sort(([a], [b]) => a.localeCompare(b)).map(([date, w]) => ({ date, weight: Math.round(w.kg * 10) / 10, externalId: `apple:weight:${date}` })),
    heights: [...heights].sort(([a], [b]) => a.localeCompare(b)).map(([date, h]) => ({ date, height: Math.round(h * 10) / 10, externalId: `apple:height:${date}` })),
    workouts,
  }
}
