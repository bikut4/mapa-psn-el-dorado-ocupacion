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
  if(P==='edit'||P==='sim'||P==='term')return []; /* v154: en la simulación los colores se explican en su panel */
  const it=[];
  if(P==='plat'&&document.body.classList.contains('pl-multi'))return [leyItem('#22c55e','f','Llega'),leyItem('#f97316','f','Sale'),leyItem('#a855f7','f','Traslado'),leyItem('#facc15','f','Calle ocupada'),leyItem('#dc2626','r','Coinciden dos aviones')]; /* v129 */
  if(P==='notam'){ /* v133: solo los colores que hay ese día */
    let c=new Set();try{c=window.__notam.colores();}catch(e){}
    return [['cerrada','#dc2626','f','Cerrado'],['limitada','#f59e0b','f','Con límite'],['fuera','#a855f7','f','Fuera de servicio'],['obra','#0ea5e9','f','Obra'],['aviso','#0ea5e9','f','Aviso'],['ok','#22c55e','f','Autorizado'],['no','#94a3b8','d','No activo a esa hora']].filter(x=>c.has(x[0])).map(x=>leyItem(x[1],x[2],x[3]));
  }
  if(P==='plat'&&!$('plReg').hidden)return [leyItem('#facc15','f','Spot y sentido'),leyItem('#dc2626','f','Calle con la restricción elegida'),leyItem('#22c55e','f','PSN de la restricción')]; /* v132 */
  if(P==='plat')return [leyItem('#facc15','f','Spot y sentido'),leyItem('#f97316','d','Empuje hasta el spot'),leyItem('#06b6d4','f','Rodaje'),leyItem('#22c55e','r','Entrada o salida de la PSN')]; /* v121 */
  const sel=(state.selected||[]).length>0;
  const lin=typeof LIN!=='undefined'&&LIN.on&&(LIN.stays||[]).length>0;
  let asg=false;try{asg=!!(ASG&&ASG.some(r=>r.psn));}catch(e){}
  let vivo=null;try{vivo=VIVO&&VIVO.cruce;}catch(e){}
  let mant=false;try{mant=(P!=='restr')&&mantHay();}catch(e){}
  let ocu=false;try{ocu=P==='ocu'&&LAY.ocu&&!lin&&OCU&&(OCU.aeronaves||[]).length>0;}catch(e){}
  /* lo de base: qué es contacto y qué es remota */
  it.push(leyItem('var(--m-con)','f','Contacto'),leyItem('var(--m-rem)','f','Remota'));
  /* v124: ya no hay círculos de ocupación: lo ocupado se ve destacado y lo vacío tenue */
  const OCV=[leyItem('var(--m-con)','f','Ocupada (destacada)'),leyItem('#94a3b8','r','Vacía (tenue)')];
  if(lin){
    it.push(...OCV,leyItem('var(--m-ok)','t','Llega','↓'),leyItem('#64748b','t','Sale','↑'),leyItem('var(--m-bad)','d','Cerrada por restricción'));
  }else if(asg){
    it.push(...OCV);
  }else if(vivo&&P==='vivo'){ /* v100: en Operación en tiempo real manda el tipo de operación */
    const C=window.TV_OPCOL||{};
    it.length=0;
    it.push(leyItem(C.nal,'f','Nacional'),leyItem(C.int,'f','Internacional'),leyItem(C['?'],'f','Por confirmar'),
      leyItem('#94a3b8','r','PSN vacía (tenue)'),...((window.__tvBloq&&__tvBloq().size)?[leyItem('#dc2626','r','Cerrada por restricción (✕ PSN que la cierra)')]:[]),...(window.__geoOn?[]:[leyItem('#64748b','t','Categoría del avión','C')])); /* v171: en el mapa real el avión va en su tamaño y el rótulo lleva la aerolínea */
  }else if(vivo||ocu){
    it.push(...OCV);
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
