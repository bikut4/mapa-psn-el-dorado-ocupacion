/* ===================== v83: OCUPACIÓN EN VIVO (OpenSky + ADS-B de OPAIN) =====================
   OpenSky: el robot de GitHub deja cada 5 min envivo.json en la rama `envivo`.
   OPAIN: archivo (CSV/JSON) o enlace que entregue OPAIN, con PSN o con coordenadas.
   Cada avión se ubica en la PSN más cercana con las posiciones del usuario y se cruzan
   las dos fuentes por PSN: coinciden, solo OpenSky, solo OPAIN o avión distinto. */
const VIVO_URL='https://raw.githubusercontent.com/bikut4/mapa-psn-el-dorado-ocupacion/envivo/envivo.json';
const VIVOK='psn_v83_vivo';
const VIVO={on:false,os:null,op:null,opNom:'',opUrl:'',t:null,base:null,cruce:null,err:''};
/* v169: Ocupación arranca en vivo mientras el usuario no lo apague */
try{VIVO.on=PAGINA==='ocu';Object.assign(VIVO,JSON.parse(localStorage.getItem(VIVOK)||'{}'),{t:null,base:null,cruce:null,err:''});}catch(e){}
const vivoGuarda=()=>{try{localStorage.setItem(VIVOK,JSON.stringify({on:VIVO.on,op:VIVO.op,opNom:VIVO.opNom,opUrl:VIVO.opUrl}));}catch(e){}};
const VIVO_QUIETO=3,VIVO_EN=45,VIVO_CERCA=90;   /* nudos; metros al centro de la PSN */

/* v114: si el avión queda entre varias PSN (a menos de VIVO_ENTRE m de la más cercana), se elige
   primero la F para JA/VE/9R, luego la de contacto y luego la más cercana */
const VIVO_ENTRE=20;
/* v159: qué PSN admiten ese avión (un ATR no está en un puente, la carga está en las E); null = no se sabe */
function vivoCod(cs){try{return cs?codeOf({cs:String(cs).trim().toUpperCase()}):null;}catch(e){return null;}}
function vivoVa(cs,mod){const c=vivoCod(cs),cg=!!(c&&AL[c]&&AL[c].type==='cargo'),m=mod&&modelGroups[mod]?mod:null;
  return m?id=>psnVa(id,catOf(m),m,cg):cg?id=>/^E/.test(id):null;}
/* v169: PSN que midió el robot (la más cercana, sin mirar el avión) -> la que de verdad admite ese avión.
   Con la coordenada donde paró se busca otra vez; sin ella, la vecina más cercana que lo admita, a 60 m o menos. */
function psnMed(id,pos,cs,mod){
  if(!P[id])return'';
  if(Array.isArray(pos)&&pos[0]!=null){const u=vivoPsn(pos[0],pos[1],cs,mod);if(u.psn&&u.dist<=VIVO_CERCA)return u.psn;}
  const va=vivoVa(cs,mod),o=GEO.pos[id];if(!va||va(id)||!o)return id;
  let b=id,d=60*SC;for(const k in GEO.pos){const p=GEO.pos[k];if(!p||!P[k]||k===id)continue;const x=Math.hypot(p.x-o.x,p.y-o.y);if(x<=d&&va(k)){d=x;b=k;}}
  return b;}
