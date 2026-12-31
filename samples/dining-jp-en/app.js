/* 動き。お店の情報は menu.js にあります。ふだんは、このファイルを開かなくて大丈夫です。
   Behaviour only. Shop data lives in menu.js. */
(() => {
"use strict";
const M = window.MENU, root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const query = new URLSearchParams(location.search);
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- 言葉 / Interface text ---------- */
const TEXT = {
  ja: {
    yen: n => n.toLocaleString("ja-JP") + "円", free: "0円",
    date: d => `${d.m}月${d.d}日（${"日月火水木金土"[d.w]}）`, month: (y, m) => `${y}年${m}月`, week: [..."日月火水木金土"],
    has: "使っているもの", none: "選べる7つは使っていません", swapHead: "替えて出します", outHead: "お出しできません",
    list: a => a.join("、"), perGuest: "1名", minutes: n => `約${n >= 60 ? Math.floor(n / 60) + "時間" : ""}${n % 60 ? n % 60 + "分" : ""}`,
    reserveThis: "このコースで予約", onDay: "料理は当日の注文", guests: n => `${n}名`, whole: n => `貸切（${n}名）`,
    tallyAll: n => `${n}皿とも、このままお出しします。`, tally: (a, b, c) => [a && `${a}皿はそのまま`, b && `${b}皿は替えて`, c && `${c}皿はお出しできません`].filter(Boolean).join("、") + (c ? "。" : (a || b) ? "お出しします。" : "。"),
    closedShort: "休", onlyL: "昼のみ", onlyD: "夜のみ", today: "今日", prev: "前の月", next: "次の月",
    pickDate: "先に日にちを選んでください。", noon: "昼", night: "夜",
    glasses: n => `${n}杯。`, pairNote: "お一人ずつ選べます。頼まない方の分は0のままで。", less: "減らす", more: "増やす",
    est: "お見積もり", noDate: "日にちと時間は、まだ選んでいません", service: p => `サービス料 ${p}%`, noService: "サービス料", total: "合計", tax: "うち消費税", each: "お一人あたり", eachAvg: "お一人あたりの平均",
    minGap: "貸切の最低額との差額", drinksExtra: "ペアリング以外の飲み物は、当日の注文分を足します。", seatExtra: p => `料理と飲み物は当日の注文分です。${p ? `夜はサービス料${p}%が付きます。` : ""}`, seatTotal: "予約の時点では0円",
    freeUntil: t => `${t}まで、無料で取り消せます。`, noFree: "この日は、無料で取り消せる期限を過ぎています。", feeAfter: (p) => `その後はコース料金の${p}をいただきます。`,
    cancelRule: (free, rest) => `${free}までは無料。${rest}。電話かメールでお知らせください。`, daysBefore: (n, t) => `${n}日前の${t}`, pctFrom: (n, p) => n ? `${n}日前からコース料金の${p}%` : `当日は${p}%`,
    submit: "予約の内容を確認する", submitLink: n => `${n}で予約する`,
    err: { date: "日にちを選んでください。", time: "始まる時間を選んでください。", name: "お名前を入れてください。", tel: "電話番号を、数字で10桁から15桁で入れてください。", mail: "メールアドレスの形をご確認ください。例: name@example.com" },
    review: "この内容でよろしいですか", reviewP: "まだ予約は送っていません。", send: "この内容で予約を申し込む", sending: "送っています", back: "入力に戻る",
    sendErr: tel => `送れませんでした。もう一度押すか、${tel} へお電話ください。`,
    done: "予約のお申し込みを受け付けました", doneP: "店からの返信で、予約が決まります。二日たっても届かないときは、お電話ください。", doneDemo: "予約の控えができました", doneDemoP: "これは制作見本です。予約は店に送られていません。",
    copy: "控えをコピー", copied: "コピーしました", copyFail: "コピーできませんでした。控えの文字を選んでコピーしてください。", print: "印刷する", again: "別の予約を作る",
    slip: "ご予約の内容", k: { course: "コース", when: "日時", guests: "人数", pair: "飲み物", avoid: "食べられないもの", who: "どなたが", name: "お名前", tel: "電話番号", mail: "メール", note: "店へ", swap: "替える皿", total: "合計（税込）" }, nothing: "なし", sep: "　",
    payTotal: "合計（税込、サービス料込み）", see: "明細を見る",
    status: { open: s => `ただいま、${s}の営業中です`, before: s => `今日は${s}から開きます`, closed: "今日は休みです", over: "今日の営業は終わりました", between: s => `いまは休憩中、次は${s}です` },
    nextStart: t => `次の回は${t}に始まります。`, noMore: "今日の回はすべて始まりました。", nextOpen: (d, s, t) => `次は${d}、${s}の${t}からです。`, startAt: t => `${t}に一斉に始まります。`,
    hol: "祝", closed: "休み", foot: (a, b) => `昼 ${a}、夜 ${b}。月曜休み`, plateBtn: (n, name) => `${n}枚目、${name}`,
  },
  en: {
    yen: n => "¥" + n.toLocaleString("en-US"), free: "¥0",
    date: d => `${"Sun Mon Tue Wed Thu Fri Sat".split(" ")[d.w]}, ${d.d} ${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[d.m - 1]}`,
    month: (y, m) => `${"January February March April May June July August September October November December".split(" ")[m - 1]} ${y}`, week: "Sun Mon Tue Wed Thu Fri Sat".split(" "),
    has: "Contains", none: "None of the seven listed", swapHead: "We will swap", outHead: "We can’t serve this",
    list: a => a.join(", "), perGuest: "per guest", minutes: n => `About ${n >= 60 ? Math.floor(n / 60) + " h" : ""}${n >= 60 && n % 60 ? " " : ""}${n % 60 ? n % 60 + " min" : ""}`,
    reserveThis: "Book this course", onDay: "Order on the day", guests: n => `${n} guest${n > 1 ? "s" : ""}`, whole: n => `Whole counter (${n} guest${n > 1 ? "s" : ""})`,
    tallyAll: n => `All ${n} dishes can be served as they are.`, tally: (a, b, c) => { const s = [a && `${a} as ${a > 1 ? "they are" : "it is"}`, b && `${b} with a swap`, c && `${c} we can’t serve`].filter(Boolean).join(", "); return s + "."; },
    closedShort: "Closed", onlyL: "Lunch", onlyD: "Dinner", today: "today", prev: "Previous month", next: "Next month",
    pickDate: "Choose a date first.", noon: "Lunch", night: "Dinner",
    glasses: n => `${n} glasses. `, pairNote: "Choose per guest. Leave at 0 for anyone who doesn’t want one.", less: "Fewer", more: "More",
    est: "Your estimate", noDate: "Date and time not chosen yet", service: p => `Service charge ${p}%`, noService: "Service charge", total: "Total", tax: "Includes consumption tax", each: "Per guest", eachAvg: "Average per guest",
    minGap: "Top-up to the private minimum", drinksExtra: "Drinks outside the pairing are added on the day.", seatExtra: p => `Food and drinks are what you order on the day.${p ? ` A ${p}% service charge applies in the evening.` : ""}`, seatTotal: "Nothing to pay when booking",
    freeUntil: t => `Free to cancel until ${t}, Japan time.`, noFree: "The free cancellation period for this date has passed.", feeAfter: p => `After that we charge ${p} of the course price.`,
    cancelRule: (free, rest) => `Free until ${free}. ${rest}. Call or email us.`, daysBefore: (n, t) => `${t}, ${n} days before`, pctFrom: (n, p) => n ? `${p}% of the course price from ${n} days before` : `${p}% on the day`,
    submit: "Review my booking", submitLink: n => `Book on ${n}`,
    err: { date: "Choose a date.", time: "Choose a start time.", name: "Enter your name.", tel: "Enter a phone number with 10 to 15 digits.", mail: "Check the email address. Example: name@example.com" },
    review: "Is this right?", reviewP: "Nothing has been sent yet.", send: "Send this booking request", sending: "Sending", back: "Go back and edit",
    sendErr: tel => `It could not be sent. Try again, or call ${tel}.`,
    done: "We have your request", doneP: "Your seats are confirmed when we reply. If you hear nothing within two days, please call.", doneDemo: "Your reservation slip is ready", doneDemoP: "This is a sample site. No booking has been sent.",
    copy: "Copy the slip", copied: "Copied", copyFail: "Could not copy. Please select the text on the slip instead.", print: "Print", again: "Make another booking",
    slip: "Your booking", k: { course: "Course", when: "When", guests: "Guests", pair: "Drinks", avoid: "Can’t eat", who: "Who", name: "Name", tel: "Phone", mail: "Email", note: "Note to us", swap: "Swaps", total: "Total, tax and service included" }, nothing: "Nothing", sep: ", ",
    payTotal: "Total, tax and service included", see: "See details",
    status: { open: s => `Open now for ${s.toLowerCase()}`, before: s => `Opening for ${s.toLowerCase()} today`, closed: "Closed today", over: "Closed for the day", between: s => `On a break until ${s.toLowerCase()}` },
    nextStart: t => `Next seating starts at ${t}.`, noMore: "Today’s seatings have all started.", nextOpen: (d, s, t) => `Next open ${d}, ${s.toLowerCase()} at ${t}.`, startAt: t => `Everyone starts together at ${t}.`,
    hol: "holiday", closed: "Closed", foot: (a, b) => `Lunch ${a}, dinner ${b}. Closed Mondays`, plateBtn: (n, name) => `Plate ${n}, ${name}`,
  },
};
let lang = root.lang === "en" ? "en" : "ja";
const T = () => TEXT[lang], t = o => (o ? o[lang] ?? o.ja : "");

/* ---------- 日付と祝日 / Dates and Japanese public holidays ----------
   日付は "2027-01-05" の文字で扱い、いつでも日本時間で数えます */
const pad = n => String(n).padStart(2, "0"), DAY = 864e5;
const ts = s => Date.parse(s + "T00:00:00Z"), iso = n => new Date(n).toISOString().slice(0, 10), add = (s, n) => iso(ts(s) + n * DAY);
const part = s => { const d = new Date(ts(s)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() }; };
const mins = s => { const [h, m] = s.split(":"); return h * 60 + +m; };
function now() {
  const q = /^(\d{4}-\d\d-\d\d)(?:T(\d\d:\d\d))?/.exec(query.get("now") || "");   // 表示の確認用: ?now=2027-01-14T18:10
  if (q) return { date: q[1], min: mins(q[2] || "12:00") };
  const s = new Date(Date.now() + 9 * 36e5).toISOString(); return { date: s.slice(0, 10), min: mins(s.slice(11, 16)) };
}
const holidayCache = {};
function holidays(y) {
  if (holidayCache[y]) return holidayCache[y];
  const h = {}, set = (m, d) => { h[`${y}-${pad(m)}-${pad(d)}`] = 1; };
  const monday = (m, n) => { const w = part(`${y}-${pad(m)}-01`).w; set(m, 1 + (8 - w) % 7 + (n - 1) * 7); };
  [[1, 1], [2, 11], [2, 23], [4, 29], [5, 3], [5, 4], [5, 5], [8, 11], [11, 3], [11, 23]].forEach(a => set(...a));
  monday(1, 2); monday(7, 3); monday(9, 3); monday(10, 2);
  set(3, Math.floor(20.8431 + .242194 * (y - 1980) - Math.floor((y - 1980) / 4)));   // 春分（1980〜2099年）
  set(9, Math.floor(23.2488 + .242194 * (y - 1980) - Math.floor((y - 1980) / 4)));   // 秋分
  Object.keys(h).filter(d => part(d).w === 0).forEach(d => { let n = add(d, 1); while (h[n]) n = add(n, 1); h[n] = 1; });   // 振替休日
  Object.keys(h).forEach(d => { if (h[add(d, 2)] && !h[add(d, 1)] && part(add(d, 1)).w) h[add(d, 1)] = 1; });              // 国民の休日
  return (holidayCache[y] = h);
}
const isHoliday = d => !!holidays(+d.slice(0, 4))[d];
function day(d) {   // その日に開く営業と、休みの理由
  if (M.openDates[d]) return { open: M.openDates[d] };
  if (M.closedDates[d]) return { open: [], why: M.closedDates[d] };
  const md = d.slice(5), y = M.yearlyClosed.find(r => r.from <= r.to ? md >= r.from && md <= r.to : md >= r.from || md <= r.to);
  if (y) return { open: [], why: y.name };
  const base = M.week[part(d).w];
  if (M.holidayOnClosedDay !== "open") return { open: base };
  if (!base.length) return { open: isHoliday(d) ? Object.keys(M.services) : [] };
  if (!isHoliday(d)) for (let p = add(d, -1); isHoliday(p); p = add(p, -1)) if (!M.week[part(p).w].length) return { open: [] };   // 祝日に開けた分の休み
  return { open: base };
}

/* ---------- 状態 / State ---------- */
const avoidIds = M.avoid.map(a => a.id);
const S = {
  avoid: new Set((query.get("avoid") ?? "").split(",").filter(a => avoidIds.includes(a))),
  tab: M.tabs.some(x => x.id === query.get("tab")) ? query.get("tab") : M.tabs[0].id,
  course: M.courses.some(c => c.id === query.get("course")) ? query.get("course") : M.courses[0].id,
  party: 2, whole: false, date: "", time: "", pair: Object.fromEntries(M.booking.pairings.map(p => [p.id, 0])), month: "", errors: {}, view: "form", sent: null,
};
const course = () => M.courses.find(c => c.id === S.course);
const avoidName = id => t(M.avoid.find(a => a.id === id).name);
function syncUrl() {
  const q = new URLSearchParams(location.search);
  q.set("lang", lang); S.tab === M.tabs[0].id ? q.delete("tab") : q.set("tab", S.tab); S.avoid.size ? q.set("avoid", [...S.avoid].join(",")) : q.delete("avoid");
  const hash = /^#(ja|en)$/.test(location.hash) ? "" : location.hash;
  try { history.replaceState(null, "", "?" + q.toString().replace(/%2C/g, ",") + hash); } catch (e) {}
}

/* ---------- 皿の判定 / What happens to a dish ---------- */
function judge(id, always = []) {
  const d = M.dishes[id], done = always.map(a => d.swap && d.swap[a] && d.swap[a].ja);   // コースの側で、もう替えてあるもの
  const hit = d.has.filter(a => S.avoid.has(a) && !always.includes(a) && !(d.swap && d.swap[a] && done.includes(d.swap[a].ja)));
  if (!hit.length) return { state: "ok", hit, swaps: [] };
  const out = hit.filter(a => !(d.swap && d.swap[a]));
  if (out.length) return { state: "out", hit: out, swaps: [] };
  const seen = new Set(); return { state: "swap", hit, swaps: hit.map(a => d.swap[a]).filter(s => !seen.has(s.ja) && seen.add(s.ja)) };
}
const swapText = j => { const s = T().list(j.swaps.map(t)); return lang === "en" ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
const tagName = id => { const a = M.avoid.find(x => x.id === id); return t(a.tag || a.name); };
function tally(ids, always) {
  if (!ids.length) return "";
  const n = { ok: 0, swap: 0, out: 0 }; ids.forEach(i => n[judge(i, always).state]++);
  return n.ok === ids.length ? T().tallyAll(ids.length) : T().tally(n.ok, n.swap, n.out);
}
const nameIn = (c, i) => t(c.names ? c.names[i] : M.dishes[c.dishes[i]].name);
const img = (d, size) => `<img src="./assets/img/${d.img}.webp" alt="" width="${size}" height="${size}" loading="lazy">`;

/* ---------- 食べられないもの / Filter chips ---------- */
function renderChips() {
  $$(".avoid .chips").forEach(box => {
    if (!box.children.length) box.innerHTML = M.avoid.map(a => `<button type="button" class="chip" data-id="${a.id}"></button>`).join("");
    $$(".chip", box).forEach(b => { b.textContent = avoidName(b.dataset.id); b.setAttribute("aria-pressed", S.avoid.has(b.dataset.id)); });
  });
}
document.addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  S.avoid.has(b.dataset.id) ? S.avoid.delete(b.dataset.id) : S.avoid.add(b.dataset.id);
  syncUrl(); renderAvoid();
});
function renderAvoid() { renderChips(); renderCounter(); renderPanel(); renderBookAvoid(); renderSlip(); }

/* ---------- 表紙 / Counter ---------- */
function renderCounter() {
  const P = M.counter.plates, names = $("#boardNames"), photo = $("#boardPhoto");
  if (!photo.children.length) {
    photo.innerHTML = P.map(p => `<span class="plate" style="left:${p.x}%;top:${p.y}%;width:${p.r * 2}%"></span>`).join("");
  }
  names.innerHTML = P.map((p, i) => {
    const j = judge(p.dish);
    return `<li data-state="${j.state}" style="--x:${(p.x - (2.2 + 95.6 / 8 * (i + .5))).toFixed(2)}"><span class="num n">${i + 1}</span><b>${esc(t(M.dishes[p.dish].name))}</b>${j.state === "swap" ? `<span class="swap">${esc(swapText(j))}</span>` : j.state === "out" ? `<span class="swap">${T().outHead}</span>` : ""}</li>`;
  }).join("");
  $$(".plate", photo).forEach((el, i) => { el.dataset.state = judge(P[i].dish).state; });
  $("#heroTally").textContent = tally(P.map(p => p.dish));
}

/* ---------- お品書き / Menu ---------- */
function dishRow([id, price]) {
  const d = M.dishes[id], j = judge(id);
  const tags = d.has.length ? `${T().has}: ` + T().list(d.has.map(a => S.avoid.has(a) ? `<em>${esc(tagName(a))}</em>` : esc(tagName(a)))) : T().none;
  const verdict = j.state === "swap" ? `<p class="verdict">${T().swapHead}: ${esc(swapText(j))}</p>` : j.state === "out" ? `<p class="verdict">${T().outHead}: ${esc(T().list(j.hit.map(tagName)))}</p>` : "";
  return `<li class="dish${d.img ? "" : " no-img"}" data-state="${j.state}">${d.img ? img(d, 104) : ""}<div><div class="dish-top"><h3>${esc(t(d.name))}</h3><span class="num price">${T().yen(price)}</span></div><p class="note">${esc(t(d.note))}</p><p class="has">${tags}</p>${verdict}</div></li>`;
}
function courseBlock(c) {
  const seq = c.dishes.map((id, i) => { const j = judge(id, c.always); return `<li data-state="${j.state}">${c.names ? `<b class="num">${i + 1}</b>` : img(M.dishes[id], 104)}<span class="nm">${esc(nameIn(c, i))}</span>${j.state === "swap" ? `<span class="swap">${esc(swapText(j))}</span>` : j.state === "out" ? `<span class="swap">${T().outHead}</span>` : ""}</li>`; }).join("");
  const s = M.services[c.service];
  return `<article class="course"><div class="course-head"><div><h3>${esc(t(c.name))}</h3><p>${esc(t(c.note))}</p></div><p class="num price">${T().yen(c.price)}<small>${T().perGuest}${lang === "en" ? ", " : "、"}${T().minutes(c.minutes).replace(/^A/, lang === "en" ? "a" : "A")}${s && s.charge ? `<br><i data-sep="${lang === "en" ? ", " : "、"}">${T().service(s.charge)}</i>` : ""}</small></p><button type="button" class="btn" data-book="${c.id}">${T().reserveThis}</button></div><ol class="seq${c.names ? " seq-text" : ""}">${seq}</ol></article>`;
}
function renderTabs() {
  const box = $("#tabs");
  if (!box.children.length) box.innerHTML = M.tabs.map(x => `<button type="button" role="tab" id="tab-${x.id}" aria-controls="panel" data-tab="${x.id}"></button>`).join("");
  $$("button", box).forEach(b => { const on = b.dataset.tab === S.tab; b.textContent = t(M.tabs.find(x => x.id === b.dataset.tab).name); b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
  $("#panel").setAttribute("aria-labelledby", "tab-" + S.tab);
}
function renderPanel() {
  const tab = M.tabs.find(x => x.id === S.tab), P = $("#panel"); let ids;
  if (!tab.items) {
    const cs = M.courses.filter(c => c.dishes.length); P.innerHTML = cs.map(courseBlock).join(""); ids = null;
  } else {
    const rows = `<ul class="dishes">${tab.items.map(dishRow).join("")}</ul>`; ids = tab.items.map(i => i[0]);
    P.innerHTML = (tab.note ? `<p class="panel-note">${esc(t(tab.note))}</p>` : "") + (tab.img ? `<div class="drinks">${rows}<img src="${toneSrc(tab.img)}" data-tone="${tab.img}" alt="" width="1100" height="876" loading="lazy"></div>` : rows);
  }
  $("#menuTally").textContent = ids && S.avoid.size ? tally(ids) : "";
}
$("#tabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) pickTab(b.dataset.tab); });
$("#tabs").addEventListener("keydown", e => {
  const i = M.tabs.findIndex(x => x.id === S.tab), n = M.tabs.length, to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
  if (to === undefined) return; e.preventDefault(); pickTab(M.tabs[to].id); $("#tab-" + M.tabs[to].id).focus();
});
function pickTab(id) {
  S.tab = id; syncUrl(); renderTabs(); renderPanel();
  const top = $(".menu-main").getBoundingClientRect().top, h = $("#header").offsetHeight;
  if (top < h - 4) scrollTo({ top: scrollY + top - h, behavior: "instant" });
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-book]"); if (!b) return;
  if (S.view !== "form") showForm(false);
  setCourse(b.dataset.book); $("#book").scrollIntoView(); setTimeout(() => $(`#fCourse input[value="${b.dataset.book}"]`).focus({ preventScroll: true }), 50);
});

/* ---------- 予約: 入力 / Booking form ---------- */
function setCourse(id) {
  S.course = id; const c = course();
  if (S.date && !servicesFor(S.date).length) S.date = S.time = "";
  if (S.time && !startsFor(S.date).some(s => s.time === S.time)) S.time = "";
  if (!c.price) Object.keys(S.pair).forEach(k => { S.pair[k] = 0; });
  renderForm();
}
const servicesFor = d => { const c = course(); return day(d).open.filter(s => c.service === "any" || c.service === s); };
const startsFor = d => d ? servicesFor(d).flatMap(s => ((course().starts || {})[s] || M.services[s].starts).map(time => ({ time, service: s }))) : [];
function serviceNow() { const c = course(); if (c.service !== "any") return c.service; const s = startsFor(S.date).find(x => x.time === S.time); return s ? s.service : ""; }
const range = () => { const d = now().date; return { from: add(d, M.booking.firstDay), to: add(d, M.booking.lastDay) }; };

function renderForm() { renderCourses(); renderSeats(); renderCal(); renderTimes(); renderPairs(); renderBookAvoid(); renderErrors(); renderSubmit(); renderSlip(); }
function renderCourses() {
  $("#fCourse").innerHTML = M.courses.map(c => {
    const s = M.services[c.service];
    return `<label class="row"><input type="radio" name="course" value="${c.id}"${c.id === S.course ? " checked" : ""}><span><strong>${esc(t(c.name))}</strong><small>${s ? t(s.name) + (lang === "en" ? ", " : "、") : ""}${c.dishes.length ? T().minutes(c.minutes).replace(/^A/, lang === "en" && s ? "a" : "A") : esc(t(c.note))}</small></span><span class="num">${c.price ? T().yen(c.price) : ""}</span></label>`;
  }).join("");
}
$("#fCourse").addEventListener("change", e => { const id = e.target.value; setCourse(id); $(`#fCourse input[value="${id}"]`).focus({ preventScroll: true }); });
function renderSeats() {
  const box = $("#fSeats"), n = M.shop.seats; box.style.setProperty("--seats", n);
  if (!box.children.length) box.innerHTML = Array.from({ length: n }, (_, i) => `<label class="stool"><input type="radio" name="party" value="${i + 1}"><i>${i + 1}</i></label>`).join("");
  $$(".stool", box).forEach((l, i) => { l.classList.toggle("on", S.whole || i < S.party); const r = $("input", l); r.checked = i + 1 === S.party; r.setAttribute("aria-label", T().guests(i + 1)); });
  $("#fPrivate").checked = S.whole;
}
function setParty(n) {
  S.party = n; let left = n; Object.keys(S.pair).forEach(k => { S.pair[k] = Math.min(S.pair[k], left); left -= S.pair[k]; });
}
$("#fSeats").addEventListener("change", e => { setParty(+e.target.value); if (S.party === M.shop.seats) S.whole = true; else S.whole = $("#fPrivate").checked && S.whole && S.party > 4; renderSeats(); renderPairs(); renderSlip(); });
$("#fPrivate").addEventListener("change", e => { S.whole = e.target.checked; renderSeats(); renderSlip(); });

function renderCal(focus) {
  const { from, to } = range(), cur = part(from), last = part(to);
  if (!S.month) S.month = (S.date || from).slice(0, 7);
  const [y, m] = S.month.split("-").map(Number), first = `${S.month}-01`, lead = part(first).w, len = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const ym = (yy, mm) => `${yy}-${pad(mm)}`, prevOk = S.month > ym(cur.y, cur.m), nextOk = S.month < ym(last.y, last.m);
  let cells = "", tab = "";
  const list = Array.from({ length: len }, (_, i) => add(first, i)).map(d => {
    const inRange = d >= from && d <= to, all = day(d).open, ok = inRange && servicesFor(d).length > 0;
    const mark = !inRange ? "" : !all.length ? T().closedShort : !ok ? (all.includes("dinner") ? T().onlyD : T().onlyL) : "";
    return { d, ok, mark };
  });
  tab = (list.find(c => c.d === (focus || S.date)) || list.find(c => c.ok) || list[0]).d;
  for (let i = 0; i < lead; i++) cells += "<td></td>";
  list.forEach((c, i) => {
    if ((i + lead) % 7 === 0 && i + lead) cells += "</tr><tr>";
    const p = part(c.d);
    cells += `<td><button type="button" data-d="${c.d}" tabindex="${c.d === tab ? 0 : -1}" aria-disabled="${!c.ok}" aria-pressed="${c.d === S.date}" aria-label="${T().date(p)}${c.mark ? " " + c.mark : ""}">${p.d}${c.mark ? `<small>${c.mark}</small>` : ""}</button></td>`;
  });
  $("#cal").innerHTML = `<div class="cal-head"><button type="button" data-m="-1" aria-label="${T().prev}"${prevOk ? "" : " disabled"}>‹</button><span class="num" aria-live="polite">${T().month(y, m)}</span><button type="button" data-m="1" aria-label="${T().next}"${nextOk ? "" : " disabled"}>›</button></div><table><thead><tr>${T().week.map(w => `<th scope="col">${w}</th>`).join("")}</tr></thead><tbody><tr>${cells}</tr></tbody></table>`;
  if (focus) $(`#cal [data-d="${focus}"]`)?.focus();
}
const moveMonth = n => { const [y, m] = S.month.split("-").map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); S.month = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; };
$("#cal").addEventListener("click", e => {
  const mv = e.target.closest("[data-m]"), b = e.target.closest("[data-d]");
  if (mv) { moveMonth(+mv.dataset.m); renderCal(); const x = $(`#cal [data-m="${mv.dataset.m}"]`); (x.disabled ? $("#cal [data-m]:not(:disabled)") : x)?.focus(); return; }
  if (!b || b.getAttribute("aria-disabled") === "true") return;
  S.date = b.dataset.d; const st = startsFor(S.date); if (!st.some(s => s.time === S.time)) S.time = st.length === 1 ? st[0].time : "";
  delete S.errors.date; if (S.time) delete S.errors.time; renderCal(S.date); renderTimes(); renderPairs(); renderErrors(); renderSlip();
});
$("#cal").addEventListener("keydown", e => {
  const b = e.target.closest("[data-d]"), step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!b || !step) return;
  e.preventDefault(); const { from, to } = range(), d = add(b.dataset.d, step); if (d < from.slice(0, 8) + "01" || d > to) return;
  S.month = d.slice(0, 7); renderCal(d);
});
function renderTimes() {
  const st = startsFor(S.date);
  $("#fTime").innerHTML = st.length ? st.map(s => `<label class="opt"><input type="radio" name="time" value="${s.time}"${s.time === S.time ? " checked" : ""}><span><b class="num">${s.time}</b>${t(M.services[s.service].name)}</span></label>`).join("") : `<p class="hint">${T().pickDate}</p>`;
}
$("#fTime").addEventListener("change", e => { S.time = e.target.value; delete S.errors.time; renderPairs(); renderErrors(); renderSlip(); });
function renderPairs() {
  const c = course(); $("#fPairSet").hidden = !c.price; if (!c.price) return;
  const s = c.service, used = Object.values(S.pair).reduce((a, b) => a + b, 0);
  $("#fPair").innerHTML = M.booking.pairings.map(p => `<div class="pair"><div>${esc(t(p.name))}<small>${T().glasses(p.glasses[s])}${T().yen(p.price[s])}${lang === "en" ? " " : "、"}${T().perGuest}</small></div><div class="step" role="group" aria-label="${esc(t(p.name))}"><button type="button" data-p="${p.id}" data-n="-1" aria-label="${T().less}"${S.pair[p.id] ? "" : " disabled"}>−</button><output>${S.pair[p.id]}</output><button type="button" data-p="${p.id}" data-n="1" aria-label="${T().more}"${used < S.party ? "" : " disabled"}>+</button></div></div>`).join("") + `<p class="hint" style="margin-top:12px">${T().pairNote}</p>`;
}
$("#fPair").addEventListener("click", e => {
  const b = e.target.closest("[data-p]"); if (!b) return; S.pair[b.dataset.p] += +b.dataset.n; renderPairs(); renderSlip();
  const x = $(`#fPair [data-p="${b.dataset.p}"][data-n="${b.dataset.n}"]`); (x.disabled ? $(`#fPair [data-p="${b.dataset.p}"]:not(:disabled)`) : x)?.focus();
});
function renderBookAvoid() {
  const c = course(), text = S.avoid.size && c.dishes.length ? tally(c.dishes, c.always) : ""; $("#bookTally").textContent = text;
  $("#bookTally").hidden = !text; $("#whoField").hidden = !S.avoid.size;
}
const linkMode = () => M.booking.mode === "link";
function renderSubmit() { $("#submit").textContent = linkMode() ? T().submitLink(t(M.booking.link.name)) : T().submit; $("#contact").hidden = linkMode(); }
function renderErrors() { ["date", "time", "name", "tel", "mail"].forEach(k => { const on = S.errors[k]; $("#e-" + k).textContent = on ? T().err[k] : ""; const f = { name: "#fName", tel: "#fTel", mail: "#fMail" }[k]; if (f) on ? $(f).setAttribute("aria-invalid", "true") : $(f).removeAttribute("aria-invalid"); }); }
const digits = s => s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\D/g, "").length;
const check = {
  date: () => !!S.date, time: () => !!S.time, name: () => $("#fName").value.trim() !== "",
  tel: () => { const v = $("#fTel").value; return /^[\d０-９+＋()（）\s\-－ー‐]+$/.test(v) && digits(v) >= 10 && digits(v) <= 15; },
  mail: () => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test($("#fMail").value.trim()),
};
[["#fName", "name"], ["#fTel", "tel"], ["#fMail", "mail"]].forEach(([s, k]) => $(s).addEventListener("input", () => { if (S.errors[k] && check[k]()) { delete S.errors[k]; renderErrors(); } }));

