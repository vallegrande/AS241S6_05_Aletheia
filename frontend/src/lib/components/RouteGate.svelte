<script>
  /**
   * RouteGate — puerta de las rutas privadas (#/panel, #/configurar).
   *
   * Se pinta en lugar del panel cuando Firebase todavía no confirmó la
   * sesión o cuando no hay usuario. Nunca renderiza el armazón del panel
   * (rail, cabecera, módulos): para un visitante esa ruta simplemente no
   * existe.
   *
   * Sigue el sistema visual de la landing: papel cálido, tinta violeta.
   */
  import { auth, signInWithGoogle } from '../stores/auth'
  import GoogleMark from './GoogleMark.svelte'
  import { fade } from 'svelte/transition'

  let { route = 'panel' } = $props()

  const ready = $derived($auth.ready)
  const loading = $derived($auth.loading)

  const copy = $derived(
    route === 'panel'
      ? {
          eyebrow: 'Acceso privado',
          title: 'Tu panel es solo tuyo.',
          lead: 'Inicia sesión para ver tus evidencias, tus certificados y el estado de tu billetera.',
        }
      : {
          eyebrow: 'Asistente de identidad',
          title: 'Primero, tu identidad.',
          lead: 'Inicia sesión para completar tu perfil paso a paso y dejar lista tu credencial.',
        },
  )
</script>

<section class="gate" aria-live="polite">
  <div class="gate-card" in:fade={{ duration: 260 }}>
    <span class="gate-seal" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="11" width="18" height="10" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    </span>

    {#if !ready}
      <!-- Comprobando la sesión: nada de formulario, nada de panel. -->
      <p class="gate-eyebrow"><span class="gate-dot" aria-hidden="true"></span>Comprobando tu sesión</p>
      <p class="gate-lead">Un momento. Estamos revisando si ya tienes una sesión abierta.</p>
      <span class="gate-skeleton" aria-hidden="true"></span>
    {:else}
      <p class="gate-eyebrow"><span class="gate-dot" aria-hidden="true"></span>{copy.eyebrow}</p>
      <h1 class="gate-title">{copy.title}</h1>
      <p class="gate-lead">{copy.lead}</p>

      <button class="gate-btn" onclick={signInWithGoogle} disabled={loading}>
        {#if loading}
          <span class="gate-spinner" aria-hidden="true"></span>
          <span>Conectando con Google…</span>
        {:else}
          <span class="gate-chip" aria-hidden="true"><GoogleMark size={16} /></span>
          <span>Continuar con Google</span>
        {/if}
      </button>

      <p class="gate-foot">
        ¿Solo estás mirando? <a href="#inicio">Volver al inicio</a>.
        Este enlace privado no muestra nada sin una sesión.
      </p>
    {/if}
  </div>
</section>

<style>
  .gate {
    min-height: 100svh;
    display: grid;
    place-items: center;
    padding: 24px;
    background: var(--paper, #f6f3ec);
    color: var(--ink, #17131f);
    font-family: var(--font-body);
  }

  .gate-card {
    width: min(460px, 100%);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 30px 30px 26px;
    border: 1px solid rgba(23, 19, 31, 0.12);
    border-radius: 24px;
    background: #fffdf8;
    box-shadow: 0 24px 60px -26px rgba(23, 19, 31, 0.3);
  }

  .gate-seal {
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    margin-bottom: 18px;
    border: 1px solid rgba(124, 58, 237, 0.22);
    border-radius: 15px;
    background: #f4f0fd;
    color: #5b21b6;
  }

  .gate-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    margin: 0 0 12px;
    font-size: 0.68rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.22em;
    color: #5b21b6;
  }

  .gate-dot {
    width: 7px;
    height: 7px;
    border-radius: 2px;
    background: #7c3aed;
    box-shadow: 0 0 0 4px #f4f0fd;
  }

  .gate-title {
    margin: 0 0 10px;
    font-size: clamp(1.7rem, 4vw, 2.1rem);
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.08;
    color: #17131f;
  }

  .gate-lead {
    margin: 0 0 22px;
    max-width: 38ch;
    font-size: 0.95rem;
    line-height: 1.6;
    color: #4a4358;
  }

  .gate-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    width: 100%;
    min-height: 52px;
    padding: 0 18px;
    border: 1px solid #17131f;
    border-radius: 14px;
    background: #17131f;
    color: #f6f3ec;
    font-family: inherit;
    font-size: 0.94rem;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 10px 26px -14px rgba(23, 19, 31, 0.5);
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
  }

  .gate-btn:hover:not(:disabled) {
    background: #5b21b6;
    border-color: #5b21b6;
    transform: translateY(-1px);
  }

  .gate-btn:disabled {
    opacity: 0.7;
    cursor: wait;
  }

  .gate-btn:focus-visible {
    outline: 2px solid #7c3aed;
    outline-offset: 2px;
  }

  .gate-chip {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: #fff;
  }

  .gate-spinner {
    width: 15px;
    height: 15px;
    border: 2px solid rgba(246, 243, 236, 0.25);
    border-top-color: #f6f3ec;
    border-radius: 50%;
    animation: gate-spin 0.8s linear infinite;
  }

  @keyframes gate-spin {
    to {
      transform: rotate(360deg);
    }
  }

  .gate-skeleton {
    width: 100%;
    height: 52px;
    border-radius: 14px;
    background: linear-gradient(90deg, #eee9dd, #f6f3ec, #eee9dd);
    background-size: 200% 100%;
    animation: gate-sheen 1.4s linear infinite;
  }

  @keyframes gate-sheen {
    to {
      background-position: -200% 0;
    }
  }

  .gate-foot {
    margin: 18px 0 0;
    padding-top: 16px;
    width: 100%;
    border-top: 1px solid rgba(23, 19, 31, 0.12);
    font-size: 0.8rem;
    line-height: 1.55;
    color: #857d96;
  }

  .gate-foot a {
    color: #7c3aed;
    font-weight: 600;
    text-decoration: none;
  }

  .gate-foot a:hover {
    text-decoration: underline;
  }

  @media (max-width: 480px) {
    .gate-card {
      padding: 24px 22px 22px;
      border-radius: 20px;
    }
  }
</style>
