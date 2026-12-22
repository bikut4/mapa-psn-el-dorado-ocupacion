/* ===== v83: aviación general =====
   La aviación general (y la de Estado: FAC, Ejército, Armada, Policía) opera en hangares privados,
   no en las posiciones de las terminales.  Con «Sacar la aviación general» encendido (de fábrica):
   - v99: toda va a sus hangares (aviación general o de Estado, ver GA_HANG_BASE) mientras quepa;
   - si los hangares están llenos, la de categoría C o mayor se ubica en la terminal, en rosado, con
     la alerta de que se está asumiendo aviación general en la terminal.
   Con el ajuste apagado, todas se ubican en las terminales y se resaltan igual. */
/* Todo con var y armado en gaIni(): el mapa se dibuja al cargar, antes de que este archivo corra. */
var GA_K,GA_CFG,GA_COL,GA_MAT,GA_ESTADO,GA_MOD,GA_MOTIVO;
/* v108: tres formas de tratarla. quitar = fuera de todo, sin excepción; hangar = a sus hangares
   mientras quepan (si se llenan, la C o mayor va a la terminal en rosado); contar = en las terminales */
var GA_MODOS={quitar:'🚫 Quitarla de todo',hangar:'🛩 A sus hangares',contar:'Contarla en las terminales'};
var GA_MODOS_TIT={quitar:'Toda la aviación general y militar sale de los análisis y de las líneas del tiempo, sin excepción',
  hangar:'Se va a sus hangares mientras quepa; si se llenan, la de categoría C o mayor usa la terminal, en rosado',
  contar:'Se ubica en las posiciones de las terminales, en rosado'};
function gaIni(){
  if(GA_MOD)return;
  GA_K='psn_v83_ga';GA_CFG={sacar:true};GA_COL='#db2777';
  GA_MOTIVO='aviación general asumida en la terminal · ';
  GA_CFG.modo='hangar';
  try{const g=JSON.parse(localStorage.getItem(GA_K)||'{}');if(g&&typeof g.sacar==='boolean')GA_CFG.sacar=g.sacar;
    if(g&&GA_MODOS[g.modo])GA_CFG.modo=g.modo;else GA_CFG.modo=GA_CFG.sacar?'hangar':'contar';}catch(e){}
  GA_CFG.sacar=GA_CFG.modo!=='contar';
  /* matrículas en vez de número de vuelo: HK4563, HK-4563, N123AB, YV2345, HP1234, C-GABC… */
  GA_MAT=/^(?:(?:HK|HJ|HP|YV|TI|HI|HC|OB|LV|CC|XA|XB|XC|PR|PT|PP|PS|CP|ZP|CX|TG|YS|HR|YN)-?\d{3,5}[A-Z]{0,2}|N\d{1,5}[A-Z]{0,2}|C-?[FG][A-Z]{3})$/;
  /* aviación de Estado (opera en sus propias bases y hangares) */
  GA_ESTADO=/^(?:FAC|EJC|ARC|PNC)\d/;
  /* modelos de aviación ejecutiva y privada (códigos IATA como los usa el mapa) */
  GA_MOD=new Set(['H25','CJ8','ACT','BE1','BE2','BE3','BE4','BET','BEH','B20','B40','C90','CCJ','CJ2','CJ5','CN1','CN2',
    'CNJ','CNC','CS2','GRS','GR2','GJ5','LJ4','L35','L55','L60','PA1','PA2','PA3','WWP','D20','FRJ']);
}
gaIni();
function gaModo(m){
  if(!GA_MODOS[m])return;gaIni();GA_CFG.modo=m;GA_CFG.sacar=m!=='contar';gaGuarda();
  try{gaPintaAjuste();}catch(e){}gaModosPinta();gaRecalcula();
  toast(m==='quitar'?'Aviación general y militar: fuera de los análisis y de las líneas del tiempo.':
        m==='hangar'?'Aviación general y militar: a sus hangares. Si se llenan, la de C o mayor va a la terminal en rosado.':
        'Aviación general y militar: contada en las terminales, en rosado.');
}
function gaModosHtml(){gaIni();return Object.keys(GA_MODOS).map(k=>'<button type="button" data-gm="'+k+'" title="'+GA_MODOS_TIT[k]+'"'+(GA_CFG.modo===k?' class="on"':'')+'>'+GA_MODOS[k]+'</button>').join('');}
function gaModosPinta(){document.querySelectorAll('.ga-modo').forEach(b=>b.innerHTML=gaModosHtml());}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('.ga-modo [data-gm]');if(b){e.preventDefault();gaModo(b.dataset.gm);}});
function gaGuarda(){try{localStorage.setItem(GA_K,JSON.stringify(GA_CFG));if(typeof __touch==='function')__touch();}catch(e){}}
/* ¿es aviación general? x puede ser un aterrizaje del ADS-B (cs, vuelo, modelo, matricula) o un
   vuelo del banco o de un archivo (v, m, mat, z). */
