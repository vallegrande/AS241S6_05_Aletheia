<script>
  /**
   * AuthorSignature — ESCENA 06 · "Cierre".
   *
   * Rediseño: "Acta de autoría". El cierre de la landing ES el producto:
   * un certificado. Documento de papel con doble borde fino, cabecera de
   * acta, campos de datos con líneas de registro, retrato con sello y
   * sello circular redondo "EN DESARROLLO" girado. El texto de visión/
   * stack se presenta como cláusulas numeradas. Sin tabs, sin barras de
   * skills con glow, sin watermark gigante.
   */
  import { onMount } from 'svelte'
  import Icon from './Icon.svelte'
  import { inview } from '../actions/inview'

  /* Las cláusulas describen el proyecto en lenguaje de producto: sin
     nombres de herramientas ni de infraestructura. */
  const metrics = [
    { label: 'PROYECTO', val: 'ALETHEIA v1.0' },
    { label: 'AUTOR', val: 'C. A. Caycho Casas' },
    { label: 'ROL', val: 'Diseño y desarrollo' },
    { label: 'INSTITUCIÓN', val: 'Valle Grande' },
    { label: 'UBICACIÓN', val: 'Cañete, Lima — Perú' },
  ]

  const clauses = [
    {
      num: 'I',
      label: 'VISIÓN',
      text: 'Aletheia nace como respuesta a la fragmentación de la identidad profesional: un pasaporte de reputación que te acompaña, donde cada logro viaja contigo.',
    },
    {
      num: 'II',
      label: 'ENFOQUE',
      text: 'Evidencia antes que promesas: reunir el trabajo, revisarlo con criterio y sellar solo aquello que el usuario decide. La automatización acompaña, nunca decide por ti.',
    },
    {
      num: 'III',
      label: 'ESTADO',
      text: 'Proyecto en desarrollo activo, estudiante de Análisis de Sistemas en Valle Grande, Cañete, Lima, Perú. La evidencia de este acta: la aplicación que estás recorriendo.',
    },
  ]
</script>

