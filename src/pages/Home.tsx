import Aurora from '../components/reactbits/Aurora/Aurora'
import BlurText from '../components/reactbits/BlurText/BlurText'
import RotatingText from '../components/reactbits/RotatingText/RotatingText'
import GradientText from '../components/reactbits/GradientText/GradientText'
import StarBorder from '../components/reactbits/StarBorder/StarBorder'
import CountUp from '../components/reactbits/CountUp/CountUp'
import { RESOURCES, TOPICS, KIND_LABEL } from '../data/resources'
import { METHODS, type MethodId } from '../recsys/engine'
import { jumpTo, ClipReveal, DoubleMarquee, HorizontalPin, KineticTitle, Magnetic, StackCards, Tilt } from '../fx/fx'
import { IconArrowRight, IconFlask, IconGrid, IconSparkles, KindIcon } from '../ui/icons'

const STEPS = [
  { n: '1', title: 'Décrivez vos intérêts', text: 'Quelques mots-clés suffisent : css grid, react, sql… Sans profil, la plateforme se replie sur la popularité, et le dit.' },
  { n: '2', title: 'Explorez et réagissez', text: 'Favoris, utile ou pas utile : chaque retour explicite enrichit votre profil de contenu et retire ce qui ne vous sert pas.' },
  { n: '3', title: 'Comparez les algorithmes', text: 'Même profil, mêmes candidats : voyez comment chaque méthode classe les blocs, et pourquoi.' },
]

const FORMULAS: Record<MethodId, string> = {
  popular: 'score = vues / max vues',
  random: 'score ~ U(0, 1), graine fixée',
  tfidf: 'cos(profil, bloc) sur TF-IDF',
  tfidf_mmr: 'λ·rel − (1−λ)·max sim',
  hybrid_mmr: 'α·contenu + (1−α)·popularité',
}
const HUES = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899']

const TAG_ROW = [...new Set(RESOURCES.flatMap(r => r.tags))].filter(t => t.length < 22).slice(0, 18)
const FEATURED = ['workshop-cat-photo-app', 'workshop-flexbox-photo-gallery', 'lecture-working-with-data-in-react', 'lab-tribute-page']
  .map(id => RESOURCES.find(r => r.id === id)).filter(r => r !== undefined)

