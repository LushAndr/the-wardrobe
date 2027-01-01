import { ArrowLeft, Plus } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { byLayer, COLORS, plural, type Capsule } from '../data/model'
import { useWardrobe } from '../data/store'
import { DeleteButton } from '../ui/DeleteButton'
import { ItemImage } from '../ui/Garment'
import { OutfitView } from '../ui/OutfitView'

export function Capsules() {
  const { capsules, byId, rail, save } = useWardrobe()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const fromRail = params.get('from') === 'rail' && rail.length > 0
  const railIds = rail.map((i) => i.id)

  function put(c: Capsule) {
    save('capsules', c)
    navigate(`/capsules/${c.id}`, { viewTransition: true })
  }
  const create = () => put({
    id: crypto.randomUUID(), name: 'Новая капсула', itemIds: fromRail ? railIds : [], createdAt: new Date().toISOString(),
  })

  return (
    <>
      <header className="page-head">
        <h1>Капсулы</h1>
        <button type="button" className="btn primary" onClick={create}>
          <Plus /> {fromRail ? `Новая: ${plural(rail.length, 'вещь', 'вещи', 'вещей')} со штанги` : 'Новая капсула'}
        </button>
      </header>
      {fromRail && capsules.length > 0 && <p className="lead">Или выберите капсулу, чтобы добавить вещи со штанги в неё.</p>}
      {!capsules.length && <div className="empty"><p>Капсула: небольшой набор вещей, которые сочетаются между собой. Создайте первую, например для поездки.</p></div>}
      <ul className="capsules">
        {capsules.map((c, i) => {
          const items = c.itemIds.flatMap((id) => byId.get(id) ?? []).sort(byLayer)
          const body = (
            <>
              <span className="capsule-strip">{items.slice(0, 6).map((it) => <span key={it.id}><ItemImage item={it} /></span>)}</span>
              <span className="card-name">{c.name}</span>
              <span className="card-meta">{plural(items.length, 'вещь', 'вещи', 'вещей')}</span>
            </>
          )
          return (
            <motion.li key={c.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.05 }}>
              {fromRail
                ? <button type="button" className="capsule" onClick={() => put({ ...c, itemIds: [...new Set([...c.itemIds, ...railIds])] })}>{body}</button>
                : <Link viewTransition className="capsule" to={`/capsules/${c.id}`}>{body}</Link>}
            </motion.li>
          )
        })}
      </ul>
    </>
  )
}

export function CapsulePage() {
  const { id } = useParams()
  const { capsules } = useWardrobe()
  const capsule = capsules.find((c) => c.id === id)
  return capsule ? <CapsuleEditor key={id} capsule={capsule} />
    : <div className="empty"><p>Такой капсулы нет. Возможно, она удалена.</p><Link viewTransition className="btn" to="/capsules">Ко всем капсулам</Link></div>
}

function CapsuleEditor({ capsule }: { capsule: Capsule }) {
  const { items, outfits, byId, save, remove } = useWardrobe()
  const navigate = useNavigate()
  const [name, setName] = useState(capsule.name)
  const ids = capsule.itemIds
  const toggle = (itemId: string) => save('capsules', {
    ...capsule, itemIds: ids.includes(itemId) ? ids.filter((x) => x !== itemId) : [...ids, itemId],
  })

  const inside = ids.flatMap((x) => byId.get(x) ?? []).sort(byLayer)
  const outside = items.filter((i) => !ids.includes(i.id)).sort(byLayer)
  const palette = [...new Set(inside.map((i) => i.color))]
  const looks = outfits.filter((o) => o.pieces.length > 0 && o.pieces.every((p) => ids.includes(p.itemId)))

  const tiles = (list: typeof items, verb: string) => (
    <ul className="picker-grid large">
      <AnimatePresence mode="popLayout" initial={false}>
        {list.map((item) => (
          <motion.li key={item.id} layout initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }}>
            <button type="button" className="tile" aria-label={`${verb}: ${item.name}`} title={item.name} onClick={() => toggle(item.id)}>
              <ItemImage item={item} />
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )

  return (
    <>
      <header className="page-head">
        <Link viewTransition className="icon-btn" to="/capsules" aria-label="Ко всем капсулам"><ArrowLeft /></Link>
        <h1 className="sr-only">{capsule.name}</h1>
        <input className="title-input" aria-label="Название капсулы" maxLength={80} value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (e.target.value.trim()) save('capsules', { ...capsule, name: e.target.value.trim() })
          }}
          onBlur={() => setName(capsule.name)} />
        <DeleteButton label="Удалить" onDelete={() => { navigate('/capsules', { viewTransition: true }); remove('capsules', capsule.id) }} />
      </header>
      <section className="block">
        <h2>В капсуле {plural(inside.length, 'вещь', 'вещи', 'вещей')}</h2>
        {palette.length > 0 && (
          <div className="palette" role="img" aria-label={`Палитра: ${palette.map((c) => COLORS[c]?.label).join(', ')}`}>
            {palette.map((c) => <motion.span layout key={c} style={{ background: COLORS[c]?.css }} />)}
          </div>
        )}
        {inside.length ? tiles(inside, 'Убрать') : <p className="lead">Нажмите на вещь ниже, чтобы добавить её.</p>}
      </section>
      {looks.length > 0 && (
        <section className="block">
          <h2>Луки из этих вещей</h2>
          <ul className="outfits">{looks.map((o) => (
            <li key={o.id}><Link viewTransition className="outfit" to={`/outfits/${o.id}`}><OutfitView pieces={o.pieces} /><span className="card-name">{o.name}</span></Link></li>
          ))}</ul>
        </section>
      )}
      {outside.length > 0 && <section className="block"><h2>Добавить из шкафа</h2>{tiles(outside, 'Добавить')}</section>}
    </>
  )
}
