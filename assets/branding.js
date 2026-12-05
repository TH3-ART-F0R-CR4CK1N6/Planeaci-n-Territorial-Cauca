(() => {
'use strict';
const $=id=>document.getElementById(id), banner=$('pt-brand-banner');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const officialSites=new Map([
 ['UNAD','https://www.unad.edu.co/'],
 ['Pavco Wavin','https://pavcowavin.com.co/'],
 ['Válvulas Apolo','https://apolo.net.co/'],
 ['Comité de Cafeteros del Cauca – FNC','https://cauca.federaciondecafeteros.org/quienes-somos/'],
 ['Smurfit Westrock','https://www.smurfitkappa.com/co/locations/colombia'],
 ['Fundación Colombina','https://fundacioncolombina.com/'],
 ['Misión de Verificación de las Naciones Unidas en Colombia','https://colombia.unmissions.org/es/'],
 ['Ejército Nacional de Colombia','https://www.ejercito.mil.co/'],
 ['Emcaservicios','https://www.pdacauca.gov.co/'],
 ['Alcaldía de Popayán – Secretaría de Desarrollo Municipal','https://popayan.gov.co/']
]);
const defaults=[...banner.querySelectorAll('img')].map(im=>({name:im.alt,src:im.getAttribute('src'),fallback:im.getAttribute('onerror')?.match(/this\.src='([^']+)'/)?.[1]||'',website:officialSites.get(im.alt)||''}));
const clone=v=>JSON.parse(JSON.stringify(v));
const newAllies=defaults.filter(l=>l.name==='Pavco Wavin'||l.name==='Válvulas Apolo');
function missingAllies(){return newAllies.filter(b=>!draft.some(a=>a.name.toLowerCase().includes(b.name==='Pavco Wavin'?'pavco':'apolo')));}

let published=clone(defaults),draft=[],ready=false,active=false,busy=false,dirty=false,epoch=0;
const cfg=window.PLANNER_SUPABASE||{};
let reader=null;
const safeUrl=v=>{
 if(typeof v!=='string')return false;
 if(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v))return v.length<=180000;
 try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&v.length<=2048;}catch{return false;}
};
function validLogo(l){return l&&typeof l.name==='string'&&l.name.trim()&&l.name.length<=150&&(l.src===''||safeUrl(l.src));}
function websiteUrl(v){
 if(typeof v!=='string'||v.length>2048||!/^https:\/\//i.test(v))return '';
 try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname?u.href:'';}catch{return '';}
}
function sanitize(list){if(!Array.isArray(list)||list.length>24||!list.every(validLogo))throw Error('La configuración de logos contiene datos no válidos.');return list.map(l=>({name:l.name,src:l.src,fallback:safeUrl(l.fallback)?l.fallback:'',website:websiteUrl(Object.hasOwn(l,'website')?l.website:officialSites.get(l.name))}));}
function message(text,error=false){$('pt-brand-status').textContent=text;$('pt-brand-status').classList.toggle('is-error',error);}
function image(l,publicView){
 if(l.src===''){const name=el('span',l.name,'pt-logo-fallback');name.style.cssText='font-weight:700;text-align:center;color:#14432a;font-size:1rem';return name;}
 const img=el('img');img.alt=l.name;img.decoding='async';img.referrerPolicy='no-referrer';
 let tried=false;
 img.addEventListener('error',()=>{if(!tried&&l.fallback&&l.fallback!==l.src){tried=true;img.src=l.fallback;}else{img.hidden=true;if(publicView){img.parentElement?.classList.add('pt-logo-missing');img.parentElement?.prepend(el('span',l.name,'pt-logo-fallback'));}else img.parentElement?.append(el('small','Imagen no disponible'));}});
 img.src=l.src;return img;
}
function renderBanner(list){
 const cards=list.map(l=>{
 const href=websiteUrl(l.website),cell=el(href?'a':'div',null,'institutional-banner__logo pt-ally-card');
 if(href){cell.href=href;cell.target='_blank';cell.rel='noopener noreferrer';cell.setAttribute('aria-label','Visitar '+l.name+' (nueva pestaña)');cell.title='Visitar '+l.name;}
 else cell.title=l.name;
 cell.append(image(l,true));const caption=el('span',null,'pt-ally-caption');caption.append(el('span',l.name));
 if(href){const arrow=el('span','↗','pt-ally-external');arrow.setAttribute('aria-hidden','true');caption.append(arrow);}
 cell.append(caption);return cell;
 });
 banner.replaceChildren(...cards);banner.hidden=!list.length;
}
function button(label,action,cls='btn-secondary'){const b=el('button',label,'btn btn-sm '+cls);b.type='button';b.addEventListener('click',action);b.disabled=busy||!ready;return b;}
function markDirty(){dirty=true;message('Cambios sin publicar. Guarda para aplicarlos a todos los visitantes.');renderEditor();}
function swap(i,j){if(j<0||j>=draft.length)return;[draft[i],draft[j]]=[draft[j],draft[i]];markDirty();}
function setControls(){['pt-brand-add','pt-brand-save','pt-brand-reload','pt-brand-reset','pt-brand-file','pt-brand-name','pt-brand-url','pt-brand-website','pt-brand-add-new-allies'].forEach(id=>{if($(id))$(id).disabled=busy||(!ready&&id!=='pt-brand-reload');});$('pt-brand-save').disabled=busy||!ready||!dirty;const add=$('pt-brand-add-new-allies');if(add)add.disabled=busy||!ready||!missingAllies().length||draft.length+missingAllies().length>24;}
function renderEditor(){
 const root=$('pt-brand-list');root.replaceChildren();$('pt-brand-count').textContent=draft.length+' / 24 logos';
 if(!draft.length)root.append(el('p','Sin logos. El banner se ocultará al publicar.'));
 draft.forEach((l,i)=>{
 const row=el('article',null,'pt-logo-edit'),thumb=el('div',null,'pt-logo-preview');thumb.append(image(l,false));
 const body=el('div',null,'pt-logo-body');body.append(el('strong',l.name),el('small','Posición '+(i+1))); const site=el('small',l.website?l.website:'Sin sitio web asignado','pt-logo-site');body.append(site);
 const actions=el('div',null,'btn-row');
 const up=button('↑',()=>swap(i,i-1)),down=button('↓',()=>swap(i,i+1));up.setAttribute('aria-label','Subir '+l.name);down.setAttribute('aria-label','Bajar '+l.name);up.disabled=up.disabled||i===0;down.disabled=down.disabled||i===draft.length-1;
 const file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.hidden=true;
 file.addEventListener('change',()=>{const selected=file.files[0],token=epoch;if(selected)operate(async()=>{const src=await encodeImage(selected);if(token!==epoch||!active)return;draft[i]={...l,src,fallback:''};markDirty();});});
 actions.append(up,down,button('Reemplazar',()=>file.click()),button('Editar enlace',()=>{const value=prompt('Sitio web oficial (HTTPS). Deja vacío para desactivar el enlace.',l.website||'');if(value===null)return;const raw=value.trim(),website=websiteUrl(raw);if(raw&&!website){message('Introduce una URL HTTPS válida, sin credenciales.',true);return;}draft[i]={...l,website};markDirty();}),button('Renombrar',()=>{const name=prompt('Nombre de la institución',l.name);if(name===null)return;const clean=name.trim();if(!clean||clean.length>150){message('Escribe un nombre de hasta 150 caracteres.',true);return;}draft[i]={...l,name:clean};markDirty();}),button('Quitar',()=>{draft.splice(i,1);markDirty();},'btn-danger'),file);
 body.append(actions);row.append(thumb,body);root.append(row);
 });setControls();
}
async function encodeImage(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Selecciona PNG, JPG o WEBP de hasta 5 MB.');
 const bitmap=await createImageBitmap(file);
 try{if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000)throw Error('La imagen es demasiado grande.');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 for(const size of [640,480,320]){
 const scale=Math.min(1,size/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
 for(const q of [.86,.72,.55]){const result=canvas.toDataURL('image/webp',q);if(safeUrl(result))return result;}
 }
 throw Error('No fue posible comprimir esta imagen. Usa una versión más pequeña.');
 }finally{bitmap.close();}
}
async function loadPublic(){
 if(!reader)throw Error('No se cargó la conexión a Supabase.');
 const {data,error}=await reader.from('pt_branding').select('logos').eq('id','main').maybeSingle();if(error)throw error;
 return data?sanitize(data.logos):clone(defaults);
}
async function reload(){
 const token=++epoch;ready=false;renderEditor();
 try{const next=await loadPublic();if(token!==epoch||!active)return;published=next;draft=clone(next);dirty=false;ready=true;renderBanner(published);message('Configuración cargada. Puedes agregar, reemplazar o quitar logos.');}
 catch(e){if(token===epoch&&active)message('No se pudo cargar la configuración. Ejecuta upgrade-v4-branding.sql en Supabase y pulsa Recargar. '+(e.message||''),true);}
 finally{if(token===epoch)renderEditor();}
}
async function operate(fn){
 if(busy||!ready||!active)return;busy=true;const token=epoch;renderEditor();
 try{await fn();}catch(e){if(token===epoch)message(e.code==='42501'?'Permisos insuficientes. Ejecuta supabase/fix-branding-permissions.sql en Supabase y vuelve a guardar.':(e.message||'No se pudo completar la operación.'),true);}
 finally{busy=false;if(active)renderEditor();}
}
$('pt-brand-form').addEventListener('submit',e=>{e.preventDefault();const token=epoch;operate(async()=>{
 if(draft.length>=24)throw Error('Máximo 24 logos.');
 const name=$('pt-brand-name').value.trim(),file=$('pt-brand-file').files[0],url=$('pt-brand-url').value.trim(),rawSite=($('pt-brand-website')?.value||'').trim(),website=websiteUrl(rawSite);
 if(rawSite&&!website)throw Error('El sitio web oficial debe ser una URL HTTPS válida, sin credenciales.');
 if(!name)throw Error('Escribe el nombre de la institución.');
 if(!file&&!url)throw Error('Selecciona una imagen o una URL HTTPS.');
 const src=file?await encodeImage(file):url;if(!safeUrl(src)||(!file&&!src.startsWith('https://')))throw Error('Usa una URL HTTPS válida.');
 if(token!==epoch||!active)return;
 draft.push({name,src,fallback:'',website});e.target.reset();markDirty();
 });});
$('pt-brand-save').addEventListener('click',()=>{const token=epoch;operate(async()=>{
 const payload=sanitize(draft);if(new TextEncoder().encode(JSON.stringify(payload)).length>2100000)throw Error('Las imágenes superan el espacio disponible. Reduce el tamaño o número de logos.');
 const c=await window.PTCloud.getClient();const {data:user,error:authError}=await c.auth.getUser();if(authError||!user.user)throw Error('Vuelve a iniciar sesión.');
 if(token!==epoch||!active)return;
 const {error}=await c.from('pt_branding').upsert({id:'main',logos:payload,updated_by:user.user.id,updated_at:new Date().toISOString()},{onConflict:'id'});if(error)throw error;
 published=payload;renderBanner(published);if(token!==epoch||!active)return;dirty=false;message('Cambios publicados. Los visitantes verán los nuevos logos al cargar la página.');
 });});
$('pt-brand-add-new-allies')?.addEventListener('click',()=>{if(!ready||busy)return;const missing=missingAllies();if(!missing.length)return;if(draft.length+missing.length>24){message('Máximo 24 logos.',true);return;}draft.push(...clone(missing));markDirty();});
$('pt-brand-reload').addEventListener('click',()=>{if(!busy&&(!dirty||confirm('¿Descartar los cambios sin publicar?')))reload();});
$('pt-brand-reset').addEventListener('click',()=>{if(!busy&&ready&&confirm('¿Restaurar todos los logos originales en el borrador?')){draft=clone(defaults);markDirty();}});
function syncAdmin(){
 const now=window.PTCloud?.isAdmin()===true;
 $('pt-brand-lock').hidden=now;$('pt-brand-work').hidden=!now;
 if(now===active)return;active=now;epoch++;ready=false;dirty=false;draft=[];$('pt-brand-form').reset();
 if(active)reload();else renderEditor();
}
window.addEventListener('pt-admin-change',syncAdmin);
try{if(cfg.url&&cfg.publishableKey&&window.supabase)reader=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'pt-brand-public-reader'}});}catch(e){console.warn('Branding:',e.message);}
renderBanner(defaults);loadPublic().then(next=>{if(!active){published=next;renderBanner(next);}}).catch(()=>{/* Mantiene los logos originales si la migración está pendiente. */});
syncAdmin();
})();