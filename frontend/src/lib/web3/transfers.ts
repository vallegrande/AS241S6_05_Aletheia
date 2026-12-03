/**
 * transfers.ts — historial de transferencias nativas de la wallet (enviadas y recibidas).
 *
 * Fuentes, por orden de preferencia:
 *  1. Indexador Blockscout (API compatible con Etherscan, CORS abierto, sin key)
 *     → historial completo de la dirección en esa red.
 *  2. Escaneo de bloques recientes vía JSON-RPC (RPC pública en lotes, o la wallet
 *     si la red no tiene RPC pública). Incremental: se guarda el último bloque
 *     escaneado, así cada visita solo lee los bloques nuevos.
 *
 * Los envíos hechos desde Aletheia se registran al instante (pendientes) para
 * que aparezcan antes de que el indexador los vea. La caché vive en
 * localStorage por red+dirección; todo es verificable on-chain por su hash.
 */
import { writable } from 'svelte/store'
import { getEvmByChainId } from './networks'
import { getActiveEipProvider } from '../stores/wallet'

export type TransferDirection = 'out' | 'in' | 'self'
export type TransferStatus = 'pending' | 'confirmed' | 'failed'

export type Transfer = {
  hash: string
  chainId: number
  from: string
  to: string
  valueWei: string
  direction: TransferDirection
  status: TransferStatus
  blockNumber?: number
  /** epoch ms */
  timestamp?: number
}

/** Exploradores Blockscout verificados (txlist + CORS) por chainId. */
const INDEXERS: Record<number, string> = {
  1: 'https://eth.blockscout.com/api',
  11155111: 'https://eth-sepolia.blockscout.com/api',
  560048: 'https://eth-hoodi.blockscout.com/api',
  84532: 'https://base-sepolia.blockscout.com/api',
  11155420: 'https://testnet-explorer.optimism.io/api',
  5700: 'https://explorer.tanenbaum.io/api',
  57057: 'https://explorer-zk.tanenbaum.io/api',
}

/** Bloques a revisar la primera vez (sin indexador) y tope por visita. */
const FIRST_SCAN_BLOCKS = 240
const WALLET_SCAN_BLOCKS = 60
const RPC_BATCH = 25
const CACHE_PREFIX = 'aletheia.transfers.v1'
const MAX_CACHED = 200

/** Se incrementa cuando hay un envío nuevo: el historial se recarga. */
export const transfersTick = writable(0)

type Cache = { lastBlock: number | null; items: Transfer[] }

function cacheKey(chainId: number, address: string) {
  return `${CACHE_PREFIX}:${chainId}:${address.toLowerCase()}`
}

function readCache(chainId: number, address: string): Cache {
  try {
    const raw = localStorage.getItem(cacheKey(chainId, address))
    if (raw) return JSON.parse(raw) as Cache
  } catch {
    /* almacenamiento no disponible: se trabaja sin caché */
  }
  return { lastBlock: null, items: [] }
}

function writeCache(chainId: number, address: string, cache: Cache) {
  try {
    localStorage.setItem(cacheKey(chainId, address), JSON.stringify({ ...cache, items: cache.items.slice(0, MAX_CACHED) }))
  } catch {
    /* sin almacenamiento: el historial sigue funcionando desde la red */
  }
}

function directionOf(address: string, from: string, to: string): TransferDirection {
  const me = address.toLowerCase()
  if (from === me && to === me) return 'self'
  return from === me ? 'out' : 'in'
}

/** Une listas por hash; el estado más avanzado (no pendiente) gana. */
function merge(...lists: Transfer[][]): Transfer[] {
  const byHash = new Map<string, Transfer>()
  for (const list of lists) {
    for (const t of list) {
      const prev = byHash.get(t.hash)
      if (!prev || (prev.status === 'pending' && t.status !== 'pending')) {
        byHash.set(t.hash, { ...prev, ...t, timestamp: t.timestamp ?? prev?.timestamp })
      }
    }
  }
  return [...byHash.values()].sort(
    (a, b) => (b.blockNumber ?? Infinity) - (a.blockNumber ?? Infinity) || (b.timestamp ?? 0) - (a.timestamp ?? 0),
  )
}

