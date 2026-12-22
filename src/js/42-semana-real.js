/* ===================== v110: OPERACIÓN REAL HACIA ATRÁS (semana.json del robot) =====================
   El robot (tools/semana.py) deja en la rama envivo las llegadas y salidas reales de El Dorado
   (OpenSky, un día por consulta, hasta 60 días). Aquí se convierten en filas del periodo
   (A = llegada, D = salida, con el código del avión como matrícula para emparejarlas) y alimentan:
   - Ocupación → periodo (fuente «🛰 Operación real», PER.fuente='robot') y el análisis técnico;
   - Línea del tiempo → «📅 Semana» (los siete días reales) y «📈 Periodo»;
   - Operación en tiempo real → las horas sin foto se llenan con fotos estimadas (vuelos reales,
     PSN por los criterios de asignación, o la real si el robot vio dónde parqueó).
   Si el usuario no ha cargado datos propios, se usa sola (PER.auto) y la semana se va corriendo. */
var SEMR={j:null,err:'',rot:null,C:null,filas:null,prom:null};
const SEMR_URL=VIVO_URL.replace(/envivo\.json$/,'semana.json');
const SEMR_CARGA=/^(LCO|LAE|ABX|UPS|FDX|DHL|DAE|GTI|CKS|AJT|KRE|CLX|BCS|TPA|MAA|CWC|SWN|GEC|BOX|LTG|CAO|QAC|ATN|KYE)/;
function semrTrae(forzar){
  if(SEMR.prom&&!forzar)return SEMR.prom;
  /* primero el índice (pequeño): solo si el robot ya dejó semana.json se pide (sin error 404 antes) */
  const IDX=VIVO_URL.replace(/envivo\.json$/,'historia/indice.json');
  SEMR.prom=fetch(IDX+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():{}).catch(()=>({}))
    .then(ix=>{if(!ix||!ix.semana||!ix.semana.dias)throw new Error('el robot aún no ha dejado la operación de los últimos días');
      return fetch(SEMR_URL+'?t='+Date.now(),{cache:'no-store'});}).then(r=>{if(!r.ok)throw new Error(r.status===404?'el robot aún no ha dejado la operación de los últimos días':'respuesta '+r.status);return r.json();})
    .then(j=>{SEMR.j=j;SEMR.err='';SEMR.rot=null;SEMR.filas=null;return j;})
    .catch(e=>{SEMR.err=e.message;SEMR.prom=null;return null;});
  return SEMR.prom;
}
/* días que trae el archivo (fecha de Bogotá), con cuántos vuelos */
function semrDias(){const J=SEMR.j;if(!J||!J.dias)return[];
  return Object.keys(J.dias).sort().map(d=>({d,n:((J.dias[d].ll||[]).length+(J.dias[d].sa||[]).length)})).filter(x=>x.n>0);}
function semrFilas(){
  if(SEMR.filas)return SEMR.filas;
  const J=SEMR.j;if(!J||!J.dias)return[];
  const zona=(cs,ap)=>SEMR_CARGA.test(cs)?'carga':(ap&&ap.length===4&&!/^SK/.test(ap))?'int':'nal';
  const psnDe=q=>{if(!q)return'';try{const u=vivoPsn(q[0],q[1]);return u.dist<=VIVO_CERCA?u.psn:'';}catch(e){return'';}};
  const F=[];
  for(const d in J.dias){const D=J.dias[d];
    for(const [ic,cs,t,ap,tipo,reg,q] of D.ll||[]){if(!cs||!t)continue;
      const o={k:'A',f:perISO(t),z:zona(cs,ap),vin:cs,mat:String(ic).toUpperCase(),ld:t,ti:t+8*60};
      const m=perModelo(tipo);if(m)o.m=m;const p=psnDe(q);if(p)o.psn=p;F.push(o);}
    for(const [ic,cs,t,ap,tipo,reg,q] of D.sa||[]){if(!cs||!t)continue;
      const o={k:'D',f:perISO(t),z:zona(cs,ap),v:cs,mat:String(ic).toUpperCase(),tk:t,to:t-12*60};
      const m=perModelo(tipo);if(m)o.m=m;const p=psnDe(q);if(p)o.psn=p;F.push(o);}
  }
  SEMR.filas=F;return F;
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
  const D=semrDias();if(!D.length)return false;
  const fin=D[D.length-1].d,ini=perISO(perMedianoche(fin)-6*86400+3600);
  PER.ini=ini<D[0].d?D[0].d:ini;PER.fin=fin;return true;
}
async function semrUsa(auto){
  const j=await semrTrae();
  if(!j||!semrDias().length){if(!auto)toast('No se pudo traer la operación real: '+(SEMR.err||'el archivo del robot está vacío')+'.',true);return false;}
  PER.fuente='robot';PER.auto=!!auto;semrPeriodo();perGuarda();
  try{perSyncUI();}catch(e){}
  semrRefresca();
  if(!auto){const r=semrRot()||[],D=semrDias();toast(`Operación real: ${D.length} días (${D[0].d} a ${D[D.length-1].d}), ${r.length} rotaciones de OpenSky.`);}
  return true;
}
/* rehace lo que esté abierto con los datos nuevos */
function semrRefresca(){
  try{SEMANA=null;}catch(e){}
  try{if(PERD||($('perBox')&&!$('perBox').hidden))perActualiza(true);}catch(e){}
  try{if(typeof LIN!=='undefined'&&LIN.on&&(LIN.src==='semana'||LIN.src==='rango'))linFuente(LIN.src,true);}catch(e){}
  try{if(typeof renderSemana==='function'&&$('semList'))renderSemana();}catch(e){}
  try{semrEstado();}catch(e){}
}
/* texto de estado bajo las fuentes del periodo */
function semrEstado(){
  const el=$('perRobot');if(!el)return;
  const D=semrDias();
  el.innerHTML=SEMR.j&&D.length?`🛰 Operación real del robot: <b>${D.length}</b> días, del ${D[0].d} al ${D[D.length-1].d}${SEMR.C?` · ${SEMR.rot.length} rotaciones (${SEMR.C.mat} llegada+salida del mismo avión)`:''}. Fuente: OpenSky; la hora de llegada es la última señal en el aire y la de salida la primera, así que la PSN se estima con los criterios de asignación (o la real, si el robot vio dónde parqueó).`
    :SEMR.err?`🛰 Operación real: ${esc(SEMR.err)}.`:'🛰 Buscando la operación real del robot…';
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
window.__semr={trae:semrTrae,usa:semrUsa,rot:semrRot,dias:semrDias,fotosVivo:semrFotosVivo};
