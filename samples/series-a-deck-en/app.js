"use strict";

/* One entry per slide: title, what the investor asks, what can be edited. */
const SLIDES = [
  ["More invoices accepted the first time", "What do you do, and how much are you raising?", "Text, logo shapes, photo placeholder"],
  ["One invoice in seven is rejected, and the payment clock waits 11 days", "What does the problem cost, and where does the time go?", "Timeline drawn to scale from shapes, native table"],
  ["Three countries began mandating e-invoices in 2026, and Germany followed in January 2027", "Why does this company exist now and not five years ago?", "Timeline bars and labels, each a separate shape"],
  ["Every invoice is tested against national rules before it leaves the company", "How does the product work, and what gets better with scale?", "System diagram from shapes and arrows"],
  ["ARR reached $3.2M in 2026, 2.9 times the year before, on a burn multiple of 1.24", "How fast are you growing, and where did the growth come from?", "Two native charts with data sheets"],
  ["Every 2025 cohort pays more than when it signed, and only one ever dipped", "Do customers stay and spend more?", "Native table with shaded cells"],
  ["Customers earn back the annual fee in about four months", "What does the customer get for the money?", "Native bar chart and two native tables"],
  ["One in three prospects signs after running its own invoices through our test", "Can you repeat the sale, and what does each customer cost?", "Native funnel chart and segment table"],
  ["We caught the most errors in our benchmark, but a network covers six times as many countries", "Who else could the customer choose, and when should they?", "Native scatter chart with labels that move with the points"],
  ["The round funds 24 months, even if new ARR lands 35% under plan", "What happens to the money if sales fall short?", "Native table, native line chart, milestone bar"],
  ["$12.0M funds 37 hires and a $3.75M reserve", "What will you spend it on, and what stops you overspending?", "Allocation bar and headcount bars drawn to scale"],
  ["The team has built tax gateways and scaled an ERP product to $19M ARR", "Why this team, and what happens next?", "Native table, photo placeholder, contact text"]
];

const $ = id => document.getElementById(id);
const stage = $("stage"), img = $("slide"), rail = $("rail"), full = $("full");
const pad = n => String(n).padStart(2, "0");
const src = (n, theme) => `assets/slides/${theme}-${pad(n)}.webp`;
const thumb = (n, theme) => `assets/thumbs/${theme}-${pad(n)}.webp`;

/* The address keeps the slide and theme, so any view can be shared. */
function read() {
  const p = new URLSearchParams(location.hash.slice(1));
  const n = Math.min(SLIDES.length, Math.max(1, parseInt(p.get("slide"), 10) || 1));
  return { n, theme: p.get("theme") === "navy" ? "navy" : "aubergine" };
}
let state = read();
let zoomed = false;

SLIDES.forEach(([title], i) => {
  const li = document.createElement("li"), b = document.createElement("button"), t = new Image(320, 180);
  b.type = "button";
  b.setAttribute("aria-label", `Slide ${i + 1}: ${title}`);
  t.alt = ""; t.decoding = "async";
  b.append(t); li.append(b); rail.append(li);
  b.addEventListener("click", () => go(i + 1));
});

function setZoom(on, fx = .5, fy = .5) {
  zoomed = on;
  stage.classList.toggle("zoomed", on);
  $("zoom").textContent = on ? "Zoom out" : "Zoom in";
  $("zoom").setAttribute("aria-pressed", String(on));
  if (on) {
    stage.scrollLeft = fx * stage.scrollWidth - stage.clientWidth / 2;
    stage.scrollTop = fy * stage.scrollHeight - stage.clientHeight / 2;
  } else stage.scrollTo(0, 0);
}

function render() {
  const { n, theme } = state, [title, question, parts] = SLIDES[n - 1];
  document.documentElement.dataset.theme = theme;
  document.querySelector(`[name=theme][value=${theme}]`).checked = true;
  $("fail").hidden = true;
  img.src = src(n, theme);
  img.alt = `Slide ${n}: ${title}`;
  $("slide-title").textContent = title;
  $("question").textContent = question;
  $("parts").textContent = parts;
  $("count").textContent = `${n} of ${SLIDES.length}`;
  $("prev").disabled = n === 1;
  $("next").disabled = n === SLIDES.length;
  [...rail.children].forEach((li, i) => {
    const b = li.firstChild, t = b.firstChild, want = thumb(i + 1, theme);
    if (t.getAttribute("src") !== want) t.src = want;
    if (i + 1 === n) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
  });
  const li = rail.children[n - 1];
  rail.scrollTo({ top: li.offsetTop - rail.clientHeight / 2 + li.offsetHeight / 2, left: li.offsetLeft - rail.clientWidth / 2 + li.offsetWidth / 2 });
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
addEventListener("hashchange", () => { state = read(); render(); });

function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen(); else full.requestFullscreen();
}
if (document.fullscreenEnabled) {
  $("fs").addEventListener("click", toggleFull);
  document.addEventListener("fullscreenchange", () => { $("fs").textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; if (zoomed) setZoom(false); });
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

/* Pointer: click to zoom in at that point, drag to pan when zoomed, swipe to change slide on touch. */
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
