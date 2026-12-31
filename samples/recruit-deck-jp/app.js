"use strict";

/* 1枚につき、見出しと候補者の疑問。部品の一覧は parts.js */
const SLIDES = [
  ["明日の始発を、走らせる。", "何をしている会社ですか"],
  ["運転士が足りない朝、最初に消えるのは便です。同じ6人でも、組み直せば23便すべてが走ります", "この会社は、なぜ必要なのですか"],
  ["ダイヤの検討から当日の欠勤まで、乗務の計画を1本につなぎます", "製品は何で、どこから売上が入りますか"],
  ["売上は4年で0.7億円から8.1億円へ。2026年の10月から12月に、初めて四半期で黒字になりました", "この会社は続きますか"],
  ["いま72人が乗っています。2027年に、あと16席を埋めます", "どんな人が、どんな働き方をしていますか"],
  ["迷ったときは、この3つで決めます。選ばなかったほうと、失ったものも残しています", "行動指針は、本当に使われていますか"],
  ["会議は週に6時間、コアタイムの中だけ。残りの34時間は、自分で組む時間です", "入社したら、毎日はどう変わりますか"],
  ["等級ごとの年収と人数を公開しています。評価は半年に1回、2か月後の給与に反映します", "年収はいくらで、どうすれば上がりますか"],
  ["導入を待つ9社。いまの人数では、5.4か月かかります", "うまくいっていないことは何ですか"],
  ["前職の違う3人に聞きました。入社の決め手と、入ってから驚いたこと", "入った人は、何に驚きましたか"],
  ["2027年は、6つの職種で16人を募集します。仕事と勤務地が変わる範囲も、先にお伝えします", "自分に合う仕事と条件はありますか"],
  ["応募からオファーまで、平均24日。その前の30分は、選考ではありません", "次に何をすればよいですか"]
];

const $ = id => document.getElementById(id);
const stage = $("stage"), img = $("slide"), rail = $("rail"), full = $("full"), route = rail.parentElement;
const pad = n => String(n).padStart(2, "0");
const src = (n, theme) => `assets/slides/${theme}-${pad(n)}.webp`;
const thumb = (n, theme) => `assets/thumbs/${theme}-${pad(n)}.webp`;

/* アドレスに頁と配色を残すので、見ている頁をそのまま共有できる */
function read() {
  const p = new URLSearchParams(location.hash.slice(1));
  const n = Math.min(SLIDES.length, Math.max(1, parseInt(p.get("slide"), 10) || 1));
  return { n, theme: p.get("theme") === "green" ? "green" : "orange" };
}
let state = read();
let zoomed = false;

SLIDES.forEach(([title], i) => {
  const li = document.createElement("li"), b = document.createElement("button"), t = new Image(320, 180);
  b.type = "button";
  b.setAttribute("aria-label", `${i + 1}枚目 ${title}`);
  t.alt = ""; t.decoding = "async";
  b.append(t); li.append(b); rail.append(li);
  b.addEventListener("click", () => go(i + 1));
});

function setZoom(on, fx = .5, fy = .5) {
  zoomed = on;
  stage.classList.toggle("zoomed", on);
  $("zoom").textContent = on ? "縮小" : "拡大";
  $("zoom").setAttribute("aria-pressed", String(on));
  if (on) {
    stage.scrollLeft = fx * stage.scrollWidth - stage.clientWidth / 2;
    stage.scrollTop = fy * stage.scrollHeight - stage.clientHeight / 2;
  } else stage.scrollTo(0, 0);
}

