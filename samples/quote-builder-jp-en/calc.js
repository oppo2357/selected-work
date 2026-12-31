/*
  calc.js: money and tax. No DOM code here, so it can be tested or reused on its own.

  All arithmetic is done on whole numbers (BigInt), never on floating point.
    quantity    thousandths
    unit price  hundredths
    amounts     the currency's smallest unit: yen, cents or pence

  Japanese documents
    - Consumption tax is rounded once per rate per document, not per line.
      (National Tax Agency, qualified invoice Q&A, question 57)
    - A document-level discount is shared across the rates in proportion to their subtotals.
    - Withholding is worked out on the amount before consumption tax and rounded down.
      Up to 1,000,000 yen: 10.21%. Above that: 102,100 yen + 20.42% of the excess.
      (National Tax Agency, Tax Answer 2795 and 2798)
*/
(function (root) {
  'use strict';

  var ZERO = BigInt(0);
  var B = function (n) { return BigInt(n); };
  var abs = function (n) { return n < ZERO ? -n : n; };

  /* Accepts "1,234.5", full-width digits and currency signs. Returns null if it is not a number. */
  function clean(value) {
    var s = String(value === null || value === undefined ? '' : value)
      .normalize('NFKC')
      .replace(/[\s,、¥$€£円%]/g, '')
      .replace(/^[−‐–—ー▲△]/, '-');
    if (s === '') return '';
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? s : null;
  }

  /* Decimal string to a scaled whole number. "12.345" with 2 places is 1235. */
  function scaled(value, places) {
    var s = clean(value);
    if (!s) return ZERO;
    var neg = s[0] === '-';
    if (neg) s = s.slice(1);
    var part = s.split('.');
    var frac = (part[1] || '').padEnd(places + 1, '0');
    var n = (B((part[0] || '0') + frac.slice(0, places + 1)) + B(5)) / B(10);
    return neg ? -n : n;
  }

  /* Division with rounding on the absolute value: floor (toward zero), round (half up) or ceil. */
  function divide(a, b, mode) {
    var neg = (a < ZERO) !== (b < ZERO);
    a = abs(a); b = abs(b);
    var q = a / b, r = a % b;
    if (r > ZERO && (mode === 'ceil' || (mode === 'round' && r * B(2) >= b))) q += B(1);
    return neg ? -q : q;
  }

  /* Share a discount across groups so the parts always add up to the whole. */
  function share(total, groups) {
    var pos = groups.filter(function (g) { return g.gross > ZERO; });
    var sum = pos.reduce(function (s, g) { return s + g.gross; }, ZERO);
    if (sum === ZERO || total === ZERO) return;
    var left = total;
    pos.forEach(function (g) {
      g.discount = total * g.gross / sum;
      g.rest = total * g.gross % sum;
      left -= g.discount;
    });
    pos.slice().sort(function (a, b) { return a.rest === b.rest ? 0 : (a.rest > b.rest ? -1 : 1); })
      .forEach(function (g) { if (left > ZERO) { g.discount += B(1); left -= B(1); } });
  }

  var JA_RATES = ['10', '8', '1', 'exempt', 'out'];
  var DECIMALS = { JPY: 0, USD: 2, EUR: 2, GBP: 2 };

  function withholding(base) {
    var line = B(1000000);
    if (base <= ZERO) return ZERO;
    if (base <= line) return base * B(1021) / B(10000);
    return (base - line) * B(2042) / B(10000) + B(102100);
  }

  function calculate(doc) {
    var ja = doc.lang === 'ja';
    var mode = ja ? (doc.rounding || 'floor') : 'round';
    var places = ja ? 0 : (doc.currency in DECIMALS ? DECIMALS[doc.currency] : 2);
    var incl = ja && doc.taxMode === 'incl';
    var rate3 = scaled(doc.taxRate, 3);
    var keys = ja ? JA_RATES : ['std', 'none'];
    var byKey = {};

    var lines = doc.items.map(function (it) {
      var unit = B(places === 2 ? 1000 : 100000);
      var amount = divide(scaled(it.qty, 3) * scaled(it.price, 2), unit, mode);
      var key = keys.indexOf(it.tax) >= 0 ? it.tax : keys[0];
      var g = byKey[key] || (byKey[key] = { key: key, gross: ZERO, held: ZERO, discount: ZERO, rest: ZERO });
      g.gross += amount;
      if (it.wh !== false) g.held += amount;
      return amount;
    });

    var groups = keys.filter(function (k) { return byKey[k]; }).map(function (k) { return byKey[k]; });
    var subtotal = lines.reduce(function (s, a) { return s + a; }, ZERO);

    var discount = ZERO, over = false;
    if (subtotal > ZERO && doc.discountType === 'pct') {
      discount = divide(subtotal * abs(scaled(doc.discountValue, 2)), B(10000), mode);
    } else if (subtotal > ZERO && doc.discountType === 'amt') {
      discount = abs(scaled(doc.discountValue, places));
    }
    if (discount > subtotal && subtotal > ZERO) { discount = subtotal; over = true; }
    share(discount, groups);

    var net = ZERO, tax = ZERO, base = ZERO;
    groups.forEach(function (g) {
      var amount = g.gross - g.discount;      /* after discount, on the basis the prices were entered */
      var pct = ja && /^\d+$/.test(g.key) ? B(g.key) : ZERO;
      if (!ja) g.tax = g.key === 'std' && !doc.reverseCharge ? divide(amount * rate3, B(100000), mode) : ZERO;
      else if (incl) g.tax = divide(amount * pct, B(100) + pct, mode);
      else g.tax = divide(amount * pct, B(100), mode);
      g.amount = amount;
      g.net = incl ? amount - g.tax : amount;
      net += g.net;
      tax += g.tax;
      if (ja && doc.withholding && g.gross !== ZERO) base += divide(g.net * g.held, g.gross, 'floor');
    });

    var total = net + tax;
    var held = ja && doc.withholding ? withholding(base) : ZERO;
    var paid = ZERO;
    if (!ja && doc.type === 'receipt') paid = clean(doc.received) ? scaled(doc.received, places) : total;
    if (!ja && doc.type === 'invoice') paid = scaled(doc.paid, places);

    var N = Number;
    return {
      places: places,
      lines: lines.map(N),
      groups: groups.map(function (g) {
        return { key: g.key, gross: N(g.gross), discount: N(g.discount), amount: N(g.amount), net: N(g.net), tax: N(g.tax) };
      }),
      subtotal: N(subtotal), discount: N(discount), discountOver: over,
      net: N(net), tax: N(tax), total: N(total),
      withholdingBase: N(base), withholding: N(held),
      paid: N(paid), payable: N(total - held - paid)
    };
  }

  /* 123456 with 2 places is "1,234.56". */
  function group(minor, places) {
    var s = String(Math.abs(minor)).padStart(places + 1, '0');
    var whole = places ? s.slice(0, -places) : s;
    return (minor < 0 ? '−' : '') + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (places ? '.' + s.slice(-places) : '');
  }

  var api = { calculate: calculate, clean: clean, group: group, DECIMALS: DECIMALS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HikaeCalc = api;
})(typeof self !== 'undefined' ? self : this);
