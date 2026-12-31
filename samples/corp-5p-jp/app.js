/* ==========================================================================
   コーポレート＋採用サイト 5ページキット
   外部ライブラリは使っていません。各ページに必要な部分だけが動きます。
     1. 設定
     2. スマホのメニュー
     3. TOP: 62時間の帯
     4. 会社案内: 目次の現在位置
     5. 事業と実績: 絞り込み
     6. 採用情報: リンク先の募集要項を開く
     7. お問い合わせ: 入力チェック、確認、送信
   ========================================================================== */
(() => {
  "use strict";

  /* 1. 設定 ================================================================ */
  const CONFIG = {
    // お問い合わせの送信先URL。フォーム受信サービスや自社サーバーのURLを入れると、
    // 入力内容を POST（FormData）で送ります。空のままなら、送信せずに完了画面だけを表示します。
    formEndpoint: "",
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  document.documentElement.classList.add("js");

  /* 2. スマホのメニュー ==================================================== */
  const header = $(".header");
  const menuBtn = $(".menu-btn");
  if (header && menuBtn) {
    const others = $$("main, .footer, .skip");
    const setMenu = (open) => {
      header.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      $(".menu-btn__text", menuBtn).textContent = open ? "閉じる" : "メニュー";
      document.body.classList.toggle("is-locked", open);
      others.forEach((el) => { el.inert = open; });
    };
    const isOpen = () => header.classList.contains("is-open");
    menuBtn.addEventListener("click", () => setMenu(!isOpen()));
    $$(".nav a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen()) { setMenu(false); menuBtn.focus(); }
    });
    matchMedia("(min-width: 961px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });
  }

  /* 画面に入ったら帯を伸ばす（会社ごとの実績の帯で使用） */
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-seen"); seen.unobserve(en.target); }
    });
  }, { threshold: 0.3 });
  $$("[data-grow]").forEach((el) => seen.observe(el));

  /* 3. TOP: 62時間の帯 =====================================================
     金曜18時からの経過時間（0〜62）を1つの値として持ち、
     時刻、作業の説明、写真、つまみの位置をまとめて更新します。 */
  const shift = $("[data-shift]");
  if (shift) {
    const TOTAL = 62;
    // [始まりの時間, 作業の説明]
    const TASKS = [
      [0, "ラインを止め、電源と油圧を切り離す"],
      [3, "配管を外し、床にレールを敷く"],
      [12, "ジャッキで浮かせ、レールに載せる"],
      [24, "レールの上を、12メートル横に引く"],
      [36, "新しい基礎に降ろし、水平を合わせる"],
      [46, "配管と電気をつなぎ直す"],
      [54, "試し打ちをして、製品の寸法を測る"],
      [61, "引き渡し。ラインが動き出す"],
    ];
    const PHOTOS = [[0, 1], [24, 2], [36, 3]]; // [始まりの時間, 写真の番号]
    const NIGHTS = [[3, 12], [24, 36], [48, 60]]; // 写真を暗くする時間帯
    const DAYS = ["金曜", "土曜", "日曜", "月曜"];

    const range = $("input", shift);
    const track = $(".track", shift);
    const stage = $(".shift__stage", shift);
    const day = $("[data-day]", shift);
    const time = $("[data-time]", shift);
    const task = $("[data-task]", shift);
    const play = $(".shift__play", shift);
    const latest = (list, h) => list.filter(([from]) => from <= h).at(-1)[1];
    let raf = 0;

    const show = (h) => {
      const half = Math.round(h * 2) / 2;       // 表示は30分きざみ
      const clock = 18 + half;
      const dayText = DAYS[Math.floor(clock / 24)];
      const timeText = `${Math.floor(clock % 24)}:${half % 1 ? "30" : "00"}`;
      const taskText = latest(TASKS, h);
      range.value = h;
      range.setAttribute("aria-valuetext", `${dayText} ${timeText} ${taskText}`);
      track.style.setProperty("--x", h / TOTAL);
      day.textContent = dayText;
      time.textContent = timeText;
      if (task.textContent !== taskText) task.textContent = taskText;
      const photo = String(latest(PHOTOS, h));
      $$("img", stage).forEach((img) => img.classList.toggle("is-on", img.dataset.photo === photo));
      stage.classList.toggle("is-night", NIGHTS.some(([a, b]) => h >= a && h < b));
    };

    // つまみの移動量と、コロの回転角を画面幅に合わせる（コロの半径は約6px）
    const measure = () => {
      const w = track.clientWidth;
      track.style.setProperty("--w", `${w}px`);
      track.style.setProperty("--w-deg", ((w - 60) / 6.25) * (180 / Math.PI));
    };
    new ResizeObserver(measure).observe(track);
    measure();

    const label = (playing) => {
      $("span", play).textContent = playing ? "止める" : "はじめから見る";
      $("path", play).setAttribute("d", playing ? "M1 1h4v12H1zM9 1h4v12H9z" : "M2 1l11 6-11 6z");
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; label(false); };
    const run = (ms) => {
      const t0 = performance.now();
      label(true);
      const step = (now) => {
        const p = Math.max(0, Math.min((now - t0) / ms, 1));
        show(p * TOTAL);
        if (p < 1) raf = requestAnimationFrame(step); else stop();
      };
      raf = requestAnimationFrame(step);
    };

    play.addEventListener("click", () => { if (raf) stop(); else run(9000); });
    range.addEventListener("input", () => { stop(); show(Number(range.value)); });
    range.addEventListener("keydown", (e) => {
      const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[e.key];
      if (!move) return;
      e.preventDefault();
      stop();
      show(Math.max(0, Math.min(TOTAL, Math.round(Number(range.value)) + move)));
    });

    // 開いたときに一度だけ動かす。動きを減らす設定の人には、月曜の朝を最初から見せる。
    show(calm.matches ? TOTAL : 0);
    if (!calm.matches) {
      const photos = $$("img", stage).map((img) => (img.decode ? img.decode().catch(() => {}) : null));
      Promise.all(photos).then(() => setTimeout(() => {
        if (!raf && Number(range.value) === 0) run(7000);
      }, 900));
    }
  }

  /* 4. 会社案内: 目次の現在位置 ============================================ */
  const toc = $$(".facts__nav a");
  if (toc.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        toc.forEach((a) => {
          if (a.hash === `#${en.target.id}`) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-25% 0px -65% 0px" });
    toc.forEach((a) => { const el = $(a.hash); if (el) spy.observe(el); });
  }

  /* 5. 事業と実績: 絞り込み ================================================
     ボタンの data-filter と、項目の data-kind を照らし合わせます。
     選んだ分類はURLの # に残るので、service.html#move のように直接開けます。 */
  const tabs = $$("[data-filter]");
  if (tabs.length) {
    const items = $$("[data-kind]");
    const count = $("[data-count]");
    const apply = (kind) => {
      tabs.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === kind)));
      items.forEach((el) => { el.hidden = kind !== "all" && el.dataset.kind !== kind; });
      const n = items.filter((el) => el.matches(".fold") && !el.hidden).length;
      if (count) count.textContent = `${n}件`;
    };
    // 件数は実際の項目から数える
    tabs.forEach((b) => {
      const n = items.filter((el) => el.matches(".fold") && (b.dataset.filter === "all" || el.dataset.kind === b.dataset.filter)).length;
      $(".num", b).textContent = n;
    });
    const fromHash = () => {
      const kind = location.hash.slice(1);
      return tabs.some((b) => b.dataset.filter === kind) ? kind : "all";
    };
    const bar = $(".tabs");
    tabs.forEach((b) => b.addEventListener("click", () => {
      // 下の方で切り替えたときは、絞り込んだ先頭が見える位置へ戻す
      const y = bar.nextElementSibling.offsetTop - bar.offsetHeight - header.offsetHeight;
      const wasBelow = scrollY > y;
      apply(b.dataset.filter);
      history.replaceState(null, "", `#${b.dataset.filter}`);
      if (wasBelow) scrollTo({ top: y, behavior: "instant" });
    }));
    addEventListener("hashchange", () => apply(fromHash()));
    apply(fromHash());
  }

  /* 6. 採用情報: recruit.html#job-rigger のようなリンクで、その募集要項を開く === */
  const openTarget = () => {
    const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && el.matches("details")) { el.open = true; el.scrollIntoView(); }
  };
  addEventListener("hashchange", openTarget);
  openTarget();

  /* 7. お問い合わせ ======================================================== */
  const form = $("#inquiry");
  if (form) {
    const panels = { input: $("#step-input"), confirm: $("#step-confirm"), done: $("#step-done") };
    const summary = $(".form__sum");
    const kindOf = () => form.elements.kind.value;
    const half = (s) => s.replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[ー−―‐]/g, "-").replace(/　/g, " ");

    // 項目ごとの決まり。文字列を返すとエラー、空文字なら合格。
    const RULES = {
      company: (v) => (v ? "" : "会社名を入力してください"),
      name: (v) => (v ? "" : "お名前を入力してください"),
      kana: (v) => (!v ? "ふりがなを入力してください" : /^[ぁ-ゖァ-ヺー・\s　]+$/.test(v) ? "" : "ひらがな、またはカタカナで入力してください"),
      email: (v) => (!v ? "メールアドレスを入力してください" : /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(v) ? "" : "「name@example.co.jp」の形で入力してください"),
      tel: (v) => (!v || /^0\d{9,10}$/.test(v.replace(/[-() ]/g, "")) ? "" : "0から始まる10桁か11桁の番号を入力してください"),
      message: (v) => (!v ? "ご相談の内容を入力してください" : v.length < 10 ? `あと${10 - v.length}文字以上入力してください` : ""),
      agree: (_, el) => (el.checked ? "" : "個人情報の扱いをご確認のうえ、チェックを入れてください"),
    };
    const OPTIONAL = ["tel"]; // 空欄なら「入力済み」の表示をしない項目

    const fieldOf = (el) => el.closest(".field");
    const active = (el) => !el.closest("[data-for][hidden]"); // ご用件に合わず隠した項目は対象外
    const check = (name) => {
      const el = form.elements[name];
      if (!active(el)) return "";
      const error = RULES[name](el.value.trim(), el);
      const box = fieldOf(el);
      const filled = el.type === "checkbox" ? el.checked : el.value.trim() !== "";
      box.classList.toggle("is-ok", !error && filled && el.type !== "checkbox");
      el.setAttribute("aria-invalid", String(Boolean(error)));
      $(".msg", box).textContent = error || (filled && el.type !== "checkbox" && !OPTIONAL.includes(name) ? "入力済み" : "");
      return error;
    };

    Object.keys(RULES).forEach((name) => {
      const el = form.elements[name];
      let touched = false;
      el.addEventListener("blur", () => {
        if (name === "email" || name === "tel") el.value = half(el.value).trim(); // 全角を半角に直す
        if (el.value.trim() || touched) { touched = true; check(name); }
      });
      // 一度エラーになった項目は、打つたびに確かめ直す
      el.addEventListener("input", () => { if (el.getAttribute("aria-invalid") === "true") check(name); touched = true; });
      if (el.type === "checkbox") el.addEventListener("change", () => check(name));
    });

    // 種別に合わせて項目を出し分ける
    const syncKind = () => {
      const kind = kindOf();
      $$("[data-for]", form).forEach((el) => { el.hidden = !el.dataset.for.split(" ").includes(kind); });
    };
    form.addEventListener("change", (e) => { if (e.target.name === "kind") syncKind(); });

    // contact.html?type=recruit&job=rigger のように、種別と職種を選んだ状態で開ける
    const query = new URLSearchParams(location.search);
    const preset = $(`input[name="kind"][value="${CSS.escape(query.get("type") || "")}"]`, form);
    if (preset) preset.checked = true;
    if (query.get("job")) {
      const opt = [...form.elements.job.options].find((o) => o.dataset.key === query.get("job"));
      if (opt) opt.selected = true;
    }
    syncKind();

    const go = (step) => {
      Object.entries(panels).forEach(([key, el]) => { el.hidden = key !== step; });
      const order = Object.keys(panels);
      $$(".steps li").forEach((li, i) => {
        li.classList.toggle("is-done", i < order.indexOf(step));
        if (i === order.indexOf(step)) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      $(".steps").scrollIntoView({ block: "start", behavior: "instant" });
      const title = $("h2", panels[step]);
      if (title) title.focus({ preventScroll: true });
    };

    const labelOf = (el) => {
      const label = el.type === "radio" ? $("legend", fieldOf(el)) : $("label", fieldOf(el));
      return label.firstChild.textContent.trim();
    };
    const rows = () => {
      const list = [];
      [...form.elements].forEach((el) => {
        if (!el.name || el.name === "website" || el.name === "agree" || !active(el)) return;
        if (el.type === "radio" && !el.checked) return;
        const value = el.type === "radio" ? el.parentElement.textContent.trim() : el.value.trim();
        if (value) list.push([labelOf(el), value, el.name]);
      });
      return list;
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const bad = Object.keys(RULES).map((name) => [name, check(name)]).filter(([, error]) => error);
      summary.hidden = bad.length === 0;
      if (bad.length) {
        $("strong", summary).textContent = `入力を確かめてほしい項目が${bad.length}つあります`;
        $("ul", summary).replaceChildren(...bad.map(([name, error]) => {
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = `#${form.elements[name].id}`;
          a.textContent = error;
          a.addEventListener("click", (ev) => { ev.preventDefault(); form.elements[name].focus(); });
          li.append(a);
          return li;
        }));
        form.elements[bad[0][0]].focus();
        return;
      }
      $("tbody", panels.confirm).replaceChildren(...rows().map(([label, value]) => {
        const tr = document.createElement("tr");
        const th = document.createElement("th");
        const td = document.createElement("td");
        th.scope = "row";
        th.textContent = label;
        td.textContent = value;
        tr.append(th, td);
        return tr;
      }));
      go("confirm");
    });

    $("[data-back]").addEventListener("click", () => go("input"));

    const send = $("[data-send]");
    send.addEventListener("click", async () => {
      if (send.getAttribute("aria-disabled") === "true") return;
      const fail = $("[data-fail]");
      fail.hidden = true;
      if (CONFIG.formEndpoint) {
        if (form.elements.website.value) { go("done"); return; } // 自動投稿よけの隠し項目
        send.setAttribute("aria-disabled", "true");
        send.textContent = "送信しています";
        try {
          const data = new FormData();
          rows().forEach(([, value, name]) => data.append(name, value));
          const res = await fetch(CONFIG.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
          if (!res.ok) throw new Error(String(res.status));
        } catch {
          fail.hidden = false;
          return;
        } finally {
          send.removeAttribute("aria-disabled");
          send.textContent = "この内容で送信する";
        }
      }
      $("[data-demo]").hidden = Boolean(CONFIG.formEndpoint);
      form.reset();
      go("done");
    });
  }
})();
