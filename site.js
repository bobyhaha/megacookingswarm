'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = x => Math.min(1, Math.max(0, x));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const family = $('#family'), puzzle = $('#puzzle'), orbit = $('#orbit'), zoom = $('#zoom');
const film = $('#film'), modal = $('#cinema');
const steps = $$('.step'), bars = $$('.meter i'), scrub = $('#scrub');
const scenes = [[0,7.07],[8.51,16.44],[16.44,19.91],[22.52,26.05]];
const videos = [family, puzzle, orbit, zoom];
const visible = new Set();
// Native playback is best for local files and servers with byte ranges.
// An in-memory source keeps seeking usable on simple static servers too.
const seekable = [puzzle, zoom, film];
let supportsRanges = location.protocol==='file:' ? true : null;
const sources = new Map();
const tested = supportsRanges ? Promise.resolve() :
  fetch(film.dataset.src,{method:'HEAD'}).then(r=>{
    supportsRanges=r.headers.get('accept-ranges')==='bytes';
  }).catch(()=>{supportsRanges=true;});
function prepare(v) {
  if(sources.has(v))return sources.get(v);
  const loading=tested.then(async()=>{
    const url=v.dataset.src;
    if(supportsRanges){v.src=url;return;}
    try {
      const r=await fetch(url);
      if(!r.ok)throw Error('Unable to load animation');
      v.src=URL.createObjectURL(await r.blob());
    } catch{v.src=url;}
  });
  sources.set(v,loading);
  return loading;
}
tested.then(()=>{if(supportsRanges)seekable.forEach(prepare);});
const preload=new IntersectionObserver(list=>list.forEach(entry=>{
  if(entry.isIntersecting){prepare(entry.target);preload.unobserve(entry.target);}
}),{rootMargin:'450px'});
[puzzle,zoom].forEach(v=>preload.observe(v));

