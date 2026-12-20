/* Cámara y Gestos Táctiles */
const cam={cx:W/2,cy:H/2,k:.5};let kMin=.2,kMax=2.5,anim;
/* v75: el tamaño del lienzo se mide una vez y se guarda.  Leer svg.clientWidth en cada
   movimiento obligaba al navegador a recalcular toda la página (≈12 ms por cuadro). */
let _vw=0,_vh=0,_vSucio=true;
function _vMide(){if(_vSucio){_vw=svg.clientWidth||innerWidth;_vh=svg.clientHeight||innerHeight;_vSucio=false;}}
const vw=()=>{_vMide();return _vw;},vh=()=>{_vMide();return _vh;};
window.__vInval=()=>{_vSucio=true;};
addEventListener('resize',window.__vInval);
addEventListener('orientationchange',window.__vInval);
try{visualViewport.addEventListener('resize',window.__vInval);}catch(e){}
/* v75: durante un gesto el mapa suelta los adornos caros (textos de calles, rótulos) */
let _movTimer=0;
/* v80: mientras dura un gesto (arrastrar, pellizcar, rueda, ir a una PSN) el mapa NO se vuelve
   a dibujar: la imagen que ya estaba pintada se mueve y se escala en la tarjeta gráfica, y al
   soltar se dibuja una sola vez en el sitio nuevo.  Antes cada cuadro redibujaba las 3.400
   piezas del SVG.  Se apaga en el editor (ahí sí hace falta ver lo que se mueve) o con la capa
   «Mapa en caché» desactivada. */
let _gesto=false;const camBase={cx:0,cy:0,k:1},mapWrap=document.getElementById('mapWrap')||svg;
/* La transformación se entrega como una animación del navegador: así la resuelve la tarjeta
   gráfica sin que la página vuelva a repartir las 3.400 piezas en capas (con style.transform
   eso costaba ~18 ms por cuadro; así, menos de 1 ms). */
const _camAns=new Set();
function camT(el,t){
  el.style.transform=t;
  if(!_gesto||!el.animate)return;
  const kf=[{transform:t},{transform:t}];
  try{if(!el.__an){el.__an=el.animate(kf,{duration:1e9,fill:'forwards'});_camAns.add(el);}else el.__an.effect.setKeyframes(kf);}catch(e){}
}
function camTFin(){for(const el of _camAns){try{el.__an.cancel();}catch(e){}el.__an=null;}_camAns.clear();}
window.__camT=camT;window.__gesto=()=>_gesto;
const cacheOk=()=>!state.edit&&!(window.__edActive&&window.__edActive())&&!(window.__lay&&window.__lay.cache===false);
function moviendo(on){
  if(on){clearTimeout(_movTimer);
    if(!_gesto&&!document.body.classList.contains('moviendo')){
      if(cacheOk()){_gesto=true;document.body.classList.add('gesto');}
      else document.body.classList.add('moviendo','gesto');
    }}
  else{clearTimeout(_movTimer);_movTimer=setTimeout(()=>{
    document.body.classList.remove('moviendo','gesto');
    if(_gesto){_gesto=false;applyCam();}},120);}
}
let _lejos=null;
/* v77: el mapa no se deja alejar más allá del aeropuerto ni arrastrar fuera de él.
   Al menos una cuarta parte de la pantalla sigue mostrando el aeropuerto. */
function kMinCalc(){const cw=vw(),ch=vh(),hud=document.querySelector('.hud');
  const lado=matchMedia('(orientation:landscape) and (min-width:560px)').matches;
  const aw=Math.max(160,cw-((lado&&hud)?hud.offsetWidth:0)),ah=Math.max(140,ch-(lado?40:180));
  return Math.min(aw/W,ah/H)*.95;}
function limitaCam(cw,ch){const mx=cw/4/cam.k,my=ch/4/cam.k;
  cam.cx=Math.max(-mx,Math.min(W+mx,cam.cx));cam.cy=Math.max(-my,Math.min(H+my,cam.cy));}
function applyCam(){const cw=vw(),ch=vh();limitaCam(cw,ch);
  if(_gesto){
    /* la imagen pintada con camBase se lleva a la cámara actual: escala alrededor del centro */
    const s=cam.k/camBase.k,tx=(camBase.cx-cam.cx)*cam.k,ty=(camBase.cy-cam.cy)*cam.k;
    camT(mapWrap,'translate3d('+tx+'px,'+ty+'px,0) scale('+s+')');
  }else{
    svg.setAttribute('viewBox',`${cam.cx-cw/2/cam.k} ${cam.cy-ch/2/cam.k} ${cw/cam.k} ${ch/cam.k}`);
    camBase.cx=cam.cx;camBase.cy=cam.cy;camBase.k=cam.k;
    if(mapWrap.style.transform)mapWrap.style.transform='';
    const lj=cam.k<.5;if(lj!==_lejos){_lejos=lj;document.body.classList.toggle('lejos',lj);}
  }
  if(window.__tileCam)window.__tileCam(cw,ch);
  if(window.__updatePills)window.__updatePills();if(window.__geoCam)window.__geoCam();
  if(!_gesto&&_camAns.size)camTFin();}
