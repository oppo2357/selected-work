/* =========================================================
   とおみ坂眼科  眼科・クリニック 4ページキット
   医院の設定は、この CONFIG だけで替えられます
   ========================================================= */
const CONFIG = {
  // 予約フォームの送信先。空のままなら送信せず、完了画面だけを表示します
  formEndpoint: "",

  // 診療時間。days は 日 月 火 水 木 金 土 の順
  // "open" = 診療 / "op" = 手術日（外来は休み） / "" = 休診
  sessions: [
    { name: "午前", start: "9:00", end: "12:30", last: "12:00", days: ["", "open", "open", "open", "", "open", "open"] },
    { name: "午後", start: "14:30", end: "18:00", last: "17:30", days: ["", "open", "op", "open", "", "open", ""] },
  ],
  closedOnHoliday: true,                      // 祝日は休診
  closedEveryYear: ["12-29", "12-30", "12-31", "01-01", "01-02", "01-03"],
  closedDates: ["2027-05-06", "2027-08-13", "2027-08-14"], // 臨時の休診日

  // 予約
  bookingWeeks: 4,                            // カレンダーに出す週の数
  slotMinutes: 30,                            // 予約枠の間隔
  isFull: (date, time) => sampleFull(date, time), // 「満」にする枠。実際の空き状況に替えてください

  // 受診にかかる時間（分）。wide = 瞳を開く検査がある場合。予約枠は wide の長さで確保します
  minutes: { first: { wide: 90, plain: 50 }, again: { wide: 70, plain: 30 }, surgery: { wide: 120, plain: 120 }, lens: { wide: 40, plain: 40 }, checkup: { wide: 60, plain: 60 } },
  dropAfter: 30,                              // 来院から瞳を開く目薬までの時間（分）
  glare: [4, 6],                              // 目薬のあと、まぶしさが残る時間（時間）
};

/* 見本用: 日付と時刻から「満」の枠を決めています */
function sampleFull(date, time) {
  let n = 7;
  for (const c of date + time) n = (n * 31 + c.charCodeAt(0)) % 997;
  return n % 4 === 0;
}

/* ---------- 共通の道具 ---------- */
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const params = new URLSearchParams(location.search);
const WEEK = "日月火水木金土";
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 保存できない環境では何もしない */ } },
};
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
  n.append(...kids);
  return n;
};
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const toTime = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
const near = (n) => toTime(Math.round(n / 10) * 10);

/* 日付は日本時間の「年月日」だけで扱う（中身は UTC の 0時） */
const key = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
const label = (d) => `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${WEEK[d.getUTCDay()]}）`;
/* いまの日本時間。?now=2027-01-13T10:20 をURLに付けると、その時刻の表示を確かめられます */
function clock() {
  const fake = /^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)$/.exec(params.get("now") || "");
  if (fake) return { day: new Date(fake[1] + "T00:00:00Z"), min: fake[2] * 60 + +fake[3] };
  const j = new Date(Date.now() + 9 * 36e5);
  return { day: new Date(key(j) + "T00:00:00Z"), min: j.getUTCHours() * 60 + j.getUTCMinutes() };
}

