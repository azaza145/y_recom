import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Resource } from './data/resources'
import { useHashRoute, useUser } from './store'
import { Home } from './pages/Home'
import { ForYou } from './pages/ForYou'
import { Catalogue } from './pages/Catalogue'
import { Lab } from './pages/Lab'
import { ResourceModal } from './ui/ResourceModal'
import { Auth } from './pages/Auth'
import { useSession, type Session } from './auth'
import { CursorFollower, PageCurtain, SmoothScroll, jumpTo } from './fx/fx'
import { IconFlask, IconGrid, IconLogo, IconLogout, IconSparkles } from './ui/icons'
import './styles.css'

const NAV = [
  { route: 'pour-vous', label: 'Pour vous', icon: IconSparkles },
  { route: 'catalogue', label: 'Catalogue', icon: IconGrid },
  { route: 'lab', label: 'Laboratoire', icon: IconFlask },
]

const FOOTER = 'Recsys Lab : démonstration inspirée de « Learning Recsys Lab ». Catalogue : curriculum freeCodeCamp (BSD-3-Clause), durées et popularité estimées. Comptes et profils conservés uniquement dans ce navigateur.'

const PROTECTED = new Set(NAV.map(n => n.route))

function App() {
  const { session, login, logout } = useSession()
  const [route, go] = useHashRoute()
  const [next, setNext] = useState('pour-vous')

  // Pages personnelles : sans session, on affiche la connexion puis on revient à la page demandée.
  const needsAuth = !session && (PROTECTED.has(route) || route === 'connexion' || route === 'inscription')
  const onAuth = (s: Session) => { login(s); go(PROTECTED.has(route) ? route : next) }
  // Mémorise la page protégée demandée (seulement quand l'adresse change, pas à la déconnexion).
  useEffect(() => { if (!session && PROTECTED.has(route)) setNext(route) }, [route]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (session && (route === 'connexion' || route === 'inscription')) go(next) }, [session, route]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <SmoothScroll />
      <CursorFollower />
      <PageCurtain route={route} />
      <a className="skip" href="#main" onClick={e => jumpTo(e, 'main')}>Aller au contenu</a>
      <header className="topbar">
        <div className="container topbar__inner">
          <a href="#" className="brand" aria-label="Recsys Lab, accueil"><IconLogo />Recsys Lab</a>
          <nav aria-label="Navigation principale">
            <ul className="nav">
              {NAV.map(({ route: r, label, icon: Icon }) => (
                <li key={r}>
                  <a href={`#${r}`} className={route === r ? 'is-on' : ''} aria-current={route === r ? 'page' : undefined}>
                    <Icon /><span>{label}</span>
                  </a>
                </li>
              ))}
              {session ? (
                <li className="account">
                  <span className="avatar" aria-hidden="true">{session.name.slice(0, 1).toUpperCase()}</span>
                  <span className="account__name">{session.name}</span>
                  <button className="icon-btn" onClick={() => { logout(); setNext('pour-vous'); go('') }} aria-label={`Se déconnecter (${session.email})`}><IconLogout /></button>
                </li>
              ) : (
                <li><a href="#connexion" className={`nav__cta ${needsAuth ? 'is-on' : ''}`}>Connexion</a></li>
              )}
            </ul>
          </nav>
        </div>
      </header>

      {needsAuth
        ? <main id="main"><Auth key={route} onAuth={onAuth} initialMode={route === 'inscription' ? 'signup' : 'login'} /></main>
        : session ? <Workspace key={session.id} session={session} route={route} go={go} />
        : <>
            <main id="main"><Home go={go} /></main>
            <footer className="footer container"><p>{FOOTER}</p></footer>
          </>}
    </>
  )
}

function Workspace({ session, route, go }: { session: Session; route: string; go: (r: string) => void }) {
  const api = useUser(session.id)
  const [opened, setOpened] = useState<Resource | null>(null)
  const open = (r: Resource) => setOpened(r)
  return (
    <>
      <main id="main">
        {route === 'pour-vous' ? <ForYou api={api} open={open} />
          : route === 'catalogue' ? <Catalogue api={api} open={open} />
          : route === 'lab' ? <Lab api={api} open={open} />
          : <Home go={go} />}
      </main>

      <footer className="footer container">
        <p>{FOOTER}</p>
        <ResetButton onReset={api.reset} />
      </footer>

      {opened && <ResourceModal key={opened.id} resource={opened} api={api} onClose={() => setOpened(null)} />}
    </>
  )
}

function ResetButton({ onReset }: { onReset: () => void }) {
  const [armed, setArmed] = useState(false)
  return armed
    ? <span className="with-icon">Effacer intérêts, favoris et retours ?
        <button className="link-btn danger" onClick={() => { onReset(); setArmed(false) }}>Oui, effacer</button>
        <button className="link-btn" onClick={() => setArmed(false)}>Annuler</button></span>
    : <button className="link-btn" onClick={() => setArmed(true)}>Effacer mon profil local</button>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
