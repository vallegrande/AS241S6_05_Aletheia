<script>
  /**
   * VerifyCard — verificación PÚBLICA de huellas, integrada en la landing.
   * Es el ÚNICO punto de verificación del sitio: no hay página aparte.
   * Pegar una huella → consultar la API → estado.
   *
   * También atiende #verificar?hash=… cuando el visitante llega por QR o
   * por un enlace compartido: baja hasta la sección y verifica al entrar.
   */
  import { verifyHash, warmApi } from '../api/client'
  import { getTxUrl } from '../web3/chains'
  import Icon from './Icon.svelte'
  import { onMount } from 'svelte'

  let hashInput = $state('')
  let loading = $state(false)
  let slow = $state(false)
  let error = $state('')
  let result = $state(null) // VerifyResult | null
  let searched = $state(false)

  async function onSubmit(e) {
    e.preventDefault()
    const h = hashInput.trim()
    if (!h) return
    await search(h)
  }

  async function search(h) {
    loading = true
    slow = false
    error = ''
    result = null
    searched = true
    // La API puede tardar en despertar: a partir de unos segundos conviene
    // decir que sigue trabajando en vez de dejar la tarjeta muda.
    const slowTimer = setTimeout(() => { if (loading) slow = true }, 4000)
    try {
      result = await verifyHash(h)
    } catch (err) {
      error = err.message || 'No se pudo verificar la huella'
    } finally {
      clearTimeout(slowTimer)
      slow = false
      loading = false
    }
  }

  /** Si la URL trae ?hash=…, lo verifica. Devuelve true si lo hizo. */
  function readHashFromUrl() {
    const qs = location.hash.split('?')[1]
    if (!qs) return false
    const h = new URLSearchParams(qs).get('hash')
    if (!h) return false
    hashInput = h
    search(h)
    return true
  }

  // Enlace compartido o QR: entra directo a la sección ya verificando.
  onMount(() => {
    warmApi()
    readHashFromUrl()
    // Un enlace puede llegar con la página ya abierta (p. ej. se pega el
    // enlace con la landing cargada): se atiende también el cambio de hash.
    const onHash = () => readHashFromUrl()
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  })

  const tipoLabel = (id) =>
    ({ proyecto: 'Proyecto', certificacion: 'Certificación', logro: 'Logro', portafolio: 'Portafolio' })[id] ?? id

  const fmt = (d) =>
    d
      ? new Date(d).toLocaleDateString('es-PE', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          timeZone: 'UTC',
        })
      : '—'
</script>

