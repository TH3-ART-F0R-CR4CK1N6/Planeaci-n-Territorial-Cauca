(() => {
 const $=id=>document.getElementById(id), el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
 const message=(s,error=false)=>{$('status').textContent=s;$('status').classList.toggle('error',error);};
 const id=new URLSearchParams(location.search).get('id');
 let client=null,questions=[];
 async function init(){
 try{
 if(!id||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))throw Error('El enlace de la encuesta no es válido.');
 const cfg=window.PLANNER_SUPABASE;if(!cfg?.url||!cfg?.publishableKey||!window.supabase)throw Error('No se pudo conectar al servicio de encuestas.');
 client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {data,error}=await client.rpc('pt_get_survey',{p_id:id});if(error)throw Error('No se pudo consultar la encuesta.');if(!data)throw Error('La encuesta no existe o está cerrada.');
 $('title').textContent=data.title;questions=data.questions;
 questions.forEach((q,i)=>{const f=el('fieldset'),legend=el('legend',(i+1)+'. '+q.label);f.append(legend);q.options.forEach(option=>{const l=el('label'),r=el('input');r.type='radio';r.name='q'+i;r.required=true;r.value=option;l.append(r,el('span',option));f.append(l);});$('questions').append(f);});
 $('form').hidden=false;message('Responde todas las preguntas y envía el formulario.');
 }catch(e){message(e.message,true);}
 }
 $('form').addEventListener('submit',async e=>{e.preventDefault();$('submit').disabled=true;
 try{const fd=new FormData(e.target),answers=questions.map((_,i)=>fd.get('q'+i));const {error}=await client.rpc('pt_submit_survey',{p_id:id,p_answers:answers});if(error)throw Error('No se pudieron guardar las respuestas. La encuesta podría estar cerrada.');
 $('form').hidden=true;$('questions').replaceChildren();message('¡Gracias! Tus respuestas fueron registradas.');
 }catch(e){message(e.message,true);$('submit').disabled=false;}
 });init();
})();