<script>
  /**
   * CertificatesSection — el proceso de certificación, evidencia por evidencia.
   *
   *  1) Generar huella SHA-256 (WebCrypto) y guardarla (cert_status: hashed).
   *  2) Registrar la huella en el contrato ProofRegistry (Polygon Amoy).
   *
   * La wallet SOLO se pide en el paso 2. El paso 1 es 100% local + API.
   * Cada tarjeta muestra el avance del proceso y la próxima acción exacta.
   */
  import { onMount } from 'svelte'
  import { listEvidences, updateEvidence, fetchEvidenceFile } from '../../api/client'
  import { evidenceFingerprint } from '../../crypto/hash'
  import {
    PROOF_REGISTRY_ADDRESS,
    PROOF_CHAIN_ID,
    registerHashOnChain,
  } from '../../web3/proof-registry'
  import { getTxUrl } from '../../web3/chains'
  import { wallet, connectWallet } from '../../stores/wallet'
  import { pushToast } from '../../stores/toast'
  import { requestOpenModule } from '../../stores/panelBus'
  import StatusMessage from '../dapp/StatusMessage.svelte'
  import SkeletonCard from './SkeletonCard.svelte'
  import PanelModal from '../PanelModal.svelte'
  import EvidenceQr from './EvidenceQr.svelte'
  import Icon from '../Icon.svelte'
  import { fly } from 'svelte/transition'

  let items = $state([])
  let loading = $state(true)
  let error = $state('')
  let busyId = $state(null)
  let busyKind = $state('') // 'hash' | 'onchain'
  let qrEv = $state(null) // evidencia cuyo QR se muestra en el modal
  let filter = $state('todas')

  const contractReady = Boolean(PROOF_REGISTRY_ADDRESS)

  const TIPO_LABEL = {
    proyecto: 'Proyecto',
    certificacion: 'Certificación',
    logro: 'Logro',
    portafolio: 'Portafolio',
  }

  const counts = $derived({
    todas: items.length,
    pendientes: items.filter((e) => e.cert_status === 'pending').length,
    hashed: items.filter((e) => e.cert_status === 'hashed').length,
    onchain: items.filter((e) => e.cert_status === 'onchain').length,
  })

  const filtered = $derived.by(() => {
    if (filter === 'pendientes') return items.filter((e) => e.cert_status === 'pending')
    if (filter === 'hashed') return items.filter((e) => e.cert_status === 'hashed')
    if (filter === 'onchain') return items.filter((e) => e.cert_status === 'onchain')
    return items
  })

  async function refresh() {
    error = ''
    try {
      items = await listEvidences()
    } catch (e) {
      error = e.message || 'No se pudieron cargar las evidencias'
    } finally {
      loading = false
    }
  }

  onMount(refresh)

  async function makeHash(ev) {
    busyId = ev.id
    busyKind = 'hash'
    try {
      const file = ev.has_file ? await fetchFile(ev.id) : null
      const hash = await evidenceFingerprint({
        tipo: ev.tipo,
        titulo: ev.titulo,
        descripcion: ev.descripcion,
        enlace: ev.enlace,
        fecha: ev.fecha,
        file,
      })
      await updateEvidence(ev.id, { hash, cert_status: 'hashed' })
      pushToast('success', 'Huella generada', `${ev.titulo}`)
      await refresh()
    } catch (err) {
      pushToast('error', 'No se pudo generar la huella', err.message)
    } finally {
      busyId = null
      busyKind = ''
    }
  }

  async function fetchFile(id) {
    // el endpoint exige token: se pide como Blob, no como URL directa
    try {
      return await fetchEvidenceFile(id)
    } catch {
      return null
    }
  }

  async function certifyOnChain(ev) {
    if (!ev.hash) return
    if (!$wallet.connected) {
      try {
        await connectWallet()
      } catch {
        pushToast('warning', 'Billetera requerida', 'Conecta tu billetera para sellar la huella.')
        return
      }
    }
    busyId = ev.id
    busyKind = 'onchain'
    try {
      const txHash = await registerHashOnChain(ev.hash)
      await updateEvidence(ev.id, {
        cert_status: 'onchain',
        tx_hash: txHash,
        chain_id: PROOF_CHAIN_ID,
      })
      pushToast('success', 'Huella sellada', 'Ya puede verificarse públicamente.')
      await refresh()
    } catch (err) {
      pushToast('error', 'No se pudo sellar la huella', err.message)
    } finally {
      busyId = null
      busyKind = ''
    }
  }

  async function copyHash(hash) {
    try {
      await navigator.clipboard.writeText(hash)
      pushToast('info', 'Huella copiada', hash.slice(0, 16) + '…')
    } catch {
      pushToast('error', 'No se pudo copiar', 'Copia manualmente desde la tarjeta.')
    }
  }

  const short = (h) => (h ? `${h.slice(0, 10)}…${h.slice(-6)}` : '—')
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('es', { day: '2-digit', month: 'short' }) : '—')
  const stateOf = (ev) =>
    ev.cert_status === 'onchain'
      ? { chip: 'is-ok', label: 'Sellada' }
      : ev.hash
        ? { chip: 'is-warn', label: 'Huella lista' }
        : { chip: '', label: 'Pendiente' }
