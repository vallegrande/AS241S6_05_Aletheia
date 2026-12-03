/**
 * wallet.js — núcleo Web3 de Aletheia (Svelte 5 runes).
 *
 * Integración REAL con Pali Wallet + Ethers.js v6:
 *  - Descubrimiento vía EIP-6963 (Pali primero) con fallback a window.ethereum.
 *  - Conexión: eth_requestAccounts / wallet_revokePermissions (docs Pali).
 *  - Datos reales: address, balance (eth_getBalance), chainId (eth_chainId),
 *    red vía provider.getNetwork() de Ethers.
 *  - Transacciones: ethers.BrowserProvider → signer.sendTransaction →
 *    tx.wait() → hash, estado y enlace al explorador correcto.
 *
 * Nada de datos simulados: todo sale del provider de la wallet.
 * Documentación: https://docs.paliwallet.com  |  https://ethers.org
 */
import { writable } from 'svelte/store'
import { BrowserProvider, formatEther, formatUnits, getAddress, isAddress, parseEther } from 'ethers'
import {
  DISCOVERY_LONG_MS,
  discoverEvmProvider,
  discoverEvmProviders,
  getAnnouncedPali,
  getInjectedProvider,
  hasPaliUtxoProvider,
  isPaliProvider,
  requestProviderAnnouncements,
  startProviderWatch,
} from '../web3/provider'
import { getExplorer, formatAmount } from '../web3/chains'
import type { Eip1193Provider } from '../web3/web3-types'

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

export type WalletState = {
  installed: boolean
  walletName: string
  connecting: boolean
  /** Pali bloqueada: la dapp espera a que el usuario ingrese su contraseña. */
  awaitingUnlock: boolean
  /** Cambio UTXO→EVM en curso: esperando confirmación en el popup de Pali. */
  switchingToEvm: boolean
  connected: boolean
  address: string
  balanceWei: string | null
  chainId: number | null
  networkName: string
  explorerBase: string
}

export const INITIAL_STATE: WalletState = Object.freeze({
  installed: false,
  walletName: '',
  connecting: false,
  awaitingUnlock: false,
  switchingToEvm: false,
  connected: false,
  address: '',
  balanceWei: null,
  chainId: null, // number — IDE real del provider
  networkName: '', // nombre real vía provider.getNetwork()
  explorerBase: '', // base del explorador real para esta chain
})

export const wallet = writable<WalletState>({ ...INITIAL_STATE })

/* ------------------------------------------------------------------ */
/* Estado interno                                                      */
/* ------------------------------------------------------------------ */

/** Provider EVM activo (Pali vía EIP-6963 o window.ethereum). */
let activeProvider: any = null
/** El provider activo es Pali (no otra extensión que también se anuncie). */
let activeProviderIsPali = false

/**
 * Adopta un provider como activo y recuerda si es Pali.
 * Centralizado para que la preferencia sobre otras extensiones no se pierda
 * en los distintos caminos de descubrimiento (arranque, clic, desbloqueo…).
 */
function adoptProvider(provider: any, info?: { name?: string } | null, pali?: boolean) {
  if (!provider) return
  activeProvider = provider
  activeProviderIsPali = pali ?? isPaliProvider({ provider, info: info as never })
  set({
    installed: true,
    walletName: typeof info?.name === 'string' && info.name ? info.name : 'Pali Wallet',
  })
  bindProviderEvents(provider)
}
/** Instancia de ethers BrowserProvider sobre el provider activo. */
let browserProvider: any = null
/** Provider al que están atados los listeners (cambia si se re-descubre). */
let boundProvider: any = null

/**
 * chainId que se pide al cambiar de familia UTXO→EVM en Pali.
 * La doc usa el id de la red EVM destino; aquí es la del registro de
 * evidencias (Polygon Amoy), que es la única que la app necesita.
 */
const EVM_FAMILY_CHAIN_ID = 80002

const EXPLORER_FALLBACKS = {  11155111: 'https://sepolia.etherscan.io',
  11155420: 'https://sepolia-optimism.etherscan.io',
  97: 'https://testnet.bscscan.com',
  80002: 'https://amoy.polygonscan.com',
  57054: 'https://shannon.syscoin.org',
  1: 'https://etherscan.io',
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

/** Normaliza un chainId hexadecimal (EIP-1193) a entero. */
function chainIdToInt(value) {
  if (typeof value === 'number') return value
  if (typeof value === 'bigint') return Number(value)
  if (typeof value === 'string') {
    return value.startsWith('0x') ? parseInt(value, 16) : parseInt(value, 10)
  }
  return null
}

function set(partial) {
  wallet.update((state) => ({ ...state, ...partial }))
}

function safeExplorer(chainId) {
  if (chainId == null) return ''
  const known = EXPLORER_FALLBACKS[chainId]
  return known ?? getExplorer(chainId) ?? ''
}

/** Pausa sin bloquear el hilo (sondeos, reintentos de descubrimiento). */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Flag de cancelación de la espera (lo dispara cancelWalletWait desde la UI). */
let waitCancelled = false
/** Rechaza las esperas en curso cuando el usuario pulsa "Cancelar". */
const abortHandlers = new Set<(err: unknown) => void>()

/**
 * Carrera contra reloj y contra la cancelación del usuario.
 *
 * Sin esto, una extensión bloqueada, dormida o ausente puede dejar
 * `eth_requestAccounts` pendiente para siempre: el botón se quedaba en
 * "Esperando aprobación…" sin forma de salir ni de reintentar.
 */
function awaitUser<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer)
      abortHandlers.delete(onAbort)
    }
    const timer = setTimeout(() => {
      const error = new Error(message) as Error & { code?: string }
      error.code = 'WALLET_TIMEOUT'
      cleanup()
      reject(error)
    }, ms)
    const onAbort = (err: unknown) => {
      cleanup()
      reject(err)
    }
    abortHandlers.add(onAbort)
    promise.then(
      (value) => {
        cleanup()
        resolve(value)
      },
      (err) => {
        cleanup()
        reject(err)
      }
    )
  })
}

