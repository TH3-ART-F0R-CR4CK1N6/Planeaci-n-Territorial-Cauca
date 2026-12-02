(() => {
'use strict';
const button=document.getElementById('pt-theme-toggle');
if(!button)return;
const root=document.documentElement;
function sync(){const dark=root.dataset.ptTheme==='dark';button.setAttribute('aria-pressed',String(dark));button.querySelector('span').textContent=dark?'Modo claro':'Modo oscuro';button.title=dark?'Cambiar a modo claro':'Cambiar a modo oscuro';button.setAttribute('aria-label',button.title);}
button.addEventListener('click',()=>{const next=root.dataset.ptTheme==='dark'?'light':'dark';root.dataset.ptTheme=next;try{localStorage.setItem('pt-theme-v9',next);}catch{}sync();});
sync();
})();