/* 部品を押すと、スライド上の場所と、グラフなら中のデータを見せる */
let shownFor = 0;
function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }
function listParts(n) {
  $("mark").hidden = true;
  $("parts").replaceChildren(...PARTS[n - 1].map((p, i) => {
    const b = el("button", { type: "button" }, p.name), body = el("div", { className: "detail", id: `part-${i}`, hidden: true }, el("p", {}, p.how));
    b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", body.id);
    if (p.data) {
      const row = (cells, tag) => el("tr", {}, ...cells.map((c, k) => el(k ? tag : "th", {}, c)));
      body.append(el("table", {}, el("thead", {}, row(p.data.head, "th")), el("tbody", {}, ...p.data.rows.map(r => row(r, "td")))));
    }
    b.addEventListener("click", () => openPart(b, body, p));
    return el("li", {}, b, body);
  }));
}
function openPart(b, body, p) {
  const on = b.getAttribute("aria-expanded") !== "true";
  for (const x of $("parts").querySelectorAll("button")) x.setAttribute("aria-expanded", "false");
  for (const x of $("parts").querySelectorAll(".detail")) x.hidden = true;
  b.setAttribute("aria-expanded", String(on)); body.hidden = !on;
  if (on && zoomed) setZoom(false);
  const m = $("mark"), [l, t, w, h] = p.box;
  m.hidden = !on;
  Object.assign(m.style, { left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` });
}

function render() {
  const { n, theme } = state, [title, question] = SLIDES[n - 1];
  document.documentElement.dataset.theme = theme;
  document.querySelector(`[name=theme][value=${theme}]`).checked = true;
  $("fail").hidden = true;
  img.src = src(n, theme);
  img.alt = `${n}枚目 ${title}`;
  $("slide-title").textContent = title;
  $("question").textContent = question;
  if (shownFor !== n) { shownFor = n; listParts(n); }
  $("count").textContent = `${n} / ${SLIDES.length}`;
  $("prev").disabled = n === 1;
  $("next").disabled = n === SLIDES.length;
  [...rail.children].forEach((li, i) => {
    const b = li.firstChild, t = b.firstChild, want = thumb(i + 1, theme);
    if (t.getAttribute("src") !== want) t.src = want;
    if (i + 1 === n) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
  });
  const li = rail.children[n - 1];
  route.scrollTo({ left: li.offsetLeft - route.clientWidth / 2 + li.offsetWidth / 2 });
  for (const m of [n + 1, n - 1]) if (m >= 1 && m <= SLIDES.length) new Image().src = src(m, theme);
}

function save() { history.replaceState(null, "", `#slide=${state.n}&theme=${state.theme}`); }
function go(n) {
  if (n < 1 || n > SLIDES.length || n === state.n) return;
  if (zoomed) setZoom(false);
  state.n = n; save(); render();
}

img.addEventListener("error", () => { $("fail").hidden = false; });
$("retry").addEventListener("click", e => { e.stopPropagation(); $("fail").hidden = true; img.src = `${src(state.n, state.theme)}?r=${Date.now()}`; });
$("prev").addEventListener("click", () => go(state.n - 1));
$("next").addEventListener("click", () => go(state.n + 1));
$("zoom").addEventListener("click", () => setZoom(!zoomed, 0, 0));
document.querySelectorAll("[name=theme]").forEach(r => r.addEventListener("change", () => { state.theme = r.value; save(); render(); }));
addEventListener("hashchange", () => { state = read(); if (zoomed) setZoom(false); render(); });

function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen(); else full.requestFullscreen();
}
if (document.fullscreenEnabled) {
  $("fs").addEventListener("click", toggleFull);
  document.addEventListener("fullscreenchange", () => { $("fs").textContent = document.fullscreenElement ? "全画面を終了" : "全画面"; if (zoomed) setZoom(false); });
} else $("fs").hidden = true;

addEventListener("keydown", e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches("input")) return;
  const pan = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[e.key];
  if (zoomed && pan && document.activeElement === stage) { stage.scrollBy(...pan); e.preventDefault(); return; }
  const act = {
    ArrowRight: () => go(state.n + 1), PageDown: () => go(state.n + 1), ArrowLeft: () => go(state.n - 1), PageUp: () => go(state.n - 1),
    Home: () => go(1), End: () => go(SLIDES.length), z: () => setZoom(!zoomed, 0, 0), f: () => document.fullscreenEnabled && toggleFull(),
    Escape: () => zoomed && setZoom(false)
  }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (act) { act(); e.preventDefault(); }
});

/* 押した場所を拡大、拡大中は引いて動かす、指で払うと頁送り */
let down = null;
stage.addEventListener("pointerdown", e => {
  if (e.target.closest(".fail")) return;
  down = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop, mouse: e.pointerType === "mouse" };
});
stage.addEventListener("pointermove", e => {
  if (!down || !zoomed || !down.mouse) return;
  stage.classList.add("drag");
  stage.scrollLeft = down.l - (e.clientX - down.x);
  stage.scrollTop = down.t - (e.clientY - down.y);
});
stage.addEventListener("pointerup", e => {
  if (!down) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y, still = Math.hypot(dx, dy) < 6;
  if (still) {
    const r = stage.getBoundingClientRect();
    setZoom(!zoomed, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  } else if (!zoomed && !down.mouse && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) go(state.n + (dx < 0 ? 1 : -1));
  down = null; stage.classList.remove("drag");
});
for (const t of ["pointercancel", "pointerleave"]) stage.addEventListener(t, () => { down = null; stage.classList.remove("drag"); });
img.draggable = false;

render();