/* ---------- 計算 / Bill ---------- */
function bill() {
  const c = course(), n = S.party, sv = serviceNow(), rate = sv ? M.services[sv].charge : 0, lines = [];
  if (c.price) lines.push({ name: t(c.name), sub: `${T().yen(c.price)} × ${n}`, sum: c.price * n });
  let kinds = 0; M.booking.pairings.forEach(p => { const k = S.pair[p.id]; if (k && c.price) { kinds++; lines.push({ name: t(p.name), sub: `${T().yen(p.price[c.service])} × ${k}`, sum: p.price[c.service] * k }); } });
  let sub = lines.reduce((a, l) => a + l.sum, 0);
  if (S.whole && c.price) { const gap = M.booking.privateMinimum[c.service] - sub; if (gap > 0) { lines.push({ name: T().minGap, sub: "", sum: gap }); sub += gap; } }
  const charge = Math.floor(sub * rate / 100), total = sub + charge, r = M.shop.taxRate;
  const pairUsed = Object.values(S.pair).reduce((a, b) => a + b, 0), even = kinds === 0 || (kinds === 1 && pairUsed === n);
  return { c, n, rate, lines, charge, total, tax: Math.floor(total * r / (100 + r)), each: Math.round(total / n), even: even && total % n === 0 };
}
function cancelLines() {
  const rules = [...M.booking.cancel].sort((a, b) => b.days - a.days), last = rules[0].days + 1;
  const pct = lang === "ja" ? rules.map(r => T().pctFrom(r.days, r.percent)).join("、") : rules.map(r => T().pctFrom(r.days, r.percent)).join(", ");
  return { last, pct, hour: M.booking.cancelHour };
}
function cancelText() {
  if (!S.date || !course().price) return "";
  const c = cancelLines(), until = add(S.date, -c.last), n = now(), late = until < n.date || (until === n.date && n.min > mins(c.hour));
  return late ? T().noFree : T().freeUntil(lang === "ja" ? `${T().date(part(until))}${c.hour}` : `${c.hour} on ${T().date(part(until))}`);
}
const guestText = () => S.whole ? T().whole(S.party) : T().guests(S.party);
const whenText = () => S.date ? `${T().date(part(S.date))}${S.time ? (lang === "ja" ? "" : ", ") + S.time : ""}` : "";
const seatsRow = () => `<div class="slip-seats" aria-hidden="true">${Array.from({ length: M.shop.seats }, (_, i) => `<i class="${S.whole || i < S.party ? "on" : ""}"></i>`).join("")}</div>`;
function billTable(b) {
  if (!b.c.price) return `<table class="bill"><tbody><tr class="total"><th scope="row">${T().seatTotal}</th><td class="num">${T().free}</td></tr></tbody></table><div class="slip-foot"><p>${T().seatExtra(b.rate || (S.time ? 0 : M.services.dinner.charge))}</p></div>`;
  const row = (n, s, v) => `<tr><th scope="row">${esc(n)}${s ? `<small>${esc(s)}</small>` : ""}</th><td class="num">${T().yen(v)}</td></tr>`;
  const cancel = cancelText();
  return `<table class="bill"><tbody>${b.lines.map(l => row(l.name, l.sub, l.sum)).join("")}${b.rate ? row(T().service(b.rate), "", b.charge) : row(T().noService, "", 0)}<tr class="total"><th scope="row">${T().total}<small>${T().tax} ${T().yen(b.tax)}</small></th><td class="num">${T().yen(b.total)}</td></tr>${b.n > 1 ? row(b.even ? T().each : T().eachAvg, "", b.each) : ""}</tbody></table><div class="slip-foot"><p>${T().drinksExtra}</p>${cancel ? `<p>${cancel}</p>` : ""}</div>`;
}
function renderSlip() {
  const b = bill(), when = whenText();
  $("#slip").innerHTML = `${seatsRow()}<h3>${T().est}</h3><p class="slip-what">${esc(t(b.c.name))}${T().sep}${guestText()}<br>${when || T().noDate}</p>${billTable(b)}`;
  $("#paybar").innerHTML = `<span>${b.c.price ? T().payTotal : T().seatTotal}<br><span class="num">${T().yen(b.total)}</span></span><u>${T().see}</u>`;
  payBar();
}
/* 狭い画面の合計: 入力しているあいだだけ出し、伝票が見えたら引っ込める */
function payBar() {
  const h = innerHeight, on = S.view === "form" && $("#form").getBoundingClientRect().top < h * .55 && $("#slip").getBoundingClientRect().top > h - 120;
  $("#paybar").classList.toggle("show", on); $("#paybar").inert = !on;
}
addEventListener("scroll", payBar, { passive: true }); addEventListener("resize", payBar);

