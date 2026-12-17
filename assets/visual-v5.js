(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const banner = $('pt-brand-banner');
  function countPartners() {
    const total = banner.children.length;
    banner.closest('.pt-partners').hidden = banner.hidden || !total;
    $('pt-ally-count').textContent = total + (total === 1 ? ' institución' : ' instituciones');
  }
  new MutationObserver(countPartners).observe(banner,{childList:true,attributes:true,attributeFilter:['hidden']});
  countPartners();

  const finder = $('pt-finder'), query = $('pt-query'), results = $('pt-results');
  const aliases = {
    'mod-inicio':'inicio resumen panorama indicadores',
    'mod-aliados':'aliados confirmaciones delegaciones asistentes',
    'mod-emprendimientos':'stands participantes',
    'mod-cronograma':'salas agenda horarios',
    'mod-checklist':'checklist pendientes responsables',
    'mod-calculadora':'calculadora mesas sillas refrigerios logística',
    'mod-encuestas':'encuestas importar csv resultados',
    'mod-admin':'iniciar sesión cuenta logos respaldos nube guardar'
  };
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  function search() {
    const words = normalize(query.value).split(/\s+/);
    const matches = [];
    for (const link of document.querySelectorAll('.pt-sidebar nav a')) {
      const id = link.dataset.ptLink;
      const terms = normalize(link.textContent+' '+(aliases[id] || ''));
      if (!words.every(w => terms.includes(w))) continue;
      const item = link.cloneNode(true);
      item.removeAttribute('aria-current');
      item.addEventListener('click', e => {
        finder.close();
        if (id) {
          e.preventDefault();
          window.PTShowView(id);
        }
      });
      matches.push(item);
    }
    if(query.value.trim()){
      for(const {value,text} of $('pt-scope').options){
        if(!value || !words.every(w=>normalize(text+' sede plan exportar csv descargar').includes(w))) continue;
        const item=document.createElement('a');
        item.className='pt-find-site';
        item.href='#mod-inicio';
        item.dataset.summary=value;
        item.append(document.querySelector('.pt-select svg').cloneNode(true),'Plan de '+text);
        matches.push(item);
      }
    }
    results.replaceChildren(...matches);
    $('pt-no-results').hidden = matches.length > 0;
    results.scrollTop = 0;
  }
  function openFinder() {
    if(document.body.classList.contains('pt-menu-open')) $('pt-close-menu').click();
    query.value = '';
    search();
    finder.showModal();
    query.focus();
  }
  $('pt-search').addEventListener('click',openFinder);
  $('pt-close-search').addEventListener('click',()=>finder.close());
  finder.addEventListener('click',e=>{ if(e.target===finder) finder.close(); });
  query.addEventListener('input',search);
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
      e.preventDefault();
      if(!finder.open) openFinder();
    }
    if(!finder.open) return;
    if(e.key==='Enter'&&e.target===query) results.firstElementChild?.click();
    if(!['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const nodes = [query,...results.children];
    const index = nodes.indexOf(document.activeElement);
    const offset = e.key==='ArrowDown'?1:-1;
    nodes[(index+offset+nodes.length)%nodes.length].focus();
  });
})();
