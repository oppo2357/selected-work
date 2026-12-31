/* Behaviour for the page. Product facts live in config.js, page text in index.html.
   Any section can be deleted from index.html: its code here then does nothing.
   Sections: helpers, palette and menu, delivery chart, playground, path, comparison, pricing, form. */
(function () {
  "use strict";
  var C = window.SITE;
  var $ = function (id) { return document.getElementById(id); };
  var still = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function count(n) { return Math.round(n).toLocaleString("en-US"); }
  function short(n) {
    if (n >= 1e6) return +(n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return +(n / 1e3).toFixed(1) + "k";
    return String(n);
  }
  function money(cents) {
    var whole = cents % 100 === 0;
    return "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
  }
  function time(ms) {
    if (ms < 1000) return Math.round(ms) + " ms";
    var s = ms / 1000;
    return (s < 100 ? +s.toFixed(1) : count(s)) + " s";
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function code(s, n) {
    var a = "0123456789abcdefghjkmnpqrstvwxyz", out = "", h = hash(s);
    for (var i = 0; i < n; i++) { out += a[h % 32]; h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0; }
    return out;
  }
  var query;
  try { query = new URLSearchParams(location.search); } catch (e) { query = new URLSearchParams(""); }
  function remember(pairs) {
    Object.keys(pairs).forEach(function (k) {
      if (pairs[k] === null || pairs[k] === false) query.delete(k); else query.set(k, pairs[k]);
    });
    try { var q = query.toString(); history.replaceState(null, "", (q ? "?" + q : location.pathname) + location.hash); } catch (e) { /* opened from disk */ }
  }
  function copy(btn, text) {
    var label = btn.querySelector("span"), before = btn.dataset.label || (btn.dataset.label = label.textContent);
    function done(ok) {
      label.textContent = ok ? "Copied" : "Press Ctrl+C";
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { label.textContent = before; }, 1600);
    }
    function old() {
      var t = document.createElement("textarea"), ok = false;
      t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;opacity:0";
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand("copy"); } catch (e) {}
      t.remove(); btn.focus(); done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, old);
    else old();
  }
  /* A row or column of tabs with arrow-key movement. */
  function tabs(root, items, current, panel, pick) {
    root.innerHTML = items.map(function (it) {
      return '<button type="button" role="tab" id="' + root.id + "-" + it.id + '" aria-controls="' + panel.id + '" data-id="' + it.id + '">' + it.html + "</button>";
    }).join("");
    var btns = [].slice.call(root.children);
    function mark(id) {
      btns.forEach(function (b) {
        var on = b.dataset.id === id;
        b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1;
      });
      if (!panel.hasAttribute("aria-label")) panel.setAttribute("aria-labelledby", root.id + "-" + id);
    }
    root.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (b) { mark(b.dataset.id); pick(b.dataset.id); }
    });
    root.addEventListener("keydown", function (e) {
      var i = btns.indexOf(document.activeElement), n = btns.length, to = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") to = (i + 1) % n;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = (i + n - 1) % n;
      if (e.key === "Home") to = 0;
      if (e.key === "End") to = n - 1;
      if (to < 0 || i < 0) return;
      e.preventDefault(); btns[to].focus(); btns[to].click();
    });
    mark(current);
    return mark;
  }
  function seg(root, name, label, options, value, pick) {
    root.setAttribute("role", "radiogroup"); root.setAttribute("aria-label", label);
    root.innerHTML = options.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(o[0]) === String(value) ? " checked" : "") + "><span>" + esc(o[1]) + "</span></label>";
    }).join("");
    root.onchange = function (e) { pick(e.target.value); };
  }

  /* ---------- Palette and menu ---------- */
  var html = document.documentElement, onPalette = [];
  if (!query.get("palette") && html.dataset.palette === "pad") html.dataset.palette = C.palette.initial;
  $("swatches").hidden = !C.palette.picker;
  [].forEach.call($("swatches").querySelectorAll("input"), function (r) {
    r.checked = r.value === html.dataset.palette;
    r.addEventListener("change", function () {
      html.dataset.palette = r.value;
      try { localStorage.setItem("palette", r.value); } catch (e) {}
      if (query.get("palette")) remember({ palette: r.value });
      onPalette.forEach(function (f) { f(); });
    });
  });
  onPalette.push(function () {
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(html).getPropertyValue("--pad").trim();
  });
  onPalette[0]();

  var menu = document.querySelector(".menu-btn"), nav = $("nav");
  function setMenu(open) { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); menu.textContent = open ? "Close" : "Menu"; }
  menu.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); } });

  /* ---------- 1. Delivery chart ----------
     A small, seeded simulation of one customer's queue. x is time, y is how far the event has got. */
  (function () {
    if (!$("line")) return;
    var cv = $("line"), cx = cv.getContext("2d"), box = $("chart");
    var ms = {}; C.stops.forEach(function (s) { ms[s.id] = s.ms; });
    var toAccept = ms.accept, toQueue = ms.accept + ms.store, toServer = ms.queue + ms.sign + ms.deliver;
    var SPEED = 0.06, GAP = innerWidth > 600 ? 40 : 74, BACK = 18, WAITS = [40, 80, 120], Y = [0.07, 0.21, 0.36, 0.90];

    var W = 0, H = 0, x0 = 0, scale = 2, now = 0, seed = 11, laneGap = 7;
    var todo = [], events = [], queue = [], lanes = {}, outages = [];
    var up = true, blocked = false, draining = false, tries = 0, nextId = 4101, done = 0;
    var paused = false, visible = true, picked = null, col = {};

    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function at(t, f, e) { todo.push({ t: t, f: f, e: e }); }
    function pt(e, t, s, kind) { e.pts.push({ t: t, s: s, lane: s === 2 ? e.lane : -1, kind: kind }); }
    function takeLane(e) { if (e.lane < 0) { var i = 0; while (lanes[i]) i++; lanes[i] = true; e.lane = i; } }

    var act = {
      send: function (t) {
        var e = { id: nextId++, t0: t, pts: [], lane: -1, fails: 0, state: "moving" };
        events.push(e);
        pt(e, t, 0, "go"); pt(e, t + toAccept, 1, "go"); pt(e, t + toQueue, 2, "go");
        at(t + toQueue, "arrive", e); at(t + GAP * (0.75 + rnd() * 0.5), "send");
      },
      arrive: function (t, e) {
        if (!blocked && !draining && !queue.length) return go(t, e);
        takeLane(e); e.pts[e.pts.length - 1].lane = e.lane;
        e.state = "waiting"; queue.push(e);
      },
      hit: function (t, e) {
        var last = e.pts[e.pts.length - 1];
        if (up) {
          e.state = "done"; e.t1 = t; done++;
          if (e.lane >= 0) { delete lanes[e.lane]; }
          if (e.probe) { e.probe = false; blocked = false; tries = 0; if (queue.length) { draining = true; at(t, "drain"); } }
          return;
        }
        last.kind = "fail"; e.fails++;
        takeLane(e); pt(e, t + BACK, 2, "back");
        at(t + BACK, "back", e);
        if (!blocked || e.probe) { at(t + BACK + WAITS[Math.min(tries, WAITS.length - 1)], "probe"); tries++; }
        blocked = true; draining = false; e.probe = false;
      },
      back: function (t, e) {
        e.state = "waiting"; queue.push(e); queue.sort(function (a, b) { return a.id - b.id; });
      },
      probe: function (t) { var e = queue.shift(); if (e) { e.probe = true; go(t, e); } else { blocked = false; } },
      drain: function (t) {
        if (blocked) return;
        var e = queue.shift(); if (e) go(t, e);
        if (queue.length) at(t + (W > 600 ? 9 : 16), "drain"); else draining = false;
      }
    };
    function go(t, e) {
      if (e.state === "waiting") pt(e, t, 2, "wait");
      e.state = "moving"; pt(e, t + toServer, 3, "go"); at(t + toServer, "hit", e);
    }
    function advance(to) {
      for (;;) {
        var k = -1;
        for (var i = 0; i < todo.length; i++) if (todo[i].t <= to && (k < 0 || todo[i].t < todo[k].t)) k = i;
        if (k < 0) break;
        var a = todo.splice(k, 1)[0]; act[a.f](a.t, a.e);
      }
      now = to;
      var from = now - (W - x0) / scale - 40;
      events = events.filter(function (e) { return e.state !== "done" || e.t1 > from; });
      outages = outages.filter(function (o) { return !o.to || o.to > from; });
      if (picked && events.indexOf(picked) < 0) pick(null);
    }
    function server(on, t) {
      up = on;
      if (on) { if (outages.length) outages[outages.length - 1].to = t; } else outages.push({ from: t, to: 0 });
    }

    function laneY(l) { return H * Y[2] + (l + 1) * laneGap; }
    function yOf(p) { return p.s === 2 ? (p.lane < 0 ? H * Y[2] : laneY(p.lane)) : H * Y[p.s]; }
    function xOf(t) { return W - (now - t) * scale; }
    function paint() {
      if (!W) return;
      var most = 0; Object.keys(lanes).forEach(function (l) { most = Math.max(most, +l + 1); });
      laneGap = Math.min(7, (H * 0.36) / Math.max(1, most));
      cx.clearRect(0, 0, W, H);
      /* paper */
      cx.strokeStyle = col.grid; cx.lineWidth = 1; cx.beginPath();
      var step = 10, first = Math.floor((now - W / scale) / step) * step;
      for (var t = first; t <= now + step; t += step) { var gx = Math.round(xOf(t)) + 0.5; cx.moveTo(gx, 0); cx.lineTo(gx, H); }
      for (var gy = 0.5; gy < H; gy += step * scale) { cx.moveTo(0, Math.round(gy) + 0.5); cx.lineTo(W, Math.round(gy) + 0.5); }
      cx.stroke();
      /* stations */
      cx.strokeStyle = col.ink; cx.lineWidth = 1.25; cx.beginPath();
      Y.forEach(function (f) { var y = Math.round(H * f) + 0.5; cx.moveTo(x0, y); cx.lineTo(W, y); });
      cx.stroke();

      cx.save(); cx.beginPath(); cx.rect(x0, 0, W - x0, H); cx.clip();
      var base = H * Y[3];
      outages.forEach(function (o) {
        var a = Math.max(x0, xOf(o.from)), b = o.to ? xOf(o.to) : W;
        if (b <= x0) return;
        cx.fillStyle = col.fail; cx.fillRect(a, base - 3, b - a, 7);
        cx.font = "560 15px " + col.sans; cx.textBaseline = "top";
        if (b - a > 100) cx.fillText("Server down", W > 600 ? a : Math.max(a, 20), base + 9);
      });
      events.forEach(function (e) { if (e !== picked) draw(e, picked ? 0.28 : 1, 1.75); });
      if (picked) draw(picked, 1, 3.5);
      cx.restore();
    }
    function draw(e, alpha, w) {
      cx.globalAlpha = alpha; cx.lineWidth = w; cx.lineJoin = "round";
      var p = e.pts, i;
      cx.strokeStyle = col.ink; cx.beginPath(); cx.moveTo(xOf(p[0].t), yOf(p[0]));
      for (i = 1; i < p.length; i++) {
        if (p[i].kind === "fail" || p[i].kind === "back") cx.moveTo(xOf(p[i].t), yOf(p[i]));
        else cx.lineTo(xOf(p[i].t), yOf(p[i]));
      }
      if (e.state === "waiting") cx.lineTo(W, yOf(p[p.length - 1]));
      cx.stroke();
      cx.strokeStyle = col.fail; cx.beginPath();
      for (i = 1; i < p.length; i++) if (p[i].kind === "fail" || p[i].kind === "back") {
        cx.moveTo(xOf(p[i - 1].t), yOf(p[i - 1])); cx.lineTo(xOf(p[i].t), yOf(p[i]));
      }
      cx.stroke();
      if (e.state === "done") { cx.fillStyle = col.ok; cx.fillRect(xOf(e.t1) - 4, yOf(p[p.length - 1]) - 4, 8, 8); }
      cx.globalAlpha = 1;
    }

    var hint = $("readout").textContent + " Slowed 16 times, with retry waits shortened to fit.";
    function say(t) { if ($("readout").textContent !== t) $("readout").textContent = t; }
    function describe(e) {
      var name = "evt_" + e.id, f = e.fails ? "failed " + (e.fails === 1 ? "once" : e.fails + " times") + ", " : "";
      if (e.state === "done") return name + ": " + f + "delivered " + Math.round(e.t1 - e.t0) + " ms after it was sent.";
      if (e.state === "waiting") return name + ": " + f + (queue.indexOf(e) ? "waiting behind " + queue.indexOf(e) + (queue.indexOf(e) === 1 ? " earlier event." : " earlier events.") : "next to be retried.");
      return name + ": " + f + "on its way.";
    }
    var note = hint;
    function pick(e) { picked = e; if (!e) say(note); }
    function tally() {
      $("n-wait").textContent = queue.length + (blocked && events.some(function (e) { return e.probe; }) ? 1 : 0);
      $("n-done").textContent = done;
      if (picked) say(describe(picked));
    }

    var last = 0, raf = 0;
    function frame(t) {
      raf = 0;
      var dt = Math.min(60, t - last || 16); last = t;
      advance(now + dt * SPEED); paint(); tally(); run();
    }
    function run() {
      var go = !paused && visible && !still.matches && !document.hidden;
      if (go && !raf) raf = requestAnimationFrame(frame);
      if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function start() { last = performance.now(); run(); }

    function colours() {
      var s = getComputedStyle(html);
      ["grid", "ink", "fail", "ok", "sans"].forEach(function (k) { col[k] = s.getPropertyValue("--" + k).trim(); });
    }
    function size() {
      var r = box.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1);
      if (!r.width || (r.width === W && r.height === H && cv.width === Math.round(W * d))) return;
      W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0);
      var left = parseFloat(getComputedStyle(document.querySelector(".hero-head")).paddingLeft);
      x0 = W > 600 ? left + 150 : 0; scale = W > 600 ? 2 : 1.1;
      [].forEach.call(document.querySelectorAll(".stations li"), function (li, i) { li.style.top = H * Y[i] + (W > 600 ? 0 : i === 3 ? -12 : 12) + "px"; });
      paint();
    }
    colours(); size();

    /* Start with a finished outage already on the paper, so the chart explains itself before anyone clicks. */
    (function () {
      var span = (W - x0) / scale, small = W <= 600, a = -span * (small ? 0.90 : 0.86), b = -span * (small ? 0.44 : 0.50);
      now = -span - 200; at(now, "send");
      advance(a); server(false, a); advance(b); server(true, b); advance(0);
      paint(); tally(); say(hint);
    })();

    new ResizeObserver(size).observe(box);
    onPalette.push(function () { colours(); paint(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; start(); }).observe(box);
    document.addEventListener("visibilitychange", start);
    (still.addEventListener ? still.addEventListener.bind(still, "change") : still.addListener.bind(still))(function () { $("pause").hidden = still.matches; start(); });
    $("pause").hidden = still.matches;
    $("pause").addEventListener("click", function () { paused = !paused; this.textContent = paused ? "Play" : "Pause"; start(); });

    $("toggle").addEventListener("click", function () {
      server(!up, now);
      this.textContent = up ? "Take their server down" : "Bring it back up";
      note = up ? "Their server is back. Waiting events go out in the order they were sent."
                : "Their server is down. Failed events return to the queue and the rest wait behind them.";
      $("live").textContent = note; picked = null; say(note);
      if (paused) $("pause").click();
      if (still.matches) { advance(now + (up ? 240 : 200)); paint(); tally(); }
    });

    function nearest(mx, my) {
      var best = null, bd = 196;
      events.forEach(function (e) {
        var p = e.pts.map(function (q) { return [xOf(q.t), yOf(q)]; });
        if (e.state === "waiting") p.push([W, p[p.length - 1][1]]);
        for (var i = 1; i < p.length; i++) {
          var ax = p[i - 1][0], ay = p[i - 1][1], dx = p[i][0] - ax, dy = p[i][1] - ay, l = dx * dx + dy * dy || 1;
          var u = Math.max(0, Math.min(1, ((mx - ax) * dx + (my - ay) * dy) / l));
          var d = Math.pow(mx - ax - u * dx, 2) + Math.pow(my - ay - u * dy, 2);
          if (d < bd) { bd = d; best = e; }
        }
      });
      return best;
    }
    function point(ev) { var r = cv.getBoundingClientRect(), x = ev.clientX - r.left; pick(x < x0 ? null : nearest(x, ev.clientY - r.top)); tally(); paint(); }
    cv.addEventListener("pointermove", point); cv.addEventListener("pointerdown", point);
    cv.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { pick(null); paint(); } });
    cv.addEventListener("blur", function () { pick(null); paint(); });
    cv.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (e.key === "Escape") { pick(null); paint(); }
      if (!d) return;
      e.preventDefault();
      var seen = events.filter(function (v) { return xOf(v.t0) > x0; }), i = picked ? seen.indexOf(picked) + d : seen.length - 4;
      picked = seen[Math.max(0, Math.min(seen.length - 1, i))] || null;
      if (picked) $("live").textContent = describe(picked);
      tally(); paint();
    });
  })();

  /* ---------- 3. Playground ---------- */
  (function () {
    if (!$("play-form")) return;
    var stop = {}; C.stops.forEach(function (s) { stop[s.id] = s; });
    var B = C.brand, KEY = B.keyPrefix + "4Kq9vR2m", WHEN = "2027-01-12T09:41:07Z";
    var types = {
      "invoice.paid": { key: "inv_20931-paid", data: { invoice: "inv_20931", amount: 4200 } },
      "user.created": { key: "usr_5518-created", data: { user: "usr_5518", plan: "team" } },
      "order.shipped": { key: "ord_77120-shipped", data: { order: "ord_77120", carrier: "dhl" } }
    };
    /* A value the visitor can change. It is highlighted wherever it appears. */
    function V(v) { this.v = v; }
    var raw = function (v) { return v instanceof V ? v.v : v; };

    var scenarios = [
      { id: "send", name: "Send an event",
        params: [
          { id: "type", label: "Event type", kind: "select", options: Object.keys(types), value: "invoice.paid" },
          { id: "region", label: "Customer's server is in", kind: "seg", options: [["us-east", "US"], ["eu-west", "EU"], ["ap-south", "India"]], value: "us-east" },
          { id: "ordered", label: "Keep events in order", kind: "switch", value: true }
        ],
        build: function (p) {
          var t = types[p.type], id = "evt_" + code("send" + p.type, 10), d = C.regions[p.region];
          var rows = C.stops.map(function (s) { return { name: s.name, ms: s.id === "deliver" ? d : s.ms }; });
          return {
            path: "/v1/events", call: ["events", "send"], go: "Event", key: t.key,
            body: { type: new V(p.type), customer: "cus_8812", ordered: new V(p.ordered), data: t.data, simulate: { region: new V(p.region) } },
            status: "202 Accepted", ms: stop.accept.ms + stop.store.ms,
            json: { id: id, status: "queued", type: new V(p.type), customer: "cus_8812", ordered: new V(p.ordered), sequence: p.ordered ? 4182 : null, attempts: 0, accepted_at: WHEN },
            rows: rows, sum: "Delivered in " + time(sum(rows.map(function (r) { return r.ms; })))
          };
        } },
      { id: "outage", name: "Their server is down",
        params: [
          { id: "fails", label: "Attempts that fail first", kind: "seg", options: [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]], value: "3" },
          { id: "retry", label: "Wait between attempts", kind: "seg", options: [["exponential", "Doubles"], ["fixed", "Stays at 5 s"]], value: "exponential" }
        ],
        build: function (p) {
          var n = +p.fails, t = types["invoice.paid"], waits = [], rows = [], d = stop.deliver.ms;
          for (var i = 0; i < n; i++) waits.push(p.retry === "fixed" ? 5000 : 5000 * Math.pow(2, i));
          rows.push({ name: "Accept and store", ms: stop.accept.ms + stop.store.ms }, { name: "Queue and sign", ms: stop.queue.ms + stop.sign.ms });
          waits.forEach(function (w, i) { rows.push({ name: "Attempt " + (i + 1) + ": 503", ms: d, bad: true }, { wait: w }); });
          rows.push({ name: "Attempt " + (n + 1) + ": 200", ms: d });
          var all = sum(rows.map(function (r) { return r.ms || r.wait; }));
          return {
            path: "/v1/events", call: ["events", "send"], go: "Event", key: t.key,
            body: { type: "invoice.paid", customer: "cus_8812", data: t.data, retry: { strategy: new V(p.retry), first: "5s" }, simulate: { status: 503, times: new V(n) } },
            status: "202 Accepted", ms: stop.accept.ms + stop.store.ms,
            json: { id: "evt_" + code("outage", 10), status: "queued", type: "invoice.paid", customer: "cus_8812", retry: { strategy: new V(p.retry), first: "5s", give_up_after: "72h" }, attempts: 0, accepted_at: WHEN },
            rows: rows, sum: "Delivered on attempt " + (n + 1) + ", after " + time(all)
          };
        } },
      { id: "duplicate", name: "Send it twice",
        params: [
          { id: "gap", label: "Send it again after", kind: "seg", options: [["2 seconds", "2 s"], ["1 hour", "1 h"], ["25 hours", "25 h"]], value: "2 seconds" }
        ],
        build: function (p) {
          var fresh = p.gap === "25 hours", t = types["invoice.paid"], id = "evt_" + code("twice", 10);
          var whole = sum(C.stops.map(function (s) { return s.ms; }));
          var rows = [{ name: "First send", ms: whole }];
          rows.push({ gap: p.gap });
          if (fresh) rows.push({ name: "Second send", ms: whole }); else rows.push({ name: "Key already seen", ms: stop.accept.ms });
          return {
            path: "/v1/events", call: ["events", "send"], go: "Event", key: t.key,
            body: { type: "invoice.paid", customer: "cus_8812", data: t.data },
            after: ["Then the same request again after ", new V(p.gap)],
            status: fresh ? "202 Accepted" : "200 OK", ms: fresh ? stop.accept.ms + stop.store.ms : stop.accept.ms,
            json: fresh ? { id: "evt_" + code("twice-again", 10), status: "queued", duplicate: false, note: "Keys are kept for 24 hours", accepted_at: "2027-01-13T10:41:07Z" }
                        : { id: id, status: "delivered", duplicate: true, attempts: 1, accepted_at: WHEN },
            rows: rows, sum: fresh ? "Delivered twice, because the key had expired" : "Delivered once"
          };
        } },
      { id: "replay", name: "Replay past events",
        params: [
          { id: "hours", label: "From the last", kind: "seg", options: [["1", "1 h"], ["6", "6 h"], ["24", "24 h"]], value: "6" },
          { id: "failed", label: "Only the ones that failed", kind: "switch", value: true }
        ],
        build: function (p) {
          var n = +p.hours * (p.failed ? 13 : 214), rows = [
            { name: "Find events", ms: 38 }, { name: "Queue in order", ms: Math.max(4, Math.round(n * 0.05)) }, { name: "Deliver " + count(n), ms: n * 2 }];
          return {
            path: "/v1/replays", call: ["replays", "create"], go: "Replay", key: null,
            body: { customer: "cus_8812", since: new V(p.hours + "h"), status: new V(p.failed ? "failed" : "any") },
            status: "202 Accepted", ms: 38,
            json: { id: "rpl_" + code("replay" + p.hours + p.failed, 10), status: "running", customer: "cus_8812", since: new V(p.hours + "h"), matched: n, order: "original", rate_per_second: 500, created_at: WHEN },
            rows: rows, sum: "Replayed in " + time(sum(rows.map(function (r) { return r.ms; })))
          };
        } }
    ];

    /* Writers. \u0001 and \u0002 mark the values the visitor controls. */
    function lit(v, py) {
      var x = raw(v), s = x === null ? (py ? "None" : "null") : typeof x === "string" ? '"' + x + '"' : typeof x === "boolean" && py ? (x ? "True" : "False") : String(x);
      return v instanceof V ? "\u0001" + s + "\u0002" : s;
    }
    var isObj = function (v) { return v && typeof v === "object" && !(v instanceof V); };
    function camel(k) { return k.replace(/_(\w)/g, function (_, c) { return c.toUpperCase(); }); }
    function pascal(k) { k = camel(k); return k[0].toUpperCase() + k.slice(1); }
    function inline(o, f, py) { return Object.keys(o).map(function (k) { return f(k) + lit(o[k], py); }).join(", "); }
    var q = function (k) { return '"' + k + '": '; };
    function json(o, pad) {
      var ks = Object.keys(o);
      return "{\n" + ks.map(function (k) {
        var v = o[k];
        return pad + "  " + q(k) + (!isObj(v) ? lit(v) : Object.keys(v).length > 2 ? json(v, pad + "  ") : "{ " + inline(v, q) + " }");
      }).join(",\n") + "\n" + pad + "}";
    }
    var writers = {
      curl: function (r) {
        return "curl " + B.apiHost + r.path + " \\\n  -H \"Authorization: Bearer " + KEY + "\" \\\n  -H \"Content-Type: application/json\" \\\n" +
          (r.key ? "  -H \"Idempotency-Key: " + r.key + "\" \\\n" : "") + "  -d '" + json(r.body, "  ") + "'";
      },
      ts: function (r) {
        var lines = Object.keys(r.body).map(function (k) {
          var v = r.body[k]; return "  " + camel(k) + ": " + (isObj(v) ? "{ " + inline(v, function (x) { return camel(x) + ": "; }) + " }" : lit(v)) + ",";
        });
        if (r.key) lines.push('  idempotencyKey: "' + r.key + '",');
        return 'import { ' + B.name + ' } from "' + B.npm + '";\n\nconst client = new ' + B.name + "(process.env." + B.name.toUpperCase() + "_KEY);\n\nconst " +
          r.go.toLowerCase() + " = await client." + r.call.join(".") + "({\n" + lines.join("\n") + "\n});";
      },
      py: function (r) {
        var lines = Object.keys(r.body).map(function (k) {
          var v = r.body[k]; return "    " + k + "=" + (isObj(v) ? "{" + inline(v, q, true) + "}" : lit(v, true)) + ",";
        });
        if (r.key) lines.push('    idempotency_key="' + r.key + '",');
        return "import os\nfrom " + B.pip + " import " + B.name + "\n\nclient = " + B.name + '(os.environ["' + B.name.toUpperCase() + '_KEY"])\n\n' +
          r.go.toLowerCase() + " = client." + r.call.join(".") + "(\n" + lines.join("\n") + "\n)";
      },
      go: function (r) {
        var pkg = B.pip, keys = Object.keys(r.body).concat(r.key ? ["idempotency_key"] : []);
        var wide = Math.max.apply(null, keys.map(function (k) { return pascal(k).length; })) + 2;
        var lines = keys.map(function (k) {
          var v = k === "idempotency_key" ? r.key : r.body[k], name = pascal(k) + ":";
          while (name.length < wide) name += " ";
          return "\t" + name + (isObj(v) ? pkg + ".Map{" + inline(v, q) + "}" : lit(v)) + ",";
        });
        return 'import "' + B.go + '"\n\nclient := ' + pkg + ".New(os.Getenv(\"" + B.name.toUpperCase() + '_KEY"))\n\n' +
          r.go.toLowerCase() + ", err := client." + pascal(r.call[0]) + "." + pascal(r.call[1]) + "(ctx, " + pkg + "." + r.go + "Params{\n" + lines.join("\n") + "\n})";
      }
    };
    var langs = [["curl", "curl", "# "], ["ts", "TypeScript", "// "], ["py", "Python", "# "], ["go", "Go", "// "]];
    function paint(el, text) {
      el.innerHTML = esc(text).replace(/\u0001/g, "<mark>").replace(/\u0002/g, "</mark>")
        .replace(/^((?:#|\/\/) .*)$/gm, '<span class="c">$1</span>');
    }
    var plain = function (s) { return s.replace(/[\u0001\u0002]/g, ""); };

    var sc = scenarios.filter(function (s) { return s.id === query.get("run"); })[0] || scenarios[0];
    var lang = writers[query.get("lang")] ? query.get("lang") : "curl";
    var values = {}, req, codeText = "", jsonText = "", timers = [];
    scenarios.forEach(function (s) { values[s.id] = {}; s.params.forEach(function (p) { values[s.id][p.id] = p.value; }); });

    function drawCode() {
      req = sc.build(values[sc.id]);
      codeText = writers[lang](req);
      if (req.after) codeText += "\n\n" + langs.filter(function (l) { return l[0] === lang; })[0][2] + req.after[0] + lit(req.after[1]).replace(/"/g, "");
      paint($("code").firstChild, codeText);
    }
    function drawParams() {
      $("params").innerHTML = "";
      sc.params.forEach(function (p) {
        var d = document.createElement("div"), v = values[sc.id][p.id];
        function set(x) { values[sc.id][p.id] = x; drawCode(); stale(); }
        if (p.kind === "switch") {
          d.innerHTML = '<label class="switch"><span>' + p.label + '</span><input type="checkbox" role="switch"' + (v ? " checked" : "") + "></label>";
          d.querySelector("input").onchange = function () { set(this.checked); };
        } else if (p.kind === "select") {
          d.innerHTML = '<label class="param-label" for="p-' + p.id + '">' + p.label + '</label><select id="p-' + p.id + '">' + p.options.map(function (o) { return "<option" + (o === v ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select>";
          d.querySelector("select").onchange = function () { set(this.value); };
        } else {
          d.innerHTML = '<span class="param-label" aria-hidden="true">' + p.label + '</span><div class="seg"></div>';
          seg(d.querySelector(".seg"), "p-" + p.id, p.label, p.options, v, set);
        }
        $("params").appendChild(d);
      });
    }
    function stale() {
      timers.forEach(clearTimeout); timers = [];
      $("res").classList.add("stale"); $("trace").classList.add("stale");
      $("res-title").textContent = "Run the request to update"; $("trace-sum").textContent = "";
    }
    function span(v) { return v >= 60000 ? +(v / 60000).toFixed(1) + " min" : time(v); }
    function run(quick) {
      timers.forEach(clearTimeout); timers = [];
      $("res").classList.remove("stale"); $("trace").classList.remove("stale");
      jsonText = json(req.json, "");
      var active = sum(req.rows.map(function (r) { return r.ms || 0; })), from = 0;
      $("trace-rows").innerHTML = req.rows.map(function (r) {
        if (!r.ms) return '<li class="trace-wait"><span>' + (r.wait ? "Wait" : "Later") + '</span><b></b><span class="t">' + (r.wait ? span(r.wait) : r.gap.replace(/ (\w)\w+/, " $1")) + "</span></li>";
        var h = '<li class="trace-row' + (r.bad ? " bad" : "") + '"><span class="nm">' + r.name + '</span><span class="bar"><i style="left:' + (from / active * 100).toFixed(2) + "%;width:" + (r.ms / active * 100).toFixed(2) + '%"></i></span><span class="t">' + time(r.ms) + "</span></li>";
        from += r.ms; return h;
      }).join("");
      function head() { $("res-title").textContent = req.status + " in " + time(req.ms); paint($("json").firstChild, jsonText); }
      function end() { $("trace-sum").textContent = req.sum; if (!quick) $("play-live").textContent = req.status + ". " + req.sum + "."; }
      if (quick || still.matches) { head(); end(); return; }
      var rows = [].slice.call($("trace-rows").children), each = Math.min(110, 900 / rows.length);
      rows.forEach(function (li) { li.style.visibility = "hidden"; });
      $("res-title").textContent = "Sending"; $("json").firstChild.textContent = ""; $("trace-sum").textContent = "";
      timers.push(setTimeout(head, 160));
      rows.forEach(function (li, i) { timers.push(setTimeout(function () { li.style.visibility = ""; }, 160 + each * (i + 1))); });
      timers.push(setTimeout(end, 200 + each * (rows.length + 1)));
    }

    $("scen-list").innerHTML = scenarios.map(function (s) {
      return '<label><input type="radio" name="scenario" value="' + s.id + '"' + (s === sc ? " checked" : "") + "><span>" + s.name + "</span></label>";
    }).join("");
    $("scen-list").addEventListener("change", function (e) {
      sc = scenarios.filter(function (s) { return s.id === e.target.value; })[0];
      remember({ run: sc.id === "send" ? null : sc.id });
      drawParams(); drawCode(); run(false);
    });
    tabs($("langs"), langs.map(function (l) { return { id: l[0], html: l[1] }; }), lang, $("code"), function (id) {
      lang = id; remember({ lang: id === "curl" ? null : id }); drawCode(); $("code").scrollTop = $("code").scrollLeft = 0;
    });
    $("play-form").addEventListener("submit", function (e) { e.preventDefault(); run(false); });
    $("copy-code").addEventListener("click", function () { copy(this, plain(codeText)); });
    $("copy-res").addEventListener("click", function () { copy(this, plain(jsonText)); });
    drawParams(); drawCode(); run(true);
  })();

  /* ---------- 4. Path of one event ---------- */
  (function () {
    if (!$("stops")) return;
    var S = C.stops, cur = S[S.length - 1].id;
    $("path-total").textContent = sum(S.map(function (s) { return s.ms; }));
    $("ruler").innerHTML = S.map(function (s) { return '<i data-id="' + s.id + '" style="flex:' + s.ms + ' 1 0"></i>'; }).join("");
    function show(id) {
      cur = id;
      var s = S.filter(function (x) { return x.id === id; })[0];
      $("stop-text").textContent = s.text; $("stop-fail").textContent = s.fail;
      [].forEach.call($("ruler").children, function (b) { b.classList.toggle("on", b.dataset.id === id); });
    }
    var mark = tabs($("stops"), S.map(function (s) { return { id: s.id, html: "<span>" + s.name + "</span><span>" + s.ms + " ms</span>" }; }), cur, $("stop-detail"), show);
    $("ruler").addEventListener("click", function (e) { var b = e.target.closest("i"); if (b) { mark(b.dataset.id); show(b.dataset.id); } });
    show(cur);
  })();

  /* ---------- 6. Pricing (used by the comparison too) ---------- */
  var P = C.pricing;
  function priceOf(plan, u) {
    var no = null, lines = [], base = Math.round(plan.base * 100 * (u.annual ? 1 - P.annualDiscount : 1));
    if (plan.maxSeats && u.seats > plan.maxSeats) no = "Up to " + plan.maxSeats + " seats";
    else if (plan.maxGb && u.gb > plan.maxGb) no = "Up to " + plan.maxGb + " GB";
    if (u.needs && u.needs.length && plan.id !== "enterprise") no = P.enterpriseOnly.filter(function (n) { return n.id === u.needs[0]; })[0].no || "Not available";
    lines.push({ name: plan.name + " plan", note: short(plan.events) + " events, " + count(plan.gb) + " GB and " + plan.seats + " seats included", cents: base });
    var ev = Math.max(0, u.events - plan.events), gb = Math.max(0, u.gb - plan.gb), st = Math.max(0, u.seats - plan.seats);
    if (ev) lines.push({ name: short(ev) + " more events", note: "$" + plan.perThousand + " per 1,000", cents: Math.round(ev / 1000 * plan.perThousand * 100) });
    if (gb) lines.push({ name: count(gb) + " GB more archive", note: "$" + plan.perGb.toFixed(2) + " per GB", cents: Math.round(gb * plan.perGb * 100) });
    if (st) lines.push({ name: st + (st === 1 ? " more seat" : " more seats"), note: "$" + plan.perSeat + " each", cents: Math.round(st * plan.perSeat * 100) });
    return { plan: plan, no: no, lines: lines, base: base, total: sum(lines.map(function (l) { return l.cents; })) };
  }
  function best(u) {
    var all = P.plans.map(function (p) { return priceOf(p, u); });
    return { all: all, pick: all.filter(function (r) { return !r.no; }).sort(function (a, b) { return a.total - b.total; })[0] };
  }

  var use = { events: P.defaults.events, gb: P.defaults.gb, seats: P.defaults.seats, annual: P.defaults.annual, needs: [] }, result;
  (function () {
    function clamp(k, v) { var l = P.limits[k]; return Math.min(l[1], Math.max(l[0], Math.round(v))); }
    ["events", "gb", "seats"].forEach(function (k) { var v = parseFloat(query.get(k)); if (v > 0) use[k] = clamp(k, v); });
    if (query.get("annual")) use.annual = query.get("annual") === "1";
    use.needs = P.enterpriseOnly.map(function (n) { return n.id; }).filter(function (id) { return (query.get("needs") || "").split(",").indexOf(id) >= 0; });

    [].forEach.call(document.querySelectorAll("#matrix tr"), function (tr) {
      [].slice.call(tr.children, 1).forEach(function (c, i) { if (P.plans[i]) c.dataset.name = P.plans[i].name; });
    });
    if (!$("price-form")) { if ($("f-attach")) { $("f-attach").checked = false; $("f-attach").parentNode.hidden = true; } return; }
    var fields = [
      { id: "events", label: "Events a month", show: short, say: function (v) { return count(v) + " events a month"; } },
      { id: "gb", label: "Payload archive", show: function (v) { return count(v) + " GB"; }, say: function (v) { return count(v) + " gigabytes"; } },
      { id: "seats", label: "Team seats", show: String, say: function (v) { return v + " seats"; } }
    ];
    function toPos(k, v) { var l = P.limits[k]; return Math.round(1000 * Math.log(v / l[0]) / Math.log(l[1] / l[0])); }
    function toVal(k, p) {
      var l = P.limits[k], v = l[0] * Math.pow(l[1] / l[0], p / 1000), m = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1));
      return clamp(k, Math.round(v / m) * m);
    }
    $("sliders").innerHTML = fields.map(function (f) {
      return '<div class="slider"><div class="slider-top"><label for="i-' + f.id + '">' + f.label + '</label><input id="i-' + f.id + '" type="text" inputmode="text" autocomplete="off" spellcheck="false"></div><input id="r-' + f.id + '" type="range" min="0" max="1000" aria-label="' + f.label + '"></div>';
    }).join("");
    fields.forEach(function (f) {
      var box = $("i-" + f.id), r = $("r-" + f.id);
      f.sync = function (text) {
        var pos = toPos(f.id, use[f.id]);
        r.value = pos; r.style.setProperty("--fill", pos / 10 + "%"); r.setAttribute("aria-valuetext", f.say(use[f.id]));
        if (text) { box.value = f.show(use[f.id]); box.removeAttribute("aria-invalid"); }
      };
      r.addEventListener("input", function () { use[f.id] = toVal(f.id, +r.value); f.sync(true); r.style.setProperty("--fill", r.value / 10 + "%"); render(); });
      r.addEventListener("change", save);
      r.addEventListener("keydown", function (e) {
        var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key];
        if (!d) return;
        e.preventDefault();
        var v = use[f.id], m = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1));
        use[f.id] = clamp(f.id, v + d * m); f.sync(true); render(); save();
      });
      function read(fix) {
        var m = box.value.replace(/,/g, "").match(/^\s*(\d*\.?\d+)\s*(k|m|b|gb|tb)?\s*$/i);
        if (!m) { if (fix) f.sync(true); else box.setAttribute("aria-invalid", "true"); return; }
        var unit = (m[2] || "").toLowerCase(), v = +m[1] * ({ k: 1e3, m: 1e6, b: 1e9, tb: 1e3 }[unit] || 1);
        box.removeAttribute("aria-invalid"); use[f.id] = clamp(f.id, v); f.sync(fix); render();
      }
      box.addEventListener("input", function () { read(false); });
      box.addEventListener("change", function () { read(true); save(); });
      box.addEventListener("focus", function () { box.select(); });
      f.sync(true);
    });
    $("needs").innerHTML = P.enterpriseOnly.map(function (n) {
      return '<label><input type="checkbox" value="' + n.id + '"' + (use.needs.indexOf(n.id) >= 0 ? " checked" : "") + "><span>" + n.label + "</span></label>";
    }).join("");
    $("needs").addEventListener("change", function () {
      use.needs = [].map.call($("needs").querySelectorAll(":checked"), function (c) { return c.value; }); render(); save();
    });
    seg($("cycle"), "cycle", "Base fee billing", [["0", "Monthly"], ["1", "Yearly, " + P.annualDiscount * 100 + "% off"]], use.annual ? "1" : "0", function (v) { use.annual = v === "1"; render(); save(); });

    function save() {
      remember({ events: use.events, gb: use.gb, seats: use.seats, annual: use.annual ? "1" : null, needs: use.needs.length ? use.needs.join(",") : null });
      $("price-live").textContent = result.pick.plan.name + ", " + money(result.pick.total) + " a month";
    }
    function quoteRows(r) {
      var q = r.plan.quote; if (!q) return [];
      var d = new Date(); d.setDate(d.getDate() + q.validDays);
      return [["Quote", "Q-" + code([use.events, use.gb, use.seats, use.annual, use.needs].join(), 6).toUpperCase()],
        ["Term", q.termMonths + " months"], ["Total over the term", money(r.total * q.termMonths)],
        ["Uptime commitment", q.sla], ["First reply", q.response],
        ["Valid until", d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })]];
    }
    function render() {
      result = best(use);
      var r = result.pick, id = r.plan.id;
      $("bill-plan").textContent = r.plan.name;
      $("bill-total").textContent = money(r.total);
      $("bill-why").textContent = (use.needs.length ? "The options you ticked are only on " + r.plan.name + "." : r.plan.name + " is the cheapest plan that fits.") +
        (use.annual ? " The base fee is billed once a year as " + money(r.base * 12) + ", and usage monthly." : "");
      $("bill-lines").innerHTML = r.lines.map(function (l) {
        return '<tr><th scope="row">' + l.name + "<small>" + l.note + "</small></th><td>" + money(l.cents) + "</td></tr>";
      }).join("") + '<tr class="sum"><th scope="row">Total a month</th><td>' + money(r.total) + "</td></tr>";
      var q = quoteRows(r);
      $("quote").hidden = !q.length;
      $("quote").innerHTML = q.map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join("");
      $("bill-cta").textContent = q.length ? "Request this quote" : "Try " + r.plan.name + " in a sandbox";
      $("bill-alt").innerHTML = result.all.map(function (a) {
        return "<tr" + (a === r ? ' class="pick"' : "") + '><th scope="row">' + a.plan.name + (a === r ? ", recommended" : "") + "</th><td>" + (a.no ? a.no : money(a.total)) + "</td></tr>";
      }).join("");
      if ($("ask-est")) $("ask-est").textContent = estimate();
      [].forEach.call(document.querySelectorAll("#matrix tr"), function (tr) {
        [].slice.call(tr.children, 1).forEach(function (c, i) {
          var p = P.plans[i]; if (!p) return;
          c.dataset.plan = p.id; c.classList.toggle("pick", p.id === id);
          if (c.tagName === "TH") c.innerHTML = p.name + "<small>" + (p.id === id ? "Fits your estimate" : "&nbsp;") + "</small>";
        });
      });
    }
    function estimate() {
      var r = result.pick;
      return r.plan.name + ", " + short(use.events) + " events, " + count(use.gb) + " GB, " + use.seats + (use.seats === 1 ? " seat, " : " seats, ") + money(r.total) + " a month";
    }
    window.SITE.estimate = estimate;
    $("copy-bill").addEventListener("click", function () {
      var r = result.pick, link = /^http/.test(location.protocol) ? "\n\n" + location.href.split("#")[0] + "#pricing" : "";
      copy(this, C.brand.name + " estimate\n" + estimate() + "\n\n" + r.lines.map(function (l) { return l.name + ": " + money(l.cents); }).join("\n") + "\nTotal a month: " + money(r.total) +
        quoteRows(r).map(function (x) { return "\n" + x[0] + ": " + x[1]; }).join("") + link);
    });
    render();
  })();

  /* ---------- 5. Comparison ---------- */
  (function () {
    if (!$("cmp-body")) return;
    var D = C.benchmark, metric = "latency", cond = "healthy", vol = D.cost.volumes[1];
    var body = $("cmp-body"), MAX = 1e6, MIN = 10;
    var pos = function (v) { return Math.log(v / MIN) / Math.log(MAX / MIN) * 100; };
    function row(i, track, vals) {
      return '<div class="cmp-row' + (i === D.approaches.length - 1 ? " us" : "") + '"><span>' + D.approaches[i] + "</span>" + track + '<span class="vals">' + vals.map(function (v) { return '<span data-k="' + v[0] + '">' + v[1] + "</span>"; }).join("") + "</span></div>";
    }
    function frame(key, heads, rows, ticks) {
      body.style.setProperty("--n", heads.length); body.style.setProperty("--cols", heads.length * 88 + "px");
      body.innerHTML = '<div class="cmp-row head"><span></span><span class="key">' + key + '</span><span class="vals">' + heads.map(function (h) { return "<span>" + h + "</span>"; }).join("") + "</span></div>" + rows.join("") +
        '<div class="cmp-row axis" aria-hidden="true"><span></span><div class="ticks">' + ticks.map(function (t) { return '<span style="left:' + t[0] + '%">' + t[1] + "</span>"; }).join("") + "</div><span></span></div>";
    }
    function note(a, b) { $("cmp-note").innerHTML = "<strong>" + a + "</strong>" + b; }

    function costOf(events) {
      var K = D.cost, us = best({ events: events, gb: K.gb, seats: K.seats, annual: false, needs: [] }).pick;
      return K.own.map(function (o) {
        return o.maxEvents && events > o.maxEvents ? null : [Math.round(o.fixed * 100 + events / 1e6 * o.perMillion * 100), o.hours * K.hourly * 100];
      }).concat([[us.total, K.vendorHours * K.hourly * 100]]);
    }
    function draw() {
      if (metric === "latency") {
        frame("<span><i></i>p50 and p95</span><span><i class=\"f\"></i>p99</span>", ["p50", "p95", "p99"], D.latency[cond].map(function (v, i) {
          return row(i, '<div class="track log"><span class="ln" style="left:' + pos(v[0]) + "%;width:" + (pos(v[2]) - pos(v[0])) + '%"></span>' +
            v.map(function (x, j) { return '<span class="pt' + (j === 2 ? " p99" : "") + '" style="left:' + pos(x) + '%"></span>'; }).join("") + "</div>",
            [["p50", time(v[0])], ["p95", time(v[1])], ["p99", time(v[2])]]);
        }), [[0, "10 ms"], [20, "100 ms"], [40, "1 s"], [60, "10 s"], [80, "100 s"], [100, "1,000 s"]]);
        if (cond === "healthy") note("When every server is healthy, your own queue is nearly as fast", "Time from the API call to the customer's 2xx, to 400 test servers for 30 minutes, with each system at a tenth of its highest rate.");
        else note("One slow customer holds up everyone in a shared queue", "The same test, with 20 of the 400 servers taking 10 seconds to answer. Figures are for the 380 healthy customers.");
      } else if (metric === "throughput") {
        var top = 5000;
        frame("Events delivered each second", ["Each second"], D.throughput[cond].map(function (v, i) {
          return row(i, '<div class="track"><span class="br" style="width:' + v / top * 100 + '%"></span></div>', [["Events each second", count(v)]]);
        }), [[0, "0"], [50, "2,500"], [100, "5,000"]]);
        if (cond === "healthy") note("Highest rate held for 30 minutes", "The cron job sends one event at a time. Your own queue ran on three workers with 60 connections each. Our test stopped at 5,000 events a second.");
        else note("Slow servers tie up shared workers", "The same test, with 20 of the 400 servers taking 10 seconds to answer.");
      } else {
        var c = costOf(vol), max = Math.max.apply(null, c.map(function (x) { return x ? x[0] + x[1] : 0; }));
        var unit = max > 160000 ? 100000 : 50000, end = Math.ceil(max / unit) * unit;
        frame('<span><i class="b1"></i>Service</span><span><i class="b2"></i>Engineer time</span>', ["Service", "Engineer", "Total"], c.map(function (x, i) {
          if (!x) return row(i, "<span>Cannot keep up at this volume</span>", [["Service", "–"], ["Engineer", "–"], ["Total", "–"]]);
          return row(i, '<div class="track"><span class="br" style="width:' + x[0] / end * 100 + '%"></span><span class="br b2" style="left:calc(' + x[0] / end * 100 + "% + 2px);width:calc(" + x[1] / end * 100 + '% - 2px)"></span></div>',
            [["Service", money(x[0])], ["Engineer", money(x[1])], ["Total", money(x[0] + x[1])]]);
        }), [[0, "$0"], [50, money(end / 2)], [100, money(end)]]);
        var us = c[c.length - 1], own = c[1], diff = own[0] + own[1] - us[0] - us[1];
        note(diff > 0 ? C.brand.name + " costs " + money(diff) + " a month less than your own queue" : "At this volume, your own queue costs " + money(-diff) + " a month less",
          "Assumes $" + D.cost.hourly + " an hour, with " + D.cost.own[0].hours + " hours a month on a cron job, " + D.cost.own[1].hours + " on a queue and " + D.cost.vendorHours + " on " + C.brand.name + ". " + C.brand.name + " is priced with " + D.cost.gb + " GB and " + D.cost.seats + " seats.");
      }
    }
    function conds() {
      if (metric === "cost") seg($("cmp-cond"), "cond", "Events a month", D.cost.volumes.map(function (v) { return [v, short(v) + " events"]; }), vol, function (v) { vol = +v; draw(); });
      else seg($("cmp-cond"), "cond", "Condition", [["healthy", "All servers healthy"], ["slow", "1 in 20 is slow"]], cond, function (v) { cond = v; draw(); });
    }
    tabs($("cmp-tabs"), [{ id: "latency", html: "Latency" }, { id: "throughput", html: "Throughput" }, { id: "cost", html: "Monthly cost" }], metric, $("cmp-panel"), function (id) { metric = id; conds(); draw(); });
    conds(); draw();
  })();

  /* ---------- 9. Request form ---------- */
  (function () {
    if (!$("ask-form")) return;
    var form = $("ask-form"), rules = {
      email: function (v) { return !v ? "Enter your work email." : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Check the email address. It should look like name@company.com."; },
      company: function (v) { return v ? "" : "Enter your company name."; },
      current: function (v) { return v ? "" : "Choose how you send webhooks today."; }
    };
    function check(el) {
      var msg = rules[el.name](el.value.trim());
      $(el.getAttribute("aria-describedby")).textContent = msg;
      if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
      return !msg;
    }
    var fields = Object.keys(rules).map(function (n) { return form.elements[n]; });
    fields.forEach(function (el) {
      el.addEventListener("blur", function () { if (el.value.trim()) check(el); });
      el.addEventListener("input", function () { if (el.hasAttribute("aria-invalid")) check(el); });
    });
    function finish(sent, d) {
      $("done-title").textContent = sent ? "Request sent" : "Your request is ready";
      $("done-text").textContent = sent ? "We will email your test keys to " + d.email + "." : "This is a preview, so nothing was sent. These are the details a live form would deliver.";
      $("done-list").innerHTML = [["Email", d.email], ["Company", d.company], ["Today", d.current]].concat(d.estimate ? [["Estimate", d.estimate]] : [])
        .map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
      $("ask-edit").hidden = sent;
      $("ask-form-wrap").hidden = true; $("ask-done").hidden = false; $("ask-done").focus();
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      $("ask-err").textContent = "";
      var bad = fields.filter(function (el) { return !check(el); });
      if (bad.length) { bad[0].focus(); return; }
      var d = { email: form.elements.email.value.trim(), company: form.elements.company.value.trim(), current: form.elements.current.value, estimate: $("f-attach").checked && C.estimate ? C.estimate() : "" };
      if (!C.form.endpoint) { finish(false, d); return; }
      var b = $("ask-send"); b.disabled = true; b.textContent = "Sending";
      fetch(C.form.endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(d) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); finish(true, d); })
        .catch(function () { $("ask-err").textContent = "The request did not go through. Your details are still here, so please try again."; })
        .then(function () { b.disabled = false; b.textContent = "Request sandbox"; });
    });
    $("ask-edit").addEventListener("click", function () { $("ask-done").hidden = true; $("ask-form-wrap").hidden = false; form.elements.email.focus(); });
  })();
})();
