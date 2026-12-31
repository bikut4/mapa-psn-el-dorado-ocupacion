/* Lo que cambia con la hora en toda la terminal: pantallas de vuelos, letrero de cada sala, bandas de equipaje, personal, pasajeros,
   aviones y puertas de la calle. */
import * as T from 'three';
import {X,Z,U,V,P1,P2,NODOS,NODOS2} from './planta.js';
import {ocupa4} from './c4.js';
import {Y47} from './geo.js';
import {pintaMostradores,aero} from './mostradores.js';
const hh=t=>{t=((Math.floor(t)%1440)+1440)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
let clave='',claveM='';
export function pinta(TR,VU,t){const kM=Math.floor(t)+"|"+VU.ver;if(kM!==claveM){claveM=kM;pintaMostradores(VU,t)}const k=Math.floor(t/2)+'|'+VU.ver;if(k===clave)return;clave=k;
  const sal=VU.V.filter(v=>!v.llega&&v.fin>t-3),lle=VU.V.filter(v=>v.llega&&v.ini+25>t);
  const tabla=(m,tit,L,col,f)=>{const c=m.c,g=c.getContext('2d'),W=c.width;g.fillStyle='#0b1626';g.fillRect(0,0,W,W);g.fillStyle=col;g.fillRect(0,0,W,92);g.fillStyle='#fff';g.textBaseline='middle';g.textAlign='left';g.font='800 52px system-ui,sans-serif';g.fillText(tit,28,48);g.textAlign='right';g.fillText(hh(t),W-28,48);
    const C=[28,170,370,740,W-28];L.slice(0,15).forEach((v,i)=>{const y=126+i*60,q=f(v);g.fillStyle=i%2?'#0f1e33':'#0b1626';g.fillRect(0,y-30,W,60);g.font='700 34px system-ui,sans-serif';g.textAlign='left';q.forEach((x,j)=>{const [s,co]=Array.isArray(x)?x:[x,'#fff'];g.fillStyle=co;g.textAlign=j===4?'right':'left';let z=s;while(g.measureText(z).width>(C[j+1]||W)-C[j]-14&&j<4&&z.length>3)z=z.slice(0,-1);g.fillText(z,C[j],y)})});m.map.needsUpdate=true};
  const est=v=>t>v.fin?['Salió','#9ca3af']:t>v.fin-8?['Cierra','#ff8a7a']:t>=v.iniAb?['Embarca','#4ade80']:v.iniAb-t<25?['Pronto','#fcd34d']:['A tiempo','#cbd5e1'],fs=v=>[hh(v.fin),v.nom,v.otro||'—',v.sala||v.nodo?.k||'—',est(v)];
  if(TR.pantallas[0])tabla(TR.pantallas[0],'Salidas',sal.filter(v=>!v.t2),'#1457b8',fs);if(TR.pantallas[2])tabla(TR.pantallas[2],'Salidas · Terminal 2',sal.filter(v=>v.t2),'#7a3fb0',fs);
  if(TR.pantallas[1])tabla(TR.pantallas[1],'Llegadas',lle.filter(v=>!v.t2),'#1b8a4b',v=>[hh(v.ini-7),v.nom,v.otro||'—','Banda '+(v.a.tipo==='int'?v.banda+1:v.banda+7),t<v.ini-7?['En ruta','#cbd5e1']:t<v.ini?['Aterrizó','#fcd34d']:['En banda','#4ade80']]);
  {const e=ocupa4(VU,t),q=e.tipo==='nal'?'Nacional':'Internacional';for(const k of ['C4','B4']){const v=e.F.find(f=>f.v.nodo.k===k);TR.ponPuerta(k,v?`${k} · ${e.n} personas`:k,v?`${v.v.nom} · ${hh(v.v.fin)}${t>=v.v.iniAb?' · Al bus':''}`:e.tipo?'Cerrada: sala con vuelos '+(e.tipo==='nal'?'nacionales':'internacionales'):'Sala vacía',k==='C4'?TR.COL.C:TR.COL.AB)}
    for(const k of ['esclusa N','esclusa I']){const mia=e.tipo===(k==='esclusa N'?'nal':'int');TR.ponPuerta(k,mia?`${e.n} personas`:'Cerrada',mia?`Sala C4 / B4 · ${q}`:e.tipo?`Sala con vuelos ${e.tipo==='nal'?'nacionales':'internacionales'}`:e.sig?`Sala vacía · abre ${hh(e.sigT)}`:'Sala vacía',mia?'#1b8a4b':'#9b1c1c')}}
  for(const n of [...NODOS,...NODOS2]){const v=VU.V.find(v=>!v.llega&&v.nodo===n&&v.fin>t-2&&v.fin-t<150);TR.ponPuerta(n.k,v?(v.sala||n.k):n.k,v?`${v.nom} · ${hh(v.fin)}${t>=v.iniAb?' · Embarca':v.otro?' · '+v.otro:''}`:'',n.k[0]==='C'?TR.COL.C:n.k[0]==='D'?TR.COL.D:/^[GH]/.test(n.k)?TR.COL.T2:TR.COL.AB)}
  for(const b of TR.cintas){const v=VU.V.find(v=>v.llega&&!!v.t2===!!b.t2&&t>v.ini+2&&t<v.ini+32&&(b.t2||v.a.tipo==='int'?v.banda+1:v.banda+7)===b.n);b.v=v;const g=b.m.c.getContext('2d');g.fillStyle='#0b1626';g.fillRect(0,0,512,160);g.fillStyle='#f2b705';g.fillRect(0,0,120,160);g.fillStyle='#111827';g.textAlign='center';g.textBaseline='middle';g.font='800 100px system-ui,sans-serif';g.fillText(b.n,60,86);g.fillStyle='#fff';g.textAlign='left';g.font='700 46px system-ui,sans-serif';g.fillText(v?v.nom:'Sin vuelo',140,54);g.font='600 34px system-ui,sans-serif';g.fillStyle='#cbd5e1';g.fillText(v?(v.otro||'').slice(0,18):'',140,112);b.m.map.needsUpdate=true}}
const INC=new T.Matrix4().makeRotationX(.56); /* las maletas van recostadas sobre las láminas inclinadas */
const o={};let mal=null,ban=null;
const az=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5453;return x-Math.floor(x)};
export function escenario({TR,VU,G,E,t,cam,AN,colores,F}){const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,R=E.lejos&&!AN.on?90+cy*1.6:AN.on?78:cy>40?0:90,R2=R*R;for(const p of TR.puertas)p.quiere=0;
  const abre=(x,y,z)=>{for(const p of TR.puertas)if(Math.abs(p.y-y)<1&&Math.abs(p.x-x)<3.4&&Math.abs(p.z-z)<3.4)p.quiere=1};if(AN.on&&AN.yo)abre(AN.yo.x,AN.yo.y,AN.yo.z);
  const cerca=(x,y,z)=>(x-cx)**2+(z-cz)**2<R2&&(E.lejos||Math.abs(y+1.5-cy)<7);
  for(const p of TR.gente)if(!(p.ctl&&TR.CT.cerr(p.ctl))&&cerca(p.x,p.y,p.z))G.ponE(p.id,{x:p.x,z:p.z,f:0,h:p.y-Y47,g:p.g,m:0,pose:24},{ar:p.ar,ab:p.ab});
  /* en los mostradores solo hay personal en los puestos abiertos a esta hora */
  for(const I of [...TR.ISLAS,...TR.ISLAS2])if(I.est&&I.de)I.de.forEach((d,i)=>{const e=I.est[i];if(e&&cerca(d.x,d.y,d.z))G.ponE(d.id,{x:d.x,z:d.z,f:0,h:d.y-Y47,g:d.g,m:0,pose:24},{ar:aero(e.cd)[1],ab:'#1f2937'})});
  if(R)for(const v of VU.activos(t)){const col=colores[v.a.tipo+(v.llega?'D':'E')];for(let k=0;k<v.N;k++)if(VU.pos(v,k,AN.on?AN.hora(v,k,t):t,o)&&cerca(o.x,o.h+Y47,o.z)){if(o.m&&(Math.abs(o.h+Y47)<.3||Math.abs(o.h+Y47-P2)<.3))abre(o.x,o.h+Y47,o.z);AN.trata(v,k,o);G.pon(o,v.semilla,k,col,v.i,true)}}
  TR.aviones(VU.aviones(t),cx,cz);
  /* maletas que dan vueltas en su banda */
  if(!mal){const g=new T.BoxGeometry(.62,.36,.42);g.translate(0,.19,0);mal=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.6}),400);mal.frustumCulled=false;TR.TT.add(mal);const b=new T.BoxGeometry(.5,.14,.72);b.translate(0,.84,0);ban=new T.InstancedMesh(b,new T.MeshStandardMaterial({color:'#9aa3ac',roughness:.7}),60);ban.frustumCulled=false;TR.TT.add(ban)}
  let n=0;const M=new T.Matrix4(),C=['#15181c','#7c2230','#20466e','#5d6368','#2f5a49','#b98330','#3b3b46'],c=new T.Color(),P=(b,s)=>{const l=b.l-1.2,r=1.42,A=2*l,B=Math.PI*r,Lt=2*(A+B);s=((s%Lt)+Lt)%Lt;let a,d,g;if(s<A){a=-l+s;d=r;g=0}else if(s<A+B){const q=(s-A)/r;a=l+Math.sin(q)*r;d=Math.cos(q)*r;g=-q}else if(s<2*A+B){a=l-(s-A-B);d=-r;g=-Math.PI}else{const q=(s-2*A-B)/r;a=-l-Math.sin(q)*r;d=-Math.cos(q)*r;g=-Math.PI-q}return b.eje==='u'?[b.cu+a,b.cv+d,g]:[b.cu+d,b.cv+a,g+Math.PI/2]};
  for(const b of TR.cintas){if(!b.v||!cerca(X(b.cu),b.y,Z(b.cv)))continue;const v=b.v,q=Math.min(1,(t-v.ini-2)/6),s=Math.min(1,Math.max(0,(v.ini+32-t)/10));for(let i=0;i<26&&n<400;i++){if(i/26>q||(i%13)/13>s)continue;const [u,w,g]=P(b,i*2.15+t*24);M.makeRotationY(g).multiply(INC);M.setPosition(X(u),b.y+.63,Z(w));mal.setMatrixAt(n,M);mal.setColorAt(n++,c.set(C[Math.floor(az(v.semilla,i)*7)]))}}
  mal.count=n;mal.instanceMatrix.needsUpdate=true;if(mal.instanceColor)mal.instanceColor.needsUpdate=true;
  /* la bandeja de quien camina, en el equipo de rayos X */
  n=0;const ci=AN.on&&AN.VJ.cinta;if(ci){const d=Math.max(-5,Math.min(4.6,-5+Math.max(0,ci.T-.6)*1.35)),q=ci.q;for(const e of [0,.85]){const f=(d-e)/1.099;M.makeRotationY(Math.atan2(q.nx,q.nz));M.setPosition(q.x+q.ax[0]*ci.a/1.099+q.nx*f,q.y,q.z+q.ax[1]*ci.a/1.099+q.nz*f);ban.setMatrixAt(n++,M)}}ban.count=n;ban.instanceMatrix.needsUpdate=true}
