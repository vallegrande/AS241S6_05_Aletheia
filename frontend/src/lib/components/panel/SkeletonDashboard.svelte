<script>
  /**
   * SkeletonDashboard — esqueleto del módulo Resumen mientras cargan
   * evidencias, perfil y transacciones.
   *
   * Espeja la geometría real de DashboardSection para que el tránsito
   * esqueleto → contenido no mueva el layout:
   *   · barra de identidad (avatar 44px + líneas + 2 botones + cinta)
   *   · 4 tarjetas KPI
   *   · grid 2×2: actividad (12 meses), atajos, últimas evidencias y
   *     registro on-chain.
   *
   * Los bloques usan las primitivas de styles/skeleton.css; solo hay
   * geometría propia aquí. La columna de barras usa alturas
   * deterministas (sin Math.random: mismo esqueleto en cada carga).
   */
  import '../../../styles/skeleton.css'

  const PLOT = Array.from({ length: 12 }, (_, i) => ({
    ev: 30 + ((i * 41 + 13) % 58),
    tx: 18 + ((i * 29 + 7) % 52),
  }))

  const TICKS = Array.from({ length: 16 }, (_, i) => i)
</script>

<section class="skd" role="status" aria-busy="true" aria-label="Cargando tu identidad…">
  <div class="skel-sr">Cargando tu identidad…</div>

  <div class="skd-wrap" aria-hidden="true">
    <!-- ============ barra de identidad ============ -->
    <article class="skel-card skel-in skd-ident">
      <div class="skd-ident-main">
        <span class="skel skel-circle skd-av"></span>
        <div class="skd-ident-copy">
          <span class="skel skel-h10 skel-w45"></span>
          <span class="skel skel-h7 skel-w70"></span>
        </div>
      </div>
      <div class="skd-ident-actions">
        <span class="skel skel-pill skd-btn"></span>
        <span class="skel skel-pill skd-btn is-primary"></span>
      </div>
      <span class="skd-tape">
        {#each TICKS as i (i)}
          <i class:hi={i % 5 === 0}></i>
        {/each}
      </span>
    </article>

    <!-- ============ cifras ============ -->
    <div class="skd-kpis skel-in" style:animation-delay="60ms">
      {#each [0, 1, 2, 3] as i (i)}
        <article class="skel-card skd-kpi">
          <div class="skd-kpi-top">
            <span class="skel skel-h7 skel-w55"></span>
            <span class="skd-kpi-ic"></span>
          </div>
          <span class="skel skel-h22 skel-w40"></span>
          <span class="skel skel-h6 skel-w65"></span>
        </article>
      {/each}
    </div>

    <!-- ============ paneles ============ -->
    <div class="skd-grid skel-in" style:animation-delay="120ms">
      <!-- actividad -->
      <article class="skel-card skd-panel skd-activity">
        <header class="skd-panel-head">
          <div class="skd-panel-titles">
            <span class="skel skel-h9 skel-w40"></span>
            <span class="skel skel-h6 skel-w30"></span>
          </div>
          <span class="skel skel-h6 skel-w25"></span>
        </header>
        <div class="skd-plot">
          {#each PLOT as b, i (i)}
            <div class="skd-col">
              <div class="skd-col-bars">
                <span class="skel skd-bar" style:height="{b.ev}%"></span>
                <span class="skel skd-bar is-tx" style:height="{b.tx}%"></span>
              </div>
              <span class="skel skel-h5 skd-lbl"></span>
            </div>
          {/each}
        </div>
        <footer class="skd-legend">
          <span><i class="skd-dot"></i><span class="skel skel-h5 skel-w45"></span></span>
          <span><i class="skd-dot is-tx"></i><span class="skel skel-h5 skel-w45"></span></span>
        </footer>
      </article>

      <!-- atajos -->
      <article class="skel-card skd-panel">
        <header class="skd-panel-head">
          <div class="skd-panel-titles">
            <span class="skel skel-h9 skel-w45"></span>
            <span class="skel skel-h6 skel-w30"></span>
          </div>
        </header>
        <div class="skd-quick">
          {#each [0, 1, 2, 3] as i (i)}
            <span class="skd-quick-btn">
              <span class="skd-quick-ic"></span>
              <span class="skd-quick-copy">
                <span class="skel skel-h8 skel-w75"></span>
                <span class="skel skel-h6 skel-w55"></span>
              </span>
            </span>
          {/each}
        </div>
      </article>

      <!-- últimas evidencias -->
      <article class="skel-card skd-panel">
        <header class="skd-panel-head">
          <div class="skd-panel-titles">
            <span class="skel skel-h9 skel-w50"></span>
            <span class="skel skel-h6 skel-w35"></span>
          </div>
        </header>
        <div class="skd-list">
          {#each [0, 1, 2, 3] as i (i)}
            <div class="skd-row">
              <span class="skd-row-ic"></span>
              <div class="skd-row-main">
                <span class="skel skel-h8" style:width="{78 - i * 9}%"></span>
                <span class="skel skel-h6 skel-w40"></span>
              </div>
              <span class="skel skel-pill skd-chip"></span>
            </div>
          {/each}
        </div>
        <footer class="skd-pager">
          <span class="skel skel-h7 skel-w45"></span>
        </footer>
      </article>

      <!-- registro on-chain -->
      <article class="skel-card skd-panel">
        <header class="skd-panel-head">
          <div class="skd-panel-titles">
            <span class="skel skel-h9 skel-w45"></span>
            <span class="skel skel-h6 skel-w30"></span>
          </div>
        </header>
        <div class="skd-list">
          {#each [0, 1, 2, 3] as i (i)}
            <div class="skd-row">
              <span class="skd-row-ic is-chain"></span>
              <div class="skd-row-main">
                <span class="skel skel-h8" style:width="{72 - i * 7}%"></span>
                <span class="skel skel-h6 skel-w45"></span>
              </div>
              <span class="skel skel-h7 skel-w30"></span>
            </div>
          {/each}
        </div>
        <footer class="skd-pager">
          <span class="skel skel-h7 skel-w45"></span>
        </footer>
      </article>
    </div>
  </div>
</section>

<style>
  /* Mismas variables y alto que .db (DashboardSection). */
  .skd {
    --skd-gap: 12px;

    height: calc(100vh - var(--dapp-header-h, 72px) - 56px);
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .skd-wrap {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr);
    gap: var(--skd-gap);
  }

  /* ============ barra de identidad ============ */
  .skd-ident {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 68px;
    padding: 14px 20px 22px;
    overflow: hidden;
    border-radius: var(--m-r, 18px);
    background:
      radial-gradient(130% 190% at 100% 0%, rgba(124, 58, 237, 0.08) 0%, rgba(255, 255, 255, 0) 58%),
      var(--m-surface, #fff);
  }

  .skd-ident-main {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    min-width: 0;
  }

  .skd-av {
    width: 44px;
    height: 44px;
    border-radius: 50%;
  }

  .skd-ident-copy {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .skd-ident-actions {
    display: flex;
    align-items: center;
    gap: 7px;
    flex: none;
  }

  .skd-btn {
    width: 104px;
    height: 30px;
  }

  .skd-btn.is-primary {
    width: 118px;
    opacity: 0.85;
  }

  /* cinta de auditoría (estática, decorativa) */
  .skd-tape {
    position: absolute;
    left: 20px;
    right: 20px;
    bottom: 9px;
    display: flex;
    gap: 0;
    height: 5px;
    padding: 0;
    border-radius: 999px;
    overflow: hidden;
    background: rgba(23, 19, 31, 0.06);
  }

  .skd-tape i {
    flex: 1 1 0;
    min-width: 2px;
    border-radius: 0;
    background: rgba(23, 19, 31, 0.14);
  }

  .skd-tape i.hi {
    background: rgba(23, 19, 31, 0.26);
  }

  /* ============ KPIs ============ */
  .skd-kpis {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
  }

  .skd-kpi {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    padding: 16px 18px 15px;
    border-radius: var(--m-r, 18px);
  }

  .skd-kpi-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .skd-kpi-ic {
    width: 32px;
    height: 32px;
    flex: none;
    border: 0;
    border-radius: 10px;
    background: rgba(124, 58, 237, 0.09);
  }

  /* ============ grid de paneles ============ */
  /* fila 1 absorbe el sobrante; fila 2 (listas) mide su contenido */
  .skd-grid {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    grid-template-rows: minmax(0, 1fr) auto;
    gap: var(--skd-gap);
    min-height: 0;
  }

  .skd-panel {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    min-height: 0;
    padding: 13px 15px;
    overflow: hidden;
  }

  .skd-panel-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex: none;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--m-line);
  }

  .skd-panel-titles {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  /* ---- actividad ---- */
  .skd-plot {
    position: relative;
    flex: 1;
    min-height: 70px;
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 3px;
    align-items: stretch;
  }

  .skd-col {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 5px;
    min-width: 0;
  }

  .skd-col-bars {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 2px;
  }

  .skd-bar {
    width: min(8px, 46%);
    border-radius: 999px;
  }

  .skd-bar.is-tx {
    opacity: 0.75;
  }

  .skd-lbl {
    width: 70%;
    margin-inline: auto;
  }

  .skd-legend {
    display: flex;
    align-items: center;
    gap: 14px;
    flex: none;
  }

  .skd-legend > span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: 1;
    max-width: 90px;
  }

  .skd-dot {
    width: 5px;
    height: 5px;
    flex: none;
    border-radius: 50%;
    background: rgba(124, 58, 237, 0.5);
  }

  .skd-dot.is-tx {
    background: rgba(15, 157, 108, 0.5);
  }

  /* ---- atajos ---- */
  .skd-quick {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }

  .skd-quick-btn {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    padding: 10px 11px;
    border: 1px solid var(--m-line, rgba(23, 19, 31, 0.14));
    border-radius: 14px;
    background: #fdfcff;
  }

  .skd-quick-ic {
    width: 32px;
    height: 32px;
    flex: none;
    border: 0;
    border-radius: 10px;
    background: rgba(124, 58, 237, 0.09);
  }

  .skd-quick-copy {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  /* ---- listas ---- */
  .skd-list {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    overflow: hidden;
  }

  .skd-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1 1 0;
    min-height: 37px;
    padding: 5px 8px;
    border-bottom: 0;
    border-radius: 11px;
  }

  .skd-row-ic {
    width: 30px;
    height: 30px;
    flex: none;
    border: 0;
    border-radius: 9px;
    background: rgba(124, 58, 237, 0.09);
  }

  .skd-row-ic.is-chain {
    background: rgba(15, 157, 108, 0.1);
  }

  .skd-row-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .skd-chip {
    width: 56px;
    height: 19px;
  }

  /* fila de paginación (espejo de .db-pager) */
  .skd-pager {
    flex: none;
    display: flex;
    justify-content: flex-end;
    padding-top: 2px;
  }

  .skd-pager .skel {
    width: 64px;
    height: 16px;
    border-radius: 999px;
  }

  /* ============ responsive (espejo del dashboard real) ============ */
  @media (max-height: 790px) and (min-width: 781px) {
    .skd {
      --skd-gap: 10px;
    }

    .skd-ident {
      min-height: 60px;
      padding-block: 8px;
    }

    .skd-av {
      width: 38px;
      height: 38px;
    }

    .skd-kpi {
      padding: 10px 14px 9px;
    }

    .skd-kpi-ic {
      width: 18px;
      height: 18px;
    }

    .skd-panel {
      gap: 6px;
      padding: 11px 13px;
    }

    .skd-row {
      min-height: 33px;
    }
  }

  @media (max-width: 780px) {
    .skd {
      height: auto;
      min-height: 0;
    }

    .skd-wrap {
      display: flex;
      flex-direction: column;
    }

    .skd-kpis {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .skd-grid {
      grid-template-columns: 1fr;
      grid-auto-rows: minmax(220px, auto);
    }

    .skd-panel {
      min-height: 220px;
    }
  }

  @media (max-width: 520px) {
    .skd-kpis {
      grid-template-columns: 1fr;
    }
  }
</style>
