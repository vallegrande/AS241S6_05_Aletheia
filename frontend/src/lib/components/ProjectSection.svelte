<script>
  import Icon from './Icon.svelte'
  // Todas las fases están en el DOM. No dependen de hover, scroll ni canvas.
  const steps = [
    { no: '01', tag: 'REUNIR', title: 'Empieza por algo que hiciste.', desc: 'Añade un proyecto, una certificación o un logro. Incluye su enlace o archivo y explica qué aportaste.', note: 'Una evidencia concreta vale más que una lista de adjetivos.', bot: '/bots/bot-open.png', width: 489 },
    { no: '02', tag: 'REVISAR', title: 'Pon el contexto a tu nombre.', desc: 'Revisa los datos y completa tu perfil. Tú decides cómo presentar tu trabajo y qué contar de cada proyecto.', note: 'La revisión humana es parte del proceso.', bot: '/bots/bot-think.png', width: 298 },
    { no: '03', tag: 'CERTIFICAR', title: 'Del archivo a una huella.', desc: 'Genera una huella digital de tu evidencia. Si ya tienes una billetera, puedes sellarla para que quede registrada de forma pública.', note: 'La huella se registra. Tus archivos permanecen privados.', bot: '/bots/bot-thumb.png', width: 333 },
    { no: '04', tag: 'COMPARTIR', title: 'Deja que puedan comprobarlo.', desc: 'Comparte la huella para consultar su registro en la página de verificación pública, sin crear una cuenta.', note: 'Cualquiera puede comprobar que no cambió.', bot: '/bots/bot-fly.png', width: 489 },
  ]
</script>
<section class="journey" aria-labelledby="project-title">
  <div class="lp-container journey-layout">
    <header class="journey-intro">
      <p class="lp-kicker">02 · Cómo funciona</p>
      <h2 id="project-title" data-split>De lo que haces. <br />A lo que puedes <em>mostrar.</em></h2>
      <p data-reveal>Cuatro pasos. Una evidencia que deja de perderse entre enlaces.</p>
      <a href="#verificar" class="journey-link">Explorar la verificación <Icon name="arrow" size={16} /></a>
      <span class="journey-note">REUNIR / REVISAR / CERTIFICAR / COMPARTIR</span>
    </header>
    <ol class="journey-steps">
      {#each steps as step}
        <li class="journey-step">
          <div class="step-copy">
            <span class="step-tag"><b>{step.no}</b> {step.tag}</span>
            <h3>{step.title}</h3>
            <p>{step.desc}</p>
            <p class="step-note">{step.note}</p>
          </div>
          <figure class="step-figure" data-depth="front" data-float>
            <span class="step-orbit" aria-hidden="true"></span>
            <img src={step.bot} alt="" width={step.width} height="560" loading="lazy" decoding="async" />
          </figure>
        </li>
      {/each}
    </ol>
  </div>
</section>
<style>
  .journey { padding-block: clamp(80px, 10vw, 140px); background: var(--paper); }
  .journey-layout { display: grid; grid-template-columns: .85fr 1.25fr; gap: clamp(40px, 7vw, 100px); align-items: start; }
  .journey-intro { position: sticky; top: 120px; }
  h2 { margin-top: 24px; font-size: clamp(2.5rem, 4.5vw, 4.6rem); line-height: 1.03; letter-spacing: -.055em; }
  h2 em { font-style: normal; color: var(--vio-700); }
  .journey-intro > p:not(.lp-kicker) { margin-top: 28px; font-size: 1.1rem; color: var(--ink-2); max-width: 32ch; }
  .journey-link { display: inline-flex; gap: 12px; align-items: center; margin-top: 30px; min-height: 44px; font-weight: 600; }
  .journey-note { display: block; margin-top: 60px; font: .62rem var(--font-mono); letter-spacing: .1em; color: var(--ink-3); }
  .journey-steps { list-style: none; padding: 0; margin: 0; }
  .journey-step { display: grid; grid-template-columns: 1fr 135px; align-items: center; gap: 18px; padding: 36px 0 50px; min-height: 350px; border-top: 1px solid var(--line-strong); }
  .step-tag { display: flex; gap: 18px; align-items: center; font: .65rem var(--font-mono); letter-spacing: .14em; color: var(--vio-700); }
  .step-tag b { font-size: 1.8rem; font-weight: 400; letter-spacing: -.08em; }
  h3 { margin: 22px 0 16px; font-size: clamp(1.5rem, 2.4vw, 2rem); line-height: 1.12; }
  .step-copy > p { color: var(--ink-2); font-size: .95rem; line-height: 1.75; }
  .step-copy > .step-note { margin-top: 20px; color: var(--vio-700); font-size: .76rem; border-left: 2px solid var(--vio-300); padding-left: 12px; }
  .step-figure { position: relative; margin: 0; aspect-ratio: 3 / 5; display: grid; align-items: center; }
  .step-figure img { position: relative; width: 100%; height: auto; max-height: 240px; object-fit: contain; }
  .step-orbit { position: absolute; inset: 25% -8%; border: 1px solid var(--vio-200); border-radius: 50%; transform: rotate(-30deg); background: var(--vio-50); }
  @media (max-width: 1000px) { .journey-layout { grid-template-columns: 1fr; } .journey-intro { position: static; } .journey-note { margin-top: 22px; } }
  @media (max-width: 540px) { .journey-step { grid-template-columns: 1fr 82px; gap: 12px; min-height: 370px; } .step-copy > p { font-size: .9rem; } }
  @media (prefers-reduced-motion: reduce), (max-height: 620px) { .journey-intro { position: static; } }
</style>
