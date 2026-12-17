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
import { Admin } from './pages/Admin'
import { Media } from './pages/Media'
import { Reels } from './pages/Reels'
import { Explorer } from './pages/Explorer'
import { useTimeTracker } from './ui/useTimeTracker'
import { isAdmin, ROLE_LABEL, useSession, type Session } from './auth'
import { IconChart, IconFlask, IconGrid, IconLogo, IconLogout, IconPhone, IconPlay, IconSparkles, IconVideo } from './ui/icons'
import './styles.css'

const NAV = [
  { route: 'explorer', label: 'Explorer', icon: IconPlay },
  { route: 'pour-vous', label: 'Pour vous', icon: IconSparkles },
  { route: 'catalogue', label: 'Catalogue', icon: IconGrid },
  { route: 'lab', label: 'Laboratoire', icon: IconFlask },
  { route: 'medias', label: 'Médias', icon: IconVideo },
  { route: 'reels', label: 'Reels', icon: IconPhone },
]
const ADMIN_NAV = { route: 'admin', label: 'Admin', icon: IconChart }
const PAGE_LABEL: Record<string, string> = { '': 'Accueil', explorer: 'Explorer', 'pour-vous': 'Pour vous', catalogue: 'Catalogue', lab: 'Laboratoire', medias: 'Médias', reels: 'Reels', admin: 'Admin' }

function SiteFooter({ onReset }: { onReset?: () => void }) {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <a href="#" className="brand"><IconLogo />e-withme</a>
          <p>La plateforme d’e-learning qui vous recommande la prochaine leçon, et vous montre pourquoi. Comptes et profils restent dans ce navigateur.</p>
        </div>
        <div>
          <h3>Produit</h3>
          <ul>{NAV.map(n => <li key={n.route}><a href={`#${n.route}`}>{n.label}</a></li>)}</ul>
        </div>
        <div>
          <h3>Données</h3>
          <ul>
            <li><a href="https://www.freecodecamp.org/learn" target="_blank" rel="noreferrer">Curriculum freeCodeCamp</a></li>
            <li><a href="https://github.com/freeCodeCamp/freeCodeCamp" target="_blank" rel="noreferrer">Source (BSD-3-Clause)</a></li>
            <li>Durées et popularité estimées</li>
            <li><a href="https://polyfork.dev" target="_blank" rel="noreferrer">Modèles 3D : Polyfork, CC BY 4.0</a></li>
          </ul>
        </div>
        <div>
          <h3>Projet</h3>
          <ul>
            <li><a href="https://github.com/azaza145/y_recom" target="_blank" rel="noreferrer">Code sur GitHub</a></li>
            <li><a href="https://github.com/MDSBD/sysrecomandation" target="_blank" rel="noreferrer">Inspiré de Learning Recsys Lab</a></li>
            <li><a href="https://github.com/admud/taste-index" target="_blank" rel="noreferrer">Méthode de design : Taste Index</a></li>
          </ul>
        </div>
      </div>
      <div className="container site-footer__legal">
        <span>Démonstration pédagogique, sans serveur.</span>
        {onReset && <ResetButton onReset={onReset} />}
      </div>
    </footer>
  )
}

const PROTECTED = new Set([...NAV.map(n => n.route), 'admin'])

function App() {
  const { session, login, logout, refresh } = useSession()
  const [route, go] = useHashRoute()
  const [next, setNext] = useState('pour-vous')

  // Pages personnelles : sans session, on affiche la connexion puis on revient à la page demandée.
  const needsAuth = !session && (PROTECTED.has(route) || route === 'connexion' || route === 'inscription')
  const onAuth = (s: Session) => { login(s); go(PROTECTED.has(route) ? route : next) }
  // Mémorise la page protégée demandée (seulement quand l'adresse change, pas à la déconnexion).
  useEffect(() => { if (!session && PROTECTED.has(route)) setNext(route) }, [route]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (session && (route === 'connexion' || route === 'inscription')) go(next) }, [session, route]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { window.scrollTo({ top: 0 }) }, [route])

  return (
    <>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); const m = document.getElementById('main'); m?.setAttribute('tabindex', '-1'); m?.focus() }}>Aller au contenu</a>
      <header className="topbar">
        <div className="container topbar__inner">
          <a href="#" className="brand" aria-label="e-withme, accueil"><IconLogo />e-withme</a>
          <nav aria-label="Navigation principale">
            <ul className="nav">
              {(isAdmin(session) ? [...NAV, ADMIN_NAV] : NAV).map(({ route: r, label, icon: Icon }) => (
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
                  <span className={`role role--${session.role}`}>{ROLE_LABEL[session.role]}</span>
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
        : session ? <Workspace key={session.id} session={session} route={route} go={go} onRoleChange={refresh} />
        : <>
            <main id="main"><Home go={go} /></main>
            <SiteFooter />
          </>}
    </>
  )
}

function Workspace({ session, route, go, onRoleChange }: { session: Session; route: string; go: (r: string) => void; onRoleChange: () => void }) {
  const api = useUser(session.id)
  const [opened, setOpened] = useState<Resource | null>(null)
  const open = (r: Resource) => setOpened(r)
  const who = { id: session.id, name: session.name }
  const page = PAGE_LABEL[route] ?? 'Accueil'
  // Le temps passé sur le panneau admin n'est pas compté comme une interaction.
  useTimeTracker(who, 'page', route || 'accueil', page, route !== 'admin')
  return (
    <>
      <main id="main">
        {route === 'explorer' ? <Explorer api={api} open={open} />
          : route === 'pour-vous' ? <ForYou api={api} open={open} />
          : route === 'catalogue' ? <Catalogue api={api} open={open} />
          : route === 'lab' ? <Lab api={api} open={open} />
          : route === 'medias' ? <Media who={who} />
          : route === 'reels' ? <Reels who={who} api={api} open={open} />
          : route === 'admin' ? (isAdmin(session) ? <Admin me={session} onRoleChange={onRoleChange} /> : <AdminOnly />)
          : <Home go={go} />}
      </main>

      <SiteFooter onReset={api.reset} />

      {opened && <ResourceModal key={opened.id} resource={opened} api={api} who={who} onClose={() => setOpened(null)} />}
    </>
  )
}

function AdminOnly() {
  return (
    <div className="container page">
      <h1 className="h1">Accès réservé</h1>
      <p className="section__lead">Votre rôle est « Utilisateur » : le panneau de suivi est réservé aux administrateurs. Déconnectez-vous puis choisissez le compte de test « Administrateur » sur la page de connexion.</p>
    </div>
  )
}

function ResetButton({ onReset }: { onReset: () => void }) {
  const [armed, setArmed] = useState(false)
  return armed
    ? <span className="with-icon">Effacer intérêts, favoris et retours ?
        <button className="link-btn danger-on-dark" onClick={() => { onReset(); setArmed(false) }}>Oui, effacer</button>
        <button className="link-btn" onClick={() => setArmed(false)}>Annuler</button></span>
    : <button className="link-btn" onClick={() => setArmed(true)}>Effacer mon profil local</button>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
