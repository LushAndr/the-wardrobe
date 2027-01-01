import { Download, ExternalLink, KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { plural } from '../data/model'
import { NEW_KEY_URL, REPO } from '../data/github'
import { downloadList, isDemo, LINKS } from '../data/repo'
import { useWardrobe } from '../data/store'
import { Modal } from './Modal'

const GitHubLink = ({ href, children }: { href: string | null; children: string }) =>
  href && <a className="btn" href={href} target="_blank" rel="noreferrer"><ExternalLink /> {children}</a>

function ConnectOffer({ onConnect }: { onConnect: () => void }) {
  if (isDemo || !REPO) return null
  return (
    <div className="offer">
      <p>Подключите GitHub один раз, и всё будет сохраняться прямо здесь, одной кнопкой.</p>
      <button type="button" className="btn primary" onClick={onConnect}><KeyRound /> Подключить GitHub</button>
      <p className="form-sub">Или вручную:</p>
    </div>
  )
}

export function ConnectGuide({ onClose }: { onClose: () => void }) {
  const { connected, connect, disconnect, toast } = useWardrobe()
  const [token, setToken] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await connect(token.trim())
      toast('GitHub подключён')
      onClose()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal label="Подключение к GitHub" onClose={onClose}>
      {connected && (
        <div className="offer">
          <p>GitHub подключён на этом устройстве. Ниже можно заменить ключ, если он истёк.</p>
          <button type="button" className="btn" onClick={() => { disconnect(); toast('Ключ удалён с этого устройства'); onClose() }}>Отключить</button>
        </div>
      )}
      <ol className="steps">
        <li>
          <p>Откройте страницу нового ключа. Название, срок и разрешение уже заполнены.</p>
          <GitHubLink href={NEW_KEY_URL}>Создать ключ</GitHubLink>
        </li>
        <li><p>В <b>Repository access</b> выберите <b>Only select repositories</b> и отметьте <b>{REPO}</b>. Так ключ не получит доступ к остальному.</p></li>
        <li><p>Внизу нажмите <b>Generate token</b>, подтвердите и скопируйте ключ. GitHub покажет его только один раз.</p></li>
        <li>
          <form className="form" onSubmit={submit}>
            <label className="field">Вставьте ключ сюда
              <input type="password" required autoComplete="off" autoCapitalize="off" spellCheck={false}
                placeholder="github_pat_…" value={token} onChange={(e) => setToken(e.target.value)} />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn primary" disabled={busy}>{busy ? 'Проверяю…' : 'Подключить'}</button>
          </form>
        </li>
      </ol>
      <p className="hint">Ключ хранится только в этом браузере и отправляется только в GitHub. Никому его не показывайте. Если потеряете телефон, удалите ключ в настройках GitHub.</p>
    </Modal>
  )
}

export function AddGuide({ onClose, onConnect }: { onClose: () => void; onConnect: () => void }) {
  return (
    <Modal label="Новая вещь" onClose={onClose}>
      <ConnectOffer onConnect={onConnect} />
      <ol className="steps">
        <li>
          <p>Загрузите одно или несколько фото в папку <code>photos</code> в репозитории. Подойдут JPG, PNG и WebP, размер уменьшится сам.</p>
          <GitHubLink href={LINKS.uploadPhoto}>Загрузить фото</GitHubLink>
        </li>
        <li><p>Подождите пару минут, пока GitHub обновит сайт, и перезагрузите страницу. Новые фото появятся первыми в списке.</p></li>
        <li><p>Откройте её, нажмите «Описать вещь» и заполните описание. Там же к вещи можно добавить остальные её фото.</p></li>
      </ol>
      <p className="hint">Скриншоты из приложения магазина обрежутся сами. Чтобы вещь выглядела как остальные, загрузите её вырезанной, с прозрачным фоном (PNG). Серый фон и тень добавятся автоматически.</p>
    </Modal>
  )
}

export function PublishGuide({ onClose, onConnect }: { onClose: () => void; onConnect: () => void }) {
  const data = useWardrobe()
  return (
    <Modal label="Опубликовать изменения" onClose={onClose}>
      <p>{plural(data.unpublished, 'изменение', 'изменения', 'изменений')} пока только на этом устройстве.</p>
      <ConnectOffer onConnect={onConnect} />
      <ol className="steps">
        <li>
          <p>Скачайте обновлённый список.</p>
          <button type="button" className="btn primary"
            onClick={() => downloadList({ items: data.items, outfits: data.outfits, capsules: data.capsules })}>
            <Download /> Скачать wardrobe.json
          </button>
        </li>
        <li>
          <p>Загрузите его в корень репозитория, заменив старый. Имя должно остаться <code>wardrobe.json</code>.</p>
          <GitHubLink href={LINKS.uploadList}>Загрузить список</GitHubLink>
        </li>
      </ol>
      <p className="hint">Если меняли что-то и на другом устройстве, сначала опубликуйте там и обновите эту страницу, иначе новый файл заменит те правки.</p>
    </Modal>
  )
}
