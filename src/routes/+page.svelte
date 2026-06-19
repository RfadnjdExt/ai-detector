<script>
  // ── State ──────────────────────────────────────────────────────────
  let text    = $state('');
  let loading = $state(false);
  let result  = $state(null);
  let apiError = $state(null);

  // ── Derived ────────────────────────────────────────────────────────
  const wordCount  = $derived(text.trim() ? text.trim().split(/\s+/).length : 0);
  const charCount  = $derived(text.length);
  const ready      = $derived(text.trim().length >= 20);
  const canAnalyze = $derived(ready && !loading);

  const scoreColor = $derived(
    !result              ? null :
    result.ai_probability < 30 ? '#22c55e' :
    result.ai_probability < 60 ? '#f59e0b' : '#ef4444'
  );

  const verdict = $derived(
    !result ? '' :
    result.ai_probability < 30  ? '✓ Kemungkinan ditulis manusia' :
    result.ai_probability < 60  ? '⚠ Campuran manusia dan AI' :
    result.ai_probability >= 80 ? '✕ Sangat mungkin ditulis AI' :
                                  '✕ Kemungkinan besar AI'
  );

  const annotated = $derived(
    result ? buildAnnotated(text.trim(), result.patterns ?? []) : ''
  );

  // ── Actions ────────────────────────────────────────────────────────
  async function analyze() {
    if (!canAnalyze) return;
    loading  = true;
    apiError = null;
    result   = null;

    try {
      const res  = await fetch('/api/detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message ?? `Server error ${res.status}`);
      result = data;
    } catch (e) {
      apiError = e.message ?? 'Terjadi kesalahan.';
    } finally {
      loading = false;
    }
  }

  function onKeydown(e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) analyze();
  }

  // ── Helpers ────────────────────────────────────────────────────────
  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buildAnnotated(txt, patterns) {
    if (!patterns.length) return esc(txt).replace(/\n/g, '<br>');

    const hits = [];
    for (const p of patterns) {
      if (!p.text) continue;
      try {
        const re = new RegExp(p.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        let m;
        while ((m = re.exec(txt)) !== null) {
          hits.push({ s: m.index, e: m.index + m[0].length, o: m[0],
                      tp: p.type, r: p.reason ?? '', al: p.replacement ?? '' });
        }
      } catch { /* ignore bad regex */ }
    }

    hits.sort((a, b) => a.s - b.s);
    const kept = []; let le = 0;
    for (const h of hits) { if (h.s >= le) { kept.push(h); le = h.e; } }

    const CLS = { word_substitution: 'mark-sub', filler_phrase: 'mark-fill', formal_vocab: 'mark-form' };
    let html = '', li = 0;
    for (const h of kept) {
      html += esc(txt.slice(li, h.s)).replace(/\n/g, '<br>');
      const tip = h.r + (h.al ? ` → "${h.al}"` : '');
      html += `<mark class="${CLS[h.tp] ?? 'mark-form'}" title="${esc(tip)}">${esc(h.o)}</mark>`;
      li = h.e;
    }
    html += esc(txt.slice(li)).replace(/\n/g, '<br>');
    return html;
  }

  // Pattern type metadata
  const TYPE = {
    word_substitution: { label: 'Substitusi kata',  color: '#fbbf24', bg: 'rgba(251,191,36,.14)',  border: '#fbbf24' },
    filler_phrase:     { label: 'Frasa pengisi',    color: '#60a5fa', bg: 'rgba(96,165,250,.14)',  border: '#60a5fa' },
    formal_vocab:      { label: 'Kosakata formal',  color: '#f87171', bg: 'rgba(248,113,113,.14)', border: '#f87171' }
  };
</script>

<svelte:head><title>Detektor AI — Cek teks AI vs manusia</title></svelte:head>

<!-- ══ Header ══════════════════════════════════════════════════════════ -->
<header>
  <div class="header-inner">
    <span class="logo-icon">⚡</span>
    <div>
      <h1>Detektor Teks AI</h1>
      <p class="tagline">Identifikasi substitusi kata, frasa pengisi, dan kosakata khas AI</p>
    </div>
  </div>
</header>

<!-- ══ Main ════════════════════════════════════════════════════════════ -->
<main>
  <div class="layout">

    <!-- ── Left column ─────────────────────────────────────────── -->
    <section class="col-left">

      <!-- Input card -->
      <div class="card">
        <div class="card-head">
          <span class="card-label">INPUT TEKS</span>
          <span class="meta">{wordCount} kata · {charCount} karakter</span>
        </div>
        <div class="card-body">
          <textarea
            bind:value={text}
            onkeydown={onKeydown}
            rows="10"
            placeholder="Tempel teks di sini untuk dianalisis...&#10;&#10;Contoh: 'Furthermore, it is worth noting that this comprehensive approach enables us to effectively leverage existing resources to facilitate a more robust outcome...'"
          ></textarea>
          <div class="input-foot">
            <span class="hint" class:hint--ready={ready}>
              {#if !text.trim()}
                Minimal 20 karakter
              {:else if !ready}
                {20 - text.trim().length} karakter lagi
              {:else}
                ✓ Ctrl+Enter untuk analisis
              {/if}
            </span>
            <button class="btn-primary" onclick={analyze} disabled={!canAnalyze}>
              {#if loading}
                <span class="spinner" aria-hidden="true">↻</span> Menganalisis…
              {:else}
                ⚡ Analisis
              {/if}
            </button>
          </div>
        </div>
      </div>

      <!-- Annotated output (shown after analysis) -->
      {#if result}
        <div class="card" style="margin-top:12px">
          <div class="card-head">
            <span class="card-label">TEKS TERANOTASI</span>
            <div class="legend">
              <span class="leg-item" style="background:rgba(251,191,36,.14);color:#fbbf24">Substitusi kata</span>
              <span class="leg-item" style="background:rgba(96,165,250,.14);color:#60a5fa">Frasa pengisi</span>
              <span class="leg-item" style="background:rgba(248,113,113,.14);color:#f87171">Kosakata formal</span>
            </div>
          </div>
          <div class="card-body">
            <div class="annotated" role="region" aria-label="Teks teranotasi">
              {@html annotated}
            </div>
          </div>
        </div>
      {/if}
    </section>

    <!-- ── Right column ─────────────────────────────────────────── -->
    <aside class="col-right">
      <div class="card result-card">

        <!-- Empty state -->
        {#if !result && !loading && !apiError}
          <div class="state-empty">
            <span class="state-icon" aria-hidden="true">🔍</span>
            <p class="state-title">Belum ada analisis</p>
            <p class="state-sub">Tempel teks lalu klik <strong>Analisis</strong></p>
          </div>

        <!-- Skeleton loading -->
        {:else if loading}
          <div class="skel-wrap" aria-busy="true" aria-label="Memuat analisis...">
            <div class="skel" style="height:54px;width:44%"></div>
            <div class="skel" style="height:8px;margin-top:12px"></div>
            <div class="skel" style="height:14px;width:56%;margin-top:8px"></div>
            <div class="divider"></div>
            <div class="skel-grid">
              <div class="skel" style="height:72px"></div>
              <div class="skel" style="height:72px"></div>
              <div class="skel" style="height:72px"></div>
            </div>
            <div class="divider"></div>
            <div class="skel" style="height:11px;width:36%;margin-bottom:8px"></div>
            <div class="skel" style="height:72px"></div>
          </div>

        <!-- Error state -->
        {:else if apiError}
          <div class="state-error">
            <span class="state-icon" aria-hidden="true">⚠️</span>
            <p class="error-msg">{apiError}</p>
            <button class="btn-ghost" onclick={() => { apiError = null; analyze(); }}>
              Coba lagi
            </button>
          </div>

        <!-- Results -->
        {:else if result}
          <div class="result-inner">

            <!-- Score gauge -->
            <div class="score" style="color:{scoreColor}">{result.ai_probability}%</div>
            <div class="progress-track" role="progressbar"
                 aria-valuenow={result.ai_probability} aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill"
                   style="width:{result.ai_probability}%;background:{scoreColor}"></div>
            </div>
            <p class="verdict" style="color:{scoreColor}">{verdict}</p>

            <div class="divider"></div>

            <!-- Stats -->
            <p class="section-lbl">Pola terdeteksi</p>
            <div class="stats-grid">
              <div class="stat">
                <span class="stat-n" style="color:#fbbf24">
                  {result.indicators?.word_substitution_count ?? 0}
                </span>
                <span class="stat-l">Substitusi<br>kata</span>
              </div>
              <div class="stat">
                <span class="stat-n" style="color:#60a5fa">
                  {result.indicators?.filler_phrase_count ?? 0}
                </span>
                <span class="stat-l">Frasa<br>pengisi</span>
              </div>
              <div class="stat">
                <span class="stat-n" style="color:#f87171">
                  {result.indicators?.formal_vocab_count ?? 0}
                </span>
                <span class="stat-l">Kosakata<br>formal</span>
              </div>
            </div>

            <div class="divider"></div>

            <!-- Summary -->
            <p class="section-lbl">Ringkasan</p>
            <p class="summary">{result.summary}</p>

            <div class="divider"></div>

            <!-- Pattern list -->
            <p class="section-lbl">Detail pola</p>
            {#if result.patterns?.length}
              {#each result.patterns as p (p.text + p.type)}
                {@const t = TYPE[p.type] ?? TYPE.formal_vocab}
                <div class="pattern-item" style="border-left-color:{t.border}">
                  <div class="pat-top">
                    <code class="pat-word">"{p.text}"</code>
                    <span class="pat-badge" style="background:{t.bg};color:{t.color}">
                      {t.label}
                    </span>
                  </div>
                  {#if p.reason}
                    <p class="pat-reason">{p.reason}</p>
                  {/if}
                  {#if p.replacement}
                    <p class="pat-alt">💡 Ganti dengan: <em>"{p.replacement}"</em></p>
                  {/if}
                </div>
              {/each}
            {:else}
              <p class="no-patterns">Tidak ada pola signifikan yang terdeteksi.</p>
            {/if}

          </div>
        {/if}

      </div>
    </aside>

  </div>
</main>

<style>
  /* ── Header ──────────────────────────────────────── */
  header {
    border-bottom: 1px solid #1b2135;
    margin-bottom: 1.5rem;
  }
  .header-inner {
    max-width: 1100px;
    margin: 0 auto;
    padding: 1rem 1.25rem;
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .logo-icon { font-size: 1.75rem; line-height: 1; }
  h1 {
    margin: 0 0 2px;
    font-size: 1.25rem;
    font-weight: 600;
    color: #f1f5f9;
  }
  .tagline { margin: 0; font-size: 0.8rem; color: #64748b; }

  /* ── Main layout ─────────────────────────────────── */
  main {
    max-width: 1100px;
    margin: 0 auto;
    padding: 0 1.25rem 3rem;
  }
  .layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    align-items: start;
    gap: 14px;
  }

  /* ── Card ────────────────────────────────────────── */
  .card {
    background: #111827;
    border: 1px solid #1b2135;
    border-radius: 12px;
    overflow: hidden;
  }
  .card-head {
    padding: 9px 16px;
    border-bottom: 1px solid #1b2135;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }
  .card-label {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.9px;
    color: #3f516a;
  }
  .meta { font-size: 11px; color: #3f516a; }
  .card-body { padding: 16px; }

  /* ── Textarea ────────────────────────────────────── */
  textarea {
    width: 100%;
    min-height: 200px;
    background: #0d1117;
    border: 1px solid #1b2135;
    border-radius: 8px;
    padding: 12px;
    font-size: 14px;
    font-family: inherit;
    color: #e2e8f0;
    line-height: 1.65;
    resize: vertical;
    transition: border-color 0.15s;
  }
  textarea:focus { outline: none; border-color: #3b82f6; }
  textarea::placeholder { color: #2d3a4e; }

  .input-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 10px;
  }
  .hint { font-size: 12px; color: #3f516a; transition: color 0.2s; }
  .hint--ready { color: #22c55e; }

  /* ── Buttons ─────────────────────────────────────── */
  .btn-primary {
    background: #2563eb;
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 8px 20px;
    font-size: 14px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    transition: background 0.15s;
  }
  .btn-primary:hover:not(:disabled) { background: #1d4ed8; }
  .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }

  .btn-ghost {
    background: transparent;
    color: #94a3b8;
    border: 1px solid #1b2135;
    border-radius: 8px;
    padding: 7px 18px;
    font-size: 13px;
    font-family: inherit;
    cursor: pointer;
    margin-top: 12px;
    transition: border-color 0.15s, color 0.15s;
  }
  .btn-ghost:hover { border-color: #3f516a; color: #e2e8f0; }

  @keyframes spin { to { transform: rotate(360deg); } }
  .spinner { display: inline-block; animation: spin 0.75s linear infinite; }

  /* ── Legend ──────────────────────────────────────── */
  .legend { display: flex; gap: 6px; flex-wrap: wrap; }
  .leg-item { font-size: 11px; padding: 2px 8px; border-radius: 99px; }

  /* ── Annotated text ──────────────────────────────── */
  .annotated { font-size: 14px; line-height: 1.85; color: #94a3b8; }

  /* ── Result card ─────────────────────────────────── */
  .result-card { min-height: 260px; }

  /* ── States (empty / error) ──────────────────────── */
  .state-empty, .state-error {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 3rem 1.25rem;
    min-height: 260px;
  }
  .state-icon { font-size: 2.25rem; margin-bottom: 0.75rem; }
  .state-title { margin: 0 0 4px; font-size: 15px; font-weight: 500; color: #94a3b8; }
  .state-sub   { margin: 0; font-size: 13px; color: #3f516a; }
  .error-msg   { margin: 0; font-size: 14px; color: #f87171; }

  /* ── Skeleton ─────────────────────────────────────── */
  .skel-wrap { padding: 1.25rem; }
  .skel-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  @keyframes pulse { 0%,100%{opacity:.35} 50%{opacity:.85} }
  .skel {
    background: #1b2135;
    border-radius: 6px;
    animation: pulse 1.2s ease-in-out infinite;
  }

  /* ── Result panel ─────────────────────────────────── */
  .result-inner { padding: 1.25rem; }

  .score {
    font-size: 56px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: -1.5px;
  }
  .progress-track {
    height: 7px;
    background: #1b2135;
    border-radius: 99px;
    overflow: hidden;
    margin: 10px 0 6px;
  }
  .progress-fill {
    height: 100%;
    border-radius: 99px;
    transition: width 0.9s cubic-bezier(.4,0,.2,1);
  }
  .verdict { margin: 0; font-size: 14px; font-weight: 500; }

  .divider { height: 1px; background: #1b2135; margin: 14px 0; }

  .section-lbl {
    margin: 0 0 10px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.9px;
    color: #3f516a;
    text-transform: uppercase;
  }

  /* ── Stats ────────────────────────────────────────── */
  .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .stat {
    background: #0d1117;
    border: 1px solid #1b2135;
    border-radius: 8px;
    padding: 10px 8px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .stat-n { font-size: 28px; font-weight: 600; line-height: 1; }
  .stat-l { font-size: 11px; color: #3f516a; line-height: 1.3; }

  /* ── Summary ──────────────────────────────────────── */
  .summary {
    margin: 0;
    background: #0d1117;
    border: 1px solid #1b2135;
    border-radius: 8px;
    padding: 12px;
    font-size: 13.5px;
    line-height: 1.65;
    color: #94a3b8;
  }

  /* ── Pattern items ────────────────────────────────── */
  .pattern-item {
    border: 1px solid #1b2135;
    border-left-width: 3px;
    border-radius: 8px;
    padding: 10px 12px;
    margin-bottom: 8px;
  }
  .pat-top {
    display: flex;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 4px;
  }
  .pat-word {
    font-family: 'SF Mono', 'Fira Code', ui-monospace, monospace;
    font-size: 13px;
    font-weight: 500;
    color: #e2e8f0;
    flex: 1;
    min-width: 0;
    word-break: break-word;
  }
  .pat-badge {
    flex-shrink: 0;
    font-size: 10.5px;
    padding: 2px 8px;
    border-radius: 99px;
    white-space: nowrap;
  }
  .pat-reason { margin: 0; font-size: 12.5px; color: #64748b; }
  .pat-alt    { margin: 3px 0 0; font-size: 12.5px; color: #60a5fa; }
  .pat-alt em { font-style: normal; }

  .no-patterns { margin: 0; font-size: 13px; color: #3f516a; }

  /* ── Responsive ───────────────────────────────────── */
  @media (max-width: 720px) {
    .layout { grid-template-columns: 1fr; }
    .col-right { order: -1; }
    h1 { font-size: 1.1rem; }
    .score { font-size: 44px; }
  }
</style>
