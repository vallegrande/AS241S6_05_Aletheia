<script>
  import Icon from './Icon.svelte'
  import EvidenceField from './EvidenceField.svelte'
  const CHIPS = [
    { label: 'Tu evidencia, reunida', icon: 'sparkle', x: -6, y: 42, d: 0 },
    { label: 'Huellas verificables', icon: 'fingerprint', x: 74, y: -3, d: 0.08 },
    { label: 'Registro público', icon: 'blocks', x: -5, y: 64, d: 0.16 },
    { label: 'Tú eliges qué certificar', icon: 'shield', x: 55, y: 72, d: 0.24 },
  ]
</script>

<section class="hero" id="inicio-hero">
  <!-- --- Grano del taller --- -->
  <div class="hero-grain" data-depth="back" aria-hidden="true"></div>

  <!-- --- Copy editorial --- -->
  <div class="hero-copy">
    <p class="hero-kicker">Identidad profesional con evidencia</p>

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
      <a class="lp-btn lp-btn-line" href="#verificar">
        Verificar una huella
      </a>
    </div>

    <div class="hero-proof" aria-label="Garantías del flujo">
      <span class="proof-item"><i class="proof-dot" aria-hidden="true"></i>Empieza en un minuto</span>
      <span class="proof-sep" aria-hidden="true"></span>
      <span class="proof-item"><i class="proof-dot" aria-hidden="true"></i>Tú decides qué compartir</span>
      <span class="proof-sep" aria-hidden="true"></span>
      <span class="proof-item"><i class="proof-dot" aria-hidden="true"></i>Verificación pública</span>
    </div>
  </div>

  <!-- --- La credencial --- -->
  <div class="hero-visual" data-depth="mid">
    <div class="cred-stage" data-float>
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
          <span class="cred-live"><i aria-hidden="true"></i>Verificada</span>
        </footer>

        <!-- barrido holográfico -->
        <span class="cred-sheen" aria-hidden="true"></span>
        <span class="cred-stamp" aria-hidden="true">Emitida</span>
      </div>

      <!-- sello circular giratorio (texto sobre path, misma fuente) -->
      <div class="seal" aria-hidden="true">
        <svg class="seal-ring" viewBox="0 0 100 100">
          <defs>
            <path id="seal-circ" d="M 50,50 m -36,0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0" />
          </defs>
          <text class="seal-txt">
            <textPath href="#seal-circ">Aletheia · Identidad verificable · A tu nombre ·</textPath>
          </text>
        </svg>
        <span class="seal-core">
          <Icon name="fingerprint" size={22} />
        </span>
      </div>

      <!-- chips flotantes anclados a la credencial -->
      <div class="chips" data-depth="front" data-float>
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
            {#each ['EVIDENCIA', 'PERFIL', 'IDENTIDAD', 'TÚ DECIDES'] as t (t)}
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
    /* recorta la entrada (line-up) sin cortar ascendentes/descendentes:
       overflow-clip-margin amplía el área de recorte sin tocar el layout */
    overflow: clip;
    overflow-clip-margin: 0.18em;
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

    .hero-marquee {
      bottom: 40px;
    }
  }

  /* En un teléfono, la tarjeta respiraba con tres animaciones infinitas
     (flotación 3D, halo con blur de 16px y brillo que barre). Ninguna se
     percibe a ese tamaño, pero las tres mantienen el compositor ocupado
     durante todo el scroll. Quedan quietas: la tarjeta conserva su
     inclinación y sus degradados, que es lo que define el diseño. */
  @media (max-width: 640px) {
    .cred-stage,
    .cred-halo,
    .cred-sheen,
    .cred-live i,
    .cred-ring,
    .seal-ring,
    .chip {
      animation: none;
    }

    .cred-stage {
      will-change: auto;
    }

    .cred-halo {
      filter: none;
    }

    .chip {
      opacity: 1;
    }

    /* el pie es casi opaco: sin vidrio no hay nada que trasluzca */
    .cred-foot {
      background: var(--card);
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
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
