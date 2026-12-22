/* ===== tarjeta flotante al elegir una PSN (computador) ===== */
const ESCRITORIO=(()=>{try{return matchMedia('(pointer:fine)').matches&&innerWidth>=820;}catch(e){return false;}})();
function aeronavesComunes(id){
  const p=P[id];if(!p)return[];
  const ok=[];
  for(const g of (p.groups||[]))for(const m of (DATA.models[g]||[])){
    const c=catOf(m);
    if(CATS.indexOf(c)<CATS.indexOf(p.min)||CATS.indexOf(c)>CATS.indexOf(p.max))continue;
    if(physBanned(id,m))continue;
    ok.push(m);
  }
  const vistos={};
  for(const a of (OCU.aeronaves||[]).concat(OCU.aterrizajes||[]))
    if(a.modelo)vistos[a.modelo]=(vistos[a.modelo]||0)+1;
  const zonas=[];
  for(const z in FZONES)if(z!=='todas'&&FZONES[z].f(id))zonas.push(z);
  const puntaje={};
  BOG_AIRLINES.forEach((al,i)=>{
    if(!al.zones||!al.zones.some(z=>zonas.includes(z)))return;
    const peso=Math.max(1,40-i);
    for(const m of (al.models||[]))puntaje[m]=(puntaje[m]||0)+peso;
  });
  const uniq=[...new Set(ok)];
  uniq.sort((a,b)=>((vistos[b]||0)*60+(puntaje[b]||0))-((vistos[a]||0)*60+(puntaje[a]||0))||a.localeCompare(b));
  return uniq.slice(0,8).map(m=>({m,cat:catOf(m),visto:!!vistos[m]}));
}
let popId=null;
/* v92: la tarjeta también sale en teléfono y tablet.  'pc' = flota junto a la PSN (mouse);
   'flota' = tablet o teléfono horizontal: flota igual, con botones grandes para el dedo;
   'hoja' = teléfono: va abajo (a lo ancho en vertical, a la izquierda en horizontal) y se cierra
   deslizándola hacia abajo.  En teléfono y tablet la hoja de resultados se esconde mientras está. */
