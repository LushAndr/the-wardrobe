import { Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { plural } from '../data/model'
import { useWardrobe } from '../data/store'
import { OutfitView } from '../ui/OutfitView'

export function Outfits() {
  const { outfits } = useWardrobe()
  return (
    <>
      <header className="page-head">
        <h1>Луки</h1>
        <Link viewTransition className="btn primary" to="/outfits/new"><Plus /> Новый лук</Link>
      </header>
      {!outfits.length && <div className="empty"><p>Здесь появятся собранные луки. Соберите первый из вещей в шкафу.</p></div>}
      <ul className="outfits">
        {outfits.map((o, i) => (
          <motion.li key={o.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 8) * 0.05, type: 'spring', stiffness: 260, damping: 28 }}>
            <Link viewTransition to={`/outfits/${o.id}`} className="outfit">
              <OutfitView pieces={o.pieces} />
              <span className="card-name">{o.name}</span>
              <span className="card-meta">{plural(o.pieces.length, 'вещь', 'вещи', 'вещей')}</span>
            </Link>
          </motion.li>
        ))}
      </ul>
    </>
  )
}
