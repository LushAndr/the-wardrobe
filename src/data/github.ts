/** Чтение и запись репозитория прямо из браузера по ключу владельца. */
const env = import.meta.env as Record<string, string | undefined>

/** «владелец/репозиторий». Подставляет GitHub Actions, локально пусто. */
export const REPO = env.VITE_REPO
// Другие адреса нужны только для проверки на подставном сервере.
const API = `${env.VITE_GITHUB_API ?? 'https://api.github.com'}/repos/${REPO}`
const RAW = `${env.VITE_GITHUB_RAW ?? 'https://raw.githubusercontent.com'}/${REPO}/main`
const LIST = 'wardrobe.json'

export const rawPhoto = (name: string) => `${RAW}/photos/${encodeURIComponent(name)}`
export const NEW_KEY_URL = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({
  name: 'The Wardrobe', description: 'Сайт The Wardrobe: сохранение вещей, луков и капсул',
  target_name: REPO?.split('/')[0] ?? '', expires_in: '366', contents: 'write',
})}`

export type RawList = { items?: Record<string, unknown>[]; outfits?: unknown[]; capsules?: unknown[] }
/** Состояние репозитория: список вещей и имена файлов в photos/. */
export type Remote = { list: RawList; files: string[] }
export type NewPhoto = { name: string; data: Blob }

class GitHubError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function call<T>(token: string, path: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  let res: Response
  try {
    res = await fetch(API + path, {
      method, cache: 'no-store', body: body ? JSON.stringify(body) : undefined,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    })
  } catch {
    throw new GitHubError(0, 'Нет связи с GitHub. Проверьте интернет и попробуйте ещё раз.')
  }
  if (res.ok) return res.json()
  throw new GitHubError(res.status,
    res.status === 401 ? 'Ключ не подходит или истёк. Создайте новый.'
      : res.status === 403 || res.status === 404 ? `У ключа нет права менять репозиторий ${REPO}. Проверьте репозиторий и разрешение Contents: Read and write.`
        : `GitHub ответил ошибкой ${res.status}. Попробуйте ещё раз чуть позже.`)
}

type Tree = { sha: string; tree: { path: string; sha: string; type: string }[] }

async function head(token: string) {
  const ref = await call<{ object: { sha: string } }>(token, '/git/ref/heads/main')
  const commit = ref.object.sha
  const { tree } = await call<{ tree: { sha: string } }>(token, `/git/commits/${commit}`)
  const { tree: entries } = await call<Tree>(token, `/git/trees/${tree.sha}?recursive=1`)
  const files = entries.filter((e) => e.type === 'blob' && /^photos\/[^./][^/]*$/.test(e.path)).map((e) => e.path.slice(7))
  const listSha = entries.find((e) => e.path === LIST)?.sha
  const text = listSha ? decode((await call<{ content: string }>(token, `/git/blobs/${listSha}`)).content) : '{}'
  let list: RawList
  try {
    list = JSON.parse(text)
  } catch {
    throw new Error(`Файл ${LIST} на GitHub повреждён: его не удаётся прочитать.`)
  }
  return { commit, tree: tree.sha, text, remote: { list, files } satisfies Remote }
}

export const fetchRemote = async (token: string) => (await head(token)).remote

/** Проверяет ключ настоящей записью: создаёт блоб, который ни к чему не привязан и на сайт не влияет. */
export async function checkKey(token: string) {
  await call(token, '/git/blobs', { content: 'the-wardrobe', encoding: 'utf-8' })
}

/**
 * Записывает фото и список одним коммитом. Список каждый раз берётся свежий, правки ложатся поверх,
 * поэтому сохранённое с другого устройства не теряется.
 */
export async function commit(token: string, message: string, change: {
  add: NewPhoto[]
  remove: string[]
  edit: (list: RawList) => RawList
}): Promise<Remote> {
  const blobs = await Promise.all(change.add.map(async ({ name, data }) => {
    const { sha } = await call<{ sha: string }>(token, '/git/blobs', { content: await base64(data), encoding: 'base64' })
    return { path: `photos/${name}`, mode: '100644', type: 'blob', sha }
  }))
  const { owner } = await call<{ owner: { login: string; id: number } }>(token, '')
  // Скрытый адрес GitHub, чтобы настоящая почта не попала в открытую историю.
  const author = { name: owner.login, email: `${owner.id}+${owner.login}@users.noreply.github.com` }

  for (let attempt = 1; ; attempt++) {
    const now = await head(token)
    const list = change.edit(now.remote.list)
    const text = JSON.stringify(list, null, 2) + '\n'
    const gone = change.remove.filter((f) => now.remote.files.includes(f))
    const files = [...new Set([...now.remote.files.filter((f) => !gone.includes(f)), ...change.add.map((p) => p.name)])]
    const entries = [
      ...blobs,
      ...gone.map((f) => ({ path: `photos/${f}`, mode: '100644', type: 'blob', sha: null })),
      ...(text === now.text ? [] : [{ path: LIST, mode: '100644', type: 'blob', content: text }]),
    ]
    if (!entries.length) return now.remote
    const tree = await call<{ sha: string }>(token, '/git/trees', { base_tree: now.tree, tree: entries })
    const next = await call<{ sha: string }>(token, '/git/commits', { message, tree: tree.sha, parents: [now.commit], author })
    try {
      await call(token, '/git/refs/heads/main', { sha: next.sha, force: false }, 'PATCH')
      return { list, files }
    } catch (e) {
      // Кто-то успел сохранить раньше: берём новую версию и накладываем правки заново.
      if (!(e instanceof GitHubError && (e.status === 422 || e.status === 409)) || attempt === 4) throw e
    }
  }
}

function decode(content: string) {
  return new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g, '')), (c) => c.charCodeAt(0)))
}

function base64(blob: Blob) {
  return new Promise<string>((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done((reader.result as string).split(',')[1])
    reader.onerror = () => fail(new Error('Не удалось прочитать фото'))
    reader.readAsDataURL(blob)
  })
}
