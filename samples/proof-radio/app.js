(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const data = window.PROOF_RADIO || {};
  const usable = round => round && typeof round.clue === 'string' && round.clue.trim() &&
    Array.isArray(round.choices) && round.choices.length === 3 &&
    round.choices.every(c => c && typeof c.title === 'string' && c.title.trim() && safeUrl(c.url)) &&
    Number.isInteger(round.answer) && round.answer >= 0 && round.answer < 3;
  const pool = Array.isArray(data.rounds) ? data.rounds.filter(usable) : [];
  const pad = value => String(value).padStart(2, '0');
  const key = i => 'ABC'[i];
  const shown = (el, yes) => { el.hidden = !yes; };
  const rounds = pool.slice();
  let index = 0, score = 0, answers = [], order = [0, 1, 2], version = 0;
  let hintUsed = false, audio, sound = false;

  function safeUrl(value) {
    try {
      const url = new URL(value, document.baseURI);
      if (value && url.protocol === 'https:') return url.href;
      if (value && url.origin === location.origin && url.protocol === 'http:') return url.href;
    } catch { /* Leave an invalid source hidden. */ }
    return '';
  }

  function link(id, url) {
    const href = safeUrl(url);
    shown($(id), href);
    if (href) $(id).href = href;
    else $(id).removeAttribute('href');
  }

  function svg(name) {
    const art = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    art.setAttribute('viewBox', name === 'out' ? '0 0 16 16' : '0 0 20 20');
    art.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(art.namespaceURI, 'use');
    use.setAttribute('href', '#' + name);
    art.append(use);
    return art;
  }

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  }

  // Artwork is procedural. The decorative waveform depends on the clue, never the answer.
  function makeDial() {
    const numbers = Array.from({length:11}, (_, i) => {
      const mark = document.createElement('span');
      mark.textContent = pad(i * 2 + 2);
      return mark;
    });
    $('numbers').replaceChildren(...numbers);
    $('ticks').setAttribute('d', Array.from({length:101}, (_, i) =>
      'M' + (5 * i) + ' 24V' + (i % 10 === 0 ? 0 : i % 5 === 0 ? 7 : 14)).join(''));
    const point = (angle, r) => [60 + r * Math.sin(angle), 60 - r * Math.cos(angle)]
      .map(n => n.toFixed(2)).join(' ');
    $('marks').setAttribute('d', Array.from({length:31}, (_, i) => {
      const angle = (i - 15) * Math.PI / 20;
      return 'M' + point(angle, 50) + 'L' + point(angle, i % 5 === 0 ? 60 : 56);
    }).join(''));
  }

  function tune(clue) {
    const scale = 8 + (index * 37 + 19) % 84;
    $('needle').style.setProperty('--tune', scale + '%');
    $('channel').textContent = 'CH ' + pad(index + 1);
    $('clue').textContent = clue;
    $('wave').setAttribute('d', Array.from({length:45}, (_, i) => {
      const level = 1 + Math.abs(Math.sin(i * .094)) * (clue.charCodeAt(i % clue.length) % 13);
      return 'M' + (2 + i * 3.1).toFixed(1) + ' ' + (14 - level).toFixed(1) + 'v' + (2 * level).toFixed(1);
    }).join(''));
    const display = document.querySelector('.display');
    display.classList.remove('tuning');
    void display.offsetWidth;
    display.classList.add('tuning');
  }

  function soundEffect(notes) {
    if (!sound) return;
    try {
      if (audio.state === 'suspended') audio.resume().catch(mute);
      notes.forEach((frequency, i) => {
        const oscillator = audio.createOscillator(), gain = audio.createGain();
        const start = audio.currentTime + i * .095;
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(.00001, start);
        gain.gain.exponentialRampToValueAtTime(.045, start + .012);
        gain.gain.exponentialRampToValueAtTime(.00001, start + .16);
        oscillator.connect(gain).connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start + .17);
      });
    } catch { mute(); }
  }
  function setSound(enabled) {
    sound = enabled;
    $('sound').setAttribute('aria-pressed', String(enabled));
    $('sound-text').textContent = enabled ? 'Sound on' : 'Sound off';
    $('sound').title = $('sound-text').textContent;
  }
  function mute() { setSound(false); }
  const Audio = window.AudioContext || window.webkitAudioContext;
  shown($('sound'), Audio);
  $('sound').onclick = () => {
    if (sound) return mute();
    try {
      audio ||= new Audio();
      setSound(true);
      soundEffect([330, 495]);
    } catch { mute(); }
  };
  $('help').onclick = () => $('guide').showModal();
  $('guide').onclick = event => {
    if (event.target === $('guide')) $('guide').close();
  };

  const canReplay = typeof data.replay === 'function', canFresh = typeof data.fresh === 'function';
  for (const id of ['verify', 'recorded-help']) shown($(id), canReplay);
  for (const id of ['fresh', 'fresh-help']) shown($(id), canFresh);
  for (const id of ['live', 'replay-help']) shown($(id), canReplay || canFresh);

  function updateScore() {
    $('round').textContent = 'Round ' + pad(index + 1) + ' / ' + pad(rounds.length);
    $('score').textContent = 'Score ' + pad(score);
    $('progress').replaceChildren(...rounds.map((_, i) => {
      const progress = document.createElement('i');
      if (answers[i]) progress.className = answers[i].hit ? 'hit' : 'miss';
      else if (i === index) progress.className = 'current';
      return progress;
    }));
    shown($('progress'), rounds.length <= 12);
  }

  function revealHint() {
    if (answers[index] || hintUsed || !rounds[index]?.hint) return;
    hintUsed = true;
    $('hint').setAttribute('aria-pressed', 'true');
    const hint = String(rounds[index].hint);
    const spokenHint = hint.replace(/•+/g, dots => ' ' + dots.length + (dots.length === 1 ? ' missing letter ' : ' missing letters '));
    $('hint').setAttribute('aria-label', 'Title word. ' + spokenHint);
    $('hint-result').setAttribute('aria-label', 'Title word. ' + spokenHint);
    $('hint').setAttribute('aria-disabled', 'true');
    $('masked').textContent = hint;
    shown($('hint-result'), true);
    soundEffect([392, 440]);
  }
  $('hint').onclick = revealHint;

  function prepareRound() {
    version++;
    hintUsed = false;
    const round = rounds[index];
    $('hint').disabled = !round.hint;
    $('hint').setAttribute('aria-pressed', 'false');
    $('hint').setAttribute('aria-disabled', String(!round.hint));
    $('hint').setAttribute('aria-label', round.hint ? 'Reveal a masked word from the source title' : 'No hint available');
    $('label').textContent = round.hint ? 'Hint' : 'CH ' + pad(index + 1);
    $('masked').textContent = '';
    shown($('hint-result'), false);
    shown($('result'), false);
    $('details').open = false;
    $('verify').disabled = $('fresh').disabled = false;
    for (const id of ['replay', 'fresh']) {
      $(id + '-status').textContent = $(id + '-output').textContent = '';
      shown($(id + '-output'), false);
    }
    updateScore();
    tune(round.clue);
    $('choices').replaceChildren(...order.map((original, i) => {
      const button = document.createElement('button');
      button.className = 'choice';
      const badge = document.createElement('span'), title = document.createElement('span');
      badge.className = 'key';
      badge.textContent = key(i);
      title.className = 'title';
      title.dir = 'auto';
      title.textContent = round.choices[original].title;
      button.append(badge, title, svg('arrow'));
      button.onclick = () => pick(i);
      return button;
    }));
  }

  function setField(id, value) {
    shown($(id), value != null && value !== '');
    shown($(id).previousElementSibling, !$(id).hidden);
    $(id).textContent = value ?? '';
  }

  function pick(i) {
    if (index >= rounds.length || answers[index] || !Number.isInteger(i) || i < 0 || i > 2) return;
    const round = rounds[index];
    const correct = order.indexOf(round.answer), hit = i === correct;
    answers.push({hit, hintUsed});
    if (hit) score++;
    updateScore();
    $('hint').disabled = true;
    $('label').textContent = key(correct);
    $('hint').setAttribute('aria-label', 'Correct answer ' + key(correct));
    Array.from($('choices').children).forEach((button, n) => {
      button.disabled = true;
      const right = n === correct, selected = n === i;
      const icon = button.lastElementChild;
      if (right || selected) {
        button.classList.add(right ? 'hit' : 'miss');
        icon.replaceWith(svg(right ? 'check' : 'cross'));
      } else icon.style.visibility = 'hidden';
      const status = right ? 'Correct answer' : 'Incorrect answer';
      button.setAttribute('aria-label', key(n) + '. ' + round.choices[order[n]].title + '. ' + status + (selected ? '. Your pick.' : '.'));
    });
    const source = round.choices[round.answer];
    link('claim', source.url);
    $('claim').firstElementChild.textContent = /\/bounty\/\d+\/?$/.test(source.url) ? 'View bounty on poidh' : 'View claim on poidh';
    setField('bounty', source.bountyTitle);
    setField('claim-id', source.claimId != null ? '#' + source.claimId + ' · ' + source.title : null);
    link('model', round.modelUrl || data.modelUrl);
    link('proof', round.proofUrl);
    setField('block', round.block);
    setField('prompt', round.prompt);
    shown($('details'), canReplay || canFresh || !!$('details').querySelector('dd:not([hidden]),a:not([hidden])'));
    $('next').firstElementChild.textContent = index + 1 === rounds.length ? 'See score' : 'Next round';
    shown($('result'), true);
    const verdict = hit ? 'Correct! +1' : 'It was ' + key(correct) + '.';
    $('verdict').textContent = verdict;
    $('verdict').setAttribute('aria-label', verdict + ' ' + round.choices[round.answer].title);
    $('next').setAttribute('aria-describedby', 'verdict');
    soundEffect(hit ? [392, 494, 587] : [330, 220]);
    $('next').focus({preventScroll:true});
    $('result').scrollIntoView({block:'nearest'});
  }

  async function request(mode) {
    const round = rounds[index], token = version;
    const button = $(mode === 'replay' ? 'verify' : 'fresh');
    if (!round || !answers[index] || button.disabled) return;
    button.disabled = true;
    const status = $(mode + '-status'), output = $(mode + '-output');
    shown(output, false);
    const recorded = mode === 'replay';
    status.textContent = recorded ? 'Checking the recorded block…' : 'Asking ChatEVM at the latest block…';
    let timer;
    try {
      const timeout = new Promise((_, reject) => { timer = setTimeout(reject, 60000); });
      const response = await Promise.race([data[mode](round), timeout]);
      if (token !== version) return;
      const text = recorded ? response : response?.reply;
      if (typeof text !== 'string' || (!recorded && response.block == null)) throw Error('Invalid response');
      if (recorded && text === round.clue) {
        status.textContent = 'Exact match. Ethereum returned the recorded signal.';
      } else {
        status.textContent = recorded ? 'The replay differs from the recording.' : 'New signal at Ethereum block ' + response.block;
        output.textContent = text || '(Empty reply)';
        shown(output, true);
      }
    } catch {
      if (token === version) status.textContent = 'Couldn’t fetch that signal. Try again or keep playing. Your score is safe.';
    } finally {
      clearTimeout(timer);
      if (token === version) button.disabled = false;
    }
  }
  $('verify').onclick = () => request('replay');
  $('fresh').onclick = () => request('fresh');

  function focusClue() {
    $('clue').focus({preventScroll:true});
    document.querySelector('.receiver').scrollIntoView({block:'nearest'});
  }
  $('next').onclick = () => {
    if (!answers[index]) return;
    if (++index < rounds.length) {
      prepareRound();
      focusClue();
      soundEffect([247, 330]);
      return;
    }
    version++;
    shown($('game'), false);
    shown($('finish'), true);
    shown($('hint-result'), false);
    $('channel').textContent = 'END';
    $('label').textContent = 'End';
    $('hint').setAttribute('aria-label', 'End of transmission');
    $('clue').textContent = 'Signing off. ' + score + ' of ' + rounds.length + ' signals decoded.';
    $('final-title').textContent = score + ' / ' + rounds.length + ' correct';
    const hints = answers.filter(a => a.hintUsed).length;
    $('stats').textContent = 'You used ' + hints + (hints === 1 ? ' hint.' : ' hints.') + ' Revisit the original claims below.';
    $('log').replaceChildren(...rounds.map((round, i) => {
      const item = document.createElement('li'), anchor = document.createElement('a');
      const choice = round.choices[round.answer], hit = answers[i].hit;
      item.className = hit ? 'hit' : 'miss';
      anchor.textContent = choice.title + ' ';
      anchor.setAttribute('aria-label', (hit ? 'Correct. ' : 'Missed. ') + choice.title);
      anchor.href = safeUrl(choice.url);
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.append(svg('out'));
      item.append(svg(hit ? 'check' : 'cross'), anchor);
      return item;
    }));
    $('final-title').focus({preventScroll:true});
    $('finish').scrollIntoView({block:'nearest'});
    soundEffect([330, 392, 494, 659]);
  };
  $('again').onclick = () => {
    index = score = 0;
    answers = [];
    shuffle(rounds);
    shuffle(order);
    shown($('finish'), false);
    shown($('game'), true);
    prepareRound();
    focusClue();
    soundEffect([330, 495]);
  };
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || $('guide').open || event.isComposing) return;
    const i = 'abc'.indexOf(event.key.toLowerCase());
    if (i >= 0 && !answers[index]) pick(i);
  });

  makeDial();
  if (rounds.length) prepareRound();
  else {
    $('hint').disabled = true;
    $('label').textContent = 'Off';
    $('channel').textContent = 'OFF';
    $('clue').textContent = 'No signal';
    $('question').textContent = 'The rounds didn’t load.';
    $('intro').textContent = 'Refresh the page to try again.';
    shown(document.querySelector('.status'), false);
  }
})();