/* ---------- 確認と控え / Review and slip ---------- */
function data() {
  const b = bill(), c = b.c, v = s => $(s).value.trim();
  const swaps = c.dishes.map((id, i) => ({ name: nameIn(c, i), j: judge(id, c.always) })).filter(x => x.j.state !== "ok");
  return { b, c, swaps, name: v("#fName"), tel: v("#fTel"), mail: v("#fMail"), note: v("#fNote"), who: S.avoid.size ? v("#fWho") : "" };
}
function rows(d) {
  const k = T().k, pairs = M.booking.pairings.filter(p => S.pair[p.id] && d.c.price).map(p => `${t(p.name)} ${lang === "ja" ? T().guests(S.pair[p.id]) : "× " + S.pair[p.id]}`);
  const r = [[k.course, t(d.c.name)], [k.when, whenText()], [k.guests, guestText()]];
  if (pairs.length) r.push([k.pair, T().list(pairs)]);
  r.push([k.avoid, S.avoid.size ? T().list([...S.avoid].map(avoidName)) : T().nothing]);
  if (d.who) r.push([k.who, d.who]);
  if (d.swaps.length) r.push([k.swap, d.swaps.map(x => `${x.name}${lang === "ja" ? "：" : ": "}${x.j.state === "out" ? T().outHead : swapText(x.j)}`).join("\n")]);
  if (!linkMode()) { r.push([k.name, d.name], [k.tel, d.tel], [k.mail, d.mail]); if (d.note) r.push([k.note, d.note]); }
  return r;
}
function plain(l) {   // コピーと送信に使う文面
  const keep = lang; lang = l; const d = data();
  const out = [`${t(M.shop.name)} ${T().slip}`, ...rows(d).map(([k, v]) => v.includes("\n") ? `${k}:\n- ${v.split("\n").join("\n- ")}` : `${k}: ${v}`)];
  if (d.c.price) out.push(...d.b.lines.map(x => `${x.name}${x.sub ? ` ${x.sub}` : ""}: ${T().yen(x.sum)}`), `${d.b.rate ? T().service(d.b.rate) : T().noService}: ${T().yen(d.b.charge)}`, `${T().k.total}: ${T().yen(d.b.total)}`, cancelText());
  else out.push(T().seatExtra(d.b.rate));
  out.push(M.shop[l === "en" ? "telIntl" : "tel"]); lang = keep; return out.filter(Boolean).join("\n");
}
const fullText = () => lang === "ja" ? plain("ja") : `${plain("en")}\n\n${plain("ja")}`;   // 英語の控えには、店に見せる日本語も付ける
$("#form").addEventListener("submit", e => {
  e.preventDefault(); S.errors = {};
  (linkMode() ? ["date", "time"] : ["date", "time", "name", "tel", "mail"]).forEach(k => { if (!check[k]()) S.errors[k] = 1; });
  renderErrors(); const bad = Object.keys(S.errors)[0];
  if (bad) { const el = { date: $('#cal button[tabindex="0"]'), time: $("#fTime input") || $('#cal button[tabindex="0"]'), name: $("#fName"), tel: $("#fTel"), mail: $("#fMail") }[bad]; el.focus({ preventScroll: true }); el.scrollIntoView({ block: "center" }); return; }
  if (linkMode()) { location.href = M.booking.link.url; return; }
  S.view = "review"; renderReview(); showReview();
});
function showReview() { $("#bookGrid").hidden = true; payBar(); const r = $("#review"); r.hidden = false; r.focus({ preventScroll: true }); $("#book").scrollIntoView({ behavior: "instant" }); }
function showForm(scroll = true) { S.view = "form"; $("#review").hidden = true; $("#bookGrid").hidden = false; renderForm(); if (scroll) $("#book").scrollIntoView({ behavior: "instant" }); }
function renderReview() {
  if (S.view === "form") return;
  const d = data(), done = S.view === "done", demo = M.booking.mode === "demo", X = T();
  const act = done
    ? `<h3>${demo ? X.doneDemo : X.done}</h3><p>${demo ? X.doneDemoP : X.doneP}</p><div class="btns"><button type="button" class="btn" data-act="copy">${X.copy}</button><button type="button" class="btn btn-line" data-act="print">${X.print}</button><button type="button" class="btn btn-line" data-act="again">${X.again}</button></div>`
    : `<h3>${X.review}</h3><p>${X.reviewP}</p><div class="btns"><button type="button" class="btn btn-l" data-act="send">${X.send}</button><button type="button" class="btn btn-line" data-act="back">${X.back}</button></div>`;
  $("#review").classList.toggle("done", done);
  $("#review").innerHTML = `<div class="review-act">${act}<p class="err" role="alert" id="e-send">${S.sendFailed ? X.sendErr(M.shop[lang === "en" ? "telIntl" : "tel"]) : ""}</p></div><section class="slip">${seatsRow()}<h3>${esc(t(M.shop.name))} ${X.slip}</h3>${billTable(d.b)}<dl>${rows(d).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl></section>`;
}
$("#review").addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "back") { S.sendFailed = false; showForm(); $("#submit").focus({ preventScroll: true }); }
  if (a === "again") { ["#fName", "#fTel", "#fMail", "#fNote", "#fWho"].forEach(s => { $(s).value = ""; }); S.date = S.time = ""; showForm(); }
  if (a === "print") print();
  if (a === "copy") {
    try { await navigator.clipboard.writeText(fullText()); b.textContent = T().copied; }
    catch (x) {
      const ta = document.createElement("textarea"); ta.value = fullText(); ta.style.cssText = "position:fixed;opacity:0"; document.body.append(ta); ta.select();
      const ok = document.execCommand("copy"); ta.remove(); ok ? (b.textContent = T().copied) : ($("#e-send").textContent = T().copyFail);
    }
    setTimeout(() => { if (b.isConnected) b.textContent = T().copy; }, 2500);
  }
  if (a === "send") {
    S.sendFailed = false;
    if (M.booking.mode === "inquiry") {
      b.disabled = true; b.textContent = T().sending; $("#e-send").textContent = "";
      const d = data(), body = { lang, text: plain("ja"), booking: { course: S.course, date: S.date, time: S.time, party: S.party, wholeCounter: S.whole, pairings: S.pair, avoid: [...S.avoid], who: d.who, name: d.name, tel: d.tel, email: d.mail, note: d.note, total: d.b.total } };
      try { const r = await fetch(M.booking.endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) }); if (!r.ok) throw 0; }
      catch (x) { S.sendFailed = true; renderReview(); return; }
    }
    S.view = "done"; renderReview(); showReview();
  }
});

