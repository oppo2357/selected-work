/* =========================================================
   動きのファイル。ふだん替えるのは studio.js だけです
   ========================================================= */

/* ---------- 共通の道具 ---------- */
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const params = new URLSearchParams(location.search);
const WEEK = "日月火水木金土";
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 保存できない環境では何もしない */ } },
};
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
  n.append(...kids.filter((k) => k != null && k !== false && k !== ""));
  return n;
};
const icon = (name) => {
  const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), u = document.createElementNS(ns, "use");
  s.setAttribute("class", "icon"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#i-" + name); s.append(u);
  return s;
};
const num = (t) => el("span", { class: "num" }, t);
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const toTime = (n) => `${Math.floor(n / 60)}:${String(Math.round(n) % 60).padStart(2, "0")}`;
const yen = (n) => n.toLocaleString("ja-JP");

/* ---------- 日付（日本時間の年月日を、UTC の 0時として扱う） ---------- */
const key = (d) => d.toISOString().slice(0, 10);
const day = (k) => new Date(k + "T00:00:00Z");
const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
const label = (d) => `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${WEEK[d.getUTCDay()]}）`;
/* いまの日本時間。?now=2027-01-13T14:20 をURLに付けると、その時刻の表示を確かめられます */
const NOW = (() => {
  const f = /^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)$/.exec(params.get("now") || "");
  if (f) return { day: day(f[1]), min: f[2] * 60 + +f[3] };
  const j = new Date(Date.now() + 9 * 36e5);
  return { day: day(key(j)), min: j.getUTCHours() * 60 + j.getUTCMinutes() };
})();

/* 日本の祝日。振替休日と国民の休日も計算で出します（2022年以降の法律） */
function holiday(d) {
  const base = (x) => {
    const y = x.getUTCFullYear(), m = x.getUTCMonth() + 1, a = x.getUTCDate(), nth = Math.ceil(a / 7);
    const eq = (k) => Math.floor(k + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
    const fixed = { "1-1": "元日", "2-11": "建国記念の日", "2-23": "天皇誕生日", "4-29": "昭和の日", "5-3": "憲法記念日", "5-4": "みどりの日", "5-5": "こどもの日", "8-11": "山の日", "11-3": "文化の日", "11-23": "勤労感謝の日" }[`${m}-${a}`];
    const monday = x.getUTCDay() === 1 && { "1-2": "成人の日", "7-3": "海の日", "9-3": "敬老の日", "10-2": "スポーツの日" }[`${m}-${nth}`];
    return fixed || monday || (m === 3 && a === eq(20.8431) && "春分の日") || (m === 9 && a === eq(23.2488) && "秋分の日") || "";
  };
  if (base(d)) return base(d);
  for (let p = addDays(d, -1); base(p); p = addDays(p, -1)) if (p.getUTCDay() === 0) return "振替休日";
  return d.getUTCDay() !== 0 && base(addDays(d, -1)) && base(addDays(d, 1)) ? "国民の休日" : "";
}

/* その日の営業時間 [開店, 閉店]（分）。休みなら null */
function hoursOf(d) {
  const S = STUDIO, k = key(d), w = d.getUTCDay();
  const regular = (x) => !S.hours[x.getUTCDay()], special = S.holidayHours.map(toMin), moves = S.holidayOnClosedDay === "open";
  if (S.openDates.includes(k)) return S.hours[w] ? S.hours[w].map(toMin) : special;
  if (S.closedYearly.includes(k.slice(5)) || S.closedDates.includes(k)) return null;
  if (holiday(d)) return regular(d) && !moves ? null : special;
  if (regular(d) || S.closedNth.some(([n, x]) => x === w && n === Math.ceil(d.getUTCDate() / 7))) return null;
  // 祝日に営業した定休日の、代わりの休み
  if (moves) for (let p = addDays(d, -1); holiday(p); p = addDays(p, -1)) if (regular(p)) return null;
  return S.hours[w].map(toMin);
}
const nextOpen = (from) => { let d = from; for (let i = 0; i < 90 && !hoursOf(d); i++) d = addDays(d, 1); return d; };
const staffOn = (d) => (hoursOf(d) ? STUDIO.staff.filter((s) => (holiday(d) ? s.holiday : s.days.includes(d.getUTCDay()))) : []);

/* 日の入り（分）。誤差は数分です */
function sunset(d) {
  const { lat, lon } = STUDIO.shop, rad = Math.PI / 180, { sin, cos, tan, acos } = Math;
  const n = Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5), g = (2 * Math.PI / 365) * (n - 0.75);
  const eq = 229.18 * (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g) - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g));
  const dec = 0.006918 - 0.399912 * cos(g) + 0.070257 * sin(g) - 0.006758 * cos(2 * g) + 0.000907 * sin(2 * g) - 0.002697 * cos(3 * g) + 0.00148 * sin(3 * g);
  const ha = acos(cos(90.833 * rad) / (cos(lat * rad) * cos(dec)) - tan(lat * rad) * tan(dec)) / rad;
  return Math.round(720 - 4 * lon - eq + 4 * ha + 540);
}

