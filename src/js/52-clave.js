/* ===== v140: qué pide la clave de edición (src/clave.js) =====
   Va de penúltimo, cuando ya existen todos los botones.  Pide clave todo lo que
   crea, cambia o quita una restricción o un cierre (v185: y las restricciones del operador, también al cargarlas o quitarlas en 54-cargar.js; v141: también mantenimientos, calles cerradas y la
   ubicación a mano de un NOTAM).  Libres: ver, apariencia, simulaciones, cargar la lista de NOTAM y el
   tablero de salidas.  Si agregas algo que cambie reglas, cierres, mapa, spots o textos, súmalo aquí.
   CLAVE_NIVEL: súbelo aquí y en src/pwa/sw.js si se protege algo nuevo, para que las pestañas que
   quedaron abiertas con la versión anterior se recarguen una vez. */
var CLAVE_NIVEL=3;
if(PAGINA){
  CLAVE.protege('#openRules,#zrules,#rulesEd,#reFormBg','Aquí se cambian las restricciones entre posiciones.','#openRules,#modoLista [data-m=edit],#edTextos');
  CLAVE.protege('#dvAct','Esto reemplaza las reglas y posiciones guardadas en este equipo.');
  CLAVE.protege('#plEd [data-ed],#plEdQuita','Aquí se corrigen los spots de cada posición.','#plEdTit');
  CLAVE.protege(['nueva','guarda','todas','on','ed','res','del'].map(k=>'#plReg [data-'+k+']').join(),'Aquí se cambian los límites de calles y spots.','#plReg [data-nueva]');
  CLAVE.protege('#plCerr [data-cerr]','Aquí se cierran y se abren calles de rodaje.','#plCerrTit');
  CLAVE.protege('.mant-in [data-a]:not([data-a=ver]):not([data-a=no]),.mant-in [data-k],.mant-in [data-alc],.mant-in [data-tm]','Aquí se cierran o se limitan partes del aeropuerto.','.mant-in [data-a=nueva]');
  CLAVE.protege('#ntPanel [data-ubi],#ntPanel [data-ubq]','Ubicar un NOTAM a mano cambia qué queda cerrado o limitado.');
  /* herramientas de Edición: en las demás páginas están escondidas, y aquí cubren una sesión vencida */
  CLAVE.protege('#zmove,#zedit,#resetL,#openShapes,#edBox button,#edBox input,#ed-locales,#locDlg button,#locDlg input,#locDlg select','Aquí se cambia la organización del mapa.');
  if(PAGINA==='edit'){
    CLAVE.pagina('Aquí se cambia la organización del mapa.','../'+(location.protocol==='file:'?'index.html':''));
    const tm=$('toolsMenu');if(tm){const b=document.createElement('button');b.type='button';b.id='edBloquea';b.dataset.label='Bloquear';b.textContent='🔒';b.title='Bloquear la edición';b.setAttribute('aria-label',b.title);b.onclick=()=>CLAVE.bloquea();tm.append(b);}
  }else{
    const l=$('modoLista'),ini=l&&l.querySelector('[data-m="inicio"]');
    if(ini){const b=document.createElement('button');b.type='button';b.id='claveBot';b.setAttribute('role','menuitem');b.innerHTML='<span class="mlbl cl-t"></span>';
      b.addEventListener('click',()=>{$('modoRow').classList.remove('abierto');$('modoTog').setAttribute('aria-expanded','false');});CLAVE.boton(b);ini.before(b);}
  }
}
