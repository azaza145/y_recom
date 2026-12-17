import Aurora from '../components/reactbits/Aurora/Aurora'
import BlurText from '../components/reactbits/BlurText/BlurText'
import RotatingText from '../components/reactbits/RotatingText/RotatingText'
import GradientText from '../components/reactbits/GradientText/GradientText'
import StarBorder from '../components/reactbits/StarBorder/StarBorder'
import CountUp from '../components/reactbits/CountUp/CountUp'
import AnimatedContent from '../components/reactbits/AnimatedContent/AnimatedContent'
import SpotlightCard from '../components/reactbits/SpotlightCard/SpotlightCard'
import { RESOURCES, TOPICS } from '../data/resources'
import { METHODS } from '../recsys/engine'
import { IconArrowRight, IconFlask, IconGrid, IconSparkles } from '../ui/icons'

const STEPS = [
  { n: '01', title: 'Décrivez vos intérêts', text: 'Quelques mots-clés suffisent. Sans profil, la plateforme se replie sur la popularité, et le dit.' },
  { n: '02', title: 'Explorez et réagissez', text: 'Favoris, utile ou pas utile : chaque retour explicite enrichit votre profil de contenu.' },
  { n: '03', title: 'Comparez les algorithmes', text: 'Même profil, mêmes candidats : regardez comment chaque méthode classe, et pourquoi.' },
]

export function Home({ go }: { go: (r: string) => void }) {
  return (
    <>
      <section className="hero">
        <div className="hero__bg" aria-hidden="true">
          <Aurora colorStops={['#6366F1', '#8B5CF6', '#EC4899']} amplitude={1.1} blend={0.55} speed={0.6} />
        </div>
        <div className="hero__inner container">
          <p className="eyebrow"><IconSparkles width={16} height={16} />Laboratoire pédagogique de recommandation</p>
          <h1 className="hero__title">
            <BlurText text="Des ressources qui vous ressemblent," animateBy="words" delay={90} className="hero__line" trigger="load" />
            <span className="hero__line hero__rotating">
              classées par&nbsp;
              <RotatingText
                texts={['le contenu', 'la popularité', 'la diversité', 'vos retours']}
                mainClassName="rotating-pill"
                staggerDuration={0.02}
                rotationInterval={2400}
                effect="slide"
              />
            </span>
          </h1>
          <p className="hero__lead">
            Parcourez les cours, ateliers et labs du curriculum freeCodeCamp, puis observez
            en direct comment <GradientText colors={['#A78BFA', '#F472B6', '#818CF8']} animationSpeed={6} className="inline-gradient">TF-IDF, MMR et la fusion hybride</GradientText> construisent votre liste.
          </p>
          <div className="hero__cta">
            <StarBorder as="button" className="cta-star" color="#C4B5FD" theme="dark" onClick={() => go('pour-vous')}>
              <span className="with-icon">Voir mes recommandations<IconArrowRight /></span>
            </StarBorder>
            <button className="btn btn--ghost btn--lg" onClick={() => go('lab')}><IconFlask />Ouvrir le laboratoire</button>
          </div>
        </div>
      </section>

      <section className="container stats" aria-label="Chiffres clés">
        {[
          { to: RESOURCES.length, label: 'ressources dans le catalogue' },
          { to: TOPICS.length, label: 'certifications freeCodeCamp' },
          { to: METHODS.length, label: 'algorithmes comparables' },
          { to: RESOURCES.reduce((s, r) => s + r.steps, 0), label: 'étapes d’exercices' },
        ].map(s => (
          <div className="stat" key={s.label}>
            <CountUp to={s.to} duration={1.6} className="stat__num" trigger="view" />
            <span className="stat__label">{s.label}</span>
          </div>
        ))}
      </section>

      <section className="container section">
        <AnimatedContent distance={40} duration={0.8} trigger="scroll">
          <h2 className="section__title">Comment ça marche</h2>
          <p className="section__lead">Le parcours reprend celui du MVP « Learning Recsys Lab » : profil, consultation, retours, puis comparaison des modèles. Le catalogue vient du curriculum open source de freeCodeCamp.</p>
        </AnimatedContent>
        <div className="steps">
          {STEPS.map((s, i) => (
            <AnimatedContent key={s.n} distance={50} duration={0.7} delay={i * 0.12} trigger="scroll">
              <SpotlightCard className="step" spotlightColor="rgba(236, 72, 153, 0.18)" theme="dark">
                <span className="step__n mono">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </SpotlightCard>
            </AnimatedContent>
          ))}
        </div>
      </section>

      <section className="container section">
        <AnimatedContent distance={40} duration={0.8} trigger="scroll">
          <h2 className="section__title">Cinq méthodes, une interface commune</h2>
          <p className="section__lead"><code>recommend(profil, k, paramètres) → liste classée</code> : chaque méthode renvoie la méthode réellement utilisée, l’éventuel repli et les scores.</p>
        </AnimatedContent>
        <div className="methods">
          {METHODS.map((m, i) => (
            <AnimatedContent key={m.id} distance={40} duration={0.6} delay={i * 0.08} trigger="scroll">
              <div className="method">
                <span className="method__family">{m.family}</span>
                <h3>{m.name}</h3>
                <p>{m.short}</p>
              </div>
            </AnimatedContent>
          ))}
        </div>
        <div className="center">
          <button className="btn btn--ghost btn--lg" onClick={() => go('catalogue')}><IconGrid />Parcourir le catalogue</button>
        </div>
      </section>
    </>
  )
}
