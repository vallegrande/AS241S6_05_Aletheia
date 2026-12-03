<script>
  /**
   * SkeletonRow — fila de lista del panel (mirror de .tx-row).
   * Icono 36px + dos líneas de texto + montaña de montante/hash a la
   * derecha. Varias instancias componen el esqueleto de Historial.
   */
  import '../../../styles/skeleton.css'

  let { title = '55%', meta = '40%', side = '22%', tone = 'violet', delay = 0 } = $props()
</script>

<span class="skr skel-card skel-in" style:animation-delay="{delay}ms" aria-hidden="true">
  <span class="skr-ic" data-tone={tone}></span>
  <span class="skr-main">
    <span class="skel skel-h9" style:width={title}></span>
    <span class="skel skel-h7" style:width={meta}></span>
  </span>
  <span class="skel skel-h8" style:width={side}></span>
</span>

<style>
  .skr {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 13px 16px;
  }

  .skr-ic {
    display: block;
    width: 36px;
    height: 36px;
    flex: none;
    border: 0;
    border-radius: 12px;
    background: rgba(124, 58, 237, 0.09);
  }

  .skr-ic[data-tone='mint'] {
    background: rgba(15, 157, 108, 0.1);
  }

  .skr-ic[data-tone='cyan'] {
    background: rgba(14, 116, 144, 0.1);
  }

  .skr-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
</style>
