/* =========================================================================
   app.js  かご、絞り込み、箱詰め、のし、送料、注文の確認
   お店の設定と商品は products.js にあります。ここは、動きを変えたいときだけ開いてください。

   目次
     1 道具        2 日付と営業日    3 商品と計算    4 かごの保存
     5 のしの紙    6 かご            7 商品の窓      8 トップページ
     9 商品ページ  10 箱を詰める     11 注文         12 店のページ
   ========================================================================= */
(() => {
  "use strict";
  const S = window.STORE;
  const KEY = "ec-cart-v1", DRAFT = "ec-gift-v1", IMG = "./assets/img/";
  const PREFS = "北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県".split(" ");

  /* ------------------------------------------------------------ 1 道具 */
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const yen = n => n.toLocaleString("ja-JP") + "円";
  const hm = m => (m >= 60 ? Math.floor(m / 60) + "時間" : "") + (m % 60 || m < 60 ? (m % 60) + "分" : "");
  const img = (name, alt = "", lazy = true) => `<img src="${IMG}${name}.webp" width="768" height="768" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ""}>`;
  const root = document.documentElement;
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 保存できない設定でも、このページの中では動く */ } },
  };
  // 読み上げソフトへの知らせ
  const live = document.createElement("div");
  live.className = "sr"; live.setAttribute("role", "status"); document.body.append(live);
  const say = t => { live.textContent = ""; setTimeout(() => { live.textContent = t; }, 60); };

  // 画面に重ねる窓。外側を押しても、Esc でも閉じる
  function dialog(cls, label) {
    const d = document.createElement("dialog");
    d.className = cls; d.setAttribute("aria-label", label); document.body.append(d);
    let down = null;
    d.addEventListener("pointerdown", e => { down = e.target; });
    d.addEventListener("click", e => { if ((e.target === d && down === d) || e.target.closest("[data-close]")) d.close(); });
    d.addEventListener("close", () => { if (!$("dialog[open]")) { root.classList.remove("lock"); root.style.paddingRight = ""; } });
    d.present = () => {
      if (d.open) return;
      const bar = innerWidth - root.clientWidth;          // スクロールバーが消えるぶんを足して、後ろの画面を動かさない
      if (bar && !root.classList.contains("lock")) root.style.paddingRight = bar + "px";
      d.showModal(); root.classList.add("lock");
    };
    return d;
  }

  /* ------------------------------------------------------------ 2 日付と営業日
     見る人の端末がどこにあっても日本時間で数える。
     表示の確認には、URLの後ろに ?now=2027-01-14T14:20 のように付ける            */
  const fixed = /[?&]now=(\d{4}-\d\d-\d\dT\d\d:\d\d)/.exec(location.search);
  const now = () => fixed ? new Date(fixed[1] + ":00Z") : new Date(Date.now() + 9 * 3600e3);
  const two = n => String(n).padStart(2, "0");
  const ymd = d => `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`;
  const hhmm = d => `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
  const plus = (d, n) => new Date(d.getTime() + n * 864e5);
  const jday = d => `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${"日月火水木金土"[d.getUTCDay()]}）`;
  const closed = d => S.shop.closedWeekdays.includes(d.getUTCDay()) || S.shop.closedEveryYear.includes(ymd(d).slice(5)) || S.shop.closedDates.includes(ymd(d));

  function shipDay(withNoshi) {
    let d = now();
    if (hhmm(d) > S.shipping.cutoff) d = plus(d, 1);
    while (closed(d)) d = plus(d, 1);
    let n = S.shipping.prepareDays + (withNoshi ? S.shipping.noshiDays : 0);
    while (n > 0) { d = plus(d, 1); if (!closed(d)) n--; }
    return d;
  }
  const zoneOf = pref => S.shipping.zones.find(z => z.prefs.includes(pref)) || null;

  /* ------------------------------------------------------------ 3 商品と計算 */
  const product = id => S.products.find(p => p.id === id);
  const bySku = sku => { for (const p of S.products) for (const v of p.variants) if (v.sku === sku) return { p, v }; return null; };
  const candies = S.products.filter(p => p.cat === "ame");
  const sizeOf = id => S.gift.sizes.find(s => s.id === id);
  const noshiOf = id => S.noshi.find(n => n.id === id);
  const onSale = v => v.stock !== false;
  const firstVariant = p => p.variants.find(onSale) || p.variants[0];
  const tally = cells => candies.map(p => ({ p, n: cells.filter(c => c === p.id).length })).filter(x => x.n);
  const giftMinutes = cells => cells.reduce((s, c) => s + (c ? product(c).minutes * S.gift.perCell : 0), 0);

  // かごの1行を、画面と注文書で使う形にする
  function info(l) {
    if (l.k === "gift") {
      const s = sizeOf(l.size), n = l.noshi && noshiOf(l.noshi.id), pieces = s.cells * S.gift.perCell;
      return {
        name: `詰め合わせ ${s.label}`, price: s.price, tax: 8, bag: l.bag ? S.gift.bag.price : 0,
        spec: `${pieces}粒、${pieces * S.gift.gramPerPiece}g`,
        details: [
          tally(l.cells).map(x => `${x.p.name}${x.n > 1 ? "×" + x.n : ""}`).join("、"),
          n ? `のし: ${l.noshi.title}（${n.knot}、${l.noshi.wrap}）、${l.noshi.name ? `名入れ「${l.noshi.name}」` : "名入れなし"}` : "のしなし",
          l.bag ? `${S.gift.bag.label}付き（+${S.gift.bag.price}円）` : "",
          l.card ? `添え書き「${l.card}」` : "",
        ].filter(Boolean),
      };
    }
    const { p, v } = bySku(l.sku);
    return { name: p.name, price: v.price, tax: p.tax, bag: 0, spec: `${v.v.join("、")}（${v.spec}）`, details: [] };
  }

  // 合計。価格はすべて税込なので、消費税は税率ごとの合計から割り戻す（端数は切り捨て）
  function totals() {
    let s8 = 0, s10 = 0, n = 0;
    cart.lines.forEach(l => {
      const i = info(l); n += l.qty;
      if (i.tax === 8) s8 += i.price * l.qty; else s10 += i.price * l.qty;
      s10 += i.bag * l.qty;
    });
    const sub = s8 + s10, zone = zoneOf(cart.pref), free = !!zone && sub >= zone.free;
    const ship = !zone || !n ? null : free ? 0 : zone.fee, t10 = s10 + (ship || 0);
    return {
      n, sub, zone, free, ship, total: sub + (ship || 0), s8, t10, left: zone ? Math.max(0, zone.free - sub) : null,
      tax8: Math.floor(s8 * 8 / 108), tax10: Math.floor(t10 * 10 / 110),
    };
  }
  const hasNoshi = () => cart.lines.some(l => l.k === "gift" && l.noshi);
  const earliest = () => { const z = zoneOf(cart.pref); return z ? plus(shipDay(hasNoshi()), z.days) : null; };

  /* ------------------------------------------------------------ 4 かごの保存
     3ページで同じかごを使う。商品を消したり箱の形を替えたりしたら、合わない行は読み込み時に捨てる */
  const MAX = 20;
  function readCart() {
    const c = store.get(KEY) || {};
    const lines = (Array.isArray(c.lines) ? c.lines : []).filter(l => {
      if (!l || !(l.qty >= 1)) return false;
      l.qty = Math.min(MAX, Math.floor(l.qty));
      if (l.k === "gift") {
        const s = sizeOf(l.size);
        return !!s && Array.isArray(l.cells) && l.cells.length === s.cells && l.cells.every(x => candies.some(p => p.id === x)) && (!l.noshi || !!noshiOf(l.noshi.id));
      }
      const f = bySku(l.sku); return !!f && onSale(f.v);
    });
    return { lines, pref: zoneOf(c.pref) ? c.pref : "" };
  }
  let cart = readCart();
  const refresh = () => { paintCount(); if (drawer.open) paintCart(); };
  const save = () => { store.set(KEY, cart); refresh(); };
  window.addEventListener("storage", e => { if (e.key === KEY) { cart = readCart(); refresh(); } });
  window.addEventListener("pageshow", e => { if (e.persisted) { cart = readCart(); refresh(); } });

  function addItems(skus, qty = 1) {
    skus.forEach(sku => {
      const l = cart.lines.find(x => x.sku === sku);
      if (l) l.qty = Math.min(MAX, l.qty + qty); else cart.lines.push({ k: "item", sku, qty });
    });
    save(); openCart();
    say(skus.map(s => bySku(s).p.name).join("、") + "をかごに入れました");
  }
  function paintCount() {
    const n = cart.lines.reduce((s, l) => s + l.qty, 0);
    $$("[data-cart-n]").forEach(e => { e.textContent = n; e.classList.toggle("on", n > 0); });
    $$("[data-open-cart]").forEach(b => b.setAttribute("aria-label", `かごを開く。${n}点`));
  }

  /* ------------------------------------------------------------ 5 のしの紙
     写真の上に、表書きと名前を縦書きで組む。長い言葉は字を小さくして収める */
  function paper(n, title, name) {
    const a = Math.min(4.7, 21 / title.length), b = Math.min(3.9, 17 / Math.max(1, name.length));
    return `<div class="paper" role="img" aria-label="${esc(n.knot)}の掛け紙。表書きは${esc(title)}${name ? "、名入れは" + esc(name) : ""}">
      <img src="${IMG}${n.paper}.webp" width="1311" height="705" alt="">
      <span class="paper-title" style="font-size:${a.toFixed(2)}cqw">${esc(title)}</span>
      <span class="paper-name" style="font-size:${b.toFixed(2)}cqw">${esc(name)}</span></div>`;
  }

  /* ------------------------------------------------------------ 6 かご */
  const drawer = dialog("drawer", "かご");
  const prefOptions = cur => `<option value="">選んでください</option>` + PREFS.filter(zoneOf).map(p => `<option${p === cur ? " selected" : ""}>${p}</option>`).join("");
  const STARTER = "KY-09";                 // かごが空のときに勧める品

  function openCart() { paintCart(); drawer.present(); }
  function thumb(l) {
    if (l.k !== "gift") return img(bySku(l.sku).p.image);
    return `<span class="mini" style="--cols:${sizeOf(l.size).cols}">${l.cells.map(c => img(product(c).image)).join("")}</span>`;
  }
  function paintCart() {
    const focus = drawer.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    const scroll = $(".lines", drawer)?.scrollTop || 0, t = totals();
    const top = `<div class="drawer-top"><h2>かご</h2><button class="x" type="button" data-close>閉じる</button></div>`;
    if (!t.n) {
      const s = bySku(STARTER);
      drawer.innerHTML = top + `<div class="empty"><p>かごは空です。</p>
        ${s ? `<p>迷ったら、九つの味がひと粒ずつ入った味見の袋からどうぞ。</p><p><button class="btn" type="button" data-add-sku="${STARTER}">${esc(s.p.name)}をかごへ ${yen(s.v.price)}</button></p>` : ""}
        <p><a class="link" href="./shop.html" data-close>飴を選ぶ</a></p></div>`;
      if (focus) $("[data-close]", drawer).focus();
      return;
    }
    const lines = cart.lines.map((l, i) => {
      const f = info(l);
      return `<li class="line"><div class="line-img">${thumb(l)}</div><div class="line-main">
        <p class="line-name">${esc(f.name)}</p>${[f.spec, ...f.details].map(d => `<p class="line-spec">${esc(d)}</p>`).join("")}
        <div class="line-ctl"><span class="step"><button type="button" data-q="-1" data-i="${i}" data-f="m${i}" aria-label="${esc(f.name)}を1つ減らす"${l.qty <= 1 ? " disabled" : ""}>−</button><b>${l.qty}</b><button type="button" data-q="1" data-i="${i}" data-f="p${i}" aria-label="${esc(f.name)}を1つ増やす"${l.qty >= MAX ? " disabled" : ""}>＋</button></span>
        ${l.k === "gift" ? `<a class="tiny" href="./shop.html?edit=${i}#gift" data-edit="${i}">中身を直す</a>` : ""}<button class="tiny" type="button" data-del="${i}" data-f="d${i}" aria-label="${esc(f.name)}をかごから出す">削除</button></div></div>
        <p class="line-price">${yen((f.price + f.bag) * l.qty)}</p></li>`;
    }).join("");
    const e = earliest(), pct = t.zone ? Math.min(100, t.sub / t.zone.free * 100) : 0;
    drawer.innerHTML = top + `<ul class="lines">${lines}</ul>
      <div class="drawer-sum">
        <label class="pick wide"><span>届け先の都道府県</span><select data-pref data-f="pref">${prefOptions(cart.pref)}</select></label>
        ${t.zone ? `<div class="free"><p>${t.free ? "送料は無料です" : `あと<b>${yen(t.left)}</b>で送料無料`}</p>
          <div class="bar" role="progressbar" aria-label="送料無料までの進み具合" aria-valuemin="0" aria-valuemax="${t.zone.free}" aria-valuenow="${Math.min(t.sub, t.zone.free)}" aria-valuetext="いま${yen(t.sub)}。${yen(t.zone.free)}から送料無料"><i style="width:${pct.toFixed(1)}%"></i></div></div>` : ""}
        <dl class="sums"><div><dt>商品の合計</dt><dd>${yen(t.sub)}</dd></div>
        <div><dt>送料${t.zone ? `（${esc(t.zone.name)}）` : ""}</dt><dd>${t.ship === null ? "都道府県を選ぶと出ます" : t.free ? `<s>${yen(t.zone.fee)}</s> 0円` : yen(t.ship)}</dd></div>
        <div class="big"><dt>お支払い（税込）</dt><dd>${yen(t.sub + (t.ship || 0))}${t.zone ? "" : "<small>と送料</small>"}</dd></div></dl>
        ${e ? `<p class="eta">いちばん早くて、${jday(e)}に届きます${hasNoshi() ? "（のしを掛ける日を含む）" : ""}</p>` : ""}
        <button class="btn full" type="button" data-checkout>${S.checkout.mode === "inquiry" ? "届け先を入力する" : "購入手続きへ進む"}</button>
      </div>`;
    $(".lines", drawer).scrollTop = scroll;
    if (focus) ($(`[data-f="${focus}"]:not(:disabled)`, drawer) || $("[data-close]", drawer)).focus();
  }
  drawer.addEventListener("click", e => {
    const b = e.target.closest("button,a"); if (!b) return;
    if (b.dataset.q) { cart.lines[b.dataset.i].qty += +b.dataset.q; save(); }
    if (b.dataset.del) { const n = info(cart.lines[b.dataset.del]).name; cart.lines.splice(b.dataset.del, 1); save(); say(n + "をかごから出しました"); }
    if (b.dataset.edit && builder) { e.preventDefault(); drawer.close(); loadGift(+b.dataset.edit); }
    if ("checkout" in b.dataset) checkout();
  });
  drawer.addEventListener("change", e => { if ("pref" in e.target.dataset) { cart.pref = e.target.value; save(); } });

  /* ------------------------------------------------------------ 7 商品の窓 */
  const sheet = dialog("sheet", "商品の詳細");
  let pick = null;
  function openProduct(id) {
    const p = product(id); if (!p) return;
    pick = { p, v: [...firstVariant(p).v], qty: 1 };
    sheet.setAttribute("aria-label", p.name);
    sheet.innerHTML = `<button class="x" type="button" data-close>閉じる</button>
      <div class="sheet-photo">${img(p.image, p.name, false)}${p.cat === "ame" ? `<figure>${img("irimono", "", false)}<figcaption>左から小袋、缶、詰め替え。<br>写真は赤紫蘇です。</figcaption></figure>` : ""}</div>
      <div class="sheet-body"><h2>${esc(p.name)}</h2><p>${esc(p.note)}</p>${p.minutes ? `<p class="melt">溶けきるまで、およそ<b>${p.minutes}分</b></p>` : ""}
        <form data-pick></form>
        <dl class="facts small"><div><dt>${p.cat === "utsuwa" ? "素材" : "原材料"}</dt><dd>${esc(p.ingredients)}</dd></div>${p.life ? `<div><dt>賞味期限</dt><dd>${esc(p.life)}</dd></div>` : ""}</dl></div>`;
    paintPick(); sheet.present(); sheet.scrollTop = 0;
  }
  const variantOf = (p, v) => p.variants.find(x => x.v.every((a, i) => a === v[i]));
  function paintPick() {
    const { p, v, qty } = pick, cur = variantOf(p, v), form = $("[data-pick]", sheet);
    const f = form.contains(document.activeElement) ? document.activeElement.id : null;
    form.innerHTML = p.options.map((o, i) => `<fieldset class="opts"><legend>${esc(o.name)}</legend><div>${o.values.map((val, j) => {
      const w = [...v]; w[i] = val; const x = variantOf(p, w), off = !x || !onSale(x);
      return `<label class="opt${off ? " off" : ""}"><input type="radio" name="o${i}" id="o${i}-${j}" value="${esc(val)}"${val === v[i] ? " checked" : ""}><span>${esc(val)}${off ? "<small>売り切れ</small>" : p.options.length === 1 ? `<small>${esc(x.spec)}</small>` : ""}</span></label>`;
    }).join("")}</div></fieldset>`).join("") + `
      <p class="price"><b>${yen(cur.price * qty)}</b><span>税込${qty > 1 ? `、1つ${yen(cur.price)}` : ""}</span>${p.options.length > 1 ? `<span>${esc(cur.spec)}</span>` : ""}</p>
      <div class="buy"><span class="step"><button type="button" id="q-" aria-label="数を減らす"${qty <= 1 ? " disabled" : ""}>−</button><b>${qty}</b><button type="button" id="q+" aria-label="数を増やす"${qty >= MAX ? " disabled" : ""}>＋</button></span>
      <button class="btn" type="submit" id="add"${onSale(cur) ? "" : " disabled"}>${onSale(cur) ? "かごに入れる" : "売り切れです"}</button></div>`;
    if (f) { const el = document.getElementById(f); (el && !el.disabled ? el : $("input:checked", form)).focus(); }
  }
  sheet.addEventListener("change", e => { const m = /^o(\d)$/.exec(e.target.name); if (m) { pick.v[m[1]] = e.target.value; paintPick(); } });
  sheet.addEventListener("click", e => {
    const id = e.target.closest("button")?.id;
    if (id === "q-" || id === "q+") { pick.qty += id === "q+" ? 1 : -1; paintPick(); say(`${pick.qty}点`); }
  });
  sheet.addEventListener("submit", e => { e.preventDefault(); const v = variantOf(pick.p, pick.v); if (onSale(v)) { sheet.close(); addItems([v.sku], pick.qty); } });
  sheet.addEventListener("close", () => { if (/^#p-/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); });

  // どのページでも、data-add-sku のボタンでかごに入り、#p-商品ID のリンクで商品の窓が開く
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-add-sku],[data-open-cart],[data-open-menu],a[href^='#p-']"); if (!b) return;
    if (b.dataset.addSku) addItems(b.dataset.addSku.split(","));
    else if ("openCart" in b.dataset) openCart();
    else if ("openMenu" in b.dataset) openMenu();
    else { e.preventDefault(); const h = b.getAttribute("href"); history.replaceState(null, "", h); openProduct(h.slice(3)); }
  });

  const menu = dialog("menu", "メニュー");
  function openMenu() {
    menu.innerHTML = `<div class="drawer-top"><h2>メニュー</h2><button class="x" type="button" data-close>閉じる</button></div><nav aria-label="メニュー">${$(".nav").innerHTML}<a href="./index.html#noshi">のしの選び方</a><a href="./story.html#faq">よくある質問</a><a href="./story.html#law">特定商取引法に基づく表記</a></nav>`;
    $$("nav a", menu).forEach(a => a.setAttribute("data-close", ""));
    menu.present();
  }

  /* ------------------------------------------------------------ 8 トップページ */
  // 表紙の「何時何分まで」。全部の味の平均の分を、いまの時刻に足す
  const clock = $("[data-clock]");
  if (clock) {
    const avg = Math.round(candies.reduce((s, p) => s + p.minutes, 0) / candies.length);
    const tick = () => { const d = new Date(now().getTime() + avg * 6e4); $("[data-clock-end]").textContent = `${d.getUTCHours()}時${two(d.getUTCMinutes())}分`; clock.hidden = false; };
    tick(); setInterval(tick, 5000);
  }
  // 分ごとの列に飴を積む
  const shelf = $("[data-shelf]");
  if (shelf) {
    const mins = candies.map(p => p.minutes), cols = [];
    for (let m = Math.min(...mins); m <= Math.max(...mins); m++) cols.push({ m, list: candies.filter(p => p.minutes === m) });
    // 左の二列がいちばん高い列より低ければ、見出しをその上の空きに置く
    if (Math.max(cols[0].list.length, cols[1]?.list.length || 0) < Math.max(...cols.map(c => c.list.length))) shelf.classList.add("inset");
    const el = document.createElement("div"); el.className = "cols"; el.style.setProperty("--n", cols.length);
    el.innerHTML = cols.map(c => `<section class="col" aria-label="${c.m}分で溶ける飴"><h3>${c.m}<span>分</span></h3><ul>${c.list.map(p => {
      const v = firstVariant(p);
      return `<li class="bit"><a href="./shop.html#p-${p.id}">${img(p.image)}<span>${esc(p.name)}</span></a><button class="add" type="button" data-add-sku="${v.sku}" aria-label="${esc(p.name)}の${esc(v.v[0])}をかごに入れる。${yen(v.price)}">${yen(v.price)}<i aria-hidden="true">＋</i></button></li>`;
    }).join("")}</ul></section>`).join("");
    shelf.append(el);
  }
  // 季節の棚。products.js で season を書いた商品が並ぶ
  const season = $("[data-season]");
  if (season) {
    const list = S.products.filter(p => p.season), vs = list.map(firstVariant);
    season.innerHTML = list.map((p, i) => `<li><a class="row-img" href="./shop.html#p-${p.id}" tabindex="-1" aria-hidden="true">${img(p.image)}</a><div><h3><a href="./shop.html#p-${p.id}">${esc(p.name)}</a><small>${esc(p.season)}</small></h3><p>${esc(p.note)}</p></div><button class="btn-line" type="button" data-add-sku="${vs[i].sku}" aria-label="${esc(p.name)}の${esc(vs[i].v[0])}をかごに入れる。${yen(vs[i].price)}">${esc(vs[i].v[0])} ${yen(vs[i].price)}</button></li>`).join("");
    const all = $("[data-season-all]");
    all.dataset.addSku = vs.map(v => v.sku).join(",");
    all.textContent = `${list.length}つともかごへ ${yen(vs.reduce((s, v) => s + v.price, 0))}`; all.hidden = !list.length;
    if (!list.length) $("#season").hidden = true;
  }
  // のしの選び方
  const guide = $("[data-guide]");
  if (guide) {
    guide.innerHTML = S.noshi.map((n, i) => `<label><input type="radio" name="guide" value="${n.id}"${i ? "" : " checked"}><span>${esc(n.label)}</span></label>`).join("");
    const show = id => {
      const n = noshiOf(id);
      $("[data-guide-paper]").innerHTML = paper(n, n.titles[0], n.sample);
      $("[data-guide-note]").innerHTML = `<dl class="facts"><div><dt>水引</dt><dd>${esc(n.knot)}。${esc(n.why)}</dd></div><div><dt>表書き</dt><dd>${n.titles.map(esc).join("、")}</dd></div><div><dt>名入れ</dt><dd>${esc(n.nameHint)}</dd></div></dl><a class="btn" href="./shop.html?noshi=${n.id}#gift">こののしで箱を詰める</a>`;
    };
    guide.addEventListener("change", e => show(e.target.value));
    show(S.noshi[0].id);
  }

  /* ------------------------------------------------------------ 9 商品ページ
     選んだ条件はURLに残すので、そのまま人に送れる */
  const grid = $("[data-grid]");
  function setQuery(pairs) {
    const u = new URLSearchParams(location.search);
    Object.entries(pairs).forEach(([k, v]) => v ? u.set(k, v) : u.delete(k));
    const s = u.toString().replace(/%3A/g, ":");
    history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash);
  }
  if (grid) {
    const form = $("[data-filters]"), q = new URLSearchParams(location.search);
    const cats = [{ id: "", label: "すべて" }, ...S.categories.filter(c => S.products.some(p => p.cat === c.id))];
    $("[data-cats]").innerHTML = cats.map(c => `<label><input type="radio" name="cat" value="${c.id}"><span>${esc(c.label)}</span></label>`).join("");
    const setForm = (cat, max, sort) => {
      const r = $$("[name=cat]", form); (r.find(x => x.value === cat) || r[0]).checked = true;
      form.max.value = max; if (form.max.selectedIndex < 0) form.max.value = "";
      form.sort.value = sort; if (form.sort.selectedIndex < 0) form.sort.value = "";
    };
    const low = p => Math.min(...(p.variants.some(onSale) ? p.variants.filter(onSale) : p.variants).map(v => v.price));
    const paint = () => {
      const cat = $("[name=cat]:checked", form).value, max = form.max.value, sort = form.sort.value;
      const list = S.products.filter(p => (!cat || p.cat === cat) && low(p) <= (+max || Infinity));
      if (!sort) list.sort((a, b) => (a.minutes || 99) - (b.minutes || 99));
      if (sort === "long") list.sort((a, b) => (b.minutes || 0) - (a.minutes || 0));
      if (sort === "low") list.sort((a, b) => low(a) - low(b));
      if (sort === "high") list.sort((a, b) => low(b) - low(a));
      grid.innerHTML = list.map(p => `<li class="card"><a href="#p-${p.id}">${img(p.image)}<h2>${esc(p.name)}</h2><p>${esc(p.note)}</p>
        <p class="card-foot"><b>${yen(low(p))}${p.variants.some(v => onSale(v) && v.price > low(p)) ? "から" : ""}</b><span>${p.minutes ? `溶けるまで${p.minutes}分` : esc(p.options.map(o => o.name).join("と")) + "を選べます"}</span>${p.season ? `<span>${esc(p.season)}</span>` : ""}</p></a></li>`).join("");
      $("[data-none]").hidden = !!list.length;
      $("[data-count]").textContent = `${list.length}点の商品`;
      setQuery({ cat, max, sort });
    };
    form.addEventListener("change", paint); form.addEventListener("submit", e => e.preventDefault());
    $("[data-reset]").addEventListener("click", () => { setForm("", "", ""); paint(); $("[name=cat]:checked", form).focus(); });
    setForm(q.get("cat") || "", q.get("max") || "", q.get("sort") || ""); paint();
    const byHash = () => { const m = /^#p-(.+)$/.exec(location.hash); if (m) openProduct(m[1]); };
    window.addEventListener("hashchange", byHash); byHash();
  }

  /* ------------------------------------------------------------ 10 箱を詰める */
  const builder = $("[data-builder]");
  let loadGift = () => {};
  if (builder) {
    const blank = () => { const s = S.gift.sizes[1] || S.gift.sizes[0]; return { size: s.id, cells: Array(s.cells).fill(null), noshi: null, bag: false, card: "", edit: -1 }; };
    let box = blank();
    // 途中の箱は保存しておき、ページを移っても続きから詰められる
    const d = store.get(DRAFT);
    if (d && sizeOf(d.size) && Array.isArray(d.cells) && d.cells.length === sizeOf(d.size).cells) {
      box = { ...box, size: d.size, cells: d.cells.map(c => candies.some(p => p.id === c) ? c : null), bag: !!d.bag, card: String(d.card || "").slice(0, S.gift.cardMax) };
      if (d.noshi && noshiOf(d.noshi.id)?.titles.includes(d.noshi.title)) box.noshi = d.noshi;
    }
    const saveDraft = () => { if (box.edit < 0) store.set(DRAFT, box); };
    const setNoshi = id => { const n = noshiOf(id); box.noshi = n ? { id, title: n.titles[0], name: box.noshi?.name || "", wrap: id === "aisatsu" ? "外のし" : box.noshi?.wrap || "内のし" } : null; };
    const q = new URLSearchParams(location.search);
    if (noshiOf(q.get("noshi"))) setNoshi(q.get("noshi"));

    builder.innerHTML = `
      <div class="box-side">
        <fieldset class="seg sizes"><legend class="sr">箱の大きさ</legend><div>${S.gift.sizes.map(s => `<label><input type="radio" name="size" value="${s.id}"><span>${esc(s.label)}<small>${yen(s.price)}</small></span></label>`).join("")}</div></fieldset>
        <div class="box" data-box role="group" aria-label="箱の中身"></div>
        <div class="time"><p data-time></p><div class="strip" data-strip aria-hidden="true"></div></div>
      </div>
      <div class="box-ctl">
        <section><h3>味を選ぶ</h3><div class="palette" data-palette>${candies.map(p => `<button type="button" data-put="${p.id}">${img(p.image)}<span>${esc(p.name)}<small>${p.minutes}分</small></span><b data-c="${p.id}"></b></button>`).join("")}</div>
          <p class="tools"><button class="btn-line" type="button" data-fill>残りをおまかせで埋める</button><button class="link" type="button" data-clear>箱を空にする</button></p></section>
        <section><h3>のしを掛ける</h3><label class="pick wide"><span>用途</span><select data-noshi><option value="">のしを掛けない</option>${S.noshi.map(n => `<option value="${n.id}">${esc(n.label)}</option>`).join("")}</select></label><div data-noshi-body></div></section>
        <section><h3>添えるもの</h3>
          <label class="check"><input type="checkbox" data-bag><span>${esc(S.gift.bag.label)}を付ける（1枚${yen(S.gift.bag.price)}）</span></label>
          <label class="field"><span>添え書きのカード（無料、${S.gift.cardMax}字まで）</span><textarea rows="2" maxlength="${S.gift.cardMax}" data-card></textarea></label></section>
        <div class="box-buy"><p class="price"><b data-box-price></b><span data-box-spec></span></p><p class="err" data-box-err role="alert"></p><button class="btn" type="button" data-box-add></button></div>
      </div>`;
    const err = $("[data-box-err]", builder), frame = $("[data-box]", builder);

    const paintBox = pop => {
      const s = sizeOf(box.size), had = frame.contains(document.activeElement) ? document.activeElement.dataset.cell : null;
      const n = box.cells.filter(Boolean).length, full = n === s.cells, pieces = s.cells * S.gift.perCell;
      frame.style.setProperty("--cols", s.cols);
      frame.innerHTML = box.cells.map((c, i) => c
        ? `<button type="button" data-cell="${i}" class="full${pop === i || pop === "all" ? " pop" : ""}" aria-label="${i + 1}マス目、${esc(product(c).name)}。押すと取り出します">${img(product(c).image, "", false)}<span>${esc(product(c).name)}</span></button>`
        : `<button type="button" data-cell="${i}" aria-label="${i + 1}マス目、空き" disabled></button>`).join("");
      if (had != null) ($(`[data-cell="${had}"]:not(:disabled)`, frame) || $("[data-put]", builder)).focus();
      $("[data-time]", builder).innerHTML = n ? `溶けきるまで、ぜんぶで<b>${hm(giftMinutes(box.cells))}</b>` : "味を選ぶと、なめ終わるまでの時間が出ます。";
      $("[data-strip]", builder).innerHTML = box.cells.filter(Boolean).map(c => `<i style="flex:${product(c).minutes};background:${product(c).color}"></i>`).join("") + (full ? "" : `<i class="rest" style="flex:${(s.cells - n) * 7}"></i>`);
      const cnt = Object.fromEntries(tally(box.cells).map(x => [x.p.id, x.n]));
      $$("[data-c]", builder).forEach(e => { e.textContent = cnt[e.dataset.c] || ""; });
      $$("[data-put]", builder).forEach(e => e.setAttribute("aria-disabled", full));
      $("[data-fill]", builder).disabled = full; $("[data-clear]", builder).hidden = !n;
      $$("[name=size]", builder).forEach(r => { r.checked = r.value === box.size; });
      $("[data-box-price]", builder).textContent = yen(s.price + (box.bag ? S.gift.bag.price : 0));
      $("[data-box-spec]", builder).textContent = `税込、${pieces}粒（${pieces * S.gift.gramPerPiece}g）`;
      $("[data-box-add]", builder).textContent = box.edit >= 0 ? "かごの中身を直す" : "この箱をかごに入れる";
      if (full) err.textContent = "";
      saveDraft();
    };
    const paintPaper = () => { $("[data-paper]", builder).innerHTML = paper(noshiOf(box.noshi.id), box.noshi.title, box.noshi.name.trim()); saveDraft(); };
    const paintNoshi = () => {
      const el = $("[data-noshi-body]", builder), n = box.noshi && noshiOf(box.noshi.id);
      $("[data-noshi]", builder).value = n ? n.id : "";
      if (!n) { el.innerHTML = ""; saveDraft(); return; }
      el.innerHTML = `<div data-paper></div><p class="small">${esc(n.why)}</p>
        <fieldset class="opts"><legend>表書き</legend><div>${n.titles.map(t => `<label class="opt"><input type="radio" name="title" value="${esc(t)}"${t === box.noshi.title ? " checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div></fieldset>
        <label class="field"><span>名入れ（${S.gift.nameMax}字まで、空欄なら入れません）</span><input type="text" maxlength="${S.gift.nameMax}" value="${esc(box.noshi.name)}" placeholder="例: ${esc(n.sample)}" data-name autocomplete="off"></label>
        <fieldset class="opts"><legend>掛け方</legend><div>${[["内のし", "包装紙の内側。宅配で送るとき"], ["外のし", "包装紙の外側。手渡しするとき"]].map(([w, t]) => `<label class="opt"><input type="radio" name="wrap" value="${w}"${w === box.noshi.wrap ? " checked" : ""}><span>${w}<small>${t}</small></span></label>`).join("")}</div></fieldset>`;
      paintPaper();
    };
    const paintAll = () => { $("[data-bag]", builder).checked = box.bag; $("[data-card]", builder).value = box.card; err.textContent = ""; paintNoshi(); paintBox(); };

    builder.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.put) {
        const i = box.cells.indexOf(null);
        if (i < 0) { err.textContent = "箱はいっぱいです。替えたいマスを押すと取り出せます。"; return; }
        err.textContent = ""; box.cells[i] = b.dataset.put; paintBox(i);
        const left = box.cells.filter(c => !c).length;
        say(`${product(b.dataset.put).name}を入れました。${left ? `あと${left}マス` : "箱がいっぱいになりました"}`);
      }
      if (b.dataset.cell) { const n = product(box.cells[b.dataset.cell]).name; err.textContent = ""; box.cells[b.dataset.cell] = null; paintBox(); say(n + "を取り出しました"); }
      if ("fill" in b.dataset) {                       // 数の少ない味から順に足す
        const c = Object.fromEntries(candies.map(p => [p.id, box.cells.filter(x => x === p.id).length]));
        box.cells = box.cells.map(x => { if (x) return x; const p = candies.reduce((a, z) => c[z.id] < c[a.id] ? z : a); c[p.id]++; return p.id; });
        paintBox("all"); say("箱がいっぱいになりました");
      }
      if ("clear" in b.dataset) { box.cells = box.cells.map(() => null); err.textContent = ""; paintBox(); $("[data-put]", builder).focus(); }
      if ("boxAdd" in b.dataset) {
        const left = box.cells.filter(c => !c).length;
        if (left) { err.textContent = `あと${left}マス空いています。味を選ぶか、「残りをおまかせで埋める」を押してください。`; return; }
        const line = { k: "gift", size: box.size, cells: [...box.cells], noshi: box.noshi ? { ...box.noshi, name: box.noshi.name.trim() } : null, bag: box.bag, card: box.card.trim(), qty: 1 };
        const old = cart.lines[box.edit];
        if (old?.k === "gift") { line.qty = old.qty; cart.lines[box.edit] = line; } else cart.lines.push(line);
        box = blank(); setQuery({ edit: "", noshi: "" }); paintAll(); save(); openCart(); say("詰め合わせをかごに入れました");
      }
    });
    builder.addEventListener("change", e => {
      const t = e.target;
      if (t.name === "size") {
        const s = sizeOf(t.value), had = box.cells.filter(Boolean), keep = had.slice(0, s.cells);
        box.size = s.id; box.cells = keep.concat(Array(s.cells - keep.length).fill(null)); paintBox();
        err.textContent = had.length > keep.length ? `箱が小さくなったので、${had.length - keep.length}マスを取り出しました。` : "";
      }
      if ("noshi" in t.dataset) { setNoshi(t.value); paintNoshi(); }
      if (t.name === "title") { box.noshi.title = t.value; paintPaper(); }
      if (t.name === "wrap") { box.noshi.wrap = t.value; saveDraft(); }
      if ("bag" in t.dataset) { box.bag = t.checked; paintBox(); }
    });
    builder.addEventListener("input", e => {
      if ("name" in e.target.dataset) { box.noshi.name = e.target.value; paintPaper(); }
      if ("card" in e.target.dataset) { box.card = e.target.value; saveDraft(); }
    });
    loadGift = i => {
      const l = cart.lines[i]; if (l?.k !== "gift") return;
      box = { size: l.size, cells: [...l.cells], noshi: l.noshi ? { ...l.noshi } : null, bag: l.bag, card: l.card || "", edit: i };
      paintAll(); $("#gift").scrollIntoView();
    };
    paintAll();
    if (q.has("edit")) loadGift(+q.get("edit"));
  }

  /* ------------------------------------------------------------ 11 注文
     申し込み（inquiry）では、入力 → 最終確認 → 控え の順に進む。
     最終確認には、特定商取引法が求める 分量、価格、支払、引渡、申込期間、撤回 を全部出す */
  const order = dialog("order", "ご注文");
  let form = {};
  function checkout() {
    const m = S.checkout.mode;
    if (m === "shopify") {
      const ids = [], miss = [], put = (x, name, qty) => x.shopify ? ids.push(`${x.shopify}:${qty}`) : miss.push(name);
      cart.lines.forEach(l => {
        put(l.k === "gift" ? sizeOf(l.size) : bySku(l.sku).v, info(l).name, l.qty);
        if (l.bag) put(S.gift.bag, S.gift.bag.label, l.qty);
      });
      if (miss.length || !S.checkout.shopifyDomain) { console.error("Shopify の設定が足りません:", miss.join("、") || "shopifyDomain"); alert(`ただいま購入手続きへ進めません。お電話でご注文ください。\n${S.shop.tel}`); return; }
      const note = cart.lines.filter(l => l.k === "gift").map(l => { const f = info(l); return `${f.name} ×${l.qty}\n${f.details.join("\n")}`; }).join("\n\n");
      location.href = `https://${S.checkout.shopifyDomain}/cart/${ids.join(",")}${note ? "?note=" + encodeURIComponent(note) : ""}`; return;
    }
    if (m === "link" && S.checkout.url) { location.href = S.checkout.url; return; }
    drawer.close();
    form = { to: "self", pay: S.checkout.payments[0].id, date: "", time: S.shipping.times[0], ...form, pref: cart.pref };
    paintForm(); order.present(); order.scrollTop = 0;
  }
  const head = t => `<div class="order-top"><h2 tabindex="-1">${t}</h2><button class="x" type="button" data-close>閉じる</button></div>`;
  function summary() {
    const t = totals(), e = earliest();
    return `<aside class="order-side"><h3>ご注文の内容</h3><ul>${cart.lines.map(l => { const f = info(l); return `<li><span>${esc(f.name)}<small>${esc(f.spec)}、${l.qty}点</small></span><b>${yen((f.price + f.bag) * l.qty)}</b></li>`; }).join("")}</ul>
      <dl class="sums"><div><dt>商品の合計</dt><dd>${yen(t.sub)}</dd></div><div><dt>送料</dt><dd>${t.ship === null ? "都道府県を選ぶと出ます" : yen(t.ship)}</dd></div><div class="big"><dt>お支払い（税込）</dt><dd>${yen(t.total)}${t.zone ? "" : "<small>と送料</small>"}</dd></div></dl>${e ? `<p class="eta">いちばん早くて、${jday(e)}に届きます</p>` : ""}</aside>`;
  }
  const half = v => String(v || "").replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[^\d]/g, "");
  const zip = v => half(v).replace(/(\d{3})(\d{4})/, "$1-$2");
  const telOk = v => /^0\d{9,10}$/.test(half(v));
  const RULES = {
    name: [v => v.trim(), "お名前を入力してください"],
    mail: [v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), "name@example.com の形で入力してください"],
    tel: [telOk, "市外局番から、10桁か11桁で入力してください"],
    toName: [v => form.to === "self" || v.trim(), "届け先のお名前を入力してください"],
    toTel: [v => form.to === "self" || telOk(v), "市外局番から、10桁か11桁で入力してください"],
    zip: [v => /^\d{7}$/.test(half(v)), "7桁の数字で入力してください"],
    pref: [v => !!zoneOf(v), "都道府県を選んでください"],
    addr: [v => v.trim().length >= 4, "市区町村から番地までを入力してください"],
  };
  const errText = (n, err) => err[n] ? `<small class="err" id="e-${n}">${err[n]}</small>` : "";
  const errAttr = (n, err) => err[n] ? ` aria-invalid="true" aria-describedby="e-${n}"` : "";
  const fld = (n, label, attrs, err) => `<label class="field"><span>${label}</span><input name="${n}" value="${esc(form[n])}" ${attrs}${errAttr(n, err)}>${errText(n, err)}</label>`;
  function dates() {
    const e = earliest(); if (!e) { form.date = ""; return `<option value="">都道府県を選ぶと出ます</option>`; }
    const list = Array.from({ length: 14 }, (_, i) => plus(e, i));
    if (!list.some(d => ymd(d) === form.date)) form.date = "";
    return `<option value="">いちばん早い日</option>` + list.map(d => `<option value="${ymd(d)}"${form.date === ymd(d) ? " selected" : ""}>${jday(d)}</option>`).join("");
  }
  function paintForm(err = {}) {
    const other = form.to === "other", n = Object.keys(err).length;
    order.innerHTML = head("届け先の入力") + `<div class="order-grid"><form novalidate data-form>
      ${n ? `<p class="err sum" role="alert">${n}か所、入力を確かめてください。</p>` : ""}
      <fieldset><legend>ご注文の方</legend>
        ${fld("name", "お名前", 'autocomplete="name"', err)}
        <div class="two">${fld("mail", "メールアドレス", 'type="email" autocomplete="email"', err)}${fld("tel", "電話番号", 'type="tel" autocomplete="tel"', err)}</div></fieldset>
      <fieldset><legend>届け先</legend>
        <div class="opts"><div>${[["self", "自分に届ける"], ["other", "相手の方に届ける"]].map(([v, t]) => `<label class="opt"><input type="radio" name="to" value="${v}"${form.to === v ? " checked" : ""}><span>${t}</span></label>`).join("")}</div></div>
        ${other ? `<div class="two">${fld("toName", "届け先のお名前", 'autocomplete="off"', err)}${fld("toTel", "届け先の電話番号", 'type="tel" autocomplete="off"', err)}</div>` : ""}
        <div class="two">${fld("zip", "郵便番号", `inputmode="numeric" autocomplete="${other ? "off" : "postal-code"}"`, err)}
        <label class="field"><span>都道府県</span><select name="pref"${errAttr("pref", err)}>${prefOptions(form.pref)}</select>${errText("pref", err)}</label></div>
        ${fld("addr", "市区町村、番地、建物名", `autocomplete="${other ? "off" : "street-address"}"`, err)}
        <div class="two"><label class="field"><span>お届けの日</span><select name="date">${dates()}</select></label>
        <label class="field"><span>時間帯</span><select name="time">${S.shipping.times.map(t => `<option${t === form.time ? " selected" : ""}>${t}</option>`).join("")}</select></label></div></fieldset>
      <fieldset><legend>お支払い</legend><div class="opts stack"><div>${S.checkout.payments.map(p => `<label class="opt"><input type="radio" name="pay" value="${p.id}"${form.pay === p.id ? " checked" : ""}><span>${esc(p.label)}<small>${esc(p.when)}</small></span></label>`).join("")}</div></div>
        <label class="field"><span>ご要望（任意）</span><textarea name="memo" rows="2" maxlength="300">${esc(form.memo)}</textarea></label></fieldset>
      <button class="btn full" type="submit">内容を確認する</button></form><div data-side>${summary()}</div></div>`;
  }
  const readForm = () => { new FormData($("[data-form]", order)).forEach((v, k) => { form[k] = v; }); };
  order.addEventListener("change", e => {
    if (!e.target.closest("[data-form]")) return;
    readForm();
    if (e.target.name === "pref") { cart.pref = form.pref; save(); $("[name=date]", order).innerHTML = dates(); $("[data-side]", order).innerHTML = summary(); }
    if (e.target.name === "to") { paintForm(); $(`[name=to][value=${form.to}]`, order).focus(); }
  });
  // 直した項目の知らせは、その場で消す
  order.addEventListener("input", e => {
    const n = e.target.name; if (!e.target.matches("[aria-invalid]")) return;
    readForm();
    if (RULES[n][0](form[n] || "")) { e.target.removeAttribute("aria-invalid"); e.target.removeAttribute("aria-describedby"); $(`#e-${n}`, order)?.remove(); if (!$("[aria-invalid]", order)) $(".err.sum", order)?.remove(); }
  });
  order.addEventListener("submit", e => {
    e.preventDefault(); readForm();
    const err = {};
    for (const [k, [ok, msg]] of Object.entries(RULES)) if (!ok(form[k] || "")) err[k] = msg;
    if (Object.keys(err).length) { paintForm(err); $("[aria-invalid]", order).focus(); return; }
    paintConfirm();
  });

  // 最終確認と控えで使う内容。文言はここだけにある
  function review() {
    const t = totals(), ship = shipDay(hasNoshi()), memo = (form.memo || "").trim();
    const day = form.date ? jday(new Date(form.date + "T00:00Z")) : jday(plus(ship, t.zone.days));
    // 届く日を先にしたときは、間に合う日まで発送を遅らせる
    let out = form.date ? plus(new Date(form.date + "T00:00Z"), -t.zone.days) : ship;
    while (closed(out)) out = plus(out, -1);
    return {
      t, memo, pay: S.checkout.payments.find(p => p.id === form.pay),
      items: cart.lines.map(l => { const f = info(l); return { ...f, qty: l.qty, sum: (f.price + f.bag) * l.qty }; }),
      who: `${form.name.trim()} 様\n${form.mail.trim()}\n${half(form.tel)}`,
      dest: `〒${zip(form.zip)} ${form.pref}${form.addr.trim()}\n${form.to === "other" ? `${form.toName.trim()} 様\n${half(form.toTel)}` : `${form.name.trim()} 様`}`,
      when: `${day}${form.time !== S.shipping.times[0] ? "、" + form.time : ""}にお届け（${jday(out)}までに発送）${form.pay === "bank" ? "。入金を確かめた日によって、遅くなることがあります" : ""}`,
      term: "期限はありません。申し込みの後、1営業日以内に注文確定メールをお送りします。",
      cancel: `発送の前日${S.shop.close}まで、お電話（${S.shop.tel}）かメール（${S.shop.mail}）で取り消せます。食品のため、発送の後はお客さまのご都合による返品をお受けできません。割れ、溶け、品違いは、到着から8日以内にご連絡ください。`,
    };
  }
  const br = s => esc(s).replace(/\n/g, "<br>");
  function paintConfirm(failed) {
    const r = review(), t = r.t, row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    order.innerHTML = head("最終確認") + `<div class="confirm">
      ${failed ? `<p class="err sum" role="alert">送信できませんでした。通信の状態を確かめて、もう一度押してください。続くときは ${S.shop.tel} へお電話ください。</p>` : ""}
      <h3>ご注文の品と数</h3><ul class="confirm-items">${r.items.map(p => `<li><span><b>${esc(p.name)}</b>${[p.spec, ...p.details].map(d => `<small>${esc(d)}</small>`).join("")}</span><i>${p.qty}点</i><b>${yen(p.sum)}</b></li>`).join("")}</ul>
      <dl class="sums"><div><dt>商品の合計</dt><dd>${yen(t.sub)}</dd></div><div><dt>送料（${esc(t.zone.name)}）</dt><dd>${yen(t.ship)}</dd></div><div class="big"><dt>お支払いの総額（税込）</dt><dd>${yen(t.total)}</dd></div>
        <div class="tax"><dt>8%対象</dt><dd>${yen(t.s8)}（うち消費税${yen(t.tax8)}）</dd></div><div class="tax"><dt>10%対象</dt><dd>${yen(t.t10)}（うち消費税${yen(t.tax10)}）</dd></div></dl>
      <dl class="facts">${row("お支払い", `${esc(r.pay.label)}。${esc(r.pay.when)}`)}${row("お届け", esc(r.when))}${row("届け先", br(r.dest))}${row("ご注文の方", br(r.who))}${r.memo ? row("ご要望", br(r.memo)) : ""}${row("申し込みの期限", r.term)}${row("取り消しと返品", esc(r.cancel))}</dl>
      <div class="order-btns"><button class="btn-line" type="button" data-back>入力に戻る</button><button class="btn" type="button" data-send>この内容で注文を申し込む</button></div></div>`;
    order.scrollTop = 0; $("h2", order).focus();
  }
  function receipt() {
    const r = review(), t = r.t;
    return [
      `${S.shop.name} ご注文の控え（${ymd(now())} ${hhmm(now())}）`, "",
      ...r.items.flatMap(p => [`${p.name}　${p.qty}点　${yen(p.sum)}`, ...[p.spec, ...p.details].map(d => "　" + d)]), "",
      `商品の合計　${yen(t.sub)}`, `送料　${yen(t.ship)}`, `お支払いの総額　${yen(t.total)}（税込）`,
      `　8%対象 ${yen(t.s8)}（うち消費税${yen(t.tax8)}）`, `　10%対象 ${yen(t.t10)}（うち消費税${yen(t.tax10)}）`,
      ...(S.shop.invoiceNo ? [`　登録番号 ${S.shop.invoiceNo}`] : []), "",
      `お支払い　${r.pay.label}`, `お届け　${r.when}`, ...(r.memo ? [`ご要望　${r.memo}`] : []), "", "届け先", r.dest, "", "ご注文の方", r.who,
    ].join("\n");
  }
  async function send(btn) {
    const text = receipt(), t = totals(), url = S.checkout.endpoint;
    if (url) {
      btn.disabled = true; btn.textContent = "送信しています";
      try {
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ text, customer: form, cart: cart.lines, totals: { goods: t.sub, shipping: t.ship, total: t.total } }) });
        if (!res.ok) throw new Error(res.status);
      } catch { paintConfirm(true); return; }
      cart.lines = []; save();
    }
    order.innerHTML = head(url ? "ご注文を受け付けました" : "ご注文の控え") + `<div class="done">
      <p>${url ? "1営業日以内に、注文確定メールをお送りします。" : "この画面は見本です。注文は送信していません。"}</p>
      <pre tabindex="0" aria-label="ご注文の控え">${esc(text)}</pre>
      <div class="order-btns"><button class="btn-line" type="button" data-copy>控えをコピーする</button><button class="btn-line" type="button" data-print>印刷する</button><button class="btn" type="button" data-close>買いものに戻る</button></div></div>`;
    order.scrollTop = 0; $("h2", order).focus();
  }
  order.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if ("back" in b.dataset) { paintForm(); order.scrollTop = 0; $("h2", order).focus(); }
    if ("send" in b.dataset) send(b);
    if ("print" in b.dataset) window.print();
    if ("copy" in b.dataset) {
      const pre = $("pre", order);
      try { await navigator.clipboard.writeText(pre.textContent); } catch { getSelection().selectAllChildren(pre); document.execCommand("copy"); }
      b.textContent = "コピーしました"; say("控えをコピーしました");
    }
  });

  /* ------------------------------------------------------------ 12 店のページと、送料の表 */
  $$("[data-zones]").forEach(e => {
    e.innerHTML = `<table class="zones"><thead><tr><th scope="col">届け先</th><th scope="col">送料</th><th scope="col">無料になる額</th><th scope="col">発送から</th></tr></thead><tbody>${S.shipping.zones.map(z => `<tr><th scope="row">${esc(z.name)}</th><td>${yen(z.fee)}</td><td>${yen(z.free)}〜</td><td>${z.days === 1 ? "翌日" : z.days + "日後"}</td></tr>`).join("")}</tbody></table>`;
  });
  const today = $("[data-today]");
  if (today) {
    const d = now(), t = hhmm(d), off = closed(d), o = S.shop.open, c = S.shop.close;
    let n = plus(d, 1); while (closed(n)) n = plus(n, 1);
    const next = `次は${ymd(n) === ymd(plus(d, 1)) ? "明日" : jday(n) + "の"}${o}に開きます`;
    const [a, b] = off ? ["今日はお休みです", next] : t < o ? [`今日は${o}に開きます`, `${c}まで`] : t < c ? ["ただいま営業中です", `今日は${c}まで`] : ["今日の営業は終わりました", next];
    today.innerHTML = `<b>${a}</b><span>${b}</span>`;
  }

  // 制作見本の配色の切り替え。フッターの見本の div を消せば、ここは動かない
  const themes = $("[data-themes]");
  if (themes) {
    const mark = () => $$("button", themes).forEach(b => b.setAttribute("aria-pressed", (root.dataset.theme || "") === b.dataset.themeSet));
    themes.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const t = b.dataset.themeSet;
      if (t) root.dataset.theme = t; else delete root.dataset.theme;
      try { t ? localStorage.setItem("ec-theme", t) : localStorage.removeItem("ec-theme"); } catch { /* 保存できなくても切り替わる */ }
      mark();
    });
    mark();
  }
  paintCount();
  // 商品や表を書き込んで高さが決まった後に、#gift や #law の位置へ合わせ直す
  if (/^#(?!p-)[\w-]+$/.test(location.hash)) requestAnimationFrame(() => $(location.hash)?.scrollIntoView());
})();
