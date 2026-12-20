/* ===== v82: arranque de cada página ===== */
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
