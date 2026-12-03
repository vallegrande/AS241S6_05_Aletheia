<script>
  /**
   * DashboardSection — retrato compacto de la identidad profesional.
   *
   * Una sola pantalla: identidad → cuatro cifras disjuntas → actividad,
   * atajos, últimas evidencias y registro on-chain. La sección mide
   * exactamente el alto disponible del viewport (header + paddings del
   * panel incluidos), así que el dashboard nunca genera scroll de página.
   *
   * Las listas usan PAGINACIÓN (4 filas por página) en lugar de scroll:
   * todo el registro queda a un clic, la pantalla nunca se desborda.
   *
   * Tema "Taller de la Verdad": tarjetas de papel, tinta, violeta de
   * marca. Números y hashes en Geist Mono; lectura en Geist Sans.
   */
  import { onMount } from 'svelte'
  import { listEvidences, listTransactions, getProfile } from '../../api/client'
  import { auth } from '../../stores/auth'
  import { getTxUrl, prettyNetwork } from '../../web3/chains'
  import { PROOF_REGISTRY_ADDRESS } from '../../web3/proof-registry'
  import { requestOpenProfileModal, requestOpenEvidenceForm, requestOpenModule } from '../../stores/panelBus'
  import { fade } from 'svelte/transition'
  import Icon from '../Icon.svelte'
  import StatusMessage from '../dapp/StatusMessage.svelte'
  import SkeletonDashboard from './SkeletonDashboard.svelte'

  const user = $derived($auth.user)
  const initial = $derived((user?.displayName ?? user?.email ?? 'A').trim().charAt(0).toUpperCase())

  let loading = $state(true)
  let error = $state('')
  let evidences = $state([])
  let txs = $state([])
  let profile = $state(null)

  /* ---------------- cifras base (disjuntas) ----------------
     total = certificadas + por certificar + sin huella.
     Así ningún KPI repite el número de otro. */
  const total = $derived(evidences.length)
  const onchain = $derived(evidences.filter((e) => e.cert_status === 'onchain').length)
  const ready = $derived(evidences.filter((e) => e.cert_status === 'hashed').length)
  const pending = $derived(total - onchain - ready)
  const files = $derived(evidences.reduce((n, e) => n + (e.file_count ?? (e.has_file ? 1 : 0)), 0))

  const firstName = $derived((profile?.nombre || user?.displayName || 'tu perfil').trim().split(/\s+/)[0])

  const profileComplete = $derived.by(() => {
    const p = profile || {}
    return Boolean(p.nombre && p.titulo && p.bio && p.links && Object.keys(p.links).length)
  })

  /* ---------------- este mes ---------------- */
  const now = new Date()
  const monthKey = (d) => `${d.getFullYear()}-${d.getMonth()}`
  const thisMonth = monthKey(now)
  const evThisMonth = $derived(evidences.filter((e) => e.created_at && monthKey(new Date(e.created_at)) === thisMonth).length)
  const txThisMonth = $derived(txs.filter((t) => t.created_at && monthKey(new Date(t.created_at)) === thisMonth).length)

  /* ---------------- cinta de auditoría ----------------
     Un segmento por evidencia, en el borde inferior de la barra de
     identidad: verde = on-chain, violeta = con huella, tinta clara =
     sin huella. */
  const tape = $derived(
    [...evidences]
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .map((e) => ({
        id: e.id,
        title: e.titulo,
        state: e.cert_status === 'onchain' ? 'ok' : e.cert_status === 'hashed' ? 'hue' : 'dim',
      })),
  )

  /* ---------------- actividad: 12 meses ---------------- */
  const monthly = $derived.by(() => {
    const buckets = []
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      buckets.push({
        key: monthKey(d),
        label: d.toLocaleDateString('es-PE', { month: 'short' }).replace('.', ''),
        n: 0,
        k: 0,
      })
    }
    const idx = Object.fromEntries(buckets.map((b, i) => [b.key, i]))
    for (const e of evidences) {
      if (!e.created_at) continue
      const k = monthKey(new Date(e.created_at))
      if (k in idx) buckets[idx[k]].n++
    }
    for (const t of txs) {
      if (!t.created_at) continue
      const k = monthKey(new Date(t.created_at))
      if (k in idx) buckets[idx[k]].k++
    }
    return buckets
  })
  const monthMax = $derived(Math.max(1, ...monthly.map((b) => Math.max(b.n, b.k))))

  /* ---------------- paginación de las listas ----------------
     4 filas por página: las dos listas caben en su panel sin scroll
     y el dashboard completo sigue midiendo exactamente un viewport. */
  const PAGE_SIZE = 4
  let evPage = $state(0)
  let txPage = $state(0)

  const sortedEvidences = $derived(
    [...evidences].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
  )
  const evPages = $derived(Math.max(1, Math.ceil(sortedEvidences.length / PAGE_SIZE)))
  const evPageSafe = $derived(Math.min(evPage, evPages - 1))
  const recentEvidences = $derived(
    sortedEvidences.slice(evPageSafe * PAGE_SIZE, evPageSafe * PAGE_SIZE + PAGE_SIZE),
  )

  const txPages = $derived(Math.max(1, Math.ceil(txs.length / PAGE_SIZE)))
  const txPageSafe = $derived(Math.min(txPage, txPages - 1))
  const recentTxs = $derived(txs.slice(txPageSafe * PAGE_SIZE, txPageSafe * PAGE_SIZE + PAGE_SIZE))

  /* ---------------- KPIs: partición exacta de las evidencias ---------------- */
  const kpis = $derived([
    {
      key: 'all',
      label: 'Evidencias',
      value: total,
      hint: total === 0 ? 'empieza tu vitrina' : evThisMonth ? `${evThisMonth} nueva${evThisMonth === 1 ? '' : 's'} este mes` : 'sin altas este mes',
      icon: 'layers',
      tone: 'violet',
    },
    {
      key: 'cert',
      label: 'Certificadas',
      value: onchain,
      hint: onchain ? 'sello público verificable' : 'aún sin sellar',
      icon: 'badge-check',
      tone: 'mint',
    },
    {
      key: 'ready',
      label: 'Por certificar',
      value: ready,
      hint: ready ? 'huella lista, falta sellar' : 'nada en cola',
      icon: 'stamp',
      tone: 'cyan',
    },
    {
      key: 'raw',
      label: 'Sin huella',
      value: pending,
      hint: pending ? 'falta generar la huella' : 'todo con huella',
      icon: 'file',
      tone: 'amber',
    },
  ])

  /* ---------------- atajos ---------------- */
  const quickActions = [
    { key: 'new', label: 'Nueva evidencia', hint: 'Añade un logro', icon: 'file-plus', tone: 'violet', run: requestOpenEvidenceForm },
    { key: 'cert', label: 'Sellar', hint: 'Hazlo público', icon: 'badge-check', tone: 'mint', run: () => requestOpenModule('certificados') },
    { key: 'send', label: 'Transferir', hint: 'Mueve fondos', icon: 'send', tone: 'cyan', run: () => requestOpenModule('enviar') },
    { key: 'hist', label: 'Historial', hint: 'Revisa tus movimientos', icon: 'history', tone: 'rose', run: () => requestOpenModule('historial') },
  ]

  const TIPOS = {
    proyecto: { label: 'Proyecto', icon: 'code' },
    certificacion: { label: 'Certificación', icon: 'award' },
    logro: { label: 'Logro', icon: 'sparkle' },
    portafolio: { label: 'Portafolio', icon: 'image' },
  }
  const tipoMeta = (t) => TIPOS[t] ?? { label: t, icon: 'file' }

  const estadoMeta = (e) =>
    e.cert_status === 'onchain'
      ? { key: 'onchain', label: 'Sellada' }
      : e.cert_status === 'hashed'
        ? { key: 'hashed', label: 'Con huella' }
        : { key: 'pending', label: 'Sin huella' }

  onMount(async () => {
    try {
      const [evs, prof, t] = await Promise.allSettled([listEvidences(), getProfile(), listTransactions()])
      if (evs.status === 'fulfilled') evidences = evs.value
      else throw evs.reason
      if (prof.status === 'fulfilled') profile = prof.value
      if (t.status === 'fulfilled') txs = t.value
    } catch (e) {
      error = e.message || 'No se pudo cargar el dashboard'
    } finally {
      loading = false
    }
  })

  const short = (h) => (h ? `${h.slice(0, 8)}…${h.slice(-6)}` : '—')
  const fmtDate = (iso) => new Date(iso).toLocaleDateString('es', { day: '2-digit', month: 'short' })
