<script>
  /**
   * SkeletonList — esqueleto de listas de filas (Historial: transferencias
   * y certificaciones). Repite SkeletonRow con el mismo gap que .tx-list.
   */
  import '../../../styles/skeleton.css'
  import SkeletonRow from './SkeletonRow.svelte'

  let { count = 6, tone = 'violet', stagger = true } = $props()
</script>

<div class="skl" role="status" aria-busy="true">
  <div class="skel-sr">Cargando datos…</div>
  <div class="skl-rows" aria-hidden="true">
    {#each Array.from({ length: count }, (_, i) => i) as i (i)}
      <SkeletonRow
        tone={tone}
        title="{62 - (i % 3) * 9}%"
        meta="{40 + (i % 3) * 9}%"
        side="{18 + (i % 4) * 6}%"
        delay={stagger ? i * 40 : 0}
      />
    {/each}
  </div>
</div>

<style>
  .skl-rows {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
