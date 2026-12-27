/* ===================== v156: EL ENTORNO REAL DEL AEROPUERTO (datos) =====================
   `data/entorno.json` (lo hace tools/entorno.py; se incrusta solo en la simulación) trae, en metros del mundo 3D:
   terminal T1 y T2 con sus puentes fijos (`brazos`) y puertas de embarque, los edificios del aeropuerto y de la ciudad,
   las vías públicas (`vias`) y de servicio (`serv`), plataformas, parqueaderos, zonas verdes, muros, la imagen satelital
   del suelo y el relieve. Aquí solo se descomprime; lo dibujan 52b (aeropuerto) y 52c (ciudad y vías).
   Clase de cada vía: 0 troncal, 1 principal, 2 secundaria, 3 terciaria, 4 local, 5 sin clasificar, 6 servicio, 7 pasillo. */
if(PAGINA==='sim')window.__ent=(function(){
  const O=/*@@ENTORNO@@*/null,U=O.U;
  const by=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;},i2=s=>new Int16Array(by(s).buffer);
  const anillos=s=>{const a=i2(s),o=[];for(let i=0;i<a.length;){const n=a[i++],p=[];for(let k=0;k<n;k++,i+=2)p.push([a[i]*U,a[i+1]*U]);o.push(p);}return o;};
  const vias=s=>{const a=i2(s),o=[];for(let i=0;i<a.length;){const f=a[i++],w=a[i++]/10,n=a[i++],p=[],e=f&32?3:2;for(let k=0;k<n;k++,i+=e)p.push([a[i]*U,a[i+1]*U,e>2?a[i+2]/10:0]);o.push({k:f&15,una:f>>4&1,alta:f>>5&1,tunel:f>>6&1,w,p});}return o;};
  const edi=O.edi.map(([k,h,r,g,b,n,p],i)=>{const q=[];for(let j=0;j<p.length;j+=2)q.push([p[j]*U,p[j+1]*U]);return{k,h,c:[(r+.5)/16,(g+.5)/16,(b+.5)/16],n:n||'',p:q,zona:i<O.nz};});
  const imagen=(t,s)=>new Promise((si,no)=>{const m=new Image();m.onload=()=>si(m);m.onerror=no;m.src='data:image/'+t+';base64,'+s;});
  return{t1:O.t1,t2:O.t2,t1alto:O.t1alto,brazos:O.brazos,puertas:O.puertas,edi,vias:vias(O.vias),serv:vias(O.serv),plata:anillos(O.plata),lotes:anillos(O.lotes),verde:anillos(O.verde),muros:anillos(O.muros),
    casas(max){const u=by(O.casas),d=new DataView(u.buffer),n=Math.min(max,u.length/8),o=[];for(let i=0;i<n;i++)o.push({x:d.getInt16(i*8,true)*U,z:d.getInt16(i*8+2,true)*U,w:u[i*8+4]/4,l:u[i*8+5]/4,a:u[i*8+6]/256*Math.PI,h:(u[i*8+7]>>4)*2.75+.4,v:(u[i*8+7]>>1&7)/7,teja:u[i*8+7]&1});return o;},
    cuadros:O.cuadros,reli:O.reli,foto:n=>n==='relieve'?imagen('png',O.fotos.relieve):imagen('webp',O.fotos[n])};
})();