/* v75: un solo repintado por cuadro, aunque el dedo o el ratón manden más eventos */
let _camRaf=0;
function camPinta(){if(_camRaf)return;_camRaf=requestAnimationFrame(()=>{_camRaf=0;applyCam();});}
const clampK=k=>Math.max(kMin,Math.min(kMax,k));
function camBox(b,pad=70){
  const hud=document.querySelector('.hud');
  const lado=matchMedia('(orientation:landscape) and (min-width:560px)').matches;
  const hudW=(lado&&hud)?hud.offsetWidth:0;          /* en horizontal los controles van a la derecha */
  const cw=vw(),ch=vh();
  let bottom=state.dockVisible?$('sheet').offsetHeight+10:65;
  const bar=$('linBar');
  if(bar&&!bar.hidden&&bar.parentElement===document.body)bottom=Math.max(bottom,bar.offsetHeight+26);
  let panW=0;
  if(matchMedia('(min-width:1024px)').matches){
    document.querySelectorAll('.layers-panel.open').forEach(q=>{panW=Math.max(panW,q.offsetWidth+30);});
  }
  const top=lado?20:Math.max(115,(hud?hud.offsetHeight:109)+8);
  const availH=Math.max(140,ch-bottom-top),availW=Math.max(160,cw-hudW-panW);
  const bw=b.x2-b.x1+2*pad,bh=b.y2-b.y1+2*pad;
  const k=clampK(Math.min(availW/bw,availH/bh));
  const cx=(b.x1+b.x2)/2,cy=(b.y1+b.y2)/2;
  return{cx:cx+(cw/2-(panW+availW/2))/k,cy:cy+(ch/2-(top+availH/2))/k,k};
}
function goTo(t,ms=400){cancelAnimationFrame(anim);if(!isFinite(t.cx)||!isFinite(t.cy)||!isFinite(t.k)||t.k<=0)return;if(!(ms>0)){Object.assign(cam,t);applyCam();renderMap();return;}const s={...cam},t0=performance.now();moviendo(true);const step=now=>{const u=Math.min(1,(now-t0)/ms),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;cam.cx=s.cx+(t.cx-s.cx)*e;cam.cy=s.cy+(t.cy-s.cy)*e;cam.k=s.k*Math.pow(t.k/s.k,e);applyCam();if(u<1)anim=requestAnimationFrame(step);else{moviendo(false);applyCam();}};anim=requestAnimationFrame(step);}
function boxOf(ids){let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;for(const id of ids){if(!L[id])continue;const s=(nodes[id]?nodes[id].s:50)/2+22;x1=Math.min(x1,L[id].x-s);x2=Math.max(x2,L[id].x+s);y1=Math.min(y1,L[id].y-s);y2=Math.max(y2,L[id].y+s+22);}return{x1,y1,x2,y2};}
function fitAll(){goTo(camBox({x1:0,y1:0,x2:W,y2:H},10),300);}
function focusSel(){
  if(!state.selected.length)return fitAll();
  const allAff=computeAllAffected();
  goTo(camBox(boxOf([...state.selected,...allAff.keys()]),95));
}
function flash(id){const n=nodes[id];if(!n)return;n.g.classList.add('flash');setTimeout(()=>n.g.classList.remove('flash'),1900);}
const R0={left:0,top:0};/* #map es fijo a pantalla completa; durante un gesto su rectángulo va transformado */
function toWorld(cx,cy){const r=R0;return{x:cam.cx+(cx-r.left-vw()/2)/cam.k,y:cam.cy+(cy-r.top-vh()/2)/cam.k};}
function zoomAt(f,cx,cy){const w=toWorld(cx,cy),k=clampK(cam.k*f),r=R0;cam.k=k;cam.cx=w.x-(cx-r.left-vw()/2)/k;cam.cy=w.y-(cy-r.top-vh()/2)/k;moviendo(true);camPinta();moviendo(false);}

