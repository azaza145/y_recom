import { useEffect, useMemo, useRef, useState } from 'react'
import CountUp from '../components/reactbits/CountUp/CountUp'
import AnimatedContent from '../components/reactbits/AnimatedContent/AnimatedContent'
import { KIND_LABEL, RESOURCES, TOPICS } from '../data/resources'
import { DEFAULT_PARAMS, METHODS, novelty, recommend, redundancy, type MethodId } from '../recsys/engine'
import { INDEX } from './ForYou'
import { IconArrowRight } from '../ui/icons'
import { LessonSpace } from '../ui/LessonSpace'
import { ModelStage } from '../ui/ModelStage'
import { KIND_MODELS } from '../ui/models'
import type { Kind } from '../data/resources'
import TiltedCard from '../components/reactbits/TiltedCard/TiltedCard'

const BY_ID = new Map(RESOURCES.map(r => [r.id, r]))
const DEMO_INTERESTS = ['css flexbox', 'react hooks', 'sql joins', 'python classes', 'accessibility']

const FORMULAS: Record<MethodId, string> = {
  popular: 'vues / max vues',
  random: 'U(0, 1), graine fixée',
  tfidf: 'cos(profil, bloc)',
  tfidf_mmr: 'λ·rel − (1−λ)·max sim',
  hybrid_mmr: 'α·contenu + (1−α)·pop.',
}

/** Le produit en direct : un intérêt choisi, le classement réel du moteur. */
function LiveRanking() {
  const [interest, setInterest] = useState(DEMO_INTERESTS[0])
  const result = useMemo(() => recommend('tfidf_mmr', { interests: interest, liked: [] }, RESOURCES, { ...DEFAULT_PARAMS, k: 4 }, INDEX), [interest])
  const max = Math.max(...result.items.map(i => i.relevance), 1e-9)
  return (
    <div className="demo" aria-label="Exemple de classement en direct">
      <div className="demo__bar">
        <span className="demo__label">Je veux apprendre</span>
        <div className="demo__chips" role="radiogroup" aria-label="Intérêt d’exemple">
          {DEMO_INTERESTS.map(t => (
            <button key={t} role="radio" aria-checked={interest === t} className={`chip chip--btn ${interest === t ? 'is-on' : ''}`} onClick={() => setInterest(t)}>{t}</button>
          ))}
        </div>
      </div>
      <ol className="demo__list" aria-live="polite">
        {result.items.map((it, i) => {
          const r = BY_ID.get(it.id)!
          return (
            <li key={`${interest}-${it.id}`} className="demo__item">
              <span className="demo__rank mono">{String(i + 1).padStart(2, '0')}</span>
              <div className="demo__body">
                <strong>{r.title}</strong>
                <span className="muted small">{KIND_LABEL[r.kind]} · {r.topic}</span>
                <span className="because">{it.because.map(b => <span key={b} className="chip">{b}</span>)}</span>
              </div>
              <span className="demo__score">
                <span className="mono">{it.relevance.toFixed(2)}</span>
                <span className="bar" aria-hidden="true"><span style={{ transform: `scaleX(${it.relevance / max})` }} /></span>
              </span>
            </li>
          )
        })}
      </ol>
      <p className="demo__foot mono">TF-IDF + MMR · λ 0,7 · {result.ms.toFixed(1)} ms · {RESOURCES.length} blocs</p>
    </div>
  )
}

