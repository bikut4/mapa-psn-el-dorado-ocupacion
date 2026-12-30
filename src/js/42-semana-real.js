/* ===================== v110: OPERACIÓN REAL HACIA ATRÁS (semana.json del robot) =====================
   El robot (tools/semana.py) deja en la rama envivo las llegadas y salidas reales de El Dorado
   (OpenSky, un día por consulta, hasta 60 días). Aquí se convierten en filas del periodo
   (A = llegada, D = salida, con el código del avión como matrícula para emparejarlas) y alimentan:
   - Ocupación → periodo (fuente «🛰 Operación real», PER.fuente='robot') y el análisis técnico;
   - Línea del tiempo → «📅 Semana» (los siete días reales) y «📈 Periodo»;
   - Operación en tiempo real → las horas sin foto se llenan con fotos estimadas (vuelos reales,
     PSN por los criterios de asignación, o la real si el robot vio dónde parqueó).
   Si el usuario no ha cargado datos propios, se usa sola (PER.auto) y la semana se va corriendo. */
var SEMR={j:null,ver:0,err:'',rot:null,C:null,filas:null,prom:null};
const SEMR_URL=VIVO_URL.replace(/envivo\.json$/,'semana.json');
const SEMR_CARGA=/^(LCO|LAE|ABX|UPS|FDX|DHL|DAE|GTI|CKS|AJT|KRE|CLX|BCS|TPA|MAA|CWC|SWN|GEC|BOX|LTG|CAO|QAC|ATN|KYE)/;
/* v113: semana traída de Flightradar24 con la clave del usuario (solo en este navegador, no viaja) */
const SEMR_FRK='psn_v113_semfr';
function semrFrLee(){try{return JSON.parse(localStorage.getItem(SEMR_FRK)||'null');}catch(e){return null;}}
const semrFrCfg=()=>{try{const c=JSON.parse(localStorage.getItem('psn_v105_fr24')||'null');return c&&c.token?c:null;}catch(e){return null;}};
/* junta el archivo del robot y lo traído de Flightradar24: por día manda el que tenga vuelos */
function semrJunta(rob,fr,ad){
  /* por día manda la primera fuente que tenga vuelos: Flightradar24, OpenSky (robot), adsb.lol */
  const dias={},usadas=new Set(),F=[[fr,'Flightradar24'],[rob,'OpenSky (robot)'],[ad,'adsb.lol']];
  for(const [src,nom] of F)if(src&&src.dias)for(const d in src.dias){if(dias[d])continue;const D=src.dias[d];
    if((D.ll||[]).length+(D.sa||[]).length){dias[d]=D;usadas.add(nom);}}
  if(!Object.keys(dias).length)return null;
  return{v:1,dias,fuente:[...usadas].join(' + ')};
}
function semrTrae(forzar){
  if(SEMR.prom&&!forzar)return SEMR.prom;
  /* primero el índice (pequeño): solo si el robot ya dejó semana.json se pide (sin error 404 antes) */
  const IDX=VIVO_URL.replace(/envivo\.json$/,'historia/indice.json');
  SEMR.prom=fetch(IDX+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():{}).catch(()=>({}))
    .then(ix=>{
      const pide=u=>fetch(u+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
      /* v116: semana2 = archivo histórico abierto de adsb.lol (sin cuenta) */
      return Promise.all([ix&&ix.semana?pide(SEMR_URL):null,ix&&ix.semana2&&ix.semana2.dias?pide(SEMR_URL.replace(/semana\.json$/,'semana_adsblol.json')):null,rdTrae(forzar)]);})
    .then(([rob,ad])=>{SEMR.ad=ad;
      SEMR.rob=rob;
      const f=rob&&(rob.fallas||[]).join(' ');
      SEMR.robErr=!rob?'el robot aún no ha dejado la operación de los últimos días':
        (!Object.keys(rob.dias||{}).length?(/403|401/.test(f||'')?'OpenSky no deja al robot traer vuelos pasados sin una cuenta (gratis) de OpenSky':'OpenSky no entregó vuelos pasados'+(f?' ('+f.slice(0,80)+')':'')):'');
      const j=semrJunta(rob,semrFrLee(),ad)||(cgUsa()?{v:1,dias:{},fuente:'tus archivos'}:null); /* v165: sin robot, bastan los archivos cargados */
      SEMR.j=j;SEMR.ver++;SEMR.rot=null;SEMR.filas=null;SEMR.err=j?'':SEMR.robErr;
      if(!j){SEMR.prom=null;return null;}
      return j;})
    .catch(e=>{SEMR.err=e.message;SEMR.prom=null;return null;});
  return SEMR.prom;
}
/* trae 7 días de llegadas y salidas de SKBO de Flightradar24 (flight-summary/light, un día por consulta; gasta créditos) */
async function semrTraeFr(dias){
  const c=semrFrCfg();if(!c)throw new Error('pon primero la clave de Flightradar24 en el menú inicial');
  dias=dias||7;
  const base=(c.base||'https://fr24api.flightradar24.com/api').replace(/\/+$/,'');
  const ep=x=>{if(!x)return null;const t=Date.parse(/Z|[+-]\d\d:?\d\d$/.test(x)?x:x+'Z');return isNaN(t)?null:Math.round(t/1000);};
  const iso=t=>new Date(t*1000).toISOString().slice(0,19);
  const hoy=perISO(Date.now()/1000),out={v:1,fuente:'Flightradar24',t:Math.round(Date.now()/1000),dias:{}},vistos=new Set();
  for(let k=dias;k>=0;k--){
    const d=perISO(perMedianoche(hoy)-k*86400+3600),a=perMedianoche(d),b=Math.min(a+86400,Math.floor(Date.now()/1000)-60);
    if(b<=a)continue;
    const u=base+'/flight-summary/light?'+new URLSearchParams({airports:'both:SKBO',flight_datetime_from:iso(a),flight_datetime_to:iso(b),limit:'20000'});
    const r=await fetch(u,{headers:{'Authorization':'Bearer '+c.token,'Accept':'application/json','Accept-Version':'v1'}});
    const t=await r.text();let j=null;try{j=JSON.parse(t);}catch(e){}
    if(!r.ok)throw new Error('Flightradar24 respondió '+r.status+((j&&(j.message||j.error))?': '+(j.message||j.error):'')+(r.status===402||r.status===429?' (sin créditos o demasiadas consultas)':''));
    for(const f of (j&&j.data)||[]){
      if(f.fr24_id&&vistos.has(f.fr24_id))continue;if(f.fr24_id)vistos.add(f.fr24_id);
      const hex=String(f.hex||'').toLowerCase()||('fr'+(f.reg||f.fr24_id||'')),cs=f.callsign||f.flight||'',ty=f.type||'',rg=f.reg||'';
      const dst=f.dest_icao_actual||f.dest_icao;
      const ld=ep(f.datetime_landed),tk=ep(f.datetime_takeoff);
      if(dst==='SKBO'&&ld){const dd=perISO(ld);(out.dias[dd]=out.dias[dd]||{ll:[],sa:[]}).ll.push([hex,cs,ld,f.orig_icao||'',ty,rg,null]);}
      if(f.orig_icao==='SKBO'&&tk){const dd=perISO(tk);(out.dias[dd]=out.dias[dd]||{ll:[],sa:[]}).sa.push([hex,cs,tk,dst||'',ty,rg,null]);}
    }
  }
  try{localStorage.setItem(SEMR_FRK,JSON.stringify(out));}catch(e){throw new Error('no cupo en la memoria del navegador');}
  await semrTrae(true);
  return semrDias().length;
}
async function semrBotonFr(){
  if(!semrFrCfg()){toast('Para traer la semana de Flightradar24 pon la clave en el menú inicial (🔑 Flightradar24).',true);return 0;}
  if(!confirm('¿Traer de Flightradar24 las llegadas y salidas de El Dorado de los últimos 7 días? Son 8 consultas y gastan créditos de tu cuenta.'))return 0;
  toast('Trayendo la semana de Flightradar24…');
  try{const n=await semrTraeFr(7);PER.fuente='robot';PER.auto=true;semrPeriodo();perGuarda();try{perSyncUI();}catch(e){}semrRefresca();
    try{window.TVT&&semrFotosVivo();}catch(e){}
    toast(`Listo: ${n} días de operación real de Flightradar24 (guardados solo en este navegador).`);return n;}
  catch(e){toast('No se pudo: '+e.message,true);return 0;}
}
/* días que trae el archivo (fecha de Bogotá), con cuántos vuelos */
/* v165: semrDias suma los días de los archivos cargados; semrDiasRob son solo los del robot */
function semrDias(){return cgDias(semrDiasRob());}
function semrDiasRob(){const J=SEMR.j;if(!J||!J.dias)return[];
  return Object.keys(J.dias).sort().map(d=>({d,n:((J.dias[d].ll||[]).length+(J.dias[d].sa||[]).length)})).filter(x=>x.n>0);}
/* v169: nacional o internacional. Más de la mitad de los movimientos llega sin aeropuerto (o con el mismo SKBO, que no dice nada):
   se mira qué ruta tuvo ese vuelo otros días y, si no se conoce, la aerolínea */
const semrAp=ap=>ap&&ap.length===4&&ap!=='SKBO'?ap:'';
let _semrZn={j:null,m:null};
function semrZonas(){
  if(_semrZn.j===SEMR.j&&_semrZn.m)return _semrZn.m;
  const m={},J=SEMR.j;
  if(J&&J.dias)for(const d in J.dias)for(const k of['ll','sa'])for(const r of J.dias[d][k]||[]){const a=semrAp(r[3]);if(a&&r[1])m[r[1]]=(m[r[1]]||0)+(/^SK/.test(a)?-1:1);}
  _semrZn={j:J,m};return m;
}
/* solo por el indicativo: Avianca numera lo internacional con tres cifras; JetSMART va a Santiago con el 5870 y el 5871 */
function zonaVuelo(cs){
  cs=String(cs||'').toUpperCase();
  if(/^AVA0?\d{1,3}[A-Z]?$/.test(cs)||/^JEC587/.test(cs))return'int';
  if(/^(AVA|ARE|AVR|NSE|EFY|JEC|RPB|SRC|ARP|ADA|SAR|HK|FAC|PNC|EJC|ARC|HEL)/.test(cs))return'nal';
  return/^(CMP|GLG|TAI|DWI|VOI|AMX|VIV|LAN|LPE|GLO|TAM|ARG|AAL|DAL|UAL|JBU|NKS|ACA|TSC|WJA|IBE|AEA|PUE|AFR|KLM|DLH|THY|BAW|QTR|UAE|LRC|WWP|RUC|LAV|VTU|JAT|SKU|JES|BOV|TPU|EDW|ITY)\d/.test(cs)?'int':'nal';
}
const semrZona=(cs,ap)=>{if(SEMR_CARGA.test(cs))return'carga';ap=semrAp(ap);if(ap)return/^SK/.test(ap)?'nal':'int';
  const z=semrZonas()[cs];if(z)return z>0?'int':'nal';
  const v=typeof FUE!=='undefined'&&FUE&&FUE.ruta(cs);if(v)return/^SK/.test(v)?'nal':'int'; /* v172: tabla abierta de rutas (42g) */
  return zonaVuelo(cs);};
function semrFilas(){
  if(SEMR.filas)return SEMR.filas;
  const J=SEMR.j;if(!J||!J.dias)return[];
  const zona=semrZona,rin=MEDIDO.in()*60,rout=(MEDIDO.de('out')||12)*60;
  const psnDe=(q,cs,m)=>{if(!q)return'';try{const u=vivoPsn(q[0],q[1],cs,m);return u.dist<=VIVO_CERCA?u.psn:'';}catch(e){return'';}};
  const F=[];let nSala=0,nSal=0;
  for(const d in J.dias){const D=J.dias[d];
    for(const [ic,cs,t,ap,tipo,reg,q] of D.ll||[]){if(!cs||!t)continue;
      const o={k:'A',f:perISO(t),z:zona(cs,ap),vin:cs,mat:String(ic).toUpperCase(),ld:t,ti:t+rin};
      const m=perModelo(tipo);if(m)o.m=m;const p=psnDe(q,cs,m);if(p)o.psn=p;F.push(o);}
    for(const [ic,cs,t,ap,tipo,reg,q] of D.sa||[]){if(!cs||!t)continue;
      const o={k:'D',f:perISO(t),z:zona(cs,ap),v:cs,mat:String(ic).toUpperCase(),tk:t,to:t-rout};
      const m=perModelo(tipo);if(m)o.m=m;const p=psnDe(q,cs,m);if(p)o.psn=p;
      /* v119: la sala que tuvo esa salida (tablero pegado, archivo de salas o muestra) */
      let sl=null;try{sl=salhSala(cs,t);}catch(e){}
      if(sl){o.p=sl.s;nSala++;if(o.z==='nal'&&/^B/.test(sl.s))o.z='int';}
      nSal++;F.push(o);}
  }
  SEMR.nSala=nSala;SEMR.nSal=nSal;
  /* v153: lo medido por el robot y lo que se espera de ahora en adelante */
  SEMR.filas=cgMezcla(rdCompleta(F));return SEMR.filas; /* v165: y lo que cargó el usuario, que manda */
}
function semrRot(){if(!SEMR.j)return null;if(!SEMR.rot){const r=perCruza(semrFilas());SEMR.rot=r.rot;SEMR.C=r.C;}return SEMR.rot;}

/* el periodo y el análisis técnico: con la fuente «robot», las rotaciones son las del robot */
const _semrPerRot=perRotaciones;
perRotaciones=function(){if(PER.fuente==='robot')return semrRot();return _semrPerRot();};
/* la semana de la Línea del tiempo: los siete días reales cuando el robot los tiene */
const _semrSemD=semanaDatos;
semanaDatos=function(){
  if(SEMANA)return SEMANA;
  const rot=semrRot();
  if(rot&&rot.length){SEMANA=periodoDatos(semanaInicio(),7,{vuelos:rot});if(SEMANA){SEMANA.real=true;return SEMANA;}}
  return _semrSemD();
};
/* pone el periodo en los últimos 7 días que tenga el robot y lo usa */
function semrPeriodo(){
  const D=semrDiasRob();if(!D.length)return false;
  const fin=D[D.length-1].d,ini=perISO(perMedianoche(fin)-6*86400+3600);
  PER.ini=ini<D[0].d?D[0].d:ini;PER.fin=fin;return true;
}
async function semrUsa(auto){
  const j=await semrTrae();
  if(!j||!semrDiasRob().length){if(!auto)toast('No se pudo traer la operación real: '+(SEMR.err||'el archivo del robot está vacío')+'.',true);return false;}
  PER.fuente='robot';PER.auto=!!auto;semrPeriodo();perGuarda();
  try{perSyncUI();}catch(e){}
  semrRefresca();
  if(!auto){const r=semrRot()||[],D=semrDiasRob();toast(`Operación real: ${D.length} días (${D[0].d} a ${D[D.length-1].d}), ${r.length} rotaciones de OpenSky.`);}
  return true;
}
/* rehace lo que esté abierto con los datos nuevos */
function semrRefresca(){
  try{SEMANA=null;}catch(e){}
  try{if(PERD||($('perBox')&&!$('perBox').hidden))perActualiza(true);}catch(e){}
  try{if(typeof LIN!=='undefined'&&LIN.on&&['semana','rango','hoy'].includes(LIN.src))linFuente(LIN.src,true);}catch(e){}
  /* si la lista de la semana no se está viendo, se rehace aparte para no alargar la pausa */
  const sem=()=>{try{if(typeof renderSemana==='function'&&$('semList'))renderSemana();}catch(e){}};if($('semList')&&!$('semList').offsetParent)setTimeout(sem,60);else sem();
  try{const a=$('anlPanel');if(a&&a.classList.contains('open')){anlSync();anlCorre();}else anlMarcaViejo();}catch(e){}
  try{semrEstado();}catch(e){}
}
/* texto de estado bajo las fuentes del periodo */
function semrEstado(){
  const el=$('perRobot');if(!el)return;
  const D=semrDiasRob();
  el.innerHTML=SEMR.j&&D.length?`🛰 Operación real del robot: <b>${D.length}</b> días, del ${D[0].d} al ${D[D.length-1].d}${SEMR.C?` · ${SEMR.rot.length} rotaciones (${SEMR.C.mat} llegada+salida del mismo avión)`:''}. Fuente: OpenSky; la hora de llegada es la última señal en el aire y la de salida la primera, así que la PSN se estima con los criterios de asignación (o la real, si el robot vio dónde parqueó).`
    :SEMR.err?`🛰 Operación real: ${esc(SEMR.err)}.`:'🛰 Buscando la operación real del robot…';
  if(SEMR.j&&D.length)el.innerHTML=el.innerHTML.replace('Operación real del robot','Operación real ('+esc(SEMR.j.fuente||'robot')+')').replace('Fuente: OpenSky; la hora','La hora');
  try{if(SEMR.j&&D.length){if(!SEMR.filas)semrFilas();const C=salhCuenta();
    el.innerHTML+=`<br>🚪 Salas: <b>${SEMR.nSala||0}</b> de ${SEMR.nSal||0} salidas tienen la sala que tuvieron asignada (tablero pegado, archivo o muestra); esas van a la PSN de su sala, el resto se estima con los criterios. Salas guardadas: ${C.n}${C.dias.length?' ('+C.dias[0]+(C.dias.length>1?' a '+C.dias[C.dias.length-1]:'')+')':''}. <button class="tv-ref" id="semrSalas" type="button">📥 Cargar salas</button><input type="file" id="semrSalasF" accept=".csv,.txt,.json,text/csv,application/json" hidden>`;}}catch(e){}
  if(SEMR.j&&D.length&&RDAT.it)el.innerHTML+=`<br>🤖 De ahora en adelante, hasta mañana, van los vuelos esperados: los que vienen en el aire y los que se repiten en los días guardados. No es el itinerario oficial.${RDAT.nMed?` <b>${RDAT.nMed}</b> llegadas y salidas tienen la hora medida en su PSN.`:''}`;
  if(semrFrCfg())el.innerHTML+=` <button class="tv-ref" id="semrFr" type="button">✈ Traer 7 días de Flightradar24</button>`;
  const bf=$('semrFr');if(bf)bf.onclick=()=>semrBotonFr();
  const bs=$('semrSalas'),fs=$('semrSalasF');
  if(bs&&fs){bs.onclick=()=>{toast('Archivo de salas: una fila por salida con fecha, hora, vuelo y sala (por ejemplo 2026-12-18; 14:35; AV 4847; D12). CSV o JSON.');fs.click();};
    fs.onchange=async()=>{const f=fs.files&&fs.files[0];if(!f)return;const n=salhArchivo(await f.text());fs.value='';
      if(!n){toast('No encontré salidas con fecha, hora, vuelo y sala en ese archivo.',true);return;}
      SEMR.rot=null;SEMR.filas=null;toast(`Listo: ${n} salas nuevas guardadas. Se vuelve a armar el periodo.`);semrRefresca();};}
}

/* botones «🛰 Operación real» del periodo y del análisis técnico (en captura: el manejador viejo no se entera) */
for(const id of ['perFuente','anlFuente'])try{const box=$(id);if(box)box.addEventListener('click',e=>{
  const b=e.target.closest('[data-f="robot"]');if(!b)return;e.stopPropagation();
  b.disabled=true;semrUsa(false).finally(()=>{b.disabled=false;try{anlSync();anlCorre(true);}catch(x){}marcaBotones();});},true);}catch(e){}
function marcaBotones(){document.querySelectorAll('[data-f="robot"]').forEach(b=>b.classList.toggle('on',PER.fuente==='robot'));
  if(PER.fuente==='robot')document.querySelectorAll('#perFuente button:not([data-f="robot"]),#anlFuente button:not([data-f="robot"])').forEach(b=>b.classList.remove('on'));}
try{const _ps=perSyncUI;perSyncUI=function(){const r=_ps.apply(this,arguments);try{marcaBotones();semrEstado();}catch(e){}return r;};}catch(e){}
try{const _as=anlSync;anlSync=function(){const r=_as.apply(this,arguments);try{marcaBotones();}catch(e){}return r;};}catch(e){}
/* si el usuario elige otra fuente, deja de correrse sola */
document.addEventListener('click',e=>{const b=e.target.closest('#perFuente [data-f],#anlFuente [data-f]');if(b&&b.dataset.f!=='robot'){PER.auto=false;perGuarda();}},true);

/* ---------- Operación en tiempo real: fotos estimadas donde no hay foto del robot ---------- */
function semrFotosVivo(){
  const T=window.TVT,rot=semrRot();if(!T||!rot||!rot.length)return 0;
  const D=semrDias();if(!D.length)return 0;
  const hoy=perISO(Date.now()/1000),t0=perMedianoche(perISO(perMedianoche(hoy)-6*86400+3600)),dias=7;
  const P2=periodoDatos(t0,dias,{vuelos:rot});if(!P2)return 0;
  const reales=T.fotos.filter(f=>!f.est).map(f=>f.e),ahora=Date.now()/1000;
  const cerca=t=>{let lo=0,hi=reales.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(Math.abs(reales[m]-t)<=20*60)return true;if(reales[m]<t)lo=m+1;else hi=m-1;}return false;};
  const por=Array.from({length:P2.n},()=>[]);
  for(const s of P2.stays){if(!GEO.pos[s.psn])continue;const q=GEO.pos[s.psn],ll=w2ll(q.x,q.y);
    const fila=['est'+s.psn+'_'+s.i0,s.cs||s.vin||'',+ll.lat.toFixed(5),+ll.lon.toFixed(5),0,s.modelo||'',0,0,null];
    for(let i=Math.max(0,s.i0);i<Math.min(P2.n,s.i1);i++)por[i].push(fila);}
  const est=[];
  for(let i=0;i<P2.n;i++){const t=P2.t0+i*P2.paso;if(t>ahora-15*60)break;if(cerca(t))continue;
    est.push({e:t,h:'',est:1,a:por[i]});}
  T.fotos=T.fotos.filter(f=>!f.est).concat(est).sort((a,b)=>a.e-b.e);
  T.ocu.clear();
  try{window.__tvLin&&__tvLin.pinta();}catch(e){}
  return est.length;
}

/* ---------- arranque ---------- */
setTimeout(()=>{
  if(!['ocu','linea','vivo'].includes(PAGINA))return;
  semrTrae().then(j=>{
    if(!j){try{semrEstado();}catch(e){}return;}
    /* sin datos propios (o si ya venía corriéndose sola), la operación real reemplaza al banco de pruebas */
    const sinPropios=!(PERVUE&&PERVUE.length);
    if(PAGINA!=='vivo'&&((PER.fuente==='banco'&&sinPropios)||(PER.fuente==='robot'&&PER.auto))){semrUsa(true);return;}
    if(PER.fuente==='robot'||true)semrRefresca();
    if(PAGINA==='vivo'){const go=()=>{const n=semrFotosVivo();if(n)window.__semrEst=n;};
      /* espera a que lleguen las fotos reales para no tapar ninguna */
      setTimeout(go,4000);setInterval(()=>{if(!document.hidden)go();},30*60000);}
  });
},1200);
window.__semr={trae:semrTrae,usa:semrUsa,rot:semrRot,dias:semrDias,fotosVivo:semrFotosVivo,traeFr:semrTraeFr,botonFr:semrBotonFr,frCfg:semrFrCfg};