const EDIT_GROUPS={
  t2:id=>/^F\d+$/.test(id),
  carga:id=>/^E/.test(id),
  manto:id=>/^G[2-9]$/.test(id),
  recinto:id=>id==='G1',
  norte:id=>/^(11|12|13|15|17|19|20|22|24)$/.test(id),
  espin_norte:id=>{const n=/^\d+$/.test(id)?+id:null;return n!==null&&n>=26&&n<=61;},
  rem_norte:id=>{const n=/^\d+$/.test(id)?+id:null;return n!==null&&n>=62&&n<=68;},
  sur:id=>{const n=/^\d+$/.test(id)?+id:null;return n!==null&&n>=71&&n<=89;},
  rem_sur:id=>{const n=/^\d+$/.test(id)?+id:null;return n!==null&&n>=101&&n<=107;}
};
function groupMembersFor(id){
  if(!state.edit||state.editMode!=='group')return id?[id]:[];
  const pred=EDIT_GROUPS[state.editGroup];
  if(pred&&id&&pred(id))return IDS.filter(x=>L[x]&&pred(x));
  return IDS.filter(x=>L[x]&&pred&&pred(x));
}
function syncEditGroupHighlight(){
  for(const id in nodes){
    const hl=state.edit&&state.editMode==='group'&&EDIT_GROUPS[state.editGroup]&&EDIT_GROUPS[state.editGroup](id);
    nodes[id].g.classList.toggle('grp-member',!!hl);
  }
  const hint=$('editHint');
  if(hint){
    const lbl=$('editGroupSelect').selectedOptions[0]?.textContent||'grupo';
    hint.textContent=state.editMode==='group'
      ?`Arrastra cualquier PSN o el lienzo para mover todo: ${lbl}`
      :'Arrastra una PSN para moverla';
  }
}

const ptrs=new Map();let down=null,dragNodes=null,pinch=null;
svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});cancelAnimationFrame(anim);
 if(ptrs.size===1){
   const t=e.target.closest&&e.target.closest('.pos');
   const hitId=t?t.dataset.id:null;
   const zt=e.target.closest&&e.target.closest('.zone');down={x:e.clientX,y:e.clientY,id:hitId,zone:zt?zt.dataset.group:null,moved:false};
   if(state.edit){
     if(state.editMode==='single'&&hitId)dragNodes=[hitId];
     else if(state.editMode==='group'){
       const pred=EDIT_GROUPS[state.editGroup];
       if(hitId&&pred&&!pred(hitId)){
         for(const gKey in EDIT_GROUPS){
           if(EDIT_GROUPS[gKey](hitId)){
             state.editGroup=gKey;
             $('editGroupSelect').value=gKey;
             syncEditGroupHighlight();
             break;
           }
         }
       }
       dragNodes=groupMembersFor(hitId);
     }else dragNodes=null;
   }else dragNodes=null;
 }
 else{if(down)down.moved=true;dragNodes=null;const [a,b]=[...ptrs.values()],mx=(a.x+b.x)/2,my=(a.y+b.y)/2;pinch={d:Math.hypot(a.x-b.x,a.y-b.y),k:cam.k,w:toWorld(mx,my)};}});
svg.addEventListener('pointermove',e=>{const pr=ptrs.get(e.pointerId);if(!pr)return;const dx=e.clientX-pr.x,dy=e.clientY-pr.y;pr.x=e.clientX;pr.y=e.clientY;
 if(ptrs.size===1&&down){if(!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)down.moved=true;if(down.moved){if(dragNodes&&dragNodes.length){const wdx=dx/cam.k,wdy=dy/cam.k;for(const nid of dragNodes){L[nid].x+=wdx;L[nid].y+=wdy;placeNode(nid);}if(state.editMode==='group'){
  const zIdx=ZONES.findIndex(z=>z.key===state.editGroup);
  if(zIdx>=0){ZONES[zIdx].x+=wdx;ZONES[zIdx].y+=wdy;if(window.__placeZone)window.__placeZone(zIdx);}
  for(let i=0;i<BLDS.length;i++){
    if(BLDS[i].key===state.editGroup){BLDS[i].x+=wdx;BLDS[i].y+=wdy;if(window.__placeAllBlds)window.__placeAllBlds();}
  }
}renderMap();}else{cam.cx-=dx/cam.k;cam.cy-=dy/cam.k;moviendo(true);camPinta();}}}
 else if(ptrs.size===2&&pinch){const [a,b]=[...ptrs.values()],mx=(a.x+b.x)/2,my=(a.y+b.y)/2,r=R0;cam.k=clampK(pinch.k*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d);cam.cx=pinch.w.x-(mx-r.left-vw()/2)/cam.k;cam.cy=pinch.w.y-(my-r.top-vh()/2)/cam.k;moviendo(true);camPinta();}});
function endPtr(e,cancel){
  if(ptrs.size===1&&down&&!down.moved&&down.id&&!cancel){
    handleNodeTap(down.id);
  }else if(ptrs.size===1&&down&&!down.moved&&!down.id&&down.zone&&!state.edit&&cam.k<.3&&!cancel){
    gotoSector(down.zone);
  }else if(ptrs.size===1&&down&&!down.moved&&!down.id&&state.open&&!cancel){
    setOpen(false);
  }
  ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!ptrs.size){if(dragNodes)saveLayout();down=null;dragNodes=null;moviendo(false);applyCam();}
}
svg.addEventListener('pointerup',e=>endPtr(e,false));svg.addEventListener('pointercancel',e=>endPtr(e,true));
svg.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY);},{passive:false});

