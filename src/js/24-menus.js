/* ===== v77: un menú encima del otro sin perder lo que había =====
   Capas, Ocupación, Línea del tiempo y Lista de PSN se abren en el mismo sitio. Antes, el que
   se abría quedaba debajo o tapaba al otro según el orden de la página, y parecía que la
   información se había perdido. Ahora el último que se abre queda al frente, los de abajo se
   esconden sin cerrarse, y al cerrar el de arriba vuelve a verse el anterior tal como estaba. */
const MENUS={layersPanel:'openLayers',ocuPanel:'openOcuPanel',linPanel:'openLinPanel',psnPanel:'openPsnPanel',cfgPanel:'openCfg'};
const MENU_BTN={layersPanel:'openLayers',ocuPanel:'openOcu',linPanel:'openLin',psnPanel:'openPsn',cfgPanel:'openCfg'};
let MENU_PILA=[];
function menusPinta(){
  MENU_PILA=MENU_PILA.filter(id=>$(id)&&$(id).classList.contains('open'));
  for(const id in MENUS){const p=$(id);if(p&&p.classList.contains('open')&&!MENU_PILA.includes(id))MENU_PILA.unshift(id);}
  const arriba=MENU_PILA[MENU_PILA.length-1];
  for(const id in MENUS){const p=$(id);if(p)p.classList.toggle('debajo',MENU_PILA.includes(id)&&id!==arriba);}
}
for(const id in MENUS){
  const nom=MENUS[id],f0=window[nom];
  if(typeof f0!=='function')continue;
  window[nom]=function(open,...r){
    const out=f0.call(this,open,...r);
    MENU_PILA=MENU_PILA.filter(x=>x!==id);if(open)MENU_PILA.push(id);
    menusPinta();
    if(!open&&id!=='layersPanel'&&id!=='cfgPanel'){try{linDock();}catch(e){}}
    return out;
  };
  /* el botón de un menú que está abierto pero tapado lo trae al frente en vez de cerrarlo */
  const b=$(MENU_BTN[id]);
  if(b){const c0=b.onclick;b.onclick=function(ev){
    const p=$(id);
    if(p&&p.classList.contains('debajo')){MENU_PILA=MENU_PILA.filter(x=>x!==id);MENU_PILA.push(id);menusPinta();try{linDock();}catch(e){}return;}
    return c0&&c0.call(this,ev);
  };}
}
menusPinta();
