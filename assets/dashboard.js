/* Dashboard interactivo: encuestas locales y administración Supabase. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const txt = (id, value) => { $(id).textContent = String(value); };
  const make = (tag, value, cls) => {
    const el = document.createElement(tag);
    if (value != null) el.textContent = String(value);
    if (cls) el.className = cls;
    return el;
  };
  const setOptions = (id, options) => {
    const el = $(id);
    el.replaceChildren(...options.map(([value, label]) => {
      const o = make('option', label);
      o.value = String(value);
      return o;
    }));
  };
  const message = (id, value, isError = false) => {
    txt(id, value);
    $(id).classList.toggle('is-error', isError);
  };
  const fmt = n => new Intl.NumberFormat('es-CO', {maximumFractionDigits:1}).format(n);
  const palette = ['#265b43','#4c8c68','#b07a36','#507d93','#866c9f','#b8634c','#7a984c','#52766f','#c39751','#718096'];
  let book = null, dataset = [], headers = [], summary = null, readId = 0;

  function clearSurvey(resetInput = true) {
    readId++;
    book = null; dataset = []; headers = []; summary = null;
    if (resetInput) $('survey-file').value = '';
    $('survey-sheet').disabled = true; $('survey-question').disabled = true;
    $('survey-type').disabled = true; $('survey-export').disabled = true;
    setOptions('survey-sheet', []); setOptions('survey-question', []);
    $('survey-chart').replaceChildren(); $('survey-table-body').replaceChildren();
    ['survey-total','survey-valid','survey-empty','survey-categories'].forEach(id => txt(id,'—'));
    txt('survey-chart-title','Selecciona un archivo para comenzar');
    message('survey-status','Los datos del archivo se procesan en este navegador y no se guardan en Supabase.');
  }
  const isFilled = v => v !== null && v !== undefined && String(v).trim() !== '';
  function aggregate(rows, col) {
    const counts = new Map();
    let valid = 0;
    for (const row of rows) {
      if (!isFilled(row[col])) continue;
      const label = String(row[col]).trim();
      counts.set(label, (counts.get(label) || 0) + 1);
      valid++;
    }
    const entries = [...counts].map(([label, count]) => ({label,count}))
      .sort((a,b) => b.count-a.count || a.label.localeCompare(b.label,'es'));
    return {total:rows.length, valid, empty:rows.length-valid, entries};
  }
  function drawSurvey() {
    const col = Number($('survey-question').value);
    if (!headers.length || !Number.isInteger(col) || col < 0 || col >= headers.length) return;
    summary = aggregate(dataset,col);
    const {total,valid,empty,entries} = summary;
    txt('survey-total',fmt(total)); txt('survey-valid',fmt(valid));
    txt('survey-empty',fmt(empty)); txt('survey-categories',fmt(entries.length));
    txt('survey-chart-title',headers[col]);
    const chart = $('survey-chart'), tbody = $('survey-table-body');
    chart.replaceChildren(); tbody.replaceChildren();
    $('survey-export').disabled = !valid;
    if (!valid) { chart.append(make('p','Esta columna no tiene respuestas válidas.','survey-muted')); return; }
    const max = $('survey-type').value === 'donut' ? 9 : 19;
    const groups = entries.slice(0,max);
    if (entries.length > max) groups.push({label:'Otras respuestas (agrupadas)',count:entries.slice(max).reduce((n,x)=>n+x.count,0)});
    const percent = x => fmt(x/valid*100)+' %';
    if ($('survey-type').value === 'donut') {
      const layout = make('div',null,'survey-donut-layout');
      const donut = make('div',null,'survey-donut');
      donut.setAttribute('role','img'); donut.setAttribute('aria-label','Gráfica de proporciones; consulta la leyenda y la tabla.');
      let offset = 0;
      const stops = groups.map((g,i) => {
        const start = offset; offset += g.count/valid*100;
        return palette[i%palette.length]+' '+start+'% '+offset+'%';
      });
      donut.style.background = 'conic-gradient('+stops.join(',')+')';
      const center = make('div',null,'survey-donut-center');
      center.append(make('strong',fmt(valid)),make('span','Respuestas'));
      donut.append(center); layout.append(donut);
      const legend = make('div',null,'survey-legend');
      groups.forEach((g,i)=>{
        const line = make('div',null,'survey-legend-item');
        const swatch = make('span',null,'survey-swatch');
        swatch.style.background = palette[i%palette.length];
        line.append(swatch,make('span',g.label),make('strong',percent(g.count)));
        legend.append(line);
      });
      layout.append(legend); chart.append(layout);
    } else {
      groups.forEach((g,i)=>{
        const line = make('div',null,'survey-bar-row');
        const info = make('div',null,'survey-bar-label');
        info.append(make('span',g.label),make('strong',fmt(g.count)+' · '+percent(g.count)));
        const track = make('div',null,'survey-track');
        const fill = make('div',null,'survey-fill');
        fill.style.width = (g.count/valid*100)+'%';
        fill.style.background = palette[i%palette.length];
        track.append(fill); line.append(info,track); chart.append(line);
      });
    }
    // Table shows the same groups as the chart; CSV exports all categories.
    const fragment = document.createDocumentFragment();
    groups.forEach(g => {
      const tr = make('tr');
      tr.append(make('td',g.label),make('td',fmt(g.count)),make('td',percent(g.count)));
      fragment.append(tr);
    });
    tbody.append(fragment);
    if (entries.length > max) chart.append(make('p','Las categorías menos frecuentes se agrupan en la gráfica. La descarga conserva todas las categorías.','survey-muted'));
  }
  function selectSheet() {
    if (!book) return;
    try {
      const ws = book.Sheets[$('survey-sheet').value];
      if (!ws || !ws['!ref']) throw Error('La hoja está vacía.');
      const range = XLSX.utils.decode_range(ws['!ref']);
      if (range.e.c - range.s.c + 1 > 250) throw Error('La hoja supera el límite de 250 columnas.');
      const rows = XLSX.utils.sheet_to_json(ws,{header:1,defval:'',blankrows:false,raw:false});
      if (rows.length < 2) throw Error('Se requiere una fila de encabezados y al menos una respuesta.');
      if (rows.length > 20001 || ws['!fullref']) throw Error('La hoja supera el límite de 20.000 filas de respuestas. Divide el archivo.');
      if (rows[0].length > 250) throw Error('La hoja supera el límite de 250 columnas.');
      headers = Array.from(rows[0],(v,i)=>isFilled(v)?String(v).trim():'Columna '+(i+1));
      if (!headers.length) throw Error('No se encontraron encabezados.');
      dataset = rows.slice(1).filter(row=>row.some(isFilled));
      setOptions('survey-question',headers.map((h,i)=>[i,h+' (col. '+(i+1)+')']));
      $('survey-question').disabled = false; $('survey-type').disabled = false;
      message('survey-status','Hoja cargada: '+fmt(dataset.length)+' filas. Elige una pregunta para comparar sus respuestas.');
      drawSurvey();
    } catch(e) {
      dataset=[]; headers=[]; summary=null;
      setOptions('survey-question',[]); $('survey-question').disabled=true;
      $('survey-type').disabled=true; $('survey-export').disabled=true;
      $('survey-chart').replaceChildren(); $('survey-table-body').replaceChildren();
      ['survey-total','survey-valid','survey-empty','survey-categories'].forEach(id=>txt(id,'—'));
      txt('survey-chart-title','No hay datos para graficar');
      message('survey-status',e.message || 'No se pudo leer la hoja.',true);
    }
  }
  async function loadSurvey(file) {
    if (!file) return;
    clearSurvey(false);
    const token = ++readId;
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) { message('survey-status','Selecciona un archivo XLSX, XLS o CSV.',true); return; }
    if (file.size > 10*1024*1024) { message('survey-status','El archivo supera 10 MB.',true); return; }
    if (!window.XLSX) { message('survey-status','La biblioteca de Excel no cargó. Revisa tu conexión y recarga.',true); return; }
    message('survey-status','Leyendo archivo…');
    try {
      const buffer = await file.arrayBuffer();
      if (token !== readId) return;
      book = XLSX.read(buffer,{type:'array',sheetRows:20002,cellHTML:false,cellFormula:false});
      if (!book.SheetNames.length) throw Error('No se encontraron hojas.');
      setOptions('survey-sheet',book.SheetNames.map(name=>[name,name]));
      $('survey-sheet').disabled=false;
      selectSheet();
    } catch(e) {
      if (token===readId) message('survey-status',e.message || 'No se pudo leer el archivo.',true);
    }
  }
  function downloadSummary() {
    if (!summary || !summary.valid) return;
    // Neutraliza fórmulas al abrir el CSV en una hoja de cálculo.
    const cell = value => {
      let s = String(value);
      if (/^[\s]*[=+\-@]|^[\t\r]/.test(s)) s = "'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    };
    const lines = [['Respuesta','Cantidad','Porcentaje'],...summary.entries.map(g=>[g.label,g.count,(g.count/summary.valid*100).toFixed(2)])];
    const blob = new Blob(['\uFEFF'+lines.map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url = URL.createObjectURL(blob), a = make('a');
    a.href=url; a.download='resumen-encuesta.csv'; document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('survey-file').addEventListener('change',e=>loadSurvey(e.target.files[0]));
  $('survey-sheet').addEventListener('change',selectSheet);
  $('survey-question').addEventListener('change',drawSurvey);
  $('survey-type').addEventListener('change',drawSurvey);
  $('survey-clear').addEventListener('click',()=>clearSurvey());
  $('survey-export').addEventListener('click',downloadSummary);
  const zone = $('survey-drop');
  ['dragenter','dragover'].forEach(event=>zone.addEventListener(event,e=>{e.preventDefault();zone.classList.add('is-dragging');}));
  ['dragleave','drop'].forEach(event=>zone.addEventListener(event,e=>{e.preventDefault();zone.classList.remove('is-dragging');}));
  zone.addEventListener('drop',e=>loadSurvey(e.dataTransfer.files[0]));
  clearSurvey();

  // Auth real; los permisos de base de datos se aplican en PostgreSQL (RLS).
  let client = null, adminUser = null, localBeforeCloud = null, busy = false;
  const config = window.PLANNER_SUPABASE || {};
  const setAdminView = () => {
    $('admin-login').hidden = !!adminUser || !client;
    $('admin-workspace').hidden = !adminUser;
    const configured = !!(config.url && config.publishableKey);
    $('admin-unconfigured').hidden = !!client || configured;
    $('pt-access-intro').hidden = !!adminUser;
    txt('admin-indicator',adminUser?'Administrador conectado':client?'Acceso administrativo':configured?'Conexión no disponible':'Supabase sin configurar');
    txt('admin-user',adminUser ? adminUser.email || 'Administrador' : '');
    ['admin-login-btn','admin-save','admin-load','admin-signout'].forEach(id=>$(id).disabled=busy);
    window.dispatchEvent(new CustomEvent('pt-admin-change'));
  };
  const withBusy = async fn => {
    if (busy) return;
    busy=true;setAdminView();
    try { await fn(); }
    catch(e) { message('admin-status',e.message || 'No se pudo completar la operación.',true); }
    finally { busy=false;setAdminView(); }
  };
  function resetCloudView() {
    if (localBeforeCloud) {
      appState = localBeforeCloud;
      localBeforeCloud = null;
      window.__plannerCloudMode = false;
      cancelarEdicionAliado(); cancelarEdicionEmp(); cancelarEdicionMomento(); renderAll();
      updateSaveBadge('Modo local · sin sincronización');
    }
  }
  async function verifyAdmin(user) {
    if (!user) throw Error('Inicia sesión primero.');
    const {data,error} = await client.from('planner_admins').select('user_id').eq('user_id',user.id).maybeSingle();
    if (error) throw Error('No se pudieron validar los permisos: '+error.message);
    if (!data) throw Error('La cuenta no tiene permisos de administración.');
    return user;
  }
  function validateState(data) {
    if (!data || typeof data !== 'object' || !data.sedes || typeof data.sedes !== 'object') return false;
    const defaults = buildDefaultSedes(), keys = Object.keys(defaults);
    return keys.includes(data.activeSedeId) && keys.every(key=>{
      const v=data.sedes[key];
      return v && v.id===defaults[key].id && ['aliados','emprendimientos','cronograma','checklist'].every(field=>Array.isArray(v[field]));
    });
  }
  try {
    if (config.url && config.publishableKey && window.supabase) {
      if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.url) || /^sb_secret_/.test(config.publishableKey)) throw Error('Configura una URL de Supabase y una clave pública válida.');
      if (config.publishableKey.split('.').length === 3) {
        const claims=JSON.parse(atob(config.publishableKey.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
        if(claims.role !== 'anon') throw Error('Usa únicamente la clave pública anon o publishable.');
      } else if(!config.publishableKey.startsWith('sb_publishable_')) throw Error('Usa una clave pública publishable válida.');
      client=window.supabase.createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'pt-territorial-admin'}});
      client.auth.getUser().then(async ({data:{user}})=>{if(!user)return;try{adminUser=await verifyAdmin(user);setAdminView();message('admin-status','Sesión restaurada. Guarda los cambios en la nube cuando termines.');}catch{await client.auth.signOut();}}).catch(()=>{});
      client.auth.onAuthStateChange((event)=>{
        if (event==='SIGNED_OUT') { adminUser=null;resetCloudView();setAdminView(); }
      });
      message('admin-status','Para consultar el plan puedes continuar sin iniciar sesión.');
    } else if (config.url && config.publishableKey) {
      message('admin-status','No se pudo conectar al panel. Comprueba tu conexión y recarga la página.',true);
    }
  } catch(e) { message('admin-status',e.message,true); }
  setAdminView();
  $('admin-login').addEventListener('submit',e=>{
    e.preventDefault();
    if (!client) return;
    withBusy(async()=>{
      const email=$('admin-email').value.trim(), password=$('admin-password').value;
      $('admin-password').value='';
      const {data,error}=await client.auth.signInWithPassword({email,password});
      if (error) {
        const code = error.code || '';
        if (code === 'invalid_credentials') throw Error('Correo o contraseña incorrectos. Verifica las credenciales del usuario en Supabase.');
        if (code === 'email_not_confirmed') throw Error('El correo no está confirmado. Revisa Authentication > Users en Supabase.');
        if (code === 'email_provider_disabled') throw Error('El acceso por correo está deshabilitado en Supabase.');
        if (error.name === 'AuthRetryableFetchError' || /failed to fetch|network/i.test(error.message || '')) throw Error('No se pudo conectar con Supabase. Revisa la conexión a internet y la URL del proyecto.');
        if (error.status === 429) throw Error('Demasiados intentos. Intenta más tarde.');
        if (/invalid api key|no api key/i.test(error.message || '')) throw Error('Supabase rechazó la clave pública. Verifica que pertenezca al proyecto.');
        throw Error('Supabase rechazó el acceso. Código: ' + (code || error.status || error.name || 'desconocido') + '. Consulta los registros de Authentication en Supabase.');
      }
      try { adminUser=await verifyAdmin(data.user); }
      catch(err) { await client.auth.signOut(); throw err; }
      message('admin-status','Sesión administrativa iniciada. El respaldo en la nube es manual.');
    });
  });
  $('admin-signout').addEventListener('click',()=>withBusy(async()=>{
    if (!client) return;
    const {error}=await client.auth.signOut();
    adminUser=null; resetCloudView();
    if (error) throw error;
    message('admin-status','Sesión cerrada.');
  }));
  $('admin-save').addEventListener('click',()=>withBusy(async()=>{
    if (!adminUser || !client) return;
    await verifyAdmin(adminUser);
    if (!confirm('¿Guardar el plan actual de todas las sedes en Supabase? Esto reemplaza el respaldo compartido anterior.')) return;
    const snapshot=cloneData(appState);
    if (!validateState(snapshot)) throw Error('El plan no tiene una estructura válida.');
    const {error}=await client.from('planner_state').upsert({id:'territorial-2027',data:snapshot,updated_at:new Date().toISOString(),updated_by:adminUser.id},{onConflict:'id'});
    if (error) throw error;
    message('admin-status','Respaldo de todas las sedes guardado correctamente.');
    updateSaveBadge('Respaldo guardado en Supabase');
  }));
  $('admin-load').addEventListener('click',()=>withBusy(async()=>{
    if (!adminUser || !client) return;
    await verifyAdmin(adminUser);
    const {data,error}=await client.from('planner_state').select('data,updated_at').eq('id','territorial-2027').maybeSingle();
    if(error) throw error;
    if(!data) {message('admin-status','Aún no existe un respaldo en la nube.');return;}
    if(!validateState(data.data)) throw Error('El respaldo no es compatible con esta versión.');
    if(!confirm('¿Cargar el respaldo compartido y reemplazar el plan de la sesión actual?'))return;
    const previous=cloneData(appState);
    if(!localBeforeCloud)localBeforeCloud=previous;
    window.__plannerCloudMode=true;
    try {
      appState=normalizeLegacyPlan(cloneData(data.data));
      cancelarEdicionAliado(); cancelarEdicionEmp(); cancelarEdicionMomento(); renderAll();
    } catch(e) {
      appState=previous;renderAll();throw Error('No se pudo aplicar el respaldo.');
    }
    updateSaveBadge('Respaldo cargado · cambios pendientes de guardar');
    message('admin-status','Respaldo cargado. Última actualización: '+new Date(data.updated_at).toLocaleString('es-CO'));
  }));
  window.PTCloud = Object.freeze({
    isAdmin: () => !!adminUser,
    getClient: async () => {
      if (!client || !adminUser) throw Error('Inicia sesión como administrador.');
      await verifyAdmin(adminUser);
      return client;
    }
  });
})();