function esGA(x){
  if(!x)return false;
  gaIni();
  if(x.ga===true||x.z==='ga')return true;
  const v=String(x.vuelo||x.v||'').trim().toUpperCase();
  const cod=v.split(/\s+/)[0];
  /* AL e ICAO2IATA son const de 17-asignacion.js: al cargar todavía no existen (typeof no sirve) */
  let al=null,i2i=null;try{al=AL;i2i=ICAO2IATA;}catch(e){}
  if(cod&&al&&al[cod]&&!GA_MAT.test(v.replace(/\s+/g,'')))return false;
  const id=String(x.cs||v).toUpperCase().replace(/[\s·]+/g,'');
  const m3=id.match(/^([A-Z]{3})\d/);
  if(m3&&i2i&&i2i[m3[1]])return false;
  if(GA_ESTADO.test(id)||GA_MAT.test(id))return true;
  const mod=String(x.m||x.modelo||'').toUpperCase();
  return GA_MOD.has(mod);
}
/* categoría para decidir: la del modelo si se conoce (un jet ejecutivo sin aerolínea no debe
   quedar en la C que se asume por defecto) */
function gaCat(x,cat){
  const mod=x&&(x.m||x.modelo);
  const c=mod&&typeof catOf==='function'?catOf(mod):null;
  return c||(x&&x.cat&&CATS.includes(x.cat)?x.cat:null)||cat||'C';
}
/* null: no es aviación general · 'fuera': va a sus hangares · 'terminal': se ubica, resaltada.
   v99: con «Sacar» encendido toda la aviación general y de Estado va a sus hangares (de cualquier
   tamaño).  Donde se sabe cuánto tiempo se queda (periodo, análisis, operación del día) se usa
   gaUbica, que además mira si cabe en los hangares: si están llenos, la de C o mayor vuelve a la
   terminal en rosado. */
function gaDecide(x,cat){
  if(!esGA(x))return null;
  return GA_CFG.sacar?'fuera':'terminal';
}
/* ---- v99: hangares de aviación general y de Estado ----
   Espacios supuestos a partir de los hangares del mapa (huellas de OpenStreetMap):
   - aviación general: los hangares privados de la zona norte, a los que se llega por los rodajes
     B1 a B4 (según OPAIN, la «zona nueva de aviación general»): unos 30.000 m²;
   - aviación de Estado: CATAM (Fuerza Aérea) con su plataforma, más Policía, Ejército y Armada:
     unos 11.500 m² de hangares y la plataforma militar (CATAM y la de la Policía en el AIP).
   Se cuentan en «espacios» del tamaño de un jet ejecutivo (unos 625 m² con margen, 60 % del hangar
   aprovechable): una B usa 1, una C 2, una D 4, una E 6 y una F 8.  Se pueden cambiar en el análisis. */
var GA_HK='psn_v99_hang',GA_UNI={A:1,B:1,C:2,D:4,E:6,F:8},GA_HANG=null;
var GA_HANG_BASE={
  ga:{nom:'Aviación general',lugar:'hangares privados de la zona norte (rodajes B1 a B4)',cap:30},
  estado:{nom:'Aviación de Estado',lugar:'CATAM (Fuerza Aérea), Policía, Ejército y Armada',cap:40}};
