import { Search, SlidersHorizontal, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  activeCount, CATEGORIES, FACETS, facetLabel, matches, NO_FILTERS, plural, sortItems, SORTS, type Facet, type Sort,
} from '../data/model'
import { useWardrobe } from '../data/store'
import { Card } from '../ui/Card'
import { FilterPanel } from '../ui/FilterPanel'
import { Modal } from '../ui/Modal'

export function Catalog() {
  const { items, filters, setFilters } = useWardrobe()
  const [, setParams] = useSearchParams()
  const [open, setOpen] = useState(false)
  const shown = useMemo(() => sortItems(items.filter((i) => matches(i, filters)), filters.sort), [items, filters])
  const categories = Object.keys(CATEGORIES).filter((c) => items.some((i) => i.category === c))
  const tab = filters.category.length === 1 ? filters.category[0] : filters.category.length ? null : ''
  const active = activeCount(filters)
  const plain = !active && !filters.query && filters.sort === 'new'
  const count = plural(shown.length, 'вещь', 'вещи', 'вещей')

  const clear = () => setFilters((f) => ({ ...NO_FILTERS, sort: f.sort }))
  const drop = (facet: Facet, value: string) =>
    setFilters((f) => ({ ...f, [facet]: f[facet].filter((v) => v !== value) }))

  return (
    <>
      <header className="catalog-head">
        <h1>{tab ? CATEGORIES[tab].label : 'The Wardrobe'}</h1>
        <p aria-live="polite">{count}</p>
      </header>

      <div className="tabs" role="group" aria-label="Категории">
        {['', ...categories].map((c) => (
          <button key={c} type="button" aria-pressed={tab === c}
            onClick={() => setFilters((f) => ({ ...f, category: c ? [c] : [] }))}>
            {c ? CATEGORIES[c].label : 'Всё'}
            {tab === c && <motion.span className="tab-line" layoutId="tab-line" transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }} />}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <label className="search">
          <Search aria-hidden="true" />
          <input type="search" placeholder="Поиск" aria-label="Найти вещь" value={filters.query}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))} />
        </label>
        <button type="button" className="btn" onClick={() => setOpen(true)}>
          <SlidersHorizontal /> Фильтры{active > 0 && ` (${active})`}
        </button>
        <select className="sort" aria-label="Сортировка" value={filters.sort}
          onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value as Sort }))}>
          {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </div>

      {active > 0 && (
        <div className="chips applied">
          {FACETS.flatMap((facet) => filters[facet].map((v) => (
            <button key={facet + v} type="button" className="chip" aria-label={`Убрать фильтр: ${facetLabel(facet, v)}`} onClick={() => drop(facet, v)}>
              {facetLabel(facet, v)} <X />
            </button>
          )))}
          {filters.favorite && (
            <button type="button" className="chip" aria-label="Убрать фильтр: избранное" onClick={() => setFilters((f) => ({ ...f, favorite: false }))}>Избранное <X /></button>
          )}
          <button type="button" className="text-btn" onClick={clear}>Сбросить всё</button>
        </div>
      )}

      <ul className="grid">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((item, i) => <Card key={item.id} item={item} feature={plain && i === 0 && shown.length > 4} />)}
        </AnimatePresence>
      </ul>
      {!shown.length && (items.length ? (
        <div className="empty">
          <p>Под такие условия ничего не подходит.</p>
          <button type="button" className="btn" onClick={clear}>Показать все вещи</button>
        </div>
      ) : (
        <div className="empty">
          <p>Шкаф пока пуст.</p>
          <button type="button" className="btn primary" onClick={() => setParams({ edit: 'new' })}>Добавить вещь</button>
        </div>
      ))}

      <AnimatePresence>
        {open && (
          <Modal label="Фильтры" onClose={() => setOpen(false)} drawer>
            <FilterPanel />
            <div className="drawer-foot">
              <button type="button" className="btn primary wide" onClick={() => setOpen(false)}>Показать {count}</button>
              {active > 0 && <button type="button" className="text-btn" onClick={clear}>Сбросить всё</button>}
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </>
  )
}
