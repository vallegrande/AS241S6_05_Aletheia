/** client.ts — Cliente HTTP para la API de Aletheia (Express + Postgres). */
import { getIdToken } from '../stores/auth'

/**
 * Base de la API.
 *
 * En desarrollo se usa `/api` y el proxy de Vite apunta al backend local.
 * En producción el sitio es estático (`aletheia-sandy.vercel.app`) y la API
 * vive en otro host: una base relativa como `/api` apunta al propio dominio
 * del sitio y devuelve 404. Por eso, fuera de desarrollo, una base relativa
 * se sustituye por la dirección real del servicio.
 */
const API_HOST = 'https://aletheia-api-v1.onrender.com/api'
const CONFIGURED = import.meta.env.VITE_API_BASE?.trim()
const RELATIVE = !CONFIGURED || CONFIGURED.startsWith('/')
const BASE = import.meta.env.DEV ? CONFIGURED || '/api' : RELATIVE ? API_HOST : CONFIGURED

export type Profile = {
  uid: string
  nombre: string
  titulo: string
  bio: string
  foto: string
  links: Record<string, string>
  updated_at?: string
}

export type EvidenceTipo = 'proyecto' | 'certificacion' | 'logro' | 'portafolio'
export type CertStatus = 'pending' | 'hashed' | 'onchain'

export type Evidence = {
  id: string
  uid: string
  tipo: EvidenceTipo
  titulo: string
  descripcion: string
  enlace: string
  tags: string[]
  fecha: string | null
  file_name: string | null
  mime: string | null
  hash: string | null
  cert_status: CertStatus
  tx_hash: string | null
  chain_id: number | null
  created_at: string
  /** Fecha del registro on-chain (null si aún no está certificada). */
  certified_at: string | null
  has_file: boolean
  /** Archivos adjuntos de la evidencia (puede haber varios). */
  file_count?: number
}

export type VerifyResult =
  | { found: false }
  | {
      found: true
      evidence: {
        id: string
        tipo: EvidenceTipo
        titulo: string
        descripcion: string
        fecha: string | null
        hash: string
        cert_status: CertStatus
        tx_hash: string | null
        chain_id: number | null
        created_at: string
        file_name: string | null
      }
    }

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getIdToken()
  if (!token) throw new Error('Sesión requerida')
  return { Authorization: `Bearer ${token}` }
}

async function handle<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || `Error ${res.status}`)
  return body as T
}

/* ---------------- Perfil ---------------- */

export async function getProfile(): Promise<Profile> {
  return cached('profile', async () => {
    const res = await fetch(`${BASE}/profile`, { headers: await authHeaders() })
    return handle<Profile>(res)
  })
}

export async function saveProfile(p: Pick<Profile, 'nombre' | 'titulo' | 'bio' | 'links'>): Promise<Profile> {
  const res = await fetch(`${BASE}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(p),
  })
  const profile = await handle<Profile>(res)
  cacheDrop('profile')
  return profile
}

/** Sube la foto de perfil al backend (Postgres). Devuelve la ruta guardada. */
export async function uploadProfilePhoto(file: File): Promise<{ foto: string }> {
  const fd = new FormData()
  fd.append('foto', file)
  const res = await fetch(`${BASE}/profile/photo`, { method: 'POST', headers: await authHeaders(), body: fd })
  return handle<{ foto: string }>(res)
}

/** Descarga la foto personalizada como object URL (requiere sesión). */
export async function fetchProfilePhotoUrl(): Promise<string | null> {
  const res = await fetch(`${BASE}/profile/photo`, { headers: await authHeaders() })
  if (!res.ok) return null
  return URL.createObjectURL(await res.blob())
}

/* ---------------- GitHub ---------------- */

export type GithubRepo = {
  name: string
  full_name: string
  description: string | null
  html_url: string
  language: string | null
  stargazers_count: number
  fork: boolean
  private: boolean
  updated_at: string
}

/** Guarda la vinculación de GitHub (usuario + token de acceso). */
export async function connectGithub(username: string, accessToken: string | null): Promise<{ username: string }> {
  const res = await fetch(`${BASE}/profile/github`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify({ username, access_token: accessToken }),
  })
  return handle<{ username: string }>(res)
}

/** Estado de la conexión de GitHub. */
export async function getGithubState(): Promise<{ username: string; connected: boolean }> {
  const res = await fetch(`${BASE}/profile/github`, { headers: await authHeaders() })
  return handle<{ username: string; connected: boolean }>(res)
}

/** Desvincula GitHub en el backend (el deslinke de Firebase lo hace auth.ts). */
export async function disconnectGithub(): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE}/profile/github`, { method: 'DELETE', headers: await authHeaders() })
  return handle<{ ok: boolean }>(res)
}

