/** Пустая категория значит, что вещь ещё не описана. */
export type Item = {
  id: string
  name: string
  category: string
  color: string
  material: string
  brand: string
  size: string
  seasons: string[]
  notes: string
  favorite: boolean
  /** Имена файлов из папки photos/. Первое фото главное. */
  photos: string[]
}

/** x, y: центр вещи в долях холста; scale: множитель базовой ширины. Порядок в массиве = порядок слоёв. */
export type Piece = { itemId: string; x: number; y: number; scale: number }
export type Outfit = { id: string; name: string; pieces: Piece[]; createdAt: string }
export type Capsule = { id: string; name: string; itemIds: string[]; createdAt: string }
export type Wardrobe = { items: Item[]; outfits: Outfit[]; capsules: Capsule[] }

type Category = { label: string; x: number; y: number; scale: number }

/** Порядок важен: так вещи ложатся слоями и сортируются в капсуле. x/y/scale: место на холсте лука. */
export const CATEGORIES: Record<string, Category> = {
  shoes: { label: 'Обувь', x: 0.5, y: 0.9, scale: 0.75 },
  trousers: { label: 'Брюки', x: 0.5, y: 0.62, scale: 1.1 },
  skirt: { label: 'Юбки', x: 0.5, y: 0.58, scale: 1 },
  tee: { label: 'Футболки', x: 0.5, y: 0.28, scale: 1.05 },
  shirt: { label: 'Рубашки', x: 0.5, y: 0.28, scale: 1.1 },
  knit: { label: 'Трикотаж', x: 0.5, y: 0.28, scale: 1.1 },
  sweat: { label: 'Свитшоты и худи', x: 0.5, y: 0.28, scale: 1.15 },
  dress: { label: 'Платья', x: 0.5, y: 0.42, scale: 1.35 },
  outerwear: { label: 'Верхняя одежда', x: 0.24, y: 0.34, scale: 1.2 },
  home: { label: 'Домашняя одежда', x: 0.5, y: 0.45, scale: 1.3 },
  bag: { label: 'Сумки', x: 0.82, y: 0.62, scale: 0.7 },
  accessory: { label: 'Аксессуары', x: 0.82, y: 0.2, scale: 0.6 },
}

export const COLORS: Record<string, { label: string; css: string }> = {
  black: { label: 'Чёрный', css: '#25262c' },
  grey: { label: 'Серый', css: '#9a9fa8' },
  white: { label: 'Белый', css: '#f7f7f4' },
  beige: { label: 'Бежевый', css: '#d8c4a4' },
  brown: { label: 'Коричневый', css: '#7a5138' },
  navy: { label: 'Тёмно-синий', css: '#28365e' },
  blue: { label: 'Синий', css: '#3f6fc4' },
  sky: { label: 'Голубой', css: '#a9c9e6' },
  green: { label: 'Зелёный', css: '#3f7d5b' },
  olive: { label: 'Оливковый', css: '#77794a' },
  yellow: { label: 'Жёлтый', css: '#edc24a' },
  orange: { label: 'Оранжевый', css: '#dd7a3c' },
  red: { label: 'Красный', css: '#c63a3f' },
  burgundy: { label: 'Бордовый', css: '#6f2436' },
  pink: { label: 'Розовый', css: '#e8a9b8' },
  purple: { label: 'Фиолетовый', css: '#7a5ca8' },
  multi: {
    label: 'Разноцветный',
    css: 'conic-gradient(#c63a3f, #edc24a, #3f7d5b, #3f6fc4, #7a5ca8, #c63a3f)',
  },
}

export const SEASONS: Record<string, string> = {
  winter: 'Зима',
  spring: 'Весна',
  summer: 'Лето',
  autumn: 'Осень',
}

export const MATERIALS = [
  'Хлопок', 'Лён', 'Шерсть', 'Кашемир', 'Деним', 'Кожа', 'Замша', 'Шёлк', 'Вискоза', 'Полиэстер', 'Нейлон',
]

const ORDER = Object.keys(CATEGORIES)
export const byLayer = (a: Item, b: Item) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category)

export function placeOnCanvas(item: Item): Piece {
  const { x, y, scale } = CATEGORIES[item.category] ?? CATEGORIES.tee
  return { itemId: item.id, x, y, scale }
}

/** Русское склонение: plural(3, 'вещь', 'вещи', 'вещей') → «3 вещи». */
export function plural(n: number, one: string, few: string, many: string) {
  const d = n % 10
  const h = n % 100
  const word = d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many
  return `${n} ${word}`
}

// ---------- Фильтры ----------

export const FACETS = ['category', 'color', 'material', 'brand', 'seasons'] as const
export type Facet = (typeof FACETS)[number]
export const SORTS = { new: 'Сначала новые', color: 'По цвету', brand: 'По бренду', name: 'По названию' }
export type Sort = keyof typeof SORTS
export type Filters = Record<Facet, string[]> & { query: string; favorite: boolean; sort: Sort }

export const NO_FILTERS: Filters = {
  category: [], color: [], material: [], brand: [], seasons: [], query: '', favorite: false, sort: 'new',
}

export const facetValues = (item: Item, facet: Facet): string[] => {
  const value = item[facet]
  return Array.isArray(value) ? value : value ? [value] : []
}

export const facetLabel = (facet: Facet, value: string) =>
  (facet === 'category' ? CATEGORIES[value]?.label
    : facet === 'color' ? COLORS[value]?.label
    : facet === 'seasons' ? SEASONS[value]
    : value) ?? value

/** Внутри одного признака «или», между признаками «и». skip нужен для подсчёта вариантов признака. */
export function matches(item: Item, f: Filters, skip?: Facet) {
  if (f.favorite && !item.favorite) return false
  const q = f.query.trim().toLowerCase()
  if (q) {
    const text = [item.name, item.brand, item.material, item.notes,
      facetLabel('category', item.category), facetLabel('color', item.color)].join(' ').toLowerCase()
    if (!q.split(/\s+/).every((word) => text.includes(word))) return false
  }
  return FACETS.every((facet) =>
    facet === skip || !f[facet].length || facetValues(item, facet).some((v) => f[facet].includes(v)))
}

export function sortItems(items: Item[], sort: Sort) {
  if (sort === 'new') return items
  const colors = Object.keys(COLORS)
  return items.toSorted((a, b) =>
    sort === 'color' ? colors.indexOf(a.color) - colors.indexOf(b.color)
      : (a[sort] || 'яя').localeCompare(b[sort] || 'яя', 'ru'))
}

export const activeCount = (f: Filters) =>
  FACETS.reduce((n, facet) => n + f[facet].length, 0) + (f.favorite ? 1 : 0)
