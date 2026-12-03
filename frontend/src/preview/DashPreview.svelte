<script>
  /**
   * DashPreview.svelte — contenedor del preview del dashboard (solo dev).
   * Monta DashboardSection con el client mockeado, sobre el fondo real del panel.
   */
  import '@fontsource/geist-sans/400.css'
  import '@fontsource/geist-sans/500.css'
  import '@fontsource/geist-sans/600.css'
  import '@fontsource/geist-sans/700.css'
  import '@fontsource/geist-mono/400.css'
  import '@fontsource/geist-mono/500.css'
  import '../styles/base.css'
  import '../styles/dapp.css'
  import '../styles/modules.css'
  import DashboardSection from '../lib/components/panel/DashboardSection.svelte'
</script>

<main class="pv db-preview-shell">
  <DashboardSection />
</main>

<style>
  main {
    min-height: 100vh;
    padding: 24px 28px;
    box-sizing: border-box;
    background:
      radial-gradient(60% 50% at 100% 0%, rgba(124, 58, 237, 0.1) 0%, rgba(246, 243, 236, 0) 65%),
      radial-gradient(50% 45% at 0% 100%, rgba(180, 120, 40, 0.08) 0%, rgba(246, 243, 236, 0) 70%),
      var(--paper, #f6f3ec);
  }
</style>
