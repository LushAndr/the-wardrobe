import photos from 'virtual:photos'
import file from '../../wardrobe.json'
import { demoWardrobe } from './demo'
import { rawPhoto, REPO, type RawList, type Remote } from './github'
import { CATEGORIES, COLORS, SEASONS, type Capsule, type Item, type Outfit, type Wardrobe } from './model'

const github = (path: string) => (REPO ? `https://github.com/${REPO}/${path}` : null)
export const LINKS = {
  uploadPhoto: github('upload/main/photos'),
  uploadList: github('upload/main'),
  photos: github('tree/main/photos'),
}

// wardrobe.json можно править руками, поэтому принимаем и ключи (navy), и русские названия (Тёмно-синий).
const text = (v: unknown) => (typeof v === 'string' ? v : '')
const keyOf = (dict: Record<string, string | { label: string }>, v: unknown) => {
  const wanted = text(v).trim().toLowerCase()
  return Object.keys(dict).find((k) => {
    const entry = dict[k]
    return k === wanted || (typeof entry === 'string' ? entry : entry.label).toLowerCase() === wanted
  }) ?? ''
}

/** «sinie-dzhinsy.jpg» → «sinie dzhinsy», а имя с камеры вроде IMG_1234 → «Новая вещь». */
function nameFromFile(id: string) {
  const name = id.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
  return /^(img|dsc|pxl|photo|image|screenshot|\d)/i.test(name) || !name ? 'Новая вещь' : name[0].toUpperCase() + name.slice(1)
}

/** Фото, которых нет в папке, отбрасываем: их удалили. */
const existing = (names: unknown[]) => names.map(text).filter((n) => n in photos)

export function toItem(id: string, raw: Record<string, unknown> = {}): Item {
  return {
    id,
    name: text(raw.name) || nameFromFile(id),
    category: keyOf(CATEGORIES, raw.category),
    color: keyOf(COLORS, raw.color),
    material: text(raw.material),
    brand: text(raw.brand),
    size: text(raw.size),
    seasons: Array.isArray(raw.seasons) ? raw.seasons.map((s) => keyOf(SEASONS, s)).filter(Boolean) : [],
    notes: text(raw.notes),
    favorite: raw.favorite === true,
    photos: existing(Array.isArray(raw.photos) ? raw.photos : [id]),
  }
}

/**
 * Приводит фото к тому, что сейчас лежит в репозитории: сборка сайта отстаёт на пару минут.
 * Новые фото показываем прямо оттуда, удалённые забываем.
 */
export function syncPhotos(files: string[]) {
  const now = new Set(files)
  for (const name of Object.keys(photos)) if (!now.has(name)) delete photos[name]
  for (const name of files) if (!(name in photos)) showPhoto(name, rawPhoto(name))
}
export function showPhoto(name: string, url: string) {
  photos[name] = { url, cutout: /\.png$/i.test(name) ? url : null, width: 0, height: 0, fresh: true }
}

/** Пока нет ни одного фото, показываем пример. */
export const isDemo = Object.keys(photos).length === 0

export function readList(list: RawList): Wardrobe {
  return {
    items: (list.items ?? []).map((r) => toItem(text(r.id), r)).filter((i) => i.id && i.photos.length),
    outfits: (list.outfits ?? []) as Outfit[],
    capsules: (list.capsules ?? []) as Capsule[],
  }
}

/** Добавляет в начало списка фото, которые ещё не относятся ни к одной вещи. */
export function withNewPhotos(described: Item[]): Item[] {
  if (isDemo) return described
  const items = described.map((i) => ({ ...i, photos: existing(i.photos) })).filter((i) => i.photos.length)
  const used = new Set(items.flatMap((i) => i.photos))
  const ids = new Set(items.map((i) => i.id))
  const fresh = Object.keys(photos).filter((f) => !used.has(f)).map((f) => {
    let id = f
    while (ids.has(id)) id += '~'
    return { ...toItem(id), photos: [f] }
  })
  return [...fresh, ...items]
}

/** То, с чем собран сайт. Вызывать после syncPhotos. */
export const builtIn = (): Wardrobe => (isDemo ? demoWardrobe() : readList(file as RawList))
export const fromRemote = (remote: Remote): Wardrobe => {
  syncPhotos(remote.files)
  return readList(remote.list)
}

export const photoOf = (name?: string) => (name === undefined ? undefined : photos[name])

export function downloadList(data: Wardrobe) {
  // Фото без описания в файл не пишем: сборка и так их найдёт.
  const out = { ...data, items: data.items.filter((i) => i.category) }
  const url = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2) + '\n'], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'wardrobe.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