/**
 * Promesa de conexión en curso. CANDADO ANTI-POPUPS: si ya hay una conexión
 * corriendo, TODOS los llamadores (botones de SendTx, WalletSection,
 * Certificados, onboarding…) reciben la MISMA promesa en vez de lanzar otra
 * petición — antes, cada clic abría una ventana nueva de Pali.
 */
let connectInFlight: Promise<string> | null = null

/** Cancela una espera de desbloqueo o de aprobación en curso. */
export function cancelWalletWait() {
  waitCancelled = true
  const error = new Error('Conexión cancelada.') as Error & { code?: string }
  error.code = 'USER_CANCELLED'
  for (const abort of [...abortHandlers]) abort(error)
  abortHandlers.clear()
}

/**
 * Espera activa mientras Pali esté bloqueada.
 *
 * Sondea cada segundo (hasta 90s) con DOS señales de desbloqueo:
 *  1. `wallet_isLocked` dejó de responder "locked" — tolerante a la forma
 *     de la respuesta: booleano, { isLocked } u { locked }.
 *  2. Apareció un provider EVM (algunos builds inyectan al desbloquear).
 *
 * Cada sondeo tiene timeout propio (3s): si la extensión deja la promesa
 * pendiente (service worker dormido), el bucle no se congela.
 */
async function waitForPaliUnlock(pali, timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (waitCancelled) return false
    await sleep(1000)

    // señal 0: ¿el provider EVM ya entrega cuentas? Es la señal DEFINITIVA:
    // eth_accounts es silencioso (sin popup) y en cuanto Pali se desbloquea
    // devuelve la cuenta. No depende de window.pali ni de re-anuncios 6963.
    if (activeProvider) {
      try {
        const accs = await Promise.race([
          activeProvider.request({ method: 'eth_accounts', params: [] }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000)),
        ])
        if (Array.isArray(accs) && accs.length > 0) return true
      } catch {
        /* aún bloqueada o sin respuesta: se prueban las otras señales */
      }
    }

    // señal 0b: ¿Pali ya tiene cuenta EVM activa? wallet_getAccount responde
    // aunque la dapp no esté autorizada todavía (no requiere permiso previo).
    // Si devuelve 0x…, la wallet se desbloqueó: el flujo sigue con
    // eth_requestAccounts, que sí abrirá el popup de aprobación si falta.
    try {
      const account = await Promise.race([
        pali.request({ method: 'wallet_getAccount', params: [] }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000)),
      ])
      const addr = typeof account === 'string' ? account : account?.address
      if (typeof addr === 'string' && addr.startsWith('0x')) return true
    } catch {
      /* método no disponible o aún bloqueada */
    }

    // señal 1: wallet_isLocked con timeout propio
    try {
      const res = await Promise.race([
        pali.request({ method: 'wallet_isLocked', params: [] }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000)),
      ])
      const isLocked = res === true || res?.isLocked === true || res?.locked === true
      if (!isLocked) return true
    } catch {
      // sin respuesta / aún inicializando: probamos la señal 2
    }

    // señal 2: el provider EVM apareció tras el desbloqueo
    try {
      const found = await discoverEvmProvider(150)
      if (found?.provider) return true
    } catch {
      /* sin provider todavía */
    }
  }
  return false
}

/* ------------------------------------------------------------------ */
/* Inicialización / detección                                          */
/* ------------------------------------------------------------------ */

/** Evita registrar varios vigilantes si initWallet() se llama de nuevo. */
let walletWatching = false

/**
 * Vuelve a mirar todas las superficies de la billetera sin recargar.
 *
 * Sirve para dos casos reales:
 *  - El service worker de Pali estaba frío cuando la página arrancó y su
 *    anuncio EIP-6963 llegó tarde.
 *  - La extensión se instaló (o se activó) con la pestaña ya abierta: el
 *    navegador puede inyectar `window.ethereum` después de la carga.
 *
 * Devuelve true si hay billetera usable.
 */
export async function rescanWalletSurfaces(): Promise<boolean> {
  requestProviderAnnouncements()

  if (activeProvider) return true

  // Pali anunciada primero; si no hay anuncio, window.ethereum. Se prefiere
  // siempre Pali para no acabar conectando otra billetera instalada.
  const announced = getAnnouncedPali()
  const injected = getInjectedProvider() as any
  const injectedIsPali = Boolean(injected?.isPali)
  const provider = announced?.provider ?? injected ?? null

  if (provider) {
    adoptProvider(provider, announced?.info ?? null, Boolean(announced) || injectedIsPali)
    resumeSession()
    return true
  }

  // Extensión presente pero sin superficie EVM (bloqueada, en modo UTXO o
  // con la red EVM sin inicializar). Se marca instalada: conectar hará el
  // diagnóstico real contra window.pali.
  if (hasPaliUtxoProvider()) {
    if (!getSnapshot().installed) set({ installed: true, walletName: 'Pali Wallet' })
    return true
  }

  return false
}

/**
 * Detecta Pali Wallet (sin pedir conexión). Llamar al montar la app.
 * Es idempotente: se puede llamar otra vez ("Volver a comprobar") sin
 * duplicar listeners ni perder el provider ya encontrado.
 */
