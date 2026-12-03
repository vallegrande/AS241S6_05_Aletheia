<script>
  /**
   * TransactionsSection — historial en dos vistas:
   *  · Transferencias nativas de la wallet en la red activa (enviadas/recibidas).
   *  · Certificaciones: cada registro de huella en ProofRegistry, con su tx,
   *    red, fecha y enlace al explorador (re-certificaciones incluidas).
   */
  import { onMount, untrack } from 'svelte'
  import { wallet, formatBalance } from '../../stores/wallet'
  import { loadTransfers, forceLoadTransfers, transfersTick } from '../../web3/transfers'
  import { getEvmByChainId } from '../../web3/networks'
  import { listTransactions } from '../../api/client'
  import { getTxUrl, prettyNetwork } from '../../web3/chains'
  import { pushToast } from '../../stores/toast'
  import { requestOpenWalletModal, requestOpenModule } from '../../stores/panelBus'
  import StatusMessage from '../dapp/StatusMessage.svelte'
  import SkeletonList from './SkeletonList.svelte'
  import Icon from '../Icon.svelte'
  import { fly } from 'svelte/transition'

  let items = $state([])
  let loading = $state(true)
  let error = $state('')
  let view = $state('transferencias')
  let netFilter = $state('all') // 'all' | chainId como string

  async function refresh() {
    error = ''
    try {
      items = await listTransactions()
    } catch (e) {
      error = e.message || 'No se pudo cargar el historial'
    } finally {
      loading = false
    }
  }

  onMount(refresh)

  /* ---- transferencias de la wallet (red activa) ---- */
  let transfers = $state([])
  let tLoading = $state(false)
  let tNote = $state('')
  let tReq = 0

  /** Lectura UI: pinta caché al instante + refresco de red por detrás. */
  function refreshTransfers() {
    const { connected, address, chainId } = $wallet
    if (!connected || !address || chainId == null) {
      transfers = []
      return
    }
    syncTransfersFromCache(chainId, address)
  }

  /** Botón "Actualizar": fuerza refresco de red, saltando el cooldown. */
  async function forceRefreshTransfers() {
    const { connected, address, chainId } = $wallet
    if (!connected || !address || chainId == null) return
    tLoading = transfers.length === 0
    const res = await forceLoadTransfers(chainId, address)
    transfers = res.items
    tNote = res.note
    tLoading = false
  }

  $effect(() => {
    // Recarga al conectar, cambiar de cuenta/red o tras un envío nuevo.
    // El tick SOLO relee caché: releer loadTransfers() aquí relanzaría el
    // ciclo tick → refresco de fondo → tick que crasheaba la app.
    void [$wallet.connected, $wallet.address, $wallet.chainId, $transfersTick]
    const { connected, address, chainId } = $wallet
    if (!connected || !address || chainId == null) {
      transfers = []
      return
    }
    // untrack: la lectura de `transfers` (para tLoading) y su asignación
    // dentro del .then NO deben registrar el estado como dependencia del
    // efecto — si no, efecto → asigna array nuevo → efecto → … bucle
    // infinito síncrono que congela la pestaña ("La página no responde").
    untrack(() => syncTransfersFromCache(chainId, address))
  })

  /** Pinta la caché al instante y asegura un refresco de red por detrás. */
  function syncTransfersFromCache(chainId, address) {
    const req = ++tReq
    // Con datos ya pintados no se vuelve a "cargar": el refresco de fondo
    // repinta sin quitar el contenido (carga solo la primera vez).
    tLoading = untrack(() => transfers.length === 0)
    loadTransfers(chainId, address).then((res) => {
      if (req !== tReq) return // llegó otra red/cuenta mientras tanto
      transfers = res.items
      tNote = res.note
      tLoading = false
    })
  }

  const tNet = $derived(getEvmByChainId($wallet.chainId))
  const tSymbol = $derived(tNet?.symbol ?? 'ETH')
  const DIR = { out: 'Enviada', in: 'Recibida', self: 'A ti mismo' }
  const fmtMs = (ms) => (ms ? new Date(ms).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' }) : '—')
  const shortAddr = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : '—')
  const transferUrl = (t) => getTxUrl(t.chainId, t.hash) || (tNet ? `${tNet.explorerBase}/tx/${t.hash}` : '')

  async function copyTx(hash) {
    try {
      await navigator.clipboard.writeText(hash)
      pushToast('info', 'Transacción copiada', hash.slice(0, 16) + '…')
    } catch {
      pushToast('error', 'No se pudo copiar', 'Copia manualmente desde la fila.')
    }
  }

  const fmtDate = (iso) =>
    new Date(iso).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })

  const short = (h) => (h ? `${h.slice(0, 10)}…${h.slice(-6)}` : '—')
  const netName = (chainId) => prettyNetwork('', chainId)

  /* ---- SID: filtro de historial según la red conectada ---- */

  /** Redes presentes en los registros (para las opciones del filtro). */
  const knownNets = $derived.by(() => {
    const ids = new Set()
    if (view === 'transferencias') {
      for (const t of transfers) ids.add(t.chainId)
    } else {
      for (const tx of items) if (tx.chain_id) ids.add(Number(tx.chain_id))
    }
    return [...ids].map((id) => getEvmByChainId(id)).filter(Boolean)
  })

  /** Lista filtrada: solo la red elegida, o todo si el filtro es 'all'. */
  const filteredTransfers = $derived(
    netFilter === 'all' ? transfers : transfers.filter((t) => String(t.chainId) === netFilter),
  )
  const filteredCerts = $derived(
    netFilter === 'all' ? items : items.filter((tx) => String(tx.chain_id) === netFilter),
  )

  /** La wallet conecta en otra red → el filtro salta a esa red (conectado = esa red). */
  $effect(() => {
    if ($wallet.connected && $wallet.chainId != null) netFilter = String($wallet.chainId)
  })
