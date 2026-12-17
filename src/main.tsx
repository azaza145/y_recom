import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Resource } from './data/resources'
import { useHashRoute, useUser } from './store'
import { Home } from './pages/Home'
import { ForYou } from './pages/ForYou'
import { Catalogue } from './pages/Catalogue'
import { Lab } from './pages/Lab'
import { ResourceModal } from './ui/ResourceModal'
import { IconFlask, IconGrid, IconLogo, IconSparkles } from './ui/icons'
import './styles.css'

const NAV = [
  { route: 'pour-vous', label: 'Pour vous', icon: IconSparkles },
  { route: 'catalogue', label: 'Catalogue', icon: IconGrid },
  { route: 'lab', label: 'Laboratoire', icon: IconFlask },
]

function App() {
  const api = useUser()
  const [route, go] = useHashRoute()
  const [opened, setOpened] = useState<Resource | null>(null)
  const open = (r: Resource) => setOpened(r)

  return (
    <>
      <a className="skip" href="#main">Aller au contenu</a>
      <header className="topbar">
        <div className="container topbar__inner">
          <a href="#/" className="brand" aria-label="Recsys Lab, accueil"><IconLogo />Recsys Lab</a>
          <nav aria-label="Navigation principale">
            <ul className="nav">
              {NAV.map(({ route: r, label, icon: Icon }) => (
                <li key={r}>
                  <a href={`#/${r}`} className={route === r ? 'is-on' : ''} aria-current={route === r ? 'page' : undefined}>
                    <Icon /><span>{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main">
        {route === 'pour-vous' ? <ForYou api={api} open={open} />
          : route === 'catalogue' ? <Catalogue api={api} open={open} />
          : route === 'lab' ? <Lab api={api} open={open} />
          : <Home go={go} />}
      </main>

      <footer className="footer container">
        <p>Recsys Lab : démonstration pédagogique inspirée de « Learning Recsys Lab ». Données synthétiques, profil conservé uniquement dans ce navigateur.</p>
        <button className="link-btn" onClick={() => { if (confirm('Effacer votre profil local ?')) api.reset() }}>Effacer mon profil local</button>
      </footer>

      {opened && <ResourceModal key={opened.id} resource={opened} api={api} onClose={() => setOpened(null)} />}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
