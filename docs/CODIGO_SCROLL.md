# Código completo del rediseño

Archivos íntegros de la implementación dentro del proyecto Aletheia. Los módulos de negocio y estilos base existentes siguen en el repositorio. Instalación, estructura y pruebas: [SCROLL_ATLAS.md](SCROLL_ATLAS.md). No contiene credenciales ni variables de entorno.

## package.json

```json
{
  "name": "aletheia",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "description": "DApp educativa en Svelte: Pali Wallet + Ethers.js sobre una red de prueba",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "check": "svelte-check --tsconfig ./jsconfig.json"
  },
  "devDependencies": {
    "@sveltejs/vite-plugin-svelte": "^6.2.1",
    "@types/qrcode": "^1.5.6",
    "@types/three": "^0.187.0",
    "ethers": "^6.15.0",
    "svelte": "^5.39.5",
    "svelte-check": "^4.1.7",
    "vite": "^7.1.9"
  },
  "dependencies": {
    "@fontsource/geist-mono": "^5.3.0",
    "@fontsource/geist-sans": "^5.3.0",
    "firebase": "^12.19.0",
    "gsap": "^3.15.0",
    "lenis": "^1.3.27",
    "qrcode": "^1.5.4",
    "three": "^0.187.0"
  }
}
```

## index.html

```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/png" href="/aletheia-logo.png" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta
      name="description"
      content="Aletheia — identidad profesional descentralizada: evidencias, huellas SHA-256 verificables y certificación on-chain."
    />
    <meta name="theme-color" content="#f6f3ec" />
    <title>Aletheia — Identidad profesional verificable</title>
  </head>
  <body>
    <div id="app"></div>
    <noscript>
      <main style="max-width:65ch;margin:4rem auto;padding:1.5rem;font-family:system-ui;color:#17131f;background:#f6f3ec">
        <h1 style="color:inherit">Aletheia: tu talento, con evidencia.</h1>
        <p>Reúne proyectos, certificaciones y logros. Revisa sus datos, genera una huella SHA-256 y elige qué registrar en la red de prueba Polygon Amoy.</p>
        <p>La huella permite comprobar integridad; no demuestra por sí sola la veracidad del contenido.</p>
        <p>Activa JavaScript para acceder al perfil y consultar una huella en la aplicación.</p>
      </main>
    </noscript>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

## src/App.svelte

```svelte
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
  import ToastStack from './lib/components/ToastStack.svelte'
  import ScrollScene from './lib/components/ScrollScene.svelte'
  import { getProfile } from './lib/api/client'
  import { OPEN_ONBOARDING } from './lib/stores/panelBus'
  import { scrollToSection } from './lib/scroll/smooth'
  import { initAtlas } from './lib/scroll/atlas'
  import { initAuth, auth } from './lib/stores/auth'
  import { initWallet } from './lib/stores/wallet'
  import { handleLinkedinCallback } from './lib/linkedin'

  let route = $state(location.hash)
  let stackEl = $state(null)
  // Ruta de app (vive en #/panel) vs landing. Solo conmuta qué se renderiza.
  let isPanel = $derived(route === '#/panel')
  let isVerify = $derived(route.startsWith('#/verificar'))
  // Asistente de identidad a pantalla completa, con ruta propia:
  // recargar en #/configurar retoma el paso donde quedó.
  let isOnboard = $derived(route === '#/configurar')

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
    const onHash = () => {
      const wasApp = route.startsWith('#/')
      route = location.hash
      cancelAnimationFrame(anchorFrame)
      anchorFrame = requestAnimationFrame(() => {
        const id = route.slice(1)
        const target = id && !id.includes('/') ? document.getElementById(id) : null
        if (target) scrollToSection(target, wasApp)
        else if (route.startsWith('#/')) window.scrollTo({ top: 0, behavior: 'instant' })
      })
    }
    onHash()
    window.addEventListener('hashchange', onHash)
    const openOnboarding = () => {
      sessionStorage.removeItem(ONBOARD_KEY)
      location.hash = '#/configurar'
    }
    window.addEventListener(OPEN_ONBOARDING, openOnboarding)
    return () => {
      cancelAnimationFrame(anchorFrame)
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener(OPEN_ONBOARDING, openOnboarding)
    }
  })

  // Un motor de movimiento; desmontaje al salir de la landing.
  $effect(() => {
    if (isPanel || isVerify || isOnboard || !stackEl) return
    return initAtlas(stackEl)
  })

  /* ===== Sesión ↔ ruta =====
     La sesión decide el destino, pero SOLO en transiciones explícitas:
     el primer settle de Firebase (restauración de sesión al cargar la
     página) no mueve a nadie — respeta dónde entró el visitante.
       · Cerrar sesión estando en #/panel → expulsado a la landing
         (REEMPLAZA el entry del historial: atrás no reabre el panel).
       · Iniciar sesión (desde donde sea) → mandado al panel.
       · Regla PERMANENTE: sin sesión, #/panel expulsa a #inicio — cubre
         el botón atrás del navegador (popstate dispara hashchange).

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
      // primer settle: fija el punto de partida y aplica la regla panel↔sesión
      authSettled = true
      prevUid = uid
      // SIN SESIÓN NO HAY PANEL: si restauró (o entró) sobre #/panel a oscuras,
      // expulsa — el visitante legítimo (con sesión) no se mueve.
      if (!uid && (location.hash === '#/panel' || location.hash === '#/configurar')) kickToLanding()
      // Sesión restaurada con perfil incompleto → asistente paso a paso.
      if (uid) maybeOnboard()
      return
    }
    /* GUARDIA PERMANENTE: sin sesión no hay panel ni asistente (atrás/popstate) */
    if (!uid && (location.hash === '#/panel' || location.hash === '#/configurar')) {
      kickToLanding()
      prevUid = null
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
      // modal; si ya está completo, va directo al panel.
      maybeOnboard().then((opened) => {
        if (!opened) location.hash = '#/panel'
      })
    }
  })
</script>

