<script>
  /** Landing Atlas de evidencias: flujo natural y mejora progresiva.
   * Rutas de panel, verificación y onboarding conservan su lógica existente.
   */
  import { onMount } from 'svelte'
  import GlobalBackground from './lib/components/GlobalBackground.svelte'
  import NavExpand from './lib/components/NavExpand.svelte'
  import Hero from './lib/components/Hero.svelte'
  import ManifestSection from './lib/components/ManifestSection.svelte'
  import ObjectiveProtocol from './lib/components/ObjectiveProtocol.svelte'
  import EvidenceBenefits from './lib/components/EvidenceBenefits.svelte'
  import SystemOrbit from './lib/components/SystemOrbit.svelte'
  import AuthorSignature from './lib/components/AuthorSignature.svelte'
  import ProjectSection from './lib/components/ProjectSection.svelte'
  import FinalCta from './lib/components/FinalCta.svelte'
  import SceneHud from './lib/components/SceneHud.svelte'
  import RouteGate from './lib/components/RouteGate.svelte'
  import ToastStack from './lib/components/ToastStack.svelte'
  import ScrollScene from './lib/components/ScrollScene.svelte'
  import { getProfile } from './lib/api/client'
  import { OPEN_ONBOARDING } from './lib/stores/panelBus'
  import { scrollToSection } from './lib/scroll/smooth'
  import { initAtlas } from './lib/scroll/atlas'
  import { initAuth, auth } from './lib/stores/auth'
  import { initWallet } from './lib/stores/wallet'
  import { handleLinkedinCallback } from './lib/linkedin'

  let stackEl = $state(null)

  /* ===== RUTAS CANÓNICAS =====
     La URL manda, pero solo si es una ruta real. Aquí se normaliza
     todo lo que entra por la barra de direcciones, un enlace viejo o
     el botón atrás:
       · alias sin barra (#panel, #verificar…) → ruta con barra
       · módulo de panel desconocido (#/panel/foo) → #/panel
       · cualquier ruta que no existe → #inicio
     La normalización usa replaceState: no ensucia el historial. */
  const SECTIONS = new Set([
    'inicio',
    'descripcion',
    'proyecto',
    'objetivos',
    'beneficios',
    'caracteristicas',
    'desarrollador',
    'empezar',
    // destino del enlace "Saltar al contenido": no es una sección de la
    // página, pero es un ancla real y la normalización no debe tragársela.
    'contenido',
  ])
  const PANEL_MODULES = new Set(['dashboard', 'evidencias', 'certificados', 'historial', 'enviar'])

  /** Devuelve la ruta canónica para `raw`, o '' si la URL ya está bien. */
  function canonicalHash(raw) {
    if (!raw) return '' // portada limpia: se deja tal cual
    const body = raw.startsWith('#') ? raw.slice(1) : raw
    if (!body) return '#inicio'

    const mark = body.indexOf('?')
    const path = (mark >= 0 ? body.slice(0, mark) : body).replace(/^\/+/, '').replace(/\/+$/, '')
    const query = mark >= 0 ? body.slice(mark) : ''

    if (path === 'panel' || path.startsWith('panel/')) {
      const mod = path.slice('panel'.length).replace(/^\/+/, '')
      return mod && PANEL_MODULES.has(mod) ? `#/panel/${mod}` : '#/panel'
    }
    if (path === 'configurar' || path.startsWith('configurar/')) return '#/configurar'
    // La verificación NO tiene página propia: vive dentro de la landing
    // (cierre, sección #verificar). Los enlaces y QR antiguos que apuntan a
    // #/verificar?hash=… se convierten en el ancla de esa misma sección.
    if (path === 'verificar' || path.startsWith('verificar/')) return `#verificar${query}`
    if (SECTIONS.has(path)) return `#${path}`
    return '#inicio'
  }

  // El primer render ya usa la ruta canónica: entrar en #panel (sin barra)
  // pinta la puerta del panel en el primer frame, no el hero.
  let route = $state(canonicalHash(location.hash) || location.hash || '#inicio')

  // Ruta de app (vive en #/panel, con módulo opcional: #/panel/evidencias)
  // vs landing. Solo conmuta qué se renderiza.
  const isPanelHash = (h) => h === '#/panel' || h.startsWith('#/panel/')
  let isPanel = $derived(isPanelHash(route))
  // Asistente de identidad a pantalla completa, con ruta propia:
  // recargar en #/configurar retoma el paso donde quedó.
  let isOnboard = $derived(route === '#/configurar')

  /* ===== PUERTA DE RUTA =====
     #/panel y #/configurar son privadas: mientras Firebase resuelve la
     sesión no se pinta NADA del panel (ni rail, ni cabecera, ni módulos),
     y sin usuario confirmado no se monta el panel en absoluto. La URL es
     la misma; lo que cambia es que el dashboard deja de existir para un
     visitante. */
  const sessionOpen = $derived($auth.ready && Boolean($auth.user))

  onMount(() => {
    // Popup de LinkedIn: si volvimos con ?li=ok, avisamos al opener y cerramos
    // esta ventana sin montar nada más.
    if (handleLinkedinCallback()) return

    // Firebase: restaura la sesión de Google previa si existe.
    initAuth().catch((err) => console.error('[aletheia] initAuth:', err))
    // Detección silenciosa de Pali Wallet (sin popup).
    initWallet().catch((err) => console.error('[aletheia] initWallet:', err))

    // Coreografía entre escenas: vive en un efecto aparte para montarse
    // SOLO en la landing (en #/panel no hay stack de escenas).
    let anchorFrame = 0
    let anchorStop = null
    /** Lleva la URL a su forma canónica sin ensuciar el historial.
     *  Devuelve la ruta que hay que renderizar. */
    const canonicalRoute = () => {
      const canon = canonicalHash(location.hash)
      if (canon && canon !== location.hash) {
        history.replaceState(history.state, '', canon)
        return canon
      }
      return location.hash || '#inicio'
    }

    /** Deja el ancla alineada aunque la página siga creciendo por debajo de
     *  la carga (fuentes e imágenes de las escenas): mientras la altura del
     *  documento cambie, se vuelve a alinear. Se detiene al estabilizarse,
     *  al terminar la carga o si la persona empieza a desplazarse. */
    function followAnchor(id) {
      if (anchorStop) anchorStop()
      cancelAnimationFrame(anchorFrame)

      const started = performance.now()
      let lastHeight = -1
      let lastChange = performance.now()
      let stopped = false

      const onUserScroll = () => stop()
      const stop = () => {
        if (stopped) return
        stopped = true
        cancelAnimationFrame(anchorFrame)
        window.removeEventListener('wheel', onUserScroll, true)
        window.removeEventListener('touchstart', onUserScroll, true)
        window.removeEventListener('keydown', onUserScroll, true)
        if (anchorStop === stop) anchorStop = null
      }
      anchorStop = stop
      window.addEventListener('wheel', onUserScroll, true)
      window.addEventListener('touchstart', onUserScroll, true)
      window.addEventListener('keydown', onUserScroll, true)

      const step = () => {
        if (stopped) return
        const el = document.getElementById(id)
        if (!el) return stop()

        const h = document.documentElement.scrollHeight
        if (h !== lastHeight) {
          lastHeight = h
          lastChange = performance.now()
          scrollToSection(el, true)
        }

        const now = performance.now()
        const growing = now - lastChange < 500
        const loading = document.readyState !== 'complete'
        if ((growing || loading) && now - started < 8000) {
          anchorFrame = requestAnimationFrame(step)
        } else {
          scrollToSection(el, true) // alineación final
          stop()
        }
      }
      anchorFrame = requestAnimationFrame(step)
    }

    const onHash = () => {
      const wasApp = route.startsWith('#/')
      route = canonicalRoute()
      if (anchorStop) anchorStop()
      cancelAnimationFrame(anchorFrame)
      // El ancla es la ruta sin query: #verificar?hash=… lleva a #verificar.
      const id = route.slice(1).split('?')[0]
      const target = id && !id.includes('/') ? document.getElementById(id) : null
      if (!target) {
        if (route.startsWith('#/')) window.scrollTo({ top: 0, behavior: 'instant' })
        return
      }
      scrollToSection(target, wasApp)
      followAnchor(id)
    }
    onHash()
    window.addEventListener('hashchange', onHash)
    const openOnboarding = () => {
      sessionStorage.removeItem(ONBOARD_KEY)
      location.hash = '#/configurar'
    }
    window.addEventListener(OPEN_ONBOARDING, openOnboarding)
    return () => {
      if (anchorStop) anchorStop()
      cancelAnimationFrame(anchorFrame)
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener(OPEN_ONBOARDING, openOnboarding)
    }
  })

  // Un motor de movimiento; desmontaje al salir de la landing.
  $effect(() => {
    if (isPanel || isOnboard || !stackEl) return
    return initAtlas(stackEl)
  })

  /* ===== Sesión ↔ ruta =====
     La sesión decide el destino, pero SOLO en transiciones explícitas:
     el primer settle de Firebase (restauración de sesión al cargar la
     página) no mueve a nadie — respeta dónde entró el visitante.
       · Cerrar sesión estando en #/panel → expulsado a la landing
         (REEMPLAZA el entry del historial: atrás no reabre el panel).
       · Iniciar sesión (desde donde sea) → mandado al panel.
       · Sin sesión, #/panel y #/configurar NO se pintan: los cubre
         RouteGate en el render. La URL se conserva (nada de rebotes) y
         el panel ni siquiera se monta, así que no hay datos ni shell.

     Comparación por UID: Firebase puede emitir objetos User distintos
     para el mismo usuario (refresh de token); uid es estable. */
  let authSettled = false
  let prevUid = null

  const ONBOARD_KEY = 'aletheia:onboarding-dismissed'

  /** Perfil incompleto: falta lo esencial para mostrarse al mundo. */
  function needsOnboarding(p) {
    return !p || !p.nombre || !p.titulo || !p.bio
  }

  /**
   * Abre el asistente si el perfil está incompleto.
   * Si la API falla (token a medias, red), MEJOR guiar que dejarlo perdido.
   */
  function maybeOnboard() {
    return getProfile()
      .then((p) => {
        if (needsOnboarding(p)) {
          location.hash = '#/configurar'
          return true
        }
        // perfil completo y colgado en #/configurar → al panel
        if (location.hash === '#/configurar') location.hash = '#/panel'
        return false
      })
      .catch(() => {
        location.hash = '#/configurar'
        return true
      })
  }

  function kickToLanding() {
    // reemplaza el entry del historial: atrás NO reabre el panel.
    // OJO: si location.hash ya era '#inicio', asignarlo no dispara
    // hashchange — la pipeline (route/render) se dispara A MANO.
    history.replaceState(history.state, '', '#inicio')
    if (location.hash === '#inicio') {
      route = '#inicio' // pipeline a mano
      window.scrollTo(0, 0)
    } else {
      location.hash = '#inicio' // hashchange normal
    }
  }

  $effect(() => {
    const ready = $auth.ready
    const user = $auth.user
    if (!ready) return
    const uid = user?.uid ?? null
    if (!authSettled) {
      // primer settle: fija el punto de partida. Si entró sin sesión a una
      // ruta privada, RouteGate la cubre; no se redirige ni se pinta el panel.
      authSettled = true
      prevUid = uid
      // Sesión restaurada con perfil incompleto → asistente paso a paso.
      if (uid) maybeOnboard()
      return
    }
    if (prevUid === uid) return
    const wasSignedIn = Boolean(prevUid)
    prevUid = uid
    if (wasSignedIn && !uid) {
      // cerró sesión: fuera del panel, a la landing (entry reemplazado)
      // y se olvida la omisión del asistente (el próximo login lo reofrece).
      sessionStorage.removeItem(ONBOARD_KEY)
      kickToLanding()
    } else if (!wasSignedIn && uid) {
      // inició sesión: si el perfil está incompleto, guía paso a paso en
      // modal; si ya está completo, va directo al panel — conservando el
      // módulo que la persona estaba intentando abrir (p. ej. Certificados).
      maybeOnboard().then((opened) => {
        if (!opened && !isPanelHash(location.hash)) location.hash = '#/panel'
      })
    }
  })
