(() => {
  'use strict';
  const { ANGLES, BRANDS, ADS, HOOKS, PATTERN_HOOKS } = window;
  const WINDOW = 30; // days, used by every change figure and by the signal
  const WEEKS = 18;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const signed = n => n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
  const isSheet = () => matchMedia('(max-width: 1099px)').matches;
  const store = {
    get(k, d) { try { return JSON.parse(sessionStorage.getItem('longrun.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { sessionStorage.setItem('longrun.' + k, JSON.stringify(v)); } catch { /* private mode: keep in memory */ } }
  };
  const CONCEPT = '<p class="note end">Self-initiated UI concept. Brands, ads and figures are fictional.</p>';

  /* ---------- derived data ---------- */
  ADS.forEach(a => {
    a.brand = a.id.split('-')[0];
    a.format = a.video ? 'video' : 'static';
    a.live = a.weeks.at(-1);
    a.velocity = a.live - (a.weeks.at(-2) ?? 0);
    // Live versions 30 days ago: the weekly bucket that contains that day, or 0 if the ad had not launched.
    a.before = a.days < WINDOW ? 0 : a.weeks.at(-1 - Math.floor(WINDOW / 7));
    a.signal = a.days < WINDOW ? 'New' : a.live >= a.before * 1.4 ? 'Scaling' : a.live < a.before ? 'Winding down' : 'Holding';
    a.img = `assets/ads/${a.id}.webp`;
    a.plain = a.body.replace(/\[\[|\]\]/g, '');
    a.text = [BRANDS[a.brand].name, BRANDS[a.brand].cat, a.hook, a.plain, a.cta, ANGLES[a.angle].name, a.format].join(' ').toLowerCase();
  });
  const byId = Object.fromEntries(ADS.map(a => [a.id, a]));
  const PEAK = Math.max(...ADS.map(a => a.live));
  const brandRows = Object.entries(BRANDS).map(([id, b]) => {
    const ads = ADS.filter(a => a.brand === id);
    const weeks = Array.from({ length: WEEKS }, (_, i) => ads.reduce((s, a) => s + (a.weeks[a.weeks.length - WEEKS + i] ?? 0), 0));
    const sum = key => ads.reduce((m, a) => (m[a[key]] = (m[a[key]] || 0) + a.live, m), {});
    const top = m => Object.entries(m).sort((x, y) => y[1] - x[1])[0];
    const live = weeks.at(-1), formats = sum('format'), angles = sum('angle');
    return {
      id, ...b, ads, weeks, live, delta: live - ads.reduce((s, a) => s + a.before, 0), angles,
      format: top(formats)[0], formatShare: top(formats)[1] / live, angle: top(angles)[0],
      longest: [...ads].sort((x, y) => y.days - x.days)[0]
    };
  });
  const BRAND_PEAK = Math.max(...brandRows.flatMap(b => b.weeks));

  /* ---------- state ---------- */
  const DEFAULTS = { q: '', format: 'all', min: 0, angle: 'all', brand: '', sort: 'days', density: 'comfortable' };
  const state = { ...DEFAULTS, view: 'library', ad: null, tab: 'anatomy', board: null, brandSort: 'live', brandDir: -1 };
  let boards = store.get('boards', [
    { id: 'jan', name: 'January hook tests', items: [
      { ad: 'dunmere-1', note: 'Steal the villain. Ours is the 6am bathroom light.' },
      { ad: 'kilnby-2', note: 'One test, one take. Film ours on Thursday.' },
      { ad: 'brinewell-1', note: 'Try the time-of-day opener for the evening range.' },
      { ad: 'hollin-2', note: '' }] },
    { id: 'founder', name: 'Founder stories', items: [
      { ad: 'pellrook-2', note: 'A grudge works better than a mission.' },
      { ad: 'dunmere-3', note: '' }] },
    { id: 'retail', name: 'Retail launch', items: [] }
  ]);
  let target = store.get('target', 'jan');
  const alerts = new Set(store.get('alerts', ['nerrin', 'dunmere']));
  const brief = { product: 'magnesium spray', keep: { hook: true, angle: true, format: true, cta: false }, mode: 'brief', shown: 0, busy: false };
  let hollinSync = 'failed';
  const saveBoards = () => { store.set('boards', boards); store.set('target', target); };
  const boardOf = id => boards.filter(b => b.items.some(i => i.ad === id));

  /* ---------- URL ---------- */
  function readUrl() {
    const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
    const p = new URLSearchParams(qs || '');
    const [view, board] = (path || 'library').split('/');
    state.view = ['library', 'brands', 'boards'].includes(view) ? view : 'library';
    state.board = boards.some(b => b.id === board) ? board : boards[0].id;
    Object.entries(DEFAULTS).forEach(([k, d]) => { state[k] = p.has(k) ? p.get(k) : d; });
    if (!['all', 'static', 'video'].includes(state.format)) state.format = 'all';
    if (state.angle !== 'all' && !ANGLES[state.angle]) state.angle = 'all';
    if (state.brand && !BRANDS[state.brand]) state.brand = '';
    if (!['days', 'live', 'velocity'].includes(state.sort)) state.sort = 'days';
    if (state.density !== 'compact') state.density = 'comfortable';
    state.min = Math.min(119, Math.max(0, Math.round((+state.min || 0) / 7) * 7));
    state.ad = byId[p.get('ad')] ? p.get('ad') : null;
    state.tab = p.get('tab') === 'clone' ? 'clone' : 'anatomy';
  }
  function writeUrl(push) {
    const p = new URLSearchParams();
    if (state.view === 'library') Object.entries(DEFAULTS).forEach(([k, d]) => { if (String(state[k]) !== String(d)) p.set(k, state[k]); });
    if (state.ad) { p.set('ad', state.ad); if (state.tab === 'clone') p.set('tab', 'clone'); }
    const url = `#/${state.view === 'boards' ? `boards/${state.board}` : state.view}${[...p].length ? '?' + p : ''}`;
    if (url !== location.hash) history[push ? 'pushState' : 'replaceState'](null, '', url);
  }

  /* ---------- run strip: one chart grammar for every surface ---------- */
  function strip(weeks, peak, h, label) {
    const pad = WEEKS - weeks.length, w = 10, gap = 2;
    let s = '';
    for (let i = 0; i < WEEKS; i++) {
      const v = weeks[i - pad];
      if (v) { const bh = Math.max(2, v / peak * h); s += `<rect class="b" x="${i * w}" y="${(h - bh).toFixed(1)}" width="${w - gap}" height="${bh.toFixed(1)}"/>`; }
      else s += `<rect class="e" x="${i * w}" y="${h - 1}" width="${w - gap}" height="1"/>`;
    }
    return `<svg class="strip" viewBox="0 0 ${WEEKS * w - gap} ${h}" height="${h}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">${s}</svg>`;
  }
  const adStrip = (a, h = 26) => strip(a.weeks, PEAK, h, `${a.live} live versions now, launched ${a.days} days ago`);
  const change = n => `<span class="chg ${n > 0 ? 'up' : n < 0 ? 'down' : ''}">${n ? icon(n > 0 ? 'arrow-up' : 'arrow-down') : ''}${n ? Math.abs(n) + ' this week' : 'No change'}</span>`;
  const duration = a => a.video ? `<span class="dur">${icon('play')}${a.video}</span>` : '';

  /* ---------- shell ---------- */
  const NAV = [['library', 'images', 'Ad Library'], ['brands', 'binoculars', 'Brand Spy'], ['boards', 'bookmark', 'Saved Boards']];
  function renderSide() {
    const saved = new Set(boards.flatMap(b => b.items.map(i => i.ad))).size;
    $('#nav').innerHTML = NAV.map(([id, ic, name]) =>
      `<button data-view="${id}" aria-label="${name}" title="${name}" ${state.view === id ? 'aria-current="page"' : ''}>${icon(ic)}<span>${name}</span>${id === 'boards' ? `<b class="count" id="savedCount">${saved}</b>` : ''}</button>`).join('');
    $('#boardList').innerHTML = boards.map(b =>
      `<button data-board="${b.id}" ${state.view === 'boards' && state.board === b.id ? 'aria-current="true"' : ''}><span>${esc(b.name)}</span><b class="count">${b.items.length}</b></button>`).join('');
  }

  /* ---------- ad library ---------- */
  const cards = new Map();
  function makeCard(a) {
    const el = document.createElement('article');
    el.className = 'card'; el.dataset.id = a.id;
    el.innerHTML = `
      <div class="media"><img src="${a.img}" alt="" width="440" height="440" decoding="async">${duration(a)}</div>
      <div class="txt">
        <div class="by"><strong>${BRANDS[a.brand].name}</strong><span>${ANGLES[a.angle].name}</span></div>
        <p class="copy"><mark>${esc(a.hook)}</mark> <span>${esc(a.plain)}</span></p>
        <div class="run">${adStrip(a)}
          <div class="figs"><strong class="pill" title="Active for ${a.days} days">${a.days} days<span class="act"> active</span></strong><span title="Versions of this ad live right now">${a.live} live</span>${change(a.velocity)}</div></div>
      </div>
      <button class="hit" data-open="${a.id}" aria-label="Inspect ${esc(BRANDS[a.brand].name)} ad: ${esc(a.hook)}"></button>
      <button class="save" data-save="${a.id}"></button>`;
    const img = $('img', el);
    img.addEventListener('load', () => el.classList.add('ready'));
    img.addEventListener('error', () => el.classList.add('noimg'));
    if (img.complete && img.naturalWidth) el.classList.add('ready');
    cards.set(a.id, el);
  }
  function paintSaved() {
    cards.forEach((el, id) => {
      const on = boardOf(id).length > 0, b = $('.save', el);
      if (b.dataset.on === String(on)) return;
      b.dataset.on = on; b.setAttribute('aria-pressed', on);
      b.title = on ? 'Remove from boards' : 'Save to board';
      b.setAttribute('aria-label', b.title);
      b.innerHTML = icon('bookmark') + `<span>${on ? 'Saved' : 'Save'}</span>`;
    });
  }
  const passes = (a, skipMin) =>
    (state.format === 'all' || a.format === state.format) && (state.angle === 'all' || a.angle === state.angle) &&
    (!state.brand || a.brand === state.brand) && (skipMin || a.days >= state.min) &&
    state.q.toLowerCase().split(/\s+/).filter(Boolean).every(w => a.text.includes(w));
  const results = () => ADS.filter(a => passes(a)).sort((x, y) => y[state.sort] - x[state.sort] || y.days - x.days);

  const seg = (name, opts, cur) => `<div class="seg" role="radiogroup" aria-label="${name}">${opts.map(([v, l, ic]) =>
    `<button role="radio" aria-checked="${v === cur}" tabindex="${v === cur ? 0 : -1}" data-seg="${name}" data-v="${v}" ${ic ? `aria-label="${l}" title="${l}"` : ''}>${ic ? icon(ic) : l}</button>`).join('')}</div>`;
  function paintSeg(name, v) {
    $$(`[data-seg="${name}"]`).forEach(b => { const on = b.dataset.v === v; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  }

  function libraryView() {
    $('#main').innerHTML = `
      <h1 class="sr">Ad Library</h1>
      <header class="bar" id="bar">
        <label class="search">${icon('search')}<input id="q" type="search" placeholder="Search hooks, brands, copy" aria-label="Search ads" autocomplete="off" value="${esc(state.q)}"><kbd>/</kbd></label>
        <button class="btn filters-toggle" id="ft" aria-expanded="false" aria-controls="filters">${icon('sliders-horizontal')}<span>Filters</span></button>
        <div class="filters" id="filters">
          ${seg('Format', [['all', 'All'], ['static', 'Static'], ['video', 'Video']], state.format)}
          <div class="runf"><label for="min">Running at least<output id="minOut" for="min"></output></label>
            <div class="hist"><div class="bins" id="bins"></div><input id="min" type="range" min="0" max="119" step="7" value="${state.min}"></div></div>
          <label class="sel"><span class="sr">Hook angle</span><select id="angle"><option value="all">All angles</option>${Object.entries(ANGLES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')}</select></label>
          <label class="sel"><span class="sr">Sort by</span><select id="sort"><option value="days">Longest running</option><option value="live">Ad volume</option><option value="velocity">Hook velocity</option></select></label>
          ${seg('Density', [['comfortable', 'Comfortable', 'layout-grid'], ['compact', 'Compact', 'rows-3']], state.density)}
        </div>
      </header>
      <div class="split" id="split">
        <section class="scroll" id="results" aria-label="Results"><div class="res-head" id="resHead"></div><div class="grid" id="grid"></div>${CONCEPT}</section>
        <aside class="insp" id="insp" aria-label="Ad inspector"></aside>
      </div>`;
    if (!cards.size) ADS.forEach(makeCard);
    $('#angle').value = state.angle; $('#sort').value = state.sort;
    paintSaved(); updateLibrary(); renderInspector();
  }
  function updateLibrary() {
    const list = results(), grid = $('#grid');
    if (!grid) return;
    grid.className = 'grid ' + state.density;
    cards.forEach((c, id) => c.classList.toggle('on', id === state.ad));
    if (list.length) grid.replaceChildren(...list.map(a => cards.get(a.id)));
    else grid.innerHTML = `<div class="empty"><h2>No ads match these filters</h2><p>${state.min ? `Nothing here has run for ${state.min} days. Lower the run time or clear everything.` : 'Try a brand, a product or a phrase from the ad copy.'}</p><button class="btn primary" data-reset>Clear filters</button></div>`;
    const chips = [];
    if (state.brand) chips.push(['brand', BRANDS[state.brand].name]);
    if (state.angle !== 'all') chips.push(['angle', ANGLES[state.angle].name]);
    if (state.format !== 'all') chips.push(['format', state.format === 'video' ? 'Video' : 'Static']);
    if (state.min) chips.push(['min', `${state.min}+ days`]);
    if (state.q) chips.push(['q', `“${esc(state.q)}”`]);
    $('#resHead').innerHTML = `<p aria-live="polite"><strong>${list.length}</strong> ${list.length === 1 ? 'ad' : 'ads'}</p>` +
      chips.map(([k, l]) => `<button class="chip" data-clear="${k}" aria-label="Remove filter ${l}">${l}${icon('x')}</button>`).join('') +
      (chips.length > 1 ? '<button class="link" data-reset>Clear all</button>' : '') +
      '<span class="legend"><i></i>Live versions per week, last 18 weeks</span>';
    // Run-time histogram honours every other filter, so the handle always sits on real data.
    const bins = Array(WEEKS).fill(0);
    ADS.filter(a => passes(a, true)).forEach(a => bins[Math.min(WEEKS - 1, Math.floor(a.days / 7))]++);
    const top = Math.max(1, ...bins);
    $('#bins').innerHTML = bins.map((n, i) => `<i class="${i * 7 < state.min ? 'off' : ''}" style="height:${n ? Math.max(12, n / top * 100) : 0}%"></i>`).join('');
    $('#minOut').textContent = state.min ? `${state.min} days` : '0 days';
    const min = $('#min');
    if (+min.value !== state.min) min.value = state.min;
    min.setAttribute('aria-valuetext', state.min ? `${state.min} days` : 'Any run time');
    const nf = ['format', 'min', 'angle'].filter(k => String(state[k]) !== String(DEFAULTS[k])).length;
    $('#ft span').textContent = nf ? `Filters, ${nf}` : 'Filters';
    writeUrl();
  }
  function resetFilters() {
    Object.assign(state, { q: '', format: 'all', min: 0, angle: 'all', brand: '' });
    $('#q').value = ''; $('#angle').value = 'all'; paintSeg('Format', 'all'); updateLibrary();
  }

  /* ---------- inspector ---------- */
  let lastFocus = null;
  const dateBack = d => new Date(Date.now() - d * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  function openAd(id, tab) {
    const fresh = !state.ad;
    if (fresh) lastFocus = document.activeElement;
    if (state.ad !== id) { brief.shown = 0; brief.busy = false; }
    state.ad = id;
    if (tab) state.tab = tab;
    if (state.view !== 'library') return go('library', { ...DEFAULTS, density: state.density, ad: id });
    updateLibrary(); renderInspector(fresh);
    if (!isSheet()) requestAnimationFrame(() => cards.get(id)?.scrollIntoView({ block: 'nearest' }));
  }
  function closeAd() {
    if (!state.ad) return;
    const id = state.ad;
    state.ad = null; updateLibrary(); renderInspector();
    (lastFocus?.isConnected && lastFocus !== document.body ? lastFocus : $('.hit', cards.get(id)))?.focus({ preventScroll: true });
    lastFocus = null;
  }
  function step(d) {
    const l = results(), i = l.findIndex(a => a.id === state.ad), n = l[(i + d + l.length) % l.length];
    if (n) openAd(n.id);
  }
  const annotated = a => `<mark data-part="hook">${esc(a.hook)}</mark> ` + esc(a.body).replace('[[', '<mark data-part="angle">').replace(']]', '</mark>');

  function runChart(a) {
    const max = Math.ceil(PEAK / 5) * 5, pad = WEEKS - a.weeks.length;
    const cols = Array.from({ length: WEEKS }, (_, i) => {
      const v = a.weeks[i - pad], ago = WEEKS - 1 - i;
      return v ? `<div class="col" data-tip="${v} live, ${ago ? `week of ${dateBack(ago * 7 + 6)}` : 'this week'}"><i style="height:${v / max * 100}%"></i></div>` : '<div class="col"></div>';
    }).join('');
    return `<div class="chart"><div class="plot" role="img" aria-label="Live versions per week. Launched ${dateBack(a.days)} with ${a.weeks[0]}, now ${a.live}.">${cols}<span class="now" style="bottom:calc(${a.live / max * 100}% + 4px)">${a.live}</span></div>
      <div class="ax"><span style="left:${Math.min(pad / WEEKS * 100, 72)}%">Launched ${dateBack(a.days)}</span>${pad / WEEKS < .7 ? '<span class="r">Today</span>' : ''}</div></div>`;
  }
  const field = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  function anatomyTab(a) {
    return `
      <div class="top"><div class="shot"><img src="${a.img}" alt="${esc(BRANDS[a.brand].name)} ad creative" width="440" height="440">${duration(a)}</div>
        <dl class="facts"><div class="big"><dt>Running</dt><dd>${a.days} days</dd></div>
          ${field('Live versions', a.live)}${field('This week', signed(a.velocity))}${field('Signal', a.signal)}</dl></div>
      <section><h3>Live versions per week</h3>${runChart(a)}</section>
      <section><h3>Ad copy</h3><p class="adcopy">${annotated(a)}</p><span class="ctabtn" data-part="cta">${esc(a.cta)}</span>
        <dl class="anat">
          <div data-hl="hook"><dt><i class="t-hook"></i>Hook</dt><dd><strong>${esc(a.pattern)}.</strong> ${esc(a.why)}</dd></div>
          <div data-hl="angle"><dt><i class="t-angle"></i>Angle</dt><dd><strong>${ANGLES[a.angle].name}.</strong> ${esc(a.angleWhy)}</dd></div>
          <div data-hl="cta"><dt><i class="t-cta"></i>CTA</dt><dd><strong>${esc(a.cta)}.</strong> ${a.angle === 'offer' ? 'Repeats the offer on the button.' : 'Names the next step and holds back the price.'}</dd></div>
        </dl></section>
      <section><h3>Boards</h3><div class="bchecks">${boards.map(b => `<label><input type="checkbox" data-bcheck="${b.id}" ${b.items.some(i => i.ad === a.id) ? 'checked' : ''}><span>${esc(b.name)}</span></label>`).join('')}</div></section>`;
  }
  const productName = () => brief.product.trim() || 'your product';
  const fill = t => { const p = productName(); return t.replaceAll('{p}', p).replaceAll('{P}', p[0].toUpperCase() + p.slice(1)); };
  function briefLines(a) {
    const k = brief.keep, r = [['Product', productName()], ['Reference', `${BRANDS[a.brand].name}, ${a.days} days, ${a.live} live versions`]];
    if (k.hook) r.push(['Hook pattern', a.pattern]);
    if (k.angle) r.push(['Angle', `${ANGLES[a.angle].name}. ${a.angleWhy}`]);
    if (k.format) r.push(['Format', a.video ? `Video, 1:1, ${a.video}` : 'Static, 1:1']);
    if (k.cta) r.push(['CTA', a.cta]);
    return r;
  }
  const agentCall = a => JSON.stringify({ tool: 'clone_brief', arguments: { ad_id: a.id, product: productName(), keep: Object.keys(brief.keep).filter(k => brief.keep[k]).join(', '), hooks: 3 } }, null, 2);
  // What is ticked under "Keep" decides which openers are written.
  const pool = a => brief.keep.hook ? PATTERN_HOOKS[a.id]
    : brief.keep.angle ? HOOKS[a.angle]
    : Object.keys(HOOKS).filter(k => k !== a.angle).map(k => HOOKS[k][0]);
  const shownHooks = a => pool(a).slice(0, brief.shown);
  const hooksFollow = a => brief.keep.hook ? `Pattern: ${a.pattern}` : brief.keep.angle ? `Angle: ${ANGLES[a.angle].name}` : 'Fresh angles, nothing kept';
  const briefText = a => briefLines(a).map(([k, v]) => `${k}: ${v}`).join('\n') + (brief.shown ? '\n\nHooks\n' + shownHooks(a).map(h => '- ' + fill(h)).join('\n') : '');
  const outHtml = a => brief.mode === 'agent' ? `<pre tabindex="0">${esc(agentCall(a))}</pre>` : `<dl class="brief">${briefLines(a).map(([k, v]) => field(k, esc(v))).join('')}</dl>`;
  const hooksHtml = a => shownHooks(a).map((h, i) => `<div class="hk"><p>${esc(fill(h))}</p><button class="icon-btn sm" data-copyhook="${i}" aria-label="Copy hook" title="Copy hook">${icon('copy')}</button></div>`).join('') +
    (brief.busy ? '<div class="sk"></div><div class="sk"></div><div class="sk"></div>' : '');
  function cloneTab(a) {
    return `
      <div class="ref"><img src="${a.img}" alt="" width="56" height="56"><div><strong>${esc(a.hook)}</strong><span>${a.days} days, ${a.live} live</span></div></div>
      <section class="form"><label class="fld"><span>Your product</span><input id="prod" maxlength="60" value="${esc(brief.product)}" placeholder="For example, magnesium spray" autocomplete="off"></label>
        <fieldset><legend>Keep from this ad</legend><div class="keeps">${[['hook', 'Hook pattern'], ['angle', 'Angle'], ['format', 'Format'], ['cta', 'CTA']].map(([k, l]) => `<label><input type="checkbox" data-keep="${k}" ${brief.keep[k] ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset></section>
      <section><div class="rowhead">${seg('Output', [['brief', 'Brief'], ['agent', 'Agent call']], brief.mode)}<button class="btn" id="copyOut">${icon('copy')}<span>Copy</span></button></div>
        <div id="out">${outHtml(a)}</div></section>
      <section><h3>Hook lines</h3><p class="follow" id="follow">${esc(hooksFollow(a))}</p><div id="hooks" aria-live="polite">${hooksHtml(a)}</div>
        <button class="btn primary wide" id="gen" ${brief.busy ? 'disabled' : ''} ${brief.shown >= pool(a).length ? 'hidden' : ''}>${brief.shown ? 'Write 3 more hooks' : 'Write 3 hooks'}</button></section>`;
  }
  function renderInspector(animate) {
    const el = $('#insp');
    if (!el) return;
    const a = byId[state.ad], sheet = !!a && isSheet();
    $('#split').classList.toggle('open', !!a);
    [$('#side'), $('#bar'), $('#results')].forEach(n => { n.inert = sheet; });
    if (sheet) { el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); } else { el.removeAttribute('role'); el.removeAttribute('aria-modal'); }
    el.hidden = !a;
    if (!a) { el.innerHTML = ''; el.dataset.id = ''; return; }
    const on = boardOf(a.id).length > 0, name = BRANDS[a.brand].name;
    const focusSel = el.contains(document.activeElement) ? (document.activeElement.dataset.step ? `[data-step="${document.activeElement.dataset.step}"]` : null) : null;
    el.dataset.id = a.id;
    el.innerHTML = `
      <header class="insp-head"><img src="assets/brands/${a.brand}.webp" alt="" width="36" height="36">
        <div class="who"><h2>${name}</h2><button class="link" data-brand="${a.brand}" aria-label="See all ${name} ads">See all ads</button></div>
        <button class="icon-btn" data-step="-1" aria-label="Previous ad" title="Previous ad (K)">${icon('chevron-left')}</button>
        <button class="icon-btn" data-step="1" aria-label="Next ad" title="Next ad (J)">${icon('chevron-right')}</button>
        <button class="btn savebtn" data-save="${a.id}" aria-pressed="${on}" title="Save (S)">${icon('bookmark')}<span>${on ? 'Saved' : 'Save'}</span></button>
        <button class="icon-btn" id="closeInsp" aria-label="Close inspector" title="Close (Esc)">${icon('x')}</button></header>
      <div class="tabs" role="tablist" aria-label="Inspector">${[['anatomy', 'Anatomy'], ['clone', 'Clone brief']].map(([k, l]) => `<button role="tab" id="t-${k}" aria-selected="${state.tab === k}" aria-controls="inspBody" tabindex="${state.tab === k ? 0 : -1}" data-tab="${k}">${l}</button>`).join('')}</div>
      <div class="insp-body" id="inspBody" role="tabpanel" aria-labelledby="t-${state.tab}">${state.tab === 'clone' ? cloneTab(a) : anatomyTab(a)}</div>`;
    if (focusSel) $(focusSel, el)?.focus();
    if (animate) { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); if (sheet) $('#closeInsp').focus(); }
  }
  function refreshOut() {
    const a = byId[state.ad], b = $('#gen');
    $('#out').innerHTML = outHtml(a); $('#hooks').innerHTML = hooksHtml(a); $('#follow').textContent = hooksFollow(a);
    b.hidden = brief.shown >= pool(a).length; b.disabled = brief.busy;
    b.textContent = brief.shown ? 'Write 3 more hooks' : 'Write 3 hooks';
  }
  let gen = 0;
  function writeHooks() {
    const id = state.ad, run = ++gen;
    brief.busy = true; refreshOut();
    setTimeout(() => {
      if (run !== gen || state.ad !== id) return;
      brief.busy = false; brief.shown += 3;
      const b = $('#gen');
      if (!b) return;
      refreshOut();
      (b.hidden ? $('#hooks') : b).scrollIntoView({ block: 'end' });
    }, 600);
  }

  /* ---------- saving ---------- */
  let toastT;
  function toast(msg, undo) {
    const t = $('#toast');
    t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`;
    t.classList.add('show'); clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 4500);
    if (undo) $('button', t).onclick = () => { undo(); t.classList.remove('show'); };
  }
  function commit(next, msg) {
    const prev = structuredClone(boards);
    boards = next; saveBoards(); afterSave();
    toast(msg, () => { boards = prev; saveBoards(); afterSave(); if (state.view === 'boards') boardsView(); });
  }
  function afterSave() {
    paintSaved(); renderSide();
    const b = $('.savebtn');
    if (!state.ad || !b) return;
    const on = boardOf(state.ad).length > 0;
    b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? 'Saved' : 'Save';
    $$('[data-bcheck]').forEach(c => { c.checked = boards.find(x => x.id === c.dataset.bcheck).items.some(i => i.ad === state.ad); });
  }
  const without = (b, id) => ({ ...b, items: b.items.filter(i => i.ad !== id) });
  const withAd = (b, id) => ({ ...b, items: [{ ad: id, note: '' }, ...b.items] });
  function toggleSave(id) {
    if (boardOf(id).length) return commit(boards.map(b => without(b, id)), 'Removed from boards');
    const t = boards.find(b => b.id === target) || boards[0];
    commit(boards.map(b => b.id === t.id ? withAd(b, id) : b), `Saved to ${t.name}`);
  }
  function setBoard(id, boardId, on) {
    const name = boards.find(x => x.id === boardId).name;
    if (on) target = boardId;
    commit(boards.map(b => b.id !== boardId ? b : on ? withAd(b, id) : without(b, id)), `${on ? 'Saved to' : 'Removed from'} ${name}`);
  }

  /* ---------- brand spy ---------- */
  const COLS = [['name', 'Brand'], ['live', 'Live ads'], ['delta', '30-day change'], ['', 'Last 18 weeks'], ['formatShare', 'Top format'], ['angle', 'Main hook angle'], ['days', 'Longest running ad'], ['', 'Alerts']];
  function brandsView() {
    const key = state.brandSort, val = b => key === 'days' ? b.longest.days : key === 'angle' ? ANGLES[b.angle].name : b[key];
    const rows = [...brandRows].sort((x, y) => { const p = val(x), q = val(y); return (typeof p === 'string' ? p.localeCompare(q) : p - q) * state.brandDir; });
    const max = Math.max(...brandRows.flatMap(b => Object.values(b.angles)));
    const total = k => brandRows.reduce((s, b) => s + (b.angles[k] || 0), 0);
    const lvl = v => Math.min(4, Math.floor(v / max * 4.999)) + 1;
    const arrow = icon(state.brandDir < 0 ? 'arrow-down' : 'arrow-up');
    const sync = b => b.id !== 'hollin' || hollinSync === 'ok' ? `<span>${b.cat}</span>`
      : `<span class="sync">${hollinSync === 'busy' ? 'Syncing…' : `${icon('triangle-alert')}Sync failed <button data-retry>Retry</button>`}</span>`;
    $('#main').innerHTML = `
      <div class="page scroll">
        <header class="page-head"><h1>Brand Spy</h1><p>${rows.length} tracked brands, ${rows.reduce((s, b) => s + b.live, 0)} live ads</p></header>
        <table class="spy"><thead><tr>${COLS.map(([k, l], i) => `<th scope="col" class="c${i}" ${k ? `aria-sort="${key === k ? (state.brandDir < 0 ? 'descending' : 'ascending') : 'none'}"` : ''}>${k ? `<button data-bsort="${k}">${l}${key === k ? arrow : ''}</button>` : l}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(b => `<tr data-brandrow="${b.id}">
          <th scope="row" class="c0"><img src="assets/brands/${b.id}.webp" alt="" width="36" height="36"><div><button class="rowlink" data-brand="${b.id}">${b.name}</button>${sync(b)}</div></th>
          <td class="c1">${b.live}<span class="mlabel"> live ads</span></td>
          <td class="c2"><span class="chg ${b.delta > 0 ? 'up' : b.delta < 0 ? 'down' : ''}">${b.delta ? icon(b.delta > 0 ? 'arrow-up' : 'arrow-down') : ''}${Math.abs(b.delta)}<span class="mlabel"> in 30 days</span></span></td>
          <td class="c3">${strip(b.weeks, BRAND_PEAK, 32, `${b.live} live ads now`)}</td>
          <td class="c4">${b.format === 'video' ? 'Video' : 'Static'}<span>${Math.round(b.formatShare * 100)}%</span></td>
          <td class="c5">${ANGLES[b.angle].name}</td>
          <td class="c6"><button data-open="${b.longest.id}"><img src="${b.longest.img}" alt="" width="40" height="40"><span>${esc(b.longest.hook)}</span><b>${b.longest.days} days</b></button></td>
          <td class="c7"><button class="icon-btn" data-alert="${b.id}" aria-pressed="${alerts.has(b.id)}" aria-label="Alert me when ${b.name} launches an ad" title="${alerts.has(b.id) ? 'Alerts on' : 'Alerts off'}">${icon(alerts.has(b.id) ? 'bell' : 'bell-off')}</button></td></tr>`).join('')}</tbody></table>
        <section class="mx"><header><h2>Live ads by hook angle</h2><p>Pick a cell to see the ads behind it.</p></header>
          <table class="matrix"><thead><tr><th scope="col"><span class="sr">Brand</span></th>${Object.values(ANGLES).map(a => `<th scope="col"><span class="lg">${a.name}</span><span class="shrt">${a.short}</span></th>`).join('')}</tr></thead>
          <tbody>${rows.map(b => `<tr><th scope="row">${b.name}</th>${Object.entries(ANGLES).map(([k, a]) => b.angles[k] ? `<td><button class="l${lvl(b.angles[k])}" data-cell="${b.id}:${k}" aria-label="${b.name}, ${a.name}: ${b.angles[k]} live ads">${b.angles[k]}</button></td>` : '<td><span class="none">0</span></td>').join('')}</tr>`).join('')}</tbody>
          <tfoot><tr><th scope="row">All brands</th>${Object.keys(ANGLES).map(k => `<td>${total(k)}</td>`).join('')}</tr></tfoot></table></section>
        ${CONCEPT}
      </div>`;
    writeUrl();
  }

  /* ---------- boards ---------- */
  function boardsView() {
    const b = boards.find(x => x.id === state.board) || boards[0];
    state.board = b.id;
    const row = it => {
      const a = byId[it.ad], name = esc(BRANDS[a.brand].name);
      return `<li><button class="thumb" data-open="${a.id}" aria-label="Inspect ${name} ad"><img src="${a.img}" alt="" width="132" height="132">${duration(a)}</button>
        <div class="bh"><p>${esc(a.hook)}</p><span>${name}, ${ANGLES[a.angle].name.toLowerCase()}, ${a.format}</span><button class="link" data-open="${a.id}" data-totab="clone">Write a clone brief</button></div>
        <div class="br">${adStrip(a, 32)}<div class="figs"><strong class="pill" title="Active for ${a.days} days">${a.days} days<span class="act"> active</span></strong><span>${a.live} live</span>${change(a.velocity)}</div></div>
        <label class="bn"><span class="sr">Note for ${name}</span><textarea data-note="${a.id}" placeholder="Add a note for the team" maxlength="240">${esc(it.note)}</textarea></label>
        <button class="icon-btn" data-unboard="${a.id}" aria-label="Remove ${name} ad from board" title="Remove from board">${icon('trash-2')}</button></li>`;
    };
    $('#main').innerHTML = `
      <div class="page scroll">
        <div class="btabs">${boards.map(x => `<button data-board="${x.id}" ${x.id === b.id ? 'aria-current="true"' : ''}>${esc(x.name)}</button>`).join('')}<button class="add" data-newboard>${icon('plus')}New board</button></div>
        <header class="page-head"><h1>${esc(b.name)}</h1><p>${b.items.length} ${b.items.length === 1 ? 'ad' : 'ads'}</p>${b.items.length ? `<button class="btn primary" id="copyBoard">${icon('copy')}<span>Copy as brief</span></button>` : ''}</header>
        ${b.items.length ? `<ul class="blist">${b.items.map(row).join('')}</ul>`
        : '<div class="empty"><h2>Nothing saved here yet</h2><p>Saved ads line up here with their hook, run time and your notes, ready to hand to a writer.</p><button class="btn primary" data-fillboard>Find ads for this board</button></div>'}
        ${CONCEPT}
      </div>`;
    writeUrl();
  }
  function boardBrief() {
    const b = boards.find(x => x.id === state.board);
    return `${b.name}\n\n` + b.items.map(i => {
      const a = byId[i.ad];
      return `${a.hook}\n${BRANDS[a.brand].name}, ${a.days} days, ${a.live} live versions\nHook pattern: ${a.pattern}\nAngle: ${ANGLES[a.angle].name}${i.note ? `\nNote: ${i.note}` : ''}`;
    }).join('\n\n');
  }
  function newBoard(inTabs) {
    if ($('#nb')) return $('#nb').focus();
    (inTabs ? $('.btabs') : $('#boardList')).insertAdjacentHTML('beforeend', '<form id="nbf"><input id="nb" maxlength="32" aria-label="Board name" placeholder="Board name" autocomplete="off"></form>');
    const inp = $('#nb'), form = $('#nbf');
    let closed = false;
    const done = ok => {
      if (closed) return;
      closed = true;
      const name = inp.value.trim();
      form.remove();
      if (!ok || !name) return;
      const id = 'b' + Date.now().toString(36);
      boards = [...boards, { id, name, items: [] }]; target = id; if (inTabs) state.board = id; saveBoards(); renderSide();
      if (state.view === 'boards') boardsView(); else if (state.ad) renderInspector();
      toast(`${name} created. New saves go there.`);
    };
    form.onsubmit = ev => { ev.preventDefault(); done(true); };
    inp.onkeydown = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); done(false); } };
    inp.onblur = () => done(true);
    inp.focus();
  }

  /* ---------- routing ---------- */
  function render() {
    renderSide();
    $('#side').inert = false;
    ({ library: libraryView, brands: brandsView, boards: boardsView })[state.view]();
  }
  function go(view, patch = {}) {
    if (view !== 'library') state.ad = null;
    Object.assign(state, { view }, patch);
    writeUrl(true); render();
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg); }
    catch { toast('Your browser blocked copying. Select the text and copy it by hand.'); }
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('button, tr[data-brandrow]');
    if (!t) return;
    const d = t.dataset;
    if (d.view) go(d.view, { ad: null });
    else if (d.board) go('boards', { board: d.board });
    else if (d.save) toggleSave(d.save);
    else if (d.open) openAd(d.open, d.totab || (state.ad ? null : 'anatomy'));
    else if (d.step) step(+d.step);
    else if (t.id === 'closeInsp') closeAd();
    else if (d.tab) { state.tab = d.tab; writeUrl(); renderInspector(); $('#t-' + d.tab).focus(); }
    else if (d.seg) pickSeg(d.seg, d.v);
    else if ('reset' in d) resetFilters();
    else if (d.clear) {
      state[d.clear] = DEFAULTS[d.clear];
      if (d.clear === 'q') $('#q').value = '';
      if (d.clear === 'angle') $('#angle').value = 'all';
      if (d.clear === 'format') paintSeg('Format', 'all');
      updateLibrary();
    }
    else if (t.id === 'ft') t.setAttribute('aria-expanded', $('#bar').classList.toggle('open'));
    else if ('retry' in d) {
      hollinSync = 'busy'; brandsView();
      setTimeout(() => { hollinSync = 'ok'; if (state.view === 'brands') brandsView(); toast('Hollin is up to date'); }, 900);
    }
    else if (d.alert) {
      const on = !alerts.has(d.alert);
      if (on) alerts.add(d.alert); else alerts.delete(d.alert);
      store.set('alerts', [...alerts]);
      t.setAttribute('aria-pressed', on); t.title = on ? 'Alerts on' : 'Alerts off'; t.innerHTML = icon(on ? 'bell' : 'bell-off');
      toast(`${BRANDS[d.alert].name} launch alerts ${on ? 'on' : 'off'}`);
    }
    else if (d.bsort) {
      state.brandDir = state.brandSort === d.bsort ? -state.brandDir : ['name', 'angle'].includes(d.bsort) ? 1 : -1;
      state.brandSort = d.bsort; brandsView(); $(`[data-bsort="${d.bsort}"]`).focus();
    }
    else if (d.cell) { const [b, a] = d.cell.split(':'); go('library', { ...DEFAULTS, density: state.density, brand: b, angle: a }); }
    else if (d.brand || d.brandrow) go('library', { ...DEFAULTS, density: state.density, brand: d.brand || d.brandrow, ad: isSheet() ? null : state.ad });
    else if (t.id === 'copyOut') { const a = byId[state.ad], ag = brief.mode === 'agent'; copy(ag ? agentCall(a) : briefText(a), ag ? 'Agent call copied' : 'Brief copied'); }
    else if (d.copyhook) copy(fill(pool(byId[state.ad])[+d.copyhook]), 'Hook copied');
    else if (t.id === 'gen') writeHooks();
    else if (d.unboard) { commit(boards.map(b => b.id === state.board ? without(b, d.unboard) : b), 'Removed from board'); boardsView(); }
    else if ('fillboard' in d) { target = state.board; saveBoards(); go('library'); toast(`Saves now go to ${boards.find(b => b.id === target).name}`); }
    else if (t.id === 'copyBoard') copy(boardBrief(), 'Board copied as a brief');
    else if (t.id === 'newBoard') newBoard();
    else if ('newboard' in d) newBoard(true);
  });
  function pickSeg(name, v) {
    paintSeg(name, v);
    if (name === 'Format') { state.format = v; updateLibrary(); }
    if (name === 'Density') { state.density = v; updateLibrary(); if (state.ad) cards.get(state.ad).scrollIntoView({ block: 'nearest' }); }
    if (name === 'Output') { brief.mode = v; refreshOut(); }
  }
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'q') { state.q = t.value.trim(); updateLibrary(); }
    else if (t.id === 'min') { state.min = +t.value; updateLibrary(); }
    else if (t.id === 'prod') { brief.product = t.value; refreshOut(); }
    else if (t.dataset.note) { boards.find(b => b.id === state.board).items.find(i => i.ad === t.dataset.note).note = t.value; saveBoards(); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'angle' || t.id === 'sort') { state[t.id] = t.value; updateLibrary(); }
    else if (t.dataset.bcheck) setBoard(state.ad, t.dataset.bcheck, t.checked);
    else if (t.dataset.keep) { brief.keep[t.dataset.keep] = t.checked; brief.shown = Math.min(brief.shown, 3); refreshOut(); }
  });
  document.addEventListener('keydown', e => {
    const t = e.target, typing = t.matches('input:not([type=checkbox]):not([type=range]), textarea, select');
    if (e.key === 'Escape') {
      if (t.id === 'q' && t.value) { t.value = ''; state.q = ''; updateLibrary(); } else closeAd();
      return;
    }
    if (t.matches('[role=radio],[role=tab]') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      const all = $$('[role=radio],[role=tab]', t.parentElement), n = all[(all.indexOf(t) + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
      e.preventDefault(); n.click(); if (n.isConnected) n.focus();
      return;
    }
    if (typing || t.type === 'range' || e.ctrlKey || e.metaKey || e.altKey || state.view !== 'library') return;
    if (e.key === '/' && !(isSheet() && state.ad)) { e.preventDefault(); $('#q').focus(); }
    if (!state.ad) return;
    if (['j', 'ArrowRight'].includes(e.key)) { e.preventDefault(); step(1); }
    if (['k', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); step(-1); }
    if (e.key === 's') toggleSave(state.ad);
  });
  const linkParts = (e, on) => {
    const r = e.target.closest?.('[data-hl], [data-part]');
    if (r) $('#insp').dataset.focus = on ? r.dataset.hl || r.dataset.part : '';
  };
  document.addEventListener('mouseover', e => {
    linkParts(e, true);
    const c = e.target.closest?.('[data-tip]');
    if (!c) return;
    const tip = $('#tip'), r = c.getBoundingClientRect();
    tip.textContent = c.dataset.tip; tip.classList.add('show');
    tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2)) + 'px';
    tip.style.top = r.top - 32 + 'px';
  });
  document.addEventListener('mouseout', e => { linkParts(e, false); $('#tip').classList.remove('show'); });
  addEventListener('popstate', () => { readUrl(); render(); });
  matchMedia('(max-width: 1099px)').addEventListener('change', () => { if (state.view === 'library') renderInspector(); });

  readUrl(); render();
})();