/** Trae los repositorios de GitHub del usuario. */
export async function listGithubRepos(): Promise<GithubRepo[]> {
  const res = await fetch(`${BASE}/profile/github/repos`, { headers: await authHeaders() })
  return handle<GithubRepo[]>(res)
}

export type GithubRepoFile = { path: string; name: string; size: number }
export type GithubReposTree = { branch: string; total: number; truncated: boolean; files: GithubRepoFile[] }

/** Lista los archivos de un repositorio (rama por defecto). */
export async function listGithubRepoFiles(owner: string, repo: string): Promise<GithubReposTree> {
  const res = await fetch(
    `${BASE}/profile/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/tree`,
    { headers: await authHeaders() },
  )
  return handle<GithubReposTree>(res)
}

export type GithubFilePayload = { path: string; name: string; size: number; base64: string }

/** Trae el contenido de un archivo del repositorio (base64) para adjuntarlo. */
export async function getGithubRepoFile(owner: string, repo: string, path: string): Promise<GithubFilePayload> {
  const url = `${BASE}/profile/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/file?path=${encodeURIComponent(path)}`
  const res = await fetch(url, { headers: await authHeaders() })
  return handle<GithubFilePayload>(res)
}

/* ---------------- LinkedIn ---------------- */

export type LinkedinState = { connected: boolean; name: string; picture: string }

/** Estado de la conexión de LinkedIn (identidad: nombre y foto). */
export async function getLinkedinState(): Promise<LinkedinState> {
  const res = await fetch(`${BASE}/profile/linkedin`, { headers: await authHeaders() })
  return handle<LinkedinState>(res)
}

/** Devuelve la URL de autorización de LinkedIn (para abrir el popup). */
export async function startLinkedinConnect(): Promise<{ url: string }> {
  const res = await fetch(`${BASE}/profile/linkedin/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify({ origin: window.location.origin }),
  })
  return handle<{ url: string }>(res)
}

/** Desvincula LinkedIn en el backend. */
export async function disconnectLinkedin(): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE}/profile/linkedin`, { method: 'DELETE', headers: await authHeaders() })
  return handle<{ ok: boolean }>(res)
}

/* ---------------- Evidencias ---------------- */

/**
 * Caché de sesión para lecturas: al recargar la página (mismo tab) los datos
 * se pintan AL INSTANTE desde sessionStorage y se refrescan por detrás.
 * sessionStorage sobrevive a F5 (no a cerrar el tab) — exactamente lo que se
 * quiere para eliminar el "flash" de skeletons en cada recarga.
 */
const CACHE_PREFIX = 'aletheia:cache:'
const CACHE_TTL = 30_000 // 30s: tras eso, la lectura va a la red

function cacheGet<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key)
    if (!raw) return null
    const { t, v } = JSON.parse(raw)
    if (Date.now() - t > CACHE_TTL) return null
    return v as T
  } catch {
    return null
  }
}

function cacheSet(key: string, value: unknown): void {
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ t: Date.now(), v: value }))
  } catch {
    // cuota llena o modo privado: sin caché, la app funciona igual
  }
}

function cacheDrop(prefix: string): void {
  try {
    for (const k of Object.keys(sessionStorage)) {
      if (k.startsWith(CACHE_PREFIX + prefix)) sessionStorage.removeItem(k)
    }
  } catch {
    /* sin sessionStorage: nada que invalidar */
  }
}

