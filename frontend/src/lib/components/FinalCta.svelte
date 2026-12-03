<script>
  /**
   * FinalCta — CIERRE · "El llamado".
   *
   * Rediseño: se elimina el panel oscuro dentro de la sección clara
   * (contenedor dentro de contenedor). Ahora es un cierre editorial
   * directo sobre el papel, coherente con el resto de la landing:
   *   · Titular grande con subrayado ámbar en la palabra clave.
   *   · Dos acciones: crear identidad (panel) y verificar huella.
   *   · FAQ compacto en acordeón, separado por una línea de roce.
   *   · La mascota 'cheer' acompaña al margen, sin tapar nada.
   */
  import Icon from './Icon.svelte'
  import VerifyCard from './VerifyCard.svelte'
  import { inview } from '../actions/inview'

  const faqs = [
    {
      q: '¿Necesito una billetera para empezar?',
      a: 'No. Puedes crear tu perfil y reunir tus evidencias sin conectar nada. Solo para sellar una huella en el registro público te pediremos una billetera compatible. Los archivos nunca salen de tu cuenta.',
    },
    {
      q: '¿Qué se publica al certificar?',
      a: 'Únicamente la huella digital de la evidencia que eliges certificar. Nada de archivos personales ni datos sensibles: tus documentos siguen siendo privados.',
    },
    {
      q: '¿Quién puede verificar mi huella?',
      a: 'Cualquiera. La verificación es pública: se pega la huella en la sección de verificación y se consulta el estado del registro sin crear cuenta ni depender de tu palabra.',
    },
  ]

  let open = $state(0)
</script>

