<script>
  /**
   * LoginModal — acceso con Google.
   *
   * Sigue el sistema visual de la landing "Taller de la Verdad":
   * papel cálido, tinta violeta y acento ámbar. El modal es una ficha
   * de papel elevada sobre un velo oscuro; cabecera de marca, cuerpo
   * editorial, botón de tinta y pie de privacidad.
   * Cierra con Escape, click fuera o el botón X.
   */
  import { signInWithGoogle } from '../stores/auth'
  import GoogleMark from './GoogleMark.svelte'
  import { fade, fly } from 'svelte/transition'

  let { onClose } = $props()

  let loading = $state(false)
  let error = $state('')

  async function handleLogin() {
    loading = true
    error = ''

    try {
      await signInWithGoogle()
      // Login con popup resuelto o redirección en curso: en ambos casos
      // el modal ya cumplió su función.
      onClose?.()
    } catch (err) {
      error = err.message || 'No se pudo iniciar sesión'
      loading = false
    }
  }

  function handleKeydown(e) {
    if (e.key === 'Escape') onClose?.()
  }

  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) onClose?.()
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- svelte-ignore a11y_no_static_element_interactions a11y_no_noninteractive_element_interactions -->
<div
  class="modal-backdrop"
  onclick={handleBackdropClick}
  onkeydown={(e) => e.key === 'Escape' && onClose?.()}
  transition:fade={{ duration: 180 }}
