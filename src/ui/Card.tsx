import { Check, Heart } from 'lucide-react'
import { motion } from 'motion/react'
import type { Ref } from 'react'
import { Link, useViewTransitionState } from 'react-router-dom'
import type { Item } from '../data/model'
import { useWardrobe } from '../data/store'
import { ItemImage } from './Garment'

export const HangerIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 10V9c0-1.200 2-1.400 2-3.500a2 2 0 1 0-4 0M12 10l9 6.500c.9.7.5 2-.6 2H3.600c-1.100 0-1.500-1.300-.6-2z" />
  </svg>
)

export function Card({ item, feature, ref }: { item: Item; feature?: boolean; ref?: Ref<HTMLLIElement> }) {
  const { rail, toggleRail, save } = useWardrobe()
  const hung = rail.some((i) => i.id === item.id)
  const href = `/item/${encodeURIComponent(item.id)}`
  const opening = useViewTransitionState(href)
  // Крупная карточка показывает вещь на человеке, остальные саму вещь.
  const main = feature && item.photos.length > 1 ? 1 : 0
  return (
    <motion.li ref={ref} className={feature ? 'card feature' : 'card'} layout="position"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>
      <Link viewTransition to={href} className="card-open">
        <span className="card-photo" style={opening ? { viewTransitionName: 'item-photo' } : undefined}>
          <ItemImage item={item} index={main} />
          {item.photos.length > 1 && <span className="card-alt"><ItemImage item={item} index={main ? 0 : 1} /></span>}
        </span>
        <span className="card-brand">{item.brand || ' '}</span>
        <span className="card-name">{item.name}</span>
        {!item.category && <span className="card-new">Нужно описание</span>}
      </Link>
      <motion.button type="button" whileTap={{ scale: 0.8 }} className="icon-btn card-fav" aria-pressed={item.favorite}
        aria-label={`Избранное: ${item.name}`} onClick={() => save('items', { ...item, favorite: !item.favorite })}>
        <Heart fill={item.favorite ? 'currentColor' : 'none'} />
      </motion.button>
      <motion.button type="button" whileTap={{ scale: 0.8 }} className="icon-btn card-hang" aria-pressed={hung}
        aria-label={`На штангу: ${item.name}`} onClick={() => toggleRail(item.id)}>
        {hung ? <Check /> : <HangerIcon />}
      </motion.button>
    </motion.li>
  )
}
