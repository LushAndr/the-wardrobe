import { ArrowLeft, Heart, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CATEGORIES, COLORS, SEASONS, type Item } from '../data/model'
import { LINKS } from '../data/repo'
import { useWardrobe } from '../data/store'
import { Card, HangerIcon } from '../ui/Card'
import { ItemImage } from '../ui/Garment'
import { OutfitView } from '../ui/OutfitView'

export function ItemPage() {
  const { id } = useParams()
  const { byId } = useWardrobe()
  const item = byId.get(id ?? '')
  return item ? <Product key={item.id} item={item} />
    : <div className="empty"><p>Такой вещи нет. Возможно, её фото удалили.</p><Link className="btn" to="/">Ко всем вещам</Link></div>
}

function Product({ item }: { item: Item }) {
  const { items, outfits, rail, toggleRail, save } = useWardrobe()
  const [, setParams] = useSearchParams()
  const [slide, setSlide] = useState(0)
  const hung = rail.some((i) => i.id === item.id)
  const looks = outfits.filter((o) => o.pieces.some((p) => p.itemId === item.id))
  const related = items.filter((i) => i.id !== item.id && i.category
    && (i.category === item.category || (i.brand && i.brand === item.brand))).slice(0, 4)
  const shots = Math.max(1, item.photos.length)
  const facts = [
    ['Категория', CATEGORIES[item.category]?.label],
    ['Материал', item.material],
    ['Размер', item.size],
    ['Сезон', item.seasons.map((s) => SEASONS[s]).join(', ')],
  ].filter(([, v]) => v)

  return (
    <>
      <Link viewTransition className="back" to="/"><ArrowLeft /> Все вещи</Link>
      <div className="product">
        <div className="gallery-wrap">
          <ul className={shots === 1 ? 'gallery single' : 'gallery'} tabIndex={shots > 1 ? 0 : undefined} aria-label="Фотографии"
            onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {Array.from({ length: shots }, (_, i) => (
              <li key={item.photos[i] ?? i} style={i === 0 ? { viewTransitionName: 'item-photo' } : undefined}>
                <ItemImage item={item} index={i} eager={i < 2} />
              </li>
            ))}
          </ul>
          {shots > 1 && <p className="gallery-count" aria-hidden="true">{Math.min(slide, shots - 1) + 1} / {shots}</p>}
        </div>

        <div className="product-info">
          {item.brand && <p className="product-brand">{item.brand}</p>}
          <h1>{item.name}</h1>
          {item.color && (
            <p className="product-color"><span className="dot" style={{ background: COLORS[item.color].css }} />{COLORS[item.color].label}</p>
          )}
          <div className="product-cta">
            <button type="button" className={hung ? 'btn' : 'btn primary'} onClick={() => toggleRail(item.id)}>
              <HangerIcon /> {hung ? 'Снять со штанги' : 'Повесить на штангу'}
            </button>
            <button type="button" className="icon-btn framed" aria-pressed={item.favorite} aria-label="Избранное"
              onClick={() => save('items', { ...item, favorite: !item.favorite })}>
              <Heart fill={item.favorite ? 'currentColor' : 'none'} />
            </button>
          </div>
          {facts.length > 0 && <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          {item.notes && <p className="notes">{item.notes}</p>}
          <button type="button" className="text-btn" onClick={() => setParams({ edit: item.id })}>
            <Pencil /> {item.category ? 'Изменить описание и фото' : 'Описать вещь'}
          </button>
          {LINKS.photos && <a className="text-btn" href={LINKS.photos} target="_blank" rel="noreferrer">Папка с фото на GitHub</a>}
        </div>
      </div>

      {looks.length > 0 && (
        <section className="block">
          <h2>Луки с этой вещью</h2>
          <ul className="outfits">{looks.map((o) => (
            <li key={o.id}><Link viewTransition className="outfit" to={`/outfits/${o.id}`}><OutfitView pieces={o.pieces} /><span className="card-name">{o.name}</span></Link></li>
          ))}</ul>
        </section>
      )}
      {related.length > 0 && (
        <section className="block">
          <h2>Похожее в шкафу</h2>
          <ul className="grid">{related.map((i) => <Card key={i.id} item={i} />)}</ul>
        </section>
      )}
    </>
  )
}
