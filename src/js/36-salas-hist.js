/* ===================== v119: SALAS DE LOS DÍAS PASADOS =====================
   Guarda la sala de cada salida para cruzarla después con los vuelos reales del robot
   (42-semana-real.js) y asignar la PSN de esa sala en lugar de estimarla por criterios.
   Fuentes, de más a menos confiable:
   - Archivo de salas que carga el usuario (fecha, hora, vuelo, sala), botón «📥 Cargar salas».
   - Cada tablero de salidas que se pega en Operación en tiempo real (pestaña 🛫 Salidas).
   - La muestra incrustada del tablero público (SAL_EMB, 18-salidas.js).
   Todo queda en este navegador (clave psn_v119_salas, 60 días). */
const SALH_K='psn_v119_salas',SALH_DIAS=60;
var SALH={idx:null};
function salhLee(){try{const j=JSON.parse(localStorage.getItem(SALH_K)||'null');return j&&Array.isArray(j.f)?j:{v:1,f:[]};}catch(e){return{v:1,f:[]};}}
/* «AV 4847», «AVA4847», «av04847» -> «AV4847» */
function salhVuelo(v){
  let s=String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  let m=s.match(/^([A-Z]{3})(\d{1,5}[A-Z]?)$/);
  if(m&&typeof ICAO2IATA!=='undefined'&&ICAO2IATA[m[1]])return ICAO2IATA[m[1]]+m[2].replace(/^0+(?=\d)/,'');
  m=s.match(/^([A-Z0-9]{2})(\d{1,5}[A-Z]?)$/);
  if(m)return m[1]+m[2].replace(/^0+(?=\d)/,'');
  return s;
}
/* guarda filas {t (epoch de la salida), v: [códigos], s: sala, d: destino, o: origen del dato} */
function salhGuarda(filas,origen){
  const J=salhLee(),k=new Set(J.f.map(x=>x.t+'|'+x.v+'|'+x.s));let n=0;
  const lim=Date.now()/1000-SALH_DIAS*86400;
  for(const f of filas){if(!f||!f.t||!f.s)continue;
    for(const v of [].concat(f.v||[])){const vv=salhVuelo(v);if(!vv)continue;const kk=Math.round(f.t)+'|'+vv+'|'+f.s;if(k.has(kk))continue;
      k.add(kk);J.f.push({t:Math.round(f.t),v:vv,s:String(f.s).toUpperCase(),d:f.d||'',o:origen||'tablero'});n++;}}
  J.f=J.f.filter(x=>x.t>lim);
  try{localStorage.setItem(SALH_K,JSON.stringify(J));}catch(e){}
  SALH.idx=null;
  return n;
}
/* índice por vuelo, con la muestra incrustada del tablero público */
function salhIndice(){
  if(SALH.idx)return SALH.idx;
  const I=new Map(),pon=x=>{const L=I.get(x.v)||[];L.push(x);I.set(x.v,L);};
  for(const x of salhLee().f)pon(x);
  try{const E=SAL_EMB,b=perMedianoche(E.dia);
    for(const s of E.salidas||[]){const m=operMin(s.h);if(m==null||!s.p)continue;pon({t:b+m*60,v:salhVuelo(s.v),s:String(s.p).toUpperCase(),d:s.d||'',o:'muestra'});}}catch(e){}
  SALH.idx=I;return I;
}
/* la sala de una salida (vuelo + hora del despegue), si se conoce: la más cercana dentro de 2 h */
function salhSala(v,t){
  const L=salhIndice().get(salhVuelo(v));if(!L)return null;
  let best=null,d=7200;
  for(const x of L){const dd=Math.abs(x.t-t);if(dd<d){d=dd;best=x;}}
  return best;
}
function salhCuenta(){const I=salhIndice();let n=0;const dias=new Set();for(const L of I.values())for(const x of L){n++;dias.add(perISO(x.t));}return{n,dias:[...dias].sort()};}
/* archivo de salas: CSV (coma, punto y coma o tabulador) o JSON con fecha, hora, vuelo y sala */
function salhArchivo(txt){
  const nk=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const COL={fecha:['fecha','dia','date','fechasalida','std','fechahora'],hora:['hora','horasalida','std','etd','salida','time','horaprogramada','programada'],
    vuelo:['vuelo','flight','numerovuelo','nvuelo','callsign','indicativo','vuelosalida'],sala:['sala','puerta','gate','salaembarque','puertaembarque'],destino:['destino','dest','to','ciudad']};
  let filas=[];
  try{const j=JSON.parse(txt);filas=Array.isArray(j)?j:(j.salidas||j.filas||[]);}catch(e){
    const L=String(txt).split(/\r?\n/).filter(x=>x.trim());if(L.length<2)return 0;
    const sep=[';','\t',','].sort((a,b)=>L[0].split(b).length-L[0].split(a).length)[0];
    const H=L[0].split(sep).map(x=>x.trim().replace(/^"|"$/g,''));
    filas=L.slice(1).map(l=>{const c=l.split(sep).map(x=>x.trim().replace(/^"|"$/g,''));const o={};H.forEach((h,i)=>o[h]=c[i]);return o;});
  }
  const out=[];
  for(const o of filas){
    const k={};for(const c in o)k[nk(c)]=o[c];
    const g=n=>{for(const c of COL[n]){const x=k[nk(c)];if(x!=null&&x!=='')return String(x);}return'';};
    const v=g('vuelo'),s=g('sala');if(!v||!s)continue;
    let fe=g('fecha'),ho=g('hora');
    /* «2026-12-18 14:35», «18/12/2026», «14:35» */
    const mt=(fe+' '+ho).match(/(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    const mh=(ho||fe).match(/(\d{1,2}):(\d{2})/);
    if(!mt||!mh)continue;
    const iso=mt[1]?`${mt[1]}-${mt[2].padStart(2,'0')}-${mt[3].padStart(2,'0')}`:`${mt[6]}-${mt[5].padStart(2,'0')}-${mt[4].padStart(2,'0')}`;
    const b=perMedianoche(iso);if(b==null)continue;
    out.push({t:b+(+mh[1])*3600+(+mh[2])*60,v:[v],s:s.replace(/\s+/g,''),d:g('destino')});
  }
  return out.length?salhGuarda(out,'archivo'):0;
}
window.__salh={guarda:salhGuarda,sala:salhSala,cuenta:salhCuenta,archivo:salhArchivo,vuelo:salhVuelo};
