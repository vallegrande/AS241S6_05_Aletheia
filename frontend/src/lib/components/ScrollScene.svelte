<script>
  /**
   * ScrollScene — contenedor de capítulo del recorrido "Taller en profundidad".
   *
   * Altura natural (sin scroll vacío ni pins). Aporta dos cosas:
   *   · data-thread → el hilo SVG que se dibuja al scrollear (thread.ts).
   *   · .scene-stage → plano de aislamiento para el contenido y sus capas.
   */
  let { children, id = '', isHero = false, num = '' } = $props()
</script>

<section {id} class="scene" class:is-hero={isHero} data-thread aria-label={isHero ? 'Introducción' : 'Capítulo ' + num}>
  <!-- Hilo continuo: se dibuja con el scroll (thread.ts controla el trazo) -->
  <svg class="thread-svg" viewBox="0 0 40 1000" preserveAspectRatio="none" aria-hidden="true">
    <path class="thread-path" d="M20 0 C 20 250, 14 380, 20 520 C 26 660, 20 800, 20 1000" />
    <circle class="thread-node" cx="20" cy="500" r="3" />
  </svg>

  <div class="scene-stage">{@render children()}</div>
</section>

<style>
  .scene { position: relative; scroll-margin-top: 76px; }
  .scene-stage { position: relative; isolation: isolate; }

  /* ── Hilo continuo ──
     Fijo a la izquierda dentro de la escena; el trazo lo anima thread.ts.
     En reduced-motion queda el trazo completo (estático) por CSS fallback
     en atlas.css. */
  .thread-svg {
    position: absolute;
    top: 0;
    bottom: 0;
    left: clamp(18px, 3.4vw, 64px);
    width: 40px;
    height: 100%;
    z-index: 0;
    pointer-events: none;
    overflow: visible;
  }
  .thread-path {
    fill: none;
    stroke: var(--vio-400, #a78bfa);
    stroke-width: 1.6;
    vector-effect: non-scaling-stroke;
    opacity: 0.75;
  }
  .thread-node {
    fill: var(--vio-600, #7c3aed);
    opacity: 0.9;
  }

  @media (max-width: 600px) {
    .thread-svg { left: 14px; }
  }
</style>