/* ---------- 祝日と休診日 ---------- */
function holidayName(d) {
  const base = (x) => {
    const y = x.getUTCFullYear(), m = x.getUTCMonth() + 1, a = x.getUTCDate(), w = x.getUTCDay(), nth = Math.ceil(a / 7);
    const eq = (k) => Math.floor(k + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
    const fixed = { "1-1": "元日", "2-11": "建国記念の日", "2-23": "天皇誕生日", "4-29": "昭和の日", "5-3": "憲法記念日", "5-4": "みどりの日", "5-5": "こどもの日", "8-11": "山の日", "11-3": "文化の日", "11-23": "勤労感謝の日" };
    if (fixed[`${m}-${a}`]) return fixed[`${m}-${a}`];
    if (w === 1) { const mon = { "1-2": "成人の日", "7-3": "海の日", "9-3": "敬老の日", "10-2": "スポーツの日" }[`${m}-${nth}`]; if (mon) return mon; }
    if (m === 3 && a === eq(20.8431)) return "春分の日";
    if (m === 9 && a === eq(23.2488)) return "秋分の日";
    return "";
  };
  if (base(d)) return base(d);
  // 振替休日: 直前に続く祝日のどれかが日曜日
  for (let p = addDays(d, -1); base(p); p = addDays(p, -1)) if (p.getUTCDay() === 0) return "振替休日";
  // 祝日に挟まれた日
  if (d.getUTCDay() !== 0 && base(addDays(d, -1)) && base(addDays(d, 1))) return "国民の休日";
  return "";
}
function closedReason(d) {
  if (CONFIG.closedEveryYear.includes(key(d).slice(5))) return "年末年始の休診";
  if (CONFIG.closedDates.includes(key(d))) return "臨時休診";
  if (CONFIG.closedOnHoliday && holidayName(d)) return "祝日のため休診";
  return CONFIG.sessions.some((s) => s.days[d.getUTCDay()]) ? "" : "休診日";
}
const openSessions = (d) => (closedReason(d) ? [] : CONFIG.sessions.filter((s) => s.days[d.getUTCDay()] === "open"));

/* ---------- 今日の診療と、診療時間の表 ---------- */
function todayStatus() {
  const { day, min } = clock();
  const list = openSessions(day), all = CONFIG.sessions, w = day.getUTCDay(), reason = closedReason(day);
  const nextOpen = () => { let d = addDays(day, 1); for (let i = 0; i < 60 && !openSessions(d).length; i++) d = addDays(d, 1); return `次の診療は ${label(d)} ${openSessions(d)[0].start}から`; };
  const now = list.find((s) => min >= toMin(s.start) && min < toMin(s.end));
  if (now) return min < toMin(now.last) ? ["ただいま診療中です", `${now.name}の受付は ${now.last}まで`] : [`${now.name}の受付は終わりました`, later() || nextOpen()];
  function later() { const s = list.find((x) => min < toMin(x.start)); return s ? `${s.name}は ${s.start}から` : ""; }
  if (later()) return [min < toMin(list[0].start) ? "本日は診療日です" : "ただいま昼休みです", later()];
  if (reason) return ["本日は休診です", nextOpen()];
  if (all.some((s) => s.days[w] === "op" && min < toMin(s.end))) return ["午後は手術のため休診です", nextOpen()];
  return ["本日の診療は終わりました", nextOpen()];
}
function renderToday() {
  const [main, sub] = todayStatus(), { day } = clock();
  $$("[data-today]").forEach((n) => n.replaceChildren(el("span", {}, `今日、${label(day)}`), el("strong", { class: "today__main" }, main), el("span", {}, sub)));
}
function renderHours() {
  const table = $("[data-hours]");
  if (!table) return;
  const { day } = clock(), isHol = CONFIG.closedOnHoliday && holidayName(day);
  const order = [1, 2, 3, 4, 5, 6, 0]; // 月から並べ、最後は日・祝
  const today = isHol ? 6 : order.indexOf(day.getUTCDay());
  const cell = (v) => v === "open" ? [el("span", { class: "mark" }), el("span", { class: "sr" }, "診療")] : v === "op" ? ["手術"] : [el("span", { class: "mark mark--off" }), el("span", { class: "sr" }, "休診")];
  const cls = (i) => (i === today ? "is-today" : null);
  const head = el("tr", {}, el("th", { scope: "col" }, el("span", { class: "sr" }, "時間")), ...order.map((d, i) => el("th", { scope: "col", class: cls(i) }, i === 6 ? "日祝" : WEEK[d], ...(i === today ? [el("br"), el("small", {}, "今日")] : []))));
  const rows = CONFIG.sessions.map((s) => el("tr", {}, el("th", { scope: "row" }, el("b", {}, s.name), `${s.start}〜${s.end}`), ...order.map((d, i) => el("td", { class: cls(i) }, ...cell(s.days[d])))));
  table.replaceChildren(el("thead", {}, head), el("tbody", {}, ...rows));
}

/* ---------- 先頭の帯、文字の大きさ、配色 ---------- */
function setupHeader() {
  const burger = $(".burger"), nav = $(".nav");
  const toggle = (open) => { nav.classList.toggle("is-open", open); burger.setAttribute("aria-expanded", open); burger.textContent = open ? "閉じる" : "メニュー"; };
  burger.addEventListener("click", () => toggle(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) toggle(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("is-open")) { toggle(false); burger.focus(); } });

  const root = document.documentElement, size = $(".size");
  const setSize = (large) => { root.toggleAttribute("data-size", false); if (large) root.dataset.size = "large"; size.setAttribute("aria-pressed", large); };
  setSize(store.get("size") === "large");
  size.addEventListener("click", () => { const large = root.dataset.size !== "large"; setSize(large); store.set("size", large ? "large" : ""); });

  // 配色の見本（末尾の帯にあるボタン）。公開するときは .sample ごと消してかまいません
  const themes = $$("[data-set-theme]");
  if (!themes.length) return;
  const setTheme = (t) => { if (t) root.dataset.theme = t; else root.removeAttribute("data-theme"); themes.forEach((b) => b.setAttribute("aria-pressed", b.dataset.setTheme === t)); };
  setTheme(params.get("theme") ?? store.get("theme") ?? root.dataset.theme ?? "");
  themes.forEach((b) => b.addEventListener("click", () => { setTheme(b.dataset.setTheme); store.set("theme", b.dataset.setTheme); }));
}