/* ---------- 部屋の光: 昼の写真に、夕方と夜を縦の帯で重ねる ---------- */
const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const lightAt = (min, set) => [ramp(min, set - 75, set - 5), ramp(min, set + 5, set + 45)]; // [夕方, 夜] の濃さ
function roomLight(room, smooth) { // smooth: 帯に分けず、なめらかに変える
  const layers = [$(".room__dusk", room), $(".room__night", room)];
  let now = null, raf = 0;
  const paint = (cols) => layers.forEach((img, i) => {
    const n = cols.length, c = (v) => `rgb(0 0 0/${v.toFixed(3)})`, at = (k) => (k / n * 100).toFixed(2) + "%";
    const g = `linear-gradient(90deg,${cols.map((v, k) => (smooth ? `${c(v[i])} ${at(k + .5)}` : `${c(v[i])} ${at(k)},${c(v[i])} ${at(k + 1)}`)).join()})`;
    img.style.webkitMaskImage = g; img.style.maskImage = g; img.style.opacity = 1;
  });
  return (cols, ms = 500) => {
    cancelAnimationFrame(raf);
    const from = now && now.length === cols.length ? now : cols.map(() => [0, 0]), t0 = performance.now();
    const frame = (t) => {
      const p = calm.matches || !ms ? 1 : Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - p) ** 3;
      now = cols.map((v, k) => v.map((x, i) => from[k][i] + (x - from[k][i]) * e));
      paint(now);
      if (p < 1) raf = requestAnimationFrame(frame);
    };
    frame(t0);
  };
}

/* ---------- 選んだ内容 ---------- */
const CATS = STUDIO.categories, ITEMS = CATS.flatMap((c) => c.items.map((i) => ({ ...i, cat: c })));
const item = (id) => ITEMS.find((i) => i.id === id);
const person = (id) => STUDIO.staff.find((s) => s.id === id);
const family = (s) => s.name.split(" ")[0];
const does = (s) => s.does.map((c) => CATS.find((x) => x.id === c).name).join("と");
const daysText = (s) => [1, 2, 3, 4, 5, 6, 0].filter((w) => s.days.includes(w)).map((w) => WEEK[w]).join("、") + (s.holiday ? "、祝日" : "");
const PLAN = "studio-plan-v1", LEN0 = (STUDIO.lengths[0] || {}).id || "";
const plan = (() => {
  const p = { items: [], length: LEN0, staff: "", start: 840, date: "", tax: "in", tone: "", ...(store.get(PLAN) || {}) };
  if (params.has("items")) p.items = params.get("items").split(",");
  for (const k of ["length", "staff", "date", "tax", "tone"]) if (params.has(k)) p[k] = params.get(k);
  if (/^\d\d?:\d\d$/.test(params.get("start") || "")) p.start = toMin(params.get("start"));
  // studio.js を替えたあとに前の選択が残っていても、壊れないようにする
  p.items = Array.isArray(p.items) ? p.items.filter(item) : [];
  p.items = p.items.filter((id, i) => p.items.indexOf(id) === i && (!item(id).cat.one || p.items.find((x) => item(x).cat === item(id).cat) === id));
  if (!STUDIO.lengths.some((l) => l.id === p.length)) p.length = LEN0;
  if (!person(p.staff)) p.staff = "";
  if (!STUDIO.tones.includes(p.tone)) p.tone = "";
  if (!Number.isFinite(p.start)) p.start = 840;
  if (p.tax !== "ex") p.tax = "in";
  if (!/^\d{4}-\d\d-\d\d$/.test(p.date) || Number.isNaN(+day(p.date)) || day(p.date) <= NOW.day) p.date = "";
  return p;
})();
const save = () => store.set(PLAN, plan);
const canDo = (s) => plan.items.every((id) => s.does.includes(item(id).cat.id));
if (plan.staff && !canDo(person(plan.staff))) plan.staff = "";

/* 見積もり。料金は税込の整数で合計し、税抜は明細ごとに割り戻して、差を消費税にする */
const exTax = (v) => Math.round(v * 100 / (100 + STUDIO.taxRate));
function quote(p = plan) {
  const chosen = ITEMS.filter((i) => p.items.includes(i.id)); // カテゴリの順 = 施術の順
  if (!chosen.length) return { chosen, steps: [], lines: [], minutes: 0, total: 0, net: 0, tax: 0, checkAt: null };
  const len = STUDIO.lengths.find((l) => l.id === p.length), firstLong = chosen.find((i) => i.long), who = person(p.staff);
  const extra = len && firstLong ? len : { price: 0, minutes: 0 };
  const steps = chosen.map((i) => ({ name: i.short || i.name, minutes: i.minutes + (i === firstLong ? extra.minutes : 0), check: !!i.check }));
  if (chosen.some((i) => !i.quick)) {
    if (STUDIO.before) steps.unshift(STUDIO.before);
    if (STUDIO.after) steps.push(STUDIO.after);
  }
  const rows = chosen.map((i) => [i.name, i.price]);
  if (extra.price) rows.push([`${STUDIO.lengthLabel}（${extra.name}）`, extra.price]);
  if (who && who.fee) rows.push([`指名（${family(who)}）`, who.fee]);
  const lines = rows.map(([n, v]) => [n, v, exTax(v)]), sum = (i) => lines.reduce((a, l) => a + l[i], 0);
  let at = 0, checkAt = null;
  steps.forEach((s) => { at += s.minutes; if (s.check) checkAt = at; });
  return { chosen, steps, lines, minutes: at, total: sum(1), net: sum(2), tax: sum(1) - sum(2), checkAt, extra: extra.price ? extra.name : "" };
}

/* file:// で開いたときは、ブラウザによって保存した内容を別のページで読めないため、リンクに付けて引き継ぐ */
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || location.protocol !== "file:" || !/\/(index|menu|reserve)\.html/.test(a.href)) return;
  const u = new URL(a.href), q = u.searchParams;
  if (!("fixed" in a.dataset)) q.set("items", plan.items.join(",")); // 組み合わせの例は、リンクに書いた内容のまま
  q.set("start", toTime(plan.start));
  for (const k of ["length", "staff", "date", "tone", "tax"]) q.set(k, plan[k]);
  if (params.has("now")) q.set("now", params.get("now"));
  a.href = u.href;
});