<GlobalBackground />
{#if !isPanel && !isVerify && !isOnboard}
  <NavExpand />
{/if}
{#if !isPanel && !isVerify && !isOnboard}
  <SceneHud />
{/if}

{#if isPanel}
  {#await import('./lib/components/Panel.svelte')}
    <p class="route-loading" role="status">Cargando tu panel…</p>
  {:then module}
    <module.default />
  {:catch}
    <p class="route-loading" role="alert">No se pudo cargar el panel. Recarga la página para reintentar.</p>
  {/await}
{:else if isVerify}
  {#await import('./lib/components/VerifyPage.svelte')}
    <p class="route-loading" role="status">Cargando verificación…</p>
  {:then module}
    <module.default />
  {:catch}
    <p class="route-loading" role="alert">No se pudo cargar la verificación. Recarga la página para reintentar.</p>
  {/await}
{:else if isOnboard}
  <!-- pantalla de asistente a pantalla completa; el fondo de la landing queda debajo -->
{:else}
  <a class="skip-link" href="#contenido">Saltar al contenido</a>
  <main id="contenido" tabindex="-1" bind:this={stackEl} class="lp atlas">
  <!-- 00 · Aparición: el único escenario sin suelo propio (muestra el papel) -->
  <ScrollScene id="inicio" num="00" isHero={true} next="descripcion" bridge="Primero, reunamos las piezas.">
    <Hero />
  </ScrollScene>

  <!-- 01 · La mesa de trabajo: evidencia dispersa -->
  <ScrollScene id="descripcion" num="01" next="proyecto" bridge="De la evidencia a una huella.">
    <ManifestSection />
  </ScrollScene>

  <!-- 02 · La línea de producción: 4 fases -->
  <ScrollScene id="proyecto" num="02" next="objetivos" bridge="Un proceso con decisiones tuyas.">
    <ProjectSection />
  </ScrollScene>

  <!-- 03 · El tablero de mando: 5 objetivos -->
  <ScrollScene id="objetivos" num="03" next="beneficios" bridge="Qué puedes comprobar con una huella.">
    <ObjectiveProtocol />
  </ScrollScene>

  <!-- 04 · La credencial viva: 6 garantías -->
  <ScrollScene id="beneficios" num="04" next="caracteristicas" bridge="Lo disponible hoy. Lo que viene después.">
    <EvidenceBenefits />
  </ScrollScene>

  <!-- 05 · El tablero de instrumentos: bento grid -->
  <ScrollScene id="caracteristicas" num="05" next="desarrollador" bridge="Conoce a quien construye Aletheia.">
    <SystemOrbit />
  </ScrollScene>

  <!-- 06 · El cierre de obra: firma del autor -->
  <ScrollScene id="desarrollador" num="06" next="empezar" bridge="Tu primera evidencia es el siguiente paso.">
    <AuthorSignature />
  </ScrollScene>

  <!-- 07 · El llamado: CTA + FAQ -->
  <ScrollScene id="empezar" num="07">
    <FinalCta />
  </ScrollScene>
  </main>
{/if}

<ToastStack />
{#if isOnboard}
  {#await import('./lib/components/OnboardingModal.svelte')}
    <p class="route-loading" role="status">Preparando tu identidad…</p>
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
```

## src/main.js

```javascript
﻿import { mount } from 'svelte'
// Geist Sans + Geist Mono (autoalojadas, sin Google Fonts)
import '@fontsource/geist-sans/400.css'
import '@fontsource/geist-sans/500.css'
import '@fontsource/geist-sans/600.css'
import '@fontsource/geist-sans/700.css'
import '@fontsource/geist-mono/400.css'
import '@fontsource/geist-mono/500.css'
import './styles/base.css'
import 'lenis/dist/lenis.css'
import './styles/landing.css'
import './styles/atlas.css'
import App from './App.svelte'

const target = document.getElementById('app')

if (!target) {
  throw new Error('No se encontró el contenedor #app para montar Aletheia.')
}

const app = mount(App, { target })

export default app
```

## src/styles/atlas.css

```css
/* Atlas: flujo natural, contraste editorial y profundidad localizada. */
html { scroll-behavior: auto; scrollbar-width: thin; scrollbar-color: #8b5cf6 #f6f3ec; }
::-webkit-scrollbar { display: block; width: 10px; height: 10px; }
::-webkit-scrollbar-thumb { background: #8b5cf6; border-radius: 10px; }
::-webkit-scrollbar-track { background: #f6f3ec; }
.lp.atlas { --ink-3: #665e76; }
.skip-link { position: fixed; top: 12px; left: 16px; z-index: 2000; padding: 12px 20px; background: #17131f; color: white; transform: translateY(-180%); }
.skip-link:focus { transform: none; color: white; }
.lp.atlas :is(a, button, summary):focus-visible { outline: 3px solid #7c3aed; outline-offset: 5px; }
.lp.atlas .lp-btn-solid { color: #fffdf8; }
.lp.atlas .lp-btn-solid:hover { color: white; }
.lp.atlas .lp-btn-paper { color: #17131f; }
.lp.atlas :is(.finale-title, .author-name, .cta-title) { color: #f6f3ec; }
.lp.atlas :is(.hero-visual, .cred-stage, .cred-halo, .cred-ring, .cred-sheen, .seal-ring, .chip, .mq-track, .cue-ring, .cue-ring svg, .cred-live i, .cred-stamp, .ht-inner, .hero-kicker, .hero-sub, .hero-cta, .hero-proof) { animation: none; }
.lp.atlas .hero-visual { clip-path: none; overflow: visible; }
.lp.atlas .ht-inner { transform: none; opacity: 1; }
.lp.atlas .hero :is(.hero-kicker, .hero-sub, .hero-cta, .hero-proof, .chip, .cred-stamp) { opacity: 1; }
.lp.atlas .cred-stage { transform: none; }
.lp.atlas .cred-card { z-index: 1; }
.lp.atlas .hero-copy { z-index: 3; }
.lp.atlas .hero-visual { z-index: 2; }
.lp.atlas .hero-title { font-size: clamp(3.2rem, 5.3vw, 5.6rem); letter-spacing: -.065em; }
.lp.atlas .hero-sub { max-width: 43ch; }
.lp.atlas .hero-marquee { pointer-events: none; }
.lp.atlas :is(.desk-bot img, .ctrl-bot, .deck-bot, .syswin-body img, .finale-bot, .cta-bot) { animation: none; }
.lp.atlas :is(.iv, .iv.in, .iv.iv-blur) { opacity: 1; transform: none; filter: none; transition: none; }
/* Las ilustraciones mantienen sus archivos y aspecto; su contenedor es el plano móvil. */
.lp.atlas [data-depth] { transition: none; }
.lp.atlas .sw-panel { max-height: none; opacity: 1; padding-top: 12px; }
.lp.atlas .switch { min-height: 128px; }
.lp.atlas .reading { min-height: 350px; }
.lp.atlas .sw-panel, .lp.atlas .faq-a, .lp.atlas .faq-a p { transition: opacity .25s ease; }
.lp.atlas *, .lp.atlas *::before, .lp.atlas *::after { transition-property: transform, opacity; }
.lp.atlas .hero-visual { min-width: 0; }
.lp.atlas .finale { overflow: clip; }
.lp.atlas .finale-bot { opacity: .35; }
.lp.atlas .cta-bot { opacity: .35; }
.lp.atlas .faq { position: relative; z-index: 1; }
.lp.atlas .cta-title em { color: #c4b5fd; }
html[data-motion="off"] .lp *, html[data-motion="off"] .lp *::before,
html[data-motion="off"] .lp *::after { animation: none !important; transition: none !important; }
html[data-motion="off"] .gb-blob { animation: none; }
@media (max-width: 900px), (hover: none), (prefers-reduced-motion: reduce) {
  .lp.atlas *, .lp.atlas *::before, .lp.atlas *::after { animation: none !important; }
  .lp.atlas .hero-title { font-size: clamp(3rem, 10vw, 5.5rem); }
  .lp.atlas .reading { min-height: 370px; }
  .lp.atlas .hero-visual { clip-path: none; }
  .lp.atlas .hero { overflow: clip; }
}
@media (prefers-reduced-motion: reduce) {
  .lp.atlas *, .lp.atlas *::before, .lp.atlas *::after { transition: none !important; }
}

.lp.atlas *, .lp.atlas *::before, .lp.atlas *::after { animation: none !important; }
.lp.atlas [hidden] { display: none !important; }
.lp.atlas .hero :is(.cred-stamp, .chip) { transform: none; }
.lp.atlas .skill-fill { transform: scaleX(1); }

.lp.atlas .benefit-selector { display: flex; flex-wrap: wrap; gap: 8px; margin: 30px 0 38px; }
.lp.atlas .benefit-selector button { min-height: 44px; padding: 10px 14px; background: var(--card); border: 1px solid var(--line-strong); border-radius: 8px; color: var(--ink-2); font: .67rem var(--font-mono); cursor: pointer; }
.lp.atlas .benefit-selector button[aria-pressed="true"] { background: var(--ink); color: var(--paper); }
.lp.atlas .sw-panel, .lp.atlas .switch.is-on .sw-panel { max-height: none; }
.lp.atlas .card { filter: none; }
@media (max-width: 900px) { .lp.atlas .desk-papers { opacity: .15; } .lp.atlas .deck { height: auto; min-height: 230px; } .lp.atlas .card:not(.is-active) { display: none; } }
@media (min-width: 901px) { .lp.atlas .deck-stage { padding-bottom: 50px; } }

@media (max-width: 900px) { .lp.atlas .hero-copy { order: 0; } .lp.atlas .hero-visual { order: 1; margin-top: 16px; } }

.route-loading { margin: 15vh auto; padding: 24px; color: #17131f; background: #fffdf8; border-radius: 12px; }
```

## src/lib/scroll/config.ts

```typescript
/** Controles del recorrido Atlas. Distancias en px; tiempos en segundos. */
export const ATLAS = {
  desktopQuery: '(min-width: 901px) and (min-height: 620px) and (hover: hover) and (pointer: fine)',
  smoothDuration: 0.9,
  wheelMultiplier: 0.9,
  scrub: 0.55,
  backgroundTravel: 44,
  middleTravel: 78,
  foregroundTravel: 115,
  revealDuration: 0.8,
  wordStagger: 0.065,
  ease: 'power2.out',
  pixelRatio: 1.5,
  particleCount: 96,
}
```

## src/lib/scroll/atlas.ts

```typescript
import { gsap, ScrollTrigger } from './scene'
import { SplitText } from 'gsap/SplitText'
import { ATLAS } from './config'
import { initSmoothWheel } from './smooth'

gsap.registerPlugin(SplitText)

/** Contenido visible por defecto; las animaciones solo escriben transform/opacity. */
export function initAtlas(root: HTMLElement) {
  const desktop = matchMedia(ATLAS.desktopQuery)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let disposed = false
  let cleanup = () => {}
  let refreshFrame = 0
  function setup() {
    cleanup()
    const enabled = !reduced.matches && document.documentElement.dataset.motion !== 'off'
    root.dataset.motion = enabled ? 'on' : 'off'
    if (!enabled) { cleanup = () => {}; return }
    const splits: SplitText[] = []
    const stopSmooth = desktop.matches ? initSmoothWheel() : () => {}
    const context = gsap.context(() => {
      if (!desktop.matches) return
      root.querySelectorAll<HTMLElement>('[data-depth]').forEach((node) => {
        const travel = node.dataset.depth === 'back' ? ATLAS.backgroundTravel
          : node.dataset.depth === 'front' ? ATLAS.foregroundTravel : ATLAS.middleTravel
        gsap.fromTo(node, { y: travel / 2 }, {
          y: -travel / 2, ease: 'none',
          scrollTrigger: { trigger: node.closest('.scene'), start: 'top bottom', end: 'bottom top', scrub: ATLAS.scrub },
        })
      })
      root.querySelectorAll<HTMLElement>('.bridge-line i').forEach((node) => {
        gsap.fromTo(node, { scaleX: 0 }, { scaleX: 1, ease: 'none',
          scrollTrigger: { trigger: node.closest('.chapter-bridge'), start: 'top 90%', end: 'top 35%', scrub: true },
        })
      })
      // Palabras reales y etiqueta accesible automática; nunca partimos enlaces.
      root.querySelectorAll<HTMLElement>('[data-split], .scene h2').forEach((node) => {
        const split = SplitText.create(node, { type: 'words', aria: 'auto' })
        splits.push(split)
        gsap.from(split.words, {
          y: 28, opacity: 0, duration: ATLAS.revealDuration, stagger: ATLAS.wordStagger,
          ease: ATLAS.ease, scrollTrigger: { trigger: node, start: 'top 92%', once: true },
        })
      })
    }, root)
    cleanup = () => { stopSmooth(); context.revert(); splits.forEach((split) => split.revert()) }
    ScrollTrigger.refresh()
  }
  // Medir fuera de los frames de scroll. Cubre FAQ, fuentes y cambios de tamaño.
  const refresh = () => {
    cancelAnimationFrame(refreshFrame)
    refreshFrame = requestAnimationFrame(() => { if (!disposed) ScrollTrigger.refresh() })
  }
  const resize = new ResizeObserver(refresh)
  resize.observe(root)
  desktop.addEventListener('change', setup)
  reduced.addEventListener('change', setup)
  window.addEventListener('atlas-motion', setup)
  setup()
  document.fonts.ready.then(() => { if (!disposed) { setup(); refresh() } })
  return () => {
    disposed = true
    cleanup()
    resize.disconnect()
    cancelAnimationFrame(refreshFrame)
    desktop.removeEventListener('change', setup)
    reduced.removeEventListener('change', setup)
    window.removeEventListener('atlas-motion', setup)
  }
}
```

## src/lib/scroll/smooth.ts

```typescript
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './scene'
import { ATLAS } from './config'
let current: Lenis | null = null
/** Un reloj compartido. Los diálogos mantienen su desplazamiento nativo. */
export function initSmoothWheel(): () => void {
  const lenis = new Lenis({ autoRaf: false, duration: ATLAS.smoothDuration,
    wheelMultiplier: ATLAS.wheelMultiplier, smoothWheel: true, syncTouch: false, anchors: false,
    prevent: (node) => Boolean(node.closest('[role="dialog"], [data-lenis-prevent]')),
  })
  current = lenis
  const tick = (seconds: number) => lenis.raf(seconds * 1000)
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(tick)
  const visibility = () => document.hidden ? lenis.stop() : lenis.start()
  document.addEventListener('visibilitychange', visibility)
  return () => {
    document.removeEventListener('visibilitychange', visibility)
    gsap.ticker.remove(tick)
    lenis.off('scroll', ScrollTrigger.update)
    lenis.destroy()
    if (current === lenis) current = null
  }
}
/** Anclas, teclado y navegación comparten el destino. */
export function scrollToSection(target: HTMLElement, immediate = false) {
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 76)
  if (current) current.scrollTo(top, { immediate })
  else window.scrollTo({ top, behavior: 'instant' })
}
```

## src/lib/scroll/evidence-field.ts

```typescript
import * as THREE from 'three'
import { ATLAS } from './config'

/** Partículas de evidencia: render a demanda, sin bucle cuando el scroll se detiene. */
export function createEvidenceField(host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, ATLAS.pixelRatio))
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.append(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 30)
  camera.position.z = 7
  const group = new THREE.Group()
  scene.add(group)
  const points = new Float32Array(ATLAS.particleCount * 3)
  for (let i = 0; i < ATLAS.particleCount; i++) {
    const angle = i * 2.39996
    const radius = 1.25 + (i % 13) / 13
    points[i * 3] = Math.cos(angle) * radius
    points[i * 3 + 1] = Math.sin(angle) * radius
    points[i * 3 + 2] = Math.sin(i * .6) * .8
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(points, 3))
  const material = new THREE.PointsMaterial({ color: 0x7c3aed, size: .037, transparent: true, opacity: .55 })
  group.add(new THREE.Points(geometry, material))
  const ringGeometry = new THREE.TorusGeometry(1.8, .006, 3, 96)
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: .2 })
  const ring = new THREE.Mesh(ringGeometry, ringMaterial)
  ring.rotation.x = .65
  group.add(ring)
  let visible = false
  let disposed = false
  let frame = 0
  const render = () => {
    if (disposed || !visible || document.hidden || frame) return
    frame = requestAnimationFrame(() => { frame = 0; if (!disposed && visible && !document.hidden) renderer.render(scene, camera) })
  }
  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect
    if (!width || !height) return
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    render()
  })
  resize.observe(host)
  const visibility = () => render()
  document.addEventListener('visibilitychange', visibility)
  // Una pérdida de contexto vuelve al adorno CSS sin romper la página.
  const lost = (event: Event) => { event.preventDefault(); visible = false; renderer.domElement.style.opacity = '0' }
  renderer.domElement.addEventListener('webglcontextlost', lost)
  return {
    visible(value: boolean) { visible = value; if (!value) { cancelAnimationFrame(frame); frame = 0 } else render() },
    progress(value: number) { group.rotation.y = value * .8; group.rotation.z = value * .3; render() },
    destroy() {
      disposed = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      renderer.domElement.removeEventListener('webglcontextlost', lost)
      geometry.dispose(); material.dispose(); ringGeometry.dispose(); ringMaterial.dispose()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
```

## src/lib/components/EvidenceField.svelte

```svelte
<script lang="ts">
  import { onMount } from 'svelte'
  import { ScrollTrigger } from '../scroll/scene'
  import { ATLAS } from '../scroll/config'
  let host: HTMLDivElement
  onMount(() => {
    const desktop = matchMedia(ATLAS.desktopQuery)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let generation = 0
    let cleanup = () => {}
    function setup() {
      cleanup()
      cleanup = () => {}
      const version = ++generation
      if (!desktop.matches || reduced.matches || document.documentElement.dataset.motion === 'off') return
      const connection = (navigator as Navigator & { connection?: { saveData: boolean } }).connection
      if (connection?.saveData) return
      let field: ReturnType<typeof import('../scroll/evidence-field').createEvidenceField> | undefined
      let trigger: ReturnType<typeof ScrollTrigger.create> | undefined
      let loading = false
      let visible = false
      const observer = new IntersectionObserver(async ([entry]) => {
        visible = entry.isIntersecting
        field?.visible(visible)
        if (!visible || field || loading) return
        loading = true
        try {
          const { createEvidenceField } = await import('../scroll/evidence-field')
          if (version !== generation) return
          field = createEvidenceField(host)
          field.visible(visible)
          trigger = ScrollTrigger.create({ trigger: host.closest('.scene'), start: 'top top', end: 'bottom top',
            onUpdate: (self) => field?.progress(self.progress), onRefresh: (self) => field?.progress(self.progress) })
        } catch { /* WebGL no disponible: el halo CSS sigue visible. */ }
      })
      observer.observe(host)
      cleanup = () => { observer.disconnect(); trigger?.kill(); field?.destroy() }
    }
    setup()
    desktop.addEventListener('change', setup)
    reduced.addEventListener('change', setup)
    window.addEventListener('atlas-motion', setup)
    return () => {
      generation++; cleanup()
      desktop.removeEventListener('change', setup)
      reduced.removeEventListener('change', setup)
      window.removeEventListener('atlas-motion', setup)
    }
  })
</script>
<div class="evidence-field" bind:this={host} aria-hidden="true"></div>
<style>
  .evidence-field { position: absolute; inset: -20%; pointer-events: none; z-index: 0; }
  .evidence-field :global(canvas) { display: block; width: 100%; height: 100%; }
  @media (max-width: 900px), (prefers-reduced-motion: reduce), (hover: none) { .evidence-field { display: none; } }
</style>
```

## src/lib/components/Hero.svelte

```svelte
<script>
  import Icon from './Icon.svelte'
  import EvidenceField from './EvidenceField.svelte'
  const CHIPS = [
    { label: 'Tu evidencia, reunida', icon: 'sparkle', x: -6, y: 42, d: 0 },
    { label: 'Huellas SHA-256', icon: 'fingerprint', x: 74, y: -3, d: 0.08 },
    { label: 'Registro en red de prueba', icon: 'blocks', x: -5, y: 64, d: 0.16 },
    { label: 'Tú eliges qué certificar', icon: 'shield', x: 55, y: 72, d: 0.24 },
  ]
</script>

<section class="hero" id="inicio-hero">
  <!-- --- Grano del taller --- -->
  <div class="hero-grain" data-depth="back" aria-hidden="true"></div>

  <!-- --- Copy editorial --- -->
  <div class="hero-copy">
    <p class="hero-kicker">Identidad profesional descentralizada</p>

    <h1 class="hero-title" data-split>
      <span class="ht-line"><span class="ht-inner">Tu talento.</span></span>
      <span class="ht-line"><span class="ht-inner ht-accent">Con evidencia.</span></span>
      <span class="ht-line"><span class="ht-inner">A tu nombre.</span></span>
    </h1>

    <p class="hero-sub">
      Reúne tus proyectos, certificaciones y logros en un mismo lugar.
      <strong>Elige qué certificar</strong> y comparte una huella que cualquiera pueda consultar.
    </p>

    <div class="hero-cta">
      <a class="lp-btn lp-btn-solid" href="#/panel" data-open-profile>
        Empezar con mi evidencia
        <Icon name="arrow" size={17} />
      </a>
      <a class="lp-btn lp-btn-line" href="#/verificar">
        Verificar una huella
      </a>
    </div>

    <div class="hero-proof" aria-label="Garantías del flujo">
      <span class="proof-item"><i class="proof-dot" aria-hidden="true"></i>Acceso con Google</span>
      <span class="proof-sep" aria-hidden="true"></span>
      <span class="proof-item"><i class="proof-dot" aria-hidden="true"></i>Tus archivos fuera de la cadena</span>
      <span class="proof-sep" aria-hidden="true"></span>
      <span class="proof-item"><i class="proof-dot" aria-hidden="true"></i>Verificación pública</span>
    </div>
  </div>

  <!-- --- La credencial --- -->
  <div class="hero-visual" data-depth="mid">
    <div class="cred-stage" >
      <EvidenceField />
      <span class="cred-halo" aria-hidden="true"></span>
      <span class="cred-ring" aria-hidden="true"></span>

      <div class="cred-card">
        <header class="cred-head">
          <span class="cred-brand">Aletheia ID</span>
          <span class="cred-num">#0042</span>
        </header>

        <div class="cred-body">
          <img class="cred-bot" src="/bots/bot-wave.png" alt="Mascota de Aletheia saludando" width="333" height="560" />
        </div>

        <footer class="cred-foot">
          <span class="cred-fp"><Icon name="fingerprint" size={13} /></span>
          <span class="cred-hash">9f2c…a41e</span>
          <span class="cred-live"><i aria-hidden="true"></i>Ejemplo visual</span>
        </footer>

        <!-- barrido holográfico -->
        <span class="cred-sheen" aria-hidden="true"></span>
        <span class="cred-stamp" aria-hidden="true">Muestra</span>
      </div>

      <!-- sello circular giratorio (texto sobre path, misma fuente) -->
      <div class="seal" aria-hidden="true">
        <svg class="seal-ring" viewBox="0 0 100 100">
          <defs>
            <path id="seal-circ" d="M 50,50 m -36,0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0" />
          </defs>
          <text class="seal-txt">
            <textPath href="#seal-circ">Aletheia · Identidad verificable · En cadena ·</textPath>
          </text>
        </svg>
        <span class="seal-core">
          <Icon name="fingerprint" size={22} />
        </span>
      </div>

      <!-- chips flotantes anclados a la credencial -->
      <div class="chips" data-depth="front">
        {#each CHIPS as chip, i (chip.label)}
          <span class="chip" style="--cx: {chip.x}%; --cy: {chip.y}%; --d: {chip.d}s; --i: {i}">
            <Icon name={chip.icon} size={13} />
            {chip.label}
          </span>
        {/each}
      </div>
    </div>
  </div>

  <!-- --- Marquesina dual al pie --- -->
  <div class="hero-marquee" aria-hidden="true">
    <div class="mq mq-a">
      <div class="mq-track">
        {#each [0, 1] as h (h)}
          <div class="mq-half">
            {#each ['EVIDENCIA', 'PERFIL', 'BLOCKCHAIN', 'TÚ DECIDES'] as t (t)}
              <span class="mq-item">{t}</span>
              <span class="mq-star">✦</span>
            {/each}
          </div>
        {/each}
      </div>
    </div>
    <div class="mq mq-b">
      <div class="mq-track">
        {#each [0, 1] as h (h)}
          <div class="mq-half">
            {#each ['PORTABLE', 'VERIFICABLE', 'TUYA', 'CON EVIDENCIA'] as t (t)}
              <span class="mq-item mq-outline">{t}</span>
              <span class="mq-star">✦</span>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  </div>

  <!-- --- Scroll cue --- -->
  <a class="scroll-cue" href="#descripcion" aria-label="Bajar a la siguiente sección">
    <span class="cue-ring" aria-hidden="true">
      <Icon name="arrow" size={17} />
    </span>
    <span class="cue-txt">Desliza</span>
  </a>
</section>

<style>
  /* ============ Escenario ============
     UNA SOLA FUENTE: se declara una vez aquí y todo el hero hereda.
     (var(--font-display) = 'Geist Sans', la misma familia que --font-body). */
  .hero {
    --pad-x: clamp(24px, 6vw, 88px);
    position: relative;
    min-height: 100svh;
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    align-items: center;
    gap: clamp(24px, 4vw, 56px);
    padding: clamp(96px, 13vh, 150px) var(--pad-x) clamp(150px, 17vh, 176px);
    overflow: clip;
    font-family: var(--font-display);
    background:
      radial-gradient(52% 44% at 82% 12%, rgba(139, 92, 246, 0.14), transparent 68%),
      radial-gradient(46% 40% at 6% 88%, rgba(245, 158, 11, 0.1), transparent 66%),
      var(--paper);
  }

  /* Trama de puntos del taller (visible, sutil) */
  .hero::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(23, 19, 31, 0.13) 1px, transparent 1.4px);
    background-size: 26px 26px;
    mask-image: radial-gradient(75% 70% at 60% 40%, #000 30%, transparent 100%);
    -webkit-mask-image: radial-gradient(75% 70% at 60% 40%, #000 30%, transparent 100%);
    pointer-events: none;
  }

  .hero-grain {
    position: absolute;
    inset: 0;
    opacity: 0.5;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.05 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
    pointer-events: none;
    mix-blend-mode: multiply;
  }

  /* ============ Copy ============ */
  .hero-copy {
    position: relative;
    z-index: 2;
    max-width: 640px;
  }

  .hero-kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    color: var(--vio-700);
    animation: rise-in 0.8s var(--ease) 0.1s both;
  }

  .hero-kicker::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 2px;
    background: var(--vio-600);
    box-shadow: 0 0 0 4px var(--vio-100);
  }

  .hero-kicker::after {
    content: '';
    width: clamp(24px, 3vw, 44px);
    height: 1px;
    background: var(--line-strong);
  }

  .hero-title {
    margin: clamp(18px, 2.6vh, 28px) 0 0;
    font-size: clamp(2.9rem, 6.8vw, 6rem);
    font-weight: 700;
    line-height: 0.98;
    letter-spacing: -0.045em;
  }

  .ht-line {
    display: block;
    overflow: hidden;
    padding-bottom: 0.08em;
    margin-bottom: -0.08em;
  }

  .ht-inner {
    display: inline-block;
    animation: line-up 0.9s var(--ease) both;
  }

  .ht-line:nth-child(1) .ht-inner {
    animation-delay: 0.18s;
  }
  .ht-line:nth-child(2) .ht-inner {
    animation-delay: 0.3s;
  }
  .ht-line:nth-child(3) .ht-inner {
    animation-delay: 0.42s;
  }

  .ht-accent {
    position: relative;
    color: var(--vio-600);
    padding-inline: 0.06em;
  }

  .ht-accent::after {
    content: '';
    position: absolute;
    left: -0.04em;
    right: -0.04em;
    bottom: 0.02em;
    height: 0.16em;
    border-radius: 999px;
    background: var(--amber);
    opacity: 0.55;
    transform: scaleX(0) rotate(-1deg);
    transform-origin: left center;
    animation: underline 0.7s var(--ease) 0.9s forwards;
  }

  @keyframes underline {
    to {
      transform: scaleX(1) rotate(-1deg);
    }
  }

  @keyframes line-up {
    from {
      opacity: 0;
      transform: translateY(110%) rotate(2deg);
    }
    to {
      opacity: 1;
      transform: translateY(0) rotate(0);
    }
  }

  .hero-sub {
    margin: clamp(20px, 3vh, 30px) 0 0;
    max-width: 52ch;
    font-size: clamp(1rem, 1.25vw, 1.16rem);
    line-height: 1.7;
    color: var(--ink-2);
    animation: rise-in 0.9s var(--ease) 0.55s both;
  }

  .hero-sub strong {
    color: var(--ink);
    font-weight: 600;
  }

  @keyframes rise-in {
    from {
      opacity: 0;
      transform: translateY(18px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  /* ============ CTA ============ */
  .hero-cta {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: clamp(26px, 4vh, 40px);
    animation: rise-in 0.9s var(--ease) 0.68s both;
  }

  /* ============ Prueba social (tira píldora) ============ */
  .hero-proof {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: clamp(24px, 4vh, 36px);
    padding: 10px 18px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--card);
    box-shadow: var(--shadow-card);
    font-size: 0.78rem;
    font-weight: 500;
    letter-spacing: 0.01em;
    color: var(--ink-2);
    animation: rise-in 0.9s var(--ease) 0.8s both;
  }

  .proof-item {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
  }

  .proof-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--ok);
  }

  .proof-sep {
    width: 1px;
    height: 14px;
    background: var(--line);
  }

  /* ============ La credencial ============ */
  .hero-visual {
    position: relative;
    z-index: 1;
    display: flex;
    justify-content: center;
    /* revelado tipo sello: clip sube desde abajo */
    clip-path: inset(100% 0 0 0);
    animation: stamp-in 1.15s var(--ease) 0.35s forwards;
  }

  @keyframes stamp-in {
    to {
      clip-path: inset(-16% 0 0 0);
    }
  }

  .cred-stage {
    position: relative;
    width: min(100%, clamp(300px, 31vw, 430px));
    aspect-ratio: 4 / 5;
    transform: perspective(1200px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
    transform-style: preserve-3d;
    will-change: transform;
    animation: cred-float 6s ease-in-out 1.6s infinite;
  }

  @keyframes cred-float {
    0%,
    100% {
      transform: perspective(1200px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateY(0);
    }
    50% {
      transform: perspective(1200px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateY(-10px);
    }
  }

  /* halo violeta tras la tarjeta */
  .cred-halo {
    position: absolute;
    inset: -10% -14%;
    z-index: 0;
    background:
      radial-gradient(50% 46% at 50% 40%, rgba(139, 92, 246, 0.28), transparent 70%),
      radial-gradient(30% 26% at 70% 74%, rgba(245, 158, 11, 0.18), transparent 72%);
    filter: blur(16px);
    animation: halo-breathe 6.5s ease-in-out infinite;
  }

  @keyframes halo-breathe {
    0%,
    100% {
      opacity: 0.75;
      transform: scale(1);
    }
    50% {
      opacity: 1;
      transform: scale(1.06);
    }
  }

  /* la tarjeta-credencial */
  .cred-card {
    position: absolute;
    inset: 0;
    z-index: 1;
    border-radius: 30px;
    border: 1px solid var(--line);
    background: var(--card);
    box-shadow: var(--shadow-pop);
    transform: rotate(2deg);
    overflow: hidden;
  }

  /* marco interior punteado (motivo de credencial) */
  .cred-card::before {
    content: '';
    position: absolute;
    inset: 13px;
    border-radius: 20px;
    border: 1.5px dashed rgba(124, 58, 237, 0.3);
    pointer-events: none;
  }

  /* ---- cabecera de la credencial ---- */
  .cred-head {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 22px 0;
    pointer-events: none;
  }

  .cred-brand {
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--vio-700);
  }

  .cred-num {
    font-size: 0.62rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    color: var(--ink-3);
  }

  /* ---- cuerpo: el robot ---- */
  .cred-body {
    position: absolute;
    inset: 0;
  }

  .cred-bot {
    position: absolute;
    left: 50%;
    bottom: 7%;
    width: 74%;
    height: 84%;
    object-fit: contain;
    object-position: center bottom;
    transform: translateX(-50%);
    filter: drop-shadow(0 24px 34px rgba(91, 33, 182, 0.24));
  }

  /* ---- pie de la credencial: huella + hash + estado ---- */
  .cred-foot {
    position: absolute;
    left: 14px;
    right: 14px;
    bottom: 14px;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: color-mix(in srgb, var(--card) 72%, transparent);
    backdrop-filter: blur(6px);
    pointer-events: none;
  }

  .cred-fp {
    display: grid;
    place-items: center;
    width: 26px;
    aspect-ratio: 1;
    border-radius: 9px;
    background: var(--vio-100);
    color: var(--vio-700);
    flex: none;
  }

  .cred-hash {
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    color: var(--ink-2);
  }

  .cred-live {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin-left: auto;
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--ok);
    white-space: nowrap;
  }

  .cred-live i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--ok);
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--ok) 45%, transparent);
    animation: live-pulse 2.2s ease-out infinite;
  }

  @keyframes live-pulse {
    0% {
      box-shadow: 0 0 0 0 color-mix(in srgb, var(--ok) 45%, transparent);
    }
    70% {
      box-shadow: 0 0 0 7px transparent;
    }
    100% {
      box-shadow: 0 0 0 0 transparent;
    }
  }

  /* ---- barrido holográfico ---- */
  .cred-sheen {
    position: absolute;
    top: -60%;
    left: -30%;
    z-index: 3;
    width: 46%;
    height: 220%;
    background: linear-gradient(
      104deg,
      transparent 0%,
      rgba(255, 255, 255, 0.05) 30%,
      rgba(255, 255, 255, 0.38) 50%,
      rgba(255, 255, 255, 0.05) 70%,
      transparent 100%
    );
    transform: rotate(14deg) translateX(-140%);
    animation: sheen-sweep 5.5s var(--ease) 2.4s infinite;
    pointer-events: none;
  }

  @keyframes sheen-sweep {
    0% {
      transform: rotate(14deg) translateX(-140%);
    }
    46%,
    100% {
      transform: rotate(14deg) translateX(390%);
    }
  }

  /* anillo de energía tras la credencial */
  .cred-ring {
    position: absolute;
    inset: -7% -9%;
    z-index: 0;
    border-radius: 50%;
    border: 1.5px dashed rgba(124, 58, 237, 0.28);
    animation: ring-spin 26s linear infinite;
  }

  @keyframes ring-spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* sello VERIFICADO en la esquina superior (estampado) */
  .cred-stamp {
    position: absolute;
    top: 42px;
    right: 18px;
    z-index: 4;
    padding: 7px 12px;
    border-radius: 10px;
    border: 1.5px solid rgba(124, 58, 237, 0.55);
    background: var(--vio-50);
    color: var(--vio-700);
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    transform: rotate(-8deg);
    animation: stamp-pop 0.5s var(--ease) 1.35s both;
  }

  @keyframes stamp-pop {
    from {
      opacity: 0;
      transform: rotate(-8deg) scale(1.6);
    }
    to {
      opacity: 1;
      transform: rotate(-8deg) scale(1);
    }
  }

  /* sello circular giratorio con texto (misma fuente) */
  .seal {
    position: absolute;
    left: -26px;
    top: 12%;
    z-index: 3;
    width: clamp(92px, 8.5vw, 118px);
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--paper);
    border: 1px solid var(--line-strong);
    box-shadow: var(--shadow-card);
    display: grid;
    place-items: center;
  }

  .seal-ring {
    position: absolute;
    inset: 7%;
    width: 86%;
    height: 86%;
    animation: seal-spin 16s linear infinite;
  }

  .seal-txt {
    font-size: 7px;
    font-weight: 600;
    letter-spacing: 0.38px;
    fill: var(--vio-700);
    text-transform: uppercase;
  }

  .seal-core {
    display: grid;
    place-items: center;
    width: 36%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--vio-100);
    color: var(--vio-700);
  }

  @keyframes seal-spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* ============ Chips flotantes ============ */
  .chips {
    position: absolute;
    inset: -4% -8%;
    z-index: 4;
    pointer-events: none;
  }

  .chip {
    position: absolute;
    left: var(--cx);
    top: var(--cy);
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.55rem 0.9rem;
    border-radius: 999px;
    background: var(--card);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-card);
    font-size: clamp(0.66rem, 0.8vw, 0.76rem);
    font-weight: 500;
    letter-spacing: 0.02em;
    color: var(--ink);
    white-space: nowrap;
    animation:
      chip-in 0.8s var(--ease) calc(1.1s + var(--d)) both,
      chip-drift calc(7s + var(--i) * 1.3s) ease-in-out calc(2s + var(--d)) infinite;
  }

  .chip :global(svg) {
    color: var(--vio-600);
  }

  @keyframes chip-in {
    from {
      opacity: 0;
      transform: translateY(16px) scale(0.9);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  /* deriva con parallax de puntero (una capa por índice: profundidad) */
  .chip:nth-child(1) {
    transform: translate3d(calc(var(--mx, 0) * 26px), calc(var(--my, 0) * 18px), 0);
  }
  .chip:nth-child(2) {
    transform: translate3d(calc(var(--mx, 0) * -34px), calc(var(--my, 0) * -22px), 0);
  }
  .chip:nth-child(3) {
    transform: translate3d(calc(var(--mx, 0) * 44px), calc(var(--my, 0) * 30px), 0);
  }
  .chip:nth-child(4) {
    transform: translate3d(calc(var(--mx, 0) * -22px), calc(var(--my, 0) * -14px), 0);
  }

  /* ============ Marquesina dual ============ */
  .hero-marquee {
    position: absolute;
    left: 0;
    right: 0;
    bottom: clamp(56px, 8vh, 84px);
    z-index: 4;
    display: grid;
    gap: 2px;
    transform: rotate(-1.2deg);
    pointer-events: none;
  }

  .mq {
    overflow: hidden;
    background: var(--ink);
    padding-block: 0.55rem;
  }

  .mq-b {
    background: var(--vio-700);
  }

  .mq-track {
    display: flex;
    width: max-content;
    animation: mq-slide 30s linear infinite;
  }

  .mq-b .mq-track {
    animation-direction: reverse;
    animation-duration: 36s;
  }

  .mq-half {
    display: flex;
    align-items: center;
    gap: 2.4rem;
    padding-right: 2.4rem;
  }

  .mq-item {
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.24em;
    color: var(--paper);
    white-space: nowrap;
  }

  .mq-outline {
    color: transparent;
    -webkit-text-stroke: 0.8px var(--vio-200);
  }

  .mq-star {
    color: var(--amber);
    font-size: 0.7rem;
  }

  @keyframes mq-slide {
    to {
      transform: translate3d(-50%, 0, 0);
    }
  }

  /* ============ Scroll cue ============
     De pie SOBRE la marquesina (sin montarse encima de las bandas):
     bottom = borde inferior de la marquesina + su altura aproximada. */
  .scroll-cue {
    position: absolute;
    left: 50%;
    bottom: calc(clamp(56px, 8vh, 84px) + 76px);
    transform: translateX(-50%);
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    text-decoration: none;
    font-size: 0.64rem;
    font-weight: 600;
    letter-spacing: 0.3em;
    text-transform: uppercase;
    color: var(--ink-3);
    transition: color 0.25s ease;
  }

  .scroll-cue :global(svg) {
    transform: rotate(90deg);
  }

  .scroll-cue:hover {
    color: var(--vio-700);
  }

  .cue-ring {
    position: relative;
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    border: 1.5px solid var(--line-strong);
    background: var(--card);
    box-shadow: var(--shadow-card);
    color: var(--vio-700);
    overflow: hidden;
    animation: cue-bob 2.6s ease-in-out infinite;
  }

  .cue-ring :global(svg) {
    animation: cue-arrow 2.6s ease-in-out infinite;
  }

  @keyframes cue-arrow {
    0%,
    100% {
      transform: translateY(-2px);
      opacity: 0.55;
    }
    50% {
      transform: translateY(3px);
    }
  }

  @keyframes cue-bob {
    0%,
    100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(6px);
    }
  }

  /* ============ Responsive ============ */
  @media (max-width: 980px) {
    .hero {
      grid-template-columns: 1fr;
      padding-top: clamp(96px, 14vh, 130px);
      padding-bottom: 150px;
    }

    .hero-visual {
      order: -1;
      justify-content: center;
    }

    .cred-stage {
      width: min(100%, 340px);
    }

    .seal {
      left: -14px;
    }

    .chip {
      font-size: 0.62rem;
    }

    .chip:nth-child(2) {
      left: auto;
      right: -2%;
      top: -4%;
    }

    .chip:nth-child(3) {
      display: none;
    }

    .scroll-cue {
      display: none;
    }

    .hero-marquee {
      bottom: 40px;
    }
  }

  @media (max-width: 520px) {
    .hero {
      padding-bottom: 140px;
    }

    .cred-stage {
      width: min(100%, 300px);
    }

    .chip:nth-child(4) {
      display: none;
    }

    .hero-proof {
      gap: 8px;
      padding: 9px 14px;
    }

    .proof-sep {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cred-stage,
    .cred-halo,
    .cred-ring,
    .cred-sheen,
    .seal-ring,
    .mq-track,
    .cue-ring,
    .cue-ring :global(svg),
    .cred-live i,
    .chip {
      animation: none;
    }

    .hero-visual {
      clip-path: none;
    }

    .chip {
      transform: none;
    }
  }
</style>
```

## src/lib/components/ManifestSection.svelte

```svelte
<script>
  /**
   * ManifestSection — ESCENA 01 · "La mesa de trabajo".
   *
   * Concepto nuevo: un ESCRITORIO DE EVIDENCIAS dispersas que el robot
   * ORDENA a un lado (parallax horizontal con el scroll) mientras una
   * estampa del titular cruza la composición en diagonal.
   *   · Izquierda: papeles dispersos (fuentes fragmentadas: GitHub,
   *     Behance, Steam, Coursera…) con rotaciones caóticas y parallax.
   *   · Derecha: la mascota "tablet" ordenando + sello del titular.
   *   · El titular muta con el scroll: fragmentada → estructurada → verificada.
   */
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'
  import { inview } from '../actions/inview'

  const SOURCES = [
    { label: 'GitHub', icon: 'code', x: 4, y: 6, r: -7 },
    { label: 'Behance', icon: 'image', x: 46, y: 2, r: 5 },
    { label: 'Steam', icon: 'gamepad', x: 12, y: 40, r: 4 },
    { label: 'Coursera', icon: 'book', x: 58, y: 46, r: -5 },
    { label: 'Workana', icon: 'send', x: 30, y: 66, r: 8 },
    { label: 'LinkedIn', icon: 'users', x: 68, y: 22, r: 7 },
  ]

  const WORDS = ['fragmentada.', 'estructurada.', 'verificada.']

  let root = $state(null)
  let wordIdx = $state(0)


</script>

<section class="desk" bind:this={root} id="evidencia" aria-labelledby="manifest-title">
  <!-- --- papeles dispersos (izquierda) --- -->
  <div class="desk-papers" data-depth="back" aria-hidden="true">
    {#each SOURCES as s, i (s.label)}
      <span
        class="paper"
        style="--px: {s.x}%; --py: {s.y}%; --pr: {s.r}deg; --pi: {i}"
      >
        <Icon name={s.icon} size={15} />
        {s.label}
      </span>
    {/each}
    <!-- líneas de flujo hacia el robot -->
    <svg class="flow-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d="M10 20 C 40 20, 62 30, 88 42" />
      <path d="M14 55 C 40 55, 60 52, 88 50" />
      <path d="M30 80 C 50 78, 70 62, 88 58" />
    </svg>
  </div>

  <!-- --- contenido --- -->
  <div class="desk-inner lp-container">
    <header class="desk-head" use:inview>
      <p class="lp-kicker">01 · El problema</p>
      <h2 id="manifest-title" class="desk-title">
        Tu reputación está
        <span class="desk-word-wrap">
          {#key wordIdx}
            <em class="desk-word">{WORDS[wordIdx]}</em>
          {/key}
        </span>
      </h2>
    </header>

    <div class="desk-body">
      <div class="desk-lede" use:inview={{ variant: 'left', delay: 80 }}>
        <p>
          Cada logro vive en una plataforma distinta, con reglas que no controlas. Reunir enlaces,
          capturas y certificados para demostrar lo que ya hiciste es trabajo extra que nadie ve.
        </p>
        <p>
          Aletheia te da un lugar para <strong>reunir tu evidencia y decidir qué certificar</strong>.
          La integración automática de fuentes y el análisis con IA forman parte de la visión del proyecto.
        </p>
      </div>

      <!-- robot ordenando la mesa -->
      <figure class="desk-bot" data-depth="mid" use:inview={{ variant: 'scale', delay: 160 }}>
        <span class="desk-bot-glow" aria-hidden="true"></span>
        <img src="/bots/bot-tablet.png" alt="" aria-hidden="true" width="307" height="560" loading="lazy" />
        <figcaption class="mono-note">
          <Icon name="sparkle" size={13} />
          primero la evidencia, después la huella
        </figcaption>
      </figure>

      <!-- estampa del pilar -->
      <div class="stamp-col" data-depth="front" aria-hidden="true">
        <span class="stamp">IA</span>
        <span class="stamp stamp-line">BLOCKCHAIN</span>
        <span class="stamp stamp-line2">TÚ</span>
      </div>
    </div>
  </div>
</section>

<style>
  .desk {
    --desk: 0;
    position: relative;
    /* Aire superior = header (64px) + respiro real: al aterrizar por nav
       o HUD el kicker nunca queda pegado a la barra. */
    padding-block: clamp(112px, 16vh, 190px) clamp(90px, 13vh, 160px);
    background: var(--paper-2);
    border-block: 1px solid var(--line);
    overflow: clip;
  }

  /* ============ Papeles dispersos ============ */
  .desk-papers {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
  }

  .paper {
    position: absolute;
    left: var(--px);
    top: var(--py);
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.6rem 1rem;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 12px;
    box-shadow: var(--shadow-card);
    font-family: var(--font-mono);
    font-size: 0.72rem;
    letter-spacing: 0.04em;
    color: var(--ink-2);
    transform: rotate(var(--pr))
      translate3d(calc(var(--desk) * 60px * (1 + var(--pi) * 0.35)), calc(var(--desk) * -30px), 0);
    opacity: calc(1 - var(--desk) * 0.55);
    transition: transform 0.1s linear;
    will-change: transform, opacity;
  }

  .paper :global(svg) {
    color: var(--vio-500);
  }

  .flow-lines path {
    fill: none;
    stroke: var(--vio-400);
    stroke-width: 0.22;
    stroke-dasharray: 1.4 2;
    opacity: calc(0.35 + var(--desk) * 0.4);
  }

  /* ============ Contenido ============ */
  .desk-inner {
    position: relative;
    z-index: 1;
  }

  .desk-head {
    max-width: 760px;
  }

  .desk-title {
    margin-top: 16px;
    font-size: clamp(2.1rem, 4.6vw, 4rem);
    font-weight: 700;
    line-height: 1.04;
    letter-spacing: -0.04em;
  }

  .desk-word-wrap {
    display: block;
    overflow: hidden;
    padding-bottom: 0.06em;
    margin-bottom: -0.06em;
  }

  .desk-word {
    display: inline-block;
    font-style: normal;
    color: var(--vio-600);
    background: linear-gradient(120deg, var(--vio-600), var(--vio-400) 60%, var(--amber));
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    animation: word-in 0.55s var(--ease) both;
  }

  @keyframes word-in {
    from {
      opacity: 0;
      transform: translateY(0.6em) rotate(1.5deg);
      filter: blur(5px);
    }
    to {
      opacity: 1;
      transform: none;
      filter: blur(0);
    }
  }

  .desk-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 0.5fr);
    gap: clamp(28px, 5vw, 72px);
    align-items: center;
    margin-top: clamp(36px, 6vh, 64px);
  }

  .desk-lede {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    font-size: clamp(1rem, 1.2vw, 1.12rem);
    line-height: 1.75;
    color: var(--ink-2);
    max-width: 52ch;
  }

  .desk-lede strong {
    color: var(--ink);
  }

  /* ============ Robot ============ */
  .desk-bot {
    position: relative;
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .desk-bot img {
    width: clamp(180px, 20vw, 250px);
    height: auto;
    filter: drop-shadow(0 22px 30px rgba(91, 33, 182, 0.18));
    animation: bot-tilt 7s ease-in-out infinite;
  }

  @keyframes bot-tilt {
    0%,
    100% {
      transform: rotate(-1.2deg);
    }
    50% {
      transform: rotate(1.4deg) translateY(-6px);
    }
  }

  .desk-bot-glow {
    position: absolute;
    top: 6%;
    left: 50%;
    width: 150%;
    aspect-ratio: 1;
    transform: translateX(-50%);
    background: radial-gradient(50% 50% at 50% 50%, rgba(139, 92, 246, 0.22), transparent 70%);
    filter: blur(20px);
    pointer-events: none;
  }

  .mono-note {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--ink-3);
  }

  .mono-note :global(svg) {
    color: var(--vio-600);
  }

  /* ============ Estampas ============ */
  .stamp-col {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }

  .stamp {
    font-family: var(--font-mono);
    font-size: clamp(1.1rem, 1.7vw, 1.6rem);
    font-weight: 700;
    letter-spacing: 0.16em;
    color: var(--vio-700);
    border: 2px solid var(--vio-600);
    border-radius: 10px;
    padding: 0.5rem 1rem;
    transform: rotate(-3deg);
    box-shadow: 3px 3px 0 var(--vio-200);
    background: var(--card);
  }

  .stamp-line {
    color: var(--amber-deep);
    border-color: var(--amber);
    box-shadow: 3px 3px 0 var(--amber-soft);
    transform: rotate(2deg);
    margin-left: 18px;
  }

  .stamp-line2 {
    color: var(--ink);
    border-color: var(--ink);
    box-shadow: 3px 3px 0 rgba(23, 19, 31, 0.14);
    transform: rotate(-1.5deg);
    margin-left: 4px;
  }

  /* ============ Responsive ============ */
  @media (max-width: 900px) {
    .desk-body {
      grid-template-columns: 1fr;
    }

    .desk-bot {
      order: -1;
      flex-direction: row;
      justify-content: flex-start;
    }

    .desk-bot img {
      width: clamp(120px, 30vw, 160px);
    }

    .desk-bot-glow {
      display: none;
    }

    .stamp-col {
      flex-direction: row;
      flex-wrap: wrap;
      gap: 10px;
    }

    .stamp {
      font-size: 0.85rem;
      padding: 0.4rem 0.7rem;
      margin-left: 0 !important;
    }

    .paper {
      font-size: 0.62rem;
      padding: 0.4rem 0.7rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .paper {
      transform: rotate(var(--pr));
      opacity: 0.6;
      transition: none;
    }

    .desk-bot img {
      animation: none;
    }
  }
</style>
```

## src/lib/components/ProjectSection.svelte

```svelte
<script>
  import Icon from './Icon.svelte'
  // Todas las fases están en el DOM. No dependen de hover, scroll ni canvas.
  const steps = [
    { no: '01', tag: 'REUNIR', title: 'Empieza por algo que hiciste.', desc: 'Añade un proyecto, una certificación o un logro. Incluye su enlace o archivo y explica qué aportaste.', note: 'Una evidencia concreta vale más que una lista de adjetivos.', bot: '/bots/bot-open.png', width: 489 },
    { no: '02', tag: 'REVISAR', title: 'Pon el contexto a tu nombre.', desc: 'Revisa los datos y completa tu perfil. Tú decides cómo presentar tu trabajo; el análisis con IA forma parte de la visión del proyecto.', note: 'La revisión humana es parte del proceso.', bot: '/bots/bot-think.png', width: 298 },
    { no: '03', tag: 'CERTIFICAR', title: 'Del archivo a una huella.', desc: 'Genera una huella SHA-256. Si la certificación está configurada, puedes registrarla con tu billetera en Polygon Amoy, una red de prueba.', note: 'La huella va a la cadena. Tus archivos permanecen fuera.', bot: '/bots/bot-thumb.png', width: 333 },
    { no: '04', tag: 'COMPARTIR', title: 'Deja que puedan comprobarlo.', desc: 'Comparte la huella para consultar su registro en la página de verificación pública, sin crear una cuenta.', note: 'Comprueba integridad; la veracidad requiere contexto.', bot: '/bots/bot-fly.png', width: 489 },
  ]
</script>
<section class="journey" aria-labelledby="project-title">
  <div class="lp-container journey-layout">
    <header class="journey-intro">
      <p class="lp-kicker">02 · Cómo funciona</p>
      <h2 id="project-title" data-split>De lo que haces. <br />A lo que puedes <em>mostrar.</em></h2>
      <p>Cuatro pasos. Una evidencia que deja de perderse entre enlaces.</p>
      <a href="#/verificar" class="journey-link">Explorar la verificación <Icon name="arrow" size={16} /></a>
      <span class="journey-note">REUNIR / REVISAR / CERTIFICAR / COMPARTIR</span>
    </header>
    <ol class="journey-steps">
      {#each steps as step}
        <li class="journey-step">
          <div class="step-copy">
            <span class="step-tag"><b>{step.no}</b> {step.tag}</span>
            <h3>{step.title}</h3>
            <p>{step.desc}</p>
            <p class="step-note">{step.note}</p>
          </div>
          <figure class="step-figure" data-depth="mid">
            <span class="step-orbit" aria-hidden="true"></span>
            <img src={step.bot} alt="" width={step.width} height="560" loading="lazy" decoding="async" />
          </figure>
        </li>
      {/each}
    </ol>
  </div>
</section>
<style>
  .journey { padding-block: clamp(80px, 10vw, 140px); background: var(--paper); }
  .journey-layout { display: grid; grid-template-columns: .85fr 1.25fr; gap: clamp(40px, 7vw, 100px); align-items: start; }
  .journey-intro { position: sticky; top: 120px; }
  h2 { margin-top: 24px; font-size: clamp(2.5rem, 4.5vw, 4.6rem); line-height: 1.03; letter-spacing: -.055em; }
  h2 em { font-style: normal; color: var(--vio-700); }
  .journey-intro > p:not(.lp-kicker) { margin-top: 28px; font-size: 1.1rem; color: var(--ink-2); max-width: 32ch; }
  .journey-link { display: inline-flex; gap: 12px; align-items: center; margin-top: 30px; min-height: 44px; font-weight: 600; }
  .journey-note { display: block; margin-top: 60px; font: .62rem var(--font-mono); letter-spacing: .1em; color: var(--ink-3); }
  .journey-steps { list-style: none; padding: 0; margin: 0; }
  .journey-step { display: grid; grid-template-columns: 1fr 135px; align-items: center; gap: 18px; padding: 36px 0 50px; min-height: 350px; border-top: 1px solid var(--line-strong); }
  .step-tag { display: flex; gap: 18px; align-items: center; font: .65rem var(--font-mono); letter-spacing: .14em; color: var(--vio-700); }
  .step-tag b { font-size: 1.8rem; font-weight: 400; letter-spacing: -.08em; }
  h3 { margin: 22px 0 16px; font-size: clamp(1.5rem, 2.4vw, 2rem); line-height: 1.12; }
  .step-copy > p { color: var(--ink-2); font-size: .95rem; line-height: 1.75; }
  .step-copy > .step-note { margin-top: 20px; color: var(--vio-700); font-size: .76rem; border-left: 2px solid var(--vio-300); padding-left: 12px; }
  .step-figure { position: relative; margin: 0; aspect-ratio: 3 / 5; display: grid; align-items: center; }
  .step-figure img { position: relative; width: 100%; height: auto; max-height: 240px; object-fit: contain; }
  .step-orbit { position: absolute; inset: 25% -8%; border: 1px solid var(--vio-200); border-radius: 50%; transform: rotate(-30deg); background: var(--vio-50); }
  @media (max-width: 1000px) { .journey-layout { grid-template-columns: 1fr; } .journey-intro { position: static; } .journey-note { margin-top: 22px; } }
  @media (max-width: 540px) { .journey-step { grid-template-columns: 1fr 82px; gap: 12px; min-height: 370px; } .step-copy > p { font-size: .9rem; } }
  @media (prefers-reduced-motion: reduce), (max-height: 620px) { .journey-intro { position: static; } }
</style>
```

## src/lib/components/ObjectiveProtocol.svelte

```svelte
<script>
  /**
   * ObjectiveProtocol — ESCENA 03 · "El tablero de mando".
   *
   * Concepto nuevo: un PANEL DE CONTROL editorial, no un índice.
   *   · Izquierda: la mascota 'think' con una burbuja de análisis que
   *     comenta el objetivo activo (microcopy contextual, no inventado:
   *     reafirma lo que la plataforma hace).
   *   · Derecha: los 5 objetivos como INTERRUPTORES de palanca en una
   *     columna: el activo se enciende y despliega su impacto.
   *   · Un hilo vertical conecta los interruptores: el "circuito".
   */
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'
  import { inview } from '../actions/inview'

  const objectives = [
    {
      num: '01',
      title: 'Centralizar evidencia',
      body: 'Reunir fuentes profesionales dispersas en una sola identidad digital unificada y coherente.',
      tag: 'UNIFICACIÓN',
      icon: 'link',
    },
    {
      num: '02',
      title: 'Analizar con IA',
      body: 'Visión: proponer un perfil a partir de evidencias, con revisión y corrección por parte del usuario.',
      tag: 'EVALUACIÓN',
      icon: 'sparkle',
    },
    {
      num: '03',
      title: 'Certificar con blockchain',
      body: 'Registrar la huella de una evidencia en Polygon Amoy, una red de prueba. Permite comparar integridad.',
      tag: 'CONSENSO',
      icon: 'blocks',
    },
    {
      num: '04',
      title: 'Controlar la identidad',
      body: 'Que el usuario revise su perfil y elija qué evidencias desea certificar.',
      tag: 'SOBERANÍA',
      icon: 'shield',
    },
    {
      num: '05',
      title: 'Facilitar la contratación',
      body: 'Acercar la evidencia a la contratación. Es un objetivo del proyecto, no una garantía de empleo.',
      tag: 'EFICIENCIA',
      icon: 'users',
    },
  ]

  const BOT_NOTES = [
    'Todo entra por un mismo canal.',
    'IA con revisión humana: visión del proyecto.',
    'Compara huellas para detectar cambios.',
    'Tus reglas, siempre.',
    'Consulta el registro sin crear cuenta.',
  ]

  let root = $state(null)
  let active = $state(0)
  let inspect = $state(null)
  const visible = $derived(inspect ?? active)


</script>

<section class="ctrl" bind:this={root} aria-labelledby="protocol-title">
  <div class="lp-container">
    <header class="ctrl-head" use:inview>
      <p class="lp-kicker">03 · Objetivos</p>
      <h2 id="protocol-title" class="ctrl-title">Hacia dónde <em>apunta</em> el sistema.</h2>
    </header>

    <div class="ctrl-grid">
      <!-- ── Mascota + burbuja de análisis ── -->
      <aside class="ctrl-side" use:inview={{ variant: 'left', delay: 60 }}>
        <div class="ctrl-bot-wrap" data-depth="mid">
          <img class="ctrl-bot" src="/bots/bot-think.png" alt="" aria-hidden="true" width="298" height="560" loading="lazy" />
          <span class="ctrl-bot-glow" aria-hidden="true"></span>
        </div>

        <div class="bubble" aria-live="polite">
          <span class="bubble-tail" aria-hidden="true"></span>
          {#key visible}
            <p class="bubble-txt">{BOT_NOTES[visible]}</p>
          {/key}
        </div>

        <p class="ctrl-count mono-note">
          <span class="cc-num">{objectives[visible].num}</span> / 05 objetivos
        </p>
      </aside>

      <!-- ── Interruptores ── -->
      <div class="switches" role="group" aria-label="Cinco objetivos del protocolo">
        <span class="circuit" aria-hidden="true">
          <i class="circuit-fill"></i>
        </span>

        {#each objectives as obj, i (obj.num)}
          <button
            type="button"
            class="switch"
            class:is-on={visible === i}
            onclick={() => (inspect = i)}
            onfocus={() => (inspect = i)}
            
            aria-pressed={visible === i}
          >
            <span class="sw-knob" aria-hidden="true">
              <Icon name={obj.icon} size={17} />
            </span>

            <span class="sw-body">
              <span class="sw-head">
                <span class="sw-num">{obj.num}</span>
                <span class="sw-title">{obj.title}</span>
                <span class="sw-tag">{obj.tag}</span>
              </span>
              <span class="sw-panel">
                {obj.body}
              </span>
            </span>
          </button>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .ctrl {
    --circuit: 0;
    position: relative;
    /* Aire superior = header (64px) + respiro real (ver .desk). */
    padding-block: clamp(112px, 16vh, 190px) clamp(90px, 13vh, 160px);
    background: var(--paper-2);
    border-block: 1px solid var(--line);
    overflow: clip;
  }

  .ctrl-head {
    max-width: 700px;
  }

  .ctrl-title {
    margin-top: 16px;
    font-size: clamp(2.1rem, 4.4vw, 3.8rem);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.04em;
  }

  .ctrl-title em {
    font-style: normal;
    color: var(--vio-600);
    position: relative;
  }

  .ctrl-title em::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -0.06em;
    height: 0.14em;
    border-radius: 999px;
    background: var(--amber);
    opacity: 0.6;
    transform: rotate(-1deg);
  }

  .ctrl-grid {
    display: grid;
    grid-template-columns: minmax(220px, 0.62fr) minmax(0, 1.38fr);
    gap: clamp(32px, 6vw, 96px);
    align-items: center;
    margin-top: clamp(40px, 6vh, 72px);
  }

  /* ============ Columna mascota ============ */
  .ctrl-side {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
  }

  .ctrl-bot-wrap {
    position: relative;
  }

  .ctrl-bot {
    width: clamp(150px, 15vw, 200px);
    height: auto;
    filter: drop-shadow(0 22px 30px rgba(91, 33, 182, 0.18));
    animation: bot-breathe 6s ease-in-out infinite;
  }

  @keyframes bot-breathe {
    0%,
    100% {
      transform: rotate(-1deg) translateY(0);
    }
    50% {
      transform: rotate(1.2deg) translateY(-8px);
    }
  }

  .ctrl-bot-glow {
    position: absolute;
    inset: 10% -30%;
    background: radial-gradient(50% 50% at 50% 50%, rgba(139, 92, 246, 0.2), transparent 70%);
    filter: blur(18px);
    z-index: -1;
  }

  .bubble {
    position: relative;
    max-width: 240px;
    background: var(--ink);
    color: var(--paper);
    border-radius: 18px 18px 18px 4px;
    padding: 0.9rem 1.1rem;
    box-shadow: var(--shadow-soft);
  }

  .bubble-tail {
    position: absolute;
    top: -7px;
    left: 34px;
    width: 14px;
    height: 14px;
    background: var(--ink);
    transform: rotate(45deg);
    border-radius: 3px;
  }

  .bubble-txt {
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.5;
    animation: bubble-in 0.4s var(--ease) both;
  }

  @keyframes bubble-in {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.96);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  .mono-note {
    font-family: var(--font-mono);
    font-size: 0.7rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--ink-3);
  }

  .cc-num {
    color: var(--vio-700);
    font-weight: 700;
  }

  /* ============ Interruptores ============ */
  .switches {
    position: relative;
    display: flex;
    flex-direction: column;
    padding-left: 30px;
  }

  /* circuito vertical */
  .circuit {
    position: absolute;
    left: 12px;
    top: 12px;
    bottom: 12px;
    width: 2px;
    background: var(--line);
    border-radius: 999px;
  }

  .circuit-fill {
    position: absolute;
    inset: 0 auto 0 0;
    width: 100%;
    height: calc(var(--circuit) * 100%);
    background: linear-gradient(180deg, var(--vio-600), var(--amber));
    border-radius: 999px;
    box-shadow: 0 0 10px rgba(139, 92, 246, 0.45);
  }

  .switch {
    position: relative;
    display: flex;
    gap: 18px;
    width: 100%;
    padding: clamp(16px, 2.4vh, 24px) 0;
    border: none;
    border-bottom: 1px solid var(--line);
    background: none;
    cursor: pointer;
    text-align: left;
    color: inherit;
    opacity: 0.5;
    transition: opacity 0.3s ease, transform 0.4s var(--ease);
  }

  .switch:first-child {
    border-top: 1px solid var(--line);
  }

  .switch:hover {
    opacity: 0.8;
  }

  .switch.is-on {
    opacity: 1;
    transform: translateX(10px);
  }

  .switch:focus-visible {
    outline: 2px solid var(--vio-600);
    outline-offset: -2px;
    border-radius: 10px;
  }

  .sw-knob {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 14px;
    background: var(--card);
    border: 1.5px solid var(--line-strong);
    color: var(--ink-3);
    transition: all 0.35s var(--ease);
  }

  .switch.is-on .sw-knob {
    background: var(--ink);
    border-color: var(--ink);
    color: var(--paper);
    box-shadow: 3px 3px 0 var(--vio-300);
    transform: rotate(-4deg);
  }

  .sw-body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .sw-head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }

  .sw-num {
    font-family: var(--font-mono);
    font-size: 0.66rem;
    letter-spacing: 0.14em;
    color: var(--ink-3);
    transition: color 0.25s ease;
  }

  .switch.is-on .sw-num {
    color: var(--vio-700);
    font-weight: 700;
  }

  .sw-title {
    font-family: var(--font-display);
    font-size: clamp(1.1rem, 1.8vw, 1.6rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    color: var(--ink);
  }

  .sw-tag {
    font-family: var(--font-mono);
    font-size: 0.58rem;
    letter-spacing: 0.2em;
    color: var(--vio-700);
    background: var(--vio-100);
    border-radius: 999px;
    padding: 0.3rem 0.7rem;
    max-height: 0;
    opacity: 0;
    overflow: hidden;
    padding-block: 0;
    transition: max-height 0.4s var(--ease), opacity 0.3s ease, padding 0.4s var(--ease);
  }

  .switch.is-on .sw-tag {
    max-height: 2em;
    opacity: 1;
    padding-block: 0.3rem;
  }

  .sw-panel {
    font-size: clamp(0.88rem, 1vw, 0.98rem);
    line-height: 1.65;
    color: var(--ink-2);
    max-width: 56ch;
    max-height: 0;
    opacity: 0;
    overflow: hidden;
    transition: max-height 0.5s var(--ease), opacity 0.4s ease;
  }

  .switch.is-on .sw-panel {
    max-height: 8em;
    opacity: 1;
  }

  /* ============ Responsive ============ */
  @media (max-width: 900px) {
    .ctrl-grid {
      grid-template-columns: 1fr;
    }

    .ctrl-side {
      flex-direction: row;
      align-items: center;
      justify-content: flex-start;
    }

    .ctrl-bot {
      width: clamp(100px, 24vw, 140px);
    }

    .ctrl-bot-glow {
      display: none;
    }

    .switches {
      padding-left: 22px;
    }

    .switch {
      opacity: 1;
    }

    .sw-panel {
      max-height: 12em;
      opacity: 1;
    }

    .sw-tag {
      max-height: 2em;
      opacity: 1;
      padding-block: 0.3rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ctrl-bot {
      animation: none;
    }
  }
</style>
```

## src/lib/components/EvidenceBenefits.svelte

```svelte
<script>
  /**
   * EvidenceBenefits — ESCENA 04 · "La credencial viva".
   *
   * Concepto nuevo: un SOBRE DE CREDENCIAL que se abre. Las seis
   * garantías viven en tarjetas APILADAS (deck) que se reparten con el
   * scroll; la activa sube al frente y muestra su lectura completa.
   * La mascota 'heart' sostiene la credencial al pie.
   *   · Deck de 6 tarjetas: rotación/offset por posición en la baraja.
   *   · Lectura abierta a la izquierda (claim · cuerpo · métrica).
   *   · Progreso tipo perforadora en la base de la tarjeta.
   */
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'
  import { inview } from '../actions/inview'

  const benefits = [
    {
      no: '01',
      word: 'PORTABLE',
      claim: 'Una reputación que te acompaña',
      body: 'Reúne proyectos, certificaciones y logros para mantener una referencia de tu trayectoria profesional.',
      metric: 'Evidencia en un mismo lugar',
      icon: 'globe',
    },
    {
      no: '02',
      word: 'VERIFICABLE',
      claim: 'Una huella que puedes comparar',
      body: 'Una huella permite comprobar si un contenido coincide con el registro. No demuestra por sí sola su autoría ni la veracidad de un logro.',
      metric: 'Integridad del registro',
      icon: 'fingerprint',
    },
    {
      no: '03',
      word: 'FLUIDO',
      claim: 'Un proceso, paso a paso',
      body: 'Añade una evidencia, revisa sus datos y genera su huella. El análisis automático con IA pertenece a la visión del proyecto.',
      metric: 'Revisión antes de certificar',
      icon: 'zap',
    },
    {
      no: '04',
      word: 'SOBERANO',
      claim: 'Tú eliges qué certificar',
      body: 'Selecciona las evidencias que deseas registrar. Los archivos permanecen fuera de la cadena.',
      metric: 'Privacidad por diseño',
      icon: 'shield',
    },
    {
      no: '05',
      word: 'CONFIABLE',
      claim: 'Confianza verificable por diseño',
      body: 'Cualquier persona puede consultar el estado de una huella. La confianza también depende del origen y la calidad de la evidencia.',
      metric: 'Verificación con contexto',
      icon: 'check',
    },
    {
      no: '06',
      word: 'ACUMULATIVO',
      claim: 'Un activo vivo que crece contigo',
      body: 'Añade nuevos proyectos y certificaciones a medida que avanzas. Tu perfil puede actualizarse; cada huella identifica un contenido concreto.',
      metric: 'Una trayectoria que se actualiza',
      icon: 'history',
    },
  ]

  let root = $state(null)
  let current = $state(0)
  let focused = $state(null)
  const active = $derived(focused ?? current)


</script>

<section class="deck-scene" bind:this={root} aria-labelledby="benefit-title">
  <div class="lp-container">
    <header class="deck-head" use:inview>
      <p class="lp-kicker">04 · Beneficios</p>
      <h2 id="benefit-title" class="deck-title">
        Cuando la evidencia <em>toma peso.</em>
      </h2>
      <p class="deck-lede">
        Lo que cambia cuando tu reputación deja de ser un PDF estático y pasa a respaldarse con
        huellas criptográficas verificables.
      </p>
    </header>

    <div class="benefit-selector" role="group" aria-label="Explorar los seis beneficios">
      {#each benefits as benefit, i}
        <button type="button" aria-pressed={active === i} onclick={() => (focused = i)}>{benefit.no} · {benefit.word}</button>
      {/each}
    </div>
    <div class="deck-grid">
      <!-- ── Lectura abierta ── -->
      <div class="reading" aria-live="polite" use:inview={{ variant: 'left', delay: 40 }}>
        {#key active}
          <div class="reading-swap">
            <span class="reading-no">{benefits[active].no}</span>
            <h3 class="reading-word">{benefits[active].word}</h3>
            <p class="reading-claim">{benefits[active].claim}</p>
            <p class="reading-body">{benefits[active].body}</p>

            <div class="reading-foot">
              <span class="lp-chip">
                <Icon name={benefits[active].icon} size={13} />
                {benefits[active].metric}
              </span>
            </div>
          </div>
        {/key}

        <!-- perforadora de progreso -->
        <div class="punch" aria-hidden="true">
          {#each benefits as b, i (b.no)}
            <span
              class="punch-hole"
              class:is-on={active === i}
              class:is-done={current > i}
            ></span>
          {/each}
        </div>
      </div>

      <!-- ── Deck de tarjetas ── -->
      <div class="deck-stage" use:inview={{ variant: 'scale', delay: 100 }}>
        <div class="deck" style="--i: {active};">
          {#each benefits as b, i (b.no)}
            <button
              type="button"
              class="card"
              class:is-active={active === i}
              style="--ci: {i};"
              onclick={() => (focused = i)}
              onfocus={() => (focused = i)}
              
              aria-pressed={active === i}
              aria-label={`Beneficio ${b.no}: ${b.word}`}
            >
              <span class="card-edge" aria-hidden="true"></span>
              <span class="card-no">{b.no}</span>
              <span class="card-word">{b.word}</span>
              <span class="card-claim">{b.claim}</span>
              <span class="card-foot" aria-hidden="true">
                <i class="cf-dot"></i>
                <i class="cf-line"></i>
              </span>
            </button>
          {/each}
        </div>

        <!-- mascota al pie del deck -->
        <img class="deck-bot" data-depth="front" src="/bots/bot-heart.png" alt="" aria-hidden="true" width="302" height="560" loading="lazy" />
      </div>
    </div>
  </div>
</section>

<style>
  .deck-scene {
    --deck: 0;
    position: relative;
    /* Aire superior = header (64px) + respiro real (ver .desk). */
    padding-block: clamp(112px, 16vh, 190px) clamp(90px, 13vh, 160px);
    background: var(--paper);
    overflow: clip;
  }

  .deck-head {
    max-width: 720px;
  }

  .deck-title {
    margin-top: 16px;
    font-size: clamp(2.1rem, 4.4vw, 3.8rem);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.04em;
  }

  .deck-title em {
    font-style: normal;
    color: var(--vio-600);
  }

  .deck-lede {
    margin: 18px 0 0;
    font-size: clamp(0.98rem, 1.15vw, 1.08rem);
    line-height: 1.7;
    color: var(--ink-2);
    max-width: 52ch;
  }

  .deck-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: clamp(32px, 6vw, 96px);
    align-items: center;
    margin-top: clamp(40px, 6vh, 72px);
  }

  /* ============ Lectura ============ */
  .reading {
    position: relative;
    min-height: clamp(300px, 40vh, 380px);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .reading-swap {
    animation: read-swap 0.5s var(--ease) both;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  @keyframes read-swap {
    from {
      opacity: 0;
      transform: translateY(16px);
      filter: blur(5px);
    }
    to {
      opacity: 1;
      transform: none;
      filter: blur(0);
    }
  }

  .reading-no {
    font-family: var(--font-mono);
    font-size: 0.7rem;
    letter-spacing: 0.2em;
    color: var(--vio-700);
  }

  .reading-word {
    margin: 0;
    font-size: clamp(2.4rem, 4.6vw, 4.2rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 1;
    color: var(--ink);
  }

  .reading-claim {
    margin: 6px 0 0;
    font-size: clamp(1.05rem, 1.5vw, 1.3rem);
    font-weight: 600;
    color: var(--vio-700);
  }

  .reading-body {
    margin: 0;
    font-size: clamp(0.94rem, 1.05vw, 1.04rem);
    line-height: 1.7;
    color: var(--ink-2);
    max-width: 48ch;
  }

  .reading-foot {
    margin-top: 16px;
  }

  /* perforadora */
  .punch {
    display: flex;
    gap: 10px;
    margin-top: 28px;
  }

  .punch-hole {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 1.5px solid var(--line-strong);
    background: transparent;
    transition: all 0.3s var(--ease);
  }

  .punch-hole.is-done {
    background: var(--vio-200);
    border-color: var(--vio-400);
  }

  .punch-hole.is-on {
    background: var(--vio-600);
    border-color: var(--vio-700);
    box-shadow: 0 0 0 4px var(--vio-100);
    transform: scale(1.15);
  }

  /* ============ Deck ============ */
  .deck-stage {
    position: relative;
    display: flex;
    align-items: flex-end;
    gap: clamp(16px, 2vw, 32px);
    justify-content: flex-end;
  }

  .deck {
    --card-w: clamp(230px, 26vw, 320px);
    --card-h: clamp(320px, 44vh, 420px);
    position: relative;
    width: var(--card-w);
    height: var(--card-h);
  }

  .card {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: clamp(20px, 2vw, 28px);
    border-radius: var(--r-lg);
    border: 1px solid var(--line);
    background: var(--card);
    box-shadow: var(--shadow-pop);
    cursor: pointer;
    text-align: left;
    color: inherit;
    /* baraja: cada carta rota/desplaza según su posición relativa a la activa */
    transform:
      translate3d(calc((var(--ci) - var(--i)) * 14px), calc((var(--ci) - var(--i)) * -7px), 0)
      rotate(calc((var(--ci) - var(--i)) * 2.2deg)) scale(calc(1 - abs(var(--ci) - var(--i)) * 0.045));
    filter: brightness(calc(1 - min(abs(var(--ci) - var(--i)) * 0.09, 0.28)));
    z-index: calc(10 - min(abs(var(--ci) - var(--i)), 9));
    transition: transform 0.55s var(--ease), filter 0.55s var(--ease), opacity 0.4s ease;
    will-change: transform;
  }

  .card.is-active {
    box-shadow: 0 32px 70px -28px rgba(91, 33, 182, 0.45);
  }

  /* Las cartas lejanas se separan solo con brightness (opacas): con
     opacity el texto de las de atrás se transparenta a través de las
     de delante y se lee doble. */
  .card:focus-visible {
    outline: 2px solid var(--vio-600);
    outline-offset: 4px;
  }

  .card-edge {
    position: absolute;
    top: 14px;
    left: 14px;
    right: 14px;
    bottom: 14px;
    border: 1.5px dashed rgba(124, 58, 237, 0.28);
    border-radius: calc(var(--r-lg) - 10px);
    pointer-events: none;
  }

  .card-no {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.2em;
    color: var(--ink-3);
  }

  .card-word {
    margin-top: 10px;
    font-family: var(--font-display);
    font-size: clamp(1.6rem, 2.4vw, 2.2rem);
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.02;
    color: var(--ink);
  }

  .card-claim {
    margin-top: 10px;
    font-size: 0.86rem;
    line-height: 1.5;
    color: var(--ink-2);
    max-width: 30ch;
  }

  .card-foot {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
  }

  .cf-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--vio-600);
  }

  .cf-line {
    flex: 1;
    height: 1px;
    background: repeating-linear-gradient(90deg, var(--line-strong) 0 6px, transparent 6px 12px);
  }

  /* sello en la esquina de la tarjeta activa */
  .card.is-active::after {
    content: '✓';
    position: absolute;
    top: 18px;
    right: 18px;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--ok);
    color: #fff;
    font-size: 0.9rem;
    font-weight: 700;
    box-shadow: 0 6px 16px -6px rgba(15, 157, 108, 0.6);
    animation: seal-pop 0.45s var(--ease) both;
  }

  @keyframes seal-pop {
    from {
      transform: scale(0) rotate(-30deg);
    }
    60% {
      transform: scale(1.15) rotate(8deg);
    }
    to {
      transform: scale(1) rotate(0);
    }
  }

  /* ============ Mascota ============ */
  .deck-bot {
    width: clamp(110px, 12vw, 170px);
    height: auto;
    flex: none;
    filter: drop-shadow(0 20px 28px rgba(91, 33, 182, 0.2));
    animation: bot-sway 6s ease-in-out infinite;
  }

  @keyframes bot-sway {
    0%,
    100% {
      transform: rotate(-2deg) translateY(0);
    }
    50% {
      transform: rotate(2deg) translateY(-8px);
    }
  }

  /* ============ Responsive ============ */
  @media (max-width: 900px) {
    .deck-grid {
      grid-template-columns: 1fr;
    }

    .reading {
      min-height: 0;
    }

    .deck-stage {
      justify-content: center;
      flex-direction: column-reverse;
      align-items: center;
    }

    .deck-bot {
      width: clamp(90px, 22vw, 120px);
    }

    .card {
      /* en móvil el deck se aplana: cada carta se muestra plana */
      transform: none;
      filter: none;
      position: relative;
      inset: auto;
      width: 100%;
      height: auto;
      min-height: 150px;
      margin-bottom: 14px;
      display: none;
    }

    .card.is-active {
      display: flex;
    }

    .card-claim {
      max-width: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .deck-bot {
      animation: none;
    }

    .card {
      transform: none;
      filter: none;
    }
  }
</style>
```

## src/lib/components/SystemOrbit.svelte

```svelte
<script>
  /**
   * SystemOrbit — ESCENA 05 · "El tablero de instrumentos".
   *
   * Concepto nuevo: BENTO GRID orgánico (no uniforme) con una pieza
   * central dominante: la mascota 'open' dentro de una "ventana de
   * sistema" con barra de título. Las 8 capacidades se reparten en
   * celdas de distintos tamaños con tilt 3D al puntero y borde de luz.
   *   · Grid asimétrico: la pieza central ocupa 2 filas.
   *   · Tilt 3D + brillo especular en cada celda (microinteracción).
   *   · Iconografía consistente + spec mono en cada celda.
   */
  import { inview } from '../actions/inview'
  import Icon from './Icon.svelte'

  const features = [
    {
      code: 'F-01',
      title: 'Conexión de fuentes',
      body: 'Añade enlaces, archivos y detalles de tus proyectos y certificaciones.',
      spec: 'Disponible · carga manual',
      icon: 'link',
      area: 'a',
    },
    {
      code: 'F-02',
      title: 'Análisis mediante IA',
      body: 'Visión: estructurar habilidades a partir de evidencia, siempre con revisión humana.',
      spec: 'Visión del proyecto',
      icon: 'sparkle',
      area: 'b',
    },
    {
      code: 'F-03',
      title: 'Certificación blockchain',
      body: 'Genera una huella y registra su integridad en Polygon Amoy cuando la certificación está configurada.',
      spec: 'Disponible · red de prueba',
      icon: 'blocks',
      area: 'c',
    },
    {
      code: 'F-04',
      title: 'Identidad soberana',
      body: 'Construye y revisa un perfil con tus proyectos, certificaciones y logros.',
      spec: 'Disponible · perfil editable',
      icon: 'shield',
      area: 'd',
    },
    {
      code: 'F-05',
      title: 'Verificación pública',
      body: 'Consulta una huella sin crear cuenta. La veracidad del contenido requiere contexto.',
      spec: '#/verificar',
      icon: 'check',
      area: 'e',
    },
    {
      code: 'F-06',
      title: 'Privacidad selectiva',
      body: 'Los archivos quedan fuera de la cadena. Los permisos granulares de compartición son parte de la visión.',
      spec: 'Actual · archivos fuera de cadena',
      icon: 'lock',
      area: 'f',
    },
    {
      code: 'F-07',
      title: 'Billetera de reputación',
      body: 'Conecta tu Pali Wallet para firmar operaciones compatibles con redes EVM.',
      spec: 'Pali Wallet · EVM',
      icon: 'send',
      area: 'g',
    },
    {
      code: 'F-08',
      title: 'Marketplace de talento',
      body: 'Visión: conectar profesionales y organizaciones mediante evidencia que pueda revisarse.',
      spec: 'Visión: en desarrollo',
      icon: 'users',
      area: 'h',
    },
  ]

  let root = $state(null)

  /* Tilt 3D por celda (solo puntero fino) */
  function tilt(node) {
    if (typeof window === 'undefined') return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    function onMove(e) {
      const r = node.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      node.style.setProperty('--tx', px.toFixed(3))
      node.style.setProperty('--ty', py.toFixed(3))
    }

    function onLeave() {
      node.style.setProperty('--tx', '0')
      node.style.setProperty('--ty', '0')
    }

    node.addEventListener('pointermove', onMove)
    node.addEventListener('pointerleave', onLeave)
    return {
      destroy() {
        node.removeEventListener('pointermove', onMove)
        node.removeEventListener('pointerleave', onLeave)
      },
    }
  }
</script>

<section class="bento-scene" bind:this={root} aria-labelledby="features-title">
  <div class="lp-container">
    <header class="bento-head" use:inview>
      <p class="lp-kicker">05 · Características</p>
      <h2 id="features-title" class="bento-title">
        Ocho instrumentos, <em>un solo propósito.</em>
      </h2>
    </header>

    <div class="bento">
      <!-- pieza central: la mascota en una ventana de sistema -->
      <div class="cell cell-core" use:inview={{ variant: 'scale', delay: 60 }}>
        <div class="syswin">
          <div class="syswin-bar" aria-hidden="true">
            <span class="sw-dot"></span>
            <span class="sw-dot"></span>
            <span class="sw-dot"></span>
            <span class="syswin-title">aletheia://identidad</span>
          </div>
          <div class="syswin-body" data-depth="mid">
            <img src="/bots/bot-open.png" alt="" aria-hidden="true" width="489" height="560" loading="lazy" />
            <p class="syswin-caption">Bienvenido a tu taller de reputación</p>
          </div>
        </div>
      </div>

      {#each features as f (f.code)}
        <div class="cell cell-{f.area}" use:inview={{ delay: 40 }}>
          <span class="cell-shine" aria-hidden="true"></span>
          <div class="cell-head">
            <span class="cell-icon"><Icon name={f.icon} size={17} /></span>
            <span class="cell-code">{f.code}</span>
          </div>
          <h3 class="cell-title">{f.title}</h3>
          <p class="cell-body">{f.body}</p>
          <span class="cell-spec">{f.spec}</span>
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  .bento-scene {
    position: relative;
    /* Aire superior = header (64px) + respiro real (ver .desk). */
    padding-block: clamp(112px, 16vh, 190px) clamp(90px, 13vh, 160px);
    background: var(--paper-2);
    border-block: 1px solid var(--line);
    overflow: clip;
  }

  .bento-head {
    max-width: 720px;
  }

  .bento-title {
    margin-top: 16px;
    font-size: clamp(2.1rem, 4.4vw, 3.8rem);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.04em;
  }

  .bento-title em {
    font-style: normal;
    color: var(--vio-600);
  }

  /* ============ Bento grid asimétrico ============ */
  .bento {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    grid-template-rows: repeat(3, auto);
    gap: clamp(14px, 1.6vw, 22px);
    margin-top: clamp(40px, 6vh, 72px);
  }

  .cell {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: clamp(20px, 2vw, 26px);
    border-radius: var(--r-lg);
    border: 1px solid var(--line);
    background: var(--card);
    box-shadow: var(--shadow-card);
    overflow: hidden;
    transform: perspective(700px)
      rotateX(calc(var(--ty, 0) * -4deg))
      rotateY(calc(var(--tx, 0) * 5deg));
    transition: transform 0.25s ease-out, border-color 0.25s ease, box-shadow 0.3s ease;
    transform-style: preserve-3d;
  }

  .cell:hover {
    border-color: rgba(124, 58, 237, 0.4);
    box-shadow: var(--shadow-pop);
  }

  /* brillo especular que sigue al puntero */
  .cell-shine {
    position: absolute;
    inset: 0;
    background: radial-gradient(
      240px circle at calc(50% + var(--tx, 0) * 240px) calc(50% + var(--ty, 0) * 240px),
      rgba(139, 92, 246, 0.1),
      transparent 60%
    );
    opacity: 0;
    transition: opacity 0.3s ease;
    pointer-events: none;
  }

  .cell:hover .cell-shine {
    opacity: 1;
  }

  /* áreas: pieza central 2x2 */
  .cell-core {
    grid-column: 2 / span 2;
    grid-row: 1 / span 2;
    padding: 0;
    background: linear-gradient(160deg, var(--vio-700), var(--vio-600) 55%, var(--vio-500));
    border: none;
    box-shadow: 0 30px 70px -30px rgba(91, 33, 182, 0.6);
    overflow: hidden;
  }

  .cell-a {
    grid-column: 1;
    grid-row: 1;
  }
  .cell-b {
    grid-column: 4;
    grid-row: 1;
  }
  .cell-c {
    grid-column: 1;
    grid-row: 2;
  }
  .cell-d {
    grid-column: 4;
    grid-row: 2;
  }
  .cell-e {
    grid-column: 1 / span 2;
    grid-row: 3;
  }
  .cell-f {
    grid-column: 3;
    grid-row: 3;
  }
  .cell-g {
    grid-column: 4;
    grid-row: 3;
  }
  /* h: sin área → omitida del grid (se usa inline en el array para futuro) */

  /* ============ Ventana de sistema ============ */
  .syswin {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: clamp(300px, 44vh, 430px);
  }

  .syswin-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 12px 16px;
    background: rgba(23, 19, 31, 0.22);
  }

  .sw-dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: rgba(246, 243, 236, 0.4);
  }

  .sw-dot:first-child {
    background: var(--amber);
  }

  .syswin-title {
    margin-left: auto;
    font-family: var(--font-mono);
    font-size: 0.64rem;
    letter-spacing: 0.12em;
    color: rgba(246, 243, 236, 0.7);
  }

  .syswin-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 18px 22px 24px;
    text-align: center;
  }

  .syswin-body img {
    width: clamp(150px, 17vw, 220px);
    height: auto;
    filter: drop-shadow(0 20px 26px rgba(23, 19, 31, 0.3));
    animation: core-float 5s ease-in-out infinite;
  }

  @keyframes core-float {
    0%,
    100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-10px);
    }
  }

  .syswin-caption {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.7rem;
    letter-spacing: 0.1em;
    color: rgba(246, 243, 236, 0.85);
  }

  /* ============ Celdas de contenido ============ */
  .cell-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .cell-icon {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--vio-100);
    color: var(--vio-700);
    flex: none;
  }

  .cell-code {
    font-family: var(--font-mono);
    font-size: 0.62rem;
    letter-spacing: 0.14em;
    color: var(--ink-3);
  }

  .cell-title {
    margin: 4px 0 0;
    font-size: clamp(1.02rem, 1.25vw, 1.2rem);
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .cell-body {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.6;
    color: var(--ink-2);
  }

  .cell-spec {
    margin-top: auto;
    padding-top: 10px;
    font-family: var(--font-mono);
    font-size: 0.64rem;
    letter-spacing: 0.08em;
    color: var(--vio-700);
    border-top: 1px dashed var(--line);
  }

  /* ============ Responsive ============ */
  @media (max-width: 1080px) {
    .bento {
      grid-template-columns: repeat(2, 1fr);
      grid-template-rows: auto;
    }

    .cell-core {
      grid-column: 1 / span 2;
      grid-row: auto;
    }

    .cell-a,
    .cell-b,
    .cell-c,
    .cell-d,
    .cell-e,
    .cell-f,
    .cell-g {
      grid-column: auto;
      grid-row: auto;
    }

    .cell-e {
      grid-column: 1 / span 2;
    }
  }

  @media (max-width: 620px) {
    .bento {
      grid-template-columns: 1fr;
    }

    .cell-core,
    .cell-e {
      grid-column: 1;
    }

    .syswin {
      min-height: 260px;
    }

    .syswin-body img {
      width: 130px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cell {
      transform: none;
    }

    .syswin-body img {
      animation: none;
    }
  }
</style>
```

## src/lib/components/AuthorSignature.svelte

```svelte
<script>
  /**
   * AuthorSignature — ESCENA 06 · "El cierre de obra".
   *
   * Concepto nuevo: INVERSIÓN DRAMÁTICA — la landing clara termina en un
   * panel de tinta oscura (el único de la página): firma de autor tipo
   * "cierre de libro". La mascota 'heart' ilumina la escena desde abajo.
   *   · Nombre gigante en outline que el contenido atraviesa.
   *   · Retrato con marco de sello (máscara circular + borde punteado).
   *   · Ledger de métricas con puntos guía + skills como barras de tinta.
   *   · Firma: hash + estado verificado al pie.
   */
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'
  import { inview } from '../actions/inview'

  const tabs = [
    {
      id: 'vision',
      label: 'Visión & Propósito',
      content:
        'Aletheia nace como una respuesta a la fragmentación de la identidad profesional. A través de Inteligencia Artificial y la inmutabilidad de Blockchain, construimos un pasaporte de reputación técnica descentralizado y matemáticamente verificable.',
    },
    {
      id: 'stack',
      label: 'Arquitectura Tech',
      content:
        'Especializado en arquitecturas full-stack modernas: Svelte/SvelteKit, Smart Contracts (Solidity/EVM), desarrollo de modelos IA orientados a taxonomía de código y diseño de sistemas distribuidos.',
    },
    {
      id: 'credentials',
      label: 'Validación & Red',
      content:
        'Proyecto desarrollado por Carlos Alejandro Caycho Casas, estudiante de Análisis de Sistemas en Valle Grande, Cañete, Lima, Perú.',
    },
  ]

  const metrics = [
    { label: 'PROYECTO', val: 'ALETHEIA v1.0' },
    { label: 'AUTOR', val: 'C. A. CAYCHO C.' },
    { label: 'ROL', val: 'LEAD DEVELOPER' },
    { label: 'UBICACIÓN', val: 'LIMA, PERÚ' },
    { label: 'INSTITUCIÓN', val: 'VALLE GRANDE' },
  ]

  const skills = [
    { name: 'Svelte / SvelteKit', level: '95%', tag: 'CORE' },
    { name: 'Blockchain & EVM', level: '90%', tag: 'WEB3' },
    { name: 'IA & LLM Agents', level: '88%', tag: 'AI' },
    { name: 'TypeScript & Node', level: '92%', tag: 'DEV' },
  ]

  let activeTab = $state('vision')
</script>

<section class="finale" aria-labelledby="dev-title">
  <!-- nombre gigante de fondo -->
  <span class="watermark" data-depth="back" aria-hidden="true">CAYCHO</span>

  <!-- mascota iluminando desde abajo -->
  <img class="finale-bot" data-depth="front" src="/bots/bot-heart.png" alt="" aria-hidden="true" width="302" height="560" loading="lazy" />

  <div class="lp-container finale-inner">
    <header class="finale-head" use:inview>
      <p class="lp-kicker finale-kicker">06 · Cierre</p>
      <h2 id="dev-title" class="finale-title">Firma del <em>Desarrollador</em></h2>
    </header>

    <div class="finale-grid">
      <!-- retrato con sello -->
      <figure class="portrait" use:inview={{ variant: 'scale', delay: 60 }}>
        <div class="portrait-mask">
          <img src="/perfil.png" alt="Carlos Alejandro Caycho Casas" width="288" height="288" loading="lazy" />
        </div>
        <figcaption class="portrait-cap">
          <Icon name="shield" size={13} />
          AUTOR DEL PROYECTO
        </figcaption>
      </figure>

      <!-- placa: identidad + tabs -->
      <div class="plate" use:inview={{ delay: 120 }}>
        <div class="identity">
          <h3 class="author-name">Carlos Alejandro Caycho Casas</h3>
          <p class="author-role">Full-Stack Architect &amp; AI System Designer</p>
        </div>

        <nav class="tabs" aria-label="Secciones del perfil">
          {#each tabs as t (t.id)}
            <button
              type="button"
              class="tab"
              class:is-active={activeTab === t.id}
              onclick={() => (activeTab = t.id)}
              aria-pressed={activeTab === t.id}
            >
              {t.label}
            </button>
          {/each}
        </nav>

        <div class="tab-panel" aria-live="polite">
          {#key activeTab}
            <p class="panel-body">{tabs.find((t) => t.id === activeTab)?.content}</p>
          {/key}
        </div>
      </div>

      <!-- ledger + skills -->
      <div class="ledger" use:inview={{ delay: 180 }}>
        <div class="meta-list">
          {#each metrics as m (m.label)}
            <div class="meta-item">
              <span class="meta-label">{m.label}</span>
              <span class="meta-dots" aria-hidden="true"></span>
              <span class="meta-val">{m.val}</span>
            </div>
          {/each}
        </div>

        <div class="skills">
          <p class="skills-title">HABILIDADES CLAVE</p>
          {#each skills as s (s.name)}
            <div class="skill-row">
              <div class="skill-info">
                <span>{s.name}</span>
                <span class="skill-tag">{s.tag}</span>
              </div>
              <div class="skill-track">
                <div class="skill-fill" style="--w: {s.level}"></div>
              </div>
            </div>
          {/each}
        </div>
      </div>
    </div>

    <!-- pie de firma -->
    <footer class="finale-foot" use:inview>
      <span class="hash-chip">
        <b>ALETHEIA</b>
        Identidad profesional con evidencia
      </span>
      <span class="foot-sep" aria-hidden="true"></span>
      <span class="status-chip">
        <i aria-hidden="true"></i>
        EN DESARROLLO
      </span>
    </footer>
  </div>
</section>

<style>
  .finale {
    position: relative;
    /* Aire superior = header (64px) + respiro real (ver .desk). */
    padding-block: clamp(112px, 16vh, 190px) clamp(90px, 13vh, 160px);
    background: linear-gradient(180deg, var(--ink) 0%, #221a33 60%, var(--vio-700) 130%);
    color: var(--paper);
    overflow: clip;
  }

  .finale :is(h2, h3) {
    color: var(--paper);
  }

  .watermark {
    position: absolute;
    top: 4%;
    left: 50%;
    transform: translateX(-50%);
    font-family: var(--font-display);
    font-size: clamp(9rem, 24vw, 22rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 0.8;
    color: transparent;
    -webkit-text-stroke: 1px rgba(196, 181, 253, 0.14);
    pointer-events: none;
    user-select: none;
  }

  .finale-bot {
    position: absolute;
    bottom: -6%;
    right: 2%;
    width: clamp(150px, 18vw, 260px);
    height: auto;
    opacity: 0.9;
    filter: drop-shadow(0 0 60px rgba(139, 92, 246, 0.55));
    animation: bot-glow 6s ease-in-out infinite;
    pointer-events: none;
  }

  @keyframes bot-glow {
    0%,
    100% {
      transform: translateY(0);
      opacity: 0.85;
    }
    50% {
      transform: translateY(-12px);
      opacity: 1;
    }
  }

  .finale-inner {
    position: relative;
    z-index: 1;
  }

  .finale-kicker {
    color: var(--vio-300);
  }

  .finale-kicker::before {
    background: var(--vio-300);
    box-shadow: 0 0 0 4px rgba(196, 181, 253, 0.15);
  }

  .finale-title {
    margin-top: 16px;
    font-size: clamp(2.1rem, 4.4vw, 3.8rem);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.04em;
  }

  .finale-title em {
    font-style: normal;
    color: var(--vio-300);
  }

  .finale-grid {
    display: grid;
    grid-template-columns: auto minmax(0, 1.2fr) minmax(0, 1fr);
    gap: clamp(28px, 4.5vw, 64px);
    align-items: center;
    margin-top: clamp(40px, 6vh, 72px);
  }

  /* ============ Retrato ============ */
  .portrait {
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .portrait-mask {
    position: relative;
    width: clamp(150px, 15vw, 210px);
    aspect-ratio: 1;
    border-radius: 44% 44% 40% 40%;
    overflow: hidden;
    border: 2px solid rgba(196, 181, 253, 0.35);
    box-shadow:
      0 0 0 6px rgba(196, 181, 253, 0.08),
      0 24px 50px -20px rgba(0, 0, 0, 0.6);
  }

  .portrait-mask::after {
    content: '';
    position: absolute;
    inset: 8px;
    border: 1.5px dashed rgba(196, 181, 253, 0.4);
    border-radius: inherit;
    pointer-events: none;
  }

  .portrait-mask img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.6s var(--ease);
  }

  .portrait:hover .portrait-mask img {
    transform: scale(1.06);
  }

  .portrait-cap {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    font-family: var(--font-mono);
    font-size: 0.62rem;
    letter-spacing: 0.18em;
    color: var(--vio-300);
  }

  /* ============ Placa ============ */
  .plate {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .author-name {
    margin: 0;
    font-size: clamp(1.4rem, 2.2vw, 2rem);
    font-weight: 700;
    letter-spacing: -0.03em;
  }

  .author-role {
    margin: 6px 0 0;
    font-family: var(--font-mono);
    font-size: 0.74rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--vio-300);
  }

  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .tab {
    padding: 0.5rem 1rem;
    border-radius: 999px;
    border: 1px solid rgba(196, 181, 253, 0.25);
    background: transparent;
    color: rgba(246, 243, 236, 0.75);
    font-family: var(--font-mono);
    font-size: 0.7rem;
    letter-spacing: 0.06em;
    cursor: pointer;
    transition: all 0.25s var(--ease);
  }

  .tab:hover {
    border-color: rgba(196, 181, 253, 0.5);
    color: var(--paper);
  }

  .tab.is-active {
    background: var(--paper);
    border-color: var(--paper);
    color: var(--ink);
    font-weight: 600;
  }

  .tab:focus-visible {
    outline: 2px solid var(--vio-300);
    outline-offset: 2px;
  }

  .tab-panel {
    min-height: 96px;
  }

  .panel-body {
    margin: 0;
    font-size: 0.95rem;
    line-height: 1.75;
    color: rgba(246, 243, 236, 0.82);
    animation: panel-in 0.45s var(--ease) both;
  }

  @keyframes panel-in {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  /* ============ Ledger + skills ============ */
  .ledger {
    display: flex;
    flex-direction: column;
    gap: 28px;
  }

  .meta-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .meta-item {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-family: var(--font-mono);
    font-size: 0.72rem;
    letter-spacing: 0.1em;
  }

  .meta-label {
    color: rgba(246, 243, 236, 0.5);
  }

  .meta-dots {
    flex: 1;
    border-bottom: 1px dotted rgba(196, 181, 253, 0.3);
    transform: translateY(-3px);
  }

  .meta-val {
    color: var(--paper);
    font-weight: 600;
  }

  .skills-title {
    margin: 0 0 12px;
    font-family: var(--font-mono);
    font-size: 0.64rem;
    letter-spacing: 0.22em;
    color: rgba(246, 243, 236, 0.55);
  }

  .skill-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 14px;
  }

  .skill-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: var(--font-mono);
    font-size: 0.74rem;
    color: rgba(246, 243, 236, 0.85);
  }

  .skill-tag {
    font-size: 0.58rem;
    letter-spacing: 0.16em;
    color: var(--vio-300);
  }

  .skill-track {
    height: 5px;
    border-radius: 999px;
    background: rgba(196, 181, 253, 0.14);
    overflow: hidden;
  }

  .skill-fill {
    height: 100%;
    width: var(--w);
    border-radius: inherit;
    background: linear-gradient(90deg, var(--vio-400), var(--amber));
    box-shadow: 0 0 10px rgba(167, 139, 250, 0.5);
    transform-origin: left center;
    animation: skill-fill 1.2s var(--ease) 0.3s both;
  }

  @keyframes skill-fill {
    from {
      transform: scaleX(0);
    }
    to {
      transform: scaleX(1);
    }
  }

  /* ============ Pie ============ */
  .finale-foot {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
    margin-top: clamp(44px, 7vh, 80px);
    padding-top: 22px;
    border-top: 1px solid rgba(196, 181, 253, 0.16);
    font-family: var(--font-mono);
    font-size: 0.7rem;
    letter-spacing: 0.08em;
  }

  .hash-chip {
    color: rgba(246, 243, 236, 0.7);
  }

  .hash-chip b {
    color: var(--vio-300);
    font-weight: 600;
  }

  .foot-sep {
    flex: 1;
    height: 1px;
    min-width: 40px;
    background: rgba(196, 181, 253, 0.16);
  }

  .status-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.45rem 0.9rem;
    border-radius: 999px;
    border: 1px solid rgba(110, 231, 183, 0.4);
    color: #6ee7b7;
    background: rgba(110, 231, 183, 0.08);
  }

  .status-chip i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #6ee7b7;
    box-shadow: 0 0 8px rgba(110, 231, 183, 0.8);
    animation: status-pulse 2.4s ease-in-out infinite;
  }

  @keyframes status-pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.4;
    }
  }

  /* ============ Responsive ============ */
  @media (max-width: 1080px) {
    .finale-grid {
      grid-template-columns: 1fr 1fr;
    }

    .portrait {
      grid-column: 1 / span 2;
      flex-direction: row;
      justify-content: flex-start;
    }
  }

  @media (max-width: 720px) {
    .finale-grid {
      grid-template-columns: 1fr;
    }

    .portrait {
      grid-column: 1;
    }

    .finale-bot {
      opacity: 0.25;
      right: -12%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .finale-bot {
      animation: none;
    }

    .skill-fill {
      animation: none;
    }
  }
</style>
```

## src/lib/components/FinalCta.svelte

```svelte
<script>
  /**
   * FinalCta — CIERRE · "El llamado".
   *
   * Propuesta: banda de tinta (oscura) con la mascota 'cheer' y dos
   * acciones: crear identidad (panel) y verificar una huella. Incluye
   * un mini-FAQ de 3 preguntas reales del producto (respuestas basadas
   * en la Fase 1 implementada, sin inventar funciones).
   */
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'
  import { inview } from '../actions/inview'

  const faqs = [
    {
      q: '¿Necesito saber de blockchain?',
      a: 'Puedes empezar por tu perfil y tus evidencias. Para registrar una huella en la red de prueba necesitarás una billetera compatible. Los archivos quedan fuera de la cadena.',
    },
    {
      q: '¿Qué se guarda en la blockchain?',
      a: 'Únicamente la huella SHA-256 de la evidencia que eliges certificar, como bytes32 en Polygon Amoy. Nada de archivos personales ni metadatos sensibles.',
    },
    {
      q: '¿Quién puede verificar mi huella?',
      a: 'Cualquiera. Desde la página de verificación pública (#/verificar) se comprueba el estado del registro sin crear cuenta ni depender de tu palabra.',
    },
  ]

  let open = $state(0)
</script>

<section class="cta-scene" aria-labelledby="cta-title">
  <div class="lp-container">
    <div class="cta-panel" use:inview={{ variant: 'scale' }}>
      <!-- mascota celebrando -->
      <img class="cta-bot" data-depth="mid" src="/bots/bot-cheer.png" alt="" aria-hidden="true" width="299" height="560" loading="lazy" />

      <div class="cta-copy">
        <p class="cta-kicker">Empieza hoy</p>
        <h2 id="cta-title" class="cta-title">Tu reputación ya existe. <em>Agrégale pruebas.</em></h2>
        <p class="cta-sub">
          Empieza por un proyecto del que estés orgulloso. Añade su evidencia,
          revisa los datos y genera tu primera huella.
        </p>

        <div class="cta-actions">
          <a class="lp-btn lp-btn-paper" href="#/panel" data-open-profile>
            Añadir mi primera evidencia
            <Icon name="arrow" size={17} />
          </a>
          <a class="lp-btn lp-btn-ghostdark" href="#/verificar">
            Verificar una huella
          </a>
        </div>
      </div>

      <!-- FAQ compacto -->
      <div class="faq" use:inview={{ delay: 120 }}>
        {#each faqs as f, i (f.q)}
          <div class="faq-item" class:is-open={open === i}>
            <button
              type="button"
              class="faq-q"
              onclick={() => (open = open === i ? -1 : i)}
              aria-expanded={open === i}
              aria-controls={"faq-answer-" + i}
            >
              <span>{f.q}</span>
              <span class="faq-plus" aria-hidden="true"><Icon name="plus" size={14} /></span>
            </button>
            <div class="faq-a" id={"faq-answer-" + i} hidden={open !== i}>
              <p>{f.a}</p>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .cta-scene {
    /* Aire superior = header (64px) + respiro real (ver .desk). */
    padding-block: clamp(112px, 16vh, 190px) clamp(90px, 12vh, 150px);
    background: var(--paper);
  }

  .cta-panel {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(280px, 0.85fr);
    gap: clamp(32px, 5vw, 72px);
    padding: clamp(36px, 5vw, 72px);
    border-radius: calc(var(--r-lg) + 8px);
    background:
      radial-gradient(60% 70% at 84% 110%, rgba(139, 92, 246, 0.35), transparent 65%),
      linear-gradient(150deg, var(--ink) 0%, #241b38 100%);
    color: var(--paper);
    overflow: hidden;
    box-shadow: 0 40px 90px -40px rgba(23, 19, 31, 0.55);
  }

  .cta-bot {
    position: absolute;
    bottom: -4%;
    left: 34%;
    width: clamp(120px, 14vw, 200px);
    height: auto;
    filter: drop-shadow(0 0 44px rgba(139, 92, 246, 0.6));
    animation: cta-bounce 4.5s ease-in-out infinite;
    pointer-events: none;
  }

  @keyframes cta-bounce {
    0%,
    100% {
      transform: translateY(0) rotate(-2deg);
    }
    50% {
      transform: translateY(-14px) rotate(2deg);
    }
  }

  .cta-copy {
    position: relative;
    z-index: 1;
    max-width: 520px;
  }

  .cta-kicker {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    color: var(--vio-300);
  }

  .cta-title {
    margin: 16px 0 0;
    font-size: clamp(1.9rem, 3.6vw, 3.2rem);
    font-weight: 700;
    line-height: 1.06;
    letter-spacing: -0.04em;
  }

  .cta-title em {
    font-style: normal;
    color: var(--vio-300);
  }

  .cta-sub {
    margin: 16px 0 0;
    font-size: clamp(0.95rem, 1.1vw, 1.05rem);
    line-height: 1.7;
    color: rgba(246, 243, 236, 0.75);
    max-width: 44ch;
  }

  .cta-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: 28px;
  }

  /* botones para fondo oscuro */
  .lp-btn-paper {
    background: var(--paper);
    border-color: var(--paper);
    color: var(--ink);
  }

  .lp-btn-paper:hover {
    background: var(--vio-200);
    border-color: var(--vio-200);
    color: var(--vio-700);
    box-shadow: 0 16px 40px -16px rgba(196, 181, 253, 0.45);
    transform: translateY(-2px);
  }

  .lp-btn-ghostdark {
    background: transparent;
    border: 1.5px solid rgba(196, 181, 253, 0.4);
    color: var(--paper);
  }

  .lp-btn-ghostdark:hover {
    border-color: var(--paper);
    background: rgba(246, 243, 236, 0.08);
    transform: translateY(-2px);
  }

  /* ============ FAQ ============ */
  .faq {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 10px;
    align-self: center;
  }

  .faq-item {
    border: 1px solid rgba(196, 181, 253, 0.2);
    border-radius: var(--r-md);
    background: rgba(246, 243, 236, 0.04);
    overflow: hidden;
    transition: border-color 0.3s ease, background 0.3s ease;
  }

  .faq-item.is-open {
    border-color: rgba(196, 181, 253, 0.45);
    background: rgba(246, 243, 236, 0.07);
  }

  .faq-q {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 1rem 1.2rem;
    border: none;
    background: none;
    color: var(--paper);
    font-family: var(--font-display);
    font-size: 0.92rem;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }

  .faq-q:focus-visible {
    outline: 2px solid var(--vio-300);
    outline-offset: -2px;
  }

  .faq-plus {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: 1px solid rgba(196, 181, 253, 0.35);
    color: var(--vio-300);
    flex: none;
    transition: transform 0.35s var(--ease), background 0.25s ease, color 0.25s ease;
  }

  .faq-item.is-open .faq-plus {
    transform: rotate(45deg);
    background: var(--paper);
    color: var(--ink);
  }

  .faq-a {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.45s var(--ease);
  }

  .faq-a p {
    overflow: hidden;
    margin: 0;
    padding: 0 1.2rem;
    font-size: 0.86rem;
    line-height: 1.65;
    color: rgba(246, 243, 236, 0.72);
    opacity: 0;
    transition: opacity 0.35s ease 0.05s, padding 0.45s var(--ease);
  }

  .faq-item.is-open .faq-a {
    grid-template-rows: 1fr;
  }

  .faq-item.is-open .faq-a p {
    opacity: 1;
    padding-bottom: 1.1rem;
  }

  /* ============ Responsive ============ */
  @media (max-width: 980px) {
    .cta-panel {
      grid-template-columns: 1fr;
    }

    .cta-bot {
      position: static;
      order: -1;
      width: 110px;
      margin: -8px 0 -18px;
    }

    .faq {
      width: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cta-bot {
      animation: none;
    }
  }
</style>
```

## src/lib/components/SceneHud.svelte

```svelte
<script>
  import { onMount } from 'svelte'
  import { CHAPTERS } from '../scroll/chapters'
  import { scrollToSection } from '../scroll/smooth'
  let index = $state(0)
  let paused = $state(false)
  let reduced = $state(false)
  let progress = $state(0)
  function toggle() {
    paused = !paused
    document.documentElement.dataset.motion = paused ? 'off' : 'on'
    window.dispatchEvent(new Event('atlas-motion'))
  }
  function next() {
    const target = document.getElementById(CHAPTERS[(index + 1) % CHAPTERS.length].id)
    if (target) scrollToSection(target)
  }
  onMount(() => {
    paused = document.documentElement.dataset.motion === 'off'
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const preference = () => { reduced = media.matches }
    preference()
    media.addEventListener('change', preference)
    let frame = 0
    let positions = []
    // Geometría solo en resize/refresh; el scroll lee valores ya calculados.
    const measure = () => {
      positions = CHAPTERS.map(c => {
        const node = document.getElementById(c.id)
        return node ? node.getBoundingClientRect().top + window.scrollY : 0
      })
      update()
    }
    const update = () => {
      frame = 0
      const y = window.scrollY + window.innerHeight * .3
      let nextIndex = 0
      positions.forEach((top, i) => { if (y >= top) nextIndex = i })
      index = nextIndex
      const start = positions[index] || 0
      const end = positions[index + 1] || document.documentElement.scrollHeight
      progress = Math.max(0, Math.min(1, (y - start) / Math.max(1, end - start)))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const observer = new ResizeObserver(measure)
    observer.observe(document.querySelector('.lp'))
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      media.removeEventListener('change', preference)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', measure)
    }
  })
</script>
<div class="atlas-hud">
  <button class="chapter-button" onclick={next} aria-label={index === 7 ? 'Volver al inicio' : 'Ir al siguiente capítulo'}>
    <span>{CHAPTERS[index].num}</span> {CHAPTERS[index].label} <span aria-hidden="true">↘</span>
    <i style={'transform: scaleX(' + progress + ')'} aria-hidden="true"></i>
  </button>
  <button class="motion-button" onclick={toggle} aria-pressed={paused || reduced} disabled={reduced} aria-label="Pausar movimiento">
    <span aria-hidden="true">{paused || reduced ? 'Ⅱ' : '◌'}</span>
    {reduced ? 'Movimiento reducido' : paused ? 'Reanudar movimiento' : 'Pausar movimiento'}
  </button>
</div>
<style>
  .atlas-hud { position: fixed; bottom: 18px; left: 24px; right: 24px; z-index: 940; display: flex; justify-content: space-between; gap: 12px; pointer-events: none; }
  button { position: relative; pointer-events: auto; border: 1px solid #d8d0e2; border-radius: 30px; background: #fffdf8; color: #4a4358; min-height: 44px; padding: 10px 18px; font: .72rem var(--font-body); cursor: pointer; display: flex; align-items: center; gap: 12px; overflow: hidden; }
  button > span:first-child { color: #6d28d9; font-family: var(--font-mono); }
  button:focus-visible { outline: 3px solid #7c3aed; outline-offset: 4px; }
  button:disabled { cursor: default; }
  i { position: absolute; bottom: 0; height: 2px; background: #7c3aed; left: 12px; right: 12px; transform-origin: left; }
  @media (max-width: 900px) { .chapter-button { display: none; } .atlas-hud { justify-content: flex-end; bottom: 10px; right: 12px; } .motion-button { font-size: .65rem; padding: 8px 12px; } }
</style>
```

## src/lib/components/ScrollScene.svelte

```svelte
<script>
  // Altura natural: sin recortes ni scroll vacío.
  let { children, id = '', isHero = false, next = '', bridge = '', num = '' } = $props()
</script>
<section {id} class="scene" class:is-hero={isHero} aria-label={isHero ? 'Introducción' : 'Capítulo ' + num}>
  <div class="scene-stage">{@render children()}</div>
  {#if next}
    <a class="chapter-bridge" href={'#' + next}>
      <span class="bridge-index" aria-hidden="true">{num}</span>
      <span>{bridge}</span>
      <span class="bridge-line" aria-hidden="true"><i></i></span>
      <span aria-hidden="true">↘</span>
    </a>
  {/if}
</section>
<style>
  .scene { position: relative; scroll-margin-top: 76px; }
  .scene-stage { position: relative; isolation: isolate; }
  .chapter-bridge { display: flex; align-items: center; gap: 20px; padding: 24px max(24px, calc((100% - 1180px) / 2)); min-height: 80px; background: var(--paper); border-block: 1px solid var(--line); font-size: .8rem; color: var(--ink-2); }
  .bridge-index { font-family: var(--font-mono); color: var(--vio-700); }
  .bridge-line { flex: 1; height: 1px; background: var(--line); overflow: hidden; }
  .bridge-line i { display: block; width: 100%; height: 100%; background: var(--vio-500); transform-origin: left; }
  @media (max-width: 600px) { .chapter-bridge { gap: 12px; font-size: .74rem; } .bridge-line { min-width: 20px; } }
</style>
```

## src/lib/components/NavExpand.svelte

```svelte
<script>
  /**
   * NavExpand — header "REGLA DE TALLER" (rediseño).
   *
   * Antes: píldora flotante que crecía con el scroll y una burbuja
   * deslizante entre enlaces. Ahora: barra plana a sangre completa,
   * como un rótulo de taller / regla de contabilidad:
   *   · Marca a la izquierda, enlaces centrados, sesión a la derecha.
   *   · Enlace activo: subrayado de tinta (CSS puro, sin slider JS).
   *   · Línea de PROGRESO al pie: la tinta violeta avanza con la lectura.
   *   · Con scroll: borde y sombra más presentes.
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
    { id: 'verificar', label: 'Verificar', href: '#/verificar' },
  ]

  const user = $derived($auth.user)
  // Ruta actual: en #/panel la barra muestra solo "Panel".
  let routeHash = $state(typeof location !== 'undefined' ? location.hash : '')
  const isPanel = $derived(routeHash === '#/panel')
  const panelItem = { id: 'panel', label: 'Panel', href: '#/panel' }
  const items = $derived(isPanel ? [panelItem] : baseItems)

  /* ---------------- estado ---------------- */
  let scrollY = $state(0)
  let progress = $state(0) // 0→1: tinta de progreso al pie de la barra
  let activeId = $state('inicio')
  let accountOpen = $state(false) // menú de cuenta (avatar)
  let mobileOpen = $state(false) // menú móvil (hamburger)
  let authError = $state('')

  const scrolledPast = $derived(scrollY > 12)
  const authLoading = $derived($auth.loading)
  const initial = $derived((user?.displayName ?? user?.email ?? 'A').trim().charAt(0).toUpperCase())

  // Zona Web3: SOLO visible con sesión de Google (el orden es Google → wallet)
  const connected = $derived(Boolean(user) && $wallet.connected)
  const address = $derived($wallet.address)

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

  /* ---------------- scroll-spy + tinta de progreso ---------------- */
  /* La sección activa es la última cuyo inicio ya cruzó la línea de
     lectura (35% del alto de la ventana). Al final de la página manda la
     última sección REAL de la landing (el último item puede ser una ruta
     como #/verificar, sin sección propia). Aquí también se mide el
     progreso de lectura que pinta la línea de tinta al pie de la barra. */
  $effect(() => {
    const y = scrollY
    const viewport = window.innerHeight
    const doc = document.documentElement

    // progreso de lectura → ancho de la línea de tinta
    const max = doc.scrollHeight - viewport
    progress = max > 4 ? Math.max(0, Math.min(1, y / max)) : 0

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

  function closeAllMenus() {
    accountOpen = false
    mobileOpen = false
  }
</script>

<svelte:window bind:scrollY />

<header class="site-head" class:is-scrolled={scrolledPast} class:panel-mode={isPanel}>
  <nav class="bar" aria-label="Primary">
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

    <!-- Enlaces desktop -->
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
          <span class="bar bar-a"></span>
          <span class="bar bar-b"></span>
          <span class="bar bar-c"></span>
        </span>
      </button>
    </div>

    <!-- Tinta de progreso: la lectura llena la regla -->
    <span class="ink-progress" style="width: {(progress * 100).toFixed(2)}%" aria-hidden="true"></span>
  </nav>

  <!-- menú de cuenta (avatar → panel con datos + cerrar sesión) -->
  {#if accountOpen && user}
    <div
      class="overlay-menu"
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
        <p class="mono addr-full">{address}</p>
      {/if}
      <div class="menu-actions">
        <a class="btn btn-sm menu-panel-link" href={isPanel ? '#inicio' : '#/panel'} onclick={closeAllMenus}>
          {#if isPanel}Volver al inicio{:else if $auth.user}Abrir panel{:else}Crear identidad{/if}
        </a>
        {#if $auth.user}
          <button class="btn btn-sm" onclick={handleSignOut}>Cerrar sesión</button>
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

{#if accountOpen || mobileOpen}
  <button class="scrim" aria-label="Cerrar menú" onclick={closeAllMenus}></button>
{/if}

<style>
  /* ============ Barra a sangre completa ============
     Rótulo de taller: plano, con regla inferior. Todo hereda la fuente
     base (Geist Sans): ninguna declaración de familia aquí. */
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
      transform: translateY(-10px);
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
    height: 64px;
    padding-inline: clamp(16px, 3.2vw, 44px);
    background: rgba(246, 243, 236, 0.88);
    backdrop-filter: blur(14px) saturate(1.2);
    -webkit-backdrop-filter: blur(14px) saturate(1.2);
    border-bottom: 1px solid rgba(23, 19, 31, 0.12);
    transition: background 0.25s ease, border-color 0.25s ease, box-shadow 0.3s ease;
  }

  /* con scroll: la regla se afirma */
  .site-head.is-scrolled .bar {
    background: rgba(246, 243, 236, 0.96);
    border-color: rgba(23, 19, 31, 0.2);
    box-shadow: 0 10px 30px -18px rgba(23, 19, 31, 0.3);
  }

  /* En el panel hay sidebar fijo de 320px: la barra se desplaza. */
  .site-head.panel-mode .bar {
    grid-template-columns: auto 1fr auto;
    padding-left: 282px;
  }

  @media (max-width: 900px) {
    .site-head.panel-mode .bar {
      padding-left: clamp(16px, 3.2vw, 44px);
    }
  }

  /* ---- tinta de progreso ---- */
  .ink-progress {
    position: absolute;
    left: 0;
    bottom: -1px;
    height: 2px;
    background: linear-gradient(90deg, var(--vio-600, #7c3aed), var(--vio-400, #a78bfa));
    pointer-events: none;
  }

  .site-head.panel-mode .ink-progress {
    display: none;
  }

  /* ---- marca ---- */
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    text-decoration: none;
    justify-self: start;
  }

  .brand-logo {
    width: 28px;
    height: auto;
  }

  .brand-name {
    font-size: 1.06rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--ink, #17131f);
    white-space: nowrap;
  }

  /* ---- enlaces: subrayado de tinta por enlace ---- */
  .navlinks {
    display: none;
    align-items: center;
    gap: 2px;
    justify-self: center;
  }

  .link {
    position: relative;
    display: inline-flex;
    align-items: center;
    padding: 9px 13px;
    border-radius: 9px;
    font-size: 0.86rem;
    font-weight: 500;
    color: var(--ink-2, #4a4358);
    text-decoration: none;
    white-space: nowrap;
    transition: color 0.18s ease, background 0.18s ease;
  }

  .link:hover {
    color: var(--ink, #17131f);
    background: rgba(124, 58, 237, 0.07);
  }

  .link:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 1px;
  }

  .link::after {
    content: '';
    position: absolute;
    left: 13px;
    right: 13px;
    bottom: 3px;
    height: 2px;
    border-radius: 999px;
    background: var(--vio-600, #7c3aed);
    transform: scaleX(0);
    transform-origin: left center;
    transition: transform 0.28s var(--ease, ease-out);
  }

  .link.active {
    color: var(--ink, #17131f);
    font-weight: 600;
  }

  .link.active::after {
    transform: scaleX(1);
  }

  /* ---- CTA / sesión ---- */
  .cta-slot {
    display: flex;
    align-items: center;
    gap: 8px;
    justify-self: end;
  }

  .google-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    padding: 0;
    border: 1px solid rgba(23, 19, 31, 0.16);
    border-radius: 999px;
    background: var(--card, #fffdf8);
    cursor: pointer;
    transition: border-color 0.2s ease, transform 0.15s ease, background 0.2s ease;
  }

  .google-btn:hover {
    border-color: rgba(124, 58, 237, 0.5);
    background: var(--vio-50, #f4f0fd);
    transform: translateY(-1px);
  }

  .google-btn:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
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
    border-radius: 999px;
    color: var(--ink, #17131f);
    cursor: pointer;
  }

  .hamburger:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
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

  .overlay-link {
    display: block;
    min-height: 40px;
    padding: 10px 12px;
    border-radius: 12px;
    font-weight: 500;
    font-size: 0.92rem;
    color: var(--ink, #17131f);
    text-decoration: none;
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

  .menu-user {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px 6px;
  }

  .menu-user-name {
    margin: 0;
    font-weight: 600;
    color: var(--ink, #17131f);
    font-size: 0.95rem;
  }

  .menu-user-data p {
    margin: 0;
    color: var(--ink-3, #857d96);
  }

  .addr-full {
    word-break: break-all;
    color: var(--ink-2, #4a4358);
    font-size: 0.78rem;
    padding: 8px 12px;
  }

  .menu-actions {
    display: flex;
    gap: 8px;
    padding: 4px 8px 8px;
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

  @media (prefers-reduced-motion: reduce) {
    .site-head {
      animation: none;
    }
    .link::after {
      transition: none;
    }
  }
</style>
```

## src/lib/components/GlobalBackground.svelte

```svelte
<script>
  /**
   * GlobalBackground — fondo ambiental del tema "Taller de la Verdad".
   *
   * Papel cálido con dos luces suaves (violeta arriba-derecha, ámbar
   * abajo-izquierda) que derivan lentamente + grano de papel. Todo fijo,
   * GPU-only, pausable con reduced-motion.
   */
</script>

<div class="gb" aria-hidden="true">
  <span class="gb-blob gb-vio"></span>
  <span class="gb-blob gb-amber"></span>
  <span class="gb-grain"></span>
</div>

<style>
  .gb {
    position: fixed;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    background: var(--paper, #f6f3ec);
    pointer-events: none;
  }

  .gb-blob {
    position: absolute;
    border-radius: 50%;
    filter: blur(90px);
    will-change: transform, opacity;
  }

  .gb-vio {
    width: 62vmax;
    height: 62vmax;
    top: -22vmax;
    right: -14vmax;
    background: radial-gradient(
      circle,
      rgba(139, 92, 246, 0.3) 0%,
      rgba(139, 92, 246, 0.16) 30%,
      rgba(139, 92, 246, 0.06) 52%,
      transparent 70%
    );

  }

  .gb-amber {
    width: 48vmax;
    height: 48vmax;
    bottom: -18vmax;
    left: -12vmax;
    background: radial-gradient(
      circle,
      rgba(245, 158, 11, 0.2) 0%,
      rgba(245, 158, 11, 0.1) 32%,
      rgba(245, 158, 11, 0.04) 54%,
      transparent 72%
    );

  }

  @keyframes gb-drift-vio {
    0% {
      transform: translate3d(0, 0, 0) scale(1);
      opacity: 0.9;
    }
    45% {
      transform: translate3d(-9vmax, 6vmax, 0) scale(1.12);
      opacity: 1;
    }
    100% {
      transform: translate3d(4vmax, 12vmax, 0) scale(0.95);
      opacity: 0.85;
    }
  }

  @keyframes gb-drift-amber {
    0% {
      transform: translate3d(0, 0, 0) scale(1);
      opacity: 0.8;
    }
    50% {
      transform: translate3d(8vmax, -7vmax, 0) scale(1.1);
      opacity: 1;
    }
    100% {
      transform: translate3d(-5vmax, -3vmax, 0) scale(0.94);
      opacity: 0.8;
    }
  }

  .gb-grain {
    position: absolute;
    inset: 0;
    opacity: 0.55;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.04 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
    mix-blend-mode: multiply;
  }

  @media (prefers-reduced-motion: reduce) {
    .gb-blob {
      animation: none;
    }
  }
</style>
```
