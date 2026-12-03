<script>
  /**
   * SceneHud — control de movimiento del recorrido.
   *
   * El HUD ya no se pinta en pantalla (el header y los puentes de
   * capítulo cumplen esa función): este componente conserva la lógica de
   * pausa/reanudación y capítulo activo, y expone el botón de pausa como
   * API interna (eventos `atlas-motion`) para el header o el teclado.
   *
   * Rendimiento: la lectura de posición vive en el TICKER de GSAP (una
   * sola fuente de verdad de scroll).
   */
  import { onMount } from 'svelte'
  import { gsap } from '../scroll/scene'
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
    let positions = []
    // Geometría solo en resize/refresh; el ticker de GSAP lee valores ya calculados.
    const measure = () => {
      positions = CHAPTERS.map(c => {
        const node = document.getElementById(c.id)
        return node ? node.getBoundingClientRect().top + window.scrollY : 0
      })
    }
    // Un tick del reloj compartido: sin listeners de scroll propios.
    const tick = () => {
      if (document.hidden) return
      const y = window.scrollY + window.innerHeight * .3
      let nextIndex = 0
      positions.forEach((top, i) => { if (y >= top) nextIndex = i })
      index = nextIndex
      const start = positions[index] || 0
      const end = positions[index + 1] || document.documentElement.scrollHeight
      progress = Math.max(0, Math.min(1, (y - start) / Math.max(1, end - start)))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(document.querySelector('.lp') ?? document.body)
    measure()
    gsap.ticker.add(tick)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      gsap.ticker.remove(tick)
      media.removeEventListener('change', preference)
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
  .atlas-hud { position: fixed; bottom: 18px; left: 24px; right: 24px; z-index: 940; display: none; justify-content: space-between; gap: 12px; pointer-events: none; }
  button { position: relative; pointer-events: auto; border: 1px solid #d8d0e2; border-radius: 30px; background: #fffdf8; color: #4a4358; min-height: 44px; padding: 10px 18px; font: .72rem var(--font-body); cursor: pointer; display: flex; align-items: center; gap: 12px; overflow: hidden; }
  button > span:first-child { color: #6d28d9; font-family: var(--font-mono); }
  button:focus-visible { outline: 3px solid #7c3aed; outline-offset: 4px; }
  button:disabled { cursor: default; }
  i { position: absolute; bottom: 0; height: 2px; background: #7c3aed; left: 12px; right: 12px; transform-origin: left; }
  @media (max-width: 900px) { .atlas-hud { justify-content: flex-end; bottom: 10px; right: 12px; } }
</style>