>
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    aria-label="Iniciar sesión"
    transition:fly={{ y: 16, duration: 260 }}
  >
    <!-- cabecera: marca + cerrar -->
    <header class="m-head">
      <div class="m-brand">
        <span class="m-logo">
          <img src="/aletheia-logo.png" alt="" width="22" height="26" />
        </span>
        <div class="m-brand-txt">
          <span class="m-name">Aletheia</span>
          <span class="m-sub">Identidad verificable</span>
        </div>
      </div>

      <button class="close-btn" onclick={onClose} aria-label="Cerrar">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    </header>

    <!-- cuerpo -->
    <div class="m-body">
      <p class="m-eyebrow">
        <span class="m-dot" aria-hidden="true"></span>Acceso
      </p>

      <h2 class="m-title">Bienvenido a <span class="m-accent">Aletheia</span></h2>
      <p class="m-lead">
        Inicia sesión para acceder a tu panel de identidad verificable.
      </p>

      {#if error}
        <div class="error-box" role="alert" transition:fly={{ y: -6, duration: 180 }}>
          <svg class="error-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>
          </svg>
          <span>{error}</span>
        </div>
      {/if}

      <button
        class="google-btn"
        class:loading
        onclick={handleLogin}
        disabled={loading}
      >
        {#if loading}
          <span class="spinner" aria-hidden="true"></span>
          <span>Conectando con Google…</span>
        {:else}
          <span class="g-chip" aria-hidden="true"><GoogleMark size={16} /></span>
          <span class="g-label">Continuar con Google</span>
          <svg class="g-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6"/>
          </svg>
        {/if}
      </button>
    </div>

    <!-- pie: privacidad -->
    <footer class="m-foot">
      <svg class="lock-ic" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
      <p>
        Tu cuenta de Google solo identifica tu sesión. Nunca almacenamos tu
        contraseña; podrás conectar GitHub desde tu perfil.
      </p>
    </footer>
  </div>
</div>

<style>
  /* Un solo idioma tipográfico y un solo sistema de color: el de la landing. */
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(23, 19, 31, 0.42);
    backdrop-filter: blur(8px) saturate(1.05);
    -webkit-backdrop-filter: blur(8px) saturate(1.05);
  }

  .modal {
    --paper: #f6f3ec;
    --paper-2: #eee9dd;
    --card: #fffdf8;
    --ink: #17131f;
    --ink-2: #4a4358;
    --ink-3: #857d96;
    --line: rgba(23, 19, 31, 0.12);
    --line-strong: rgba(23, 19, 31, 0.2);
    --vio-700: #5b21b6;
    --vio-600: #7c3aed;
    --vio-500: #8b5cf6;
    --vio-200: #ddd1fa;
    --vio-50: #f4f0fd;
    --amber: #f59e0b;
    --amber-soft: #fdeecd;

    position: relative;
    width: 100%;
    max-width: 420px;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 22px;
    background: var(--card);
    color: var(--ink);
    font-family: var(--font-body);
    box-shadow:
      0 30px 70px -24px rgba(23, 19, 31, 0.45),
      0 2px 6px rgba(23, 19, 31, 0.08);
    overflow: hidden;
  }

  /* velo violeta muy leve en la parte alta, como el papel de la landing */
  .modal::before {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(120% 80% at 50% -20%, rgba(124, 58, 237, 0.07), transparent 60%);
  }

  /* ---- cabecera ---- */
  .m-head {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 14px 15px 18px;
    border-bottom: 1px solid var(--line);
  }

  .m-brand {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
  }

  /* la marca vive en una tesela, como un sello sobre papel */
  .m-logo {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    flex: none;
    border: 1px solid var(--line);
    border-radius: 13px;
    background: var(--paper);
  }

  .m-logo img {
    display: block;
  }

  .m-brand-txt {
    min-width: 0;
  }

  .m-name {
    display: block;
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: -0.015em;
    line-height: 1.1;
    color: var(--ink);
  }

  .m-sub {
    display: block;
    margin-top: 3px;
    font-size: 0.72rem;
    font-weight: 500;
    color: var(--ink-3);
  }

  .close-btn {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    flex: none;
    border: 1px solid transparent;
    border-radius: 9px;
    background: transparent;
    color: var(--ink-3);
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
  }

  .close-btn:hover {
    color: var(--ink);
    background: var(--paper-2);
    border-color: var(--line);
  }

  .close-btn:active {
    transform: scale(0.92);
  }

  .close-btn:focus-visible {
    outline: 2px solid var(--vio-600);
    outline-offset: 2px;
  }

  /* ---- cuerpo ---- */
  .m-body {
    position: relative;
    padding: 22px 24px 24px;
  }

  /* mismo kicker que la landing: cuadrito violeta + regla corta */
  .m-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    margin: 0 0 12px;
    font-size: 0.68rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.22em;
    color: var(--vio-700);
  }

  .m-dot {
    width: 7px;
    height: 7px;
    border-radius: 2px;
    background: var(--vio-600);
    box-shadow: 0 0 0 4px var(--vio-50);
  }

  .m-eyebrow::after {
    content: '';
    width: 26px;
    height: 1px;
    background: var(--line-strong);
  }

  .m-title {
    margin: 0 0 8px;
    font-size: 1.5rem;
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.14;
    color: var(--ink);
  }

  .m-accent {
    color: var(--vio-600);
  }

  .m-lead {
    margin: 0 0 22px;
    max-width: 38ch;
    font-size: 0.9rem;
    line-height: 1.6;
    color: var(--ink-2);
  }

  /* ---- error ---- */
  .error-box {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    padding: 10px 12px;
    margin-bottom: 14px;
    border: 1px solid rgba(190, 18, 60, 0.18);
    border-radius: 11px;
    background: rgba(190, 18, 60, 0.05);
    color: #9f1239;
    font-size: 0.83rem;
    line-height: 1.45;
  }

  .error-icon {
    flex: none;
    margin-top: 1px;
  }

  /* ---- botón Google: tinta sobre papel, como el primario de la landing ---- */
  .google-btn {
    display: grid;
    grid-template-columns: 30px 1fr 20px;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 52px;
    padding: 0 15px 0 13px;
    border: 1px solid var(--ink);
    border-radius: 14px;
    background: var(--ink);
    color: var(--paper);
    font-family: inherit;
    font-size: 0.94rem;
    font-weight: 600;
    letter-spacing: 0.005em;
    cursor: pointer;
    box-shadow: 0 10px 26px -14px rgba(23, 19, 31, 0.5);
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
  }

  .google-btn:hover:not(:disabled) {
    background: var(--vio-700);
    border-color: var(--vio-700);
    color: #fff;
    transform: translateY(-1px);
    box-shadow: 0 14px 32px -14px rgba(91, 33, 182, 0.5);
  }

  .google-btn:active:not(:disabled) {
    transform: translateY(0) scale(0.995);
  }

  .google-btn:disabled {
    opacity: 0.7;
    cursor: wait;
  }

  .google-btn:focus-visible {
    outline: 2px solid var(--vio-600);
    outline-offset: 2px;
  }

  .g-chip {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 9px;
    background: #fff;
    transition: transform 0.18s ease;
  }

  .google-btn:hover:not(:disabled) .g-chip {
    transform: scale(1.05);
  }

  .g-label {
    text-align: center;
  }

  .g-arrow {
    color: rgba(246, 243, 236, 0.65);
    transition: transform 0.18s ease, color 0.18s ease;
  }

  .google-btn:hover:not(:disabled) .g-arrow {
    transform: translateX(2px);
    color: #fff;
  }

  /* estado de carga: contenido centrado */
  .google-btn.loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    color: rgba(246, 243, 236, 0.8);
    cursor: wait;
  }

  .spinner {
    width: 15px;
    height: 15px;
    flex: none;
    border: 2px solid rgba(246, 243, 236, 0.25);
    border-top-color: var(--paper);
    border-radius: 50%;
    animation: m-spin 0.8s linear infinite;
  }

  @keyframes m-spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* ---- pie: privacidad ---- */
  .m-foot {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 9px;
    padding: 13px 22px 15px;
    border-top: 1px solid var(--line);
    background: var(--paper);
  }

  .lock-ic {
    flex: none;
    margin-top: 2px;
    color: var(--vio-600);
    opacity: 0.75;
  }

  .m-foot p {
    margin: 0;
    font-size: 0.74rem;
    line-height: 1.55;
    color: var(--ink-3);
  }

  /* ---- responsive ---- */
  @media (max-width: 480px) {
    .modal {
      border-radius: 18px;
    }

    .m-body {
      padding: 20px 20px 22px;
    }

    .m-title {
      font-size: 1.32rem;
    }
  }
</style>