/** Les quatre formats de leçon, chacun avec son objet 3D (Polyfork) recoloré dans la palette du site. */
function KindsSection() {
  const kinds = Object.keys(KIND_MODELS) as Kind[]
  return (
    <section className="section container kinds" aria-labelledby="kinds-title">
      <h2 className="h2" id="kinds-title">Quatre formats, du cours au projet.</h2>
      <p className="lead">Le moteur mélange les formats dans vos résultats. Faites tourner chaque objet pour le regarder de près.</p>
      <ul className="kinds__grid">
        {kinds.map(k => (
          <li key={k} className="kinds__item">
            <ModelStage kind={k} size={160} label={`Objet 3D du format ${KIND_LABEL[k]}`} />
            <div>
              <h3>{KIND_LABEL[k]}</h3>
              <p className="muted">{KIND_MODELS[k].caption}</p>
              <p className="mono small">{RESOURCES.filter(r => r.kind === k).length} leçons</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

const SPACE_INTERESTS = ['css grid', 'react state', 'sql', 'python data analysis', 'security']

/** Section 3D : la carte des leçons et le profil choisi relié à ses recommandations. */
function SpaceSection() {
  const [interest, setInterest] = useState(SPACE_INTERESTS[0])
  const ids = useMemo(() => recommend('tfidf_mmr', { interests: interest, liked: [] }, RESOURCES, { ...DEFAULT_PARAMS, k: 6 }, INDEX).items.map(i => i.id), [interest])
  return (
    <section className="section container space-section" aria-labelledby="space-title">
      <div className="space-section__head">
        <h2 className="h2" id="space-title">Les {RESOURCES.length} leçons, dans l’espace.</h2>
        <p className="lead">Chaque point est une leçon. Deux leçons au vocabulaire proche sont proches sur la carte. Choisissez un intérêt : votre profil apparaît en bleu, relié à ses six recommandations.</p>
        <div className="demo__chips" role="radiogroup" aria-label="Intérêt pour la carte">
          {SPACE_INTERESTS.map(t => (
            <button key={t} role="radio" aria-checked={interest === t} className="chip chip--btn" onClick={() => setInterest(t)}>{t}</button>
          ))}
        </div>
      </div>
      <LessonSpace index={INDEX} interests={interest} highlight={ids} caption="Projection 3D (MDS) des similarités TF-IDF entre leçons." />
    </section>
  )
}

const Reveal = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
  <AnimatedContent distance={12} duration={0.32} ease="power2.out" delay={delay} trigger="scroll">{children}</AnimatedContent>
)

export function Home({ go }: { go: (r: string) => void }) {
  const compare = useMemo(() => METHODS.map(m => {
    const res = recommend(m.id, { interests: 'react hooks', liked: [] }, RESOURCES, { ...DEFAULT_PARAMS, k: 5 }, INDEX)
    const ids = res.items.map(i => i.id)
    return { m, res, red: redundancy(ids, INDEX), nov: novelty(ids, RESOURCES), first: BY_ID.get(ids[0])!.title }
  }), [])

  return (
    <>
      <div className="hero-wrap">
      <HeroLoop />
      <section className="hero container">
        <div className="hero__copy">
          <p className="kicker">Pour les élèves de freeCodeCamp</p>
          <h1 className="h-display">Trouvez votre prochaine leçon, et voyez pourquoi.</h1>
          <p className="lead">
            Dites ce que vous voulez apprendre : Recsys Lab classe les {RESOURCES.length} blocs du curriculum freeCodeCamp
            avec TF-IDF et MMR, et affiche les mots qui justifient chaque rang.
          </p>
          <div className="hero__actions">
            <button className="btn btn--primary btn--lg" onClick={() => go('pour-vous')}>Obtenir mes recommandations<IconArrowRight /></button>
            <button className="link-btn link-btn--underline" onClick={() => go('lab')}>Comparer les 5 algorithmes</button>
          </div>
        </div>
        <LiveRanking />
      </section>
      </div>

      <section className="proof container" aria-label="Le catalogue en chiffres">
        <dl className="proof__nums">
          {[
            { to: RESOURCES.length, label: 'blocs du curriculum' },
            { to: RESOURCES.reduce((s, r) => s + r.steps, 0), label: 'étapes d’exercices' },
            { to: TOPICS.length, label: 'certifications' },
            { to: METHODS.length, label: 'algorithmes comparables' },
          ].map(s => (
            <div key={s.label}><dt>{s.label}</dt><dd><CountUp to={s.to} duration={1.2} trigger="view" separator=" " /></dd></div>
          ))}
        </dl>
        <p className="proof__row">{TOPICS.join('  ·  ')}</p>
      </section>

      <section className="section container steps">
        <Reveal>
          <h2 className="h2">Trois étapes, aucune boîte noire.</h2>
        </Reveal>
        <div className="steps__grid">
          <ol className="steps__list">
            <li><span className="steps__n mono">01</span><div><h3>Écrivez vos intérêts</h3><p>En anglais, comme le contenu : <code>css grid</code>, <code>react hooks</code>, <code>sql</code>. Sans profil, le site se rabat sur la popularité et vous le dit.</p></div></li>
            <li><span className="steps__n mono">02</span><div><h3>Réagissez aux leçons</h3><p>Un favori ou un « utile » ajoute la leçon à votre profil. « Pas utile » la retire de vos résultats.</p></div></li>
            <li><span className="steps__n mono">03</span><div><h3>Lisez le pourquoi</h3><p>Chaque résultat montre son score de pertinence et les termes qu’il partage avec votre profil.</p></div></li>
          </ol>
          <Reveal delay={0.08}>
            <div className="snippet-wrap">
              <TiltedCard
                containerHeight="300px" imageHeight="300px" imageWidth="100%" containerWidth="100%"
                rotateAmplitude={10} scaleOnHover={1.02} radius={14} glare={0.25} shadow={0.25} showTooltip={false}
                captionText="Résultat numéro 1, cliquer pour voir comment le score est calculé"
                backContent={
                  <div className="snippet snippet--back">
                    <span className="small muted">Comment ce score est calculé</span>
                    <ol className="snippet__calc">
                      <li>Profil = intérêts + leçons aimées, en vecteur TF-IDF.</li>
                      <li>Leçon = titre ×2, thème, mots-clés, description.</li>
                      <li><code>cos(profil, leçon) = 0.814</code></li>
                      <li>MMR λ 0,7 garde ce rang : rien de plus proche n’est déjà choisi.</li>
                    </ol>
                    <span className="small muted">Cliquer pour revenir</span>
                  </div>
                }
              >
                <div className="snippet">
                  <div className="snippet__head"><span className="rank mono">#1</span><span className="muted small">Atelier · Responsive Web Design</span></div>
                  <p className="snippet__title">Build a Flexbox Photo Gallery</p>
                  <div className="score__row"><span>Pertinence</span><span className="mono">0.814</span></div>
                  <div className="bar"><span style={{ transform: 'scaleX(0.81)' }} /></div>
                  <p className="because">Parce que : <span className="chip">photo gallery</span><span className="chip">build flexbox</span><span className="chip">flexbox photo</span></p>
                  <span className="snippet__flip small">Cliquer pour retourner la carte</span>
                </div>
              </TiltedCard>
              <p className="muted small snippet__caption">Un résultat réel du compte de démonstration (intérêts « css flexbox, responsive layout, accessibility »).</p>
            </div>
          </Reveal>
        </div>
      </section>

      <KindsSection />

      <SpaceSection />

      <section className="band">
        <div className="container section">
          <Reveal>
            <h2 className="h2">Même profil, cinq classements.</h2>
            <p className="lead lead--band">Le laboratoire lance les cinq méthodes sur le profil « react hooks » et compare leurs listes. Ces chiffres sont calculés à l’instant, dans votre navigateur.</p>
          </Reveal>
          <div className="table-wrap table-wrap--band">
            <table className="metrics metrics--band">
              <thead><tr><th scope="col">Méthode</th><th scope="col">Première leçon proposée</th><th scope="col">Redondance</th><th scope="col">Nouveauté</th></tr></thead>
              <tbody>
                {compare.map(c => (
                  <tr key={c.m.id}>
                    <th scope="row">{c.m.name}{c.res.fallback && <span className="chip chip--warn">repli</span>}</th>
                    <td>{c.first}</td>
                    <td className="mono">{c.red.toFixed(3)}</td>
                    <td className="mono">{c.nov.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn btn--invert" onClick={() => go('lab')}>Ouvrir le laboratoire<IconArrowRight /></button>
        </div>
      </section>

      <section className="section container methods">
        <Reveal>
          <h2 className="h2">Les méthodes, en une ligne chacune.</h2>
        </Reveal>
        <dl className="methods__table">
          {METHODS.map(m => (
            <div key={m.id} className="methods__row">
              <dt>{m.name}<span className="muted small">{m.family}</span></dt>
              <dd>{m.short}</dd>
              <dd className="mono">{FORMULAS[m.id]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="section container closing">
        <h2 className="h-display h-display--sm">Votre liste est prête en dix secondes.</h2>
        <div className="closing__side">
          <p className="lead">Créez un compte local ou utilisez le compte de démonstration. Rien n’est envoyé à un serveur.</p>
          <button className="btn btn--primary btn--lg" onClick={() => go('pour-vous')}>Obtenir mes recommandations<IconArrowRight /></button>
        </div>
      </section>
    </>
  )
}

/**
 * Vidéo en boucle derrière le haut de l'accueil (scripts/media/loop.js) : les leçons, un profil
 * et ses liens de recommandation. Muette, décorative, avec un bouton pause ; image fixe si l'utilisateur
 * préfère réduire les animations.
 */
function HeroLoop() {
  const ref = useRef<HTMLVideoElement>(null)
  // Pas de lecture si l'utilisateur réduit les animations, ni sur petit écran (la vidéo y est masquée).
  const reduce = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce), (max-width: 720px)').matches
  const [playing, setPlaying] = useState(!reduce)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (playing) v.play().catch(() => setPlaying(false)); else v.pause()
  }, [playing])
  return (
    <div className="hero-loop">
      <video ref={ref} className="hero-loop__video" muted loop playsInline preload={reduce ? 'none' : 'auto'} poster="./media/hero-loop.jpg" aria-hidden="true" tabIndex={-1}>
        <source src="./media/hero-loop.webm" type="video/webm" />
        <source src="./media/hero-loop.mp4" type="video/mp4" />
      </video>
      <button className="hero-loop__toggle" onClick={() => setPlaying(p => !p)} aria-pressed={!playing}>
        {playing ? 'Mettre l’animation en pause' : 'Lire l’animation'}
      </button>
    </div>
  )
}
