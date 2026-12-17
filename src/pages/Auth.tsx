import { useState, type FormEvent } from 'react'
import { ADMIN, AuthError, TEST_USER, adminDemoSignIn, demoSignIn, testUserSignIn, signIn, signUp, type Session } from '../auth'
import { IconArrowRight, IconCheck, IconEye, IconEyeOff, IconLogo } from '../ui/icons'

type Mode = 'login' | 'signup'
type Errors = Partial<Record<'name' | 'email' | 'password' | 'form', string>>

const PERKS = [
  'Recommandations calculées sur vos centres d’intérêt',
  'Favoris et retours « utile » qui enrichissent votre profil',
  'Un profil séparé pour chaque compte de ce navigateur',
]

export function Auth({ onAuth, initialMode = 'login' }: { onAuth: (s: Session) => void; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState<'form' | 'demo' | 'admin' | 'test' | null>(null)
  const signup = mode === 'signup'

  const switchMode = (m: Mode) => { setMode(m); setErrors({}) }

  async function run(kind: 'form' | 'demo' | 'admin' | 'test', fn: () => Promise<Session>) {
    setBusy(kind); setErrors({})
    try {
      onAuth(await fn())
    } catch (e) {
      // Les valeurs saisies restent dans le formulaire ; seul le champ fautif est signalé.
      const err = e instanceof AuthError ? e : new AuthError('form', 'Une erreur inattendue est survenue. Réessayez.')
      setErrors({ [err.field]: err.message })
    } finally {
      setBusy(null)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run('form', () => signup ? signUp(name, email, password) : signIn(email, password))
  }

  const describedBy = (field: keyof Errors, help?: string) =>
    [errors[field] ? `err-${field}` : '', help ?? ''].filter(Boolean).join(' ') || undefined

  return (
    <div className="auth">
      <section className="auth__art" aria-label="Ce que vous obtenez">
        <div className="auth__art-inner">
          <IconLogo width={28} height={28} />
          <p className="auth__art-title">Un profil, une liste de leçons freeCodeCamp classée pour vous.</p>
          <ul className="perks">
            {PERKS.map(p => <li key={p}><IconCheck width={16} height={16} />{p}</li>)}
          </ul>
        </div>
      </section>

      <section className="auth__panel">
        <div className="auth__card">
          <h1 className="auth__title">{signup ? 'Créer un compte' : 'Se connecter'}</h1>
          <p className="muted">{signup ? 'Quelques secondes suffisent, sans e-mail de confirmation.' : 'Retrouvez votre profil, vos favoris et vos retours.'}</p>

          <div className="segmented auth__tabs" role="group" aria-label="Type de formulaire">
            <button type="button" aria-pressed={!signup} onClick={() => switchMode('login')}>Connexion</button>
            <button type="button" aria-pressed={signup} onClick={() => switchMode('signup')}>Inscription</button>
          </div>

          <form onSubmit={submit} noValidate className="auth__form">
            {errors.form && <p className="form-error" role="alert" id="err-form">{errors.form}</p>}

            {signup && (
              <div className="field">
                <label className="field__label" htmlFor="auth-name">Nom</label>
                <input id="auth-name" name="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)}
                  aria-invalid={!!errors.name} aria-describedby={describedBy('name')} />
                {errors.name && <span className="field__error" id="err-name">{errors.name}</span>}
              </div>
            )}

            <div className="field">
              <label className="field__label" htmlFor="auth-email">E-mail</label>
              <input id="auth-email" name="email" type="email" inputMode="email" autoComplete={signup ? 'email' : 'username'}
                value={email} onChange={e => setEmail(e.target.value)}
                aria-invalid={!!errors.email} aria-describedby={describedBy('email')} />
              {errors.email && <span className="field__error" id="err-email">{errors.email}</span>}
            </div>

            <div className="field">
              <label className="field__label" htmlFor="auth-password">Mot de passe</label>
              <div className="password">
                <input id="auth-password" name="password" type={show ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  value={password} onChange={e => setPassword(e.target.value)}
                  aria-invalid={!!errors.password} aria-describedby={describedBy('password', signup ? 'help-password' : undefined)} />
                <button type="button" className="icon-btn" onClick={() => setShow(s => !s)}
                  aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={show}>
                  {show ? <IconEyeOff /> : <IconEye />}
                </button>
              </div>
              {signup && <span className="field__help" id="help-password">Au moins 8 caractères.</span>}
              {errors.password && <span className="field__error" id="err-password">{errors.password}</span>}
            </div>

            <button type="submit" className="btn btn--primary btn--lg auth__submit" disabled={!!busy} aria-busy={busy === 'form'}>
              {busy === 'form' ? 'Patientez…' : signup ? 'Créer mon compte' : 'Se connecter'}<IconArrowRight />
            </button>
          </form>

          <div className="divider"><span>ou</span></div>
          <button type="button" className="btn btn--ghost auth__demo" disabled={!!busy} aria-busy={busy === 'demo'} onClick={() => run('demo', demoSignIn)}>
            {busy === 'demo' ? 'Patientez…' : 'Essayer avec le compte de démonstration'}
          </button>
          <div className="test-accounts">
            <p className="test-accounts__title">Comptes de test</p>
            <div className="test-accounts__row">
              <button type="button" className="btn btn--ghost" disabled={!!busy} aria-busy={busy === 'test'} onClick={() => run('test', testUserSignIn)}>
                {busy === 'test' ? 'Patientez…' : 'Utilisateur'}
              </button>
              <span className="mono small">{TEST_USER.email} · {TEST_USER.password}</span>
            </div>
            <div className="test-accounts__row">
              <button type="button" className="btn btn--ghost auth__admin" disabled={!!busy} aria-busy={busy === 'admin'} onClick={() => run('admin', adminDemoSignIn)}>
                {busy === 'admin' ? 'Patientez…' : 'Administrateur'}
              </button>
              <span className="mono small">{ADMIN.email} · {ADMIN.password}</span>
            </div>
          </div>

          <p className="hint">
            {signup ? 'Déjà inscrit ? ' : 'Pas encore de compte ? '}
            <button type="button" className="link-btn accent" onClick={() => switchMode(signup ? 'login' : 'signup')}>
              {signup ? 'Se connecter' : 'Créer un compte'}
            </button>
          </p>
          <p className="hint small">Démonstration sans serveur : les comptes restent dans ce navigateur. N’utilisez pas un mot de passe que vous employez ailleurs.</p>
        </div>
      </section>
    </div>
  )
}
