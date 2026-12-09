// Sonido sintetizado (sin archivos), vibración, avisos tipo toast y animación de dados.
import {S} from './settings.js';
import {T} from './i18n.js';
let ac=null,master=null,amb=null;
function ctx(){if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C();master=ac.createGain();master.gain.value=.5;master.connect(ac.destination);}if(ac.state==='suspended')ac.resume();return ac;}
export function unlockAudio(){ctx();}
function tone(f,d,type='sine',v=.2,t0=0,f2=null){if(!S.sound)return;const c=ctx();if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=type;const t=c.currentTime+t0;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02);}
function noise(d,v=.15,t0=0,hp=800){if(!S.sound)return;const c=ctx();if(!c)return;const n=c.sampleRate*d,b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);
  const s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter();f.type='highpass';f.frequency.value=hp;const g=c.createGain();g.gain.value=v;s.connect(f);f.connect(g);g.connect(master);s.start(c.currentTime+t0);}
export const SND={
  click:()=>tone(660,.06,'triangle',.12),
  dice:()=>{for(let i=0;i<7;i++)noise(.05,.12,i*.07,1500+Math.random()*1500);},
  hit:()=>{tone(140,.18,'sawtooth',.25,0,60);noise(.12,.2,0,300);},
  wound:()=>{tone(300,.5,'sawtooth',.2,0,70);},
  block:()=>{tone(900,.08,'square',.1);tone(600,.1,'square',.08,.05);},
  turn:()=>{tone(784,.25,'sine',.18);tone(1175,.4,'sine',.15,.14);},
  win:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,.35,'triangle',.18,i*.14));},
  lose:()=>{[392,330,262,196].forEach((f,i)=>tone(f,.4,'triangle',.16,i*.18));},
  emote:()=>tone(880,.12,'sine',.12),
};
export function buzz(ms=15){if(S.haptics&&navigator.vibrate)try{navigator.vibrate(ms);}catch(e){}}
export function setMusic(on){const c=ctx();if(!c)return;if(!on){if(amb){amb.forEach(o=>{try{o.stop();}catch(e){}});amb=null;}return;}if(amb)return;
  const g=c.createGain();g.gain.value=.035;g.connect(master);amb=[];for(const f of [55,82.4,110,164.8]){const o=c.createOscillator();o.type='sine';o.frequency.value=f;const l=c.createOscillator(),lg=c.createGain();l.frequency.value=.05+Math.random()*.1;lg.gain.value=3;l.connect(lg);lg.connect(o.frequency);o.connect(g);o.start();l.start();amb.push(o,l);}}
// toasts
export function toast(msg,ms=2600){const box=document.getElementById('toasts');if(!box)return;const d=document.createElement('div');d.className='toast';d.textContent=msg;box.appendChild(d);while(box.children.length>4)box.firstChild.remove();setTimeout(()=>d.remove(),ms);}
// Dados: caras con símbolo + texto (no dependen del color)
const FACE={CRIT:['✹','CRIT','#ffd24a'],HIT:['✦','HIT','#ff8a5a'],XP:['◆','XP','#6fd3ff'],MISS:['✕','MISS','#8e98ab'],BLOCK:['⛨','BLOCK','#7fe08a']};
const ATK=['CRIT','HIT','HIT','HIT','XP','XP','MISS','MISS'],DEF=['BLOCK','BLOCK','XP','XP','MISS','MISS'];
function die(face,kind){const e=document.createElement('div');e.className='die '+kind;const f=FACE[face];e.innerHTML=`<span class="g" style="color:${f[2]}">${f[0]}</span><span class="n">${f[1]}</span>`;return e;}
export function showDice(r,spd=1){return new Promise(res=>{const ov=document.getElementById('dice');if(!ov){res();return;}
  ov.innerHTML=`<div class="dtitle"></div><div class="drow" id="drA"></div><div class="drow" id="drD"></div><div class="dhint"></div>`;
  ov.querySelector('.dtitle').textContent=`${r.att} → ${r.tgt}`;ov.querySelector('.dhint').textContent=T('Toca para saltar');
  const A=ov.querySelector('#drA'),D=ov.querySelector('#drD');const els=[];
  r.atk.forEach(f=>{const e=document.createElement('div');e.className='die atk spin';A.appendChild(e);els.push([e,f,ATK,'atk']);});
  r.def.forEach(f=>{const e=document.createElement('div');e.className='die def spin';D.appendChild(e);els.push([e,f,DEF,'def']);});
  ov.classList.add('on');SND.dice();buzz(25);
  const tick=setInterval(()=>{for(const [e,f,set,k] of els){if(e.classList.contains('spin')){const x=die(set[Math.random()*set.length|0],k);e.innerHTML=x.innerHTML;}}},70);
  let done=false;const fin=()=>{if(done)return;done=true;clearInterval(tick);ov.classList.remove('on');res();};
  els.forEach(([e,f,set,k],i)=>setTimeout(()=>{if(done)return;const x=die(f,k);e.innerHTML=x.innerHTML;e.classList.remove('spin');e.classList.add('land');},(550+i*90)/spd));
  const total=(550+els.length*90+900)/spd;setTimeout(fin,total);ov.onclick=fin;});}
