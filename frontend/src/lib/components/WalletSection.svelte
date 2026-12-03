<script>
  /**
   * WalletSection — conexión de Pali Wallet y estado de la cuenta.
   *
   * Vive dentro del modal "Detalle de wallet" del panel (PanelModal):
   * sin cabecera de sección propia (el modal ya titula) y con ritmo
   * compacto. Estados: desconectada → conectando → conectada.
   * Datos 100% reales del provider: address, balance, network, chainId.
   */
  import { wallet, connectWallet, disconnectWallet, cancelWalletWait, initWallet, rescanWalletSurfaces, networkKind, formatBalance, refreshWallet } from '../stores/wallet'
  import { prettyNetwork, getAddressUrl } from '../web3/chains'
  import Icon from './Icon.svelte'
  import StatusMessage from './dapp/StatusMessage.svelte'

  let error = $state('')
  let copied = $state(false)
  let refreshing = $state(false)
  let checking = $state(false)

  const connected = $derived($wallet.connected)
  const installed = $derived($wallet.installed)
  const connecting = $derived($wallet.connecting)
  const awaitingUnlock = $derived($wallet.awaitingUnlock)
  const switchingToEvm = $derived($wallet.switchingToEvm)
  const waitingOnUser = $derived(awaitingUnlock || switchingToEvm || connecting)
  const isTestnet = $derived(networkKind($wallet.chainId) === 'Testnet')
  const explorerUrl = $derived(getAddressUrl($wallet.chainId, $wallet.address))

  async function handleConnect() {
    error = ''
    try {
      await connectWallet()
    } catch (err) {
      mapError(err)
      setTimeout(() => (error = ''), 6000)
    }
  }

  function mapError(err) {
    // Los mensajes de diagnóstico ya vienen redactados desde wallet.ts.
    if (
      err?.code === 'NO_WALLET' ||
      err?.code === 'WALLET_LOCKED' ||
      err?.code === 'WALLET_NO_ACCOUNT' ||
      err?.code === 'WALLET_TIMEOUT' ||
      err?.code === 'RELOAD_REQUIRED'
    ) {
      error = err.message
    } else if (err?.code === 'USER_CANCELLED') {
      // El usuario pulsó "Cancelar": no es un error que merezca un aviso.
      error = ''
    } else if (err?.code === 'USER_REJECTED') error = 'Conexión rechazada desde la billetera.'
    else error = 'No se pudo conectar la billetera.'
    console.error('[aletheia] wallet connect:', err)
  }

  async function copyAddress() {
    if (!$wallet.address) return
    try {
      await navigator.clipboard.writeText($wallet.address)
      copied = true
      setTimeout(() => (copied = false), 1600)
    } catch (err) {
      console.warn('[aletheia] clipboard:', err)
    }
  }

  async function refresh() {
    refreshing = true
    await refreshWallet()
    setTimeout(() => (refreshing = false), 500)
  }

  /** Reintenta el descubrimiento sin recargar la página. */
  async function handleRecheck() {
    error = ''
    checking = true
    try {
      // Primero una mirada instantánea a lo ya inyectado/anunciado; si no
      // aparece, se espera el anuncio EIP-6963 (service worker frío).
      let found = await rescanWalletSurfaces()
      if (!found) found = await initWallet()
      if (!found) {
        error =
          'Seguimos sin detectarla. Si acabas de instalarla, recarga esta pestaña: el navegador solo activa las extensiones nuevas en páginas que ya estaban abiertas.'
        setTimeout(() => (error = ''), 10000)
      }
    } catch (err) {
      mapError(err)
    } finally {
      checking = false
    }
  }

  /** Cancela la espera de desbloqueo (el store lanza USER_REJECTED silencioso). */
  function handleCancel() {
    cancelWalletWait()
  }
</script>

