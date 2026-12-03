<script>
  /**
   * ObjectiveProtocol — ESCENA 03 · "Objetivos".
   *
   * Diseño propio, distinto al de la escena 02 (intro sticky + paradas):
   * "Línea de protocolo". Un eje vertical central conecta los 5 objetivos,
   * que alternan lados como paradas de una línea de metro. La línea se
   * llena de violeta conforme el lector avanza (IntersectionObserver
   * pasivo, sin scroll-jacking). Misma tinta editorial: número mono,
   * etiqueta, h3, cuerpo y nota violeta.
   */
  const objectives = [
    {
      num: '01',
      title: 'Reunir tu evidencia',
      body: 'Junta en un solo lugar lo que hoy está repartido entre plataformas, con una identidad coherente.',
      tag: 'UNIFICACIÓN',
      note: 'Todo entra por un mismo canal.',
    },
    {
      num: '02',
      title: 'Analizar con IA',
      body: 'Más adelante, la IA podrá proponerte un perfil a partir de tus evidencias, siempre con tu revisión y corrección.',
      tag: 'EVALUACIÓN',
      note: 'La IA propone; tú decides.',
    },
    {
      num: '03',
      title: 'Certificar con un sello',
      body: 'Registrar la huella de una evidencia en un registro público. Permite comparar si el contenido cambió.',
      tag: 'REGISTRO',
      note: 'Compara huellas para detectar cambios.',
    },
    {
      num: '04',
      title: 'Decidir qué se ve',
      body: 'Revisa tu perfil y elige qué evidencias quieres mostrar o certificar.',
      tag: 'CONTROL',
      note: 'Tus reglas, siempre.',
    },
    {
      num: '05',
      title: 'Llegar a más oportunidades',
      body: 'Acercar tu evidencia a quien contrata. Es un objetivo del proyecto, no una garantía de empleo.',
      tag: 'OPORTUNIDADES',
      note: 'Consulta el registro sin crear cuenta.',
    },
  ]

  let active = $state(0)

  /* Progreso de la línea: cuánto del eje está "certificado". */
  const fillPct = $derived((active / (objectives.length - 1)) * 100)

  /* Enciende el nodo que cruza el centro del viewport. */
  function observeStops(node) {
    if (typeof window === 'undefined') return
    const stops = node.querySelectorAll('.proto-node')
    if (!stops.length) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const i = Number(entry.target.dataset.stop)
            if (!Number.isNaN(i)) active = i
          }
        }
      },
      { rootMargin: '-35% 0px -35% 0px', threshold: 0 },
    )
    stops.forEach((s) => io.observe(s))
    return { destroy: () => io.disconnect() }
  }
</script>

