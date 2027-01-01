import type { Piece } from '../data/model'
import { useWardrobe } from '../data/store'
import { ItemImage } from './Garment'

/** Ширина вещи при scale = 1, в процентах ширины холста. */
const BASE = 42
export const pieceStyle = (p: Piece) => ({ left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: `${BASE * p.scale}%` })

export function OutfitView({ pieces }: { pieces: Piece[] }) {
  const { byId } = useWardrobe()
  return (
    <span className="canvas">
      {pieces.map((p) => {
        const item = byId.get(p.itemId)
        return item && <span key={p.itemId} className="piece" style={pieceStyle(p)}><ItemImage item={item} cutout /></span>
      })}
    </span>
  )
}