/* ---------- 営業の表示 / Status and hours ---------- */
function renderNow() {
  const n = now(), d = day(n.date), X = T(), ss = d.open.map(id => M.services[id]).sort((a, b) => a.open < b.open ? -1 : 1);
  const upcoming = ss.flatMap(s => s.starts).filter(s => mins(s) > n.min), cur = ss.find(s => n.min >= mins(s.open) && n.min < mins(s.close)), nx = ss.find(s => n.min < mins(s.open));
  let head, sub;
  const nextDay = () => { for (let i = 1; i < 40; i++) { const x = add(n.date, i), o = day(x).open; if (o.length) { const s = M.services[Object.keys(M.services).find(k => o.includes(k))]; return X.nextOpen(X.date(part(x)), t(s.name), s.starts[0]); } } return ""; };
  if (!ss.length) { head = X.status.closed; sub = (d.why ? t(d.why) + (lang === "ja" ? "。" : ". ") : "") + nextDay(); }
  else if (cur) { head = X.status.open(t(cur.name)); sub = upcoming.length ? X.nextStart(upcoming[0]) : X.noMore; }
  else if (nx) { head = nx === ss[0] ? X.status.before(t(nx.name)) : X.status.between(t(nx.name)); sub = X.startAt(nx.starts[0]); }
  else { head = X.status.over; sub = nextDay(); }
  const html = `<strong>${head}</strong>${sub}`; if ($("#now").innerHTML !== html) $("#now").innerHTML = html;
}
function renderWeek() {
  const today = now().date;
  $("#week").innerHTML = Array.from({ length: 7 }, (_, i) => add(today, i)).map((d, i) => {
    const o = day(d), cell = k => o.open.includes(k) ? `<td>${M.services[k].starts.map(x => `<span>${x}</span>`).join(" ")}</td>` : `<td class="off">${T().closed}</td>`;
    const label = `<span>${T().date(part(d))}</span>${isHoliday(d) ? ` <span>${T().hol}</span>` : ""}${i ? "" : ` <span>${T().today}</span>`}`;
    return `<tr class="${i ? "" : "today"}"><th scope="row">${label}</th>${o.open.length ? cell("lunch") + cell("dinner") : `<td class="off" colspan="2">${o.why ? esc(t(o.why)) : T().closed}</td>`}</tr>`;
  }).join("");
  const s = M.services; $("#footHours").textContent = T().foot(`${s.lunch.open}–${s.lunch.close}`, `${s.dinner.open}–${s.dinner.close}`);
  const c = cancelLines(); $("#cancelRule").textContent = T().cancelRule(T().daysBefore(c.last, c.hour), c.pct);
}

