/* ===================== v185: RESTRICCIONES DEL OPERADOR (ventana) =====================
   «🚧 Restricciones propias» en el Menú de cada sección, en el menú de inicio y con restricciones/#propias (window.__oper.abre()).
   Es la misma lista de los mantenimientos (.mant-in, 30-mantenimientos.js) con la carga desde Excel y todos los alcances (30b).
   Cambiarlas pide la clave de edición (52-clave.js); verlas, no. */
if(PAGINA&&!window.SOLO_INFORME&&!window.SOLO_NOTAM)window.__oper=(function(){
  let dl=null,v0=0;
  function arma(){
    dl=document.createElement('dialog');dl.id='opDlg';dl.className='cg';dl.setAttribute('aria-labelledby','opT');
    dl.innerHTML='<div class="cg-cab"><h2 id="opT">🚧 Restricciones del operador</h2><button type="button" id="opX" aria-label="Cerrar">✕</button></div><div class="cg-cu">'+
      '<p class="op-in">Cierra o limita PSN, salas, calles de rodaje, spots, módulos de migración, filtros de seguridad u otra parte de la terminal. Cada una se prende y se apaga aparte, o todas a la vez.</p>'+
      '<div class="op-arch"><button type="button" id="opSube">📂 Subir desde Excel</button><a href="../restricciones/plantilla-restricciones.xlsx" download>Descargar la plantilla</a></div>'+
      '<div class="mant-in"></div></div>';
    document.body.append(dl);
    dl.querySelector('#opX').onclick=()=>dl.close();
    dl.querySelector('#opSube').onclick=()=>{dl.close();__cargar.abre();};
    /* «Ver» lleva al mapa: se quita la ventana de encima */
    dl.addEventListener('click',e=>{if(e.target.closest('[data-a=ver]'))dl.close();});
    for(const k of ['keydown','keyup'])dl.addEventListener(k,e=>e.stopPropagation());
    /* la simulación y «Varias» arman el día al entrar: se abren otra vez con los cierres nuevos */
    dl.addEventListener('close',()=>{MANT_FORM=null;if(MANT_VER!==v0&&EN_PLAT){history.replaceState(null,'',location.pathname);location.reload();}});
  }
  function abre(){if(!dl)arma();v0=MANT_VER;mantRender();if(!dl.open)dl.showModal();}
  /* ---------- botón en el Menú ---------- */
  const l=$('modoLista'),c=$('cgAbre');
  if(l&&PAGINA!=='edit'){const b=document.createElement('button');b.type='button';b.id='opAbre';b.setAttribute('role','menuitem');b.title='Cerrar o limitar PSN, salas, calles, spots o partes de la terminal';
    b.innerHTML='🚧<span class="mlbl"> Restricciones propias</span>';b.onclick=()=>{$('modoRow').classList.remove('abierto');$('modoTog').setAttribute('aria-expanded','false');abre();};
    if(c)c.after(b);else l.insertBefore(b,l.firstChild);}
  /* ---------- en el mapa de Restricciones ---------- */
  if(PAGINA==='restr'){
    const g=S('g',{id:'g-oper'});$('g-ocu').after(g);
    const pinta=()=>{g.replaceChildren();try{mantPinta(g);}catch(e){}},_rm=renderMap;
    renderMap=function(){const r=_rm.apply(this,arguments);pinta();return r;};pinta();}
  /* ---------- los NOTAM también cierran PSN: si cambia la lista, se rehace lo que dependa ---------- */
  const mira=f=>(...a)=>{const x=mantNotam(),r=f(...a);const y=mantNotam();if(x||y)mantRehace();else mantRender();return r;};
  for(const k of ['guarda','quita','ubica'])NOTAM[k]=mira(NOTAM[k]);
  const tr=NOTAM.trae;NOTAM.trae=async()=>{const x=mantNotam(),r=await tr();if(r==='nueva'&&(x||mantNotam()))mantRehace();return r;};
  if(mantNotam())setTimeout(mantRehace,0); /* lo que se dibujó antes de leer los NOTAM */
  ROPER.escribe();
  if(location.hash==='#propias'){setTimeout(()=>{try{window.__guia&&__guia.cierra();}catch(e){}history.replaceState(null,'',location.pathname);abre();},0);}
  return{abre,get dl(){return dl;}};
})();