<section class="cta-scene" id="verificar" aria-labelledby="cta-title">
  <div class="lp-container">
    <div class="cta-top">
      <div class="cta-head" data-reveal>
        <p class="lp-kicker">Empieza hoy</p>
        <h2 id="cta-title" class="cta-title" data-split>
          Tu reputación ya existe. <em>Agrégale pruebas.</em>
        </h2>
        <p class="cta-sub" data-reveal>
          Empieza por un proyecto del que estés orgulloso. Añade su evidencia,
          revisa los datos y genera tu primera huella.
        </p>

        <div class="cta-actions">
          <a class="lp-btn lp-btn-solid" href="#/panel" data-open-profile>
            Añadir mi primera evidencia
            <Icon name="arrow" size={17} />
          </a>
        </div>
      </div>

      <!-- Verificación pública, al costado del titular -->
      <div class="cta-verify" use:inview={{ delay: 180, variant: 'up' }}>
        <VerifyCard />
      </div>
    </div>

    <div class="cta-grid">
      <!-- mascota celebrando -->
      <img class="cta-bot" data-depth="mid" data-float src="/bots/bot-cheer.png" alt="" aria-hidden="true" width="299" height="560" loading="lazy" />

      <!-- FAQ compacto -->
      <div class="faq" use:inview={{ delay: 120 }}>
        {#each faqs as f, i (f.q)}
          <div class="faq-item" class:is-open={open === i}>
            <button
              type="button"
              class="faq-q"
              onclick={() => (open = open === i ? -1 : i)}
              aria-expanded={open === i}
              aria-controls={"faq-answer-" + i}
            >
              <span>{f.q}</span>
              <span class="faq-plus" aria-hidden="true"><Icon name="plus" size={14} /></span>
            </button>
            <div class="faq-a" id={"faq-answer-" + i} hidden={open !== i}>
              <p>{f.a}</p>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .cta-scene {
    /* Aire superior = header (64px) + respiro real (ver .desk). */
    padding-block: clamp(112px, 16vh, 190px) clamp(90px, 12vh, 150px);
    background: var(--paper);
  }

  /* ============ Fila superior: titular + verificación al costado ===== */
  .cta-top {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: clamp(32px, 5vw, 72px);
  }

  .cta-head {
    max-width: 760px;
  }

  .cta-verify {
    justify-self: end;
  }

  .cta-title {
    margin: 16px 0 0;
    font-size: clamp(2.1rem, 4.4vw, 3.8rem);
    font-weight: 700;
    line-height: 1.06;
    letter-spacing: -0.04em;
  }

  .cta-title em {
    font-style: normal;
    color: var(--ink);
    position: relative;
  }

  .cta-title em::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -0.06em;
    height: 0.14em;
    border-radius: 999px;
    background: var(--amber);
    opacity: 0.6;
    transform: rotate(-1deg);
  }

  .cta-sub {
    margin: 18px 0 0;
    font-size: clamp(0.98rem, 1.15vw, 1.08rem);
    line-height: 1.7;
    color: var(--ink-2);
    max-width: 48ch;
  }

  .cta-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: 30px;
  }

  /* ============ Grid inferior: mascota + FAQ ============ */
  .cta-grid {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: end;
    gap: clamp(28px, 5vw, 72px);
    margin-top: clamp(48px, 8vh, 88px);
    padding-top: clamp(32px, 5vh, 56px);
    border-top: 1px solid var(--line);
  }

  .cta-bot {
    width: clamp(110px, 13vw, 190px);
    height: auto;
    filter: drop-shadow(0 20px 28px rgba(91, 33, 182, 0.18));
    animation: cta-bounce 4.5s ease-in-out infinite;
    pointer-events: none;
  }

  @keyframes cta-bounce {
    0%,
    100% {
      transform: translateY(0) rotate(-2deg);
    }
    50% {
      transform: translateY(-14px) rotate(2deg);
    }
  }

  /* ============ FAQ ============ */
  .faq {
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-width: 640px;
    justify-self: end;
    width: 100%;
  }

  .faq-item {
    border: 1px solid var(--line);
    border-radius: var(--r-md);
    background: var(--card);
    overflow: hidden;
    transition: border-color 0.3s ease, background 0.3s ease;
  }

  .faq-item.is-open {
    border-color: rgba(124, 58, 237, 0.45);
    background: var(--vio-50, rgba(124, 58, 237, 0.04));
  }

  .faq-q {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 1rem 1.2rem;
    border: none;
    background: none;
    color: var(--ink);
    font-family: var(--font-display);
    font-size: 0.92rem;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }

  .faq-q:focus-visible {
    outline: 2px solid var(--vio-600);
    outline-offset: -2px;
  }

  .faq-plus {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: 1px solid var(--line-strong);
    color: var(--vio-700);
    flex: none;
    transition: transform 0.35s var(--ease), background 0.25s ease, color 0.25s ease;
  }

  .faq-item.is-open .faq-plus {
    transform: rotate(45deg);
    background: var(--ink);
    border-color: var(--ink);
    color: var(--paper);
  }

  .faq-a {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.45s var(--ease);
  }

  .faq-a p {
    overflow: hidden;
    margin: 0;
    padding: 0 1.2rem;
    font-size: 0.86rem;
    line-height: 1.65;
    color: var(--ink-2);
    opacity: 0;
    transition: opacity 0.35s ease 0.05s, padding 0.45s var(--ease);
  }

  .faq-item.is-open .faq-a {
    grid-template-rows: 1fr;
  }

  .faq-item.is-open .faq-a p {
    opacity: 1;
    padding-bottom: 1.1rem;
  }

  /* ============ Responsive ============ */
  @media (max-width: 1120px) {
    .cta-top {
      grid-template-columns: 1fr;
    }

    .cta-verify {
      justify-self: start;
    }
  }

  @media (max-width: 980px) {
    .cta-grid {
      grid-template-columns: 1fr;
    }

    .cta-bot {
      width: 110px;
      justify-self: center;
    }

    .faq {
      justify-self: stretch;
      max-width: none;
    }
  }

  @media (max-width: 640px) {
    /* El bot del CTA era otra animación infinita de transform sobre una
       capa promovida: mismo criterio que la credencial del hero, queda
       quieto con su inclinación. */
    .cta-bot {
      animation: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cta-bot {
      animation: none;
    }
  }
</style>
