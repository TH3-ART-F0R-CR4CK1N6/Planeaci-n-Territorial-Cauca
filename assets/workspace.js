(() => {
'use strict';
const $=id=>document.getElementById(id), el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const status=(id,text,error=false)=>{$(id).textContent=text;$(id).classList.toggle('is-error',error);};
const btn=(label,action,cls='btn-secondary')=>{const b=el('button',label,'btn btn-sm '+cls);b.type='button';b.addEventListener('click',action);return b;};
const fmt=n=>new Intl.NumberFormat('es-CO').format(n);
const views=[...document.querySelectorAll('[data-pt-view]')], links=[...document.querySelectorAll('[data-pt-link]')];
let current='', adminWas=false, generation=0;
function showView(id,updateHash=true){
 if(!views.some(v=>v.id===id))id='mod-inicio';
 current=id;views.forEach(v=>v.hidden=v.id!==id);document.body.classList.toggle('pt-home',id==='mod-inicio');
 links.forEach(a=>{if(a.dataset.ptLink===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 $('pt-view-title').textContent=links.find(a=>a.dataset.ptLink===id)?.dataset.title||'Vista general';
 document.body.classList.remove('pt-menu-open');$('pt-menu').setAttribute('aria-expanded','false');
 if(updateHash&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
 window.scrollTo({top:0,behavior:'instant'});
 if(id==='mod-inicio')renderExecutive();
 if(id==='mod-crear-encuestas')refreshSurveys();
 if(id==='mod-evidencias')refreshEvidence();
}
window.PTShowView=showView;
links.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();showView(a.dataset.ptLink);}));
window.addEventListener('hashchange',()=>showView(location.hash.slice(1),false));
$('pt-menu').addEventListener('click',()=>{const open=document.body.classList.toggle('pt-menu-open');$('pt-menu').setAttribute('aria-expanded',String(open));});
$('pt-overlay').addEventListener('click',()=>{document.body.classList.remove('pt-menu-open');$('pt-menu').setAttribute('aria-expanded','false');});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.body.classList.remove('pt-menu-open');$('pt-menu').setAttribute('aria-expanded','false');}});
function bar(label,n,max,caption){
 const row=el('div',null,'pt-metric-row'), heading=el('div',null,'pt-metric-label'), track=el('div',null,'pt-track'), fill=el('div',null,'pt-fill');
 heading.append(el('span',label),el('strong',caption||fmt(n)));fill.style.width=(max>0?Math.min(100,Math.max(0,n/max*100)):0)+'%';track.append(fill);row.append(heading,track);return row;
}
function renderExecutive(){
 const sites=Object.values(appState.sedes), selected=getActiveSede(), total=sites.map(s=>computeMetrics(s));
 $('pt-exec-sede').textContent=selected.nombre+' · '+selected.fechaDisplay;
 const sum=k=>total.reduce((n,m)=>n+m[k],0);
 $('pt-global-personas').textContent=fmt(sum('totalPersonas'));
 $('pt-global-stands').textContent=fmt(sum('numEmpsRegistrados'));
 $('pt-global-check').textContent=(sum('checkTotal')?Math.round(sum('checkDone')/sum('checkTotal')*100):0)+'%';
 $('pt-global-aliados').textContent=fmt(sum('aliadosConfirmadosCount'));
 const max=Math.max(1,...total.map(m=>m.totalPersonas));
 $('pt-site-chart').replaceChildren(...sites.map((s,i)=>bar(s.nombre,total[i].totalPersonas,max,fmt(total[i].totalPersonas)+' personas')));
 $('pt-progress-chart').replaceChildren(...sites.map((s,i)=>bar(s.nombre,total[i].checkPct,100,total[i].checkPct+'% · '+total[i].checkDone+'/'+total[i].checkTotal)));
 const m=computeMetrics(selected);
 $('pt-resources').replaceChildren(...[['Mesas',m.mesasTotales],['Sillas',m.sillasTotales],['Refrigerios',m.refrigeriosTotales],['Hidratación (L)',m.hidratacionLitros]].map(([label,n])=>{const d=el('div',null,'pt-mini');d.append(el('span',label),el('strong',fmt(n)));return d;}));
 const tasks=selected.checklist.filter(t=>t.estado!=='completado').sort((a,b)=>(a.prioridad==='Alta'?0:1)-(b.prioridad==='Alta'?0:1)).slice(0,5);
 $('pt-pending').replaceChildren(...(tasks.length?tasks.map(t=>{const d=el('div',null,'pt-task');d.append(el('strong',t.tarea),el('small',t.responsable+' · '+t.prioridad));return d;}):[el('p','No hay tareas pendientes.')]));
}
window.PTRenderExecutive=renderExecutive;
const gate=()=>window.PTCloud?.isAdmin()===true;
function syncAccess(){
 const active=gate();['pt-survey-lock','pt-evidence-lock'].forEach(id=>$(id).hidden=active);['pt-survey-work','pt-evidence-work'].forEach(id=>$(id).hidden=!active);
 $('pt-session').textContent=active?'Administrador conectado':'Modo consulta local';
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
syncAccess();showView(location.hash.slice(1),false);
})();