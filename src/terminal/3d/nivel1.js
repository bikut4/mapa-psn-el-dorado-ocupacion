/* v168: lo que le faltaba al edificio. Nivel de plataforma debajo de las salas (muro de servicio, portones, cuartos y patio de equipajes),
   entrepiso cerrado con su vidrio, cubierta con lucernarios y paneles solares, patio entre el hall nacional y el muelle D, y cuarto de
   máquinas junto al muelle A.
   Dato: contorno, cubierta, paneles, patio y equipos de aire (foto aérea de 2025). Supuesto: cuántos portones hay, cómo se reparten los
   cuartos y los equipos del patio de equipajes; no hay plano público de ese nivel y por eso nada de esto lleva nombre. */
import * as T from 'three';
import {X,Z,U,V,K,P1,E1,P2,T1,T1B,T2,TECHO,VACIO,NODOS,SALAS_BUS,HUECOS_E1,EMES,EME_L,EME_A} from './planta.js';
import {ALTO} from './luz.js';
import {VIP_NA} from './pisos.js';
import {EQ,geoDe,matMundo} from './mundo.js';
import {PANELES} from './paneles.js';
const enPoli=(P,x,z)=>{let d=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])d=!d}return d};
/* los bordes de T1B que dan a la calle o al patio (los demás dan a la plataforma o a un muelle) */
export const aCalle=(a,b)=>{const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;return u>-79.95&&v>-67.6&&!(u>195&&v<-67.4)||v>70&&u>-79.95};
const curva=T1.slice(24).filter(p=>p[1]>-105.7&&p[1]<72&&p[0]>-232); /* orilla curva entre los muelles B–C y D */
const DIAG=[[-113,-146.2],[-133.4,-92.1]];
export const PIE={
  A:[[195.2,-147.2],[195.3,-85],...T1.slice(T1.findIndex(p=>p[0]===206.6),T1.findIndex(p=>p[0]===195&&p[1]===-147.2))],
  BC:[[-231.8,-143.2],DIAG[0],DIAG[1],[-141.5,-97.7],[-151.5,-102.4],[-155.1,-104.8],[-171.9,-107.4],[-179.6,-105.6],[-231.8,-105.5]],
  D:[[-106,71.6],...T1.slice(T1.findIndex(p=>p[0]===-105.2)),T1[0],T1[1],T1[2],[-79.5,113.5],[-79.5,71.6]]};

