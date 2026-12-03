<script>
  /**
   * ToastStack — notificaciones flotantes de la app (esquina inferior derecha).
   *
   * Tonos:
   *   warning → cancelaciones del usuario (cerró el popup de Google)
   *   error   → fallos reales (red, dominio, configuración)
   *   success → confirmaciones
   *
   * Auto-cierra según ttl; el usuario puede cerrarlas con la X.
   */
  import { toasts, dismissToast } from '../stores/toast'
  import { fly } from 'svelte/transition'

  const ICONS = {
    warning:
      'M12 9v4m0 4h.01M10.29 3.86l-8.02 13.9A2 2 0 0 0 3.95 21h16.1a2 2 0 0 0 1.73-3.24l-8.02-13.9a2 2 0 0 0-3.47 0Z',
    error:
      'M12 9v4m0 4h.01M10.29 3.86l-8.02 13.9A2 2 0 0 0 3.95 21h16.1a2 2 0 0 0 1.73-3.24l-8.02-13.9a2 2 0 0 0-3.47 0Z',
    success: 'M20 6L9 17l-5-5',
    info: 'M12 16v-4m0-4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  }
</script>

<div class="toast-stack" aria-live="polite">
  {#each $toasts as t (t.id)}
    <div class="toast {t.tone}" role="status" transition:fly={{ y: 16, duration: 260 }}>
      <span class="t-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d={ICONS[t.tone] ?? ICONS.info} />
        </svg>
      </span>
      <div class="t-body">
        <strong class="t-title">{t.title}</strong>
        {#if t.detail}
          <span class="t-detail">{t.detail}</span>
        {/if}
      </div>
      <button class="t-close" onclick={() => dismissToast(t.id)} aria-label="Cerrar aviso">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  {/each}
</div>

<style>
  .toast-stack {
    position: fixed;
    right: 22px;
    bottom: 22px;
    z-index: 90;
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: min(360px, calc(100vw - 44px));
    pointer-events: none; /* el stack no bloquea; los toasts sí */
  }

  .toast {
    pointer-events: auto;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 13px 14px;
    border-radius: 14px;
    border: 1px solid rgba(23, 19, 31, 0.16);
    background: var(--card, #fffdf8);
    box-shadow: 0 18px 48px -18px rgba(23, 19, 31, 0.3), 0 2px 6px rgba(23, 19, 31, 0.08);
  }

  /* ---- tonos ---- */
  .toast.warning {
    border-color: rgba(180, 83, 9, 0.35);
    background: var(--amber-soft, #fdeecd);
  }

  .toast.warning .t-icon {
    color: var(--amber-deep, #b45309);
    background: rgba(180, 83, 9, 0.1);
  }

  .toast.error {
    border-color: rgba(190, 18, 60, 0.35);
    background: rgba(190, 18, 60, 0.06);
  }

  .toast.error .t-icon {
    color: #be123c;
    background: rgba(190, 18, 60, 0.1);
  }

  .toast.success {
    border-color: rgba(15, 157, 108, 0.35);
    background: rgba(15, 157, 108, 0.07);
  }

  .toast.success .t-icon {
    color: var(--ok, #0f9d6c);
    background: rgba(15, 157, 108, 0.1);
  }

  .toast.info .t-icon {
    color: var(--vio-700, #5b21b6);
    background: var(--vio-100, #ece5fb);
  }

  /* ---- icono ---- */
  .t-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 10px;
  }

  /* ---- texto ---- */
  .t-body {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .t-title {
    font-family: var(--font-display);
    font-size: 0.88rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--ink, #17131f);
  }

  .t-detail {
    font-family: var(--font-body);
    font-size: 0.8rem;
    line-height: 1.45;
    color: var(--ink-2, #4a4358);
  }

  /* ---- cerrar ---- */
  .t-close {
    flex: none;
    margin-left: auto;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--ink-3, #857d96);
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
  }

  .t-close:hover {
    background: rgba(23, 19, 31, 0.06);
    color: var(--ink, #17131f);
  }

  .t-close:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 1px;
  }
</style>
