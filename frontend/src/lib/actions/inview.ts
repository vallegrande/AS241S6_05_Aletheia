/**
 * inview.ts — acción de reveal-on-scroll para la landing clara.
 *
 * Añade la clase `in` cuando el nodo entra en pantalla. Sin dependencias:
 * IntersectionObserver + clases. Respeta prefers-reduced-motion.
 * Las variantes (iv-left, iv-right, iv-scale, iv-blur) se pasan como
 * `variant` y viven en styles/landing.css.
 */
type Variant = 'up' | 'left' | 'right' | 'scale' | 'blur'

export function inview(node: HTMLElement, options: { variant?: Variant; delay?: number; threshold?: number } = {}) {
  const { variant = 'up', delay = 0, threshold = 0.18 } = options

  if (typeof window === 'undefined') return

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || !('IntersectionObserver' in window)) return

  node.classList.add('iv')
  if (variant === 'left') node.classList.add('iv-left')
  if (variant === 'right') node.classList.add('iv-right')
  if (variant === 'scale') node.classList.add('iv-scale')
  if (variant === 'blur') node.classList.add('iv-blur')
  if (delay) node.style.transitionDelay = `${delay}ms`

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          node.classList.add('in')
          io.unobserve(node)
        }
      }
    },
    { threshold },
  )

  io.observe(node)

  return {
    destroy() {
      io.disconnect()
    },
  }
}