export function creaNivel1(C){
  const {M,N,zona,placa,lienzo,muros,TT,MU,D,bancas,letr}=C;
  let sem=11;const az=()=>(sem=(sem*16807)%2147483647)/2147483647,std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.6,...o});
  const tex=(w,h,f,o={})=>{const t=lienzo(w,h,f);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return std('#ffffff',{map:t,...o})};
  const Q={
    muro:tex(256,128,(g,w,h)=>{g.fillStyle='#b9b6ad';g.fillRect(0,0,w,h);for(let i=0;i<1800;i++){const v=140+az()*50|0;g.fillStyle=`rgba(${v},${v},${v},.25)`;g.fillRect(az()*w,az()*h,2,2)}g.fillStyle='rgba(70,74,77,.5)';for(let x=0;x<w;x+=64)g.fillRect(x,0,1.6,h);g.fillRect(0,h*.5,w,1.6);g.fillStyle='rgba(60,58,54,.16)';g.fillRect(0,h*.9,w,h*.1)},{roughness:.85}),
    losa:std('#b4b5b3',{roughness:.7}),agua:std('#a9d3cf',{roughness:.2,metalness:.1}),rojo:std('#b3261e'),
    lama:tex(64,256,(g,w,h)=>{for(let y=0;y<h;y+=36){g.fillStyle='#d3d6d6';g.fillRect(0,y,w,36);g.fillStyle='#f0f1f1';g.fillRect(0,y,w,4);g.fillStyle='#8d9393';g.fillRect(0,y+32,w,4);g.fillStyle='#a5abab';for(const x of [10,42])g.fillRect(x,y+16,3,3)}},{roughness:.4,metalness:.35}),
    porton:tex(64,128,(g,w,h)=>{for(let y=0;y<h;y+=8){g.fillStyle='#c3c8cb';g.fillRect(0,y,w,8);g.fillStyle='#8e9598';g.fillRect(0,y+6,w,2)}},{roughness:.55,metalness:.3}),
    cub:tex(256,256,(g,w)=>{g.fillStyle='#c6c8c8';g.fillRect(0,0,w,w);for(let i=0;i<900;i++){const v=165+az()*50|0;g.fillStyle=`rgba(${v},${v},${v},.2)`;g.fillRect(az()*w,az()*w,3,14)}g.fillStyle='#9ca1a4';for(let i=0;i<8;i++)g.fillRect(i*32,0,2.4,w)},{roughness:.62,metalness:.15}),
    solar:tex(128,128,(g,w)=>{g.fillStyle='#1d3258';g.fillRect(0,0,w,w);g.fillStyle='#27406d';for(let i=0;i<4;i++)for(let j=0;j<4;j++)g.fillRect(i*32+1.5,j*32+1.5,29,29);g.strokeStyle='#b9c2cc';g.lineWidth=4;g.strokeRect(0,0,w,w);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,w);g.stroke()},{roughness:.22,metalness:.35}),
    piso:tex(256,256,(g,w)=>{g.fillStyle='#8f9192';g.fillRect(0,0,w,w);for(let i=0;i<2600;i++){const v=118+az()*60|0;g.fillStyle=`rgba(${v},${v},${v},.22)`;g.fillRect(az()*w,az()*w,2.4,2.4)}g.strokeStyle='rgba(58,60,62,.6)';g.lineWidth=2;g.strokeRect(0,0,w,w)},{roughness:.9}),
    blanco:std('#e9ebeb',{roughness:.42,metalness:.12}),vid:std('#22384a',{roughness:.08,metalness:.5}),am:std('#e2a90f'),tubo:std('#7e8689',{metalness:.5,roughness:.45}),maq:std('#c9cdcf',{roughness:.5,metalness:.3}),rejilla:std('#3f464b',{roughness:.8}),cafe:std('#6f6048',{roughness:.9}),hoja:std('#3f6a35',{roughness:1}),hoja2:std('#55823f',{roughness:1}),tierra:std('#54432f',{roughness:1}),vino:std('#8d1738',{roughness:.8,side:T.DoubleSide}),hielo:std('#dfe9ef',{roughness:.25})};
  /* uv en metros, para que ninguna textura quede estirada */
  const metro=(g,e)=>{const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));if(ny>.6)u.setXY(i,p.getX(i)/e,p.getZ(i)/e);else if(e)u.setXY(i,(nx>nz?p.getZ(i):p.getX(i))/e,p.getY(i)/e)}return g};
  /* tira a lo largo del borde a→b, de s0 a s1 (en unidades de planta), entre o0 y o1 metros hacia afuera */
  const lado=(a,b,P=T1)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),du=(b[0]-a[0])/l,dv=(b[1]-a[1])/l;let nu=dv,nv=-du;if(enPoli(P,(a[0]+b[0])/2+nu*.6,(a[1]+b[1])/2+nv*.6)){nu=-nu;nv=-nv}return{a,b,l,du,dv,nu,nv,en:(s,o=0)=>[a[0]+du*s+nu*o,a[1]+dv*s+nv*o]}};
  const tira=(z,m,L,s0,s1,y0,y1,o0,o1,e=2)=>{const g=new T.BoxGeometry((s1-s0)*K,y1-y0,Math.abs(o1-o0)),[u,v]=L.en((s0+s1)/2,(o0+o1)/2/K);const p=g.attributes.position,q=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<p.count;i++)q.setXY(i,(Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i)+(s0+s1)/2*K)/e,Math.abs(n.getY(i))>.5?p.getZ(i)/e:(p.getY(i)+(y0+y1)/2)/e);g.rotateY(Math.atan2(-L.dv,L.du));g.translate(X(u),(y0+y1)/2-z.y,Z(v));z.L.pon(m,g)};
  const choca=L=>{for(let s=0;s<L.l;s+=.45){const [u,v]=L.en(s);if(EMES.some(q=>Math.abs(q.c-u)<1&&Math.abs(q.f-v)<1))continue;muros.push([X(u)-.25,X(u)+.25,Z(v)-.25,Z(v)+.25,0,3.6])}};
  const maquina=matMundo(),puestos={},pon=(k,u,v,g)=>(puestos[k]=puestos[k]||[]).push([X(u),Z(v),g]);
  const cilX=(z,m,u0,u1,v,y,r)=>{const g=new T.CylinderGeometry(r,r,(u1-u0)*K,8);g.rotateZ(Math.PI/2);g.translate(X((u0+u1)/2),y-z.y,Z(v));z.L.pon(m,g)};

  /* ---------- fachada de los tres niveles, por cada borde ---------- */
  const F={A:zona(P1),BC:zona(P1),D:zona(P1),S:zona(P1)},ZI={A:zona(P1),BC:zona(P1),D:zona(P1),S:zona(P1)},ZE={A:zona(E1),BC:zona(E1),D:zona(E1)},ZR={A:zona(P2),BC:zona(P2),D:zona(P2),S:zona(P2)};
  const deQuien=(u,v)=>v>71.5?'D':u>195.1?'A':u<-113&&v<-90?'BC':'S';
  const ABRE=[]; /* portones abiertos: [u, v, hacia adentro u, v] */
  const nodos=NODOS.map(n=>n.s?[n.u,n.b]:[n.b,n.v]);nodos.push([-401.8,184.7],[-401.8,211.3]); /* las dos últimas: pasillo de llegadas en la punta del muelle D */
  let cta=0;
  /* como en la foto de Wikimedia de 2018: columnas redondas delante del muro, machones grises de piso a cubierta y, junto a cada puente,
     un módulo de láminas traslapadas sobre el vidrio. El paso entre machones y el lado de cada módulo son aproximados */
  let suma=0;function fachadaAlta(z,L,HU,bus){const l=L.l,k=Object.keys(F).find(k=>F[k]===z),ES=k==='D'&&Math.abs(L.a[1]-214)<2?[-108]:[],lejos=(s,d)=>!HU.some(h=>Math.abs(h-s)<d)&&!bus.some(([p,q])=>s>p-1&&s<q+1);
    for(let s=(14-suma%14)%14;s<l-.4;s+=14)if(s>.4&&lejos(s,3)){tira(z,Q.losa,L,s-.4,s+.4,4.84,P2,.05,.36);tira(ZR[k],Q.losa,L,s-.4,s+.4,P2,P2+(k==='S'?ALTO:4.4),.05,.36);const [u,v]=L.en(s+1.6,.12/K);if(s+2.4<l&&!ES.some(e=>u>e-8.5&&u<e+6)&&!(u>230&&u<242&&v<-100&&v>-112)&&!EMES.some(e=>Math.abs(e.c-u)<2.2&&Math.abs(e.f-v)<2))z.cil(M.col,u,v,.42,0,4.1,16)}suma+=l;
    for(const h of HU){const a=h+2,b=Math.min(l-.3,h+11,...HU.filter(q=>q>h+.5).map(q=>q-2));if(b-a<5)continue;tira(z,Q.lama,L,a,b,3.86,11.1,.12,.5,3.2);for(const [p,q,y,e] of [[1.2,3.6,9.6,.9],[4.2,6.4,9.6,.9],[2.4,7,8.2,.4],[1.2,5,6,.8]])if(a+q<b-.4){tira(z,Q.vid,L,a+p,a+q,y,y+e,.5,.53)}}}
  /* sala de buses del muelle nacional: vidrio de piso a techo y puertas corredizas a la vía, como en fotos de 2018. El sitio exacto es supuesto */
  function salaBuses(z,L,a,b){const n=Math.round((b-a)/3.4),p=(b-a)/n;for(let i=0;i<n;i++){const s=a+i*p,pu=i%3===1;tira(z,M.vidrio,L,s,s+p,.04,3.9,-.18,-.13);
      if(pu){for(const e of [.06,p/2-.05,p-.12])tira(z,M.oscuro,L,s+e,s+e+.1,0,2.5,-.2,-.06);tira(z,M.oscuro,L,s,s+p,2.4,2.62,-.24,-.04)}else tira(z,M.aluminio,L,s,s+p,1,1.06,-.2,-.1)}
    for(let i=0;i<=n;i++)tira(z,M.aluminio,L,a+i*p-.05,a+i*p+.05,0,3.9,-.22,-.08);tira(z,Q.blanco,L,a-.5,b+.5,3.92,4.06,0,1.9);tira(z,M.lampara,L,a+1,b-1,3.9,3.92,.7,.95)}
  function borde(a,b,o={}){const L=lado(a,b),{l}=L;if(l<.05)return;const cu=(a[0]+b[0])/2,cv=(a[1]+b[1])/2,k=deQuien(cu,cv),z=F[k];
    const HU=nodos.map(([u,v])=>({s:(u-a[0])*L.du+(v-a[1])*L.dv,d:Math.abs((u-a[0])*L.dv-(v-a[1])*L.du)})).filter(q=>q.d<1.5&&q.s>-1&&q.s<l+1).map(q=>q.s);
    /* muro de servicio con portones, puertas y ventanas */
    const V_=[],plata=!o.calle,bus=L.l>200&&Math.abs(L.dv)<.05?SALAS_BUS.filter(q=>q.k[0]===k&&(k==='D'||cv<-140)).map(q=>L.du<0?[a[0]-q.u1,a[0]-q.u0]:[q.u0-a[0],q.u1-a[0]]).sort((p,q)=>p[0]-q[0]):[];let hu=[];if(l>14)for(let s=6+(l%9.2)/2;s<l-6;s+=9.2,cta++){if(HU.some(h=>Math.abs(h-s)<4.5)||bus.some(([p,q])=>s>p-4.8&&s<q+3.4))continue;V_.push([s,cta])}
    /* v187: puertas de las salidas de emergencia */
    const eme=Math.abs(L.du)>.3?EMES.map(q=>({q,s:(q.c-a[0])/L.du})).filter(({q,s})=>s>0&&s<l&&Math.abs(a[1]+L.dv*s-q.f)<1).map(({s})=>[s-.85/Math.abs(L.du),s+.85/Math.abs(L.du)]):[];for(let q=V_.length-1;q>=0;q--)if(eme.some(([p,w])=>V_[q][0]>p-4&&V_[q][0]<w+4))V_.splice(q,1);
    const ofi=o.calle&&Math.abs(L.dv)<.05&&cv<-105&&cv>-108&&cu>207&&cu<291?[Math.abs(233-a[0]),Math.abs(239.4-a[0])].sort((p,q)=>p-q):null; /* Objetos perdidos: frente abierto a la calle */
    if(ofi)for(let q=V_.length-1;q>=0;q--)if(V_[q][0]>ofi[0]-4&&V_[q][0]<ofi[1]+3)V_.splice(q,1);
    for(const [s,i] of V_)if(plata&&i%4===1&&(Math.abs(L.dv)<.05))hu.push(s);
    let c=0;for(const [p,q,y] of [...hu.map(s=>[s-2.1,s+2.1,3.6]),...bus.map(p=>[...p,3.9]),...(ofi?[[...ofi,3.36]]:[]),...eme.map(p=>[...p,2.35])].sort((p,q)=>p[0]-q[0])){tira(z,Q.muro,L,c,p,0,4.1,-.3,0,8);tira(z,Q.muro,L,p,q,y,4.1,-.3,0,8);c=q}for(const p of bus)salaBuses(z,L,...p);tira(z,Q.muro,L,c,l,0,4.1,-.3,0,8);
    for(const [s,i] of V_){const ab=hu.includes(s);
      if(plata&&(ab||k==='S'&&Math.abs(L.dv)<.05&&i%4!==2)){if(!ab)tira(z,Q.porton,L,s-2.05,s+2.05,0,3.5,0,.05,2);for(const e of [-2.14,2.06])tira(z,Q.tubo,L,s+e,s+e+.1,0,3.62,0,.1);tira(z,Q.tubo,L,s-2.14,s+2.16,3.5,3.63,0,.1);for(const e of [-2.5,2.5]){const [u,v]=L.en(s+e,.75);z.L.muros=null;z.cil(Q.am,u,v,.09,0,1.05,8);z.L.muros=z.mm}
        if(ab){const [u,v]=L.en(s);ABRE.push([u,v,-L.nu,-L.nv,k,i])}}
      else{tira(z,Q.blanco,L,s-1.1,s+1.1,0,2.3,0,.06);tira(z,Q.tubo,L,s-.012,s+.012,.02,2.27,.06,.065);for(const e of [-.16,.1])tira(z,M.oscuro,L,s+e,s+e+.06,1,1.12,.06,.1);tira(z,Q.rejilla,L,s+2.4,s+3.1,3.1,3.45,0,.04);if(i%3===0){tira(z,Q.rojo,L,s-2.3,s-1.75,.9,1.75,0,.16)}}
      tira(z,M.lampara,L,s-.8,s+.8,3.84,3.92,0,.28);
      tira(z,Q.tubo,L,s+4.4,s+4.54,0,4.1,0,.14)} /* bajante de aguas lluvias */
    /* franja blanca, vidrio del entrepiso con parales, y franja del piso 2 */
    const ex=.38/K;tira(z,Q.losa,L,-ex*.9,l+ex*.9,4.08,4.84,-.12,.38);tira(z,Q.agua,L,-.05,l+.05,7.75,8.84,-.12,.12);for(const y of [7.75,8.8])tira(z,M.aluminio,L,-.05,l+.05,y,y+.07,-.12,.2);
    fachadaAlta(z,L,HU,bus);
    let p=0;const V2=[];for(const h of [...HU].sort((x,y)=>x-y)){V2.push([p,h-1.6]);p=h+1.6}V2.push([p,l]);
    for(const [s0,s1] of V2)if(s1-s0>.1){tira(z,M.vidrio,L,s0,s1,4.84,7.75,.02,.07);for(let s=Math.ceil(s0/3.2)*3.2;s<=s1;s+=3.2)tira(z,M.aluminio,L,Math.max(s0,s-.05),Math.min(s1,s+.05),4.84,7.75,-.02,.18);for(const y of [5.9,7])tira(z,M.aluminio,L,s0,s1,y,y+.06,0,.12)}
    if(k==='S')choca(L);
    /* lo que queda entre el entrepiso y el vidrio: tapa por debajo del alero */
    return L}
  const n=T1.length;for(let i=0;i<n;i++){const a=T1[i],b=T1[(i+1)%n];
    if(a[0]===-231.8&&b[0]===-231.8)continue;
    const cu=(a[0]+b[0])/2,cv=(a[1]+b[1])/2;if(i>=3&&cu>-39&&cu<195.25&&cv>-67.6&&cv<112)continue; /* hall: ahí va la fachada de la calle */
    borde(a,b,{calle:cv>-121&&cu>195||cu>-48&&cv>70&&cv<213.2})}
  for(const [a,b] of [[[-79.5,71.6],[-79.5,113.5]],[[-79.5,113.5],[-38.4,113.5]]]){const L0=T1;borde2(a,b)}
  /* bordes del patio: ahí el contorno T1 no sirve para saber qué es afuera */
  function borde2(a,b){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),L=lado(a,b,PIE.D),z=F.D,ex=.3/K;tira(z,Q.muro,L,0,l,0,4.1,-.3,0,8);tira(z,Q.blanco,L,-ex,l,4.08,4.84,-.12,.3);tira(z,Q.blanco,L,-ex,l,7.75,a[1]>113&&b[1]>113?8.69:8.84,-.12,.3);tira(z,M.vidrio,L,0,l,4.84,7.75,.02,.07);for(let s=0;s<=l;s+=3.2)tira(z,M.aluminio,L,s,Math.min(l,s+.1),4.84,7.75,-.02,.18);
    for(let s=5;s<l-4;s+=8){tira(z,M.oscuro,L,s-.5,s+.5,0,2.15,0,.05);tira(z,M.oscuro,L,s+1.4,s+4.2,1.15,2.4,0,.03);tira(z,Q.vid,L,s+1.46,s+4.14,1.21,2.34,.03,.05)}}

  /* paredes entre el hall y cada muelle: el corredor del entrepiso las cruza */
  const pared=(a,b,HU,y1=8.15)=>{const L=lado(a,b,T1B),z=F.S;tira(z,M.muro,L,0,L.l,0,4.22,-.1,.1,3);const H=HU.map(([u,v,w])=>[(u-a[0])*L.du+(v-a[1])*L.dv,w]).sort((p,q)=>p[0]-q[0]);let c=0;for(const [s,w] of H){if(s-w/2>c)tira(z,M.muro,L,c,s-w/2,4.22,y1,-.1,.1,3);tira(z,M.muro,L,s-w/2,s+w/2,7.75,y1,-.1,.1,3);c=s+w/2}tira(z,M.muro,L,c,L.l,4.22,y1,-.1,.1,3);choca(L)};
  pared(DIAG[0],DIAG[1],[[-117.1,-135.4,8.4],[-125.7,-112.5,10.4]]);pared([195.2,-147.2],[195.2,-85.1],[[195.2,-135.4,7.4]]);pared([-106,71.6],[-79.9,71.6],[[-92.5,71.6,9.2]]);

  /* ---------- pisos, losas y cuartos ---------- */
  const cruza=(P,u,v,en)=>{const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],[p,q,w]=en==='v'?[0,1,u]:[1,0,v];if(a[p]>w!==b[p]>w)o.push(a[q]+(b[q]-a[q])*(w-a[p])/(b[p]-a[p]))}return o.sort((x,y)=>x-y)};
  /* tramo del contorno que contiene el punto, a lo largo de v o de u */
  const tramo=(P,u,v,en)=>{const L=cruza(P,u,v,en),w=en==='v'?v:u;for(let i=0;i+1<L.length;i+=2)if(L[i]<=w+.01&&L[i+1]>=w-.01)return[L[i]+.3,L[i+1]-.3];return null};
  for(const k of ['A','BC','D']){const P=PIE[k];placa(ZI[k],P,Q.piso,.024,[],6);const h=[...(k==='BC'?[]:HUECOS_E1.filter(q=>(q[2]>0)===(k==='D'))),...EMES.filter(q=>enPoli(P,q.u+3,q.v+2)).map(q=>[q.u,q.u1,q.v,q.v1])];placa(ZI[k],P,N.cielo1,4.06,h,4.8,true);placa(ZE[k],P,Q.piso,-.03,h,6)}
  const pared1=(z,u0,u1,v0,v1,hu=[],h=4.05)=>{z.L.muros=null;const m=z.mm;if(Math.abs(u1-u0)>Math.abs(v1-v0))z.mv(u0,u1,v0,hu,h,M.muro,.1);else z.mu(u0,v0,v1,hu,h,M.muro,.1);z.L.muros=m};
  /* z.mv y z.mu anotan choques; aquí nadie camina, así que se quitan los que agreguen */
  const sin=f=>{const a=muros.length;f();muros.length=a};
  sin(()=>{
    /* corredor de servicio a lo largo de cada muelle y cuartos a los lados; arriba, oficinas frente al pasillo de llegadas */
    const cuartos=(k,u0,u1,c,paso,e1)=>{const z=ZI[k],w=ZE[k],P=PIE[k],pu=[];for(let u=u0+paso/2;u<u1;u+=paso)pu.push([u,1.2]);
      if(!e1){for(const d of [-1.6,1.6])pared1(z,u0,u1,c+d,c+d,pu);
      for(let u=u0+paso;u<u1-2;u+=paso){const t=tramo(P,u,c,'v');if(!t)continue;pared1(z,u,u,t[0],c-1.6);pared1(z,u,u,c+1.6,t[1])}
      for(let u=u0+5;u<u1;u+=9)z.p(M.lampara,u,u+1.4,c-.15,c+.15,4.03,1,true)}
      if(e1){const [v0,s]=e1;pared1(w,u0,u1,v0,v0,pu,3.05);for(let u=u0+paso;u<u1-2;u+=paso){const t=tramo(P,u,v0+s,'v');if(t)pared1(w,u,u,s>0?v0:t[0],s>0?t[1]:v0,[],3.05)}
        /* escritorios: uno o dos por oficina */
        for(let u=u0+paso/2;u<u1;u+=paso)for(const d of [-3.4,3.4]){const t=tramo(P,u+d,v0+s,'v');if(!t)continue;const v=v0+s*4.2;if(s>0&&v>t[1]-1.4||s<0&&v<t[0]+1.4)continue;w.s(N.mader,u+d-.9,u+d+.9,.7,.75,v-.4,v+.4);for(const e of [-.8,.8])w.s(M.aluminio,u+d+e-.03,u+d+e+.03,0,.7,v-.35,v+.35);w.s(M.oscuro,u+d-.35,u+d+.35,.85,1.25,v-.05,v);w.s(N.grafito,u+d-.25,u+d+.25,.42,.5,v+.6,v+1.1);w.s(N.grafito,u+d-.25,u+d+.25,.5,1,v+1.05,v+1.12)}}};
    for(const [a,b] of [[195.6,239.8],[290.2,307.8],[357.2,518]])cuartos('A',a,b,-133,Math.min(18.4,b-a),null);for(const [a,b] of [[195.6,236.4],[288.4,325],[347,420.6],[431.4,518]])cuartos('A',a,b,-133,18.2,[-131.4,1]);cuartos('BC',-231.4,-128,-124.5,18.4,null);cuartos('D',-401.4,-299.2,194.5,18.4,null);cuartos('D',-256.8,-150,194.5,18.4,null);
    /* lo que se vería del entrepiso vacío alrededor de las escaleras a las salas de bus */
    for(const [u0,u1,v0,v1] of HUECOS_E1.slice(0,2)){const z=v0>0?ZE.D:ZE.A;for(const v of [v0,v1])z.s(M.muro,u0-.06,u1+.06,-.66,3.52,v-.06,v+.06);for(const u of [u0,u1])z.s(M.muro,u-.06,u+.06,-.66,3.52,v0,v1)}
    pared1(ZI.D,-79.8,-34.4,141,141,[[-57,1.2]]);pared1(ZI.D,-79.8,-34.4,176,176,[[-57,1.2]]);pared1(ZI.D,-79.8,-79.8,114,213,[[128,1.2],[160,1.2],[195,1.2]]);pared1(ZI.D,-146,-80,190,190,[[-112,1.2]]);pared1(ZI.D,-93,-93,72,150,[[90,1.2],[120,1.2]]);
    /* escaleras exteriores del costado norte del muelle D: ahí la vía de servicio queda más lejos del muro */
    for(const u of [-108]){const z=F.D,s=z.s,v0=214.95,v1=216.3,n=27;for(let i=0;i<n;i++)s(M.aluminio,u-7+i*.36,u-7+i*.36+.4,(i+1)*4.66/n-.05,(i+1)*4.66/n,v0,v1);
      s(M.aluminio,u+2.7,u+4.6,4.58,4.66,v0,v1);for(const v of [v0+.04,v1-.04]){const g=new T.BoxGeometry(9.72*K*1.13,.24,.05);g.rotateZ(Math.atan2(4.66,9.72*K));g.translate(X(u-2.1),2.28,Z(v));z.L.pon(Q.tubo,g)}
      for(let i=0;i<=n;i+=3)s(M.aluminio,u-7+i*.36,u-7+i*.36+.05,i*4.66/n,i*4.66/n+1.02,v1-.06,v1);{const g=new T.BoxGeometry(9.72*K*1.13,.05,.05);g.rotateZ(Math.atan2(4.66,9.72*K));g.translate(X(u-2.1),3.35,Z(v1-.03));z.L.pon(M.aluminio,g)}
      s(M.aluminio,u+2.7,u+4.6,5.62,5.68,v1-.06,v1);s(M.aluminio,u+4.55,u+4.6,5.62,5.68,v0,v1);for(const e of [2.8,4.5])s(M.aluminio,u+e-.03,u+e+.03,4.66,5.68,v1-.06,v1);for(const e of [2.85,4.4])s(Q.tubo,u+e-.06,u+e+.06,0,4.58,v1-.2,v1-.08);
      s(M.oscuro,u+3.05,u+4.15,4.7,6.85,214.7,215.05)}
    /* portones abiertos: adentro, tractor y carretas de equipaje */
    for(const [u,v,du,dv,k,i] of ABRE){if(k==='S')continue;const g=Math.atan2(du,dv);pon('mula',u+du*3.4,v+dv*3.4,g);if(i%8===1)pon('carreta',u+du*6.4,v+dv*6.4,g);ZI[k].p(M.lampara,u-.8,u+.8,v+dv*4-.15,v+dv*4+.15,4.02,1,true)}
  });

  /* ---------- patio de equipajes: detrás de las bandas, a nivel de plataforma ---------- */
  sin(()=>{const z=ZI.S,z2=zona(P1);
    for(const r of [[-29.6,195,-147,-122.2],[-112.6,-30.4,-146,-98.2]]){z.p(Q.piso,...r,.03,6)}
    /* banda de clasificación: óvalo plano por donde dan vuelta las maletas; los carros cargan a los lados */
    const ovalo=(w,cu,cv,l,a=2.2)=>{const f=(r,m,y0,y1,h)=>{const s=new T.Shape(),L=(l/2-a)*K;s.absarc(L,0,r,-Math.PI/2,Math.PI/2);s.absarc(-L,0,r,Math.PI/2,Math.PI*1.5);if(h){const q=new T.Path();q.absarc(L,0,h,-Math.PI/2,Math.PI/2);q.absarc(-L,0,h,Math.PI/2,Math.PI*1.5);s.holes.push(q)}const g=new T.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false,curveSegments:10});g.rotateX(-Math.PI/2);g.translate(X(cu),y0,Z(cv));w.L.pon(m,g)};f(a,M.aluminio,0,.62,a-1.15);f(a-.08,N.cinta,.62,.66,a-1.07)};
    /* cinta elevada entre dos puntos, con sus patas */
    const alta=(w,A,B,ya,yb)=>{const x0=X(A[0]),z0=Z(A[1]),dx=X(B[0])-x0,dz=Z(B[1])-z0,h=Math.hypot(dx,dz),l=Math.hypot(h,yb-ya),pz=(m,a,b,y0,y1)=>{const g=new T.BoxGeometry(b-a,y1-y0,l);g.translate((a+b)/2,(y0+y1)/2,0);g.rotateX(-Math.atan2(yb-ya,h));g.rotateY(Math.atan2(dx,dz));g.translate(x0+dx/2,(ya+yb)/2,z0+dz/2);w.L.pon(m,g)};pz(N.cinta,-.5,.5,-.06,0);pz(M.aluminio,-.6,-.5,-.25,.22);pz(M.aluminio,.5,.6,-.25,.22);pz(N.gris,-.5,.5,-.25,-.2);for(let s=2;s<h;s+=5){const t=s/h,y=ya+(yb-ya)*t;if(y>.9)for(const e of [-.55,.55]){const px=x0+dx*t-dz/h*e,pz2=z0+dz*t+dx/h*e,g=new T.BoxGeometry(.09,y-.2,.09);g.translate(px,(y-.2)/2,pz2);w.L.pon(Q.am,g)}}};
    const grupo=(w,cu,cv,l,pared)=>{ovalo(w,cu,cv,l);alta(w,[cu-l/2+3,pared],[cu-l/2+3,cv+Math.sign(pared-cv)*2.4],3.4,.75);w.p(N.amar,cu-l/2-1,cu+l/2+1,cv-3.4,cv-3.25,.036);w.p(N.amar,cu-l/2-1,cu+l/2+1,cv+3.25,cv+3.4,.036);for(let i=0;i<3;i++)pon('carreta',cu-6+i*3.9,cv-4.6,Math.PI/2);pon('mula',cu+5.2,cv-4.6,Math.PI/2)};
    for(const u of [-8,30,68,106])grupo(z,u,-134.5,26,-122.4);for(const u of [-88,-52])grupo(z,u,-121,24,-98.4);
    alta(z,[-24,-124.2],[136,-124.2],3.4,3.4);alta(z,[-100,-100.6],[-42,-100.6],3.4,3.4);
    for(let u=-20;u<195;u+=18){z.cil(M.col,u,-141.5,.45,0,8,14);z.cil(M.col,u,-127.5,.45,0,8,14)}for(let u=-104;u<-34;u+=18)for(const v of [-140,-112])if(!(v>-120&&u<-110))z.cil(M.col,u,v,.45,0,8,14);
    for(let u=-26;u<192;u+=9)for(const v of [-138,-131])z2.p(M.lampara,u,u+2,v-.15,v+.15,8.05,1,true);for(let u=-104;u<-34;u+=9)for(const v of [-134,-120,-106])z2.p(M.lampara,u,u+2,v-.15,v+.15,8.05,1,true);
    /* cuarto de equipos debajo de inmigración */
    pared1(z,139.9,139.9,-146.8,-122.2,[[-134,2.4]],4.2);for(const u of [150,162,174,186]){z.s(Q.maq,u-3,u+3,0,2.6,-136,-132);z.s(Q.rejilla,u-2.6,u+2.6,.5,2.2,-136.06,-136);z.s(Q.tubo,u-.4,u+.4,2.6,4.1,-134.6,-133.4)}
  });
  /* equipos parqueados: una malla por clase */
  {const o=new T.Object3D();for(const k in puestos){const L=puestos[k],m=new T.InstancedMesh(geoDe(EQ[k]),maquina,L.length);L.forEach(([x,y,g],i)=>{o.position.set(x,.02,y);o.rotation.y=g;o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;TT.add(m)}}

  /* ---------- cubierta ---------- */
  for(const k of ['A','BC','D'])placa(ZR[k],PIE[k],Q.cub,MU+.68,k==='D'?[[-81.8,-34.8,113.6,155.8],VIP_NA]:[],6);placa(ZR.S,TECHO,Q.cub,ALTO+.72,[],6);
  {const V0=(a,b)=>{const [c,d]=[VACIO[2],VACIO[3]];return 0};
    /* pasarela del patio: techo, piso y columnas */
    const z=ZR.D;z.p(Q.cub,-45.3,-38.3,71.4,113.6,MU+.68,6);z.s(N.fach,-45.35,-45.1,MU,MU+.7,71.6,113.5);z.s(N.fach,-38.5,-38.25,MU,MU+.7,71.6,113.5)}
  for(const [a,b,c,d] of PANELES){const u0=a/10,u1=b/10,v0=c/10,v1=d/10,t=enPoli(TECHO,(u0+u1)/2,(v0+v1)/2),h=(t?ALTO:MU)+.95,k=t?'S':v0>71?'D':u0>195?'A':'BC';ZR[k].p(Q.solar,u0,u1,v0,v1,h,2);for(let u=u0+1;u<u1;u+=4)ZR[k].s(M.aluminio,u-.04,u+.04,h-.26,h-.03,v0+.2,v1-.2)}

  /* ---------- patio entre el hall nacional y el muelle D ---------- */
  const zp=zona(P1);sin(()=>{const s=zp.s;
    zp.p(N.anden,-76.2,-38.5,71.8,113.4,.03,3.6);
    s(N.fach,-45.3,-38.3,7.75,8.68,71.7,113.4);for(const v of [77,90,103])for(const u of [-44,-39.6])zp.cil(M.col,u,v,.4,0,7.8,14);
    /* cuerpo bajo junto al corredor, con su cubierta café, como en la foto aérea */
    s(Q.muro,-79.4,-76.3,0,4.3,71.8,113.4);s(Q.cafe,-79.5,-76.2,4.3,4.42,71.7,113.4);s(Q.blanco,-76.32,-76.15,4.1,4.6,71.7,113.4);
    /* pérgola */
    for(let v=99.6;v<104;v+=.62)s(M.aluminio,-75.6,-49.6,3.5,3.62,v,v+.16);for(const u of [-75,-67,-59,-50.4])for(const v of [99.7,103.9])s(Q.blanco,u-.09,u+.09,0,3.5,v-.09,v+.09);
    /* pista, jardineras, bancas y parasoles */
    s(Q.hielo,-73.8,-62.6,0,.14,92,98.8);for(const r of [[-73.8,-62.6,91.9,92],[-73.8,-62.6,98.8,98.9],[-73.9,-73.8,91.9,98.9],[-62.6,-62.5,91.9,98.9]])s(M.vsala,r[0],r[1],.14,1.15,r[2],r[3]);
    for(const [u0,u1,v0,v1] of [[-73.6,-62.4,86.2,89.6],[-58,-52.6,93.8,96]]){s(N.grisc,u0,u1,0,.45,v0,v1);s(Q.tierra,u0+.15,u1-.15,.45,.48,v0+.15,v1-.15);for(let u=u0+.8;u<u1-.4;u+=1.25)for(let v=v0+.8;v<v1-.3;v+=1.2){const r=.45+az()*.22,g=new T.IcosahedronGeometry(r,1);g.scale(1,.8+az()*.5,1);g.translate(X(u),.5+r*.5,Z(v));zp.L.pon(az()>.5?Q.hoja:Q.hoja2,g)}}
    for(const [u0,v] of [[-73.4,83.6],[-70.8,84],[-68.2,84.2],[-65.6,84.4],[-58,81.8],[-55.4,82],[-52.8,82],[-50.2,82],[-59.4,93],[-55.8,93]]){s(N.mader,u0,u0+1.7,.4,.47,v-.24,v+.24);for(const e of [.2,1.5])s(M.aluminio,u0+e-.04,u0+e+.04,0,.4,v-.2,v+.2)}
    for(const [u,v] of [[-59,90.8],[-56.4,90.6],[-53.6,92.8],[-59.4,98.6],[-57,98.4]]){zp.cil(M.aluminio,u,v,.04,0,2.6,8);const g=new T.ConeGeometry(1.35,.5,8);g.translate(X(u),2.7,Z(v));zp.L.pon(M.oscuro,g);zp.cil(N.mader,u,v,.5,.7,.75,14)}
    for(const [u0,u1,v0,v1] of [[-51.2,-46.4,103.4,106.6],[-51,-46.6,107,110.4]]){s(Q.vino,u0,u1,2.9,3,v0,v1);for(const u of [u0+.1,u1-.1])for(const v of [v0+.1,v1-.1])s(M.aluminio,u-.04,u+.04,0,2.9,v-.04,v+.04)}
  });
  /* ---------- cuarto de máquinas junto al muelle A: enfriadores a cielo abierto ---------- */
  sin(()=>{const z=F.A,s=z.s,u0=207,u1=229,v0=-106.2,v1=-90.6;for(const r of [[u0,u1,v1-.3,v1],[u1-.3,u1,v0,v1]])s(Q.muro,r[0],r[1],0,5.4,r[2],r[3]);s(Q.piso,u0,u1-.3,2.4,2.6,v0,v1-.3);
    for(const [a,b,c,d] of [[208,213,-105,-100.4],[214.4,219.4,-105,-100.4],[221,227.6,-105.4,-100],[208.4,212,-98,-92.4],[213.6,217.2,-98,-92.4],[221,227.6,-98,-92.4]]){s(Q.maq,a,b,2.6,4.7,c,d);s(Q.rejilla,a+.2,b-.2,3,4.3,c-.04,d+.04);for(let u=a+.9;u<b-.5;u+=1.7)for(let v=c+1;v<d-.6;v+=1.9){const g=new T.CylinderGeometry(.66,.66,.24,16);g.translate(X(u),4.82,Z(v));z.L.pon(Q.rejilla,g)}}
    for(const u of [207.4,218,228.4])s(Q.blanco,u-.12,u+.12,5.4,5.65,v0,v1);for(const v of [-106,-99,-91])s(Q.blanco,u0,u1,5.4,5.65,v-.12,v+.12);
    /* lucernarios del volumen que sale hacia el parqueadero, como en la foto aérea */
    for(const v of [-113.7,-108.4,-103.2,-97.7,-92.4,-86.9]){ZR.A.s(Q.blanco,321.4,335.4,MU+.68,MU+1.2,v-1.7,v+1.7);ZR.A.s(Q.vid,321.6,335.2,MU+1.2,MU+1.26,v-1.5,v+1.5)}
  });
  return Q}
