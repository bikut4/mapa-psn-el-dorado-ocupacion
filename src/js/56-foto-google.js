/* ===== v173: la foto más reciente de Google, en una ventana =====
   En la foto aérea del mapa (IDECA 2025) las PSN 62-68 están en obra; la de Google (11 jun 2026) ya las
   muestra terminadas. Google deja incrustar su mapa en una página, pero no guardar, calcar ni copiar la
   imagen: por eso va en un marco aparte, tal como él lo entrega y con sus créditos. No lo tapes, no lo
   recortes ni lo pongas de fondo del mapa. Usa la misma dirección que da Google en «Compartir → Insertar
   un mapa». No se carga nada de Google hasta que se abre la ventana, y al cerrarla se quita. */
(()=>{
  const DE='65';   /* sin PSN elegida se abre en la mitad de las 62-68 */
  let w=null,mapa=null,antes=null;
  const orden=()=>Object.keys(GEO.pos).filter(id=>P[id]).sort(_natCmp);
  function dir(id){
    const o=GEO.pos[id],q=w2ll(o.x,o.y);
    return'https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d260!2d'+q.lon.toFixed(6)+'!3d'+q.lat.toFixed(6)+
      '!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e1!3m2!1ses!2sco';
  }
  const enMaps=id=>{const o=GEO.pos[id],q=w2ll(o.x,o.y);
    return'https://www.google.com/maps/@?api=1&map_action=map&center='+q.lat.toFixed(6)+'%2C'+q.lon.toFixed(6)+'&zoom=20&basemap=satellite';};
  function arma(){
    w=document.createElement('div');w.id='fgWin';w.className='fg-win';w.hidden=true;
    w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label','Foto de Google');
    w.innerHTML=`<div class="fg-caja"><div class="fg-h"><b>Foto de Google</b>
      <label>PSN <select id="fgPsn" aria-label="PSN que se ve en la foto"></select></label>
      <button type="button" class="lp-x" id="fgX" aria-label="Cerrar">✕</button></div>
      <div class="fg-m" id="fgM"></div>
      <div class="fg-p"><span id="fgTxt"></span><a id="fgAbre" target="_blank" rel="noopener">Abrir en Google Maps</a></div></div>`;
    document.body.appendChild(w);
    $('fgPsn').innerHTML=orden().map(id=>`<option value="${esc(id)}">${esc(id)}</option>`).join('');
    $('fgPsn').onchange=e=>pinta(e.target.value);
    $('fgX').onclick=cierra;
    w.addEventListener('click',e=>{if(e.target===w)cierra();});
    addEventListener('online',()=>{if(!w.hidden)pinta($('fgPsn').value);});
  }
  function pinta(id){
    $('fgAbre').href=enMaps(id);
    $('fgTxt').textContent=/^6[2-8]$/.test(id)
      ?'Plataforma 62–68 terminada: foto del 11 de junio de 2026. El norte va arriba.'
      :'El norte va arriba. La fecha de la foto cambia según la zona.';
    const m=$('fgM');m.textContent='';mapa=null;
    if(navigator.onLine===false){m.textContent='Sin internet no se puede ver la foto de Google.';return;}
    /* el marco se crea de nuevo: así cambiar de PSN no llena el botón «atrás» */
    mapa=document.createElement('iframe');mapa.title='Mapa de Google en la PSN '+id;mapa.allowFullscreen=true;
    mapa.referrerPolicy='strict-origin-when-cross-origin';mapa.src=dir(id);m.appendChild(mapa);
  }
  function abre(id){
    if(!w)arma();
    if(!GEO.pos[id]||!P[id])id=[popId,...[...state.selected].reverse()].find(x=>x&&GEO.pos[x]&&P[x])||DE;
    antes=document.activeElement;w.hidden=false;$('fgPsn').value=id;pinta(id);$('fgX').focus();
  }
  function cierra(){
    if(!w||w.hidden)return;
    w.hidden=true;$('fgM').textContent='';mapa=null;
    try{antes&&antes.focus({preventScroll:true});}catch(e){}
  }
  addEventListener('keydown',e=>{if(e.key==='Escape'&&w&&!w.hidden){e.stopImmediatePropagation();cierra();}},true);
  window.__fotoGoogle={abre,cierra,dir};
  /* en Capas, debajo de los fondos */
  const n=$('bgNota');
  if(n){const b=document.createElement('button');b.type='button';b.className='lp-cfg';b.id='fgCapas';
    b.innerHTML='Ver la foto más reciente de Google <small>se abre en una ventana y necesita internet</small>';
    b.onclick=()=>abre();n.after(b);}
  /* en la tarjeta de cada PSN */
  const sp=showPop;showPop=function(id){
    sp(id);
    const k=document.querySelector('#psnPop.on .pp-kv');
    if(!k||popId!==id||!GEO.pos[id])return;
    const b=document.createElement('button');b.type='button';b.className='pp-foto';b.textContent='Foto de Google';
    b.onclick=()=>abre(id);k.after(b);placePop();
  };
})();
