(() => {
'use strict';
const button=document.getElementById('pt-effects-toggle'),banner=document.getElementById('pt-brand-banner');
if(!button||!banner)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let enabled=!reduced.matches;
try{const value=localStorage.getItem('pt-cursor-effects-v8');if(value!==null)enabled=value==='on';}catch{}
const layer=document.createElement('div');layer.className='pt-cursor-layer';layer.setAttribute('aria-hidden','true');
const halo=document.createElement('div');halo.className='pt-cursor-halo';layer.append(halo);
const pool=Array.from({length:22},()=>{const node=document.createElement('div');node.className='pt-cursor-particle';layer.append(node);return {node,x:0,y:0,t:-1};});
document.body.append(layer);
let cursor=0,frame=0,last=null,activeCard=null;
function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=null;halo.style.opacity='0';for(const p of pool){p.t=-1;p.node.style.opacity='0';}}
function sync(){document.body.classList.toggle('pt-effects-on',enabled);button.setAttribute('aria-pressed',String(enabled));button.querySelector('span').textContent=enabled?'Efectos: ON':'Efectos: OFF';button.title=enabled?'Desactivar efectos de iluminación':'Activar efectos de iluminación';button.setAttribute('aria-label',button.title);layer.hidden=!enabled;if(!enabled)stop();}
function emit(x,y,t){const p=pool[cursor++%pool.length];p.x=x;p.y=y;p.t=t;}
function draw(now){frame=0;let alive=false;for(const p of pool){if(p.t<0)continue;const life=Math.max(0,1-(now-p.t)/620);p.node.style.opacity=String(life*.92);p.node.style.transform='translate3d('+(p.x-11)+'px,'+(p.y-11)+'px,0) scale('+(.35+.65*life)+')';if(life>0)alive=true;else p.t=-1;}if(alive)frame=requestAnimationFrame(draw);}
function move(e){if(!enabled||e.pointerType==='touch'||document.hidden)return;const x=e.clientX,y=e.clientY,t=performance.now();halo.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';halo.style.opacity='1';
if(!last){emit(x,y,t);}else{const dist=Math.hypot(x-last.x,y-last.y);if(dist>=5){const steps=Math.min(8,Math.max(1,Math.ceil(dist/12)));for(let i=1;i<=steps;i++)emit(last.x+(x-last.x)*i/steps,last.y+(y-last.y)*i/steps,t);}}last={x,y};if(!frame)frame=requestAnimationFrame(draw);
const card=e.target instanceof Element?e.target.closest('.pt-ally-card'):null;
if(card&&banner.contains(card)){const r=card.getBoundingClientRect();card.style.setProperty('--pt-lx',((x-r.left)/Math.max(1,r.width)*100)+'%');card.style.setProperty('--pt-ly',((y-r.top)/Math.max(1,r.height)*100)+'%');activeCard=card;}else activeCard=null;}
button.addEventListener('click',()=>{enabled=!enabled;try{localStorage.setItem('pt-cursor-effects-v8',enabled?'on':'off');}catch{}sync();});
window.addEventListener('pointermove',move,{passive:true,capture:true});
if(!window.PointerEvent)window.addEventListener('mousemove',move,{passive:true,capture:true});
document.documentElement.addEventListener('pointerleave',stop);window.addEventListener('blur',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
reduced.addEventListener?.('change',()=>{if(reduced.matches){enabled=false;sync();}});
sync();
})();