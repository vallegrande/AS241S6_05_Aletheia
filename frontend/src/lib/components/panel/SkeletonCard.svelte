<script>
  /**
   * SkeletonCard — tarjeta de vitrina/certificado (mirror de .ev-card y
   * .ct-card): barra de acento a la izquierda, icono de tipo + chip de
   * estado arriba, cuerpo de líneas y pie con pasos.
   */
  import '../../../styles/skeleton.css'

  let { steps = true, seed = 0 } = $props()
</script>

<span class="skc skel-card skel-in" style:animation-delay="{seed * 55}ms" aria-hidden="true">
  <span class="skc-accent"></span>

  <span class="skc-top">
    <span class="skc-id">
      <span class="skc-ic"></span>
      <span class="skc-copy">
        <span class="skel skel-h10" style:width="{66 - (seed % 3) * 8}%"></span>
        <span class="skel skel-h7 skel-w45"></span>
      </span>
    </span>
    <span class="skel skel-pill skc-chip"></span>
  </span>

  <span class="skel skel-h7 skel-w85"></span>
  {#if steps}
    <span class="skel skel-h7 skel-w70"></span>
  {:else}
    <span class="skel skel-h7 skel-w60"></span>
  {/if}

  {#if steps}
    <span class="skc-steps">
      <span class="skel skel-h6 skel-w25"></span>
      <span class="skc-line"></span>
      <span class="skel skel-h6 skel-w25"></span>
      <span class="skc-line"></span>
      <span class="skel skel-h6 skel-w25"></span>
    </span>
  {/if}

  <span class="skc-foot">
    <span class="skel skel-pill skc-hash"></span>
    <span class="skc-actions">
      <span class="skel skc-ico"></span>
      <span class="skel skc-ico"></span>
    </span>
  </span>
</span>

<style>
  .skc {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 9px;
    padding: 16px 17px 13px;
    overflow: hidden;
  }

  .skc-accent {
    display: none;
  }

  .skc-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }

  .skc-id {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
  }

  .skc-ic {
    width: 34px;
    height: 34px;
    flex: none;
    border: 0;
    border-radius: 10px;
    background: rgba(124, 58, 237, 0.09);
  }

  .skc-copy {
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 0;
  }

  .skc-chip {
    width: 68px;
    height: 19px;
    flex: none;
  }

  .skc-steps {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: auto;
  }

  .skc-line {
    flex: 1;
    height: 2px;
    border-radius: 999px;
    background: rgba(23, 19, 31, 0.12);
  }

  .skc-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: auto;
    padding-top: 12px;
    border-top: 1px solid var(--m-line, rgba(23, 19, 31, 0.14));
  }

  .skc-hash {
    width: 118px;
    height: 20px;
  }

  .skc-actions {
    display: flex;
    gap: 6px;
  }

  .skc-ico {
    width: 20px;
    height: 20px;
    border-radius: 6px;
  }
</style>
