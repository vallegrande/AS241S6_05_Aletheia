<script>
  /**
   * NavExpand — header transparente solo en el hero + dinámica de scroll.
   *
   * Arriba del todo (hero): barra TRANSPARENTE de 64px — se ve el fondo
   * del body. Al scrollear (salir del hero): fondo sólido permanente
   * (papel sobre escena clara, tinta sobre oscura — decidido por
   * [data-head-dark] bajo la franja) + sombra; NO vuelve a transparente
   * hasta regresar al hero. La altura sigue la dirección del scroll:
   * 56px bajando, 64px subiendo. La tinta y el acento dan la vuelta al
   * cruzar al fondo oscuro.
   *
   * Otros gestos:
   *   · Píldora deslizante del scroll-spy: viaja al enlace activo.
   *   · "Verificar" es CTA: píldora con borde que se rellena del acento
   *     al activarse.
   *
   * Lógica intacta: scroll-spy (con fallback de fin de página a la última
   * sección real), modo #/panel (solo "Panel", desplazada por el sidebar),
   * menú de cuenta, menú móvil, modal de login Google.
   */
  import { auth, signOutGoogle } from '../stores/auth'

  import { wallet, disconnectWallet } from '../stores/wallet'
  import GoogleMark from './GoogleMark.svelte'
  import Icon from './Icon.svelte'
  import LoginModal from './LoginModal.svelte'
  import ConfirmDialog from './dapp/ConfirmDialog.svelte'
  import { fly } from 'svelte/transition'
  import { onMount } from 'svelte'

  let {
    brand = 'Aletheia',
    brandHref = '#inicio',
  } = $props()

  /* ---------------- secciones del sitio (spec MVP) ---------------- */
  const baseItems = [
    { id: 'inicio', label: 'Inicio', href: '#inicio' },
    { id: 'descripcion', label: 'Evidencia', href: '#descripcion' },
    { id: 'proyecto', label: 'Flujo', href: '#proyecto' },
    { id: 'objetivos', label: 'Objetivos', href: '#objetivos' },
    { id: 'beneficios', label: 'Beneficios', href: '#beneficios' },
    { id: 'caracteristicas', label: 'Características', href: '#caracteristicas' },
    { id: 'desarrollador', label: 'Desarrollador', href: '#desarrollador' },
    { id: 'verificar', label: 'Verificar', href: '#verificar' },
  ]

  const user = $derived($auth.user)
  // Ruta actual: en #/panel la barra muestra solo "Panel".
  let routeHash = $state(typeof location !== 'undefined' ? location.hash : '')
  const isPanel = $derived(routeHash === '#/panel')
  const panelItem = { id: 'panel', label: 'Panel', href: '#/panel' }
  const items = $derived(isPanel ? [panelItem] : baseItems)

  /* ---------------- estado ---------------- */
  let scrollY = $state(0)
  let activeId = $state('inicio')
  /** Dirección del scroll: la barra compacta al bajar y recupera su
   *  altura al subir (aunque esté a mitad de página). */
  let scrollDir = $state('down')
  let lastScrollY = 0
  /** 0→1: cuánto de la franja del header cubre una escena oscura. */
  let darkCover = $state(0)
  let accountOpen = $state(false) // menú de cuenta (avatar)
  let mobileOpen = $state(false) // menú móvil (hamburger)
  let authError = $state('')

  /** Fuera del hero: fondo sólido permanente (suba o baje), solo vuelve
   *  a transparente al regresar arriba del todo. */
  const scrolledPast = $derived(scrollY > 12)
  /** Compactación de altura: solo al BAJAR (56px); al subir recupera 64px. */
  const compact = $derived(scrollY > 12 && scrollDir === 'down')
  const authLoading = $derived($auth.loading)
  const initial = $derived((user?.displayName ?? user?.email ?? 'A').trim().charAt(0).toUpperCase())

  // Zona Web3: SOLO visible con sesión de Google (el orden es Google → wallet)
  const connected = $derived(Boolean(user) && $wallet.connected)
  const address = $derived($wallet.address)
  /** Dirección abreviada para la fila wallet: 0xeaca…F0C4c */
  const shortAddress = $derived(
    address ? `${address.slice(0, 6)}…${address.slice(-6)}` : ''
  )
  let copied = $state(false)

  async function copyAddress() {
    if (!address) return
    try {
      await navigator.clipboard.writeText(address)
      copied = true
      setTimeout(() => (copied = false), 1600)
    } catch (err) {
      console.warn('[aletheia] clipboard:', err)
    }
  }

  onMount(() => {
    const onHash = () => {
      routeHash = location.hash
      closeAllMenus()
    }
    const openProfile = (event) => {
      if (!(event.target instanceof Element)) return
      const link = event.target.closest('[data-open-profile]')
      if (!link || user) return
      event.preventDefault()
      openLoginModal()
    }
    document.addEventListener('click', openProfile)
    window.addEventListener('hashchange', onHash)
    return () => {
      document.removeEventListener('click', openProfile)
      window.removeEventListener('hashchange', onHash)
    }
  })

  /* ---------------- scroll-spy + color dinámico ---------------- */
  /* La sección activa es la última cuyo inicio ya cruzó la línea de
     lectura (35% del alto de la ventana). Al final de la página manda la
     última sección REAL de la landing ("Verificar" es un ancla dentro del
     cierre, no una ruta aparte). */
  $effect(() => {
    const y = scrollY
    const viewport = window.innerHeight
    const doc = document.documentElement

    // dirección del scroll: umbral de 4px para no parpadear con temblor
    if (y > lastScrollY + 4) scrollDir = 'down'
    else if (y < lastScrollY - 4) scrollDir = 'up'
    lastScrollY = y

    // Cobertura oscura de la franja del header: suma el solape vertical
    // de cada escena [data-head-dark] con la franja 0…alto-de-barra.
    if (isPanel) {
      darkCover = 0
    } else {
      const bandH = 64
      let cover = 0
      for (const el of document.querySelectorAll('[data-head-dark]')) {
        const r = el.getBoundingClientRect()
        const overlap = Math.min(r.bottom, bandH) - Math.max(r.top, 0)
        if (overlap > 0) cover += overlap
      }
      darkCover = Math.max(0, Math.min(1, cover / bandH))
    }

    // En el panel no hay secciones de landing: la activa es siempre "Panel".
    if (isPanel) {
      if (activeId !== 'panel') activeId = 'panel'
      return
    }

    const probe = y + viewport * 0.35
    let current = ''

    for (const item of items) {
      const el = document.getElementById(item.href.slice(1))
      if (!el) continue
      if (el.getBoundingClientRect().top + y <= probe) current = item.id
    }

    // al final de la página manda la última sección REAL… pero solo si la
    // página se puede desplazar: sin scroll no hay "final" y el resaltado
    // se quedaría pegado al último enlace con la página quieta.
    const scrollable = doc.scrollHeight - viewport > 4
    if (scrollable && y + viewport >= doc.scrollHeight - 2) {
      for (let i = items.length - 1; i >= 0; i--) {
        if (document.getElementById(items[i].href.slice(1))) {
          current = items[i].id
          break
        }
      }
    }

    if (current && current !== activeId) activeId = current
  })

  /* ---------------- acciones ---------------- */
  let showLoginModal = $state(false)
  let confirmSignOut = $state(false)

  function openLoginModal() {
    showLoginModal = true
    closeAllMenus()
  }

  function closeLoginModal() {
    showLoginModal = false
  }

  async function handleSignOut() {
    // Salir también desconecta la wallet: el orden Google → wallet se mantiene.
    await disconnectWallet().catch(() => {})
    await signOutGoogle()
    accountOpen = false
  }

  /** SID: cierre de sesión con confirmación explícita del usuario. */
  function askSignOut() {
    closeAllMenus()
    confirmSignOut = true
  }

  function closeAllMenus() {
    accountOpen = false
    mobileOpen = false
  }

  /* ---------------- Tinta según el fondo REAL bajo el header ----------------
     La barra es transparente: se ve el fondo del body/escenas. La tinta
     del texto y el acento se deciden por lo que hay DEBAJO, no por un
     progreso teórico: las escenas full-bleed oscuras se marcan con
     [data-head-dark] y se mide cuánto de la franja del header (0…64px)
     cubren (0→1). Esa cobertura mezcla tinta oscura ↔ clara de forma
     continua mientras la escena oscura cruza bajo la barra. */
  const INK_DARK = [23, 19, 31] // tinta sobre papel
  const INK_LIGHT = [246, 243, 236] // tinta sobre fondo de tinta
  const ACCENT_DARK = [124, 58, 237] // violeta sobre papel
  const ACCENT_LIGHT = [196, 181, 253] // violeta claro sobre tinta

  function mix(a, b, t) {
    return a.map((v, i) => Math.round(v + (b[i] - v) * t))
  }

  const barStyle = $derived.by(() => {
    const t = darkCover
    const [ir, ig, ib] = mix(INK_DARK, INK_LIGHT, t)
    const [ar, ag, ab] = mix(ACCENT_DARK, ACCENT_LIGHT, t)
    return `--bar-ink: rgb(${ir}, ${ig}, ${ib}); --bar-accent: rgb(${ar}, ${ag}, ${ab}); --bar-dark: ${t};`
  })
