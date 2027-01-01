import { X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { CATEGORIES } from '../data/model'
import { useWardrobe } from '../data/store'
import { ItemImage } from './Garment'
import { Modal } from './Modal'

/** Штанга: как корзина, только для вещей, из которых собирают лук или капсулу. */
export function RailDrawer({ onClose }: { onClose: () => void }) {
  const { rail, toggleRail, clearRail } = useWardrobe()
  return (
    <Modal label="На штанге" onClose={onClose} drawer>
      {rail.length ? (
        <>
          <ul className="rail-list">
            <AnimatePresence initial={false}>
              {rail.map((item) => (
                <motion.li key={item.id} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}>
                  <Link to={`/item/${encodeURIComponent(item.id)}`} onClick={onClose}>
                    <span className="thumb"><ItemImage item={item} /></span>
                    <span>
                      <span className="card-brand">{item.brand || CATEGORIES[item.category]?.label}</span>
                      <span className="card-name">{item.name}</span>
                    </span>
                  </Link>
                  <button type="button" className="icon-btn" aria-label={`Снять: ${item.name}`} onClick={() => toggleRail(item.id)}><X /></button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className="drawer-foot">
            <Link className="btn primary wide" to="/outfits/new?from=rail" onClick={onClose}>Собрать лук</Link>
            <Link className="btn wide" to="/capsules?from=rail" onClick={onClose}>Добавить в капсулу</Link>
            <button type="button" className="text-btn" onClick={clearRail}>Снять всё</button>
          </div>
        </>
      ) : <p className="lead">Пока пусто. Нажмите на вешалку у вещи, и она появится здесь. Потом из выбранного можно собрать лук или капсулу.</p>}
    </Modal>
  )
}