/* ---------- TOP: 見え方 ---------- */
const SIGHT = {
  clear: null,
  haze: ["白内障、角膜の濁りなど", "視力、細隙灯、眼底の検査"],
  field: ["緑内障、網膜剥離など。欠けた所は黒くならず、ぼやけて気づかないこともあります", "眼圧、視野、眼底の検査"],
  warp: ["黄斑の病気など。片目ずつ見ると気づきやすくなります", "眼底、網膜の断面（OCT）の検査"],
  float: ["飛蚊症、網膜の裂け目など。急に増えたときは早めの受診が必要です", "瞳を開いて行う眼底の検査"],
  double: ["乱視、白内障、目を動かす神経や筋肉の不調など", "視力、目の動きの検査"],
  blur: ["近視、老眼、眼鏡の度のずれなど", "視力、屈折、眼圧の検査"],
};
function setupSight() {
  const view = $(".sight__view");
  if (!view) return;
  const canvas = $("canvas", view), base = $("img", view);
  // ゆがみ: 写真を三角形の網に分け、中心に近い頂点ほど大きくずらして描く
  const drawWarp = () => {
    if (!base.naturalWidth) return;
    const W = canvas.width = 1600, H = canvas.height = Math.round(W * view.clientHeight / view.clientWidth), g = canvas.getContext("2d");
    const k = Math.max(W / base.naturalWidth, H / base.naturalHeight), ox = (base.naturalWidth - W / k) / 2, oy = (base.naturalHeight - H / k) / 2;
    g.drawImage(base, ox, oy, W / k, H / k, 0, 0, W, H);
    const cx = W * .5, cy = H * .5, R = H * .52, step = 20;
    const from = (x, y) => {
      const r = Math.hypot(x - cx, y - cy) / R, a = r < 1 ? (1 - r * r) ** 2 * 42 : 0;
      return [ox + (x + Math.sin(y / 58) * a + Math.sin((x + y) / 89) * a * .5) / k, oy + (y + Math.sin(x / 66 + 1) * a * .8) / k];
    };
    const triangle = (p) => {
      const [[x0, y0], [x1, y1], [x2, y2]] = p, [[u0, v0], [u1, v1], [u2, v2]] = p.map(([x, y]) => from(x, y));
      const d = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0), mx = (x0 + x1 + x2) / 3, my = (y0 + y1 + y2) / 3;
      const A = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / d, C = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / d;
      const B = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / d, D = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / d;
      g.save();
      g.beginPath();
      p.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x + Math.sign(x - mx) * .8, y + Math.sign(y - my) * .8)); // 継ぎ目が見えないよう少し重ねる
      g.clip();
      g.transform(A, B, C, D, x0 - A * u0 - C * v0, y0 - B * u0 - D * v0);
      const u = Math.min(u0, u1, u2) - 4, v = Math.min(v0, v1, v2) - 4, w = Math.max(u0, u1, u2) + 4 - u, h = Math.max(v0, v1, v2) + 4 - v;
      g.drawImage(base, u, v, w, h, u, v, w, h);
      g.restore();
    };
    for (let y = cy - R; y < cy + R; y += step) for (let x = cx - R; x < cx + R; x += step) {
      if (Math.hypot(x + step / 2 - cx, y + step / 2 - cy) > R + step) continue;
      const a = [x, y], b = [x + step, y], c = [x, y + step], d = [x + step, y + step];
      triangle([a, b, c]); triangle([b, d, c]);
    }
  };
  let warped = false;
  const cause = $("[data-cause]"), exam = $("[data-exam]"), go = $("[data-sight-go]"), info = $("[data-sight-info]"), hint = $("[data-sight-hint]");
  const show = (k) => {
    if (k === "warp" && !warped) { drawWarp(); warped = true; }
    view.dataset.view = k;
    const s = SIGHT[k];
    info.hidden = !s; hint.hidden = !!s;
    if (!s) return;
    [cause.textContent, exam.textContent] = s;
    go.href = `./reserve.html?symptom=${k}`;
  };
  $$("[name=sight]").forEach((r) => r.addEventListener("change", () => show(r.value)));
  const first = $(`[name=sight][value="${CSS.escape(params.get("sight") || "clear")}"]`) || $("[name=sight]");
  first.checked = true;
  const start = () => show(first.value);
  if (base.complete) start(); else { base.addEventListener("load", start, { once: true }); }
  new ResizeObserver(() => { warped = false; if (view.dataset.view === "warp") { drawWarp(); warped = true; } }).observe(view);
}

