import { BrowserProvider } from 'ethers'
import { getActiveEipProvider } from '../stores/wallet'
import { getNetwork } from './networks'

export type TxSummary = {
  hash: string
  from: string
  to: string | null
  value: string
  blockNumber: number
  timestamp?: number
}

/**
 * Historial de transacciones de una dirección, sin localStorage.
 * Escanea los últimos N bloques buscando tx donde from/to coincide con la dirección.
 * Requiere wallet conectada para redes sin RPC público.
 */
export async function fetchTxHistory(address: string, networkId: string, maxBlocks = 60): Promise<TxSummary[]> {
  const net = getNetwork(networkId)
  if (!net || net.kind !== 'evm') throw new Error('Red EVM requerida')
  
  const injected = getActiveEipProvider()
  if (!injected) throw new Error('Wallet no conectada')
  
  const provider = new BrowserProvider(injected)
  const latestBlock = await provider.getBlockNumber()
  const start = Math.max(0, latestBlock - maxBlocks)
  
  const results: TxSummary[] = []
  // Escaneo bloque por bloque (limitado para demo)
  for (let bn = latestBlock; bn > start; bn--) {
    const block = await provider.getBlock(bn, true)
    if (!block || !block.transactions) continue
    for (const txHash of block.transactions) {
      try {
        const tx = await provider.getTransaction(txHash)
        if (!tx) continue
        const from = tx.from?.toLowerCase()
        const to = tx.to?.toLowerCase()
        if (from === address.toLowerCase() || to === address.toLowerCase()) {
          results.push({
            hash: tx.hash,
            from,
            to,
            value: tx.value.toString(),
            blockNumber: bn,
            timestamp: block.timestamp ? Number(block.timestamp) * 1000 : undefined,
          })
        }
      } catch {}
    }
    // Pequeña pausa para no saturar RPC
    if (bn % 10 === 0) await new Promise(r => setTimeout(r, 20))
  }
  return results.sort((a,b) => b.blockNumber - a.blockNumber)
}