<section id="wallet" class="w-section" aria-label="Conexión de la billetera">
  {#if !connected}
    <!-- ---- estado: sin conectar — RANURA vacía esperando la wallet ---- -->
    <div class="w-slot" class:connecting>
      <span class="w-slot-orb" class:pulse={waitingOnUser} aria-hidden="true">
        <Icon name={switchingToEvm ? 'arrow' : awaitingUnlock || connecting ? 'lock' : 'zap'} size={22} />
      </span>
      <h3 class="w-slot-name">Tu billetera</h3>
      <p class="w-slot-status">
        {#if awaitingUnlock}
          Tu billetera está bloqueada. Ingresa tu contraseña en la extensión — conectaremos automáticamente en cuanto la desbloquees.
        {:else if switchingToEvm}
          Revisa la ventana de tu billetera: confirma el cambio de cuenta para continuar.
        {:else if connecting}
          Esperando aprobación… revisa la ventana de tu extensión.
        {:else if installed}
          Desconectada. Autoriza la conexión para leer tu cuenta y la red activa.
        {:else}
          No se detectó una billetera en este navegador. Si acabas de instalarla, recarga esta pestaña: el navegador solo activa las extensiones nuevas en páginas que ya estaban abiertas. Si ya la tenías, abre la extensión y pulsa «Volver a comprobar».
        {/if}
      </p>
      {#if waitingOnUser}
        <!-- flujo automático en curso: indicador + cancelación -->
        <div class="w-wait-row">
          <span class="w-wait-hint" aria-hidden="true">
            <span class="w-wait-dot"></span>
            {switchingToEvm ? 'Esperando confirmación' : awaitingUnlock ? 'Esperando desbloqueo' : 'Esperando aprobación'}
          </span>
          <!-- Cancelar también durante la aprobación: sin esto, una extensión
               bloqueada o un popup perdido dejaban el botón esperando sin salida. -->
          <button type="button" class="w-wait-cancel" onclick={handleCancel}>Cancelar</button>
        </div>
      {:else if installed}
        <button type="button" class="w-connect" onclick={handleConnect} disabled={connecting || awaitingUnlock || switchingToEvm}>
          {#if switchingToEvm}
            <span class="mini-spinner" aria-hidden="true"></span> Cambiando de red…
          {:else if awaitingUnlock}
            <span class="mini-spinner" aria-hidden="true"></span> Esperando desbloqueo…
          {:else if connecting}
            <span class="mini-spinner" aria-hidden="true"></span> Abriendo billetera…
          {:else}
            <Icon name="lock" size={15} />
            Conectar billetera
          {/if}
        </button>
      {:else}
        <div class="w-actions">
          <button type="button" class="w-connect" onclick={handleRecheck} disabled={checking}>
            {#if checking}
              <span class="mini-spinner" aria-hidden="true"></span> Buscando billetera…
            {:else}
              <Icon name="refresh" size={15} />
              Volver a comprobar
            {/if}
          </button>
          <a class="w-connect ghost" href="https://www.paliwallet.com/" target="_blank" rel="noopener noreferrer">
            Instalar Pali Wallet
            <Icon name="external" size={14} />
          </a>
        </div>
      {/if}
    </div>

    {#if error}
      <StatusMessage tone="error" message={error} />
    {/if}
  {:else}
    <!-- ---- estado: conectada — jerarquía: estado → dirección → datos → acciones ---- -->
    <article class="w-card" aria-label="Billetera conectada">
      <!-- estado de conexión -->
      <div class="w-head">
        <span class="w-dot" aria-hidden="true"></span>
        <strong class="w-title">Conectada</strong>
        {#if isTestnet === true}
          <span class="w-chip">Red de prueba</span>
        {:else if $wallet.chainId != null}
          <span class="w-chip main">Red principal</span>
        {/if}
      </div>

      <!-- dirección: bloque propio, acciones como BOTONES con etiqueta -->
      <div class="w-addr-box">
        <span class="w-addr-label mono">DIRECCIÓN</span>
        <p class="w-hash">{$wallet.address}</p>
        <div class="w-addr-acts">
          <button type="button" class="w-btn" onclick={copyAddress}>
            <Icon name={copied ? 'check' : 'copy'} size={13} />
            {copied ? 'Copiada' : 'Copiar'}
          </button>
          {#if explorerUrl}
            <button type="button" class="w-btn" onclick={() => window.open(explorerUrl, '_blank', 'noopener')}>
              <Icon name="external" size={13} />
              Explorador
            </button>
          {/if}
        </div>
      </div>

      <!-- datos de la cuenta: tres celdas equilibradas -->
      <dl class="w-stats">
        <div class="ws">
          <dt>Saldo</dt>
          <dd class="w-balance">
            <span class="w-fig">{formatBalance($wallet.balanceWei)}<span class="unit"> ETH</span></span>
            <button type="button" class="w-btn w-btn-sm" onclick={refresh} disabled={refreshing}>
              <Icon name="zap" size={12} />
              {refreshing ? '…' : 'Actualizar'}
            </button>
          </dd>
        </div>
        <div class="ws">
          <dt>Red</dt>
          <dd>{prettyNetwork($wallet.networkName, $wallet.chainId)}</dd>
        </div>
        <div class="ws">
          <dt>Identificador</dt>
          <dd class="mono">{$wallet.chainId ?? '—'}</dd>
        </div>
      </dl>

      <!-- desconectar: acción destructiva separada abajo -->
      <button type="button" class="w-disconnect" onclick={disconnectWallet}>
        Desconectar billetera
      </button>
    </article>
  {/if}
</section>

<style>
  .w-section {
    display: flex;
    flex-direction: column;
    gap: var(--s-2, 8px);
  }

  /* ---- ranura vacía (desconectada / conectando): composición centrada,
       borde punteado — la wallet "entrará" aquí al conectarse ---- */
  .w-slot {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 18px 16px 16px;
    text-align: center;
  }

  .w-slot-orb {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 50%;
    color: var(--vio-600, #7c3aed);
    background: none;
  }

  /* radar suave mientras espera la firma */
  .w-slot-orb.pulse {
    animation: w-radar 2s ease-out infinite;
  }

  @keyframes w-radar {
    0% {
      box-shadow: 0 0 0 0 rgba(124, 58, 237, 0.18);
    }
    70% {
      box-shadow: 0 0 0 12px rgba(124, 58, 237, 0);
    }
    100% {
      box-shadow: 0 0 0 0 rgba(124, 58, 237, 0);
    }
  }

  .w-slot-name {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 650;
    letter-spacing: -0.01em;
    color: var(--ink, #17131f);
  }

  .w-slot-status {
    margin: 0;
    font-size: 0.8rem;
    line-height: 1.5;
    color: var(--ink-2, #4a4358);
    max-width: 46ch;
  }

  /* CTA centrado y contenido dentro de la ranura */
  .w-slot .w-connect {
    width: min(280px, 100%);
    margin-top: 2px;
  }

  .w-slot .w-connect:disabled {
    opacity: 0.65;
    cursor: wait;
  }

  /* ---- billetera no detectada: reintentar sin recargar + instalar ---- */
  .w-actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: min(280px, 100%);
    margin-top: 2px;
  }

  .w-actions .w-connect {
    width: 100%;
  }

  .w-actions .w-connect:disabled {
    opacity: 0.65;
    cursor: wait;
  }

  .w-connect.ghost {
    background: transparent;
    color: var(--vio-600, #7c3aed);
    border: 1px solid rgba(124, 58, 237, 0.28);
  }

  .w-connect.ghost:hover {
    background: rgba(124, 58, 237, 0.07);
    border-color: rgba(124, 58, 237, 0.45);
  }

  /* ---- indicador de espera automática (unlock / cambio EVM) ---- */
  .w-wait-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 2px;
  }

  .w-wait-hint {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 6px 14px;
    border: 1px solid rgba(15, 157, 108, 0.35);
    border-radius: 999px;
    background: rgba(15, 157, 108, 0.07);
    color: var(--ok, #0f9d6c);
    font-size: 0.74rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .w-wait-cancel {
    display: inline-flex;
    align-items: center;
    height: 29px;
    padding: 0 12px;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--ink-3, #857d96);
    font-family: var(--font-body, 'Geist Sans', system-ui, sans-serif);
    font-size: 0.74rem;
    font-weight: 500;
    cursor: pointer;
    transition: color 0.15s ease, background 0.15s ease;
  }

  .w-wait-cancel:hover {
    color: var(--ink, #17131f);
    background: rgba(23, 19, 31, 0.05);
  }

  .w-wait-cancel:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 1px;
  }

  .w-wait-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ok, #0f9d6c);
    animation: w-wait-pulse 1.2s ease-in-out infinite;
  }

  @keyframes w-wait-pulse {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.35;
      transform: scale(0.8);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .w-wait-dot {
      animation: none;
    }
  }

  /* ---- acción principal: CTA violeta de marca, sin sombras ---- */
  .w-connect {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    min-height: 42px;
    border: none;
    border-radius: 10px;
    background: var(--vio-600, #7c3aed);
    color: #fff;
    font-family: var(--font-display, 'Geist Sans', system-ui, sans-serif);
    font-size: 0.9rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    cursor: pointer;
    text-decoration: none;
    transition: background 0.18s ease, border-color 0.18s ease;
  }

  .w-connect:hover {
    background: var(--vio-500, #8b5cf6);
  }

  .w-connect:active {
    background: var(--vio-700, #5b21b6);
  }

  .w-connect:focus-visible {
    outline: 2px solid var(--vio-300, #c4b5fd);
    outline-offset: 2px;
  }

  /* ---- tarjeta conectada: jerarquía clara por bloques ---- */
  .w-card {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 0;
  }

  .w-head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .w-dot {
    width: 8px;
    height: 8px;
    flex: none;
    border-radius: 50%;
    background: var(--ok, #0f9d6c);
    box-shadow: 0 0 8px rgba(15, 157, 108, 0.45);
  }

  .w-title {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--ink, #17131f);
  }

  .w-chip {
    font-size: 0.62rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    padding: 2px 0;
    color: var(--vio-700, #5b21b6);
  }

  .w-chip.main {
    color: var(--ok, #0f9d6c);
  }

  /* ---- dirección: caja bonded con label + botones con etiqueta ---- */
  .w-addr-box {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    border: 1px solid rgba(23, 19, 31, 0.14);
    border-radius: 10px;
    background: var(--paper-2, #eee9dd);
  }

  .w-addr-label {
    font-size: 0.62rem;
    letter-spacing: 0.16em;
    color: var(--ink-3, #857d96);
  }

  .w-hash {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.8rem;
    letter-spacing: 0.01em;
    color: var(--ink, #17131f);
    word-break: break-all;
  }

  .w-addr-acts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 2px;
  }

  /* botón estándar del bloque: pill compacta, borde violeta discreto */
  .w-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 32px;
    padding: 0 12px;
    border: 1px solid rgba(91, 33, 182, 0.3);
    border-radius: 999px;
    background: var(--vio-50, #f4f0fd);
    color: var(--vio-700, #5b21b6);
    font-family: var(--font-body, 'Geist Sans', system-ui, sans-serif);
    font-size: 0.75rem;
    font-weight: 500;
    cursor: pointer;
    transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease;
  }

  .w-btn:hover:not(:disabled) {
    border-color: rgba(91, 33, 182, 0.55);
    background: var(--vio-100, #ece5fb);
    color: var(--vio-700, #5b21b6);
  }

  .w-btn:disabled {
    opacity: 0.55;
    cursor: wait;
  }

  .w-btn:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 2px;
  }

  .w-btn-sm {
    min-height: 26px;
    padding: 0 10px;
    font-size: 0.68rem;
  }

  /* ---- stats: tres celdas separadas por línea, sin caja pesada ---- */
  .w-stats {
    display: grid;
    grid-template-columns: 1.5fr 1fr 1fr;
    gap: 12px var(--s-3, 16px);
    margin: 0;
    padding: 12px 0 0;
    border-top: 1px solid rgba(23, 19, 31, 0.12);
  }

  .ws dt {
    font-size: 0.66rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.16em;
    color: var(--ink-3, #857d96);
    margin-bottom: 4px;
  }

  .ws dd {
    margin: 0;
    font-size: 0.9rem;
    color: var(--ink, #17131f);
  }

  .w-balance {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .w-fig {
    font-family: var(--font-display, 'Geist Sans', system-ui, sans-serif);
    font-size: 1.35rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.1;
    color: var(--ink, #17131f);
  }

  .w-fig .unit {
    font-size: 0.45em;
    font-weight: 600;
    margin-left: 4px;
    color: var(--vio-600, #7c3aed);
  }

  /* desconectar: separado, tono neutro-rojizo discreto */
  .w-disconnect {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 38px;
    width: 100%;
    margin-top: 4px;
    border: 1px solid rgba(190, 18, 60, 0.3);
    border-radius: 10px;
    background: rgba(190, 18, 60, 0.05);
    color: #be123c;
    font-family: var(--font-body, 'Geist Sans', system-ui, sans-serif);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.18s ease, background 0.18s ease;
  }

  .w-disconnect:hover {
    border-color: rgba(190, 18, 60, 0.55);
    background: rgba(190, 18, 60, 0.09);
  }

  .w-disconnect:focus-visible {
    outline: 2px solid #be123c;
    outline-offset: 2px;
  }

  /* ---- responsive (modal angosto / móvil) ---- */
  @media (max-width: 560px) {
    .w-stats {
      grid-template-columns: 1fr 1fr;
    }

    .ws:first-child {
      grid-column: 1 / -1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .w-slot-orb.pulse {
      animation: none;
    }
  }
</style>
