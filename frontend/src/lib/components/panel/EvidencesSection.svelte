<script>
  /**
   * EvidencesSection — vitrina de evidencias (proyectos, certificaciones,
   * logros, portafolios). Tarjetas con tipo, estado, metadatos y acciones.
   * El alta/edición vive en un modal para no romper el ritmo de la vitrina.
   */
  import { onMount } from 'svelte'
  import {
    listEvidences,
    createEvidence,
    updateEvidence,
    deleteEvidence,
    downloadEvidenceFile,
    getGithubRepoFile,
  } from '../../api/client'
  import { pushToast } from '../../stores/toast'
  import { OPEN_EVIDENCE_FORM, consumeEvidenceFormRequest } from '../../stores/panelBus'
  import { base64ToFile, MAX_FILES, MAX_TOTAL } from '../../github/repo-files'
  import FormField from '../dapp/FormField.svelte'
  import StatusMessage from '../dapp/StatusMessage.svelte'
  import PanelModal from '../PanelModal.svelte'
  import SkeletonCard from './SkeletonCard.svelte'
  import GithubRepoPicker from './GithubRepoPicker.svelte'
  import Icon from '../Icon.svelte'
  import { fly } from 'svelte/transition'

  const TIPOS = [
    { id: 'proyecto', label: 'Proyecto', plural: 'Proyectos', icon: 'code', color: '#6d28d9', soft: '#f3edff', line: 'rgba(124,58,237,.2)' },
    { id: 'certificacion', label: 'Certificación', plural: 'Certificaciones', icon: 'award', color: '#0e7490', soft: '#e6f6fa', line: 'rgba(14,116,144,.2)' },
    { id: 'logro', label: 'Logro', plural: 'Logros', icon: 'zap', color: '#0f9d6c', soft: '#e8f8f1', line: 'rgba(15,157,108,.2)' },
    { id: 'portafolio', label: 'Portafolio', plural: 'Portafolios', icon: 'image', color: '#be123c', soft: '#fdeef1', line: 'rgba(190,18,60,.2)' },
  ]
  const tipoMeta = (id) => TIPOS.find((t) => t.id === id) ?? TIPOS[0]

  let items = $state([])
  let loading = $state(true)
  let error = $state('')
  let formOpen = $state(false)
  let editingId = $state(null)
  let saving = $state(false)
  let deletingId = $state(null)
  let downloadingId = $state(null)

  let query = $state('')
  let filter = $state('todos')

  let fTipo = $state('proyecto')
  let fTitulo = $state('')
  let fDescripcion = $state('')
  let fEnlace = $state('')
  let fTags = $state('')
  let fFecha = $state('')
  let fFile = $state(null)
  let fFileInput = $state(null)

  /* Origen GitHub: se elige un repo, se marcan archivos y se descargan al
     guardar (guardar aquí y no al marcar evita decenas de descargas si el
     usuario al final no crea la evidencia). Al elegir repo se prellenan
     título, descripción y enlace: es la forma rápida de registrar un
     proyecto real. */
  let fOrigen = $state('manual') // 'manual' | 'github'
  let fRepoPick = $state('')
  let fRepoFiles = $state([]) // rutas marcadas, aún sin descargar
  let loadingRepoFiles = $state(false)

  async function refresh() {
    error = ''
    try {
      items = await listEvidences()
    } catch (e) {
      error = e.message || 'No se pudieron cargar las evidencias'
    } finally {
      loading = false
    }
  }

  onMount(() => {
    refresh()
    const openForm = () => {
      consumeEvidenceFormRequest()
      openNew()
    }
    window.addEventListener(OPEN_EVIDENCE_FORM, openForm)
    if (consumeEvidenceFormRequest()) openNew()
    return () => window.removeEventListener(OPEN_EVIDENCE_FORM, openForm)
  })

  const counts = $derived.by(() => {
    const c = { todos: items.length }
    for (const t of TIPOS) c[t.id] = items.filter((e) => e.tipo === t.id).length
    return c
  })

  const filtered = $derived.by(() => {
    const q = query.trim().toLowerCase()
    return items.filter((e) => {
      if (filter !== 'todos' && e.tipo !== filter) return false
      if (!q) return true
      const hay = `${e.titulo} ${e.descripcion ?? ''} ${(e.tags ?? []).join(' ')}`.toLowerCase()
      return hay.includes(q)
    })
  })

  function resetForm() {
    fTipo = 'proyecto'
    fTitulo = ''
    fDescripcion = ''
    fEnlace = ''
    fTags = ''
    fFecha = ''
    fFile = null
    fOrigen = 'manual'
    fRepoPick = ''
    fRepoFiles = []
    if (fFileInput) fFileInput.value = ''
    editingId = null
  }

  function openNew() {
    resetForm()
    formOpen = true
  }

  function openEdit(ev) {
    editingId = ev.id
    fTipo = ev.tipo
    fTitulo = ev.titulo
    fDescripcion = ev.descripcion || ''
    fEnlace = ev.enlace || ''
    fTags = (ev.tags || []).join(', ')
    fFecha = ev.fecha ? ev.fecha.slice(0, 10) : ''
    fFile = null
    // Al editar no se reabre el vínculo con GitHub: los adjuntos actuales
    // se conservan (el backend solo los sustituye si llegan archivos nuevos),
    // y elegir repo ahora no debe pisar el contenido ya escrito.
    fOrigen = 'manual'
    fRepoPick = ''
    fRepoFiles = []
    if (fFileInput) fFileInput.value = ''
    formOpen = true
  }

  /** Repo elegido: prellena lo que ya sabemos de él. */
  function onRepoPicked(r) {
    fTipo = 'proyecto'
    fTitulo = r.name
    fDescripcion = r.description || ''
    fEnlace = r.html_url
  }

  function closeForm() {
    formOpen = false
    resetForm()
  }

  async function onSubmit(e) {
    e.preventDefault()
    saving = true
    error = ''
    const tags = fTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    try {
      // Archivos marcados en el repo: se descargan ahora, una sola vez.
      let files = []
      if (fOrigen === 'github' && fRepoFiles.length) {
        if (fRepoFiles.length > MAX_FILES) {
          error = `Un máximo de ${MAX_FILES} archivos por evidencia`
          return
        }
        const [owner, repo] = fRepoPick.split('/')
        loadingRepoFiles = true
        for (let i = 0; i < fRepoFiles.length; i++) {
          const path = fRepoFiles[i]
          const data = await getGithubRepoFile(owner, repo, path)
          files.push(base64ToFile(data.base64, data.name))
        }
        loadingRepoFiles = false
        const total = files.reduce((a, f) => a + f.size, 0)
        if (total > MAX_TOTAL) {
          error = 'Los archivos marcados suman más de 40 MB. Marca menos.'
          return
        }
      }

      const payload = {
        tipo: fTipo,
        titulo: fTitulo.trim(),
        descripcion: fDescripcion.trim(),
        enlace: fEnlace.trim(),
        tags,
        fecha: fFecha || null,
        file: fFile,
        files,
      }
      if (editingId) {
        await updateEvidence(editingId, payload)
        pushToast('success', 'Evidencia actualizada', payload.titulo)
      } else {
        await createEvidence(payload)
        pushToast(
          'success',
          'Evidencia creada',
          files.length ? `${payload.titulo} · ${files.length} archivo${files.length === 1 ? '' : 's'}` : payload.titulo,
        )
      }
      closeForm()
      await refresh()
    } catch (err) {
      error = err.message || 'No se pudo guardar la evidencia'
    } finally {
      loadingRepoFiles = false
      saving = false
    }
  }

  async function onDelete(ev) {
    if (!confirm(`¿Eliminar la evidencia "${ev.titulo}"?`)) return
    deletingId = ev.id
    try {
      await deleteEvidence(ev.id)
      pushToast('info', 'Evidencia eliminada', ev.titulo)
      await refresh()
    } catch (err) {
      pushToast('error', 'No se pudo eliminar', err.message)
    } finally {
      deletingId = null
    }
  }

  function onFileChange(e) {
    const f = e.target.files?.[0] ?? null
    if (f && f.size > 10 * 1024 * 1024) {
      pushToast('error', 'Archivo demasiado grande', 'El máximo son 10 MB.')
      e.target.value = ''
      fFile = null
      return
    }
    fFile = f
  }

  const tipoLabel = (id) => tipoMeta(id).label
  const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('es-PE', { timeZone: 'UTC' }) : '—')
  const short = (h) => (h ? `${h.slice(0, 8)}…${h.slice(-6)}` : '—')

  async function copyHash(hash) {
    try {
      await navigator.clipboard.writeText(hash)
      pushToast('info', 'Huella copiada', hash.slice(0, 16) + '…')
    } catch {
      pushToast('error', 'No se pudo copiar', 'Copia manualmente desde la tarjeta.')
    }
  }

  /** El endpoint exige token: se descarga con fetch y no como enlace directo. */
  async function downloadFile(ev) {
    downloadingId = ev.id
    try {
      await downloadEvidenceFile(ev.id, ev.file_name)
    } catch (err) {
      pushToast('error', 'No se pudo descargar', err.message)
    } finally {
      downloadingId = null
    }
  }
