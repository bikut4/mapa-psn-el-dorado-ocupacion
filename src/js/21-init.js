function init(){const cw=vw(),ch=vh();kMin=kMinCalc();cam.k=Math.min(cw/W,(ch-120)/H)*1.0;cam.k=clampK(cam.k);cam.cx=W/2;cam.cy=H/2+25/cam.k;applyCam();}
addEventListener('resize',()=>{kMin=kMinCalc();applyCam();try{linDock();}catch(e){}});init();
/* v89: ya no se abre sola la ayuda de colores; la reemplaza la guía interactiva de cada sección (29-guia.js) */
window.__v28Sync();
/* v73: la interfaz se pinta primero y el mapa real se arma en el siguiente cuadro,
   así en teléfonos lentos la aplicación responde de una vez en vez de quedarse en blanco */
render();applyCam();
requestAnimationFrame(()=>{
  try{setGeo(EN_PLAT||PAGINA==='notam'||(VREALK?VREAL.geo:PAGINA?false:PR.geo),{instant:true}); /* v82: todas las páginas arrancan en el esquema; v121: Plataforma solo existe en el mapa real; v171: Tiempo real, como se dejó */VREAL.ya=1;render();applyCam();if(window.__avv)__avv.encuadra();if(window.__rst)__rst.inicio();}
  catch(e){try{setGeo(false,{instant:true});render();}catch(e2){}}
});
