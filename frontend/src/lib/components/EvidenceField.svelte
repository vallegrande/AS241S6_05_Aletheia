<script lang="ts">
  import { onMount } from 'svelte'
  import { ScrollTrigger } from '../scroll/scene'
  import { ATLAS } from '../scroll/config'
  let host: HTMLDivElement
  onMount(() => {
    const desktop = matchMedia(ATLAS.desktopQuery)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let generation = 0
    let cleanup = () => {}
    function setup() {
      cleanup()
      cleanup = () => {}
      const version = ++generation
      if (!desktop.matches || reduced.matches || document.documentElement.dataset.motion === 'off') return
      const connection = (navigator as Navigator & { connection?: { saveData: boolean } }).connection
      if (connection?.saveData) return
      let field: ReturnType<typeof import('../scroll/evidence-field').createEvidenceField> | undefined
      let trigger: ReturnType<typeof ScrollTrigger.create> | undefined
      let loading = false
      let visible = false
      const observer = new IntersectionObserver(async ([entry]) => {
        visible = entry.isIntersecting
        field?.visible(visible)
        if (!visible || field || loading) return
        loading = true
        try {
          const { createEvidenceField } = await import('../scroll/evidence-field')
          if (version !== generation) return
          field = createEvidenceField(host)
          field.visible(visible)
          trigger = ScrollTrigger.create({ trigger: host.closest('.scene'), start: 'top top', end: 'bottom top',
            onUpdate: (self) => field?.progress(self.progress), onRefresh: (self) => field?.progress(self.progress) })
        } catch { /* WebGL no disponible: el halo CSS sigue visible. */ }
      })
      observer.observe(host)
      cleanup = () => { observer.disconnect(); trigger?.kill(); field?.destroy() }
    }
    setup()
    desktop.addEventListener('change', setup)
    reduced.addEventListener('change', setup)
    window.addEventListener('atlas-motion', setup)
    return () => {
      generation++; cleanup()
      desktop.removeEventListener('change', setup)
      reduced.removeEventListener('change', setup)
      window.removeEventListener('atlas-motion', setup)
    }
  })
</script>
<div class="evidence-field" bind:this={host} aria-hidden="true"></div>
<style>
  .evidence-field { position: absolute; inset: -20%; pointer-events: none; z-index: 0; }
  .evidence-field :global(canvas) { display: block; width: 100%; height: 100%; }
  @media (max-width: 900px), (prefers-reduced-motion: reduce), (hover: none) { .evidence-field { display: none; } }
</style>
