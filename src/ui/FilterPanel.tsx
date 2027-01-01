import { useMemo } from 'react'
import { CATEGORIES, COLORS, FACETS, facetLabel, facetValues, matches, SEASONS, type Facet } from '../data/model'
import { useWardrobe } from '../data/store'

const TITLES: Record<Facet, string> = {
  category: 'Категория', color: 'Цвет', material: 'Материал', brand: 'Бренд', seasons: 'Сезон',
}
const FIXED_ORDER: Partial<Record<Facet, string[]>> = {
  category: Object.keys(CATEGORIES), color: Object.keys(COLORS), seasons: Object.keys(SEASONS),
}

/** Показывает только те значения, которые есть в шкафу, и сколько вещей даст каждое. */
export function FilterPanel() {
  const { items, filters, setFilters } = useWardrobe()

  const facets = useMemo(() => FACETS.map((facet) => {
    const counts = new Map<string, number>()
    for (const item of items) {
      const hit = matches(item, filters, facet) ? 1 : 0
      for (const v of facetValues(item, facet)) counts.set(v, (counts.get(v) ?? 0) + hit)
    }
    for (const v of filters[facet]) if (!counts.has(v)) counts.set(v, 0)
    const order = FIXED_ORDER[facet]
    const values = [...counts].sort(([a], [b]) => order ? order.indexOf(a) - order.indexOf(b) : a.localeCompare(b, 'ru'))
    return { facet, values }
  }), [items, filters])

  const toggle = (facet: Facet, value: string) => setFilters((f) => ({
    ...f, [facet]: f[facet].includes(value) ? f[facet].filter((v) => v !== value) : [...f[facet], value],
  }))

  return (
    <div className="filters">
      <label className="check">
        <input type="checkbox" checked={filters.favorite}
          onChange={(e) => setFilters((f) => ({ ...f, favorite: e.target.checked }))} />
        Только избранное
      </label>
      {facets.map(({ facet, values }) => values.length > 0 && (
        <fieldset key={facet}>
          <legend>{TITLES[facet]}</legend>
          <div className={facet === 'color' ? 'swatches' : 'chips'}>
            {values.map(([value, count]) => {
              const on = filters[facet].includes(value)
              const label = facetLabel(facet, value)
              return facet === 'color' ? (
                <button key={value} type="button" className="swatch" aria-pressed={on} disabled={!count && !on}
                  title={`${label}: ${count}`} aria-label={`${label}, ${count}`}
                  style={{ background: COLORS[value]?.css }} onClick={() => toggle(facet, value)} />
              ) : (
                <button key={value} type="button" className="chip" aria-pressed={on} disabled={!count && !on}
                  onClick={() => toggle(facet, value)}>
                  {label} <small>{count}</small>
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
    </div>
  )
}
