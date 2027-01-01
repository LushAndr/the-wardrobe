import { ClipboardPaste, ImagePlus, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CATEGORIES, COLORS, MATERIALS, SEASONS, type Item } from '../data/model'
import type { NewPhoto } from '../data/github'
import { preparePhoto } from '../data/newPhoto'
import { toItem } from '../data/repo'
import { useWardrobe } from '../data/store'
import { DeleteButton } from './DeleteButton'
import { ItemImage } from './Garment'
import { Modal } from './Modal'

export const newItem = (): Item => ({ ...toItem(`item-${crypto.randomUUID().slice(0, 8)}`), name: '', photos: [] })

type Added = NewPhoto & { url: string }
const isCutout = (p: NewPhoto) => p.data.type === 'image/png'

/** Фото, которые выбрали только что и ещё не отправили. */
function useNewPhotos() {
  const [added, setAdded] = useState<Added[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const urls = useRef<string[]>([])
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])

  async function add(files: Iterable<Blob>) {
    setError('')
    setLoading(true)
    try {
      for (const file of files) { // по одному: на телефоне несколько больших снимков сразу не поместятся в память
        const photo = await preparePhoto(file)
        const url = URL.createObjectURL(photo.data)
        urls.current.push(url)
        setAdded((list) => [...list, { ...photo, url }])
      }
    } catch (e) {
      setError((e as Error).message)
    }
    setLoading(false)
  }
  async function paste() {
    try {
      const found: Blob[] = []
      for (const entry of await navigator.clipboard.read()) {
        const type = entry.types.find((t) => t === 'image/png') ?? entry.types.find((t) => t.startsWith('image/'))
        if (type) found.push(await entry.getType(type))
      }
      if (found.length) await add(found)
      else setError('В буфере нет картинки. В «Фото» удерживайте палец на вещи и нажмите «Скопировать».')
    } catch {
      setError('Вставить не получилось: браузер не дал доступ к буферу.')
    }
  }
  return { added, setAdded, error, loading, add, paste }
}

