import { useId } from 'react'
import { COLORS, type Item } from '../data/model'
import { photoOf } from '../data/repo'

/** Силуэты для вещей без фото. d: контур, lines: швы и детали. */
const SHAPES: Record<string, { d: string; lines: string }> = {
  tee: {
    d: 'M72 28 C82 42 118 42 128 28 L156 40 L190 84 L160 102 L148 86 L150 212 L50 212 L52 86 L40 102 L10 84 L44 40 Z',
    lines: 'M66 31 C80 52 120 52 134 31 M52 86 L50 66 M148 86 L150 66 M50 204 H150',
  },
  shirt: {
    d: 'M74 26 L100 40 L126 26 L154 40 L186 174 L160 180 L146 104 L150 216 Q100 226 50 216 L54 104 L40 180 L14 174 L46 40 Z',
    lines: 'M74 26 L80 58 L100 40 L120 58 L126 26 M100 40 V220 M112 92 H136 V118 L124 124 L112 118 Z M17 162 L42 168 M183 162 L158 168',
  },
  knit: {
    d: 'M72 30 Q100 44 128 30 L158 46 L190 186 L160 194 L146 112 L148 212 L52 212 L54 112 L40 194 L10 186 L42 46 Z',
    lines: 'M66 33 Q100 58 134 33 M52 196 H148 M14 170 L44 178 M186 170 L156 178 M66 196 V212 M83 196 V212 M100 196 V212 M117 196 V212 M134 196 V212 M54 112 L52 78 M146 112 L148 78',
  },
  trousers: {
    d: 'M56 18 H144 L160 226 H112 L100 92 L88 226 H40 Z',
    lines: 'M55 34 H145 M100 34 V92 M62 34 Q64 58 52 66 M138 34 Q136 58 148 66 M76 96 L66 226 M124 96 L134 226',
  },
  skirt: {
    d: 'M66 36 H134 L168 204 Q100 222 32 204 Z',
    lines: 'M64 50 H136 M84 50 L70 210 M116 50 L130 210 M100 120 V214',
  },
  sweat: {
    d: 'M72 30 Q100 44 128 30 L158 46 L190 186 L160 194 L146 112 L148 212 L52 212 L54 112 L40 194 L10 186 L42 46 Z',
    lines: 'M66 33 Q100 58 134 33 M52 196 H148 M14 170 L44 178 M186 170 L156 178',
  },
  dress: {
    d: 'M74 14 L82 14 Q100 48 118 14 L126 14 L142 62 L130 98 L164 222 Q100 238 36 222 L70 98 L58 62 Z',
    lines: 'M70 98 Q100 106 130 98 M84 104 L70 228 M116 104 L130 228 M100 105 V150',
  },
  outerwear: {
    d: 'M76 16 L100 26 L124 16 L156 32 L184 168 L156 176 L146 108 L154 230 H46 L54 108 L44 176 L16 168 L44 32 Z',
    lines: 'M76 16 L70 54 L100 104 L130 54 L124 16 M100 104 V230 M86 128 V129 M86 158 V159 M62 152 L80 148 V172 M138 152 L120 148 V172',
  },
  shoes: {
    d: 'M14 96 Q36 108 52 92 Q66 122 92 134 Q102 142 100 158 H12 Q8 124 14 96 Z M108 110 Q130 122 146 106 Q160 136 184 148 Q196 156 194 172 H106 Q102 138 108 110 Z',
    lines: 'M12 148 H100 M106 162 H194 M56 104 L44 112 M66 114 L54 122 M150 118 L138 126 M160 128 L148 136',
  },
  bag: {
    d: 'M66 104 C66 8 134 8 134 104 H124 C124 26 76 26 76 104 Z M34 100 H166 L178 206 Q178 216 168 216 H32 Q22 216 22 206 Z',
    lines: 'M30 136 Q100 170 170 136 M100 152 V172',
  },
  accessory: {
    d: 'M62 30 Q100 8 138 30 Q150 58 130 78 L142 206 H98 L96 92 L88 176 H50 L66 76 Q50 56 62 30 Z',
    lines: 'M70 72 Q100 92 130 78 M78 34 Q100 52 122 34 M99 190 H140 M52 162 H89 M108 206 V216 M120 206 V216 M132 206 V216 M60 176 V186 M70 176 V186 M80 176 V186',
  },
}

export function Garment({ item }: { item: Pick<Item, 'category' | 'color'> }) {
  const id = useId()
  const shape = SHAPES[item.category] ?? SHAPES.tee
  const multi = item.color === 'multi'
  const dark = ['black', 'navy', 'burgundy', 'brown'].includes(item.color)
  return (
    <svg viewBox="0 0 200 240" aria-hidden="true" className="garment">
      {multi && (
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {['#c63a3f', '#edc24a', '#3f7d5b', '#3f6fc4', '#7a5ca8'].map((c, i) => (
            <stop key={c} offset={i / 4} stopColor={c} />
          ))}
        </linearGradient>
      )}
      <path d={shape.d} fill={multi ? `url(#${id})` : COLORS[item.color]?.css ?? '#9a9fa8'}
        stroke="rgb(20 24 45 / .28)" strokeWidth="2" strokeLinejoin="round" />
      <path d={shape.lines} fill="none" stroke={dark ? 'rgb(255 255 255 / .28)' : 'rgb(20 24 45 / .26)'}
        strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** index: какое фото показать; cutout: версия без фона для луков, если её удалось сделать. */
export function ItemImage({ item, index = 0, cutout, eager }: { item: Item; index?: number; cutout?: boolean; eager?: boolean }) {
  const photo = photoOf(item.photos[index])
  if (!photo) return <Garment item={item} />
  const cut = cutout && photo.cutout
  // Серый фон и тень добавляет сборка, а пока она идёт, рисуем их здесь.
  if (!cut && photo.fresh && photo.cutout) return <span className="photo studio"><img src={photo.url} alt="" draggable={false} /></span>
  return <img className={cut ? 'photo cut' : 'photo'} src={cut || photo.url} alt="" loading={eager ? 'eager' : 'lazy'} draggable={false} />
}
