<script>
  /**
   * PanelModal — contenedor de los módulos que viven en el sidebar
   * (red, wallet, perfil, formularios).
   *
   * Escritorio: ficha de papel centrada sobre un velo.
   *
   * `screen` (formularios): en móvil (≤640px) deja de ser un modal y pasa a
   * ser una pantalla propia del panel — barra superior con "volver" y título,
   * cuerpo desplazable y acciones pegadas al pie. Un formulario largo no
   * debe vivir dentro de una caja flotante.
   *
   * Lo demás (QR de verificación) sigue siendo un diálogo.
   *
   * Escape, click fuera o el botón de volver/cerrar cierran. El foco entra
   * al diálogo al abrirse y la página de fondo no se desplaza.
   */
  import { fade, fly } from 'svelte/transition'
  import Icon from './Icon.svelte'

  let { title = '', subtitle = '', width = 560, screen = false, onClose, children } = $props()

  let dialogEl = $state(null)
  let isPhone = $state(false)

  $effect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    isPhone = mq.matches
    const onChange = (e) => (isPhone = e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  })

  function onKey(e) {
    if (e.key === 'Escape') onClose?.()
  }

  $effect(() => {
    dialogEl?.focus({ preventScroll: true })
  })

  // Nota: NO se enfoca el primer campo automáticamente. En un teléfono eso
  // abre el teclado al instante y esconde el título y la explicación del
  // formulario justo cuando el usuario llega.

  // La hoja cubre la pantalla: el documento de fondo no debe moverse.
  //
  // En la pantalla de móvil hay que bloquear también `html`: el `overflow`
  // de `body` no quita la barra de scroll del viewport, y esos ~10px dejan
  // la pantalla más estrecha que el teléfono (el velo no llega al borde).
  // En escritorio se respeta la barra: quitarla desplazaría el velo y el
  // fondo daría un salto lateral al abrir.
  $effect(() => {
    const html = document.documentElement
    const body = document.body
    const prevHtml = html.style.overflow
    const prevBody = body.style.overflow
    const prevPad = html.style.paddingRight

    body.style.overflow = 'hidden'

    if (screen && isPhone) {
      html.style.overflow = 'hidden'
    } else {
      // compensa el ancho de la barra para que el contenido no salte
      const sbw = window.innerWidth - html.clientWidth
      if (sbw > 0) html.style.paddingRight = `${sbw}px`
    }

    return () => {
      html.style.overflow = prevHtml
      html.style.paddingRight = prevPad
      body.style.overflow = prevBody
    }
  })
</script>

<svelte:window onkeydown={onKey} />

<!-- svelte-ignore a11y_no_static_element_interactions a11y_no_noninteractive_element_interactions -->
<div
  class="pm-backdrop"
  class:is-screen={screen}
  onclick={(e) => e.target === e.currentTarget && onClose?.()}
  onkeydown={(e) => e.key === 'Escape' && onClose?.()}
  transition:fade={{ duration: 180 }}
