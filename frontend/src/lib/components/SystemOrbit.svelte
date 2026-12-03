<script>
  /**
   * SystemOrbit — ESCENA 05 · "Características".
   *
   * Diseño propio, distinto a las escenas 02–04: "Hoja de especificaciones".
   * Nada de bento grid: los 8 instrumentos se presentan como una tabla
   * técnica de plano de ingeniería, agrupada en dos bloques (OPERATIVOS
   * y EN EL HORIZONTE), con sellos de goma estampados por fila — violeta
   * para lo disponible, ámbar para lo que es visión. Filas con regla
   * fina, código mono, icono y estado; sin tilt 3D ni brillos.
   */
  import { inview } from '../actions/inview'
  import Icon from './Icon.svelte'

  const features = [
    {
      code: 'F-01',
      title: 'Todo en un solo lugar',
      body: 'Añade enlaces, archivos y detalles de tus proyectos y certificaciones.',
      icon: 'link',
      group: 'operativos',
    },
    {
      code: 'F-02',
      title: 'Orden automático con IA',
      body: 'Muy pronto podrás dejar que la IA ordene tus evidencias por ti, siempre con tu revisión.',
      icon: 'sparkle',
      group: 'vision',
    },
    {
      code: 'F-03',
      title: 'Sellado de huellas',
      body: 'Genera la huella de una evidencia y séllala para que quede registrada de forma pública.',
      icon: 'blocks',
      group: 'operativos',
    },
    {
      code: 'F-04',
      title: 'Tu perfil, tus reglas',
      body: 'Construye y revisa un perfil con tus proyectos, certificaciones y logros.',
      icon: 'shield',
      group: 'operativos',
    },
    {
      code: 'F-05',
      title: 'Verificación pública',
      body: 'Consulta una huella sin crear cuenta. Cualquiera puede comprobar que no cambió.',
      icon: 'check',
      group: 'operativos',
    },
    {
      code: 'F-06',
      title: 'Privacidad a tu medida',
      body: 'Tus archivos permanecen privados; al certificar solo se publica la huella.',
      icon: 'lock',
      group: 'operativos',
    },
    {
      code: 'F-07',
      title: 'Firma con tu billetera',
      body: 'Conecta una billetera compatible para sellar el registro de una huella.',
      icon: 'send',
      group: 'operativos',
    },
    {
      code: 'F-08',
      title: 'Encuentro con empresas',
      body: 'Muy pronto: conectar profesionales y organizaciones mediante evidencia que pueda revisarse.',
      icon: 'users',
      group: 'vision',
    },
  ]

  const groups = [
    { id: 'operativos', label: 'DISPONIBLES', note: 'lo que ya puedes usar' },
    { id: 'vision', label: 'EN CAMINO', note: 'lo que estamos preparando' },
  ]
</script>