</script>

<section class="dapp-section" aria-label="Evidencias">
  <div class="m-bar">
    <div class="m-bar-left">
      <p class="m-count"><b>{items.length}</b><span class="m-count-unit">evidencia{items.length === 1 ? '' : 's'} en tu vitrina</span></p>
    </div>
    <div class="m-bar-right">
      <label class="m-search">
        <Icon name="search" size={14} />
        <input type="search" placeholder="Buscar por título o etiqueta…" bind:value={query} aria-label="Buscar evidencias" />
      </label>
      <button type="button" class="m-btn is-primary" onclick={openNew}>
        <Icon name="plus" size={14} /> Nueva evidencia
      </button>
    </div>
  </div>

  {#if items.length > 0}
    <div class="ev-filters">
      <div class="m-seg" role="group" aria-label="Filtrar por tipo">
        <button type="button" aria-pressed={filter === 'todos'} onclick={() => (filter = 'todos')}>
          Todas <span class="n">{counts.todos}</span>
        </button>
        {#each TIPOS as t (t.id)}
          <button type="button" aria-pressed={filter === t.id} onclick={() => (filter = t.id)}>
            {t.plural} <span class="n">{counts[t.id] ?? 0}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}

  {#if loading}
    <div class="ev-grid" role="status" aria-busy="true">
      <div class="skel-sr">Cargando evidencias…</div>
      {#each [0, 1, 2, 3, 4, 5] as i (i)}
        <SkeletonCard steps={false} seed={i} />
      {/each}
    </div>
  {:else if error && !formOpen}
    <StatusMessage tone="error" message={error} />
  {:else if items.length === 0}
    <div class="m-empty">
      <span class="m-empty-ic"><Icon name="book" size={22} /></span>
      <h3>Tu vitrina empieza aquí</h3>
      <p>Reúne proyectos, certificaciones, logros y piezas de portafolio. Cada evidencia puede llevar su huella y sellarse para verificarse públicamente.</p>
      <div class="m-empty-actions">
        <button type="button" class="m-btn is-primary" onclick={openNew}>
          <Icon name="plus" size={14} /> Crear mi primera evidencia
        </button>
      </div>
    </div>
  {:else if filtered.length === 0}
    <div class="m-empty">
      <span class="m-empty-ic"><Icon name="search" size={22} /></span>
      <h3>Sin resultados</h3>
      <p>Ninguna evidencia coincide con «{query || tipoLabel(filter)}». Prueba con otra búsqueda o vuelve a todas.</p>
      <div class="m-empty-actions">
        <button type="button" class="m-btn" onclick={() => { query = ''; filter = 'todos' }}>Limpiar filtros</button>
      </div>
    </div>
  {:else}
    <div class="ev-grid">
      {#each filtered as ev, i (ev.id)}
        <article
          class="ev-card m-card m-card-hover"
          style:--tone={tipoMeta(ev.tipo).color}
          style:--tone-soft={tipoMeta(ev.tipo).soft}
          style:--tone-line={tipoMeta(ev.tipo).line}
          in:fly={{ y: 12, duration: 260, delay: Math.min(i * 35, 210) }}
        >
          <header class="ev-card-top">
            <span class="ev-type">
              <span class="ev-type-ic"><Icon name={tipoMeta(ev.tipo).icon} size={14} /></span>
              {tipoLabel(ev.tipo)}
            </span>
            {#if ev.cert_status === 'onchain'}
              <span class="m-chip is-ok">Sellada</span>
            {:else if ev.cert_status === 'hashed'}
              <span class="m-chip is-warn">Huella lista</span>
            {:else}
              <span class="m-chip">Sin sellar</span>
            {/if}
          </header>

          <h3 class="ev-title" title={ev.titulo}>{ev.titulo}</h3>
          {#if ev.descripcion}
            <p class="ev-desc">{ev.descripcion}</p>
          {/if}

          {#if ev.tags?.length}
            <div class="ev-tags">
              {#each ev.tags.slice(0, 4) as tag (tag)}
                <span class="ev-tag">{tag}</span>
              {/each}
              {#if ev.tags.length > 4}<span class="ev-tag">+{ev.tags.length - 4}</span>{/if}
            </div>
          {/if}

          <div class="ev-meta">
            {#if ev.fecha}<span class="m-date"><Icon name="clock" size={12} />{fmtDate(ev.fecha)}</span>{/if}
            {#if ev.enlace}
              <a class="ev-meta-link" href={ev.enlace} target="_blank" rel="noopener noreferrer">
                <Icon name="link" size={12} /> enlace
              </a>
            {/if}
            {#if ev.has_file}
              <button
                type="button"
                class="ev-meta-link"
                onclick={() => downloadFile(ev)}
                disabled={downloadingId === ev.id}
                title={ev.file_name ?? 'Archivo adjunto'}
              >
                <Icon name="file" size={12} />
                {downloadingId === ev.id ? 'descargando…' : 'archivo'}
              </button>
            {/if}
          </div>

          <footer class="ev-foot">
            {#if ev.hash}
              <button type="button" class="ev-hash" onclick={() => copyHash(ev.hash)} title="Copiar la huella completa">
                <Icon name="fingerprint" size={12} /> {short(ev.hash)}
              </button>
            {:else}
              <span class="ev-hash is-empty"><Icon name="clock" size={12} /> sin huella</span>
            {/if}
            <div class="ev-actions">
              <button type="button" class="m-icon-btn" onclick={() => openEdit(ev)} aria-label={`Editar ${ev.titulo}`} title="Editar">
                <Icon name="edit" size={14} />
              </button>
              <button
                type="button"
                class="m-icon-btn is-danger"
                onclick={() => onDelete(ev)}
                disabled={deletingId === ev.id}
                aria-label={`Eliminar ${ev.titulo}`}
                title="Eliminar"
              >
                {#if deletingId === ev.id}
                  <span class="mini-spinner" aria-hidden="true"></span>
                {:else}
                  <Icon name="trash" size={14} />
                {/if}
              </button>
            </div>
          </footer>
        </article>
      {/each}
    </div>
  {/if}
</section>

{#if formOpen}
  <PanelModal
    title={editingId ? 'Editar evidencia' : 'Nueva evidencia'}
    subtitle={editingId
      ? 'Ajusta la información. La huella se regenera desde Certificados.'
      : 'Describe qué demuestra esta evidencia. Podrás certificarla después.'}
    width={640}
    screen
    onClose={closeForm}
  >
    <form class="ev-form" onsubmit={onSubmit}>
      {#if !editingId}
        <div class="m-seg ev-origin" role="group" aria-label="Origen de la evidencia">
          <button type="button" aria-pressed={fOrigen === 'manual'} onclick={() => (fOrigen = 'manual')}>
            <Icon name="edit" size={13} />
            Lo escribo yo
          </button>
          <button type="button" aria-pressed={fOrigen === 'github'} onclick={() => (fOrigen = 'github')}>
            <Icon name="code" size={13} />
            Desde GitHub
          </button>
        </div>
      {/if}

      {#if fOrigen === 'github' && !editingId}
        <FormField
          label="Repositorio"
          help="Elige el proyecto que demuestra esta evidencia. Se rellenan título, descripción y enlace; marca los archivos que quieras adjuntar."
        >
          <GithubRepoPicker bind:repoPick={fRepoPick} bind:files={fRepoFiles} onRepo={onRepoPicked} />
        </FormField>
      {/if}

      <div class="ev-grid-form">
        <FormField label="Tipo" for="ev-tipo">
          <select id="ev-tipo" bind:value={fTipo}>
            {#each TIPOS as t (t.id)}
              <option value={t.id}>{t.label}</option>
            {/each}
          </select>
        </FormField>
        <FormField label="Fecha" for="ev-fecha">
          <input id="ev-fecha" type="date" bind:value={fFecha} />
        </FormField>
      </div>

      <FormField label="Título" for="ev-titulo">
        <input id="ev-titulo" bind:value={fTitulo} required placeholder="Nombre del proyecto o certificación" />
      </FormField>

      <FormField label="Descripción" for="ev-desc">
        <textarea id="ev-desc" bind:value={fDescripcion} rows="3" placeholder="Qué demuestra esta evidencia…"></textarea>
      </FormField>

      <div class="ev-grid-form">
        <FormField label="Enlace" for="ev-enlace">
          <input id="ev-enlace" bind:value={fEnlace} placeholder="https://…" inputmode="url" />
        </FormField>
        <FormField label="Etiquetas" for="ev-tags" help="Sepáralas con comas.">
          <input id="ev-tags" bind:value={fTags} placeholder="javascript, react, diseño" />
        </FormField>
      </div>

      <FormField
        label={fOrigen === 'github' ? 'Archivo suelto (opcional)' : 'Archivo (opcional, máx. 10 MB)'}
        for="ev-file"
        help={fOrigen === 'github'
          ? 'Además de los archivos del repositorio, puedes adjuntar uno de tu equipo.'
          : 'PDF, imagen o ZIP. Se guarda de forma privada en tu cuenta.'}
      >
        <span class="ev-file-wrap">
          <input id="ev-file" type="file" bind:this={fFileInput} onchange={onFileChange} accept=".pdf,.png,.jpg,.jpeg,.webp,.zip,.txt,.json" class="ev-file-input" />
          <label class="ev-file-label" for="ev-file">
            <Icon name="file" size={16} />
            <span class="ev-file-name">{fFile ? fFile.name : 'Seleccionar archivo'}</span>
          </label>
        </span>
      </FormField>

      {#if error}
        <StatusMessage tone="error" message={error} />
      {/if}

      <div class="ev-form-actions">
        <button type="button" class="m-btn is-ghost" onclick={closeForm} disabled={saving}>Cancelar</button>
        <button type="submit" class="m-btn is-primary" disabled={saving}>
          {#if loadingRepoFiles}
            Trayendo archivos…
          {:else if saving}
            Guardando…
          {:else if editingId}
            Guardar cambios
          {:else}
            Crear evidencia
          {/if}
        </button>
      </div>
    </form>
  </PanelModal>
{/if}

<style>
  .ev-filters {
    display: flex;
    margin-bottom: 16px;
  }

  .ev-grid {
    /* filas compactas: la altura la decide el contenido, no el viewport */
    align-content: start;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 14px;
  }

  .ev-card {
    display: flex;
    flex-direction: column;
    gap: 9px;
    padding: 16px 17px 13px;
  }

  .ev-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .ev-type {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.7rem;
    font-weight: 650;
    letter-spacing: 0;
    color: var(--tone);
  }

  .ev-type-ic {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 0;
    border-radius: 10px;
    background: var(--tone-soft);
    color: var(--tone);
  }

  .ev-title {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin: 0;
    font-family: var(--font-display);
    font-size: 0.97rem;
    font-weight: 600;
    line-height: 1.32;
    letter-spacing: -0.012em;
    color: var(--m-text);
  }

  .ev-desc {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin: 0;
    font-size: 0.78rem;
    line-height: 1.5;
    color: var(--m-text-3);
  }

  .ev-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .ev-tag {
    padding: 3px 9px;
    border: 1px solid transparent;
    border-radius: 999px;
    background: #f5f3f9;
    font-family: var(--font-display);
    font-size: 0.65rem;
    font-weight: 500;
    color: var(--m-text-2);
  }

  .ev-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    min-height: 18px;
  }

  .ev-meta-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    font-family: inherit;
    font-size: 0.68rem;
    color: var(--m-violet-2);
    text-decoration: none;
    cursor: pointer;
  }

  .ev-meta-link:disabled {
    opacity: 0.6;
    cursor: progress;
  }

  .ev-meta-link:hover {
    color: var(--m-violet);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .ev-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: auto;
    padding-top: 12px;
    border-top: 1px solid var(--m-line);
  }

  .ev-hash {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    max-width: 68%;
    padding: 3px 9px;
    border: 0;
    border-radius: 999px;
    background: rgba(124, 58, 237, 0.06);
    font-family: var(--font-mono);
    font-size: 0.64rem;
    color: var(--m-text-3);
    cursor: pointer;
    transition:
      background 0.16s ease,
      color 0.16s ease;
  }

  .ev-hash:hover {
    background: rgba(124, 58, 237, 0.12);
    color: var(--m-violet-2);
  }

  .ev-hash.is-empty {
    cursor: default;
    opacity: 0.7;
  }

  .ev-actions {
    display: flex;
    gap: 1px;
    opacity: 0.65;
    transition: opacity 0.18s ease;
  }

  .ev-card:hover .ev-actions,
  .ev-card:focus-within .ev-actions {
    opacity: 1;
  }

  /* ---- modal ---- */
  .ev-form {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }

  /* origen: el control segmentado del panel, pegado al ancho del formulario */
  .ev-origin {
    align-self: flex-start;
    max-width: 100%;
  }

  /* El input de archivo nativo cambia de aspecto en cada navegador y en
     móvil parte el nombre en dos líneas. En pantalla táctil se sustituye
     por una zona que se toca entera y muestra el nombre elegido. */
  .ev-file-label {
    display: none;
  }

  .ev-file-wrap {
    position: relative;
    display: block;
  }

  .ev-grid-form {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }

  .ev-form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding-top: 4px;
  }

  @media (max-width: 640px) {
    .ev-grid-form {
      grid-template-columns: 1fr;
    }

    /* pantalla de formulario: la barra de acciones queda siempre a mano
       al pie del área desplazable, no flotando en medio del contenido */
    .ev-form {
      padding-bottom: 4px;
    }

    .ev-form-actions {
      position: sticky;
      bottom: 0;
      z-index: 2;
      flex-direction: row;
      align-items: stretch;
      justify-content: flex-end;
      gap: 8px;
      margin: 4px -16px 0;
      padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
      border-top: 1px solid rgba(23, 19, 31, 0.1);
      background: var(--card, #fffdf8);
      box-shadow: 0 -12px 24px -18px rgba(23, 19, 31, 0.35);
    }

    .ev-form-actions .m-btn {
      height: 46px;
    }

    /* el "volver" de la cabecera ya cancela: un solo botón primario
       ocupa el pie, sin dos salidas que digan lo mismo */
    .ev-form-actions .m-btn.is-ghost {
      display: none;
    }

    .ev-form-actions .m-btn.is-primary {
      flex: 1;
    }

    /* zona de archivo táctil: el input real cubre la caja entera (invisible)
       para que se pueda tocar en cualquier punto; la etiqueta es el dibujo */
    .ev-form .ev-file-input {
      position: absolute;
      inset: 0;
      z-index: 1;
      width: 100%;
      height: 100%;
      min-height: 0;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 12px;
      opacity: 0;
      cursor: pointer;
    }

    .ev-file-label {
      display: flex;
      align-items: center;
      gap: 9px;
      min-height: 48px;
      padding: 0 14px;
      border: 1px dashed rgba(91, 33, 182, 0.32);
      border-radius: 12px;
      background: rgba(124, 58, 237, 0.035);
      color: var(--m-violet-2, #5b21b6);
      font-size: 0.86rem;
      font-weight: 550;
      cursor: pointer;
    }

    .ev-file-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--m-text-2, #4a4358);
    }

    .ev-file-wrap:focus-within .ev-file-label {
      outline: 2px solid var(--m-violet, #7c3aed);
      outline-offset: 2px;
    }
  }
</style>
