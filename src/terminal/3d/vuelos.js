/* Los pasajeros de toda la terminal: salen de los vuelos del día que manda la página, con su PSN y su sala. Cada uno entra por una puerta,
   hace check-in, pasa los controles de su muelle y espera en su sala; los que llegan van a migración o a llegadas nacionales, recogen
   maleta y salen. Como en el swing gate, la escena depende solo de la hora. Los tiempos de fila y la cantidad de gente son supuestos. */
import {X,Z,P1,E1,P2,PM,GV,NODOS,NODOS2,SITIO,SITIO2,SAL2,PUERTAS,PUERTAS1,PUERTAS2,MAB,MC,enM,BANDAS_I,BANDAS_N,nodoDe,K} from './planta.js';
import {camino,en,Y47} from './geo.js';
import {islaDe} from './terminal.js';
import {Mostradores,ventana} from './mostradores.js';
import {tipoDe} from './avion.js';
import {N4,vent4} from './c4.js';
const VEL=72,az=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5453;return x-Math.floor(x)},SG=new Set(['15','17','19','20','22','24','27']);
const W=(u,v,y,w=.6)=>[X(u),Z(v),0,y-Y47,w];
/* puertas de la calle que usa la gente de cada isla, de la más cerca a la más lejos */
export const puertasDe=(cd,t2)=>{const I=islaDe(cd,t2);if(t2)return I.k==='JA'?[2,1,2]:[2,3,2];return I.k.startsWith('AV')?[8,9,7]:I.k.startsWith('LA')?[7,6,8]:({I5:[4,5,4],I4:[4,3,5],I3:[3,4,2],P5:[2,3,2],I2:[2,1,3],I1:[1,2,1]})[I.k]};
/* medio de la calle más cercana de una fila con cintas (las mismas medidas que usa zigzag en terminal.js) */
const calle=(a,b,x)=>{const n=Math.max(1,Math.floor((b-a)/2.6)),w=(b-a)/n;return a+(Math.max(0,Math.min(n-1,Math.floor((x-a)/w)))+.5)*w};
export class Vuelos{
  constructor(E){this.E=E;this.TR=E.TR;this.V=[];this.px=[]}
  /* L: vuelos de la página */
  pon(L){this.V=[];let i=0;for(const q of L){const t2=q.p[0]==='F',sg=SG.has(q.p),n=t2?NODOS2.find(n=>n.p.includes(q.p)):q.c4?(q.z==='int'?N4.B:N4.C):nodoDe(q.p);if(!n&&!sg)continue;const ancho=/^(33|34|35|76|77|78|74|38)/.test(q.m||'')||/^[DEF]$/.test(q.c||''),tipo=q.z==='int'?'int':'nal',base={T:1,t2,sg,nodo:n,ancho,al:q.cd,cd:q.cd,tipoAv:t2?'A319':tipoDe(({'32N':'A320','32Q':'A321','319':'A319','320':'A320','321':'A321','73H':'B737','7M8':'B7M8','788':'B788','789':'B789','332':'A332','333':'A333','359':'A359','763':'B763','772':'B772','77W':'B772'})[q.m]||'',ancho),sala:q.s,m:q.m,c4:!!q.c4,sup4:!!q.c4&&!/^[BC]4/.test(q.s||''),cupo:ancho?230:150,cab:n?(n.k[0]==='C'?'C':n.k[0]==='D'?'D':t2?n.k[0]:'AB'):tipo==='int'?'AB':'C'};
      const N=t2?26:ancho?70:44;
      if(q.sa!=null&&q.sa>15){const v={...base,i:5000+i++,a:{psn:q.p,tipo,sala:q.s},llega:false,N,nom:q.vs||q.vl||(q.an?'vuelo de '+q.an:'sin número'),otro:q.d||'',fin:q.sa,ini:Math.max(q.ll==null?0:q.ll+8,q.sa-240),iniAb:q.sa-(q.c4?58:ancho?50:35)};v.semilla=v.i*37%997;v.tk=q.p+'|e|'+q.sa;this.V.push(v)}
      if(q.ll!=null&&q.ll<1435){const v={...base,i:5000+i++,a:{psn:q.p,tipo,sala:q.s},llega:true,N,nom:q.vl||(q.an?'vuelo de '+q.an:'sin número'),otro:q.o||'',ini:q.ll+7,fin:q.ll+32};v.semilla=v.i*37%997;v.tk=q.p+'|d|'+q.ll;v.banda=t2?0:tipo==='int'?v.i%6:(n&&n.k[0]==='D'?3+v.i%4:v.i%4);this.V.push(v)}}
    this.V.sort((a,b)=>a.fin-b.fin);
    /* sala C4 / B4: los vuelos que el tablero manda ahí se respetan; los supuestos entran solo si no se cruzan con el otro tipo y si hay puerta (tres a la vez) */
    {const ok=[],cr=(a,b)=>{const [p,q]=vent4(a),[r,s]=vent4(b);return p<s+4&&r<q+4};for(const v of this.V.filter(v=>v.c4&&!v.sup4).concat(this.V.filter(v=>v.sup4)))if(!v.sup4||!ok.some(w=>cr(v,w)&&w.a.tipo!==v.a.tipo)&&ok.filter(w=>cr(v,w)).length<3)ok.push(v);
      this.V=this.V.filter(v=>!v.c4||ok.includes(v));let i=0;for(const v of this.V)if(v.c4){const m=/^[BC]4.?([A-F])/.exec(v.sala||'');v.pu4=m?'ABCDEF'.indexOf(m[1])>>1:i++%3}}
    this.MO=new Mostradores(this.V);
    /* sillas que no ocupan los vuelos que esperan a la vez en la misma sala; los demás esperan de pie */
    {const M=new Map();for(const v of this.V)if(!v.llega&&v.nodo){const L=M.get(v.nodo)||[],o=L.filter(w=>w.fin>v.fin-105),us=new Set(o.flatMap(w=>w.sillas)),S=v.nodo.sil||[],n=S.length,pa=[17,13,11,7,5].find(x=>n%x)||1;v.sillas=[];for(let i=0,j=v.semilla%(n||1);i<n&&v.sillas.length<v.N;i++,j=(j+pa)%n)if(!us.has(j))v.sillas.push(j);v.pie=o.reduce((a,w)=>Math.max(a,w.pie+Math.max(0,w.N-w.sillas.length)),0);if(v.pie>70)v.pie=0;L.push(v);M.set(v.nodo,L)}}this.ver=(this.ver||0)+1;this.pk=''}
  /* ---- caminos ---- */
  /* desde el borde del andén, donde se bajan del carro */
  afuera(d,j=0){const l=d.v<-60?(d.u>700?10.4:12.6):6.6;return [[d.u+d.nu*l-d.nv*(j-.5)*5,d.v+d.nv*l+d.nu*(j-.5)*5],[d.u+d.nu*4,d.v+d.nv*4],[d.u,d.v],[d.u-d.nu*2,d.v-d.nv*2]]}
  /* un control: llega a la línea por el paso elegido, espera y sigue. a, b = cuánto antes y después */
  cruza(p,alto,k,j,a,b,esp){const L=this.TR.filas[k],l=L[Math.min(L.length-1,Math.floor(j*L.length))];p(...l.w(-a),.12);if(esp)alto(...esp);p(...l.w(-.9),.05);const n=p(...l.w(.9),.05);if(/filtro|mig/.test(k))this.cz.push(n-1);p(...l.w(b),.12);return l}
  /* paso abierto que le queda más cerca al punto c (d = cuántos se corre para repartir la gente); -1 = todo el control está cerrado */
  libre(k,c,d=0){const F=this.TR.filas[k],L=this.TR.CT.abiertos(k);if(!L.length)return -1;let m=0;L.forEach((i,j)=>{if(Math.abs(F[i].c-c)<Math.abs(F[L[m]].c-c))m=j});return L[Math.max(0,Math.min(L.length-1,m+d))]}
  /* migración: Biomig o ventanilla, según la persona; si ese tipo está cerrado, el otro */
  modulo(k,bio,r){const de=b=>this.TR.CT.abiertos(k,l=>!!l.bio===b);let L=de(bio);if(!L.length)L=de(!bio);return L.length?L[Math.floor(r*L.length)]:-1}
  /* fila entre cintas: cada persona espera en un punto distinto de la calle A-B, no todas en el mismo */
  cola(p,alto,A,B,v,k,esp){const x=(k*.618+v.semilla*.137)%1;p(A[0]+(B[0]-A[0])*x,A[1]+(B[1]-A[1])*x,.1);alto(...esp);p(B[0],B[1],.1)}
  /* de la calle a la fila del filtro. Devuelve puntos [u,v,y,w] y en cuáles se detiene [índice, minutos] */
  sale(v,k,sin){this.cz=[];const r=j=>az(v.semilla+j,k),t2=v.t2,mo=v.mo[Math.floor(r(3)*v.mo.length)],I=mo[0],y=t2?P1:P2,ds=puertasDe(v.cd,t2),n=ds[r(1)<.62?0:r(1)<.86?1:2],d=(t2?PUERTAS2:PUERTAS).find(p=>p.n===n),P=[],S=[],p=(u,vv,w=.5,yy=y)=>P.push(W(u,vv,yy,w)),alto=(a,b)=>S.push([P.length-1,a+(b-a)*r(20+P.length)]);
    for(const q of this.afuera(d,r(8.5)))p(q[0],q[1],!t2&&d.n===9?.3:.7);const maleta=!sin&&r(2)<.72,pu=I.pu[mo[1]];
    if(t2){if(n===1){p(d.u,-67.6,.4);p(971.7,-67.6,.2);p(971.3,-71.4,.2);p(953.4,-71,.2)}else p(d.u,-70.7,.3);if(maleta){p(pu[0],-70.7,.3);p(pu[0],pu[1],.2);alto(1.2,4);p(pu[0],-70.7,.3)}
      if(v.cab==='G'){p(953.4,-70.7,.3);p(958,-76,.6);p(969.4,-77.6,.4);const l=this.cruza(p,alto,'G:lector',r(5),4,2,[.1,.7]),f=this.TR.filas['G:filtro'],j=this.libre('G:filtro',l.c);if(j<0){p(976.6+r(7)*2,l.c,.5);return {P,S,tope:1}}this.cruza(p,alto,'G:filtro',(j+.5)/f.length,6.4,6.6,[.4,2.6]);p(993.6,-84,.3);p(994,-91,.4)}
      else{const l=858+(r(5)<.5?-1.3:1.3);p(l,-71,.2);p(l,-74,.05);p(l,-83,.05,PM);p(l,-85.6,.2,PM);const y2=(u,vv,w)=>p(u,vv,w,PM);this.cruza(y2,alto,'H:lector',r(6),3.4,1.6,[.1,.7]);const j=this.modulo('H:filtro',false,r(7));if(j<0){y2(870.4+r(7)*1.4,-95+r(9)*10,.5);return {P,S,tope:1}}this.cruza(y2,alto,'H:filtro',(j+.5)/2,6.2,6.4,[.4,2.6]);y2(886,-93,.3)}
      return this.sala(v,k,P,S,p)}
    const intl=!!I.s1;
    if(!t2&&d.n===9){p(-23.9,49.7,.12);p(-30.6,49.7,.12)} /* entre la escalera y el ascensor de la puerta 9 */
    if(!intl){const g=pu[1]>I.c?I.c+6.2:I.c-6.2;p(-31.8,d.v,.4);p(-31.8,g,.4);if(maleta){p(-45,g,.5);p(pu[0]+(r(4)-.5)*.8,g,.5);this.cola(p,alto,[pu[0],g],[pu[0],pu[1]+(g>pu[1]?.8:-.8)],v,k,[.5,3]);p(pu[0],pu[1],.1);alto(.7,2);p(pu[0],g,.5)}
      if(v.cab==='AB'){p(-31.8,g,.4);p(-31.8,-44,.4);p(-29.6,-58,.5);p(-26.8,-69.4,.4);p(-17,-74.6,.6);p(-4,-85,.8)}
      else{const u=v.cab==='D'&&g>10&&g<30?-75.1:-75.1;p(u,g,.3);if(v.cab==='C')p(u,-41.2,.3);else{p(u,8.8,.3);p(-93.2,8.8,.5)}}}
    else{p(d.u,-84,.7);p(d.u,-92.8,.5);if(maleta){p(pu[0],-92.8,.5);this.cola(p,alto,[pu[0],-97],[pu[0],pu[1]+.8],v,k,[.5,3]);p(pu[0],pu[1],.1);alto(.7,2);p(pu[0],-92.8,.5)}
      if(v.cab==='AB')p(14,-93,.8);else{p(9,-92.8,.3);p(-4.6,-82,.5);p(-17,-74.6,.6);p(-26.8,-69.4,.4);p(-29.6,-58,.5);p(-31.8,-44,.4);p(-44,-41.6,.3);p(-75.1,-41.2,.3);if(v.cab==='D'){p(-75.1,8.8,.3);p(-93.2,8.8,.5)}}}
    if(v.cab==='AB'){this.cruza(p,alto,'AB:lector',r(5),3.6,2.4,[.1,.9]);/* primero migración: los mostradores con funcionario o las puertas Biomig */
      const E=this.TR.filas['EM:mig'],bio=r(6)<.45,j=this.modulo('EM:mig',bio,r(7)),e=E[j]||{c:-22+r(7)*42},m=calle(-24,22,e.c);p(...enM(MAB,m,-14.6),.2);if(j<0){p(...enM(MAB,m,-12.6+r(9)*7.6),.3);return {P,S,tope:1}}this.cola(p,alto,enM(MAB,m,-13.4),enM(MAB,m,-4.4),v,k,[.1,2.6]);this.cruza(p,alto,'EM:mig',(j+.5)/E.length,2.3,E[j].bio?2.6:5.2,[.2,1]);
      /* y después el control de seguridad, en el equipo de rayos X que le queda cerca */
      const f=this.libre('AB:filtro',e.c,Math.floor(r(6.5)*3)-1);if(f<0){p(...enM(MAB,Math.max(-22,Math.min(22,e.c)),7.6+r(9)*3.6),.4);return {P,S,tope:1}}const lf=this.TR.filas['AB:filtro'][f].c;p(...enM(MAB,lf,8.2),.2);this.cola(p,alto,enM(MAB,lf,8.4),enM(MAB,lf,11.6),v,k,[.6,3]);this.cruza(p,alto,'AB:filtro',(f+.5)/12,6.2,6.6,[.1,.7]);p(...enM(MAB,Math.max(-17,Math.min(17,lf)),25.4),.3);const a=r(9)<.5?-85.45:-78.95;p(-72,-105.6,.7);p(a,-109.2,.3);p(a,-127.8,.3)}
    else if(v.cab==='C'){p(-88,-41.2,.6);const l=this.cruza(p,alto,'C:lector',r(5),3.4,1.6,[.1,.8]),m=calle(-106,-92,l.c);p(m,-48,.1);const f=this.libre('C:filtro',m);if(f<0){p(m,-48.6-r(9)*6.4,.3);return {P,S,tope:1}}this.cola(p,alto,[m,-48.6],[m,-55.2],v,k,[.6,3.4]);this.cruza(p,alto,'C:filtro',(f+.5)/6,6.6,6.6,[.1,.7]);p(...enM(MC,14,-6),1);p(...enM(MC,40,-6),1.2);p(-146,-113.6,.4)}
    else{p(-93.2,100,1);p(-93.2,121.4,.6);p(-78.6,121.6,.4);const l=this.cruza(p,alto,'D:lector',r(5),4,1.6,[.1,.8]),m=calle(-78,-38,l.c);p(m,133.4,.1);const f=this.libre('D:filtro',m);if(f<0){p(m,134+r(9)*8.4,.3);return {P,S,tope:1}}this.cola(p,alto,[m,134],[m,142.6],v,k,[.6,3.4]);const q=this.cruza(p,alto,'D:filtro',(f+.5)/12,6.6,6.6,[.1,.7]);const a=[-71.45,-64.95,-58.45,-51.95].sort((a,b)=>Math.abs(a-q.c)-Math.abs(b-q.c))[0];p(a,163.6,.3);p(a,180.6,.3);p(-56.1,181,.3);p(-56.1,191,.5);p(-118.9,191.2,.25);p(-118.9,182.4,.25);p(-136,182.4,.4)} /* rodea el recibo de la sala VIP */
    return this.sala(v,k,P,S,p)}
  /* la C4 y la B4: por su esclusa, el hall y la escalera eléctrica hasta el piso 1 */
  sala4(v,k,P,S,p){const n=v.nodo,int=v.a.tipo==='int',q=n.sil[v.sillas[k]]||[n.es[0]+(k%9),n.es[1],0,n.s,1],l=k%2?5:3.6,w=(x,z,y,a)=>P.push([x,z,0,y-Y47,a]);if(int){p(-100,-134.4,.8);p(-216,-133.6,.8);w(121.6,-3.4,P2,.8);w(119.85,-1.2,P2,.3);w(119.85,1.8,P2,.3)}else{p(-224.4,-114,.4);w(121.6,11.7,P2,.6);w(119.85,11,P2,.3);w(119.85,8,P2,.3)}
    w(118.7,l,P2,.08);w(117.2,l,P2,.05);w(102,l,P1,.05);w(100.6,l,P1,.1);if(int)w(99.4,0,P1,.4);p(q[0],n.es[1],.2,P1);p(q[0],q[1],.05,P1);return {P,S,q}}
  sala(v,k,P,S,p){if(v.c4)return this.sala4(v,k,P,S,p);const n=v.nodo,y=n?n.y||(v.t2?P1:P2):P2;if(!n){const int=v.a.tipo==='int';if(int){p(-100,-134.4,.8);p(-216,-133.6,.8)}else p(-224.4,-114,.4);P.push([150,int?-3.6:11.6,0,4,1.5]);return {P,S}}
    if(!v.t2){const g=n.k[0];if(g==='D'){const vv=n.s<0||n.k==='D15C'?188.6:201.6;p(-136,192.4,.3);p(-145,192.4,.3);p(-153,vv<190?189.4:197,.3);if(vv>190)p(-147,vv,.6);if(!n.s){const l=n.k==='D15C'?194.2:196.8;p(-383,vv,.4);p(-382,l,.2);p(-377.8,l,.05);p(-368.8,l,.05,E1);p(-367.8,l,.05,E1);p(-367.8,198.6,.05,E1);p(-388,198.6,.3,E1)}}else if(g==='B'){p(-100,-134.2,.6);p(n.es[0],n.es[1],.4)}else if(g==='A'){p(-66,-136.4,.5);p(n.es[0],-136.4,.5)}else p(n.es[0],n.es[1],.6)}
    const S0=n.sil,ns=v.sillas.length,de=k<ns;let q=de?S0[v.sillas[k]]:null;
    if(!de){/* no hay más sillas: espera de pie en el corredor, cerca de su puerta */const i=v.pie+k-ns,w=n.s||v.t2?0:1;q=w?[n.es[0]+(i%7)*.7-2.1,n.es[1]+Math.floor(i/7)*.7-1,0,n.s||-1,1]:[n.es[0]+((i%18)-8.5)*.72,n.es[1]+(Math.floor(i/18)*.7-.4)*(n.s||-1)*-1,0,n.s||-1,1]}if(!v.t2&&n.k[0]==='D'&&n.s)p(q[0],n.s<0?188.6:201.6,.5);if(!n.s&&!v.t2)p(-389.4,n.k==='D15C'?196.8:199.6,.2,y),p(q[0],n.k==='D15C'?196.8:199.6,.1,y);else p(v.t2?n.es[0]:q[0],n.es[1],.3,y);if(n.s||v.t2)p(q[0],n.es[1],.1,y);p(q[0],q[1],.05,y);return {P,S,q}}
  /* de la silla al avión */
  aborda(v,k,q){const n=v.nodo,P=[],p=(u,vv,y,w=.35)=>P.push(W(u,vv,y,w)),y=n.y??P2;p(q[0],q[1],y,.05);
    if(v.c4){const u=[-292.8,-284.2,-275.8][v.pu4]+(k%2?.6:-.6),f=n.s>0?-109.6:-137;p(q[0],f-n.s*2.2,y,.1);p(u,f-n.s*2.2,y,.2);p(u,f+n.s*3.4,y,.1);return P}
    if(v.t2){p(q[0],n.es[1],y,.1);p(...n.es,y,.2);p(...n.pe,y);P.push(...puenteT2(n,v.a.psn,k).map(q=>W(...q)));return P}
    p(q[0],n.es[1],y,.3);if(n.s)p(n.es[0],n.es[1],y,.3);p(...n.pe,y);P.push(...puenteDe(n,v.a.psn).map(q=>W(...q)));return P}
  llega(v,k){this.cz=[];const r=j=>az(v.semilla+j,k),P=[],S=[],p=(u,vv,y,w=.4)=>P.push(W(u,vv,y,w)),alto=(a,b)=>S.push([P.length-1,a+(b-a)*r(20+P.length)]),n=v.nodo,int=v.a.tipo==='int',p1=(u,vv,w)=>p(u,vv,P1,w),fuera=(L,m)=>{const o=L.find(d=>d.n===m);for(const q of this.afuera(o,r(8.5)).reverse())p(q[0],q[1],P1,.6)};
    if(v.t2){const L=puenteT2({y:P1,u:1058,sal:1},v.a.psn,k).reverse();for(const q of L)P.push(W(...q));const d=(((k*7+v.semilla)%19)/19-.5)*11.4;p1(1058.4,-99.6,.4);p1(1058.4,-91+d,.2);p1(1055.8,-91+d,.1);alto(2,7);p1(1058.4,-91+d,.2);p1(1058.4,-82,.3);this.cruza(p1,alto,'S2:salida',r(11),2,3);fuera(PUERTAS2,4);return {P,S}}
    if(!n){P.push([150,int?-11:11.4,0,0,1.2])}else{const B=puenteDe(n,v.a.psn,1).reverse();for(const q of B)P.push(W(...q));if(!n.s){const c=n.k==='D15C'?184.7:211.3;p(-403.6,c,E1,.4);p(-399,c,E1,.4);p(-357.4,c,E1,.4);p(-357.4,195,E1,.4)}else p(n.u,int?-135.4:n.k[0]==='D'?195:-110.8,E1,.8)}
    if(int){const M=this.TR.filas['IN:mig'],bio=r(6)<.5,j=this.modulo('IN:mig',bio,r(7)),e=M[j]||{c:145+r(7)*45},m=calle(143,192,e.c),p4=(u,vv,w)=>p(u,vv,E1,w),l=-93.5+(r(8)<.5?-1.3:1.3);
      p4(m,-135.4,.5);p4(m,-128.4,.2);if(j<0){p4(m,-126.6+r(9)*12,.3);return {P,S,tope:1}}this.cola(p4,alto,[m,-126.6],[m,-114.4],v,k,[.4,5]);p4(m,-113.4,.1);this.cruza(p4,alto,'IN:mig',(j+.5)/M.length,2.3,5.4,[.2,1.4]);p4(186.8,-99.4,.4);p4(186.8,l,.2);p4(182.8,l,.05);p1(174.4,l,.05);p1(170,l,.2);
      const [cu,cv]=BANDAS_I[v.banda],s=cv<-95?1:-1,d=(((k*17+v.semilla)%41)/41-.5)*25;p1(164,-98,.6);p1(cu+d,-98,.6);p1(cu+d,cv+s*2.7,.1);alto(2,9);p1(cu+d,-98,.5);p1(32,-98.4,.6);const rojo=r(9)<.16,g=rojo?-115.2:-108.6;p1(25,g,.4);p1(18,g,.4);if(rojo){p1(3,g,.1);alto(.4,1.5)}p1(-5.6,g,.3);p1(-5.6,-101.4,.4);
      this.cruza(p1,alto,'AD:salida',r(11),3.2,4);p1(15.4,-91,.4);p1(15.4,-81,.4);if(r(12)<.6){p1(8.6,-74,.4);fuera(PUERTAS1,5)}else{p1(26,-72.7,.2);p1(54.9,-72.7,.2);fuera(PUERTAS1,4)}}
    else{const C=!n||n.k[0]==='C';if(C){const l=r(8)<.5?-100.7:-103.3;if(n)p(-125,-110.8,E1,.8);p(-102,-110.8,E1,.6);p(l,-104,E1,.2);p(l,-62.2,E1,.05);p(l,-53.8,P1,.05);p(l,-51,P1,.1)}else{const l=r(8)<.5?-91.2:-93.8;p(-92.5,195,E1,.6);p(l,188,E1,.2);p(l,59.8,E1,.05);p(l,51.4,P1,.05);p(l,48.6,P1,.1)}
      const [cu,c]=BANDAS_N[v.banda],s=C&&v.banda||c>30?-1:1,d=(((k*17+v.semilla)%37)/37-.5)*22;p1(-84,C?-48:46,.5);p1(-84,c+s*5,.5);p1(cu+d,c+s*5,.4);p1(cu+d,c+s*2.7,.1);alto(2,9);p1(cu+d,c+s*5,.4);p1(-47.6,c+s*5,.4);const A=c<0,l=this.TR.filas['SN:salida'][(A?0:2)+Math.floor(r(11)*2)];p1(-47.6,l.c,.3);this.cruza(p1,alto,'SN:salida',((A?0:2)+Math.floor(r(11)*2)+.5)/4,2,3);
      if(A){p1(-33,l.c,.2);p1(-33,-25.6,.3);p1(-27.4,-26.4,.3);p1(-25.4,-31.5,.3);fuera(PUERTAS1,8)}else{p1(-33,l.c,.2);p1(-33,13.4,.2);p1(-26.6,12.2,.3);fuera(PUERTAS1,10)}}
    return {P,S}}
  /* arma el recorrido de cada pasajero la primera vez que se necesita */
  pax(v,k){const L=v.px=v.px||[];if(L[k])return L[k];const p=L[k]={},r=j=>az(v.semilla+j,k);p.vel=VEL*(.86+.3*r(30));p.la=r(31)*2-1;
    if(v.llega){const {P,S,tope}=this.llega(v,k);p.tope=tope;p.c=camino(P);p.S=S.map(([i,d])=>[p.c.S[i],d]);p.t0=v.ini+.6+11*(k+r(32)*.6)/v.N;if(v.F&&v.F.pax&&v.F.pax.length){const f=v.F.pax[Math.floor(k*v.F.N/v.N)];p.t0=f.alto!==undefined?(f.sale===Infinity?1e9:f.sale+(f.c.L-f.alto)/VEL):f.t0+f.c.L/VEL+(f.pau?f.pau.d:0)}else if(v.sg)p.t0=1e9;p.tc=this.cruce(p)}
    else{let {P,S,q,tope}=this.sale(v,k);p.tope=tope;p.c=camino(P);p.S=S.map(([i,d])=>[p.c.S[i],d]);let T=p.c.L/p.vel;for(const s of p.S)T+=s[1];p.q=q;
      if(q){p.b=camino(this.aborda(v,k,q));p.tb=v.iniAb+(v.fin-(v.c4?20:5)-v.iniAb-p.b.L/p.vel)*Math.pow((k+r(33))/v.N,.9);const an=v.a.tipo==='int'?[52,120]:v.t2?[30,70]:[36,85];p.t0=Math.min(p.tb-2,v.fin-an[0]-(an[1]-an[0])*r(34))-T}
      else{/* swing gate: aparece allá el mismo pasajero cuando este llega al comienzo del muelle */const f=v.F&&v.F.pax&&v.F.pax[Math.floor(k*v.F.N/v.N)];p.t0=(f?f.ta:v.fin-50-40*r(34))-T}
      p.fin=p.t0+T;
      /* quien ya no alcanza el mostrador llega con el pasabordo hecho y va directo al control */
      if(!p.sinM&&p.t0+T*.35>ventana(v)[1]-6){const x=this.sale(v,k,1),c=camino(x.P);let t=c.L/p.vel;const s=x.S.map(([i,d])=>[c.S[i],d]);for(const y of s)t+=y[1];p.c=c;p.S=s;p.t0+=T-t;p.sinM=1;p.tope=x.tope}p.tc=this.cruce(p)}
    return p}
  /* a qué hora termina de pasar los controles */
  cruce(p){if(p.tope)return 1e9;const i=this.cz[this.cz.length-1];if(i===undefined)return -1e9;const d=p.c.S[i];let t=p.t0+d/p.vel;for(const [q,w] of p.S)if(q<=d)t+=w;return t}
  /* abrieron o cerraron algo: quien ya pasó los controles sigue su camino; los demás escogen otro paso */
  cambia(t){for(const v of this.V)if(v.px)v.px=v.px.map(p=>p&&p.tc<=t?p:undefined)}
  pos(v,k,t,o){const p=this.pax(v,k);let u=t-p.t0;if(u<0)return false;o.f=0;o.h=0;o.sent=0;o.pose=0;o.m=1;o.banca=1;let s=0;
    for(const [q,d] of p.S){const w=(q-s)/p.vel;if(u<w)break;u-=w;s=q;if(u<d){en(p.c,s,p.la,o);o.s=s;o.m=0;return true}u-=d}
    s+=u*p.vel;if(s<p.c.L){en(p.c,s,p.la,o);o.s=s;return true}
    if(p.tope){if(t>=v.fin+(v.llega?240:0))return false;en(p.c,p.c.L-.01,p.la,o);o.s=s;o.m=0;return true}if(v.llega||!p.q)return false;if(t<p.tb){o.x=X(p.q[4]?p.q[0]:p.q[2]);o.z=Z(p.q[1]);o.h=(v.nodo.y??P2)-Y47;o.g=p.q[4]?(p.q[3]>0?0:Math.PI):p.q[3]>0?Math.PI/2:-Math.PI/2;o.m=0;o.sent=p.q[4]?0:1;o.s=0;return true}
    s=(t-p.tb)*p.vel;if(s>=p.b.L)return false;en(p.b,s,p.la,o);o.s=s;return true}
  /* cada vuelo del swing gate, con su gemelo de allá, para que la misma gente siga de un lado al otro */
  une(F){if(this.pk===F.k+this.ver)return;this.pk=F.k+this.ver;for(const v of this.V)if(v.sg){const f=F.V.find(q=>q&&q.a.tk===v.tk)||null;if(f!==v.F){v.F=f;v.px=[];if(f&&!v.llega)v.iniAb=f.iniAb}}}
  activos(t){return this.V.filter(v=>v.llega?t>v.ini-1&&t<v.fin+30:t>v.fin-(v.a.tipo==='int'?175:130)&&t<v.fin)}
  /* aviones parqueados fuera del swing gate */
  aviones(t){const M=new Map();for(const v of this.V){if(v.sg)continue;const a=v.llega?v.ini-6:Math.max(v.ini,0),b=v.llega?v.ini+45:v.fin+2;if(t<a||t>b)continue;const s=v.t2?SITIO2[v.a.psn]:SITIO[v.a.psn];if(!s)continue;const h=s[2]*Math.PI/180,q={p:v.a.psn,tipo:v.tipoAv,al:v.al,x:X(v.t2?s[0]+Math.cos(h)*17:s[0]),z:Z(v.t2?s[1]+Math.sin(h)*17:s[1]),g:Math.atan2(Math.cos(h),Math.sin(h))};if(!M.has(q.p)||!v.llega)M.set(q.p,q)}return [...M.values()]}
}
export const puertaT2=p=>{const [u,v,h]=SITIO2[p],s=h?-1:1;return [u+s*12,v-s*4.6]};
/* de la puerta de embarque de la Terminal 2 al avión: el pasillo, la pasarela techada y la plataforma. Las H bajan por la escalera */
export function puenteT2(n,psn,k=0){const P=[],q=SAL2[psn],b=puertaT2(psn),p=(u,v,y=P1,w=.3)=>P.push([u,v,y,w]),C=-107;
  if(!n.sal){p(n.u,GV+.6,n.y,.2);p(n.u,C,n.y)}else p(n.u,GV,P1);if(n.sal)p(n.u,C);
  if(q.brazo===2)p(1056.7,C),p(1056.7,q.v);else{if(n.y){const l=889.2+(k%2?-1.3:1.3);p(l,C,n.y,.2);p(l,-111.6,n.y,.05);p(l,-121.4,P1,.05);p(l,-125,P1,.1)}else{p(895.4,C);p(895.4,-122.8);p(891,-126)}p(889.8,-130);p(889.8,q.v)}
  p(q.u,q.v,P1,.2);p(q.u+q.lado*3,q.v);if(psn==='F10')p(883,-266);p(b[0]+q.lado*-1.5,b[1]);p(b[0],b[1],P1,.1);return P}
