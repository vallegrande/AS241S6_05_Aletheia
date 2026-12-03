<script>
  /**
   * AuthGate — puerta entre la landing pública y la zona Web3.
   *
   * Sin sesión de Google: solo Hero (landing pura) — nada de wallet.
   * Con sesión de Google: se revela la zona de Pali Wallet + transacciones.
   *
   * El orden es SIEMPRE: Google → Wallet. Nunca wallet sin Google.
   */
  import { auth, signInWithGoogle } from '../stores/auth'
  import GoogleMark from './GoogleMark.svelte'
  import { fade, fly } from 'svelte/transition'

  /** Snippet con el contenido protegido (zona Web3) que pasa el padre. */
  let { children } = $props()

  const user = $derived($auth.user)
  const ready = $derived($auth.ready)
</script>

<section id="auth" class="auth-gate">
{#if !ready}
  <!-- ============ RESTAURANDO SESIÓN (Firebase aún resuelve) ============
       NO es "sin sesión": mostrar la tarjeta de Google aquí provoca el
       flash de login en cada recarga. No se pinta NADA: el skeleton de
       carga es el del módulo que ya está debajo; aquí solo se espera. -->
{:else if user}
  <!-- ============ SESIÓN INICIADA: zona Web3 ============ -->
  <div in:fly={{ y: 18, duration: 500 }}>
    {@render children?.()}
  </div>
{:else}
  <!-- ============ VISITANTE: panel de login ============ -->
  <div class="gate-locked" in:fade={{ duration: 300 }}>
    <div class="lock-card">
      <span class="lock-icon" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="10" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </span>

      <h3>Acceso para miembros</h3>
      <p class="muted">
        Inicia sesión con Google para gestionar tu perfil profesional,
        tus evidencias y sus certificados verificables.
      </p>

      <button
        class="google-btn"
        onclick={signInWithGoogle}
        disabled={$auth.loading}
        aria-label="Iniciar sesión con Google"
        title="Iniciar sesión con Google"
      >
        <span class="g-chip" aria-hidden="true"><GoogleMark size={18} /></span>
        <span>Continuar con Google</span>
      </button>
      {#if $auth.loading}
        <p class="gate-loading small muted" aria-live="polite">Abriendo Google…</p>
      {/if}

      <p class="gate-foot small muted">
        Tu cuenta de Google solo se usa para identificar tu sesión.
      </p>
    </div>
  </div>
{/if}
</section>

<style>
  /* La puerta es solo lógica: cero espaciado propio. El ritmo lo pone
     el contenedor (modal del panel o sección) — no ella misma. */

  /* ---- tarjeta de login ---- */
  .gate-locked {
    display: grid;
    place-items: center;
    padding-block: var(--s-5);
  }

  .lock-card {
    width: min(440px, 100%);
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    padding: var(--s-5);
    border: 1px solid rgba(23, 19, 31, 0.12);
    border-radius: 22px;
    background: #fffdf8;
    box-shadow: 0 24px 60px -26px rgba(23, 19, 31, 0.3);
    text-align: center;
    align-items: center;
    color: #17131f;
  }

  .lock-icon {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 14px;
    border: 1px solid rgba(124, 58, 237, 0.22);
    background: #f4f0fd;
    color: #5b21b6;
  }

  .lock-card h3 {
    font-size: 1.3rem;
    color: #17131f;
  }

  .lock-card p {
    max-width: 38ch;
    color: #4a4358;
  }

  /* ---- botón Google: el botón de tinta de la landing ---- */
  .google-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-height: 52px;
    padding: 0 18px;
    border: 1px solid #17131f;
    border-radius: 14px;
    background: #17131f;
    color: #f6f3ec;
    cursor: pointer;
    box-shadow: 0 10px 26px -14px rgba(23, 19, 31, 0.5);
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
  }

  .google-btn:hover:not(:disabled) {
    background: #5b21b6;
    border-color: #5b21b6;
    transform: translateY(-1px);
  }

  .g-chip {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: #fff;
  }

  .gate-loading {
    margin: 0;
    min-height: 1.2em;
  }

  .google-btn:disabled {
    opacity: 0.6;
    cursor: wait;
  }

  .google-btn:focus-visible {
    outline: 2px solid #7c3aed;
    outline-offset: 2px;
  }

  .gate-foot {
    border-top: 1px solid rgba(23, 19, 31, 0.12);
    padding-top: var(--s-3);
    width: 100%;
  }
</style>