export function Home({ go }: { go: (r: string) => void }) {
  return (
    <>
      <section className="hero">
        <div className="hero__bg" aria-hidden="true">
          <Aurora colorStops={['#6366F1', '#8B5CF6', '#EC4899']} amplitude={1.1} blend={0.55} speed={0.6} />
        </div>
        <div className="hero__inner container">
          <p className="eyebrow"><IconSparkles width={16} height={16} />Recommandations sur le curriculum freeCodeCamp</p>
          <h1 className="hero__title">
            <BlurText text="Des cours qui vous ressemblent," animateBy="words" delay={90} className="hero__line" trigger="load" />
            <span className="hero__line hero__rotating">
              classés par&nbsp;
              <RotatingText texts={['le contenu', 'la popularité', 'la diversité', 'vos retours']} mainClassName="rotating-pill"
                staggerDuration={0.02} rotationInterval={2400} effect="slide" />
            </span>
          </h1>
          <p className="hero__lead">
            Parcourez les cours, ateliers et labs de freeCodeCamp, puis observez en direct comment{' '}
            <GradientText colors={['#A78BFA', '#F472B6', '#818CF8']} animationSpeed={6} className="inline-gradient">TF-IDF, MMR et la fusion hybride</GradientText>{' '}
            construisent votre liste.
          </p>
          <div className="hero__cta">
            <Magnetic>
              <StarBorder as="button" className="cta-star" color="#C4B5FD" theme="dark" onClick={() => go('pour-vous')} data-cursor="C’est parti">
                <span className="with-icon">Voir mes recommandations<IconArrowRight /></span>
              </StarBorder>
            </Magnetic>
            <Magnetic>
              <button className="btn btn--ghost btn--lg" onClick={() => go('lab')} data-cursor="Comparer"><IconFlask />Ouvrir le laboratoire</button>
            </Magnetic>
          </div>
        </div>
        <a href="#comment" onClick={e => jumpTo(e, 'comment')} className="scroll-hint" aria-label="Descendre vers « Comment ça marche »" data-cursor="Défiler"><span /></a>
      </section>

      <DoubleMarquee rows={[TOPICS, TAG_ROW]} />

      <section className="container stats" aria-label="Chiffres clés">
        {[
          { to: RESOURCES.length, label: 'blocs freeCodeCamp' },
          { to: TOPICS.length, label: 'certifications' },
          { to: METHODS.length, label: 'algorithmes comparables' },
          { to: RESOURCES.reduce((s, r) => s + r.steps, 0), label: 'étapes d’exercices' },
        ].map(s => (
          <Tilt className="stat" key={s.label}>
            <CountUp to={s.to} duration={1.6} className="stat__num" trigger="view" />
            <span className="stat__label">{s.label}</span>
          </Tilt>
        ))}
      </section>

      <section id="comment" aria-labelledby="comment-title">
        <HorizontalPin>
          <div className="hpanel hpanel--intro">
            <KineticTitle text="Comment ça marche" className="display" id="comment-title" />
            <p className="section__lead">Le parcours du MVP « Learning Recsys Lab » : profil, consultation, retours, puis comparaison des modèles.</p>
          </div>
          {STEPS.map(s => (
            <Tilt key={s.n} className="hpanel hpanel--step">
              <span className="hpanel__n" aria-hidden="true">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Tilt>
          ))}
          <div className="hpanel hpanel--cta">
            <p>Prêt ? Votre profil vous attend.</p>
            <Magnetic><button className="btn btn--primary btn--lg" onClick={() => go('pour-vous')} data-cursor="Go"><IconSparkles />Commencer</button></Magnetic>
          </div>
        </HorizontalPin>
      </section>

      <section className="container section" aria-labelledby="methods-title">
        <KineticTitle text="Cinq méthodes, une interface commune" className="section__title" id="methods-title" />
        <p className="section__lead"><code>recommend(profil, k, paramètres) → liste classée</code> : chaque méthode renvoie la méthode réellement utilisée, l’éventuel repli et les scores.</p>
        <StackCards>
          {METHODS.map((m, i) => (
            <article key={m.id} className="mcard" style={{ '--hue': HUES[i] } as React.CSSProperties}>
              <div className="mcard__head">
                <span className="mcard__family">{m.family}</span>
                <span className="mcard__idx" aria-hidden="true">{i + 1}/{METHODS.length}</span>
              </div>
              <h3 className="mcard__name">{m.name}</h3>
              <p className="mcard__text">{m.short}</p>
              <code className="mcard__formula">{FORMULAS[m.id]}</code>
            </article>
          ))}
        </StackCards>
      </section>

      <section className="section" aria-labelledby="catalogue-title">
        <ClipReveal className="showcase">
          <div className="container showcase__inner">
            <div>
              <KineticTitle text="Un vrai catalogue, pas des données inventées" className="display display--light" id="catalogue-title" />
              <p className="showcase__lead">
                {RESOURCES.length} blocs tirés du dépôt open source de freeCodeCamp : HTML, CSS, JavaScript, React, Python, SQL, API, sécurité.
              </p>
              <Magnetic><button className="btn btn--light btn--lg" onClick={() => go('catalogue')} data-cursor="Explorer"><IconGrid />Parcourir le catalogue</button></Magnetic>
            </div>
            <ul className="showcase__list">
              {FEATURED.map(r => (
                <li key={r.id}>
                  <span className={`kind kind--${r.kind}`}><KindIcon kind={r.kind} />{KIND_LABEL[r.kind]}</span>
                  <strong>{r.title}</strong>
                  <span>{r.topic}</span>
                </li>
              ))}
            </ul>
          </div>
        </ClipReveal>
      </section>

      <section className="container outro" aria-labelledby="outro-title">
        <KineticTitle text="Votre prochain cours est à un clic." className="display outro__title" id="outro-title" />
        <Magnetic strength={0.5}>
          <button className="round-cta" onClick={() => go('pour-vous')} data-cursor="Allons-y">
            <span>Pour vous</span><IconArrowRight width={28} height={28} />
          </button>
        </Magnetic>
      </section>
    </>
  )
}