/* recorrido del puente desde la puerta de la sala hasta el avión: [u, v, y, ancho]. desde = solo la parte del entrepiso (llegadas) */
export function puenteDe(n,psn,bajo){const P=[],u=n.u,s=n.s,d=n.d,S=SITIO[psn],o=n.o,v=q=>n.b+s*q;
  if(s&&d){if(bajo)P.push([u,v(-1.4),E1,.4],[u,v(.2),E1,.3]);else{const a=u+d*1.6,b=u+d*20.5;P.push([u,v(-.8),P2,.2],[u,v(4.6),P2,.3],[a,v(4.6),P2,.3],[b,v(4.6),6.7,.3],[b+d*1.3,v(4.6),6.7,.2],[b+d*1.3,v(2.1),6.7,.2],[b,v(2.1),6.7,.3],[a,v(2.1),E1,.3],[u,v(2.1),E1,.3])}}
  else if(s)P.push([u,v(-.8),P2,.2],[u,v(.2),P2,.2]);else if(!bajo)P.push([-400.6,n.v,E1,.2],[-402.6,n.v,E1,.2]);
  P.push([...o,.3]);if(S){const h=S[2]*Math.PI/180;P.push([S[3]+Math.sin(h)*1.4,S[4]-Math.cos(h)*1.4,3.95,.2],[S[3],S[4],3.55,.1])}return P}
