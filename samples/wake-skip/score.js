/* Original music & sound effects, offcanon studio */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const keys = ['wake','spin','rise','splash'];
  const words = { wake:'ループ中', spin:'チャージ', rise:'ジャンプ', splash:'着水', demo:'デモ再生中' };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width:720px)');
  if (document.fonts) document.fonts.load('italic 900 100px Pier','WAKE SKIP').catch(() => document.body.classList.add('backup-type'));
  const bytes = new Map(), assets = new Map(), jobs = new Set(), active = new Set();
  let engine, output, scene = null, ticket = 0, frame = 0, lastVol = 75;
  const getBytes = name => {
    if (!bytes.has(name)) {
      const file = fetch(name + '.wav').then(res => {
        if (!res.ok) throw new Error('Fetch ' + res.status);
        return res.arrayBuffer();
      }).catch(err => { bytes.delete(name); throw err; });
      bytes.set(name, file);
    }
    return bytes.get(name);
  };
  function getSound(name) {
    if (!assets.has(name)) {
      const task = getBytes(name).then(data => engine.decodeAudioData(data.slice(0)))
        .catch(err => {assets.delete(name); bytes.delete(name); throw err;});
      assets.set(name, task);
    }
    return assets.get(name);
  }
  function changeVolume() {
    const volume = Number($('volume').value);
    if (volume) lastVol = volume;
    $('volume').style.setProperty('--vol',volume+'%');
    $('mute').setAttribute('aria-pressed', volume === 0 ? 'true' : 'false');
    if (output) output.gain.setTargetAtTime(volume/100, engine.currentTime, .012);
  }
  function ensureEngine() {
    if (!engine) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      engine = new Audio({latencyHint:'interactive'});
      output = engine.createGain();
      output.gain.value = Number($('volume').value)/100;
      const guard = engine.createDynamicsCompressor();
      guard.threshold.value = -2;
      guard.knee.value = 0;
      guard.ratio.value = 18;
      guard.attack.value = .002;
      guard.release.value = .075;
      output.connect(guard).connect(engine.destination);
    }
    return engine.resume();
  }
  function sound(name, buffer, start, loop, automatic) {
    const node = engine.createBufferSource(), fader = engine.createGain(), duck = engine.createGain();
    node.buffer = buffer;
    node.loop = loop;
    const stop = loop ? Infinity : start + buffer.duration;
    node.connect(duck).connect(fader).connect(output);
    if ((name === 'rise' || name === 'splash') && scene &&
        (automatic || !scene.automatic)) {
      const amount = name === 'rise' ? .874 : .848;
      const param = scene.duck.gain;
      if (!automatic) param.cancelScheduledValues(start);
      param.setValueAtTime(automatic ? 1 : param.value,start);
      param.linearRampToValueAtTime(amount,start+.013);
      param.setValueAtTime(amount,start+.12);
      param.linearRampToValueAtTime(1,start+.42);
    }
    if (name === 'wake' && !loop) {
      fader.gain.setValueAtTime(1, stop-.075);
      fader.gain.linearRampToValueAtTime(0, stop);
    }
    const voice = { node, fader, duck, name, start, stop, automatic };
    active.add(voice);
    node.onended = () => {
      active.delete(voice);
      if (scene === voice) scene = null;
      node.disconnect();
      duck.disconnect();
      fader.disconnect();
      schedule();
    };
    node.start(start);
    return voice;
  }
  function release(voice) {
    const time = engine.currentTime;
    voice.fader.gain.cancelScheduledValues(time);
    voice.fader.gain.setValueAtTime(voice.fader.gain.value,time);
    voice.fader.gain.linearRampToValueAtTime(0,time+.024);
    voice.node.stop(time+.025);
    active.delete(voice);
  }
  function silence() {
    ticket++;
    jobs.clear();
    for (const v of active) release(v);
    scene = null;
    draw();
  }
  async function trigger(id) {
    const group = (id === 'demo' || id === 'wake');
    if (group) {
      const off = scene?.name === 'wake' && scene.automatic === (id === 'demo') ||
        [...jobs].some(job => job.id === id);
      silence();
      if (off) return;
    }
    const job = {id, stamp:ticket};
    jobs.add(job);
    $('problem').hidden = true;
    schedule();
    try {
      const selection = id === 'demo' ? keys : [id];
      const [ , sounds ] = await Promise.all([ensureEngine(), Promise.all(selection.map(getSound))]);
      if (ticket !== job.stamp) return;
      const start = engine.currentTime + (id === 'demo' ? .04 : .008);
      if (group) {
        scene = sound('wake', sounds[0], start, id === 'wake', id === 'demo');
        if (id === 'demo') {
          for (const [at,k] of cues) sound(k,sounds[keys.indexOf(k)],start+at,false,true);
        }
      } else {
        for (const v of active) if (id === v.name && !v.automatic) release(v);
        sound(id,sounds[0],start,false,false);
      }
    } catch(err) {
      if (ticket === job.stamp) {
        silence();
        $('problem').hidden = false;
      }
    } finally { jobs.delete(job); schedule(); }
  }
  function schedule(){ if (!frame) frame = requestAnimationFrame(draw); }
  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }
  const clamp = x => Math.min(1, Math.max(0,x));
  function simulate(t, events) {
    let x=0, y=0, pitch=0, trail=0, white=0;
    const now = events.length && !reduced.matches;
    if (now) {
      y = 2.3*Math.sin(8*t) + Math.sin(17*t);
      pitch = .41*Math.sin(8*t+.8);
      trail = .5+.34*Math.sin(t*6.2);
      for (const v of events) {
        const dt = t-v.start;
        if (v.name === 'spin') {
          const u=clamp(dt/.91), rev=Math.sin(Math.PI*u);
          pitch -= u*rev*6;
          x += -14*rev + 1.6*Math.sin(98*dt)*rev;
          y += 2*Math.sin(dt*81)*rev;
          trail += u*rev*3;
        }
        if (v.name === 'rise') {
          const u=clamp(dt/.875);
          y -= (narrow.matches ? 59 : 78)*4*u*(1-u);
          x += 25*Math.sin(u*Math.PI);
          pitch -= 6.5*Math.sin(2*Math.PI*u);
          trail -= Math.sin(u*Math.PI);
        }
        if (v.name === 'splash') {
          const u=clamp(dt/.75), impact=Math.exp(-5*u)*Math.sin(4*Math.PI*u);
          y += 21*impact;
          pitch += 3*impact;
          white += Math.sin(Math.PI*u)*(1-u)*1.58;
        }
      }
    }
    $('racer').setAttribute('transform', 'translate('+x+' '+y+') rotate('+pitch+' 790 305)');
    $('trail').setAttribute('transform', 'translate('+(-14*trail)+' '+(-4*trail)+')');
    $('spray').setAttribute('transform','translate(652 392) scale('+(1+.19*white+.03*trail)+' '+(1+white*1.39+.12*trail)+') translate(-652 -392)');
    $('birds').setAttribute('transform','translate('+(now?12*Math.sin(.8*t):0)+' 0)');
  }
  function draw() {
    cancelAnimationFrame(frame); frame = 0;
    const t = engine?.currentTime || 0;
    const busy = active.size || jobs.size;
    const events = [...active].filter(v => t >= v.start && t < v.stop);
    const effects = events.filter(v => v.name !== 'wake').sort((a,b) => b.start-a.start);
    const clock = scene ? Math.max(t-scene.start,0) : 0;
    const seconds = scene?.automatic ? Math.min(16,clock) : clock % 16;
    const demo = !!scene?.automatic || [...jobs].some(j => j.id === 'demo');
    const loop = (!!scene && !demo) || [...jobs].some(j => j.id === 'wake');
    $('fill').style.transform = 'scaleX('+(seconds/16)+')';
    setText($('sec'), String(Math.floor(seconds)).padStart(2,'0'));
    $('demo').setAttribute('aria-pressed', String(demo));
    $('wake').setAttribute('aria-pressed', String(loop));
    $('stop').disabled = !busy;
    document.body.classList.toggle('playing',!!busy);
    for (const id of keys.slice(1)) {
      $(id).classList.toggle('hot',effects.some(v=>v.name===id));
    }
    setText($('demoText'), demo ? 'デモを停止' : 'まとめて試聴');
    setText($('bgLabel'), loop ? 'ループ停止' : 'ループ再生');
    setText($('readout').lastElementChild,
      jobs.size ? '読込中' : effects.length ? words[effects[0].name] :
      scene ? words[demo?'demo':'wake'] : '待機中');
    simulate(t,events);
    if (busy) schedule();
  }
  for (const id of [...keys,'demo']) $(id).addEventListener('click',() => trigger(id));
  $('volume').addEventListener('input',changeVolume);
  $('mute').addEventListener('click', () => {
    $('volume').value = Number($('volume').value) ? 0 : lastVol;
    changeVolume();
  });
  $('stop').addEventListener('click',silence);
  addEventListener('pagehide',silence);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) silence();});
  document.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || e.isComposing) return;
    if (e.key === 'Escape') {silence(); return;}
    if (e.target.tagName === 'INPUT') return;
    const id = {l:'wake',1:'spin',2:'rise',3:'splash'}[e.key.toLowerCase()];
    if (id) trigger(id);
  });
  if (!navigator.connection?.saveData)
    for (const id of keys) getBytes(id).catch(()=>{});
})();