</script>

<style>
</style>

<GlobalBackground />
{#if !isPanel && !isOnboard}
  <NavExpand />
{/if}
{#if !isPanel && !isOnboard}
  <SceneHud />
{/if}

{#if isPanel}
  {#if !sessionOpen}
    <!-- Puerta: el panel no existe sin sesión confirmada. -->
    <RouteGate route="panel" />
  {:else}
    {#await import('./lib/components/Panel.svelte')}
      <!-- sin pantalla intermedia: el skeleton de carga es el del módulo -->
      <!-- svelte-ignore block_empty -->
    {:then module}
      <module.default />
    {:catch}
      <p class="route-loading" role="alert">No se pudo cargar el panel. Recarga la página para reintentar.</p>
    {/await}
  {/if}
{:else if isOnboard}
  {#if !sessionOpen}
    <RouteGate route="configurar" />
  {/if}
  <!-- pantalla de asistente a pantalla completa; el fondo de la landing queda debajo -->
{:else}
  <a class="skip-link" href="#contenido">Saltar al contenido</a>
  <main id="contenido" tabindex="-1" bind:this={stackEl} class="lp atlas">
  <!-- 00 · Aparición: el único escenario sin suelo propio (muestra el papel) -->
  <ScrollScene id="inicio" num="00" isHero={true}>
    <Hero />
  </ScrollScene>

  <!-- 01 · La mesa de trabajo: evidencia dispersa -->
  <ScrollScene id="descripcion" num="01">
    <ManifestSection />
  </ScrollScene>

  <!-- 02 · La línea de producción: 4 fases -->
  <ScrollScene id="proyecto" num="02">
    <ProjectSection />
  </ScrollScene>

  <!-- 03 · El tablero de mando: 5 objetivos -->
  <ScrollScene id="objetivos" num="03">
    <ObjectiveProtocol />
  </ScrollScene>

  <!-- 04 · La credencial viva: 6 garantías -->
  <ScrollScene id="beneficios" num="04">
    <EvidenceBenefits />
  </ScrollScene>

  <!-- 05 · El tablero de instrumentos: bento grid -->
  <ScrollScene id="caracteristicas" num="05">
    <SystemOrbit />
  </ScrollScene>

  <!-- 06 · El cierre de obra: firma del autor -->
  <ScrollScene id="desarrollador" num="06">
    <AuthorSignature />
  </ScrollScene>

  <!-- 07 · El llamado: CTA + FAQ -->
  <ScrollScene id="empezar" num="07">
    <FinalCta />
  </ScrollScene>
  </main>
{/if}

<ToastStack />
{#if isOnboard && sessionOpen}
  {#await import('./lib/components/OnboardingModal.svelte')}
    <!-- svelte-ignore block_empty -->
  {:then module}
  <module.default
    onClose={() => {
      sessionStorage.setItem(ONBOARD_KEY, '1')
      sessionStorage.removeItem('aletheia:onboarding-progress')
      location.hash = '#/panel'
    }}
    onFinish={() => {
      sessionStorage.setItem(ONBOARD_KEY, '1')
      sessionStorage.removeItem('aletheia:onboarding-progress')
      location.hash = '#/panel'
    }}
  />
  {:catch}
    <p class="route-loading" role="alert">No se pudo cargar el asistente. Recarga la página para reintentar.</p>
  {/await}
{/if}
