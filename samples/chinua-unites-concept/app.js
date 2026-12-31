const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* menu */
const menu = $('.menu'), nav = $('.site-nav');
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', open);
  menu.textContent = open ? 'Close' : 'Menu';
});
nav.addEventListener('click', e => {
  if (e.target.closest('a') && nav.classList.contains('open')) menu.click();
});

/* dates: no past dates, local time */
const now = new Date();
const today = new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
$$('input[type=date]').forEach(i => { i.min = today; });

/* mix wording, shared by the home fader and the inquiry */
function mixText(a, b, x) {
  if (a === b) return `${a}, all night.`;
  if (x >= 90) return `${a}, all night.`;
  if (x <= 10) return `${b}, all night.`;
  if (x > 58) return `Mostly ${a}, with ${b} coming through.`;
  if (x < 42) return `Mostly ${b}, with ${a} coming through.`;
  return `An even split of ${a} and ${b}.`;
}

/* crossfader: x = share of the left-hand sound */
const mix = $('.mix');
if (mix) {
  const a = $('#deck-a'), b = $('#deck-b'), f = $('#fader'), out = $('#mix-out'), go = $('#mix-go');
  const draw = () => {
    const x = +f.value, t = mixText(a.value, b.value, x);
    mix.style.setProperty('--x', x + '%');
    $$('[data-a]').forEach(e => { e.textContent = a.value; });
    $$('[data-b]').forEach(e => { e.textContent = b.value; });
    out.textContent = t;
    f.setAttribute('aria-valuetext', t);
    go.href = 'contact.html?' + new URLSearchParams({ a: a.value, b: b.value, x });
  };
  [a, b, f].forEach(e => e.addEventListener('input', draw));
  draw();
}

