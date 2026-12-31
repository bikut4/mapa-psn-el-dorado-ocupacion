/* v179: pisos de arriba. Bloque de oficinas de aerolíneas (pisos 2, 3 y 4, detrás de los mostradores internacionales), salas VIP del
   piso 3, escaleras fijas con sus descansos y núcleo de ascensores entre el hall nacional y el muelle D.
   Dato: pasillos, oficinas, baños, ascensores, escaleras y contorno de las salas (mapa público de El Dorado). Supuesto: alturas, muebles
   y puertas. Lo que no es para el público queda como puerta cerrada, sin nombre. Las salidas de emergencia (v187) están en
   emergencia.js y su sitio es supuesto: ninguna fuente pública confirma dónde quedan. */
import * as T from 'three';
import {X,Z,U,V,K,P2,P3,P4,EMES,L2_OF,L3_OF,L4_OF,FR_OF} from './planta.js';
import {nombreVip} from './nombres.js';
/* cajas de las escaleras fijas: a lo largo de `e`, abiertas hacia `s` */
export const ESC={
  A:{e:'u',a0:57.4,a1:64.8,b0:-73.8,b1:-70,s:1},B:{e:'u',a0:119,a1:126.4,b0:-75,b1:-71.3,s:1},
  C:{e:'u',a0:-69.6,a1:-62.4,b0:-53.2,b1:-49.2,s:1},
  N:{e:'v',a0:41.2,a1:48.4,b0:-28.9,b1:-25.1,s:1},
  D1:{e:'u',a0:-78.8,a1:-71.2,b0:106,b1:110.4,s:1},D2:{e:'u',a0:-60.6,a1:-53.4,b0:106,b1:110.4,s:-1},
  O1:{e:'u',a0:48.8,a1:54.6,b0:-116.4,b1:-112.3,s:1},O2:{e:'u',a0:158.2,a1:163.9,b0:-117.7,b1:-113.8,s:1},
  VI:{e:'u',a0:-108.9,a1:-103.3,b0:-144.7,b1:-140.9,s:-1},VL:{e:'u',a0:-34.4,a1:-26.8,b0:-124.1,b1:-120.3,s:-1}};
for(const q of EMES)ESC['E'+q.k]={e:'u',a0:q.u,a1:q.u1,b0:q.v,b1:q.v1,s:1};
const rect=q=>q.e==='u'?[q.a0,q.a1,q.b0,q.b1]:[q.b0,q.b1,q.a0,q.a1];
export const huecosEsc=(...k)=>k.map(k=>rect(ESC[k]));
/* salas VIP del piso 3 */
export const VIP_AV=[[-115.4,-145.3],[-58.4,-145.5],[-58.4,-134.8],[-64,-132],[-74,-131.2],[-82,-131.6],[-87.6,-132.6],[-87.6,-122],[-85.4,-110],[-80,-100.6],[-75,-95.2],[-70,-95.2],[-62,-103],[-58.4,-108],[-51,-101.2],[-74.6,-75.4],[-81,-73.6],[-88,-73.4],[-94,-74.2],[-101,-78],[-105,-85],[-108,-90],[-94.1,-91.6],[-94.1,-124],[-99.8,-124],[-99.8,-132.4],[-107,-131.6],[-115.4,-133.6]];
export const VIP_LA=[[-58.2,-108.1],[-50.9,-101.1],[-38.2,-114.8],[-26.4,-116.5],[-26.4,-124.2],[-53.4,-124.2],[-54.3,-116.8]];
export const VIP_NA=[[-97.2,163.6],[-48.4,163.6],[-48.4,199],[-133,199],[-133,184],[-121,173],[-108.4,168.4],[-97.2,168.4]];
/* techo alto del bloque del muelle D: en la foto aérea es una sola cubierta, más alta que la del muelle */
const BLOQUE_D=[[-83.4,112.4],[-79.5,112.4],[-79.5,104.3],[-52.7,104.3],[-52.7,112.4],[-34.1,112.4],[-34.1,212.6],[-134.4,214],[-134.4,182.6],[-121.4,171.6],[-106.6,162.6],[-97.6,151],[-90.6,136]];

