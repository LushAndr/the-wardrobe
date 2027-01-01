import { Download, ExternalLink } from 'lucide-react'
import { plural } from '../data/model'
import { downloadList, LINKS } from '../data/repo'
import { useWardrobe } from '../data/store'
import { Modal } from './Modal'

const GitHubLink = ({ href, children }: { href: string | null; children: string }) =>
  href && <a className="btn" href={href} target="_blank" rel="noreferrer"><ExternalLink /> {children}</a>

export function AddGuide({ onClose }: { onClose: () => void }) {
  return (
    <Modal label="Новая вещь" onClose={onClose}>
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

export function PublishGuide({ onClose }: { onClose: () => void }) {
  const data = useWardrobe()
  return (
    <Modal label="Опубликовать изменения" onClose={onClose}>
      <p>{plural(data.unpublished, 'изменение', 'изменения', 'изменений')} пока только на этом устройстве. Чтобы увидеть их везде:</p>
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
