import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEMO_RAIL } from './demo'
import { NO_FILTERS, type Filters, type Wardrobe } from './model'
import { isDemo, photoOf, published, withNewPhotos } from './repo'

const TABLES = ['items', 'outfits', 'capsules'] as const
type Table = (typeof TABLES)[number]
type Row<T extends Table> = Wardrobe[T][number]
/** Правки этого устройства поверх опубликованного: id → новая версия, null = удалено. */
type Changes = { [T in Table]: Record<string, Row<T> | null> }

// У примера свои ключи, чтобы игра с ним не попала в настоящий гардероб.
const PREFIX = isDemo ? 'garderob-demo' : 'garderob'

function read<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(`${PREFIX}-${key}`)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(`${PREFIX}-${key}`, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** Убирает правки, которые уже опубликованы или больше ни к чему не относятся. */
function prune(changes: Changes): Changes {
  const clean = <T extends Table>(table: T) => {
    const base = new Map((published[table] as Row<T>[]).map((r) => [r.id, JSON.stringify(r)]))
    return Object.fromEntries(Object.entries(changes[table] ?? {}).filter(([id, row]) => {
      if (row === null) return base.has(id)
      if (!isDemo && table === 'items' && !(row as Row<'items'>).photos?.some(photoOf)) return false // фото удалили из папки
      return base.get(id) !== JSON.stringify(row)
    })) as Changes[T]
  }
  return { items: clean('items'), outfits: clean('outfits'), capsules: clean('capsules') }
}

function merge<T extends Table>(table: T, changes: Changes): Row<T>[] {
  const own = changes[table] as Record<string, Row<T> | null>
  const base = published[table] as Row<T>[]
  const ids = new Set(base.map((r) => r.id))
  const added = Object.values(own).filter((r): r is Row<T> => r !== null && !ids.has(r.id)).reverse()
  return [...added, ...base.flatMap((r) => (r.id in own ? own[r.id] ?? [] : r) as Row<T> | [])]
}

function useStore() {
  const [changes, setChanges] = useState(() => prune(read('changes', { items: {}, outfits: {}, capsules: {} })))
  const [railIds, setRailIds] = useState<string[]>(() => read('rail', isDemo ? DEMO_RAIL : []))
  const [toastText, toast] = useState('')
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)

  useEffect(() => {
    if (!write('changes', changes)) toast('Браузер не даёт сохранить изменения на этом устройстве')
  }, [changes])
  useEffect(() => { write('rail', railIds) }, [railIds])
  useEffect(() => {
    if (!toastText) return
    const t = setTimeout(() => toast(''), 4000)
    return () => clearTimeout(t)
  }, [toastText])

  const data: Wardrobe = useMemo(() => ({
    items: withNewPhotos(merge('items', changes)), outfits: merge('outfits', changes), capsules: merge('capsules', changes),
  }), [changes])
  const byId = useMemo(() => new Map(data.items.map((i) => [i.id, i])), [data.items])
  const rail = useMemo(() => railIds.flatMap((id) => byId.get(id) ?? []), [railIds, byId])

  const actions = useMemo(() => ({
    save: <T extends Table>(table: T, row: Row<T>) =>
      setChanges((c) => prune({ ...c, [table]: { ...c[table], [row.id]: row } })),
    remove: (table: 'outfits' | 'capsules', id: string) =>
      setChanges((c) => prune({ ...c, [table]: { ...c[table], [id]: null } })),
    toggleRail: (id: string) =>
      setRailIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])),
    clearRail: () => setRailIds([]),
    toast,
    setFilters,
  }), [])

  const unpublished = TABLES.reduce((n, t) => n + Object.keys(changes[t]).length, 0)
  return { ...data, byId, rail, unpublished, toastText, filters, ...actions }
}

const Context = createContext<ReturnType<typeof useStore> | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  return <Context value={useStore()}>{children}</Context>
}

export function useWardrobe() {
  const store = useContext(Context)
  if (!store) throw new Error('useWardrobe используется вне StoreProvider')
  return store
}
