/* v83: trabajador de la app instalable.  Lo arma tools/build.py; la versión cambia con cada armado,
   así el celular descarga las páginas nuevas la próxima vez que abra con internet.
   - Páginas: primero la red (para tener siempre la última versión) y, sin internet, la copia guardada.
   - Teselas del satélite y del mapa: se guardan las que se van viendo (hasta TMAX) para usarlas sin internet.
   - Datos en vivo (OpenSky, ocupación publicada): siempre de la red, nunca de la copia. */
const VER='5d77561ac2';
const APP='psn-app-'+VER, TES='psn-teselas-v1', TMAX=2500;
const BASE=['./','restricciones/','ocupacion/','linea-del-tiempo/','edicion/','tiempo-real/','tiempo-real/swing.html','plataforma/','notam/','textos/','manifest.webmanifest',
  'icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(APP).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('psn-app-')&&k!==APP).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
const esTesela=u=>/server\.arcgisonline\.com|tile\.openstreetmap\.org/.test(u.hostname);
async function recorta(){
  const c=await caches.open(TES),ks=await c.keys();
  for(let i=0;i<ks.length-TMAX;i++)await c.delete(ks[i]);
}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(esTesela(u)){
    e.respondWith(caches.open(TES).then(async c=>{
      const g=await c.match(r);if(g)return g;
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
    e.respondWith(fetch(r).then(n=>{
      if(n&&n.ok){const cp=n.clone();caches.open(APP).then(c=>c.put(r,cp));}
      return n;
    }).catch(()=>caches.match(r,{ignoreSearch:true}).then(g=>g||caches.match(u.pathname.replace(/index\.html$/,''),{ignoreSearch:true}))));
    return;
  }
  e.respondWith(caches.match(r).then(g=>g||fetch(r)));
});
