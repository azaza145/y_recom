import { useCallback, useState } from 'react'

/**
 * Comptes de démonstration conservés dans ce navigateur (localStorage), sans serveur.
 * Le mot de passe n'est jamais stocké en clair : SHA-256 avec un sel aléatoire par compte.
 * Ce n'est pas une authentification sécurisée : un vrai déploiement passera par une API
 * (cookie HttpOnly, comme prévu dans le MVP Learning Recsys Lab).
 */

export interface Account {
  id: string
  name: string
  email: string
  salt: string
  hash: string
  createdAt: string
}

export type Session = Pick<Account, 'id' | 'name' | 'email'>

const ACCOUNTS = 'recsys-lab:accounts:v1'
const SESSION = 'recsys-lab:session:v1'
const LEGACY_PROFILE = 'recsys-lab:user:v1'
export const profileKey = (id: string) => `recsys-lab:user:v1:${id}`

export const DEMO = { name: 'Compte démo', email: 'demo@recsys.lab', password: 'demo-recsys-lab' }
/** Compte administrateur de démonstration : seul à voir le panneau #admin (contrôle côté client uniquement). */
export const ADMIN = { name: 'Admin démo', email: 'admin@recsys.lab', password: 'admin-recsys-lab' }
export const isAdmin = (s: Session | null) => s?.email === ADMIN.email

const read = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback } catch { return fallback }
}
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* stockage indisponible */ } }

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')

async function digest(salt: string, password: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new AuthError('form', 'Ce navigateur ne permet pas de chiffrer le mot de passe.')
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`)))
}

export class AuthError extends Error {
  constructor(public field: 'name' | 'email' | 'password' | 'form', message: string) { super(message) }
}

export const normalizeEmail = (e: string) => e.trim().toLowerCase()
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(e))

const toSession = (a: Account): Session => ({ id: a.id, name: a.name, email: a.email })

export async function signUp(name: string, email: string, password: string): Promise<Session> {
  const accounts = read<Account[]>(ACCOUNTS, [])
  const mail = normalizeEmail(email)
  if (!name.trim()) throw new AuthError('name', 'Indiquez votre nom.')
  if (!validEmail(mail)) throw new AuthError('email', 'Adresse e-mail invalide, par exemple nom@domaine.fr.')
  if (password.length < 8) throw new AuthError('password', 'Au moins 8 caractères.')
  if (accounts.some(a => a.email === mail)) throw new AuthError('email', 'Un compte existe déjà avec cette adresse. Connectez-vous.')
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  const account: Account = { id: crypto.randomUUID(), name: name.trim(), email: mail, salt, hash: await digest(salt, password), createdAt: new Date().toISOString() }
  // Le premier compte reprend le profil créé avant l'ajout des comptes.
  if (!accounts.length) {
    const legacy = localStorage.getItem(LEGACY_PROFILE)
    if (legacy) { try { localStorage.setItem(profileKey(account.id), legacy); localStorage.removeItem(LEGACY_PROFILE) } catch { /* ignore */ } }
  }
  write(ACCOUNTS, [...accounts, account])
  return toSession(account)
}

export async function signIn(email: string, password: string): Promise<Session> {
  const mail = normalizeEmail(email)
  if (!validEmail(mail)) throw new AuthError('email', 'Adresse e-mail invalide, par exemple nom@domaine.fr.')
  if (!password) throw new AuthError('password', 'Saisissez votre mot de passe.')
  const account = read<Account[]>(ACCOUNTS, []).find(a => a.email === mail)
  // Même message dans les deux cas pour ne pas révéler quels comptes existent.
  if (!account || account.hash !== await digest(account.salt, password)) throw new AuthError('form', 'E-mail ou mot de passe incorrect.')
  return toSession(account)
}

export async function demoSignIn(): Promise<Session> {
  const exists = read<Account[]>(ACCOUNTS, []).some(a => a.email === DEMO.email)
  const session = exists ? await signIn(DEMO.email, DEMO.password) : await signUp(DEMO.name, DEMO.email, DEMO.password)
  if (!exists) write(profileKey(session.id), { interests: 'css flexbox, responsive layout, accessibility', favorites: ['workshop-flexbox-photo-gallery'], useful: ['lecture-working-with-css-flexbox'], notUseful: [], seen: ['workshop-cat-photo-app'] })
  return session
}

export async function adminDemoSignIn(): Promise<Session> {
  const exists = read<Account[]>(ACCOUNTS, []).some(a => a.email === ADMIN.email)
  return exists ? signIn(ADMIN.email, ADMIN.password) : signUp(ADMIN.name, ADMIN.email, ADMIN.password)
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(() => {
    const s = read<Session | null>(SESSION, null)
    return s && read<Account[]>(ACCOUNTS, []).some(a => a.id === s.id) ? s : null
  })
  const login = useCallback((s: Session) => { write(SESSION, s); setSession(s) }, [])
  const logout = useCallback(() => { try { localStorage.removeItem(SESSION) } catch { /* ignore */ } setSession(null) }, [])
  return { session, login, logout }
}