</script>

<section class="db" aria-label="Resumen">
  {#if loading}
    <SkeletonDashboard />
  {:else if error}
    <div class="db-error"><StatusMessage tone="error" message={error} /></div>
  {:else}
    <div class="db-wrap" in:fade={{ duration: 240 }}>
      <!-- ============ identidad ============ -->
      <article class="db-ident m-card">
        <div class="db-ident-main">
          <span class="db-avatar">
            {#if user?.photoURL}
              <img src={user.photoURL} alt="" referrerpolicy="no-referrer" />
            {:else}
              <span aria-hidden="true">{initial}</span>
            {/if}
            <i class="db-avatar-dot" title="Sesión verificada con Google"><Icon name="check" size={9} /></i>
          </span>

          <div class="db-ident-copy">
            <div class="db-ident-line">
              <h2>Hola, {firstName}</h2>
              <span class="db-profile-chip" class:is-done={profileComplete}>
                <Icon name={profileComplete ? 'check' : 'edit'} size={10} />
                {profileComplete ? 'Perfil completo' : 'Perfil en borrador'}
              </span>
            </div>
            <p class="db-ident-sub">
              {profile?.titulo || (profileComplete ? 'Identidad profesional verificable' : 'Añade tu título profesional para presentarte mejor.')}
              {#if files > 0}
                <span class="db-ident-sep" aria-hidden="true">·</span>
                {files} archivo{files === 1 ? '' : 's'} protegido{files === 1 ? '' : 's'}
              {/if}
            </p>
          </div>
        </div>

        <div class="db-ident-actions">
          <button type="button" class="m-btn is-sm" onclick={requestOpenProfileModal}>
            <Icon name="user" size={13} /> Editar perfil
          </button>
          <button type="button" class="m-btn is-primary is-sm" onclick={requestOpenEvidenceForm}>
            <Icon name="plus" size={13} /> Nueva evidencia
          </button>
        </div>

        {#if tape.length > 0}
          <div
            class="db-tape"
            role="img"
            aria-label={`Estado de ${total} evidencias: ${onchain} selladas, ${ready} con huella y ${pending} sin huella`}
          >
            {#each tape as t (t.id)}
              <span class="db-tick {t.state}" title={t.title}></span>
            {/each}
          </div>
        {/if}
      </article>

      <!-- ============ cifras ============ -->
      <div class="db-kpis">
        {#each kpis as k (k.key)}
          <article class="db-kpi m-card" data-tone={k.tone}>
            <div class="db-kpi-top">
              <span class="db-kpi-label">{k.label}</span>
              <span class="db-kpi-ic"><Icon name={k.icon} size={14} /></span>
            </div>
            <p class="db-kpi-value">{k.value}</p>
            <p class="db-kpi-hint">{k.hint}</p>
          </article>
        {/each}
      </div>

      <!-- ============ paneles ============ -->
      <div class="db-grid">
        <!-- actividad -->
        <article class="db-panel m-card db-activity">
          <header class="db-panel-head">
            <div>
              <h3>Actividad</h3>
              <p>Últimos 12 meses</p>
            </div>
            {#if total > 0}
              <p class="db-panel-side"><b>{evThisMonth}</b> evidencia{evThisMonth === 1 ? '' : 's'} · <b>{txThisMonth}</b> sello{txThisMonth === 1 ? '' : 's'} <span>este mes</span></p>
            {/if}
          </header>

          {#if total === 0}
            <div class="db-empty">
              <span class="db-empty-ic"><Icon name="sparkle" size={17} /></span>
              <p>Tu actividad aparecerá aquí en cuanto crees tu primera evidencia.</p>
              <button type="button" class="db-empty-btn" onclick={requestOpenEvidenceForm}>
                Crear evidencia <Icon name="arrow" size={12} />
              </button>
            </div>
          {:else}
            <div
              class="db-plot"
              role="img"
              aria-label={`Evidencias creadas y sellos públicos por mes, últimos 12 meses. Este mes: ${evThisMonth} evidencias y ${txThisMonth} sellos.`}
            >
              <div class="db-plot-lines" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
              <div class="db-cols">
                {#each monthly as m (m.key)}
                  <div class="db-col" title={`${m.label}: ${m.n} evidencia${m.n === 1 ? '' : 's'}, ${m.k} sello${m.k === 1 ? '' : 's'} público${m.k === 1 ? '' : 's'}`}>
                    <div class="db-col-bars">
                      <span class="db-bar ev" style:height={`${(m.n / monthMax) * 100}%`}></span>
                      <span class="db-bar tx" style:height={`${(m.k / monthMax) * 100}%`}></span>
                    </div>
                    <span class="db-col-lbl" class:is-now={m.key === thisMonth}>{m.label}</span>
                  </div>
                {/each}
              </div>
            </div>
            <footer class="db-legend">
              <span><i class="db-dot ev"></i>Evidencias</span>
              <span><i class="db-dot tx"></i>Sellos públicos</span>
            </footer>
          {/if}
        </article>

        <!-- atajos -->
        <article class="db-panel m-card db-quick">
          <header class="db-panel-head">
            <div>
              <h3>Acciones rápidas</h3>
              <p>Todo a un clic</p>
            </div>
          </header>

          <div class="db-quick-grid">
            {#each quickActions as q (q.key)}
              <button type="button" class="db-quick-btn" data-tone={q.tone} onclick={q.run}>
                <span class="db-quick-ic"><Icon name={q.icon} size={15} /></span>
                <span class="db-quick-copy">
                  <b>{q.label}</b>
                  <small>{q.hint}</small>
                </span>
              </button>
            {/each}
          </div>
        </article>

        <!-- últimas evidencias -->
        <article class="db-panel m-card">
          <header class="db-panel-head">
            <div>
              <h3>Últimas evidencias</h3>
              <p>{total} en tu vitrina</p>
            </div>
            {#if total > 0}
              <button type="button" class="db-panel-link" onclick={() => requestOpenModule('evidencias')}>
                Ver todas <Icon name="arrow" size={11} />
              </button>
            {/if}
          </header>

          {#if recentEvidences.length === 0}
            <div class="db-empty">
              <span class="db-empty-ic"><Icon name="file" size={17} /></span>
              <p>Tu vitrina está vacía. Cada logro deja una huella verificable.</p>
              <button type="button" class="db-empty-btn" onclick={requestOpenEvidenceForm}>
                Crear la primera <Icon name="arrow" size={12} />
              </button>
            </div>
          {:else}
            <ul class="db-list">
              {#each recentEvidences as e (e.id)}
                {@const tm = tipoMeta(e.tipo)}
                {@const em = estadoMeta(e)}
                <li class="db-list-row">
                  <span class="db-type-ic" data-tipo={e.tipo}><Icon name={tm.icon} size={14} /></span>
                  <div class="db-list-main">
                    <p class="db-list-title" title={e.titulo}>{e.titulo}</p>
                    <p class="db-list-meta">{tm.label} · {fmtDate(e.created_at)}</p>
                  </div>
                  <span class="db-state" data-state={em.key}>{em.label}</span>
                </li>
              {/each}
            </ul>
            {#if evPages > 1}
              <footer class="db-pager" aria-label="Paginación de evidencias">
                <button
                  type="button"
                  class="db-pager-btn"
                  onclick={() => (evPage = Math.max(0, evPageSafe - 1))}
                  disabled={evPageSafe === 0}
                  aria-label="Página anterior de evidencias"
                >
                  <Icon name="arrow" size={11} />
                </button>
                <span class="db-pager-info"><b>{evPageSafe + 1}</b> / {evPages}</span>
                <button
                  type="button"
                  class="db-pager-btn"
                  onclick={() => (evPage = Math.min(evPages - 1, evPageSafe + 1))}
                  disabled={evPageSafe >= evPages - 1}
                  aria-label="Página siguiente de evidencias"
                >
                  <Icon name="arrow" size={11} />
                </button>
              </footer>
            {/if}
          {/if}
        </article>

        <!-- registro público -->
        <article class="db-panel m-card">
          <header class="db-panel-head">
            <div>
              <h3>Registro público</h3>
              <p>{txs.length} sello{txs.length === 1 ? '' : 's'} firmado{txs.length === 1 ? '' : 's'}</p>
            </div>
            {#if txs.length > 0}
              <button type="button" class="db-panel-link" onclick={() => requestOpenModule('historial')}>
                Historial <Icon name="arrow" size={11} />
              </button>
            {/if}
          </header>

          {#if !PROOF_REGISTRY_ADDRESS}
            <p class="db-note"><Icon name="warning" size={12} /> Sellado público no disponible</p>
          {/if}

          {#if recentTxs.length === 0}
            <div class="db-empty">
              <span class="db-empty-ic"><Icon name="blocks" size={17} /></span>
              <p>Sin registros todavía. Sella una evidencia para que quede verificable.</p>
              <button type="button" class="db-empty-btn" onclick={() => requestOpenModule('certificados')}>
                Sellar evidencias <Icon name="arrow" size={12} />
              </button>
            </div>
          {:else}
            <ul class="db-list">
              {#each recentTxs as t (t.id)}
                <li class="db-list-row">
                  <span class="db-type-ic is-chain"><Icon name="blocks" size={14} /></span>
                  <div class="db-list-main">
                    <p class="db-list-title" title={t.titulo}>{t.titulo}</p>
                    <p class="db-list-meta">{prettyNetwork('', t.chain_id)} · {fmtDate(t.created_at)}</p>
                  </div>
                  {#if getTxUrl(t.chain_id, t.tx_hash)}
                    <a class="db-hash" href={getTxUrl(t.chain_id, t.tx_hash)} target="_blank" rel="noopener noreferrer" title={t.tx_hash}>
                      {short(t.tx_hash)} <Icon name="external" size={10} />
                    </a>
                  {:else}
                    <span class="db-hash">{short(t.tx_hash)}</span>
                  {/if}
                </li>
              {/each}
            </ul>
            {#if txPages > 1}
              <footer class="db-pager" aria-label="Paginación de sellos">
                <button
                  type="button"
                  class="db-pager-btn"
                  onclick={() => (txPage = Math.max(0, txPageSafe - 1))}
                  disabled={txPageSafe === 0}
                  aria-label="Página anterior de sellos"
                >
                  <Icon name="arrow" size={11} />
                </button>
                <span class="db-pager-info"><b>{txPageSafe + 1}</b> / {txPages}</span>
                <button
                  type="button"
                  class="db-pager-btn"
                  onclick={() => (txPage = Math.min(txPages - 1, txPageSafe + 1))}
                  disabled={txPageSafe >= txPages - 1}
                  aria-label="Página siguiente de sellos"
                >
                  <Icon name="arrow" size={11} />
                </button>
              </footer>
            {/if}
          {/if}
        </article>
      </div>
    </div>
  {/if}
</section>

<style>
  .db {
    /* ---- paleta papel (mismos tokens que la landing) ---- */
    --db-ok: var(--ok, #0f9d6c);
    --db-violet: var(--vio-600, #7c3aed);
    --db-violet-2: var(--vio-700, #5b21b6);
    --db-cyan: #0e7490;
    --db-amber: var(--amber-deep, #b45309);
    --db-rose: #be123c;
    --db-ink: var(--m-text, #17131f);
    --db-ink-2: var(--m-text-2, #4a4358);
    --db-ink-3: var(--m-text-3, #857d96);
    --db-line: var(--m-line, rgba(23, 19, 31, 0.12));
    --db-line-2: var(--m-line-2, rgba(23, 19, 31, 0.22));
    --db-mono: var(--font-mono, 'Geist Mono', ui-monospace, monospace);
    --db-gap: 14px;
    --db-r: var(--m-r, 18px);

    /* el sistema (.dapp flex) le da la altura exacta: solo consume */
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .db-error {
    flex: 1;
    display: grid;
    place-items: center;
  }

  .db-wrap {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr);
    gap: var(--db-gap);
  }

  /* ============ barra de identidad ============ */
  .db-ident {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 68px;
    padding: 14px 20px 22px;
    overflow: hidden;
    border-radius: var(--db-r);
    background:
      radial-gradient(130% 190% at 100% 0%, rgba(124, 58, 237, 0.08) 0%, rgba(255, 255, 255, 0) 58%),
      var(--m-surface, #fff);
  }

  .db-ident-main {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    min-width: 0;
  }

  .db-avatar {
    position: relative;
    flex: none;
    width: 44px;
    height: 44px;
  }

  .db-avatar img,
  .db-avatar > span {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    object-fit: cover;
    border: 1px solid rgba(124, 58, 237, 0.2);
    background: linear-gradient(180deg, #faf6ff, #f0e8ff);
    font-family: var(--font-display);
    font-size: 1.05rem;
    font-weight: 650;
    color: var(--db-violet-2);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
  }

  .db-avatar-dot {
    position: absolute;
    right: -4px;
    bottom: -4px;
    display: grid;
    place-items: center;
    width: 17px;
    height: 17px;
    border: 2px solid #fff;
    border-radius: 50%;
    background: var(--db-ok);
    color: #fff;
    font-style: normal;
    box-shadow: 0 2px 6px rgba(15, 157, 108, 0.35);
  }

  .db-ident-copy {
    min-width: 0;
  }

  .db-ident-line {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .db-ident-line h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.02rem;
    font-weight: 650;
    line-height: 1.25;
    letter-spacing: -0.025em;
    color: var(--db-ink);
  }

  .db-profile-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 22px;
    padding: 0 9px;
    border: 1px solid transparent;
    border-radius: 999px;
    background: var(--m-violet-soft, #f3edff);
    color: var(--db-violet-2);
    font-family: var(--font-display);
    font-size: 0.62rem;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
    white-space: nowrap;
  }

  .db-profile-chip.is-done {
    background: var(--m-mint-soft, #e8f8f1);
    color: var(--db-ok);
  }

  .db-ident-sub {
    margin: 2px 0 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.72rem;
    color: var(--db-ink-3);
  }

  .db-ident-sep {
    padding: 0 5px;
    opacity: 0.45;
  }

  .db-ident-actions {
    display: flex;
    align-items: center;
    gap: 7px;
    flex: none;
  }

  /* cinta de auditoría: medidor de estado de las evidencias */
  .db-tape {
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

  .db-tick {
    flex: 1 1 0;
    min-width: 2px;
    border-radius: 0;
    background: rgba(23, 19, 31, 0.14);
    transition: filter 0.18s ease;
  }

  .db-tick:hover {
    filter: brightness(0.82);
  }

  .db-tick.ok {
    background: var(--db-ok);
  }

  .db-tick.hue {
    background: var(--db-violet);
  }

  .db-tick.dim {
    background: rgba(23, 19, 31, 0.18);
  }

  /* ============ KPIs: cuatro tarjetas suaves ============ */
  .db-kpis {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--db-gap);
  }

  .db-kpi {
    --tone: var(--db-violet-2);
    --tone-soft: var(--m-violet-soft, #f3edff);
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 16px 18px 15px;
    border-radius: var(--db-r);
    background: var(--m-surface, #fff);
    box-shadow: var(--m-shadow, 0 1px 2px rgba(23, 17, 40, 0.04));
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease,
      transform 0.2s ease;
  }

  .db-kpi:hover {
    transform: translateY(-2px);
    box-shadow: var(--m-shadow-lg);
  }

  .db-kpi[data-tone='mint'] {
    --tone: var(--db-ok);
    --tone-soft: var(--m-mint-soft, #e8f8f1);
  }

  .db-kpi[data-tone='cyan'] {
    --tone: var(--db-cyan);
    --tone-soft: var(--m-cyan-soft, #e6f6fa);
  }

  .db-kpi[data-tone='amber'] {
    --tone: var(--db-amber);
    --tone-soft: var(--m-amber-soft, #fdf4e5);
  }

  .db-kpi-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .db-kpi-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-display);
    font-size: 0.74rem;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
    color: var(--db-ink-3);
  }

  /* el icono vive en una ficha tintada por tono */
  .db-kpi-ic {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    flex: none;
    border-radius: 10px;
    background: var(--tone-soft);
    color: var(--tone);
  }

  .db-kpi-value {
    margin: 8px 0 0;
    font-family: var(--font-display);
    font-size: 2.05rem;
    font-weight: 650;
    line-height: 1;
    letter-spacing: -0.045em;
    color: var(--db-ink);
    font-variant-numeric: tabular-nums;
  }

  .db-kpi-hint {
    margin: 2px 0 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.7rem;
    color: var(--db-ink-3);
  }

  /* ============ grid de paneles ============ */
  /* fila 1 (actividad + atajos) absorbe el sobrante del viewport;
     fila 2 (listas) mide su contenido: con pocos datos no quedan
     tarjetas medio vacías */
  .db-grid {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    grid-template-rows: minmax(0, 1fr) auto;
    gap: var(--db-gap);
    min-height: 0;
  }

  .db-panel {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    min-height: 0;
    padding: 16px 18px;
    overflow: hidden;
    border-radius: var(--db-r);
  }

  .db-panel-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex: none;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--db-line);
  }

  .db-panel-head h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 0.98rem;
    font-weight: 650;
    line-height: 1.25;
    letter-spacing: -0.015em;
    color: var(--db-ink);
  }

  .db-panel-head p {
    margin: 2px 0 0;
    font-family: var(--font-display);
    font-size: 0.72rem;
    line-height: 1.4;
    text-transform: none;
    letter-spacing: 0;
    color: var(--db-ink-3);
  }

  .db-panel-side {
    flex: none;
    margin-top: 2px !important;
    font-family: var(--db-mono);
    font-size: 0.58rem !important;
    color: var(--db-ink-3);
    white-space: nowrap;
  }

  .db-panel-side b {
    font-weight: 500;
    color: var(--db-ink-2);
  }

  .db-panel-side span {
    color: var(--db-ink-3);
  }

  .db-panel-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: none;
    margin-top: 2px;
    padding: 4px 9px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--db-violet-2);
    font-family: var(--font-display);
    font-size: 0.68rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      background 0.16s ease,
      color 0.16s ease;
  }

  .db-panel-link:hover {
    background: var(--m-violet-soft, #f3edff);
    color: var(--db-violet);
  }

  /* ---- actividad ---- */
  .db-plot {
    position: relative;
    flex: 1;
    min-height: 80px;
    display: flex;
  }

  .db-plot-lines {
    position: absolute;
    inset: 0 0 18px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    pointer-events: none;
  }

  .db-plot-lines span {
    height: 1px;
    background: var(--db-line);
  }

  .db-cols {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 3px;
    width: 100%;
  }

  .db-col {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 4px;
    min-width: 0;
  }

  .db-col-bars {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 2px;
  }

  .db-bar {
    width: min(8px, 46%);
    border-radius: 999px;
    transition: height 0.45s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .db-bar.ev {
    background: linear-gradient(180deg, #a78bfa, #7c3aed);
  }

  .db-bar.tx {
    background: linear-gradient(180deg, #34d399, #0f9d6c);
  }

  .db-col-lbl {
    overflow: hidden;
    text-align: center;
    text-overflow: clip;
    white-space: nowrap;
    font-family: var(--db-mono);
    font-size: 0.52rem;
    line-height: 1.4;
    letter-spacing: 0.02em;
    color: var(--db-ink-3);
  }

  .db-col-lbl.is-now {
    color: var(--db-violet-2);
    font-weight: 500;
  }

  .db-legend {
    display: flex;
    align-items: center;
    gap: 14px;
    flex: none;
    font-size: 0.6rem;
    color: var(--db-ink-3);
  }

  .db-legend span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .db-dot {
    width: 5px;
    height: 5px;
    flex: none;
    border-radius: 50%;
  }

  .db-dot.ev {
    background: var(--db-violet);
  }

  .db-dot.tx {
    background: var(--db-ok);
  }

  /* ---- atajos ---- */
  .db-quick-grid {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }

  .db-quick-btn {
    --tone: var(--db-violet-2);
    --tone-bg: var(--m-violet-soft, #f3edff);
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 11px 12px;
    border: 1px solid var(--db-line);
    border-radius: 14px;
    background: #fdfcff;
    color: var(--db-ink);
    text-align: left;
    cursor: pointer;
    transition:
      border-color 0.16s ease,
      background 0.16s ease,
      box-shadow 0.16s ease,
      transform 0.16s ease;
  }

  .db-quick-btn[data-tone='mint'] {
    --tone: var(--db-ok);
    --tone-bg: var(--m-mint-soft, #e8f8f1);
  }

  .db-quick-btn[data-tone='cyan'] {
    --tone: var(--db-cyan);
    --tone-bg: var(--m-cyan-soft, #e6f6fa);
  }

  .db-quick-btn[data-tone='rose'] {
    --tone: var(--db-rose);
    --tone-bg: var(--m-rose-soft, #fdeef1);
  }

  .db-quick-btn:hover {
    border-color: rgba(124, 58, 237, 0.24);
    background: #fff;
    box-shadow: var(--m-shadow);
    transform: translateY(-1px);
  }

  .db-quick-btn:active {
    transform: translateY(0);
  }

  .db-quick-btn:focus-visible {
    outline: 2px solid var(--db-violet);
    outline-offset: 2px;
  }

  .db-quick-ic {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    flex: none;
    border: 0;
    border-radius: 10px;
    background: var(--tone-bg);
    color: var(--tone);
  }

  .db-quick-copy {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .db-quick-copy b {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.8rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--db-ink);
  }

  .db-quick-copy small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.66rem;
    line-height: 1.3;
    color: var(--db-ink-3);
  }

  /* ---- listas (paginadas: sin scroll) ---- */
  .db-list {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    list-style: none;
  }

  .db-list-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1 1 0;
    min-height: 37px;
    max-height: 60px;
    padding: 5px 8px;
    border-bottom: 0;
    border-radius: 11px;
    transition: background 0.16s ease;
  }

  .db-list-row:hover {
    background: var(--m-surface-soft, #f7f5fb);
  }

  .db-type-ic {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    flex: none;
    border: 0;
    border-radius: 9px;
    background: var(--m-violet-soft, #f3edff);
    color: var(--db-violet-2);
  }

  .db-type-ic[data-tipo='certificacion'] {
    background: var(--m-cyan-soft, #e6f6fa);
    color: var(--db-cyan);
  }

  .db-type-ic[data-tipo='logro'] {
    background: var(--m-mint-soft, #e8f8f1);
    color: var(--db-ok);
  }

  .db-type-ic[data-tipo='portafolio'] {
    background: var(--m-amber-soft, #fdf4e5);
    color: var(--db-amber);
  }

  .db-type-ic.is-chain {
    background: var(--m-mint-soft, #e8f8f1);
    color: var(--db-ok);
  }

  .db-list-main {
    flex: 1;
    min-width: 0;
  }

  .db-list-title {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1.35;
    color: var(--db-ink);
  }

  .db-list-meta {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.68rem;
    line-height: 1.35;
    color: var(--db-ink-2);
  }

  .db-state {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 22px;
    flex: none;
    padding: 0 9px;
    border: 1px solid transparent;
    border-radius: 999px;
    background: var(--m-surface-soft, #f7f5fb);
    color: var(--db-ink-3);
    font-family: var(--font-display);
    font-size: 0.64rem;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
    white-space: nowrap;
  }

  .db-state::before {
    content: '';
    width: 5px;
    height: 5px;
    flex: none;
    border-radius: 50%;
    background: currentColor;
  }

  .db-state[data-state='onchain'] {
    background: var(--m-mint-soft, #e8f8f1);
    color: var(--db-ok);
  }

  .db-state[data-state='hashed'] {
    background: var(--m-violet-soft, #f3edff);
    color: var(--db-violet-2);
  }

  .db-hash {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: none;
    max-width: 38%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--db-mono);
    font-size: 0.58rem;
    color: var(--db-violet-2);
    text-decoration: none;
    transition: color 0.15s ease;
  }

  a.db-hash:hover {
    color: var(--db-violet);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  /* ---- paginación ---- */
  .db-pager {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 7px;
    padding-top: 2px;
  }

  .db-pager-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    flex: none;
    padding: 0;
    border: 1px solid var(--db-line);
    border-radius: 8px;
    background: #fff;
    color: var(--db-ink-2);
    cursor: pointer;
    box-shadow: var(--m-shadow-sm);
    transition:
      border-color 0.16s ease,
      color 0.16s ease,
      background 0.16s ease,
      box-shadow 0.16s ease;
  }

  .db-pager-btn:hover:not(:disabled) {
    border-color: rgba(124, 58, 237, 0.35);
    background: var(--m-violet-soft, #f3edff);
    color: var(--db-violet-2);
    box-shadow: var(--m-shadow);
  }

  .db-pager-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .db-pager-btn:focus-visible {
    outline: 2px solid var(--db-violet);
    outline-offset: 2px;
  }

  /* la flecha del set apunta a la derecha: la primera controla mira a la izq. */
  .db-pager-btn:first-child :global(svg),
  .db-pager-btn[aria-label*='anterior'] :global(svg) {
    transform: scaleX(-1);
  }

  .db-pager-info {
    font-family: var(--db-mono);
    font-size: 0.58rem;
    letter-spacing: 0.04em;
    color: var(--db-ink-3);
    font-variant-numeric: tabular-nums;
  }

  .db-pager-info b {
    font-weight: 500;
    color: var(--db-ink);
  }

  /* ---- estados vacíos ---- */
  .db-empty {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    text-align: center;
  }

  .db-empty-ic {
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border: 1px solid rgba(124, 58, 237, 0.16);
    border-radius: 13px;
    background: var(--m-violet-soft, #f3edff);
    color: var(--db-violet-2);
  }

  .db-empty p {
    max-width: 36ch;
    margin: 0;
    font-size: 0.67rem;
    line-height: 1.45;
    color: var(--db-ink-3);
  }

  .db-empty-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--db-violet-2);
    font-family: var(--font-display);
    font-size: 0.65rem;
    font-weight: 600;
    cursor: pointer;
  }

  .db-empty-btn:hover {
    color: var(--db-violet);
  }

  .db-note {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: none;
    align-self: flex-start;
    margin: 0;
    padding: 4px 10px;
    border: 1px solid transparent;
    border-radius: 999px;
    background: var(--m-amber-soft, #fdf4e5);
    color: var(--db-amber);
    font-family: var(--font-display);
    font-size: 0.66rem;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
  }

  /* ============ ajustes de alto ============ */
  @media (max-height: 790px) and (min-width: 781px) {
    .db {
      --db-gap: 10px;
    }

    .db-ident {
      min-height: 60px;
      padding-block: 8px;
    }

    .db-avatar,
    .db-avatar img,
    .db-avatar > span {
      width: 38px;
      height: 38px;
    }

    .db-kpi {
      padding: 8px 12px 9px;
    }

    .db-kpi-value {
      font-size: 1.48rem;
    }

    .db-kpi-ic {
      width: 28px;
      height: 28px;
      border-radius: 9px;
    }

    .db-panel {
      gap: 6px;
      padding: 11px 13px;
    }

    .db-list-row {
      min-height: 33px;
    }

    .db-quick-copy small {
      display: none;
    }
  }

  /* ============ responsive ============ */
  @media (max-width: 1180px) {
    .db-panel-side {
      display: none;
    }
  }

  @media (max-width: 900px) {
    .db {
      /* en móvil el .dapp reduce su padding inferior; altura automática */
      flex: none;
      min-height: calc(100vh - var(--dapp-header-h, 72px) - 64px);
    }
  }

  /* Con el panel lateral oculto (1180px) y sin espacio para dos columnas de
     acciones, la tarjeta queda estrecha: bajo ~400px de hueco pasa a una
     columna, y la etiqueta se parte en dos líneas en vez de cortarse con
     puntos suspensivos. Nunca más de dos columnas (el diseño es 2×2). */
  @media (max-width: 1079.98px) {
    .db-quick-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-auto-rows: 1fr;
    }

    .db-quick-btn {
      align-items: flex-start;
      padding: 10px 11px;
    }

    .db-quick-copy b {
      overflow: visible;
      white-space: normal;
      overflow-wrap: break-word;
    }
  }

  @media (max-width: 399.98px) {
    .db-quick-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 780px) {
    .db {
      height: auto;
      min-height: 0;
    }

    .db-wrap {
      display: flex;
      flex-direction: column;
    }

    .db-kpis {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .db-grid {
      grid-template-columns: 1fr;
      grid-auto-rows: minmax(220px, auto);
    }

    .db-ident {
      flex-wrap: wrap;
      /* el pie de la tarjeta lleva la cinta de estado a 9px del borde: sin
         este aire extra, en móvil los botones (que pasan a fila propia)
         quedaban pegados a la cinta y esta parecía una raya suelta */
      padding: 12px 14px 30px;
    }

    .db-ident-actions {
      width: 100%;
      justify-content: flex-end;
    }

    .db-quick-grid {
      grid-auto-rows: minmax(62px, 1fr);
    }
    .db-panel {
      min-height: 220px;
    }

    /* en móvil la lista fluye y pagina igual (sin recorte de alto) */
    .db-list {
      overflow: visible;
    }

    .db-list-row {
      flex: none;
    }
  }

  @media (max-width: 520px) {
    .db-kpis {
      grid-template-columns: 1fr;
    }

    .db-ident-line h2 {
      font-size: 0.96rem;
    }

    .db-profile-chip {
      height: 18px;
    }

    .db-col:nth-child(even) .db-col-lbl {
      visibility: hidden;
    }

    .db-state {
      display: none;
    }

    .db-ident-actions {
      justify-content: stretch;
    }

    .db-ident-actions .m-btn {
      flex: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .db-bar,
    .db-tick,
    .db-quick-btn,
    .db-list-row,
    .db-hash {
      transition: none;
    }
  }
</style>