/* ---------- 全ページ共通 ---------- */
function setupShell() {
  const S = STUDIO.shop;
  $$("[data-shop]").forEach((n) => { n.textContent = S[n.dataset.shop]; });
  $$('a[href^="tel:"]').forEach((a) => { a.href = "tel:" + S.tel.replace(/\D/g, ""); });
  $$("[data-fix]").forEach((n) => { n.textContent = STUDIO.fixDays; });
  const burger = $(".burger"), nav = $(".nav");
  const toggle = (open) => { nav.classList.toggle("is-open", open); burger.setAttribute("aria-expanded", open); burger.textContent = open ? "閉じる" : "メニュー"; };
  burger.addEventListener("click", () => toggle(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) toggle(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("is-open")) { toggle(false); burger.focus(); } });

  // 末尾の営業時間。同じ時間の曜日をまとめる
  const text = $("[data-hours-text]");
  if (text) {
    const rows = [], add = (name, t) => { const r = rows.find((x) => x[1] === t); if (r) r[0] += name; else rows.push([name, t]); };
    [1, 2, 3, 4, 5, 6, 0].forEach((w) => { if (STUDIO.hours[w]) add(WEEK[w], STUDIO.hours[w].join("〜")); });
    add("祝", STUDIO.holidayHours.join("〜"));
    const off = [1, 2, 3, 4, 5, 6, 0].filter((w) => !STUDIO.hours[w]).map((w) => WEEK[w] + "曜").concat(STUDIO.closedNth.map(([n, w]) => `第${n}${WEEK[w]}曜`));
    text.replaceChildren(...rows.flatMap(([d, t]) => [`${d} ${t}`, el("br")]), off.length ? `休み ${off.join("、")}` : "定休日はありません");
  }

  // 配色の見本（末尾のボタン）。公開するときは .sample ごと消してかまいません
  const root = document.documentElement, themes = $$("[data-set-theme]");
  if (!themes.length) return;
  const set = (t) => { if (t) root.dataset.theme = t; else root.removeAttribute("data-theme"); themes.forEach((b) => b.setAttribute("aria-pressed", b.dataset.setTheme === t)); };
  set(params.get("theme") ?? store.get("studio-theme") ?? root.dataset.theme ?? "");
  themes.forEach((b) => b.addEventListener("click", () => { set(b.dataset.setTheme); store.set("studio-theme", b.dataset.setTheme); }));
}

/* ---------- TOP ---------- */
function setupTop() {
  const today = $("[data-today]");
  if (!today) return;
  const h = hoursOf(NOW.day), set = sunset(NOW.day), hol = holiday(NOW.day);
  const later = () => { const d = nextOpen(addDays(NOW.day, 1)); return `次の営業は ${label(d)} ${toTime(hoursOf(d)[0])}から`; };
  const [main, sub] = !h ? ["本日はお休みです", later()]
    : NOW.min < h[0] ? ["本日は営業します", `${toTime(h[0])}から${toTime(h[1])}まで`]
    : NOW.min < h[1] ? ["ただいま営業中です", `本日は ${toTime(h[1])}まで`]
    : ["本日の営業は終わりました", later()];
  today.replaceChildren(el("span", {}, label(NOW.day) + (hol ? ` ${hol}` : "")), el("strong", {}, main), el("span", {}, sub));

  // 時刻で切り分けた部屋。開店から閉店までを、同じ幅の帯に分ける（せまい画面では2時間ずつ）
  const room = $(".room--hours"), strip = $("[data-hours-strip]"), cap = $("[data-hours-cap]"), light = roomLight(room);
  const [a, b] = h || STUDIO.hours.find(Boolean).map(toMin), narrow = matchMedia("(max-width: 700px)");
  let chosen = null;
  const draw = (ms) => {
    const n = Math.max(1, Math.round((b - a) / (narrow.matches ? 120 : 60))), w = (b - a) / n, mid = (i) => a + (i + .5) * w;
    strip.style.setProperty("--n", n);
    strip.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const now = h && NOW.min >= a + i * w && NOW.min < a + (i + 1) * w;
      const btn = el("button", { type: "button", "aria-pressed": String(chosen === i), class: now ? "is-now" : null }, el("span", {}, now ? "いま " : null, num(toTime(now ? NOW.min : a + i * w))));
      btn.addEventListener("click", () => { chosen = chosen === i ? null : i; draw(); $$("button", strip)[i].focus({ preventScroll: true }); });
      return btn;
    }));
    light(Array.from({ length: n }, (_, i) => lightAt(mid(chosen ?? i), set)), ms);
    cap.textContent = chosen == null ? `左が開店、右が閉店のころの部屋です。時刻を押すと、部屋の全体がその光に変わります。${h ? "本日" : label(NOW.day)}の日の入りは ${toTime(set)}ごろ。`
      : `${toTime(a + chosen * w)}ごろの部屋です。もう一度押すと戻ります。`;
  };
  Promise.all($$(".room__img", room).map((i) => (i.decode ? i.decode().catch(() => {}) : 0))).then(() => draw(1100));
  narrow.addEventListener("change", () => { chosen = null; draw(0); });

  // 毛束の光と、気になる色
  const board = $(".tress__board"), names = $("[data-tones]"), note = $("[data-tone-note]"), base = note.textContent;
  $$("[name=light]").forEach((r) => r.addEventListener("change", () => { board.dataset.light = r.value; }));
  board.dataset.light = ($("[name=light]:checked") || {}).value || "north";
  const tones = () => {
    $$("button", names).forEach((x) => x.setAttribute("aria-pressed", x.textContent === plan.tone));
    note.textContent = plan.tone ? `「${plan.tone}」を、予約の控えに書き添えます。もう一度押すと外れます。` : base;
  };
  names.replaceChildren(...STUDIO.tones.map((t) => {
    const x = el("button", { type: "button" }, t);
    x.addEventListener("click", () => { plan.tone = plan.tone === t ? "" : t; save(); tones(); });
    return x;
  }));
  tones();

  // 組み合わせの例。時間と料金は studio.js から計算する
  $("[data-featured]").replaceChildren(...STUDIO.featured.map((f) => {
    const q = quote({ ...plan, items: f.items, staff: "", length: LEN0 }), now = params.has("now") ? `&now=${params.get("now")}` : "";
    return el("li", {}, el("a", { href: `./menu.html?items=${f.items.join(",")}${now}`, "data-fixed": true },
      el("img", { src: `./assets/img/${f.img}.webp`, alt: "", loading: "lazy", width: 1530, height: 1018 }),
      el("span", { class: "combos__name" }, el("b", {}, f.name), el("span", {}, f.note)),
      el("span", { class: "combos__time" }, num(String(q.minutes)), "分"),
      el("span", { class: "combos__price" }, num(yen(q.total)), "円"), icon("arrow")));
  }));

  // 7日間の営業と担当
  $("[data-week] tbody").replaceChildren(...Array.from({ length: 7 }, (_, i) => {
    const d = addDays(NOW.day, i), x = hoursOf(d), name = holiday(d);
    return el("tr", { class: i === 0 ? "is-today" : x ? null : "is-off" },
      el("th", { scope: "row" }, i === 0 ? "今日 " : null, label(d), name ? el("small", {}, name) : null),
      el("td", {}, x ? num(`${toTime(x[0])} – ${toTime(x[1])}`) : "休み"),
      el("td", {}, ...staffOn(d).map((s, k, l) => el("span", { class: "nb" }, family(s) + (k < l.length - 1 ? "、" : "")))));
  }));
}

