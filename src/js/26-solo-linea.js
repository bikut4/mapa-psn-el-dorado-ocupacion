/* ===== v82: «Solo la línea» =====
   Oculta el análisis (el menú de la línea o el de ocupación y los datos de la barra) y deja la
   línea sola para recorrerla: tocar o arrastrar sobre la curva lleva a esa hora, ▶ la reproduce
   y la velocidad cambia entre lento, normal y rápido.  «Mostrar análisis» lo devuelve todo. */
const LSOLO={on:false,de:null};
const LVEL=[['Lento',1300],['Normal',700],['Rápido',260]];
function linVelPinta(){const b=$('linVel');if(!b)return;const v=LVEL.find(x=>x[1]===(LIN.vel||700))||LVEL[1];b.textContent=v[0];}
$('linVel').onclick=()=>{
  const k=LVEL.findIndex(x=>x[1]===(LIN.vel||700));
  LIN.vel=LVEL[(k+1)%LVEL.length][1];linVelPinta();
  if(LIN.play)linPlay(true);
};
linVelPinta();
function linSolo(on){
  LSOLO.on=!!on;
  document.body.classList.toggle('lin-solo',LSOLO.on);
  const b=$('linSolo');
  if(b){b.innerHTML=LSOLO.on?'📊<span class="sl"> Análisis</span>':'▭<span class="sl"> Solo línea</span>';b.title=LSOLO.on?'Volver a mostrar el análisis':'Ocultar el análisis y dejar solo la línea';b.classList.toggle('on',LSOLO.on);}
  if(LSOLO.on){
    LSOLO.de=$('ocuPanel').classList.contains('open')?'ocu':$('linPanel').classList.contains('open')?'lin':LSOLO.de;
    openOcuPanel(false);openLinPanel(false);
  }else{
    if(LSOLO.de==='ocu'||(PAGINA==='ocu'&&!LSOLO.de))openOcuPanel(true);
    else if(LSOLO.de==='lin'||PAGINA==='linea')openLinPanel(true);
  }
  linDock();
  try{window.__vInval&&window.__vInval();}catch(e){}
}
$('linSolo').onclick=()=>linSolo(!LSOLO.on);
/* al cerrar la línea con ✕ se sale también del modo «solo» */
{const x=$('linX'),f=x.onclick;x.onclick=e=>{if(LSOLO.on){LSOLO.de=null;linSolo(false);}f&&f(e);};}
/* abrir el análisis a mano también sale del modo «solo» */
for(const id of ['openLin','openOcu'])$(id)&&$(id).addEventListener('click',()=>{if(LSOLO.on){LSOLO.on=false;document.body.classList.remove('lin-solo');linSolo(false);}});
/* tocar o arrastrar sobre la curva lleva a esa hora */
{
  const st=$('linStrip');let arr=false;
  const ir=e=>{const r=st.getBoundingClientRect();if(!r.width||!LIN.n)return;
    const i=Math.max(0,Math.min(LIN.n-1,Math.floor((e.clientX-r.left)/r.width*LIN.n)));if(i!==LIN.i)linIr(i);};
  st.addEventListener('pointerdown',e=>{arr=true;try{st.setPointerCapture(e.pointerId);}catch(_){}linPlay(false);ir(e);e.preventDefault();});
  st.addEventListener('pointermove',e=>{if(arr)ir(e);});
  const fin=()=>{arr=false;};st.addEventListener('pointerup',fin);st.addEventListener('pointercancel',fin);
}
/* Ocupación: el periodo en la línea, sin salir de la página */
$('perSolo').onclick=()=>{
  if(!PERD){toast('Primero arma el periodo.',true);return;}
  LSOLO.de='ocu';
  perALinea(PERI<0?0:PERI,true);
  linSolo(true);
};
