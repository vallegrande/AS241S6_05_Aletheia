<script>
  /**
   * ManifestSection — ESCENA 01 · "La mesa de trabajo".
   *
   * Un ESCRITORIO DE EVIDENCIAS dispersas que el robot ORDENA a un lado
   * (parallax de scroll) mientras un titular muta entre estados.
   *   · Papeles de fuentes fragmentadas (GitHub, Behance, LinkedIn,
   *     Coursera, Steam, Workana) con rotaciones suaves y parallax,
   *     repartidos solo por las zonas libres del layout.
   *   · Líneas punteadas que fluyen de cada papel hacia el robot.
   *   · Centro: la mascota "tablet" ordenando. Derecha: sellos del pilar.
   */
  import Icon from './Icon.svelte'
  import { inview } from '../actions/inview'

  /* Coordenadas en % de la escena. Se reparten en las zonas libres del
     layout (banda superior derecha, margen izquierdo y pie) sin pisar el
     titular, el texto ni el robot. */
  const SOURCES = [
    { label: 'GitHub', icon: 'code', x: 62, y: 5, r: -6 },
    { label: 'Behance', icon: 'image', x: 81, y: 3, r: 5 },
    { label: 'LinkedIn', icon: 'users', x: 88, y: 23, r: 7 },
    { label: 'Coursera', icon: 'book', x: 65, y: 28, r: -4 },
    { label: 'Steam', icon: 'gamepad', x: 1, y: 57, r: 4 },
    { label: 'Workana', icon: 'send', x: 18, y: 87, r: 8 },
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
        data-r={s.r}
        style="--px: {s.x}%; --py: {s.y}%; --pr: {s.r}deg; --pi: {i}"
      >
        <Icon name={s.icon} size={15} />
        {s.label}
      </span>
    {/each}
    <!-- líneas de flujo hacia el robot (solo por las zonas libres) -->
    <svg class="flow-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M67 10 C 63 20, 59 31, 57 41" />
      <path d="M65 31 C 65 35, 64 38, 63 41" />
      <path d="M90 26 C 82 34, 74 42, 69 49" />
      <path d="M24 86 C 33 87, 43 87, 51 84" />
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
          Más adelante podrás conectar tus cuentas automáticamente y dejar que la IA te ayude a ordenarlo.
        </p>
      </div>

      <!-- robot ordenando la mesa -->
      <figure class="desk-bot" data-depth="mid" data-float use:inview={{ variant: 'scale', delay: 160 }}>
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
        <span class="stamp stamp-line">REGISTRO</span>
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
    background: var(--paper);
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
  }

  .paper :global(svg) {
    color: var(--vio-500);
  }

  /* El SVG debe ocupar EXACTAMENTE la caja de la escena: sin width/height
     explícitos el navegador le da 100% de ancho y, al tener viewBox,
     resuelve una altura cuadrada (aspect-ratio 1:1) → las curvas se
     estiraban a un cuadrado enorme y cruzaban la composición. */
  .flow-lines {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  /* El SVG usa preserveAspectRatio="none" para seguir la caja de la escena,
     así que el trazo se escalaba distinto en X y en Y: los guiones salían
     4x más largos en vertical que en horizontal. `non-scaling-stroke` deja
     grosor y guiones uniformes y permite expresarlos ya en píxeles. */
  .flow-lines path {
    fill: none;
    stroke: var(--vio-400);
    stroke-width: 1.3;
    stroke-dasharray: 4 6;
    vector-effect: non-scaling-stroke;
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
      /* el vaivén infinito del robot mantiene el compositor trabajando
         durante todo el scroll; a este tamaño no se percibe */
      animation: none;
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

  /* En el teléfono la escena es una sola columna a ancho completo: no queda
     zona libre y los papeles caían encima del titular y del párrafo. Son
     decoración (aria-hidden), así que se retiran junto con sus líneas. */
  @media (max-width: 640px) {
    .desk-papers {
      display: none;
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
