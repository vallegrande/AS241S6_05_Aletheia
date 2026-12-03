<script>
  /**
   * EvidenceBenefits — ESCENA 04 · "Beneficios".
   *
   * Diseño propio, distinto a las escenas 02/03: "Ficha de garantías".
   * Cada garantía es una fila de acordeón numerada (01–06): plegada
   * muestra número, palabra clave y claim; desplegada añade cuerpo y
   * nota. La fila activa se abre sola al cruzar el centro del viewport
   * (IntersectionObserver pasivo) y también responde al click — sin
   * scroll-jacking. Lenguaje "credencial de papel": filas con regla
   * tipográfica, número mono grande y acento violeta.
   */
  const benefits = [
    {
      no: '01',
      word: 'PORTABLE',
      title: 'Una reputación que te acompaña',
      body: 'Reúne proyectos, certificaciones y logros para mantener una referencia de tu trayectoria profesional.',
      note: 'Evidencia en un mismo lugar.',
    },
    {
      no: '02',
      word: 'VERIFICABLE',
      title: 'Una huella que puedes comparar',
      body: 'Una huella permite comprobar si un contenido coincide con el registro. No demuestra por sí sola su autoría ni la veracidad de un logro.',
      note: 'Sin cambios desde que se selló.',
    },
    {
      no: '03',
      word: 'FLUIDO',
      title: 'Un proceso, paso a paso',
      body: 'Añade una evidencia, revisa sus datos y genera su huella. Todo en unos pocos pasos claros.',
      note: 'Revisión antes de certificar.',
    },
    {
      no: '04',
      word: 'TUYO',
      title: 'Tú eliges qué certificar',
      body: 'Selecciona las evidencias que deseas registrar. Tus archivos permanecen privados.',
      note: 'Tus archivos, siempre privados.',
    },
    {
      no: '05',
      word: 'CONFIABLE',
      title: 'Una confianza que se puede comprobar',
      body: 'Cualquier persona puede consultar el estado de una huella. La confianza también depende del origen y la calidad de la evidencia.',
      note: 'Verificación con contexto.',
    },
    {
      no: '06',
      word: 'ACUMULATIVO',
      title: 'Una trayectoria que no para de crecer',
      body: 'Añade nuevos proyectos y certificaciones a medida que avanzas. Tu perfil puede actualizarse; cada huella identifica un contenido concreto.',
      note: 'Una trayectoria que se actualiza.',
    },
  ]

  let active = $state(0)
  let manual = $state(false)

  /* La fila que cruza el centro del viewport se abre sola, salvo que el
     lector haya tomado el control manual (entonces el scroll no pelea). */
  function observeStops(node) {
    if (typeof window === 'undefined') return
    const stops = node.querySelectorAll('.ben-row')
    if (!stops.length) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !manual) {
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

  function toggle(i) {
    manual = true
    active = i
  }
</script>

<section class="ben" aria-labelledby="ben-title">
  <div class="lp-container">
    <!-- ── Cabecera: intro a la izquierda, bot a la derecha ── -->
    <header class="ben-head">
      <div class="ben-head-copy">
        <p class="lp-kicker">04 · Beneficios</p>
        <h2 id="ben-title" data-split>Cuando la evidencia <em>toma peso.</em></h2>
        <p class="ben-lede" data-reveal>
          Lo que cambia cuando tu reputación deja de ser un PDF estático y pasa a respaldarse con
          huellas que cualquiera puede comprobar.
        </p>
      </div>

      <figure class="ben-figure" data-float>
        <span class="ben-orbit" aria-hidden="true"></span>
        <img src="/bots/bot-heart.png" alt="" aria-hidden="true" width="302" height="560" loading="lazy" decoding="async" />
      </figure>
    </header>

    <!-- ── Ficha de garantías: acordeón editorial ── -->
    <div class="ben-rows" role="group" aria-label="Seis beneficios de Aletheia" use:observeStops>
      {#each benefits as b, i (b.no)}
        <article
          class="ben-row"
          class:is-open={active === i}
          data-stop={i}
          aria-current={active === i ? 'step' : undefined}
        >
          <button
            type="button"
            class="ben-row-head"
            onclick={() => toggle(i)}
            aria-expanded={active === i}
            aria-controls={'ben-panel-' + i}
          >
            <span class="ben-num" aria-hidden="true">{b.no}</span>
            <span class="ben-word">{b.word}</span>
            <span class="ben-claim">{b.title}</span>
            <span class="ben-marker" aria-hidden="true"></span>
          </button>

          <div class="ben-panel" id={'ben-panel-' + i} class:is-open={active === i}>
            <div class="ben-panel-inner">
              <p>{b.body}</p>
              <p class="ben-note">{b.note}</p>
            </div>
          </div>
        </article>
      {/each}
    </div>
  </div>
</section>

<style>
  .ben {
    padding-block: clamp(80px, 10vw, 140px);
    background: var(--paper);
  }

  /* ============ cabecera ============ */
  .ben-head {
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

  .ben-lede {
    margin-top: 28px;
    font-size: 1.1rem;
    line-height: 1.65;
    color: var(--ink-2);
    max-width: 42ch;
  }

  .ben-figure {
    position: relative;
    margin: 0;
    flex: none;
    width: clamp(120px, 12vw, 170px);
    aspect-ratio: 3 / 5;
    display: grid;
    align-items: center;
  }

  .ben-figure img {
    position: relative;
    width: 100%;
    height: auto;
    max-height: 190px;
    object-fit: contain;
    filter: drop-shadow(0 22px 30px rgba(91, 33, 182, 0.16));
  }

  .ben-orbit {
    position: absolute;
    inset: 25% -12%;
    border: 1px solid var(--vio-200);
    border-radius: 50%;
    transform: rotate(-30deg);
    background: var(--vio-50);
  }

  /* ============ ficha de garantías (acordeón) ============ */
  .ben-rows {
    margin-top: clamp(48px, 6vw, 80px);
    border-top: 2px solid var(--ink);
  }

  .ben-row {
    border-bottom: 1px solid var(--line-strong);
  }

  .ben-row-head {
    display: grid;
    grid-template-columns: 64px 150px 1fr 28px;
    align-items: baseline;
    gap: 24px;
    width: 100%;
    padding: 26px 0;
    background: none;
    border: 0;
    text-align: left;
    font: inherit;
    color: inherit;
    cursor: pointer;
  }

  .ben-row-head:hover .ben-claim {
    color: var(--vio-700);
  }

  .ben-num {
    font: 300 1.6rem/1 var(--font-mono);
    letter-spacing: -0.06em;
    color: var(--ink-3);
    transition: color 0.3s var(--ease);
  }

  .ben-word {
    font: 0.68rem var(--font-mono);
    letter-spacing: 0.16em;
    color: var(--vio-700);
  }

  .ben-claim {
    font-size: clamp(1.1rem, 1.8vw, 1.45rem);
    font-weight: 500;
    letter-spacing: -0.02em;
    line-height: 1.2;
    transition: color 0.3s var(--ease);
  }

  /* marcador: + que rota a × (negativo, lenguaje papel) */
  .ben-marker {
    position: relative;
    width: 20px;
    height: 20px;
    justify-self: end;
    align-self: center;
  }

  .ben-marker::before,
  .ben-marker::after {
    content: '';
    position: absolute;
    inset: 50% auto auto 0;
    width: 100%;
    height: 1.5px;
    background: var(--ink);
    transition: transform 0.35s var(--ease);
  }

  .ben-marker::after {
    transform: rotate(90deg);
  }

  .ben-row.is-open .ben-marker::after {
    transform: rotate(0deg);
  }

  .ben-row.is-open .ben-num {
    color: var(--vio-700);
  }

  /* panel desplegable */
  .ben-panel {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.45s var(--ease);
  }

  .ben-panel.is-open {
    grid-template-rows: 1fr;
  }

  .ben-panel-inner {
    overflow: hidden;
    min-height: 0;
  }

  .ben-panel-inner > p {
    margin: 0 0 22px 88px;
    max-width: 56ch;
    color: var(--ink-2);
    font-size: 0.95rem;
    line-height: 1.75;
  }

  .ben-panel-inner > .ben-note {
    margin: -8px 0 30px 88px;
    color: var(--vio-700);
    font-size: 0.76rem;
    border-left: 2px solid var(--vio-300);
    padding-left: 12px;
  }

  /* ============ responsive ============ */
  @media (max-width: 900px) {
    .ben-head {
      flex-direction: column;
      align-items: flex-start;
    }

    .ben-figure {
      display: none;
    }

    .ben-row-head {
      grid-template-columns: 44px 1fr 24px;
      gap: 14px;
      padding: 20px 0;
    }

    /* la palabra clave pasa arriba del claim */
    .ben-word {
      grid-column: 2;
      grid-row: 1;
    }

    .ben-claim {
      grid-column: 2;
      grid-row: 2;
      margin-top: 4px;
    }

    .ben-num {
      grid-row: 1 / span 2;
      font-size: 1.2rem;
    }

    .ben-marker {
      grid-row: 1 / span 2;
    }

    .ben-panel-inner > p,
    .ben-panel-inner > .ben-note {
      margin-left: 58px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ben-panel,
    .ben-marker::before,
    .ben-marker::after,
    .ben-claim,
    .ben-num {
      transition: none;
    }
  }
</style>
