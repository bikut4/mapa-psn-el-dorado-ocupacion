/* ===== v82: una página por sección =====
   El armado (tools/build.py) pone aquí qué página es: 'restr', 'ocu', 'linea', 'edit', (v99) 'vivo' (v121) 'plat', (v133) 'notam', (v154) 'sim' o (v160) 'term'.
   'edit' es la página de edición del mapa: la única con el menú «Zoom y vista» y los editores.
   Cada página guarda sus propios ajustes de pantalla: las claves de AJ_PAG se guardan con
   «@página» al final.  Los datos (reglas, posiciones, sugeridas, periodo) se comparten. */
(function(){var a=document.getElementById('sinApp');if(a)a.remove();})(); /* v122: la aplicación sí corre */
var PAGINA='/*%PAGINA%*/';
var EN_PLAT=PAGINA==='plat'||PAGINA==='sim'; /* v154: la simulación 3D usa el mismo motor de Plataforma (45, 45c, 48, 48b) */
var PAG_DIR={inicio:'',restr:'restricciones',ocu:'ocupacion',linea:'linea-del-tiempo',edit:'edicion',vivo:'tiempo-real',plat:'plataforma',sim:'simulacion',term:'terminal',notam:'notam',turno:'turno',guia:'guia'}; /* v151: turno/ es una aplicación aparte (src/turno/), no una sección con mapa */
var PAG_NOM={restr:'Restricciones',ocu:'Ocupación',linea:'Línea del tiempo',edit:'Edición del mapa',vivo:'Operación en tiempo real',plat:'Plataforma y spots',sim:'Simulación 3D y X-Plane',term:'Interior de la terminal',notam:'NOTAM del aeropuerto'};
/* v96: la apariencia (psn_v62_ap), los tamaños de la línea (psn_v55_tam) y claro/oscuro ya no son de cada
   página: se eligen en el menú de inicio (o con el botón 🌙) y valen para todas. */
var AJ_PAG={'psn_v29_prefs':1,'psn_v41_hud':1};
(function(){
  if(!PAG_NOM[PAGINA]){PAGINA='';return;}
  try{
    var S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem;
    var k=function(x){return AJ_PAG[x]?x+'@'+PAGINA:x;};
    /* la primera vez cada página arranca con los ajustes que ya se tenían */
    for(var x in AJ_PAG){if(g.call(localStorage,x+'@'+PAGINA)===null){var v=g.call(localStorage,x);if(v!==null)s.call(localStorage,x+'@'+PAGINA,v);}}
    S.getItem=function(x){return g.call(this,k(x));};
    S.setItem=function(x,v){return s.call(this,k(x),v);};
    S.removeItem=function(x){return r.call(this,k(x));};
  }catch(e){}
})();
/* Lleva a otra página (o al menú de inicio).  Con file:// hay que nombrar el index.html. */
/* v87: las dos herramientas de afuera se abren en la misma pestaña */
var PAG_EXT={swing:'https://bikut4.github.io/mapa-psn-el-dorado/swing-gate/',estudio:'https://bikut4.github.io/restricciones-psn-el-dorado/dist/app/'};
function irPagina(m,hash){
  if(PAG_EXT[m]){location.href=PAG_EXT[m];return;}
  var d=PAG_DIR[m];if(d===undefined)return;
  var f=location.protocol==='file:';
  location.href='../'+(d?d+'/':'')+(f?'index.html':'')+(hash?'#'+hash:'');
}
