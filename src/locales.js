/* ===== v176: nombres de los locales de la terminal (LOCN) =====
   Va antes del código en todas las páginas y en el interior 3D.  Solo guarda y lee; la lista para editar está en Edición (56-locales.js).
   - Cambios de este equipo: clave psn_v176_locales {clave del local: nombre}.
   - Publicados para todos: locales.json en la raíz del repositorio (copia en psn_v176_locales_pub).  Mandan los de este equipo.
   - La clave de cada local la arman igual src/terminal/3d/nombres.js y tools/locales.py. */
(function(){
  if(window.LOCN)return;
  var KEY='psn_v176_locales',PUB='psn_v176_locales_pub',mio,pub;
  /* los nombres terminan en letreros y en botones: sin etiquetas ni comillas de código */
  function nom(s){return String(s).replace(/[<>]/g,'').replace(/"/g,'”').replace(/\s+/g,' ').trim().slice(0,60);}
  function limpia(o){var r={},k,n;if(o&&typeof o==='object')for(k in o)if(typeof o[k]==='string'&&/^\w+\|.+\|\d+$/.test(k)&&(n=nom(o[k])))r[k]=n;return r;}
  function lee(k){try{return limpia(JSON.parse(localStorage.getItem(k)||'null'));}catch(e){return {};}}
  function relee(){mio=lee(KEY);pub=lee(PUB);}
  function guarda(){try{Object.keys(mio).length?localStorage.setItem(KEY,JSON.stringify(mio)):localStorage.removeItem(KEY);return true;}catch(e){return false;}}
  var orig=function(k){return k.split('|').slice(1,-1).join('|');};
  function de(k){return mio[k]||pub[k]||'';}
  /* vacío o igual al original = quitar el cambio */
  function pon(k,v){v=nom(v)||orig(k);if(v===(pub[k]||orig(k)))delete mio[k];else mio[k]=v;return guarda();}
  function todo(){var r={},k;for(k in pub)r[k]=pub[k];for(k in mio)r[k]=mio[k];for(k in r)if(r[k]===orig(k))delete r[k];return {tipo:'locales-psn',v:1,l:r};}
  function importa(o){if(!o||o.tipo!=='locales-psn'||!o.l)throw new Error('el archivo no es una lista de locales');
    var n=limpia(o.l),k,c=0;for(k in n){mio[k]=n[k];c++;}if(!guarda())throw new Error('este navegador no dejó guardar');return c;}
  function borra(){mio={};return guarda();}
  /* trae los publicados; quien arme el 3D espera `listo` (a lo sumo 2,5 s) */
  function trae(base){
    if(!/^https?:$/.test(location.protocol))return;
    var f=fetch(base+'locales.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){pub=limpia(j.l);try{localStorage.setItem(PUB,JSON.stringify(pub));}catch(e){}}).catch(function(){});
    LOCN.listo=Promise.race([f,new Promise(function(s){setTimeout(s,2500);})]);}
  relee();
  addEventListener('storage',function(e){if(e.key===KEY||e.key===PUB||e.key===null)relee();});
  window.LOCN={KEY:KEY,PUB:PUB,de:de,pon:pon,todo:todo,importa:importa,borra:borra,trae:trae,orig:orig,nom:nom,listo:Promise.resolve(),propios:function(){return mio;},publicados:function(){return pub;}};
})();
