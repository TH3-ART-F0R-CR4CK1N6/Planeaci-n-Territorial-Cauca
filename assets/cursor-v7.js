(() => {
'use strict';
const button=document.getElementById('pt-effects-toggle');
const banner=document.getElementById('pt-brand-banner');
if(!button||!banner)return;
const motion=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(any-pointer: fine)');
let enabled=true;
try{enabled=localStorage.getItem('pt-cursor-effects')!=='off';}catch{}
const canvas=document.createElement('canvas');canvas.className='pt-cursor-canvas';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
const ctx=canvas.getContext('2d');if(!ctx){button.hidden=true;canvas.remove();return;}
let dpr=1,w=0,h=0,frame=0,points=[],last=null,lit=null;
const usable=()=>enabled&&fine.matches&&!motion.matches&&!document.hidden;
function resize(){dpr=Math.min(2,window.devicePixelRatio||1);w=window.innerWidth;h=window.innerHeight;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
function unlight(){if(lit){lit.classList.remove('pt-lit');lit=null;}}
function clear(){if(frame)cancelAnimationFrame(frame);frame=0;points=[];last=null;ctx.clearRect(0,0,w,h);unlight();}
function sync(){button.setAttribute('aria-pressed',String(enabled));button.title=enabled?'Desactivar iluminación del cursor':'Activar iluminación del cursor';button.setAttribute('aria-label',button.title);canvas.hidden=!usable();if(!usable())clear();}
function glow(x,y,r,alpha){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba(183,217,84,'+alpha+')');
 g.addColorStop(.35,'rgba(183,217,84,'+(alpha*.55)+')');
 g.addColorStop(1,'rgba(183,217,84,0)');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function draw(now){
 frame=0;ctx.clearRect(0,0,w,h);
 if(!usable()){clear();return;}
 points=points.filter(p=>now-p.t<440);
 for(const p of points){const life=Math.max(0,1-(now-p.t)/440);glow(p.x,p.y,12+life*10,.11*life);}
 if(last){const life=Math.max(0,1-(now-last.t)/660);if(life>0){glow(last.x,last.y,88,.16*life);glow(last.x,last.y,9,.24*life);}else last=null;}
 if(points.length||last)frame=requestAnimationFrame(draw);
}
function pointer(e){
 if(e.pointerType==='touch'||!usable())return;
 const now=performance.now(),x=e.clientX,y=e.clientY;
 if(!last){points.push({x,y,t:now});}
 else {
 const dx=x-last.x,dy=y-last.y,dist=Math.hypot(dx,dy);
 if(dist>=4){const steps=Math.min(12,Math.max(1,Math.ceil(dist/9)));for(let i=1;i<=steps;i++){const k=i/steps;points.push({x:last.x+dx*k,y:last.y+dy*k,t:now});}}
 }
 if(points.length>36)points.splice(0,points.length-36);
 last={x,y,t:now};
 const card=e.target instanceof Element?e.target.closest('.pt-ally-card'):null;
 if(card!==lit){unlight();if(card&&banner.contains(card)){lit=card;lit.classList.add('pt-lit');}}
 if(lit){const r=lit.getBoundingClientRect();lit.style.setProperty('--pt-lx',Math.max(0,Math.min(100,(x-r.left)/Math.max(1,r.width)*100))+'%');lit.style.setProperty('--pt-ly',Math.max(0,Math.min(100,(y-r.top)/Math.max(1,r.height)*100))+'%');}
 if(!frame)frame=requestAnimationFrame(draw);
}
button.addEventListener('click',()=>{enabled=!enabled;try{localStorage.setItem('pt-cursor-effects',enabled?'on':'off');}catch{}sync();});
document.addEventListener('pointermove',pointer,{passive:true});
document.documentElement.addEventListener('pointerleave',clear);
window.addEventListener('blur',clear);
window.addEventListener('resize',()=>{clear();resize();},{passive:true});
document.addEventListener('visibilitychange',sync);
motion.addEventListener?.('change',sync);fine.addEventListener?.('change',sync);
banner.addEventListener('pointerleave',unlight);
new MutationObserver(unlight).observe(banner,{childList:true});
resize();sync();
})();