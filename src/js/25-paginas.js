/* ===== v82: arranque de cada página ===== */
/* v86: el botón «Menú» abre y cierra la lista de secciones */
{
  const row=$('modoRow'),tog=$('modoTog');
  const abre=on=>{row.classList.toggle('abierto',on);tog.setAttribute('aria-expanded',on?'true':'false');};
  tog.onclick=e=>{e.stopPropagation();abre(!row.classList.contains('abierto'));};
  document.querySelectorAll('#modoLista button').forEach(b=>b.addEventListener('click',()=>abre(false)));
  document.addEventListener('pointerdown',e=>{if(!row.contains(e.target))abre(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')abre(false);});
  const a=tog.querySelector('.mact');if(a&&PAGINA)a.textContent=' · '+PAG_NOM[PAGINA];
}
if(PAGINA){
  document.body.classList.add('pag-'+PAGINA);
  /* en Edición el menú «Zoom y vista» arranca abierto */
  if(PAGINA==='edit'){const td=$('toolsDock');if(td)td.classList.add('open');}
  document.title='El Dorado · '+PAG_NOM[PAGINA]+' (PSN)';
  const cb=document.querySelector('#cfgPanel .lp-head b');
  if(cb)cb.textContent='⚙️ Ajustes de '+PAG_NOM[PAGINA];
  /* lo que pide otra página al entrar: #semana, #per=N (línea) o #periodo (ocupación) */
  const h=decodeURIComponent((location.hash||'').slice(1));
  if(h)setTimeout(()=>{
    try{
      if(PAGINA==='linea'&&h==='semana'){openLinPanel(true);linFuente('semana');}
      else if(PAGINA==='linea'&&/^per=\d+$/.test(h)){PERD=perConstruye();if(PERD)perALinea(+h.slice(4));}
      else if(PAGINA==='ocu'&&h==='periodo'){openOcuPanel(true);$('perBox').open=true;perActualiza(true);}
    }catch(e){}
    try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  },700);
}