/** Lectura con caché: pinta lo cacheado al instante y refresca por detrás. */
async function cached<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const hit = cacheGet<T>(key)
  // Dispara el refresh en paralelo; su resultado actualiza la caché.
  const fresh = fetcher().then(
    (v) => (cacheSet(key, v), v),
    (err) => {
      // sin hit y la red falla: el error SÍ se propaga (la UI debe saberlo)
      throw err
    },
  )
  if (hit !== null) return hit
  return fresh
}

export async function listEvidences(): Promise<Evidence[]> {
  return cached('evidences', async () => {
    const res = await fetch(`${BASE}/evidences`, { headers: await authHeaders() })
    return handle<Evidence[]>(res)
  })
}

export type EvidenceInput = {
  tipo: EvidenceTipo
  titulo: string
  descripcion?: string
  enlace?: string
  tags?: string[]
  fecha?: string | null
  /** Un solo archivo (formato antiguo). */
  file?: File | null
  /** Varios archivos adjuntos en la misma evidencia. */
  files?: File[]
}

export async function createEvidence(input: EvidenceInput): Promise<Evidence> {
  const fd = new FormData()
  fd.append('tipo', input.tipo)
  fd.append('titulo', input.titulo)
  fd.append('descripcion', input.descripcion ?? '')
  fd.append('enlace', input.enlace ?? '')
  fd.append('tags', JSON.stringify(input.tags ?? []))
  fd.append('fecha', input.fecha ?? '')
  if (input.file) fd.append('file', input.file)
  for (const f of input.files ?? []) fd.append('file', f)
  const res = await fetch(`${BASE}/evidences`, { method: 'POST', headers: await authHeaders(), body: fd })
  const ev = await handle<Evidence>(res)
  cacheDrop('evidences') // la lista cambió: la próxima lectura va a la red
  cacheDrop('transactions')
  cacheDrop('profile') // el dashboard cuenta evidencias
  return ev
}

export type EvidencePatch = Partial<Omit<EvidenceInput, 'file'>> & {
  file?: File | null
  hash?: string | null
  cert_status?: CertStatus
  tx_hash?: string | null
  chain_id?: number | null
}

export async function updateEvidence(id: string, patch: EvidencePatch): Promise<Evidence> {
  const fd = new FormData()
  if (patch.tipo !== undefined) fd.append('tipo', patch.tipo)
  if (patch.titulo !== undefined) fd.append('titulo', patch.titulo)
  if (patch.descripcion !== undefined) fd.append('descripcion', patch.descripcion)
  if (patch.enlace !== undefined) fd.append('enlace', patch.enlace)
  if (patch.tags !== undefined) fd.append('tags', JSON.stringify(patch.tags))
  if (patch.fecha !== undefined) fd.append('fecha', patch.fecha ?? '')
  if (patch.hash !== undefined && patch.hash !== null) fd.append('hash', patch.hash)
  if (patch.cert_status !== undefined) fd.append('cert_status', patch.cert_status)
  if (patch.tx_hash !== undefined && patch.tx_hash !== null) fd.append('tx_hash', patch.tx_hash)
  if (patch.chain_id !== undefined && patch.chain_id !== null) fd.append('chain_id', String(patch.chain_id))
  if (patch.file) fd.append('file', patch.file)
  const res = await fetch(`${BASE}/evidences/${id}`, { method: 'PUT', headers: await authHeaders(), body: fd })
  const ev = await handle<Evidence>(res)
  cacheDrop('evidences')
  cacheDrop('transactions')
  cacheDrop('profile')
  return ev
}

export async function deleteEvidence(id: string): Promise<void> {
  const res = await fetch(`${BASE}/evidences/${id}`, { method: 'DELETE', headers: await authHeaders() })
  await handle<void>(res)
  cacheDrop('evidences')
  cacheDrop('transactions')
  cacheDrop('profile')
}