/* ---------- メニューと料金 ---------- */
function setupMenu() {
  const root = $("[data-est]");
  if (!root) return;
  const COLS = 60, light = roomLight($(".room--plan"), true), live = $("[data-live]"), dock = $("[data-dock]"), step = STUDIO.booking.step;
  const out = (k, v) => $$(`[data-out="${k}"]`).forEach((n) => { n.textContent = v; });
  // 計算に使う日: 予約のページで選んだ日。まだなら、選んだメニューと担当を受けられる次の営業日
  const pickDay = () => {
    const fits = (d) => staffOn(d).some((s) => canDo(s) && (!plan.staff || s.id === plan.staff));
    if (plan.date && fits(day(plan.date))) return day(plan.date);
    let d = addDays(NOW.day, 1);
    for (let i = 0; i < 90 && !fits(d); i++) d = addDays(d, 1);
    return hoursOf(d) ? d : nextOpen(addDays(NOW.day, 1));
  };

  // カテゴリのタブと、印をつける一覧
  const tabs = $("[data-tabs]"), panels = $("[data-panels]");
  CATS.forEach((c) => {
    tabs.append(el("button", { type: "button", role: "tab", id: "tab-" + c.id, "aria-controls": "p-" + c.id }, c.name, el("i", { class: "tabs__on", hidden: true }, icon("check"), el("span", { class: "sr" }, "選択あり"))));
    panels.append(el("div", { role: "tabpanel", id: "p-" + c.id, "aria-labelledby": "tab-" + c.id, hidden: true },
      ...c.items.map((i) => el("label", { class: "row" },
        el("input", { type: "checkbox", name: "item", value: i.id }), el("span", { class: "row__box" }, icon("check")),
        el("span", { class: "row__name" }, el("b", {}, i.name), el("span", {}, i.note)),
        el("span", { class: "row__time" }, num(String(i.minutes)), "分"),
        el("span", { class: "row__price" }, num("0"), "円"))),
      c.one ? el("p", { class: "row__one" }, `${c.name}は、一つ選べます。`) : null));
  });
  const all = $$("[role=tab]", tabs), current = () => $("[name=item]", $("[role=tabpanel]:not([hidden])"));
  const show = (id, focus) => all.forEach((t) => {
    const on = t.id === id;
    t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
    $("#" + t.getAttribute("aria-controls")).hidden = !on;
    if (on && focus) t.focus();
  });
  const open = (t, focus) => { show(t.id, focus); history.replaceState(null, "", "#" + t.id.slice(4)); };
  all.forEach((t, i) => {
    t.addEventListener("click", () => open(t));
    t.addEventListener("keydown", (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
      if (to == null) return;
      e.preventDefault(); open(all[(to + all.length) % all.length], true);
    });
  });
  const fromHash = () => show((document.getElementById("tab-" + location.hash.slice(1)) || all.find((t) => plan.items.some((id) => "tab-" + item(id).cat.id === t.id)) || all[0]).id);
  fromHash(); addEventListener("hashchange", fromHash);

  const shared = [STUDIO.before, STUDIO.after].filter(Boolean), quick = ITEMS.filter((i) => i.quick).map((i) => i.name).join("と");
  $("[data-shared-note]").textContent = shared.length ? `どの組み合わせにも、${shared.map((s) => `「${s.name}」${s.minutes}分`).join("と")}が一度だけ加わります。${quick ? `${quick}だけのときは加わりません。` : ""}` : "";

  // 長さと担当
  const radio = (name, value, text, checked) => el("label", {}, el("input", { type: "radio", name, value, checked }), el("span", {}, text));
  if (STUDIO.lengths.length) {
    $("[data-length-label]").textContent = STUDIO.lengthLabel;
    $("[data-lengths]").append(...STUDIO.lengths.map((l) => radio("length", l.id, l.name, l.id === plan.length)));
  } else $("[data-length-field]").hidden = true;
  $("[data-staff-pick]").append(radio("staff", "", "指名なし", !plan.staff), ...STUDIO.staff.map((s) => radio("staff", s.id, family(s), s.id === plan.staff)));
  $$("[name=tax]").forEach((r) => { r.checked = r.value === plan.tax; });

  const draw = (say) => {
    const theDay = pickDay(), q = quote(), [a, b] = hoursOf(theDay), set = sunset(theDay), some = q.minutes > 0, ex = plan.tax === "ex", price = (v) => (ex ? exTax(v) : v);
    const last = a + Math.max(0, Math.floor((b - a - q.minutes) / step)) * step;
    plan.start = Math.min(last, Math.max(a, plan.start));
    const end = plan.start + q.minutes;
    save();

    out("start", toTime(plan.start));
    out("end", some ? toTime(end) : "–"); out("endword", some ? "ごろ終わります" : ""); out("dockword", some ? "ごろ終了" : "");
    $('[data-start="-1"]').disabled = plan.start <= a; $('[data-start="1"]').disabled = plan.start >= last;
    root.classList.toggle("is-empty", !some); dock.classList.toggle("is-empty", !some);

    // 部屋の帯: 開始から終わりまでの光と、工程
    light(Array.from({ length: COLS }, (_, i) => (some ? lightAt(plan.start + (i + .5) / COLS * q.minutes, set) : [0, 0])), 450);
    let t = plan.start;
    $("[data-rail]").replaceChildren(...(some ? q.steps.map((s) => {
      const li = el("li", { style: `--m:${s.minutes}`, class: s.minutes / q.minutes * innerWidth < (innerWidth > 700 ? 124 : 60) ? "is-thin" : null }, num(toTime(t)), el("b", {}, s.name), el("small", {}, `${s.minutes}分`));
      t += s.minutes; return li;
    }) : [el("li", { class: "rail__empty", style: "--m:1" }, "下のメニューに印をつけると、ここに順番と時間が並びます。")]));

    // 染めた色を、昼の光で確かめられるか
    const note = $("[data-daylight]"), checkAt = q.checkAt == null ? null : plan.start + q.checkAt;
    note.hidden = checkAt == null;
    if (checkAt != null) {
      const late = checkAt > set, best = a + Math.floor((set - q.checkAt - a) / step) * step;
      note.classList.toggle("is-late", late);
      note.replaceChildren(icon("sun"), el("span", {}, !late ? `染めた色は ${toTime(checkAt)}ごろ、窓の光で確かめます。日の入りは ${toTime(set)}ごろです`
        : `色を確かめるのは ${toTime(checkAt)}ごろで、日の入り（${toTime(set)}）のあとです。${best >= a ? `窓の光で見たい方は、${toTime(best)}までに始めてください。` : "窓の光で見たい方は、カラーだけ別の日にどうぞ。"}`, late ? null : el("span", { class: "nb" }, `（${theDay.getUTCMonth() + 1}月${theDay.getUTCDate()}日）。`)));
    }

    // 一覧
    $$("[name=item]").forEach((c) => { c.checked = plan.items.includes(c.value); $(".row__price .num", c.closest("label")).textContent = yen(price(item(c.value).price)); });
    all.forEach((x) => { $(".tabs__on", x).hidden = !q.chosen.some((i) => "tab-" + i.cat.id === x.id); });

    // 長さと担当の補足
    const len = STUDIO.lengths.find((l) => l.id === plan.length), add = len && [len.price && `${yen(price(len.price))}円`, len.minutes && `${len.minutes}分`].filter(Boolean).join("、");
    if (len) $("[data-length-note]").textContent = add && q.chosen.some((i) => i.long) ? `追加は ${add}です。` : STUDIO.lengthNote;
    $$("[name=staff]").forEach((r) => { const s = person(r.value); r.disabled = !!s && !canDo(s); r.checked = r.value === plan.staff; });
    const who = person(plan.staff), off = STUDIO.staff.filter((s) => !canDo(s));
    $("[data-staff-note]").textContent = who ? `指名は ${yen(price(who.fee))}円。${daysText(who)}に担当します。`
      : off.length ? `${off.map((s) => `${family(s)}は${does(s)}だけの担当です`).join("。")}。` : "ひとりの担当が、最初から最後まで受け持ちます。";

    // 合計
    out("total", yen(ex ? q.net : q.total)); out("minutes", q.minutes); out("taxword", ex ? "税抜" : "税込");
    const rows = q.lines.map(([n, v, x]) => [n, ex ? x : v]);
    rows.push([ex ? "消費税" : "うち消費税", q.tax], ...(ex ? [["税込の合計", q.total]] : []));
    $("[data-lines]").replaceChildren(...rows.map(([n, v], i) => el("div", { class: i >= q.lines.length ? "is-tax" : null }, el("dt", {}, n), el("dd", {}, num(yen(v)), "円"))));
    $("[data-lines]").hidden = !some; $("[data-clear]").hidden = !some;
    $$("[data-go]").forEach((x) => { x.dataset.text ||= x.textContent; x.setAttribute("aria-disabled", !some); x.textContent = some ? x.dataset.text : "メニューを選んでください"; });
    if (say) live.textContent = some ? `${say}合計 ${yen(q.total)}円、${q.minutes}分、${toTime(end)}ごろ終わります。` : "すべて外しました。";
  };

  root.addEventListener("change", (e) => {
    const { name, value, checked } = e.target;
    let say = " ";
    if (name === "item") {
      const c = item(value).cat, swap = checked && c.one && plan.items.find((id) => item(id).cat === c);
      plan.items = plan.items.filter((id) => id !== value && id !== swap);
      if (checked) plan.items.push(value);
      if (swap) say = `「${item(swap).name}」から替えました。`;
      if (plan.staff && !canDo(person(plan.staff))) { say += `${family(person(plan.staff))}の担当ではないため、指名を外しました。`; plan.staff = ""; }
    } else if (["length", "staff", "tax"].includes(name)) plan[name] = value;
    else return;
    draw(say);
  });
  $$("[data-start]").forEach((x) => x.addEventListener("click", () => { plan.start += x.dataset.start * step; draw(" "); }));
  $("[data-clear]").addEventListener("click", () => { plan.items = []; draw(" "); current().focus(); });
  $$("[data-go]").forEach((x) => x.addEventListener("click", (e) => {
    if (plan.items.length) return;
    e.preventDefault(); e.stopPropagation(); live.textContent = "メニューを一つ以上選んでください。"; current().focus();
  }));
  addEventListener("resize", () => draw());
  draw();
}

