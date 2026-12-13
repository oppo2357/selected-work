'use strict';
const $=s=>document.querySelector(s);
const play=$('#play'), label=$('#playText'), message=$('#status'), icon=$('#playIcon');
const btns=[...document.querySelectorAll('button[data-part]')];
const players=[...document.querySelectorAll('.bird')];
const less=matchMedia('(prefers-reduced-motion: reduce)');
const bpm=144, beat=60/bpm, bar=4*beat, loop=12*bar, onset=.082;
const title={puzzle:'Puzzle',rush:'Chase',clear:'Finish'};
const modes=['puzzle','rush','clear'];
const dot=$('#needle'), timeline=$('#bars'), track=$('.track');
const steps=Array.from({length:12},()=>timeline.appendChild(document.createElement('span')));
const jumps=tune.map(([at,key,width],i)=>{
  const m=Math.floor(at/16), offset=at%16;
  const mark=steps[m].appendChild(document.createElement('i'));
  mark.style.cssText='left:'+offset*6.25+'%;width:'+Math.max(4.6,width*4.4)+'%;top:'+(9+(82-key)*3.9)+'%';
  const which=([0,4,10,11].includes(m)&&offset<=10)?(offset===10?3:offset===9?-1:offset/2):[0,2,1,3][i%4];
  return [at,which,width];
});
const finals=[[0,0,1],[2,1,1],[4,2,1],[12,3,3],[17.5,3,.4]];
let ctx, sounds, pending, active, sequence=0, raf=0;
const simple=$('#simple');
let usingSimple=false;
function stopSimple(){
  simple.pause();
  if(simple.readyState)simple.currentTime=0;
  cancelAnimationFrame(raf);ui('idle');paint(-1);
  info('Play the 23-second mix. Live switching needs Web Audio.');
}
async function playSimple(){
  if(!simple.paused||label.textContent==='Stop'){stopSimple();return}
  ui('on');
  info('Loading the short mix…');
  try{await simple.play()}
  catch(e){if(e.name!=='AbortError'){stopSimple();info('Use the MP3 link below to open the score.')}}
}
function backup(){
  stop('Play the 23-second mix. Live switching needs Web Audio.');
  usingSimple=true;
  $('.parts').hidden=true;
  simple.src='wait-for-four.mp3';
  simple.addEventListener('error',()=>info('Use the MP3 link below to open the score.'));
  function draw(){
    const t=simple.currentTime;
    paint(Math.max(0,(t>=loop?t-loop:t)-onset),t>=loop);
    if(!simple.paused)raf=requestAnimationFrame(draw);
  }
  simple.addEventListener('playing',()=>{info('Puzzle, chase and finish · MP3');cancelAnimationFrame(raf);draw()});
  simple.addEventListener('seeked',()=>{cancelAnimationFrame(raf);draw()});
  simple.addEventListener('ended',()=>{stopSimple();info('All four made it. Play again?')});
}
function info(text){ if(message.textContent!==text)message.textContent=text; }
function ui(state,selected=null,next=null){
  const live=state!=='idle';
  if(label.textContent!==(live?'Stop':'Play 23s')){
    label.textContent=live?'Stop':'Play 23s';
    icon.setAttribute('d',live?'M4 4H20V20H4Z':'M5 2L22 12L5 22Z');
  }
  play.setAttribute('aria-label',live?'Stop playback':'Play 23-second mix');
  for(const b of btns){
    b.setAttribute('aria-pressed',String(selected===b.dataset.part));
    b.dataset.pending=String(next===b.dataset.part);
    b.disabled=state==='loading'||selected==='clear';
  }
}
function paint(sec,clear=false){
  const pos=sec<0?-1:4*(sec%loop)/beat;
  const m=(sec<0||clear)?-1:Math.floor(pos/16)%12;
  if(track.dataset.m!==String(m)){
    track.dataset.m=m;
    track.dataset.live=String(m>=0);
    steps.forEach((s,i)=>s.classList.toggle('lit',m===i));
  }
  if(less.matches){
    for(const p of players)for(const q of [p,p.querySelector('.beak'),p.querySelector('.wing')])q.removeAttribute('transform');
    return;
  }
  if(m>=0)dot.style.left=(steps[m].offsetLeft+steps[m].clientWidth*(pos%16)/16)+'px';
  const h=[0,0,0,0];
  if(pos>=0){
    for(const [t,i,width] of clear?finals:jumps){
      if(i<0)continue;
      let delta=pos-t;
      if(!clear && delta>188)delta-=192;
      const span=(i===3?2.35:1.62)+width*.14;
      const u=delta/span;
      // A short ballistic arc. The little bird leaves the line much later.
      if(u>=0 && u<=1)h[i]=Math.max(h[i],4*u*(1-u)*(i===3&&clear&&t===12?1.35:1));
    }
  }
  players.forEach((p,i)=>{
    const v=h[i], direction=i===3?-1:1;
    p.setAttribute('transform','translate(0 '+(-v*[27,19,14,47][i])+') rotate('+(-v*direction*6)+')');
    const pivot=['4 -72','-13 -82','5 -116','8 -55'][i],beak=['54 -89','53 -93','59 -174','-41 -67'][i];
    p.querySelector('.wing').setAttribute('transform','rotate('+(v*direction*30)+' '+pivot+')');
    p.querySelector('.beak').setAttribute('transform','rotate('+(v*direction*18)+' '+beak+')');
  });
}
function stop(txt='Puzzle and Chase loop. Finish plays once.'){
  ++sequence;
  const a=active;
  active=null;cancelAnimationFrame(raf);
  if(a){
    const t=ctx.currentTime;
    a.out.gain.cancelScheduledValues(t);
    a.out.gain.setTargetAtTime(0,t,.010);
    for(const n of a.nodes)n.stop(t+.06);
    if(a.win)a.win.stop(t+.06);
  }
  ui('idle');paint(-1);info(txt);
}
async function load(){
  if(sounds)return sounds;
  if(pending)return pending;
  pending=Promise.all(modes.map(async (n,i)=>{
    const resp=await fetch(n+'.flac');
    if(!resp.ok)throw new Error('download failed');
    const b=await ctx.decodeAudioData(await resp.arrayBuffer());
    if(Math.abs(b.duration-(i<2?20:3.24))>.0001)throw new Error('decode duration');
    return b;
  })).then(bank=>sounds=bank).finally(()=>pending=null);
  return pending;
}
function event(a,t,key,initial=false){
  const at=a.start+t;
  a.changes.push({time:t,key});
  for(const [i,g] of a.levels.entries()){
    const target=key===modes[i]?1:0;
    if(initial)g.gain.setValueAtTime(target,at);
    else{
      const old=a.changes.at(-2).key;
      g.gain.setValueAtTime(old===modes[i]?1:0,at-.0086);
      g.gain.linearRampToValueAtTime(target,at+(key==='clear'?.065:.0774));
    }
  }
  if(key!=='clear')return;
  const win=ctx.createBufferSource();
  win.buffer=sounds[2];win.connect(a.out);a.win=win;
  win.onended=()=>{if(active===a&&a.win===win)stop('All four made it. Play again or loop a scene.')};
  win.start(at);
}
function switchTo(key){
  const a=active;
  if(!a)return start(key);
  if(a.changes.some(e=>e.key==='clear'&&e.time<=ctx.currentTime-a.start+.075))return;
  // Keep events inside the committed audio horizon. All later automation can be replaced.
  const elapsed=ctx.currentTime-a.start;
  const horizon=Math.max(0,elapsed+.075);
  const unit=key==='clear'?bar:beat;
  const when=(Math.floor(horizon/unit)+1)*unit;
  a.tour=false;
  a.changes=a.changes.filter(c=>c.time<=horizon);
  const keepUntil=a.start+a.changes.at(-1).time+.090;
  for(const n of a.levels)n.gain.cancelScheduledValues(keepUntil);
  if(a.win){const old=a.win;a.win=null;old.onended=null;old.stop()}
  if(a.changes.at(-1).key!==key)event(a,when,key);
  a.uiTag=null;
}
function frame(){
  const a=active;
  if(!a)return;
  const elapsed=Math.max(0,ctx.currentTime-a.start);
  const cur=a.changes.filter(e=>e.time<=elapsed).at(-1);
  const ending=cur.key==='clear';
  const next=a.tour?null:a.changes.find(e=>e.time>elapsed)?.key;
  const tag=cur.key+'-'+(next||'')+'-'+a.tour;
  if(a.uiTag!==tag){
    a.uiTag=tag;
    ui('on',cur.key,next);
    if(ending)info('All four together!');
    else if(next)info(title[next]+(next==='clear'?' on the next bar.':' on the next beat.'));
    else if(a.tour)info(title[cur.key]+' · Pick a loop or finish early.');
    else info('Looping '+title[cur.key]+' · Switch on the next beat.');
  }
  paint(Math.max(0,elapsed-(ending?cur.time:0)-onset),ending);
  raf=requestAnimationFrame(frame);
}
async function start(key){
  const token=++sequence;
  ui('loading');info('Loading the orchestra…');
  try{
    if(!ctx||ctx.state==='closed')ctx=new (window.AudioContext||window.webkitAudioContext)();
    const ready=ctx.resume();
    let timeout;
    try{
      await Promise.race([Promise.all([ready,load()]),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('audio timed out')),18000)})]);
    }finally{clearTimeout(timeout)}
    if(sequence!==token)return;
    const a={start:ctx.currentTime+.048,changes:[],nodes:[],levels:[],out:ctx.createGain(),tour:!key};
    active=a;
    a.out.connect(ctx.destination);
    a.out.gain.setValueAtTime(0,a.start);
    a.out.gain.linearRampToValueAtTime(1,a.start+.046);
    if(key!=='clear')for(let i=0;i<2;i++){
      const src=ctx.createBufferSource(),level=ctx.createGain();
      src.buffer=sounds[i];src.loop=true;src.loopEnd=loop;
      src.connect(level).connect(a.out);
      a.levels.push(level);a.nodes.push(src);src.start(a.start);
    }
    event(a,0,key||'puzzle',true);
    if(a.tour){event(a,4*bar,'rush');event(a,8*bar,'puzzle');event(a,10*bar,'rush');event(a,loop,'clear')}
    frame();
  }catch(e){
    if(sequence===token)backup();
  }
}
play.addEventListener('click',()=>usingSimple?playSimple():label.textContent==='Stop'?stop():start());
for(const b of btns)b.addEventListener('click',()=>switchTo(b.dataset.part));
$('#mp3').addEventListener('click',()=>usingSimple?stopSimple():stop());
addEventListener('pagehide',()=>usingSimple?stopSimple():stop());
if(window.AudioContext||window.webkitAudioContext)ui('idle');
else backup();
