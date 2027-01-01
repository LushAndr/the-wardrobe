import sharp, { type Sharp } from 'sharp'

/** Самое большое, что нужно странице вещи на хорошем экране. */
const MAX = { width: 1200, height: 1600, fit: 'inside', withoutEnlargement: true } as const

/**
 * Скриншот галереи магазина с айфона: белые поля, часы сверху, «2 av 7» снизу, фото посередине.
 * Возвращает рамку самого фото или null, если это обычный снимок.
 */
async function screenshotFrame(image: Sharp) {
  const { width: w = 0, height: h = 0 } = await image.metadata()
  if (h / w < 2.1 || h / w > 2.25) return null
  const top = Math.round(h * 0.1885)
  const bottom = Math.round(h * 0.8465)
  // Поля над и под фото должны быть белыми, иначе это не такой скриншот.
  for (const y of [0.05, 0.12, 0.87, 0.95]) {
    const strip = await image.clone().extract({ left: Math.round(w * 0.35), top: Math.round(h * y), width: Math.round(w * 0.3), height: 20 })
      .greyscale().raw().toBuffer()
    if (strip.reduce((a, b) => a + b, 0) / strip.length < 250) return null
  }
  return { left: 0, top, width: w, height: bottom - top }
}

export async function preparePhoto(source: Buffer) {
  let image = sharp(await sharp(source).rotate().toBuffer())
  if (await hasTransparency(image)) return studio(image)
  const frame = await screenshotFrame(image)
  if (frame) image = sharp(await image.extract(frame).png().toBuffer())
  const { data, info } = await image.clone().resize(MAX).webp({ quality: 82 }).toBuffer({ resolveWithObject: true })
  return { photo: data, width: info.width, height: info.height, cutout: await cutOut(image) }
}

async function hasTransparency(image: Sharp) {
  return !!(await image.metadata()).hasAlpha && !(await image.stats()).isOpaque
}