<section class="finale" aria-labelledby="dev-title">
  <div class="lp-container">
    <header class="finale-head" use:inview>
      <p class="lp-kicker">06 · Cierre</p>
      <h2 id="dev-title" class="finale-title" data-split>Firma del <em>Desarrollador</em></h2>
    </header>

    <!-- ── Acta de autoría ── -->
    <article class="deed" use:inview={{ variant: 'scale', delay: 80 }}>
      <div class="deed-frame">
        <!-- cabecera del acta -->
        <header class="deed-head">
          <p class="deed-code">ACTA Nº 001 — ALETHEIA</p>
          <p class="deed-issuer">REGISTRO DE AUTORÍA DE PROYECTO</p>
        </header>

        <div class="deed-body">
          <!-- columna izquierda: identidad + cláusulas -->
          <div class="deed-main">
            <h3 class="author-name">Carlos Alejandro Caycho Casas</h3>
            <p class="author-role">Diseño de producto &amp; sistemas de identidad</p>

            <div class="clauses">
              {#each clauses as c (c.num)}
                <div class="clause">
                  <span class="clause-num" aria-hidden="true">{c.num}</span>
                  <div>
                    <h4 class="clause-label">{c.label}</h4>
                    <p class="clause-text">{c.text}</p>
                  </div>
                </div>
              {/each}
            </div>
          </div>

          <!-- columna derecha: retrato sellado + datos -->
          <aside class="deed-side">
            <figure class="portrait">
              <div class="portrait-mask">
                <img src="/perfil.png" alt="Carlos Alejandro Caycho Casas" width="288" height="288" loading="lazy" />
                <!-- sello circular -->
                <span class="seal" aria-hidden="true">
                  <svg viewBox="0 0 100 100">
                    <defs>
                      <path id="seal-arc" d="M 50,50 m -34,0 a 34,34 0 1,1 68,0 a 34,34 0 1,1 -68,0" />
                    </defs>
                    <text>
                      <textPath href="#seal-arc">EN DESARROLLO · EN DESARROLLO ·</textPath>
                    </text>
                    <circle cx="50" cy="50" r="21" fill="none" stroke="currentColor" stroke-width="1.5" />
                    <text x="50" y="54" text-anchor="middle" class="seal-year">2025</text>
                  </svg>
                </span>
              </div>
              <figcaption class="portrait-cap">
                <Icon name="stamp" size={13} />
                AUTOR VERIFICADO
              </figcaption>
            </figure>

            <dl class="registry">
              {#each metrics as m (m.label)}
                <div class="reg-row">
                  <dt>{m.label}</dt>
                  <dd>{m.val}</dd>
                </div>
              {/each}
            </dl>
          </aside>
        </div>

        <!-- pie: firma manuscrita simulada -->
        <footer class="deed-foot">
          <span class="deed-hash">
            <Icon name="fingerprint" size={14} />
            HUELLA DEL PROYECTO: <b>ALETHEIA · IDENTIDAD PROFESIONAL CON EVIDENCIA</b>
          </span>
          <span class="signature" aria-hidden="true">C. Caycho</span>
        </footer>
      </div>
    </article>
  </div>
</section>

<style>
  .finale {
    position: relative;
    /* Aire superior = header (64px) + respiro real (ver .desk). */
    padding-block: clamp(112px, 16vh, 190px) clamp(90px, 13vh, 160px);
    background: var(--paper);
    color: var(--ink);
    overflow: clip;
  }

  .finale-title {
    margin-top: 16px;
    font-size: clamp(2.1rem, 4.4vw, 3.8rem);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.04em;
  }

  .finale-title em {
    font-style: normal;
    color: var(--vio-600);
  }

  /* ============ acta ============ */
  .deed {
    margin-top: clamp(40px, 6vh, 72px);
    perspective: 1200px;
  }

  .deed-frame {
    position: relative;
    background: var(--card);
    border: 1px solid var(--line-strong);
    box-shadow: var(--shadow-card);
    padding: clamp(24px, 4vw, 56px);
  }

  /* doble borde de certificado */
  .deed-frame::before {
    content: '';
    position: absolute;
    inset: 10px;
    border: 1px solid var(--vio-300);
    pointer-events: none;
  }

  .deed-head {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    padding-bottom: 18px;
    border-bottom: 1px solid var(--ink);
    font-family: var(--font-mono);
    font-size: 0.64rem;
    letter-spacing: 0.2em;
    color: var(--ink-3);
  }

  .deed-code {
    color: var(--vio-700);
    font-weight: 600;
  }

  .deed-body {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: clamp(28px, 4.5vw, 64px);
    padding-top: clamp(24px, 3.5vw, 40px);
  }

  /* ============ identidad + cláusulas ============ */
  .author-name {
    margin: 0;
    font-size: clamp(1.5rem, 2.4vw, 2.2rem);
    font-weight: 700;
    letter-spacing: -0.03em;
  }

  .author-role {
    margin: 8px 0 0;
    font-family: var(--font-mono);
    font-size: 0.72rem;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--vio-700);
  }

  .clauses {
    margin-top: clamp(24px, 3vw, 36px);
    display: flex;
    flex-direction: column;
    gap: 22px;
  }

  .clause {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr);
    gap: 16px;
    align-items: start;
  }

  .clause-num {
    font-family: var(--font-display);
    font-size: 1.4rem;
    font-weight: 300;
    line-height: 1.2;
    color: var(--vio-400);
    border-bottom: 1px solid var(--vio-300);
    text-align: center;
  }

  .clause-label {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.62rem;
    font-weight: 600;
    letter-spacing: 0.22em;
    color: var(--ink-3);
  }

  .clause-text {
    margin: 6px 0 0;
    font-size: 0.92rem;
    line-height: 1.75;
    color: var(--ink-2);
  }

  /* ============ columna derecha ============ */
  .deed-side {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .portrait {
    position: relative;
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .portrait-mask {
    position: relative;
    width: clamp(130px, 13vw, 180px);
    aspect-ratio: 1;
    border-radius: 4px; /* foto de carnet, no círculo */
    overflow: visible; /* el sello desborda la foto */
    border: 1px solid var(--line-strong);
  }

  .portrait-mask::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px rgba(124, 58, 237, 0.25);
    pointer-events: none;
    z-index: 1;
  }

  .portrait-mask img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: inherit;
  }

  .portrait-cap {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    font-family: var(--font-mono);
    font-size: 0.6rem;
    letter-spacing: 0.18em;
    color: var(--vio-700);
  }

  /* sello circular girado, montado sobre la foto */
  .seal {
    position: absolute;
    top: -6%;
    right: -14%;
    width: 62%;
    height: auto;
    color: var(--vio-600);
    transform: rotate(12deg);
    filter: drop-shadow(0 4px 10px rgba(91, 33, 182, 0.25));
    opacity: 0.92;
  }

  .seal text {
    font-family: var(--font-mono);
    font-size: 10.5px;
    letter-spacing: 2px;
    fill: currentColor;
  }

  .seal-year {
    font-size: 13px;
    font-weight: 600;
  }

  /* registro de datos: líneas de acta */
  .registry {
    margin: 0;
    border-top: 1px solid var(--line-strong);
  }

  .reg-row {
    display: grid;
    grid-template-columns: minmax(96px, 130px) 1fr;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.1em;
  }

  .reg-row dt {
    color: var(--ink-3);
  }

  .reg-row dd {
    margin: 0;
    color: var(--ink);
    font-weight: 500;
  }

  /* ============ pie con firma ============ */
  .deed-foot {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 20px;
    margin-top: clamp(28px, 4vw, 48px);
    padding-top: 20px;
    border-top: 1px solid var(--ink);
    font-family: var(--font-mono);
    font-size: 0.64rem;
    letter-spacing: 0.12em;
    color: var(--ink-2);
  }

  .deed-hash {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .deed-hash b {
    color: var(--vio-700);
    font-weight: 600;
  }

  .signature {
    font-family: 'Georgia', 'Times New Roman', serif;
    font-style: italic;
    font-size: 1.7rem;
    letter-spacing: 0;
    color: var(--ink);
    transform: rotate(-3deg);
    line-height: 1;
  }

  /* ============ responsive ============ */
  @media (max-width: 900px) {
    .deed-body {
      grid-template-columns: 1fr;
    }

    .deed-side {
      flex-direction: row;
      align-items: flex-start;
    }

    .portrait {
      flex: none;
    }

    .registry {
      flex: 1;
      align-self: stretch;
    }

    .seal {
      top: -12px;
      right: -6px;
    }

    .signature {
      font-size: 1.4rem;
    }
  }

  @media (max-width: 560px) {
    .deed-side {
      flex-direction: column;
    }

    .deed-foot {
      flex-direction: column;
      align-items: flex-start;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .deed {
      perspective: none;
    }
  }
</style>
