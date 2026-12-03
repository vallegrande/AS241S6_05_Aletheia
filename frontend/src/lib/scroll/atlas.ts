import { gsap, ScrollTrigger } from './scene'
import { SplitText } from 'gsap/SplitText'
import { ATLAS } from './config'
import { initSmoothWheel } from './smooth'
import { initThreads } from './thread'

gsap.registerPlugin(SplitText)

/**
 * atlas.ts — Motor del recorrido "Taller en profundidad".
 *
 * Responsabilidades (y solo esas):
 *   1. Parallax multicapa: cada [data-depth] viaja a la velocidad de su
 *      plano (back / mid / front) con scrub suave. En móvil se aplica el
 *      mismo parallax con recorridos reducidos (ATLAS.mobileFactor).
 *   2. Deriva lateral: los papeles de la escena 01 "se ordenan" hacia el
 *      robot con el scroll (data-r conserva su rotación original).
 *   3. Flotación continua: [data-float] respira aunque no haya scroll.
 *      Si el nodo además tiene data-depth, solo flota en rotación para
 *      no pelear con el parallax (GSAP fusiona ambos transforms).
 *   4. Reveals de texto: SplitText por palabras para los h2 marcados con
 *      data-split y bloques [data-reveal] con fade + subida corta.
 *   5. Hilo SVG entre capítulos (thread.ts) y atmósfera WebGL global
 *      (atmosphere.ts), ambos con lazy-load, pausa y dispose.
 *   6. Lenis en escritorio, sincronizado al ticker de GSAP.
 *
 * Todo se re-registra al cambiar tamaño / prefers-reduced-motion / botón
 * de pausa, y se limpia con kill/revert — sin fugas.
 */
