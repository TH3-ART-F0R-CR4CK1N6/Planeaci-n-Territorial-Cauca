(() => {
'use strict';
const $=id=>document.getElementById(id);
const ring=$('pt-overall-ring'), pct=$('pt-overall-ring-number'), source=$('pt-global-check'), banner=$('pt-brand-banner'), allyHead=$('pt-ally-head'), count=$('pt-ally-count');
function updateRing(){
 const n=Number(source.textContent.replace('%','').trim());
 if(!Number.isFinite(n))return;
 const v=Math.max(0,Math.min(100,n));
 ring.setAttribute('stroke-dasharray',v+' 100');
 ring.style.strokeDasharray=v+' 100';
 pct.textContent=v+'%';
}
function updateAllies(){
 const n=banner.children.length;
 allyHead.hidden=banner.hidden||n===0;
 count.textContent=n+(n===1?' institución':' instituciones');
}
new MutationObserver(updateRing).observe(source,{childList:true,characterData:true,subtree:true});
new MutationObserver(updateAllies).observe(banner,{childList:true,attributes:true,attributeFilter:['hidden']});
updateRing();updateAllies();
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
const views=[...document.querySelectorAll('[data-pt-view]')];
const obs=new MutationObserver(records=>{
 if(reduce.matches)return;
 for(const {target} of records){if(!target.hidden){target.classList.remove('pt-view-enter');void target.offsetWidth;target.classList.add('pt-view-enter');}}
});
views.forEach(v=>{obs.observe(v,{attributes:true,attributeFilter:['hidden']});v.addEventListener('animationend',e=>{if(e.target===v&&e.animationName==='pt-view-in')v.classList.remove('pt-view-enter');});});
document.querySelectorAll('[data-pt-quick]').forEach(b=>b.addEventListener('click',()=>window.PTShowView(b.dataset.ptQuick)));
})();