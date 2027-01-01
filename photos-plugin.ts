import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { preparePhoto } from './photo-tools.ts'

const DIR = resolve(import.meta.dirname, 'photos')
const CACHE = resolve(import.meta.dirname, 'node_modules/.cache/garderob')
const ID = 'virtual:photos'

type Photo = { url: string; cutout: string | null; width: number; height: number }

/** Превращает папку photos/ в модуль { 'имя файла': Photo }. Сами файлы в папке не меняются. */
export function photos(): Plugin {
  const ready = new Map<string, Buffer>() // путь на сайте → содержимое

  async function prepare(source: Buffer, tools: Buffer): Promise<Photo> {
    // Хеш включает сам код обработки: изменили его, и кэш обновится.
    const hash = createHash('sha256').update(tools).update(source).digest('hex').slice(0, 16)
    const paths = { url: `photos/${hash}.webp`, cutout: `photos/${hash}-cut.webp` }
    const files = { meta: resolve(CACHE, `${hash}.json`), url: resolve(CACHE, `${hash}.webp`), cutout: resolve(CACHE, `${hash}-cut.webp`) }
    try {
      const photo: Photo = JSON.parse(await readFile(files.meta, 'utf8'))
      ready.set(paths.url, await readFile(files.url))
      if (photo.cutout) ready.set(paths.cutout, await readFile(files.cutout))
      return photo
    } catch { /* в кэше ещё нет */ }

    const { photo: image, cutout, width, height } = await preparePhoto(source)
    const photo: Photo = { url: `./${paths.url}`, cutout: cutout && `./${paths.cutout}`, width, height }
    ready.set(paths.url, image)
    await writeFile(files.url, image)
    if (cutout) {
      ready.set(paths.cutout, cutout)
      await writeFile(files.cutout, cutout)
    }
    await writeFile(files.meta, JSON.stringify(photo)) // последним: есть описание, значит есть и файлы
    return photo
  }

  async function collect() {
    await mkdir(CACHE, { recursive: true })
    const tools = await readFile(resolve(import.meta.dirname, 'photo-tools.ts'))
    const names = (await readdir(DIR)).filter((f) => !f.startsWith('.')).sort()
    const result: Record<string, Photo | undefined> = Object.fromEntries(names.map((n) => [n, undefined]))
    const queue = [...names]
    ready.clear()
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let name = queue.shift(); name; name = queue.shift()) {
        try {
          result[name] = await prepare(await readFile(resolve(DIR, name)), tools)
        } catch (e) {
          // Одно неподходящее фото не должно ронять весь сайт. ::warning:: виден в GitHub Actions.
          console.warn(`::warning::Фото «${name}» пропущено, нужен JPG, PNG или WebP: ${(e as Error).message}`)
        }
      }
    }))
    return result
  }

  return {
    name: 'garderob-photos',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    async load(id) {
      if (id !== `\0${ID}`) return
      const result = await collect()
      if (this.environment.mode === 'build') {
        for (const [fileName, source] of ready) this.emitFile({ type: 'asset', fileName, source })
      }
      return `export default ${JSON.stringify(result)}`
    },
    configureServer(server) {
      server.watcher.add(DIR)
      server.watcher.on('all', (_event, path) => {
        if (!resolve(path).startsWith(DIR)) return
        const module = server.moduleGraph.getModuleById(`\0${ID}`)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      })
      server.middlewares.use((req, res, next) => {
        const image = ready.get((req.url ?? '').slice(1).split('?')[0])
        if (!image) return next()
        res.setHeader('Content-Type', 'image/webp')
        res.end(image)
      })
    },
  }
}
