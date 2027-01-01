import { ref, shallowRef } from 'vue'
import { parseBackup, serialize, backupKey, type DB } from './data'
type User = { id: string; email: string; name: string; owner: boolean }
type Session = { csrf: string; first: boolean; needsCode: boolean; user: User | null }
type Snapshot = { revision: number; document: string | null }
type Pending = { revision: number; document: string }
export const user = shallowRef<User>(),
  first = ref(false),
  needsCode = ref(false)
export const trusted = ref(false),
  screen = ref<'boot' | 'login' | 'profile' | 'app' | 'unavailable'>('boot')
export const status = ref(''),
  syncError = ref(''),
  conflict = shallowRef<Snapshot>()
let csrf = '',
  version = 0,
  base: string | null = null,
  dirty = '',
  pushing = false,
  copying = false,
  timer: number
const pointer = 'elan4.device'
export const scope = () => 'elan4.' + user.value!.id + '.'
export const deviceStore = () => (trusted.value ? localStorage : sessionStorage)
export class NetworkError extends Error {
  constructor(
    public code: number,
    message: string,
  ) {
    super(message)
  }
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch('/api/' + path, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': csrf,
      'X-Elan-Account': user.value?.id || '',
    },
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const issue = Object.values(result.errors || {}).flat()[0]
    throw new NetworkError(
      response.status,
      response.status === 429
        ? 'Trop de tentatives. Réessaie dans une minute.'
        : response.status === 419
          ? 'Session expirée. Recharge la page.'
          : response.status === 401 || response.status === 403
            ? 'Reconnecte-toi pour synchroniser.'
            : typeof issue === 'string' && !issue.startsWith('The ')
              ? issue
              : 'Vérifie les informations ou réessaie plus tard.',
    )
  }
  if (result.csrf) csrf = result.csrf
  return result
}
let cachedDB: Promise<IDBDatabase> | undefined
// Cache de lecture réservé aux appareils personnels. Jamais de mot de passe ni de cookie dans IndexedDB.
async function cache(id: string, save?: Snapshot | null): Promise<Snapshot | undefined> {
  const db = await (cachedDB ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('elan-journals', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('accounts')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
  return new Promise((resolve, reject) => {
    const tx = db.transaction('accounts', save === undefined ? 'readonly' : 'readwrite')
    const store = tx.objectStore('accounts')
    const req = save === undefined ? store.get(id) : save ? store.put(save, id) : store.delete(id)
    tx.oncomplete = () => resolve(save === undefined ? req.result : undefined)
    tx.onabort = () => reject(tx.error)
  })
}
function remember() {
  if (!trusted.value) return
  const id = user.value!.id
  localStorage.setItem(pointer, JSON.stringify(user.value))
  cache(id, { revision: version, document: base }).catch(
    () => (syncError.value = 'Cache indisponible sur cet appareil.'),
  )
}
function persist() {
  try {
    const k = scope() + 'pending'
    if (dirty) deviceStore().setItem(k, JSON.stringify({ revision: version, document: dirty }))
    else deviceStore().removeItem(k)
  } catch {
    syncError.value = 'Espace insuffisant. Exporte une copie du journal.'
  }
}
export function localDocument() {
  return dirty || base
}
function deviceUser(): User | undefined {
  try {
    return JSON.parse(localStorage.getItem(pointer) || 'null') || undefined
  } catch {
    return undefined
  }
}
async function loadAccount(person: User, personal: boolean, offline = false) {
  user.value = person
  trusted.value = personal
  const pendingKey = scope() + 'pending'
  const other = personal ? sessionStorage : localStorage
  const pending = JSON.parse(
    deviceStore().getItem(pendingKey) || other.getItem(pendingKey) || 'null',
  ) as Pending | null
  const snapshot = offline ? await cache(person.id) : await api<Snapshot>('journal')
  if (!snapshot && !pending) throw new Error('Cet appareil n’a aucune copie locale.')
  version = snapshot?.revision ?? pending!.revision
  base = snapshot?.document ?? null
  if (base) parseBackup(base)
  if (pending && pending.document !== base) {
    parseBackup(pending.document)
    dirty = pending.document
    if (pending.revision !== version && snapshot) conflict.value = snapshot
    version = pending.revision
    persist()
  } else persist()
  if (!offline) {
    if (deviceStore().getItem(pendingKey) || pending?.document === base) other.removeItem(pendingKey)
    if (!conflict.value) remember()
  }
  status.value = offline ? 'Hors connexion' : dirty ? 'En attente' : 'Synchronisé'
  screen.value = localDocument() ? 'app' : 'profile'
  if (dirty && !offline) void sync()
}
export async function startup() {
  screen.value = 'boot'
  const saved = deviceUser()
  try {
    const session = await api<Session>('session')
    first.value = session.first
    needsCode.value = session.needsCode
    if (saved && saved.id !== session.user?.id) {
      localStorage.removeItem(pointer)
      await cache(saved.id, null).catch(() => {})
    }
    if (session.user) await loadAccount(session.user, session.user.id === saved?.id)
    else screen.value = 'login'
  } catch (e) {
    if (saved && deviceUser()?.id === saved.id && !(e instanceof NetworkError)) {
      try {
        await loadAccount(saved, true, true)
        return
      } catch {}
    }
    screen.value = 'unavailable'
  }
}
export async function authenticate(
  register: boolean,
  fields: Record<string, string>,
  personal: boolean,
) {
  const s = await api<Session>(register ? 'register' : 'login', 'POST', { ...fields, personal })
  if (s.user) await loadAccount(s.user, personal || s.user.id === deviceUser()?.id)
}
export function queue(db: DB) {
  if (copying) return
  dirty = serialize(db)
  persist()
  status.value = 'En attente'
  clearTimeout(timer)
  timer = window.setTimeout(() => void sync(), 250)
}
export async function createProfile(db: DB) {
  const document = serialize(db)
  parseBackup(document)
  const result = await api<{ revision: number }>('journal', 'PUT', { revision: version, document })
  base = document
  version = result.revision
  remember()
  status.value = 'Synchronisé'
  screen.value = 'app'
}
let blocked = () => false
let apply: (data: DB) => void
export function connectStore(busy: () => boolean, update: (d: DB) => void) {
  blocked = busy
  apply = update
}
function replace(snapshot: Snapshot) {
  if (!snapshot.document) return
  const data = parseBackup(snapshot.document)
  copying = true
  try {
    apply(data)
  } finally {
    copying = false
  }
  base = snapshot.document
  version = snapshot.revision
  dirty = ''
  persist()
  remember()
}
export async function sync(manual = false) {
  if (pushing || !user.value || conflict.value || screen.value !== 'app') return
  pushing = true
  syncError.value = ''
  try {
    if (!navigator.onLine) {
      status.value = 'Hors connexion'
      return
    }
    if (!csrf) {
      const session = await api<Session>('session')
      if (session.user?.id !== user.value.id)
        throw new NetworkError(401, 'Reconnecte-toi pour synchroniser.')
    }
    if (!dirty && (manual || !blocked())) {
      const snapshot = await api<Snapshot & { unchanged: boolean }>('journal?since=' + version)
      if (!snapshot.unchanged) {
        if (dirty) conflict.value = snapshot
        else if (!blocked()) replace(snapshot)
        else {
          status.value = 'Mise à jour à la fermeture des réglages'
          return
        }
      }
    }
    while (dirty && !conflict.value) {
      const document = dirty
      parseBackup(document)
      status.value = 'Envoi…'
      try {
        const reply = await api<{ revision: number }>('journal', 'PUT', { revision: version, document })
        version = reply.revision
        base = document
        if (dirty === document) dirty = ''
        persist()
        remember()
      } catch (e) {
        if (!(e instanceof NetworkError) || e.code !== 409) throw e
        const remote = await api<Snapshot>('journal')
        if (remote.document === document) {
          version = remote.revision
          base = document
          if (dirty === document) dirty = ''
          persist()
          remember()
        } else conflict.value = remote
      }
    }
    status.value = dirty ? 'En attente' : 'Synchronisé'
  } catch (e) {
    status.value = 'En attente'
    if (e instanceof NetworkError) syncError.value = e.message
    else syncError.value = 'Journal en attente. Nouvel essai à la reconnexion.'
  } finally {
    pushing = false
  }
}
export async function resolve(useDevice: boolean) {
  const snapshot = conflict.value
  if (!snapshot || !snapshot.document) return
  try {
    deviceStore().setItem(scope() + backupKey, useDevice ? snapshot.document : dirty)
    if (useDevice) {
      version = snapshot.revision
      base = snapshot.document
      persist()
    } else replace(snapshot)
    conflict.value = undefined
    persist()
    await sync()
  } catch {
    syncError.value = 'Impossible de conserver une copie. Exporte tes données avant de réessayer.'
  }
}
export async function logout() {
  if (pushing) throw Error('Synchronisation en cours. Réessaie dans un instant.')
  if (dirty) await sync()
  if (dirty)
    throw Error('Des modifications restent à synchroniser. Reconnecte cet appareil avant de quitter.')
  try {
    await api('logout', 'POST')
  } catch (e) {
    if (!(e instanceof NetworkError) || ![401, 419].includes(e.code)) throw e
    const session = await api<Session>('session')
    if (session.user?.id === user.value!.id) await api('logout', 'POST')
  }
  const id = user.value!.id
  if (deviceUser()?.id === id) localStorage.removeItem(pointer)
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of Object.keys(storage)) if (key.startsWith(scope())) storage.removeItem(key)
  }
  await cache(id, null).catch(() => {})
  localStorage.setItem('elan4.logout', String(Date.now()))
  location.reload()
}
window.addEventListener('storage', (e) => {
  if (e.key === 'elan4.logout') location.reload()
})
window.addEventListener('online', () => void sync())
window.addEventListener('offline', () => (status.value = 'Hors connexion'))
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || dirty) void sync()
})
window.setInterval(() => {
  if (!document.hidden) void sync()
}, 30000)
