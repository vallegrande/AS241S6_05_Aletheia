<script>
  /**
   * SendTx — transferencia nativa address → address en la red EVM activa.
   *
   * El símbolo (ETH, POL, tSYS…) sale del catálogo según la red real de la
   * wallet. Cada envío queda registrado en el historial de transferencias.
   */
  import { wallet, connectWallet, sendTransaction, waitForConfirmation, refreshWallet, formatBalance } from '../stores/wallet'
  import { network, switchNetwork } from '../stores/network'
  import { getTxUrl } from '../web3/chains'
  import { EVM_NETWORKS, getEvmByChainId } from '../web3/networks'
  import { recordSentTransfer, markTransferStatus } from '../web3/transfers'
  import { pushToast } from '../stores/toast'
  import Icon from './Icon.svelte'
  import { parseEther } from 'ethers'

  let to = $state('')
  let amount = $state('')
  let status = $state('') // '' | 'firma' | 'pendiente' | 'confirmado' | 'revertido' | 'error'
  let errorMsg = $state('')
  let txHash = $state('')
  let explorerUrl = $state('')
  let sending = $state(false)

  const net = $derived(getEvmByChainId($wallet.chainId))
  const symbol = $derived(net?.symbol ?? 'ETH')
  const balance = $derived(formatBalance($wallet.balanceWei))
  const validTo = $derived(/^0x[a-fA-F0-9]{40}$/.test(to.trim()))
  const validAmount = $derived(Number(amount) > 0)
  const canSend = $derived($wallet.connected && validTo && validAmount && !sending && !$network.switching)
  const shortAddr = (a) => (a ? `${a.slice(0, 8)}…${a.slice(-6)}` : '—')

  async function handleSwitch(e) {
    errorMsg = ''
    const res = await switchNetwork(e.currentTarget.value)
    if (!res.ok) errorMsg = res.message
  }

  async function handleConnect() {
    errorMsg = ''
    try {
      await connectWallet()
    } catch (e) {
      errorMsg = e?.message || 'No se pudo conectar la billetera.'
    }
  }

  async function pasteAddress() {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        to = text.trim()
        pushToast('info', 'Dirección pegada', shortAddr(to))
      }
    } catch {
      pushToast('warning', 'No se pudo leer el portapapeles', 'Pega la dirección con Ctrl+V.')
    }
  }

  async function copyAddress() {
    if (!$wallet.address) return
    try {
      await navigator.clipboard.writeText($wallet.address)
      pushToast('info', 'Dirección copiada', shortAddr($wallet.address))
    } catch {
      pushToast('error', 'No se pudo copiar', 'Selecciona la dirección manualmente.')
    }
  }

  async function copyHash() {
    try {
      await navigator.clipboard.writeText(txHash)
      pushToast('info', 'Hash copiado', txHash.slice(0, 16) + '…')
    } catch {
      pushToast('error', 'No se pudo copiar', 'Selecciona la referencia manualmente.')
    }
  }

  async function handleSend() {
    sending = true
    status = 'firma'
    errorMsg = ''
    txHash = ''
    explorerUrl = ''
    const chainId = $wallet.chainId
    const from = $wallet.address
    try {
      const { hash } = await sendTransaction(to.trim(), amount)
      txHash = hash
      explorerUrl = getTxUrl(chainId, hash) || (net ? `${net.explorerBase}/tx/${hash}` : '')
      status = 'pendiente'
      recordSentTransfer({ hash, chainId, from, to: to.trim(), valueWei: parseEther(String(amount).trim()).toString() })

      const receipt = await waitForConfirmation(hash)
      if (receipt.status === 'confirmed') status = 'confirmado'
      else if (receipt.status === 'reverted') status = 'revertido'
      if (receipt.status !== 'pending') {
        markTransferStatus(chainId, from, hash, receipt.status === 'confirmed' ? 'confirmed' : 'failed')
      }
      if (receipt.status === 'confirmed') {
        to = ''
        amount = ''
      }
      await refreshWallet()
    } catch (e) {
      status = 'error'
      errorMsg = e?.shortMessage || e?.message || 'No se pudo enviar la transacción.'
    } finally {
      sending = false
    }
  }