>
  <div
    class="pm"
    class:is-screen={screen}
    role="dialog"
    aria-modal="true"
    aria-label={title}
    tabindex="-1"
    bind:this={dialogEl}
    style="--pm-w: {width}px"
    transition:fly={{ y: 18, duration: 260 }}
  >
    <header class="pm-head">
      <button type="button" class="pm-back" onclick={onClose} aria-label="Volver">
        <Icon name="arrow" size={16} />
      </button>

      <div class="pm-heading">
        <h2 class="pm-title">{title}</h2>
        {#if subtitle}<p class="pm-sub">{subtitle}</p>{/if}
      </div>

      <button type="button" class="pm-close" onclick={onClose} aria-label="Cerrar">
        <Icon name="x" size={15} />
      </button>
    </header>

    <div class="pm-body">
      {@render children?.()}
    </div>
  </div>
</div>

<style>
  .pm-backdrop {
    position: fixed;
    inset: 0;
    z-index: 70;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px 16px;
    background: rgba(23, 19, 31, 0.38);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
  }

  .pm {
    width: 100%;
    max-width: var(--pm-w, 560px);
    max-height: calc(100dvh - 48px);
    display: flex;
    flex-direction: column;
    border: 1px solid rgba(23, 19, 31, 0.16);
    border-radius: 16px;
    background: var(--card, #fffdf8);
    box-shadow:
      0 24px 64px -24px rgba(23, 19, 31, 0.35),
      0 2px 6px rgba(23, 19, 31, 0.08);
    overflow: hidden;
    outline: none;
  }

  /* ---- cabecera ---- */
  .pm-head {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: none;
    padding: 16px 18px 14px;
    border-bottom: 1px solid rgba(23, 19, 31, 0.1);
    background: var(--card, #fffdf8);
  }

  .pm-heading {
    flex: 1;
    min-width: 0;
  }

  .pm-title {
    margin: 0;
    font-family: var(--font-display, 'Geist Sans', system-ui, sans-serif);
    font-size: 1.05rem;
    font-weight: 650;
    letter-spacing: -0.015em;
    line-height: 1.25;
    color: var(--ink, #17131f);
  }

  .pm-sub {
    margin: 3px 0 0;
    font-size: 0.78rem;
    line-height: 1.45;
    color: var(--ink-3, #857d96);
  }

  /* volver: solo aparece en la pantalla de móvil */
  .pm-back {
    display: none;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex: none;
    border: 1px solid rgba(23, 19, 31, 0.12);
    border-radius: 11px;
    background: transparent;
    color: var(--ink-2, #4a4358);
    cursor: pointer;
    transition:
      background 0.15s ease,
      color 0.15s ease,
      border-color 0.15s ease;
  }

  .pm-back :global(svg) {
    transform: rotate(180deg);
  }

  .pm-back:hover {
    border-color: rgba(91, 33, 182, 0.25);
    background: var(--vio-50, #f4f0fd);
    color: var(--vio-700, #5b21b6);
  }

  .pm-back:active {
    transform: scale(0.94);
  }

  .pm-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    flex: none;
    border: 1px solid transparent;
    border-radius: 10px;
    background: none;
    color: var(--ink-3, #857d96);
    cursor: pointer;
    transition:
      color 0.15s ease,
      background 0.15s ease,
      border-color 0.15s ease,
      transform 0.15s ease;
  }

  .pm-close:hover {
    color: var(--vio-700, #5b21b6);
    background: var(--vio-50, #f4f0fd);
    border-color: rgba(91, 33, 182, 0.25);
  }

  .pm-close:active {
    transform: scale(0.92);
  }

  .pm-back:focus-visible,
  .pm-close:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 2px;
  }

  /* ---- cuerpo desplazable ---- */
  .pm-body {
    flex: 1;
    min-height: 0;
    padding: 18px;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    /* dentro de una hoja el scrollbar global violeta parece un borde
       pintado: aquí se oculta y el gesto táctil sigue funcionando */
    scrollbar-width: none;
  }

  .pm-body::-webkit-scrollbar {
    display: none;
    width: 0;
    height: 0;
  }

  /* ============ Móvil: los formularios son una pantalla ============ */
  @media (max-width: 640px) {
    .pm-backdrop.is-screen {
      /* sin velo: la hoja es la página, no una caja flotante */
      align-items: stretch;
      padding: 0;
      background: var(--paper, #f6f3ec);
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
    }

    .pm.is-screen {
      max-width: none;
      max-height: none;
      height: 100dvh;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }

    .pm.is-screen .pm-head {
      gap: 8px;
      padding: max(10px, env(safe-area-inset-top)) 10px 10px;
    }

    .pm.is-screen .pm-back {
      display: inline-flex;
    }

    .pm.is-screen .pm-close {
      display: none;
    }

    .pm.is-screen .pm-heading {
      padding-right: 4px;
    }

    .pm.is-screen .pm-title {
      font-size: 1rem;
    }

    /* pantalla táctil: campos y botones cómodos, no de 40px */
    .pm.is-screen .pm-body {
      padding: 16px 16px 8px;
    }
    .pm.is-screen :global(input:not([type='checkbox']):not([type='file'])),
    .pm.is-screen :global(select) {
      min-height: 46px;
      font-size: 16px; /* evita el zoom automático de iOS al enfocar */
    }

    .pm.is-screen :global(textarea) {
      font-size: 16px;
      line-height: 1.5;
    }

    /* un diálogo pequeño tampoco debe pegarse a los bordes */
    .pm-backdrop:not(.is-screen) {
      padding: 16px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pm-back,
    .pm-close {
      transition: none;
    }
  }
</style>
