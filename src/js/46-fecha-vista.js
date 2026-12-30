/* v126: aclaración de la fecha que se está viendo, en todos los apartados con tiempo.
   Un aviso fijo (#fechaVis) arriba, debajo de la barra superior, dice a qué día y hora corresponde
   lo que está en el mapa: el momento de la Línea del tiempo, la foto de Tiempo real (en vivo o
   pasada), el periodo y el momento de Ocupación, o el rango del análisis técnico. Cambia al mover
   la línea. Otro apartado puede poner su propio texto con window.fechaVista(ts | texto | null)
   (por ejemplo la simulación de Plataforma); con null vuelve a lo automático.
   Formato común: fvLarga(ts) = «lun 21 dic 2026 · 10:00»; fvDia(ts) = «lun 21 dic 2026». */
var FV_PROPIO=null,fvPinta=function(){};
function fvLarga(ts){
  const p=new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date(ts*1000));
  const g=t=>((p.find(x=>x.type===t)||{}).value||'').replace('.','');
  return g('weekday')+' '+g('day')+' '+g('month')+' '+g('year')+' · '+g('hour').replace(/^24/,'00')+':'+g('minute');
}
function fvDia(ts){return fvLarga(ts).replace(/ · .*$/,'');}
function fvRango(t0,t1){return fvDia(t0)===fvDia(t1)?fvDia(t0):fvDia(t0)+' al '+fvDia(t1);}
window.fechaVista=function(x){FV_PROPIO=x==null?null:x;try{fvPinta();}catch(e){}};
(function(){
  /* en Tiempo real la fecha ya va en «Actualizado a las…» y en la línea (el aviso se montaba en el Swing gate) */
  if(!['ocu','linea','plat','sim','notam'].includes(PAGINA))return;
  const el=document.createElement('div');el.id='fechaVis';el.className='fecha-vis';el.setAttribute('role','status');el.hidden=true;
  document.body.append(el);
  function texto(){
    if(FV_PROPIO!=null)return typeof FV_PROPIO==='number'?['🕘 Viendo',fvLarga(FV_PROPIO)]:['🕘',String(FV_PROPIO)];
    const anl=$('anlPanel');
    if(anl&&anl.classList.contains('open')&&ANLR&&ANLR.D){const D=ANLR.D;return['📊 Análisis del',fvRango(D.t0,D.t0+(D.nDias-1)*86400)];}
    if(LIN.on&&LIN.n){
      const ts=LIN.t0+LIN.i*LIN.paso;
      const r=LIN.n*LIN.paso>86400?' (de '+fvRango(LIN.t0,LIN.t0+(LIN.n-1)*LIN.paso)+')':'';
      const esp=LIN.src!=='oper'&&LIN.src!=='adsb'&&!(LIN.src==='rango'&&PER.fuente!=='robot')&&rdEsp(ts);
      return[esp?'🔮 Esperado':'🕘 Viendo',fvLarga(ts)+r];
    }
    if(PAGINA==='vivo'){
      let os=null;try{os=VIVO.os;}catch(e){}if(!os||!os.epoch)return null;
      return os._hist?['🕘 Foto pasada',fvLarga(os.epoch)]:['🔴 En vivo',fvLarga(os.epoch)];
    }
    if(PAGINA==='ocu'){
      const pb=$('perBox');
      if(pb&&pb.open&&PERD&&PERD.n){
        const D=PERD,rg=fvRango(D.t0,D.t0+(D.nDias-1)*86400);
        return PERI>=0?['🕘 Momento',fvLarga(D.t0+PERI*D.paso)+' · periodo '+rg]:['📅 Periodo',rg];
      }
      if(OCU&&OCU.adsb_epoch)return[OCU.vivo?'🔴 En vivo':'📷 Foto del',fvLarga(OCU.adsb_epoch)];
    }
    return null;
  }
  let ult='',topU=-1;
  function fvPintaR(){
    if(document.body.classList.contains('gesto'))return;
    let t=null;try{t=texto();}catch(e){}
    let s=t?'<b>'+esc(t[0])+'</b> '+esc(t[1]):'';
    /* el análisis técnico tapa la pantalla: la fecha va en su encabezado */
    const anl=$('anlPanel'),ah=anl&&anl.querySelector('.anl-head');
    if(ah){let f=$('anlFecha');if(!f){f=document.createElement('span');f.id='anlFecha';f.className='anl-fecha';ah.firstElementChild.after(f);}
      const tx=anl.classList.contains('open')&&t?t[1]:'';if(f.textContent!==tx)f.textContent=tx;
      if(tx)s='';}
    /* tiempo real en celular: la fecha va en «Actualizado a las…» */
    if(document.body.classList.contains('tv-cel-solo'))s='';
    if(s!==ult){ult=s;el.innerHTML=s;el.hidden=!s;}
    if(!s)return;
    /* debajo de lo que haya arriba: la barra de la línea (computador) o la barra superior */
    let y=8;
    for(const n of document.querySelectorAll('#ltBar,.hud>*,.tvc-top,#leyBar')){
      if(!n.getClientRects().length||n.id==='fechaVis')continue;const cs=getComputedStyle(n);
      if(cs.visibility==='hidden'||cs.display==='none'||cs.position==='absolute')continue;
      const r=n.getBoundingClientRect();if(r.height&&r.height<130&&r.top<130)y=Math.max(y,r.bottom+6);}
    y=Math.round(y);if(y!==topU){topU=y;el.style.top=y+'px';}
  }
  fvPinta=fvPintaR;
  setInterval(fvPintaR,1000);
  for(const f of ['linIr','renderMap','perMomIr','anlPinta']){
    const o=window[f];if(typeof o!=='function')continue;
    window[f]=function(){const r=o.apply(this,arguments);try{fvPintaR();}catch(e){}return r;};
  }
  setTimeout(fvPintaR,300);
})();
