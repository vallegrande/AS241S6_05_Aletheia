/**
 * inview.ts — acción de reveal-on-scroll para la landing clara.
 *
 * Añade la clase `in` cuando el nodo entra en pantalla. Sin dependencias:
 * IntersectionObserver + clases. Respeta prefers-reduced-motion.
 * Las variantes (iv-left, iv-right, iv-scale, iv-blur) se pasan como
 * `variant` y viven en styles/landing.css.
 *
 * Dos reglas que evitan los dos fallos clásicos de este patrón:
 *
 *  1. El nodo se revela cuando ASOMA, no cuando ya ocupa buena parte de la
 *     pantalla. Un bloque más alto que el viewport (una lista de 970px en
 *     un teléfono de 812px) nunca alcanzaría un umbral por ratio y se
 *     quedaría invisible: el lector ve un hueco vacío que solo se rellena
 *     al llegar casi al final del bloque. Con `rootMargin` inferior
 *     negativo, el disparo depende del borde SUPERIOR del nodo, que sí
 *     llega siempre.
 *
 *  2. Si el nodo queda por ENCIMA del viewport (salto por ancla, recarga a
 *     media página, volver atrás), se revela al instante: ya se lo ha
 *     "saltado" el lector y dejarlo transparente sería un hueco.
 */
type Variant = 'up' | 'left' | 'right' | 'scale' | 'blur'

export function inview(
  node: HTMLElement,
  options: { variant?: Variant; delay?: number; threshold?: number } = {},
) {
  const { variant = 'up', delay = 0 } = options

  if (typeof window === 'undefined') return

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || !('IntersectionObserver' in window)) return

  node.classList.add('iv')
  if (variant === 'left') node.classList.add('iv-left')
  if (variant === 'right') node.classList.add('iv-right')
  if (variant === 'scale') node.classList.add('iv-scale')
  if (variant === 'blur') node.classList.add('iv-blur')
  if (delay) node.style.transitionDelay = `${delay}ms`

  const reveal = () => {
    node.classList.add('in')
    io.disconnect()
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          reveal()
          return
        }
        // Por encima del viewport: el lector ya pasó por aquí (salto por
        // ancla o recarga a media página). Se muestra sin animación.
        if (entry.boundingClientRect.bottom < 0) reveal()
      }
    },
    // El 12% inferior se descuenta: el elemento empieza a revelarse cuando
    // su borde superior cruza el 88% de la pantalla, justo cuando entra.
    // El margen superior es enorme a propósito: así todo lo que ya quedó
    // POR ENCIMA del viewport cuenta como "intersecando" y se revela en el
    // acto al saltar por ancla (un salto no genera cruces de umbral, y sin
    // esto el contenido se quedaba transparente para siempre).
    { threshold: 0, rootMargin: '100000px 0px -10% 0px' },
  )

  io.observe(node)

  return {
    destroy() {
      io.disconnect()
    },
  }
}
