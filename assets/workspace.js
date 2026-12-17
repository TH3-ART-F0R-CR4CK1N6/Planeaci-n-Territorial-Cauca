(() => {
'use strict';
const $=id=>document.getElementById(id), el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const status=(id,text,error=false)=>{$(id).textContent=text;$(id).classList.toggle('is-error',error);};
const btn=(label,action,cls='btn-secondary')=>{const b=el('button',label,'btn btn-sm '+cls);b.type='button';b.addEventListener('click',action);return b;};
const fmt=n=>new Intl.NumberFormat('es-CO').format(n);
const views=[...document.querySelectorAll('[data-pt-view]')], links=[...document.querySelectorAll('[data-pt-link]')];
let current='', adminWas=false, generation=0;
const scopedViews = new Set(['mod-aliados','mod-emprendimientos','mod-cronograma','mod-checklist','mod-calculadora']);
const scope = $('pt-scope'), activeSite = $('pt-active-site');
const mobile = matchMedia('(max-width: 900px)');

function toggleMenu(open) {
  document.body.classList.toggle('pt-menu-open', open);
  $('pt-menu').setAttribute('aria-expanded', String(open));
  $('pt-sidebar').inert = mobile.matches && !open;
  for (const target of [$('inicio'), document.querySelector('.pt-topbar')]) target.inert = open;
  if (open) $('pt-close-menu').focus();
}
function closeMenu() {
  toggleMenu(false);
  $('pt-menu').focus();
}
function showView(id,updateHash=true){
  if(!views.some(v=>v.id===id))id='mod-inicio';
  current=id;
  views.forEach(v=>v.hidden=v.id!==id);
  document.body.classList.toggle('pt-home',id==='mod-inicio');
  $('pt-context').hidden=!scopedViews.has(id);
  links.forEach(a=>{if(a.dataset.ptLink===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  $('pt-view-title').textContent=links.find(a=>a.dataset.ptLink===id)?.dataset.title||'Vista general';
  toggleMenu(false);
  if (id!=='mod-inicio') $('pt-reset').open=false;
  if(updateHash&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
  if(updateHash) $('inicio').focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
  if(id==='mod-inicio')renderExecutive();
  if(id==='mod-crear-encuestas')refreshSurveys();
  if(id==='mod-evidencias')refreshEvidence();
}
window.PTShowView=showView;
links.forEach(a=>a.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  showView(a.dataset.ptLink);
}));
window.addEventListener('hashchange',()=>showView(location.hash.slice(1),false));
document.querySelector('.pt-skip').addEventListener('click',e=>{e.preventDefault();$('inicio').focus();});
$('pt-menu').addEventListener('click',()=>toggleMenu(true));
$('pt-close-menu').addEventListener('click',closeMenu);
$('pt-overlay').addEventListener('click',closeMenu);
mobile.addEventListener('change',()=>toggleMenu(false));
$('pt-collapse').addEventListener('click',()=>{
  const closed=document.body.classList.toggle('pt-collapsed');
  $('pt-collapse').setAttribute('aria-expanded',String(!closed));
  $('pt-collapse').setAttribute('aria-label',closed?'Mostrar menú':'Ocultar menú');
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('pt-menu-open'))closeMenu();
});
document.querySelectorAll('[data-pt-quick]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.ptQuick)));

function changeSite(id) {
  $('pt-reset').open=false;
  if (id && id!==getActiveSede().id) seleccionarSede(id);
  else renderExecutive();
}
scope.addEventListener('change',()=>changeSite(scope.value));
activeSite.addEventListener('change',()=>changeSite(activeSite.value));

function selectSummary(id) {
  showView('mod-inicio');
  scope.value=id;
  changeSite(id);
  scope.focus({preventScroll:true});
  document.querySelector('.pt-summary-head').scrollIntoView({block:'start'});
}
$('pt-results').addEventListener('click',e=>{
  const site=e.target.closest('[data-summary]');
  if(!site)return;
  e.preventDefault();
  $('pt-finder').close();
  selectSummary(site.dataset.summary);
});
function resetConfirmation() {
  const reset=$('btn-reset-sede');
  clearTimeout(reset._armTimer);
  reset.dataset.armed='false';
  reset.classList.remove('is-armed');
  reset.textContent='Restablecer sede';
}
$('pt-reset').addEventListener('toggle', resetConfirmation);

function meeting(site) {
  const row=el('button',null,'pt-meeting'), date=el('span',null,'pt-date'), body=el('span');
  row.type='button';
  date.append(el('strong',String(site.fecha||"").slice(-2)),el('small',MESES_ES[site.mesIndex]||""));
  body.append(el('strong',site.nombre),el('small',site.encuentroNum));
  row.append(date,body,el('span','›','pt-forward'));
  row.setAttribute('aria-label','Ver plan de '+site.nombre+', '+site.fechaDisplay);
  row.addEventListener('click',()=>selectSummary(site.id));
  return row;
}
function bar(label,n,max,caption){
  const row=el('div',null,'pt-metric-row'), heading=el('div',null,'pt-metric-label'), track=el('div',null,'pt-track'), fill=el('div',null,'pt-fill');
  heading.append(el('span',label),el('strong',caption||fmt(n)));
  fill.style.width=(max>0?Math.min(100,Math.max(0,n/max*100)):0)+'%';
  track.append(fill);
  row.append(heading,track);
  return row;
}
const segments=document.querySelectorAll('.pt-segment button');
segments.forEach(b=>b.addEventListener('click',()=>{
  for(const item of segments){
    item.setAttribute('aria-pressed',String(item===b));
    $(item.getAttribute('aria-controls')).hidden=item!==b;
  }
}));

function renderExecutive(){
  const sites=Object.values(appState.sedes), selected=getActiveSede();
  const local=!!scope.value, metrics=sites.map(computeMetrics);
  const m=metrics[sites.indexOf(selected)];
  const sum=key=>metrics.reduce((n,s)=>n+s[key],0);
  const done=sum('checkDone'), total=sum('checkTotal'), pct=total?Math.round(done/total*100):0;
  // The summary can show all sites. Each editing module works on exactly one.
  const options=()=>sites.map(s=>new Option(s.nombre,s.id));
  scope.replaceChildren(new Option('Todas las sedes',''),...options());
  scope.value=local?selected.id:'';
  activeSite.replaceChildren(...options());
  activeSite.value=selected.id;
  $('pt-summary-title').textContent=local?'Plan por sede':'Resumen territorial';
  $('pt-overview').hidden=local;
  for(const id of ['pt-local-info','pt-site-detail','pt-reset']) $(id).hidden=!local;
  const meetingInfo=selected.encuentroNum+' · '+selected.fechaDisplay;
  $('pt-meeting').textContent=meetingInfo;
  $('pt-venue').textContent=selected.sedeFisica;
  $('pt-exec-sede').textContent=meetingInfo;
  $('pt-exec-venue').textContent=selected.sedeFisica;
  $('pt-reset-name').textContent=selected.nombre;
  $('pt-global-personas').textContent=fmt(local?m.totalPersonas:sum('totalPersonas'));
  $('pt-global-stands').textContent=fmt(local?m.numEmpsRegistrados:sum('numEmpsRegistrados'));
  $('pt-global-aliados').textContent=fmt(local?m.aliadosConfirmadosCount:sum('aliadosConfirmadosCount'));
  $('pt-global-check').textContent=(local?m.checkPct:pct)+'%';
  $('pt-caption-personas').textContent=local?m.participantesEmpCalculados+' emprendedores · '+m.totalAsistentesAliados+' delegados · '+m.publicoFlotante+' visitantes':'Personas previstas en '+sites.length+' sedes';
  $('pt-caption-stands').textContent=local?m.participantesEmpRegistrados+' participantes · Meta de '+selected.metaEmprendimientos+' stands':'Emprendimientos inscritos';
  $('pt-caption-aliados').textContent=local?'Confirmadas de '+selected.aliados.length+' · '+m.totalAsistentesAliados+' asistentes de '+m.totalCuposAliados+' cupos':'Confirmadas en total';
  $('pt-caption-check').textContent=(local?m.checkDone:done)+' de '+(local?m.checkTotal:total)+' tareas completadas';
  if(!local){
    $('sede-bar').replaceChildren(...sites.map(meeting));
    const max=Math.max(1,...metrics.map(s=>s.totalPersonas));
    $('pt-site-chart').replaceChildren(...sites.map((s,i)=>bar(s.nombre,metrics[i].totalPersonas,max,fmt(metrics[i].totalPersonas)+' personas')));
    $('pt-site-progress').replaceChildren(...sites.map((s,i)=>bar(s.nombre,metrics[i].checkPct,100,metrics[i].checkPct+'% · '+metrics[i].checkDone+'/'+metrics[i].checkTotal)));
    $('pt-overall-ring').setAttribute('stroke-dasharray',pct+' 100');
    $('pt-overall-ring-number').textContent=pct+'%';
    return;
  }
  $('pt-resources').replaceChildren(...[['Mesas',m.mesasTotales],['Sillas',m.sillasTotales],['Refrigerios',m.refrigeriosTotales],['Hidratación (L)',m.hidratacionLitros],['Proyectores',m.proyectores],['Códigos QR',m.codigosQR],['Carpas',m.carpas],['Micrófonos centrales',m.microfonosCentrales]].map(([label,n])=>{
    const d=el('div',null,'pt-mini');
    d.append(el('span',label),el('strong',fmt(n)));
    return d;
  }));
  const tasks=selected.checklist.filter(t=>t.estado!=='completado').sort((a,b)=>(a.prioridad==='Alta'?0:1)-(b.prioridad==='Alta'?0:1)).slice(0,5);
  $('pt-pending').replaceChildren(...(tasks.length?tasks.map(t=>{
    const d=el('div',null,'pt-task');
    d.append(el('strong',t.tarea),el('small',t.responsable+' · '+t.prioridad));
    return d;
  }):[el('p','No hay tareas pendientes.')]));
}
window.PTRenderExecutive=renderExecutive;
const gate=()=>window.PTCloud?.isAdmin()===true;
function syncAccess(){
 const active=gate();['pt-survey-lock','pt-evidence-lock'].forEach(id=>$(id).hidden=active);['pt-survey-work','pt-evidence-work'].forEach(id=>$(id).hidden=!active);
 document.querySelector('.pt-admin-shortcuts').hidden=!active;
 document.querySelector('.pt-brand-panel').hidden=!active;
 $('pt-session').textContent=active?'Administrador conectado':'Modo local';
 if(active!==adminWas){adminWas=active;generation++;$('pt-survey-list').replaceChildren();$('pt-survey-results').replaceChildren();$('pt-evidence-list').replaceChildren();if(!active){$('pt-survey-form').reset();$('pt-questions').replaceChildren();addQuestion();$('pt-evidence-form').reset();}}
}
window.addEventListener('pt-admin-change',()=>{const changed=gate()!==adminWas;syncAccess();if(changed&&gate()){if(current==='mod-crear-encuestas')refreshSurveys();if(current==='mod-evidencias')refreshEvidence();}});
const cloud=()=>window.PTCloud.getClient();
let surveyBusy=false,evidenceBusy=false,surveySeq=0,evidenceSeq=0;
function addQuestion(){
 const wrap=$('pt-questions');if(wrap.children.length>=12)return;
 const q=el('fieldset',null,'pt-question'), legend=el('legend','Pregunta '+(wrap.children.length+1)), label=el('input'), opts=el('textarea');
 label.type='text';label.required=true;label.maxLength=200;label.placeholder='Escribe la pregunta';label.setAttribute('aria-label','Texto de pregunta');
 opts.required=true;opts.maxLength=1500;opts.rows=3;opts.placeholder='Una opción por línea\nExcelente\nBuena\nRegular';opts.setAttribute('aria-label','Opciones de respuesta');
 q.append(legend,label,opts,btn('Quitar pregunta',()=>{if(wrap.children.length>1){q.remove();[...wrap.children].forEach((v,i)=>v.querySelector('legend').textContent='Pregunta '+(i+1));}},'btn-danger'));wrap.append(q);
}
$('pt-add-question').addEventListener('click',addQuestion);addQuestion();
const surveyUrl=id=>new URL('assets/survey.html?id='+encodeURIComponent(id),location.href.split('#')[0]).href;
async function refreshSurveys(){
 if(!gate())return;const seq=++surveySeq, gen=generation;
 try{const c=await cloud(),{data,error}=await c.from('pt_surveys').select('id,title,sede,published,created_at').order('created_at',{ascending:false}).limit(100);if(error)throw error;if(seq!==surveySeq||gen!==generation||!gate())return;
 const list=$('pt-survey-list');list.replaceChildren();
 if(!data.length)list.append(el('p','Todavía no hay encuestas. Crea la primera.'));
 data.forEach(s=>{
 const card=el('article',null,'pt-record'), info=el('div'), actions=el('div',null,'btn-row');info.append(el('strong',s.title),el('small',(appState.sedes[s.sede]?.nombre||s.sede)+' · '+(s.published?'Publicada':'Cerrada / borrador')));
 actions.append(btn(s.published?'Cerrar':'Publicar',()=>surveyAction(async c=>{const {error}=await c.from('pt_surveys').update({published:!s.published}).eq('id',s.id);if(error)throw error;await refreshSurveys();status('pt-survey-status',s.published?'Encuesta cerrada.':'Encuesta publicada.');})));
 if(s.published){const a=el('a','Abrir formulario','btn btn-secondary btn-sm');a.href=surveyUrl(s.id);a.target='_blank';a.rel='noopener noreferrer';actions.append(a,btn('Copiar enlace',async()=>{try{await navigator.clipboard.writeText(surveyUrl(s.id));status('pt-survey-status','Enlace copiado.');}catch{status('pt-survey-status',surveyUrl(s.id));}}));}
 actions.append(btn('Resultados',()=>surveyAction(c=>loadResults(c,s)),'btn-primary'));card.append(info,actions);list.append(card);
 });
 }catch(e){if(seq===surveySeq&&gen===generation)status('pt-survey-status','No se pudieron cargar las encuestas. Ejecuta upgrade-v3.sql si aún no lo has hecho. '+e.message,true);}
}
async function surveyAction(fn){if(surveyBusy||!gate())return;surveyBusy=true;try{await fn(await cloud());}catch(e){status('pt-survey-status',e.message||'Error en encuestas.',true);}finally{surveyBusy=false;}}
$('pt-survey-form').addEventListener('submit',e=>{e.preventDefault();surveyAction(async c=>{
 const title=$('pt-survey-title').value.trim(), sede=$('pt-survey-sede').value;
 const questions=[...$('pt-questions').children].map(q=>{const label=q.querySelector('input').value.trim(),options=[...new Set(q.querySelector('textarea').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean))];if(!label||options.length<2||options.length>10||options.some(x=>x.length>120))throw Error('Cada pregunta requiere entre 2 y 10 opciones diferentes de hasta 120 caracteres.');return {label,options};});
 if(!title)throw Error('Escribe un título.');
 const {error}=await c.from('pt_surveys').insert({title,sede,questions,published:false});if(error)throw error;
 e.target.reset();$('pt-questions').replaceChildren();addQuestion();await refreshSurveys();status('pt-survey-status','Encuesta creada como borrador. Publícala para compartirla.');
 });});
async function loadResults(c,s){
 const gen=generation,{data,error}=await c.rpc('pt_survey_results',{p_id:s.id});if(error)throw error;if(!data)throw Error('Encuesta no disponible.');if(gen!==generation||!gate())return;
 const root=$('pt-survey-results');root.replaceChildren(el('h3',s.title+' · '+fmt(data.total)+' respuestas'));
 for(const q of data.questions){const card=el('div',null,'pt-result-card');card.append(el('h4',q.label),...q.options.map(o=>bar(o.label,o.count,data.total,fmt(o.count)+' · '+(data.total?(100*o.count/data.total).toFixed(1):'0')+'%')));root.append(card);}
}
const bucket='pt-evidencias';
function evidenceFolder(){return $('pt-evidence-sede').value+'/'+$('pt-evidence-category').value;}
async function refreshEvidence(){
 if(!gate())return;const seq=++evidenceSeq,gen=generation,folder=evidenceFolder();
 try{const c=await cloud(),{data,error}=await c.storage.from(bucket).list(folder,{limit:100,sortBy:{column:'created_at',order:'desc'}});if(error)throw error;if(seq!==evidenceSeq||gen!==generation||!gate())return;
 const root=$('pt-evidence-list');root.replaceChildren();const files=data.filter(x=>x.id);
 if(!files.length)root.append(el('p','No hay evidencias en esta carpeta.'));
 files.forEach(f=>{const row=el('article',null,'pt-record'),info=el('div'),actions=el('div',null,'btn-row'),name=f.name.replace(/^[a-f0-9-]{36}_/,'');info.append(el('strong',name),el('small',((f.metadata?.size||0)/1024/1024).toFixed(2)+' MB · '+(f.created_at?new Date(f.created_at).toLocaleDateString('es-CO'):'Sin fecha')));
 const path=folder+'/'+f.name;
 actions.append(btn('Descargar',()=>evidenceAction(async c=>{const {data,error}=await c.storage.from(bucket).download(path);if(error)throw error;if(!gate())return;const url=URL.createObjectURL(data),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);})),btn('Eliminar',()=>{if(confirm('¿Eliminar esta evidencia de forma permanente?'))evidenceAction(async c=>{const {error}=await c.storage.from(bucket).remove([path]);if(error)throw error;await refreshEvidence();status('pt-evidence-status','Evidencia eliminada.');});},'btn-danger'));row.append(info,actions);root.append(row);});
 if(files.length===100)root.append(el('p','Se muestran las 100 evidencias más recientes de esta carpeta.'));
 }catch(e){if(seq===evidenceSeq&&gen===generation)status('pt-evidence-status','No se pudieron consultar las evidencias. Verifica la migración upgrade-v3.sql. '+e.message,true);}
}
async function evidenceAction(fn){if(evidenceBusy||!gate())return;evidenceBusy=true;try{await fn(await cloud());}catch(e){status('pt-evidence-status',e.message||'Error de almacenamiento.',true);}finally{evidenceBusy=false;}}
$('pt-evidence-form').addEventListener('submit',e=>{e.preventDefault();evidenceAction(async c=>{
 const file=$('pt-evidence-file').files[0];if(!file||file.size>10485760||!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type))throw Error('Selecciona JPG, PNG, WEBP o PDF de hasta 10 MB.');
 const name=file.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-120);
 const path=evidenceFolder()+'/'+crypto.randomUUID()+'_'+name;
 const {error}=await c.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;
 $('pt-evidence-file').value='';await refreshEvidence();status('pt-evidence-status','Evidencia guardada en almacenamiento privado.');
 });});
['pt-evidence-sede','pt-evidence-category'].forEach(id=>$(id).addEventListener('change',refreshEvidence));
$('pt-refresh-surveys').addEventListener('click',refreshSurveys);$('pt-refresh-evidence').addEventListener('click',refreshEvidence);
syncAccess();
showView(location.hash.slice(1),false);
if(current!=='mod-inicio')renderExecutive();
})();