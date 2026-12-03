<script>
  /**
   * GithubRepoPicker — elegir un repositorio de GitHub y los archivos que
   * lo demuestran, para crear la evidencia con contenido real.
   *
   * Se apoya en la vinculación que ya existe en "Tu perfil": no vuelve a
   * pedir permisos, solo lee los repos con el token guardado.
   *
   * Vive dentro del formulario (no es un overlay): el cuerpo del modal ya
   * desplaza, así que la lista se expande en el flujo y no tapa nada.
   * Los archivos no se descargan al marcarlos, sino al guardar: pueden ser
   * decenas y la descarga tiene sentido solo si la evidencia se crea.
   */
  import { onMount } from 'svelte'
  import Icon from '../Icon.svelte'
  import { getGithubState, listGithubRepos, listGithubRepoFiles } from '../../api/client'
  import { dirOf, humanSize } from '../../github/repo-files'

  /** `repoPick` = full_name del repo elegido; `files` = rutas marcadas. */
  let { repoPick = $bindable(''), files = $bindable([]), onRepo = () => {} } = $props()

  let loading = $state(true)
  let connected = $state(false)
  let username = $state('')
  let repos = $state([])
  let error = $state('')

  let open = $state(false)
  let view = $state('repos') // 'repos' | 'files'
  let repoQuery = $state('')
  let fileQuery = $state('')

  let repoFiles = $state([])
  let filesFor = $state('')
  let filesLoading = $state(false)
  let truncated = $state(false)

  const selected = $derived(repos.find((r) => r.full_name === repoPick) ?? null)

  const reposFiltered = $derived.by(() => {
    const q = repoQuery.trim().toLowerCase()
    if (!q) return repos
    return repos.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q) ||
        (r.language ?? '').toLowerCase().includes(q),
    )
  })

  const filesFiltered = $derived.by(() => {
    const q = fileQuery.trim().toLowerCase()
    if (!q) return repoFiles
    return repoFiles.filter((f) => f.path.toLowerCase().includes(q))
  })

  async function load() {
    loading = true
    error = ''
    try {
      const st = await getGithubState().catch(() => ({ username: '', connected: false }))
      username = st.username
      connected = st.connected
      if (!st.connected) {
        repos = []
        return
      }
      repos = await listGithubRepos()
    } catch (e) {
      error = e.message || 'No se pudieron cargar tus repositorios'
    } finally {
      loading = false
    }
  }

  onMount(load)

  async function pickRepo(r) {
    if (repoPick !== r.full_name) {
      files = [] // los archivos eran de otro repo
      repoFiles = []
      filesFor = ''
    }
    repoPick = r.full_name
    onRepo(r)
    repoQuery = ''
    view = 'files'
    fileQuery = ''
    if (filesFor !== r.full_name) {
      filesLoading = true
      error = ''
      try {
        const [owner, repo] = r.full_name.split('/')
        const data = await listGithubRepoFiles(owner, repo)
        repoFiles = data.files
        truncated = data.truncated
      } catch (e) {
        repoFiles = []
        error = e.message || 'No se pudieron listar los archivos'
      } finally {
        filesFor = r.full_name
        filesLoading = false
      }
    }
  }

  /** Marca/desmarca: el contenido se trae al guardar la evidencia. */
  function toggleFile(f) {
    files = files.includes(f.path) ? files.filter((p) => p !== f.path) : [...files, f.path]
  }

  const allPicked = $derived(repoFiles.length > 0 && files.length === repoFiles.length)

  function toggleAll() {
    files = allPicked ? [] : repoFiles.map((f) => f.path)
  }

  function toggleOpen() {
    open = !open
    if (open) {
      view = 'repos'
      repoQuery = ''
    }
  }

  function reset() {
    repoPick = ''
    files = []
    repoFiles = []
    filesFor = ''
    open = false
    view = 'repos'
  }
</script>