</script>

<section class="dapp-section send" aria-label="Transferir">
  <div class="send-layout">
    <div class="send-card m-card">
      <header class="send-head">
        <span class="send-head-ic"><Icon name="send" size={17} /></span>
        <div class="send-head-text">
          <h2 class="send-title">Enviar fondos</h2>
          <p class="send-sub">Transferencia en la red activa de tu billetera.</p>
        </div>
        {#if $wallet.connected && net}
          <span class="m-chip is-cyan">{net.label}</span>
        {/if}
      </header>

      {#if !$wallet.connected}
        <div class="send-connect">
          <span class="send-connect-ic"><Icon name="wallet" size={24} /></span>
          <h3>Conecta tu billetera para enviar</h3>
          <p>Necesitas una billetera compatible conectada. Ella firmará la transferencia en tu navegador.</p>
          <button type="button" class="m-btn is-primary" onclick={handleConnect} disabled={$wallet.connecting || $wallet.awaitingUnlock || $wallet.switchingToEvm}>
            {#if $wallet.switchingToEvm}
              <span class="mini-spinner" aria-hidden="true"></span> Cambiando de red…
            {:else if $wallet.awaitingUnlock}
              <span class="mini-spinner" aria-hidden="true"></span> Esperando desbloqueo…
            {:else if $wallet.connecting}
              <span class="mini-spinner" aria-hidden="true"></span> Abriendo billetera…
            {:else}
              <Icon name="wallet" size={14} /> Conectar billetera
            {/if}
          </button>
          {#if errorMsg}<p class="send-error">{errorMsg}</p>{/if}
        </div>
      {:else}
        <div class="send-fields">
          <div class="send-field">
            <div class="send-label-row">
              <label class="send-label" for="send-net">Red</label>
              <span class="send-hint">
                {#if $network.switching}Cambiando de red…{:else}Saldo: {balance} {symbol}{/if}
              </span>
            </div>
            <div class="send-select-wrap">
              <select id="send-net" class="send-select" onchange={handleSwitch} disabled={sending || $network.switching}>
                {#if !net}
                  <option value="" selected disabled>Red no compatible ({$wallet.chainId})</option>
                {/if}
                {#each EVM_NETWORKS as option (option.id)}
                  <option value={option.id} selected={option.chainId === $wallet.chainId}>{option.label}</option>
                {/each}
              </select>
              <Icon name="chevron" size={14} />
            </div>
          </div>

          <div class="send-field">
            <div class="send-label-row">
              <label class="send-label" for="send-to">Dirección destino</label>
              {#if to && validTo}<span class="send-ok"><Icon name="check" size={11} /> válida</span>{:else if to}<span class="send-bad">dirección no válida</span>{/if}
            </div>
            <div class="send-input-wrap">
              <input
                id="send-to"
                class="send-input"
                placeholder="0x…"
                autocomplete="off"
                spellcheck="false"
                bind:value={to}
              />
              <button type="button" class="send-paste" onclick={pasteAddress} title="Pegar desde el portapapeles">Pegar</button>
            </div>
          </div>

          <div class="send-field">
            <div class="send-label-row">
              <label class="send-label" for="send-amount">Cantidad</label>
              <span class="send-hint">Disponible {balance} {symbol}</span>
            </div>
            <div class="send-amount-wrap">
              <input
                id="send-amount"
                class="send-input"
                placeholder="0.00"
                type="number"
                min="0"
                step="any"
                bind:value={amount}
              />
              <span class="send-symbol">{symbol}</span>
            </div>
          </div>
        </div>

        <div class="send-review">
          <span class="send-review-ic"><Icon name="info" size={13} /></span>
          {#if validTo && validAmount}
            Enviarás <b>{amount} {symbol}</b> a <b>{shortAddr(to.trim())}</b>{#if net} en <b>{net.label}</b>{/if}.
          {:else}
            Completa una dirección válida y una cantidad mayor que cero para continuar.
          {/if}
        </div>

        <button type="button" class="m-btn is-primary send-submit" disabled={!canSend} onclick={handleSend}>
          {#if sending}
            <span class="mini-spinner" aria-hidden="true"></span> Enviando…
          {:else}
            <Icon name="send" size={14} /> Enviar {validAmount ? `${amount} ${symbol}` : symbol}
          {/if}
        </button>

        {#if status === 'firma' || status === 'pendiente'}
          <div class="send-feedback is-busy" role="status">
            <div class="m-steps send-steps">
              <span class="m-step {status === 'firma' ? 'now' : 'done'}">
                <span class="m-step-dot">{#if status === 'firma'}1{:else}<Icon name="check" size={11} />{/if}</span>
                Firma en la billetera
              </span>
              <span class="m-step-line {status === 'pendiente' ? 'done' : ''}"></span>
              <span class="m-step {status === 'pendiente' ? 'now' : ''}">
                <span class="m-step-dot">2</span>
                Confirmación
              </span>
              <span class="m-step-line"></span>
              <span class="m-step"><span class="m-step-dot">3</span> Listo</span>
            </div>
            <p>{status === 'firma' ? 'Confirma la operación en tu billetera.' : 'La red está confirmando la transacción…'}</p>
          </div>
        {:else if status === 'confirmado'}
          <div class="send-feedback is-ok" role="status">
            <p class="send-feedback-title"><Icon name="check" size={14} /> Transferencia confirmada</p>
            {#if txHash}
              <button type="button" class="m-hash send-tx-hash" onclick={copyHash} title="Copiar hash">
                tx {txHash}
              </button>
            {/if}
            {#if explorerUrl}
              <a class="send-explorer" href={explorerUrl} target="_blank" rel="noopener noreferrer">
                Ver en el explorador <Icon name="external" size={12} />
              </a>
            {/if}
            <p class="send-feedback-note">Esta transferencia ya aparece en Historial.</p>
          </div>
        {:else if status === 'revertido' || status === 'error'}
          <div class="send-feedback is-error" role="alert">
            <p class="send-feedback-title"><Icon name="warning" size={14} /> {status === 'revertido' ? 'La transacción fue revertida' : 'No se pudo enviar'}</p>
            {#if errorMsg}<p class="send-feedback-note">{errorMsg}</p>{/if}
          </div>
        {/if}
      {/if}
    </div>

    <aside class="send-side">
      <div class="m-card send-side-card">
        <p class="m-kicker">Tu billetera</p>
        {#if $wallet.connected}
          <p class="send-balance">{balance} <span>{symbol}</span></p>
          <button type="button" class="send-addr" onclick={copyAddress} title="Copiar dirección">
            <span>{shortAddr($wallet.address)}</span>
            <Icon name="copy" size={12} />
          </button>
          <div class="send-side-sep"></div>
          <div class="send-side-row">
            <span>Red</span>
            <b>{net?.label ?? `red ${$wallet.chainId}`}</b>
          </div>
          <div class="send-side-row">
            <span>Billetera</span>
            <b>Conectada</b>
          </div>
        {:else}
          <p class="send-balance is-off">—</p>
          <p class="send-side-off">Sin billetera conectada</p>
          <div class="send-side-sep"></div>
          <p class="send-side-note">Conecta tu billetera para consultar tu saldo y firmar transferencias.</p>
        {/if}
      </div>

      <div class="m-card send-side-card send-tip">
        <span class="send-tip-ic"><Icon name="shield" size={15} /></span>
        <div>
          <p class="send-tip-title">Tú firmas, siempre</p>
          <p class="send-tip-text">Aletheia nunca ve tu clave privada. Cada envío se confirma dentro de tu billetera.</p>
        </div>
      </div>
    </aside>
  </div>
</section>

<style>
  .send-layout {
    /* llena la altura y el ancho de la sección; las columnas estiran sus tarjetas */
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 320px;
    gap: 16px;
    align-items: stretch;
  }

  .send-card {
    padding: 22px;
  }

  .send-head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 20px;
  }

  .send-head-ic {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    flex: none;
    border: 0;
    border-radius: 12px;
    background: var(--m-violet-soft, #f3edff);
    color: var(--m-violet-2);
  }

  .send-head-text {
    min-width: 0;
    flex: 1;
  }

  .send-title {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.06rem;
    font-weight: 650;
    letter-spacing: -0.015em;
    color: var(--m-text);
  }

  .send-sub {
    margin: 2px 0 0;
    font-size: 0.74rem;
    color: var(--m-text-3);
  }

  .send-connect {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 40px 24px;
    border: 1px dashed rgba(124, 58, 237, 0.24);
    border-radius: 18px;
    background:
      radial-gradient(120% 130% at 50% 0%, rgba(124, 58, 237, 0.05) 0%, rgba(255, 255, 255, 0) 60%),
      #fdfcff;
    text-align: center;
  }

  .send-connect-ic {
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    margin-bottom: 4px;
    border: 1px solid rgba(124, 58, 237, 0.18);
    border-radius: 18px;
    background: linear-gradient(180deg, #faf6ff, #f1e9ff);
    color: var(--m-violet-2);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
  }

  .send-connect h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1rem;
    font-weight: 650;
    color: var(--m-text);
  }

  .send-connect p {
    margin: 0 0 6px;
    max-width: 42ch;
    font-size: 0.78rem;
    line-height: 1.55;
    color: var(--m-text-3);
  }

  .send-fields {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }

  .send-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .send-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .send-label {
    font-size: 0.72rem;
    font-weight: 550;
    color: var(--m-text-2);
  }

  .send-hint {
    font-family: var(--font-mono);
    font-size: 0.64rem;
    color: var(--m-text-3);
  }

  .send-select-wrap,
  .send-input-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }

  .send-select,
  .send-input {
    width: 100%;
    height: 44px;
    padding: 0 13px;
    border: 1px solid var(--m-line-2);
    border-radius: 12px;
    background: #fff;
    color: var(--m-text);
    font-family: var(--font-display);
    font-size: 0.84rem;
    outline: none;
    transition:
      border-color 0.18s ease,
      box-shadow 0.18s ease;
  }

  .send-select:hover,
  .send-input:hover {
    border-color: rgba(124, 58, 237, 0.35);
  }

  .send-select {
    appearance: none;
    padding-right: 36px;
    cursor: pointer;
  }

  .send-select-wrap > svg {
    position: absolute;
    right: 13px;
    color: var(--m-text-3);
    pointer-events: none;
  }

  .send-select:focus,
  .send-input:focus {
    border-color: var(--m-violet);
    box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.14);
  }

  .send-input::placeholder {
    color: var(--m-text-3);
  }

  .send-input-wrap .send-input {
    padding-right: 72px;
    font-family: var(--font-mono);
    font-size: 0.78rem;
  }

  .send-paste {
    position: absolute;
    right: 7px;
    height: 30px;
    padding: 0 11px;
    border: 1px solid transparent;
    border-radius: 9px;
    background: var(--m-violet-soft, #f3edff);
    color: var(--m-violet-2);
    font-family: var(--font-display);
    font-size: 0.68rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.16s ease, color 0.16s ease;
  }

  .send-paste:hover {
    background: linear-gradient(135deg, #8b5cf6, #6d28d9);
    color: #fff;
  }

  .send-ok,
  .send-bad {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.64rem;
    font-weight: 550;
  }

  .send-ok {
    color: var(--m-mint);
  }

  .send-bad {
    color: var(--m-rose);
  }

  .send-amount-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }

  .send-amount-wrap .send-input {
    height: 54px;
    padding-right: 74px;
    font-family: var(--font-mono);
    font-size: 1.3rem;
    font-weight: 500;
    letter-spacing: -0.02em;
  }

  .send-symbol {
    position: absolute;
    right: 14px;
    font-family: var(--font-mono);
    font-size: 0.78rem;
    color: var(--m-text-3);
  }

  .send-review {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 16px 0;
    padding: 12px 14px;
    border: 1px solid rgba(124, 58, 237, 0.14);
    border-radius: 12px;
    background: var(--m-violet-soft, #f3edff);
    font-size: 0.75rem;
    line-height: 1.5;
    color: var(--m-text-2);
  }

  .send-review b {
    color: var(--m-text-2);
    font-weight: 600;
  }

  .send-review-ic {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    flex: none;
    color: var(--m-violet-2);
  }

  .send-submit {
    width: 100%;
    height: 44px;
    font-size: 0.84rem;
  }

  .send-feedback {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 14px;
    padding: 15px;
    border: 1px solid var(--m-line);
    border-radius: 14px;
    background: #fcfbfe;
  }

  .send-feedback.is-busy {
    border-color: var(--m-line-2);
  }

  .send-feedback.is-ok {
    border-color: rgba(15, 157, 108, 0.22);
    background: var(--m-mint-soft, #e8f8f1);
  }

  .send-feedback.is-error {
    border-color: rgba(190, 18, 60, 0.22);
    background: var(--m-rose-soft, #fdeef1);
  }

  .send-feedback p {
    margin: 0;
    font-size: 0.73rem;
    line-height: 1.5;
    color: var(--m-text-3);
  }

  .send-feedback-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem !important;
    font-weight: 600;
    color: var(--m-text) !important;
  }

  .send-steps {
    margin-bottom: 2px;
  }

  .send-tx-hash {
    text-align: left;
    word-break: break-all;
    line-height: 1.5;
  }

  .send-explorer {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    align-self: flex-start;
    font-size: 0.72rem;
    color: var(--m-mint);
    text-decoration: none;
  }

  .send-explorer:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .send-feedback-note {
    opacity: 0.85;
  }

  .send-error {
    margin: 4px 0 0;
    font-size: 0.74rem;
    color: var(--m-rose);
  }

  /* ---- columna lateral ---- */
  .send-side {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .send-side-card {
    padding: 18px;
  }

  .send-balance {
    margin: 10px 0 2px;
    font-family: var(--font-display);
    font-size: 1.75rem;
    font-weight: 650;
    letter-spacing: -0.04em;
    color: var(--m-text);
    font-variant-numeric: tabular-nums;
  }

  .send-balance span {
    font-size: 0.8rem;
    color: var(--m-text-3);
    letter-spacing: 0;
  }

  .send-balance.is-off {
    color: var(--m-text-3);
  }

  .send-addr {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 9px;
    border: 0;
    border-radius: 999px;
    background: rgba(124, 58, 237, 0.06);
    font-family: var(--font-mono);
    font-size: 0.68rem;
    color: var(--m-violet-2);
    cursor: pointer;
    transition: background 0.16s ease, color 0.16s ease;
  }

  .send-addr:hover {
    background: rgba(124, 58, 237, 0.12);
    color: var(--m-violet);
  }

  .send-side-off {
    margin: 0;
    font-size: 0.72rem;
    color: var(--m-text-3);
  }

  .send-side-sep {
    height: 1px;
    margin: 14px 0;
    background: var(--m-line);
  }

  .send-side-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 3px 0;
    font-size: 0.72rem;
    color: var(--m-text-3);
  }

  .send-side-row b {
    font-weight: 550;
    color: var(--m-text-2);
  }

  .send-side-note {
    margin: 0;
    font-size: 0.72rem;
    line-height: 1.55;
    color: var(--m-text-3);
  }

  .send-tip {
    display: flex;
    align-items: flex-start;
    gap: 11px;
    background:
      radial-gradient(120% 160% at 0% 0%, rgba(15, 157, 108, 0.05) 0%, rgba(255, 255, 255, 0) 60%),
      #fff;
  }

  .send-tip-ic {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    flex: none;
    border: 0;
    border-radius: 10px;
    background: var(--m-mint-soft, #e8f8f1);
    color: var(--m-mint);
  }

  .send-tip-title {
    margin: 1px 0 3px;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--m-text-2);
  }

  .send-tip-text {
    margin: 0;
    font-size: 0.7rem;
    line-height: 1.55;
    color: var(--m-text-3);
  }

  @media (max-width: 980px) {
    .send-layout {
      grid-template-columns: 1fr;
    }

    .send-side {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
  }

  @media (max-width: 640px) {
    .send-card {
      padding: 18px;
    }

    .send-side {
      grid-template-columns: 1fr;
    }

    .send-head {
      align-items: flex-start;
      flex-wrap: wrap;
    }
  }
</style>