</script>

<section class="dapp-section" aria-label="Certificados">
  {#if !contractReady}
    <div class="ct-note" role="status">
      <span class="ct-note-ic"><Icon name="warning" size={15} /></span>
      <p>
        El sellado público todavía no está habilitado en esta versión. Puedes generar la huella de tus
        evidencias ahora; el sello público se activará próximamente.
      </p>
    </div>
  {/if}

  {#if loading}
    <div class="ct-list" role="status" aria-busy="true">
      <div class="skel-sr">Cargando evidencias…</div>
      {#each [0, 1, 2, 3] as i (i)}
        <SkeletonCard seed={i} />
      {/each}
    </div>
  {:else if error}
    <StatusMessage tone="error" message={error} />
  {:else if items.length === 0}
    <div class="m-empty">
      <span class="m-empty-ic"><Icon name="award" size={22} /></span>
      <h3>Nada que certificar todavía</h3>
      <p>Crea una evidencia y vuelve aquí para generarle una huella y sellarla de forma pública.</p>
      <div class="m-empty-actions">
        <button type="button" class="m-btn is-primary" onclick={() => requestOpenModule('evidencias')}>
          <Icon name="book" size={14} /> Ir a Evidencias
        </button>
      </div>
    </div>
  {:else}
    <div class="m-bar">
      <div class="m-bar-left">
        <p class="m-count">
          <b>{counts.onchain}</b>
          <span class="m-count-unit">de {counts.todas} certificadas</span>
        </p>
        <p class="ct-legend">
          <span class="ct-legend-step"><b>1</b> Huella del contenido</span>
          <Icon name="arrow" size={11} />
          <span class="ct-legend-step"><b>2</b> Sello público</span>
        </p>
      </div>
      <div class="m-bar-right">
        <div class="m-seg" role="group" aria-label="Filtrar certificados">
          <button type="button" aria-pressed={filter === 'todas'} onclick={() => (filter = 'todas')}>
            Todas <span class="n">{counts.todas}</span>
          </button>
          <button type="button" aria-pressed={filter === 'pendientes'} onclick={() => (filter = 'pendientes')}>
            Pendientes <span class="n">{counts.pendientes}</span>
          </button>
          <button type="button" aria-pressed={filter === 'hashed'} onclick={() => (filter = 'hashed')}>
            Con huella <span class="n">{counts.hashed}</span>
          </button>
          <button type="button" aria-pressed={filter === 'onchain'} onclick={() => (filter = 'onchain')}>
            Selladas <span class="n">{counts.onchain}</span>
          </button>
        </div>
      </div>
    </div>

    {#if filtered.length === 0}
      <div class="m-empty">
        <span class="m-empty-ic"><Icon name="check" size={22} /></span>
        <h3>Nada en este estado</h3>
        <p>No hay evidencias que coincidan con el filtro seleccionado.</p>
        <div class="m-empty-actions">
          <button type="button" class="m-btn" onclick={() => (filter = 'todas')}>Ver todas</button>
        </div>
      </div>
    {:else}
      <div class="ct-list">
        {#each filtered as ev, i (ev.id)}
          {@const state = stateOf(ev)}
          {@const onchain = ev.cert_status === 'onchain'}
          <article
            class="ct-card m-card"
            class:is-onchain={onchain}
            in:fly={{ y: 12, duration: 260, delay: Math.min(i * 35, 210) }}
          >
            <div class="ct-top">
              <div class="ct-id">
                <span class="ct-ic" class:done={onchain}>
                  <Icon name={onchain ? 'shield' : 'award'} size={16} />
                </span>
                <div class="ct-id-text">
                  <h3 class="ct-title">{ev.titulo}</h3>
                  <p class="ct-sub">
                    {TIPO_LABEL[ev.tipo] ?? ev.tipo}
                    <span aria-hidden="true">·</span>
                    {onchain ? 'registrada' : 'creada'} {fmtDate(ev.created_at)}
                  </p>
                </div>
              </div>
              <span class="m-chip {state.chip}">{state.label}</span>
            </div>

            <div class="ct-flow">
              <div class="ct-phase is-done" class:is-pending={!ev.hash}>
                <span class="ct-phase-ic"><Icon name="fingerprint" size={13} /></span>
                <span class="ct-phase-text">
                  <span class="ct-phase-title">Huella</span>
                  <span class="ct-phase-hint">{ev.hash ? 'Calculada desde la evidencia' : 'Identifica el contenido'}</span>
                </span>
                <span class="ct-phase-tag">{ev.hash ? 'Lista' : 'Paso 1'}</span>
              </div>
              <div class="ct-phase" class:is-done={onchain} class:is-next={ev.hash && !onchain}>
                <span class="ct-phase-ic"><Icon name="shield" size={13} /></span>
                <span class="ct-phase-text">
                  <span class="ct-phase-title">Registro público</span>
                  <span class="ct-phase-hint">{onchain ? 'Verificable públicamente' : 'Firma con tu billetera'}</span>
                </span>
                <span class="ct-phase-tag">{onchain ? 'Sellada' : ev.hash ? 'Paso 2' : 'En espera'}</span>
              </div>
            </div>

            <footer class="ct-bottom">
              <div class="ct-proof">
                {#if ev.hash}
                  <button type="button" class="m-hash" onclick={() => copyHash(ev.hash)} title="Copiar la huella completa">
                    <Icon name="fingerprint" size={12} /> {short(ev.hash)}
                  </button>
                {:else}
                  <span class="ct-no-hash"><Icon name="clock" size={12} /> Sin huella todavía</span>
                {/if}
                {#if ev.tx_hash && ev.chain_id}
                  <a class="ct-tx" href={getTxUrl(ev.chain_id, ev.tx_hash)} target="_blank" rel="noopener noreferrer">
                    Ver en el explorador <Icon name="external" size={11} />
                  </a>
                {/if}
              </div>

              <div class="ct-actions">
                {#if !ev.hash}
                  <button type="button" class="m-btn is-sm is-primary" onclick={() => makeHash(ev)} disabled={busyId === ev.id}>
                    {#if busyId === ev.id && busyKind === 'hash'}
                      <span class="mini-spinner" aria-hidden="true"></span> Generando…
                    {:else}
                      <Icon name="fingerprint" size={13} /> Generar huella
                    {/if}
                  </button>
                {:else}
                  {#if !onchain}
                    <button type="button" class="m-btn is-sm is-ghost" onclick={() => makeHash(ev)} disabled={busyId === ev.id} title="Recalcular la huella desde el contenido actual">
                      Regenerar
                    </button>
                  {/if}
                  <button type="button" class="m-btn is-sm" class:is-ghost={!onchain} onclick={() => (qrEv = ev)} title="QR de verificación pública">
                    <Icon name="qr" size={13} /> QR
                  </button>
                  {#if !onchain}
                    <button
                      type="button"
                      class="m-btn is-sm is-primary"
                      onclick={() => certifyOnChain(ev)}
                      disabled={!contractReady || busyId === ev.id}
                      title={!contractReady ? 'El sellado público se habilitará próximamente' : 'Sellar de forma pública'}
                    >
                      {#if busyId === ev.id && busyKind === 'onchain'}
                        <span class="mini-spinner" aria-hidden="true"></span> Firmando…
                      {:else if $wallet.connecting || $wallet.awaitingUnlock || $wallet.switchingToEvm}
                        <span class="mini-spinner" aria-hidden="true"></span> Abriendo billetera…
                      {:else}
                        <Icon name="zap" size={13} /> Sellar huella
                      {/if}
                    </button>
                  {/if}
                {/if}
              </div>
            </footer>
          </article>
        {/each}
      </div>
    {/if}
  {/if}

  {#if qrEv}
    <PanelModal title="QR de verificación" width={440} onClose={() => (qrEv = null)}>
      <EvidenceQr evidence={qrEv} />
    </PanelModal>
  {/if}
</section>

<style>
  .ct-note {
    display: flex;
    align-items: flex-start;
    gap: 11px;
    margin-bottom: 18px;
    padding: 13px 16px;
    border: 1px solid rgba(180, 83, 9, 0.16);
    border-radius: 14px;
    background: var(--m-amber-soft, #fdf4e5);
  }

  .ct-note-ic {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    flex: none;
    border-radius: 9px;
    background: rgba(180, 83, 9, 0.1);
    color: var(--m-amber);
  }

  .ct-note p {
    margin: 2px 0 0;
    font-size: 0.76rem;
    line-height: 1.55;
    color: var(--amber-deep, #b45309);
  }

  .ct-legend {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin: 0;
    font-size: 0.7rem;
    color: var(--m-text-3);
  }

  .ct-legend :global(svg) {
    color: var(--m-text-3);
    opacity: 0.7;
  }

  .ct-legend-step {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .ct-legend-step b {
    display: grid;
    place-items: center;
    width: 16px;
    height: 16px;
    border-radius: 999px;
    background: var(--m-violet-soft);
    font-family: var(--font-mono);
    font-size: 0.6rem;
    font-weight: 600;
    color: var(--m-violet-2);
  }

  .ct-list {
    /* la lista llena la altura restante de la sección */
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .ct-card {
    overflow: hidden;
    padding: 18px 20px 16px;
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease,
      transform 0.2s ease;
  }

  .ct-card:hover {
    border-color: rgba(124, 58, 237, 0.22);
    box-shadow: var(--m-shadow-lg);
    transform: translateY(-1px);
  }

  .ct-card.is-onchain {
    background:
      radial-gradient(120% 160% at 100% 0%, rgba(15, 157, 108, 0.05) 0%, rgba(255, 255, 255, 0) 55%),
      #fff;
  }

  .ct-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
  }

  .ct-id {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
  }

  .ct-ic {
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

  .ct-ic.done {
    background: var(--m-mint-soft, #e8f8f1);
    color: var(--m-mint);
  }

  .ct-id-text {
    min-width: 0;
  }

  .ct-title {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-display);
    font-size: 0.94rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--m-text);
  }

  .ct-sub {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 2px 0 0;
    font-size: 0.7rem;
    color: var(--m-text-3);
  }

  /* dos fases explícitas: huella (paso 1) y registro público (paso 2) */
  .ct-flow {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 14px 0 13px;
  }

  .ct-phase {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    padding: 9px 11px;
    border: 1px solid var(--m-line);
    border-radius: 12px;
    background: #fbfaff;
  }

  .ct-phase.is-done {
    border-color: rgba(15, 157, 108, 0.2);
    background: rgba(15, 157, 108, 0.05);
  }

  .ct-phase.is-next {
    border-color: rgba(124, 58, 237, 0.22);
    background: rgba(124, 58, 237, 0.045);
  }

  .ct-phase-ic {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    flex: none;
    border: 1px solid var(--m-line);
    border-radius: 8px;
    background: #fff;
    color: var(--m-text-3);
  }

  .ct-phase.is-done .ct-phase-ic {
    border-color: rgba(15, 157, 108, 0.2);
    background: #fff;
    color: var(--m-mint);
  }

  .ct-phase.is-next .ct-phase-ic {
    border-color: rgba(124, 58, 237, 0.22);
    color: var(--m-violet-2);
  }

  .ct-phase-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .ct-phase-title {
    font-size: 0.73rem;
    font-weight: 600;
    color: var(--m-text);
  }

  .ct-phase-hint {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.66rem;
    color: var(--m-text-3);
  }

  .ct-phase-tag {
    margin-left: auto;
    flex: none;
    padding: 2px 8px;
    border-radius: 999px;
    background: #f1eef7;
    font-size: 0.6rem;
    font-weight: 600;
    color: var(--m-text-3);
  }

  .ct-phase.is-done .ct-phase-tag {
    background: rgba(15, 157, 108, 0.12);
    color: var(--m-mint);
  }

  .ct-phase.is-next .ct-phase-tag {
    background: rgba(124, 58, 237, 0.12);
    color: var(--m-violet-2);
  }

  /* fase 1 aún sin huella: se resalta como el paso que toca */
  .ct-phase.is-pending {
    border-color: rgba(124, 58, 237, 0.22);
    background: rgba(124, 58, 237, 0.045);
  }

  .ct-phase.is-pending .ct-phase-ic {
    border-color: rgba(124, 58, 237, 0.22);
    color: var(--m-violet-2);
  }

  .ct-phase.is-pending .ct-phase-tag {
    background: rgba(124, 58, 237, 0.12);
    color: var(--m-violet-2);
  }

  .ct-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  .ct-proof {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
    min-width: 0;
  }

  .ct-no-hash {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-family: var(--font-mono);
    font-size: 0.67rem;
    color: var(--m-text-3);
  }

  .ct-tx {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.68rem;
    color: var(--m-mint);
    text-decoration: none;
  }

  .ct-tx:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .ct-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    margin-left: auto;
  }

  @media (max-width: 640px) {
    .ct-top {
      flex-direction: column;
      gap: 8px;
    }

    .ct-title {
      white-space: normal;
    }

    .ct-flow {
      grid-template-columns: 1fr;
    }

    .ct-bottom {
      align-items: stretch;
    }

    .ct-actions {
      margin-left: 0;
    }

    .ct-actions .m-btn {
      flex: 1;
    }
  }
</style>
