import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Удаление в два нажатия: второе нужно сделать в течение четырёх секунд. */
export function DeleteButton({ label, onDelete }: { label: string; onDelete: () => void }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <button type="button" className={armed ? 'btn danger' : 'btn quiet'}
      onClick={() => {
        if (!armed) return setArmed(true)
        setArmed(false)
        onDelete()
      }}>
      <Trash2 /> {armed ? 'Точно удалить?' : label}
    </button>
  )
}
