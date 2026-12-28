/* Los pasajeros de toda la terminal: salen de los vuelos del día que manda la página, con su PSN y su sala. Cada uno entra por una puerta,
   hace check-in, pasa los controles de su muelle y espera en su sala; los que llegan van a migración o a llegadas nacionales, recogen
   maleta y salen. Como en el swing gate, la escena depende solo de la hora. Los tiempos de fila y la cantidad de gente son supuestos. */
import {X,Z,P1,E1,P2,NODOS,NODOS2,SITIO,SITIO2,PUERTAS,PUERTAS2,nodoDe,K} from './planta.js';
import {camino,en,Y47} from './geo.js';
import {islaDe} from './terminal.js';
import {tipoDe} from './avion.js';
const VEL=72,az=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5453;return x-Math.floor(x)},SG=new Set(['15','17','19','20','22','24','27']);
const W=(u,v,y,w=.6)=>[X(u),Z(v),0,y-Y47,w];
/* puertas de la calle que usa la gente de cada isla, de la más cerca a la más lejos */
export const puertasDe=(cd,t2)=>{const I=islaDe(cd,t2);if(t2)return [I.k==='VE'?1:I.k==='JA'?3:2,2,3];return I.e==='u'?(cd==='AV'?[8,9,7]:[7,6,8]):I.k==='P5'?[2,3,4]:I.k==='I1'?[1,2]:I.k==='I2'?[2,1,3]:I.k==='I4'?[3,4,5]:[4,5,3]};
export class Vuelos{
  constructor(E){this.E=E;this.TR=E.TR;this.V=[];this.px=[]}
  /* L: vuelos de la página */
  pon(L){this.V=[];let i=0;for(const q of L){const t2=q.p[0]==='F',sg=SG.has(q.p),n=t2?NODOS2.find(n=>n.f===q.p):nodoDe(q.p);if(!n&&!sg)continue;const ancho=/^(33|34|35|76|77|78|74|38)/.test(q.m||'')||/^[DEF]$/.test(q.c||''),tipo=q.z==='int'?'int':'nal',base={T:1,t2,sg,nodo:n,ancho,al:q.cd,cd:q.cd,tipoAv:t2?'A319':tipoDe(({'32N':'A320','32Q':'A321','319':'A319','320':'A320','321':'A321','73H':'B737','7M8':'B7M8','788':'B788','789':'B789','332':'A332','333':'A333','359':'A359','763':'B763','772':'B772','77W':'B772'})[q.m]||'',ancho),sala:q.s,m:q.m,cab:n?(n.k[0]==='C'?'C':n.k[0]==='D'?'D':t2?'T2':'AB'):tipo==='int'?'AB':'C'};
      const N=t2?26:ancho?70:44;
      if(q.sa!=null&&q.sa>15){const v={...base,i:5000+i++,a:{psn:q.p,tipo,sala:q.s},llega:false,N,nom:q.vs||q.vl||(q.an?'vuelo de '+q.an:'sin número'),otro:q.d||'',fin:q.sa,ini:Math.max(q.ll==null?0:q.ll+8,q.sa-240),iniAb:q.sa-(ancho?50:35)};v.semilla=v.i*37%997;v.tk=q.p+'|e|'+q.sa;this.V.push(v)}
      if(q.ll!=null&&q.ll<1435){const v={...base,i:5000+i++,a:{psn:q.p,tipo,sala:q.s},llega:true,N,nom:q.vl||(q.an?'vuelo de '+q.an:'sin número'),otro:q.o||'',ini:q.ll+7,fin:q.ll+32};v.semilla=v.i*37%997;v.tk=q.p+'|d|'+q.ll;v.banda=tipo==='int'?v.i%5:(n&&n.k[0]==='D'?3+v.i%3:v.i%3);this.V.push(v)}}
    this.V.sort((a,b)=>a.fin-b.fin);this.ver=(this.ver||0)+1;this.pk=''}
  /* ---- caminos ---- */
  afuera(d){const y=P2;return [[d.u+d.nu*7,d.v+d.nv*7],[d.u,d.v],[d.u-d.nu*2,d.v-d.nv*2]]}
  /* de la calle a la fila del filtro. Devuelve puntos [u,v,y,w] y en cuáles se detiene [índice, minutos] */
  sale(v,k){const r=j=>az(v.semilla+j,k),t2=v.t2,I=islaDe(v.cd,t2),y=t2?P1:P2,ds=puertasDe(v.cd,t2),n=ds[r(1)<.62?0:r(1)<.86?1:Math.min(2,ds.length-1)],d=(t2?PUERTAS2:PUERTAS).find(p=>p.n===n),P=[],S=[],p=(u,vv,w=.5,yy=y)=>P.push(W(u,vv,yy,w)),alto=(a,b)=>S.push([P.length-1,a+(b-a)*r(20+P.length)]);
    for(const q of this.afuera(d))p(q[0],q[1],.7);const maleta=r(2)<.72,pu=I.pu[Math.floor(r(3)*I.pu.length)];
    if(t2){const m=I.pu[Math.floor(r(3)*I.pu.length)];if(maleta){p(m[0],-74.5,1);p(m[0]+(r(4)-.5),-90.4,.2);alto(1.2,4);p(m[0],-81.8,1)}else p(d.u,-81,1);const q=945+40/9*(Math.floor(r(5)*9)),a=q+(40/9+1.35)/2+.05,l=945+40/14*(Math.floor((a-945)/(40/14)))+20/14;p(l,-80.6,.6);p(l,-83,.1);alto(.1,.7);p(l,-86.6,.1);p(a,-88.8,.2);alto(.4,2.6);p(a,-93.6,.1);p(a,-99.5,.1);p(a,-107.3,.8);const n=v.nodo;p(n.es[0],-107.3,.8);p(n.es[0],n.es[1],.8);return this.sala(v,k,P,S,p)}
    if(I.e==='u'){const g=pu[1]>I.c?I.c+8:I.c-8,sg=I.k==='LA2'||I.k==='AV'?g:g;p(-24.3,d.n===6?-34:d.v,.5);if(maleta){p(-24.3,sg,.5);p(pu[0]+(r(4)-.5)*.8,sg,.9);p(pu[0]+(r(4)-.5),pu[1],.2);alto(1.5,5);p(pu[0],sg,.9)}else p(-24.3,sg,.5);p(-69.6,sg,.9)}
    else{p(d.u,-60,.7);const s=pu[0]>I.c?1:-1,g=I.k==='P5'?(s>0?127:98):I.k==='I2'?(s>0?156.5:127):I.k==='I1'?(s>0?183:156.5):I.k==='I4'?(s>0?69:40.5):(s>0?40.5:12);p(g,-60,.7);if(maleta){p(g,pu[1],.9);p(pu[0],pu[1]+(r(4)-.5),.2);alto(1.5,5);p(g,pu[1],.9)}p(g,-81.7,.3)}
    const intl=I.e==='v';
    if(v.cab==='AB'){if(!intl){p(-69.6,-60,.8);p(20,-60,.8);p(40.5,-60,.8);p(40.5,-81.7,.4)}const w=4.4,i=Math.floor(r(5)*10),a=62+i*w+(w+1.35)/2+.05,lw=44/16,l=62+(Math.floor((a-62)/lw)+.5)*lw;p(l,-82,.4);p(l,-89.4,.1);alto(.1,.9);p(l,-93.2,.1);p(a,-95.8,.2);alto(.6,4);p(a,-102.9,.1);alto(.1,.4);p(a,-109.5,.1);p(a,-113.4,.4);
      const bio=r(6)<.45,wm=70.4/57,j=bio?37+Math.floor(r(7)*20):Math.floor(r(7)*37),b=108.2+(j+1)*wm-(bio?wm/2:.55);p(b,-113.4,.4);alto(.3,3);p(b,-116.2,.05);p(b,-120.4,.1);p(b,-127.8,.7)}
    else if(v.cab==='C'){if(intl)p(20,-60,.8);p(-69.6,intl?-60:-50,.8);const w=25.2/6,i=Math.floor(r(5)*6),a=-97.4+i*w+(w+1.35)/2+.05,lw=2.8,l=-97.4+(Math.floor((a+97.4)/lw)+.5)*lw;p(-69.6,l,.6);p(-77.6,l,.1);alto(.1,.8);p(-81.6,l,.1);p(-85.4,a,.2);alto(.5,3);p(-92.6,a,.1);p(-99.4,a,.1);p(-110,a,.4);p(-116,-100,.4);p(-124,-111.6,.6)}
    else{if(intl){p(20,-60,.8);p(-69.6,-60,.8)}p(-69.6,41.5,.8);const w=28.8/7,i=Math.floor(r(5)*7),a=-104.8+i*w+(w+1.35)/2+.05,lw=2.86,l=-104.6+(Math.floor((a+104.6)/lw)+.5)*lw;p(l,41.5,.6);p(l,44.2,.1);alto(.1,.8);p(l,48,.1);p(a,51,.2);alto(.5,3);p(a,57.8,.1);p(a,64.6,.1);p(Math.max(-103,Math.min(-82.5,a)),69,.3);p(-92,76,1.6);p(-92,130,1.8);p(-120,176,1.5);p(-146,188.6,1.2)}
    return this.sala(v,k,P,S,p)}
  sala(v,k,P,S,p){const n=v.nodo,y=v.t2?P1:P2;if(!n){const int=v.a.tipo==='int';if(!int)p(-150,-112.4,.8);P.push([150,int?-3.6:11.6,0,4,1.5]);return {P,S}}
    if(!v.t2){const g=n.k[0];if(g==='D'){const vv=n.s<0?188.6:n.s>0?201.6:n.v;if(n.s>=0)p(-146,vv,1);p(n.es[0],vv,.8)}else p(n.es[0],n.es[1],.8)}
    const q=n.sil[(k*7+v.semilla)%n.sil.length];if(!v.t2&&n.s){p(q[0],n.es[1],.4);p(q[0],q[1],.05)}else{p(n.es[0],q[1]+0,.3);p(q[0],q[1],.05)}return {P,S,q}}
  /* de la silla al avión */
  aborda(v,k,q){const n=v.nodo,P=[],p=(u,vv,y,w=.35)=>P.push(W(u,vv,y,w)),y=v.t2?P1:P2;p(q[0],q[1],y,.05);
    if(v.t2){const [u,vv]=n.pt,s=n.lado;p(n.es[0],q[1],y,.3);p(n.es[0],vv,y,.3);p(u,vv,y);const b=puertaT2(v.a.psn);p(u+s*3,vv,y);p(s<0&&n.brazo===1?u-5:b[0]-(b[0]>u?1:-1)*1.5,s<0&&n.brazo===1?b[1]:vv,y);p(b[0],b[1],y,.2);return P}
    if(n.s)p(q[0],n.es[1],y,.3);p(n.es[0],n.es[1],y,.3);p(...n.pe,y);const s=n.s;P.push(...puenteDe(n,v.a.psn).map(q=>W(...q)));return P}
  llega(v,k){const r=j=>az(v.semilla+j,k),P=[],S=[],p=(u,vv,y,w=.4)=>P.push(W(u,vv,y,w)),alto=(a,b)=>S.push([P.length-1,a+(b-a)*r(20+P.length)]),n=v.nodo,int=v.a.tipo==='int';
    if(v.t2){const [u,vv]=n.pt,s=n.lado,b=puertaT2(v.a.psn);p(b[0],b[1],P1,.2);p(s<0&&n.brazo===1?u-5:b[0]-(b[0]>u?1:-1)*1.5,s<0&&n.brazo===1?b[1]:vv,P1);p(u+s*3,vv,P1);p(u,vv,P1);p(n.es[0],vv,P1);p(n.es[0],-107.3,P1);return {P,S}}
    if(!n){P.push([150,int?-11:11.4,0,0,1.2])}else{const B=puenteDe(n,v.a.psn,1).reverse();for(const q of B)P.push(W(...q));if(n.s){const vv=int?-135.4:n.k[0]==='D'?195:-110.8;if(n.k==='A5'){p(162,-142.6,E1);p(143,-142.6,E1);p(143,-136.5,E1)}else p(n.u,vv,E1,.8)}else{/* punta del muelle D: baja por la rampa de la sala */return {P,S}}}
    if(int){const A=n&&n.u>175,l=r(8)<.5?-133.9:-136.5;if(A){p(182,l,E1,.3);p(177.8,l,E1,.1);p(169.4,l,P1,.1);p(166.5,l,P1,.3)}else{p(146,l,E1,.3);p(150.2,l,E1,.1);p(158.6,l,P1,.1);p(161,l,P1,.3)}
      const bio=r(6)<.5,w=86.8/62,j=bio?33+Math.floor(r(7)*29):Math.floor(r(7)*33),b=63+(j+1)*w-(bio?w/2:.55);p(161,-126.2,P1,.4);p(b,-126.2,P1,.4);alto(.6,6);p(b,-123.2,P1,.05);p(b,-119,P1,.1);
      const c=36+v.banda*22,s=r(9)<.5?-1:1,d=(r(10)-.5)*18;p(c+s*4.6,-115,P1,.6);p(c+s*4.6,-97+d,P1,.2);p(c+s*2.7,-97+d,P1,.1);alto(2,9);p(c+s*4.6,-97+d,P1,.2);p(c+s*4.6,-81.6,P1,.5);const x=44.2+11.6/6+Math.floor(r(11)*3)*11.6/3;p(x,-80,P1,.3);p(x,-65,P1,.1);p(x,-60,P1,.4);const o=PUERTAS[r(12)<.6?3:4];p(o.u,-56,P1,.5);for(const q of this.afuera(o).reverse())p(q[0],q[1],P1,.6)}
    else{const C=!n||n.k[0]==='C';if(C){const l=r(8)<.5?-100.7:-103.3;if(n)p(-125,-110.8,E1,.8);p(-102,-110.8,E1,.6);p(l,-104,E1,.2);p(l,-62.2,E1,.1);p(l,-53.8,P1,.1);p(-96,-51,P1,.4)}else{const l=r(8)<.5?-91.2:-93.8;p(-92.5,195,E1,.6);p(l,188,E1,.2);p(l,59.8,E1,.1);p(l,51.4,P1,.1);p(l,47.5,P1,.3)}
      const c=[-42,-26,-10,6,22,38][v.banda],s=C?-1:1,d=(r(10)-.5)*19;p(-93,c+s*5,P1,.5);p(-76+d,c+s*5,P1,.4);p(-76+d,c+s*2.7,P1,.1);alto(2,9);p(-76+d,c+s*5,P1,.4);p(-55,c+s*5,P1,.6);const x=c<4?-4.4+2.2+Math.floor(r(11)*2)*4.4:12.6+2.2+Math.floor(r(11)*2)*4.4;p(-55,x,P1,.5);p(-45,x,P1,.1);p(-41,x,P1,.2);const o=PUERTAS[r(12)<.6?6:7];p(-30,o.v,P1,.5);for(const q of this.afuera(o).reverse())p(q[0],q[1],P1,.6)}
    return {P,S}}
  /* arma el recorrido de cada pasajero la primera vez que se necesita */
  pax(v,k){const L=v.px=v.px||[];if(L[k])return L[k];const p=L[k]={},r=j=>az(v.semilla+j,k);p.vel=VEL*(.86+.3*r(30));p.la=r(31)*2-1;
    if(v.llega){const {P,S}=this.llega(v,k);p.c=camino(P);p.S=S.map(([i,d])=>[p.c.S[i],d]);p.t0=v.ini+.6+11*(k+r(32)*.6)/v.N;if(v.F&&v.F.pax&&v.F.pax.length){const f=v.F.pax[Math.floor(k*v.F.N/v.N)];p.t0=f.alto!==undefined?(f.sale===Infinity?1e9:f.sale+(f.c.L-f.alto)/VEL):f.t0+f.c.L/VEL+(f.pau?f.pau.d:0)}else if(v.sg)p.t0=1e9}
    else{const {P,S,q}=this.sale(v,k);p.c=camino(P);p.S=S.map(([i,d])=>[p.c.S[i],d]);let T=p.c.L/p.vel;for(const s of p.S)T+=s[1];p.q=q;
      if(q){p.b=camino(this.aborda(v,k,q));p.tb=v.iniAb+(v.fin-5-v.iniAb-p.b.L/p.vel)*Math.pow((k+r(33))/v.N,.9);const an=v.a.tipo==='int'?[52,120]:v.t2?[30,70]:[36,85];p.t0=Math.min(p.tb-2,v.fin-an[0]-(an[1]-an[0])*r(34))-T}
      else{/* swing gate: aparece allá el mismo pasajero cuando este llega al comienzo del muelle */const f=v.F&&v.F.pax&&v.F.pax[Math.floor(k*v.F.N/v.N)];p.t0=(f?f.ta:v.fin-50-40*r(34))-T}
      p.fin=p.t0+T}
    return p}
  pos(v,k,t,o){const p=this.pax(v,k);let u=t-p.t0;if(u<0)return false;o.f=0;o.h=0;o.sent=0;o.pose=0;o.m=1;o.banca=1;let s=0;
    for(const [q,d] of p.S){const w=(q-s)/p.vel;if(u<w)break;u-=w;s=q;if(u<d){en(p.c,s,p.la,o);o.s=s;o.m=0;return true}u-=d}
    s+=u*p.vel;if(s<p.c.L){en(p.c,s,p.la,o);o.s=s;return true}
    if(v.llega||!p.q)return false;if(t<p.tb){o.x=X(p.q[2]);o.z=Z(p.q[1]);o.h=(v.t2?P1:P2)-Y47;o.g=p.q[3]>0?Math.PI/2:-Math.PI/2;o.m=0;o.sent=1;o.s=0;return true}
    s=(t-p.tb)*p.vel;if(s>=p.b.L)return false;en(p.b,s,p.la,o);o.s=s;return true}
  /* cada vuelo del swing gate, con su gemelo de allá, para que la misma gente siga de un lado al otro */
  une(F){if(this.pk===F.k+this.ver)return;this.pk=F.k+this.ver;for(const v of this.V)if(v.sg){const f=F.V.find(q=>q&&q.a.tk===v.tk)||null;if(f!==v.F){v.F=f;v.px=[];if(f&&!v.llega)v.iniAb=f.iniAb}}}
  activos(t){return this.V.filter(v=>v.llega?t>v.ini-1&&t<v.fin+30:t>v.fin-(v.a.tipo==='int'?175:130)&&t<v.fin)}
  /* aviones parqueados fuera del swing gate */
  aviones(t){const M=new Map();for(const v of this.V){if(v.sg)continue;const a=v.llega?v.ini-6:Math.max(v.ini,0),b=v.llega?v.ini+45:v.fin+2;if(t<a||t>b)continue;const s=v.t2?SITIO2[v.a.psn]:SITIO[v.a.psn];if(!s)continue;const h=s[2]*Math.PI/180,q={p:v.a.psn,tipo:v.tipoAv,al:v.al,x:X(v.t2?s[0]+Math.cos(h)*17:s[0]),z:Z(v.t2?s[1]+Math.sin(h)*17:s[1]),g:Math.atan2(Math.cos(h),Math.sin(h))};if(!M.has(q.p)||!v.llega)M.set(q.p,q)}return [...M.values()]}
}
export const puertaT2=p=>{const [u,v,h]=SITIO2[p],s=h?-1:1;return [u+s*12,v-s*4.6]};
/* recorrido del puente desde la puerta de la sala hasta el avión: [u, v, y, ancho]. desde = solo la parte del entrepiso (llegadas) */
export function puenteDe(n,psn,bajo){const P=[],u=n.u,s=n.s,d=n.d,S=SITIO[psn],o=n.o,v=q=>n.b+s*q;
  if(s&&d){if(bajo)P.push([u,v(-1.4),E1,.4],[u,v(.2),E1,.3]);else{const a=u+d*1.6,b=u+d*20.5;P.push([u,v(-.8),P2,.2],[u,v(4.6),P2,.3],[a,v(4.6),P2,.3],[b,v(4.6),6.7,.3],[b+d*1.3,v(4.6),6.7,.2],[b+d*1.3,v(2.1),6.7,.2],[b,v(2.1),6.7,.3],[a,v(2.1),E1,.3],[u,v(2.1),E1,.3])}}
  else if(s)P.push([u,v(-.8),P2,.2],[u,v(.2),P2,.2]);else P.push([-400.6,n.v,P2,.2],[-402.6,n.v,P2,.2]);
  P.push([...o,.3]);if(S){const h=S[2]*Math.PI/180;P.push([S[3]+Math.sin(h)*1.4,S[4]-Math.cos(h)*1.4,3.95,.2],[S[3],S[4],3.55,.1])}return P}
