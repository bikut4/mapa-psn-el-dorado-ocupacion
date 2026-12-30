/* v83: trabajador de la app instalable.  Lo arma tools/build.py; la versión cambia con cada armado,
   así el celular descarga las páginas nuevas la próxima vez que abra con internet.
   - Páginas: primero la red (para tener siempre la última versión) y, sin internet, la copia guardada.
   - Teselas del satélite y del mapa: se guardan las que se van viendo (hasta TMAX) para usarlas sin internet.  v150: src/foto.js pide por adelantado la zona del aeropuerto.
   - Datos en vivo (OpenSky, ocupación publicada): siempre de la red, nunca de la copia. */
const VER='df6dceccf4';
const APP='psn-app-'+VER, TES='psn-teselas-v1', TMAX=7000;
const BASE=['./','restricciones/','ocupacion/','linea-del-tiempo/','edicion/','tiempo-real/','tiempo-real/swing.html','plataforma/','simulacion/','terminal/','notam/','turno/','guia/','textos/','manifest.webmanifest',
  'icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(APP).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
/* v141: si la copia anterior es de antes de proteger los editores, las pestañas que quedaron abiertas con
   ella se recargan una vez (NIVEL va igual que CLAVE_NIVEL en src/js/52-clave.js). */
const NIVEL='CLAVE_NIVEL=2';
async function sinClave(k){try{const g=await (await caches.open(k)).match(new URL('restricciones/',self.registration.scope).href);return !!g&&!(await g.text()).includes(NIVEL);}catch(e){return false;}}
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const ks=(await caches.keys()).filter(k=>k.startsWith('psn-app-')&&k!==APP);
    const vieja=(await Promise.all(ks.map(sinClave))).some(Boolean);
    await Promise.all(ks.map(k=>caches.delete(k)));
    await self.clients.claim();
    if(vieja)for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url.replace(/#.*$/,'')).catch(()=>{});
  })());
});
const esTesela=u=>/serviciosgis\.catastrobogota\.gov\.co|server\.arcgisonline\.com|tile\.openstreetmap\.org/.test(u.hostname)||/\/simulacion\/piso\/.*\.webp$/.test(u.pathname)&&u.searchParams.has('v'); /* v171: el piso limpio; `v` cambia con la foto */
let puestos=0;
async function recorta(){
  if(++puestos%100)return; /* contar miles de cuadros cuesta: se revisa cada 100 */
  const c=await caches.open(TES),ks=await c.keys();
  for(let i=0;i<ks.length-TMAX;i++)await c.delete(ks[i]);
}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(esTesela(u)){
    e.respondWith(caches.open(TES).then(async c=>{
      const g=await c.match(r,{ignoreVary:true});if(g)return g;
      const n=await fetch(r);
      if(n&&(n.ok||n.type==='opaque')){c.put(r,n.clone());recorta();}
      return n;
    }));
    return;
  }
  if(u.origin!==location.origin)return;          /* OpenSky, GitHub: siempre en vivo */
  if(/\.json$/.test(u.pathname))return;
  const pagina=r.mode==='navigate'||/\/$|\.html$/.test(u.pathname);
  if(pagina){
    e.respondWith(fetch(r,{cache:'no-cache'}).then(n=>{
      if(n&&n.ok){const cp=n.clone();caches.open(APP).then(c=>c.put(r,cp));}
      return n;
    }).catch(()=>caches.match(r,{ignoreSearch:true}).then(g=>g||caches.match(u.pathname.replace(/index\.html$/,''),{ignoreSearch:true}))));
    return;
  }
  e.respondWith(caches.match(r).then(g=>g||fetch(r)));
});
