/* ===== v86: Línea del tiempo en computador y tablet =====
   En la página de la Línea del tiempo, desde 760 px de ancho:
   - la barra de tiempo va arriba, de lado a lado (▶ Reproducir, «Ver a las», la barra para
     recorrer el día, pasos, pico y velocidad) y junta los menús
     (Análisis, Mostrar → Ver todo/Esquema o mapa real/Capas/Ajustes, Guía y 🏠 Menú);
   - no hay buscador;
   - el análisis (cifras, curva, movimientos, resumen y uso de posiciones) va en una columna fija
     a la derecha, y el mapa se encuadra en lo que queda libre, sin quedar tapado.
   En teléfono todo sigue como antes (solo se quita el buscador). */
(function(){
if(PAGINA!=='linea')return;
try{MODOS.linea.ver=MODOS.linea.ver.filter(x=>x!=='searchWrap');applyHud();renderHudList();}catch(e){}
const MQ=matchMedia('(min-width:760px)');
const LT=()=>MQ.matches;
const B=document.body;

/* --- barra de arriba --- */
const bar=document.createElement('div');
bar.id='ltBar';bar.className='lt-bar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Línea del tiempo');
bar.innerHTML=
  '<div class="lt-g lt-play"></div>'+
  '<div class="lt-hora"><small>Ver a las</small></div>'+
  '<div class="lt-rango"></div>'+
  '<div class="lt-g lt-pasos"></div>'+
  '<div class="lt-g lt-menus">'+
    '<button id="ltAn" title="Mostrar u ocultar el análisis de la derecha">📊<span class="lt-l"> Análisis</span></button>'+
    '<button id="ltMas" aria-haspopup="true" title="Capas, ajustes y ver todo">☰<span class="lt-l"> Mostrar</span></button>'+
    '<button id="ltGuia" title="Cómo usar este mapa">ⓘ<span class="lt-l"> Guía</span></button>'+
    '<button id="ltMenu" title="Volver al menú principal">🏠<span class="lt-l"> Menú</span></button>'+
  '</div>'+
  '<div class="lt-drop" id="ltDrop" hidden role="menu">'+
    '<button data-a="todo">🗺 Ver todo el aeropuerto</button>'+
    '<button data-a="geo" id="ltGeo">🛰 Cambiar al mapa real</button>'+
    '<button data-a="capas">🗂 Capas</button>'+
    '<button data-a="cfg">⚙️ Ajustes de pantalla</button>'+
  '</div>';
B.append(bar);
const q=s=>bar.querySelector(s);
/* columna de la derecha: la parte de datos de la barra vieja va arriba del análisis */
const side=document.createElement('div');side.id='ltSide';side.className='lt-side';
const lpb=$('linPanel').querySelector('.lp-body');lpb.prepend(side);

/* piezas que se mudan a la barra de arriba; se recuerda dónde estaban para devolverlas */
const MUDA=[['linPlay','.lt-play'],['linT','.lt-hora'],['linRange','.lt-rango'],['linPrev','.lt-pasos'],['linNext','.lt-pasos'],['linPico','.lt-pasos'],['linVel','.lt-pasos']];
const ORIG=MUDA.map(([id])=>{const e=$(id);return{e,p:e.parentElement,n:e.nextSibling};});
let activo=null;
function aplica(){
  const on=LT();if(on===activo)return;activo=on;
  B.classList.toggle('lt-on',on);
  if(on){
    MUDA.forEach(([id,dest])=>q(dest).append($(id)));
  }else{
    for(let i=ORIG.length-1;i>=0;i--){const o=ORIG[i];o.p.insertBefore(o.e,o.n&&o.n.parentElement===o.p?o.n:null);}
    $('ltDrop').hidden=true;
  }
  linDock();mide();
  try{kMin=kMinCalc();}catch(e){}
}
/* alto real de la barra (puede ocupar dos filas en tablet) y ancho de la columna */
function mide(){
  const r=document.documentElement.style;
  if(!LT()){r.removeProperty('--lt-top');return;}
  r.setProperty('--lt-top',bar.offsetHeight+'px');
  try{window.__vInval();}catch(e){}
}
const ladoW=()=>{const v=getComputedStyle(document.documentElement).getPropertyValue('--lt-side');const p=$('linPanel');return p.offsetWidth||parseFloat(v)||360;};
const algunoDerecha=()=>['linPanel','layersPanel','cfgPanel'].some(id=>$(id)&&$(id).classList.contains('open'));

/* la barra de datos se queda en la columna */
const dock0=linDock;
linDock=function(){
  if(!LT())return dock0.apply(this,arguments);
  const b=$('linBar');if(b.parentElement!==side)side.append(b);
  B.classList.remove('ocu-pc');
};
/* el encuadre deja libre la barra de arriba y la columna de la derecha */
const cb0=camBox;
camBox=function(b,pad=70){
  if(!LT())return cb0(b,pad);
  const cw=vw(),ch=vh();
  const top=bar.offsetHeight+10,izq=12,der=(algunoDerecha()?ladoW():0)+12,bajo=14;
  const availW=Math.max(160,cw-izq-der),availH=Math.max(140,ch-top-bajo);
  const bw=b.x2-b.x1+2*pad,bh=b.y2-b.y1+2*pad;
  const k=clampK(Math.min(availW/bw,availH/bh));
  const cx=(b.x1+b.x2)/2,cy=(b.y1+b.y2)/2;
  return{cx:cx+(cw/2-(izq+availW/2))/k,cy:cy+(ch/2-(top+availH/2))/k,k};
};
/* y el alejamiento máximo deja ver todo el aeropuerto en ese espacio */
const km0=kMinCalc;
kMinCalc=function(){
  if(!LT())return km0.apply(this,arguments);
  const aw=Math.max(160,vw()-ladoW()-24),ah=Math.max(140,vh()-bar.offsetHeight-24);
  return Math.min(aw/W,ah/H)*.9;
};
let _fit=0;
const reencuadra=()=>{clearTimeout(_fit);_fit=setTimeout(()=>{if(LT()){kMin=kMinCalc();fitAll();}},90);};

/* botón Análisis al día con la columna */
function sync(){
  const an=$('linPanel').classList.contains('open');
  q('#ltAn').classList.toggle('on',an);
  q('#ltAn').setAttribute('aria-pressed',an);
  q('#ltGeo').textContent=window.__geoOn?'▦ Volver al esquema':'🛰 Cambiar al mapa real';
}
for(const nom of ['openLinPanel','openLayers','openCfg']){
  const f0=window[nom];if(typeof f0!=='function')continue;
  window[nom]=function(open){
    const was=algunoDerecha();
    const r=f0.apply(this,arguments);
    sync();
    if(LT()&&(was!==algunoDerecha()||(nom==='openLinPanel'&&open)))reencuadra();
    return r;
  };
}
const sg0=setGeo;
setGeo=function(){const r=sg0.apply(this,arguments);try{sync();}catch(e){}return r;};

q('#ltAn').onclick=()=>openLinPanel(!$('linPanel').classList.contains('open'));
q('#ltGuia').onclick=()=>$('openHelp').click();
q('#ltMenu').onclick=()=>irPagina('inicio');
const drop=$('ltDrop');
q('#ltMas').onclick=e=>{e.stopPropagation();drop.hidden=!drop.hidden;q('#ltMas').classList.toggle('on',!drop.hidden);};
drop.onclick=e=>{
  const a=e.target.closest('button');if(!a)return;
  drop.hidden=true;q('#ltMas').classList.remove('on');
  if(a.dataset.a==='todo')fitAll();
  else if(a.dataset.a==='geo')setGeo(!window.__geoOn);
  else if(a.dataset.a==='capas')openLayers(!$('layersPanel').classList.contains('open'));
  else if(a.dataset.a==='cfg')openCfg(!$('cfgPanel').classList.contains('open'));
};
document.addEventListener('pointerdown',e=>{if(!drop.hidden&&!drop.contains(e.target)&&e.target!==q('#ltMas')&&!q('#ltMas').contains(e.target)){drop.hidden=true;q('#ltMas').classList.remove('on');}});

MQ.addEventListener('change',()=>{aplica();reencuadra();});
addEventListener('resize',()=>{mide();});
try{new ResizeObserver(mide).observe(bar);}catch(e){}
aplica();sync();
/* al entrar, en computador y tablet la línea arranca abierta con su análisis */
setTimeout(()=>{
  if(!LT())return;
  try{if(!$('linPanel').classList.contains('open'))openLinPanel(true);}catch(e){}
  mide();sync();reencuadra();
},450);
})();
