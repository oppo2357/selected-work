/*
  app.js: all behaviour. No dependencies.

   1  Helpers and formatting
   2  Store: data, saved changes, preferences
   3  Address bar: view, filters and the open invoice live in the URL hash
   4  Shell: navigation, display menu, menus, tooltip, toasts
   5  Overview: figures, payment-date chart, daily chart, queue
   6  Invoices: filters, table, bulk actions, export
   7  Carriers
   8  Settings
   9  Invoice drawer
  10  Command palette
  11  Events and start-up
*/
(() => {
  "use strict";
  const CFG = window.TAREWELL;
  const L = CFG.labels;

  /* 1  Helpers and formatting ------------------------------------------------ */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (id, cls = "") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const sum = (list, fn) => list.reduce((t, x) => t + fn(x), 0);
  const plural = (n, one, many = one + "s") => `${n.toLocaleString(CFG.format.locale)} ${n === 1 ? one : many}`;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const phone = matchMedia("(max-width: 799px)");
  const wide = matchMedia("(min-width: 1100px)");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const nf = (o) => new Intl.NumberFormat(CFG.format.locale, { style: "currency", currency: CFG.format.currency, ...o });
  const exact = nf(), whole = nf({ maximumFractionDigits: 0 });
  const short = nf({ notation: "compact", maximumFractionDigits: 1 });
  const tenth = nf({ notation: "compact", minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const two = nf({ notation: "compact", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (v) => exact.format(v).replace("-", "−");
  const signed = (v) => (v > 0 ? "+" : "") + money(v);
  const big = (v) => (v >= 1e6 ? two : whole).format(v);

  const DAY = 864e5;
  const day = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dm = (d) => `${d.getDate()} ${MON[d.getMonth()]}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  // Business days from a to b. Negative when b is in the past.
  const bizDays = (a, b) => {
    let n = 0, d = new Date(a);
    const step = b >= a ? 1 : -1;
    while (iso(d) !== iso(b)) { d = addDays(d, step); if (d.getDay() % 6) n += step; }
    return n;
  };

  /* 2  Store ----------------------------------------------------------------- */
  const disk = {
    get(k, fallback) { try { return JSON.parse(localStorage.getItem("tarewell." + k)) ?? fallback; } catch { return fallback; } },
    set(k, v) { try { localStorage.setItem("tarewell." + k, JSON.stringify(v)); } catch { /* private window: keep going in memory */ } }
  };
  const prefs = { theme: CFG.defaults.theme, density: null, ...disk.get("prefs", {}) };
  prefs.rules = { ...CFG.defaults.rules, ...prefs.rules };
  let changes = disk.get("changes", {});   // { invoiceId: { status, pay, owner, extra: [event] } }
  let arrived = disk.get("arrived", false);
  let arrivalReady = arrived;

  const db = { state: "loading", raw: null, list: [], today: null, started: Date.now() };
  const HELD = ["review", "carrier", "escalated"];
  const RANK = { high: 3, medium: 2, low: 1 };
  const carrierName = (id) => db.raw.carriers.find((c) => c.id === id)?.name ?? id;

  // Each level starts at its own amount and ends one cent below the next one.
  const cent = 10 ** -exact.resolvedOptions().maximumFractionDigits;
  const plain = (v) => (Number.isInteger(v) ? whole : exact).format(v);
  const bands = (rules = prefs.rules) => ({ low: `under ${plain(rules.medium)}`, medium: `${plain(rules.medium)} to ${plain(rules.high - cent)}`, high: `${plain(rules.high)} or more` });
  const severity = (diff, rules = prefs.rules) => (diff >= rules.high ? "high" : diff >= rules.medium ? "medium" : "low");

  function build(base) {
    const c = changes[base.id] || {};
    const cents = (i) => Math.round(sum(base.lines, (l) => l[i] * 100)) / 100;
    const contract = cents(1), billed = cents(2);
    const diff = Math.round((billed - contract) * 100) / 100;
    const r = { ...base, ...("status" in c ? { status: c.status, pay: c.pay } : {}), ...("owner" in c ? { owner: c.owner } : {}) };
    return {
      ...r, contract, billed, diff, events: [...base.events, ...(c.extra || [])],
      carrierName: carrierName(base.carrier), lane: `${base.origin} to ${base.destination}`,
      severity: severity(diff), held: HELD.includes(r.status), days: bizDays(db.today, day(base.due)), base
    };
  }
  const rebuild = () => {
    const src = arrived ? [...db.raw.invoices, ...db.raw.incoming] : db.raw.invoices;
    db.list = src.map(build);
  };
  const byId = (id) => db.list.find((r) => r.id === id);
  const held = () => db.list.filter((r) => r.held);
  const paid = (r) => (r.pay === "contract" ? r.contract : r.billed);

  const stamp = () => {
    const d = new Date(new Date(db.raw.asOf).getTime() + (Date.now() - db.started));
    return `${iso(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  // Change one or more invoices, save, redraw, and offer undo.
  function change(ids, patch, message) {
    const before = Object.fromEntries(ids.map((id) => [id, changes[id] && structuredClone(changes[id])]));
    for (const id of ids) {
      const r = byId(id);
      const c = changes[id] || (changes[id] = {});
      const p = patch(r);
      if (!p) continue;
      if ("status" in p) { c.status = p.status; c.pay = p.pay ?? null; }
      if ("owner" in p) c.owner = p.owner;
      if (p.event) (c.extra ||= []).push([stamp(), CFG.brand.user, ...p.event]);
    }
    commit();
    if (message) toast(message, () => {
      for (const id of ids) before[id] ? (changes[id] = before[id]) : delete changes[id];
      commit();
    });
  }
  function commit() { disk.set("changes", changes); rebuild(); refresh(); }

  const setStatus = (ids, status, pay) => {
    const list = ids.map(byId).filter((r) => r.status !== status || (status === "approved" && pay && r.pay !== pay));
    if (!list.length) return toast(`Already ${L.status[status].toLowerCase()}`);
    const choose = (r) => pay || (r.diff > 0 ? "contract" : "billed");
    const name = list.length === 1 ? list[0].id : plural(list.length, "invoice");
    const total = sum(list, (r) => (choose(r) === "contract" ? r.contract : r.billed));
    const message = status === "approved" ? (total ? `${name} approved to pay ${money(total)}` : `${name} rejected, nothing to pay`) : `${name} moved to ${L.status[status].toLowerCase()}`;
    change(list.map((r) => r.id), (r) => status === "approved"
      ? { status, pay: choose(r), event: ["approved", choose(r)] }
      : { status, event: [status === "review" ? "reopened" : status] }, message);
  };

  /* 3  Address bar ----------------------------------------------------------- */
  const VIEWS = ["overview", "invoices", "carriers", "settings"];
  const route = { view: "overview", q: new URLSearchParams() };
  let lastHash = null;

  const read = () => {
    const [path, query = ""] = location.hash.replace(/^#\/?/, "").split("?");
    route.view = VIEWS.includes(path) ? path : "overview";
    route.q = new URLSearchParams(query);
  };
  const link = (view, params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null));
    const s = q.toString().replace(/%2C/g, ",");
    return `#/${view}${s ? "?" + s : ""}`;
  };
  // Merge parameters into the current address.
  function patchUrl(params, replace = true) {
    const all = { ...Object.fromEntries(route.q), ...params };
    navigate(link(route.view, all), replace);
  }
  function navigate(hash, replace = false) {
    if (hash === location.hash) return;
    history[replace ? "replaceState" : "pushState"](null, "", hash);
    onRoute();
  }
  function onRoute() {
    if (location.hash === lastHash) return;
    lastHash = location.hash;
    const from = route.view, state = route.q.get("state");
    const wasOpen = !drawer.hidden;
    read();
    if (state !== route.q.get("state")) return load();
    if (db.state !== "ready") return draw();
    if (from !== route.view) { selected.clear(); closeMenu(); setNav(false); draw(); main.scrollTo(0, 0); scrollTo(0, 0); if (!wasOpen) main.focus({ preventScroll: true }); }
    else refresh();
    drawDrawer();
  }

  /* 4  Shell ----------------------------------------------------------------- */
  const main = $("#main"), drawer = $("#drawer"), scrim = $("#scrim"), menu = $("#menu"), tip = $("#tip"), nav = $("#nav");
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const COLORS = { light: "#E3E8E7", slate: "#0F1315", paper: "#F3E28C" };
  const THEMES = { light: "Light", slate: "Slate", paper: "Paper" };
  const DENSITY = { standard: "Standard", compact: "Compact" };
  const density = () => prefs.density || (prefs.theme === "paper" ? "compact" : "standard");

  function applyPrefs() {
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.dataset.density = density();
    $('meta[name="theme-color"]').content = COLORS[prefs.theme];
    disk.set("prefs", prefs);
  }
  const setTheme = (t) => { prefs.theme = t; applyPrefs(); refresh(); };
  const setDensity = (d) => { prefs.density = d; applyPrefs(); refresh(); };

  const saved = () => [
    { name: "Late or due soon", to: { due: "soon" } },
    { name: "High differences", to: { severity: "high" } },
    { name: "Assigned to me", to: { owner: CFG.brand.user } }
  ];
  function drawNav() {
    const ready = db.state === "ready";
    const items = [["overview", "Overview"], ["invoices", "Invoices"], ["carriers", "Carriers"], ["settings", "Settings"]];
    const here = saved().find((v) => route.view === "invoices" && link("invoices", v.to) === link("invoices", { ...Object.fromEntries(route.q), open: "", sort: "", dir: "" }));
    nav.innerHTML = `<ul>${items.map(([id, name]) => `<li><a class="nav-item" data-k="nav-${id}" href="#/${id}" ${route.view === id && !here ? 'aria-current="page"' : ""}>${icon("i-" + id)}<span>${name}</span>${id === "invoices" && ready ? `<span class="count">${held().length}</span>` : ""}</a></li>`).join("")}</ul>
      <h2>Saved views</h2>
      <ul>${saved().map((v) => `<li><a class="nav-item plain" data-k="nav-${esc(v.name)}" href="${link("invoices", v.to)}" ${v === here ? 'aria-current="page"' : ""}><span>${v.name}</span>${ready ? `<span class="count">${filterList(v.to).length}</span>` : ""}</a></li>`).join("")}</ul>`;
  }
  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    $('[data-act="nav-open"]').setAttribute("aria-expanded", open);
    if (!wide.matches) $("#side").inert = !open;
    syncScrim();
  }
  function syncScrim() {
    const on = !wide.matches && (document.body.classList.contains("nav-open") || !drawer.hidden);
    scrim.hidden = !on;
    // Wide screens keep the list and the open invoice side by side.
    document.body.classList.toggle("beside", route.view === "invoices" && !drawer.hidden && drawer.classList.contains("in"));
    document.body.classList.toggle("locked", on);
    $(".app").inert = !wide.matches && !drawer.hidden;
    $(".bar").inert = on;
    drawer.setAttribute("aria-modal", on && !drawer.hidden);
  }

  // One floating menu, filled by whichever button opened it.
  let menuOwner = null, menuFill = null;
  function openMenu(btn, fill, label) {
    if (menuOwner === btn) return closeMenu();
    closeMenu();
    menuOwner = btn; menuFill = fill;
    btn.setAttribute("aria-expanded", "true");
    menu.innerHTML = fill();
    menu.setAttribute("aria-label", label);
    menu.setAttribute("role", "group");
    menu.hidden = false;
    placeMenu();
    $("input:checked, button, input", menu)?.focus({ preventScroll: true });
  }
  function placeMenu() {
    const b = menuOwner.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = clamp(b.right - w > b.left ? b.left : Math.max(b.left, 0), 8, innerWidth - w - 8) + "px";
    menu.style.top = (b.bottom + 4 + h > innerHeight - 8 ? Math.max(8, b.top - h - 4) : b.bottom + 4) + "px";
  }
  function closeMenu(focus) {
    if (!menuOwner) return;
    const key = menuOwner.dataset.k, el = menuOwner.isConnected ? menuOwner : key && $(`[data-k="${key}"]`);
    menuOwner.setAttribute("aria-expanded", "false");
    menu.hidden = true; menuOwner = menuFill = null;
    if (focus) el?.focus();
  }
  const segmented = (name, options, value, act) => `<div class="seg" role="radiogroup" aria-label="${name}">${Object.entries(options).map(([k, v]) => `<button type="button" role="radio" aria-checked="${k === value}" tabindex="${k === value ? 0 : -1}" data-act="${act}" data-v="${k}" data-k="${act}-${k}">${v}</button>`).join("")}</div>`;
  const displayMenu = () => `<div class="menu-pad"><p>Theme</p>${segmented("Theme", THEMES, prefs.theme, "theme")}<p>Row height</p>${segmented("Row height", DENSITY, density(), "density")}</div>`;

  function showTip(html, x, y) {
    tip.innerHTML = html;
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.transform = `translate(${clamp(x - w / 2, 8, innerWidth - w - 8)}px, ${y - h - 10 < 8 ? y + 18 : y - h - 10}px)`;
  }
  const hideTip = () => { tip.hidden = true; };

  function toast(text, undo) {
    const box = $("#toasts"), el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<span></span>`;
    el.firstChild.textContent = text;
    const bye = () => el.remove();
    let timer = setTimeout(bye, undo ? 7000 : 3500);
    if (undo) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = "Undo";
      b.onclick = () => { undo(); bye(); main.focus({ preventScroll: true }); };
      el.append(b);
    }
    el.onpointerenter = () => clearTimeout(timer);
    el.onpointerleave = () => { timer = setTimeout(bye, 2500); };
    box.replaceChildren(el);
  }

  // Redraw without losing the keyboard position.
  function keepFocus(fn) {
    const a = document.activeElement, k = a?.dataset?.k;
    fn();
    if (k && !a.isConnected) $(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
  }

  const statusMark = (s) => `<span class="st st-${s}">${icon("s-" + s)}${L.status[s]}</span>`;
  const sevMark = (s) => `<i class="sev sev-${s}" role="img" aria-label="${L.severity[s]} difference"></i>`;
  const dueText = (r) => {
    if (!r.held) return dm(day(r.due));
    if (r.days < 0) return `${plural(-r.days, "day")} late`;
    return r.days === 0 ? "Today" : dm(day(r.due));
  };
  const isSoon = (r) => r.held && r.days <= prefs.rules.dueSoon;

  /* 5  Overview -------------------------------------------------------------- */
  const RANGES = { 7: "7 days", 30: "30 days", 90: "90 days" };
  const range = () => (RANGES[route.q.get("range")] ? Number(route.q.get("range")) : 30);
  let asTable = false;

  // Daily totals with today's decisions and arrivals from this session added.
  function daily() {
    const rows = db.raw.daily.map((d) => ({ date: d[0], n: d[1], billed: d[2], heldN: d[3], held: d[4], decided: d[5], hours: d[6], removed: d[7] }));
    const t = rows.at(-1);
    for (const r of db.list) {
      if (db.raw.incoming.some((x) => x.id === r.id)) { t.n++; t.heldN++; t.billed += r.billed; t.held += r.billed; }
      if (r.status === "approved" && r.base.status !== "approved") {
        t.decided++;
        t.hours += Math.max(0, (new Date(db.raw.asOf) - new Date(r.received)) / 36e5);
        if (r.pay === "contract") t.removed += r.diff;
      }
    }
    return rows;
  }
  const FIGURES = [
    { name: "Billed", of: (d) => sum(d, (x) => x.billed), show: big },
    { name: "Cleared on arrival", of: (d) => 100 - (100 * sum(d, (x) => x.held)) / (sum(d, (x) => x.billed) || 1), show: (v) => v.toFixed(1) + "%" },
    { name: "Overcharges removed", of: (d) => sum(d, (x) => x.removed), show: big },
    { name: "Average time on hold", of: (d) => sum(d, (x) => x.hours) / (sum(d, (x) => x.decided) || 1) / 24, show: (v) => v.toFixed(1) + " days" }
  ];
  function spark(values) {
    const lo = Math.min(...values), span = Math.max(...values) - lo || 1, W = 72, H = 22;
    const pts = values.map((v, i) => [(3 + (i * (W - 8)) / (values.length - 1)).toFixed(1), (H - 4 - ((v - lo) / span) * (H - 8)).toFixed(1)]);
    const [ex, ey] = pts.at(-1);
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts.map((p) => p.join()).join(" ")}"/><circle cx="${ex}" cy="${ey}" r="2.5"/></svg>`;
  }

  function drawOverview() {
    const n = range();
    main.innerHTML = `
      <div class="head">
        <h1>Overview</h1>
        <time datetime="${db.raw.asOf}">${WD[db.today.getDay()]} ${dm(db.today)}, ${db.raw.asOf.slice(11)}</time>
        <div class="push">${segmented("Period", Object.fromEntries(Object.entries(RANGES).map(([k, v]) => [k, phone.matches ? k + "d" : "Last " + v])), String(n), "range")}</div>
      </div>
      <section class="figures" id="figures" aria-label="Key figures"></section>
      <section class="yard-wrap" aria-labelledby="h-yard">
        <div class="sub">
          <h2 id="h-yard">On hold by payment date</h2>
          <ul class="legend" id="sev-legend"></ul>
        </div>
        <div class="yard" id="yard"></div>
      </section>
      <div class="split">
        <section aria-labelledby="h-flow">
          <div class="sub"><h2 id="h-flow"></h2>
            <ul class="legend"><li><i class="k-clear"></i>Cleared on arrival</li><li><i class="k-held"></i>Put on hold</li></ul>
            <button class="icon-btn push" type="button" data-act="as-table" data-k="as-table" aria-pressed="${asTable}" aria-label="Show as table" title="Show as table">${icon("i-table")}</button>
          </div>
          <div class="flow" id="flow"></div>
        </section>
        <section aria-labelledby="h-next">
          <div class="sub"><h2 id="h-next">Next to decide</h2><span id="arrivals" class="push"></span></div>
          <div id="queue"></div>
        </section>
      </div>`;
    updateOverview();
  }
  function updateOverview() { drawFigures(); drawYard(); drawFlow(); drawQueue(); }

  function drawFigures() {
    const n = range(), rows = daily(), now = rows.slice(-n), prev = rows.slice(-2 * n, -n);
    const open = held(), late = open.filter((r) => r.days < 0).length;
    const step = n === 7 ? 1 : Math.ceil(n / 12);
    const bins = []; for (let e = now.length; e > 0; e -= step) bins.unshift(now.slice(Math.max(0, e - step), e));
    $("#figures").innerHTML = `
      <div class="lead"><h2>On hold</h2><p class="lead-num">${money(sum(open, (r) => r.billed))}</p>
        <p class="note">${plural(open.length, "invoice")}${late ? `, <a href="${link("invoices", { due: "late" })}" data-k="late">${late} past the payment date</a>` : ""}</p></div>
      ${FIGURES.map((f) => {
        const a = f.of(now), b = f.of(prev);
        return `<div class="fig"><h2>${f.name}</h2><p class="fig-num">${f.show(a)}${spark(bins.filter((x) => f.name !== "Average time on hold" || sum(x, (d) => d.decided)).map(f.of))}</p><p class="note">was ${f.show(b)}<span class="sr"> in the ${n} days before</span></p></div>`;
      }).join("")}`;
  }

  // Payment-date chart. One block per invoice; blocks are kept between redraws so they can move.
  const yardCols = () => {
    const count = phone.matches ? 7 : 12;
    const cols = [{ key: "late", top: "Late", from: -Infinity, to: -1 }];
    let d = new Date(db.today);
    for (let i = 0; i < count; i++) {
      while (d.getDay() % 6 === 0) d = addDays(d, 1);
      cols.push({ key: iso(d), top: i === 0 ? "Today" : WD[d.getDay()], sub: i === 0 && phone.matches ? "" : phone.matches ? String(d.getDate()) : dm(d), long: `${WD[d.getDay()]} ${dm(d)}`, from: i, to: i });
      d = addDays(d, 1);
    }
    cols.push({ key: "later", top: "Later", from: count, to: Infinity });
    return cols;
  };
  function drawYard() {
    const box = $("#yard"), band = bands(), open = held();
    $("#sev-legend").innerHTML = `<li class="legend-title">Over contract</li><li><i class="sev sev-low"></i>${band.low}</li><li><i class="sev sev-medium"></i>${band.medium}</li><li><i class="sev sev-high"></i>${band.high}</li>`;
    if (!open.length) { box.innerHTML = `<div class="blank"><strong>Nothing is on hold</strong><p>Invoices that differ from their contract appear here on their payment date.</p></div>`; return; }
    let cols = yardCols();
    const H = phone.matches ? 176 : clamp(Math.round(innerHeight * 0.26), 168, 320);
    let inCol = cols.map((c) => open.filter((r) => r.days >= c.from && r.days <= c.to).sort((a, b) => b.diff - a.diff || (a.id < b.id ? -1 : 1)));
    // A long tail of later invoices would flatten the days that matter, so it becomes a link.
    const later = inCol.at(-1), size = (l) => sum(l, (r) => r.billed);
    const tail = later.length && (phone.matches || size(later) > 1.5 * Math.max(0, ...inCol.slice(0, -1).map(size)));
    if (tail || !later.length) { cols = cols.slice(0, -1); inCol = inCol.slice(0, -1); }
    const top = Math.max(1, ...inCol.map(size));
    const step = [1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 1e5].find((s) => top / s <= 3.6) || 2e5;
    const max = Math.max(step, top * 1.02), px = (v) => (v / max) * H;
    if (!$(".plot", box)) box.innerHTML = `<div class="plot"><div class="grid"></div><div class="cols"></div></div><p class="yard-more"></p>`;
    const plot = $(".plot", box);
    $(".yard-more", box).innerHTML = tail ? `<a href="${link("invoices", { due: "later" })}" data-k="col-later">${plural(later.length, "invoice")} later, ${money(size(later))}</a>` : "";
    plot.style.setProperty("--h", H + "px");
    plot.style.setProperty("--n", cols.length);
    let lines = ""; for (let v = 0; v <= max; v += step) lines += `<div style="bottom:${px(v)}px"><span>${v ? short.format(v) : "$0"}</span></div>`;
    $(".grid", plot).innerHTML = lines;
    $(".cols", plot).innerHTML = cols.map((c, i) => {
      const total = sum(inCol[i], (r) => r.billed);
      const label = `<b>${c.top}</b><span>${c.sub || (c.sub === "" ? "" : "&nbsp;")}</span>`;
      return `<div class="col ${c.key === "late" ? "is-late" : ""}">${total ? `<span class="col-total" style="bottom:${px(total) + 4}px">${tenth.format(total)}</span><a class="col-label" data-k="col-${c.key}" href="${link("invoices", { due: c.key })}" aria-label="${c.long || c.top}: ${plural(inCol[i].length, "invoice")}, ${money(total)}. Open in Invoices">${label}</a>` : `<span class="col-label">${label}</span>`}</div>`;
    }).join("");
    const live = new Set(inCol.flat().map((r) => r.id));
    $$(".box", plot).forEach((el) => {
      if (live.has(el.dataset.id) || el.classList.contains("gone")) return;
      if (calm.matches) return el.remove();
      el.classList.add("gone"); el.tabIndex = -1; setTimeout(() => el.remove(), 240);
    });
    const boxW = (plot.clientWidth / cols.length) * 0.82;
    let order = 0;
    inCol.forEach((list, i) => {
      let y = 0;
      for (const r of list) {
        let el = $(`.box[data-id="${CSS.escape(r.id)}"]:not(.gone)`, plot);
        if (!el) { el = document.createElement("button"); el.type = "button"; el.className = "box"; el.dataset.id = r.id; el.dataset.act = "open"; plot.append(el); }
        const h = Math.max(6, px(r.billed) - 2);
        el.className = `box sev-${r.severity}`;
        el.style.setProperty("--i", i);
        el.style.bottom = y + "px"; el.style.height = h + "px";
        el.tabIndex = order++ ? -1 : 0;
        el.dataset.col = i;
        el.textContent = h >= 17 && boxW >= 38 ? tenth.format(r.billed) : "";
        el.setAttribute("aria-label", `${r.id}, ${r.carrierName}, ${L.reason[r.reason]}, ${money(r.billed)}, ${dueText(r)}`);
        el.setAttribute("aria-current", route.q.get("open") === r.id);
        y += px(r.billed);
      }
    });
  }
  const invoiceTip = (r) => `<b>${money(r.billed)}</b> <span>${esc(r.id)}</span><br>${esc(r.carrierName)}<br><span>${L.reason[r.reason]}, ${r.diff ? signed(r.diff) + " against contract" : "matches contract"}</span>`;

  // Daily chart.
  let flowBins = [], flowAt = -1;
  function drawFlow() {
    const box = $("#flow"), n = range(), rows = daily().slice(-n);
    const size = n === 90 ? 7 : 1;
    flowBins = [];
    for (let e = rows.length; e > 0; e -= size) {
      const part = rows.slice(Math.max(0, e - size), e);
      flowBins.unshift({ from: day(part[0].date), to: day(part.at(-1).date), billed: sum(part, (x) => x.billed), held: sum(part, (x) => x.held), n: sum(part, (x) => x.n), heldN: sum(part, (x) => x.heldN) });
    }
    $("#h-flow").textContent = n === 90 ? "Billed by week" : "Billed by day";
    const when = (b) => (size > 1 ? `${dm(b.from)} to ${dm(b.to)}` : `${WD[b.from.getDay()]} ${dm(b.from)}`);
    flowBins.forEach((b) => { b.when = when(b); });
    if (asTable) {
      box.innerHTML = `<div class="scroll" tabindex="0" role="region" aria-labelledby="h-flow"><table class="mini"><thead><tr><th scope="col">${size > 1 ? "Week" : "Day"}</th><th scope="col">Invoices</th><th scope="col">Billed</th><th scope="col">Put on hold</th></tr></thead><tbody>${[...flowBins].reverse().map((b) => `<tr><th scope="row">${b.when}</th><td>${b.n}</td><td>${whole.format(b.billed)}</td><td>${whole.format(b.held)}</td></tr>`).join("")}</tbody></table></div>`;
      return;
    }
    const W = Math.max(260, box.clientWidth), H = 232, left = 44, bottom = 24, topPad = 8, ph = H - bottom - topPad;
    const max0 = Math.max(...flowBins.map((b) => b.billed));
    const step = [5e4, 1e5, 2e5, 2.5e5, 5e5, 1e6].find((s) => max0 / s <= 5) || 2e6;
    const max = Math.ceil(max0 / step) * step, y = (v) => topPad + ph - (v / max) * ph;
    const band = (W - left) / flowBins.length, bw = Math.min(24, Math.max(3, band * 0.68));
    const every = Math.ceil(flowBins.length / Math.max(3, Math.floor((W - left) / 62)));
    let s = "";
    for (let v = 0; v <= max; v += step) s += `<line class="g" x1="${left}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${left - 8}" y="${y(v) + 4}" text-anchor="end">${v ? short.format(v) : "$0"}</text>`;
    const cap = (x, y0, w, h) => { const r = Math.min(3, h, w / 2); return `M${x} ${y0 + h}V${y0 + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y0 + h}z`; };
    flowBins.forEach((b, i) => {
      const x = left + i * band + (band - bw) / 2, hy = y(b.held), by = y(b.billed), base = y(0);
      s += `<g class="bin" data-i="${i}"><rect class="hit" x="${left + i * band}" y="0" width="${band}" height="${H - bottom}"/>`;
      if (b.held > 0) s += `<rect class="b-held" x="${x}" y="${hy}" width="${bw}" height="${Math.max(1, base - hy)}"/>`;
      const h = hy - 2 - by; if (h > 0) s += `<path class="b-clear" d="${cap(x, by, bw, h)}"/>`;
      s += `</g>`;
      if ((flowBins.length - 1 - i) % every === 0) s += `<text x="${clamp(x + bw / 2, left + 16, W - 18)}" y="${H - 6}" text-anchor="middle">${dm(b.to)}</text>`;
    });
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" tabindex="0" role="img" data-k="flow" aria-label="${$("#h-flow").textContent}, last ${n} days. Total ${money(sum(flowBins, (b) => b.billed))}. Use the arrow keys to read each bar.">${s}</svg><p class="sr" aria-live="polite" id="flow-say"></p>`;
    flowAt = -1;
  }
  function pointFlow(i, say) {
    const svg = $("#flow svg"); if (!svg) return;
    $$(".bin", svg).forEach((g) => g.classList.toggle("on", Number(g.dataset.i) === i));
    svg.classList.toggle("pointing", i >= 0);
    flowAt = i;
    if (i < 0) return hideTip();
    const b = flowBins[i], r = $(`.bin[data-i="${i}"] .hit`, svg).getBoundingClientRect(), bar = $(`.bin[data-i="${i}"] :not(.hit)`, svg);
    const topY = Math.min(...$$(`.bin[data-i="${i}"] :not(.hit)`, svg).map((e) => e.getBoundingClientRect().top), bar ? Infinity : r.bottom);
    showTip(`<span>${b.when}</span><br><b>${whole.format(b.billed)}</b> <span>billed on ${plural(b.n, "invoice")}</span><br><i class="k-held"></i><b>${whole.format(b.held)}</b> <span>put on hold</span>`, r.left + r.width / 2, topY);
    if (say) $("#flow-say").textContent = `${b.when}: ${whole.format(b.billed)} billed, ${whole.format(b.held)} put on hold`;
  }

  const nextUp = () => held().filter((r) => r.status !== "carrier").sort((a, b) => a.days - b.days || b.diff - a.diff);
  function drawQueue() {
    const all = nextUp();
    $("#arrivals").innerHTML = !arrived && arrivalReady && db.raw.incoming.length ? `<button class="btn small" type="button" data-act="arrivals" data-k="arrivals">Show ${plural(db.raw.incoming.length, "new invoice")}</button>` : "";
    $("#queue").innerHTML = all.length ? `<ul class="queue">${all.slice(0, 5).map((r) => `
      <li><button type="button" data-act="open" data-id="${esc(r.id)}" data-k="q-${esc(r.id)}">
        <span class="q-due ${r.days < 0 ? "late" : ""}">${dueText(r)}</span>
        <span class="q-main"><b>${esc(r.carrierName)}</b><span>${L.reason[r.reason]}${r.status === "escalated" ? ", escalated" : ""}</span></span>
        <span class="q-amt"><b>${money(r.billed)}</b><span>${r.diff ? sevMark(r.severity) + signed(r.diff) : "No difference"}</span></span>
      </button></li>`).join("")}</ul>${all.length > 5 ? `<a class="more" href="${link("invoices", { status: "review,escalated", sort: "due" })}">See all ${all.length}</a>` : ""}`
      : `<div class="blank"><strong>Every invoice has a decision</strong><p>New differences appear here as invoices arrive.</p></div>`;
  }

  /* 6  Invoices -------------------------------------------------------------- */
  const selected = new Set();
  const TABS = [["", "On hold"], ["review", "Needs review"], ["carrier", "With carrier"], ["escalated", "Escalated"], ["approved", "Decided"], ["all", "All"]];
  const FACETS = { region: "Region", severity: "Difference", reason: "Reason", carrier: "Carrier" };
  const facetOptions = (f) => (f === "carrier" ? Object.fromEntries(db.raw.carriers.map((c) => [c.id, c.name])) : L[f]);
  const DUES = { late: "Late", soon: "Late or due soon", later: "Later" };
  const dueName = (v) => DUES[v] || `Pay by ${dm(day(v))}`;

  function filterList(p, skip) {
    const set = (k) => (k === skip || !p[k] ? null : p[k].split(","));
    const st = skip === "status" ? null : p.status === "all" ? null : p.status ? p.status.split(",") : HELD;
    const words = (p.q || "").toLowerCase().split(/\s+/).filter(Boolean);
    const lastCol = phone.matches ? 7 : 12;
    const pick = Object.fromEntries(Object.keys(FACETS).map((k) => [k, set(k)]));
    return db.list.filter((r) => {
      if (st && !st.includes(r.status)) return false;
      for (const k in pick) if (pick[k] && !pick[k].includes(r[k])) return false;
      if (p.owner && (r.owner || "none") !== p.owner) return false;
      if (p.within && !withinTolerance(r)) return false;
      if (p.due) {
        if (p.due === "late" && !(r.held && r.days < 0)) return false;
        if (p.due === "soon" && !isSoon(r)) return false;
        if (p.due === "later" && r.days < lastCol) return false;
        if (!DUES[p.due] && r.due !== p.due) return false;
      }
      if (words.length) {
        const hay = `${r.id} ${r.shipment} ${r.carrierName} ${r.lane} ${L.reason[r.reason]} ${r.owner || ""}`.toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }
  const withinTolerance = (r, rules = prefs.rules) => r.held && r.reason !== "pod" && r.reason !== "duplicate" && Math.abs(r.diff) <= rules.tolerance;

  const COLS = [
    { k: "id", name: "Invoice" }, { k: "carrierName", name: "Carrier" }, { k: "lane", name: "Route", cls: "c-lane" }, { k: "reason", name: "Reason", cls: "c-reason", by: (r) => L.reason[r.reason] },
    { k: "billed", name: "Billed", num: 1 }, { k: "contract", name: "Contract", num: 1, cls: "c-contract" }, { k: "diff", name: "Difference", num: 1 },
    { k: "due", name: "Pay by" }, { k: "status", name: "Status", by: (r) => Object.keys(L.status).indexOf(r.status) }, { k: "owner", name: "Owner", by: (r) => r.owner || "~", cls: "c-owner" }
  ];
  const sorting = () => {
    const c = COLS.find((x) => x.k === route.q.get("sort")) || COLS[7];
    return { col: c, dir: route.q.get("dir") === "desc" ? -1 : 1 };
  };
  function rows() {
    const { col, dir } = sorting(), get = col.by || ((r) => r[col.k]);
    return filterList(Object.fromEntries(route.q)).sort((a, b) => { const x = get(a), y = get(b); return (x < y ? -1 : x > y ? 1 : 0) * dir || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) || (a.id < b.id ? -1 : 1); });
  }

  function drawInvoices() {
    main.innerHTML = `
      <div class="head"><h1>Invoices</h1>
        <div class="push"><button class="btn" type="button" data-act="export" data-k="export" aria-haspopup="true" aria-expanded="false">${icon("i-export")}Export</button></div></div>
      <div class="tabs" id="tabs" role="group" aria-label="Status"></div>
      <div class="tools"><div class="tools-in" id="tools">
        <label class="search">${icon("i-search")}<span class="sr">Search invoices</span><input id="q" type="search" placeholder="Search invoices" autocomplete="off" spellcheck="false" value="${esc(route.q.get("q") || "")}"></label>
        <div class="chips" id="chips"></div>
        <label class="sort-phone"><span class="sr">Sort by</span><select id="sort-phone">${COLS.map((c) => `<option value="${c.k}">${c.name}</option>`).join("")}</select>${icon("i-down")}</label>
      </div><div class="bulk" id="bulk" role="region" aria-label="Actions for selected invoices" hidden></div></div>
      <div id="table"></div>`;
    updateInvoices();
  }
  function updateInvoices() {
    const p = Object.fromEntries(route.q), list = rows();
    for (const id of [...selected]) if (!list.some((r) => r.id === id)) selected.delete(id);
    const others = filterList(p, "status");
    const count = { "": others.filter((r) => r.held).length, all: others.length };
    others.forEach((r) => { count[r.status] = (count[r.status] || 0) + 1; });
    $("#tabs").innerHTML = TABS.map(([k, name]) => `<button type="button" data-act="tab" data-v="${k}" data-k="tab-${k}" aria-pressed="${(p.status || "") === k}">${name}<span>${count[k] || 0}</span></button>`).join("");
    const extra = [];
    if (p.due) extra.push(["due", dueName(p.due)]);
    if (p.owner) extra.push(["owner", p.owner === CFG.brand.user ? "Assigned to me" : p.owner]);
    if (p.within) extra.push(["within", `Within ${whole.format(prefs.rules.tolerance)}`]);
    const any = Object.keys(FACETS).some((k) => p[k]) || extra.length || p.q;
    $("#chips").innerHTML = Object.entries(FACETS).map(([k, name]) => {
      const v = p[k]?.split(",") || [];
      return `<button class="chip ${v.length ? "on" : ""}" type="button" data-act="facet" data-v="${k}" data-k="facet-${k}" aria-haspopup="true" aria-expanded="${menuOwner?.dataset.k === "facet-" + k}">${name}${v.length ? `: ${v.length === 1 ? esc(facetOptions(k)[v[0]]) : v.length}` : ""}${icon("i-down")}</button>`;
    }).join("") + extra.map(([k, name]) => `<button class="chip on" type="button" data-act="unset" data-v="${k}" data-k="x-${k}" aria-label="Remove filter: ${esc(name)}">${esc(name)}${icon("i-close")}</button>`).join("")
      + (any ? `<button class="text-btn" type="button" data-act="clear" data-k="clear">Clear filters</button>` : "");
    if (menuOwner && !menuOwner.isConnected) menuOwner = $(`[data-k="${menuOwner.dataset.k}"]`);
    const q = $("#q"); if (document.activeElement !== q) q.value = p.q || "";
    $("#sort-phone").value = sorting().col.k;
    drawTable(list, any);
    drawBulk(list);
  }

  function drawTable(list, filtered) {
    const box = $("#table"), { col, dir } = sorting(), openId = route.q.get("open");
    if (!list.length) {
      box.innerHTML = db.list.length && (filtered || route.q.get("status"))
        ? `<div class="blank"><strong>No invoices match</strong><p>Remove a filter or search for something else.</p><button class="btn" type="button" data-act="clear">Clear filters</button></div>`
        : `<div class="blank"><strong>Nothing is on hold</strong><p>Invoices that differ from their contract are listed here with the reason and the amount.</p></div>`;
      return;
    }
    const all = list.every((r) => selected.has(r.id)), some = !all && list.some((r) => selected.has(r.id));
    box.innerHTML = `<table class="data" role="table"><caption class="sr">Invoices, sorted by ${col.name}</caption>
      <thead role="rowgroup"><tr role="row"><th role="columnheader" class="c-check"><label class="tick"><input type="checkbox" data-all data-k="all" ${all ? "checked" : ""} aria-label="Select all ${list.length} invoices"><i>${icon("i-check")}</i></label></th>
      ${COLS.map((c) => `<th role="columnheader" scope="col" class="${c.num ? "num " : ""}${c.cls || ""}" aria-sort="${c === col ? (dir > 0 ? "ascending" : "descending") : "none"}"><button type="button" data-act="sort" data-v="${c.k}" data-k="sort-${c.k}">${c.name}${icon("i-down")}</button></th>`).join("")}</tr></thead>
      <tbody role="rowgroup">${list.map((r) => `<tr role="row" data-row="${esc(r.id)}" class="${selected.has(r.id) ? "picked" : ""} ${openId === r.id ? "open" : ""}">
        <td role="cell" class="c-check"><label class="tick"><input type="checkbox" data-pick="${esc(r.id)}" data-k="p-${esc(r.id)}" ${selected.has(r.id) ? "checked" : ""} aria-label="Select ${esc(r.id)}"><i>${icon("i-check")}</i></label></td>
        <td role="cell" class="c-id"><button type="button" data-act="open" data-id="${esc(r.id)}" data-k="r-${esc(r.id)}">${esc(r.id)}</button></td>
        <td role="cell" class="c-carrier">${esc(r.carrierName)}</td>
        <td role="cell" class="c-lane">${esc(r.lane)}</td>
        <td role="cell" class="c-reason">${L.reason[r.reason]}</td>
        <td role="cell" class="num c-billed">${money(r.billed)}</td>
        <td role="cell" class="num c-contract">${money(r.contract)}</td>
        <td role="cell" class="num c-diff">${r.diff ? `<b>${signed(r.diff)}</b>${sevMark(r.severity)}` : `<span class="dim">None</span><i class="sev"></i>`}</td>
        <td role="cell" class="c-due ${r.held && r.days < 0 ? "late" : ""}">${dueText(r)}</td>
        <td role="cell" class="c-status"><label class="pick st-${r.status}">${icon("s-" + r.status)}<select data-status="${esc(r.id)}" data-k="s-${esc(r.id)}" aria-label="Status of ${esc(r.id)}">${Object.entries(L.status).map(([k, v]) => `<option value="${k}" ${k === r.status ? "selected" : ""}>${v}</option>`).join("")}</select>${icon("i-down", "arr")}</label></td>
        <td role="cell" class="c-owner">${r.owner ? esc(r.owner) : '<span class="dim">No owner</span>'}</td></tr>`).join("")}</tbody>
      <tfoot role="rowgroup"><tr role="row"><td role="cell"></td><th role="rowheader" scope="row" colspan="2">${plural(list.length, "invoice")}</th><td role="cell" class="c-lane"></td><td role="cell" class="c-reason"></td><td role="cell" class="num">${money(sum(list, (r) => r.billed))}</td><td role="cell" class="num c-contract">${money(sum(list, (r) => r.contract))}</td><td role="cell" class="num c-diff"><b>${signed(Math.round(sum(list, (r) => r.diff) * 100) / 100)}</b><i class="sev"></i></td><td role="cell"></td><td role="cell"></td><td role="cell" class="c-owner"></td></tr></tfoot></table>`;
    const a = $("[data-all]", box); if (a) a.indeterminate = some;
  }
  function drawBulk(list) {
    const on = selected.size > 0, bulk = $("#bulk"), pick = list.filter((r) => selected.has(r.id));
    $("#tools").classList.toggle("covered", on); $("#tools").inert = on; bulk.hidden = !on;
    document.body.classList.toggle("has-bulk", on);
    if (!on) return;
    bulk.innerHTML = `<b>${pick.length} selected</b><span class="bulk-sum">${money(sum(pick, (r) => r.billed))}</span>
      <button class="btn primary" type="button" data-act="bulk-approve" data-k="b-ok">Approve at contract amount</button>
      <button class="btn" type="button" data-act="bulk-escalate" data-k="b-esc">Escalate</button>
      <button class="btn" type="button" data-act="bulk-owner" data-k="b-own" aria-haspopup="true" aria-expanded="false">Assign${icon("i-down")}</button>
      <button class="btn" type="button" data-act="bulk-export" data-k="b-exp" aria-haspopup="true" aria-expanded="false">Export${icon("i-down")}</button>
      <button class="icon-btn push" type="button" data-act="bulk-clear" data-k="b-x" aria-label="Clear selection">${icon("i-close")}</button>`;
  }

  // Export
  const FIELDS = [["invoice", (r) => r.id], ["shipment", (r) => r.shipment], ["carrier", (r) => r.carrierName], ["origin", (r) => r.origin], ["destination", (r) => r.destination], ["region", (r) => L.region[r.region]],
    ["reason", (r) => L.reason[r.reason]], ["billed", (r) => r.billed], ["contract", (r) => r.contract], ["difference", (r) => r.diff], ["severity", (r) => L.severity[r.severity]], ["received", (r) => r.received], ["pay_by", (r) => r.due],
    ["status", (r) => L.status[r.status]], ["amount_to_pay", (r) => (r.status === "approved" ? paid(r) : "")], ["owner", (r) => r.owner || ""], ["finding", (r) => r.finding]];
  function csvCell(v) {
    if (typeof v === "number") return v.toFixed(2);
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;                    // spreadsheet formulas stay text
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  function save(list, kind) {
    const body = kind === "csv"
      ? "﻿" + [FIELDS.map((f) => f[0]).join(","), ...list.map((r) => FIELDS.map((f) => csvCell(f[1](r))).join(","))].join("\r\n")
      : JSON.stringify(list.map((r) => ({ ...Object.fromEntries(FIELDS.map(([k, f]) => [k, f(r) === "" ? null : f(r)])), lines: r.lines.map(([charge, contract, billed]) => ({ charge, contract, billed })), history: r.events.map(([at, by, action, detail]) => ({ at, by, action, ...(detail ? { detail } : {}) })) })), null, 2);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: kind === "csv" ? "text/csv;charset=utf-8" : "application/json" }));
    a.download = `invoices-${db.raw.asOf.slice(0, 10)}.${kind}`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(`${a.download} saved with ${plural(list.length, "invoice")}`);
  }
  const exportMenu = (list) => () => `<div class="menu-list"><button type="button" data-act="save" data-v="csv">CSV, ${plural(list().length, "invoice")}</button><button type="button" data-act="save" data-v="json">JSON with charges and history</button></div>`;
  let exportList = () => [];

  /* 7  Carriers -------------------------------------------------------------- */
  const REASONS = Object.keys(L.reason);
  function drawCarriers() {
    const by = route.q.get("by") === "count" ? "count" : "amount";
    const value = (l) => (by === "count" ? l.length : sum(l, (r) => Math.max(0, r.diff)));
    const show = (v) => (by === "count" ? String(v) : whole.format(v));
    const lines = db.raw.carriers.map((c) => {
      const mine = db.list.filter((r) => r.carrier === c.id);
      return { c, mine, cells: REASONS.map((k) => mine.filter((r) => r.reason === k)), total: value(mine), hold: mine.filter((r) => r.held).length };
    }).sort((a, b) => b.total - a.total);
    const top = Math.max(1, ...lines.flatMap((l) => l.cells.map(value)));
    main.innerHTML = `
      <div class="head"><h1>Carriers</h1><div class="push">${segmented("Measure", { amount: "Over contract", count: "Invoices" }, by, "by")}</div></div>
      ${!db.list.length ? `<div class="blank"><strong>No differences yet</strong><p>Each carrier's differences are grouped here by reason.</p></div>` : `
      <table class="matrix"><caption class="sr">${by === "count" ? "Invoices" : "Amount over contract"} by carrier and reason</caption>
        <thead><tr><th scope="col">Carrier</th>${REASONS.map((k) => `<th scope="col" class="num">${L.reason[k]}</th>`).join("")}<th scope="col" class="num">Total</th><th scope="col" class="num">On hold</th></tr></thead>
        <tbody>${lines.map((l) => `<tr><th scope="row"><b>${esc(l.c.name)}</b><span>Net ${l.c.terms} days</span></th>
          ${l.cells.map((cell, i) => {
            if (!cell.length) return `<td class="none"><span class="sr">None</span></td>`;
            const v = value(cell);
            return `<td><a data-k="m-${l.c.id}-${i}" href="${link("invoices", { status: "all", carrier: l.c.id, reason: REASONS[i] })}" style="--p:${Math.round(12 + 88 * Math.sqrt(v / top))}%"><span class="cell-name">${L.reason[REASONS[i]]}</span><span>${show(v)}</span><span class="sr">, ${plural(cell.length, "invoice")}</span></a></td>`;
          }).join("")}
          <td class="num total">${show(l.total)}</td><td class="num hold">${l.hold}<span class="cell-name"> on hold</span></td></tr>`).join("")}</tbody>
        <tfoot><tr><th scope="row">All carriers</th>${REASONS.map((k, i) => `<td class="num">${show(value(lines.flatMap((l) => l.cells[i])))}</td>`).join("")}<td class="num total">${show(value(db.list))}</td><td class="num hold">${held().length}<span class="cell-name"> on hold</span></td></tr></tfoot>
      </table>`}`;
  }

  /* 8  Settings -------------------------------------------------------------- */
  let draft = null;
  const SLIDERS = [
    { k: "medium", name: "Medium difference from", min: 50, max: 1000, step: 25, show: (v) => whole.format(v) },
    { k: "high", name: "High difference from", min: 100, max: 3000, step: 50, show: (v) => whole.format(v) },
    { k: "tolerance", name: "Suggest approval up to", min: 0, max: 500, step: 5, show: (v) => whole.format(v) },
    { k: "dueSoon", name: "Due soon", min: 1, max: 10, step: 1, show: (v) => plural(v, "business day") }
  ];
  function drawSettings() {
    draft = { ...prefs.rules };
    main.innerHTML = `
      <div class="head"><h1>Settings</h1></div>
      <form class="rules" id="rules" novalidate>
        <div class="rules-form"><h2>Alert rules</h2>
          ${SLIDERS.map((s) => `<div class="slide"><label for="r-${s.k}">${s.name}</label><output for="r-${s.k}" id="o-${s.k}"></output><input type="range" id="r-${s.k}" data-rule="${s.k}" min="${s.min}" max="${s.max}" step="${s.step}" value="${draft[s.k]}"></div>`).join("")}
          <div class="field"><label for="r-email">Send alerts to</label><input type="email" id="r-email" data-rule="email" autocomplete="off" value="${esc(draft.email)}" aria-describedby="e-email"><p class="err" id="e-email" hidden></p></div>
          <p class="err" id="e-order" role="alert" hidden></p>
          <div class="row"><button class="btn primary" type="submit" id="rules-save">Save alert rules</button><button class="btn" type="button" data-act="rules-discard" id="rules-discard">Discard changes</button></div>
        </div>
        <div class="rules-view" aria-live="polite" id="rules-view"></div>
      </form>
      <section class="set"><h2>Display</h2>
        <div class="themes" role="radiogroup" aria-label="Theme">${Object.entries(THEMES).map(([k, v]) => `<button type="button" role="radio" data-act="theme" data-v="${k}" data-k="t-${k}"><span class="swatch" data-theme="${k}" aria-hidden="true"><i class="w1"></i><i class="w2"></i><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i></span>${v}</button>`).join("")}</div>
        <div class="row" id="set-density"></div>
      </section>
      <section class="set"><h2>Keyboard</h2>
        <dl class="keys"><div><dt>Search and commands</dt><dd><kbd>${mac ? "⌘ K" : "Ctrl K"}</kbd> or <kbd>/</kbd></dd></div><div><dt>Next or previous invoice</dt><dd><kbd>J</kbd> <kbd>K</kbd></dd></div><div><dt>Close</dt><dd><kbd>Esc</kbd></dd></div></dl></section>
      <section class="set"><h2>Data</h2>
        <div class="row"><button class="btn" type="button" data-act="export-all" data-k="export-all" aria-haspopup="true" aria-expanded="false">Export all invoices${icon("i-down")}</button><button class="btn" type="button" data-act="reset" data-k="reset">Reset decisions and notes</button></div></section>`;
    updateSettings(); updateRules();
  }
  function updateSettings() {
    $$(".themes button").forEach((b) => { const on = b.dataset.v === prefs.theme; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
    $("#set-density").innerHTML = `<span class="row-label">Row height</span>${segmented("Row height", DENSITY, density(), "density")}`;
  }
  function updateRules() {
    const open = held(), n = { high: 0, medium: 0, low: 0 };
    open.forEach((r) => { n[severity(r.diff, draft)]++; });
    SLIDERS.forEach((s) => { const el = $("#r-" + s.k); el.value = draft[s.k]; $("#o-" + s.k).textContent = s.show(draft[s.k]); el.setAttribute("aria-valuetext", s.show(draft[s.k])); el.style.setProperty("--p", ((draft[s.k] - s.min) / (s.max - s.min)) * 100 + "%"); });
    const within = open.filter((r) => withinTolerance(r, draft)).length, soon = open.filter((r) => r.days <= draft.dueSoon).length;
    const dirty = Object.keys(draft).some((k) => draft[k] !== prefs.rules[k]);
    const bad = draft.high <= draft.medium;
    $("#e-order").hidden = !bad; $("#e-order").textContent = bad ? `Set High above ${whole.format(draft.medium)}` : "";
    $("#rules-discard").hidden = !dirty;
    const part = (k) => (n[k] ? `<span class="sev-${k}" style="flex:${n[k]}">${n[k]}</span>` : "");
    $("#rules-view").innerHTML = `<h2>${plural(open.length, "invoice")} on hold with these rules</h2>
      ${bad ? "" : `<div class="stack" role="img" aria-label="${n.high} high, ${n.medium} medium, ${n.low} low">${part("high")}${part("medium")}${part("low")}</div>
      <ul class="legend"><li><i class="sev sev-high"></i>High, ${bands(draft).high}</li><li><i class="sev sev-medium"></i>Medium, ${bands(draft).medium}</li><li><i class="sev sev-low"></i>Low, ${bands(draft).low}</li></ul>`}
      <dl><div><dt>Late or due soon</dt><dd>${soon}</dd></div><div><dt>Suggested for approval</dt><dd>${within}</dd></div></dl>
      ${within && !dirty ? `<button class="btn" type="button" data-act="pick-within">Select ${within === 1 ? "it" : "them"} in Invoices</button>` : ""}`;
  }
  function saveRules(e) {
    e.preventDefault();
    const mail = $("#r-email"), ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email), err = $("#e-email");
    err.hidden = ok; err.textContent = ok ? "" : "Enter an address like name@company.com"; mail.setAttribute("aria-invalid", !ok);
    if (!ok) return mail.focus();
    if (draft.high <= draft.medium) return $("#r-high").focus();
    const before = { ...prefs.rules };
    const put = (r) => { prefs.rules = { ...r }; applyPrefs(); rebuild(); drawNav(); if (route.view === "settings") { draft = { ...r }; $("#r-email").value = r.email; updateRules(); } else refresh(); };
    put(draft);
    toast("Alert rules saved", () => put(before));
  }

  /* 9  Invoice drawer -------------------------------------------------------- */
  let drawerId = null, returnTo = null;
  const payChoice = {};
  const listOrder = () => (route.view === "invoices" ? rows() : nextUp());
  const openInvoice = (id) => { if (drawer.hidden) returnTo = document.activeElement?.dataset?.k || null; patchUrl({ open: id }, !drawer.hidden); };
  const closeDrawer = () => patchUrl({ open: "" });

  const SAY = {
    received: () => "Invoice received", held: (r) => `Held for review: ${L.reason[r.reason].toLowerCase()}`, assigned: (r, d) => (d ? `Assigned to ${esc(d)}` : "Owner removed"),
    carrier: () => "Query sent to the carrier", escalated: () => "Escalated", reopened: () => "Reopened",
    approved: (r, d) => (d === "contract" && r.contract === 0 ? "Rejected, nothing to pay" : `Approved at the ${d === "contract" ? "contract" : "billed"} amount, ${money(d === "contract" ? r.contract : r.billed)}`)
  };
  const at = (s) => `${dm(day(s))}, ${s.slice(11)}`;

  function drawDrawer() {
    const id = route.q.get("open"), r = id && byId(id);
    if (!r) {
      if (drawer.hidden) return;
      drawer.classList.remove("in"); document.body.classList.remove("beside"); drawerId = null;
      const done = () => { if (!drawerId) { drawer.hidden = true; syncScrim(); } };
      calm.matches ? done() : setTimeout(done, 200);
      drawer.setAttribute("aria-modal", "false"); $(".app").inert = false; scrim.hidden = true;
      const back = returnTo && $(`[data-k="${CSS.escape(returnTo)}"]`);
      (back || main).focus({ preventScroll: true });
      if (route.view === "overview") drawYard();
      return;
    }
    const fresh = drawerId !== id, typed = !fresh ? $("#note")?.value : "", scroll = fresh ? 0 : $(".d-body", drawer)?.scrollTop || 0;
    const wasFocused = drawer.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    drawerId = id;
    const order = listOrder(), pos = order.findIndex((x) => x.id === id);
    const pay = payChoice[id] || r.pay || (r.diff > 0 ? "contract" : "billed");
    const amount = pay === "contract" ? r.contract : r.billed;
    const reject = pay === "contract" && r.contract === 0;
    const due = day(r.due), when = !r.held ? `Pay by ${WD[due.getDay()]} ${dm(due)}` : r.days < 0 ? `Payment was due ${WD[due.getDay()]} ${dm(due)}` : r.days === 0 ? "Payment is due today" : `Pay by ${WD[due.getDay()]} ${dm(due)}, in ${plural(r.days, "business day")}`;
    const D = (x) => (x ? signed(x) : `<span class="dim">None</span>`);
    drawer.innerHTML = `
      <div class="d-head">
        <h2 id="drawer-title" tabindex="-1" data-k="d-title">${esc(r.id)}</h2>
        <div class="push"><button class="icon-btn" type="button" data-act="step" data-v="-1" data-k="d-prev" aria-label="Previous invoice" ${pos <= 0 ? "disabled" : ""}>${icon("i-prev")}</button><button class="icon-btn" type="button" data-act="step" data-v="1" data-k="d-next" aria-label="Next invoice" ${pos < 0 || pos >= order.length - 1 ? "disabled" : ""}>${icon("i-next")}</button><button class="icon-btn" type="button" data-act="drawer-close" data-k="d-close" aria-label="Close invoice">${icon("i-close")}</button></div>
      </div>
      <div class="d-body">
        <p class="d-who"><b>${esc(r.carrierName)}</b><br>${esc(r.lane)}</p>
        <p class="d-when ${r.held && r.days < 0 ? "late" : ""}">${when}</p>
        <p class="finding">${esc(r.finding)}</p>
        <table class="lines"><thead><tr><th scope="col">Charge</th><th scope="col" class="num">Contract</th><th scope="col" class="num">Billed</th><th scope="col" class="num">Difference</th></tr></thead>
          <tbody>${r.lines.map(([n, c, b]) => { const d = Math.round((b - c) * 100) / 100; return `<tr class="${d ? "off" : ""}"><th scope="row">${esc(n)}</th><td class="num">${money(c)}</td><td class="num">${money(b)}</td><td class="num">${D(d)}</td></tr>`; }).join("")}</tbody>
          <tfoot><tr><th scope="row">Total</th><td class="num">${money(r.contract)}</td><td class="num">${money(r.billed)}</td><td class="num"><span class="d-diff">${r.diff ? sevMark(r.severity) : ""}${D(r.diff)}</span></td></tr></tfoot></table>
        <dl class="facts">${r.evidence.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}<div><dt>Shipment</dt><dd>${esc(r.shipment)}</dd></div><div><dt>Shipped</dt><dd>${dm(day(r.shipped))}</dd></div>
          <div><dt><label for="d-owner">Owner</label></dt><dd><label class="pick"><select id="d-owner" data-owner="${esc(r.id)}" data-k="d-owner"><option value="">No owner</option>${db.raw.people.map((p) => `<option ${p === r.owner ? "selected" : ""}>${esc(p)}</option>`).join("")}</select>${icon("i-down", "arr")}</label></dd></div>
          <div><dt><label for="d-status">Status</label></dt><dd><label class="pick st-${r.status}">${icon("s-" + r.status)}<select id="d-status" data-status="${esc(r.id)}" data-k="d-status">${Object.entries(L.status).map(([k, v]) => `<option value="${k}" ${k === r.status ? "selected" : ""}>${v}</option>`).join("")}</select>${icon("i-down", "arr")}</label></dd></div></dl>
        <h3>History</h3>
        <ol class="trail">${[...r.events].reverse().map(([t, who, what, d]) => `<li class="${what === "note" ? "is-note" : ""}"><p>${what === "note" ? esc(d) : SAY[what] ? SAY[what](r, d) : esc(what)}</p><span>${who === CFG.brand.name ? "" : esc(who) + ", "}${at(t)}</span></li>`).join("")}</ol>
      </div>
      <div class="d-foot">
        <form class="note-form" id="note-form"><label class="sr" for="note">Internal note</label><textarea id="note" data-k="note" rows="1" placeholder="Add an internal note" maxlength="500"></textarea><button class="btn" type="submit">Add note</button></form>
        ${r.held ? `
        <fieldset class="pay"><legend class="sr">Amount to pay</legend>${[["contract", "Contract", r.contract], ["billed", "Billed", r.billed]].map(([k, n, v]) => `<label><input type="radio" name="pay" value="${k}" data-k="pay-${k}" ${k === pay ? "checked" : ""}><span>${n}<b>${money(v)}</b></span></label>`).join("")}</fieldset>
        <div class="row"><button class="btn primary grow" type="button" data-act="approve" data-k="approve">${reject ? "Reject and pay nothing" : `Approve ${money(amount)}`}</button><button class="btn" type="button" data-act="escalate" data-k="escalate" aria-pressed="${r.status === "escalated"}">${r.status === "escalated" ? "Remove escalation" : "Escalate"}</button></div>`
        : `<div class="row"><p class="grow done">${icon("s-approved")}${paid(r) === 0 ? "Rejected, nothing to pay" : `Approved to pay ${money(paid(r))}`}</p><button class="btn" type="button" data-act="reopen" data-k="reopen">Reopen</button></div>`}
      </div>`;
    if (typed) $("#note").value = typed;
    $(".d-body", drawer).scrollTop = scroll;
    if (drawer.hidden) { drawer.hidden = false; drawer.getBoundingClientRect(); }
    drawer.classList.add("in");
    syncScrim();
    if (fresh && !wasFocused) $("#drawer-title").focus({ preventScroll: true });
    else if (wasFocused) (($(`[data-k="${CSS.escape(wasFocused)}"]:not(:disabled)`, drawer)) || $("#drawer-title")).focus({ preventScroll: true });
  }
  function step(n) {
    const order = listOrder(), i = order.findIndex((x) => x.id === drawerId), next = order[i < 0 ? 0 : i + n];
    if (next) openInvoice(next.id);
  }

  /* 10  Command palette ------------------------------------------------------ */
  const palette = $("#palette"), pInput = $("#palette-input"), pList = $("#palette-list");
  let pItems = [], pAt = 0;
  function commands() {
    const go = (name, hash, ic) => ({ group: "Go to", name, ic, run: () => navigate(hash) });
    const next = nextUp()[0];
    return [
      ...(next ? [{ group: "Actions", name: "Review the next invoice", hint: next.id, ic: "i-go", run: () => openInvoice(next.id) }] : []),
      { group: "Actions", name: "Export invoices as CSV", ic: "i-export", run: () => save(route.view === "invoices" ? rows() : held(), "csv") },
      go("Overview", "#/overview", "i-overview"), go("Invoices", "#/invoices", "i-invoices"), go("Carriers", "#/carriers", "i-carriers"), go("Settings", "#/settings", "i-settings"),
      ...saved().map((v) => go(v.name, link("invoices", v.to), "i-invoices")),
      ...Object.entries(THEMES).map(([k, v]) => ({ group: "Display", name: `${v} theme`, ic: "i-display", on: prefs.theme === k, run: () => setTheme(k) })),
      ...Object.entries(DENSITY).map(([k, v]) => ({ group: "Display", name: `${v} rows`, ic: "i-display", on: density() === k, run: () => setDensity(k) })),
      ...[["loading", "Loading"], ["error", "Load error"], ["empty", "Nothing on hold"]].map(([k, v]) => ({ group: "Preview a screen state", name: v, ic: "i-table", late: true, run: () => patchUrl({ state: k, open: "" }, false) }))
    ];
  }
  function openPalette() {
    if (palette.open || db.state === "loading") return;
    closeMenu(); hideTip(); setNav(false);
    pInput.value = ""; pAt = 0; drawPalette(); palette.showModal(); pInput.focus();
  }
  function drawPalette() {
    const words = pInput.value.toLowerCase().split(/\s+/).filter(Boolean);
    const hit = (s) => words.every((w) => s.toLowerCase().includes(w));
    let cmds = db.state === "ready" ? commands() : [{ group: "Actions", name: "Leave this preview", ic: "i-go", run: () => patchUrl({ state: "" }) }];
    if (words.length) cmds = cmds.filter((c) => hit(c.name + " " + c.group));
    const inv = words.length ? db.list.filter((r) => hit(`${r.id} ${r.carrierName} ${r.lane} ${L.reason[r.reason]} ${r.shipment}`)).slice(0, 6)
      .map((r) => ({ group: "Invoices", name: r.id, sub: `${r.carrierName}, ${r.lane}`, hint: money(r.billed), ic: "s-" + r.status, run: () => openInvoice(r.id) })) : [];
    pItems = [...inv, ...cmds];
    pAt = clamp(pAt, 0, Math.max(0, pItems.length - 1));
    let group = "";
    pList.innerHTML = pItems.length ? pItems.map((it, i) => {
      const head = it.group !== group ? `<div class="p-group" role="presentation">${(group = it.group)}</div>` : "";
      return `${head}<div role="option" id="p-${i}" data-i="${i}" aria-selected="${i === pAt}">${icon(it.ic)}<span class="p-name">${esc(it.name)}${it.sub ? `<span>${esc(it.sub)}</span>` : ""}</span>${it.on ? icon("i-check", "p-on") : it.hint ? `<span class="p-hint">${esc(it.hint)}</span>` : ""}</div>`;
    }).join("") : `<p class="p-none">No results for “${esc(pInput.value)}”</p>`;
    pItems.length ? pInput.setAttribute("aria-activedescendant", "p-" + pAt) : pInput.removeAttribute("aria-activedescendant");
    $(`#p-${pAt}`)?.scrollIntoView({ block: "nearest" });
    if (pAt === 0) pList.scrollTop = 0;
  }
  function movePalette(n) {
    if (!pItems.length) return;
    $(`#p-${pAt}`)?.setAttribute("aria-selected", "false");
    pAt = (pAt + n + pItems.length) % pItems.length;
    const el = $(`#p-${pAt}`); el.setAttribute("aria-selected", "true"); el.scrollIntoView({ block: "nearest" });
    if (pAt === 0) pList.scrollTop = 0;
    pInput.setAttribute("aria-activedescendant", el.id);
  }
  const runPalette = (i) => { const it = pItems[i]; if (it) { palette.close(); it.run(); } };

  /* 11  Events and start-up -------------------------------------------------- */
  function draw() {
    drawNav();
    const title = { overview: "Overview", invoices: "Invoices", carriers: "Carriers", settings: "Settings" }[route.view];
    document.title = `${title}, ${CFG.brand.name}`;
    main.dataset.view = route.view;
    main.setAttribute("aria-busy", db.state === "loading");
    document.body.classList.remove("has-bulk");
    if (db.state === "loading") {
      main.innerHTML = `<div class="head"><h1>${title}</h1></div><p class="sr" role="status">Loading</p>` + (route.view === "overview"
        ? `<div class="sk-figs">${"<i></i>".repeat(5)}</div><div class="sk-yard">${[40, 88, 62, 38, 100, 18, 66, 42, 36, 70, 46, 24, 20, 50].map((h) => `<i style="height:${h}%"></i>`).join("")}</div>`
        : `<div class="sk-rows">${"<i></i>".repeat(14)}</div>`);
      return;
    }
    if (db.state === "error") {
      main.innerHTML = `<div class="head"><h1>${title}</h1></div><div class="blank" role="alert"><strong>Invoices could not be loaded</strong><p>Check your connection. Saved decisions and notes are safe.</p><button class="btn primary" type="button" data-act="retry">Try again</button></div>`;
      return;
    }
    ({ overview: drawOverview, invoices: drawInvoices, carriers: drawCarriers, settings: drawSettings })[route.view]();
  }
  // Update the current view in place.
  function refresh() {
    if (db.state !== "ready") return;
    keepFocus(() => {
      drawNav();
      if (menuOwner && menuFill) { const k = document.activeElement?.dataset?.k; menu.innerHTML = menuFill(); if (k) $(`[data-k="${CSS.escape(k)}"]`, menu)?.focus(); }
      if (route.view === "overview") {
        $$('[data-act="range"]').forEach((b) => { const on = Number(b.dataset.v) === range(); b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
        updateOverview();
      }
      if (route.view === "invoices") updateInvoices();
      if (route.view === "carriers") drawCarriers();
      if (route.view === "settings") { updateSettings(); updateRules(); }
    });
    if (drawerId && route.q.get("open") === drawerId) drawDrawer();
  }
  let loadNo = 0;
  async function load() {
    const no = ++loadNo, forced = route.q.get("state");
    db.state = "loading"; draw();
    if (forced === "loading") return;
    try {
      const data = await CFG.source.load();
      if (no !== loadNo) return;
      if (forced === "error") throw new Error("preview");
      if (forced === "empty") data.invoices = data.incoming = [];
      db.raw = data; db.today = day(data.asOf); db.state = "ready";
      rebuild();
    } catch (e) {
      if (no !== loadNo) return;
      if (e.message !== "preview") console.error(e);
      db.state = "error"; db.list = [];
    }
    draw(); drawDrawer();
  }

  const act = {
    "nav-open": () => { setNav(true); $(".side-close").focus(); },
    "nav-close": () => { setNav(false); $('[data-act="nav-open"]').focus(); },
    scrim: () => (drawer.hidden ? setNav(false) : closeDrawer()),
    palette: openPalette, "palette-close": () => palette.close(),
    display: (b) => openMenu(b, displayMenu, "Display"),
    theme: (b) => { setTheme(b.dataset.v); }, density: (b) => setDensity(b.dataset.v),
    range: (b) => patchUrl({ range: b.dataset.v === "30" ? "" : b.dataset.v }), by: (b) => patchUrl({ by: b.dataset.v === "amount" ? "" : b.dataset.v }),
    "as-table": (b) => { asTable = !asTable; b.setAttribute("aria-pressed", asTable); hideTip(); drawFlow(); },
    open: (b) => { hideTip(); openInvoice(b.dataset.id); },
    arrivals: () => { arrived = true; disk.set("arrived", true); rebuild(); const id = db.raw.incoming[0].id; refresh(); toast(`${plural(db.raw.incoming.length, "invoice")} added, ${id} first`); main.focus({ preventScroll: true }); },
    tab: (b) => patchUrl({ status: b.dataset.v }),
    sort: (b) => { const s = sorting(), k = b.dataset.v; patchUrl({ sort: k, dir: s.col.k === k && s.dir > 0 ? "desc" : "" }); },
    facet: (b) => {
      const k = b.dataset.v;
      openMenu(b, () => {
        const p = Object.fromEntries(route.q), on = p[k]?.split(",") || [], pool = filterList(p, k);
        return `<div class="menu-list">${Object.entries(facetOptions(k)).map(([v, name]) => { const n = pool.filter((r) => r[k] === v).length; return `<label class="${n || on.includes(v) ? "" : "zero"}"><span class="tick"><input type="checkbox" data-facet="${k}" value="${v}" data-k="f-${k}-${v}" ${on.includes(v) ? "checked" : ""}><i>${icon("i-check")}</i></span>${k === "severity" ? sevMark(v) : ""}<span>${esc(name)}</span><span class="n">${n}</span></label>`; }).join("")}</div>`;
      }, FACETS[k]);
    },
    unset: (b) => patchUrl({ [b.dataset.v]: "" }),
    clear: () => { $("#q").value = ""; const keep = {}; for (const k of [...Object.keys(FACETS), "q", "due", "owner", "within"]) keep[k] = ""; const now = filterList({ status: route.q.get("status") || "" }); patchUrl(now.length ? keep : { ...keep, status: "" }); $("#q").focus(); },
    export: (b) => { exportList = rows; openMenu(b, exportMenu(rows), "Export"); },
    "export-all": (b) => { exportList = () => db.list; openMenu(b, exportMenu(exportList), "Export"); },
    save: (b) => { const l = exportList(); closeMenu(true); save(l, b.dataset.v); },
    "bulk-approve": () => { const ids = [...selected]; selected.clear(); setStatus(ids, "approved", "contract"); main.focus({ preventScroll: true }); },
    "bulk-escalate": () => { const ids = [...selected]; selected.clear(); setStatus(ids, "escalated"); main.focus({ preventScroll: true }); },
    "bulk-owner": (b) => openMenu(b, () => `<div class="menu-list">${db.raw.people.map((p) => `<button type="button" data-act="assign" data-v="${esc(p)}">${esc(p)}</button>`).join("")}</div>`, "Assign to"),
    assign: (b) => { const ids = [...selected]; closeMenu(); selected.clear(); assign(ids, b.dataset.v); },
    "bulk-export": (b) => { const ids = new Set(selected); exportList = () => rows().filter((r) => ids.has(r.id)); openMenu(b, exportMenu(exportList), "Export"); },
    "bulk-clear": () => { selected.clear(); updateInvoices(); $("#q").focus({ preventScroll: true }); },
    "drawer-close": closeDrawer, step: (b) => step(Number(b.dataset.v)),
    approve: () => { const r = byId(drawerId); setStatus([drawerId], "approved", $('[name="pay"]:checked', drawer).value); },
    escalate: () => { const r = byId(drawerId); setStatus([drawerId], r.status === "escalated" ? "review" : "escalated"); },
    reopen: () => { delete payChoice[drawerId]; setStatus([drawerId], "review"); },
    "rules-discard": () => { draft = { ...prefs.rules }; $("#r-email").value = draft.email; $("#e-email").hidden = true; $("#r-email").removeAttribute("aria-invalid"); updateRules(); $("#r-medium").focus(); },
    "pick-within": () => { navigate(link("invoices", { within: 1 })); rows().forEach((r) => selected.add(r.id)); updateInvoices(); },
    reset: () => {
      const old = { changes, arrived };
      changes = {}; arrived = false; arrivalReady = true; disk.set("arrived", false); commit();
      toast("Decisions and notes reset", () => { changes = old.changes; arrived = old.arrived; disk.set("arrived", arrived); commit(); });
    },
    retry: () => (route.q.get("state") ? patchUrl({ state: "" }) : load())
  };
  const assign = (ids, who) => change(ids, (r) => ((r.owner || "") === who ? null : { owner: who || null, event: ["assigned", who] }), who ? `${ids.length === 1 ? ids[0] : plural(ids.length, "invoice")} assigned to ${who}` : `${ids[0]} has no owner`);

  document.addEventListener("click", (e) => {
    const skip = e.target.closest("[data-skip]");
    if (skip) { e.preventDefault(); return main.focus(); }
    const b = e.target.closest("[data-act]");
    if (menuOwner && !menu.contains(e.target) && !menuOwner.contains(e.target)) closeMenu();
    if (b) return act[b.dataset.act]?.(b, e);
    if (e.target.closest(".side a")) setNav(false);
    const opt = e.target.closest("[role=option]");
    if (opt) return runPalette(Number(opt.dataset.i));
    const row = e.target.closest("tr[data-row]");
    if (row && !e.target.closest("label, select, button, a") && !String(getSelection())) openInvoice(row.dataset.row);
  });
  palette.addEventListener("click", (e) => { if (e.target === palette) palette.close(); });

  let anchor = null;
  document.addEventListener("click", (e) => { if (e.target.dataset?.pick) e.target.shift = e.shiftKey; }, true);
  document.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset;
    if ("all" in d) { rows().forEach((r) => (t.checked ? selected.add(r.id) : selected.delete(r.id))); keepFocus(updateInvoices); }
    if (d.pick) {
      const ids = rows().map((r) => r.id), a = ids.indexOf(anchor), b = ids.indexOf(d.pick);
      const span = t.shift && a >= 0 ? ids.slice(Math.min(a, b), Math.max(a, b) + 1) : [d.pick];
      span.forEach((id) => (t.checked ? selected.add(id) : selected.delete(id)));
      anchor = d.pick; keepFocus(updateInvoices);
    }
    if (d.status) setStatus([d.status], t.value);
    if ("owner" in d) assign([d.owner], t.value);
    if (d.facet) { const v = $$(`[data-facet="${d.facet}"]:checked`, menu).map((x) => x.value).join(); patchUrl({ [d.facet]: v }); }
    if (t.name === "pay") { payChoice[drawerId] = t.value; drawDrawer(); }
    if (t.id === "sort-phone") patchUrl({ sort: t.value, dir: "" });
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "q") patchUrl({ q: t.value.trim() });
    if (t === pInput) { pAt = 0; drawPalette(); }
    if (t.dataset.rule) { draft[t.dataset.rule] = t.type === "range" ? Number(t.value) : t.value.trim(); updateRules(); }
    if (t.id === "note") { t.style.height = "auto"; t.style.height = Math.min(120, t.scrollHeight + 2) + "px"; }
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id === "rules") saveRules(e);
    if (e.target.id === "note-form") {
      e.preventDefault();
      const t = $("#note"), v = t.value.trim();
      if (!v) return t.focus();
      t.value = "";
      change([drawerId], () => ({ event: ["note", v] }), "Note added");
      $("#note")?.focus();
    }
  });

  document.addEventListener("keydown", (e) => {
    const t = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(checkbox|radio|range)$/.test(t.type);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return palette.open ? palette.close() : openPalette(); }
    if (palette.open) {
      if (e.isComposing) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); movePalette(e.key === "ArrowDown" ? 1 : -1); }
      if (e.key === "Enter" && t === pInput) { e.preventDefault(); runPalette(pAt); }
      return;
    }
    if (e.key === "Escape") {
      if (menuOwner) return closeMenu(true);
      if (document.body.classList.contains("nav-open")) return act["nav-close"]();
      if (!drawer.hidden && drawerId) return closeDrawer();
      if (selected.size) { selected.clear(); return keepFocus(updateInvoices); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // Arrow keys inside radio groups
    if (t.getAttribute?.("role") === "radio" && /^Arrow/.test(e.key)) {
      e.preventDefault();
      const all = $$("[role=radio]", t.closest("[role=radiogroup]")), next = all[(all.indexOf(t) + (/Right|Down/.test(e.key) ? 1 : -1) + all.length) % all.length];
      next.focus(); next.click(); return;
    }
    if (t.closest?.("#flow svg") || t === $("#flow svg")) {
      const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (n) { e.preventDefault(); pointFlow(flowAt < 0 ? flowBins.length - 1 : clamp(flowAt + n, 0, flowBins.length - 1), true); }
      return;
    }
    if (t.classList?.contains("box") && /^Arrow/.test(e.key)) {
      e.preventDefault();
      const all = $$(".box:not(.gone)").sort((a, b) => a.dataset.col - b.dataset.col || parseFloat(a.style.bottom) - parseFloat(b.style.bottom));
      const i = all.indexOf(t), c = Number(t.dataset.col);
      const next = e.key === "ArrowUp" ? all[i + 1]?.dataset.col === t.dataset.col && all[i + 1] : e.key === "ArrowDown" ? all[i - 1]?.dataset.col === t.dataset.col && all[i - 1]
        : e.key === "ArrowRight" ? all.find((b) => Number(b.dataset.col) > c) : all.find((b) => b.dataset.col === all.findLast((x) => Number(x.dataset.col) < c)?.dataset.col);
      if (next) { t.tabIndex = -1; next.tabIndex = 0; next.focus(); }
      return;
    }
    if (menuOwner && /^Arrow(Up|Down)$/.test(e.key) && menu.contains(t)) {
      e.preventDefault(); const all = $$("button, input", menu), i = all.indexOf(t); all[(i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length].focus(); return;
    }
    if (t.dataset?.act === "open" && t.closest("tbody") && /^Arrow(Up|Down)$/.test(e.key)) {
      const row = t.closest("tr")[e.key === "ArrowDown" ? "nextElementSibling" : "previousElementSibling"];
      if (row) { e.preventDefault(); $(".c-id button", row).focus(); } return;
    }
    if (typing) return;
    if (e.key === "/") { e.preventDefault(); return openPalette(); }
    if (drawerId && (e.key === "j" || e.key === "k")) { e.preventDefault(); step(e.key === "j" ? 1 : -1); }
  });

  // Tooltips: pointer and keyboard show the same thing.
  const boxTip = (el) => { const r = byId(el.dataset.id), b = el.getBoundingClientRect(); if (r) showTip(invoiceTip(r), b.left + b.width / 2, b.top); };
  document.addEventListener("pointerover", (e) => {
    const b = e.target.closest?.(".box"), bin = e.target.closest?.(".bin");
    if (b) return boxTip(b);
    if (bin) return pointFlow(Number(bin.dataset.i));
    if (flowAt >= 0 && !e.target.closest?.("#flow svg")) pointFlow(-1); else if (!e.target.closest?.("#flow svg")) hideTip();
  });
  document.addEventListener("focusin", (e) => { if (e.target.classList?.contains("box") && e.target.matches(":focus-visible")) boxTip(e.target); });
  document.addEventListener("focusout", (e) => { if (e.target.classList?.contains("box")) hideTip(); if (e.target.matches?.("#flow svg")) pointFlow(-1); });
  main.addEventListener("scroll", hideTip, { passive: true });
  addEventListener("scroll", () => { hideTip(); if (menuOwner) placeMenu(); }, { passive: true });

  addEventListener("popstate", onRoute);
  addEventListener("hashchange", onRoute);
  let seen = innerWidth, frame = 0;
  addEventListener("resize", () => {
    if (innerWidth === seen && !wide.matches) return;   // phone toolbars change only the height
    seen = innerWidth; cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { hideTip(); closeMenu(); setNav(false); $("#side").inert = !wide.matches; syncScrim(); if (db.state === "ready" && route.view === "overview") { $("#yard").innerHTML = ""; drawYard(); drawFlow(); } });
  });

  const urlTheme = new URLSearchParams(location.search).get("theme");
  if (THEMES[urlTheme]) prefs.theme = urlTheme;
  applyPrefs();
  $$("[data-brand]").forEach((el) => { el.textContent = CFG.brand.name; });
  $("[data-user]").textContent = CFG.brand.user;
  $("[data-workspace]").textContent = CFG.brand.workspace;
  if (mac) $("[data-mod]").textContent = "⌘ K";
  $("#side").inert = !wide.matches;
  read(); lastHash = location.hash;
  load();
  setTimeout(() => { arrivalReady = true; if (db.state === "ready" && route.view === "overview") drawQueue(); }, CFG.incomingDelay);
  // Text widths change once the fonts arrive.
  document.fonts?.ready.then(() => { if (db.state === "ready" && route.view === "overview") drawYard(); });
})();