function gaHangCfg(){
  if(GA_HANG)return GA_HANG;
  GA_HANG=JSON.parse(JSON.stringify(GA_HANG_BASE));
  try{const g=JSON.parse(localStorage.getItem(GA_HK)||'{}');
    for(const k in GA_HANG)if(g&&g[k]&&+g[k].cap>=0)GA_HANG[k].cap=Math.round(+g[k].cap);}catch(e){}
  return GA_HANG;
}
function gaHangGuarda(){
  const o={};for(const k in GA_HANG)o[k]={cap:GA_HANG[k].cap};
  try{localStorage.setItem(GA_HK,JSON.stringify(o));if(typeof __touch==='function')__touch();}catch(e){}
}
/* de quién es el hangar: Estado (FAC, EJC, ARC, PNC) o aviación general */
function gaZona(x){
  gaIni();
  const id=String((x&&(x.cs||x.vuelo||x.v))||'').toUpperCase().replace(/[\s·-]+/g,'');
  return GA_ESTADO.test(id)?'estado':'ga';
}
/* libro de los hangares para un armado: guarda quién está y desde cuándo hasta cuándo */
function gaHangNuevo(){gaHangCfg();return{reg:[],desb:0,llenoB:0};}
function gaUso(L,z,i0,i1){
  /* el máximo de espacios ocupados a la vez en [i0,i1) */
  const ev=[];
  for(const r of L.reg)if(r.z===z&&r.i0<i1&&r.i1>i0){ev.push([Math.max(r.i0,i0),r.u]);ev.push([Math.min(r.i1,i1),-r.u]);}
  ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  let u=0,mx=0;for(const e of ev){u+=e[1];if(u>mx)mx=u;}
  return mx;
}
function gaUbica(x,cat,i0,i1,L){
  if(!esGA(x))return null;
  if(!GA_CFG.sacar)return 'terminal';
  const c=gaCat(x,cat),z=gaZona(x),u=GA_UNI[c]||2,cap=gaHangCfg()[z].cap;
  const v=String(x.v||x.vuelo||x.cs||'');
  if(GA_CFG.modo==='quitar'||gaUso(L,z,i0,i1)+u<=cap){L.reg.push({z,i0,i1,u,cat:c,v});return 'fuera';}
  /* hangares llenos: la grande busca posición en la terminal; la B se queda afuera igual */
  if(CATS.indexOf(c)>=CATS.indexOf('C')){L.desb++;return 'terminal';}
  L.llenoB++;L.reg.push({z,i0,i1,u,cat:c,v,lleno:true});return 'fuera';
}
/* resumen por hangar para el análisis: aeronaves, pico de espacios, a qué hora */
function gaHangResumen(D){
  const L=D&&D.gaHang;if(!L)return null;
  const cfg=gaHangCfg(),out=[];
  for(const z in cfg){
    const rs=L.reg.filter(r=>r.z===z);
    const arr=new Array(D.n).fill(0),nav=new Array(D.n).fill(0);
    for(const r of rs)for(let i=Math.max(0,r.i0);i<r.i1&&i<D.n;i++){arr[i]+=r.u;nav[i]++;}
    let mx=0,mi=0,mxN=0;for(let i=0;i<D.n;i++){if(arr[i]>mx){mx=arr[i];mi=i;}if(nav[i]>mxN)mxN=nav[i];}
    const porCat={};for(const r of rs)porCat[r.cat]=(porCat[r.cat]||0)+1;
    out.push({z,nom:cfg[z].nom,lugar:cfg[z].lugar,cap:cfg[z].cap,n:rs.length,pico:mx,picoI:mi,picoN:mxN,porCat,
      lleno:rs.filter(r=>r.lleno).length});
  }
  return {zonas:out,desb:L.desb,llenoB:L.llenoB};
}
/* alerta para poner encima de cualquier listado: recibe las estancias (o asignaciones) y cuántas
   se dejaron por fuera */