/**
 * URL del archivo principal de una evidencia.
 * OJO: el endpoint exige `Authorization: Bearer`; abrir esta URL en una
 * pestaña nueva NO envía el token. Para descargar usa `downloadEvidenceFile`.
 */
export function evidenceFileUrl(id: string): string {
  return `${BASE}/evidences/${id}/file`
}

/** Archivo principal de la evidencia como Blob (fetch autenticado). */
export async function fetchEvidenceFile(id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/evidences/${id}/file`, { headers: await authHeaders() })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `No se pudo descargar el archivo (${res.status})`)
  }
  return res.blob()
}

/**
 * Descarga el archivo principal respetando la sesión.
 * Un `<a href>` directo no puede mandar cabeceras: por eso se pide con fetch
 * y se entrega el Blob mediante un object URL temporal.
 */
export async function downloadEvidenceFile(id: string, fileName?: string | null): Promise<void> {
  const blob = await fetchEvidenceFile(id)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName || `evidencia-${id.slice(0, 8)}`
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  // libera la memoria en cuanto el navegador acepta la descarga
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function evidenceAttachmentUrl(id: string, attId: string): string {
  return `${BASE}/evidences/${id}/adjuntos/${attId}`
}

export type EvidenceAttachment = {
  id: string
  file_name: string
  mime: string | null
  size: number
}

/** Adjuntos de una evidencia (nombre y peso, sin el contenido). */
export async function listEvidenceAttachments(id: string): Promise<EvidenceAttachment[]> {
  const res = await fetch(`${BASE}/evidences/${id}/adjuntos`, { headers: await authHeaders() })
  return handle<EvidenceAttachment[]>(res)
}

/* ---------------- Transacciones ---------------- */

export type Transaction = {
  id: string
  evidencia_id: string
  tx_hash: string
  chain_id: number | null
  created_at: string
  titulo: string
  tipo: EvidenceTipo
  hash: string | null
  cert_status: CertStatus
}

/** Historial de registros on-chain del usuario (todas, incluidas re-certificaciones). */
export async function listTransactions(): Promise<Transaction[]> {
  return cached('transactions', async () => {
    const res = await fetch(`${BASE}/transactions`, { headers: await authHeaders() })
    return handle<Transaction[]>(res)
  })
}

/* ---------------- Verificación pública ---------------- */

/**
 * Despierta la API sin bloquear nada.
 *
 * El servicio se suspende cuando no recibe tráfico y la primera consulta
 * puede tardar más de diez segundos. Al abrir la página se manda una petición
 * mínima en segundo plano: mientras el visitante pega la huella, la API ya
 * está arrancando. Si falla, no se hace nada.
 */
export function warmApi(): void {
  fetch(`${BASE}/health`, { cache: 'no-store' }).catch(() => {})
}

/**
 * Consulta pública de una huella.
 *
 * La API se aloja en un servicio que se duerme cuando no recibe tráfico: la
 * primera consulta tras un rato de inactividad puede tardar más de diez
 * segundos en despertarlo. Sin límite, el botón se quedaba en "Verificando…"
 * para siempre cuando la API no contestaba, así que se corta a los 45 s y se
 * avisa en lenguaje claro.
 */
export async function verifyHash(hash: string): Promise<VerifyResult> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 45_000)
  let res: Response
  try {
    res = await fetch(`${BASE}/verify/${encodeURIComponent(hash.trim())}`, {
      signal: ctrl.signal,
    })
  } catch {
    // Cualquier fallo de red o de tiempo llega aquí como un error del navegador
    // ("Failed to fetch", "AbortError"): se traduce a algo que el visitante
    // pueda entender y accionar.
    throw new Error(
      ctrl.signal.aborted
        ? 'La consulta tardó demasiado. Revisa tu conexión y vuelve a intentarlo.'
        : 'No se pudo consultar el registro. Comprueba tu conexión y reintenta.',
    )
  } finally {
    clearTimeout(timer)
  }
  return handle<VerifyResult>(res)
}
