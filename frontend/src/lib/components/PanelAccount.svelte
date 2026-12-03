<script>
  /**
   * PanelAccount — acceso de cuenta para el header del panel.
   *
   * Sin sesión → botón "Entrar" con Google (abre el LoginModal).
   * Con sesión → avatar del usuario con menú: datos de la cuenta,
   * wallet conectada si la hay y cierre de sesión (que también
   * desconecta la wallet, manteniendo el orden Google → wallet).
   */
  import { auth, signOutGoogle } from '../stores/auth'
  import { wallet, disconnectWallet } from '../stores/wallet'
  import { requestOpenProfileModal } from '../stores/panelBus'
  import GoogleMark from './GoogleMark.svelte'
  import LoginModal from './LoginModal.svelte'
  import ConfirmDialog from './dapp/ConfirmDialog.svelte'
  import Icon from './Icon.svelte'
  import { fly } from 'svelte/transition'

  const user = $derived($auth.user)
  const authLoading = $derived($auth.loading)
  const initial = $derived((user?.displayName ?? user?.email ?? 'A').trim().charAt(0).toUpperCase())
  const connected = $derived(Boolean(user) && $wallet.connected)

  let menuOpen = $state(false)
  let showLogin = $state(false)
  let confirmSignOut = $state(false)
  let rootEl = $state(null)

  function toggleMenu() {
    menuOpen = !menuOpen
  }

  function handleProfile() {
    menuOpen = false
    requestOpenProfileModal()
  }

  /** SID: cerrar sesión exige confirmación explícita (revoca permisos de la wallet). */
  function askSignOut() {
    menuOpen = false
    confirmSignOut = true
  }

  async function handleSignOut() {
    confirmSignOut = false
    await disconnectWallet().catch(() => {})
    await signOutGoogle().catch(() => {})
  }

  function onWindowKey(e) {
    if (e.key === 'Escape') menuOpen = false
  }

  // click fuera del root cierra el menú
  $effect(() => {
    if (!menuOpen) return
    const close = (e) => {
      if (rootEl && !rootEl.contains(e.target)) menuOpen = false
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  })
</script>

<svelte:window onkeydown={onWindowKey} />

<div class="acct" bind:this={rootEl}>
  {#if authLoading}
    <span class="acct-loading" aria-live="polite" title="Abriendo Google…">
      <span class="spin" aria-hidden="true"></span>
    </span>
  {:else if user}
    <button
      type="button"
      class="acct-btn"
      onclick={toggleMenu}
      aria-expanded={menuOpen}
      aria-haspopup="menu"
      aria-label="Cuenta"
      title={user.displayName ?? user.email}
    >
      {#if user.photoURL}
        <img class="acct-avatar" src={user.photoURL} alt="" referrerpolicy="no-referrer" />
      {:else}
        <span class="acct-avatar acct-fallback" aria-hidden="true">{initial}</span>
      {/if}
      {#if connected}
        <span class="acct-live" aria-hidden="true" title="Wallet conectada"></span>
      {/if}
    </button>

    {#if menuOpen}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div class="acct-menu" role="menu" transition:fly={{ y: -6, duration: 160 }}>
        <div class="acct-user">
          {#if user.photoURL}
            <img class="acct-avatar acct-avatar-lg" src={user.photoURL} alt="" referrerpolicy="no-referrer" />
          {:else}
            <span class="acct-avatar acct-avatar-lg acct-fallback" aria-hidden="true">{initial}</span>
          {/if}
          <div class="acct-user-data">
            <p class="acct-user-name">{user.displayName ?? 'Sin nombre'}</p>
            <p class="acct-user-mail">{user.email}</p>
          </div>
        </div>
        <button type="button" class="acct-item" role="menuitem" onclick={handleProfile}>
          <span class="acct-item-ic" aria-hidden="true"><Icon name="user" size={14} /></span>
          Perfil
        </button>
        <button type="button" class="acct-item danger" role="menuitem" onclick={askSignOut}>
          <span class="acct-item-ic" aria-hidden="true"><Icon name="arrow" size={14} /></span>
          Cerrar sesión
        </button>
      </div>
    {/if}
  {:else}
    <button type="button" class="acct-login" onclick={() => (showLogin = true)}>
      <GoogleMark size={15} />
      <span>Entrar</span>
    </button>
  {/if}
</div>

{#if confirmSignOut}
  <ConfirmDialog
    title="¿Cerrar tu sesión?"
    body="Salir desconecta también tu billetera y <strong>revoca los permisos de esta aplicación</strong>. La próxima vez que conectes tu billetera, te pedirá autorizar el acceso de nuevo."
    confirmText="Sí, cerrar sesión"
    cancelText="Quedarme"
    danger={true}
    onconfirm={handleSignOut}
    oncancel={() => (confirmSignOut = false)}
  />
{/if}

{#if showLogin}
  <LoginModal onClose={() => (showLogin = false)} />
{/if}

<style>
  .acct {
    position: relative;
    display: inline-flex;
    flex: none;
  }

  /* avatar: la foto del usuario de Google (o su inicial) */
  .acct-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 1px solid rgba(23, 19, 31, 0.22);
    border-radius: 999px;
    background: none;
    cursor: pointer;
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease,
      transform 0.15s ease;
  }

  .acct-btn:hover {
    border-color: rgba(91, 33, 182, 0.5);
    box-shadow: 0 6px 16px -8px rgba(91, 33, 182, 0.45);
  }

  .acct-btn:active {
    transform: scale(0.94);
  }

  .acct-btn:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 2px;
  }

  .acct-avatar {
    width: 34px;
    height: 34px;
    border-radius: 999px;
    object-fit: cover;
    display: block;
  }

  .acct-avatar-lg {
    width: 40px;
    height: 40px;
  }

  .acct-fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--vio-100, #ece5fb);
    color: var(--vio-700, #5b21b6);
    font-weight: 600;
    font-size: 0.85rem;
  }

  /* punto vivo: wallet conectada, esquina del avatar */
  .acct-live {
    position: absolute;
    right: -1px;
    bottom: -1px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--ok, #0f9d6c);
    border: 2px solid var(--card, #fffdf8);
    box-shadow: 0 0 6px rgba(15, 157, 108, 0.45);
  }

  /* botón "Entrar" (sin sesión) */
  .acct-login {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 14px;
    border: 1.5px solid rgba(23, 19, 31, 0.22);
    border-radius: 999px;
    background: transparent;
    color: var(--ink, #17131f);
    font-family: var(--font-body, 'Geist Sans', system-ui, sans-serif);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease,
      background 0.2s ease,
      color 0.2s ease;
  }

  .acct-login:hover {
    border-color: rgba(91, 33, 182, 0.5);
    background: var(--vio-50, #f4f0fd);
    color: var(--vio-700, #5b21b6);
    box-shadow: 0 6px 16px -8px rgba(91, 33, 182, 0.4);
  }

  .acct-login:active {
    transform: scale(0.97);
  }

  .acct-login:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 2px;
  }

  .acct-loading {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
  }

  .spin {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid rgba(23, 19, 31, 0.14);
    border-top-color: var(--vio-600, #7c3aed);
    animation: acct-spin 0.9s linear infinite;
  }

  @keyframes acct-spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* menú de cuenta: tarjeta de papel sobre el header */
  .acct-menu {
    position: absolute;
    top: calc(100% + 10px);
    right: 0;
    width: 232px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px;
    border: 1px solid rgba(23, 19, 31, 0.16);
    border-radius: 12px;
    background: var(--card, #fffdf8);
    box-shadow:
      0 18px 48px -18px rgba(23, 19, 31, 0.3),
      0 2px 6px rgba(23, 19, 31, 0.08);
  }

  .acct-user {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .acct-user-data {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .acct-user-name {
    margin: 0;
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--ink, #17131f);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .acct-user-mail {
    margin: 0;
    font-size: 0.72rem;
    color: var(--ink-3, #857d96);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .acct-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 34px;
    padding: 0 10px;
    border: 1px solid rgba(23, 19, 31, 0.12);
    border-radius: 8px;
    background: none;
    color: var(--ink-2, #4a4358);
    font-family: var(--font-body, 'Geist Sans', system-ui, sans-serif);
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
    transition:
      border-color 0.2s ease,
      color 0.2s ease,
      background 0.2s ease;
  }

  .acct-item-ic {
    display: grid;
    place-items: center;
    color: var(--ink-3, #857d96);
    flex: none;
  }

  .acct-item:hover {
    border-color: rgba(91, 33, 182, 0.45);
    color: var(--vio-700, #5b21b6);
    background: var(--vio-50, #f4f0fd);
  }

  .acct-item:hover .acct-item-ic {
    color: var(--vio-700, #5b21b6);
  }

  .acct-item.danger:hover {
    border-color: rgba(190, 18, 60, 0.45);
    color: #be123c;
    background: rgba(190, 18, 60, 0.05);
  }

  .acct-item.danger:hover .acct-item-ic {
    color: #be123c;
  }

  .acct-item:focus-visible {
    outline: 2px solid var(--vio-600, #7c3aed);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .spin {
      animation-duration: 0.01ms;
    }
  }
</style>