/* ---------- 予約 ---------- */
function setupBooking() {
  const form = $("#book");
  if (!form) return;
  const B = STUDIO.booking, val = (n) => (form.querySelector(`[name="${n}"]:checked`) || {}).value || "";
  const cal = $("[data-cal]"), slots = $("[data-slots]"), slip = $("[data-slip]"), slotErr = $("#e-slot"), patch = $("[data-patch]");
  let picked = null; // 選んだ開始時刻（分）

  // 外の予約サイトへのボタン
  const links = B.links.filter((l) => l.url), ext = $("[data-ext]");
  if (links.length) { ext.hidden = false; ext.append(...links.map((l) => el("a", { class: "btn btn--line", href: l.url, target: "_blank", rel: "noopener" }, l.name))); }

  // スタッフが並ぶ壁
  $("[data-staff-wall]").append(...STUDIO.staff.map((s) => el("label", { class: "person" },
    el("span", { class: "person__photo" }, el("img", { src: `./assets/img/${s.img}.webp`, alt: "", width: 1014, height: 1536 })),
    el("input", { type: "radio", name: "staff", value: s.id, checked: s.id === plan.staff }),
    el("span", { class: "person__text" },
      el("span", { class: "person__name" }, el("b", {}, s.name), el("small", {}, s.role)),
      el("span", { class: "person__words" }, s.text),
      el("span", { class: "person__facts" }, ...[["担当日", daysText(s)], ["得意", s.good]].map(([k, v]) => el("span", {}, el("i", {}, k), v)), el("span", {}, el("i", {}, "指名"), el("span", {}, num(yen(s.fee)), "円"))),
      el("span", { class: "person__pick" }, "")))));
  $(`[name=staff][value="${plan.staff}"]`, form).checked = true;

  /* 埋まっている時間。sampleBooked は見本用に、日付から決めた時間を足す */
  const taken = (d) => {
    const list = (B.booked[key(d)] || []).map((r) => r.split("-").map(toMin));
    if (B.sampleBooked) {
      const [a, b] = hoursOf(d), n = [...key(d)].reduce((x, c) => (x * 31 + c.charCodeAt(0)) % 997, 7), s = a + (n % 3) * 60;
      list.push([s, s + 60 + (n % 2) * 30]);
      if (n % 4 === 1) list.push([b - 120, b]);
    }
    return list;
  };
  const workers = (d) => staffOn(d).filter((s) => canDo(s) && (!plan.staff || s.id === plan.staff));
  const slotsOf = (d) => {
    const [a, b] = hoursOf(d), need = Math.max(quote().minutes, B.step), busy = taken(d), list = [];
    for (let t = a; t + need <= b; t += B.step) list.push([t, !busy.some(([x, y]) => t < y && t + need > x)]);
    return list;
  };
  const from = addDays(NOW.day, 1), monday = addDays(from, -((from.getUTCDay() + 6) % 7));

  function drawStaff() {
    $$(".person", form).forEach((p) => {
      const r = $("input", p), s = person(r.value);
      r.disabled = !canDo(s); r.checked = s.id === plan.staff;
      p.classList.toggle("is-off", r.disabled);
      $(".person__pick", p).textContent = r.disabled ? `${does(s)}だけの担当です` : r.checked ? `${family(s)}を指名しています` : `${family(s)}を指名する`;
    });
    $('[name=staff][value=""]', form).checked = !plan.staff;
    $(".staff__any [data-staff-note]").textContent = plan.staff ? "" : "その日の担当が、最初から最後まで受け持ちます。";
  }
  function drawCal() {
    cal.replaceChildren(...["月", "火", "水", "木", "金", "土", "日"].map((w) => el("b", { "aria-hidden": "true" }, w)));
    for (let i = 0; i < B.weeks * 7; i++) {
      const d = addDays(monday, i), past = d < from, shut = !hoursOf(d), away = !shut && !workers(d).length, full = !shut && !away && !slotsOf(d).some((s) => s[1]);
      const off = past || shut || away || full, [mark, why] = past ? ["", ""] : shut ? ["休", "休み"] : away ? ["–", "担当が不在"] : full ? ["満", "満席"] : ["", ""];
      cal.append(el("label", { class: "daycell" + (past ? " is-past" : "") },
        el("input", { type: "radio", name: "date", value: key(d), disabled: off, checked: !off && key(d) === plan.date, "aria-label": [label(d), holiday(d), why].filter(Boolean).join(" ") }),
        el("span", {}, el("em", {}, i === 0 || d.getUTCDate() === 1 ? `${d.getUTCMonth() + 1}/${d.getUTCDate()}` : String(d.getUTCDate())), el("small", {}, mark))));
    }
    if (plan.date && !$("[name=date]:checked", cal)) { plan.date = ""; picked = null; }
  }
  function drawSlots() {
    if (!plan.date) { slots.replaceChildren(el("p", { class: "field__note" }, "日にちを選ぶと、始められる時刻が出ます。")); return; }
    const d = day(plan.date), q = quote(), set = sunset(d), list = slotsOf(d);
    if (!list.some((s) => s[0] === picked && s[1])) picked = null;
    const sunny = (t) => q.checkAt != null && t + q.checkAt <= set;
    slots.replaceChildren(el("p", { class: "slots__day" }, el("b", {}, label(d)), el("span", {}, `担当 ${workers(d).map((s) => s.name).join("、")}`)),
      ...list.map(([t, free]) => el("label", { class: "slot" },
        el("input", { type: "radio", name: "time", value: t, disabled: !free, checked: t === picked, "aria-label": toTime(t) + (!free ? " 埋まっています" : sunny(t) ? " 窓の光で色を確かめられます" : "") }),
        el("span", {}, num(toTime(t)), free && sunny(t) ? icon("sun") : null))),
      list.some(([t, f]) => f && sunny(t)) ? el("p", { class: "slots__key" }, icon("sun"), "染めた色を、日の入りの前に窓の光で確かめられる時刻です。") : "");
  }

  // 予約の内容
  const facts = () => {
    const q = quote(), d = plan.date ? day(plan.date) : null, on = d ? workers(d) : [], who = person(plan.staff) || (on.length === 1 ? on[0] : null);
    return { q, d, end: picked != null ? toTime(picked + q.minutes) : "", who: plan.staff ? `${who.name}（指名）` : who ? `${who.name}（指名なし）` : "指名なし" };
  };
  function band(q, d) { // 控えの上に付く、部屋の帯
    const s = picked ?? plan.start, set = sunset(d || nextOpen(from));
    const box = el("div", { class: "room room--slip", "aria-hidden": "true" }, ...["day", "dusk", "night"].map((n) => el("img", { class: `room__img room__${n}`, src: `./assets/img/room-${n}-s.webp`, alt: "" })));
    roomLight(box, true)(Array.from({ length: 40 }, (_, i) => lightAt(s + (i + .5) / 40 * q.minutes, set)), 0);
    return box;
  }
  function drawSlip() {
    const { q, d, end, who } = facts(), ready = d && picked != null;
    if (!q.minutes) {
      slip.replaceChildren(el("h2", {}, "予約の内容"), el("p", {}, "まだメニューを選んでいません。次から選ぶか、メニューの一覧で組み合わせてください。"),
        ...STUDIO.featured.map((f) => {
          const b = el("button", { type: "button", class: "quick" }, f.name);
          b.addEventListener("click", () => { plan.items = [...f.items]; if (plan.staff && !canDo(person(plan.staff))) plan.staff = ""; refresh(); });
          return b;
        }), el("a", { class: "link", href: "./menu.html" }, "メニューの一覧を開く"));
      return;
    }
    slip.replaceChildren(band(q, d), el("h2", {}, "予約の内容"),
      el("p", { class: "slip__time" }, ready ? el("span", {}, label(d)) : null, el("strong", { class: ready ? null : "is-yet" }, ready ? num(`${toTime(picked)} – ${end}`) : "日にちと時刻を選んでください"), el("span", {}, `${q.minutes}分、${who}`)),
      el("dl", { class: "lines" }, ...q.lines.map(([n, v]) => el("div", {}, el("dt", {}, n), el("dd", {}, num(yen(v)), "円")))),
      el("p", { class: "slip__total" }, "合計", el("span", {}, num(yen(q.total)), "円", el("small", {}, "税込"))),
      plan.tone ? el("p", { class: "slip__tone" }, `気になる色 ${plan.tone}`) : null,
      el("a", { class: "link", href: "./menu.html" }, "メニューを替える"));
  }
  function refresh() {
    drawStaff(); drawCal(); drawSlots(); drawSlip();
    patch.hidden = quote().checkAt == null;
    if (picked != null) plan.start = picked;
    save();
  }
  if (plan.date) { const d = day(plan.date); if (hoursOf(d) && slotsOf(d).some((s) => s[0] === plan.start && s[1])) picked = plan.start; }

  form.addEventListener("change", (e) => {
    const { name, value } = e.target;
    if (name === "staff") {
      const hadDay = plan.date, hadTime = picked;
      plan.staff = value; refresh();
      slotErr.textContent = hadDay && !plan.date ? "選んだ担当がいない日です。日にちを選び直してください。" : hadTime != null && picked == null ? "時刻を選び直してください。" : "";
    } else if (name === "date") {
      plan.date = value; slotErr.textContent = "";
      if (picked == null && slotsOf(day(value)).some((s) => s[0] === plan.start && s[1])) picked = plan.start; // 見積もりで決めた開始時刻が空いていれば、そのまま選ぶ
      drawSlots(); drawSlip(); if (picked != null) plan.start = picked; save();
    } else if (name === "time") { picked = +value; plan.start = picked; slotErr.textContent = ""; drawSlip(); save(); }
    else if (name === "patch") check.patch();
    else if (name === "agree") check.agree();
  });

  // 入力の確認
  const F = (id) => $("#" + id), text = (id) => F(id).value.trim();
  const mark = (id, msg) => { $("#e-" + id).textContent = msg; if (F(id)) F(id).setAttribute("aria-invalid", !!msg); return !msg; };
  const half = (s) => s.replace(/[０-９ａ-ｚＡ-Ｚ＠．＋＿]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[ー－‐−―]/g, "-");
  const check = {
    name: () => mark("name", text("name") ? "" : "お名前を入れてください。"),
    kana: () => mark("kana", !text("kana") ? "ふりがなを入れてください。" : /^[ぁ-ゖー\s　]+$/.test(text("kana")) ? "" : "ひらがなで入れてください。"),
    tel: () => { const v = F("tel").value = half(text("tel")).replace(/[^\d-]/g, ""), n = v.replace(/-/g, ""); return mark("tel", !n ? "電話番号を入れてください。" : /^0\d{9,10}$/.test(n) ? "" : "市外局番から、10桁か11桁で入れてください。"); },
    email: () => { const v = F("email").value = half(text("email")); return mark("email", !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "メールアドレスの形を確かめてください。"); },
    patch: () => { const v = val("patch"); return mark("patch", patch.hidden ? "" : !v ? "どれかを選んでください。" : v === "ある" ? `染める施術をお受けできないことがあります。申し込みの前に、${STUDIO.shop.tel} へお電話ください。` : ""); },
    agree: () => mark("agree", F("agree").checked ? "" : "取り消しの決まりを読んで、印をつけてください。"),
  };
  ["name", "kana", "tel", "email"].forEach((k) => {
    F(k).addEventListener("blur", () => { if (F(k).value) check[k](); });
    F(k).addEventListener("input", () => { if (F(k).getAttribute("aria-invalid") === "true") mark(k, ""); });
  });

  // 確認 → 申し込み → 控え
  const go = (n) => {
    $$("[data-step]").forEach((s) => { s.hidden = s.dataset.step !== n; });
    scrollTo({ top: 0, behavior: "auto" });
    if (n !== "input") $(`[data-step="${n}"] h1`).focus({ preventScroll: true });
  };
  const freeUntil = () => {
    const c = STUDIO.cancel, d = addDays(day(plan.date), -c.freeDays);
    return d < NOW.day || (+d === +NOW.day && NOW.min >= toMin(c.until)) ? "期限を過ぎています。変更はお電話ください" : `${label(d)} ${c.until}まで`;
  };
  const sheet = () => {
    const { q, d, end, who } = facts();
    return [["日時", `${label(d)} ${toTime(picked)}から（${end}ごろ終わります）`], ["担当", who], ["メニュー", q.chosen.map((i) => i.name).join("、")], [STUDIO.lengthLabel, q.extra], ["合計", `${yen(q.total)}円（税込）`],
      ["気になる色", plan.tone], ["お名前", `${text("name")}（${text("kana")}）`], ["電話番号", text("tel")], ["メール", text("email")], ["ご来店", val("visit")], ["過ごし方", val("mood")],
      ["カラー剤での症状", patch.hidden ? "" : val("patch")], ["伝えたいこと", text("memo")], ["無料の取り消し", freeUntil()]].filter((r) => r[1]);
  };
  const card = (more = []) => { const { q, d } = facts(); return el("div", { class: "sheet" }, band(q, d), el("dl", {}, ...[...sheet(), ...more].map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v))))); };
  const place = () => [["場所", `${STUDIO.shop.address}（${STUDIO.shop.station}）`], ["お店の電話", STUDIO.shop.tel]];
  const plain = () => [`${STUDIO.shop.name} 予約の控え`, ...[...sheet(), ...place()].map(([k, v]) => `${k}: ${v}`)].join("\n");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const some = quote().minutes > 0, ok = some && plan.date && picked != null;
    slotErr.textContent = ok ? "" : !some ? "メニューを一つ以上選んでください。" : !plan.date ? "日にちを選んでください。" : "時刻を選んでください。";
    const bad = Object.keys(check).filter((k) => !check[k]());
    if (!ok) {
      const t = $(!some ? ".slip button" : !plan.date ? "[name=date]:enabled" : "[name=time]:enabled", form);
      if (t) { t.focus({ preventScroll: true }); t.closest(".slip, .block").scrollIntoView({ block: "start" }); }
      return;
    }
    if (bad.length) { (bad[0] === "patch" ? $("[name=patch]") : F(bad[0])).focus(); return; }
    $("[data-sheet]").replaceChildren(card()); $("#e-send").textContent = "";
    go("confirm");
  });
  $("[data-back]").addEventListener("click", () => go("input"));
  $("[data-send]").addEventListener("click", async (e) => {
    const b = e.currentTarget, site = links[0];
    if (B.mode === "link" && site) { location.href = site.url; return; }
    if (B.mode !== "demo") {
      b.disabled = true; b.textContent = "送っています"; $("#e-send").textContent = "";
      try {
        const r = await fetch(B.endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ text: plain(), booking: Object.fromEntries(sheet()) }) });
        if (!r.ok) throw new Error(r.status);
      } catch { $("#e-send").textContent = `送れませんでした。もう一度押すか、${STUDIO.shop.tel} へお電話ください。`; return; } finally { b.disabled = false; b.textContent = "予約を申し込む"; }
    }
    $("[data-memo]").replaceChildren(card(place())); $("[data-demo-note]").hidden = B.mode !== "demo";
    go("done");
  });
  $("[data-copy]").addEventListener("click", async () => {
    const t = plain();
    try { await navigator.clipboard.writeText(t); } catch { const x = el("textarea", { class: "sr" }); x.value = t; document.body.append(x); x.select(); document.execCommand("copy"); x.remove(); }
    $("[data-copied]").textContent = "控えをコピーしました。";
  });
  $("[data-print]").addEventListener("click", () => print());

  const c = STUDIO.cancel;
  $("[data-policy] tbody").replaceChildren(...[[`${c.freeDays === 1 ? "前日" : `${c.freeDays}日前`}の${c.until}まで`, "無料"], ["そのあと、当日まで", `見積もり料金の${c.dayRate}%`], ["連絡がないとき", `見積もり料金の${c.noShowRate}%`]].map(([a, b]) => el("tr", {}, el("th", { scope: "row" }, a), el("td", {}, b))));
  refresh();
}

setupShell(); setupTop(); setupMenu(); setupBooking();
// 部品を書き足したあとで、#access などの位置へ合わせ直す
if (location.hash && !$("[data-est]")) { const t = document.getElementById(location.hash.slice(1)); if (t) requestAnimationFrame(() => t.scrollIntoView({ behavior: "auto" })); }