/* ---------- 地図: 道順の切り替え ---------- */
function setupRoute() {
  const map = $(".map");
  if (!map) return;
  $$("[name=route]").forEach((r) => r.addEventListener("change", () => {
    map.dataset.on = r.value;
    $$("[data-steps]").forEach((o) => { o.hidden = o.dataset.steps !== r.value; });
  }));
}

/* ---------- 診療案内・料金 ---------- */
function setupMenu() {
  const tabs = $$("[role=tab]");
  if (!tabs.length) return;
  const pick = (id, focus) => tabs.forEach((t) => {
    const on = t.id === id;
    t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
    $("#" + t.getAttribute("aria-controls")).hidden = !on;
    if (on && focus) t.focus();
  });
  const top = $(".tabs");
  const click = (t, focus) => {
    pick(t.id, focus);
    history.replaceState(null, "", "#" + t.id.replace("tab-", ""));
    const y = top.nextElementSibling.getBoundingClientRect().top;
    if (y < 0) scrollBy({ top: y - 160, behavior: "auto" });
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => click(t));
    t.addEventListener("keydown", (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to == null) return;
      e.preventDefault(); click(tabs[(to + tabs.length) % tabs.length], true);
    });
  });
  // #cataract のようなリンクで来たら、その項目があるタブを開く
  const fromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const tab = document.getElementById("tab-" + id);
    if (tab) return pick(tab.id);
    const target = id && document.getElementById(id), panel = target && target.closest("[role=tabpanel]");
    pick(panel ? panel.getAttribute("aria-labelledby") : tabs[0].id);
    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: "auto" }));
  };
  fromHash();
  addEventListener("hashchange", fromHash);

  // 負担割合: data-yen は 10割の金額
  const rate = (v) => {
    $$("[name^=rate]").forEach((r) => { r.checked = r.value === v; });
    $$("[data-yen]").forEach((n) => { n.textContent = "約" + (Math.round(n.dataset.yen * v / 100) * 10).toLocaleString("ja-JP") + "円"; });
    $$("[data-rate]").forEach((n) => { n.textContent = `${v}割負担の目安`; });
  };
  $$("[name^=rate]").forEach((r) => r.addEventListener("change", () => rate(r.value)));

  // 初診の時間
  const steps = $$(".flow__bar li[data-min]"), START = 570;
  const draw = () => {
    const wide = $("[name=wide]:checked").value === "yes";
    let t = START;
    steps.forEach((li) => {
      li.hidden = li.dataset.only === "wide" && !wide;
      if (li.hidden) return;
      const m = +li.dataset.min;
      li.style.setProperty("--min", m);
      $("time", li).textContent = toTime(t); t += m;
    });
    $(".flow__end time").textContent = toTime(t);
    $("[data-flow-total]").textContent = `およそ${t - START}分`;
    $("[data-flow-glare]").textContent = wide ? `目薬から${CONFIG.glare[0]}〜${CONFIG.glare[1]}時間` : "残りません";
    $("[data-flow-note]").textContent = wide ? "帰りの運転はできません。まぶしさには個人差があります。" : "瞳を開くかどうかは、症状と前回の検査から決めます。";
  };
  $$("[name=wide]").forEach((r) => r.addEventListener("change", draw));
  steps.forEach((li) => $("button", li).addEventListener("click", (e) => {
    const b = e.currentTarget, open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", open); $("p", li).hidden = !open; li.classList.toggle("is-open", open);
  }));
  draw();
}

