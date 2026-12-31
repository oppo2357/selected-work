/*
  app.js: the form, the paper and saving.

  One document is a plain object (see blank()). Typing changes that object,
  then draw() rebuilds the paper from it. Nothing is sent over the network.

  Sections: helpers / documents / storage / paper / form / checks / library / start
*/
(function () {
  'use strict';

  var Calc = window.HikaeCalc, Presets = window.HikaePresets, T = window.HikaeStrings;
  var KEY = 'hikae.v1';
  var TYPES = { ja: ['quote', 'invoice', 'delivery'], en: ['quote', 'invoice', 'receipt'] };
  var TERMS = {
    ja: { quote: ['d14', 'd30', 'custom'], invoice: ['eonm', 'eonm2', 'd30', 'custom'] },
    en: { quote: ['d14', 'd30', 'custom'], invoice: ['receipt', 'net14', 'net30', 'custom'] }
  };
  var DEFAULT_TERM = { ja: { quote: 'd30', invoice: 'eonm' }, en: { quote: 'd30', invoice: 'net30' } };
  var PREFIX = { ja: { quote: 'EST', invoice: 'INV', delivery: 'DLV' }, en: { quote: 'Q', invoice: 'INV', receipt: 'RCP' } };
  var SYMBOL = { USD: '$', EUR: '€', GBP: '£', JPY: '¥' };
  var DESK = { ink: '#c9cccb', slate: '#bdc8d1', forest: '#bccac0' };
  var RATE1 = ['2027-04-01', '2029-03-31'];   /* 1% on food in Japan */

  var doc, result, hot = '', store;

  /* ---------- helpers ---------- */

  function $(id) { return document.getElementById(id); }
  function all(sel, from) { return Array.prototype.slice.call((from || document).querySelectorAll(sel)); }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function fill(s, map) { return s.replace(/\{(\w)\}/g, function (_, k) { return map[k]; }); }
  function get(o, path) { return path.split('.').reduce(function (a, k) { return a[k]; }, o); }
  function put(o, path, v) { var k = path.split('.'), last = k.pop(); k.reduce(function (a, x) { return a[x]; }, o)[last] = v; }
  function t(key) { return T[doc.lang][key]; }

  /* el('p.note', {'data-f': 'x'}, 'text', childNode) */
  function el(spec, attrs) {
    var p = spec.split('.'), n = document.createElement(p[0]);
    if (p.length > 1) n.className = p.slice(1).join(' ');
    for (var k in attrs || {}) if (attrs[k] !== undefined && attrs[k] !== null && attrs[k] !== false) n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false || c === '') continue;
      n.appendChild(typeof c === 'object' ? c : document.createTextNode(c));
    }
    return n;
  }
  function icon(name) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
    s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + name); s.appendChild(u); return s;
  }
  function option(value, label) { return el('option', { value: value }, label); }

  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parse(s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function shift(s, days) { var d = parse(s); if (!d) return ''; d.setDate(d.getDate() + days); return iso(d); }
  function monthEnd(s, ahead) { var d = parse(s); return d ? iso(new Date(d.getFullYear(), d.getMonth() + 1 + ahead, 0)) : ''; }
  function when(v) { return typeof v === 'number' ? shift(iso(new Date()), v) : (v || ''); }

  function dueDate(d) {
    switch (d.dueTerm) {
      case 'eonm': return monthEnd(d.issued, 1);
      case 'eonm2': return monthEnd(d.issued, 2);
      case 'd14': case 'net14': return shift(d.issued, 14);
      case 'd30': case 'net30': return shift(d.issued, 30);
      case 'receipt': return d.issued;
      default: return d.due;
    }
  }

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function date(s, short) {
    var d = parse(s);
    if (!d) return '';
    var y = d.getFullYear(), m = d.getMonth(), n = d.getDate();
    if (doc.lang === 'ja') {
      var era = doc.era === 'wareki' && s >= '2019-05-01' ? '令和' + (y === 2019 ? '元' : y - 2018) : y;
      return era + '年' + (m + 1) + '月' + n + '日';
    }
    var name = short ? MONTHS[m].slice(0, 3) : MONTHS[m];
    return doc.currency === 'USD' ? name + ' ' + n + ', ' + y : n + ' ' + name + ' ' + y;
  }
  function period() {
    if (!doc.from) return '';
    if (doc.type === 'delivery' || !doc.to || doc.to === doc.from) return date(doc.from, true);
    if (doc.lang === 'ja') {
      var b = date(doc.to);
      return date(doc.from) + '〜' + (doc.from.slice(0, 4) === doc.to.slice(0, 4) ? b.replace(/^.*年/, '') : b);
    }
    return [date(doc.from, true), date(doc.to, true)].map(function (s) { return s.replace(/ /g, ' '); }).join(' – ');
  }

  function money(n) {
    var sign = n < 0 ? '−' : '', s = Calc.group(Math.abs(n), result.places);
    return sign + (doc.lang === 'ja' ? '¥' : SYMBOL[doc.currency] || '') + s;
  }
  function amount(n) { return Calc.group(n, result.places); }
  /* A typed number, tidied: thousands separators, at least `min` decimals. */
  function tidy(value, min) {
    var s = Calc.clean(value);
    if (!s) return s === null ? '' : s;
    var neg = s[0] === '-', p = s.replace('-', '').split('.');
    var whole = (p[0] || '0').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ','), dec = (p[1] || '').replace(/0+$/, '');
    if (dec || min) dec = dec.padEnd(min, '0');
    return (neg ? '−' : '') + whole + (dec ? '.' + dec : '');
  }

  /* ---------- documents ---------- */

  function blankSeller(lang) {
    return { name: '', person: '', address: '', tel: '', email: '', regNo: '', registered: true, seal: lang === 'ja' ? 'auto' : 'none', sealImage: '', logo: '' };
  }
  function blankItem(lang) { return { id: uid(), desc: '', qty: '1', unit: '', price: '', tax: lang === 'ja' ? '10' : 'std', wh: true }; }

  function blank(lang, type) {
    return {
      id: uid(), lang: lang, type: type || 'invoice', touched: false, updated: 0,
      number: '', ref: '', subject: '', issued: iso(new Date()), dueTerm: '', due: '', from: '', to: '', era: 'ce',
      client: { name: '', honorific: lang === 'ja' ? '御中' : '', person: '', address: '', taxId: '' },
      seller: blankSeller(lang), items: [],
      taxMode: 'excl', rounding: 'floor', withholding: false, showPrices: true,
      currency: 'USD', taxName: '', taxRate: '', reverseCharge: false,
      discountType: 'none', discountValue: '', paid: '', received: '', paidOn: '', paidBy: '',
      bank: '', notes: '', accent: 'ink', paper: lang === 'ja' ? 'a4' : 'letter'
    };
  }

  function nextNumber(lang, type, issued) {
    var head = PREFIX[lang][type] + '-' + (issued || iso(new Date())).slice(0, 4) + '-', max = 0;
    store.docs.forEach(function (d) {
      if (d.lang === lang && d.number.indexOf(head) === 0) max = Math.max(max, parseInt(d.number.slice(head.length), 10) || 0);
    });
    return head + String(max + 1).padStart(3, '0');
  }
  function isAuto(n) { return /^(EST|INV|DLV|Q|RCP)-\d{4}-\d{3,}$/.test(n); }

  function setTerm(d) {
    var list = TERMS[d.lang][d.type];
    if (!list) return;
    if (list.indexOf(d.dueTerm) < 0) d.dueTerm = DEFAULT_TERM[d.lang][d.type];
    d.due = dueDate(d);
  }

  function create(lang, preset, type) {
    var d = blank(lang, type || (preset && preset.type)), mine = store.profile[lang];
    d.accent = store.prefs.accent || d.accent;
    d.paper = store.prefs.paper[lang] || d.paper;
    if (preset) {
      var src = copy(preset.doc), sample = src.sampleSeller;
      delete src.sampleSeller;
      ['issued', 'from', 'to', 'paidOn'].forEach(function (k) { if (k in src) src[k] = when(src[k]); });
      Object.keys(src).forEach(function (k) { d[k] = src[k]; });
      d.items = d.items.map(function (it) { return Object.assign(blankItem(lang), it); });
      d.seller = Object.assign(blankSeller(lang), Presets.SELLER[lang], sample || {});
      d.bank = d.bank || Presets.BANK[lang];
    } else {
      d.items = [blankItem(lang)];
      d.currency = store.prefs.currency || d.currency;
    }
    if (mine) { d.seller = copy(mine.seller); d.bank = mine.bank; }
    if (d.type === 'receipt' && !d.paidOn) d.paidOn = d.issued;
    if (d.type === 'delivery' && !d.from) d.from = d.issued;
    d.number = nextNumber(lang, d.type, d.issued);
    setTerm(d);
    return d;
  }
  function firstPreset(lang) { return Presets.PRESETS.filter(function (p) { return p.lang === lang; })[0]; }

  /* Accept only known fields of the right kind, so an imported file cannot break the page. */
  function sanitize(raw) {
    if (!raw || typeof raw !== 'object' || (raw.lang !== 'ja' && raw.lang !== 'en')) return null;
    var d = blank(raw.lang, TYPES[raw.lang].indexOf(raw.type) >= 0 ? raw.type : 'invoice');
    function take(to, from, max) {
      Object.keys(to).forEach(function (k) {
        if (!from || k === 'items' || k === 'lang' || k === 'type' || typeof to[k] === 'object') return;
        if (typeof to[k] === 'boolean') { if (typeof from[k] === 'boolean') to[k] = from[k]; }
        else if (typeof to[k] === 'number') { if (isFinite(from[k])) to[k] = Number(from[k]); }
        else if (typeof from[k] === 'string' || typeof from[k] === 'number') to[k] = String(from[k]).slice(0, max);
      });
    }
    take(d, raw, 1000); take(d.client, raw.client, 240); take(d.seller, raw.seller, 1500000);
    ['logo', 'sealImage'].forEach(function (k) { if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.seller[k])) d.seller[k] = ''; });
    ['issued', 'due', 'from', 'to', 'paidOn'].forEach(function (k) { if (!parse(d[k])) d[k] = ''; });
    function oneOf(o, k, list) { if (list.indexOf(o[k]) < 0) o[k] = list[0]; }
    oneOf(d, 'accent', ['ink', 'slate', 'forest']); oneOf(d, 'paper', ['a4', 'letter']); oneOf(d, 'taxMode', ['excl', 'incl']); oneOf(d, 'era', ['ce', 'wareki']);
    oneOf(d, 'rounding', ['floor', 'round', 'ceil']); oneOf(d, 'discountType', ['none', 'pct', 'amt']); oneOf(d, 'currency', ['USD', 'EUR', 'GBP', 'JPY']);
    oneOf(d.seller, 'seal', d.lang === 'ja' ? ['auto', 'image', 'none'] : ['none']); oneOf(d.client, 'honorific', d.lang === 'ja' ? ['御中', '様', ''] : ['']);
    d.items = (Array.isArray(raw.items) ? raw.items : []).slice(0, 300).map(function (it) {
      var x = blankItem(d.lang); take(x, it, 600); x.id = /^[a-z0-9]{6,40}$/.test(it && it.id) ? it.id : uid(); oneOf(x, 'tax', Object.keys(T[d.lang].rates)); return x;
    });
    if (!/^[a-z0-9]{6,40}$/.test(d.id)) d.id = uid();
    d.touched = true;
    setTerm(d);
    return d;
  }

  /* ---------- storage ---------- */

  var broken = false, timer = 0;

  function read() {
    var empty = { docs: [], profile: {}, prefs: { paper: {} }, current: {} };
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!raw) return empty;
      return {
        docs: (raw.docs || []).map(sanitize).filter(Boolean),
        profile: raw.profile || {}, prefs: Object.assign({ paper: {} }, raw.prefs), current: raw.current || {}
      };
    } catch (e) { return empty; }
  }
  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); broken = false; } catch (e) { broken = true; }
    $('notice').hidden = !broken;
    $('notice').textContent = broken ? t('storeBad') : '';
    showSaved();
  }
  /* Read again before writing, so two open tabs do not overwrite each other's documents. */
  function save() {
    clearTimeout(timer); timer = 0;
    if (!broken) store.docs = read().docs;
    if (doc.touched) {
      var i = store.docs.findIndex(function (d) { return d.id === doc.id; });
      if (i < 0) store.docs.push(copy(doc)); else store.docs[i] = copy(doc);
      store.current[doc.lang] = doc.id;
    }
    write();
  }
  function changed(path) {
    doc.touched = true;
    doc.updated = Date.now();
    if (/^(seller|bank)/.test(path || '')) store.profile[doc.lang] = { seller: copy(doc.seller), bank: doc.bank };
    clearTimeout(timer);
    timer = setTimeout(save, 250);
    refresh();
  }
  function showSaved() {
    $('saved').textContent = broken ? t('saveFailed') : doc.touched ? t('saved') : t('sample');
    $('saved').classList.toggle('bad', broken);
  }

  /* ---------- paper ---------- */

  function lines(s) { return (s || '').split('\n'); }
  function block(cls, f, text) { return text ? el('p.' + cls, { 'data-f': f }, text) : null; }
  function pair(f, k, v, cls) { return v ? el('div' + (cls ? '.' + cls : ''), { 'data-f': f }, el('dt', null, k), el('dd', null, v)) : null; }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }

  /* A square company seal set from the business name, read top to bottom, right to left. */
  function seal(name) {
    var chars = Array.from(name.replace(/[\s　・･.,()（）]/g, ''));
    if (!chars.length || chars.length > 25) return null;
    var side = Math.ceil(Math.sqrt(chars.length));
    var rows = side, cols = Math.ceil(chars.length / rows), spare = rows * cols - chars.length;
    if (spare >= 2) { chars.push('之', '印'); spare -= 2; } else if (spare === 1) { chars.push('印'); spare -= 1; }
    var box = el('span.seal', { 'aria-hidden': 'true' }), w = 58 / cols, h = 58 / rows, size = Math.min(w, h);
    chars.forEach(function (c, i) {
      var s = el('i', null, c), last = Math.floor(i / rows) === cols - 1, per = last ? rows - spare : rows, hh = 58 / per;
      if (c === 'ー') c = s.textContent = '｜';
      s.style.cssText = 'right:' + (Math.floor(i / rows) * w) + 'px;top:' + ((i % rows) * hh) + 'px;width:' + w + 'px;height:' + hh + 'px;font-size:' + size + 'px;line-height:' + hh + 'px';
      if (w / size > 1.05 || hh / size > 1.05) s.style.transform = 'scale(' + (w / size).toFixed(3) + ',' + (hh / size).toFixed(3) + ')';
      box.appendChild(s);
    });
    return box;
  }

  function table(cls, cols, head) {
    var group = el('colgroup');
    cols.forEach(function (w) { var c = el('col'); if (w) c.style.width = w + 'px'; group.appendChild(c); });
    var tr = el('tr');
    head.forEach(function (h) { tr.appendChild(el('th' + (h[1] ? '.' + h[1] : ''), { scope: 'col' }, h[0])); });
    return el('table.lines.' + cls, null, group, el('thead', null, tr), el('tbody'));
  }
  function descCell(it, mark) {
    var l = lines(it.desc), td = el('td', null, el('span.name', null, l[0] || '　', mark ? el('sup', null, '＊') : null));
    if (l.length > 1) td.appendChild(el('span.more', null, l.slice(1).join('\n')));
    return td;
  }

  function paperJa() {
    var d = T.ja.doc, type = doc.type, c = doc.client, s = doc.seller, r = result;
    var priced = type !== 'delivery' || doc.showPrices, incl = doc.taxMode === 'incl';
    var held = doc.withholding && r.withholding > 0;

    var to = el('div.to', { 'data-f': 'client.name client.honorific client.person client.address client.taxId' });
    var hon = c.honorific ? el('small', null, c.honorific) : null;
    add(to, el('p.who', null, c.name || '　', !c.person && hon));
    if (c.person) add(to, el('p.person', null, c.person, hon));
    add(to, block('addr', 'client.address', c.address));

    var by = el('div.by', { 'data-f': 'seller.name seller.person seller.address seller.tel seller.email seller.seal' });
    if (s.logo) add(by, el('img.logo', { src: s.logo, alt: '' }));
    var stamp = s.seal === 'auto' ? seal(s.name) : s.seal === 'image' && s.sealImage ? el('img.seal.img', { src: s.sealImage, alt: '' }) : null;
    add(by, stamp, el('p.who', null, s.name || '　'), block('addr', 'seller.address', s.address));
    add(by, s.tel ? el('p.addr', null, d.tel + ' ' + s.tel) : null, block('addr', 'seller.email', s.email), block('addr', 'seller.person', s.person));
    if (s.registered && s.regNo) add(by, el('p.reg', { 'data-f': 'seller.regNo' }, d.reg + ' ' + s.regNo));

    var facts = add(el('dl.facts'), type !== 'delivery' ? pair('dueTerm due', d.due[type], date(doc.due)) : null, pair('from to', d.period[type], period()));
    var head = el('div.head', null,
      el('div.top', null, el('h2.title', { 'data-f': 'type' }, T.ja.types[type]),
        add(el('dl.meta'), pair('number', d.no[type], doc.number), pair('issued era', d.issued, date(doc.issued)), pair('ref', d.ref[type], doc.ref))),
      el('div.parties', null, to, by),
      add(el('div.about'), doc.subject ? el('p.subject', { 'data-f': 'subject' }, el('span', null, d.subject), doc.subject) : null, el('p.lead', null, d.lead[type])));
    head.appendChild(el('div.sum', null,
      priced ? el('div.big', { 'data-f': 'items' }, el('p.label', null, d.total[type], el('small', null, held ? d.afterWh : d.inclTax)), el('p.value', null, money(r.payable))) : null, facts));

    var th = d.th;
    var tb = priced
      ? table('jl', [0, 52, 48, 84, 52, 98], [[th.desc], [th.qty, 'n'], [th.unit, 'c'], [th.price, 'n'], [th.tax, 'n'], [th.amount, 'n']])
      : table('jl', [0, 80, 70], [[th.desc], [th.qty, 'n'], [th.unit, 'c']]);
    var rows = doc.items.map(function (it, i) {
      var low = it.tax === '8' || it.tax === '1';
      var tr = el('tr', { 'data-f': 'item:' + it.id }, descCell(it, low), el('td.n', null, tidy(it.qty)), el('td.c', null, it.unit));
      if (priced) add(tr, el('td.n', null, tidy(it.price)), el('td.n', null, d.short[it.tax]), el('td.n', null, amount(r.lines[i])));
      return tr;
    });

    var tail = null;
    if (priced && doc.items.length) {
      var rates = el('table.rates', { 'data-f': 'rounding taxMode' }, el('thead', null, el('tr', null, el('th', { scope: 'col' }, d.rate), el('th.n', { scope: 'col' }, incl ? d.baseIncl : d.base), el('th.n', { scope: 'col' }, d.taxAmt))), el('tbody'));
      r.groups.forEach(function (g) {
        var taxed = /^\d+$/.test(g.key);
        rates.lastChild.appendChild(el('tr', null, el('th', { scope: 'row' }, d.rates[g.key]), el('td.n', null, amount(g.amount)), el('td.n', null, taxed ? amount(g.tax) : '−')));
      });
      var low = r.groups.some(function (g) { return g.key === '8' || g.key === '1'; });
      var sums = add(el('dl.sums'),
        pair('items', d.subtotal, amount(r.subtotal)),
        r.discount ? pair('discountType discountValue', d.discount + (doc.discountType === 'pct' ? '（' + tidy(doc.discountValue) + '%）' : ''), '−' + amount(r.discount)) : null,
        pair('rounding', incl ? d.taxIncl : d.tax, amount(r.tax)),
        pair('items', d.grand, money(r.total), 'grand'),
        held ? pair('withholding', d.wh + '（対象 ' + amount(r.withholdingBase) + '）', '−' + amount(r.withholding)) : null,
        held ? pair('withholding', d.payable[type], money(r.payable), 'grand') : null);
      tail = el('div.tail', null, el('div.left', null, rates, low ? el('p.small', null, d.reduced) : null), sums);
    }
    var foot = add(el('div.foot'),
      type === 'invoice' && doc.bank ? el('div', { 'data-f': 'bank' }, el('h3', null, d.bank), el('p', null, doc.bank)) : null,
      doc.notes ? el('div', { 'data-f': 'notes' }, el('h3', null, d.notes), el('p', null, doc.notes)) : null);
    return { head: head, table: tb, rows: rows, tail: tail, foot: foot.childNodes.length ? foot : null, empty: d.empty, run: T.ja.types[type] + ' ' + doc.number + d.cont };
  }

  function paperEn() {
    var d = T.en.doc, type = doc.type, c = doc.client, s = doc.seller, r = result;
    var tax = doc.taxName || 'Tax', charged = !doc.reverseCharge && Number(Calc.clean(doc.taxRate) || 0) > 0;
    var mixed = charged && r.groups.length > 1;

    var from = el('div', { 'data-f': 'seller.name seller.person seller.address seller.tel seller.email' }, el('h3', null, d.from), el('p.who', null, s.name || ' '), el('p', null, [s.person, s.address, s.tel, s.email].filter(Boolean).join('\n')));
    if (s.regNo) add(from, el('p', { 'data-f': 'seller.regNo' }, d.taxNo + ' ' + s.regNo));
    var to = el('div', { 'data-f': 'client.name client.person client.address' }, el('h3', null, d.to[type]), el('p.who', null, c.name || ' '), el('p', null, [c.person, c.address].filter(Boolean).join('\n')));
    if (c.taxId) add(to, el('p', { 'data-f': 'client.taxId' }, d.custTaxNo + ' ' + c.taxId));

    var onReceipt = type === 'invoice' && doc.dueTerm === 'receipt', main, line;
    if (type === 'receipt') { main = r.paid; line = doc.paidOn ? fill(d.line.receipt, { d: date(doc.paidOn) }) : ''; }
    else if (type === 'quote') { main = r.total; line = doc.due ? fill(d.line.quote, { d: date(doc.due) }) : ''; }
    else { main = r.payable; line = r.paid && r.payable === 0 ? d.line.settled : onReceipt ? d.line.onReceipt : doc.due ? fill(d.line.invoice, { d: date(doc.due) }) : ''; }

    var head = el('div.head', null,
      el('div.top', null, el('h2.title', { 'data-f': 'type' }, T.en.types[type]), s.logo ? el('img.logo', { src: s.logo, alt: '' }) : null),
      el('p.line', { 'data-f': type === 'receipt' ? 'received paidOn' : 'dueTerm due' }, el('b', null, money(main)), line ? ' ' + line : ''),
      el('div.cols', null,
        add(el('dl.meta'), pair('number', d.no, doc.number), pair('issued', d.issued, date(doc.issued, true)), type !== 'receipt' ? pair('dueTerm due', d.due[type], onReceipt ? T.en.dueTerms.receipt : date(doc.due, true)) : null,
          pair('ref', d.ref[type], doc.ref), pair('from to', d.period, period()), pair('subject', d.subject, doc.subject)),
        from, to));

    var th = d.th;
    var tb = mixed
      ? table('el', [0, 92, 92, 70, 104], [[th.desc], [th.qty, 'n'], [th.price, 'n'], [th.tax, 'n'], [th.amount, 'n']])
      : table('el', [0, 104, 104, 116], [[th.desc], [th.qty, 'n'], [th.price, 'n'], [th.amount, 'n']]);
    var rows = doc.items.map(function (it, i) {
      var tr = el('tr', { 'data-f': 'item:' + it.id }, descCell(it), el('td.n', null, tidy(it.qty) + (it.unit ? ' ' + it.unit : '')), el('td.n', null, tidy(it.price, r.places)));
      if (mixed) add(tr, el('td.n', null, it.tax === 'none' ? d.noTax : tidy(doc.taxRate) + '%'));
      return add(tr, el('td.n', null, amount(r.lines[i])));
    });

    var tail = null;
    if (doc.items.length) {
      var std = r.groups.filter(function (g) { return g.key === 'std'; })[0];
      var sums = add(el('dl.sums'),
        r.discount || charged ? pair('items', d.subtotal, amount(r.subtotal)) : null,
        r.discount ? pair('discountType discountValue', d.discount + (doc.discountType === 'pct' ? ' ' + tidy(doc.discountValue) + '%' : ''), '−' + amount(r.discount)) : null,
        charged && std ? pair('taxRate taxName', tax + ' ' + tidy(doc.taxRate) + '%' + (mixed || r.discount ? ' ' + d.on + ' ' + amount(std.net) : ''), amount(r.tax)) : null,
        pair('items', d.total, money(r.total), type === 'invoice' && r.paid ? '' : 'grand'),
        type === 'invoice' && r.paid ? pair('paid', d.paid.invoice, '−' + amount(r.paid)) : null,
        type === 'receipt' ? pair('received', d.paid.receipt, amount(r.paid)) : null,
        (type === 'invoice' && r.paid) || (type === 'receipt' && r.payable) ? pair('paid', d.balance, money(r.payable), 'grand') : null);
      tail = el('div.tail', null, el('div.left', null, doc.reverseCharge ? el('p.small', { 'data-f': 'reverseCharge' }, d.reverse) : null), sums);
    }
    var foot = add(el('div.foot'),
      type === 'invoice' && doc.bank ? el('div', { 'data-f': 'bank' }, el('h3', null, d.bank[type]), el('p', null, doc.bank)) : null,
      type === 'receipt' && doc.paidBy ? el('div', { 'data-f': 'paidBy' }, el('h3', null, d.method), el('p', null, doc.paidBy)) : null,
      doc.notes ? el('div', { 'data-f': 'notes' }, el('h3', null, d.notes), el('p', null, doc.notes)) : null);
    return { head: head, table: tb, rows: rows, tail: tail, foot: foot.childNodes.length ? foot : null, empty: d.empty, run: T.en.types[type] + ' ' + doc.number + ', ' + d.cont };
  }

  function sheet() { return el('article.sheet.' + doc.lang + '.' + doc.paper, { lang: doc.lang }); }
  function high(n) { return n ? n.getBoundingClientRect().height : 0; }

  /* Set everything on one long sheet, measure it, then deal the rows out to real pages. */
  function draw() {
    result = Calc.calculate(doc);
    var p = doc.lang === 'ja' ? paperJa() : paperEn();
    var box = $('measure'), probe = sheet(), run = el('p.run', null, p.run);
    if (!p.rows.length) p.table = null;
    if (p.table) p.rows.forEach(function (r) { p.table.lastChild.appendChild(r); });
    add(probe, run, p.head, p.table, p.tail, p.foot);
    if (!p.table) p.head.appendChild(el('p.none', { 'data-f': 'items' }, p.empty));
    probe.classList.add('probe');
    box.textContent = ''; box.appendChild(probe);

    var cs = getComputedStyle(probe), room = parseFloat(cs.minHeight) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 1;
    var hRun = high(run), hHead = high(p.head), hTh = p.table ? high(p.table.tHead) : 0, hTail = high(p.tail), hFoot = high(p.foot);
    var hs = p.rows.map(high), pages = [{ rows: [], left: room - hHead - hTh }], cur = pages[0];
    function turn() { cur = { rows: [], left: room - hRun - hTh }; pages.push(cur); }
    p.rows.forEach(function (r, i) {
      if (hs[i] > cur.left && cur.rows.length) turn();
      cur.rows.push(i); cur.left -= hs[i];
    });
    if (hTail > cur.left) {                      /* never leave the totals alone on a page */
      var last = cur.rows.length > 1 ? cur.rows.pop() : null;
      turn();
      if (last !== null) { cur.rows.push(last); cur.left -= hs[last]; }
    }
    cur.left -= hTail; cur.tail = true;
    if (hFoot > cur.left) turn();
    cur.foot = true;

    var out = document.createDocumentFragment();
    pages.forEach(function (pg, i) {
      var s = sheet();
      add(s, i ? el('p.run', null, p.run) : p.head);
      if (pg.rows.length) {
        var tb = p.table.cloneNode(false);
        add(tb, p.table.firstChild.cloneNode(true), p.table.tHead.cloneNode(true), el('tbody'));
        pg.rows.forEach(function (n) { tb.lastChild.appendChild(p.rows[n]); });
        s.appendChild(tb);
      }
      add(s, pg.tail && p.tail, pg.foot && p.foot);
      if (pages.length > 1) s.appendChild(el('p.page-no', null, (i + 1) + ' / ' + pages.length));
      out.appendChild(s);
    });
    box.textContent = '';
    $('sheets').textContent = ''; $('sheets').appendChild(out);
    mark(); fit();
  }

  function fit() {
    var stage = $('stage'), sheets = $('sheets'), first = sheets.firstChild;
    if (!first || !stage.clientWidth) return;
    var cs = getComputedStyle($('scaler')), w = first.offsetWidth, h = first.offsetHeight, view = store.prefs.view || 'width';
    var wide = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), tall = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var k = view === 'full' ? 1 : Math.min(wide / w, 1.12);
    if (view === 'page') k = Math.min(k, tall / h);
    sheets.style.transform = 'scale(' + k + ')';
    $('scaler').style.width = w * k + 'px';
    $('scaler').style.height = sheets.offsetHeight * k + 'px';
  }

  /* The place on paper that belongs to the field being edited. */
  function mark() {
    all('.hit', $('sheets')).forEach(function (n) { n.classList.remove('hit'); });
    if (hot) all('[data-f~="' + hot + '"]', $('sheets')).slice(0, 1).forEach(function (n) { n.classList.add('hit'); });
  }

  /* ---------- form ---------- */

  function shown(n) { return n.getClientRects().length > 0; }

  function label() {
    var L = T[doc.lang];
    document.documentElement.lang = doc.lang;
    document.title = L.appTitle;
    all('[data-t]').forEach(function (n) { var v = L[n.dataset.t]; n.textContent = typeof v === 'object' ? (v[doc.type] || '') : (v || ''); });
    all('[data-t-label]').forEach(function (n) { n.setAttribute('aria-label', L[n.dataset.tLabel]); });
    all('[data-t-ph]').forEach(function (n) { n.placeholder = L[n.dataset.tPh]; });
    all('[data-accent-name]').forEach(function (n) { n.textContent = L.accents[n.dataset.accentName]; });
    all('select[data-o]').forEach(function (s) {
      s.textContent = '';
      Object.keys(L[s.dataset.o] || {}).forEach(function (k) { s.appendChild(option(k, L[s.dataset.o][k])); });
    });
    $('types').textContent = '';
    TYPES[doc.lang].forEach(function (k) { $('types').appendChild(el('button', { type: 'button', 'data-type': k, 'aria-pressed': String(k === doc.type) }, L.types[k])); });
    var terms = $('dueTerm'); terms.textContent = '';
    ((TERMS[doc.lang][doc.type]) || []).forEach(function (k) { terms.appendChild(option(k, L.dueTerms[k])); });
  }

  function visibility() {
    all('[data-in]').forEach(function (n) { n.hidden = n.dataset.in !== doc.lang; });
    all('[data-on]').forEach(function (n) { n.hidden = n.dataset.on.split(' ').indexOf(doc.type) < 0 || (n.dataset.in && n.dataset.in !== doc.lang); });
    $('due-row').hidden = doc.dueTerm !== 'custom' || !TERMS[doc.lang][doc.type];
    $('discount-row').hidden = doc.discountType === 'none';
    $('sec-pay').hidden = doc.type !== 'invoice';
    $('reg-row').hidden = doc.lang !== 'ja' || !doc.seller.registered;
    $('seal-pick').hidden = doc.seller.seal !== 'image';
    all('[data-drop]').forEach(function (n) { n.hidden = !get(doc, n.dataset.drop); });
    $('editor').classList.toggle('held', doc.lang === 'ja' && doc.withholding);
    document.body.dataset.accent = doc.accent;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--panel').trim() || '#f5f6f5';
  }

  function setField(n) {
    var v = get(doc, n.dataset.p);
    if (n.type === 'checkbox') n.checked = !!v;
    else if (n.type === 'radio') n.checked = n.value === v;
    else if ('num' in n.dataset) n.value = tidy(v) || v;
    else n.value = v;
    if (n.type !== 'radio') { n.removeAttribute('aria-invalid'); problem(n, ''); }
  }
  function problem(n, text) {
    if (!('num' in n.dataset)) return;
    n.setAttribute('aria-invalid', String(!!text));
    n.title = text;
  }
  function growAll() { all('#editor textarea').forEach(function (n) { if (shown(n)) grow(n); }); }
  function grow(n) { n.style.height = 'auto'; n.style.height = n.scrollHeight + 2 + 'px'; }

  function drawItems(focus) {
    var L = T[doc.lang], list = $('items'), end = doc.items.length - 1;
    list.textContent = '';
    $('no-items').hidden = end >= 0;
    doc.items.forEach(function (it, i) {
      function field(cls, key, num, max) {
        var a = { type: 'text', 'data-k': key, maxlength: max };
        if (num) { a.inputmode = 'decimal'; a['data-num'] = true; }
        var n = el('input', a); n.value = num ? (tidy(it[key], key === 'price' ? result.places : 0) || it[key]) : it[key];
        return el('label.f.' + cls, null, el('span', null, L[key]), n);
      }
      function act(name, ic, off) { return el('button.icon', { type: 'button', 'data-act': name, 'aria-label': L[name] + ' ' + (i + 1), title: L[name], disabled: off }, icon(ic)); }
      var desc = el('textarea', { rows: 1, 'data-k': 'desc', maxlength: 600, 'aria-label': L.desc + ' ' + (i + 1), placeholder: L.descPh }); desc.value = it.desc;
      var tax = el('select', { 'data-k': 'tax' });
      Object.keys(L.rates).forEach(function (k) { tax.appendChild(option(k, L.rates[k])); }); tax.value = it.tax;
      var wh = el('input', { type: 'checkbox', 'data-k': 'wh' }); wh.checked = it.wh !== false;
      list.appendChild(el('li.item', { 'data-id': it.id }, desc,
        el('div.acts', null, act('up', 'up', i === 0), act('down', 'down', i === end), act('dup', 'copy'), act('del', 'trash')),
        el('div.cells', null, field('q', 'qty', true, 12), field('u', 'unit', false, 10), field('p', 'price', true, 14),
          el('label.f.t', null, el('span', null, L.tax), tax), el('p.amt', null, el('span', null, L.amount), el('output'))),
        doc.lang === 'ja' ? el('label.tick.wh', null, wh, el('span', null, L.wh)) : null));
    });
    all('textarea', list).forEach(grow);
    if (focus) { var n = list.querySelector('[data-id="' + focus[0] + '"] ' + focus[1]); if (n && n.disabled) n = n.parentNode.querySelector('button:not(:disabled)'); if (n) n.focus(); }
  }

  /* Everything that follows from the numbers. Called after every keystroke. */
  function refresh() {
    draw();
    all('.item').forEach(function (li, i) { li.querySelector('output').textContent = amount(result.lines[i]); });
    $('dock-label').textContent = t('total')[doc.type];
    $('dock-value').textContent = money(doc.type === 'receipt' ? result.paid : result.payable);
    all('[data-peek]').forEach(function (n) { n.textContent = lines(get(doc, n.dataset.peek))[0]; });
    regState(); visibility(); drawChecks(); showSaved();
  }

  /* Load the open document into the form. */
  function sync() {
    result = Calc.calculate(doc);
    label();
    all('[data-p]').forEach(setField);
    visibility(); drawItems(); refresh();
    all('[data-lang]').forEach(function (n) { if (n.tagName === 'BUTTON') n.setAttribute('aria-pressed', String(n.dataset.lang === doc.lang)); });
    all('[data-paper]').forEach(function (n) { n.setAttribute('aria-pressed', String(n.dataset.paper === doc.paper)); });
    growAll();
    $('page-style').textContent = '@page{size:' + (doc.paper === 'a4' ? '210mm 297mm' : '8.5in 11in') + ';margin:0}';
    try { history.replaceState(null, '', '#' + doc.lang + '/' + doc.type); } catch (e) { /* some browsers refuse this on file:// */ }
  }
  function open(d) { doc = d; hot = ''; sync(); $('editor').scrollTop = 0; $('stage').scrollTop = 0; }

  function regDigits() { return (doc.seller.regNo.match(/\d/g) || []).length; }
  function regOk() { return /^T\d{13}$/.test(doc.seller.regNo); }
  function regState(force) {
    var err = $('reg-err'), input = $('reg-row').querySelector('input');
    var bad = doc.lang === 'ja' && doc.seller.registered && doc.seller.regNo && !regOk() && (force || document.activeElement !== input || regDigits() > 13);
    err.hidden = !bad;
    err.textContent = bad ? fill(t('regBad'), { n: regDigits() }) : '';
    input.setAttribute('aria-invalid', String(!!bad));
  }

  function switchType(type) {
    if (type === doc.type) return;
    var auto = isAuto(doc.number);
    doc.type = type;
    if (auto) doc.number = nextNumber(doc.lang, type, doc.issued);
    if (type === 'delivery' && !doc.from) doc.from = doc.issued;
    if (type === 'receipt' && !doc.paidOn) doc.paidOn = doc.issued;
    setTerm(doc); sync();
    if (doc.touched) save();
  }
  function switchLang(lang) {
    if (lang === doc.lang) return;
    var kept = doc.touched && t('langKept');
    if (timer) save();
    store.prefs.lang = lang;
    var last = store.docs.filter(function (d) { return d.id === store.current[lang]; })[0];
    open(last ? copy(last) : create(lang, firstPreset(lang)));
    write();
    if (kept) toast(kept);
  }

  function addItem(after) {
    var it = blankItem(doc.lang), prev = doc.items[after];
    if (prev) { it.tax = prev.tax; it.unit = ''; }
    doc.items.splice(after + 1, 0, it);
    drawItems([it.id, 'textarea']); changed();
  }

  function bindForm() {
    var form = $('editor');
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    document.addEventListener('input', function (e) {
      var n = e.target, li = n.closest && n.closest('.item');
      if (n.tagName === 'TEXTAREA') grow(n);
      if ('num' in n.dataset) problem(n, Calc.clean(n.value) === null ? t('numBad') : '');
      if (li && n.dataset.k) {
        var it = doc.items.filter(function (x) { return x.id === li.dataset.id; })[0];
        it[n.dataset.k] = n.type === 'checkbox' ? n.checked : n.value;
        return changed();
      }
      var p = n.dataset.p;
      if (!p) return;
      var v = n.type === 'checkbox' ? n.checked : n.value;
      if (p === 'accent') { doc.accent = store.prefs.accent = v; refresh(); return doc.touched ? save() : write(); }
      if (p === 'client.person' && doc.lang === 'ja') {     /* 御中 for a company, 様 for a person */
        if (!doc.client.person && v && doc.client.honorific === '御中') doc.client.honorific = '様';
        else if (doc.client.person && !v && doc.client.honorific === '様') doc.client.honorific = '御中';
        form.querySelector('[data-p="client.honorific"]').value = doc.client.honorific;
      }
      put(doc, p, v);
      if (p === 'currency') store.prefs.currency = v;
      if (p === 'issued' || p === 'dueTerm') { doc.due = dueDate(doc); form.querySelector('[data-p="due"]').value = doc.due; }
      changed(p);
    });

    document.addEventListener('focusin', function (e) {
      var n = e.target, li = n.closest && n.closest('.item');
      if (!n.closest || !n.closest('#editor')) return;
      hot = li ? 'item:' + li.dataset.id : (n.dataset.p || '');
      mark();
    });
    form.addEventListener('focusout', function (e) {
      var n = e.target;
      if ('num' in n.dataset && Calc.clean(n.value)) n.value = tidy(n.value, n.dataset.k === 'price' ? result.places : 0);
      if (n.dataset.p === 'seller.regNo' && doc.lang === 'ja') {
        var s = n.value.normalize('NFKC').toUpperCase().replace(/[\s\-‐−ー]/g, '');
        if (/^\d{13}$/.test(s)) s = 'T' + s;
        if (s !== doc.seller.regNo) { doc.seller.regNo = n.value = s; changed('seller.regNo'); }
        regState(true);
      }
      if (!form.contains(e.relatedTarget)) { hot = ''; mark(); }
    });

    $('items').addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var id = b.closest('.item').dataset.id, i = doc.items.findIndex(function (x) { return x.id === id; }), act = b.dataset.act;
      if (act === 'del') {
        var gone = doc.items.splice(i, 1)[0], next = doc.items[Math.min(i, doc.items.length - 1)];
        drawItems(next && [next.id, '[data-act="del"]']); changed();
        if (!next) $('add-item').focus();
        var here = doc;
        return toast(t('rowDeleted'), function () { if (doc !== here) return; doc.items.splice(i, 0, gone); drawItems([gone.id, 'textarea']); changed(); });
      }
      if (act === 'dup') { var c = copy(doc.items[i]); c.id = uid(); doc.items.splice(i + 1, 0, c); drawItems([c.id, 'textarea']); return changed(); }
      move(i, act === 'up' ? -1 : 1, '[data-act="' + act + '"]');
    });
    function move(i, by, sel) {
      if (i + by < 0 || i + by >= doc.items.length) return;
      var it = doc.items.splice(i, 1)[0]; doc.items.splice(i + by, 0, it);
      drawItems([it.id, sel]); changed();
    }
    $('items').addEventListener('keydown', function (e) {
      if (e.isComposing) return;
      var li = e.target.closest('.item'), i = doc.items.findIndex(function (x) { return x.id === li.dataset.id; });
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); return move(i, e.key === 'ArrowUp' ? -1 : 1, e.target.dataset.k ? '[data-k="' + e.target.dataset.k + '"]' : 'textarea'); }
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text') {
        e.preventDefault();
        if (i === doc.items.length - 1) addItem(i); else $('items').children[i + 1].querySelector('textarea').focus();
      }
    });
    $('add-item').addEventListener('click', function () { addItem(doc.items.length - 1); });

    /* Images: resized in the browser, stored inside the document. */
    var target = '';
    all('[data-pick]').forEach(function (b) { b.addEventListener('click', function () { target = b.dataset.pick; $('file-img').click(); }); });
    all('[data-drop]').forEach(function (b) { b.addEventListener('click', function () { put(doc, b.dataset.drop, ''); changed(b.dataset.drop); }); });
    $('file-img').addEventListener('change', function () {
      var f = this.files[0], img = new Image(), url = f && URL.createObjectURL(f); this.value = '';
      if (!f) return;
      img.onload = function () {
        var k = Math.min(1, 600 / Math.max(img.width, img.height)), c = el('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        put(doc, target, c.toDataURL('image/png')); URL.revokeObjectURL(url); changed(target);
      };
      img.onerror = function () { URL.revokeObjectURL(url); toast(t('imgBad')); };
      img.src = url;
    });
  }

  /* Go from the paper, or from a check, to the field. */
  function goTo(path) {
    pane('edit');
    var n = path.indexOf('item:') === 0 ? document.querySelector('[data-id="' + path.slice(5) + '"] textarea')
      : path === 'items' ? ($('items').querySelector('textarea') || $('add-item'))
      : all('#editor [data-p="' + path + '"]').filter(function (x) { return !x.closest('[hidden]'); })[0];
    if (!n) return;
    n.closest('details').open = true;
    all('textarea', n.closest('details')).forEach(grow);
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    n.focus({ preventScroll: true });
    n.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    if (n.select && n.tagName === 'INPUT' && n.type === 'text') n.select();
  }

  function pane(name) {
    document.body.dataset.pane = name;
    all('.panes [data-pane]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pane === name)); });
    if (name === 'preview') fit();
    else growAll();
  }

  /* ---------- checks before sending ---------- */

  function checks() {
    var C = T[doc.lang].checks, out = [], ja = doc.lang === 'ja', type = doc.type, s = doc.seller;
    function need(ok, key, path) { if (!ok) out.push([C[key], path]); }
    var samples = [Presets.SELLER[doc.lang].name].concat(Presets.PRESETS.map(function (p) { return p.doc.sampleSeller && p.doc.sampleSeller.name; }));
    need(doc.number.trim(), 'number', 'number');
    if (doc.number) need(!store.docs.some(function (d) { return d.id !== doc.id && d.lang === doc.lang && d.type === type && d.number === doc.number; }), 'dupe', 'number');
    need(doc.client.name.trim(), 'client', 'client.name');
    need(s.name.trim(), 'seller', 'seller.name');
    if (s.name) need(samples.indexOf(s.name) < 0, 'sampleSeller', 'seller.name');
    need(doc.items.length, 'items', 'items');
    [['desc', function (it) { return it.desc.trim(); }],
      ['num', function (it) { return Calc.clean(it.qty) !== null && Calc.clean(it.price) !== null; }],
      ['zero', function (it) { return Calc.clean(it.qty) === null || Calc.clean(it.price) === null || (Number(Calc.clean(it.qty)) && Number(Calc.clean(it.price))); }]
    ].forEach(function (c) { var bad = doc.items.filter(function (it) { return !c[1](it); })[0]; if (bad) out.push([C[c[0]], 'item:' + bad.id]); });
    need(!result.discountOver, 'over', 'discountValue');
    if (type === 'invoice') { need(doc.due, 'due', 'dueTerm'); need(doc.bank.trim(), 'bank', 'bank'); }
    if (doc.due && doc.issued && TERMS[doc.lang][type]) need(doc.due >= doc.issued, 'dueEarly', 'due');
    if (doc.from && doc.to && type !== 'delivery') need(doc.to >= doc.from, 'range', 'to');
    if (ja) {
      if (s.registered && type !== 'quote') { need(s.regNo, 'regEmpty', 'seller.regNo'); if (s.regNo) need(regOk(), 'regBad', 'seller.regNo'); }
      if (type === 'invoice') need(doc.from, 'date', 'from');
      if (type === 'delivery') need(doc.from, 'delivered', 'from');
      var first = doc.from || doc.issued, last = type === 'delivery' ? first : (doc.to || first);
      var one = doc.items.filter(function (it) { return it.tax === '1'; })[0], eight = doc.items.filter(function (it) { return it.tax === '8'; })[0];
      if (one && first) need(last >= RATE1[0] && first <= RATE1[1], 'one', 'item:' + one.id);
      if (eight && first) need(first < RATE1[0] || last > RATE1[1], 'eight', 'item:' + eight.id);
    } else {
      var charging = Number(Calc.clean(doc.taxRate) || 0) > 0 && !doc.reverseCharge;
      if (charging) { need(doc.taxName.trim(), 'taxName', 'taxName'); if (/vat|gst/i.test(doc.taxName)) need(s.regNo.trim(), 'taxId', 'seller.regNo'); }
      if (doc.reverseCharge) need(s.regNo.trim() && doc.client.taxId.trim(), 'reverse', s.regNo.trim() ? 'client.taxId' : 'seller.regNo');
      need(result.payable >= 0, 'paidOver', type === 'receipt' ? 'received' : 'paid');
    }
    return out;
  }
  function drawChecks() {
    var list = checks(), b = $('open-check'), ul = $('check-list');
    b.textContent = '';
    if (!list.length) b.appendChild(icon('check'));
    b.appendChild(document.createTextNode(list.length ? fill(t('checkN'), { n: list.length }) : t('checkOk')));
    b.classList.toggle('open-items', list.length > 0);
    ul.textContent = '';
    if (!list.length) ul.appendChild(el('li.empty', null, t('checkEmpty')));
    list.forEach(function (c) { ul.appendChild(el('li', null, el('button', { type: 'button', 'data-go': c[1] }, c[0]))); });
  }
  function toggleCheck(on) {
    $('check').hidden = !on;
    $('open-check').setAttribute('aria-expanded', String(on));
  }

  /* ---------- library ---------- */

  function title(d) { return d.client.name || T[doc.lang].noClient; }

  function drawLib() {
    var L = T[doc.lang], up = $('lib-presets'), cp = $('lib-copy'), list = $('lib-list'), q = $('lib-search').value.trim().toLowerCase();
    up.textContent = ''; cp.textContent = ''; list.textContent = '';
    up.appendChild(el('li', null, el('button', { type: 'button', 'data-new': '' }, el('b', null, L.libBlank))));
    Presets.PRESETS.forEach(function (p) { if (p.lang === doc.lang) up.appendChild(el('li', null, el('button', { type: 'button', 'data-new': p.id }, el('b', null, p.name), el('small', null, p.about)))); });
    TYPES[doc.lang].forEach(function (k) { cp.appendChild(el('button.btn', { type: 'button', 'data-copy': k }, L.types[k])); });
    cp.appendChild(el('button.btn', { type: 'button', 'data-copy': 'other' }, L.libOther));

    var hits = store.docs.slice().sort(function (a, b) { return b.updated - a.updated; }).filter(function (d) {
      return !q || [d.client.name, d.client.person, d.number, d.subject].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    $('lib-search-row').hidden = !store.docs.length;
    $('lib-clear').hidden = !(q && !hits.length);
    $('lib-empty').hidden = hits.length > 0;
    $('lib-empty').textContent = q ? fill(L.libNone, { q: $('lib-search').value.trim() }) : L.libEmpty;
    $('lib-export').disabled = !store.docs.length;
    var keep = [doc, result];
    hits.forEach(function (d) {
      doc = d; result = Calc.calculate(d);
      var total = money(d.type === 'receipt' ? result.paid : result.payable), issued = date(d.issued, true);
      doc = keep[0]; result = keep[1];
      list.appendChild(el('li', { 'data-doc': d.id, 'aria-current': d.id === doc.id ? 'true' : null },
        el('button.row', { type: 'button', 'data-open': d.id },
          el('b', null, title(d)), el('span.sum', null, total),
          el('small', null, T[d.lang].types[d.type] + ' ' + d.number + (d.id === doc.id ? '　' + L.current : '')), el('small.when', null, issued)),
        el('button.icon', { type: 'button', 'data-out': d.id, 'aria-label': L.libExportOne + ' ' + d.number, title: L.libExportOne }, icon('save')),
        el('button.icon', { type: 'button', 'data-del': d.id, 'aria-label': L.del + ' ' + d.number, title: L.del }, icon('trash'))));
    });
  }

  function copyAs(kind) {
    if (timer) save();
    var from = doc, L = T[doc.lang], d, note;
    if (kind === 'other') {
      /* Different tax systems: carry the work, not the tax. Prices only when both sides are yen. */
      var lang = doc.lang === 'ja' ? 'en' : 'ja', yen = doc.lang === 'ja' || doc.currency === 'JPY';
      d = create(lang, null, 'invoice');
      if (!store.profile[lang]) { d.seller = Object.assign(blankSeller(lang), Presets.SELLER[lang]); d.bank = Presets.BANK[lang]; }
      d.subject = from.subject; d.currency = 'JPY'; d.from = from.from; d.to = from.to;
      d.client.name = from.client.name; d.client.address = from.client.address; d.client.person = from.client.person;
      d.items = from.items.map(function (it) { return Object.assign(blankItem(lang), { desc: it.desc, qty: it.qty, unit: it.unit, price: yen ? it.price : '' }); });
      store.prefs.lang = lang;
    } else {
      d = copy(from);
      d.id = uid(); d.type = kind; d.issued = iso(new Date());
      if (kind !== from.type) d.ref = from.number;
      d.number = nextNumber(d.lang, kind, d.issued);
      if (kind === 'delivery') d.from = d.issued;
      if (kind === 'receipt') d.paidOn = d.issued;
      if (d.dueTerm === 'custom') d.dueTerm = '';
      setTerm(d);
    }
    d.touched = true; d.updated = Date.now();
    note = fill(L.copied, { x: T[d.lang].types[d.type] + ' ' + d.number });
    $('lib').close(); open(d); save(); toast(note);
  }

  function download(docs, name) {
    var blob = new Blob([JSON.stringify({ app: 'hikae', version: 1, docs: docs }, null, 2)], { type: 'application/json' });
    var a = el('a', { href: URL.createObjectURL(blob), download: name + '.json' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast(fill(t('exported'), { n: docs.length }));
  }
  function safeName(s) { return s.replace(/[\\/:*?"<>|\s　]+/g, '_').replace(/^_+|_+$/g, ''); }

  function importFile(file) {
    var r = new FileReader();
    function bad() { $('lib-err').hidden = false; $('lib-err').textContent = t('importBad'); }
    r.onerror = bad;
    r.onload = function () {
      var docs;
      try {
        var raw = JSON.parse(r.result);
        docs = (raw.app === 'hikae' && Array.isArray(raw.docs) ? raw.docs : []).map(sanitize).filter(Boolean);
      } catch (e) { docs = []; }
      if (!docs.length) return bad();
      $('lib-err').hidden = true;
      if (timer) save();
      docs.forEach(function (d) {     /* same id: the imported version replaces the saved one */
        var i = store.docs.findIndex(function (x) { return x.id === d.id; });
        if (!d.updated) d.updated = Date.now();
        if (i < 0) store.docs.push(d); else store.docs[i] = d;
      });
      write();
      var latest = docs.slice().sort(function (a, b) { return b.updated - a.updated; })[0];
      store.prefs.lang = latest.lang; store.current[latest.lang] = latest.id;
      open(copy(latest)); write(); drawLib();
      toast(fill(t('imported'), { n: docs.length }));
    };
    r.readAsText(file);
  }

  function bindLib() {
    var lib = $('lib');
    $('open-lib').addEventListener('click', function () { toggleCheck(false); if (timer) save(); $('lib-search').value = ''; $('lib-err').hidden = true; drawLib(); lib.showModal(); });
    $('lib-close').addEventListener('click', function () { lib.close(); });
    lib.addEventListener('click', function (e) {
      if (e.target === lib) return lib.close();
      var b = e.target.closest('button'), id;
      if (!b) return;
      if ('new' in b.dataset) {
        if (timer) save();
        var p = Presets.PRESETS.filter(function (x) { return x.id === b.dataset.new; })[0];
        lib.close(); open(create(doc.lang, p, p ? p.type : doc.type)); pane('edit');
      } else if (b.dataset.copy) copyAs(b.dataset.copy);
      else if ((id = b.dataset.open)) {
        var d = store.docs.filter(function (x) { return x.id === id; })[0];
        store.prefs.lang = d.lang; store.current[d.lang] = id; lib.close(); open(copy(d)); write();
      } else if ((id = b.dataset.out)) {
        var one = store.docs.filter(function (x) { return x.id === id; });
        download(one, safeName(one[0].number || 'hikae'));
      } else if ((id = b.dataset.del)) {
        var i = store.docs.findIndex(function (x) { return x.id === id; }), gone = store.docs.splice(i, 1)[0], was = doc;
        if (doc.id === id) open(create(doc.lang, null, doc.type));
        write(); drawLib();
        ($('lib-list').querySelector('[data-del]') || $('lib-close')).focus();
        toast(fill(t('deleted'), { x: title(gone) }), function () { store.docs.push(gone); if (was.id === gone.id) open(was); write(); drawLib(); });
      }
    });
    $('lib-search').addEventListener('input', drawLib);
    $('lib-clear').addEventListener('click', function () { $('lib-search').value = ''; drawLib(); $('lib-search').focus(); });
    $('lib-export').addEventListener('click', function () { download(store.docs, 'hikae-' + iso(new Date())); });
    $('lib-import').addEventListener('click', function () { $('file-json').click(); });
    $('file-json').addEventListener('change', function () { if (this.files[0]) importFile(this.files[0]); this.value = ''; });
  }

  var toastTimer;
  function toast(text, undo) {
    var box = $('toast'), host = $('lib').open ? $('lib') : document.body;
    host.appendChild(box);      /* stay above the dialog when it is open */
    $('toast-text').textContent = text;
    $('toast-undo').hidden = !undo;
    $('toast-undo').onclick = function (e) { e.stopPropagation(); box.hidden = true; undo(); };
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.hidden = true; }, undo ? 8000 : 4500);
  }

  /* ---------- start ---------- */

  function start() {
    store = read();
    document.head.appendChild(el('style', { id: 'page-style' }));

    var m = /^#(ja|en)(?:\/(\w+))?/.exec(location.hash);
    var lang = (m && m[1]) || store.prefs.lang || (/^ja/.test(navigator.language || '') ? 'ja' : 'en');
    var last = store.docs.filter(function (d) { return d.id === store.current[lang]; })[0];
    doc = last ? copy(last) : create(lang, firstPreset(lang));

    bindForm(); bindLib();
    $('types').addEventListener('click', function (e) { var b = e.target.closest('[data-type]'); if (b) { switchType(b.dataset.type); $('types').querySelector('[aria-pressed=true]').focus(); } });
    all('.langs button').forEach(function (b) { b.addEventListener('click', function () { switchLang(b.dataset.lang); }); });
    all('.panes button').forEach(function (b) { b.addEventListener('click', function () { pane(b.dataset.pane); }); });
    all('#papers button').forEach(function (b) { b.addEventListener('click', function () { doc.paper = store.prefs.paper[doc.lang] = b.dataset.paper; sync(); if (doc.touched) save(); else write(); }); });
    function view(v) { if (v) { store.prefs.view = v; write(); } all('#views button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === (store.prefs.view || 'width'))); }); fit(); }
    all('#views button').forEach(function (b) { b.addEventListener('click', function () { view(b.dataset.view === 'full' && store.prefs.view === 'full' ? 'width' : b.dataset.view); }); });

    $('sheets').addEventListener('click', function (e) {
      if (String(getSelection())) return;
      var n = e.target.closest('[data-f]');
      if (n && n.dataset.f !== 'type') goTo(n.dataset.f.split(' ')[0]);
    });
    $('open-check').addEventListener('click', function (e) { e.stopPropagation(); toggleCheck($('check').hidden); });
    $('check').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) { toggleCheck(false); goTo(b.dataset.go); } });
    document.addEventListener('click', function (e) { if (!$('check').hidden && !e.target.closest('#check')) toggleCheck(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && $('lib').open) { e.preventDefault(); return $('lib').close(); }
      if (e.key === 'Escape' && !$('check').hidden) { toggleCheck(false); $('open-check').focus(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); doc.touched = true; doc.updated = Date.now(); save(); toast(t(broken ? 'saveFailed' : 'saved')); }
    });

    $('print').addEventListener('click', function () { window.print(); });
    /* The browser offers the page title as the PDF file name. */
    window.addEventListener('beforeprint', function () { document.title = safeName([T[doc.lang].types[doc.type], doc.number, doc.client.name].filter(Boolean).join('_')); });
    window.addEventListener('afterprint', function () { document.title = t('appTitle'); });
    window.addEventListener('pagehide', function () { if (timer) save(); });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { store.docs = read().docs; if ($('lib').open) drawLib(); } });

    if (window.ResizeObserver) { new ResizeObserver(fit).observe($('stage')); var wide = 0; new ResizeObserver(function (e) { var w = e[0].contentRect.width; if (w !== wide) { wide = w; growAll(); } }).observe($('editor')); } else window.addEventListener('resize', fit);
    if (m && m[2] && TYPES[lang].indexOf(m[2]) >= 0 && m[2] !== doc.type) switchType(m[2]); else sync();
    pane('edit'); view();
    if (document.fonts) { var settle = function () { draw(); growAll(); }; document.fonts.ready.then(settle); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', settle); }
  }
  start();
})();