function popTipo(){
  if(HUDV.__pop===false)return null;
  if(ESCRITORIO||(matchMedia('(pointer:fine)').matches&&innerWidth>=820))return 'pc';
  if(innerWidth>=760&&innerHeight>=500)return 'flota';
  return 'hoja';
}
function popTactil(){const t=popTipo();return !!t&&t!=='pc';}
function hidePop(manual){if(manual&&popId)POPNO=popId;popId=null;$('psnPop').classList.remove('on','pp-hoja','pp-tactil');}
const CAT_CORTO={B:'pequeño',C:'mediano',D:'med-grande',E:'grande',F:'súper'};
function sugeridas(id,cat,n){
  return aeronavesComunes(id).filter(x=>x.cat===cat).slice(0,n||3);
}
function showPop(id){
  const tipo=popTipo();
  if(!tipo||!P[id]){hidePop();return;}
  const nueva=popId!==id;
  popId=id;
  const p=P[id],si=getSalaInfo(id),el=$('psnPop');
  const aff=computeAffectedFor(id,state.model,state.cat);
  let nb=0,nl=0;for(const [,e2] of aff)e2.kind==='blocked'?nb++:nl++;
  const rem=isRemotePos(id),car=/^E/.test(id);
  const cats=CATS.filter(c=>CATS.indexOf(c)>=CATS.indexOf(p.min)&&CATS.indexOf(c)<=CATS.indexOf(p.max));
  const sel=catAsumida(id);
  const sug=sel?sugeridas(id,sel,3):[];
  const asum=!state.model&&!state.cat&&!state.scenarioAssign[id];
  el.innerHTML=`<div class="pp-h"><span class="pp-n${rem?' rem':car?' car':''}">${esc(id)}</span>
      <span class="pp-t"><b>${esc(si.shortTag||'')}</b><small>${esc((si.sala||'').split(' · ')[0])}</small></span>
      <button class="pp-x" id="ppX" aria-label="Cerrar">✕</button></div>
    <div class="pp-cats" id="ppCats">${cats.map(c=>`<button data-c="${c}" class="${sel===c?'on':''}" title="Tamaño ${c}">${c}<small>${CAT_CORTO[c]}</small></button>`).join('')}</div>
    ${sug.length?`<div class="pp-ms" id="ppMs">${sug.map(x=>`<button data-m="${esc(x.m)}" class="${state.model===x.m?'on':''}">${esc(x.m)}${x.visto?'<small>✓ hoy</small>':''}</button>`).join('')}</div>`:''}
    <div class="pp-kv">${nb?`<span class="bad">cierra ${nb}</span>`:''}${nl?`<span class="warn">limita ${nl}</span>`:''}${!nb&&!nl?'<span class="ok">libre</span>':''}${asum?'<span>asumido</span>':''}${tipo==='pc'?'<span class="go" id="ppDet">detalle ›</span>':''}</div>
    ${INGR.html(id,sel,new Set(state.selected))}
    ${tipo!=='pc'?`<div class="pp-act"><button class="pri" id="ppDet">⚠ Qué bloquea</button><button id="ppAv">✈ Mi avión</button><button id="ppQuita" title="Quitar esta PSN">Quitar</button></div>`:''}`;
  if(tipo==='hoja')el.insertAdjacentHTML('afterbegin','<div class="pp-grab" aria-hidden="true"></div>');
  el.classList.add('on');
  el.classList.toggle('pp-hoja',tipo==='hoja');
  el.classList.toggle('pp-tactil',tipo!=='pc');
  $('ppX').onclick=()=>hidePop(true);
  const abreHoja=t=>{hidePop(true);setDockVisible(true);setTab(t,false);setOpen(true);};
  $('ppDet').onclick=()=>abreHoja('res');
  if($('ppAv'))$('ppAv').onclick=()=>abreHoja('air');
  if($('ppQuita'))$('ppQuita').onclick=()=>{hidePop();removeSelected(id);};
  if(tipo!=='pc'&&state.dockVisible)setDockVisible(false);
  el.querySelectorAll('#ppCats button').forEach(b=>b.onclick=()=>{
    state.cat=b.dataset.c;state.model=null;render();
  });
  el.querySelectorAll('#ppMs button').forEach(b=>b.onclick=()=>{
    if(state.model===b.dataset.m){state.model=null;state.cat=sel;}
    else{state.model=b.dataset.m;state.cat=null;}
    render();
  });
  placePop();
  if(nueva&&tipo==='hoja')popAVista(id);
}
/* v92: en teléfono, si la tarjeta de abajo o la barra de arriba tapan la PSN, el mapa se corre un poco */
function popAVista(id){
  const p=L[id];if(!p)return;
  const el=$('psnPop'),hud=document.querySelector('.hud');
  const hr=hud?hud.getBoundingClientRect():null; /* en horizontal la barra va al lado y no tapa */
  const arriba=(hr&&hr.left<innerWidth/2?hr.bottom:0)+20, abajo=innerHeight-(el.offsetHeight||200)-24;
  const y=(p.y-cam.cy)*cam.k+vh()/2, r=((nodes[id]?nodes[id].s/2:22)+18)*cam.k; /* el avión y su número */
  if(y-r>=arriba&&y+r<=abajo||abajo<=arriba)return;
  const ty=(arriba+abajo)/2;
  goTo({cx:cam.cx,cy:p.y-(ty-vh()/2)/cam.k,k:cam.k},300);
}
function placePop(){
  if(!popId)return;
  const el=$('psnPop'),p=L[popId],n=nodes[popId];
  if(el.classList.contains('pp-hoja')){el.style.left=el.style.top='';return;} /* va fija abajo (CSS) */
  if(!p){hidePop();return;}
  const x=(p.x-cam.cx)*cam.k+vw()/2, y=(p.y-cam.cy)*cam.k+vh()/2;
  const r=((n?n.s/2:22)+16)*cam.k;
  const w=el.offsetWidth||252,h=el.offsetHeight||190;
  let left=x-w/2, top=y-r-h, abajo=false;
  if(top<8){top=y+r;abajo=true;}
  if(top+h>innerHeight-8)top=Math.max(8,innerHeight-h-8);
  left=Math.max(8,Math.min(innerWidth-w-8,left));
  el.classList.toggle('abajo',abajo);
  el.style.setProperty('--ax',Math.max(14,Math.min(w-14,x-left))+'px');
  el.style.left=left+'px';el.style.top=top+'px';
}
const _ac46=applyCam;applyCam=function(){_ac46();placePop();};
/* v49: un clic fuera de la tarjeta la cierra.  v92: solo un toque; arrastrar el mapa no la cierra */
let _popDown=null;
addEventListener('pointerdown',e=>{_popDown=popId?{x:e.clientX,y:e.clientY}:null;},true);
addEventListener('pointerup',e=>{
  const d=_popDown;_popDown=null;
  if(!popId||!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>8)return;
  const el=$('psnPop');
  if(el&&(el===e.target||el.contains(e.target)))return;
  hidePop(true);
},true);
/* v92: la tarjeta de abajo (teléfono) se cierra deslizándola hacia abajo */
(()=>{const el=$('psnPop');let y0=null;
  el.addEventListener('pointerdown',e=>{if(el.classList.contains('pp-hoja')&&!e.target.closest('button'))y0=e.clientY;});
  el.addEventListener('pointermove',e=>{if(y0!==null){const d=Math.max(0,e.clientY-y0);el.style.transform=d?'translateY('+d+'px)':'';}});
  const fin=e=>{if(y0===null)return;const d=e.clientY-y0;y0=null;el.style.transform='';if(d>45)hidePop(true);};
  el.addEventListener('pointerup',fin);el.addEventListener('pointercancel',fin);
})();
/* v92: si se abre la hoja de resultados en teléfono o tablet, la tarjeta de abajo se quita para no tapar */
const _sdv92=setDockVisible;setDockVisible=function(v){if(v&&popId&&$('psnPop').classList.contains('pp-tactil'))hidePop(true);return _sdv92(v);};
/* v72: panel propio de la línea del tiempo */
function openLinPanel(open){
  const p=$('linPanel');if(!p)return;
  if(open){p.style.top=hudTop();LAY.ocu=true;applyLayers();}
  p.classList.toggle('open',open);
  if(open&&typeof LIN!=='undefined'&&!LIN.on)linAbrir(true,true);
  linDock();
  if(open&&LIN_PC()){
    setTimeout(()=>{
      const ids=LIN.on?[...linEn(LIN.i).keys()].filter(id=>L[id]):[];
      if(ids.length)goTo(camBox(boxOf(ids),90),420);else fitAll();
    },60);
  }
}
function openOcuPanel(open){
  const p=$('ocuPanel');
  if(open){p.style.top=hudTop();LAY.ocu=true;applyLayers();renderOcu();render();}
  p.classList.toggle('open',open);syncDock();
  linDock();
  if(LIN_PC()){
    setTimeout(()=>{
      const ids=LIN.on?[...linEn(LIN.i).keys()].filter(id=>L[id]):state.selected.filter(id=>L[id]);
      if(ids.length)goTo(camBox(boxOf(ids),90),420);else fitAll();
    },60);
  }
}
$('openOcu').onclick=()=>openOcuPanel(!$('ocuPanel').classList.contains('open'));
$('openLin').onclick=()=>openLinPanel(!$('linPanel').classList.contains('open'));
$('linPanelClose').onclick=()=>openLinPanel(false);
$('ocuClose').onclick=()=>openOcuPanel(false);
$('ocuRef').onclick=async()=>{
  const b=$('ocuRef');b.disabled=true;b.textContent='Buscando…';
  try{
    const r=await fetch(OCU_URL+'?t='+Date.now(),{cache:'no-store'});
    if(!r.ok)throw new Error('HTTP '+r.status);
    const j=await r.json();
    if(!j||!Array.isArray(j.aeronaves))throw new Error('archivo inesperado');
    const nuevo=(j.adsb_epoch||0)>(OCU.adsb_epoch||0);
    OCU=j;
    try{const rh=await fetch(OCU_URL.replace('ocupacion.json','historico.json')+'?t='+Date.now(),{cache:'no-store'});
      if(rh.ok){const jh=await rh.json();if(jh&&jh.horas){HIST=jh;histSel=null;LIN.stays=null;LIN.blkCache=new Map();if(LIN.on){linArma();linPintaStrip();linTicks();$('linRange').max=LIN.n-1;linIr(Math.min(LIN.i,LIN.n-1));}}}}catch(e){}
    renderOcu();render();
    toast(nuevo?'Datos actualizados: '+(j.adsb_hora_local||''):'Ya tenías la versión más reciente.');
  }catch(e){toast('No se pudo actualizar ('+e.message+'). Se mantiene la última foto.',true);}
  b.disabled=false;b.textContent='↻ Buscar datos más recientes';
};

