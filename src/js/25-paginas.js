/* ===== v82: arranque de cada página ===== */
/* v86: el botón «Menú» abre y cierra la lista de secciones */
{
  const row=$('modoRow'),tog=$('modoTog');
  /* v91: al abrir, el desplegable se acomoda para no salirse de la pantalla (izquierda o derecha) */
  const ubica=()=>{const l=$('modoLista');if(!l)return;l.style.left='';l.style.right='';l.style.maxHeight='';
    l.style.maxHeight=Math.max(160,innerHeight-l.getBoundingClientRect().top-8)+'px';
    if(row.classList.contains('menu-abajo')&&PAGINA!=='term'){l.style.maxHeight=Math.max(160,tog.getBoundingClientRect().top-16)+'px';return;}
    const r=l.getBoundingClientRect(),m=8;
    if(r.right>innerWidth-m){l.style.left='auto';l.style.right='0';}
    const r2=l.getBoundingClientRect();if(r2.left<m){l.style.right='auto';l.style.left='0';}};
  const abre=on=>{row.classList.toggle('abierto',on);tog.setAttribute('aria-expanded',on?'true':'false');if(on)ubica();};
  tog.onclick=e=>{e.stopPropagation();abre(!row.classList.contains('abierto'));};
  document.querySelectorAll('#modoLista button').forEach(b=>b.addEventListener('click',()=>abre(false)));
  document.addEventListener('pointerdown',e=>{if(!row.contains(e.target))abre(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')abre(false);});
  const a=tog.querySelector('.mact');if(a&&PAGINA)a.textContent=' · '+PAG_NOM[PAGINA];
}
if(PAGINA){
  document.body.classList.add('pag-'+PAGINA);if(EN_PLAT)document.body.classList.add('pag-plat');
  /* v89: Edición es solo para la visual del mapa (personal que desarrolla la aplicación).
     Arriba quedan el botón «🏠 Menú de inicio» y los botones de «Zoom y vista», que reemplazan
     al buscador, los filtros y las demás herramientas.  Capas, Ajustes y la Guía se suman ahí. */
  if(PAGINA==='edit'){
    const td=$('toolsDock'),tm=$('toolsMenu'),hud=document.querySelector('.hud');
    if(td)td.classList.add('open');
    if(tm&&hud){
      [['openLayers','🗂','Capas','Fondo del mapa y qué mostrar'],['openCfg','⚙️','Ajustes','Vista, fluidez y controles en pantalla'],['__guia','ⓘ','Guía','Cómo usar Edición del mapa']]
        .forEach(([id,ic,l,t])=>{const b=document.createElement('button');b.type='button';b.id='ed-'+id.replace(/_/g,'');
          b.dataset.label=l;b.title=t;b.setAttribute('aria-label',t);b.textContent=ic;
          b.onclick=()=>{if(id==='__guia'){if(window.__guia)window.__guia.abre();}else $(id).click();};tm.append(b);});
      tm.classList.add('ed-barra');hud.append(tm);
    }
    const tog=$('modoTog');tog.innerHTML='🏠 Menú de inicio';tog.title='Volver al menú de inicio';tog.removeAttribute('aria-haspopup');
    tog.onclick=e=>{e.stopPropagation();irPagina('inicio');};
  }
  document.title='El Dorado · '+PAG_NOM[PAGINA]+' (PSN)';
  const cb=document.querySelector('#cfgPanel .lp-head b');
  if(cb)cb.textContent='⚙️ Ajustes de '+PAG_NOM[PAGINA];
  /* lo que pide otra página al entrar: #semana, #per=N (línea) o #periodo (ocupación) */
  const h=decodeURIComponent((location.hash||'').slice(1));
  if(h)setTimeout(()=>{
    try{
      if(PAGINA==='linea'&&h==='semana'){openLinPanel(true);linFuente('semana');}
      else if(PAGINA==='linea'&&h==='hoy'){openLinPanel(true);linFuente('hoy');}
      else if(PAGINA==='linea'&&/^per=\d+$/.test(h)){PERD=perConstruye();if(PERD)perALinea(+h.slice(4));}
      else if(PAGINA==='ocu'&&h==='periodo'){openOcuPanel(true);$('perBox').open=true;perActualiza(true);}
    }catch(e){}
    try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  },700);
}