<section class="proto" aria-labelledby="proto-title">
  <div class="lp-container">
    <!-- ── Cabecera: intro arriba, bot a la derecha ── -->
    <header class="proto-head">
      <div class="proto-head-copy">
        <p class="lp-kicker">03 · Objetivos</p>
        <h2 id="proto-title" data-split>Hacia dónde <em>vamos</em> contigo.</h2>
        <p class="proto-lede" data-reveal>
          Cinco objetivos que convierten evidencia dispersa en una identidad profesional verificable.
        </p>
        <p class="proto-count" aria-live="polite">
          <b>{objectives[active].num}</b> / 05 objetivos
        </p>
      </div>

      <figure class="proto-figure" data-float>
        <span class="proto-orbit" aria-hidden="true"></span>
        <img src="/bots/bot-think.png" alt="" aria-hidden="true" width="298" height="560" loading="lazy" decoding="async" />
      </figure>
    </header>

    <!-- ── Línea de protocolo: eje central, nodos alternados ── -->
    <ol class="proto-line" role="group" aria-label="Cinco objetivos de Aletheia" use:observeStops>
      <span class="proto-spine" aria-hidden="true">
        <span class="proto-fill" style="height: {fillPct}%"></span>
      </span>

      {#each objectives as obj, i (obj.num)}
        <li
          class="proto-node"
          class:is-left={i % 2 === 0}
          class:is-right={i % 2 === 1}
          data-stop={i}
          class:is-on={active === i}
          aria-current={active === i ? 'step' : undefined}
        >
          <span class="proto-dot" aria-hidden="true"></span>
          <article>
            <span class="proto-tag"><b>{obj.num}</b> {obj.tag}</span>
            <h3>{obj.title}</h3>
            <p>{obj.body}</p>
            <p class="proto-note">{obj.note}</p>
          </article>
        </li>
      {/each}
    </ol>
  </div>
</section>

<style>
  .proto {
    padding-block: clamp(80px, 10vw, 140px);
    background: var(--paper);
  }

  /* ============ cabecera ============ */
  .proto-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: clamp(24px, 4vw, 64px);
  }

  h2 {
    margin-top: 24px;
    font-size: clamp(2.5rem, 4.5vw, 4.6rem);
    line-height: 1.03;
    letter-spacing: -0.055em;
  }

  h2 em {
    font-style: normal;
    color: var(--vio-700);
  }

  .proto-lede {
    margin-top: 28px;
    font-size: 1.1rem;
    line-height: 1.65;
    color: var(--ink-2);
    max-width: 42ch;
  }

  .proto-count {
    margin: 30px 0 0;
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.14em;
    color: var(--ink-3);
  }

  .proto-count b {
    font-size: 1.5rem;
    font-weight: 400;
    letter-spacing: -0.06em;
    color: var(--vio-700);
  }

  .proto-figure {
    position: relative;
    margin: 0;
    flex: none;
    width: clamp(120px, 12vw, 170px);
    aspect-ratio: 3 / 5;
    display: grid;
    align-items: center;
  }

  .proto-figure img {
    position: relative;
    width: 100%;
    height: auto;
    max-height: 190px;
    object-fit: contain;
    filter: drop-shadow(0 22px 30px rgba(91, 33, 182, 0.16));
  }

  .proto-orbit {
    position: absolute;
    inset: 25% -12%;
    border: 1px solid var(--vio-200);
    border-radius: 50%;
    transform: rotate(-30deg);
    background: var(--vio-50);
  }

  /* ============ línea de protocolo ============ */
  .proto-line {
    position: relative;
    list-style: none;
    margin: clamp(56px, 7vw, 96px) 0 0;
    padding: 0;
  }

  /* eje central + relleno de progreso */
  .proto-spine {
    position: absolute;
    left: 50%;
    top: 6px;
    bottom: 24px;
    width: 1px;
    background: var(--line-strong);
  }

  .proto-fill {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    background: var(--vio-600);
    transition: height 0.5s var(--ease);
  }

  .proto-node {
    position: relative;
    width: 50%;
    padding: 8px 60px 72px 0;
  }

  .proto-node.is-right {
    margin-left: 50%;
    padding: 8px 0 72px 60px;
  }

  .proto-node:last-child {
    padding-bottom: 8px;
  }

  /* nodo sobre el eje */
  .proto-dot {
    position: absolute;
    top: 14px;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--paper);
    border: 1.5px solid var(--line-strong);
    transition: all 0.35s var(--ease);
  }

  .proto-node.is-left .proto-dot {
    right: -7.5px;
  }

  .proto-node.is-right .proto-dot {
    left: -7.5px;
  }

  .proto-node.is-on .proto-dot {
    background: var(--vio-600);
    border-color: var(--vio-700);
    box-shadow: 0 0 0 5px var(--vio-100);
  }

  /* contenido: apagado hasta que la parada está activa */
  .proto-node article {
    opacity: 0.5;
    transition: opacity 0.45s var(--ease);
  }

  .proto-node.is-on article {
    opacity: 1;
  }

  /* los nodos de la izquierda miran hacia el eje */
  .proto-node.is-left article {
    text-align: right;
    margin-left: auto;
  }

  .proto-tag {
    display: flex;
    gap: 18px;
    align-items: baseline;
    font: 0.65rem var(--font-mono);
    letter-spacing: 0.14em;
    color: var(--vio-700);
  }

  .proto-tag b {
    font-size: 1.8rem;
    font-weight: 400;
    letter-spacing: -0.08em;
  }

  h3 {
    margin: 20px 0 14px;
    font-size: clamp(1.5rem, 2.4vw, 2rem);
    line-height: 1.12;
    letter-spacing: -0.03em;
  }

  .proto-node article > p {
    color: var(--ink-2);
    font-size: 0.95rem;
    line-height: 1.75;
    max-width: 46ch;
  }

  .proto-node article > .proto-note {
    margin-top: 18px;
    color: var(--vio-700);
    font-size: 0.76rem;
    border-left: 2px solid var(--vio-300);
    padding-left: 12px;
    max-width: 42ch;
  }

  .proto-node.is-left article > .proto-note {
    border-left: 0;
    border-right: 2px solid var(--vio-300);
    padding-left: 0;
    padding-right: 12px;
    margin-left: auto;
  }

  /* ============ responsive ============ */
  @media (max-width: 900px) {
    .proto-head {
      flex-direction: column;
      align-items: flex-start;
    }

    .proto-figure {
      display: none;
    }

    /* el eje pasa al margen izquierdo; un solo lado */
    .proto-spine {
      left: 7px;
    }

    .proto-node,
    .proto-node.is-right {
      width: 100%;
      margin-left: 0;
      padding: 4px 0 48px 36px;
    }

    .proto-node.is-left .proto-dot,
    .proto-node.is-right .proto-dot {
      left: 1px;
      right: auto;
    }

    .proto-node.is-left article {
      text-align: left;
      margin-left: 0;
    }

    .proto-node.is-left article > .proto-note {
      border-left: 2px solid var(--vio-300);
      border-right: 0;
      padding-left: 12px;
      padding-right: 0;
      margin-left: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .proto-fill,
    .proto-dot,
    .proto-node article {
      transition: none;
    }
  }
</style>
