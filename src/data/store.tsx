import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DEMO_RAIL } from './demo'
import { checkKey, commit, fetchRemote, type NewPhoto, type RawList, type Remote } from './github'
import { NO_FILTERS, type Filters, type Item, type Wardrobe } from './model'
import { builtIn, fromRemote, isDemo, photoOf, showPhoto, withNewPhotos } from './repo'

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
function prune(changes: Changes, published: Wardrobe): Changes {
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

function merge<T extends Table>(table: T, changes: Changes, published: Wardrobe): Row<T>[] {
  const own = changes[table] as Record<string, Row<T> | null>
  const base = published[table] as Row<T>[]
  const ids = new Set(base.map((r) => r.id))
  const added = Object.values(own).filter((r): r is Row<T> => r !== null && !ids.has(r.id)).reverse()
  return [...added, ...base.flatMap((r) => (r.id in own ? own[r.id] ?? [] : r) as Row<T> | [])]
}

const EMPTY: Changes = { items: {}, outfits: {}, capsules: {} }
type State = { base: Wardrobe; changes: Changes }
const withChanges = (s: State, change: (c: Changes) => Changes): State => ({ ...s, changes: prune(change(s.changes), s.base) })
const withBase = (s: State, base: Wardrobe): State => ({ base, changes: prune(s.changes, base) })

/** Правки, которые можно записать в wardrobe.json. Вещь без категории ещё не описана, её туда не пишем. */
const ready = (c: Changes): Changes => ({
  ...c, items: Object.fromEntries(Object.entries(c.items).filter(([, row]) => row === null || row.category)),
})
const count = (c: Changes) => TABLES.reduce((n, t) => n + Object.keys(c[t]).length, 0)

/** Накладывает правки на список из репозитория, не трогая остальные строки. */
function applyTo(list: RawList, changes: Changes): RawList {
  const out = { ...list }
  for (const table of TABLES) {
    const own = changes[table] as Record<string, unknown>
    const rows = (list[table] ?? []) as { id?: unknown }[]
    const known = new Set(rows.map((r) => r.id))
    const added = Object.entries(own).filter(([id, row]) => row !== null && !known.has(id)).map(([, row]) => row).reverse()
    out[table] = [...added, ...rows.flatMap((r) => (typeof r.id === 'string' && r.id in own ? own[r.id] ?? [] : r))] as never
  }
  return out
}

function firstState(): State {
  // С ключом начинаем с последнего известного состояния репозитория: оно новее, чем собранный сайт.
  const remote = !isDemo && read<string>('key', '') ? read<Remote | null>('remote', null) : null
  const base = remote ? fromRemote(remote) : builtIn()
  return { base, changes: prune(read('changes', EMPTY), base) }
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

function useStore() {
  const [state, setState] = useState(firstState)
  const { base, changes } = state
  const [railIds, setRailIds] = useState<string[]>(() => read('rail', isDemo ? DEMO_RAIL : []))
  const [toastText, toast] = useState('')
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [key, setKey] = useState(() => read('key', ''))
  const [syncError, setSyncError] = useState('')
  const [saving, setSaving] = useState(0)
  const latest = useRef(changes)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  useEffect(() => {
    latest.current = changes
    if (!write('changes', changes)) toast('Браузер не даёт сохранить изменения на этом устройстве')
  }, [changes])
  useEffect(() => { write('rail', railIds) }, [railIds])
  useEffect(() => {
    if (!toastText) return
    const t = setTimeout(() => toast(''), 4000)
    return () => clearTimeout(t)
  }, [toastText])

  /** Всё общение с GitHub идёт по очереди, чтобы сохранения не мешали друг другу. */
  const inTurn = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(job, job)
    queue.current = run.catch(() => {})
    return run
  }, [])

  const accept = useCallback((remote: Remote, sent?: Changes) => {
    write('remote', remote)
    const next = fromRemote(remote)
    setState((s) => {
      // Отправленное убираем, но только если его не успели изменить снова.
      const left = { ...s.changes }
      if (sent) {
        for (const t of TABLES) {
          left[t] = Object.fromEntries(Object.entries(s.changes[t])
            .filter(([id, row]) => !(id in sent[t]) || JSON.stringify(row) !== JSON.stringify(sent[t][id]))) as never
        }
      }
      return withBase({ ...s, changes: left }, next)
    })
  }, [])

  /** Записывает на GitHub все правки этого устройства и, если нужно, вещь с новыми фото или удаление вещи. */
  const publish = useCallback((token: string, extra: { item?: Item; photos?: NewPhoto[]; remove?: Item } = {}) => {
    setSaving((n) => n + 1)
    return inTurn(async () => {
      const sent = ready(latest.current)
      if (extra.item) sent.items = { ...sent.items, [extra.item.id]: extra.item }
      if (extra.remove) sent.items = { ...sent.items, [extra.remove.id]: null }
      const title = extra.remove ? `Удалено: ${extra.remove.name}` : extra.item ? `Вещь: ${extra.item.name}` : 'Обновление гардероба'
      const remote = await commit(token, title, {
        add: extra.photos ?? [], remove: extra.remove?.photos ?? [], edit: (list) => applyTo(list, sent),
      })
      // Свои фото показываем сразу из памяти, не дожидаясь GitHub.
      extra.photos?.forEach((p) => showPhoto(p.name, URL.createObjectURL(p.data)))
      accept(remote, sent)
      setSyncError('')
    }).finally(() => setSaving((n) => n - 1))
  }, [accept, inTurn])

  const waiting = count(ready(changes))
  // С ключом луки, капсулы и правки уходят на GitHub сами, через пару секунд после последнего изменения.
  useEffect(() => {
    if (!key || isDemo || !waiting) return
    const t = setTimeout(() => publish(key).catch((e) => setSyncError(messageOf(e))), 2500)
    return () => clearTimeout(t)
  }, [key, changes, waiting, publish])

  // Подхватываем то, что сохранили с другого устройства.
  useEffect(() => {
    if (!key || isDemo) return
    let last = 0
    const refresh = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 30_000) return
      last = Date.now()
      inTurn(async () => accept(await fetchRemote(key))).catch((e) => setSyncError(messageOf(e)))
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [key, accept, inTurn])

  const data: Wardrobe = useMemo(() => ({
    items: withNewPhotos(merge('items', changes, base)), outfits: merge('outfits', changes, base), capsules: merge('capsules', changes, base),
  }), [changes, base])
  const byId = useMemo(() => new Map(data.items.map((i) => [i.id, i])), [data.items])
  const rail = useMemo(() => railIds.flatMap((id) => byId.get(id) ?? []), [railIds, byId])

  const actions = useMemo(() => ({
    save: <T extends Table>(table: T, row: Row<T>) =>
      setState((s) => withChanges(s, (c) => ({ ...c, [table]: { ...c[table], [row.id]: row } }))),
    remove: (table: 'outfits' | 'capsules', id: string) =>
      setState((s) => withChanges(s, (c) => ({ ...c, [table]: { ...c[table], [id]: null } }))),
    toggleRail: (id: string) =>
      setRailIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])),
    clearRail: () => setRailIds([]),
    toast,
    setFilters,
    connect: async (token: string) => {
      await checkKey(token)
      if (!write('key', token)) throw new Error('Браузер не даёт запомнить ключ. Отключите приватный режим.')
      setSyncError('')
      setKey(token)
    },
    disconnect: () => {
      write('key', '')
      setKey('')
      setSyncError('')
    },
  }), [])

  const online = {
    /** Можно ли сохранять на GitHub прямо отсюда. */
    connected: !!key && !isDemo,
    saving: saving > 0,
    syncError,
    retry: () => { publish(key).catch((e) => setSyncError(messageOf(e))) },
    saveWithPhotos: (item: Item, photos: NewPhoto[]) => publish(key, { item, photos }),
    removeItem: (item: Item) => publish(key, { remove: item }),
  }
  return { ...data, byId, rail, unpublished: count(changes), waiting, toastText, filters, ...actions, ...online }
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
