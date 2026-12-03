/**
 * thread.ts — El hilo del taller: una línea SVG que se DIBUJA al scrollear
 * y cose un capítulo con el siguiente.
 *
 * La línea es un <path> fijo a la izquierda del contenido (no compite con
 * él: vive en la "banda" del kicker). Su trazo se dibuja y se borra con
 * strokeDashoffset atado al progreso de la escena — solo stroke, cero
 * layout. En reduced-motion queda el trazo completo y estático: la guía
 * sigue existiendo, solo deja de animarse.
 */
import { gsap, ScrollTrigger } from './scene'

export function initThreads(root: HTMLElement): () => void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const triggers: ScrollTrigger[] = []

  root.querySelectorAll<HTMLElement>('.scene[data-thread]').forEach((scene) => {
    const svg = scene.querySelector<SVGSVGElement>('.thread-svg')
    const path = svg?.querySelector<SVGPathElement>('.thread-path')
    if (!svg || !path) return

    const len = path.getTotalLength()
    if (reduced) {
      // Alternativa estática elegante: la línea completa, sin animación.
      path.style.strokeDasharray = 'none'
      return
    }
    path.style.strokeDasharray = `${len}`
    path.style.strokeDashoffset = `${len}`

    triggers.push(
      ScrollTrigger.create({
        trigger: scene,
        start: 'top 80%',
        end: 'bottom 55%',
        scrub: 0.4,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          // Dibuja al bajar, borra al subir: el hilo "viaja" contigo.
          const p = self.progress
          path.style.strokeDashoffset = `${len * (1 - p)}`
          svg.style.opacity = String(0.15 + p * 0.85)
        },
      }),
    )
  })

  const refresh = () => ScrollTrigger.refresh()
  return () => {
    triggers.forEach((t) => t.kill())
    triggers.length = 0
  }
}
