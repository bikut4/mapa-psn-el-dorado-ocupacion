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
  /* v167: hangares trazados sobre la foto (tools/hangares.py); `quita` = los edificios del mapa abierto que reemplazan. Los dibuja 52b2 */
  const HG=/*@hangares@*/,QU=new Set(HG.quita),HG0=O.edi.filter((e,i)=>!QU.has(i)),NZ=O.nz-HG.quita.filter(i=>i<O.nz).length;if(HG.edi!==O.edi.length)console.warn('tools/hangares.py: hay que correrlo otra vez');
  const edi=HG0.map(([k,h,r,g,b,n,p],i)=>{const q=[];for(let j=0;j<p.length;j+=2)q.push([p[j]*U,p[j+1]*U]);return{k,h,c:[(r+.5)/16,(g+.5)/16,(b+.5)/16],n:n||'',p:q,zona:i<NZ};});
  /* zona de motores (v157). HAN = hangar de la G2: el contorno sale del mapa (73,8 x 73,3 m); la puerta es el lado que da a la
     plataforma. GRE = recinto de prueba de motores de la G1: el eje del muro es el que tiene OpenStreetMap, abierto hacia la calle.
     Cada uno trae el centro del frente `b`, el rumbo hacia adentro `h` y su ancho y fondo. Las alturas son supuestas. */
  const frente=(a,b,p,o)=>{const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l,(b[0]-a[0])/l],c=[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length],g=(c[0]-m[0])*n[0]+(c[1]-m[1])*n[1]>0?1:-1,h=Math.atan2(n[1]*g,n[0]*g),C=Math.cos(h),S=Math.sin(h);
    /* d = metros hacia adentro, l = metros a la derecha de quien entra */
    return{p,b:m,h,w:l,en:(d,e)=>[m[0]+C*d-S*e,m[1]+S*d+C*e],de:(x,z)=>[(x-m[0])*C+(z-m[1])*S,(z-m[1])*C-(x-m[0])*S],...o};};
  const HP=[[-2699,-1643],[-2641,-1600],[-2596,-1658],[-2655,-1702]],GP=[[-2572.6,-1649],[-2581.9,-1632.7],[-2608.8,-1601.3],[-2619.7,-1579.8],[-2630.3,-1565.9],[-2581.5,-1520.4],[-2568,-1533.6],[-2547,-1547.8],[-2519.2,-1580.2],[-2510.8,-1596.8]];
  const HAN=frente(HP[2],HP[3],HP,{f:73,alto:21}),GRE=frente(GP[0],GP[9],GP,{f:102,alto:12.5});
  const MUR=[[HP[3],HP[0]],[HP[0],HP[1]],[HP[1],HP[2]],...GP.slice(1).map((p,i)=>[GP[i],p])];
  const imagen=(t,s)=>new Promise((si,no)=>{const m=new Image();m.onload=()=>si(m);m.onerror=no;m.src='data:image/'+t+';base64,'+s;});
  /* vías internas (v158): trazadas a mano sobre la foto aérea de 2025, siguiendo la pintura (data/vias_internas.json, metros de
     este mundo). Reemplazan las del mapa abierto dentro de la plataforma, que no coincidían; las de afuera se quedan */
  /* v159: puentes, brazos fijos y parqueadero de buses medidos sobre la foto (tools/pintura/puentes.py): `puentes` = PSN que atiende,
     base giratoria `r` y punta recogida `c`; `buses` = centro de los 31 puestos pintados, rumbo y sus calles */
  const PB=/*@puentes@*/;
  const vin=/*@vias_internas@*/.concat(PB.buses.vias).map(p=>({k:6,w:7,p})),plata=anillos(O.plata),SV=vin.flatMap(v=>v.p.slice(1).map((b,i)=>[v.p[i],b])),
    ds=(x,z,a,b)=>{const u=b[0]-a[0],w=b[1]-a[1],q=u*u+w*w,t=q?Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*w)/q)):0;return Math.hypot(x-a[0]-u*t,z-a[1]-w*t);},
    den=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;},
    fuera=vias(O.serv).flatMap(v=>{const o=[];let u=null;for(let i=1;i<v.p.length;i++){const a=v.p[i-1],b=v.p[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(SV.some(s=>ds(x,z,...s)<40)||plata.some(p=>den(p,x,z)))u=null;else if(u)u.push(b);else o.push(u=[a,b]);}return o.map(p=>({...v,p}));});
  return{hangares:HG.h,avHang:HG.av,vin,HAN,GRE,MUR,t1:O.t1,t2:O.t2,t1alto:O.t1alto,brazos:PB.brazos,puentes:PB.puentes,buses:PB.buses,edi,vias:vias(O.vias),serv:[...fuera,...vin],plata,lotes:anillos(O.lotes),verde:anillos(O.verde),muros:anillos(O.muros),
    casas(max){const u=by(O.casas),d=new DataView(u.buffer),n=Math.min(max,u.length/8),o=[];for(let i=0;i<n;i++)o.push({x:d.getInt16(i*8,true)*U,z:d.getInt16(i*8+2,true)*U,w:u[i*8+4]/4,l:u[i*8+5]/4,a:u[i*8+6]/256*Math.PI,h:(u[i*8+7]>>4)*2.75+.4,v:(u[i*8+7]>>1&7)/7,teja:u[i*8+7]&1});return o;},
    cuadros:O.cuadros,reli:O.reli,foto:n=>n==='relieve'?imagen('png',O.fotos.relieve):imagen('webp',O.fotos[n])};
})();