</script>

<section class="dapp-section" aria-label="Historial de transferencias y sellos">
  <div class="m-bar">
    <div class="m-bar-left">
      <div class="m-seg" role="group" aria-label="Tipo de historial">
        <button type="button" aria-pressed={view === 'transferencias'} onclick={() => (view = 'transferencias')}>
          <Icon name="send" size={12} /> Transferencias
          {#if $wallet.connected}<span class="n">{filteredTransfers.length}</span>{/if}
        </button>
        <button type="button" aria-pressed={view === 'certificaciones'} onclick={() => (view = 'certificaciones')}>
          <Icon name="award" size={12} /> Certificaciones <span class="n">{filteredCerts.length}</span>
        </button>
      </div>
    </div>

    <div class="m-bar-right">
      {#if view === 'transferencias' && $wallet.connected}
        <span class="tx-net">
          <span class="tx-net-dot" aria-hidden="true"></span>
          {tNet?.label ?? `chain ${$wallet.chainId}`}
        </span>
        <button type="button" class="m-btn is-sm is-ghost" onclick={forceRefreshTransfers} disabled={tLoading}>
          <Icon name="history" size={13} /> {tLoading ? 'Actualizando…' : 'Actualizar'}
        </button>
      {/if}
    </div>
  </div>

  <!-- SID: filtro de historial por red (la red conectada es la opción por defecto) -->
  {#if knownNets.length > 1 || netFilter !== 'all'}
    <div class="tx-filters" role="group" aria-label="Filtrar por red">
      <button
        type="button"
        class="tx-filter"
        class:active={netFilter === 'all'}
        aria-pressed={netFilter === 'all'}
        onclick={() => (netFilter = 'all')}
      >
        Todas las redes
      </button>
      {#each knownNets as net (net.id)}
        <button
          type="button"
          class="tx-filter"
          class:active={netFilter === String(net.chainId)}
          class:current={net.chainId === $wallet.chainId}
          aria-pressed={netFilter === String(net.chainId)}
          onclick={() => (netFilter = String(net.chainId))}
        >
          {#if net.chainId === $wallet.chainId}<span class="tx-filter-dot" aria-hidden="true"></span>{/if}
          {net.label}
        </button>
      {/each}
    </div>
  {/if}

  {#if view === 'transferencias'}
    {#if !$wallet.connected}
      <div class="m-empty">
        <span class="m-empty-ic"><Icon name="wallet" size={22} /></span>
        <h3>Conecta tu billetera</h3>
        <p>Aquí verás las transferencias que envíes y recibas en la red activa, con su estado y enlace al explorador.</p>
        <div class="m-empty-actions">
          <button type="button" class="m-btn is-primary" onclick={requestOpenWalletModal}>
            <Icon name="wallet" size={14} /> Conectar billetera
          </button>
        </div>
      </div>
    {:else if tLoading && transfers.length === 0}
      <SkeletonList count={5} tone="violet" />
    {:else if filteredTransfers.length === 0}
      <div class="m-empty">
        <span class="m-empty-ic"><Icon name="send" size={22} /></span>
        <h3>Sin movimientos en esta red</h3>
        <p>Lo que envíes desde Transferir o recibas en tu dirección aparecerá aquí automáticamente.</p>
        <div class="m-empty-actions">
          <button type="button" class="m-btn" onclick={() => requestOpenModule('enviar')}>
            <Icon name="send" size={14} /> Ir a Transferir
          </button>
        </div>
      </div>
    {:else}
      <ul class="tx-list">
        {#each filteredTransfers as t, i (t.hash)}
          <li class="tx-row m-card m-card-hover" in:fly={{ y: 10, duration: 240, delay: Math.min(i * 35, 210) }}>
            <span class="tx-ic" class:in={t.direction === 'in'} class:out={t.direction === 'out'}>
              <Icon name={t.direction === 'in' ? 'arrow' : 'send'} size={15} />
            </span>
            <div class="tx-main">
              <div class="tx-head">
                <h3 class="tx-title">{DIR[t.direction] ?? 'Transferencia'}</h3>
                {#if t.status === 'pending'}
                  <span class="m-chip is-warn">Pendiente</span>
                {:else if t.status === 'failed'}
                  <span class="m-chip is-rose">Fallida</span>
                {:else}
                  <span class="m-chip is-ok">Confirmada</span>
                {/if}
              </div>
              <div class="tx-meta">
                <span class="tx-peer">{t.direction === 'in' ? `de ${shortAddr(t.from)}` : `a ${shortAddr(t.to)}`}</span>
                <button type="button" class="m-hash" onclick={() => copyTx(t.hash)} title="Copiar la referencia de la transferencia">
                  ref {short(t.hash)}
                </button>
              </div>
            </div>
            <div class="tx-amount" class:in={t.direction === 'in'}>
              {t.direction === 'in' ? '+' : t.direction === 'out' ? '−' : ''}{formatBalance(t.valueWei)} {tSymbol}
            </div>
            <div class="tx-side">
              <time class="tx-when">{fmtMs(t.timestamp)}</time>
              {#if transferUrl(t)}
                <a class="m-icon-btn" href={transferUrl(t)} target="_blank" rel="noopener noreferrer" aria-label="Abrir en el explorador" title="Abrir en el explorador">
                  <Icon name="external" size={14} />
                </a>
              {/if}
            </div>
          </li>
        {/each}
      </ul>
      {#if tNote}
        <p class="tx-note">{tNote}</p>
      {/if}
    {/if}
  {:else}
    {#if loading}
      <SkeletonList count={5} tone="cyan" />
    {:else if error}
      <StatusMessage tone="error" message={error} />
    {:else if filteredCerts.length === 0}
      <div class="m-empty">
        <span class="m-empty-ic"><Icon name="award" size={22} /></span>
        <h3>Aún no hay certificaciones</h3>
        <p>Cuando selles una evidencia, su registro público aparecerá aquí con su fecha y su referencia.</p>
        <div class="m-empty-actions">
          <button type="button" class="m-btn is-primary" onclick={() => requestOpenModule('certificados')}>
            <Icon name="award" size={14} /> Ir a Certificados
          </button>
        </div>
      </div>
    {:else}
      <ul class="tx-list">
        {#each filteredCerts as tx, i (tx.id)}
          <li class="tx-row m-card m-card-hover" in:fly={{ y: 10, duration: 240, delay: Math.min(i * 35, 210) }}>
            <span class="tx-ic award"><Icon name="award" size={15} /></span>
            <div class="tx-main">
              <div class="tx-head">
                <h3 class="tx-title">{tx.titulo}</h3>
                <span class="m-chip is-cyan">{netName(tx.chain_id)}</span>
                {#if tx.cert_status !== 'onchain'}
                  <span class="m-chip is-warn">Sellada de nuevo</span>
                {/if}
              </div>
              <div class="tx-meta">
                <button type="button" class="m-hash" onclick={() => copyTx(tx.tx_hash)} title="Copiar la referencia del registro">
                  ref {short(tx.tx_hash)}
                </button>
                {#if tx.hash}
                  <span class="tx-peer" title="Huella registrada">huella {short(tx.hash)}</span>
                {/if}
              </div>
            </div>
            <div class="tx-side">
              <time class="tx-when">{fmtDate(tx.created_at)}</time>
              {#if getTxUrl(tx.chain_id, tx.tx_hash)}
                <a class="m-icon-btn" href={getTxUrl(tx.chain_id, tx.tx_hash)} target="_blank" rel="noopener noreferrer" aria-label="Abrir en el explorador" title="Abrir en el explorador">
                  <Icon name="external" size={14} />
                </a>
              {/if}
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</section>

<style>
  .tx-net {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-family: var(--font-mono);
    font-size: 0.68rem;
    color: var(--m-text-3);
  }

  .tx-net-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--m-mint);
  }

  /* ---- SID: chips de filtro por red ---- */
  .tx-filters {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .tx-filter {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 26px;
    padding: 0 11px;
    border: 1px solid var(--m-line-2);
    border-radius: 999px;
    background: transparent;
    color: var(--m-text-3);
    font-family: var(--font-body, 'Geist Sans', system-ui, sans-serif);
    font-size: 0.68rem;
    font-weight: 500;
    cursor: pointer;
    transition:
      border-color 0.15s ease,
      color 0.15s ease,
      background 0.15s ease;
  }

  .tx-filter:hover {
    border-color: rgba(124, 58, 237, 0.5);
    color: var(--m-text);
  }

  .tx-filter.active {
    border-color: rgba(124, 58, 237, 0.65);
    background: rgba(124, 58, 237, 0.08);
    color: var(--m-violet-2, #7c3aed);
  }

  .tx-filter.current {
    border-color: rgba(124, 58, 237, 0.45);
    box-shadow: 0 0 0 2px rgba(124, 58, 237, 0.1);
  }

  .tx-filter-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--m-mint, #0f9d6c);
  }

  .tx-filter:focus-visible {
    outline: 2px solid var(--m-violet-2, #7c3aed);
    outline-offset: 1px;
  }

  .tx-list {
    /* la lista llena la altura restante de la sección */
    flex: 1;
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .tx-row {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 18px;
  }

  .tx-ic {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    flex: none;
    border: 0;
    border-radius: 12px;
    background: var(--m-violet-soft, #f3edff);
    color: var(--m-violet-2);
  }

  .tx-ic.in {
    background: var(--m-mint-soft, #e8f8f1);
    color: var(--m-mint);
  }

  .tx-ic.in :global(svg) {
    transform: rotate(180deg);
  }

  .tx-ic.award {
    background: var(--m-cyan-soft, #e6f6fa);
    color: var(--m-cyan);
  }

  .tx-main {
    min-width: 0;
    flex: 1;
  }

  .tx-head {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .tx-title {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-display);
    font-size: 0.9rem;
    font-weight: 600;
    letter-spacing: -0.008em;
    color: var(--m-text);
  }

  .tx-meta {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 4px;
    flex-wrap: wrap;
  }

  .tx-peer {
    font-family: var(--font-mono);
    font-size: 0.66rem;
    color: var(--m-text-3);
  }

  .tx-amount {
    flex: none;
    font-family: var(--font-mono);
    font-size: 0.9rem;
    font-weight: 500;
    letter-spacing: -0.02em;
    color: var(--m-text-2);
    font-variant-numeric: tabular-nums;
  }

  .tx-amount.in {
    color: var(--m-mint);
  }

  .tx-side {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: none;
  }

  .tx-when {
    font-family: var(--font-mono);
    font-size: 0.64rem;
    color: var(--m-text-3);
    text-align: right;
    min-width: 118px;
  }

  .tx-note {
    margin: 12px 2px 0;
    font-size: 0.72rem;
    color: var(--m-text-3);
  }

  @media (max-width: 760px) {
    .tx-row {
      flex-wrap: wrap;
    }

    .tx-title {
      white-space: normal;
    }

    .tx-amount {
      margin-left: 50px;
    }

    .tx-side {
      margin-left: auto;
    }

    .tx-when {
      min-width: 0;
    }
  }
</style>