export async function initWallet() {
  // Escucha PERMANENTE: si Pali despierta más tarde (service worker frío,
  // extensión recién desbloqueada, otra pestaña activándola), su anuncio se
  // adopta al momento. Antes se sondeaba 320 ms y se dejaba de escuchar: la
  // app quedaba convencida de que no había billetera hasta recargar.
  if (!walletWatching) {
    walletWatching = true
    startProviderWatch((found) => {
      // Solo se adopta si todavía no hay un provider de Pali. Si la billetera
      // activa ya es Pali, se ignora cualquier otra extensión; si es otra
      // (MetaMask, Phantom…), Pali sí la reemplaza: la app es de Pali y sus
      // flujos (UTXO→EVM, isLocked) solo existen ahí.
      if (activeProvider && activeProviderIsPali) return
      adoptProvider(found.provider, found.info, isPaliProvider(found))
      console.info('[aletheia] billetera detectada en caliente:', found.info.name)
      resumeSession()
    })

    // Al volver a la pestaña (típico: abrir la extensión y regresar) se
    // vuelve a pedir el anuncio: Pali ya está despierta y responde al acto.
    window.addEventListener('focus', () => rescanWalletSurfaces())
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') rescanWalletSurfaces()
    })

    // Instalar la extensión con la pestaña ya abierta es el caso más común en
    // un equipo nuevo: el navegador no inyecta providers en páginas que ya
    // estaban cargadas. Se vigila la aparición de window.ethereum / window.pali
    // durante medio minuto para poder guiar con precisión en vez de decir
    // "no hay billetera" para siempre.
    let polls = 0
    const surfacePoll = setInterval(() => {
      polls += 1
      if (getSnapshot().installed || polls > 20) {
        clearInterval(surfacePoll)
        return
      }
      rescanWalletSurfaces()
    }, 1500)
  }

  // Primera pasada: 1,5 s da margen a un service worker frío sin retrasar
  // demasiado el arranque.
  const discovered = await discoverEvmProvider(DISCOVERY_LONG_MS)

  // El vigilante pudo adoptar la billetera MIENTRAS se esperaba: en ese caso
  // no se pisa lo encontrado (antes se podía volver a null y dejar la UI en
  // "no detectada" justo después de haberla detectado).
  if (!activeProvider) {
    const injected = getInjectedProvider() as any
    const candidate = discovered ?? getAnnouncedPali()
    const provider = candidate?.provider ?? injected ?? null
    if (provider) {
      adoptProvider(provider, candidate?.info ?? null, Boolean(candidate) || Boolean(injected?.isPali))
    }
  }

  // window.pali presente sin provider EVM: la extensión está instalada pero
  // (bloqueada | en modo UTXO | sin red EVM activa). Se marca instalada para
  // que la UI ofrezca "Conectar" — connectWallet() hace el diagnóstico real
  // (wallet_isLocked / sys_changeUTXOEVM). activeProvider NO se toca: la
  // superficie UTXO no habla eth_*.
  const paliUtxoOnly = !activeProvider && hasPaliUtxoProvider()

  const installed = Boolean(activeProvider) || paliUtxoOnly || getSnapshot().installed
  const name = getSnapshot().walletName || discovered?.info?.name || (installed ? 'Pali Wallet' : '')

  set({
    installed,
    walletName: installed ? name : '',
  })

  if (installed && !paliUtxoOnly) {
    bindProviderEvents(activeProvider)
    await resumeSession()
  }

  return installed
}

/** Restaura la sesión si la DApp ya tenía permiso (eth_accounts es silencioso). */
async function resumeSession() {
  if (!activeProvider) return
  if (getSnapshot().connected) return
  try {
    // Con la extensión dormida eth_accounts puede no responder nunca: sin este
    // límite, initWallet() y el sondeo al recuperar el foco se quedaban
    // colgados para siempre.
    const accounts = await awaitUser(
      activeProvider.request({ method: 'eth_accounts', params: [] }),
      5000,
      'La billetera no respondió al consultar la sesión.'
    )
    if (Array.isArray(accounts) && accounts.length > 0) {
      await loadAccountState(accounts[0])
    }
  } catch (err) {
    console.debug('[aletheia] eth_accounts (sesión previa) falló silenciosamente:', err)
  }
}

/* ------------------------------------------------------------------ */
/* Conexión                                                            */
/* ------------------------------------------------------------------ */

/** Abre Pali Wallet y solicita permiso de lectura de cuentas. */
export function connectWallet(): Promise<string> {
  // Candado: una conexión ya en curso sirve a todos los llamadores.
  // Pali encola/race cada eth_requestAccounts: dos a la vez = ventanas duplicadas.
  connectInFlight ??= connectWalletInner().finally(() => {
    connectInFlight = null
  })
  return connectInFlight
}