/* the night: tabs */
const tabs = $$('.stage');
if (tabs.length) {
  const pick = (t, focus) => {
    tabs.forEach(o => { o.setAttribute('aria-selected', o === t); o.tabIndex = o === t ? 0 : -1; });
    $$('.panel').forEach(p => { p.hidden = p.id !== t.getAttribute('aria-controls'); });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
}

/* inquiry */
const form = $('#quote');
if (form) {
  const steps = $$('.step', form), bars = $$('.progress i'), sheet = $('#sheet'), empty = $('#sheet-empty');
  const back = $('#back'), next = $('#next'), nxt = ['Next: the place', 'Next: the people', 'Next: the sound', 'Next: your details', 'Review my inquiry'];
  let at = 0, mixLine = '';
  const q = new URLSearchParams(location.search);
  if (/^\d{4}-\d\d-\d\d$/.test(q.get('date') || '') && q.get('date') >= today) form.date.value = q.get('date');
  const type = $$('[name=type]', form).find(r => r.value === q.get('type'));
  if (type) type.checked = true;
  const known = $$('[name=music]', form);
  const pa = known.find(c => c.value === q.get('a')), pb = known.find(c => c.value === q.get('b'));
  if (pa && pb) {
    pa.checked = pb.checked = true;
    const x = Math.min(100, Math.max(0, parseInt(q.get('x'), 10) || 0));
    mixLine = mixText(pa.value, pb.value, x);
  }

  const all = n => $$(`[name=${n}]:checked`, form).map(i => i.value).join(', ');
  const niceDate = v => new Date(v + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const answers = () => {
    const picked = all('music');
    const keepMix = mixLine && pa.checked && pb.checked && $$('[name=music]:checked', form).length === (pa === pb ? 1 : 2);
    return [
      ['Date', form.nodate.checked ? 'Not set yet' : form.date.value && niceDate(form.date.value), 0],
      ['Event', all('type'), 0],
      ['Where', form.where.value.trim(), 1],
      ['Guests', all('guests'), 1],
      ['DJ needed for', all('type') === 'Wedding' ? all('parts') : '', 1],
      ['In the room', form.room.value.trim(), 2],
      ['Announcements in', all('lang'), 2],
      ['Traditions', form.trad.value.trim(), 2],
      ['Music', keepMix ? mixLine : picked, 3],
      ['Energy', all('energy'), 3],
      ['Please don’t play', form.dnp.value.trim(), 3],
      ['Budget', form.budget.value && '$' + Number(form.budget.value).toLocaleString('en-US'), 4],
    ].filter(r => r[1]);
  };
  const fill = (dl, edit) => {
    dl.replaceChildren(...answers().map(([k, v, s]) => {
      const d = document.createElement('div'), t = document.createElement('dt'), n = document.createElement('dd');
      t.textContent = k; n.textContent = v; d.append(t, n);
      if (edit) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'link small'; b.textContent = 'Change'; b.setAttribute('aria-label', 'Change ' + k.toLowerCase());
        b.onclick = () => show(s, true); d.append(b);
      }
      return d;
    }));
  };
  const sync = () => {
    const wed = all('type') === 'Wedding';
    $('#q-parts').hidden = !wed;
    form.date.disabled = form.nodate.checked;
    fill(sheet);
    empty.hidden = sheet.children.length > 0;
  };
  const rules = {
    0: [['date', () => form.nodate.checked || (form.date.value && form.date.value >= today), 'Pick a date from today onward, or tick “No date yet”.'], ['type', () => all('type'), 'Choose the kind of event.']],
    1: [['where', () => form.where.value.trim(), 'Add a venue, neighborhood or city.'], ['guests', () => all('guests'), 'Choose a guest range.']],
    3: [['energy', () => all('energy'), 'Choose an energy level.']],
    4: [['fullname', () => form.fullname.value.trim(), 'Add your name.'], ['email', () => form.email.value && form.email.validity.valid, 'Add an email address like name@example.com.']],
  };
  const el = n => form.elements[n] instanceof RadioNodeList ? form.elements[n][0] : form.elements[n];
  const check = () => {
    let first;
    (rules[at] || []).forEach(([n, ok, msg]) => {
      const e = $('#err-' + n), good = !!ok(), f = el(n);
      e.textContent = good ? '' : msg; e.hidden = good;
      f.setAttribute('aria-invalid', !good);
      if (!good) f.setAttribute('aria-describedby', 'err-' + n); else f.removeAttribute('aria-describedby');
      if (!good && !first) first = f;
    });
    if (first) { first.focus({ preventScroll: true }); first.closest('.q').scrollIntoView({ block: 'center' }); }
    return !first;
  };
  function show(i, focus) {
    at = i;
    const done = i === 5;
    steps.forEach((s, k) => { s.hidden = k !== i; });
    bars.forEach((b, k) => b.classList.toggle('on', k <= i));
    $('#stepcount').textContent = done ? 'All five steps complete' : `Step ${i + 1} of 5`;
    back.hidden = i === 0 || done; next.hidden = done; $('#ask-alt').hidden = done;
    next.textContent = nxt[i];
    $('.sheet').classList.toggle('done', done);
    if (done) fill($('#recap'), true);
    if (focus) { const h = $('h2', steps[i]); h.focus({ preventScroll: true }); $('.ask').scrollIntoView({ block: 'start' }); }
  }
  form.addEventListener('input', e => {
    sync();
    const r = (rules[at] || []).find(r => r[0] === e.target.name || (e.target.name === 'nodate' && r[0] === 'date'));
    if (r && r[1]()) { $('#err-' + r[0]).hidden = true; el(r[0]).setAttribute('aria-invalid', false); }
  });
  form.addEventListener('submit', e => { e.preventDefault(); if (at < 5 && check()) show(at + 1, true); });
  back.addEventListener('click', () => show(at - 1, true));
  $('#restart').addEventListener('click', () => { form.reset(); mixLine = ''; history.replaceState(null, '', 'contact.html'); sync(); show(0, true); });

  /* one component, two depths: quote or quick question */
  const quick = $('#question');
  const swap = q => { form.hidden = q; quick.hidden = !q; $('.sheet').hidden = q; $('.inquiry').classList.toggle('single', q); $(q ? '#q-msg' : '#quote h2').focus(); };
  $('#to-question').addEventListener('click', () => swap(true));
  $('#to-quote').addEventListener('click', () => { $('#q-sent').hidden = true; swap(false); });
  quick.addEventListener('submit', e => { e.preventDefault(); $('#q-sent').hidden = false; });
  sync(); show(0);
}

/* copy schema */
const copy = $('#copy');
if (copy) copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#schema').textContent); copy.textContent = 'Copied'; }
  catch { getSelection().selectAllChildren($('#schema')); copy.textContent = 'Selected, press Ctrl+C'; }
  setTimeout(() => { copy.textContent = 'Copy the schema'; }, 2500);
});
