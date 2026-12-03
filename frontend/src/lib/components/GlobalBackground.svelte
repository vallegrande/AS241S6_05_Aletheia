<script>
  /**
   * GlobalBackground — fondo ambiental del tema "Taller de la Verdad".
   *
   * Un solo modo desde la unificación: PAPEL cálido con dos luces suaves
   * (violeta arriba-derecha, ámbar abajo-izquierda) + grano, en la landing
   * Y en el panel. La identidad visual es una sola.
   *
   * Todo fijo, GPU-only, pausable con reduced-motion.
   */
  let route = $state(typeof location !== 'undefined' ? location.hash : '')

  $effect(() => {
    const onHash = () => (route = location.hash)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  })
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
    transition: background 0.45s ease;
    pointer-events: none;
  }

  /* ---- modo panel (#/panel): el MISMO papel de la landing ----
     El panel ya no es una isla oscura: comparte el papel cálido, las dos
     luces suaves (violeta arriba, ámbar abajo) y el grano de la landing. */
  .gb.dark {
    background: var(--paper, #f6f3ec);
  }

  .gb-blob {
    position: absolute;
    border-radius: 50%;
    filter: blur(90px);
    will-change: transform, opacity;
  }

  /* En un teléfono los dos halos son capas de 500px desenfocadas a 90px
     sobre un fondo fijo: cada una cuesta una composición completa por
     frame, y el scroll ya va justo. A ese tamaño el halo se sustituye por
     el mismo degradado SIN desenfoque (el radial-gradient ya es suave de
     por sí) y se suelta la promoción de capa. Visualmente es idéntico;
     el coste por frame, mucho menor. */
  @media (max-width: 640px) {
    .gb-blob {
      filter: none;
      will-change: auto;
      /* el degradado se come el borde duro que el blur ocultaba */
      opacity: 0.85;
    }

    .gb-grain {
      /* el grano multiplicado sobre toda la pantalla también compone cada
         frame; en móvil se atenúa en vez de eliminarse (sigue la textura) */
      opacity: 0.38;
    }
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