<section class="specs" aria-labelledby="features-title">
  <div class="lp-container">
    <!-- ── Cabecera: título a la izquierda, mascota a la derecha ── -->
    <header class="specs-head">
      <div class="specs-head-copy" use:inview>
        <p class="lp-kicker">05 · Características</p>
        <h2 id="features-title" data-split>
          Ocho funciones, <em>un solo propósito.</em>
        </h2>
        <p class="specs-lede" data-reveal>
          Lo que ya puedes usar y lo que estamos preparando. Sin letra pequeña.
        </p>
        <p class="specs-sum">
          <b>08</b> funciones · <b>06</b> disponibles · <b>02</b> en camino
        </p>
      </div>

      <figure class="specs-figure" data-float>
        <span class="specs-orbit" aria-hidden="true"></span>
        <img src="/bots/bot-open.png" alt="" aria-hidden="true" width="489" height="560" loading="lazy" decoding="async" />
      </figure>
    </header>

    <!-- ── Hoja de especificaciones: dos bloques, sello por fila ── -->
    {#each groups as g (g.id)}
      <section class="spec-block" aria-label={g.label} use:inview>
        <h3 class="spec-block-label">
          {g.label}
          <span>{g.note}</span>
        </h3>

        <ul class="spec-table">
          {#each features.filter((f) => f.group === g.id) as f (f.code)}
            <li class="spec-row">
              <span class="spec-code">{f.code}</span>
              <span class="spec-icon" aria-hidden="true"><Icon name={f.icon} size={16} /></span>
              <div class="spec-copy">
                <h4 class="spec-title">{f.title}</h4>
                <p class="spec-body">{f.body}</p>
              </div>
              {#if f.group === 'operativos'}
                <span class="stamp stamp-ok" aria-label="Disponible">DISPONIBLE</span>
              {:else}
                <span class="stamp stamp-vision" aria-label="Próximamente">PRÓXIMAMENTE</span>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
</section>

<style>
  .specs {
    position: relative;
    /* Aire superior = header (64px) + respiro real (ver .desk). */
    padding-block: clamp(112px, 16vh, 190px) clamp(90px, 13vh, 160px);
    background: var(--paper);
    overflow: clip;
  }

  /* ============ cabecera ============ */
  .specs-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: clamp(24px, 4vw, 64px);
  }

  .specs-head-copy {
    max-width: 640px;
  }

  h2 {
    margin-top: 16px;
    font-size: clamp(2.1rem, 4.4vw, 3.8rem);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.04em;
  }

  h2 em {
    font-style: normal;
    color: var(--vio-600);
  }

  .specs-lede {
    margin-top: 22px;
    font-size: 1.05rem;
    line-height: 1.65;
    color: var(--ink-2);
    max-width: 44ch;
  }

  .specs-sum {
    margin: 26px 0 0;
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.14em;
    color: var(--ink-3);
  }

  .specs-sum b {
    font-size: 1.1rem;
    font-weight: 400;
    color: var(--vio-700);
    letter-spacing: -0.04em;
  }

  .specs-figure {
    position: relative;
    margin: 0;
    flex: none;
    width: clamp(120px, 12vw, 170px);
    aspect-ratio: 3 / 5;
    display: grid;
    align-items: center;
  }

  .specs-figure img {
    position: relative;
    width: 100%;
    height: auto;
    max-height: 190px;
    object-fit: contain;
    filter: drop-shadow(0 22px 30px rgba(91, 33, 182, 0.16));
  }

  .specs-orbit {
    position: absolute;
    inset: 25% -12%;
    border: 1px solid var(--vio-200);
    border-radius: 50%;
    transform: rotate(-30deg);
    background: var(--vio-50);
  }

  /* ============ bloques de la hoja ============ */
  .spec-block {
    margin-top: clamp(44px, 6vh, 72px);
  }

  .spec-block-label {
    display: flex;
    align-items: baseline;
    gap: 14px;
    margin: 0 0 4px;
    font-family: var(--font-mono);
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.22em;
    color: var(--ink);
  }

  .spec-block-label span {
    font-weight: 400;
    letter-spacing: 0.1em;
    color: var(--ink-3);
  }

  .spec-table {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 2px solid var(--ink);
  }

  .spec-row {
    display: grid;
    grid-template-columns: 64px 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: clamp(14px, 2vw, 28px);
    padding: 20px 8px;
    border-bottom: 1px solid var(--line);
    transition: background 0.25s var(--ease);
  }

  .spec-row:hover {
    background: var(--paper-2);
  }

  .spec-code {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    letter-spacing: 0.1em;
    color: var(--ink-3);
    transition: color 0.25s var(--ease);
  }

  .spec-row:hover .spec-code {
    color: var(--vio-700);
  }

  .spec-icon {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    color: var(--vio-700);
    background: var(--card);
  }

  .spec-title {
    margin: 0;
    font-size: clamp(1.05rem, 1.5vw, 1.3rem);
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .spec-body {
    margin: 4px 0 0;
    font-size: 0.86rem;
    line-height: 1.6;
    color: var(--ink-2);
    max-width: 62ch;
  }

  /* ============ sellos de goma ============ */
  .stamp {
    display: inline-block;
    padding: 7px 14px;
    font-family: var(--font-mono);
    font-size: 0.6rem;
    font-weight: 600;
    letter-spacing: 0.22em;
    border-radius: 4px;
    user-select: none;
    white-space: nowrap;
  }

  .stamp-ok {
    color: var(--vio-700);
    border: 1.5px solid var(--vio-400);
    background: var(--vio-50);
    transform: rotate(-2deg);
  }

  .stamp-vision {
    color: var(--amber-deep);
    border: 1.5px dashed var(--amber);
    background: var(--amber-soft);
    transform: rotate(1.5deg);
  }

  /* ============ responsive ============ */
  @media (max-width: 900px) {
    .specs-head {
      flex-direction: column;
      align-items: flex-start;
    }

    .specs-figure {
      display: none;
    }

    .spec-row {
      grid-template-columns: 44px minmax(0, 1fr);
      grid-template-rows: auto auto auto;
      row-gap: 8px;
      padding: 18px 4px;
    }

    .spec-icon {
      display: none;
    }

    .spec-code {
      grid-row: 1;
    }

    .spec-copy {
      grid-column: 2;
      grid-row: 1;
    }

    .stamp {
      grid-column: 2;
      grid-row: 2;
      justify-self: start;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .spec-row,
    .spec-code {
      transition: none;
    }

    .stamp-ok,
    .stamp-vision {
      transform: none;
    }
  }
</style>
