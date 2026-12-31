/* 画面の動き。文章・料金・部屋は config.js、見た目は styles.css で変えます。
   Behaviour only. Edit text, prices and rooms in config.js, looks in styles.css. */
(function () {
  "use strict";
  var C = window.SITE, root = document.documentElement;
  var $ = function (s, p) { return (p || document).querySelector(s); };
  var $$ = function (s, p) { return Array.prototype.slice.call((p || document).querySelectorAll(s)); };
  var lang = root.lang === "en" ? "en" : "ja";
  var t = function (o) { return o == null ? "" : typeof o === "string" ? o : o[lang]; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var photo = function (n) { return "./assets/photos/" + n + ".webp"; };

  /* 画面の短い言葉 / Interface strings */
  var W = {
    title: { ja: "実潮 Mishio 瀬戸内海、橙島の四室の宿", en: "Mishio, a four-room inn on the Seto Inland Sea" },
    from: { ja: "一泊一室", en: "per night" },
    pick: { ja: "この部屋で見積もる", en: "Price this room" },
    views: { ja: "表示の切替", en: "Views" },
    plan: { ja: "間取り", en: "Floor plan" },
    planAlt: { ja: "間取り図", en: "Floor plan" },
    size: { ja: "広さ", en: "Size" }, deck: { ja: "、縁側", en: ", plus deck " },
    cap: { ja: "定員", en: "Sleeps" }, bed: { ja: "寝具", en: "Beds" }, bath: { ja: "湯", en: "Bath" }, view: { ja: "眺め", en: "View" },
    rate: { ja: "料金", en: "Rate" },
    rateNote: { ja: "（2名まで、朝食付き）", en: " for up to two, breakfast included" },
    perG: { ja: "1名", en: "per guest" }, perP: { ja: "1組", en: "per party" }, free: { ja: "無料", en: "Free" },
    min: { ja: "分", en: " min" },
    add: { ja: "見積もりに加える", en: "Add to estimate" }, added: { ja: "加えました", en: "Added" },
    prev: { ja: "前の月", en: "Previous month" }, next: { ja: "次の月", en: "Next month" },
    less: { ja: "減らす", en: "Fewer" }, more: { ja: "増やす", en: "More" },
    room: { ja: "室料", en: "Room" }, nightX: { ja: "泊", en: " nights" }, night1: { ja: "泊", en: " night" },
    peak: { ja: "土曜の割増", en: "Saturday supplement" },
    extra: { ja: "追加の人数", en: "Extra guests" },
    long: { ja: "連泊の割引", en: "Longer-stay rate" },
    note: { ja: "税、サービス料、朝食、船と車の送迎を含みます。", en: "Includes tax, service, breakfast, and boat and car transfers." },
    usdNote: { ja: "ドルは1ドル{r}円で計算した目安です。請求は円です。", en: "US dollars are a guide at ¥{r} to $1. You are charged in yen." },
    pathDays: { ja: "石の道を渡れる時間", en: "When you can cross the stone path" },
    pathNote: { ja: "日の出から日の入りまでの目安です。", en: "Between sunrise and sunset only, as a guide." },
    none: { ja: "明るい時間には渡れません", en: "Not in daylight" },
    openNow: { ja: "渡れます", en: "you can cross" }, darkNow: { ja: "暗いので渡れません", en: "too dark to cross" }, shutNow: { ja: "道は海の下です", en: "the path is under water" },
    guide: { ja: "の目安", en: ", approximate" },
    level: { ja: "水位", en: "Water" }, scrub: { ja: "時刻を動かして水位を見る", en: "Move through the day to see the tide" },
    boatIn: { ja: "橙島へ", en: "To the island" }, boatOut: { ja: "岡山へ", en: "From the island" },
    car: { ja: "岡山駅発（車）", en: "Car leaves Okayama Stn" }, portDep: { ja: "帆待港発", en: "Leaves Homachi Port" }, islArr: { ja: "橙島着", en: "Arrives Daidai Island" },
    islDep: { ja: "橙島発", en: "Leaves Daidai Island" }, portArr: { ja: "帆待港着", en: "Arrives Homachi Port" },
    train: { ja: "新幹線", en: "Shinkansen" }, carLeg: { ja: "車", en: "Car" }, boatLeg: { ja: "船", en: "Boat" },
    routeNote: { ja: "帯の数字は分です。待ち時間は含みません。岡山駅までは目安です。", en: "Bars are in minutes, without waiting time. Rail times to Okayama are approximate." },
    boatUnset: { ja: "まだ決めていない", en: "Not decided yet" }, boatOpt: { ja: "{a} 帆待港発（{b}着）", en: "{a} from Homachi Port, arriving {b}" },
    eName: { ja: "お名前を入力してください。", en: "Enter your name." },
    eMail: { ja: "メールアドレスを入力してください。", en: "Enter your email address." },
    eMail2: { ja: "メールアドレスの形を確かめてください（例 name@example.com）。", en: "Check the address. It should look like name@example.com." },
    capMsg: { ja: "この部屋は{n}名までです。", en: "This room sleeps up to {n}." },
    closedMsg: { ja: "{d}は休館のため、この日からは{n}泊までです。", en: "We are closed on {d}, so this arrival allows up to {n}." },
    monthMsg: { ja: "{m}に選べます", en: "Available {m}" },
    rv: { ja: ["部屋", "日程", "人数", "食事と過ごし方", "合計", "お名前", "メール", "到着の船", "ご希望"], en: ["Room", "Dates", "Guests", "Meals and activities", "Total", "Name", "Email", "Boat", "Requests"] },
    nothing: { ja: "朝食のみ", en: "Breakfast only" },
    sending: { ja: "送っています", en: "Sending" }, send: { ja: "問い合わせを送る", en: "Send inquiry" },
    sendErr: { ja: "送れませんでした。通信を確かめて、もう一度押してください。入力した内容は残っています。", en: "It did not send. Check your connection and try again. Your details are still here." },
    doneH: { ja: "お問い合わせを受け取りました", en: "We have your inquiry" },
    doneT: { ja: "空室を確かめて、一日以内にメールでお返事します。", en: "We will check the room and reply by email within a day." },
    demoH: { ja: "文面ができました", en: "Your inquiry is ready" },
    demoT: { ja: "この見本サイトからは送信されません。下の文面をコピーできます。", en: "This sample site does not send anything. You can copy the text below." },
    copy: { ja: "文面をコピーする", en: "Copy the text" }, copied: { ja: "コピーしました", en: "Copied" },
    dinnerNote: { ja: "夕食は七品で{p}。一泊ごとに、人数分をご用意します。合わせる酒は{q}です。", en: "Dinner is seven courses, {p} per guest each night. Sake pairing is {q}." },
    perNight: { ja: "1名1泊", en: "per guest per night" }
  };
  var fill = function (s, o) { return s.replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); };

  /* ---------- 日付（すべて日本時間）/ Dates, always Japan time ---------- */
  var DAY = 864e5, JST = 9 * 36e5;
  var iso = function (ms) { return new Date(ms).toISOString().slice(0, 10); };
  var ms = function (d) { return Date.parse(d + "T00:00:00Z"); };
  var plus = function (d, n) { return iso(ms(d) + n * DAY); };
  var dow = function (d) { return new Date(ms(d)).getUTCDay(); };
  var today = iso(Date.now() + JST);
  var DOW = { ja: ["日", "月", "火", "水", "木", "金", "土"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };
  var DOWL = { ja: ["日曜", "月曜", "火曜", "水曜", "木曜", "金曜", "土曜"], en: ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"] };
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function fmt(d) {
    var x = new Date(ms(d)), m = x.getUTCMonth(), n = x.getUTCDate(), w = DOW[lang][x.getUTCDay()];
    return lang === "ja" ? (m + 1) + "月" + n + "日（" + w + "）" : w + " " + n + " " + MON[m];
  }
  var nightsText = function (n) { return lang === "ja" ? n + "泊" : n + (n === 1 ? " night" : " nights"); };
  var guestsText = function (n) { return lang === "ja" ? n + "名" : n + (n === 1 ? " guest" : " guests"); };

  /* ---------- 料金 / Money ---------- */
  var cur = null;                                    // null = 言語に合わせる / follows language
  var currency = function () { return cur || (lang === "en" ? "USD" : "JPY"); };
  var yen = function (n) { return (n < 0 ? "−" : "") + "¥" + Math.abs(n).toLocaleString("en-US"); };
  var usd = function (n) { return (n < 0 ? "−" : "") + "US$" + Math.abs(n).toLocaleString("en-US"); };
  var toUsd = function (n) { return Math.round(n / C.pricing.usdRate); };
  var money = function (n) { return currency() === "USD" ? usd(toUsd(n)) : yen(n); };
  /* 明細の単価。ドルで割り切れない額は円のまま見せ、掛け算が合わなくなるのを防ぐ
     Unit prices that are not whole dollars stay in yen, so every multiplication on the slip adds up */
  var unitMoney = function (n) { return currency() === "USD" && n % C.pricing.usdRate ? yen(n) : money(n); };
  /* 円の合計を一度だけ換算し、端数を明細へ配る / convert the yen total once, then share the rounding across the lines */
  function shareUsd(lines, total) {
    var left = total, parts = lines.map(function (l, i) { var x = l.yen / C.pricing.usdRate; l.usd = Math.floor(x); left -= l.usd; return { i: i, rest: x - l.usd }; });
    parts.sort(function (a, b) { return b.rest - a.rest || a.i - b.i; }).slice(0, Math.max(0, left)).forEach(function (p) { lines[p.i].usd++; });
  }

  /* ---------- 潮 / Tide ---------- */
  var HW0 = Date.parse(C.tide.highWaterAtSpring), H = 36e5;
  function level(at) {
    var h = (at - HW0) / H, p = 2 * Math.PI;
    return C.tide.mean + C.tide.m2 * Math.cos(p * h / 12.4206012) + C.tide.s2 * Math.cos(p * h / 12);
  }
  var hm = function (min) { min = Math.round(min / 5) * 5; var m = (min + 1440) % 1440; return Math.floor(m / 60) + ":" + ("0" + m % 60).slice(-2); };
  /* d の0時から end 分までで、道が出ている区間 / spans when the path is dry */
  function windows(d, start, end) {
    var base = ms(d) - JST, out = [], open = null, lim = C.tide.pathOpensBelow;
    for (var m = start; m <= end; m += 5) {
      var dry = level(base + m * 6e4) < lim;
      if (dry && open === null) open = m;
      if ((!dry || m === end) && open !== null) { if (m - open >= 30) out.push([open, m]); open = null; }
    }
    return out;
  }
  /* 日の出と日の入り（0時からの分）/ sunrise and sunset, minutes after midnight, Japan time */
  function sun(d) {
    var rad = Math.PI / 180, n = Math.floor((ms(d) - Date.UTC(+d.slice(0, 4), 0, 0)) / DAY), b = 2 * Math.PI * (n - 81) / 364;
    var dec = -23.44 * rad * Math.cos(2 * Math.PI * (n + 10) / 365), lat = C.tide.latitude * rad;
    var eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), noon = 720 - 4 * (C.tide.longitude - 135) - eot;
    var half = Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec))) / rad * 4;
    return { rise: Math.ceil((noon - half) / 5) * 5, set: Math.floor((noon + half) / 5) * 5 };
  }
  /* 渡れる時間。画面のどこでも、この判定だけを使う / the single rule for "you can cross", used everywhere on the page */
  function crossings(d, from, to) {
    var s = sun(d); return windows(d, Math.max(s.rise, from || 0), Math.min(s.set, to || 1440));
  }
  var range = function (w) { return hm(w[0]) + "–" + hm(w[1]); };

  function tideSvg(d, w, h) {
    var base = ms(d) - JST, lo = 0.35, hi = 3.4, X = function (m) { return m / 1440 * w; }, Y = function (v) { return h - 22 - (v - lo) / (hi - lo) * (h - 28); };
    var pts = []; for (var m = 0; m <= 1440; m += 15) pts.push(X(m).toFixed(1) + "," + Y(level(base + m * 6e4)).toFixed(1));
    var lim = Y(C.tide.pathOpensBelow), s = '<svg viewBox="0 0 ' + w + " " + h + '" aria-hidden="true">';
    s += '<path class="t-sea" d="M0,' + (h - 22) + " L" + pts.join(" L") + " L" + w + "," + (h - 22) + 'Z"/>';
    var day = sun(d), open = crossings(d);
    [[0, day.rise], [day.set, 1440]].forEach(function (p) { s += '<rect class="t-night" x="' + X(p[0]).toFixed(1) + '" y="0" width="' + X(p[1] - p[0]).toFixed(1) + '" height="' + (h - 22) + '"/>'; });
    open.forEach(function (p) { s += '<rect class="t-path" x="' + X(p[0]).toFixed(1) + '" y="' + (lim - 4) + '" width="' + X(p[1] - p[0]).toFixed(1) + '" height="8"/>'; });
    [0, 6, 12, 18, 24].forEach(function (k) { s += '<text class="t-h" y="' + (h - 4) + '" x="' + X(k * 60) + '" text-anchor="' + (k === 0 ? "start" : k === 24 ? "end" : "middle") + '">' + k + ":00</text>"; });
    s += '<line class="t-cur" y1="0" y2="' + (h - 22) + '"/><circle class="t-dot" r="6"/>';
    return { html: s + "</svg>", X: X, Y: Y, base: base, open: open };
  }
  var chart = null;
  function moveTide() {
    if (!chart) return;
    var m = +$("#tideRange").value, v = level(chart.base + m * 6e4), x = chart.X(m), y = chart.Y(v), dry = v < C.tide.pathOpensBelow, ok = chart.open.some(function (p) { return m >= p[0] && m <= p[1]; });
    var l = $("#tideChart .t-cur"), c = $("#tideChart .t-dot");
    l.setAttribute("x1", x); l.setAttribute("x2", x); c.setAttribute("cx", x); c.setAttribute("cy", y);
    c.classList.toggle("dry", ok);
    var s = hm(m) + (lang === "ja" ? "　" : "  ") + t(W.level) + " " + v.toFixed(1) + "m" + (lang === "ja" ? "、" : ", ") + t(ok ? W.openNow : dry ? W.darkNow : W.shutNow);
    $("#tideNow").textContent = s; $("#tideRange").setAttribute("aria-valuetext", s);
  }
  function drawTide() {
    if (!C.tide.enabled) return;
    var box = $("#tideChart"), w = Math.max(280, box.clientWidth || 640);
    chart = tideSvg(today, w, innerWidth <= 760 ? 92 : 104); box.innerHTML = chart.html;
    var list = chart.open;
    $("#tideTimes").innerHTML = "<small>" + fmt(today) + t(W.guide) + "</small>" + (list.length ? list.map(function (p) { return "<b>" + range(p) + "</b>"; }).join("") : "<b>" + t(W.none) + "</b>");
    $("#tideRange").setAttribute("aria-label", t(W.scrub));
    moveTide();
  }

  /* ---------- タブの共通の動き / Shared tab behaviour ---------- */
  function tabs(box, items, current, html, pick, panel) {
    box.innerHTML = items.map(function (it) {
      var on = it.id === current;
      return '<button type="button" role="tab" id="' + box.id + "-" + it.id + '" data-id="' + it.id + '" aria-selected="' + on + '" aria-controls="' + panel.id + '" tabindex="' + (on ? 0 : -1) + '">' + html(it) + "</button>";
    }).join("");
    panel.setAttribute("aria-labelledby", box.id + "-" + current);
    box.onclick = function (e) { var b = e.target.closest("[role=tab]"); if (b) go(b.dataset.id); };
    box.onkeydown = function (e) {
      var i = items.findIndex(function (x) { return x.id === current; }), n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (e.key === "Home") i = 0; else if (e.key === "End") i = items.length - 1; else if (n) i = (i + n + items.length) % items.length; else return;
      e.preventDefault(); go(items[i].id);
    };
    function go(id) { pick(id); var b = $("#" + box.id + "-" + id); if (b) b.focus({ preventScroll: true }); }
  }
  function swap(img, src, alt) {
    if (img.getAttribute("src") !== src) { img.classList.remove("in"); void img.offsetWidth; img.src = src; img.classList.add("in"); }
    img.alt = alt;
  }

  /* ---------- 客室 / Rooms ---------- */
  var ui = { room: C.rooms[1].id, view: 0, season: null, group: C.activityGroups[1].id, act: null };
  var byId = function (id) { return C.rooms.filter(function (r) { return r.id === id; })[0]; };
  var area = function (r, k) { return r.plan.shapes.reduce(function (a, s) { return a + (s[k] ? s.w * s.h : 0); }, 0); };
  var sqm = function (a) { return a.toFixed(1).replace(".0", "") + (lang === "ja" ? "㎡" : " m²"); };
  function planSvg(r) {
    var P = C.planCanvas, p = r.plan, s = '<svg class="plan" viewBox="-0.3 -0.3 ' + (P.w + 0.6) + " " + (P.h + 1.6) + '" role="img" aria-label="' + esc(t(r.mark) + " " + t(W.planAlt)) + '"><g transform="translate(' + p.x + " " + p.y + ')">', txt = "";
    p.shapes.forEach(function (q) {
      if (q.t === "deck") { s += '<rect class="p-deck" x="' + q.x + '" y="' + q.y + '" width="' + q.w + '" height="' + q.h + '"/>'; for (var k = 0.4; k < (q.w > q.h ? q.h : q.w); k += 0.4) s += q.w > q.h ? '<path class="p-board" d="M' + q.x + " " + (q.y + k) + "h" + q.w + '"/>' : '<path class="p-board" d="M' + (q.x + k) + " " + q.y + "v" + q.h + '"/>'; }
      else if (q.t === "tub") s += '<circle class="p-water" cx="' + q.x + '" cy="' + q.y + '" r="' + q.r + '"/>';
      else s += '<rect class="p-' + q.t + '" x="' + q.x + '" y="' + q.y + '" width="' + q.w + '" height="' + q.h + '"/>';
      if (q.label) txt += '<text class="' + (q.deck ? "on-deck" : "") + '" x="' + (q.x + (q.lx || q.w / 2)) + '" y="' + (q.y + (q.ly || q.h / 2) + 0.13) + '">' + esc(t(q.label)) + "</text>";
    });
    (p.windows || []).forEach(function (l) { s += '<path class="p-win" d="M' + l[0] + " " + l[1] + "L" + l[2] + " " + l[3] + '"/>'; });
    return s + txt + '</g><path class="p-scale" d="M0 ' + (P.h + 0.8) + 'h2m-2 -.12v.24m2 -.24v.24"/><text class="start" x="2.25" y="' + (P.h + 0.93) + '">2m</text><text x="' + P.w / 2 + '" y="' + (P.h + 0.93) + '">' + esc(t(p.facing)) + "</text></svg>";
  }
  function drawRooms() {
    var r = byId(ui.room);
    tabs($("#roomTabs"), C.rooms, ui.room, function (x) {
      return '<b class="mark">' + t(x.mark) + '</b><span class="who">' + (t(x.reading) ? "<i>" + t(x.reading) + "</i>" : "") + "<span>" + t(x.was) + '</span></span><span class="fee">' + yen(x.rate) + "</span>";
    }, function (id) { ui.room = id; ui.view = 0; url("room", id); drawRooms(); }, $("#roomPanel"));
    var views = r.photos.concat([{ plan: true, label: W.plan }]), v = views[ui.view];
    var box = $("#roomView");
    if (v.plan) box.innerHTML = planSvg(r);
    else { if (!$("img", box)) box.innerHTML = '<img width="1500" height="1000" alt="">'; swap($("img", box), photo(v.src), t(v.alt)); }
    var sw = $("#roomSwitch"); sw.setAttribute("aria-label", t(W.views));
    sw.innerHTML = views.map(function (x, i) { return '<button type="button" data-i="' + i + '" aria-pressed="' + (i === ui.view) + '">' + t(x.label) + "</button>"; }).join("");
    $("#roomText").textContent = t(r.text);
    $("#roomPick").textContent = t(W.pick);
    var deck = area(r, "deck"), row = function (k, d) { return "<div><dt>" + t(W[k]) + "</dt><dd>" + d + "</dd></div>"; };
    $("#roomSpecs").innerHTML =
      row("size", sqm(area(r, "area")) + (deck ? t(W.deck) + sqm(deck) : "")) +
      row("cap", lang === "ja" ? r.capacity + "名" : String(r.capacity)) + row("bed", t(r.specs.bed)) + row("bath", t(r.specs.bath)) + row("view", t(r.specs.view)) +
      row("rate", (lang === "ja" ? t(W.from) + yen(r.rate) : yen(r.rate) + " (US$" + toUsd(r.rate).toLocaleString("en-US") + ") " + t(W.from)) + t(W.rateNote));
  }

  /* ---------- 食事 / Dining ---------- */
  var seasonOf = function (d) { var m = +d.slice(5, 7); return C.seasons.filter(function (s) { return s.months.indexOf(m) >= 0; })[0]; };
  function drawDining() {
    var s = C.seasons.filter(function (x) { return x.id === ui.season; })[0];
    tabs($("#seasonTabs"), C.seasons, s.id, function (x) { return "<span>" + t(x.mark) + "</span>"; }, function (id) { ui.season = id; drawDining(); }, $("#seasonPanel"));
    swap($("#dishImg"), photo(s.photo), t(s.alt));
    $("#seasonPanel").innerHTML = '<p class="menu-when">' + t(s.monthsLabel) + "</p><ol>" + s.menu.map(function (m) { return "<li" + (m.pictured ? ' class="pictured"' : "") + ">" + t(m) + "</li>"; }).join("") + "</ol>";
    $("#diningNote").textContent = fill(t(W.dinnerNote), { p: (lang === "ja" ? "1名" : "") + yen(C.dinner.price), q: (lang === "ja" ? "1名" : "") + yen(C.pairing.price) + (lang === "ja" ? "" : " per guest") });
  }

  /* ---------- 湯と島 / Activities ---------- */
  var allActs = C.activityGroups.reduce(function (a, g) { return a.concat(g.items); }, []);
  var actPrice = function (a) { return a.price ? yen(a.price) : t(W.free); };
  function drawActs() {
    var g = C.activityGroups.filter(function (x) { return x.id === ui.group; })[0], a = g.items.filter(function (x) { return x.id === ui.act; })[0] || g.items[0];
    tabs($("#groupTabs"), C.activityGroups, g.id, function (x) { return t(x.label); }, function (id) { ui.group = id; ui.act = null; drawActs(); }, $("#groupPanel"));
    swap($("#actImg"), photo(a.photo), t(a.alt));
    $("#actList").innerHTML = g.items.map(function (x) {
      var ok = inSeason(x), on = S.acts[x.id] && ok;
      return '<li data-id="' + x.id + '" class="' + (x === a ? "on" : "") + '"><h3><button type="button" class="act-name" aria-pressed="' + (x === a) + '">' + t(x.label) + "</button></h3><p>" + t(x.text) + '</p><p class="act-fee"><b>' + actPrice(x) + "</b><span>" + (x.price ? t(x.per === "guest" ? W.perG : W.perP) + (lang === "ja" ? "、" : ", ") : "") + x.minutes + t(W.min) + "</span></p>" +
        (ok ? '<button type="button" class="act-add" aria-pressed="' + !!on + '">' + t(on ? W.added : W.add) + "</button>" : '<span class="act-off">' + fill(t(W.monthMsg), { m: t(x.monthsNote) }) + "</span>") + "</li>";
    }).join("");
  }

  /* ---------- 見積もり / Estimate ---------- */
  var B = C.booking, first = plus(today, B.earliestDays), last = plus(today, B.latestDays);
  var closed = function (d) { return B.closedWeekdays.indexOf(dow(d)) >= 0 || B.closedDates.indexOf(d) >= 0; };
  var canArrive = function (d) { return d >= first && d <= last && !closed(d); };
  var maxNights = function (d) { var n = 0; while (n < B.maxNights && !closed(plus(d, n))) n++; return n; };
  var S = { room: ui.room, date: null, nights: 2, guests: 2, dinner: true, pairing: false, acts: {} };
  (function () { var d = plus(today, 28); while (dow(d) !== 5) d = plus(d, 1); while (!canArrive(d) && d < last) d = plus(d, 1); S.date = d; })();
  var month = S.date.slice(0, 7), msg = "", step = 1;
  var inSeason = function (a) { return !a.months || a.months.indexOf(+S.date.slice(5, 7)) >= 0; };

  function quote() {
    var P = C.pricing, r = byId(S.room), n = S.nights, L = [], peaks = 0;
    for (var i = 0; i < n; i++) if (P.peakWeekdays.indexOf(dow(plus(S.date, i))) >= 0) peaks++;
    var add = function (name, unit, qty, how) { L.push({ name: name, how: unit ? [unitMoney(unit)].concat(how).join(" × ") : "", yen: unit * qty }); };
    add(t(W.room), r.rate, n, [nightsText(n)]);
    if (peaks) add(t(W.peak), P.peakSurcharge, peaks, [nightsText(peaks)]);
    if (n >= P.longStay.nights) {
      L.push({ name: t(W.long), how: P.longStay.percent + "%", yen: -Math.round(L.reduce(function (s, l) { return s + l.yen; }, 0) * P.longStay.percent / 100) });
    }
    var ex = Math.max(0, S.guests - P.includedGuests);
    if (ex) add(t(W.extra), P.extraGuest, ex * n, [guestsText(ex), nightsText(n)]);
    if (S.dinner) add(t(C.dinner.label), C.dinner.price, S.guests * n, [guestsText(S.guests), nightsText(n)]);
    if (S.dinner && S.pairing) add(t(C.pairing.label), C.pairing.price, S.guests * n, [guestsText(S.guests), nightsText(n)]);
    allActs.forEach(function (a) {
      if (!S.acts[a.id] || !inSeason(a)) return;
      var q = a.per === "guest" ? S.guests : 1;
      add(t(a.label), a.price, q, [a.per === "guest" ? guestsText(q) : lang === "ja" ? "1組" : "1 party"]);
    });
    var sum = L.reduce(function (s, l) { return s + l.yen; }, 0), sumUsd = toUsd(sum);
    shareUsd(L, sumUsd);
    return { lines: L, yen: sum, usd: sumUsd };
  }

  function clamp() {
    msg = "";
    var cap = byId(S.room).capacity, mx = maxNights(S.date);
    if (S.guests > cap) { S.guests = cap; msg = fill(t(W.capMsg), { n: cap }); }
    if (S.nights > mx) S.nights = mx;
    if (mx < B.maxNights && S.nights === mx) { var c = plus(S.date, mx); msg = (msg ? msg + " " : "") + fill(t(W.closedMsg), { d: B.closedDates.indexOf(c) >= 0 ? fmt(c) : DOWL[lang][dow(c)], n: nightsText(mx) }); }
  }

  function drawCal(focus) {
    var y = +month.slice(0, 4), m = +month.slice(5, 7), start = month + "-01", lead = dow(start), days = new Date(Date.UTC(y, m, 0)).getUTCDate(), out = plus(S.date, S.nights);
    var h = '<div class="cal-head"><button type="button" data-m="-1" aria-label="' + t(W.prev) + '"' + (month <= first.slice(0, 7) ? " disabled" : "") + '>‹</button><b aria-live="polite">' + (lang === "ja" ? y + "年" + m + "月" : MONL[m - 1] + " " + y) + '</b><button type="button" data-m="1" aria-label="' + t(W.next) + '"' + (month >= last.slice(0, 7) ? " disabled" : "") + '>›</button></div><table role="grid"><thead><tr>' + DOW[lang].map(function (w) { return '<th scope="col">' + (lang === "en" ? w.slice(0, 2) : w) + "</th>"; }).join("") + "</tr></thead><tbody>";
    var stop = focus || (S.date.slice(0, 7) === month ? S.date : null);
    if (!stop) for (var k = 1; k <= days; k++) { var q = month + "-" + ("0" + k).slice(-2); if (canArrive(q)) { stop = q; break; } }
    for (var i = 0; i < 42 && i < Math.ceil((lead + days) / 7) * 7; i++) {
      if (i % 7 === 0) h += "<tr>";
      var n = i - lead + 1;
      if (n < 1 || n > days) h += "<td></td>";
      else {
        var d = month + "-" + ("0" + n).slice(-2), cls = d === S.date ? "in" : d === out ? "out" : d > S.date && d < out ? "mid" : "";
        h += '<td class="' + cls + '"' + (d === S.date ? ' aria-selected="true"' : "") + '><button type="button" data-d="' + d + '" tabindex="' + (d === stop ? 0 : -1) + '" aria-label="' + fmt(d) + '"' + (canArrive(d) ? "" : ' aria-disabled="true"') + ">" + n + "</button></td>";
      }
      if (i % 7 === 6) h += "</tr>";
    }
    $("#cal").innerHTML = h + "</tbody></table>";
    if (focus) { var b = $('#cal [data-d="' + focus + '"]'); if (b) b.focus(); }
  }
  var turn = function (mo, n) { var x = new Date(Date.UTC(+mo.slice(0, 4), +mo.slice(5, 7) - 1 + n, 1)); return iso(+x).slice(0, 7); };

  function drawControls() {
    clamp();
    $("#estRooms").innerHTML = C.rooms.map(function (r) {
      return '<label><input type="radio" name="room" value="' + r.id + '"' + (r.id === S.room ? " checked" : "") + '><img src="' + photo(r.photos[0].src) + '" width="1500" height="1000" alt=""><span><b class="mark">' + t(r.mark) + "</b><small>" + t(r.was) + "</small><em>" + money(r.rate) + "</em></span></label>";
    }).join("");
    [["#nightsStep", S.nights, 1, maxNights(S.date), nightsText], ["#guestsStep", S.guests, 1, byId(S.room).capacity, guestsText]].forEach(function (a) {
      var b = $$("button", $(a[0])); $("output", $(a[0])).textContent = a[4](a[1]);
      b[0].setAttribute("aria-label", t(W.less)); b[1].setAttribute("aria-label", t(W.more));
      b[0].disabled = a[1] <= a[2]; b[1].disabled = a[1] >= a[3];
    });
    $("#estMsg").textContent = msg;
    var meal = function (k, o, dis) { return '<label class="check"><input type="checkbox" name="' + k + '"' + (S[k] && !dis ? " checked" : "") + (dis ? " disabled" : "") + "><span>" + t(o.label) + "<small>" + money(o.price) + (lang === "ja" ? "、" : " ") + t(W.perNight) + "</small></span></label>"; };
    $("#estMeals").innerHTML = meal("dinner", C.dinner) + meal("pairing", C.pairing, !S.dinner);
    $("#estActs").innerHTML = allActs.map(function (a) {
      var ok = inSeason(a);
      return '<label class="check"><input type="checkbox" name="act" value="' + a.id + '"' + (S.acts[a.id] && ok ? " checked" : "") + (ok ? "" : " disabled") + "><span>" + t(a.label) + "<small>" + (ok ? (a.price ? money(a.price) + (lang === "ja" ? "、" : " ") + t(a.per === "guest" ? W.perG : W.perP) : t(W.free)) : fill(t(W.monthMsg), { m: t(a.monthsNote) })) + "</small></span></label>";
    }).join("");
  }

  function drawSlip() {
    var q = quote(), r = byId(S.room), out = plus(S.date, S.nights);
    $("#slip-h").innerHTML = '<b class="mark">' + t(r.mark) + "</b> <span>" + t(r.was) + "</span>";
    $("#slipDates").innerHTML = "<span>" + fmt(S.date) + (lang === "ja" ? "から " : " to ") + fmt(out) + "</span> <span>" + nightsText(S.nights) + (lang === "ja" ? "、" : ", ") + guestsText(S.guests) + "</span>";
    $("#slipLines").innerHTML = q.lines.map(function (l) { return "<li><span>" + l.name + (l.how ? "<small>" + l.how + "</small>" : "") + "</span><b>" + (l.yen ? (currency() === "USD" ? usd(l.usd) : yen(l.yen)) : t(W.free)) + "</b></li>"; }).join("");
    var isU = currency() === "USD";
    $("#slipTotal").textContent = $("#barTotal").textContent = isU ? usd(q.usd) : yen(q.yen);
    $("#slipAlt").textContent = isU ? yen(q.yen) : (lang === "ja" ? "約 " : "about ") + usd(q.usd);
    $("#slipNote").textContent = t(W.note) + (lang === "ja" ? "" : " ") + fill(t(W.usdNote), { r: C.pricing.usdRate });
    $$("[data-cur]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.cur === currency()); });
    if (C.tide.enabled) {
      var h = "<h4>" + t(W.pathDays) + "</h4><dl>";
      for (var i = 0; i <= S.nights; i++) {
        var d = plus(S.date, i), w = crossings(d, i === 0 ? 960 : 0, i === S.nights ? 630 : 1440);
        if ((i === 0 || i === S.nights) && !w.length) continue;
        h += "<div><dt>" + fmt(d) + "</dt><dd>" + (w.length ? w.map(range).join(lang === "ja" ? "、" : ", ") : t(W.none)) + "</dd></div>";
      }
      if (h.slice(-4) === "<dl>") h += "<div><dt></dt><dd>" + t(W.none) + "</dd></div>";
      $("#slipTide").innerHTML = h + "</dl><p>" + t(W.pathNote) + "</p>";
    }
  }
  function drawEstimate(calFocus) { drawControls(); drawCal(calFocus); drawSlip(); drawActs(); if (step === 3) drawReview(); }

  /* 部品を作り直しても、押していた場所を保つ / keep focus across redraws */
  function keep(fn) {
    var a = document.activeElement, sel = a && a.name && a.closest("#step1") ? 'input[name="' + a.name + '"]' + (a.type === "radio" || a.name === "act" ? '[value="' + a.value + '"]' : "") : null;
    fn(); if (sel) { var b = $("#step1 " + sel); if (b) b.focus({ preventScroll: true }); }
  }

  $("#step1").addEventListener("change", function (e) {
    var x = e.target;
    if (x.name === "room") { S.room = x.value; ui.room = x.value; ui.view = 0; drawRooms(); url("room", x.value); }
    else if (x.name === "act") S.acts[x.value] = x.checked;
    else if (x.name === "dinner" || x.name === "pairing") S[x.name] = x.checked;
    keep(drawEstimate);
  });
  $("#step1").addEventListener("submit", function (e) { e.preventDefault(); });
  [["#nightsStep", "nights"], ["#guestsStep", "guests"]].forEach(function (a) {
    $(a[0]).addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; S[a[1]] += +b.dataset.d; drawEstimate(); });
  });
  $("#cal").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.m) { month = turn(month, +b.dataset.m); drawCal(); var x = $('#cal [data-m="' + b.dataset.m + '"]'); if (!x.disabled) x.focus(); return; }
    if (b.getAttribute("aria-disabled")) return;
    S.date = b.dataset.d; drawEstimate(S.date);
  });
  $("#cal").addEventListener("keydown", function (e) {
    var b = e.target.closest("[data-d]"), n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!b || !n) return; e.preventDefault();
    var d = plus(b.dataset.d, n); if (d < first || d > last) return;
    month = d.slice(0, 7); drawCal(d);
  });
  $$("[data-cur]").forEach(function (b) { b.addEventListener("click", function () { cur = b.dataset.cur; drawEstimate(); }); });

  /* ---------- 問い合わせの手順 / Inquiry steps ---------- */
  function goStep(n, quiet) {
    step = n;
    [1, 2, 3, 4].forEach(function (i) { $("#step" + i).hidden = i !== n; });
    $("#toInquiry").hidden = n !== 1;
    if (n === 3) drawReview(); if (n === 4) drawDone();
    if (!quiet) { $("#estimate").scrollIntoView({ block: "start" }); $("#step" + n + " h2").focus({ preventScroll: true }); }
  }
  function check(id, final) {
    var f = $(id), v = f.value.trim(), e = $("#e" + id.slice(2)), m = "";
    if (id === "#fName" && !v) m = t(W.eName);
    if (id === "#fMail") m = !v ? t(W.eMail) : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : t(W.eMail2);
    if (final || !m || e.textContent) { e.textContent = m; f.setAttribute("aria-invalid", m ? "true" : "false"); }
    return !m;
  }
  ["#fName", "#fMail"].forEach(function (id) { $(id).addEventListener("input", function () { check(id); }); });
  $("#step2").addEventListener("submit", function (e) {
    e.preventDefault();
    var a = check("#fName", true), b = check("#fMail", true);
    if (!a) $("#fName").focus(); else if (!b) $("#fMail").focus(); else goStep(3);
  });
  $("#toInquiry").addEventListener("click", function () { goStep(2); });
  $$("[data-step]").forEach(function (b) { b.addEventListener("click", function () { goStep(+b.dataset.step); }); });

  function facts() {
    var q = quote(), r = byId(S.room), x = [];
    if (S.dinner) x.push(t(C.dinner.label)); if (S.dinner && S.pairing) x.push(t(C.pairing.label));
    allActs.forEach(function (a) { if (S.acts[a.id] && inSeason(a)) x.push(t(a.label)); });
    var v = [t(r.mark) + (lang === "ja" ? "（" + t(r.was) + "）" : " (" + t(r.was) + ")"), fmt(S.date) + (lang === "ja" ? "から" : " to ") + fmt(plus(S.date, S.nights)) + (lang === "ja" ? "、" : ", ") + nightsText(S.nights), guestsText(S.guests),
      x.length ? x.join(lang === "ja" ? "、" : ", ") : t(W.nothing), yen(q.yen) + (lang === "ja" ? "（約 " + usd(q.usd) + "）" : " (about " + usd(q.usd) + ")"),
      $("#fName").value.trim(), $("#fMail").value.trim(), $("#fBoat").selectedOptions[0].textContent, $("#fNote").value.trim()];
    return W.rv[lang].map(function (k, i) { return [k, v[i]]; }).filter(function (p) { return p[1]; });
  }
  function drawReview() { $("#review").innerHTML = facts().map(function (p) { return "<div><dt>" + p[0] + "</dt><dd>" + esc(p[1]) + "</dd></div>"; }).join(""); }
  var letter = function () { return facts().map(function (p) { return p[0] + (lang === "ja" ? "：" : ": ") + p[1]; }).join("\n"); };
  function drawDone() {
    var real = !!C.inquiry.endpoint;
    $("#doneH").textContent = t(real ? W.doneH : W.demoH); $("#doneText").textContent = t(real ? W.doneT : W.demoT);
    $("#letter").textContent = letter(); $("#copyBtn").textContent = t(W.copy);
  }
  $("#sendBtn").addEventListener("click", function () {
    var b = this; $("#sendErr").textContent = "";
    if (!C.inquiry.endpoint) return goStep(4);
    b.disabled = true; b.textContent = t(W.sending);
    var q = quote();
    fetch(C.inquiry.endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({
      lang: lang, room: S.room, arrival: S.date, departure: plus(S.date, S.nights), nights: S.nights, guests: S.guests, dinner: S.dinner, pairing: S.dinner && S.pairing,
      activities: allActs.filter(function (a) { return S.acts[a.id] && inSeason(a); }).map(function (a) { return a.id; }), totalJPY: q.yen,
      name: $("#fName").value.trim(), email: $("#fMail").value.trim(), boat: $("#fBoat").value, note: $("#fNote").value.trim(), message: letter() }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); goStep(4); })
      .catch(function () { $("#sendErr").textContent = t(W.sendErr); })
      .then(function () { b.disabled = false; b.innerHTML = '<span lang="ja">' + W.send.ja + '</span><span lang="en">' + W.send.en + "</span>"; });
  });
  $("#copyBtn").addEventListener("click", function () {
    var b = this, txt = $("#letter").textContent, ok = function () { b.textContent = t(W.copied); setTimeout(function () { b.textContent = t(W.copy); }, 2400); };
    var old = function () { var s = getSelection(), r = document.createRange(); r.selectNodeContents($("#letter")); s.removeAllRanges(); s.addRange(r); if (document.execCommand("copy")) ok(); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, old); else old();
  });

  /* ---------- 行き方 / Access ---------- */
  function drawAccess() {
    var J = C.journey, max = Math.max.apply(null, J.from.map(function (f) { return f.train; })) + J.car + J.boat;
    var dur = function (m) { var h = Math.floor(m / 60), r = m % 60; return lang === "ja" ? (h ? h + "時間" : "") + (r ? r + "分" : "") : (h ? h + " h " : "") + (r ? r + " min" : ""); };
    $("#route").innerHTML = '<ul>' + J.from.map(function (f) {
      var seg = function (c, m, n) { return '<span class="' + c + '" style="width:' + (m / max * 100).toFixed(2) + '%"><em>' + n + "</em> <i>" + m + "</i></span>"; };
      return "<li><b>" + t(f.label) + '</b><div class="bar">' + seg("r-train", f.train, t(W.train)) + seg("r-car", J.car, t(W.carLeg)) + seg("r-boat", J.boat, t(W.boatLeg)) + "</div><strong>" + dur(f.train + J.car + J.boat) + "</strong></li>";
    }).join("") + "</ul><p>" + t(W.routeNote) + "</p>";
    var tb = function (cap, heads, rows) { return "<caption>" + cap + "</caption><thead><tr>" + heads.map(function (h) { return '<th scope="col">' + h + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody>"; };
    $("#boatsIn").innerHTML = tb(t(W.boatIn), [t(W.car), t(W.portDep), t(W.islArr)], C.boats.toIsland.map(function (b) { return [b.car, b.dep, b.arr]; }));
    $("#boatsOut").innerHTML = tb(t(W.boatOut), [t(W.islDep), t(W.portArr)], C.boats.fromIsland.map(function (b) { return [b.dep, b.arr]; }));
    var sel = $("#fBoat"), v = sel.value;
    sel.innerHTML = '<option value="">' + t(W.boatUnset) + "</option>" + C.boats.toIsland.map(function (b) { return '<option value="' + b.dep + '">' + fill(t(W.boatOpt), { a: b.dep, b: b.arr }) + "</option>"; }).join("");
    sel.value = v;
  }

  /* ---------- 言語 / Language ---------- */
  function url(k, v) { try { var u = new URL(location.href); u.searchParams.set(k, v); history.replaceState(null, "", u); } catch (e) {} }
  function draw() {
    root.lang = lang; document.title = t(W.title);
    var md = $('meta[name="description"]'); md.content = md.dataset[lang];
    $$("[data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lang === lang); });
    $$("img[data-alt-en]").forEach(function (i) { if (!i.dataset.altJa) i.dataset.altJa = i.alt; i.alt = lang === "en" ? i.dataset.altEn : i.dataset.altJa; });
    drawTide(); drawRooms(); drawDining(); drawEstimate(); drawAccess();
    if (step === 4) drawDone();
    ["#fName", "#fMail"].forEach(function (id) { if ($("#e" + id.slice(2)).textContent) check(id, true); });
    $("#sendErr").textContent = "";
  }
  $$("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.dataset.lang === lang) return;
      /* 見ていた場所を保つ / hold the reading position */
      var mid = $$("main > section").filter(function (s) { var r = s.getBoundingClientRect(); return r.top <= 120 && r.bottom > 120; })[0], was = mid && mid.getBoundingClientRect(), k = mid && (120 - was.top) / was.height;
      lang = b.dataset.lang; try { localStorage.setItem("site-lang", lang); } catch (e) {}
      url("lang", lang); draw();
      if (mid && scrollY > 0) { var r = mid.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top + r.height * k - 120, behavior: "instant" }); }
    });
  });

  /* ---------- 残りの操作 / Everything else ---------- */
  $("#roomSwitch").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; ui.view = +b.dataset.i; drawRooms(); $$("#roomSwitch button")[ui.view].focus({ preventScroll: true }); });
  $("#roomPick").addEventListener("click", function () { S.room = ui.room; goStep(1, true); drawEstimate(); $("#estimate").scrollIntoView(); $("#est-h").focus({ preventScroll: true }); });
  $("#actList").addEventListener("click", function (e) {
    var li = e.target.closest("li"); if (!li) return; var id = li.dataset.id, add = e.target.closest(".act-add");
    ui.act = id; if (add) S.acts[id] = !S.acts[id];
    drawEstimate(); $('#actList [data-id="' + id + '"] ' + (add ? ".act-add" : ".act-name")).focus({ preventScroll: true });
  });
  $("#tideRange").addEventListener("input", moveTide);
  var menu = $(".menu-btn"), setMenu = function (o) { menu.setAttribute("aria-expanded", o); root.classList.toggle("menu-on", o); };
  menu.addEventListener("click", function () { setMenu(menu.getAttribute("aria-expanded") !== "true"); });
  $(".head").addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && root.classList.contains("menu-on")) { setMenu(false); menu.focus(); } });
  matchMedia("(min-width: 1001px)").addEventListener("change", function () { setMenu(false); });
  var head = $(".head"), onScroll = function () { head.classList.toggle("solid", scrollY > 40); };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(drawTide, 120); });

  /* 画面に入った写真をそっと出す / Photos ease in on scroll */
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("seen"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -12% 0px" });
    $$(".story-img, .dining-photo, .island-photo, .access-grid > img").forEach(function (x) { x.classList.add("reveal"); io.observe(x); });
  }

  /* ---------- 始める / Start ---------- */
  var qr = /[?&]room=(\w+)/.exec(location.search);
  if (qr && byId(qr[1])) { ui.room = qr[1]; S.room = qr[1]; }
  ui.season = seasonOf(today).id;
  if (!C.tide.enabled) { $("#tide").hidden = true; $("#slipTide").hidden = true; }
  var now = new Date(Date.now() + JST); $("#tideRange").value = now.getUTCHours() * 60 + now.getUTCMinutes();
  draw();
})();