export function initAtlas(root: HTMLElement) {
  const desktop = matchMedia(ATLAS.desktopQuery)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let disposed = false
  let cleanup: () => void = () => {}
  let refreshFrame = 0
  /** Generación de la atmósfera: descarta cargas tardías tras un re-setup. */
  let atmosphereGeneration = 0

  function setup() {
    cleanup()
    const enabled = !reduced.matches && document.documentElement.dataset.motion !== 'off'
    root.dataset.motion = enabled ? 'on' : 'off'
    if (!enabled) {
      cleanup = () => {}
      return
    }

    const splits: SplitText[] = []
    const disposers: Array<() => void> = []

    // Lenis SOLO en escritorio: en táctil el scroll nativo es más rápido.
    if (desktop.matches) disposers.push(initSmoothWheel())

    /* ── Atmósfera WebGL: el polvo del taller ──
       Importación DINÁMICA (Three.js sale del bundle inicial). Reacciona a
       la velocidad del scroll. En móvil usa la mitad de motas y pixelRatio 1
       (versión simplificada elegida). Se salta con saveData o sin WebGL. */
    if (!isDataSaver()) {
      const generation = ++atmosphereGeneration
      import('./atmosphere')
        .then(({ createAtmosphere }) => {
          if (disposed || generation !== atmosphereGeneration) return
          const atmosphere = createAtmosphere(!desktop.matches)
          if (!atmosphere) return
          disposers.push(() => atmosphere.destroy())
          // Si la pausa llegó mientras cargaba, respétala al instante.
          if (document.documentElement.dataset.motion === 'off') atmosphere.pause()
        })
        .catch(() => { /* WebGL/imports no disponible: la página sigue sin él */ })
    }

    const context = gsap.context(() => {
      const mobileScale = desktop.matches ? 1 : ATLAS.mobileFactor

      /* ── 1 · Parallax multicapa ──
         Recorrido total por plano; el nodo parte desplazado la mitad y
         termina en la mitad opuesta → deriva simétrica al cruzar la escena. */
      root.querySelectorAll<HTMLElement>('[data-depth]').forEach((node) => {
        const depth = node.dataset.depth
        const travel = (depth === 'back' ? ATLAS.backgroundTravel
          : depth === 'front' ? ATLAS.foregroundTravel : ATLAS.middleTravel) * mobileScale
        gsap.fromTo(node, { y: travel / 2 }, {
          y: -travel / 2,
          ease: 'none',
          scrollTrigger: {
            trigger: node.closest('.scene') ?? node,
            start: 'top bottom',
            end: 'bottom top',
            // En móvil, sin retardo de scrub: respuesta instantánea y barata.
            scrub: desktop.matches ? ATLAS.scrub : true,
          },
        })
      })

      /* ── 2 · Papeles que se ordenan (escena 01) ──
         Cada papel deriva hacia el robot con un desplazamiento propio;
         data-r (grados) preserva su rotación de "papeleo caótico". */
      root.querySelectorAll<HTMLElement>('.desk-papers .paper').forEach((node, i) => {
        gsap.set(node, { rotation: Number(node.dataset.r ?? 0) })
        gsap.fromTo(node, { x: 0, y: 0 }, {
          x: 34 + (i % 3) * 24,
          y: -12 - (i % 2) * 10,
          ease: 'none',
          scrollTrigger: {
            trigger: node.closest('.scene') ?? node,
            start: 'top bottom',
            end: 'bottom top',
            scrub: desktop.matches ? ATLAS.scrub : true,
          },
        })
      })

      /* ── 3 · Flotación continua ──
         Las ilustraciones respiran en reposo. Rotación siempre; subida
         solo si el nodo no lleva data-depth (ahí el parallax ya mueve y).

         SOLO en escritorio: un `repeat: -1` mantiene vivo el ticker de
         GSAP y compone 11 capas en cada frame para siempre. En un teléfono
         el vaivén es de 1.6° —no se percibe— pero impide que el navegador
         entre en reposo mientras se scrollea, justo lo que provoca los
         tirones. El parallax (que sí informa del scroll) se queda. */
      if (desktop.matches) {
        root.querySelectorAll<HTMLElement>('[data-float]').forEach((node, i) => {
          const depth = Boolean(node.dataset.depth)
          gsap.to(node, {
            rotation: ATLAS.floatRotate,
            y: depth ? 0 : -ATLAS.floatRise,
            duration: ATLAS.floatDuration + (i % 3) * 0.6,
            delay: i * ATLAS.floatStagger,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
          })
        })
      }

      /* ── 4a · Titulares: SplitText por palabras ──
         Solo los h2 marcados con data-split (contenido estático). Los h2
         con palabras que mutan (escena 01) NO se parten: {#key} los
         re-renderizaría y rompería el split. */
      root.querySelectorAll<HTMLElement>('[data-split]').forEach((node) => {
        const split = SplitText.create(node, { type: 'words', aria: 'auto' })
        splits.push(split)
        gsap.from(split.words, {
          y: 28,
          opacity: 0,
          duration: ATLAS.revealDuration,
          stagger: ATLAS.wordStagger,
          ease: ATLAS.ease,
          scrollTrigger: { trigger: node, start: 'top 88%', once: true },
        })
      })

      /* ── 4b · Bloques [data-reveal]: fade + subida corta ──
         Entrada única (once). clearProps devuelve el transform a "none"
         para no dejar containing-blocks en elementos con sticky. */
      root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((node) => {
        gsap.from(node, {
          y: ATLAS.blockRise,
          opacity: 0,
          duration: ATLAS.blockDuration,
          ease: ATLAS.ease,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: node, start: 'top 90%', once: true },
        })
      })
    }, root)

    // Hilo continuo entre capítulos (SVG que se dibuja con el scroll).
    disposers.push(initThreads(root))

    cleanup = () => {
      disposers.forEach((d) => d())
      disposers.length = 0
      context.revert()
      splits.forEach((split) => split.revert())
      splits.length = 0
    }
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
  // Botón "Pausar movimiento" del HUD: re-registra todo (destruye el canvas).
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

/** true si el usuario pidió ahorro de datos (no cargar WebGL). */
function isDataSaver(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData: boolean } }).connection
  return Boolean(connection?.saveData)
}
