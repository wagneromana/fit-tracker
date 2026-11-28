// Open Food Facts (volná databáze potravin, bez klíče). Posílá se jen hledaný text / čárový kód.
const FIELDS = 'code,product_name,brands,nutriments,serving_quantity,serving_size'

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0)

function normalize(p) {
  const n = p.nutriments || {}
  let kcal = n['energy-kcal_100g']
  if (kcal == null && n['energy-kj_100g'] != null) kcal = n['energy-kj_100g'] / 4.184
  if (!p.product_name || kcal == null) return null
  const brand = Array.isArray(p.brands) ? p.brands[0] : (p.brands || '').split(',')[0].trim()
  return {
    code: p.code,
    name: p.product_name,
    brand: brand || '',
    kcal: num(kcal),
    protein: num(n.proteins_100g),
    carbs: num(n.carbohydrates_100g),
    fat: num(n.fat_100g),
    serving: num(p.serving_quantity) || 0, // g v jedné porci, pokud ji výrobce uvádí
  }
}

export async function searchFoods(query, signal) {
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(query)}&page_size=20&fields=${FIELDS}&langs=cs`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Hledání selhalo (${res.status})`)
  const data = await res.json()
  return (data.hits || []).map(normalize).filter(Boolean).slice(0, 12)
}

export async function lookupBarcode(code, signal) {
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`, { signal })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Hledání selhalo (${res.status})`)
  const data = await res.json()
  return data.product ? normalize(data.product) : null
}
