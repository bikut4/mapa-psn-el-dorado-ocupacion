/* ===== v140: qué pide la clave de edición (src/clave.js) =====
   Va de penúltimo, cuando ya existen todos los botones.  Libres: consultar, apariencia, simulaciones,
   mantenimientos, NOTAM y tablero de salidas.  Si agregas algo que cambie reglas, mapa, spots o
   textos, súmalo aquí. */
if(PAGINA){
  CLAVE.protege('#openRules,#zrules,#rulesEd,#reFormBg','Aquí se cambian las restricciones entre posiciones.','#openRules,#modoLista [data-m=edit],#edTextos');
  CLAVE.protege('#dvAct','Esto reemplaza las reglas y posiciones guardadas en este equipo.');
  CLAVE.protege('#plEd [data-ed],#plEdQuita','Aquí se corrigen los spots de cada posición.');
  CLAVE.protege(['nueva','guarda','todas','on','ed','res','del'].map(k=>'#plReg [data-'+k+']').join(),'Aquí se cambian los límites de calles y spots.');
  if(PAGINA==='edit'){
    CLAVE.pagina('Aquí se cambia la organización del mapa.','../'+(location.protocol==='file:'?'index.html':''));
    const tm=$('toolsMenu');if(tm){const b=document.createElement('button');b.type='button';b.id='edBloquea';b.dataset.label='Bloquear';b.textContent='🔒';b.title='Bloquear la edición';b.setAttribute('aria-label',b.title);b.onclick=()=>CLAVE.bloquea();tm.append(b);}
  }else{
    const l=$('modoLista'),ini=l&&l.querySelector('[data-m="inicio"]');
    if(ini){const b=document.createElement('button');b.type='button';b.id='claveBot';b.setAttribute('role','menuitem');b.innerHTML='<span class="mlbl cl-t"></span>';
      b.addEventListener('click',()=>{$('modoRow').classList.remove('abierto');$('modoTog').setAttribute('aria-expanded','false');});CLAVE.boton(b);ini.before(b);}
  }
}
