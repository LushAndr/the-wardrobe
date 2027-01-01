import { X } from 'lucide-react'
import { motion, useIsPresent } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'

/** Нативный dialog: браузер сам держит фокус внутри и закрывает по Esc. Использовать внутри AnimatePresence. */
export function Modal({ label, onClose, children, drawer }: {
  label: string
  onClose: () => void
  children: ReactNode
  /** Панель справа, как корзина в магазине. */
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    document.documentElement.classList.add('locked')
    return () => document.documentElement.classList.remove('locked')
  }, [])
  // Закрываем сам dialog, как только он исчез с глаз, чтобы страница сразу отзывалась.
  const present = useIsPresent()
  useEffect(() => {
    if (present) return
    const t = setTimeout(() => ref.current?.close(), 220)
    return () => clearTimeout(t)
  }, [present])

  const hidden = drawer ? { x: '100%' } : { y: 50, opacity: 0 }
  return (
    <dialog ref={ref} className="modal" aria-label={label} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <motion.div className="scrim" onClick={onClose}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <motion.div className={drawer ? 'sheet drawer' : 'sheet'}
        initial={hidden} animate={{ x: 0, y: 0, opacity: 1 }} exit={{ ...hidden, transition: { duration: 0.2 } }}
        transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>
        <button type="button" className="icon-btn sheet-close" onClick={onClose} aria-label="Закрыть"><X /></button>
        <h2>{label}</h2>
        {children}
      </motion.div>
    </dialog>
  )
}