function gaAvisoHtml(lista,fuera){
  gaIni();
  const ga=(lista||[]).filter(s=>s&&s.ga&&s.psn);
  if(!ga.length&&!fuera)return '';
  let h='<div class="ga-aviso">';
  if(ga.length){
    const ej=[...new Set(ga.map(s=>(s.vuelo||s.cs||(s.a&&(s.a.vuelo||s.a.cs))||'')+' en '+s.psn))].slice(0,6);
    h+='<b>⚠ Se asume aviación general en la terminal</b>: '+ga.length+(ga.length===1?' aeronave':' aeronaves')+
       ' ('+ej.map(esc).join(', ')+(ga.length>ej.length?'…':'')+
       '). '+(GA_CFG.sacar?'Sus hangares estaban llenos a esa hora':'Normalmente operan en hangares privados')+'; confirma antes de contar con esa posición.';
  }
  if(fuera)h+=(ga.length?'<br>':'')+'<span>'+fuera+(fuera===1?' aeronave':' aeronaves')+' de aviación general o de Estado se mandaron a sus hangares y no cuentan en las terminales.</span>';
  return h+'</div>';
}
/* ---- ajuste en el editor (pestaña Sugeridas y criterios) ---- */
function gaPintaAjuste(){
  const c=$('gaSacar');if(c)c.checked=!!GA_CFG.sacar;
}
function gaRecalcula(){
  /* todo lo que se armó con el ajuste anterior se vuelve a armar */
  try{if(typeof SEMANA!=='undefined')SEMANA=null;}catch(e){}
  try{if(typeof PERD!=='undefined'&&PERD&&typeof perConstruye==='function')PERD=perConstruye();}catch(e){}
  try{if(typeof ASG!=='undefined'&&ASG&&typeof asignar==='function'){ASG=asignar();if(typeof renderAsg==='function')renderAsg();}}catch(e){}
  try{if(LIN&&LIN.on&&typeof linFuente==='function')linFuente(LIN.src);}catch(e){}
  try{if(typeof renderPeriodo==='function'&&PERD)renderPeriodo();}catch(e){}
  try{if(typeof anlMarcaViejo==='function')anlMarcaViejo();}catch(e){}
  try{render();}catch(e){}
}
setTimeout(()=>{
  const c=$('gaSacar');if(!c)return;
  gaPintaAjuste();
  c.onchange=()=>{
    gaModo(c.checked?(GA_CFG.modo==='contar'?'hangar':GA_CFG.modo):'contar');return;
    toast(c.checked?'Aviación general y de Estado: a sus hangares. Si están llenos, la de C o mayor va a la terminal en rosado.':
                    'Aviación general y de Estado incluida en las terminales, marcada en rosado.');
  };
},0);
/* minuto del día en Bogotá (UTC-5) para un instante en segundos */
function minBog(ts){return Math.floor((((ts-5*3600)%86400)+86400)%86400/60);}
/* ---- v99: apartado del análisis técnico ---- */
function gaHangSeccion(D,hp){
  const R=gaHangResumen(D),cfg=gaHangCfg();
  let h='<div class="anl-sec ga-sec"><div class="an-t">🛩 Aviación general y de Estado (militar y policía)</div>';
  if(!GA_CFG.sacar){
    const n=(D.stays||[]).filter(x=>x.ga).length;
    return h+'<small class="lp-note">Está <b>contada en las terminales</b>: '+n+(n===1?' estancia':' estancias')+' en rosado. Elige «Quitarla de todo» o «A sus hangares» arriba para sacarla del análisis.</small></div>';
  }
  const pc=(a,b)=>b?Math.round(a/b*100)+' %':'—';
  h+='<small class="lp-note">'+(GA_CFG.modo==='quitar'?'<b>Quitada de todo</b>: no cuenta en ningún análisis ni línea del tiempo. Abajo, solo como referencia, cuánto habría ocupado sus hangares. ':'Fuera del análisis: se asume que usan sus propios hangares y plataformas. ')+
     (D.gaFuera||0)+(D.gaFuera===1?' aeronave':' aeronaves')+' en el periodo.'+(D.fuente!=='propios'?' El banco de pruebas casi solo trae aerolíneas: con «📄 Mis archivos» se ve la aviación general y militar real.':'')+'</small>';
  h+='<div class="anl-tw"><table class="anl-t"><thead><tr><th>Dónde</th><th>Aeronaves</th><th>Pico a la vez</th><th>Espacios usados en el pico</th><th>Espacios supuestos</th><th>Uso</th><th>Cuándo</th></tr></thead><tbody>';
  for(const z of (R?R.zonas:[])){
    const cats=Object.entries(z.porCat).sort().map(([c,k])=>k+' '+c).join(' · ');
    h+='<tr><td><b>'+esc(z.nom)+'</b><br><small>'+esc(z.lugar)+'</small></td><td>'+z.n+(cats?'<br><small>'+cats+'</small>':'')+'</td><td>'+z.picoN+'</td><td><b>'+z.pico+'</b></td>'+
       '<td><input type="number" class="ga-cap" data-z="'+z.z+'" min="0" max="500" step="1" value="'+cfg[z.z].cap+'" aria-label="Espacios supuestos para '+esc(z.nom)+'"></td>'+
       '<td>'+pc(z.pico,z.cap)+'</td><td>'+(z.n&&hp?esc(hp(z.picoI)):'—')+'</td></tr>';
  }
  h+='</tbody></table></div>';
  if(R&&(R.desb||R.llenoB))h+='<div class="ga-aviso"><b>⚠ Hangares llenos</b>: '+
    (R.desb?R.desb+(R.desb===1?' aeronave':' aeronaves')+' de categoría C o mayor no cupieron y se ubicaron en la terminal, en rosado. ':'')+
    (R.llenoB?R.llenoB+' de categoría B se dejaron en los hangares aunque ya no cabían.':'')+'</div>';
  h+='<small class="lp-note">Cómo se cuenta: un «espacio» es lo que ocupa un jet ejecutivo (unos 625 m² con margen). Una B usa 1, una C 2, una D 4, una E 6 y una F 8. Los espacios supuestos salen de los hangares que se ven en el mapa (unos 30.000 m² en la zona de aviación general, por los rodajes B1 a B4, y unos 11.500 m² de hangares más la plataforma de CATAM para la de Estado), tomando el 60 % como aprovechable. No hay un dato público con el número real de posiciones: <b>cámbialos aquí</b> si tienes el dato de OPAIN. Se reconoce la aviación de Estado por el indicativo (FAC, EJC, ARC, PNC) y la general por la matrícula o por ser un avión ejecutivo sin aerolínea.</small>';
  return h+'</div>';
}
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('ga-cap'))return;
  const z=t.dataset.z,v=Math.max(0,Math.min(500,Math.round(+t.value||0)));
  gaHangCfg();if(!GA_HANG[z])return;
  GA_HANG[z].cap=v;gaHangGuarda();gaRecalcula();
  toast(GA_HANG[z].nom+': '+v+' espacios supuestos.');
});
/* ---- v108: el mismo apartado en la Línea del tiempo y en el periodo de Ocupación ---- */
function gaPonApartados(){
  const caja=(id)=>{const d=document.createElement('details');d.className='ocu-sec ga-box';d.id=id;d.open=true;
    d.innerHTML='<summary>🛩 Aviación general y militar</summary><div class="psn-chips per-chips ga-modo"></div>'+
      '<small class="lp-note">Se reconoce por la matrícula (HK4563, N123AB), por el indicativo de Estado (FAC, EJC, ARC, PNC) o por ser un avión ejecutivo sin aerolínea. Vale para el día, la semana, el periodo, lo medido y el análisis técnico.</small>';return d;};
  const lb=$('linPanel')&&$('linPanel').querySelector('.lp-body');
  if(lb&&!$('gaL')){const f=lb.querySelector('details');lb.insertBefore(caja('gaL'),f?f.nextSibling:null);}
  const pb=$('perBox');
  if(pb&&!$('gaO')){const sm=pb.querySelector('summary');
    const w=document.createElement('div');w.className='ga-box-in';w.id='gaO';w.innerHTML='<span class="mf-l">Aviación general y militar</span><div class="psn-chips per-chips ga-modo"></div>';
    sm.after(w);}
  gaModosPinta();
}
setTimeout(gaPonApartados,0);