/** Единый стиль гардероба: вещь без фона на сером градиенте, со светом сверху и мягкой тенью. */
async function studio(image: Sharp) {
  const W = 1200
  const H = 1714
  const trimmed = await image.clone().trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).png().toBuffer({ resolveWithObject: true })
  const wide = trimmed.info.width > trimmed.info.height
  const item = await sharp(trimmed.data).resize({ width: wide ? 860 : 900, height: 1260, fit: 'inside' }).png().toBuffer({ resolveWithObject: true })
  const left = Math.round((W - item.info.width) / 2)
  const top = Math.round((H - item.info.height) / 2 - 20)

  const alpha = await sharp(item.data).extractChannel('alpha').toBuffer()
  const shadow = async (blur: number, strength: number, down: number) => {
    const pad = blur * 3
    const { data, info } = await sharp(alpha).extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#000' })
      .blur(blur).linear(strength, 0).toColourspace('b-w').raw().toBuffer({ resolveWithObject: true })
    const input = await sharp({ create: { width: info.width, height: info.height, channels: 3, background: '#17181d' } })
      .joinChannel(data, { raw: { width: info.width, height: info.height, channels: 1 } }).png().toBuffer()
    return { input, left: left - pad, top: top - pad + down }
  }
  const backdrop = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <radialGradient id="g" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#e9e9ea"/><stop offset=".5" stop-color="#d3d3d6"/><stop offset="1" stop-color="#a9a9af"/></radialGradient>
    <rect width="100%" height="100%" fill="url(#g)"/></svg>`)
  const photo = await sharp(backdrop)
    .composite([await shadow(42, 0.34, 46), await shadow(9, 0.3, 10), { input: item.data, left, top }])
    .webp({ quality: 88 }).toBuffer()
  const cutout = await sharp(trimmed.data).resize({ width: 900, height: 1200, fit: 'inside', withoutEnlargement: true }).webp({ quality: 88 }).toBuffer()
  return { photo, width: W, height: H, cutout }
}

/**
 * Убирает ровный студийный фон: «заливка» от краёв по светлым нейтральным пикселям с плавными переходами.
 * Если фон не студийный или результат сомнительный, возвращает null, и в луке будет обычное фото.
 */
async function cutOut(image: Sharp): Promise<Buffer | null> {
  const { data, info } = await image.clone().flatten({ background: '#fff' }).removeAlpha()
    .resize({ width: 900, height: 1200, fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  const n = w * h
  const lum = new Float32Array(n)
  for (let i = 0; i < n; i++) lum[i] = (data[i * 3] + data[i * 3 + 1] + data[i * 3 + 2]) / 3
  const sat = (i: number) => {
    const [r, g, b] = data.subarray(i * 3, i * 3 + 3)
    return Math.max(r, g, b) - Math.min(r, g, b)
  }
  const median = (list: number[]) => list.sort((p, q) => p - q)[list.length >> 1]

  const border: number[] = []
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x)
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1)
  const studio = border.filter((i) => sat(i) < 16 && lum[i] > 200)
  if (studio.length < border.length * 0.55) return null
  const base = median(studio.map((i) => lum[i]))
  const warm = median(studio.map((i) => data[i * 3] - data[i * 3 + 1]))
  const cool = median(studio.map((i) => data[i * 3 + 2] - data[i * 3 + 1]))
  const high = studio.map((i) => lum[i]).sort((p, q) => p - q)[Math.floor(studio.length * 0.98)] + 2

  // Похоже на фон: тот же оттенок, не светлее фона, темнее только в пределах мягкой тени, без резких переходов рядом.
  const plain = new Uint8Array(n)
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2]
    if (Math.abs(r - g - warm) > 6 || Math.abs(b - g - cool) > 6 || lum[i] > high || lum[i] < base - 70) continue
    const step = Math.max(Math.abs(lum[i + 1] - lum[i - 1]), Math.abs(lum[i + w] - lum[i - w]))
    if (step <= 5) plain[i] = 1
  }
  for (const i of border) if (Math.abs(lum[i] - base) < 24 && sat(i) < 16) plain[i] = 1

  // Заливка идёт только там, где рядом тоже фон: так она не просачивается внутрь вещи через узкие щели.
  const R = 2
  const wide = (i: number) => {
    const x = i % w, y = (i - x) / w
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const X = x + dx, Y = y + dy
      if (X >= 0 && Y >= 0 && X < w && Y < h && !plain[Y * w + X]) return false
    }
    return true
  }
  const core = new Uint8Array(n)
  const stack = border.filter((i) => plain[i] && wide(i))
  for (const i of stack) core[i] = 1
  while (stack.length) {
    const i = stack.pop()!
    const x = i % w
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= n || core[j] || !plain[j] || !wide(j)) continue
      core[j] = 1
      stack.push(j)
    }
  }
  const back = new Uint8Array(n)
  for (let i = 0; i < n; i++) if (core[i]) {
    const x = i % w, y = (i - x) / w
    for (let dy = -R - 1; dy <= R + 1; dy++) for (let dx = -R - 1; dx <= R + 1; dx++) {
      const X = x + dx, Y = y + dy
      if (X >= 0 && Y >= 0 && X < w && Y < h) back[Y * w + X] = 1
    }
  }

  const kept = n - back.reduce((p, q) => p + q, 0)
  if (kept < n * 0.03 || kept > n * 0.8) return null

  const mask = Buffer.alloc(n)
  for (let i = 0; i < n; i++) mask[i] = back[i] ? 0 : 255
  // Медиана убирает пыль, размытие с порогом чуть подрезает край и сглаживает его.
  const alpha = await sharp(mask, { raw: { width: w, height: h, channels: 1 } })
    .median(5).blur(1.2).linear(1.9, -150).toColourspace('b-w').raw().toBuffer()
  const rgba = await sharp(data, { raw: { width: w, height: h, channels: 3 } })
    .joinChannel(alpha, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer()
  return sharp(rgba).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).webp({ quality: 84 }).toBuffer()
}