const mobile=matchMedia('(max-width:590px)');
function familyScene(){
  const asset=mobile.matches?'crew':'family';
  family.poster='media/'+asset+'.webp';
  family.src='media/'+asset+'.mp4';
}
familyScene();
mobile.addEventListener('change',()=>{familyScene();updateMedia();});
let scene = 0, ended = false;
let motion = !reduced.matches, playPuzzle = motion, playZoom = false;
const icons = (selector,id,label) => {
  const btn = $(selector);
  btn.querySelector('use').setAttribute('href','#'+id);
  btn.setAttribute('aria-label', label);
  btn.title = label;
};
function controls(){
  icons('#motion', motion?'pause':'play', motion?'Pause animations':'Play animations');
  icons('#puzzle-play',ended?'replay':playPuzzle?'pause':'play', ended?'Replay puzzle':playPuzzle?'Pause puzzle':'Play puzzle');
  icons('#zoom-play',playZoom?'pause':scrub.value==1000?'replay':'play',playZoom?'Pause zoom':scrub.value==1000?'Replay zoom':'Play zoom');
  document.body.classList.toggle('paused',!motion);
}
function updateMedia(){
  controls();
  for (const v of videos) {
    const active = v===puzzle?playPuzzle:v===zoom?playZoom:motion;
    if (active && visible.has(v) && !modal.open && !document.hidden) {
      if(v.dataset.src && !v.hasAttribute('src')){prepare(v).then(updateMedia);continue;}
      if (v.paused) v.play().catch(err => {
        if (err.name==='NotAllowedError') {
          if (v===family) motion=false;
          if (v===puzzle) playPuzzle=false;
          if (v===zoom) playZoom=false;
          controls();
        }
      });
    } else if (!v.paused) v.pause();
  }
}
const observer = new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
    const v=entry.target;
    if(entry.isIntersecting) {
      visible.add(v);
      if(v.preload==='none') v.preload='auto';
    } else visible.delete(v);
  });
  updateMedia();
},{threshold:0});
videos.forEach(v=>{v.muted = true; observer.observe(v);});
document.addEventListener('visibilitychange',updateMedia);
function setMotion(on) {
  motion=on;
  playPuzzle=motion && !ended;
  if (!motion) playZoom=false;
  updateMedia();
}
$('#motion').onclick=()=>setMotion(!motion);
reduced.addEventListener('change',()=>setMotion(!reduced.matches));
const menu=$('.menu');
function navigation(open){
  $('#nav').classList.toggle('visible',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Close menu':'Open menu');
}
menu.onclick=e=>{
  const open=menu.getAttribute('aria-expanded')==='false';
  navigation(open);
  if(open && !e.detail)$('#nav a').focus();
};
$('#nav').addEventListener('focusout',e=>{
  if(!$('#nav').contains(e.relatedTarget) && e.relatedTarget!==menu)navigation(false);
});
document.addEventListener('click',e=>{if(!menu.contains(e.target))navigation(false);});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){navigation(false);menu.focus();}
});
const chapters=$$('.movie-nav button');
let movieRequest=0;
async function playFilm(time){
  const token=++movieRequest;
  if(!film.hasAttribute('src')){
    modal.classList.add('loading');
    await prepare(film);
    modal.classList.remove('loading');
  }
  if(token!==movieRequest || !modal.open)return;
  film.currentTime=time;
  film.play().catch(()=>{});
}
$$('[data-film]').forEach(btn=>btn.addEventListener('pointerenter',()=>prepare(film),{once:true}));
$$('[data-film]').forEach(btn=>btn.onclick=()=>{
  modal.showModal();
  updateMedia();
  modal.querySelector('.close').focus({preventScroll:true});
  playFilm(0);
});
modal.querySelector('.close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  const r=modal.getBoundingClientRect();
  if(e.target===modal && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom))modal.close();
});
modal.addEventListener('close',()=>{film.pause(); updateMedia();});
chapters.forEach(btn=>btn.onclick=()=>playFilm(+btn.dataset.time));
film.addEventListener('timeupdate',()=>{
  const index=chapters.filter(b=>+b.dataset.time <= film.currentTime).length-1;
  chapters.forEach((btn,i)=>btn.classList.toggle('active',i===index));
});
function showScene(n){
  scene=n;
  steps.forEach((s,i)=>{
    s.classList.toggle('open',i===n);
    s.querySelector('button').setAttribute('aria-expanded',String(i===n));
    s.querySelector('[role="region"]').hidden=i!==n;
  });
}
async function seekScene(n){
  ended=false;playPuzzle=true;
  showScene(n);
  if(!puzzle.hasAttribute('src'))await prepare(puzzle);
  if(scene!==n)return;
  puzzle.currentTime=scenes[n][0];updateMedia();
}
steps.forEach((s,i)=>s.querySelector('button').onclick=()=>seekScene(i));
$('#puzzle-reset').onclick=()=>seekScene(0);
$('#puzzle-play').onclick=()=>{
  if(ended)seekScene(0);
  else {playPuzzle=!playPuzzle;updateMedia();}
};
function puzzleProgress(){
  const t=puzzle.currentTime;
  const [a,b]=scenes[scene];
  bars.forEach((el,i)=>el.style.setProperty('--filled',(i<scene?100:i>scene?0:100*clamp((t-a)/(b-a)))+'%'));
  if(t>=b && playPuzzle && !puzzle.seeking) {
    if(scene+1<scenes.length) {
      const next=scene+1;
      if(scenes[next][0]-b>.1) puzzle.currentTime=scenes[next][0];
      showScene(next);
    } else {ended=true;playPuzzle=false;updateMedia();}
  }
}
puzzle.addEventListener('play',function tick(){
  if(puzzle.paused)return;
  puzzleProgress();
  requestAnimationFrame(tick);
});
puzzle.addEventListener('timeupdate',puzzleProgress);
const evidence=[
  {a:34.8,b:52.4,base:'At the start',after:'After five rounds',text:$('#findings p').textContent},
  {a:27.5,b:38.7,base:'Without the learned strategy',after:'With the learned strategy',text:'The agents took their approach to a different software project. Without any further practice, they passed more tests than a team that started without a collaboration strategy.'}
];
const choices=$$('[data-result]');
choices.forEach((btn,i)=>btn.onclick=()=>{
  const item=evidence[i];
  choices.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
  $('#findings p').textContent=item.text;
  $$('.legend span').forEach((el,k)=>el.textContent=k?item.after:item.base);
  $$('.legend b').forEach((el,k)=>el.textContent=(k?item.b:item.a)+'%');
  $('.gauge').style.setProperty('--start',item.a);
  $('.gauge').style.setProperty('--end',item.b);
  $('.percent b').textContent=item.b+'%';
});
function setLevel(n){
  scrub.value=n;
  scrub.style.setProperty('--amount',n/10+'%');
  const stage=1+Math.min(10,Math.floor((n/1000)*13));
  const label=Math.pow(4,stage).toLocaleString('en-US')+' agents';
  $('#count').textContent=label;
  scrub.setAttribute('aria-valuetext',label);
}
function zoomProgress(){
  if(!playZoom||zoom.seeking)return;
  setLevel(Math.round(1000*clamp(zoom.currentTime/10.92)));
  if(zoom.currentTime>=10.92){playZoom=false;updateMedia();}
}
zoom.addEventListener('timeupdate',zoomProgress);
zoom.addEventListener('ended',()=>{playZoom=false;setLevel(1000);updateMedia();});
zoom.addEventListener('play',function tick(){
  if(zoom.paused)return;
  zoomProgress();requestAnimationFrame(tick);
});
$('#zoom-play').onclick=()=>{
  if(!playZoom && scrub.value==1000){zoom.currentTime=0;setLevel(0);}
  playZoom=!playZoom;updateMedia();
};
scrub.oninput=async()=>{
  playZoom=false;updateMedia();
  setLevel(+scrub.value);
  if(!zoom.hasAttribute('src'))await prepare(zoom);
  zoom.currentTime=10.92*scrub.value/1000;
};
controls();