</script>

<svelte:window bind:scrollY />

<header
  class="site-head"
  class:is-scrolled={scrolledPast}
  class:is-compact={compact}
  class:panel-mode={isPanel}
  style={barStyle}
>
  <nav class="bar" aria-label="Navegación principal">
    <!-- Marca -->
    <a
      href={brandHref}
      class="brand"
      onclick={() => {
        activeId = items[0]?.id ?? ''
        closeAllMenus()
      }}
    >
      <img class="brand-logo" src="/aletheia-logo.png" alt="" width="30" height="34" />
      <span class="brand-name">{brand}</span>
    </a>

    <!-- Enlaces desktop: el activo se marca con tinta plena, sin píldora -->
    <div class="navlinks">
      {#each items as item (item.id)}
        <a
          href={item.href}
          class="link"
          class:active={activeId === item.id}
          aria-current={activeId === item.id ? 'true' : undefined}
          onclick={() => (activeId = item.id)}
        >
          {item.label}
        </a>
      {/each}
    </div>

    <!-- CTA / estado de sesión -->
    <div class="cta-slot">
      {#if authLoading}
        <span class="pill-state" aria-live="polite">
          <span class="dot spin"></span> Abriendo Google…
        </span>
      {:else if user}
        <button
          class="pill-account"
          onclick={() => { accountOpen = !accountOpen; mobileOpen = false }}
          aria-expanded={accountOpen}
          aria-haspopup="menu"
          aria-label="Cuenta"
          title={user.displayName ?? user.email}
        >
          {#if user.photoURL}
            <img class="avatar" src={user.photoURL} alt="" referrerpolicy="no-referrer" />
          {:else}
            <span class="avatar avatar-fallback" aria-hidden="true">{initial}</span>
          {/if}
          {#if connected}
            <span class="dot dot-live" aria-hidden="true"></span>
          {/if}
        </button>
      {:else}
        <button class="google-btn" onclick={openLoginModal} aria-label="Iniciar sesión con Google" title="Iniciar sesión con Google">
          <GoogleMark size={20} />
        </button>
      {/if}

      <!-- Hamburger móvil -->
      <button
        type="button"
        class="hamburger"
        onclick={() => { mobileOpen = !mobileOpen; accountOpen = false }}
        aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={mobileOpen}
      >
        <span class="hamburger-bars" class:open={mobileOpen}>
          <span class="bar-a"></span>
          <span class="bar-b"></span>
          <span class="bar-c"></span>
        </span>
      </button>
    </div>
  </nav>

  <!-- menú de cuenta (avatar → panel con datos + cerrar sesión) -->
  {#if accountOpen && user}
    <div
      class="overlay-menu account-menu"
      role="menu"
      transition:fly={{ y: -8, duration: 180 }}
    >
      <div class="menu-user">
        {#if user.photoURL}
          <img class="avatar avatar-lg" src={user.photoURL} alt="" referrerpolicy="no-referrer" />
        {:else}
          <span class="avatar avatar-lg avatar-fallback" aria-hidden="true">{initial}</span>
        {/if}
        <div class="menu-user-data">
          <p class="menu-user-name">{user.displayName ?? 'Sin nombre'}</p>
          <p class="muted small">{user.email}</p>
        </div>
      </div>
      {#if connected}
        <button
          type="button"
          class="menu-wallet"
          role="menuitem"
          onclick={copyAddress}
          title="Copiar dirección"
        >
          <span class="menu-wallet-dot" aria-hidden="true"></span>
          <span class="menu-wallet-addr mono">{shortAddress}</span>
          <span class="menu-wallet-act" aria-hidden="true">
            <Icon name={copied ? 'check' : 'copy'} size={13} />
          </span>
        </button>
      {/if}
      <div class="menu-actions">
        <a class="btn btn-sm menu-panel-link" href={isPanel ? '#inicio' : '#/panel'} onclick={closeAllMenus}>
          {#if isPanel}Volver al inicio{:else if $auth.user}Abrir panel{:else}Crear identidad{/if}
        </a>
        {#if $auth.user}
          <button class="btn btn-sm menu-logout" onclick={askSignOut}>
            <Icon name="lock" size={13} />
            Cerrar sesión
          </button>
        {/if}
      </div>
    </div>
  {:else if mobileOpen}
    <!-- menú móvil con TODAS las secciones -->
    <div class="overlay-menu" transition:fly={{ y: -8, duration: 180 }}>
      {#each items as item (item.id)}
        <a
          href={item.href}
          class="overlay-link"
          class:overlay-active={activeId === item.id}
          onclick={() => {
            activeId = item.id
            mobileOpen = false
          }}>{item.label}</a
        >
      {/each}
      {#if isPanel}
        <a
          href="#inicio"
          class="overlay-link overlay-cta"
          onclick={() => {
            mobileOpen = false
          }}>Volver al inicio <Icon name="arrow" size={15} /></a
        >
      {:else if !user}
        <button class="overlay-link overlay-cta" onclick={openLoginModal}>
          Iniciar sesión <Icon name="arrow" size={15} />
        </button>
      {:else}
        <button class="overlay-link overlay-cta" onclick={closeAllMenus}>
          Mi panel <Icon name="arrow" size={15} />
        </button>
      {/if}
    </div>
  {/if}

  {#if authError}
    <p class="connect-error small fade-in" role="alert">{authError}</p>
  {/if}
</header>

{#if showLoginModal}
  <LoginModal onClose={closeLoginModal} />
{/if}

{#if confirmSignOut}
  <ConfirmDialog
    title="¿Cerrar tu sesión?"
    body="Salir desconecta también tu billetera y <strong>revoca los permisos de esta aplicación</strong>. La próxima vez que conectes tu billetera, te pedirá autorizar el acceso de nuevo."
    confirmText="Sí, cerrar sesión"
    cancelText="Quedarme"
    danger={true}
    onconfirm={handleSignOut}
    oncancel={() => (confirmSignOut = false)}
  />
{/if}

{#if accountOpen || mobileOpen}
  <button class="scrim" aria-label="Cerrar menú" onclick={closeAllMenus}></button>
{/if}

<style>
  /* ============ Barra a sangre completa ============
     Rótulo de taller: plano, con regla inferior. Todo hereda la fuente
     base (Geist Sans): ninguna declaración de familia aquí. */
  /* ============ Floating navbar ============
   Isla píldora centrada, despegada de los bordes: fondo translúcido
   (papel/tinta según el fondo real bajo ella), borde fino y sombra
   flotante. Toda la lógica de tinta/scroll se conserva. */
.site-head {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 50;
  pointer-events: none;
  animation: head-enter 0.7s var(--ease, ease-out) both;
}

@keyframes head-enter {
  from {
    opacity: 0;
    transform: translateY(-14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.bar {
  pointer-events: auto;
  position: relative;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  height: var(--head-h, 52px);
  /* isla flotante compacta: centrada, bien despegada del borde */
  width: min(1140px, 100% - clamp(24px, 4vw, 56px));
  margin: 14px auto 0;
  padding-inline: clamp(14px, 2vw, 22px);
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--bar-ink, #17131f) 14%, transparent);
  /* vidrio: brillo superior interior + sombras flotantes */
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, #ffffff 45%, transparent),
    0 1px 2px color-mix(in srgb, var(--bar-ink, #17131f) 6%, transparent),
    0 12px 32px -18px color-mix(in srgb, var(--bar-ink, #17131f) 22%, transparent);
  /* translúcida también en reposo: la esencia de una floating navbar */
  background: color-mix(
    in srgb,
    var(--bar-paper, #f6f3ec) calc((1 - var(--bar-dark, 0)) * 62%),
    var(--bar-ink, #17131f) calc(var(--bar-dark, 0) * 62%)
  );
  backdrop-filter: blur(18px) saturate(1.25);
  -webkit-backdrop-filter: blur(18px) saturate(1.25);
  transition:
    height 0.35s var(--ease, ease-out),
    background 0.35s ease,
    border-color 0.35s ease,
    box-shadow 0.35s var(--ease, ease-out);
}

/* ---- dinámica de scroll: la isla se consolida fuera del hero ----
   Fondo más opaco + sombra más profunda al scrollear; la píldora
   NUNCA vuelve a transparente total (siempre flota sobre algo). */
.site-head.is-scrolled .bar {
  background: color-mix(
    in srgb,
    var(--bar-paper, #f6f3ec) calc((1 - var(--bar-dark, 0)) * 92%),
    var(--bar-ink, #17131f) calc(var(--bar-dark, 0) * 92%)
  );
  border-color: color-mix(in srgb, var(--bar-ink, #17131f) 18%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, #ffffff 30%, transparent),
    0 2px 4px color-mix(in srgb, var(--bar-ink, #17131f) 8%, transparent),
    0 18px 44px -20px color-mix(in srgb, var(--bar-ink, #17131f) 30%, transparent),
    0 32px 72px -32px color-mix(in srgb, var(--bar-ink, #17131f) 24%, transparent);
}

/* altura según dirección: baja → 46px, sube → 52px */
.site-head.is-compact .bar {
  --head-h: 46px;
}

/* logo y marca se afinan SOLO compactada (ligados a la dirección) */
.site-head .brand-logo {
  transition: width 0.35s var(--ease, ease-out), transform 0.35s var(--ease, ease-out);
}
.site-head.is-compact .brand-logo {
  width: 24px;
  transform: rotate(-8deg);
}
.site-head .brand-name {
  transition: font-size 0.35s var(--ease, ease-out);
}
.site-head.is-compact .brand-name {
  font-size: 1rem;
}

/* Los enlaces heredan la tinta de la barra (--bar-ink) */
.link {
  color: color-mix(in srgb, var(--bar-ink, #17131f) 72%, transparent);
}
.link.active {
  color: var(--bar-ink, #17131f);
}
.brand-name {
  color: var(--bar-ink, #17131f);
}
.google-btn {
  border-color: color-mix(in srgb, var(--bar-ink, #17131f) 22%, transparent);
  background: color-mix(in srgb, var(--bar-ink, #17131f) 6%, transparent);
}
.hamburger {
  color: var(--bar-ink, #17131f);
}

/* En el panel hay sidebar fijo de 320px: la isla se desplaza. */
.site-head.panel-mode .bar {
  grid-template-columns: auto 1fr auto;
  margin-left: 282px;
  width: min(1140px, calc(100% - clamp(24px, 4vw, 56px) - 282px));
}

@media (max-width: 900px) {
  .site-head.panel-mode .bar {
    margin-left: 0;
    width: min(1140px, 100% - clamp(24px, 4vw, 56px));
  }
}

/* En un teléfono el `backdrop-filter` de la isla es lo más caro de cada
   frame: obliga a leer y desenfocar el contenido que va pasando por
   debajo, justo cuando el hilo principal está ocupado con el scroll.
   Aquí la isla pasa a ser OPACA: sin vidrio no hay nada que trasluzca,
   y un fondo sólido se pinta una vez en vez de recomponerse por frame.
   El vidrio se queda en escritorio, donde hay GPU de sobra y el efecto
   sí se nota. */
@media (max-width: 640px) {
  .bar {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: var(--bar-paper, #f6f3ec);
  }

  .site-head.is-scrolled .bar,
  .site-head.is-compact .bar {
    background: var(--bar-paper, #f6f3ec);
    border-color: color-mix(in srgb, var(--bar-ink, #17131f) 16%, transparent);
  }
}

/* ---- marca ---- */
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    text-decoration: none;
    justify-self: start;
    color: var(--bar-ink, var(--ink, #17131f));
  }

  .brand-logo {
    width: 28px;
    height: auto;
  }

  .brand-name {
    font-size: 1.06rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--bar-ink, var(--ink, #17131f));
    white-space: nowrap;
  }

  /* ---- enlaces de escritorio ---- */
  .navlinks {
    display: none;
    align-items: center;
    gap: 2px;
    justify-self: center;
  }

  .link {
    display: inline-flex;
    align-items: center;
    padding: 8px 12px;
    border-radius: 999px;
    font-size: 0.86rem;
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
    transition: color 0.18s ease;
  }

  .link:focus-visible {
    outline: 2px solid var(--bar-accent, #7c3aed);
    outline-offset: 1px;
  }

  /* el enlace activo se marca con tinta plena + peso, sin fondo */
  .link.active {
    color: var(--bar-ink, #17131f);
    font-weight: 600;
  }

  /* ---- CTA / sesión ---- */
  .cta-slot {
    display: flex;
    align-items: center;
    gap: 8px;
    justify-self: end;
    grid-column: 3;
  }

  .google-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    padding: 0;
    border: 1px solid color-mix(in srgb, var(--bar-ink, #17131f) 22%, transparent);
    border-radius: 999px;
    background: color-mix(in srgb, var(--bar-ink, #17131f) 6%, transparent);
    cursor: pointer;
    transition: border-color 0.2s ease, transform 0.15s ease, background 0.2s ease;
  }

  .google-btn:hover {
    border-color: var(--bar-accent, #7c3aed);
    background: color-mix(in srgb, var(--bar-accent, #7c3aed) 12%, transparent);
    transform: translateY(-1px);
  }

  .google-btn:focus-visible {
    outline: 2px solid var(--bar-accent, #7c3aed);
    outline-offset: 2px;
  }

  .pill-state {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 34px;
    padding: 0 12px;
    border-radius: 999px;
    font-size: 0.82rem;
    color: var(--ink-2, #4a4358);
    white-space: nowrap;
  }

  .pill-account {
    position: relative;
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    padding: 0;
    border-radius: 999px;
    border: 2px solid rgba(124, 58, 237, 0.45);
    background: transparent;
    cursor: pointer;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }

  .pill-account:hover {
    border-color: rgba(124, 58, 237, 0.75);
    box-shadow: 0 0 18px rgba(139, 92, 246, 0.28);
  }

  .pill-account:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 2px;
  }

  .avatar {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
  }

  .avatar-fallback {
    display: grid;
    place-items: center;
    background: linear-gradient(160deg, var(--vio-500, #8b5cf6), var(--vio-700, #5b21b6));
    color: #fff;
    font-size: 0.72rem;
    font-weight: 700;
  }

  .avatar-lg {
    width: 40px;
    height: 40px;
    font-size: 1rem;
  }

  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ink-3, #857d96);
    flex: none;
  }

  .dot-live {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--ok, #0f9d6c);
    border: 2px solid var(--card, #fffdf8);
    box-shadow: 0 0 8px rgba(15, 157, 108, 0.6);
    animation: pulse-dot 2.4s ease-in-out infinite;
  }

  .dot.spin {
    animation: spin 1s linear infinite;
    background: linear-gradient(var(--vio-500, #8b5cf6), transparent) no-repeat, var(--line, rgba(23, 19, 31, 0.12));
  }

  @keyframes pulse-dot {
    0%,
    100% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.25);
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* ---- hamburger (solo móvil) ---- */
  .hamburger {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    padding: 0;
    border: 0;
    background: transparent;
    border-radius: 999px;
    color: var(--bar-ink, #17131f);
    cursor: pointer;
  }

  .hamburger:focus-visible {
    outline: 2px solid var(--bar-accent, #7c3aed);
  }

  .hamburger-bars {
    position: relative;
    display: block;
    width: 16px;
    height: 14px;
  }

  .bar-a,
  .bar-b,
  .bar-c {
    position: absolute;
    left: 0;
    width: 100%;
    height: 2px;
    border-radius: 999px;
    background: currentColor;
    transition: transform 0.25s var(--ease, ease-out), top 0.25s var(--ease, ease-out),
      bottom 0.25s var(--ease, ease-out), opacity 0.18s ease;
  }

  .bar-a { top: 0; }
  .bar-b { top: 6px; }
  .bar-c { bottom: 0; }

  .hamburger-bars.open .bar-a {
    top: 6px;
    transform: rotate(45deg);
  }
  .hamburger-bars.open .bar-b {
    opacity: 0;
  }
  .hamburger-bars.open .bar-c {
    bottom: 6px;
    transform: rotate(-45deg);
  }

  /* ---- overlay menú (móvil + cuenta) ---- */
  .overlay-menu {
    pointer-events: auto;
    position: absolute;
    top: 72px;
    left: 16px;
    right: 16px;
    margin-inline: auto;
    max-width: 28rem;
    /* en pantallas bajas (móvil apaisado) el menú nunca debe salirse del
       viewport: se acota a la altura disponible y se desplaza dentro */
    max-height: calc(100dvh - 88px);
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: 18px;
    border: 1px solid rgba(23, 19, 31, 0.12);
    background: rgba(255, 253, 248, 0.98);
    backdrop-filter: blur(20px);
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    box-shadow: 0 24px 60px -24px rgba(23, 19, 31, 0.35);
  }

  /* menú de cuenta: anclado bajo el avatar (extremo derecho de la barra),
     no centrado — tarjeta compacta con cabecera, wallet y acciones. */
  .overlay-menu.account-menu {
    left: auto;
    right: clamp(12px, 3vw, 40px);
    width: min(20rem, calc(100vw - 24px));
    padding: 6px;
    gap: 4px;
    overflow: hidden;
  }

  /* ---- cabecera de identidad ---- */
  .menu-user {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 10px 12px;
    margin: 0 0 4px;
    border-bottom: 1px solid rgba(23, 19, 31, 0.08);
  }

  .overlay-menu.account-menu .avatar-lg {
    width: 44px;
    height: 44px;
    flex: none;
    border: 2px solid rgba(124, 58, 237, 0.25);
  }

  .menu-user-name {
    margin: 0 0 1px;
    font-weight: 650;
    color: var(--ink, #17131f);
    font-size: 0.92rem;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .menu-user-data p {
    margin: 0;
    color: var(--ink-3, #857d96);
    font-size: 0.78rem;
  }

  .menu-user-data {
    min-width: 0; /* permite que el email trunque con elipsis dentro del flex */
    flex: 1;
  }

  .menu-user-data .muted.small {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: block;
  }

  /* ---- fila wallet: clic para copiar ---- */
  .menu-wallet {
    display: flex;
    align-items: center;
    gap: 8px;
    width: calc(100% - 8px);
    margin: 0 4px 4px;
    padding: 8px 10px;
    border: 1px solid rgba(124, 58, 237, 0.16);
    border-radius: 10px;
    background: rgba(124, 58, 237, 0.05);
    cursor: pointer;
    text-align: left;
    transition: border-color 0.18s ease, background 0.18s ease;
  }

  .menu-wallet:hover {
    border-color: rgba(124, 58, 237, 0.4);
    background: rgba(124, 58, 237, 0.09);
  }

  .menu-wallet:focus-visible {
    outline: 2px solid var(--bar-accent, #7c3aed);
    outline-offset: 1px;
  }

  .menu-wallet-dot {
    width: 7px;
    height: 7px;
    flex: none;
    border-radius: 50%;
    background: var(--ok, #0f9d6c);
    box-shadow: 0 0 7px rgba(15, 157, 108, 0.55);
  }

  .menu-wallet-addr {
    flex: 1;
    font-size: 0.78rem;
    color: var(--ink-2, #4a4358);
    letter-spacing: 0.01em;
  }

  .menu-wallet-act {
    display: inline-flex;
    color: var(--ink-3, #857d96);
    transition: color 0.15s ease;
  }

  .menu-wallet:hover .menu-wallet-act {
    color: var(--vio-600, #7c3aed);
  }

  /* ---- acciones ---- */
  .menu-actions {
    display: flex;
    gap: 8px;
    padding: 4px 6px 6px;
  }

  .menu-actions .btn {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 38px;
    border-radius: 10px;
    font-size: 0.82rem;
    font-weight: 600;
  }

  /* cerrar sesión: tono neutro-rojizo discreto, separado del CTA principal */
  .menu-logout {
    border: 1px solid rgba(253, 164, 175, 0.4);
    background: rgba(253, 164, 175, 0.06);
    color: #c2415c;
  }

  .menu-logout:hover {
    border-color: rgba(253, 164, 175, 0.65);
    background: rgba(253, 164, 175, 0.12);
  }

  .overlay-link {
    display: block;
    width: 100%;
    min-height: 40px;
    padding: 10px 12px;
    border: 0;
    background: transparent;
    border-radius: 12px;
    font-family: inherit;
    font-weight: 500;
    font-size: 0.92rem;
    text-align: left;
    color: var(--ink, #17131f);
    text-decoration: none;
    cursor: pointer;
  }

  .overlay-link:hover {
    background: rgba(124, 58, 237, 0.08);
  }

  .overlay-link.overlay-active {
    color: var(--vio-700, #5b21b6);
    font-weight: 600;
    background: rgba(124, 58, 237, 0.08);
  }

  .overlay-cta {
    margin-top: 4px;
    border-top: 1px solid rgba(23, 19, 31, 0.1);
    border-radius: 0 0 12px 12px;
    color: var(--vio-700, #5b21b6);
  }

  .connect-error {
    pointer-events: auto;
    margin: 8px auto 0;
    width: min(49rem, calc(100vw - 2rem));
    color: var(--err, #fda4af);
  }

  .scrim {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: transparent;
    border: none;
    cursor: default;
  }

  /* ---- breakpoints ----
     Los 8 enlaces entran con holgura desde ~1100px; debajo, hamburger. */
  @media (min-width: 1100px) {
    .navlinks {
      display: flex;
    }
    .hamburger {
      display: none;
    }
    /* el menú móvil no existe en desktop */
    .overlay-menu {
      display: none;
    }
    .overlay-menu:has(.menu-user) {
      display: flex; /* el menú de cuenta sí aparece en desktop */
    }
  }

  @media (min-width: 900px) and (max-width: 1099.98px) {
    .overlay-menu {
      max-width: 22rem;
    }
  }

  @media (hover: none) {
    .pill-account,
    .google-btn,
    .hamburger {
      width: 40px;
      height: 40px;
    }
  }

  /* En pantallas muy angostas la marca no cabe junto al CTA: solo el sello */
  @media (max-width: 359.98px) {
    .brand-name {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .site-head {
      animation: none;
    }
    .bar,
    .brand-logo,
    .brand-name {
      transition: none;
    }
  }
</style>