export function ItemForm({ item, onClose, onKey }: { item: Item; onClose: () => void; onKey?: () => void }) {
  const { items, save, toast, connected, saveWithPhotos, removeItem, byId } = useWardrobe()
  const { added, setAdded, error, loading, add, paste } = useNewPhotos()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const navigate = useNavigate()
  const isNew = !byId.has(item.id)
  const [draft, setDraft] = useState(item)
  const change = (patch: Partial<Item>) => setDraft((d) => ({ ...d, ...patch }))

  const free = items.filter((i) => !i.category && i.id !== item.id && i.photos.length === 1 && !draft.photos.includes(i.photos[0]))
  const brands = [...new Set(items.map((i) => i.brand).filter(Boolean))]
  const materials = [...new Set([...MATERIALS, ...items.map((i) => i.material).filter(Boolean)])]

  async function send(job: () => Promise<void>, done: string, leave = onClose) {
    setBusy(true)
    setFailed('')
    try {
      await job()
      toast(done)
      leave()
    } catch (e) {
      setFailed((e as Error).message)
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const row = {
      ...draft, name: draft.name.trim(), brand: draft.brand.trim(), material: draft.material.trim(), size: draft.size.trim(),
      photos: [...draft.photos, ...added.map((p) => p.name)],
    }
    if (!row.photos.length) return setFailed('Добавьте хотя бы одно фото.')
    if (added.length) return void send(() => saveWithPhotos(row, added), 'Сохранено на GitHub')
    save('items', row)
    toast(connected ? 'Сохранено' : 'Сохранено на этом устройстве')
    onClose()
  }

  return (
    <Modal label={isNew ? 'Новая вещь' : 'Описание вещи'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {(draft.photos.length > 0 || connected) && (
          <fieldset>
            <legend>Фото</legend>
            {draft.photos.length > 0 && <ul className="form-photos">
              {draft.photos.map((p, i) => (
                <li key={p}>
                  <button type="button" className="thumb" aria-pressed={i === 0} aria-label={i ? `Сделать главным фото ${i + 1}` : 'Главное фото'}
                    onClick={() => change({ photos: [p, ...draft.photos.filter((x) => x !== p)] })}><ItemImage item={draft} index={i} /></button>
                  {draft.photos.length > 1 && (
                    <button type="button" className="icon-btn thumb-x" aria-label={`Убрать фото ${i + 1}`}
                      onClick={() => change({ photos: draft.photos.filter((x) => x !== p) })}><X /></button>
                  )}
                </li>
              ))}
            </ul>}
            {draft.photos.length > 1 && <p className="hint">Первое фото главное: оно в каталоге и в луках. Нажмите на другое, чтобы поставить его первым.</p>}
            {added.length > 0 && (
              <ul className="form-photos new">
                {added.map((p, i) => (
                  <li key={p.name}>
                    <div className="thumb">
                      {isCutout(p) ? <span className="photo studio"><img src={p.url} alt={`Новое фото ${i + 1}`} /></span>
                        : <img className="photo" src={p.url} alt={`Новое фото ${i + 1}`} />}
                    </div>
                    <button type="button" className="icon-btn thumb-x" aria-label={`Убрать новое фото ${i + 1}`} disabled={busy}
                      onClick={() => setAdded((list) => list.filter((x) => x !== p))}><X /></button>
                  </li>
                ))}
              </ul>
            )}
            {connected && (
              <>
                <div className="photo-actions">
                  <label className="btn"><ImagePlus /> {loading ? 'Готовлю…' : 'Выбрать фото'}
                    <input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={busy || loading}
                      onChange={(e) => { add([...e.target.files ?? []]); e.target.value = '' }} />
                  </label>
                  {'clipboard' in navigator && 'read' in navigator.clipboard && (
                    <button type="button" className="btn" onClick={paste} disabled={busy || loading}><ClipboardPaste /> Вставить</button>
                  )}
                </div>
                {error && <p className="error" role="alert">{error}</p>}
                <p className="hint">{added.some((p) => !isCutout(p))
                  ? 'У этого фото свой фон, поэтому серого не будет. В «Фото» на айфоне удерживайте палец на вещи, нажмите «Скопировать», а здесь «Вставить».'
                  : 'Чтобы вещь встала на серый фон: в «Фото» на айфоне удерживайте на ней палец, нажмите «Скопировать», а здесь «Вставить».'}</p>
              </>
            )}
            {free.length > 0 && (
              <>
                <p className="form-sub">Добавить из новых фото</p>
                <ul className="form-photos">
                  {free.map((f) => (
                    <li key={f.id}>
                      <button type="button" className="thumb" aria-label={`Добавить фото ${f.photos[0]}`}
                        onClick={() => change({ photos: [...draft.photos, f.photos[0]] })}><ItemImage item={f} /></button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </fieldset>
        )}
        <label className="field">Название
          <input required maxLength={80} value={draft.name} onChange={(e) => change({ name: e.target.value })} placeholder="Синие джинсы" />
        </label>
        <label className="field">Категория
          <select required value={draft.category} onChange={(e) => change({ category: e.target.value })}>
            <option value="" disabled>Выберите</option>
            {Object.entries(CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
          </select>
        </label>
        <fieldset>
          <legend>Цвет{draft.color && `: ${COLORS[draft.color].label.toLowerCase()}`}</legend>
          <div className="swatches">
            {Object.entries(COLORS).map(([k, c]) => (
              <button key={k} type="button" className="swatch" style={{ background: c.css }} title={c.label}
                aria-label={c.label} aria-pressed={draft.color === k} onClick={() => change({ color: k })} />
            ))}
          </div>
        </fieldset>
        <div className="field-row">
          <label className="field">Материал
            <input list="materials" maxLength={40} value={draft.material} onChange={(e) => change({ material: e.target.value })} />
          </label>
          <label className="field">Бренд
            <input list="brands" maxLength={40} value={draft.brand} onChange={(e) => change({ brand: e.target.value })} />
          </label>
          <label className="field">Размер
            <input maxLength={12} value={draft.size} onChange={(e) => change({ size: e.target.value })} />
          </label>
        </div>
        <datalist id="materials">{materials.map((m) => <option key={m} value={m} />)}</datalist>
        <datalist id="brands">{brands.map((b) => <option key={b} value={b} />)}</datalist>
        <fieldset>
          <legend>Сезон</legend>
          <div className="chips">
            {Object.entries(SEASONS).map(([k, label]) => {
              const on = draft.seasons.includes(k)
              return (
                <button key={k} type="button" className="chip" aria-pressed={on}
                  onClick={() => change({ seasons: on ? draft.seasons.filter((s) => s !== k) : [...draft.seasons, k] })}>{label}</button>
              )
            })}
          </div>
        </fieldset>
        <label className="field">Заметки
          <textarea rows={2} maxLength={500} value={draft.notes} onChange={(e) => change({ notes: e.target.value })} />
        </label>
        {failed && <p className="error" role="alert">{failed}</p>}
        <button className="btn primary wide" disabled={busy || loading}>{busy ? 'Сохраняю на GitHub…' : 'Сохранить'}</button>
        {connected && (!isNew || onKey) && (
          <div className="form-foot">
            {!isNew && !busy && <DeleteButton label="Удалить вещь" onDelete={() => send(() => removeItem(item), 'Вещь удалена', () => navigate('/', { replace: true }))} />}
            {onKey && <button type="button" className="text-btn" onClick={onKey}>Подключение к GitHub</button>}
          </div>
        )}
      </form>
    </Modal>
  )
}