<div class="vc-card">
  <header class="vc-head">
    <span class="vc-mark" aria-hidden="true"><Icon name="shield" size={20} /></span>
    <div>
      <h3 class="vc-title">Verificar una huella</h3>
      <p class="vc-sub">Pega la huella de una evidencia certificada. Sin cuenta, público.</p>
    </div>
  </header>

  <form class="vc-form" onsubmit={onSubmit}>
    <label class="vc-label" for="vc-hash">Huella de la evidencia</label>
    <div class="vc-row">
      <input
        id="vc-hash"
        bind:value={hashInput}
        placeholder="Pega la huella aquí…"
        spellcheck="false"
        autocomplete="off"
        required
      />
      <button type="submit" class="vc-btn" disabled={loading}>
        {loading ? 'Verificando…' : 'Verificar'}
      </button>
    </div>
  </form>

  {#if loading}
    <p class="vc-status" role="status">
      {slow ? 'Sigue consultando el registro, puede tardar unos segundos…' : 'Consultando registro…'}
    </p>
  {:else if error}
    <p class="vc-status is-error" role="alert">{error}</p>
  {:else if searched && result}
    {#if result.found}
      <div class="vc-result">
        <p class="vc-result-head">
          <span class="vc-chip">registrada</span>
          <strong>{result.evidence.titulo}</strong>
        </p>
        <dl class="vc-kv">
          <div><dt>Tipo</dt><dd>{tipoLabel(result.evidence.tipo)}</dd></div>
          <div><dt>Huella</dt><dd class="vc-mono">{result.evidence.hash}</dd></div>
          <div><dt>Estado</dt>
            <dd>
              {#if result.evidence.cert_status === 'onchain'}
                Sellada y registrada
              {:else}
                Huella en el registro de Aletheia
              {/if}
            </dd>
          </div>
          <div><dt>Fecha del registro</dt><dd>{fmt(result.evidence.created_at)}</dd></div>
          {#if result.evidence.fecha}
            <div><dt>Fecha de la evidencia</dt><dd>{fmt(result.evidence.fecha)}</dd></div>
          {/if}
          {#if result.evidence.tx_hash && result.evidence.chain_id}
            <div>
              <dt>Registro</dt>
              <dd>
                <a href={getTxUrl(result.evidence.chain_id, result.evidence.tx_hash)} target="_blank" rel="noopener noreferrer">
                  ver en explorador ↗
                </a>
              </dd>
            </div>
          {/if}
          {#if result.evidence.descripcion}
            <div class="vc-span"><dt>Descripción</dt><dd>{result.evidence.descripcion}</dd></div>
          {/if}
        </dl>
        <p class="vc-note">
          La huella confirma que el registro no cambió desde que se certificó.
          No garantiza por sí sola la veracidad del contenido original.
        </p>
      </div>
    {:else}
      <p class="vc-status is-warn" role="status">No se encontró ninguna evidencia con esa huella.</p>
    {/if}
  {/if}
</div>

<style>
  .vc-card {
    display: flex;
    flex-direction: column;
    gap: 14px;
    width: min(420px, 100%);
    padding: clamp(20px, 2.4vw, 28px);
    border: 1px solid var(--line);
    border-radius: var(--r-lg, 18px);
    background: var(--card, #fffdf8);
    box-shadow: var(--shadow-card, 0 18px 40px -24px rgba(23, 19, 31, 0.25));
  }

  .vc-head {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }

  .vc-mark {
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    border: 1px solid color-mix(in srgb, var(--vio-600, #7c3aed) 30%, transparent);
    background: color-mix(in srgb, var(--vio-600, #7c3aed) 8%, transparent);
    color: var(--vio-700, #6d28d9);
  }

  .vc-title {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--ink, #17131f);
  }

  .vc-sub {
    margin: 3px 0 0;
    font-size: 0.8rem;
    line-height: 1.5;
    color: var(--ink-2, #4d4658);
  }

  .vc-form {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .vc-label {
    font-family: var(--font-mono, monospace);
    font-size: 0.64rem;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: var(--ink-3, #857e90);
  }

  .vc-row {
    display: flex;
    gap: 8px;
  }

  .vc-row input {
    flex: 1;
    min-width: 0;
    padding: 10px 12px;
    border: 1px solid var(--line-strong, rgba(23, 19, 31, 0.2));
    border-radius: 10px;
    background: var(--paper, #f6f3ec);
    color: var(--ink, #17131f);
    font-family: var(--font-mono, monospace);
    font-size: 0.74rem;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }

  .vc-row input:focus {
    outline: none;
    border-color: var(--vio-600, #7c3aed);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--vio-600, #7c3aed) 15%, transparent);
  }

  .vc-btn {
    flex: none;
    padding: 10px 16px;
    border: none;
    border-radius: 10px;
    background: var(--vio-600, #7c3aed);
    color: #fff;
    font-weight: 600;
    font-size: 0.85rem;
    cursor: pointer;
    transition: background 0.2s ease;
  }

  .vc-btn:hover {
    background: var(--vio-700, #6d28d9);
  }

  .vc-btn:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 2px;
  }

  .vc-btn:disabled {
    opacity: 0.55;
    cursor: wait;
  }

  .vc-status {
    margin: 0;
    padding: 10px 14px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--paper, #f6f3ec);
    font-size: 0.84rem;
    color: var(--ink-2, #4d4658);
  }

  .vc-status.is-error {
    border-color: rgba(220, 38, 38, 0.35);
    background: rgba(220, 38, 38, 0.06);
    color: #b91c1c;
  }

  .vc-status.is-warn {
    border-color: color-mix(in srgb, var(--amber, #f59e0b) 45%, transparent);
    background: color-mix(in srgb, var(--amber, #f59e0b) 8%, transparent);
    color: #92400e;
  }

  .vc-result {
    padding: 14px 16px;
    border: 1px solid color-mix(in srgb, #10b981 30%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, #10b981 5%, transparent);
  }

  .vc-result-head {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin: 0 0 10px;
    color: var(--ink, #17131f);
    font-size: 0.9rem;
  }

  .vc-chip {
    padding: 3px 10px;
    border-radius: 999px;
    background: #10b981;
    color: #fff;
    font-family: var(--font-mono, monospace);
    font-size: 0.62rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }

  .vc-kv {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px 16px;
  }

  .vc-kv > div {
    min-width: 0;
  }

  .vc-kv > .vc-span {
    grid-column: 1 / -1;
  }

  .vc-kv dt {
    font-family: var(--font-mono, monospace);
    font-size: 0.6rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--ink-3, #857e90);
  }

  .vc-kv dd {
    margin: 2px 0 0;
    font-size: 0.82rem;
    color: var(--ink, #17131f);
    word-break: break-all;
  }

  .vc-kv a {
    color: var(--vio-700, #6d28d9);
  }

  .vc-mono {
    font-family: var(--font-mono, monospace);
    font-size: 0.68rem !important;
  }

  .vc-note {
    margin: 12px 0 0;
    padding-top: 10px;
    border-top: 1px solid color-mix(in srgb, #10b981 18%, transparent);
    font-size: 0.74rem;
    line-height: 1.5;
    color: var(--ink-3, #857e90);
  }

  /* En pantallas muy angostas el campo queda demasiado corto al lado del
     botón: se apila y cada uno ocupa el ancho completo. */
  @media (max-width: 400px) {
    .vc-row {
      flex-direction: column;
    }

    .vc-btn {
      width: 100%;
    }
  }
</style>
