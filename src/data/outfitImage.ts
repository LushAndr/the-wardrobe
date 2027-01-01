import type { Piece } from './model'

const WIDTH = 1200
const HEIGHT = 1600

async function load(src: string) {
  const image = new Image()
  // Только что добавленное фото пока лежит на GitHub: без этого браузер не даст сохранить картинку.
  if (src.startsWith('http') && !src.startsWith(location.origin)) image.crossOrigin = 'anonymous'
  image.src = src
  await image.decode()
  return image
}

/** Рисует холст лука в JPG. Картинки берёт из DOM: там уже есть и фото, и силуэты. */
export async function renderOutfit(stage: HTMLElement, pieces: Piece[]): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')!
  const light = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.4, 0, WIDTH / 2, HEIGHT * 0.4, HEIGHT * 0.75)
  light.addColorStop(0, '#e9e9ea')
  light.addColorStop(0.5, '#d3d3d6')
  light.addColorStop(1, '#a9a9af')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const nodes = new Map([...stage.querySelectorAll<HTMLElement>('[data-item]')].map((n) => [n.dataset.item, n]))
  for (const piece of pieces) {
    const node = nodes.get(piece.itemId)
    const source = node?.querySelector<HTMLImageElement | SVGSVGElement>('.photo, .garment')
    if (!node || !source) continue
    let image: HTMLImageElement
    let inset = 0
    if (source instanceof HTMLImageElement) {
      image = await load(source.src)
    } else {
      const svg = source.cloneNode(true) as SVGSVGElement
      svg.setAttribute('width', '1000')
      svg.setAttribute('height', '1200')
      image = await load(`data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`)
      inset = 0.07 // как padding у .garment
    }
    const boxW = (node.offsetWidth / stage.clientWidth) * WIDTH
    const boxH = (node.offsetHeight / stage.clientHeight) * HEIGHT
    const pad = boxW * inset * 2
    const ratio = Math.min((boxW - pad) / image.naturalWidth, (boxH - pad) / image.naturalHeight)
    const w = image.naturalWidth * ratio
    const h = image.naturalHeight * ratio
    ctx.shadowColor = '#17181d42'
    ctx.shadowBlur = 28
    ctx.shadowOffsetY = 18
    ctx.drawImage(image, piece.x * WIDTH - w / 2, piece.y * HEIGHT - h / 2, w, h)
  }
  return new Promise((done, fail) =>
    canvas.toBlob((b) => (b ? done(b) : fail(new Error('пустая картинка'))), 'image/jpeg', 0.92))
}

/** На телефоне открывает «Поделиться» (оттуда можно сохранить в галерею), на компьютере скачивает файл. */
export async function savePicture(blob: Blob, name: string) {
  const file = new File([blob], `${name.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'Лук'}.jpg`, { type: blob.type })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return // передумали
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
