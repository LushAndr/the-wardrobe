import { Boxes, Layers, Plus, Shirt } from 'lucide-react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useState } from 'react'
import { createHashRouter, Link, NavLink, Outlet, RouterProvider, ScrollRestoration, useSearchParams } from 'react-router-dom'
import { plural } from './data/model'
import { isDemo } from './data/repo'
import { StoreProvider, useWardrobe } from './data/store'
import { Builder } from './pages/Builder'
import { CapsulePage, Capsules } from './pages/Capsules'
import { Catalog } from './pages/Catalog'
import { ItemPage } from './pages/ItemPage'
import { Outfits } from './pages/Outfits'
import { HangerIcon } from './ui/Card'
import { AddGuide, ConnectGuide, PublishGuide } from './ui/Guides'
import { ItemForm, newItem } from './ui/ItemForm'
import { RailDrawer } from './ui/RailDrawer'

const router = createHashRouter([{
  element: <Shell />,
  children: [
    { path: '/', element: <Catalog /> },
    { path: '/item/:id', element: <ItemPage /> },
    { path: '/outfits', element: <Outfits /> },
    { path: '/outfits/new', element: <Builder /> },
    { path: '/outfits/:id', element: <Builder /> },
    { path: '/capsules', element: <Capsules /> },
    { path: '/capsules/:id', element: <CapsulePage /> },
    { path: '*', element: <Catalog /> },
  ],
}])

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider><RouterProvider router={router} /></StoreProvider>
    </MotionConfig>
  )
}

function Shell() {
  const [params, setParams] = useSearchParams()
  const { byId, rail, toastText, unpublished, connected, waiting, saving, syncError, retry } = useWardrobe()
  const [blank, setBlank] = useState(newItem)
  const [railOpen, setRailOpen] = useState(false)
  const close = () => setParams({}, { replace: true, preventScrollReset: true })
  const show = (edit: string) => setParams({ edit }, { preventScrollReset: true })
  const edit = params.get('edit')
  const editing = byId.get(edit ?? '')

  return (
    <>
      <header className="top">
        <Link viewTransition to="/" className="brand" lang="en">The Wardrobe</Link>
        <nav className="nav" aria-label="Разделы">
          <NavLink viewTransition to="/" end><Shirt />Вещи</NavLink>
          <NavLink viewTransition to="/outfits"><Layers />Луки</NavLink>
          <NavLink viewTransition to="/capsules"><Boxes />Капсулы</NavLink>
        </nav>
        <div className="top-actions">
          <button type="button" className="icon-btn" aria-label="Добавить вещь" title="Добавить вещь" onClick={() => { setBlank(newItem()); show('new') }}><Plus /></button>
          <button type="button" className="icon-btn rail-btn" title="Штанга" onClick={() => setRailOpen(true)}
            aria-label={`Штанга: ${plural(rail.length, 'вещь', 'вещи', 'вещей')}`}>
            <HangerIcon />
            {rail.length > 0 && (
              <motion.span key={rail.length} className="badge" initial={{ scale: 1.6 }} animate={{ scale: 1 }}>{rail.length}</motion.span>
            )}
          </button>
        </div>
      </header>
      {isDemo ? <p className="notice">Это вещи для примера. Они исчезнут, когда вы добавите первое фото.</p>
        : connected ? (syncError ? (
          <p className="notice" role="alert">
            {waiting > 0 && 'Изменения пока только на этом устройстве. '}{syncError}{' '}
            <button type="button" className="text-btn" onClick={retry} disabled={saving}>Повторить</button>{' '}
            <button type="button" className="text-btn" onClick={() => show('key')}>Ключ</button>
          </p>
        ) : (saving || waiting > 0) && <p className="notice" role="status">Сохраняю на GitHub…</p>)
        : unpublished > 0 && (
          <p className="notice">
            {plural(unpublished, 'изменение', 'изменения', 'изменений')} только на этом устройстве.{' '}
            <button type="button" className="text-btn" onClick={() => show('publish')}>Опубликовать</button>
          </p>
        )}
      <main><Outlet /></main>
      {/* Каталог помнит место прокрутки, остальные страницы открываются сверху. */}
      <ScrollRestoration getKey={(l) => (l.pathname === '/' || l.key === 'default' ? l.pathname : l.key)} />
      <AnimatePresence>
        {editing && <ItemForm key={`edit-${edit}`} item={editing} onClose={close} />}
        {!editing && edit === 'new' && (connected
          ? <ItemForm key={blank.id} item={blank} onClose={close} onKey={() => show('key')} />
          : <AddGuide key="new" onClose={close} onConnect={() => show('key')} />)}
        {!editing && edit === 'key' && <ConnectGuide key="key" onClose={close} />}
        {!editing && edit === 'publish' && <PublishGuide key="publish" onClose={close} onConnect={() => show('key')} />}
        {railOpen && <RailDrawer key="rail" onClose={() => setRailOpen(false)} />}
      </AnimatePresence>
      <div className="toast-zone" role="status">
        <AnimatePresence>
          {toastText && (
            <motion.p key={toastText} className="toast" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{toastText}</motion.p>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}
