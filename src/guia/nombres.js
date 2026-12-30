/* v176: nombres de los locales cambiados en Edición (src/locales.js, LOCN). La clave de cada tienda viene en PL.tiendas[i][5];
   el plano siempre trae los originales, así que esto se puede repetir cuando llegan los publicados */
function nombresGuia(){
  for(const t of PL.tiendas){t[6]=t[6]||t[0];t[0]=LOCN.de(t[5]||'')||t[6];}
  for(const [g,L] of PL.sitios)for(const s of L){const n=s[5]=s[5]||s[0];
    if(g==='Salas VIP')s[0]=LOCN.de('VIP|'+n+'|1')||n;
    if(n==='Crepes & Waffles, piso 3')s[0]=(LOCN.de('L3_C|Crepes & Waffles|1')||'Crepes & Waffles')+', piso 3';}
}
LOCN.trae('../');nombresGuia();LOCN.listo.then(()=>{nombresGuia();PLANO.rotula();});
