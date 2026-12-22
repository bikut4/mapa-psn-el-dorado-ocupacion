/* ===================== v95: LEYENDA DE COLORES SIEMPRE VISIBLE ===================== */
/* Una franja pequeña con solo los colores que se están viendo en el mapa en ese momento.
   Se arma de nuevo en cada render (compara el texto, así que no toca la página si no cambió).
   Tocar «🎨» la pliega a solo los puntos de color; se guarda por página. */
var LEYK='psn_v93_ley@'+(typeof PAGINA!=='undefined'&&PAGINA?PAGINA:'restr');
var LEYMIN=false;try{LEYMIN=localStorage.getItem(LEYK)==='min';}catch(e){}
var _leyTxt='';
/* forma: f = punto lleno, r = aro, d = aro punteado, t = texto (flecha o símbolo) */
/* v96b: contacto, remota, elegida, cerrada y con límite salen de la paleta (variables --m-*) */
const leyItem=(c,f,txt,sim)=>`<span class="ly" title="${txt}"><i class="ly-${f}" style="--c:${c}">${sim||''}</i><em>${txt}</em></span>`;
function leyItems(){
  const P=(typeof PAGINA!=='undefined'&&PAGINA)||MODO||'restr';
  if(P==='edit')return [];
  const it=[];
  if(P==='plat')return [leyItem('#facc15','f','Spot y sentido'),leyItem('#f97316','d','Empuje hasta el spot'),leyItem('#06b6d4','f','Rodaje'),leyItem('#22c55e','r','Entrada o salida de la PSN')]; /* v121 */
  const sel=(state.selected||[]).length>0;
  const lin=typeof LIN!=='undefined'&&LIN.on&&(LIN.stays||[]).length>0;
  let asg=false;try{asg=!!(ASG&&ASG.some(r=>r.psn));}catch(e){}
  let vivo=null;try{vivo=VIVO&&VIVO.cruce;}catch(e){}
  let mant=false;try{mant=(P!=='restr')&&mantHay();}catch(e){}
  let ocu=false;try{ocu=P==='ocu'&&LAY.ocu&&!lin&&OCU&&(OCU.aeronaves||[]).length>0;}catch(e){}
  /* lo de base: qué es contacto y qué es remota */
  it.push(leyItem('var(--m-con)','f','Contacto'),leyItem('var(--m-rem)','f','Remota'));
  if(lin){
    it.push(leyItem('#a16207','r','Criterio propio'),leyItem('#0284c7','r','Por la sala'),
      leyItem('#0d9488','r','Confirmada ADS-B'),leyItem('var(--m-ok)','t','Llega','↓'),
      leyItem('#64748b','t','Sale','↑'),leyItem('var(--m-bad)','d','Cerrada'));
  }else if(asg){
    it.push(leyItem('#a16207','d','Criterio propio'),leyItem('#7dd3fc','d','Por la sala'),leyItem('#14b8a6','d','Confirmada ADS-B'));
  }else if(vivo&&P==='vivo'){ /* v100: en Operación en tiempo real manda el tipo de operación */
    const C=window.TV_OPCOL||{};
    it.length=0;
    it.push(leyItem(C.nal,'f','Nacional'),leyItem(C.int,'f','Internacional'),leyItem(C['?'],'f','Por confirmar'),
      leyItem('#94a3b8','r','PSN vacía (tenue)'),...((window.__tvf&&__tvf.tabOcupa&&__tvf.tabOcupa().size)?[leyItem('#059669','d','Ocupada por el tablero')]:[]),...((window.__tvBloq&&__tvBloq().size)?[leyItem('#dc2626','r','Cerrada por restricción (✕ PSN que la cierra)')]:[]),leyItem('#64748b','t','Categoría del avión','C'),leyItem('#64748b','d','Sin señal, último visto'));
  }else if(vivo){
    it.push(leyItem(VIVO_COL.ambas,'d','Coinciden'),leyItem(VIVO_COL.distinto,'d','Avión distinto'),
      leyItem(VIVO_COL.solo_os,'d','Solo OpenSky'),leyItem(VIVO_COL.solo_op,'d',vivoTxt('solo_op')));
  }else if(ocu){
    it.push(leyItem('#14b8a6','d','Con avión (ADS-B)'));
    if(window.__geoOn)it.push(leyItem('#0f172a','f','Avión rodando'));
  }
  if(sel||state.activeScenario){
    it.push(leyItem('var(--m-ok)','f','Elegida'),leyItem('var(--m-bad)','f','No se puede usar'),leyItem('var(--m-warn)','f','Con límite'));
    if(P==='restr')it.push(leyItem('var(--m-rem)','r','Solo movimiento'));
  }
  if(state.model||state.cat)it.push(leyItem('var(--m-ok)','t','Cabe el avión elegido','✓'));
  /* aviación general ubicada en la terminal (rosado, 90-aviacion-general.js) */
  let ga=false;try{ga=(lin&&LIN.stays.some(s=>s.ga))||(asg&&ASG.some(r=>r.ga&&r.psn));}catch(e){}
  if(ga)it.push(leyItem(GA_COL||'#db2777','d','Aviación general'));
  if(mant)it.push(leyItem('#ea580c','d','Mantenimiento'),leyItem('#9333ea','d','Sin puente'),leyItem('#ca8a04','d','Límite de tamaño'));
  return it;
}
function leyPinta(){
  const b=$('leyBar');if(!b)return;
  const it=leyItems();
  const txt=it.length?`<button type="button" class="ly-tog" aria-label="${LEYMIN?'Mostrar los nombres de los colores':'Mostrar solo los colores'}" title="${LEYMIN?'Mostrar los nombres':'Mostrar solo los colores'}">🎨</button>`+it.join(''):'';
  b.classList.toggle('min',LEYMIN);
  b.hidden=!it.length;
  if(txt===_leyTxt)return;
  _leyTxt=txt;b.innerHTML=txt;
}
$('leyBar').addEventListener('click',e=>{
  if(e.target.closest('.ly-tog')){LEYMIN=!LEYMIN;try{localStorage.setItem(LEYK,LEYMIN?'min':'');}catch(x){}_leyTxt='';leyPinta();leyPos();return;}
  /* en modo plegado, tocar un color lo despliega para leerlo */
  if(LEYMIN&&e.target.closest('.ly')){LEYMIN=false;try{localStorage.setItem(LEYK,'');}catch(x){}_leyTxt='';leyPinta();leyPos();}
});
/* En teléfono vertical la franja va justo debajo de los controles de arriba */
function leyPos(){
  const b=$('leyBar'),h=document.querySelector('.hud');if(!b||!h)return;
  let top=10;
  if(!document.body.classList.contains('hud-off')&&getComputedStyle(h).display!=='none'){const r=h.getBoundingClientRect();if(r.bottom>0&&r.height<window.innerHeight*.6)top=Math.round(r.bottom+6);}
  document.documentElement.style.setProperty('--ley-top',top+'px');
}
const _rm93=renderMap;renderMap=function(){_rm93();try{leyPinta();}catch(e){}};
if(window.ResizeObserver){const h=document.querySelector('.hud');if(h)new ResizeObserver(()=>leyPos()).observe(h);}
window.addEventListener('resize',leyPos);
try{const _sm=setModo;setModo=function(){const r=_sm.apply(this,arguments);try{leyPinta();leyPos();}catch(e){}return r;};}catch(e){}
document.getElementById('hudFab')&&document.getElementById('hudFab').addEventListener('click',()=>setTimeout(leyPos,30));
setTimeout(()=>{leyPinta();leyPos();},0);
window.__ley={pinta:leyPinta,pos:leyPos,items:leyItems};
