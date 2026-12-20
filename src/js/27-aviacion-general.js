/* ===== v83: aviación general =====
   La aviación general (y la de Estado: FAC, Ejército, Armada, Policía) opera en hangares privados,
   no en las posiciones de las terminales.  Con «Sacar la aviación general» encendido (de fábrica):
   - las de categoría B quedan fuera de todo: ocupación, línea del tiempo, periodo y asignación;
   - las de categoría C o mayor sí se ubican, pero se pintan en rosado y sale una alerta que dice
     que se está asumiendo aviación general en la terminal.
   Con el ajuste apagado, todas se ubican y se resaltan igual. */
/* Todo con var y armado en gaIni(): el mapa se dibuja al cargar, antes de que este archivo corra. */
var GA_K,GA_CFG,GA_COL,GA_MAT,GA_ESTADO,GA_MOD,GA_MOTIVO;
function gaIni(){
  if(GA_MOD)return;
  GA_K='psn_v83_ga';GA_CFG={sacar:true};GA_COL='#db2777';
  GA_MOTIVO='aviación general asumida en la terminal · ';
  try{const g=JSON.parse(localStorage.getItem(GA_K)||'{}');if(g&&typeof g.sacar==='boolean')GA_CFG.sacar=g.sacar;}catch(e){}
  /* matrículas en vez de número de vuelo: HK4563, HK-4563, N123AB, YV2345, HP1234, C-GABC… */
  GA_MAT=/^(?:(?:HK|HJ|HP|YV|TI|HI|HC|OB|LV|CC|XA|XB|XC|PR|PT|PP|PS|CP|ZP|CX|TG|YS|HR|YN)-?\d{3,5}[A-Z]{0,2}|N\d{1,5}[A-Z]{0,2}|C-?[FG][A-Z]{3})$/;
  /* aviación de Estado (opera en sus propias bases y hangares) */
  GA_ESTADO=/^(?:FAC|EJC|ARC|PNC)\d/;
  /* modelos de aviación ejecutiva y privada (códigos IATA como los usa el mapa) */
  GA_MOD=new Set(['H25','CJ8','ACT','BE1','BE2','BE3','BE4','BET','BEH','B20','B40','C90','CCJ','CJ2','CJ5','CN1','CN2',
    'CNJ','CNC','CS2','GRS','GR2','GJ5','LJ4','L35','L55','L60','PA1','PA2','PA3','WWP','D20','FRJ']);
}
gaIni();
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
/* null: no es aviación general · 'fuera': se saca · 'terminal': se ubica, resaltada */
function gaDecide(x,cat){
  if(!esGA(x))return null;
  const c=gaCat(x,cat);
  if(GA_CFG.sacar&&CATS.indexOf(c)<CATS.indexOf('C'))return 'fuera';
  return 'terminal';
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
       (GA_CFG.sacar?' de categoría C o mayor':'')+' ('+ej.map(esc).join(', ')+(ga.length>ej.length?'…':'')+
       '). Normalmente operan en hangares privados; confirma antes de contar con esa posición.';
  }
  if(fuera)h+=(ga.length?'<br>':'')+'<span>Se dejaron por fuera '+fuera+' de aviación general de categoría B (hangares privados).</span>';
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
  try{render();}catch(e){}
}
setTimeout(()=>{
  const c=$('gaSacar');if(!c)return;
  gaPintaAjuste();
  c.onchange=()=>{
    GA_CFG.sacar=c.checked;gaGuarda();gaRecalcula();
    toast(c.checked?'Aviación general: la de categoría B queda fuera; la de C o mayor se marca en rosado.':
                    'Aviación general incluida en todo, marcada en rosado.');
  };
},0);
/* minuto del día en Bogotá (UTC-5) para un instante en segundos */
function minBog(ts){return Math.floor((((ts-5*3600)%86400)+86400)%86400/60);}