function vivoPsn(lat,lon,cs,mod){
  const w=ll2w(lat,lon),L=[];let m0=null;
  for(const id in GEO.pos){const p=GEO.pos[id];if(!p||!P[id])continue;
    const d=Math.hypot(p.x-w.x,p.y-w.y)/SC;if(!m0||d<m0[1])m0=[id,d];if(d<=VIVO_CERCA)L.push([id,d]);}
  if(!m0)return{psn:null,dist:1e9};
  if(!L.length)L.push(m0);else if(L.length>1)L.sort((a,b)=>a[1]-b[1]);
  const d0=L[0][1];
  const cod=vivoCod(cs);
  let cerca=L.filter(x=>x[1]<=d0+VIVO_ENTRE&&x[1]<=VIVO_CERCA);
  const va=vivoVa(cs,mod);
  if(cerca.length&&va){const b=cerca.filter(x=>va(x[0]));cerca=b.length?b:L.filter(x=>x[1]<=VIVO_CERCA&&va(x[0])).slice(0,1).concat(cerca).slice(0,1);}
  if(cerca.length>1)cerca.sort((a,b)=>prefF(cod,a[0])-prefF(cod,b[0])||(isContactPos(a[0])?0:1)-(isContactPos(b[0])?0:1)||a[1]-b[1]);
  const b=cerca.length?cerca[0]:L[0];
  return {psn:b[0],dist:Math.round(b[1])};
}
const vivoMat=s=>(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
function vivoTipo(a){
  const m=perModelo(a.tipo||a.modelo);
  if(m){a.modelo=m;a.cat=catOf(m)||a.cat||null;}
  return a;
}
/* Un avión de cualquier fuente -> registro de ocupación (mismo formato que OCU.aeronaves) */
/* v102: IP… es el inspector de plataforma (vehículo de OPAIN), no un avión: no ocupa PSN */
function vivoNoAvion(a){return /^IP/i.test(String(a&&a.cs||'').trim());}
function vivoUbica(a,fuente){
  if(vivoNoAvion(a))return null;
  const r=vivoTipo(Object.assign({},a,{fuente}));
  if(r.psn&&P[r.psn]){r.estado='en_psn';r.dist=r.dist||0;return r;}
  if(r.lat==null||r.lon==null||isNaN(r.lat)||isNaN(r.lon))return null;
  if(r.suelo===false)return null;                           /* en el aire */
  const u=vivoPsn(r.lat,r.lon,r.cs,r.modelo);r.dist=u.dist;
  r.estado=(r.vel||0)>=VIVO_QUIETO?'rodando':u.dist<=VIVO_EN?'en_psn':u.dist<=VIVO_CERCA?'cerca':'fuera';
  r.psn=r.estado==='en_psn'||r.estado==='cerca'?u.psn:null;
  if(fuente==='os')r.vel=(r.vel||0)/1.943844;   /* el resto de la app cuenta en m/s */
  return r;
}
const vivoMismo=(a,b)=>(a.icao&&b.icao&&a.icao.toLowerCase()===b.icao.toLowerCase())||
  (a.matricula&&b.matricula&&vivoMat(a.matricula)===vivoMat(b.matricula))||
  (a.cs&&b.cs&&vivoMat(a.cs)===vivoMat(b.cs));

/* ---- Lectura del archivo de OPAIN: columnas por nombre, sin importar mayúsculas ni tildes ---- */
const VIVO_COLS={psn:['psn','posicion','stand','parking','puesto','pos'],lat:['lat','latitud','latitude'],
  lon:['lon','lng','long','longitud','longitude'],matricula:['matricula','registro','reg','registration','tail'],
  icao:['icao','hex','icao24','modos','mode_s','direccion'],cs:['vuelo','callsign','indicativo','flight','cs','ident'],
  tipo:['tipo','modelo','aeronave','type','actype','equipo'],vel:['vel','velocidad','speed','gs','gspeed'],
  hora:['hora','fecha','time','timestamp','visto','ultima']};
function vivoFila(o){
  const k={};for(const c in o)k[perColKey(c)]=o[c];
  const v=n=>{for(const c of VIVO_COLS[n]){const x=k[perColKey(c)];if(x!=null&&x!=='')return x;}return null;};
  const num=x=>x==null?null:parseFloat((''+x).replace(',','.'));
  const r={psn:perPsnStd(v('psn')),lat:num(v('lat')),lon:num(v('lon')),matricula:v('matricula'),
    icao:v('icao'),cs:(v('cs')||'').toString().trim(),tipo:v('tipo'),vel:num(v('vel'))||0,hora:v('hora')};
  return (r.psn||(r.lat!=null&&r.lon!=null))?r:null;
}
function vivoLeeOpain(txt){
  txt=(txt||'').replace(/^\uFEFF/,'').trim();
  let filas=[];
  if(/^[\[{]/.test(txt)){
    const j=JSON.parse(txt);
    filas=Array.isArray(j)?j:(j.aeronaves||j.aircraft||j.ac||j.data||j.filas||[]);
  }else{
    const l0=txt.split('\n')[0],c=s=>l0.split(s).length-1;
    const sep=c('\t')>c(';')&&c('\t')>c(',')?'\t':c(';')>c(',')?';':',';
    const rows=txt.split(/\r?\n/).filter(x=>x.trim()).map(l=>l.split(sep).map(s=>s.replace(/^"|"$/g,'').trim()));
    const cab=rows.shift()||[];
    filas=rows.map(f=>{const o={};cab.forEach((h,i)=>o[h]=f[i]);return o;});
  }
  return filas.map(vivoFila).filter(Boolean);
}

/* ---- Cruce por PSN ---- */
function vivoCruza(){
  const os=((VIVO.os&&VIVO.os.aeronaves)||[]).map(a=>vivoUbica(a,'os')).filter(Boolean)
    .concat(((VIVO.os&&VIVO.os.memoria)||[]).map(a=>{const r=vivoUbica(Object.assign({},a,{vel:0}),'os');if(r)r.memoria=true;return r;}).filter(Boolean));
  /* v97: la segunda fuente es el archivo de OPAIN si está cargado; si no, la red airplanes.live */
  const r2=VIVO.os&&VIVO.os.red2;
  /* v105: después de OPAIN, Flightradar24 (API oficial con la clave del usuario, 41-fr24.js) */
  const op=VIVO.op?VIVO.op.map(a=>vivoUbica(a,'op')).filter(Boolean):
    VIVO.fr&&VIVO.fr.aeronaves?VIVO.fr.aeronaves.map(a=>vivoUbica(a,'os')).filter(Boolean):
    r2?((r2.aeronaves||[]).map(a=>vivoUbica(a,'os')).concat((r2.memoria||[]).map(a=>{const r=vivoUbica(Object.assign({},a,{vel:0}),'os');if(r)r.memoria=true;return r;}))).filter(Boolean):[];
  const porPsn=(L,f)=>{const m=new Map();for(const a of L)if(a.psn&&a.estado!=='rodando'){const o=m.get(a.psn);if(!o||(o.memoria&&!a.memoria)||a.dist<o.dist)m.set(a.psn,a);}return m;};
  const mOs=porPsn(os),mOp=porPsn(op),ids=new Set([...mOs.keys(),...mOp.keys()]);
  const res=[],cnt={ambas:0,distinto:0,solo_os:0,solo_op:0};
  for(const id of ids){
    const a=mOs.get(id),b=mOp.get(id);
    const c=a&&b?(vivoMismo(a,b)?'ambas':'distinto'):a?'solo_os':'solo_op';
    cnt[c]++;
    const r=Object.assign({},a||{},b||{},{psn:id,estado:'en_psn',cruce:c,os:a||null,op:b||null});
    if(a&&b){r.cs=b.cs||a.cs;r.tipo=b.tipo||a.tipo;r.modelo=b.modelo||a.modelo;r.cat=b.cat||a.cat;r.matricula=b.matricula||a.matricula;r.memoria=false;}
    if(r.dist==null)r.dist=0;
    res.push(r);
  }
  const mov=os.filter(a=>a.estado==='rodando'||a.estado==='fuera').concat(op.filter(a=>a.estado==='rodando'));
  return {aeronaves:res.concat(mov),cnt,nOs:os.length,nOp:op.length};
}
function vivoAplica(){
  /* v169: sin internet en Ocupación se queda la foto incluida, en vez de un mapa vacío */
  if(PAGINA==='ocu'&&!VIVO.os&&!VIVO.op&&!(VIVO.fr&&VIVO.fr.aeronaves)){vivoPinta();return;}
  if(!VIVO.base)VIVO.base=OCU;
  const c=vivoCruza();VIVO.cruce=c;
  const e=VIVO.os&&VIVO.os.epoch;
  OCU=Object.assign({},VIVO.base,{
    aeronaves:c.aeronaves,
    adsb_epoch:e||VIVO.base.adsb_epoch,
    adsb_hora_local:(VIVO.os&&VIVO.os.hora_local)||(VIVO.op?'archivo de OPAIN':VIVO.base.adsb_hora_local),
    fuentes:[{nombre:(VIVO.os&&VIVO.os.fuente)||'OpenSky Network (ADS-B)'}].concat(VIVO.op?[{nombre:'ADS-B de OPAIN'+(VIVO.opNom?' ('+VIVO.opNom+')':'')}]:VIVO.os&&VIVO.os.red2?[{nombre:VIVO.os.red2.fuente}]:[]).concat((VIVO.base.fuentes||[]).slice(1)),
    vivo:true},ocuAlDia());
  renderOcu();render();vivoPinta();
}
function vivoApaga(){
  clearInterval(VIVO.t);VIVO.t=null;VIVO.on=false;vivoGuarda();
  if(VIVO.base){OCU=VIVO.base;VIVO.base=null;}
  VIVO.cruce=null;renderOcu();render();vivoPinta();
}
async function vivoTrae(aviso){
  const pide=async u=>{const r=await fetch(u+(u.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.text();};
  VIVO.err='';
  try{const j=JSON.parse(await pide(VIVO_URL));if(j&&Array.isArray(j.aeronaves))VIVO.os=j;else throw new Error('archivo inesperado');}
  catch(e){VIVO.err='OpenSky: '+(e.message==='HTTP 404'?'el robot todavía no ha dejado la primera foto':e.message);}
  if(VIVO.opUrl){try{VIVO.op=vivoLeeOpain(await pide(VIVO.opUrl));VIVO.opNom='enlace';}catch(e){VIVO.err+=(VIVO.err?' · ':'')+'OPAIN: '+e.message+' (el enlace debe permitir la lectura desde el navegador)';}}
  vivoAplica();
  if(aviso)toast(VIVO.err?'No se pudo traer todo: '+VIVO.err:'En vivo: '+(OCU.adsb_hora_local||''),!!VIVO.err);
}
function vivoEnciende(callado){
  VIVO.on=true;vivoGuarda();vivoTrae(callado!==true);
  clearInterval(VIVO.t);VIVO.t=setInterval(()=>{if(!document.hidden)vivoTrae(false);},60000);
}
const VIVO_TXT={ambas:'Coinciden',distinto:'Avión distinto',solo_os:'Solo OpenSky',solo_op:'Solo OPAIN'};
const vivoN2=()=>VIVO.op?'OPAIN':VIVO.fr&&VIVO.fr.aeronaves?'Flightradar24':((VIVO.os&&VIVO.os.red2&&VIVO.os.red2.fuente)||'segunda red').replace(/ \(ADS-B\)$/,'');   /* v97: nombre de la segunda fuente */
const vivoTxt=k=>k==='solo_op'?'Solo '+vivoN2():VIVO_TXT[k];
function vivoPinta(){
  const B=$('vivoBox');if(!B)return;
  $('vivoOn').textContent=VIVO.on?'⏸ Apagar en vivo':'🔴 Activar en vivo';
  $('vivoOn').classList.toggle('off',VIVO.on);
  $('vivoOpQuita').hidden=!VIVO.op;
  $('vivoUrl').value=VIVO.opUrl||'';
  const c=VIVO.cruce,S=$('vivoSum'),Lst=$('vivoList');
  const edad=VIVO.os&&VIVO.os.epoch?Math.round((Date.now()/1000-VIVO.os.epoch)/60):null;
  $('vivoStamp').innerHTML=!VIVO.on?'Apagado. Se muestra la última foto guardada.':
    'OpenSky: '+(VIVO.os?esc(VIVO.os.hora_local)+(edad!=null?' (hace '+edad+' min)':''):'sin datos')+
    ' · '+(VIVO.op?'OPAIN: '+VIVO.op.length+' aviones'+(VIVO.opNom?' ('+esc(VIVO.opNom)+')':''):VIVO.os&&VIVO.os.red2?esc(vivoN2())+': '+esc(VIVO.os.red2.hora_local)+', '+(VIVO.os.red2.aeronaves||[]).length+' aviones':'segunda red: sin datos')+
    (VIVO.err?'<br><span class="vivo-err">'+esc(VIVO.err)+'</span>':'')+
    (edad!=null&&edad>20?'<br><span class="vivo-err">La foto de OpenSky tiene más de 20 min: el robot está entre una tanda y otra.</span>':'');
  $('vivoLeg2').textContent='solo '+vivoN2();
  if(!c||!VIVO.on){S.innerHTML='';Lst.replaceChildren();return;}
  S.innerHTML=Object.keys(VIVO_TXT).map(k=>`<i class="vc-${k}"><b>${c.cnt[k]}</b>${vivoTxt(k)}</i>`).join('');
  Lst.replaceChildren();
  const filas=c.aeronaves.filter(a=>a.cruce&&a.cruce!=='ambas').sort((x,y)=>x.psn.localeCompare(y.psn,undefined,{numeric:true}));
  if(!filas.length){Lst.innerHTML='<small class="lp-note">'+(VIVO.op||(VIVO.os&&VIVO.os.red2)?'Las dos fuentes coinciden en todas las posiciones.':'Todavía no hay segunda fuente para cruzar.')+'</small>';}
  for(const a of filas.slice(0,80)){
    const r=document.createElement('button');r.className='ocu-row';
    const d=x=>x?esc(x.cs||x.matricula||x.icao||'sin id')+(x.memoria?' (sin señal, último visto)':''):'—';
    r.innerHTML=`<span class="oc-p vc-${a.cruce}">${esc(a.psn)}</span><span class="oc-t"><b>${vivoTxt(a.cruce)}</b><small>OpenSky: ${d(a.os)} · ${vivoN2()}: ${d(a.op)}</small></span>`;
    r.onclick=()=>{openOcuPanel(false);if(typeof focusPsn==='function')focusPsn(a.psn);};
    Lst.append(r);
  }
}
$('vivoOn').onclick=()=>VIVO.on?vivoApaga():vivoEnciende();
$('vivoOpBtn').onclick=()=>$('vivoOpFile').click();
$('vivoOpFile').onchange=async ev=>{
  const f=ev.target.files[0];ev.target.value='';if(!f)return;
  try{const L=vivoLeeOpain(await f.text());
    if(!L.length)return toast('No encontré aviones en el archivo. Necesita una columna de PSN o de latitud y longitud.',true);
    VIVO.op=L;VIVO.opNom=f.name;vivoGuarda();
    if(!VIVO.on)vivoEnciende();else vivoAplica();
    toast(L.length+' aviones leídos del archivo de OPAIN.');
  }catch(e){toast('No se pudo leer el archivo ('+e.message+').',true);}
};
$('vivoOpQuita').onclick=()=>{VIVO.op=null;VIVO.opNom='';vivoGuarda();VIVO.on?vivoAplica():vivoPinta();};
$('vivoUrl').onchange=()=>{VIVO.opUrl=$('vivoUrl').value.trim();vivoGuarda();if(VIVO.on)vivoTrae(true);};
vivoPinta();
if(VIVO.on)setTimeout(()=>vivoEnciende(PAGINA==='ocu'),PAGINA==='ocu'?600:1500);