async function connectWalletInner(): Promise<string> {
  // Estado de carga INMEDIATO: el descubrimiento de providers puede tardar
  // (service worker frío de Pali); el botón debe reaccionar al primer clic.
  waitCancelled = false
  set({ connecting: true })

  try {
    if (!activeProvider) {
      try {
        const discovered = await discoverEvmProvider()
        const injected = getInjectedProvider() as any
        const provider = discovered?.provider ?? injected ?? null
        if (provider) adoptProvider(provider, discovered?.info ?? null, Boolean(discovered) || Boolean(injected?.isPali))
      } catch (err) {
        console.error('[aletheia] re-discovery falló:', err)
      }
    }

    // Reintentos de detección: Pali (MV3) puede inyectar el provider tarde
    // (service worker frío, estado EVM inicializándose).
    for (let attempt = 0; attempt < 3 && !activeProvider; attempt++) {
      try {
        const late = await discoverEvmProvider(500)
        const injected = getInjectedProvider() as any
        const provider = late?.provider ?? injected ?? null
        if (provider) adoptProvider(provider, late?.info ?? null, Boolean(late) || Boolean(injected?.isPali))
      } catch {
        /* se maneja abajo */
      }
    }

    if (!activeProvider && hasPaliUtxoProvider() && window.pali) {
      // Sin provider EVM pero con la extensión presente: diagnóstico directo
      // contra window.pali (bloqueada / cuenta UTXO / provider en caliente).
      await diagnosePaliSurface()

      // RESCATE: ¿window.pali enruta métodos EVM directamente?
      // Algunos builds de Pali exponen eth_* por la superficie UTXO también.
      try {
        const probe = await Promise.race([
          window.pali.request({ method: 'eth_chainId', params: [] }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000)),
        ])
        if (typeof probe === 'string' && probe.startsWith('0x') && !activeProvider) {
          // Sí habla EVM: usar window.pali como provider EVM de la dapp.
          adoptProvider(window.pali, { name: 'Pali Wallet' }, true)
          console.info('[aletheia] provider EVM obtenido vía window.pali')
        }
      } catch (probeErr) {
        console.debug('[aletheia] window.pali no enruta eth_chainId:', probeErr)
      }

      if (!activeProvider) {
        // Cuenta EVM activa (o familia desconocida) pero la página no recibió
        // window.ethereum y window.pali no enruta eth_*: la página cargó antes
        // de que Pali instalara la superficie EVM. La inyección solo ocurre al
        // cargar la página. No se afirma que esté desbloqueada: con la
        // extensión dormida tampoco responde a las comprobaciones.
        const error = new Error(
          'Tu billetera no está entregando su cuenta a esta página. Comprueba dos cosas: que la tienes desbloqueada y con una cuenta principal activa, y recarga esta pestaña (F5). Si acabas de instalar la extensión, recargar es obligatorio: el navegador solo la activa en páginas abiertas a partir de ese momento.'
        )
        error.code = 'NO_WALLET'
        throw error
      }
    }

    // Conexión explícita con aprobación del usuario (docs Pali: connect-accounts)
    let accounts = []
    let rejected = false

    // Comprobación de vida: ¿el provider responde a algo trivial? Si no
    // contesta ni a eth_chainId en 4 s, abrir "esperando aprobación" sería
    // mentir: no hay ninguna ventana que el usuario pueda aprobar.
    if (activeProvider) {
      const alive = await Promise.race([
        activeProvider
          .request({ method: 'eth_chainId', params: [] })
          .then(() => true)
          .catch(() => true), // responde con error = está vivo
        new Promise((resolve) => setTimeout(() => resolve(false), 4000)),
      ])
      if (!alive) {
        console.warn('[aletheia] provider detectado pero no responde; se descarta')
        activeProvider = null
        activeProviderIsPali = false
        set({ installed: false, walletName: '' })
        const error = new Error(
          'La billetera no está respondiendo. Abre la extensión de tu billetera, desbloquéala si te lo pide y vuelve a intentar. Si acabas de instalarla, recarga esta página.'
        )
        error.code = 'WALLET_TIMEOUT'
        throw error
      }
    }

    // Pali bloqueada: su superficie EVM responde a peticiones internas
    // (eth_chainId) pero deja eth_requestAccounts pendiente sin abrir nada.
    // Preguntarlo ANTES evita el falso "Esperando aprobación" eterno y lleva
    // directo al flujo de desbloqueo con su botón de cancelar.
    if (activeProvider && hasPaliUtxoProvider() && window.pali) {
      const pali = window.pali
      try {
        const isLocked = await awaitUser(
          pali.request({ method: 'wallet_isLocked', params: [] }),
          2500,
          'La billetera no respondió.'
        )
        if (isLocked === true) {
          await diagnosePaliSurface()
          // diagnosePaliSurface espera el desbloqueo y puede dejar provider nuevo.
          if (!activeProvider) {
            const error = new Error(
              'Tu billetera sigue bloqueada. Desbloquéala con tu contraseña y vuelve a intentar.'
            )
            error.code = 'WALLET_LOCKED'
            throw error
          }
        }
      } catch (err: any) {
        if (err?.code === 'USER_CANCELLED' || err?.code === 'WALLET_LOCKED') throw err
        // Sin método o sin respuesta: seguimos con la petición normal.
      }
    }

    try {
      // Mientras se espera la aprobación se sondea en segundo plano si Pali
      // está bloqueada. Si lo está, la UI cambia a "Esperando desbloqueo"
      // (con la instrucción correcta) en vez de un "aprueba en la extensión"
      // que no existe porque la extensión ni siquiera está desbloqueada.
      let unlockWatch = 0
      let pollBusy = false
      if (activeProvider && hasPaliUtxoProvider() && window.pali) {
        const pali = window.pali
        unlockWatch = window.setInterval(async () => {
          // Si un tick anterior aún no volvió (extensión dormida), no se
          // acumulan promesas colgadas: se salta este turno.
          if (pollBusy) return
          pollBusy = true
          try {
            const res = await Promise.race([
              pali.request({ method: 'wallet_isLocked', params: [] }),
              new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2500)),
            ])
            set({ awaitingUnlock: res === true })
          } catch {
            /* build sin el método o sin respuesta: se deja como está */
          } finally {
            pollBusy = false
          }
        }, 1200)
      }

      // Timeout: si la extensión no responde (bloqueada, dormida o un popup
      // que nunca vuelve), el botón no puede quedarse en "Esperando
      // aprobación…" para siempre. 90 s es holgado para leer y aprobar.
      try {
        accounts = await awaitUser(
          activeProvider.request({ method: 'eth_requestAccounts', params: [] }),
          90_000,
          'La billetera no respondió a tiempo. Abre la extensión, desbloquéala y vuelve a intentar.'
        )
      } finally {
        if (unlockWatch) window.clearInterval(unlockWatch)
        set({ awaitingUnlock: false })
      }
    } catch (err: any) {
      // 4001 = usuario rechazó la conexión o CERRÓ el popup (docs Pali: errors).
      // Cerrar la ventana NO es un reintento: se aborta limpio, sin diagnóstico
      // ni segunda petición (antes el diagnóstico reabría el popup solo).
      if (err?.code === 4001) {
        rejected = true
      } else if (err?.code === 'WALLET_TIMEOUT' || err?.code === 'USER_CANCELLED') {
        // Cancelación del usuario o extensión muda: se aborta tal cual, sin
        // pasar al diagnóstico (que abriría un popup más).
        throw err
      } else {
        // Pali bloqueada o service worker dormido puede lanzar en vez de devolver [].
        console.debug('[aletheia] eth_requestAccounts lanzó:', err)
      }
    }

    if (rejected) {
      const error = new Error('Conexión rechazada desde la billetera.')
      error.code = 'USER_REJECTED'
      throw error
    }

    if (!Array.isArray(accounts) || accounts.length === 0) {
      // El provider existe pero no entrega cuentas SIN rechazar: Pali bloqueada
      // o con una cuenta UTXO (Syscoin) activa. Mismo diagnóstico que el caso
      // sin provider: esperar desbloqueo y/o pedir el cambio UTXO→EVM.
      await diagnosePaliSurface()

      if (!activeProvider) {
        const error = new Error(
          'Tu billetera no entrega ninguna cuenta. Ábrela, desbloquéala y comprueba que tienes una cuenta EVM activa; después vuelve a intentar.'
        )
        error.code = 'NO_WALLET'
        throw error
      }

      // El diagnóstico puede haber recuperado un provider usable:
      try {
        accounts = await awaitUser(
          activeProvider.request({ method: 'eth_requestAccounts', params: [] }),
          90_000,
          'La billetera no respondió a tiempo. Abre la extensión, desbloquéala y vuelve a intentar.'
        )
      } catch (err: any) {
        if (err?.code === 4001) {
          const error = new Error('Conexión rechazada desde la billetera.')
          error.code = 'USER_REJECTED'
          throw error
        }
        if (err?.code === 'WALLET_TIMEOUT' || err?.code === 'USER_CANCELLED') throw err
        accounts = []
      }
    }

    if (!Array.isArray(accounts) || accounts.length === 0) {
      // Se sondeó y no hay cuentas: billetera bloqueada de verdad, o cartera
      // recién creada que aún no está desbloqueada. Mensaje accionable en vez
      // de uno genérico.
      const error = new Error(
        'Tu billetera no está entregando ninguna cuenta. Ábrela, ingresa tu contraseña y autoriza la conexión; si es una instalación nueva, importa primero tu cartera con la frase de recuperación.'
      )
      error.code = 'WALLET_NO_ACCOUNT'
      throw error
    }

    bindProviderEvents(activeProvider)
    await loadAccountState(accounts[0])
    return accounts[0]
  } catch (err: any) {
    if (err?.code === 4001) {
      const error = new Error('Conexión rechazada desde la billetera.')
      error.code = 'USER_REJECTED'
      throw error
    }
    console.error('[aletheia] connect error completo:', err)
    throw err
  } finally {
    set({ connecting: false })
  }
}