/* ---------- 予約 ---------- */
const NAMES = {
  type: { first: "初めて受診する", again: "再診", checkup: "予防・検診", surgery: "手術の相談", lens: "コンタクトレンズ" },
  symptom: { haze: "全体がかすむ、まぶしい", field: "見えない場所がある", warp: "まっすぐな線がゆがむ", float: "黒い点や糸が飛ぶ", double: "二重に見える", blur: "ピントが合わない", dry: "乾く、かゆい、充血する", check: "健診で再検査と言われた", none: "定期の検査、その他" },
};
const WIDE = ["haze", "field", "warp", "float", "check"]; // 瞳を開く検査をすることが多い症状

function setupBooking() {
  const form = $("#book");
  if (!form) return;
  const val = (n) => { const c = form.querySelector(`[name="${n}"]:checked`); return c ? c.value : ""; };
  const cal = $("[data-cal]"), times = $("[data-times]"), plan = $("[data-plan]"), slotErr = $("#e-slot");
  const { day: today } = clock();
  const need = () => {
    const type = val("type") || "first", ask = type === "first" || type === "again";
    const wide = type === "surgery" || (ask && WIDE.includes(val("symptom")));
    const open = ask && !val("symptom"), long = wide || open; // 症状を選ぶ前は、長いほうで見込む
    return { type, ask, open, wide: long, slot: CONFIG.minutes[type].wide, total: CONFIG.minutes[type][long ? "wide" : "plain"] };
  };

  // URL から引き継ぐ
  const preset = (n) => { const r = form.querySelector(`[name="${n}"][value="${CSS.escape(params.get(n) || "")}"]`); if (r) r.checked = true; };
  preset("type"); preset("symptom");

  // 生年月日の選択肢
  const wareki = (y) => { const [n, b] = y >= 2019 ? ["令和", 2018] : y >= 1989 ? ["平成", 1988] : y >= 1926 ? ["昭和", 1925] : ["大正", 1911]; return `${y}年（${n}${y - b === 1 ? "元" : y - b}年）`; };
  const Y = today.getUTCFullYear();
  $("#by").append(...Array.from({ length: 106 }, (_, i) => el("option", { value: Y - i }, wareki(Y - i))));
  $("#bm").append(...Array.from({ length: 12 }, (_, i) => el("option", { value: i + 1 }, `${i + 1}月`)));
  $("#bd").append(...Array.from({ length: 31 }, (_, i) => el("option", { value: i + 1 }, `${i + 1}日`)));

  // カレンダー（明日から）
  const from = addDays(today, 1), monday = addDays(from, -((from.getUTCDay() + 6) % 7));
  cal.append(...["月", "火", "水", "木", "金", "土", "日"].map((w) => el("b", { "aria-hidden": "true" }, w)));
  for (let i = 0; i < CONFIG.bookingWeeks * 7; i++) {
    const d = addDays(monday, i), past = d < from, off = !past && !openSessions(d).length;
    const text = i === 0 || d.getUTCDate() === 1 ? `${d.getUTCMonth() + 1}/${d.getUTCDate()}` : String(d.getUTCDate());
    cal.append(el("label", { class: "pick" },
      el("input", { type: "radio", name: "date", value: key(d), disabled: past || off, "aria-label": label(d) + (off ? " 休診" : ""), "aria-describedby": "e-slot" }),
      el("span", {}, text, ...(off ? [el("small", {}, "休診")] : []))));
  }
  const firstDay = $("input:enabled", cal);
  if (firstDay) firstDay.checked = true;

  // 時刻
  function drawTimes() {
    const date = val("date"), keep = val("time"), n = need();
    slotErr.textContent = "";
    if (!date) { times.replaceChildren(el("p", { class: "small" }, "日にちを選ぶと、時刻が出ます。")); return; }
    const d = new Date(date + "T00:00:00Z"); let kept = !keep, tight = false;
    const groups = openSessions(d).map((s) => {
      const list = [];
      for (let t = toMin(s.start); t <= toMin(s.last); t += CONFIG.slotMinutes) {
        const time = toTime(t), late = t + n.slot > toMin(s.end), full = !late && CONFIG.isFull(date, time), off = late || full;
        if (late) tight = true;
        if (time === keep && !off) kept = true;
        list.push(el("label", { class: "pick" },
          el("input", { type: "radio", name: "time", value: time, disabled: off, checked: time === keep && !off, "aria-label": time + (full ? " 満席" : late ? " 検査の時間がとれません" : ""), "aria-describedby": "e-slot" }),
          el("span", {}, time, ...(off ? [el("small", {}, full ? "満" : "×")] : []))));
      }
      return [el("h3", {}, s.name), el("div", { class: "slots" }, ...list)];
    });
    times.replaceChildren(...groups.flat(), ...(tight ? [el("p", { class: "small", style: "margin-top:12px" }, `× は、${n.slot}分の検査と診察がその枠に収まらない時刻です。`)] : []));
    if (!kept) slotErr.textContent = "検査にかかる時間が変わりました。時刻を選び直してください。";
  }

  // 受診の見込み
  function drawPlan() {
    const n = need(), date = val("date"), time = val("time");
    $("[data-when-symptom]").hidden = !n.ask;
    $("[data-when-card]").hidden = n.type === "first";
    if (!date || !time) {
      plan.replaceChildren(el("p", {}, `院内で過ごす時間は、およそ${n.open ? `${CONFIG.minutes[n.type].plain}〜${CONFIG.minutes[n.type].wide}` : n.total}分です。時刻を選ぶと、帰りの目安が出ます。`), ...(n.wide ? [el("p", {}, "瞳を開く検査をすることがあります。検査の後は、車、バイク、自転車を運転できません。")] : []));
      return;
    }
    const t = toMin(time), end = t + n.total, drop = t + CONFIG.dropAfter, g = CONFIG.glare.map((h) => drop + h * 60);
    const row = (at, text, bar, h) => el("li", { style: `--bar:${bar};--h:${h}px` }, el("div", {}, el("time", {}, at), el("span", {}, text)));
    const list = [row(time, "受付", "var(--c-accent)", Math.max(76, n.total * .9)), row(near(end) + "ごろ", "会計を終えて院を出る", n.wide ? "var(--c-field)" : "transparent", n.wide ? 150 : 0)];
    if (n.wide) list.push(row(`${near(g[0])}〜${near(g[1])}ごろ`, "まぶしさと、ぼやけが落ち着く", "transparent", 0));
    plan.replaceChildren(el("p", { class: "plan__day" }, label(new Date(date + "T00:00:00Z"))), el("ol", { class: "plan__line" }, ...list),
      ...(n.open ? [el("p", {}, "瞳を開く検査をした場合の見込みです。症状を選ぶと変わることがあります。")] : []),
      el("p", {}, n.wide ? "瞳を開く検査をした日は、車、バイク、自転車を運転できません。バスか、ご家族の車でお越しください。" : "検査の結果によって、前後することがあります。"));
  }
  const redraw = () => { drawTimes(); drawPlan(); };
  form.addEventListener("change", (e) => {
    if (["type", "date"].includes(e.target.name)) redraw();
    if (e.target.name === "time") { slotErr.textContent = ""; drawPlan(); }
    if (e.target.name === "symptom") { $("#e-symptom").textContent = ""; drawPlan(); }
  });

  // 入力の確認
  const half = (s) => s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[ー－―‐−]/g, "-").trim();
  const rules = {
    name: (v) => (v.trim() ? "" : "お名前を入力してください。"),
    kana: (v) => (!v.trim() ? "ふりがなを入力してください。" : /^[ぁ-ゖー\s　]+$/.test(v.trim()) ? "" : "ふりがなは、ひらがなで入力してください。"),
    tel: (v) => { const n = half(v).replace(/\D/g, ""); return !n ? "電話番号を入力してください。予約の確定をお電話でお伝えします。" : /^0\d{9,10}$/.test(n) ? "" : "電話番号は、市外局番から10桁か11桁で入力してください。"; },
    email: (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "メールアドレスの形を確かめてください。例: hanako@example.com"),
  };
  const put = (id, msg) => { $("#e-" + id).textContent = msg; const f = $("#" + id); if (f) { if (msg) f.setAttribute("aria-invalid", "true"); else f.removeAttribute("aria-invalid"); } return !msg; };
  const check = (id) => put(id, rules[id]($("#" + id).value));
  Object.keys(rules).forEach((id) => {
    const f = $("#" + id);
    f.addEventListener("blur", () => { if (id === "tel") f.value = half(f.value); if (f.value || f.dataset.seen) check(id); f.dataset.seen = "1"; });
    f.addEventListener("input", () => { if (f.getAttribute("aria-invalid")) check(id); });
  });
  const birth = [$("#by"), $("#bm"), $("#bd")];
  const checkBirth = () => {
    const [y, m, d] = birth.map((s) => +s.value), full = y && m && d, dt = new Date(Date.UTC(y, m - 1, d));
    const msg = !full ? "生年月日を、年、月、日とも選んでください。" : dt.getUTCDate() !== d || dt > today ? "この日付は暦にありません。選び直してください。" : "";
    $("#e-birth").textContent = msg; birth.forEach((s) => (msg ? s.setAttribute("aria-invalid", "true") : s.removeAttribute("aria-invalid")));
    return !msg;
  };
  birth.forEach((s) => s.addEventListener("change", () => { if (birth.every((x) => x.value)) checkBirth(); }));
  $("#agree").addEventListener("change", () => { if ($("#agree").checked) put("agree", ""); });

  // 入力 → 確認 → 完了
  const views = { input: $("[data-step=input]"), confirm: $("[data-step=confirm]"), done: $("[data-step=done]") };
  const go = (name) => {
    Object.entries(views).forEach(([k, v]) => { v.hidden = k !== name; });
    document.body.classList.toggle("has-memo", name === "done");
    const h = $("h1, h2", views[name]); h.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: "auto" });
  };
  let rows = [];
  const memo = () => {
    const n = need(), list = ["マイナ保険証、または資格確認書", "お薬手帳", "いま使っている眼鏡（近く用、遠く用とも）"];
    if (val("symptom") === "check" && n.ask) list.push("健診の結果票");
    if (n.type === "checkup") list.push("市の受診券（お持ちの方）");
    if (n.type === "surgery") list.push("紹介状（お持ちの方）");
    if ($("#lens").checked || n.type === "lens") list.push("コンタクトレンズの度数が分かる箱か処方箋。レンズは外してお越しください");
    if (n.wide) list.push("サングラスか、つばのある帽子", "帰りの足。その日は車、バイク、自転車を運転できません");
    return list;
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const n = need();
    const okSym = !n.ask || !!val("symptom"); $("#e-symptom").textContent = okSym ? "" : "いちばん近いものを選んでください。";
    const okSlot = !!val("date") && !!val("time"); if (!okSlot) slotErr.textContent = val("date") ? "時刻を選んでください。" : "日にちと時刻を選んでください。";
    const okFields = Object.keys(rules).map(check).every(Boolean), okBirth = checkBirth(), okAgree = put("agree", $("#agree").checked ? "" : "個人情報の扱いを読んで、同意の欄に印を付けてください。");
    if (!(okSym && okSlot && okFields && okBirth && okAgree)) {
      const first = !okSlot ? form.querySelector(val("date") ? "[name=time]:enabled" : "[name=date]:enabled") : !okSym ? form.querySelector("[name=symptom]") : $("[aria-invalid=true]", form);
      (first.closest(".pick") || first).scrollIntoView({ block: "center", behavior: "auto" }); first.focus({ preventScroll: true });
      return;
    }
    const d = label(new Date(val("date") + "T00:00:00Z"));
    rows = [["受診の種類", NAMES.type[n.type]], ["希望の日時", `${d} ${val("time")}`], ...(n.ask ? [["気になる見え方", NAMES.symptom[val("symptom")]]] : []),
      ["お名前", `${$("#name").value.trim()}（${$("#kana").value.trim()}）`], ["生年月日", `${$("#by").selectedOptions[0].textContent}${$("#bm").value}月${$("#bd").value}日`], ["電話番号", $("#tel").value],
      ...($("#email").value.trim() ? [["メール", $("#email").value.trim()]] : []), ...(n.type !== "first" && $("#card").value.trim() ? [["診察券番号", $("#card").value.trim()]] : []),
      ["コンタクトレンズ", $("#lens").checked ? "使っている" : "使っていない"], ...($("#note").value.trim() ? [["伝えたいこと", $("#note").value.trim()]] : [])];
    $("[data-sheet]").replaceChildren(...rows.map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v))));
    $("#e-send").textContent = "";
    go("confirm");
  });
  $("[data-back]").addEventListener("click", () => go("input"));
  $("[data-send]").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    if (CONFIG.formEndpoint) {
      b.disabled = true;
      try {
        const fd = new FormData(); rows.forEach(([k, v]) => fd.append(k, v));
        const r = await fetch(CONFIG.formEndpoint, { method: "POST", body: fd, headers: { Accept: "application/json" } });
        if (!r.ok) throw new Error(r.status);
      } catch {
        $("#e-send").textContent = "送信できませんでした。入力した内容は残っています。もう一度押すか、お電話でお申し込みください。";
        return;
      } finally { b.disabled = false; }
    }
    $("[data-sample-note]").hidden = !!CONFIG.formEndpoint;
    $("[data-memo-when]").textContent = rows.find(([k]) => k === "希望の日時")[1];
    $("[data-memo]").replaceChildren(...memo().map((t) => el("li", {}, t)));
    $("[data-memo-go]").textContent = plan.querySelector(".plan__line") ? [...plan.querySelectorAll("li")].map((li) => `${$("time", li).textContent} ${$("span", li).textContent}`).join("、") : "";
    go("done");
  });
  $("[data-print]").addEventListener("click", () => print());
  $("[data-copy]").addEventListener("click", async (e) => {
    const b = e.currentTarget, text = `とおみ坂眼科 受診の控え\n希望の日時: ${$("[data-memo-when]").textContent}\n${$("[data-memo-go]").textContent}\n\n持ち物\n${memo().map((t) => "・" + t).join("\n")}\n\n電話 ${$("[data-tel]").textContent.trim()}`;
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch {
      const t = el("textarea", { class: "sr" }); t.value = text; document.body.append(t); t.select();
      ok = document.execCommand("copy"); t.remove(); b.focus();
    }
    $("[data-copied]").textContent = ok ? "控えをコピーしました。" : "コピーできませんでした。印刷をお使いください。";
  });
  redraw();
}

setupHeader();
renderToday();
renderHours();
setInterval(renderToday, 60000);
setupSight();
setupRoute();
setupMenu();
setupBooking();
