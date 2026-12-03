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
/** Anclas, teclado y navegación comparten el destino.
 *  Los saltos largos (media página o más) se hacen directos: un despliegue
 *  suave de 9 000 px tarda segundos y parece que el enlace no responde. */
export function scrollToSection(target: HTMLElement, immediate = false) {
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 76)
  const far = Math.abs(top - window.scrollY) > window.innerHeight * 2.5
  if (current) current.scrollTo(top, { immediate: immediate || far, duration: 0.9 })
  else window.scrollTo({ top, behavior: 'instant' })
}
