import type { Item, Wardrobe } from './model'

type Row = [string, string, string, string, string, string, string[], boolean?]
const all = ['winter', 'spring', 'summer', 'autumn']
const cold = ['winter', 'autumn']
const mid = ['spring', 'autumn']
const warm = ['spring', 'summer']

// Вымышленные бренды: демо не должно выглядеть как чей-то реальный каталог.
const rows: Row[] = [
  ['coat', 'Длинное пальто', 'outerwear', 'beige', 'Шерсть', 'Nordhus', cold, true],
  ['tee-white', 'Плотная белая футболка', 'tee', 'white', 'Хлопок', 'Linje', all],
  ['jeans', 'Прямые джинсы', 'trousers', 'blue', 'Деним', 'Ferd', all, true],
  ['shirt-sky', 'Рубашка оксфорд', 'shirt', 'sky', 'Хлопок', 'Linje', mid],
  ['knit-burgundy', 'Свитер с круглым вырезом', 'knit', 'burgundy', 'Шерсть', 'Nordhus', cold, true],
  ['trousers-black', 'Брюки со стрелками', 'trousers', 'black', 'Шерсть', 'Atelier 9', all],
  ['dress-green', 'Платье миди', 'dress', 'green', 'Вискоза', 'Atelier 9', warm],
  ['sneakers', 'Белые кеды', 'shoes', 'white', 'Кожа', 'Ferd', warm],
  ['bag', 'Сумка через плечо', 'bag', 'brown', 'Кожа', 'Sol & Saga', all],
  ['skirt', 'Шёлковая юбка', 'skirt', 'olive', 'Шёлк', 'Atelier 9', warm],
  ['jacket', 'Джинсовая куртка', 'outerwear', 'navy', 'Деним', 'Ferd', mid],
  ['shirt-linen', 'Льняная рубашка', 'shirt', 'white', 'Лён', 'Sol & Saga', ['summer']],
  ['boots', 'Кожаные ботинки', 'shoes', 'black', 'Кожа', 'Nordhus', cold],
  ['tee-navy', 'Тёмная футболка', 'tee', 'navy', 'Хлопок', 'Linje', all],
  ['knit-grey', 'Кашемировый джемпер', 'knit', 'grey', 'Кашемир', 'Nordhus', cold],
  ['scarf', 'Тёплый шарф', 'accessory', 'red', 'Кашемир', 'Sol & Saga', ['winter']],
]

const createdAt = '2026-01-01T00:00:00.000Z'

export const DEMO_RAIL = ['demo-coat', 'demo-knit-burgundy', 'demo-jeans', 'demo-bag']

export function demoWardrobe(): Wardrobe {
  const items = rows.map(([id, name, category, color, material, brand, seasons, favorite]): Item => ({
    id: `demo-${id}`, name, category, color, material, brand, seasons,
    size: '', notes: '', favorite: !!favorite, photos: [],
  }))
  return {
    items,
    outfits: [
      {
        id: 'demo-o1', name: 'Прогулка в октябре', createdAt,
        pieces: [
          { itemId: 'demo-boots', x: 0.6, y: 0.89, scale: 0.75 },
          { itemId: 'demo-jeans', x: 0.6, y: 0.62, scale: 1.1 },
          { itemId: 'demo-knit-burgundy', x: 0.6, y: 0.29, scale: 1.1 },
          { itemId: 'demo-coat', x: 0.25, y: 0.38, scale: 1.25 },
          { itemId: 'demo-bag', x: 0.22, y: 0.8, scale: 0.7 },
        ],
      },
      {
        id: 'demo-o2', name: 'Офис без галстука', createdAt,
        pieces: [
          { itemId: 'demo-sneakers', x: 0.5, y: 0.89, scale: 0.75 },
          { itemId: 'demo-trousers-black', x: 0.5, y: 0.61, scale: 1.1 },
          { itemId: 'demo-shirt-sky', x: 0.5, y: 0.27, scale: 1.1 },
          { itemId: 'demo-bag', x: 0.83, y: 0.6, scale: 0.7 },
        ],
      },
    ],
    capsules: [
      {
        id: 'demo-c1', name: 'Осень в городе', createdAt,
        itemIds: ['coat', 'jeans', 'knit-burgundy', 'trousers-black', 'boots', 'bag', 'tee-white', 'shirt-sky', 'sneakers']
          .map((id) => `demo-${id}`),
      },
    ],
  }
}
