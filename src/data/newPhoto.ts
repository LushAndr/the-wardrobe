import type { NewPhoto } from './github'

const MAX = 1600

/**
 * Готовит снимок к отправке: уменьшает и перерисовывает, заодно стирая координаты съёмки.
 * Вещь без фона остаётся PNG: по этому расширению сайт понимает, что её надо ставить на серый фон.
 */
export async function preparePhoto(file: Blob): Promise<NewPhoto> {
  let image: ImageBitmap
  try {
    image = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Это фото не открывается. Подойдут JPG, PNG и WebP.')
  }
  const scale = Math.min(1, MAX / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()

  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  let clear = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] < 128) clear++
  const cutout = clear > data.length / 4 / 100
  if (clear === data.length / 4) throw new Error('Фото пустое: на нём ничего не видно.')

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, cutout ? 'image/png' : 'image/jpeg', 0.9))
  if (!blob) throw new Error('Не удалось подготовить фото')
  const day = new Date().toISOString().slice(0, 10)
  return { name: `${day}-${crypto.randomUUID().slice(0, 8)}.${cutout ? 'png' : 'jpg'}`, data: blob }
}