/**
 * Diagnóstico sobre window.pali cuando el provider EVM no entrega cuentas:
 *  - ¿Está bloqueada? → espera activa al desbloqueo (UI: "Esperando desbloqueo").
 *  - ¿Cuenta UTXO activa? → sys_changeUTXOEVM (popup de Pali) o guía manual.
 * Puede reemplazar activeProvider si el desbloqueo (re)inyecta la superficie EVM.
 */
async function diagnosePaliSurface() {
  const pali = window.pali
  if (!pali) return

  // ¿La wallet está bloqueada? Con lock activo Pali no expone cuentas EVM.
  //
  // Todas las llamadas de este diagnóstico van con timeout y cancelación:
  // una extensión dormida deja la promesa pendiente para siempre y, sin esto,
  // el botón se quedaba en "Esperando aprobación" sin salida (ni "Cancelar"
  // funcionaba, porque la espera no estaba registrada).
  let locked = null
  try {
    locked = await awaitUser(
      pali.request({ method: 'wallet_isLocked', params: [] }),
      2500,
      'La billetera no respondió.'
    )
  } catch (err: any) {
    if (err?.code === 'USER_CANCELLED') throw err
    locked = null
  }

  if (locked === true) {
    // No abortamos: la UI pasa a "esperando desbloqueo" y sondeamos cada
    // segundo. En cuanto el usuario ingrese su contraseña en la extensión,
    // la conexión continúa SOLA (sin segundo click en "Conectar").
    waitCancelled = false
    set({ awaitingUnlock: true })
    const unlocked = await waitForPaliUnlock(pali)
    set({ awaitingUnlock: false })
    if (!unlocked) {
      if (waitCancelled) {
        const error = new Error('Conexión cancelada.')
        error.code = 'USER_CANCELLED'
        throw error
      }
      const error = new Error('Tu billetera sigue bloqueada. Desbloquéala con tu contraseña y vuelve a intentar.')
      error.code = 'WALLET_LOCKED'
      throw error
    }

    // Desbloqueada: el desbloqueo puede (re)inyectar el provider EVM.
    try {
      const after = await discoverEvmProvider(600)
      if (after?.provider) {
        adoptProvider(after.provider, after.info, isPaliProvider(after))
      }
    } catch {
      /* seguimos con el diagnóstico de cuenta abajo */
    }
  }

   // ¿Qué familia de cuenta está activa? 0x… = EVM, sys1… = UTXO.
  // Se distingue "respondió que no hay cuenta" (instalación sin cartera) de
  // "el método no está disponible": lo segundo no prueba nada y no debe
  // mostrar el mensaje de importar la cartera.
  let evmActive: boolean | null = null
  let accountKnown = false
  try {
    const account = await awaitUser(
      pali.request({ method: 'wallet_getAccount', params: [] }),
      4000,
      'La billetera no respondió.'
    )
    const addr = typeof account === 'string' ? account : account?.address
    accountKnown = true
    if (typeof addr === 'string' && addr) evmActive = addr.startsWith('0x')
  } catch (err: any) {
    if (err?.code === 'USER_CANCELLED') throw err
    evmActive = null
  }

  if (accountKnown && evmActive === null) {
    // La extensión responde pero no hay ninguna cuenta: instalación nueva sin
    // cartera importada. Es el caso de "otra PC": la cartera NO viaja con la
    // extensión, hay que importarla con la frase de recuperación. Crear una
    // nueva crea una cuenta distinta (y sin fondos), por eso no conecta.
    const error = new Error(
      'Tu billetera está instalada pero no tiene ninguna cartera dentro. Si ya tenías una, ábrela e impórtala con tu frase de recuperación (no crees una nueva): así vuelve la misma cuenta y sus fondos.'
    )
    error.code = 'WALLET_NO_ACCOUNT'
    throw error
  }

  if (evmActive === false) {
    // ═══ Cambio UTXO→EVM DESDE LA WEB (docs Pali: network-switching)
    // `sys_changeUTXOEVM` abre el popup de la extensión y el usuario solo
    // confirma. La doc muestra `params: [{ chainId }]`; algunos builds lo
    // aceptan sin parámetros, así que se prueba primero así y, si falla, con
    // la red del registro.
    set({ switchingToEvm: true })
    let switched = false
    try {
      await awaitUser(
        pali.request({ method: 'sys_changeUTXOEVM', params: [] }),
        120_000,
        'La billetera no respondió a tiempo.'
      )
      switched = true
    } catch (err: any) {
      if (err?.code === 4001) {
        const error = new Error('Rechazaste el cambio de cuenta en la billetera.')
        error.code = 'USER_REJECTED'
        throw error
      }
      if (err?.code === 'USER_CANCELLED' || err?.code === 'WALLET_TIMEOUT') throw err
      console.debug('[aletheia] sys_changeUTXOEVM (sin params) falló, reintento con chainId:', err)
      try {
        await awaitUser(
          pali.request({ method: 'sys_changeUTXOEVM', params: [{ chainId: EVM_FAMILY_CHAIN_ID }] }),
          120_000,
          'La billetera no respondió a tiempo.'
        )
        switched = true
      } catch (err2: any) {
        if (err2?.code === 4001) {
          const error = new Error('Rechazaste el cambio de cuenta en la billetera.')
          error.code = 'USER_REJECTED'
          throw error
        }
        if (err2?.code === 'USER_CANCELLED' || err2?.code === 'WALLET_TIMEOUT') throw err2
        console.debug('[aletheia] sys_changeUTXOEVM no disponible:', err2)
      }
    } finally {
      set({ switchingToEvm: false })
    }

    if (!switched) {
      // Build sin `sys_changeUTXOEVM`: guía manual clásica.
      const error = new Error(
        'Tu billetera está usando una cuenta no compatible. Abre la extensión, selecciona tu cuenta principal y recarga la página (F5).'
      )
      error.code = 'NO_WALLET'
      throw error
    }

    // Tras cambiar de familia, Pali puede tardar en exponer la superficie EVM
    // (o exigir recargar). Se sondea hasta 3 s: si aparece, se sigue sin
    // molestar al usuario; solo si no aparece se pide recargar.
    for (let attempt = 0; attempt < 8 && !activeProvider; attempt++) {
      await sleep(400)
      requestProviderAnnouncements()
      const again = await discoverEvmProvider(300)
      const injected = getInjectedProvider() as any
      const candidate = again?.provider ?? injected ?? null
      if (candidate) {
        adoptProvider(candidate, again?.info ?? null, Boolean(again) || Boolean(injected?.isPali))
        console.info('[aletheia] provider EVM disponible tras cambio UTXO→EVM')
      }
    }

    if (!activeProvider) {
      // `window.pali` mismo puede enrutar eth_* en algunos builds.
      try {
        const probe = await Promise.race([
          pali.request({ method: 'eth_chainId', params: [] }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000)),
        ])
        if (typeof probe === 'string' && probe.startsWith('0x')) {
          adoptProvider(pali, { name: 'Pali Wallet' }, true)
          console.info('[aletheia] provider EVM obtenido vía window.pali tras el cambio')
        }
      } catch {
        const error = new Error(
          'Cuenta EVM activada. Recarga la página (F5) para terminar de conectarla.'
        )
        error.code = 'RELOAD_REQUIRED'
        throw error
      }
    }
  }
}

