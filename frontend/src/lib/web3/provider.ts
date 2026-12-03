/**
 * Descubrimiento de providers de wallets (EIP-6963).
 *
 * Estrategia oficial recomendada por Pali Wallet:
 *   1. Preferir el provider anunciado vía EIP-6963 cuyo nombre/rdns contenga "pali".
 *   2. Si no hay anuncio, hacer fallback a `window.ethereum` (compatible MetaMask).
 *
 * @see https://docs.paliwallet.com/docs/developers/provider-discovery
 */
import type { Eip1193Provider, Eip6963ProviderInfo } from './web3-types'

export type DiscoveredProvider = {
  provider: Eip1193Provider
  info: Eip6963ProviderInfo
}

const DISCOVERY_TIMEOUT_MS = 320
/** Sondeo largo: Pali (MV3) puede tardar en despertar su service worker. */
export const DISCOVERY_LONG_MS = 1500

function isPali(info: Eip6963ProviderInfo): boolean {
  const name = String(info?.name || '').toLowerCase()
  const rdns = String(info?.rdns || '').toLowerCase()
  return name.includes('pali') || rdns.includes('pali')
}

/** ¿Este provider anunciado es Pali? (útil para preferirla sobre otras). */
export function isPaliProvider(found: DiscoveredProvider): boolean {
  return isPali(found.info)
}

/* ------------------------------------------------------------------ */
/* Registro de anuncios EIP-6963                                       */
/* ------------------------------------------------------------------ */
/**
 * Última vez que una wallet anunció su provider. Se guarda para siempre:
 * antes el listener se quitaba a los 320 ms y, si Pali despertaba después
 * (service worker frío, extensión recién desbloqueada), su anuncio se
 * perdía y la app creía que no estaba instalada hasta recargar.
 */
const announced = new Map<string, DiscoveredProvider>()
let watching = false
const watchers = new Set<(found: DiscoveredProvider) => void>()

/** Pide a las wallets instaladas que se anuncien (EIP-6963). */
export function requestProviderAnnouncements(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event('eip6963:requestProvider'))
}

/**
 * Escucha anuncios de forma PERMANENTE. Devuelve una función para dejar de
 * escuchar. Si llega un anuncio nuevo, se avisa a los suscriptores.
 */
export function startProviderWatch(onFound?: (found: DiscoveredProvider) => void): () => void {
  if (typeof window === 'undefined') return () => {}
  if (onFound) watchers.add(onFound)

  if (!watching) {
    watching = true
    window.addEventListener('eip6963:announceProvider', (event: Event) => {
      const detail = (event as CustomEvent).detail
      if (!detail?.info || !detail?.provider) return
      if (announced.has(detail.info.uuid)) return
      const found = {
        provider: detail.provider as Eip1193Provider,
        info: detail.info as Eip6963ProviderInfo,
      }
      announced.set(detail.info.uuid, found)
      for (const fn of watchers) {
        try {
          fn(found)
        } catch {
          /* un suscriptor roto no debe frenar a los demás */
        }
      }
    })
  }

  requestProviderAnnouncements()

  return () => {
    if (onFound) watchers.delete(onFound)
  }
}

/** Providers ya anunciados (sin volver a esperar). */
export function getAnnouncedProviders(): DiscoveredProvider[] {
  return [...announced.values()]
}

/** ¿Ya se anunció Pali (o cualquier wallet) en esta página? */
export function getAnnouncedPali(): DiscoveredProvider | null {
  const all = getAnnouncedProviders()
  return all.find(({ info }) => isPali(info)) ?? all[0] ?? null
}

/** Anuncia wallets instaladas y devuelve TODAS las candidatas encontradas. */
export async function discoverEvmProviders(timeoutMs = DISCOVERY_TIMEOUT_MS): Promise<DiscoveredProvider[]> {
  if (typeof window === 'undefined') return []

  const providers = new Map(announced)

  const onProvider = (event: Event) => {
    const detail = (event as CustomEvent).detail
    if (detail?.info && detail?.provider && !providers.has(detail.info.uuid)) {
      providers.set(detail.info.uuid, {
        provider: detail.provider as Eip1193Provider,
        info: detail.info as Eip6963ProviderInfo,
      })
    }
  }

  window.addEventListener('eip6963:announceProvider', onProvider)
  requestProviderAnnouncements()

  await new Promise((resolve) => setTimeout(resolve, timeoutMs))

  window.removeEventListener('eip6963:announceProvider', onProvider)

  // Lo anunciado entre medias también cuenta (el registro es la verdad).
  for (const [uuid, entry] of announced) providers.set(uuid, entry)

  return [...providers.values()]
}

/** Anuncia wallets instaladas y devuelve la mejor candidata (Pali primero). */
export async function discoverEvmProvider(timeoutMs = DISCOVERY_TIMEOUT_MS): Promise<DiscoveredProvider | null> {
  // Lo ya anunciado responde al instante: evita esperar en cada clic.
  const known = getAnnouncedPali()
  if (known) return known

  const found = await discoverEvmProviders(timeoutMs)
  return found.find(({ info }) => isPali(info)) ?? found[0] ?? null
}

/** Fallback clásico cuando el navegador no anuncia EIP-6963. */
export function getInjectedProvider(): Eip1193Provider | null {
  if (typeof window === 'undefined') return null
  return window.ethereum ?? null
}

export function hasPaliUtxoProvider(): boolean {
  return typeof window !== 'undefined' && Boolean(window.pali)
}
