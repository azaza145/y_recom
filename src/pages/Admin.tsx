import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AuthError, listAccounts, ROLE_LABEL, setRole, signUp, type Role, type Session } from '../auth'
import { clearActivity, formatSeconds, KIND_LABELS, liveVisits, readActivity, since, summarize, toCSV, type ActivityKind, type Row } from '../activity'

const PERIODS = [
  { id: 'today', label: 'Aujourd’hui' },
  { id: '7d', label: '7 jours' },
  { id: 'all', label: 'Tout' },
] as const
type Period = typeof PERIODS[number]['id']

function fromMs(p: Period, now: number): number | null {
  if (p === 'all') return null
  if (p === '7d') return now - 7 * 864e5
  const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime()
}

const time = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })

/** Panneau d'administration : temps actif en secondes par compte, page, leçon et média. */
export function Admin({ me, onRoleChange }: { me: Session; onRoleChange: () => void }) {
  const [events, setEvents] = useState(readActivity)
  const [now, setNow] = useState(Date.now())
  const [period, setPeriod] = useState<Period>('all')
  const [user, setUser] = useState('')
  const [kind, setKind] = useState<ActivityKind | ''>('')
  const [armed, setArmed] = useState(false)
  const [copied, setCopied] = useState(false)

  // Rafraîchit toutes les 2 s pour suivre les visites en cours (y compris dans un autre onglet).
  useEffect(() => {
    const t = setInterval(() => { setEvents(readActivity()); setNow(Date.now()) }, 2000)
    return () => clearInterval(t)
  }, [])

  const users = useMemo(() => summarize(events).byUser, [events])
  const scoped = useMemo(() => since(events, fromMs(period, now)).filter(e => (!user || e.user === user) && (!kind || e.kind === kind)), [events, period, now, user, kind])
  const s = useMemo(() => summarize(scoped), [scoped])
  const live = liveVisits(events, now)
  const journal = [...scoped].sort((a, b) => b.last.localeCompare(a.last)).slice(0, 60)

  const copy = async () => {
    try { await navigator.clipboard.writeText(toCSV(scoped)); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setCopied(false) }
  }

  return (
    <div className="container page admin">
      <header className="page__head">
        <h1 className="h1">Suivi des interactions</h1>
        <p className="section__lead">Temps actif mesuré à la seconde, onglet visible uniquement : pages, leçons ouvertes et médias. Sans serveur, ce panneau montre l’activité des comptes utilisés dans ce navigateur.</p>
      </header>

      <div className="admin__filters">
        <div className="segmented" role="group" aria-label="Période">
          {PERIODS.map(p => <button key={p.id} aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>{p.label}</button>)}
        </div>
        <label className="select"><span className="sr-only">Utilisateur</span>
          <select value={user} onChange={e => setUser(e.target.value)}>
            <option value="">Tous les utilisateurs</option>
            {users.map(u => <option key={u.key} value={u.key}>{u.label}</option>)}
          </select>
        </label>
        <label className="select"><span className="sr-only">Type</span>
          <select value={kind} onChange={e => setKind(e.target.value as ActivityKind | '')}>
            <option value="">Pages, leçons et médias</option>
            {(Object.keys(KIND_LABELS) as ActivityKind[]).map(k => <option key={k} value={k}>{KIND_LABELS[k]}s</option>)}
          </select>
        </label>
      </div>

      <dl className="admin__kpis">
        <div><dt>Temps actif</dt><dd>{formatSeconds(s.total)}</dd>{s.total >= 60 && <span className="mono small muted">{s.total} s</span>}</div>
        <div><dt>Visites</dt><dd>{s.visits}</dd></div>
        <div><dt>Utilisateurs</dt><dd>{s.users}</dd></div>
        <div><dt>Moyenne par visite</dt><dd>{formatSeconds(s.average)}</dd></div>
      </dl>

      <section className="panel admin__live" aria-live="polite">
        <h2 className="panel__title with-icon"><span className={`dot ${live.length ? 'is-on' : ''}`} aria-hidden="true" />En ce moment</h2>
        {live.length
          ? <ul className="admin__live-list">{live.map(e => <li key={e.vid}><strong>{e.name}</strong> · {KIND_LABELS[e.kind]} « {e.label} » <span className="mono">{e.seconds} s</span></li>)}</ul>
          : <p className="muted small">Personne n’est actif dans les 10 dernières secondes.</p>}
      </section>

      {s.visits === 0
        ? <p className="empty">Aucune activité pour ces filtres. Connectez-vous avec un compte, parcourez les pages, ouvrez des leçons et des médias : le temps apparaît ici.</p>
        : <div className="admin__grid">
            <Ranking title="Temps par utilisateur" rows={s.byUser} />
            <Ranking title="Temps par page" rows={s.pages} />
            <Ranking title="Leçons les plus lues" rows={s.lessons.slice(0, 10)} />
            <Ranking title="Médias les plus regardés" rows={s.media.slice(0, 10)} />
          </div>}

      <Users me={me} seconds={summarize(events).byUser} onRoleChange={onRoleChange} />

      <section className="admin__journal">
        <div className="admin__journal-head">
          <h2 className="h3">Journal des visites</h2>
          <div className="admin__actions">
            <button className="btn btn--ghost" onClick={copy} disabled={!scoped.length}>{copied ? 'CSV copié' : 'Copier en CSV'}</button>
            {armed
              ? <span className="with-icon small">Effacer tout le suivi ?
                  <button className="link-btn danger" onClick={() => { clearActivity(); setEvents([]); setArmed(false) }}>Oui, effacer</button>
                  <button className="link-btn" onClick={() => setArmed(false)}>Annuler</button></span>
              : <button className="link-btn" onClick={() => setArmed(true)} disabled={!events.length}>Effacer le suivi</button>}
          </div>
        </div>
        <div className="table-wrap">
          <table className="metrics">
            <caption className="sr-only">Les 60 visites les plus récentes</caption>
            <thead><tr><th>Utilisateur</th><th>Type</th><th>Élément</th><th>Début</th><th>Secondes</th></tr></thead>
            <tbody>
              {journal.map(e => (
                <tr key={e.vid}>
                  <td>{e.name}</td><td>{KIND_LABELS[e.kind]}</td><td className="admin__label">{e.label}</td>
                  <td className="mono small">{time(e.start)}</td><td className="mono">{e.seconds}</td>
                </tr>
              ))}
              {!journal.length && <tr><td colSpan={5} className="muted">Aucune visite.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function Ranking({ title, rows }: { title: string; rows: Row[] }) {
  const max = rows[0]?.seconds || 1
  return (
    <section className="panel">
      <h2 className="panel__title">{title}</h2>
      {rows.length ? (
        <ol className="ranking">
          {rows.map(r => (
            <li key={r.key}>
              <div className="ranking__top"><span className="ranking__label">{r.label}</span><span className="mono small">{formatSeconds(r.seconds)}</span></div>
              <span className="bar" aria-hidden="true"><span style={{ transform: `scaleX(${r.seconds / max})` }} /></span>
              <span className="muted small">{r.visits} visite{r.visits > 1 ? 's' : ''} · {r.seconds} s</span>
            </li>
          ))}
        </ol>
      ) : <p className="muted small">Rien pour l’instant.</p>}
    </section>
  )
}

/** Comptes de ce navigateur : rôle modifiable et création d'un compte de test. */
function Users({ me, seconds, onRoleChange }: { me: Session; seconds: Row[]; onRoleChange: () => void }) {
  const [accounts, setAccounts] = useState(listAccounts)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user' as Role })
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState('')
  const time = new Map(seconds.map(r => [r.key, r.seconds]))

  const change = (id: string, role: Role) => {
    try { setRole(id, role); setError(''); setAccounts(listAccounts()); if (id === me.id) onRoleChange() }
    catch (e) { setError(e instanceof AuthError ? e.message : 'Changement impossible.') }
  }
  const create = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(''); setCreated('')
    try {
      const s = await signUp(form.name, form.email, form.password, form.role)
      setAccounts(listAccounts()); setCreated(`${s.name} (${ROLE_LABEL[s.role]}) créé : connectez-vous avec ${s.email}.`)
      setForm({ name: '', email: '', password: '', role: 'user' })
    } catch (err) { setError(err instanceof AuthError ? err.message : 'Création impossible.') }
    finally { setBusy(false) }
  }

  return (
    <section className="admin__users">
      <h2 className="h3">Utilisateurs et rôles</h2>
      <div className="table-wrap">
        <table className="metrics">
          <caption className="sr-only">Comptes enregistrés dans ce navigateur</caption>
          <thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Temps actif</th><th>Créé le</th></tr></thead>
          <tbody>
            {accounts.map(a => (
              <tr key={a.id}>
                <td>{a.name}{a.id === me.id && <span className="muted small"> (vous)</span>}</td>
                <td className="mono small">{a.email}</td>
                <td>
                  <label className="select select--inline"><span className="sr-only">Rôle de {a.name}</span>
                    <select value={a.role} onChange={e => change(a.id, e.target.value as Role)}>
                      {(Object.keys(ROLE_LABEL) as Role[]).map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  </label>
                </td>
                <td className="mono small">{formatSeconds(time.get(a.id) ?? 0)}</td>
                <td className="mono small">{new Date(a.createdAt).toLocaleDateString('fr-FR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="panel admin__create" onSubmit={create}>
        <h3 className="panel__title">Créer un compte</h3>
        <div className="admin__create-grid">
          <label className="field"><span>Nom</span><input id="new-name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></label>
          <label className="field"><span>E-mail</span><input id="new-email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required /></label>
          <label className="field"><span>Mot de passe</span><input id="new-password" type="text" autoComplete="off" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} minLength={8} required /></label>
          <label className="field"><span>Rôle</span>
            <select id="new-role" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })}>
              {(Object.keys(ROLE_LABEL) as Role[]).map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
          </label>
        </div>
        <div className="admin__actions">
          <button className="btn btn--primary" disabled={busy}>{busy ? 'Patientez…' : 'Créer le compte'}</button>
          {created && <span className="small" role="status">{created}</span>}
          {error && <span className="small danger" role="alert">{error}</span>}
        </div>
        <p className="muted small">Compte de test, gardé dans ce navigateur. N’utilisez pas un vrai mot de passe.</p>
      </form>
    </section>
  )
}