/** Desconecta revocando los permisos de la DApp (docs Pali: wallet_revokePermissions). */
export async function disconnectWallet() {
  try {
    if (activeProvider) {
      await activeProvider.request({
        method: 'wallet_revokePermissions',
        params: [{ eth_accounts: {} }],
      })
    }
  } catch (err) {
    // Algunas wallets no implementan revoke; la desconexión local es válida igual.
    console.debug('[aletheia] wallet_revokePermissions no disponible:', err)
  }

  browserProvider = null
  set({
    connected: false,
    address: '',
    balanceWei: null,
    chainId: null,
    networkName: '',
    explorerBase: '',
  })
}

/* ------------------------------------------------------------------ */
/* Estado real de la cuenta                                            */
/* ------------------------------------------------------------------ */

/** Lee address/balance/chain/red 100% reales del provider + Ethers. */
async function loadAccountState(addressFromWallet) {
  if (!activeProvider) return

  browserProvider = new BrowserProvider(activeProvider)

  const chainIdHex = await activeProvider.request({ method: 'eth_chainId', params: [] })
  const chainId = chainIdToInt(chainIdHex)

  const network = await browserProvider.getNetwork() // nombre real de la red
  const address = getAddress(addressFromWallet) // checksum EIP-55 (Ethers)
  const balanceWei = await browserProvider.getBalance(address) // saldo real on-chain

  set({
    connected: true,
    address,
    balanceWei: balanceWei.toString(),
    chainId,
    networkName: network.name || `chain-${chainId}`,
    explorerBase: safeExplorer(chainId),
  })
}

