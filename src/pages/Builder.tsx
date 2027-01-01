import { ArrowLeft, BringToFront, ImageDown, Minus, Plus, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { byLayer, CATEGORIES, placeOnCanvas, type Outfit, type Piece } from '../data/model'
import { renderOutfit, savePicture } from '../data/outfitImage'
import { useWardrobe } from '../data/store'
import { DeleteButton } from '../ui/DeleteButton'
import { ItemImage } from '../ui/Garment'
import { pieceStyle } from '../ui/OutfitView'

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export function Builder() {
  const { id } = useParams()
  const { outfits } = useWardrobe()
  const outfit = outfits.find((o) => o.id === id)
  if (id && !outfit) {
    return <div className="empty"><p>Такого лука нет. Возможно, он удалён.</p><Link viewTransition className="btn" to="/outfits">Ко всем лукам</Link></div>
  }
  return <Editor key={id ?? 'new'} outfit={outfit} />
}

function Editor({ outfit }: { outfit?: Outfit }) {
  const { items, byId, rail, save, remove: removeRow, toast } = useWardrobe()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [pieces, setPieces] = useState<Piece[]>(() =>
    outfit ? outfit.pieces.filter((p) => byId.has(p.itemId))
      : params.get('from') === 'rail' ? [...rail].sort(byLayer).map(placeOnCanvas) : [])
  const [name, setName] = useState(outfit?.name ?? '')
  const [selected, setSelected] = useState<string | null>(null)
  const [category, setCategory] = useState('')
  const canvas = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null)

  const update = (itemId: string, fn: (p: Piece) => Piece) =>
    setPieces((list) => list.map((p) => (p.itemId === itemId ? fn(p) : p)))
  const move = (itemId: string, x: number, y: number) =>
    update(itemId, (p) => ({ ...p, x: clamp(x, 0, 1), y: clamp(y, 0, 1) }))
  const resize = (itemId: string, factor: number) =>
    update(itemId, (p) => ({ ...p, scale: clamp(p.scale * factor, 0.3, 2.2) }))
  const remove = (itemId: string) => {
    setPieces((list) => list.filter((p) => p.itemId !== itemId))
    setSelected(null)
  }

  const at = (e: PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect()
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height }
  }
  const onDown = (e: PointerEvent, p: Piece) => {
    const { x, y } = at(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: p.itemId, dx: p.x - x, dy: p.y - y }
    setSelected(p.itemId)
  }
  const onMove = (e: PointerEvent) => {
    if (!drag.current) return
    const { x, y } = at(e)
    move(drag.current.id, x + drag.current.dx, y + drag.current.dy)
  }
  const onKey = (e: KeyboardEvent, p: Piece) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (step) move(p.itemId, p.x + step[0] * 0.02, p.y + step[1] * 0.02)
    else if (e.key === 'Delete' || e.key === 'Backspace') remove(p.itemId)
    else if (e.key === '+' || e.key === '=') resize(p.itemId, 1.1)
    else if (e.key === '-') resize(p.itemId, 1 / 1.1)
    else return
    e.preventDefault()
  }

  function saveOutfit() {
    save('outfits', {
      id: outfit?.id ?? crypto.randomUUID(), name: name.trim() || 'Лук без названия', pieces,
      createdAt: outfit?.createdAt ?? new Date().toISOString(),
    })
    toast('Лук сохранён')
    navigate('/outfits', { viewTransition: true })
  }

  async function savePhoto() {
    try {
      await savePicture(await renderOutfit(canvas.current!, pieces), name)
    } catch (e) {
      toast(`Не удалось сохранить картинку: ${(e as Error).message}`)
    }
  }

  const categories = Object.keys(CATEGORIES).filter((c) => items.some((i) => i.category === c))
  const choices = items.filter((i) => !category || i.category === category)
  const current = pieces.find((p) => p.itemId === selected)

  return (
    <div className="builder">
      <header className="page-head">
        <Link viewTransition className="icon-btn" to="/outfits" aria-label="Ко всем лукам"><ArrowLeft /></Link>
        <h1 className="sr-only">{outfit ? 'Изменить лук' : 'Новый лук'}</h1>
        <input className="title-input" aria-label="Название лука" placeholder="Название" maxLength={80}
          value={name} onChange={(e) => setName(e.target.value)} />
        <button type="button" className="btn primary" disabled={!pieces.length} onClick={saveOutfit}>
          Сохранить
        </button>
      </header>

      <div className="stage">
        <div ref={canvas} className="canvas editable"
          onPointerDown={(e) => { if (e.target === e.currentTarget) setSelected(null) }}>
          {!pieces.length && <p className="canvas-hint">Выберите вещи из шкафа, они появятся здесь. Потом расставьте их как хочется.</p>}
          <AnimatePresence>
            {pieces.map((p) => {
              const item = byId.get(p.itemId)
              return item && (
                <div key={p.itemId} className="piece" data-item={p.itemId} style={pieceStyle(p)} role="button" tabIndex={0}
                  aria-label={`${item.name}. Стрелки двигают, плюс и минус меняют размер, Delete убирает`}
                  data-selected={selected === p.itemId || undefined}
                  onFocus={() => setSelected(p.itemId)}
                  onPointerDown={(e) => onDown(e, p)} onPointerMove={onMove}
                  onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
                  onKeyDown={(e) => onKey(e, p)}>
                  <motion.div initial={{ opacity: 0, scale: 0.6, y: -30 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 22 }}>
                    <ItemImage item={item} cutout />
                  </motion.div>
                </div>
              )
            })}
          </AnimatePresence>
        </div>
        <div className="piece-tools" role="toolbar" aria-label="Выбранная вещь">
          <button type="button" className="icon-btn" disabled={!current} aria-label="Меньше" onClick={() => resize(selected!, 1 / 1.12)}><Minus /></button>
          <button type="button" className="icon-btn" disabled={!current} aria-label="Больше" onClick={() => resize(selected!, 1.12)}><Plus /></button>
          <button type="button" className="icon-btn" disabled={!current} aria-label="На передний план"
            onClick={() => current && setPieces((l) => [...l.filter((p) => p !== current), current])}><BringToFront /></button>
          <button type="button" className="icon-btn" disabled={!current} aria-label="Убрать из лука" onClick={() => remove(selected!)}><X /></button>
        </div>
        <button type="button" className="btn" disabled={!pieces.length} onClick={savePhoto}><ImageDown /> Сохранить картинкой</button>
      </div>

      <section className="picker" aria-label="Вещи из шкафа">
        <div className="chips scroll-x">
          <button type="button" className="chip" aria-pressed={!category} onClick={() => setCategory('')}>Всё</button>
          {categories.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{CATEGORIES[c].label}</button>
          ))}
        </div>
        <ul className="picker-grid">
          {choices.map((item) => {
            const on = pieces.some((p) => p.itemId === item.id)
            return (
              <li key={item.id}>
                <motion.button type="button" whileTap={{ scale: 0.92 }} className="tile" aria-pressed={on} aria-label={item.name} title={item.name}
                  onClick={() => {
                    if (on) return remove(item.id)
                    setPieces((l) => [...l, placeOnCanvas(item)])
                    setSelected(item.id)
                  }}><ItemImage item={item} /></motion.button>
              </li>
            )
          })}
        </ul>
        {outfit && <DeleteButton label="Удалить лук" onDelete={() => { navigate('/outfits', { viewTransition: true }); removeRow('outfits', outfit.id) }} />}
      </section>
    </div>
  )
}
