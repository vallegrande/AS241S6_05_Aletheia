<script>
  /**
   * ModulesPreview.svelte — contenedor de preview de los módulos del panel
   * (solo dev, API mockeada). Reproduce el chrome del panel: fondo nocturno,
   * header de módulo, y permite saltar entre Evidencias / Certificados /
   * Historial / Transferir.
   */
  import '@fontsource/geist-sans/400.css'
  import '@fontsource/geist-sans/500.css'
  import '@fontsource/geist-sans/600.css'
  import '@fontsource/geist-sans/700.css'
  import '@fontsource/geist-mono/400.css'
  import '@fontsource/geist-mono/500.css'
  import '../styles/base.css'
  import '../styles/dapp.css'
  import '../styles/modules.css'
  import Icon from '../lib/components/Icon.svelte'
  import EvidencesSection from '../lib/components/panel/EvidencesSection.svelte'
  import CertificatesSection from '../lib/components/panel/CertificatesSection.svelte'
  import TransactionsSection from '../lib/components/panel/TransactionsSection.svelte'
  import SendTx from '../lib/components/SendTx.svelte'

  const NAV = [
    { id: 'evidencias', label: 'Evidencias', icon: 'book', title: 'Evidencias', sub: 'Proyectos, certificaciones y logros con archivo o enlace.' },
    { id: 'certificados', label: 'Certificados', icon: 'award', title: 'Certificados', sub: 'Huella de tu evidencia y su sello público.' },
    { id: 'historial', label: 'Historial', icon: 'history', title: 'Historial', sub: 'Transferencias y sellos firmados, con su red y fecha.' },
    { id: 'enviar', label: 'Transferir', icon: 'send', title: 'Transferir', sub: 'Envía fondos de tu billetera a otra dirección en la red activa.' },
  ]

  // el hash elige el módulo: /modules.html#historial (útil para capturas)
  const fromHash = () => {
    const id = (typeof location !== 'undefined' ? location.hash : '').replace('#', '')
    return NAV.some((n) => n.id === id) ? id : 'evidencias'
  }

  let tab = $state(fromHash())
  const meta = $derived(NAV.find((n) => n.id === tab))

  function pick(id) {
    tab = id
    history.replaceState(null, '', `#${id}`)
  }
</script>

<div class="pv">
  <div class="pv-switch" role="tablist" aria-label="Módulos de preview">
    {#each NAV as n (n.id)}
      <button
        type="button"
        role="tab"
        aria-selected={tab === n.id}
        class="pv-tab"
        class:on={tab === n.id}
        onclick={() => pick(n.id)}
      >
        <Icon name={n.icon} size={14} /> {n.label}
      </button>
    {/each}
  </div>

  <header class="pv-head">
    <span class="pv-mark"><Icon name={meta.icon} size={15} /></span>
    <div>
      <h1>{meta.title}</h1>
      <p>{meta.sub}</p>
    </div>
  </header>

  <section>
    {#if tab === 'evidencias'}
      <EvidencesSection />
    {:else if tab === 'certificados'}
      <CertificatesSection />
    {:else if tab === 'historial'}
      <TransactionsSection />
    {:else}
      <SendTx />
    {/if}
  </section>
</div>

<style>
  .pv {
    min-height: 100vh;
    box-sizing: border-box;
    padding: 22px clamp(20px, 4vw, 48px) 64px;
    color: var(--ink, #17131f);
    background:
      radial-gradient(60% 50% at 100% 0%, rgba(124, 58, 237, 0.1) 0%, rgba(246, 243, 236, 0) 65%),
      radial-gradient(50% 45% at 0% 100%, rgba(180, 120, 40, 0.08) 0%, rgba(246, 243, 236, 0) 70%),
      var(--paper, #f6f3ec);
  }

  .pv-switch {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 26px;
  }

  .pv-tab {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 34px;
    padding: 0 14px;
    border: 1px solid rgba(23, 19, 31, 0.1);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.75);
    color: var(--ink-2, #4a4358);
    font: inherit;
    font-size: 0.78rem;
    cursor: pointer;
    box-shadow: 0 1px 2px rgba(23, 17, 40, 0.04);
    transition:
      border-color 0.16s ease,
      background 0.16s ease,
      color 0.16s ease;
  }

  .pv-tab:hover {
    border-color: rgba(124, 58, 237, 0.3);
    color: var(--vio-700, #5b21b6);
  }

  .pv-tab.on {
    color: #fff;
    border-color: transparent;
    background: linear-gradient(135deg, #8b5cf6, #6d28d9);
    box-shadow: 0 8px 18px -10px rgba(109, 40, 217, 0.7);
  }

  .pv-head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 26px;
  }

  .pv-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    border: 1px solid rgba(124, 58, 237, 0.18);
    border-radius: 12px;
    background: linear-gradient(180deg, #faf6ff, #efe6ff);
    color: var(--vio-700, #5b21b6);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85);
  }

  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.18rem;
    font-weight: 650;
    letter-spacing: -0.015em;
    color: var(--ink, #17131f);
  }

  p {
    margin: 2px 0 0;
    font-size: 0.8rem;
    color: var(--ink-3, #857d96);
  }

  section {
    max-width: 1280px;
  }
</style>