/** Relee balance/chain — útil tras confirmar transacción o cambiar de red. */
export async function refreshWallet() {
  const state = getSnapshot()
  if (!state.connected || !activeProvider || !state.address) return
  try {
    // ethers v6 fija la red al crear el BrowserProvider: tras un cambio de red
    // el anterior lanza "network changed". Se recrea siempre sobre la red real.
    browserProvider = new BrowserProvider(activeProvider)
    const chainId = chainIdToInt(await activeProvider.request({ method: 'eth_chainId', params: [] }))
    const network = await browserProvider.getNetwork()
    const balanceWei = await browserProvider.getBalance(state.address)
    set({
      balanceWei: balanceWei.toString(),
      chainId,
      networkName: network.name || `chain-${chainId}`,
      explorerBase: safeExplorer(chainId),
    })
  } catch (err) {
    console.warn('[aletheia] refreshWallet:', err)
  }
}

function getSnapshot(): WalletState {
  let snapshot: WalletState | null = null
  wallet.subscribe((s) => (snapshot = s))()
  return snapshot ?? INITIAL_STATE_STUB
}

/**
 * Lectura del snapshot para stores externos (p. ej. red activa).
 * Aditivo: no cambia el comportamiento existente.
 */
export function getWalletSnapshot(): WalletState {
  return getSnapshot()
}

/** Provider EIP-1193 activo (null si no hay wallet). Aditivo para el switch de red. */
export function getActiveEipProvider(): Eip1193Provider | null {
  return activeProvider as Eip1193Provider | null
}const INITIAL_STATE_STUB: WalletState = { ...INITIAL_STATE }

/* ------------------------------------------------------------------ */
/* Eventos del provider (cuenta, red, desconexión)                     */
/* ------------------------------------------------------------------ */

function bindProviderEvents(provider) {
  if (!provider?.on || boundProvider === provider) return
  boundProvider = provider

  // Cambio de cuenta (docs Pali: accountsChanged)
  provider.on('accountsChanged', async (accounts) => {
    if (!Array.isArray(accounts) || accounts.length === 0) {
      // El usuario cerró sesión / quitó permiso desde la wallet
      set({ connected: false, address: '', balanceWei: null })
      return
    }
    if (getSnapshot().connected) {
      await loadAccountState(accounts[0])
      return
    }
    // Conexión hecha desde la propia extensión (sin pasar por "Conectar"):
    // se adopta la cuenta igual — así no hace falta recargar ni re-click.
    if (getSnapshot().installed) {
      try {
        await loadAccountState(accounts[0])
      } catch (err) {
        console.debug('[aletheia] adopción de cuenta desde la wallet falló:', err)
      }
    }
  })

  // Cambio de red (docs Pali: chainChanged) — hex EIP-1193
  provider.on('chainChanged', async (chainIdHex) => {
    const chainId = chainIdToInt(chainIdHex)
    // El provider de ethers anterior quedó atado a la red vieja: se descarta.
    browserProvider = null
    set({
      chainId,
      networkName: '',
      balanceWei: null,
      explorerBase: safeExplorer(chainId),
    })
    if (getSnapshot().connected) await refreshWallet()
  })

  provider.on('disconnect', () => {
    set({
      connected: false,
      address: '',
      balanceWei: null,
      chainId: null,
      networkName: '',
      explorerBase: '',
    })
  })
}

/* ------------------------------------------------------------------ */
/* Consultas públicas de red                                           */
/* ------------------------------------------------------------------ */

/** Tipo de red real según el IDE: 'Testnet' | 'Mainnet' | 'Desconocida'. */
export function networkKind(chainId) {
  if (chainId == null) return 'Desconocida'
  const mainnets = new Set([1, 56, 137, 57, 8453, 10, 42161, 43114])
  return mainnets.has(chainId) ? 'Mainnet' : 'Testnet'
}

/* ------------------------------------------------------------------ */
/* Transacciones (cuenta → cuenta)                                     */
/* ------------------------------------------------------------------ */

/**
 * Estados del flujo de transacción (exigidos por la actividad):
 * idle → validating → wallet → pending → confirmed | rejected | error
 */
export const TX_FLOW = Object.freeze({
  IDLE: 'idle',
  VALIDATING: 'validating',
  WALLET: 'wallet', // esperando aprobación en Pali
  PENDING: 'pending', // hash emitido, esperando minado
  CONFIRMED: 'confirmed',
  REJECTED: 'rejected', // rechazada desde la wallet
  ERROR: 'error',
})

/**
 * Envía una transacción real cuenta → cuenta.
 *
 * @param {string} to      dirección destino (validada con ethers.isAddress)
 * @param {string} amount  cantidad ETH (validada y parseada con parseEther)
 * @returns {{ hash: string }} hash real de la transacción
 */