<div class="gh">
  {#if loading}
    <div class="gh-state"><span class="spin" aria-hidden="true"></span>Cargando tus repositorios…</div>
  {:else if !connected}
    <div class="gh-state is-note">
      <span>Conecta GitHub desde <b>Tu perfil</b> para elegir un repositorio.</span>
    </div>
  {:else if repos.length === 0}
    <div class="gh-state is-note">
      <span>No hay repositorios visibles en {username ? `@${username}` : 'tu cuenta'}.</span>
    </div>
  {:else}
    <button type="button" class="gh-trigger" class:filled={Boolean(selected)} onclick={toggleOpen} aria-expanded={open}>
      <span class="gh-ic" aria-hidden="true">
        <Icon name={selected?.private ? 'lock' : 'book'} size={14} />
      </span>
      <span class="gh-txt">
        {#if selected}
          <span class="gh-name">{selected.name}</span>
          <span class="gh-sub">
            {files.length
              ? `${files.length} archivo${files.length === 1 ? '' : 's'} · ${selected.full_name}`
              : selected.full_name}
          </span>
        {:else}
          <span class="gh-ph">— Selecciona un repositorio —</span>
        {/if}
      </span>
      {#if selected?.language}<span class="gh-lang">{selected.language}</span>{/if}
      <span class="gh-chev" class:open><Icon name="chevron" size={14} /></span>
    </button>

    {#if open}
      <div class="gh-panel">
        <div class="gh-head">
          {#if view === 'files'}
            <button type="button" class="gh-back" onclick={() => { view = 'repos'; fileQuery = '' }}>
              <Icon name="arrow" size={12} /> Repositorios
            </button>
          {/if}
          <span class="gh-head-txt">
            {#if view === 'files'}
              <strong>{repoPick}</strong>
              <em>{filesLoading ? 'leyendo…' : `${repoFiles.length}${truncated ? '+' : ''} archivos`}</em>
            {:else}
              <strong>{selected ? 'Cambiar de repositorio' : 'Repositorios'}</strong>
              <em>{repos.length} disponibles</em>
            {/if}
          </span>
        </div>

        {#if view === 'repos'}
          <label class="gh-search">
            <Icon name="search" size={13} />
            <input bind:value={repoQuery} type="text" placeholder="Buscar repositorio…" aria-label="Buscar repositorio" />
            {#if repoQuery.trim()}<span class="gh-count">{reposFiltered.length}/{repos.length}</span>{/if}
          </label>

          <ul class="gh-list" aria-label="Tus repositorios">
            {#each reposFiltered as r (r.full_name)}
              <li>
                <button
                  type="button"
                  class="gh-item"
                  class:selected={repoPick === r.full_name}
                  onclick={() => pickRepo(r)}
                  aria-pressed={repoPick === r.full_name}
                >
                  <span class="gh-item-ic" aria-hidden="true"><Icon name={r.private ? 'lock' : 'book'} size={13} /></span>
                  <span class="gh-item-txt">
                    <span class="gh-item-name">
                      {r.name}
                      {#if r.private}<span class="gh-tag">privado</span>{/if}
                      {#if repoPick === r.full_name}<span class="gh-tag is-ok">elegido</span>{/if}
                    </span>
                    {#if r.description}<span class="gh-item-desc">{r.description}</span>{/if}
                  </span>
                  {#if r.language}<span class="gh-item-meta">{r.language}</span>{/if}
                </button>
              </li>
            {:else}
              <li class="gh-empty">Sin resultados para «{repoQuery.trim()}»</li>
            {/each}
          </ul>
        {:else}
          <label class="gh-search">
            <Icon name="search" size={13} />
            <input bind:value={fileQuery} type="text" placeholder="Buscar archivo… (README.md, src/index.js)" aria-label="Buscar archivo del repositorio" />
            {#if fileQuery.trim()}<span class="gh-count">{filesFiltered.length}/{repoFiles.length}</span>{/if}
          </label>

          {#if filesLoading}
            <div class="gh-state"><span class="spin" aria-hidden="true"></span>Leyendo archivos del proyecto…</div>
          {:else if repoFiles.length === 0}
            <div class="gh-empty">No pudimos leer los archivos de este repositorio.</div>
          {:else}
            <ul class="gh-list" aria-label="Archivos del repositorio">
              <li>
                <button type="button" class="gh-item is-all" onclick={toggleAll} aria-pressed={allPicked}>
                  <span class="gh-check" class:on={allPicked} aria-hidden="true"><Icon name="check" size={11} /></span>
                  <span class="gh-item-txt"><span class="gh-item-name">{allPicked ? 'Quitar todos' : 'Seleccionar todos'}</span></span>
                  <span class="gh-item-meta">{repoFiles.length}</span>
                </button>
              </li>
              {#each filesFiltered as f (f.path)}
                <li>
                  <button
                    type="button"
                    class="gh-item"
                    class:selected={files.includes(f.path)}
                    onclick={() => toggleFile(f)}
                    aria-pressed={files.includes(f.path)}
                  >
                    <span class="gh-check" class:on={files.includes(f.path)} aria-hidden="true"><Icon name="check" size={11} /></span>
                    <span class="gh-item-txt">
                      <span class="gh-item-name">{f.name}</span>
                      {#if dirOf(f.path)}<span class="gh-item-desc">{dirOf(f.path)}</span>{/if}
                    </span>
                    <span class="gh-item-meta">{humanSize(f.size)}</span>
                  </button>
                </li>
              {:else}
                <li class="gh-empty">Sin resultados para «{fileQuery.trim()}»</li>
              {/each}
            </ul>
          {/if}
        {/if}
      </div>
    {/if}

    <div class="gh-foot">
      {#if username}<span>Conectado como <b>@{username}</b></span>{/if}
      {#if repoPick || files.length}
        <button type="button" class="gh-reset" onclick={reset}>Quitar selección</button>
      {/if}
    </div>
  {/if}

  {#if error}<p class="gh-error" role="alert">{error}</p>{/if}
</div>

<style>
  .gh {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .gh-state {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 13px 14px;
    border: 1px dashed rgba(23, 19, 31, 0.16);
    border-radius: 12px;
    background: rgba(124, 58, 237, 0.03);
    font-size: 0.82rem;
    color: var(--m-text-2, #4a4358);
  }

  .gh-trigger {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 52px;
    padding: 0 13px;
    border: 1px solid rgba(23, 19, 31, 0.14);
    border-radius: 12px;
    background: #fff;
    color: var(--ink, #17131f);
    font-family: inherit;
    font-size: 0.9rem;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .gh-trigger:hover {
    border-color: rgba(91, 33, 182, 0.3);
  }

  .gh-trigger:focus-visible {
    outline: none;
    border-color: var(--m-violet, #7c3aed);
    box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.14);
  }

  .gh-trigger.filled {
    border-color: rgba(91, 33, 182, 0.28);
  }

  .gh-ic {
    display: grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    border-radius: 9px;
    background: rgba(124, 58, 237, 0.08);
    color: var(--m-violet, #7c3aed);
  }

  .gh-txt {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    line-height: 1.2;
  }

  .gh-name {
    overflow: hidden;
    font-size: 0.9rem;
    font-weight: 620;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .gh-sub {
    margin-top: 2px;
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: 0.66rem;
    color: var(--m-text-3, #8a8398);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .gh-ph {
    font-size: 0.88rem;
    color: var(--m-text-3, #8a8398);
  }

  .gh-lang,
  .gh-count {
    flex: none;
    font-family: var(--font-mono);
    font-size: 0.64rem;
    color: var(--m-text-3, #8a8398);
    white-space: nowrap;
  }

  .gh-chev {
    display: grid;
    place-items: center;
    flex: none;
    color: var(--m-text-3, #8a8398);
    transition: transform 0.2s ease;
  }

  .gh-chev.open {
    transform: rotate(180deg);
  }

  .gh-panel {
    padding: 9px;
    border: 1px solid rgba(23, 19, 31, 0.1);
    border-radius: 14px;
    background: #fff;
    box-shadow: 0 12px 28px -22px rgba(23, 19, 31, 0.5);
    animation: gh-in 0.16s cubic-bezier(0.16, 1, 0.3, 1);
  }

  @keyframes gh-in {
    from {
      opacity: 0;
      transform: translateY(-3px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  .gh-head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 1px 3px 8px;
  }

  .gh-back {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: none;
    height: 27px;
    padding: 0 9px 0 6px;
    border: 1px solid rgba(23, 19, 31, 0.13);
    border-radius: 8px;
    background: transparent;
    color: var(--m-text-2, #4a4358);
    font-family: inherit;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
  }

  .gh-back :global(svg) {
    transform: rotate(180deg);
  }

  .gh-back:hover {
    border-color: rgba(91, 33, 182, 0.25);
    color: var(--m-violet, #7c3aed);
  }

  .gh-head-txt {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
  }

  .gh-head-txt strong {
    min-width: 0;
    overflow: hidden;
    font-size: 0.78rem;
    font-weight: 650;
    color: var(--ink, #17131f);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .gh-head-txt em {
    flex: none;
    font-family: var(--font-mono);
    font-size: 0.6rem;
    font-style: normal;
    color: var(--m-text-3, #8a8398);
  }

  .gh-search {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 36px;
    padding: 0 10px;
    margin-bottom: 6px;
    border: 1px solid rgba(23, 19, 31, 0.1);
    border-radius: 10px;
    background: #fbfaf7;
    color: var(--m-text-3, #8a8398);
  }

  .gh-search:focus-within {
    border-color: rgba(124, 58, 237, 0.35);
    background: #fff;
  }

  .gh-search input {
    flex: 1;
    min-width: 0;
    height: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
    color: var(--ink, #17131f);
    font-family: inherit;
    font-size: 0.82rem;
    outline: none;
  }

  .gh-list {
    max-height: 232px;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
    scrollbar-width: thin;
  }

  .gh-item {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    padding: 8px 9px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: inherit;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: background 0.12s ease;
  }

  .gh-item:hover {
    background: rgba(91, 33, 182, 0.055);
  }

  .gh-item.selected {
    background: rgba(124, 58, 237, 0.08);
  }

  .gh-item-ic {
    display: grid;
    place-items: center;
    flex: none;
    width: 29px;
    height: 29px;
    border-radius: 8px;
    background: rgba(23, 19, 31, 0.05);
    color: var(--m-text-2, #4a4358);
  }

  .gh-item.selected .gh-item-ic {
    background: rgba(124, 58, 237, 0.14);
    color: var(--m-violet, #7c3aed);
  }

  .gh-item-txt {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .gh-item-name {
    overflow: hidden;
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--ink, #17131f);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .gh-item-desc {
    overflow: hidden;
    font-size: 0.7rem;
    color: var(--m-text-3, #8a8398);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .gh-item-meta {
    flex: none;
    font-family: var(--font-mono);
    font-size: 0.62rem;
    color: var(--m-text-3, #8a8398);
    white-space: nowrap;
  }

  .gh-tag {
    margin-left: 6px;
    padding: 1px 5px;
    border: 1px solid rgba(146, 104, 20, 0.3);
    border-radius: 999px;
    font-family: var(--font-mono);
    font-size: 0.55rem;
    font-weight: 500;
    letter-spacing: 0.04em;
    color: #926814;
    vertical-align: 1px;
  }

  .gh-tag.is-ok {
    border-color: rgba(91, 33, 182, 0.3);
    background: rgba(124, 58, 237, 0.08);
    color: var(--m-violet, #7c3aed);
  }

  .gh-check {
    display: grid;
    place-items: center;
    flex: none;
    width: 16px;
    height: 16px;
    border: 1px solid rgba(23, 19, 31, 0.24);
    border-radius: 5px;
    background: #fff;
    color: transparent;
    transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
  }

  .gh-check.on {
    border-color: var(--m-violet, #7c3aed);
    background: var(--m-violet, #7c3aed);
    color: #fff;
  }

  .gh-item.is-all {
    margin-bottom: 4px;
    border-bottom: 1px solid rgba(23, 19, 31, 0.08);
    border-radius: 9px 9px 0 0;
  }

  .gh-empty {
    padding: 16px 10px;
    border-radius: 9px;
    font-size: 0.8rem;
    color: var(--m-text-3, #8a8398);
    text-align: center;
  }

  .gh-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 0.74rem;
    color: var(--m-text-3, #8a8398);
  }

  .gh-foot b {
    font-family: var(--font-mono);
    color: var(--m-text-2, #4a4358);
  }

  .gh-reset {
    flex: none;
    padding: 3px 8px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--m-text-3, #8a8398);
    font-family: inherit;
    font-size: 0.74rem;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .gh-reset:hover {
    color: var(--m-violet, #7c3aed);
  }

  .gh-error {
    margin: 0;
    font-size: 0.78rem;
    color: #b42318;
  }

  .spin {
    width: 15px;
    height: 15px;
    flex: none;
    border: 2px solid rgba(23, 19, 31, 0.15);
    border-top-color: var(--m-violet, #7c3aed);
    border-radius: 50%;
    animation: gh-spin 0.8s linear infinite;
  }

  @keyframes gh-spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .gh-panel {
      animation: none;
    }

    .spin {
      animation: none;
    }
  }
</style>