/* ---------- 言語と配色 / Language and palette ---------- */
function applyLang() {
  root.lang = lang;
  ["alt", "label", "ph"].forEach(k => $$(`[data-${k}-ja]`).forEach(el => el.setAttribute({ alt: "alt", label: "aria-label", ph: "placeholder" }[k], el.dataset[k + (lang === "ja" ? "Ja" : "En")])));
  const ti = $("title"), de = $('meta[name="description"]'); document.title = ti.dataset[lang]; de.content = de.dataset[lang];
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $$('a[href^="tel:"]').forEach(a => { a.textContent = lang === "en" ? M.shop.telIntl : M.shop.tel; a.href = "tel:" + (lang === "en" ? M.shop.telIntl : M.shop.tel).replace(/[^\d+]/g, ""); });
}
function renderAll() { renderChips(); renderCounter(); renderTabs(); renderPanel(); renderForm(); renderReview(); renderNow(); renderWeek(); }
$$("[data-lang]").forEach(b => b.addEventListener("click", () => {
  if (b.dataset.lang === lang) return;
  const y = $$("main > section, main > figure").find(s => s.getBoundingClientRect().bottom > 120), off = y ? y.getBoundingClientRect().top / Math.max(1, y.offsetHeight) : 0;   // 読んでいた節の位置を保つ
  lang = b.dataset.lang; store.set("dining-lang", lang); applyLang(); syncUrl(); renderAll();
  if (y && scrollY > 10) scrollTo({ top: scrollY + y.getBoundingClientRect().top - off * y.offsetHeight, behavior: "instant" });
}));
let theme = root.dataset.theme || "oribe";
const toneSrc = n => `./assets/img/${n}${theme === "oribe" ? "" : "." + theme}.webp`;
function applyTheme() {
  theme === "oribe" ? delete root.dataset.theme : (root.dataset.theme = theme);
  $$("[data-tone]").forEach(i => { if (i.getAttribute("src") !== toneSrc(i.dataset.tone)) i.src = toneSrc(i.dataset.tone); });
  $$("[data-theme-set]").forEach(b => b.setAttribute("aria-pressed", b.dataset.themeSet === theme));
  $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--c-deep").trim();
}
$$("[data-theme-set]").forEach(b => b.addEventListener("click", () => { theme = b.dataset.themeSet; store.set("dining-theme", theme); applyTheme(); }));

/* ---------- 上の帯とスマホのメニュー / Header ---------- */
const header = $("#header"), nav = $("#nav"), mb = $("#menuBtn");
const solid = () => header.classList.toggle("solid", scrollY > 40);
addEventListener("scroll", solid, { passive: true }); solid();
const toggleNav = on => { nav.classList.toggle("open", on); mb.setAttribute("aria-expanded", on); };
mb.addEventListener("click", () => toggleNav(!nav.classList.contains("open")));
nav.addEventListener("click", e => { if (e.target.closest("a")) toggleNav(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { toggleNav(false); mb.focus(); } });
document.addEventListener("click", e => { if (nav.classList.contains("open") && !e.target.closest("#header")) toggleNav(false); });

applyLang(); applyTheme(); renderAll();
if (query.get("lang") || /^#(ja|en)$/.test(location.hash)) store.set("dining-lang", lang);
setInterval(renderNow, 30000);
window.DINING = { state: S, bill, day, isHoliday, judge };   // 動作確認用 / for testing
})();
