<script>
  /**
   * ConfirmDialog — confirmación accesible para acciones destructivas.
   *
   * Usado por el cierre de sesión (requisito SID): cerrar sesión revoca los
   * permisos de la wallet, así que volver a entrar pedirá aprobación de
   * nuevo. Se explicita en la UI para que el usuario sepa qué pasa.
   *
   * Props:
   *  - title      título corto
   *  - body       texto explicativo (puede incluir <strong> si se pasa html)
   *  - confirmText / cancelText etiquetas de los botones
   *  - danger     true → botón de confirmación rojo
   *  - onconfirm / oncancel callbacks (el padre cierra el diálogo)
   */
  import Icon from '../Icon.svelte'
  import { fade, fly } from 'svelte/transition'

  let { title = '¿Confirmar?', body = '', confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false, onconfirm, oncancel } = $props()

  let dialogEl = $state(null)

  // Focus inicial y Escape para cancelar
  $effect(() => {
    dialogEl?.querySelector('.cd-cancel')?.focus()
  })

  function onKey(e) {
    if (e.key === 'Escape') oncancel?.()
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="cd-backdrop" transition:fade={{ duration: 140 }} onclick={(e) => e.target === e.currentTarget && oncancel?.()}>
  <div
    class="cd-card"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="cd-title"
    aria-describedby="cd-body"
    bind:this={dialogEl}
    transition:fly={{ y: 12, duration: 180 }}
  >
    <div class="cd-icon" class:danger aria-hidden="true">
      <Icon name={danger ? 'logout' : 'help'} size={18} />
    </div>
    <h3 class="cd-title" id="cd-title">{title}</h3>
    <p class="cd-body" id="cd-body">{@html body}</p>
    <div class="cd-actions">
      <button type="button" class="cd-btn cd-cancel" onclick={() => oncancel?.()}>{cancelText}</button>
      <button type="button" class="cd-btn cd-confirm" class:danger onclick={() => onconfirm?.()}>{confirmText}</button>
    </div>
  </div>
</div>

<style>
  .cd-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1200;
    display: grid;
    place-items: center;
    padding: 20px;
    background: rgba(23, 19, 31, 0.45);
    backdrop-filter: blur(4px);
  }

  .cd-card {
    width: min(420px, 100%);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding: 24px;
    border: 1px solid rgba(23, 19, 31, 0.16);
    border-radius: 14px;
    background: var(--card, #fffdf8);
    box-shadow:
      0 24px 64px -24px rgba(23, 19, 31, 0.45),
      0 2px 8px rgba(23, 19, 31, 0.1);
  }

  .cd-icon {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 1px solid rgba(91, 33, 182, 0.35);
    border-radius: 10px;
    color: var(--vio-700, #5b21b6);
    background: var(--vio-50, #f4f0fd);
  }

  .cd-icon.danger {
    border-color: rgba(190, 18, 60, 0.35);
    color: #be123c;
    background: rgba(190, 18, 60, 0.06);
  }

  .cd-title {
    margin: 0;
    font-family: var(--font-display, 'Geist Sans', system-ui, sans-serif);
    font-size: 1.05rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--ink, #17131f);
  }

  .cd-body {
    margin: 0;
    font-size: 0.86rem;
    line-height: 1.55;
    color: var(--ink-2, #4a4358);
  }

  .cd-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    width: 100%;
    margin-top: 8px;
  }

  .cd-btn {
    min-height: 38px;
    padding: 0 16px;
    border-radius: 9px;
    font-family: var(--font-body, 'Geist Sans', system-ui, sans-serif);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      transform 0.1s ease;
  }

  .cd-btn:active {
    transform: scale(0.97);
  }

  .cd-cancel {
    border: 1px solid rgba(23, 19, 31, 0.2);
    background: none;
    color: var(--ink-2, #4a4358);
  }

  .cd-cancel:hover {
    border-color: rgba(91, 33, 182, 0.45);
    color: var(--vio-700, #5b21b6);
    background: var(--vio-50, #f4f0fd);
  }

  .cd-confirm {
    border: 1px solid transparent;
    background: var(--vio-600, #7c3aed);
    color: #fff;
  }

  .cd-confirm:hover {
    background: var(--vio-700, #5b21b6);
  }

  .cd-confirm.danger {
    background: #be123c;
  }

  .cd-confirm.danger:hover {
    background: #9f1239;
  }

  .cd-btn:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 2px;
  }
</style>
