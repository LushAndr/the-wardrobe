import { X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { CATEGORIES, COLORS, MATERIALS, SEASONS, type Item } from '../data/model'
import { useWardrobe } from '../data/store'
import { ItemImage } from './Garment'
import { Modal } from './Modal'

export function ItemForm({ item, onClose }: { item: Item; onClose: () => void }) {
  const { items, save, toast } = useWardrobe()
  const [draft, setDraft] = useState(item)
  const change = (patch: Partial<Item>) => setDraft((d) => ({ ...d, ...patch }))

  const free = items.filter((i) => !i.category && i.id !== item.id && i.photos.length === 1 && !draft.photos.includes(i.photos[0]))
  const brands = [...new Set(items.map((i) => i.brand).filter(Boolean))]
  const materials = [...new Set([...MATERIALS, ...items.map((i) => i.material).filter(Boolean)])]

  function submit(e: FormEvent) {
    e.preventDefault()
    save('items', {
      ...draft, name: draft.name.trim(), brand: draft.brand.trim(), material: draft.material.trim(), size: draft.size.trim(),
    })
    toast('Сохранено на этом устройстве')
    onClose()
  }

  return (
    <Modal label="Описание вещи" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {draft.photos.length > 0 && (
          <fieldset>
            <legend>Фото</legend>
            <ul className="form-photos">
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
            </ul>
            <p className="hint">Первое фото главное: оно в каталоге и в луках. Нажмите на другое, чтобы поставить его первым.</p>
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
        <button className="btn primary wide">Сохранить</button>
      </form>
    </Modal>
  )
}