export function creaPisos(C){
  const {M,N,D,alto4,zona,placa,poli,mo,lugar,ascensor,nom,senal,bano,perZ,punto,muros,pisos,enMapa,cuesta,baranda,marca,std2,bancas,mesa,COL}=C;
  const plana=y=>zona(y,undefined,false);
  /* ---- escalera fija de dos tramos por vuelta ---- */
  function gradas(k,ya,yb,vu=1,o={}){const q=ESC[k],{e,a0,a1,b0,b1,s}=q,z=plana(ya),zb=plana(yb),H=yb-ya,m=(b0+b1)/2,ent=s>0?a1:a0,fon=s>0?a0:a1,de=1.35,x0=fon+s*de,x1=vu>1?ent-s*de:ent,L1=(b0+m)/2,L2=(m+b1)/2,hw=(m-b0)*K/2-.1,
      P=(a,b,y)=>e==='u'?[a,b,y]:[b,a,y],cj=(w,mt,a,c,y0,y1,b,d,solo)=>{const r=[Math.min(a,c),Math.max(a,c)];return e==='u'?w[solo?'s':'c'](mt,...r,y0,y1,b,d):w[solo?'s':'c'](mt,b,d,y0,y1,...r)},
      pi=(a,c,b,d,y)=>{const r=e==='u'?[a,c,b,d]:[b,d,a,c],u=[X(Math.min(r[0],r[1])),X(Math.max(r[0],r[1]))],v=[Z(Math.min(r[2],r[3])),Z(Math.max(r[2],r[3]))];pisos.push({n:'Escalera',x0:u[0],x1:u[1],z0:v[0],z1:v[1],en:(x,w)=>x>=u[0]&&x<=u[1]&&w>=v[0]&&w<=v[1]?y:null})};
    const tramo=(l,A,B,y0,y1)=>{cuesta('Escalera',P(A,l,y0),P(B,l,y1),hw,.2);const n=Math.round((y1-y0)/.17),w=hw/K;for(let i=0;i<n;i++){const p=A+(B-A)*i/n,r=A+(B-A)*(i+1)/n,y=y0-ya+(y1-y0)*(i+1)/n;cj(z,N.grisc,p,r,Math.max(0,y-.36),y,l-w-.06,l+w+.06,1);cj(z,N.amar,p,p+(B-A)/n*.12,y,y+.006,l-w,l+w,1)}};
    for(let j=0;j<vu;j++){const y0=ya+H*j/vu,y2=ya+H*(j+1)/vu,ym=(y0+y2)/2;tramo(L1,x1,x0,y0,ym);tramo(L2,x0,x1,ym,y2);pi(fon,x0,b0,b1,ym);cj(z,N.grisc,fon,x0,ym-ya-.25,ym-ya,b0,b1,1);if(vu>1){const u=j===vu-1;pi(x1,ent,u?m:b0,b1,y2);cj(z,N.grisc,x1,ent,y2-ya-.25,y2-ya,u?m:b0,b1,1);if(!u){cj(z,M.vsala,ent-.05,ent+.05,y2-ya,y2-ya+1.05,b0,b1,1);cj(z,M.aluminio,ent-.05,ent+.05,y2-ya+1.03,y2-ya+1.1,b0,b1,1);const r=P(ent,b0),w=P(ent,b1);muros.push([Math.min(X(r[0]),X(w[0]))-.05,Math.max(X(r[0]),X(w[0]))+.05,Math.min(Z(r[1]),Z(w[1]))-.05,Math.max(Z(r[1]),Z(w[1]))+.05,y2,y2+1.05])}}}
    /* muros alrededor hasta la losa, muro del medio, y baranda arriba */
    const h=H-(o.losa??.35),mt=o.mt||M.muro;cj(z,mt,a0,a1,0,h,b0-.1,b0+.02);cj(z,mt,a0,a1,0,h,b1-.02,b1+.1);cj(z,mt,fon-.06,fon+.06,0,h,b0,b1);cj(z,M.muro,x0,x1,0,H+1.05,m-.06,m+.06);if(!o.bajo)cj(z,mt,x1-.05,x1+.05,0,H/vu-(vu>1?.3:.35),m,b1);if(vu>1)cj(z,mt,x1,ent,0,H/vu-.25,m-.05,m+.05);
    const hh=[[a0,a1,b0,'b'],[a0,a1,b1,'b']];for(const [p,r,b] of hh){cj(zb,M.vsala,p,r,.05,1.05,b-.05,b+.05);cj(zb,M.aluminio,p,r,1.03,1.1,b-.05,b+.05,1);cj(zb,N.fach,p,r,-.5,.05,b-.05,b+.05,1)}cj(zb,M.vsala,fon-.05,fon+.05,.05,1.05,b0,b1);cj(zb,M.aluminio,fon-.05,fon+.05,1.03,1.1,b0,b1,1);if(!o.sigue){cj(zb,M.vsala,ent-.05,ent+.05,.05,1.05,b0,m);cj(zb,M.aluminio,ent-.05,ent+.05,1.03,1.1,b0,m,1)}
    if(vu>1){cj(zb,M.vsala,Math.min(x1,ent),Math.max(x1,ent),.05,1.05,m-.05,m+.05)}
    const dir=e==='u'?(s>0?'u+':'u-'):(s>0?'v+':'v-'),pn=e==='u'?[ent+s*.1,L2]:[L2,ent+s*.1];if(!k.startsWith('E'))nom(z,'Escalera ↑',...pn,2.1,dir,1.5,COL.gris);
    puntos_.push([k,ya,...P(ent+s*1.4,L1)],[k,yb,...P(ent+s*1.4,L2)]);tapas.push([k,yb,...P(ent+s*.12,L2).slice(0,2),dir,e])}
  const puntos_=[],tapas=[];

  /* ---- oficina: frente de vidrio con puerta abierta, escritorio y sillas ---- */
  const AZO='#1f3a63';
  function oficina(z,[u0,u1,v0,v1,dir,,n],q=.5,h=2.85,fr){const o=dir[0]==='v',s=dir[1]==='+'?1:-1,a0=o?u0:v0,a1=o?u1:v1,f=o?(s>0?v1:v0):(s>0?u1:u0),H=o?v1-v0:u1-u0,w=a1-a0,g=o?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2),
      c=(m,p,r,y0,y1,d0,d1,solo)=>{const A=f-s*d0,B=f-s*d1,x=Math.min(A,B),y=Math.max(A,B);o?z[solo?'s':'c'](m,p,r,y0,y1,x,y):z[solo?'s':'c'](m,x,y,y0,y1,p,r)},at=(p,d)=>o?[p,f-s*d]:[f-s*d,p],b0=fr?fr[0]:a0,b1=fr?fr[1]:a1,fw=b1-b0,ba=H<4.5,p0=b0+Math.max(.9,Math.min(fw-.9,fw*(ba?.2:q))),pu=.72;
    alto4(z,u0,u1,v0,v1,h);z.p(M.tapete,u0,u1,v0,v1,.014,2.4);c(M.muro,a0,a1,0,h,H-.1,H);for(const p of [a0,a1-.1])c(M.muro,p,p+.1,0,h,0,H);
    for(const [p,r] of [[a0+.1,p0-pu],[p0+pu,a1-.1]])if(r-p>.06){c(M.vsala,p,r,.1,2.3,.02,.07);c(M.aluminio,p,r,0,.1,0,.1,1)}for(const p of [p0-pu,p0+pu-.07])c(M.aluminio,p,p+.07,0,2.3,-.01,.1);c(N.blanco,a0,a1,2.3,h,0,.1,1);
    const [C,CL]=marca(n,'banco');nom(z,n,...at((b0+b1)/2,-.03),2.55,dir,Math.min(fw-.3,3.2),C,6.4,CL);
    const ds=ba?H-1.55:Math.min(H-2.2,3.4),m=ba?p0+Math.min(2.9,(b1-p0)*.6):(b0+b1)/2,an=Math.min(w-1.6,2.6);
    c(N.mader,m-an/2,m+an/2,.7,.76,ds,ds+.75);c(N.gris,m-an/2,m-an/2+.06,0,.7,ds,ds+.75);c(N.gris,m+an/2-.06,m+an/2,0,.7,ds,ds+.75);c(N.gris,m-an/2,m+an/2,.1,.7,ds+.02,ds+.06);c(M.oscuro,m-.32,m+.32,.86,1.22,ds+.3,ds+.34,1);
    perZ(z,...at(m,ds+(ba?1.12:1.35)),g,Math.round(a0)&1?'f1':'m1',C==='#fff'||C==='#f4f2ee'?CL:C);
    if(w>5&&!ba)for(let p=a0+.7;p<a1-.8;p+=.75){if(Math.abs(p-p0)<1.6||p>a0+4)continue;c(M.silla,p-.26,p+.26,.4,.46,.9,1.42);c(M.silla,p-.26,p+.26,.46,.92,.86,.92,1);c(M.aluminio,p-.2,p+.2,0,.4,1.1,1.2,1)}
    if(H>5.4&&w>3)c(M.veta,a0+.4,a1-.4,0,1.9,H-.5,H-.1);
    for(let p=a0+w/(w>8?4:2);p<a1;p+=w/2)c(M.lampara,p-.7,p+.7,h-.05,h-.01,H*.45,H*.45+.35,1);
    const e=at(p0,ba?.9:ds-.9);punto(z,{t:'tienda',u:e[0],v:e[1],r:1.5,n,tipo:'banco'});lugar(z.y,u0,u1,v0,v1,n)}
  /* puerta cerrada: espacio que no es para el público */
  const cerrada=(z,p,v,s)=>{z.s(N.gris,p-.95,p+.95,0,2.25,v+s*.1,v+s*.16);z.s(N.panel,p-.86,p-.02,.02,2.16,v+s*.15,v+s*.18);z.s(N.panel,p+.02,p+.86,.02,2.16,v+s*.15,v+s*.18);z.s(M.aluminio,p+.1,p+.16,.95,1.15,v+s*.18,v+s*.24)};
  const luces=(z,u0,u1,v,y,pa=5)=>{for(let u=u0+pa/2;u<u1;u+=pa)z.p(M.lampara,u-.8,u+.8,v-.16,v+.16,y,1,true)};

  /* =====================  BLOQUE DE OFICINAS, DETRÁS DE LOS MOSTRADORES INTERNACIONALES  ===================== */
  {const z2=zona(P2),z3=zona(P3),z4=zona(P4),U0=35,U1=184,VN=-131,VS=-111.7,NC=-121.6,SC=-119.2,h3=P4-P3-.35,h4=2.9;
    /* piso 2 (v181): la red de pasillos del mapa público. Se entra por los dos lados del hall; el pasillo largo va detrás de las tiendas y tiene
       dos ensanches: el occidental, con las oficinas, y el oriental, con los ascensores. Las medidas a lo ancho van apretadas unos 3 m, porque
       aquí el muro de los mostradores queda más atrás que en ese mapa. */
    const S=-121.6,B=-114.2,E=-111.8,H=4.6,mv=(u0,u1,v,hu=[])=>z2.mv(u0,u1,v,hu,H),mu=(u,v0,v1,hu=[])=>z2.mu(u,v0,v1,hu,H);
    mu(23.4,-124.4,-122.4);mu(192.6,-124.4,-111.5);mu(188.5,S,-111.5);
    mv(27.2,46.7,S);mu(46.7,S,-119.4);mv(41.5,46.7,-119.4);mu(41.5,-119.4,-117.2);mv(41.5,44.4,-117.2);mu(44.4,-117.2,B,[[-115.7,2.8]]);mv(44.4,87.5,B,[[56.7,8.2],[65.55,8.7],[83.95,6.7]]);
    mu(69,-124.4,-119.2);mv(69,85.5,-119.2,[[74,9.8]]);mu(79,-119.2,-116.5);mv(79,85.5,-116.5,[[82.25,6.3]]);mu(85.5,-124.4,-116.5);
    mu(87.5,S,-117.2);mu(87.5,-117.2,B,[[-115.7,2.8]]);mv(87.5,188.5,S,[[93.75,12.3],[136.35,8.5],[155.1,3]]);
    mu(132,S,E);mv(132,166.8,E);mu(166.8,-113.6,E);mu(133.9,-116.2,-113.6);mu(140.1,-116.2,-113.6);mv(133.9,140.1,-113.6);
    mu(140.7,S,-113.6,[[-119.7,3.6]]);mv(140.7,153.5,-113.6);mu(153.5,S,-113.6);mu(159.6,S,-120.2);mv(159.6,162.2,-120.2);mu(162.2,-120.2,-117.8);mv(156.7,166.8,-117.8);mu(156.7,-117.8,-113.6);mu(166.8,-117.8,-113.6);mv(156.7,166.8,-113.6,[[165.3,2.6]]);mu(156.7,S,-120.2);mv(156.7,159.6,S);
    for(const l of L2_OF)oficina(z2,l,l[1]-l[0]>12&&l[4]==='v-'&&!FR_OF[l[7].split('|')[1]]?.3:.5,2.85,FR_OF[l[7].split('|')[1]]);
    /* puertas de lo que no es para el público */
    for(const u of [33,39])cerrada(z2,u,S,-1);for(const u of [48.4,75])cerrada(z2,u,B,-1);for(const u of [106,121,166,178])cerrada(z2,u,S,-1);cerrada(z2,147,-113.6,1);cerrada(z2,160,E,-1);
    /* cielo donde no hay piso 3 encima, y luces */
    for(const r of [[23.4,U0,-124.4,-111.6],[U1,192.6,-124.4,-111.5]])z2.p(N.cielo1,...r,4.18,4.8,true);
    luces(z2,24,188,-123.1,4.62,6);luces(z2,46,69,-118.5,4.62,6);luces(z2,46,86,-115.3,4.62,6);luces(z2,133,140,-119.4,4.62,3.5);luces(z2,133,166,-112.6,4.62,6);z2.p(M.lampara,154.9,155.3,-120,-115,4.62,1,true);z2.p(M.lampara,190.3,190.7,-120,-113,4.16,1,true);z2.p(M.lampara,25.1,25.5,-120,-113,4.16,1,true);
    lugar(P2,23.4,192.6,-124.4,S,'Pasillo de oficinas de aerolíneas, piso 2');lugar(P2,44.4,87.5,S,B,'Oficinas de aerolíneas, piso 2');lugar(P2,132,166.8,S,E,'Oficinas de aerolíneas, piso 2');lugar(P2,132,140.6,S,-113.6,'Ascensores a las oficinas, pisos 3 y 4');lugar(P2,188.5,192.6,S,-111.5,'Entrada oriental a las oficinas');lugar(P2,23.4,27.2,-122.4,-111.5,'Entrada occidental a las oficinas');
    /* avisos: en las dos entradas, desde el hall y en cada cruce */
    const ofi=[{t:'Oficinas de aerolíneas ↑'},{t:'Pisos 2, 3 y 4 · 🛗 Ascensor'}],dq=(k,L)=>{const n=[...new Set(L.map(l=>l[6]))],F=[`PISO ${k}`];let a='';for(const x of n){if(a&&a.length+x.length>31){F.push(a);a=''}a+=(a?' · ':'')+x}return [...F,a]};
    senal(z2,190.5,-111.1,'v+',ofi,3.25,3.7);senal(z2,25.3,-111.1,'v+',ofi,3.25,3.5);
    senal(z2,40,-103.4,'u+',[{t:'← ↑ Oficinas, pisos 2, 3 y 4'}],4.6,5);senal(z2,176,-103.4,'u-',[{t:'↖ Oficinas, pisos 2, 3 y 4'}],4.6,5);
    for(const [u,v,d] of [[27.06,-117,'u-'],[188.36,-117,'u+']])[...dq(2,L2_OF),...dq(3,L3_OF),...dq(4,L4_OF)].forEach((t,i)=>nom(z2,t,u,v,3.2-i*.215,d,3.1,t.startsWith('PISO')?'#0f7a4d':COL.gris,14.4));
    senal(z2,29,-123,'u-',[{t:'🛗 Pisos 3 y 4 ↑'}],2.95,2.2);senal(z2,86.6,-123,'u-',[{t:'🛗 Pisos 3 y 4 ↑'}],2.95,2.2);senal(z2,131.6,-123,'u-',[{t:'🛗 Pisos 3 y 4 →'}],2.95,2.2);senal(z2,141,-123,'u+',[{t:'← 🛗 Pisos 3 y 4'}],2.95,2.2);senal(z2,186.6,-123,'u+',[{t:'🛗 Pisos 3 y 4 ↑'}],2.95,2.2);
    nom(z2,'🛗 Suba aquí a los pisos 3 y 4',137,-116.35,3.35,'v-',5.4,COL.gris,8);
    /* losas de los pisos 3 y 4 */
    const R=[[U0,VN],[U1,VN],[U1,VS],[U0,VS]],H4=huecosEsc('O1','O2'),H3=huecosEsc('O2');poli('Oficinas, piso 3',P3,R,H3);placa(z3,R,M.piso,0,H3);placa(z3,R,N.techo,-.35,H3,6,true);poli('Oficinas, piso 4',P4,R,H4);placa(z4,R,M.piso,0,H4);placa(z4,R,N.cielo1,-.35,H4,4.8,true);placa(z4,R,N.cielo1,h4,[],4.8,true);
    lugar(P3,U0,U1,VN,VS,'Oficinas de aerolíneas, piso 3');lugar(P4,U0,U1,VN,VS,'Oficinas de aerolíneas, piso 4');
    /* fachadas: ventanas hacia el hall y hacia las salas de embarque */
    for(const [v,d,m] of [[VS,1,N.panel],[VN,-1,N.fach]]){const b=(mt,y0,y1,e=.14)=>z3.s(mt,U0-.1,U1+.1,y0,y1,v-e,v+e);b(m,-.5,.95);b(M.vidrio,.95,2.5,.03);b(m,2.5,4.55);b(M.vidrio,4.55,6.1,.03);b(m,6.1,7.3);for(let u=U0;u<=U1;u+=3.1)for(const [y0,y1] of [[.95,2.5],[4.55,6.1]])z3.s(M.aluminio,u-.04,u+.04,y0,y1,v-.08,v+.08)}
    for(const u of [U0,U1])z3.s(N.fach,u-.12,u+.12,-.5,7.3,VN,VS);
    for(const [z,L,h] of [[z3,L3_OF,h3],[z4,L4_OF,h4]]){const y=z.y,p3=y===P3;
      z.mv(U0,U1,VN+.12,[],h);z.mv(U0,U1,VS-.12,[],h);z.mu(U0+.1,VN,VS,[],h);z.mu(U1-.1,VN,VS,[],h);
      /* costados del pasillo, con el frente de cada oficina abierto */
      const hu=(s,lib=[])=>[...L.filter(l=>l[4]===s).map(l=>[(l[0]+l[1])/2,l[1]-l[0]]),...lib];
      z.mv(48.4,U1,NC,[...hu('v+'),[54.2,8.8]],h);z.mv(56.2,U1,SC,[...hu('v-'),[137,6.2],[161.9,7.6]],h);
      z.mu(48.4,VN,VS,[[-119,2.8]],h);z.mu(56.2,SC,VS,[],h);z.mu(171,NC,VS,[],h);for(const u of [133.9,140.1])z.mu(u,SC,-113.6,[],h);z.mv(133.9,140.1,-113.6,[],h);z.mu(165.7,SC,VS,[],h);z.mu(158.1,SC,-113.7,[],h);
      bano(z,49.8,58.6,VN+.2,NC,'v+',`Baños de las oficinas, piso ${p3?3:4}`);for(const l of L)oficina(z,l,l[4]==='u+'?.63:.5,Math.min(h,2.85));
      for(const u of p3?[70,84,98]:[93.2])cerrada(z,u,NC,1);for(const u of p3?[107,118,147,152]:[147,152])cerrada(z,u,SC,-1);for(const u of [174]){z.s(N.gris,170.84,170.9,0,2.25,-121.35,-119.45);z.s(N.panel,170.8,170.86,.02,2.16,-121.25,-119.55)}
      if(!p3)cerrada(z,165,NC,1);
      luces(z,49,171,-120.4,h-.03,4.6);nom(z,'Ascensor · pisos 2, 3 y 4',137,SC-.16,2.72,'v-',4.4,COL.gris,8);
      senal(z,58,-120.4,'u-',[{t:p3?'Escalera ↑ piso 4':'Escalera ↓ piso 3'}],2.62,2.1)}
    gradas('O1',P3,P4,1,{losa:.36});gradas('O2',P3,P4,1,{losa:.36,bajo:1});gradas('O2',P2,P3,1,{losa:.36,sigue:1});
    senal(z2,155.1,-112.7,'u-',[{t:'Escalera ↑ pisos 3 y 4'}],2.95,1.7);senal(z2,141.4,-112.7,'u-',[{t:'Escalera ↑ pisos 3 y 4'}],2.95,1.7);
    for(const z of [z3,z4]){senal(z,157,-120.4,'u-',[{t:z===z3?'Escalera ↑ piso 4 · ↓ piso 2':'Escalera ↓ pisos 3 y 2'}],2.62,2.1);senal(z,167,-120.4,'u+',[{t:z===z3?'Escalera ↑ piso 4 · ↓ piso 2':'Escalera ↓ pisos 3 y 2'}],2.62,2.1)}
    for(const z of [z2,z3,z4])nom(z,'En una emergencia use la escalera, no el ascensor',137,z===z2?-113.75:SC-.16,z===z2?3.0:2.45,'v-',3.6,COL.gris,14)
    for(const [z,p] of [[z2,P2],[z3,P3],[z4,P4]]){ascensor(z,135.45,-115,'v-','OF1',[P2,P3,P4]);ascensor(z,138.55,-115,'v-','OF2',[P2,P3,P4])}}

  /* =====================  ESCALERAS FIJAS DEL HALL  ===================== */
  gradas('A',0,P2,2,{losa:.6});gradas('B',0,P2,2,{losa:.6});gradas('N',0,P2,2,{losa:.6,sigue:1});gradas('N',P2,P3,1,{losa:.45,bajo:1});gradas('C',P2,P3,1,{losa:.45});

  /* =====================  NÚCLEO DE ASCENSORES Y ESCALERAS DEL MUELLE D  ===================== */
  {const u0=-79.2,u1=-53,v0=104.6,v1=113.4,z1=plana(0),z2=plana(P2),z3=plana(P3),R=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],H=huecosEsc('D1','D2');
    poli('Ascensores del muelle D',P2,[[u0,v0],[u1,v0],[u1,v1+.4],[u0,v1+.4]]);placa(z2,R,M.piso,.004);placa(z2,R,N.techo,-.4,[],6,true);poli('Ascensores del muelle D, piso 3',P3,[[u0,v0],[u1,v0],[u1,v1+.4],[u0,v1+.4]],H);placa(z3,R,M.piso,.004,H);placa(z3,R,N.techo,-.35,H,6,true);placa(z3,R,N.techo,3.4,[],6,true);placa(z3,R,N.fach,3.7);
    for(const [z,h] of [[z1,P2-.4],[z2,P3-P2-.35],[z3,3.7]]){z.mv(u0,u1,v0,[],h,N.fach);z.mu(u0,v0,v1,[],h,N.fach);z.mu(u1,v0,v1,[],h,N.fach);if(z!==z1)z.mv(u0,u1,v1,[[-66,z===z2?5.6:10]],h)}z1.mv(u0,u1,v1,[],P2-.4,N.fach);
    /* por fuera, vidrio hacia el patio */
    for(const z of [z2,z3]){z.s(N.fach,u0-.1,u1+.1,-.46,.06,v0-.12,v0+.1);z.s(N.fach,u0-.12,u0+.1,-.46,.06,v0,v1);z.s(N.fach,u1-.1,u1+.12,-.46,.06,v0,v1)}for(const [z,y] of [[z2,3.6]])for(let u=u0+1.2;u<u1-3;u+=4.2){z.s(M.oscuro,u,u+3.4,.9,y,v0-.17,v0-.12);z.s(M.aluminio,u+1.66,u+1.74,.9,y,v0-.2,v0-.12)}z1.s(M.oscuro,-68,-65,0,2.5,v0-.17,v0-.12);
    gradas('D1',P2,P3,1);gradas('D2',P2,P3,1);for(const z of [z2,z3]){ascensor(z,-67.5,108.6,'v+','D',[P2,P3]);ascensor(z,-64.5,108.6,'v+','DB',[P2,P3]);luces(z,-78,-54,112,z===z2?4.6:3.37,5)}
    lugar(P2,u0,u1,v0,v1,'Ascensores y escaleras a las comidas del piso 3');lugar(P3,u0,u1,v0,v1,'Ascensores y escaleras al piso 2');
    senal(z2,-66,120.4,'v+',[{t:'🛗 Comidas, piso 3 ↑'}],3.4,4.4);senal(z3,-66,113.7,'v+',[{t:'🛗 Ascensor · Escalera ↓ piso 2'}],3,4.6)}

  /* =====================  SALAS VIP DEL PISO 3  ===================== */
  const cont=(z,P,h,m,sal=[])=>{for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];mo(z,a,b,h,m,.12);mo(z,a,b,.02,N.fach,.12,-.42)}};
  const dentro=(P,u,v)=>{let d=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(a[1]>v!==b[1]>v&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])d=!d}return d};
  /* sillones de a dos con mesa baja, donde quepan; `no` = zonas libres [u0,u1,v0,v1] */
  function sala(z,P,col,no,h){const m=std2(col);for(let u=Math.min(...P.map(p=>p[0]))+2.4;u<Math.max(...P.map(p=>p[0]));u+=5.4)for(let v=Math.min(...P.map(p=>p[1]))+2.4;v<Math.max(...P.map(p=>p[1]));v+=5){if(![[-2.3,-2],[2.3,-2],[-2.3,2],[2.3,2]].every(([a,b])=>dentro(P,u+a,v+b))||no.some(r=>u>r[0]-1.9&&u<r[1]+1.9&&v>r[2]-1.6&&v<r[3]+1.6))continue;
      z.p(M.tapete,u-2,u+2,v-1.5,v+1.5,.014,2.4);for(const d of [-1.35,1.35]){z.c(m,u+d-.45,u+d+.45,.12,.44,v-.5,v+.5);z.s(m,u+d+Math.sign(d)*.32,u+d+Math.sign(d)*.5,.44,.95,v-.5,v+.5);for(const e of [-.56,.44])z.s(m,u+d-.45,u+d+.45,.44,.64,v+e,v+e+.12)}z.L.muros=null;z.cil(N.mader,u,v,.42,.4,.44,16);z.cil(M.aluminio,u,v,.05,0,.4,8);z.L.muros=z.mm;z.p(M.lampara,u-.6,u+.6,v-.12,v+.12,h-.04,1,true)}}
  function barra(z,u0,u1,v,s,ti,col){z.c(N.panel,u0,u1,0,1.05,v-.35,v+.35);z.s(N.blanco,u0-.05,u1+.05,1.05,1.1,v-.4,v+.4);z.c(M.veta,u0,u1,0,2.2,v-s*1.9-.2,v-s*1.9+.2);nom(z,ti,(u0+u1)/2,v-s*1.68,2.5,s>0?'v+':'v-',Math.min(3.4,u1-u0),col);perZ(z,(u0+u1)/2,v-s*1,s>0?0:Math.PI,'f1','#1f2937');punto(z,{t:'tienda',u:(u0+u1)/2,v:v+s*1.3,r:1.6,n:ti,tipo:'cafe'})}
  const vip3=(z,P,h,H,n)=>{poli(n,P3,P,H);placa(z,P,M.veta,.003,H,2.2);placa(z,P,N.techo,-.35,H,6,true);placa(z,P,N.cielo1,h,[],4.8,true);cont(z,P,h+.15,M.muro);lugar(P3,Math.min(...P.map(p=>p[0])),Math.max(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[1])),n)};
  {const z=zona(P3),n='Sala VIP Avianca internacional, piso 3',h=3.1;vip3(z,VIP_AV,h,huecosEsc('VI'),n);sala(z,VIP_AV,'#7a2430',[[-115,-101,-146,-134.6],[-80,-68,-146,-142.4]],h);barra(z,-79,-69,-142.8,1,'Bar de la sala','#b3202c');
    gradas('VI',P2,P3,1,{mt:N.panel});for(const w of [zona(P2),z])ascensor(w,-105.2,-138.3,'v+','VI',[P2,P3]);}
  {const z=zona(P3),z2=zona(P2),n='Sala VIP LATAM, piso 3',h=3.1;vip3(z,VIP_LA,h,huecosEsc('VL'),n);sala(z,VIP_LA,'#2a0f87',[[-39,-26,-125,-116]],h);barra(z,-51.6,-46,-122,1,'Bar de la sala','#2a0f87');
    /* recibo del piso 2: por el muro de las salas, al lado de Bijoux Terner */
    z2.mv(-38.4,-26.4,-116.4,[],4.6);z2.mu(-26.4,-124.4,-116.4,[],4.6);gradas('VL',P2,P3,1,{mt:N.panel});for(const w of [z2,z])ascensor(w,-31.6,-118.2,'u-','VL',[P2,P3]);luces(z2,-40,-34,-119.6,4.62,4);lugar(P2,-42,-26.4,-124.4,-116.4,'Recibo de la sala VIP LATAM')}
  {const z=zona(P3),z2=zona(P2),n='Sala VIP Avianca nacional, piso 3',h=3.3;vip3(z,VIP_NA,h,[],n);sala(z,VIP_NA,'#7a2430',[[-133,-120,186,199],[-80,-66,163,169]],h);barra(z,-79,-67,166.6,1,'Bar de la sala','#b3202c');
    z2.mv(-133,-121,197.6,[],4.4);z2.mv(-133,-121,190.2,[],4.4);z2.mu(-121,190.2,197.6,[],4.4);z2.mu(-133,190.2,197.6,[[193.9,3]],4.4,N.panel);for(const w of [z2,z]){ascensor(w,-125.6,192,'u-','VN',[P2,P3]);ascensor(w,-125.6,195.6,'u-','VN2',[P2,P3])}luces(z2,-132,-122,193.9,4.36,4);nom(z2,nombreVip('Avianca nacional','Avianca VIP'),-133.2,193.9,3.5,'u-',4,'#b3202c');lugar(P2,-133,-121,190.2,197.6,'Recibo de la sala VIP Avianca nacional')}
  /* cubierta alta del bloque del muelle D */
  {const z=plana(P3),P=BLOQUE_D;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];mo(z,a,b,1.1,N.fach,.12,.05);mo(z,a,b,3.7,M.vidrio,.05,1.1);mo(z,a,b,5.3,N.fach,.16,3.7);const l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=0;s<l;s+=3.4){const u=a[0]+(b[0]-a[0])*s/l,v=a[1]+(b[1]-a[1])*s/l;z.s(M.aluminio,u-.07,u+.07,1.1,3.7,v-.07,v+.07)}}
    C.cubierta=Q=>{placa(z,P,Q.cub,5.12,[],6);placa(z,P,N.fach,4.9,[],6,true);for(const [u0,u1,v] of [[-87,-37,143],[-111,-36,183]])for(let u=u0;u<u1-5;u+=6.8){z.s(Q.blanco,u,u+6.3,5.1,5.5,v-1.3,v+1.3);z.s(Q.vid,u+.2,u+6.1,5.5,5.56,v-1.1,v+1.1)}}}
  return {puntos:puntos_,gradas,tapas,cubierta:C.cubierta}}