export async function sendTransaction(to, amount) {
  const state = getSnapshot()

  // 1. Verificar wallet conectada
  if (!state.installed) {
    const error = new Error('Billetera no detectada.')
    error.code = 'NO_WALLET'
    throw error
  }
  if (!state.connected || !state.address) {
    const error = new Error('Conecta tu billetera para continuar.')
    error.code = 'NOT_CONNECTED'
    throw error
  }

  // 2. Validar address destino (Ethers)
  if (!to || !isAddress(to)) {
    const error = new Error('La dirección de destino no es válida.')
    error.code = 'INVALID_ADDRESS'
    throw error
  }

  let valueWei
  try {
    valueWei = parseEther(String(amount).trim())
  } catch {
    const error = new Error('La cantidad ingresada no es válida.')
    error.code = 'INVALID_AMOUNT'
    throw error
  }

  if (valueWei <= 0n) {
    const error = new Error('La cantidad debe ser mayor que cero.')
    error.code = 'INVALID_AMOUNT'
    throw error
  }

  // 3. Validar saldo: cantidad + gas estimado (el costo real de la tx).
  const balance = BigInt(state.balanceWei ?? 0n)
  let gasCost = 0n
  try {
    const provider = new BrowserProvider(activeProvider)
    browserProvider = provider
    const fee = await provider.getFeeData()
    // Transferencia nativa simple: 21000 gas.
    gasCost = 21000n * (fee.maxFeePerGas ?? fee.gasPrice ?? 0n)
  } catch {
    // Sin estimación: la validación fina la hará la wallet al firmar.
  }
  if (balance < valueWei + gasCost) {
    const gasHint = gasCost > 0n ? ` (cantidad + gas ≈ ${formatUnits(gasCost, 18).slice(0, 8)} de red)` : ''
    const error = new Error(`Saldo insuficiente para esta transferencia${gasHint}.`)
    error.code = 'INSUFFICIENT_FUNDS'
    throw error
  }

  const provider = new BrowserProvider(activeProvider)
  browserProvider = provider

  // 4. Obtener signer desde la wallet
  let signer
  try {
    signer = await provider.getSigner()
  } catch (err) {
    console.error('[aletheia] getSigner falló:', err)
    const error = new Error('Conecta tu billetera para continuar.')
    error.code = 'NOT_CONNECTED'
    throw error
  }

  // 5. Enviar — Pali abrirá su popup de confirmación (eth_sendTransaction).
  // Usamos sendUncheckedTransaction: devuelve el hash directamente, sin el
  // polling de getTransaction() que algunos providers no soportan.
  // Gas: se estima en la red real (L2 como Arbitrum o zk necesitan más de
  // 21000); si la estimación falla, 21000 = transferencia simple cuenta→cuenta.
  const tx = { from: state.address, to: getAddress(to), value: valueWei }
  let gasLimit = 21000n
  try {
    gasLimit = await provider.estimateGas(tx)
  } catch (err) {
    console.debug('[aletheia] estimateGas falló, se usa 21000:', err)
  }

  let hash
  try {
    hash = await signer.sendUncheckedTransaction({ ...tx, gasLimit })
  } catch (err: any) {
    // IMPORTANTE: fondos insuficientes se detecta ANTES que el rechazo (4001).
    // Pali lanza el aviso "You don't have enough funds" con código 4001; si se
    // revisa el código primero, el usuario ve "transacción rechazada" cuando el
    // problema real es que no cubre cantidad + gas.
    const raw = [err?.message, err?.shortMessage, err?.info?.message, err?.reason].filter(Boolean).join(' ')
    if (/don'?t have enough funds|not enough funds|insufficient (funds|balance)|insufficient_funds|exceeds.*balance/i.test(raw)) {
      const error = new Error(
        'No tienes saldo suficiente en esta red: la cantidad más el gas supera tu balance. Consigue fondos en la red activa o cambia a una red donde tengas saldo.',
      )
      error.code = 'INSUFFICIENT_FUNDS'
      throw error
    }
    // 4001 = transacción rechazada desde Pali Wallet (docs Pali: errors)
    if (err?.code === 4001 || err?.info?.code === 4001 || /user rejected|user denied/i.test(String(err?.message))) {
      const error = new Error('La transacción fue rechazada desde la billetera.')
      error.code = 'USER_REJECTED_TX'
      throw error
    }
    console.error('[aletheia] sendTransaction error completo:', err)
    throw err
  }

  return { hash }
}

/**
 * Espera la confirmación real (receipt) de una transacción emitida.
 * Tolerante a providers sin suscripción: hace polling con waitForTransaction.
 * Si el provider no expone eth_getTransactionReceipt correctamente, la
 * transacción queda en 'pending' (la UI ya lo refleja) sin romper la app.
 * @param {string} hash
 * @returns {Promise<{status: 'confirmed'|'reverted'|'pending', receipt: object|null}>}
 */
export async function waitForConfirmation(hash) {
  try {
    const provider = browserProvider ?? new BrowserProvider(activeProvider)
    browserProvider = provider
    const receipt = await provider.waitForTransaction(hash, 1)
    return { status: receipt?.status === 1 ? 'confirmed' : 'reverted', receipt }
  } catch (err) {
    console.warn('[aletheia] confirmación no disponible (se mantiene pendiente):', err)
    return { status: 'pending', receipt: null }
  }
}

/* ------------------------------------------------------------------ */
/* Helpers de formato para la UI                                       */
/* ------------------------------------------------------------------ */

/** Wei (string/bigint) → ETH formateado. Solo presentación, nunca inventado. */
export function formatBalance(balanceWei) {
  if (balanceWei == null) return '—'
  try {
    return formatAmount(formatEther(BigInt(balanceWei)))
  } catch {
    return '—'
  }
}

/** Abrevia una dirección para UI: 0x1234…abcd */
export function shortenAddress(address, chars = 4) {
  if (!address) return ''
  return `${address.slice(0, 2 + chars)}…${address.slice(-chars)}`
}
