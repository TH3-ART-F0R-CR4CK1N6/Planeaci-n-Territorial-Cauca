(() => {
'use strict';
const shell=document.getElementById('pt-ally-shell'), track=document.getElementById('pt-brand-banner'), controls=document.getElementById('pt-carousel-controls');
if(!shell||!track||!controls)return;
const prev=document.getElementById('pt-carousel-prev'),next=document.getElementById('pt-carousel-next'),play=document.getElementById('pt-carousel-play'),status=document.getElementById('pt-carousel-status');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
let auto=false,hover=false,focus=false,visible=true,timer=null,slot=150,frame=0;
function maxScroll(){return Math.max(0,track.scrollWidth-track.clientWidth);}
function refreshStatus(){
 const total=track.children.length,overflow=maxScroll()>2;
 prev.disabled=!overflow||track.scrollLeft<=2;next.disabled=!overflow||track.scrollLeft>=maxScroll()-2;
 if(!total)return;
 const cards=[...track.children],area=track.getBoundingClientRect();
 const shown=cards.map((c,i)=>({i,r:c.getBoundingClientRect()})).filter(x=>x.r.right>area.left+4&&x.r.left<area.right-4);
 if(shown.length){const first=shown[0].i+1,last=shown[shown.length-1].i+1;status.textContent=first+'–'+last+' de '+total;}
}
function stopTimer(){if(timer!==null){clearInterval(timer);timer=null;}}
function startTimer(){
 stopTimer();
 if(!auto||hover||focus||!visible||document.hidden||reduced.matches||!shell.classList.contains('is-carousel'))return;
 timer=setInterval(()=>{if(maxScroll()<=2)return;if(track.scrollLeft>=maxScroll()-2)track.scrollTo({left:0,behavior:'smooth'});else move(1);},4200);
}
function syncPlay(){play.setAttribute('aria-pressed',String(auto));play.textContent=auto?'Ⅱ Pausar':'▷ Reproducir';play.disabled=reduced.matches;play.title=reduced.matches?'Desactivado por preferencia de movimiento reducido':'';startTimer();}
function layout(){
 if(!track.clientWidth)return;
 const total=track.children.length,style=getComputedStyle(track),gap=parseFloat(style.columnGap)||12,pad=(parseFloat(style.paddingLeft)||0)+(parseFloat(style.paddingRight)||0),usable=Math.max(0,track.clientWidth-pad);
 const min=track.clientWidth<600?124:146,capacity=Math.max(1,Math.floor((usable+gap)/(min+gap))),carousel=total>capacity;
 slot=Math.max(1,(usable-gap*(capacity-1))/capacity);
 shell.style.setProperty('--pt-ally-width',slot+'px');
 shell.classList.toggle('is-carousel',carousel);controls.hidden=!carousel||track.hidden;
 if(!carousel){track.scrollLeft=0;stopTimer();}else startTimer();
 refreshStatus();
}
function schedule(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;layout();});}
function move(direction){const gap=parseFloat(getComputedStyle(track).columnGap)||12;track.scrollBy({left:direction*(slot+gap),behavior:reduced.matches?'instant':'smooth'});}
prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
play.addEventListener('click',()=>{auto=!auto;syncPlay();});
track.addEventListener('scroll',refreshStatus,{passive:true});
shell.addEventListener('pointerenter',()=>{hover=true;startTimer();});shell.addEventListener('pointerleave',()=>{hover=false;startTimer();});
track.addEventListener('focusin',()=>{focus=true;startTimer();});track.addEventListener('focusout',e=>{if(!track.contains(e.relatedTarget)){focus=false;startTimer();}});
document.addEventListener('visibilitychange',startTimer);
reduced.addEventListener?.('change',()=>{if(reduced.matches)auto=false;syncPlay();});
new MutationObserver(()=>{track.scrollLeft=0;schedule();}).observe(track,{childList:true,attributes:true,attributeFilter:['hidden']});
if('ResizeObserver'in window)new ResizeObserver(schedule).observe(track);else window.addEventListener('resize',schedule);
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;startTimer();}).observe(shell);
new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
syncPlay();schedule();
})();