/* ------------------------------------------------------------------ */
/* Registro de envíos propios                                          */
/* ------------------------------------------------------------------ */

/** Guarda un envío recién emitido (pendiente) para mostrarlo al instante. */
export function recordSentTransfer(t: Omit<Transfer, 'direction' | 'status' | 'timestamp'>) {
  const from = t.from.toLowerCase()
  const to = t.to.toLowerCase()
  const item: Transfer = {
    ...t,
    from,
    to,
    direction: directionOf(from, from, to),
    status: 'pending',
    timestamp: Date.now(),
  }
  const cache = readCache(t.chainId, from)
  writeCache(t.chainId, from, { ...cache, items: merge([item], cache.items) })
  transfersTick.update((n) => n + 1)
}

/** Actualiza el estado de un envío propio tras su confirmación. */
export function markTransferStatus(chainId: number, address: string, hash: string, status: TransferStatus) {
  const cache = readCache(chainId, address)
  const items = cache.items.map((t) => (t.hash === hash ? { ...t, status } : t))
  writeCache(chainId, address, { ...cache, items })
  transfersTick.update((n) => n + 1)
}

/* ------------------------------------------------------------------ */
/* Fuente 1: indexador Blockscout                                      */
/* ------------------------------------------------------------------ */

async function fromIndexer(base: string, chainId: number, address: string): Promise<Transfer[]> {
  const url = `${base}?module=account&action=txlist&address=${address}&page=1&offset=100&sort=desc`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Indexador respondió ${res.status}`)
  const body = await res.json()
  if (!Array.isArray(body?.result)) {
    if (/no transactions/i.test(String(body?.message))) return []
    throw new Error(String(body?.message || 'Respuesta inválida del indexador'))
  }
  return body.result
    .filter((tx: any) => tx.to && BigInt(tx.value || '0') > 0n)
    .map((tx: any) => {
      const from = String(tx.from).toLowerCase()
      const to = String(tx.to).toLowerCase()
      return {
        hash: tx.hash,
        chainId,
        from,
        to,
        valueWei: String(tx.value),
        direction: directionOf(address, from, to),
        status: tx.isError === '1' || tx.txreceipt_status === '0' ? 'failed' : 'confirmed',
        blockNumber: Number(tx.blockNumber),
        timestamp: Number(tx.timeStamp) * 1000,
      } satisfies Transfer
    })
}

/* ------------------------------------------------------------------ */
/* Fuente 2: escaneo de bloques vía JSON-RPC                           */
/* ------------------------------------------------------------------ */

type RpcCall = (calls: { method: string; params: unknown[] }[]) => Promise<any[]>

function publicRpc(url: string): RpcCall {
  return async (calls) => {
    // Timeout por llamada: un RPC público colgado no debe congelar el historial.
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 8000)
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(calls.map((c, id) => ({ jsonrpc: '2.0', id, ...c }))),
        signal: ctrl.signal,
      })
      if (!res.ok) throw new Error(`RPC respondió ${res.status}`)
      const out = await res.json()
      const list = Array.isArray(out) ? out : [out]
      return calls.map((_, id) => list.find((r: any) => r.id === id)?.result ?? null)
    } finally {
      clearTimeout(timer)
    }
  }
}

/** La wallet no admite lotes: se envían en serie. */
function walletRpc(): RpcCall | null {
  const injected = getActiveEipProvider()
  if (!injected) return null
  return async (calls) => {
    const out: unknown[] = []
    for (const c of calls) out.push(await injected.request(c))
    return out
  }
}

async function fromBlockScan(
  rpc: RpcCall,
  chainId: number,
  address: string,
  sinceBlock: number | null,
  window: number,
): Promise<{ items: Transfer[]; lastBlock: number }> {
  const [latestHex] = await rpc([{ method: 'eth_blockNumber', params: [] }])
  const latest = parseInt(latestHex, 16)
  const start = Math.max(sinceBlock != null ? sinceBlock + 1 : latest - window + 1, latest - window + 1, 0)
  const me = address.toLowerCase()
  const items: Transfer[] = []

  // Lotes de bloques, consultados EN PARALELO con concurrencia limitada:
  // secuencial eran ~24 rondas contra un RPC público (7-12s); en paralelo
  // son 3-4 rondas de red (≈1s). El orden de llegada no importa: los items
  // se ordenan al final.
  const batches: number[][] = []
  for (let from = latest; from >= start; from -= RPC_BATCH) {
    const numbers: number[] = []
    for (let bn = from; bn > from - RPC_BATCH && bn >= start; bn--) numbers.push(bn)
    batches.push(numbers)
  }

  const CONCURRENCY = 6
  const results: Array<Array<any> | null> = new Array(batches.length).fill(null)
  let next = 0
  const workers = Array.from({ length: Math.min(CONCURRENCY, batches.length) }, async () => {
    while (next < batches.length) {
      const i = next++
      results[i] = await rpc(
        batches[i].map((bn) => ({ method: 'eth_getBlockByNumber', params: [`0x${bn.toString(16)}`, true] })),
      ).catch(() => null) // un lote fallido no tumba el escaneo completo
    }
  })
  await Promise.all(workers)

  // Filtrar las transferencias relevantes de los bloques recibidos.
  for (const blocks of results) {
    if (!blocks) continue
    for (const block of blocks) {
      if (!block?.transactions) continue
      for (const tx of block.transactions) {
        const txFrom = String(tx.from || '').toLowerCase()
        const txTo = String(tx.to || '').toLowerCase()
        if ((txFrom !== me && txTo !== me) || !tx.to || BigInt(tx.value || '0x0') === 0n) continue
        items.push({
          hash: tx.hash,
          chainId,
          from: txFrom,
          to: txTo,
          valueWei: BigInt(tx.value).toString(),
          direction: directionOf(me, txFrom, txTo),
          status: 'confirmed',
          blockNumber: parseInt(block.number, 16),
          timestamp: parseInt(block.timestamp, 16) * 1000,
        })
      }
    }
  }
  return { items, lastBlock: latest }
}

/** Resuelve envíos propios que quedaron pendientes (receipt real). */
async function settlePending(rpc: RpcCall, items: Transfer[]): Promise<Transfer[]> {
  const pending = items.filter((t) => t.status === 'pending')
  if (pending.length === 0) return items
  try {
    const receipts = await rpc(pending.map((t) => ({ method: 'eth_getTransactionReceipt', params: [t.hash] })))
    const settled = new Map<string, Transfer>()
    pending.forEach((t, i) => {
      const r = receipts[i]
      if (!r) return
      settled.set(t.hash, {
        ...t,
        status: r.status === '0x1' ? 'confirmed' : 'failed',
        blockNumber: parseInt(r.blockNumber, 16),
      })
    })
    return items.map((t) => settled.get(t.hash) ?? t)
  } catch {
    return items
  }
}

/* ------------------------------------------------------------------ */
/* API pública                                                         */
/* ------------------------------------------------------------------ */

export type TransfersResult = { items: Transfer[]; source: 'indexer' | 'scan' | 'cache'; note: string }

/**
 * Transferencias nativas (enviadas y recibidas) de `address` en `chainId`.
 * Nunca lanza por fallos de red: si la fuente falla, devuelve la caché con una nota.
 *
 * Con caché previa devuelve LOS DATOS AL INSTANTE (source: 'cache') y lanza el
 * refresco contra la red en segundo plano; al terminar actualiza la caché y
 * avisa vía `transfersTick` para que la UI repinte con lo fresco. Sin caché
 * espera a la red (primera visita de la dirección).
 */
const refreshing = new Set<string>()
/** Cooldown entre refrescos de fondo por clave: evita martillar el RPC. */
const COOLDOWN_MS = 30_000
const lastRefreshAt = new Map<string, number>()

export function loadTransfers(chainId: number, address: string): Promise<TransfersResult> {
  const cache = readCache(chainId, address)
  if (cache.items.length > 0) {
    // Respuesta inmediata desde caché; la red se actualiza por detrás.
    void refreshTransfersInBackground(chainId, address)
    return Promise.resolve({ items: cache.items, source: 'cache', note: '' })
  }
  return loadTransfersFresh(chainId, address)
}

/** Refresco forzado (botón "Actualizar"): va a la red, sin cooldown ni caché. */
export function forceLoadTransfers(chainId: number, address: string): Promise<TransfersResult> {
  return loadTransfersFresh(chainId, address)
}

async function refreshTransfersInBackground(chainId: number, address: string): Promise<void> {
  const key = cacheKey(chainId, address)

  // FRENO 1 — cooldown: un refresco completado inhibe el siguiente por 30s.
  // Sin esto, el tick al terminar re-dispara el efecto de la UI, que relanza
  // este refresco, que vuelve a emitir tick… bucle infinito (crasheo).
  const last = lastRefreshAt.get(key) ?? 0
  if (Date.now() - last < COOLDOWN_MS) return

  // FRENO 2 — un solo refresco simultáneo por clave.
  if (refreshing.has(key)) return
  refreshing.add(key)
  try {
    const before = JSON.stringify(readCache(chainId, address).items)
    await loadTransfersFresh(chainId, address)
    lastRefreshAt.set(key, Date.now())
    // Solo avisa a la UI si los datos CAMBIARON: un tick con datos idénticos
    // vuelve a disparar el ciclo (tick → efecto → refresco → tick).
    const after = JSON.stringify(readCache(chainId, address).items)
    if (after !== before) transfersTick.update((n) => n + 1)
  } finally {
    refreshing.delete(key)
  }
}

async function loadTransfersFresh(chainId: number, address: string): Promise<TransfersResult> {
  const net = getEvmByChainId(chainId)
  const cache = readCache(chainId, address)
  const rpc = net?.rpcUrl ? publicRpc(net.rpcUrl) : walletRpc()

  const indexer = INDEXERS[chainId]
  if (indexer) {
    try {
      const indexed = await fromIndexer(indexer, chainId, address)
      const own = rpc ? await settlePending(rpc, cache.items) : cache.items
      const items = merge(indexed, own)
      writeCache(chainId, address, { ...cache, items })
      return { items, source: 'indexer', note: '' }
    } catch (err) {
      console.warn('[aletheia] indexador de transferencias falló, se usa escaneo:', err)
    }
  }

  if (!rpc) {
    return { items: cache.items, source: 'cache', note: 'Conecta tu billetera para leer transferencias de esta red.' }
  }

  try {
    const window = net?.rpcUrl ? FIRST_SCAN_BLOCKS : WALLET_SCAN_BLOCKS
    const scan = await fromBlockScan(rpc, chainId, address, cache.lastBlock, window)
    const own = await settlePending(rpc, cache.items)
    const items = merge(scan.items, own)
    writeCache(chainId, address, { lastBlock: scan.lastBlock, items })
    return {
      items,
      source: 'scan',
      note: 'Esta red no tiene indexador público: se muestran las transferencias desde que Aletheia empezó a vigilar esta dirección.',
    }
  } catch (err) {
    console.warn('[aletheia] escaneo de transferencias falló:', err)
    return { items: cache.items, source: 'cache', note: 'No se pudo leer la red ahora; se muestra lo guardado.' }
  }
}
