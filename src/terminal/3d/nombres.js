/* v176: nombres de los locales cambiados desde Edición → 🏪 Locales. Los guarda y los lee window.LOCN (src/locales.js); sin él, o sin cambios,
   quedan los de planta.js. Cada local lleva una clave fija «lista|nombre original|cuál de los repetidos», que también arma tools/locales.py
   para la lista de Edición: si cambia aquí, cambia allá. */
const W=typeof window==='undefined'?{}:window;
export const nombreDe=(k,n)=>W.LOCN&&W.LOCN.de(k)||n;
/* Z = {LISTA:[locales]}; i = en qué sitio va el nombre. La clave queda justo después */
export function nombra(Z,i=6){for(const z in Z){const v={};for(const l of Z[z]){const n=l[i];v[n]=(v[n]||0)+1;l[i+1]=`${z}|${n}|${v[n]}`;l[i]=nombreDe(l[i+1],n)}}}
/* sala VIP: `n` = su nombre en SITIOS (planta.js); `t` = lo que dice el letrero si no se ha cambiado */
export const nombreVip=(n,t=n)=>nombreDe('VIP|'+n+'|1',t);
