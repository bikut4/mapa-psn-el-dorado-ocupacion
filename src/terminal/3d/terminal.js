/* Todo el interior de la terminal alrededor del swing gate: dos pisos, entrepiso de llegadas, plazoleta de comidas y Terminal 2.
   Usa las medidas de planta.js. Además de dibujar, anota por dónde se puede pisar (pisos), con qué se choca (muros) y en qué puntos hay
   un control o algo que hacer (pasos y puntos). */
import {unidades} from './controles.js';
import * as T from 'three';
import {CIERRES} from './cierres.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {X,Z,U,V,K,P1,E1,P2,P3,P4,PM,GV,T1,T1B,T2,TECHO,VACIO,PUERTAS,PUERTAS1,PUERTAS2,NODOS,NODOS2,SAL2,SITIO,MAB,MC,enM,BANDAS_I,BANDAS_N,SALAS_BUS,HUECOS_P2,HUECOS_E1,EMES,EME_V,L3_BC,
  L_INT,L_AB,L_DUTY,L_B,L_A1,L_A2,L_CD,L_C,L_NAL,L_D1,L_D2,LOCALES3,L3_C,L3_D,LOCALES_1,L1_I,L1_N,L1_BUS,L2_1,L2_2,BANOS_T} from './planta.js';
import {nombreVip} from './nombres.js';
import {hazAvion} from './avion.js';
import {creaDetalles,marca} from './detalles.js';
import {VIAS} from './calle.js';
import {creaNivel1,aCalle} from './nivel1.js';
import {creaC4,N4} from './c4.js';
import {creaEmergencia} from './emergencia.js';
import {creaPisos,huecosEsc,VIP_AV,VIP_LA,VIP_NA} from './pisos.js';
import {ALTO,alzaP,pandea,pisoBrillante,paredViva,calleViva,mapaSombra} from './luz.js';
const ang=(a,b)=>Math.atan2(X(b[0])-X(a[0]),Z(b[1])-Z(a[1]));
const enPoli=(P,x,z)=>{let d=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])d=!d}return d};
const AZ='#12233d',COL={AB:'#1457b8',C:'#e8710a',D:'#1b8a4b',T2:'#7a3fb0',T2G:'#7a3fb0',gris:'#374151'};
/* huecos de las losas por donde suben las escaleras eléctricas */
export const HUECOS2=[[-29.8,-24.2,24.4,40.8],[136.6,153,-73.4,-67.8]];
/* mostradores: el nacional tiene islas de dos caras; el internacional, un solo frente largo contra la pared (s1). El lugar de Avianca, LATAM
   y las tres aerolíneas de la Terminal 2 es dato; el orden de las internacionales sale de dónde queda la oficina de cada una (supuesto) */
export const ISLAS=[
  {k:'LA',n:['LATAM'],e:'u',c:-35,a:-74,b:-46},{k:'LA2',n:['LATAM'],e:'u',c:-22.5,a:-74,b:-46},{k:'AV',n:['Avianca'],e:'u',c:15,a:-74,b:-46},{k:'AV2',n:['Avianca'],e:'u',c:27.5,a:-74,b:-46},{k:'AV3',n:['Avianca'],e:'u',c:40,a:-74,b:-46},
  {k:'I5',n:['Gol','Plus Ultra','Arajet','JetSMART'],e:'u',s1:1,c:-109,a:28,b:52,al:['G3','PU','DM','JA','AR','VE','9R']},{k:'I4',n:['Turkish','United','Iberia'],e:'u',s1:1,c:-109,a:54,b:80,al:['TK','UA','IB']},
  {k:'I3',n:['American','Air France · KLM','Air Europa'],e:'u',s1:1,c:-109,a:82,b:104,al:['AA','AF','KL','UX','B6']},{k:'P5',n:['Copa','Wingo'],e:'u',s1:1,c:-109,a:106,b:128,al:['CM','P5']},
  {k:'I2',n:['Delta','Laser','Spirit','Avior'],e:'u',s1:1,c:-109,a:130,b:152,al:['DL','QL','NK','9V']},{k:'I1',n:['Aeroméxico','Air Canada','Lufthansa','Emirates'],e:'u',s1:1,c:-109,a:154,b:183,al:['AM','AC','LH','EK']}];
export const ISLAS2=[{k:'VE',n:['CLIC'],e:'u',s1:1,c:-81,a:886,b:906,t2:1},{k:'9R',n:['SATENA'],e:'u',s1:1,c:-81,a:908,b:928,t2:1},{k:'JA',n:['JetSMART'],e:'u',s1:1,c:-81,a:930,b:950,t2:1}];
/* isla de cada aerolínea: Avianca y LATAM en el ala nacional; las demás en la internacional */
export const islaDe=(cd,t2)=>t2?ISLAS2.find(i=>i.k===cd)||ISLAS2[1]:cd==='AV'?ISLAS[2]:cd==='LA'||cd==='4C'?ISLAS[0]:ISLAS.find(i=>i.al&&i.al.includes(cd))||ISLAS[10];

export function creaTerminal(E,Lote,lienzo,letrero){
  const M=E.M,TT=new T.Group();E.S.add(TT);const muros=E.muros,pisos=[],pasos=[],puntos=[],gente=[],lugares=[],puertas=[],ascs=[],gHoja=new T.BoxGeometry(.66,2.28,.05),pantallas=[],rotulos=[];
  const std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.6,...o});
  const N={cinta:std('#15181c',{roughness:.85}),gris:std('#565d66',{roughness:.6}),grisc:std('#aab0b6',{roughness:.5}),azul:std(AZ,{roughness:.5}),rojo:std('#a3202c',{roughness:.5}),morado:std('#4b2a7b'),verde:std('#1b6b43'),mader:std('#8a6238',{map:M.veta.map}),blanco:std('#f1f1ee',{roughness:.45}),techo:std('#eceae4',{roughness:.9,emissive:'#fff4e0',emissiveIntensity:.16,side:T.DoubleSide}),asf:std('#4a4d50',{roughness:.95}),anden:std('#ffffff',{roughness:.9}),pasto:std('#6f8a4e',{roughness:1}),fach:std('#dfe3e5',{roughness:.45}),viga:std('#c9cdd1',{metalness:.35,roughness:.45}),
    verdeL:new T.MeshBasicMaterial({color:'#27d07c',toneMapped:false}),rojoL:new T.MeshBasicMaterial({color:'#ff4a3d',toneMapped:false}),cielob:std('#d8d6d0',{roughness:.8,side:T.DoubleSide}),amar:std('#f2b705',{roughness:.45}),panel:std('#a87c4d',{map:M.veta.map,roughness:.5}),
    silla:std('#d9d6cd',{roughness:.5}),grafito:std('#2f3338',{roughness:.45}),piedra:std('#b9b2a5',{roughness:.55}),clara:new T.MeshBasicMaterial({color:'#f3f8fc',toneMapped:false}),pizarra:std('#3a3d41',{roughness:.6})};
  const D=creaDetalles(M,lienzo,letrero);
  /* techo oscuro con perforaciones, cielo del piso 1, tapete y franjas del piso: dibujados, sin imágenes */
  const dib=(w,h,f,o={})=>{const t=lienzo(w,h,f);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return std('#ffffff',{map:t,...o})},az01=(i)=>{const x=Math.sin(i*127.1)*43758.5453;return x-Math.floor(x)};
  const LUZ=[[.125,.125],[.625,.375],[.375,.875]]; /* lámparas redondas: el mismo patrón que refleja el piso (luz.js) */
  N.techos=dib(256,256,(g,W,H)=>{g.fillStyle='#5b5f64';g.fillRect(0,0,W,H);g.fillStyle='#4a4e53';for(let i=0;i<256;i+=16)for(let j=0;j<256;j+=16){g.beginPath();g.arc(i+8,j+8,3,0,7);g.fill()}g.strokeStyle='#74797f';g.lineWidth=3;g.strokeRect(0,0,W,H/2);g.strokeRect(0,H/2,W,H/2)},{roughness:.8,side:T.DoubleSide,emissive:'#3a3d41',emissiveIntensity:.5});
  N.techoh=dib(768,768,(g,W)=>{g.fillStyle='#4a4b4c';g.fillRect(0,0,W,W);for(let i=0;i<6;i++)for(let j=0;j<6;j++){const v=80+az01(i*7+j*3)*8|0;g.fillStyle=`rgb(${v},${v+1},${v+2})`;g.fillRect(i*128+2,j*128+2,124,124)}g.strokeStyle='#7a7c7e';g.lineWidth=1.6;for(let i=0;i<=6;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,W);g.moveTo(0,i*128);g.lineTo(W,i*128);g.stroke()}for(const [x,y] of LUZ){g.fillStyle='#dcdad4';g.beginPath();g.arc(x*W,y*W,26,0,7);g.fill()}},{roughness:.55,side:T.DoubleSide,emissive:'#ffffff'});
  N.techoh.emissiveMap=lienzo(768,768,(g,W)=>{g.fillStyle='#232425';g.fillRect(0,0,W,W);for(const [x,y] of LUZ){const q=g.createRadialGradient(x*W,y*W,14,x*W,y*W,78);q.addColorStop(0,'rgba(255,238,208,.6)');q.addColorStop(1,'rgba(255,238,208,0)');g.fillStyle=q;g.fillRect(x*W-78,y*W-78,156,156);g.fillStyle='#fff6e6';g.beginPath();g.arc(x*W,y*W,22,0,7);g.fill()}});N.techoh.emissiveMap.wrapS=N.techoh.emissiveMap.wrapT=T.RepeatWrapping;
  N.anden.map=lienzo(512,512,(g,W)=>{g.fillStyle='#8f8d86';g.fillRect(0,0,W,W);for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=168+az01(i*13+j*5)*16|0;g.fillStyle=`rgb(${v},${v-2},${v-8})`;g.fillRect(i*64+1,j*64+1,62,62)}for(let i=0;i<5000;i++){const v=az01(i)>.5?205:120;g.fillStyle=`rgba(${v},${v},${v-6},.25)`;g.fillRect(az01(i+.2)*W,az01(i+.6)*W,1.8,1.8)}});N.anden.map.wrapS=N.anden.map.wrapT=T.RepeatWrapping;
  N.cielo1=dib(256,256,(g,W,H)=>{g.fillStyle='#e9e8e3';g.fillRect(0,0,W,H);g.strokeStyle='#cbc9c2';g.lineWidth=3;for(let i=0;i<=256;i+=64)g.strokeRect(-2,i,W+4,64)},{roughness:.9,side:T.DoubleSide,emissive:'#fff4e0',emissiveIntensity:.2});
  N.azulp=dib(256,256,(g,W,H)=>{g.fillStyle='#3d4d63';g.fillRect(0,0,W,H);for(let i=0;i<1400;i++){g.fillStyle=az01(i)>.5?'#46586f':'#35445a';g.fillRect(az01(i+.3)*W,az01(i+.7)*H,3,2)}},{roughness:.95});
  N.rayas=dib(128,128,(g,W,H)=>{g.fillStyle='#f4f4f2';g.fillRect(0,0,W,H);g.fillStyle='#c8202c';for(let i=-1;i<4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64+32,0);g.lineTo(i*64+96,H);g.lineTo(i*64+64,H);g.fill()}},{roughness:.6});
  /* ---- una zona = un piso y una parte del edificio; así la tarjeta gráfica descarta lo que no se ve ---- */
  const zonas=[];
  /* v187: bordes de arriba de locales, oficinas, baños y dinteles. Los mide tools/cierres.py para llevar las paredes hasta el techo */
  const altos=E.altos=[],alto4=(z,u0,u1,v0,v1,h)=>{if(window.__sinCierres)for(const [a,b] of [[[u0,v0],[u1,v0]],[[u1,v0],[u1,v1]],[[u1,v1],[u0,v1]],[[u0,v1],[u0,v0]]])altos.push([z.y,h,z.w(...a),z.w(...b),1])},dint=(z,h,a,b)=>{if(window.__sinCierres)altos.push([z.y,h,z.w(...a),z.w(...b),0])};
  /* F = marco girado {u, v, a}: adentro se trabaja derecho, en (p, q), y todo el grupo queda en diagonal */
  const zona=(y,F,dobla=y===P2)=>{const L=new Lote(),G=new T.Group(),mm=F?[]:muros,a=F?F.a:0,ca=Math.cos(a),sa=Math.sin(a),zX=F?u=>u*K:X,zZ=F?v=>v*K:Z;L.muros=mm;L.y=y;G.position.y=y;if(F){G.position.x=X(F.u);G.position.z=Z(F.v);G.rotation.y=-a}TT.add(G);const z={L,G,y,mm,a,X:zX,Z:zZ,F,
    w:F?(p,q)=>[F.u+p*ca-q*sa,F.v+p*sa+q*ca]:(u,v)=>[u,v],d:(p,q)=>[p*ca-q*sa,p*sa+q*ca],
    c:(m,u0,u1,y0,y1,v0,v1)=>L.caja(m,zX(u0),zX(u1),y0,y1,zZ(v0),zZ(v1)),
    s:(m,u0,u1,y0,y1,v0,v1)=>{L.muros=null;L.caja(m,zX(u0),zX(u1),y0,y1,zZ(v0),zZ(v1));L.muros=mm}, /* solo dibujo: no estorba */
    p:(m,u0,u1,v0,v1,h=.012,e=3.6,ab)=>L.losa(m,zX(Math.min(u0,u1)),zX(Math.max(u0,u1)),zZ(Math.min(v0,v1)),zZ(Math.max(v0,v1)),h,e,ab),
    cil:(m,u,v,r,y0,y1,n=14)=>L.cil(m,zX(u),zZ(v),r,y0,y1,n),
    /* pared con huecos: [centro, ancho] */
    mv(u0,u1,v,hu=[],h=3.4,m=M.muro,g=.12){let a=u0;for(const [c,w] of [...hu].sort((p,q)=>p[0]-q[0])){if(c-w/2>a)z.c(m,a,c-w/2,0,h,v-g,v+g);z.s(m,c-w/2,c+w/2,2.7,h,v-g,v+g);dint(z,h,[c-w/2,v],[c+w/2,v]);a=c+w/2}if(u1>a)z.c(m,a,u1,0,h,v-g,v+g)},
    mu(u,v0,v1,hu=[],h=3.4,m=M.muro,g=.12){let a=v0;for(const [c,w] of [...hu].sort((p,q)=>p[0]-q[0])){if(c-w/2>a)z.c(m,u-g,u+g,0,h,a,c-w/2);z.s(m,u-g,u+g,2.7,h,c-w/2,c+w/2);dint(z,h,[u,c-w/2],[u,c+w/2]);a=c+w/2}if(v1>a)z.c(m,u-g,u+g,0,h,a,v1)},
    fin(){L.a(G);if(dobla)for(const m of G.children)if(m.geometry&&m.matrixAutoUpdate===false&&m.geometry.type!=='PlaneGeometry')m.geometry=pandea(m.geometry,(x,z)=>F?[F.u+(x*ca-z*sa)/K,F.v+(x*sa+z*ca)/K]:[U(x),V(z)]);for(const m of G.children)if(m.geometry)m.geometry.computeBoundingSphere();if(F)for(const m of mm)sesgo((m[0]+m[1])/2*ca-(m[2]+m[3])/2*sa+X(F.u),(m[0]+m[1])/2*sa+(m[2]+m[3])/2*ca+Z(F.v),ca,sa,(m[1]-m[0])/2,(m[3]-m[2])/2,m[4],m[5])}};zonas.push(z);return z};
  /* pared en diagonal: su rectángulo derecho para encontrarla rápido y la caja girada para el choque */
  const sesgo=(x,z,c,s,hl,hg,y0,y1)=>{const a=Math.abs(c)*hl+Math.abs(s)*hg,b=Math.abs(s)*hl+Math.abs(c)*hg;muros.push([x-a,x+a,z-b,z+b,y0,y1,{x,z,c,s,hl,hg}])};
  const mo=(z,A,B,h,m,g=.12,y0=0)=>{const x0=X(A[0]),z0=Z(A[1]),x1=X(B[0]),z1=Z(B[1]),l=Math.hypot(x1-x0,z1-z0),c=(x1-x0)/l,s=(z1-z0)/l,q=new T.BoxGeometry(l+g*K,h-y0,g*2*K);q.rotateY(Math.atan2(-s,c));q.translate((x0+x1)/2,(h+y0)/2,(z0+z1)/2);z.L.pon(m,q);if(h>.32&&!y0)sesgo((x0+x1)/2,(z0+z1)/2,c,s,l/2,g*K,z.y,z.y+h)};
  /* contorno de cada piso, para el minimapa de quien camina (mapa.js); r = escalera o rampa, de la altura a a la b */
  const PM_=E.pisosM=[],enMapa=(y,P,o)=>{if(E.emeM)o={...o,eme:1};const x=P.map(p=>p[0]),z=P.map(p=>p[1]);PM_.push({y,P,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),...o})};
  const piso=(n,y,u0,u1,v0,v1,pr=0)=>{pisos.push({n,x0:X(Math.min(u0,u1)),x1:X(Math.max(u0,u1)),z0:Z(Math.min(v0,v1)),z1:Z(Math.max(v0,v1)),en(x,z){return x>=this.x0&&x<=this.x1&&z>=this.z0&&z<=this.z1?y:null}});enMapa(y,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(p=>[X(p[0]),Z(p[1])]))};
  const poli=(n,y,P,H=[])=>{const Q=P.map(p=>[X(p[0]),Z(p[1])]),h=H.map(r=>[X(r[0]),X(r[1]),Z(r[2]),Z(r[3])]);pisos.push({n,x0:Math.min(...Q.map(p=>p[0])),x1:Math.max(...Q.map(p=>p[0])),z0:Math.min(...Q.map(p=>p[1])),z1:Math.max(...Q.map(p=>p[1])),en(x,z){if(h.some(r=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3]))return null;return enPoli(Q,x,z)?y:null}});enMapa(y,Q,{H:h})};
  /* franja en pendiente entre [u,v,y] y [u,v,y], de medio ancho w (en metros del modelo) */
  const cuesta=(n,A,B,w,mas=.25)=>{const a=[X(A[0]),A[2],Z(A[1])],b=[X(B[0]),B[2],Z(B[1])],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;pisos.push({n,x0:Math.min(a[0],b[0])-w-mas,x1:Math.max(a[0],b[0])+w+mas,z0:Math.min(a[2],b[2])-w-mas,z1:Math.max(a[2],b[2])+w+mas,en(x,z){const p=x-a[0],q=z-a[2],s=(p*dx+q*dz)/l;if(s<-mas||s>l+mas||Math.abs(p*dz-q*dx)/l>w)return null;return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,s/l))}});const wx=-dz/l*w,wz=dx/l*w;enMapa(a[1],[[a[0]+wx,a[2]+wz],[b[0]+wx,b[2]+wz],[b[0]-wx,b[2]-wz],[a[0]-wx,a[2]-wz]],{r:1,a:Math.min(a[1],b[1]),b:Math.max(a[1],b[1])})};
  const lugar=(y,u0,u1,v0,v1,n)=>lugares.push([y,u0,u1,v0,v1,n]);
  const lugarZ=(z,u0,u1,v0,v1,n)=>{const P=[[u0,v0],[u0,v1],[u1,v0],[u1,v1]].map(p=>z.w(...p)),u=P.map(p=>p[0]),v=P.map(p=>p[1]);lugar(z.y,Math.min(...u),Math.max(...u),Math.min(...v),Math.max(...v),n)};

  const AZN=std('#141d2e',{roughness:.45});
  /* ---- letreros ---- */
  const mem={};
  const mat=(k,f)=>mem[k]=mem[k]||new T.MeshBasicMaterial({map:f(),toneMapped:false});
  const plano=(z,m,u,v,y,g,w,h)=>{if(z.y===P2&&y>6.4)y+=alzaP(y,...z.w(u,v));const p=new T.Mesh(new T.PlaneGeometry(w,h),m);p.position.set(z.X(u),y,z.Z(v));p.rotation.y=g;p.updateMatrix();p.matrixAutoUpdate=false;z.G.add(p);return p};
  const GIRO={'v+':0,'v-':Math.PI,'u+':Math.PI/2,'u-':-Math.PI/2};
  /* respaldo: por detrás el letrero se ve liso, no con las letras al revés */
  const dorso=(z,u,v,y,dir,w,h)=>{const o=dir[0]==='v',a=w*K/2,d=dir[1]==='+'?-1:1,e=d*.05,f=d*.012;z.s(N.azul,o?u-a:u+Math.min(e,f),o?u+a:u+Math.max(e,f),y-h/2,y+h/2,o?v+Math.min(e,f):v-a,o?v+Math.max(e,f):v+a)};
  const nom=(z,t,u,v,y,dir,w=3,c=AZ,r=5,cl='#fff')=>{dorso(z,u,v,y,dir,w,w/r);return plano(z,mat('n'+t+c+r+cl,()=>letrero(t,c,cl,r>6?640:320,64*(r>6?1.25:1))),u,v,y,GIRO[dir],w,w/r)};
  /* letrero colgado de señalización, que se lee por la cara que mira a dir: cuadros de color con la letra del muelle y texto */
  const senal=(z,u,v,dir,filas,y=3.1,w=5.2)=>{const k='s'+JSON.stringify(filas),h=w*.13*filas.length+.12,m=mat(k,()=>lienzo(768,filas.length*100+20,(g,W,H)=>{g.fillStyle=AZ;g.fillRect(0,0,W,H);g.textBaseline='middle';filas.forEach((f,i)=>{let x=18;const y=10+i*100+50;for(const [t,c] of f.c||[]){g.fillStyle=c;g.beginPath();g.roundRect(x,y-38,76,76,12);g.fill();g.fillStyle='#fff';g.textAlign='center';g.font='800 56px system-ui,sans-serif';g.fillText(t,x+38,y+3);x+=88}g.textAlign='left';g.fillStyle='#fff';let q=50;g.font=`700 ${q}px system-ui,sans-serif`;const a=g.measureText(f.t).width;if(a>W-x-24){q*=(W-x-24)/a;g.font=`700 ${q}px system-ui,sans-serif`}g.fillText(f.t,x+6,y+3)})}));
    plano(z,m,u,v,y,GIRO[dir],w,h);const o=dir[0]==='v';const e=dir[1]==='+'?[-.12,-.02]:[.02,.12],W=w/K/2;z.s(N.azul,o?u-W:u+e[0],o?u+W:u+e[1],y-h/2,y+h/2,o?v+e[0]:v-W,o?v+e[1]:v+W);for(const d of [-w*.4,w*.4])z.s(M.aluminio,(o?u+d:u)-.02,(o?u+d:u)+.02,y+h/2,y+h/2+1.2,(o?v:v+d)-.02,(o?v:v+d)+.02)};
  /* pantalla de vuelos: la imagen la pinta vuelos.js */
  const pant=(z,q,u,v,y,dir,w=2.6,h=2.6)=>{const m=pantallas[q]=pantallas[q]||(()=>{const c=document.createElement('canvas');c.width=1024;c.height=1024;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return Object.assign(new T.MeshBasicMaterial({map:t,toneMapped:false}),{c})})();plano(z,m,u,v,y,GIRO[dir],w,h);const o=dir[0]==='v',s=dir[1]==='+'?-1:1;z.s(M.oscuro,o?u-w/2-.06:u+(s>0?.02:-.12),o?u+w/2+.06:u+(s>0?.12:-.02),y-h/2-.06,y+h/2+.06,o?v+(s>0?.02:-.12):v-w/2-.06,o?v+(s>0?.12:-.02):v+w/2+.06)};
  const persona=(y,u,v,g,id,ar,ab='#1f2937',ctl)=>gente.push({x:X(u),y,z:Z(v),g,id,ar,ab,ctl}),perZ=(z,u,v,g,id,ar,ab,ctl)=>persona(z.y,...z.w(u,v),g-z.a,id,ar,ab,ctl);
  const punto=(z,q)=>{const [u,v]=z.w(q.u,q.v);puntos.push({...q,u,v,y:z.y,ax:q.larga?z.d(...(q.larga==='u'?[1,0]:[0,1])):null})};

  /* ---- piezas ---- */
  /* escalera eléctrica entre dos puntos, sobre un eje; las dos van de lado a lado */
  function electrica(z,A,B,n,sep=1.3){const dy=B[2]-A[2],enU=Math.abs(B[0]-A[0])>.1,l=enU?B[0]-A[0]:B[1]-A[1],s=Math.sign(l),k=Math.round(Math.abs(l)/.42);
    for(let q=0;q<2;q++){const o=q?sep:-sep,P=(p)=>enU?[p[0],p[1]+o,p[2]]:[p[0]+o,p[1],p[2]],a=P(A),b=P(B);cuesta(n,a,b,.46,.35);for(const [e,w] of [[b,s],[a,-s]])if(enU)piso(n,e[2],...[e[0]-w*.2,e[0]+w*1.5].sort((p,q)=>p-q),e[1]-.5,e[1]+.5);else piso(n,e[2],e[0]-.5,e[0]+.5,...[e[1]-w*.2,e[1]+w*1.5].sort((p,q)=>p-q));
      for(let i=0;i<k;i++){const t0=i/k,t1=(i+1)/k,y=a[2]+dy*(i+.5)/k-z.y;if(enU)z.s(M.goma,a[0]+l*t0,a[0]+l*t1,y-.35,y,a[1]-.5,a[1]+.5);else z.s(M.goma,a[0]-.5,a[0]+.5,y-.35,y,a[1]+l*t0,a[1]+l*t1)}
      for(const d of [-.66,.66])for(let i=0,m=Math.max(8,k>>1);i<m;i++){const t0=i/m,t1=(i+1)/m,y=a[2]+dy*(i+.5)/m-z.y;const r=enU?[a[0]+l*t0,a[0]+l*t1,a[1]+d-.05,a[1]+d+.05]:[a[0]+d-.05,a[0]+d+.05,a[1]+l*t0,a[1]+l*t1];muros.push([X(Math.min(r[0],r[1])),X(Math.max(r[0],r[1])),Z(Math.min(r[2],r[3])),Z(Math.max(r[2],r[3])),y-.5+z.y,y+1+z.y]);z.c(M.aluminio,r[0],r[1],y-.5,y+.12,r[2],r[3]);z.s(M.vsala,r[0],r[1],y+.1,y+.95,r[2],r[3]);z.s(M.goma,r[0],r[1],y+.93,y+1.02,r[2],r[3])}
    }}
  /* baranda de vidrio alrededor de un hueco, con el lado de llegada abierto */
  const baranda=(z,[u0,u1,v0,v1],sin)=>{const b=(a,c,d,e)=>{z.c(M.vsala,a,c,.05,1.05,d,e);z.s(M.aluminio,a,c,1.03,1.1,d,e)};if(sin!=='u-')b(u0-.05,u0+.05,v0,v1);if(sin!=='u+')b(u1-.05,u1+.05,v0,v1);if(sin!=='v-')b(u0,u1,v0-.05,v0+.05);if(sin!=='v+')b(u0,u1,v1-.05,v1+.05)};
  function ascensor(z,u,v,dir,id,ys){const o=dir[0]==='v',s=dir[1]==='+'?1:-1;const A=o?1.3:1.2,F=o?1.2:1.3,cj=(m,a0,a1,y0,y1,d0,d1,solo)=>{const p=s*d0,q=s*d1,b0=Math.min(p,q),b1=Math.max(p,q),k=solo?'s':'c';o?z[k](m,u+a0,u+a1,y0,y1,v+b0,v+b1):z[k](m,u+b0,u+b1,y0,y1,v+a0,v+a1)};
    /* cabina (v184): se entra caminando. Tres costados de vidrio, marco al frente y puertas que se corren solas */
    cj(M.vsala,-A,-A+.07,0,3.4,-F,F);cj(M.vsala,A-.07,A,0,3.4,-F,F);cj(M.vsala,-A,A,0,3.4,-F,-F+.07);for(const k of [-1,1])cj(M.aluminio,Math.min(k*.72,k*A),Math.max(k*.72,k*A),0,3.4,F-.12,F);cj(M.aluminio,-.72,.72,2.3,3.4,F-.12,F,1);
    cj(M.aluminio,-A+.07,A-.07,2.5,2.56,-F+.07,F-.12,1);cj(M.lampara,-.5,.5,2.46,2.5,-.5,.4,1);cj(N.grisc,-A+.07,A-.07,.012,.03,-F+.07,F,1);cj(N.panel,-A+.08,A-.08,.03,1.05,-F+.08,-F+.12,1);cj(M.aluminio,-A+.12,A-.12,.98,1.04,-F+.14,-F+.2,1);cj(M.oscuro,.84,1.06,1,1.5,F-.17,F-.12,1);
    {const x0=X(o?u-A:u-F),x1=X(o?u+A:u+F),w0=Z(o?v-F:v-A),w1=Z(o?v+F:v+A),h=z.y+.03;pisos.push({n:'Ascensor',x0,x1,z0:w0,z1:w1,en:(x,w)=>x>=x0&&x<=x1&&w>=w0&&w<=w1?h:null});
      const G=new T.Group(),g=o?(s>0?0:Math.PI):s*Math.PI/2;G.position.set(X(u),0,Z(v));G.rotation.y=g;z.G.add(G);
      const hojas=[-1,1].map(k=>{const m=new T.Mesh(gHoja,M.aluminio);m.position.set(k*.33,1.17,(F-.2)*K);G.add(m);return {h:m,s:k}});ascs.push({id,ys,y:z.y,u,v,x:X(u),z:Z(v),x0,x1,z0:w0,z1:w1,nx:Math.sin(g),nz:Math.cos(g),hojas,ab:0,quiere:0})}
    nom(z,'Ascensor',o?u:u+s*1.4,o?v+s*1.3:v,2.75,dir,1.5,COL.gris);
    puntos.push({t:'asc',id,u:o?u:u+s*2.4,v:o?v+s*2.3:v,y:z.y,r:2.5,ys})}
  const nMos=[1,1];
  /* mostrador de aerolínea: dos filas de puestos espalda con espalda y banda en el medio */
  function isla(z,I){const en=(a,c,b0,b1)=>I.e==='u'?[a,b0+0,c,b1]:0,cj=(m,a0,a1,y0,y1,b0,b1)=>I.e==='u'?z.c(m,a0,a1,y0,y1,I.c+b0,I.c+b1):z.c(m,I.c+b0,I.c+b1,y0,y1,a0,a1),sj=(m,a0,a1,y0,y1,b0,b1)=>I.e==='u'?z.s(m,a0,a1,y0,y1,I.c+b0,I.c+b1):z.s(m,I.c+b0,I.c+b1,y0,y1,a0,a1),pt=(a,b)=>I.e==='u'?[a,I.c+b]:[I.c+b,a];
    const n=Math.floor((I.b-I.a)/2.25),w=(I.b-I.a)/n;cj(N.cinta,I.a,I.b,0,.35,-.7,.7);cj(M.aluminio,I.a,I.b,0,.5,-.82,-.72);cj(M.aluminio,I.a,I.b,0,.5,.72,.82);sj(M.muro,I.a,I.b,2.12,3.3,-.35,.35);for(const a of [I.a,(I.a+I.b)/2,I.b])cj(M.aluminio,a-.08,a+.08,0,2.6,-.08,.08);
    const LS=I.s1?[1]:[-1,1];I.pu=[];I.de=[];I.tv=[];I.n0=nMos[I.t2?1:0];nMos[I.t2?1:0]+=n*LS.length;for(const s of LS)for(let i=0;i<n;i++){const a=I.a+(i+.5)*w;cj(N.gris,a-.95,a+.05,0,1.12,s*2.5-.32,s*2.5+.32);sj(N.blanco,a-1,a+.1,1.12,1.16,s*2.5-.38,s*2.5+.38);sj(M.oscuro,a-.75,a-.3,1.2,1.5,s*2.35-.02,s*2.35+.02);cj(M.aluminio,a+.15,a+.95,0,.3,s*2.5-.45,s*2.5+.45);sj(N.cinta,a+.2,a+.9,.3,.33,s*2.5-.42,s*2.5+.42);
      const [u,v]=pt(a-.45,s*1.55),g=I.e==='u'?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2);I.de.push({x:X(u),z:Z(v),y:z.y,g,id:i%2?'f1':'m1'});I.pu.push([...pt(a-.2,s*3.7),g+Math.PI])}
    /* pantallas de los puestos: las pinta mostradores.js según la hora */
    LS.forEach((s,q)=>{const c=document.createElement('canvas');c.width=n*170;c.height=64;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const m=new T.MeshBasicMaterial({map:t,toneMapped:false}),[u,v]=pt((I.a+I.b)/2,s*.375);plano(z,m,u,v,2.4,s>0?0:Math.PI,(I.b-I.a)*K,.5);const O=Array.from({length:n},(_,i)=>q*n+i);I.tv.push({c,t,L:s>0?O:O.reverse()})});
    const L=I.s1&&!I.t2?[`Check-in internacional · ${I.n0} a ${I.n0+n-1}`]:I.n;for(const s of LS)L.forEach((t,i)=>{const a=I.a+(I.b-I.a)*(i+.5)/L.length,[u,v]=pt(a,s*.38);nom(z,t,u,v,2.97,I.e==='u'?(s>0?'v+':'v-'):(s>0?'u+':'u-'),Math.min(I.s1&&!I.t2?6:3,(I.b-I.a)/L.length-.4),I.k.startsWith('AV')?'#c21f2c':I.k.startsWith('LA')?'#2a0f87':({VE:'#0c8f6e','9R':'#1a4f8b',JA:'#0e2a5c'})[I.t2&&I.k]||AZ,I.s1&&!I.t2?10:5)});
    /* fila con cintas, a cada lado */
    for(const s of LS){const [u,v]=pt((I.a+I.b)/2,s*4.1);puntos.push({t:'check',isla:I.k,t2:I.t2,u,v,ax:I.e==='u'?[1,0]:[0,1],y:z.y,r:2.6,larga:I.e,l:(I.b-I.a)/2,n:I.n.join(', ')})}}
  /* autoservicio: seis máquinas en dos caras con su letrero */
  function quiosco(z,u,v,n,k,c){for(const s of [-1,1])for(let i=-1;i<=1;i++){const p=u+i*1.5;z.c(N.blanco,p-.3,p+.3,0,1.05,v+s*.45-.22,v+s*.45+.22);z.s(N.gris,p-.28,p+.28,1.05,1.72,v+s*.4-.05,v+s*.4+.05);z.s(M.lampara,p-.22,p+.22,1.2,1.62,v+s*.46-.01,v+s*.46+.01);punto(z,{t:'check',isla:k,auto:1,u:p,v:v+s*1.4,r:1.1,n})}
    for(const d of [-1.9,1.9])z.c(M.aluminio,u+d-.05,u+d+.05,0,2.5,v-.05,v+.05);nom(z,n,u,v+.08,2.65,'v+',4.2,c,7);nom(z,n,u,v-.08,2.65,'v-',4.2,c,7)}
  /* control que se cruza en la dirección `eje` (u o v); fila de n pasos desde q0 a q1. tipo: lector, filtro, mig, salida.
     filas[g:t] = cada paso, con la función que da el punto a d metros de la línea (d < 0, antes de cruzar) */
  const filas={};
  function fila(z,o){const {eje,en,q0,q1,s,g,t,n}=o,w=(q1-q0)/n,wb=o.wb||1.09,wt=o.bio?((q1-q0)-(n-o.bio)*wb)/o.bio:w,ini=i=>o.bio?i<o.bio?q0+(n-o.bio)*wb+i*wt:q0+(i-o.bio)*wb:q0+i*w,/* Biomig del lado de los menores, como en el mapa público */R=(m,a0,a1,y0,y1,b0,b1,solo)=>eje==='v'?z[solo?'s':'c'](m,a0,a1,y0,y1,en+Math.min(b0*s,b1*s),en+Math.max(b0*s,b1*s)):z[solo?'s':'c'](m,en+Math.min(b0*s,b1*s),en+Math.max(b0*s,b1*s),y0,y1,a0,a1),PT=(q,d)=>eje==='v'?[q,en+d*s]:[en+d*s,q],mira=eje==='v'?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2),nor=z.d(...(eje==='v'?[0,s]:[s,0])),FL=filas[g+':'+t]=filas[g+':'+t]||[];
    for(let i=0;i<n;i++){const a=ini(i),b=o.bio?a+(i<o.bio?wt:wb):ini(i+1);let c,an;
      if(t==='lector'){c=(a+b)/2;an=.95;R(M.aluminio,a,c-.5,0,1.05,-.7,.7);R(M.oscuro,a+.02,c-.5,1.05,1.1,-.7,-.3,1);R(M.aluminio,c+.5,b,0,1.05,-.7,.7);R(N.verdeL,c-.62,c-.54,1.06,1.09,-.6,-.4,1);R(N.verdeL,c-.56,c-.52,.25,.85,-.72,-.7,1);R(M.oscuro,a+.06,c-.56,1.1,1.42,-.66,-.6,1);for(const x of [c-.5,c+.02])R(M.vsala,x,x+.48,.25,1.5,-.02,.02,1)}
      else if(t==='filtro'){ /* rodillos, equipo de rayos X y arco */
        const e=a+.35,f=a+1.35;c=a+(w+1.35)/2+.05;an=1.05;for(const [d0,d1] of [[-5.4,-1.4],[1.4,5.2]]){R(M.aluminio,e,f,.62,.72,d0,d1);R(N.cinta,e+.06,f-.06,.72,.76,d0+.05,d1-.05,1);for(let d=d0+.2;d<d1;d+=1.2)for(const x of [e+.03,f-.09])R(M.aluminio,x,x+.06,0,.62,d,d+.06,1)}
        R(N.blanco,e-.08,f+.08,0,1.65,-1.4,1.4);R(M.oscuro,e+.06,f-.06,.74,1.3,-1.42,-1.36,1);R(M.oscuro,e+.06,f-.06,.74,1.3,1.36,1.42,1);R(N.azul,e-.09,f+.09,1.3,1.4,-1.2,1.2,1);R(M.oscuro,f+.1,f+.16,1.25,1.65,.1,.7,1);
        for(const x of [c-.62,c+.5])R(N.blanco,x,x+.12,0,2.2,-.3,.3);R(N.blanco,c-.62,c+.62,2.2,2.36,-.3,.3,1);R(N.verdeL,c-.12,c+.12,2.26,2.31,-.32,-.3,1);R(M.vsala,c+.62,b,0,1.9,-.05,.05);if(i===0)R(M.vsala,a,e,0,1.9,-.05,.05);
        perZ(z,...PT(f+.35,3.2),mira+Math.PI,i%2?'f1':'m1','#1d2b4a','#1d2b4a',unidades(g+':'+t,i)[0]);if(i%2===0)perZ(z,...PT(c+.95,2.4),mira+Math.PI,'m1','#1d2b4a','#1d2b4a',unidades(g+':'+t,i)[0])}
      else if(t==='mig'){const bio=o.bio&&i>=o.bio;c=bio?(a+b)/2:b-.55;an=.85;if(bio){R(M.aluminio,a,c-.44,0,1.1,-1,1);if(i===n-1)R(M.aluminio,c+.44,b,0,1.1,-1,1);R(N.blanco,a+.02,c-.46,1.1,1.95,-.3,-.16,1);R(M.oscuro,a+.06,c-.5,1.42,1.85,-.32,-.3,1);R(N.verdeL,c-.5,c-.46,.3,.95,-1.02,-1,1);if(i===o.bio)R(M.aluminio,a-.1,a+.02,0,1.1,-1,1)}
        else for(const d of i===o.bio-1&&o.mod%2?[0]:[0,3]){R(N.gris,a,b-1.05,0,1.05,d-1.2,d+1);R(M.vsala,a,b-1.05,1.05,2.1,d-1.2,d+1);R(N.azul,a,b-1.05,2.1,2.3,d-1.25,d+1.05,1);if((i+d)%3!==1)perZ(z,...PT((a+b-1.05)/2,d+.3),mira+Math.PI,i%2?'m1':'f1','#24344f',undefined,unidades(g+':'+t,i)[d?1:0])}}
      else{c=(a+b)/2;an=w-.5;R(M.aluminio,a,a+.2,0,1,-.6,.6);R(M.aluminio,b-.2,b,0,1,-.6,.6)}
      if(t==='mig'){const bio=o.bio&&i>=o.bio,[pu,pv]=PT(c,-1.27);D.pega(z,D.recuadro(bio?'b':i<o.bio*.45?'c':i<o.bio-1?'e':'p'),pu,pv,2.55,mira+Math.PI,bio?.92:1.05,.5)}
      const [u,v]=z.w(...PT(c,0)),id=g+':'+t+(i+(o.b||0));FL.push({c,y:z.y,g:mira+Math.PI-z.a,an,cab:(a-b)/2+.025,bio:t==='mig'&&o.bio&&i>=o.bio,w:(d,m=0)=>z.w(...PT(c+m,d))});pasos.push({id,g,t,i,u,v,x:X(u),z:Z(v),y:z.y,e:eje==='v'?'z':'x',a:an+.5,s,nx:nor[0],nz:nor[1],bio:t==='mig'&&o.bio&&i>=o.bio});}
    const [u,v]=PT((q0+q1)/2,t==='filtro'?-6.2:-2),[cu,cv]=z.w(...PT((q0+q1)/2,0));punto(z,{t,g,u,v,r:t==='filtro'?4.2:3,larga:eje==='v'?'u':'v',l:(q1-q0)/2,x:X(cu),z:Z(cv),nx:nor[0],nz:nor[1],n:o.n,k:w})}
  /* fila en zigzag: postes y cintas, sin tapar el paso de frente */
  function zigzag(z,u0,u1,v0,v1,eje){const n=Math.max(1,Math.floor((eje==='v'?u1-u0:v1-v0)/2.6));for(let i=0;i<=n;i++){const q=(eje==='v'?u0:v0)+(eje==='v'?u1-u0:v1-v0)*i/n;const a=eje==='v'?v0:u0,b=eje==='v'?v1:u1;for(let d=a;d<=b+.01;d+=(b-a)/3){const [u,v]=eje==='v'?[q,d]:[d,q];z.L.muros=null;z.cil(M.oscuro,u,v,.035,0,.98,8);z.cil(M.oscuro,u,v,.16,0,.03,10);z.L.muros=z.mm}
      eje==='v'?z.c(N.azul,q-.02,q+.02,.88,.94,a,b):z.c(N.azul,a,b,.88,.94,q-.02,q+.02)}}
  /* sillas en tándem: filas a lo largo de v (o de u) */
  let bn=null;
  function bancas(z,u0,u1,v0,v1){{let p=u0-.8;const f=(a,b)=>{if(b-a>.3)z.p(M.tapete,a,b,v0-.6,v1+.6,.014,2.4)};if(z.y===P2||z.y===P1)for(const q of EMES.filter(q=>u1+.8>q.u&&u0-.8<q.u1+EME_V&&v1>q.v-.6&&v0<q.v1+.6).sort((a,b)=>a.u-b.u)){f(p,q.u-.1);p=Math.max(p,q.u1+EME_V+.1)}f(p,u1+.8)}for(let u=u0;u<=u1+.01;u+=3){if((z.y===P2||z.y===P1)&&EMES.some(q=>u>q.u-1.3&&u<q.u1+EME_V+1.3&&v1>q.v-.6&&v0<q.v1+.6))continue;/* ahí va una salida de emergencia */z.c(M.aluminio,u-.05,u+.05,.3,.38,v0-.3,v1+.3);for(let v=v0;v<=v1+.01;v+=.68)for(const l of [-1,1]){z.s(M.silla,u+l*.42-.25,u+l*.42+.25,.4,.46,v-.28,v+.28);z.s(M.silla,u+l*.14-.03,u+l*.14+.03,.46,.95,v-.28,v+.28);bn&&bn.push([u+l*1.25,v,u+l*.46,l])}z.c(M.silla,u-.6,u+.6,.38,.47,v0-.3,v1+.3)}}
  const PISO1=[...LOCALES_1,...L1_I,...L2_1],PISO2=[...L_INT,...L_AB,...L_B,...L_A1,...L_A2,...L_C,...L_NAL,...L_D1.filter(l=>l[5]!=='duty'),...L_D2],PISO3=[...LOCALES3,...L3_C,...L3_D],vecinos=z=>z.F?z.y===P3?L3_BC:L_CD:z.y===P1?PISO1:z.y===P3?PISO3:z.y===PM?L2_2:PISO2;
  function local(z,[u0,u1,v0,v1,dir,tipo,n,cl],h=3.2){const o=dir[0]==='v',s=dir[1]==='+'?1:-1,a0=o?u0:v0,a1=o?u1:v1,f=o?(s>0?v1:v0):(s>0?u1:u0),b=o?(s>0?v0:v1):(s>0?u0:u1),H=Math.abs(f-b),
      c=(m,p,q,y0,y1,d0,d1,solo)=>{const A=f-s*d0,B=f-s*d1,x=Math.min(A,B),y=Math.max(A,B);o?z[solo?'s':'c'](m,p,q,y0,y1,x,y):z[solo?'s':'c'](m,x,y,y0,y1,p,q)};
    const [C,CL]=marca(n,tipo),w=a1-a0,cen=(a0+a1)/2,FF=(d)=>o?[cen,f-s*d]:[f-s*d,cen],g=o?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2),at=(p,d)=>o?[p,f-s*d]:[f-s*d,p],
      est=(p,q,y0,y1,d,atras,k=tipo)=>D.pega(z,D.estante(k),...at((p+q)/2,d),(y0+y1)/2,g+(atras?Math.PI:0),q-p,y1-y0,(y1-y0)*1.1);
    if(tipo==='duty'){for(let p=a0+1;p<a1-5;p+=6.5)for(const d of [.6,H-2]){c(N.mader,p,p+4.6,0,1.55,d,d+1.2);est(p+.06,p+4.54,.1,1.5,d-.015);est(p+.06,p+4.54,.1,1.5,d+1.215,1);c(M.lampara,p,p+4.6,1.56,1.6,d,d+1.2,1)}
      perZ(z,cen,(v0+v1)/2+2,0,'f1','#8e1526');lugarZ(z,u0,u1,v0,v1,n);return}
    alto4(z,u0,u1,v0,v1,h+.14);
    /* por fuera, cada local tiene su acabado: madera, grafito o piedra, y un aviso de luz donde el costado o el fondo quedan a la vista */
    const hs=Math.abs(Math.round(cen*3+f)),FO=[N.panel,N.grafito,N.piedra][hs%3],libre=(p,d)=>{const [x,y]=at(p,d);return !vecinos(z).some(l=>x>l[0]-.05&&x<l[1]+.05&&y>l[2]-.05&&y<l[3]+.05)};
    c(M.muro,a0,a1,0,h,H-.15,H);c(M.muro,a0,a0+.15,0,h,0,H);c(M.muro,a1-.15,a1,0,h,0,H);c(FO,a0-.03,a1+.03,h,h+.14,0,H+.03,1);o?z.p(tipo==='cafe'?M.pisob:M.veta,u0,u1,v0,v1,.016,1.8):z.p(tipo==='cafe'?M.pisob:M.veta,u0,u1,v0,v1,.016,1.8);
    for(const [p,l] of [[a0,-1],[a1,1]])if(libre(p+l*.5,H/2)){c(FO,p+Math.min(0,l*.03),p+Math.max(0,l*.03),0,h,.12,H,1);if(H>4.2){const an=Math.min(H-1.8,3.6),[x,y]=at(p+l*.05,H/2+.2);c(M.oscuro,p+Math.min(0,l*.05),p+Math.max(0,l*.05),.62,2.78,H/2+.2-an/2-.08,H/2+.2+an/2+.08,1);D.pega(z,D.aviso(hs+(l>0?2:0)),o?x+l*.015:x,o?y:y+l*.015,1.7,o?l*Math.PI/2:l>0?0:Math.PI,an,2)}}
    if(libre(cen,H+.5)){c(FO,a0,a1,0,h,H,H+.03,1);const an=Math.min(w-1,4.4);if(an>2){c(M.oscuro,cen-an/2-.08,cen+an/2+.08,.62,2.78,H+.03,H+.05,1);D.pega(z,D.aviso(hs+1),...at(cen,H+.065),1.7,g+Math.PI,an,2)}}
    /* entre dos locales seguidos no queda una rendija: se rellena hasta el fondo del menos hondo (v184) */
    for(const l of vecinos(z)){if(l[4]!==dir||l[5]==='duty')continue;const p0=o?l[0]:l[2],p1=o?l[1]:l[3],f2=o?(s>0?l[3]:l[2]):(s>0?l[1]:l[0]),b2=o?(s>0?l[2]:l[3]):(s>0?l[0]:l[1]),g2=p0-a1;if(g2>.02&&g2<1.7&&Math.abs(f-f2)<1.6){const d0=Math.max(0,s*(f-f2))+.06,d1=Math.min(H,s*(f-b2));if(d1>d0+.3)c(FO,a1-.02,p0+.02,0,h+.14,d0,d1)}}
    /* frente: marco, franja con el nombre y línea de luz */
    for(const p of [a0,a1-.22])c(std2(C),p,p+.22,0,2.45,-.02,.16,1);c(std2(C),a0-.03,a1+.03,2.45,h+.14,-.05,.12,1);c(M.lampara,a0+.25,a1-.25,2.42,2.45,-.03,.02,1);const q=FF(-.12);nom(z,n,q[0],q[1],2.86,dir,Math.min(w-.6,4.6),C,5,CL);c(M.lampara,a0+.3,a1-.3,h-.06,h-.02,H*.35,H*.45,1);c(M.lampara,a0+.3,a1-.3,h-.06,h-.02,H*.75,H*.8,1);
    if(tipo==='cafe'||tipo==='banco'){const d=Math.min(H-2,2.4);c(tipo==='cafe'?N.mader:N.gris,a0+.6,a1-1.6,0,1.05,d,d+.6);c(N.blanco,a0+.55,a1-1.55,1.05,1.1,d-.05,d+.65,1);
      if(tipo==='cafe'){est(a0+.8,a0+Math.min(3.4,w*.5),.35,1.02,d-.012);c(M.vsala,a0+.8,a0+Math.min(3.4,w*.5),1.1,1.5,d+.05,d+.5,1);c(M.oscuro,a0+.4,a1-.4,1.85,2.55,H-.24,H-.16,1);D.pega(z,D.carta,...at(cen,H-.255),2.2,g,w-.9,.64,2.6);c(M.tapa,a0+.4,a1-.4,0,.92,H-.8,H-.16);for(let p=a0+1;p<a1-1;p+=1.5)c([M.oscuro,M.aluminio][Math.abs(Math.round(p))&1],p,p+.6,.92,1.35,H-.7,H-.3,1)}
      else{c(std2(C),a0+.3,a1-.3,.9,2.3,H-.2,H-.16,1);for(let p=a0+1.4;p<a1-2;p+=2)c(M.oscuro,p,p+.4,1.12,1.45,d+.3,d+.34,1)}
      const [pu,pv]=at(cen-.3,d+1.15);perZ(z,pu,pv,g,Math.round(cen)&1?'f1':'m1',C==='#fff'||C==='#f4f2ee'?CL:C);const e=at(cen-.3,d-1);punto(z,{t:'tienda',u:e[0],v:e[1],r:1.5,n,tipo,cl})}
    else{c(M.veta,a0+.3,a1-.3,.05,2.35,H-.5,H-.16,1);est(a0+.34,a1-.34,.1,2.3,H-.515);c(M.muro,a0+.2,a1-.2,0,2.2,H-.2,H-.15);
      /* vitrina de vidrio en el lado contrario a la caja; el resto del frente queda abierto */
      if(w>6){const b=a0+Math.min(w*.36,4);c(M.vsala,a0+.22,b,.12,2.42,.05,.11);c(M.oscuro,a0+.22,b,0,.12,.02,.14,1);c(std2(C),b-.05,b+.05,0,2.45,.02,.14,1);c(N.blanco,a0+.4,b-.3,.12,.5,.35,.95);est(a0+.42,b-.32,.52,1.5,.9,0)}
      for(let p=a0+1.6;p<a1-3;p+=3.2){const d=H*.42;c(M.veta,p,p+1.9,.1,1.15,d,d+.7);est(p+.04,p+1.86,.14,1.12,d-.012);est(p+.04,p+1.86,.14,1.12,d+.712,1)}
      c(N.gris,a1-2,a1-.9,0,1.05,H*.55,H*.55+.5);const [pu,pv]=at(a1-1.4,H*.55+1);perZ(z,pu,pv,g,Math.round(cen)&1?'m1':'f1',CL==='#fff'?C:'#2c3a4d');const e=at(a1-1.5,H*.55-1);punto(z,{t:'tienda',u:e[0],v:e[1],r:1.5,n,tipo,cl})}
    lugarZ(z,u0,u1,v0,v1,n)}
  const cst={};function std2(c){return cst[c]=cst[c]||std(c)}
  const banos=[];
  function bano(z,u0,u1,v0,v1,dir,n){const o=dir[0]==='v',s=dir[1]==='+'?1:-1,a0=o?u0:v0,a1=o?u1:v1,f=o?(s>0?v1:v0):(s>0?u1:u0),b=o?(s>0?v0:v1):(s>0?u0:u1),H=Math.abs(f-b),cen=(a0+a1)/2,
      c=(m,p,q,y0,y1,d0,d1,solo)=>{const A=f-s*d0,B=f-s*d1,x=Math.min(A,B),y=Math.max(A,B);o?z[solo?'s':'c'](m,p,q,y0,y1,x,y):z[solo?'s':'c'](m,x,y,y0,y1,p,q)},at=(p,d)=>o?[p,f-s*d]:[f-s*d,p];
    alto4(z,u0,u1,v0,v1,3.3);z.p(M.pisob,u0,u1,v0,v1,.016,1.2);c(M.muro,a0,a1,0,3.2,H-.15,H);for(const p of [a0,cen-.07,a1-.15])c(M.muro,p,p+.15,0,3.2,0,H);c(M.muro,a0,a1,3.2,3.3,0,H,1);
    for(const [q,ti] of [[0,'Hombres'],[1,'Mujeres']]){const p0=q?cen:a0,p1=q?a1:cen,e=q?p1-1.3:p0+1.3;c(M.muro,p0,Math.max(p0,e-.75),0,3.2,0,.15);c(M.muro,Math.min(p1,e+.75),p1,0,3.2,0,.15);c(M.muro,e-.75,e+.75,2.3,3.2,0,.15,1);nom(z,ti,...at(q?p1-3.4:p0+3.4,-.05),2.1,dir,1.5,'#1457b8');
      /* lavamanos al frente y cubículos al fondo */
      const l0=q?p0+.5:p0+2.6,l1=q?p1-2.6:p1-.5;if(l1-l0>.8){c(N.blanco,l0,l1,.75,.88,.2,.75);c(M.espejo,l0,l1,1.1,2,.16,.19,1)}
      if(H>4.5)for(let x=p0+.25;x+1.05<=p1-.1;x+=1.1){c(N.grisc,x,x+.05,.15,2.05,H-1.7,H-.15);c(N.grisc,x+.05,x+1.05,.15,2.05,H-1.75,H-1.7);c(N.blanco,x+.35,x+.75,0,.42,H-.8,H-.25,1)}}
    banos.push([...at(a0+1.3,1.3),z.y,n]);banos.push([...at(a1-1.3,1.3),z.y,n]);lugar(z.y,u0,u1,v0,v1,n)}
  /* banda de equipaje: óvalo de acero con la cinta alrededor */
  const cintas=[];
  function banda(z,cu,cv,l,eje,num,t2){D.cintaBanda(z,cu,cv,l,eje);
    z.c(M.aluminio,cu-.12,cu+.12,1.02,2.9,cv-.12,cv+.12);const k={n:num,t2,cu,cv,l:l/2-.6,r:1.3,eje,y:z.y};cintas.push(k);for(const d of eje==='u'?['v+','v-']:['u+','u-']){const s=d[1]==='+'?.14:-.14;const c=document.createElement('canvas');c.width=512;c.height=160;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=k.m=k.m||Object.assign(new T.MeshBasicMaterial({map:t,toneMapped:false}),{c});plano(z,k.m,eje==='u'?cu:cu+s,eje==='u'?cv+s:cv,2.75,d,2.9,.9)}z.s(M.oscuro,eje==='u'?cu-1.5:cu-.12,eje==='u'?cu+1.5:cu+.12,2.28,3.22,eje==='u'?cv-.12:cv-1.5,eje==='u'?cv+.12:cv+1.5);
    /* tablero azul con el número grande, en las dos puntas */
    for(const s of [-1,1]){const u=eje==='u'?cu+s*(l/2+.9):cu,v=eje==='u'?cv:cv+s*(l/2+.9);eje==='u'?z.c(N.azul,u-.09,u+.09,0,2.7,v-.5,v+.5):z.c(N.azul,u-.5,u+.5,0,2.7,v-.09,v+.09);for(const q of [-1,1])D.pega(z,D.numero(num),eje==='u'?u+q*.1:u,eje==='u'?v:v+q*.1,1.38,eje==='u'?q*Math.PI/2:q>0?0:Math.PI,.98,2.6)}
    for(const s of [-1,1])puntos.push({t:'maleta',k,ax:eje==='u'?[1,0]:[0,1],u:eje==='u'?cu:cu+s*3,v:eje==='u'?cv+s*3:cv,y:z.y,r:1.8,larga:eje,l:l/2})}
  const columna=(z,u,v,h,r=.5)=>{z.cil(M.col,u,v,r,1.1,h,18);z.cil(M.base,u,v,r+.04,0,1.1,18)};
  /* losa de un contorno, con huecos: piso o cielo raso */
  function placa(z,P,m,y,H=[],esc=3.6,abajo){const sh=new T.Shape(P.map(p=>new T.Vector2(X(p[0]),-Z(p[1]))));for(const h of H){const q=(Array.isArray(h[0])?h:[[h[0],h[2]],[h[1],h[2]],[h[1],h[3]],[h[0],h[3]]]).map(p=>new T.Vector2(X(p[0]),-Z(p[1])));sh.holes.push(new T.Path(q))}
    const g=new T.ShapeGeometry(sh);g.rotateX(-Math.PI/2);g.translate(0,y,0);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/esc,p.getZ(i)/esc);if(abajo){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+2];ix[i+2]=t}const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setY(i,-1)}z.L.pon(m,g)}
  /* cielo colgado: bandejas grises con borde blanco, como en el reclamo de equipaje y los corredores. vi = franjas de madera con luz */
  function colgado(z,u0,u1,v0,v1,h,vi=[],b=1.6,canto=.5){z.p(M.cielo,u0+b,u1-b,v0+b,v1-b,h,4.8,true);for(const r of [[u0,u1,v0,v0+b],[u0,u1,v1-b,v1],[u0,u0+b,v0+b,v1-b],[u1-b,u1,v0+b,v1-b]])z.s(N.techo,r[0],r[1],h-.1,h-.02,r[2],r[3]);
    if(canto)for(const r of [[u0,u1,v0,v0+.08],[u0,u1,v1-.08,v1],[u0,u0+.08,v0,v1],[u1-.08,u1,v0,v1]])z.s(N.techo,r[0],r[1],h-.1,h+canto,r[2],r[3]);
    for(const [e,q] of vi){const enU=e==='u',a=(enU?u0:v0)+b,c=(enU?u1:v1)-b;enU?z.s(M.veta,a,c,h-.08,h-.02,q-.55,q+.55):z.s(M.veta,q-.55,q+.55,h-.08,h-.02,a,c);for(let p=a+1;p<c-1.4;p+=3.6)enU?z.p(M.lampara,p,p+1.5,q-.2,q+.2,h-.1,1,true):z.p(M.lampara,q-.2,q+.2,p,p+1.5,h-.1,1,true)}}
  /* fachada de vidrio que sigue el contorno. alto(p) = hasta dónde sube; huecos = puertas [u, v, ancho] */
  function fachada(z,P,alto,hu,salta=()=>false){for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05||salta(a,b))continue;const du=(b[0]-a[0])/l,dv=(b[1]-a[1])/l,h=alto(a,b),Q=[[0,l]];
      for(const [hu0,hv0,w,,alto2] of hu){if(alto2)continue;const s=(hu0-a[0])*du+(hv0-a[1])*dv,d=Math.abs((hu0-a[0])*dv-(hv0-a[1])*du);if(d>1.2||s<-w||s>l+w)continue;for(let k=Q.length-1;k>=0;k--){const [p,q]=Q[k];if(s-w/2<q&&s+w/2>p){Q.splice(k,1);if(s-w/2>p)Q.push([p,s-w/2]);if(s+w/2<q)Q.push([s+w/2,q])}}}
      const recta=Math.abs(du)<.02||Math.abs(dv)<.02;
      const pan=(m,s0,s1,y0,y1,g=.06)=>{const L=(s1-s0)*K,B=new T.BoxGeometry(L,y1-y0,g);B.rotateY(Math.atan2(-dv,du));const s=(s0+s1)/2;B.translate(X(a[0]+du*s),(y0+y1)/2,Z(a[1]+dv*s));z.L.pon(m,B)};
      pan(N.fach,0,l,h,h+(P===T1B?.79:.7),.5);const QA=[[0,l]];for(const [hu0,hv0,w,top] of hu)if(top){const s=(hu0-a[0])*du+(hv0-a[1])*dv,d=Math.abs((hu0-a[0])*dv-(hv0-a[1])*du);if(d>1.2||s<0||s>l)continue;const q=QA.pop();QA.push([q[0],s-w/2],[s+w/2,q[1]]);if(top<h)pan(M.vidrio,s-w/2,s+w/2,top,h)}for(const [p,q] of QA)pan(M.vidrio,p,q,2.9,h);
      for(const [p,q] of Q){if(q-p<.05)continue;pan(M.vidrio,p,q,.12,2.9);pan(M.aluminio,p,q,0,.14,.14);
        if(recta){const u0=a[0]+du*p,u1=a[0]+du*q,v0=a[1]+dv*p,v1=a[1]+dv*q;muros.push([X(Math.min(u0,u1))-.08,X(Math.max(u0,u1))+.08,Z(Math.min(v0,v1))-.08,Z(Math.max(v0,v1))+.08,z.y,z.y+3])}
        else for(let s=p;s<q;s+=.45){const u=a[0]+du*s,v=a[1]+dv*s;muros.push([X(u)-.22,X(u)+.22,Z(v)-.22,Z(v)+.22,z.y,z.y+3])}}
      for(const y of [2.9,h-.05])pan(M.aluminio,0,l,y-.05,y+.05,.14);for(let s=0;s<=l;s+=3.2)if(Q.some(([p,q])=>s>=p-.1&&s<=q+.1))pan(M.aluminio,Math.max(0,s-.05),Math.min(l,s+.05),0,h,.16);else pan(M.aluminio,Math.max(0,s-.05),Math.min(l,s+.05),2.9,h,.16)}}
  /* puerta automática de la calle, con su número */
  function puertaCalle(z,d,P,t2,p1){let g=0,m=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),s=((d.u-a[0])*(b[0]-a[0])+(d.v-a[1])*(b[1]-a[1]))/(l*l),q=s<-.02||s>1.02?1e9:Math.abs((d.u-a[0])*(b[1]-a[1])-(d.v-a[1])*(b[0]-a[0]))/l;if(q<m-.01){m=q;const du=(b[0]-a[0])/l,dv=(b[1]-a[1])/l;let nu=-dv,nv=du;if(enPoli(P,d.u+nu*2,d.v+nv*2)){nu=-nu;nv=-nv}g=Math.atan2(nu,nv);d.nu=nu;d.nv=nv}}
    const G=new T.Group();G.position.set(X(d.u),0,Z(d.v));G.rotation.y=g;z.G.add(G);const L=new Lote();for(const s of [-1,1])L.caja(M.aluminio,s*2-.08,s*2+.08,0,2.9,-.12,.12);L.caja(N.azul,-2.1,2.1,2.5,2.95,-.16,.16);L.a(G);
    const hojas=[-1,1].map(s=>{const h=new T.Mesh(new T.BoxGeometry(1.95,2.42,.05),M.vsala);h.position.set(s*.98,1.25,0);h.renderOrder=2;G.add(h);return {h,s}});
    const tx=mat('p'+d.n+(t2||''),()=>letrero(String(d.n),'#f2b705','#111827',128,128));for(const [zz,r] of [[.2,0],[-.2,Math.PI]]){const q=new T.Mesh(new T.PlaneGeometry(1.15,1.15),tx);q.position.set(0,3.55,zz);q.rotation.y=r;G.add(q)}
    puertas.push({d,p1,y:z.y,hojas,x:X(d.u),z:Z(d.v),ab:0,quiere:0,t2:!!t2,g})}

  /* =====================  PISO 2, SALIDAS  ===================== */
  const MU=4.4;/* alto libre de los muelles; el del salón, ALTO, está en luz.js con la forma del techo */
  const HUEM=huecosEsc(...EMES.map(q=>'E'+q.k)),HUP=[...HUECOS2,...HUECOS_P2,VACIO,...huecosEsc('A','B','N'),...HUEM]; /* el patio no tiene piso a esta altura */
  poli('t2p',P2,T1,HUP);
  const zI=zona(P2),zI2=zona(P2),zN=zona(P2),zN2=zona(P2),zS=zona(P2),zS2=zona(P2),zA1=zona(P2),zA2=zona(P2),zB=zona(P2),zD1=zona(P2),zD2=zona(P2),zF=zona(P2),zM=zona(P2,MAB),zK=zona(P2,MC);
  placa(zF,T1,M.piso,0,HUP);placa(zF,T1,M.losa,-.5,HUP,3.6,true);
  const enProc=(a,b)=>{const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;return u>-150&&u<196&&v<71.5&&v>-147.5&&!(u<-113&&v<-140)};
  fachada(zF,T1,(a,b)=>enProc(a,b)?ALTO:MU,[...PUERTAS.map(d=>[d.u,d.v,4]),...NODOS.filter(n=>n.s).map(n=>[n.u,n.b,2.8])],(a,b)=>a[0]===-231.8&&b[0]===-231.8);
  for(const d of PUERTAS)puertaCalle(zF,d,T1);
  /* patio entre el hall nacional y el muelle D, con la pasarela de vidrio que se ve en la foto aérea */
  {const [a,b,c,d]=VACIO,g=(u0,u1,v0,v1)=>{zD1.c(M.vidrio,u0,u1,.12,MU,v0,v1);zD1.s(M.aluminio,u0,u1,0,.14,v0,v1)};g(a-.06,a+.06,c,d);g(b-.06,b+.06,c,d);g(-38.5,-38.4,71,d);g(a,-69,d-.06,d+.06);g(-63,b,d-.06,d+.06);zN.c(M.vidrio,a,b,.12,ALTO,c-.06,c+.06);for(let v=76;v<d;v+=5)for(const u of [b,-38.45])zD1.s(M.aluminio,u-.1,u+.1,0,MU,v-.1,v+.1);for(let u=a+4;u<b;u+=5)zN.s(M.aluminio,u-.1,u+.1,0,ALTO,c-.1,c+.1)}
  /* cielo: salón alto, muelles bajos, claraboya que sigue la curva del techo y luces en puntos */
  const LAMI=(z,u0,u1,v0,v1,h)=>{z.p(M.cielo,u0,u1,v0,v1,h,4.8,true)};
  placa(zI,TECHO,N.techoh,ALTO-.05,[],7.2,true);for(let i=1;i<TECHO.length;i++)if(TECHO[i][1]>-52&&TECHO[i][0]>-13)mo(zI,TECHO[i-1],TECHO[i],ALTO+.72,N.fach,.2,ALTO-.06);
  LAMI(zA1,195,518.4,-150,-75.8,MU);LAMI(zB,-231.8,-113,-146.3,-122.7,MU-.02);LAMI(zB,-231.8,-126.4,-122.7,-118.5,MU-.02);LAMI(zB,-231.8,-113,-118.5,-92,MU-.02);LAMI(zD1,-147.6,-79.5,120.5,214.8,MU);LAMI(zD1,-79.5,-34,124.4,214.8,MU);LAMI(zD1,-79.5,-39.9,113.5,124.4,MU);LAMI(zD1,-35.3,-34,113.5,124.4,MU);LAMI(zD1,-107,-79.5,71.6,121,MU);LAMI(zD1,-45.2,-38.4,71.6,113.6,MU-.01);LAMI(zD2,-402,-147.6,173.4,214.8,MU);
  for(const [z,u0,u1,v0,v1] of [[zA1,195,350,-148,-126],[zA2,350,518,-148,-108],[zB,-231,-116,-145,-120]])for(let u=u0+8;u<u1;u+=10){z.p(M.veta,u-.6,u+.6,v0,v1,MU-.04,1.2,true);for(let v=v0+2;v<v1-2;v+=3.4)z.p(M.lampara,u+.16,u+.42,v,v+1.5,MU-.06,1,true)}
  for(let u=-392;u<-150;u+=10){zD2.p(M.veta,u-.6,u+.6,175,214,MU-.04,1.2,true);for(let v=178;v<212;v+=3.4)zD2.p(M.lampara,u+.16,u+.42,v,v+1.5,MU-.06,1,true)}
  for(let u=-142;u<-38;u+=8)for(let v=(u<-80?126:118);v<213;v+=8)zD1.p(M.lampara,u-.5,u+.5,v-.5,v+.5,MU-.03,1,true);for(let v=76;v<120;v+=6)zD1.p(M.lampara,-93.6,-92.8,v-.5,v+.5,MU-.03,1,true);
  {const cl=(m,A,B,w)=>{const l=Math.hypot(B[0]-A[0],B[1]-A[1])*K,g=new T.BoxGeometry(l,.05,w*K);g.rotateY(Math.atan2(-(B[1]-A[1]),B[0]-A[0]));g.translate(X((A[0]+B[0])/2),ALTO-.1,Z((A[1]+B[1])/2));zI.L.pon(m,g)},P=[[195,-88],[13,-88]];for(let i=1;i<=9;i++){const a=i/9*Math.PI/2;P.push([13-61*Math.sin(a),-27-61*Math.cos(a)])}P.push([-48,72]);for(let i=1;i<P.length;i++)cl(N.clara,P[i-1],P[i],2.6);
    /* franjas de madera con lámparas que unen las columnas, a lo ancho de cada ala */
    const viga=(z,u0,u1,v0,v1)=>{const enU=u1-u0>v1-v0;z.s(M.veta,u0,u1,ALTO-.12,ALTO-.05,v0,v1);const a=enU?u0:v0,b=enU?u1:v1,c=enU?(v0+v1)/2:(u0+u1)/2;for(let q=a+1.6;q<b-1.4;q+=3.6)enU?z.p(M.lampara,q,q+1.5,c-.2,c+.2,ALTO-.14,1,true):z.p(M.lampara,c-.2,c+.2,q,q+1.5,ALTO-.14,1,true)};
    for(let u=16;u<195;u+=18)viga(zI,u-.55,u+.55,-110.9,-51.4);for(let v=-30;v<70;v+=16)viga(zN,-106.6,-12.4,v-.55,v+.55);viga(zN2,-74.6,-73.4,-122,-34)}
  for(let u=16;u<195;u+=18){if(![70,88,142].includes(u))columna(zI,u,-70.6,ALTO,.6);columna(zI,u,-90.4,ALTO,.6)}
  for(let v=-30;v<70;v+=16)if(v!==34)columna(zN,-34,v===-30?-34:v,ALTO,.6);for(const [u,v] of [[-50,-46],[-34,-54]])columna(zN,u,v,ALTO,.6);
  /* ---- hall internacional: un mostrador largo contra un muro de madera ---- */
  const MD=N.panel;
  zI.mv(27.1,196.4,-111.4,[[190.5,3.8]],4.2,MD);zI.s(MD,23.4,27.1,3.6,4.2,-111.52,-111.28);zI.s(MD,24,35,4.2,ALTO,-111.6,-111.2);zI.s(MD,184,196.4,4.2,ALTO,-111.6,-111.2);zI.s(MD,34.9,184.1,4.2,4.6,-111.6,-111.2);zI.mv(23.4,27.3,-122.4,[[25.3,3.4]],4.2);zI.mu(27.2,-121.6,-111.4,[],4.2);zI.mv(3.8,12,-122.4,[],4.2);zI.mu(3.8,-122.4,-107,[],4.2);zI.mv(-10,3.8,-106.9,[],4.2);zI.mu(27.3,-111.5,-107.6,[],1.1,N.gris);zI.s(M.muro,-10,24,4.2,ALTO,-107.1,-106.8);
  lugar(P2,-10,195,-111,-67,'Hall de salidas internacionales');lugar(P2,-46,-10,-84,-40,'Hall central de salidas');lugar(P2,-75,-21,-44,71,'Hall de salidas nacionales');lugar(P2,-98,-74,-60,71,'Hall de salidas nacionales');lugar(P2,195,207,-107,-85,'Oratorio y servicios');
  for(const l of L_INT)local(l[0]>90?zI2:zI,l);
  for(const i of ISLAS)isla(i.s1?i.a>90?zI2:zI:zN,i);
  for(const [u,n,k] of [[72.7,'Check-in, autoservicio','I4'],[109.9,'Check-in, autoservicio','P5'],[143.9,'Check-in, autoservicio','I2']])quiosco(zI,u,-86,n,k,'#1f3a63');
  /* sala multiconfesional, oratorio y sillas de ruedas */
  zI2.mv(191,195.1,-79.5,[[193,1.6]],3.4);zI2.mu(190.9,-79.5,-67.6,[],3.4);nom(zI2,'Sala multiconfesional',193,-79.8,2.9,'v-',3.4,COL.gris);
  zI2.mu(199.6,-104,-94,[[-99,1.6]],3.4);zI2.mv(199.6,206.4,-94,[],3.4);zI2.mv(199.6,206.4,-104,[],3.4);nom(zI2,'Oratorio',199.3,-99,2.9,'u-',2.4,COL.gris);for(let u=201.4;u<205;u+=1.4)zI2.c(N.mader,u,u+.5,.35,.48,-102,-96.4);lugar(P2,199.6,206.5,-104,-94,'Oratorio');zI2.mv(196.4,206.5,-114.2,[],4.2);zI2.mu(196.4,-114.2,-107.4,[],4.2);
  nom(zI,'Sillas de ruedas',11.4,-70.3,2.4,'v-',3,'#1457b8');zI.c(N.azul,10,12.8,0,1,-70.4,-69.9);for(const u of [13.6,14.8]){zI.c(M.oscuro,u-.3,u+.3,.42,.5,-70.6,-70);zI.s(M.oscuro,u-.3,u+.3,.5,1,-70,-69.95);for(const d of [-.34,.34])zI.s(M.goma,u+d-.03,u+d+.03,0,.6,-70.7,-70.1)}
  const cajero=(z,u,v,dir,B=['Bancolombia','Banco de Bogotá','Servibanca'])=>{const C={Bancolombia:'#1d1d1b','Banco de Bogotá':'#0a2f7a',Servibanca:'#e2001a',Davivienda:'#d81e2c',BBVA:'#072146','Caja Social':'#0067b1',Scotiabank:'#c8102e'},o=dir[0]==='v',s=dir[1]==='+'?1:-1;B.forEach((n,i)=>{const p=(o?u:v)+(i-(B.length-1)/2)*1.35,m=std2(C[n]);o?z.c(m,p-.55,p+.55,0,2.3,v-.35,v+.35):z.c(m,u-.35,u+.35,0,2.3,p-.55,p+.55);o?z.s(M.oscuro,p-.3,p+.3,1.15,1.5,v+s*.36-.02,v+s*.36+.02):z.s(M.oscuro,u+s*.36-.02,u+s*.36+.02,1.15,1.5,p-.3,p+.3);nom(z,n,o?p:u+s*.38,o?v+s*.38:p,2.08,dir,1.05,C[n])})};
  cajero(zI,30,-79.4,'v-',['Bancolombia','Banco de Bogotá','Servibanca','Scotiabank']);cajero(zI2,184.4,-79.4,'v-',['Bancolombia','Servibanca','Davivienda']);cajero(zN,-82.4,57,'u+',['Caja Social','Bancolombia','Servibanca','BBVA']);cajero(zN,-89.2,79,'u-',['Davivienda']);
  /* cielo bajo sobre los mostradores internacionales y sobre el control del muelle C: ahí el techo no es el del salón */
  colgado(zI,24.2,90,-111.2,-104.6,3.9,[['u',-107]],.5,.6);colgado(zI2,90,196.2,-111.2,-104.6,3.9,[['u',-107]],.5,.6);colgado(zN2,-112.6,-91.2,-71,-46.6,4.5,[['v',-101.6]],1.2,1.2);
  /* ---- hall nacional ---- */
  for(const l of L_NAL)local(l[2]>66?zD1:l[0]<-82?zN2:zN,l);
  zN.mv(-73.6,-56,-13.6,[],3.4);zN.s(M.muro,-73.6,-46.6,3.2,3.4,-13.7,-8.6);
  for(const v of [-5,2])quiosco(zN,-60,v,v<0?'LATAM, autoservicio':'Avianca, autoservicio',v<0?'LA':'AV',v<0?'#2a0f87':'#c21f2c');
  zN2.mv(-79.9,-60.6,68,[],4.2);zN.mv(-49,-45.2,68,[],4.2);zN.mu(-60.4,65,68,[],4.2);zN.mu(-49,65,68,[],4.2);
  /* puntos de información, entre las puertas 5 y 6 */
  {const z=zN;for(const [u,v] of [[-22.5,-66]]){z.c(N.amar,u-2.8,u+2.8,0,1.05,v,v+.7);z.c(N.amar,u-2.8,u-2.1,0,1.05,v+.7,v+2.6);z.c(N.amar,u+2.1,u+2.8,0,1.05,v+.7,v+2.6);z.s(N.blanco,u-2.9,u+2.9,1.05,1.1,v-.1,v+.8);for(const d of [-2.6,2.6])z.c(M.aluminio,u+d-.05,u+d+.05,1.05,2.6,v+.3,v+.4);nom(z,'ⓘ Información',u,v+.2,2.75,'v-',5,'#f2b705');nom(z,'ⓘ Información',u,v+.5,2.75,'v+',5,'#f2b705');persona(P2,u-1,v+1.6,Math.PI,'f1','#f2b705');persona(P2,u+1,v+1.6,Math.PI,'m1','#f2b705');nom(z,'🌻 Cinta Sunflower',u,v-.12,.6,'v-',2.4,'#1b6b43')}
    puntos.push({t:'info',u:-22.5,v:-67.8,y:P2,r:2.6});puntos.push({t:'info',u:-22.5,v:-62,y:P2,r:2.4})}
  pant(zN,0,14.6,-76.2,5.6,'u-',4.2,4.2);zN.s(M.oscuro,14.9,15.2,3.2,3.7,-77.6,-74.8);pant(zI,0,85,-82.6,3.4,'v-',3.4,3.4);zI.c(M.oscuro,83.4,86.6,0,1.6,-82.5,-82.3);pant(zN,0,-36.8,-20,3.3,'u+',3,3);zN.c(M.oscuro,-37.1,-36.9,0,1.9,-21.4,-18.6);pant(zI2,0,133.6,-82.6,3.4,'v-',3.2,3.2);zI2.c(M.oscuro,132.1,135.1,0,1.7,-82.5,-82.3);
  /* escaleras y ascensores */
  electrica(zN,[-27,40,P1],[-27,25,P2],'Escalera eléctrica');baranda(zN,HUECOS2[0],'v-');electrica(zI2,[137.4,-70.6,P1],[152.2,-70.6,P2],'Escalera eléctrica');baranda(zI2,HUECOS2[1],'u+');
  electrica(zN,[-79.8,11,P2],[-79.8,19.6,P3],'Escalera eléctrica a la plazoleta');
  ascensor(zN,-25.6,51.6,'u-','N',[P1,P2,P3]);ascensor(zN,-5,-76,'v-','I',[P1,P2]);ascensor(zN,-26,-50,'u-','H',[P1,P2]);ascensor(zN,-80.9,30,'u+','P',[P2,P3]);ascensor(zN,-82,-49.6,'u+','W',[P2,P3]);
  /* ---- entrada a las salas A y B: lectores, migración y filtro, en diagonal en el rincón de las dos alas ---- */
  const AZL=COL.AB;{const z=zS,P='bbbpccccceeeeee',a=-104.4,l=20.4/P.length;z.s(AZN,-8.7,-8.3,2.55,4.05,-104.9,-83.5);for(const v of [-104.7,-83.7])z.c(AZN,-8.8,-8.2,0,2.55,v-.25,v+.25);D.pega(z,D.titulo('Puertas de embarque','Boarding gates'),-8.28,-94.2,3.72,Math.PI/2,14,.6*1.2);P.split('').forEach((k,i)=>D.pega(z,D.recuadro(k),-8.28,a+20.4-(i+.5)*l,2.98,Math.PI/2,l-.06,.7));senal(zI,2.4,-94,'u+',[{c:[['A',AZL],['B',AZL]],t:'Salidas internacionales'}],4.6,6);
    for(const v of [-104.2,-84.2]){z.c(N.rojo,-7.6,-3.2,.86,.95,v-.02,v+.02);z.L.muros=null;for(const u of [-7.4,-5.4,-3.3]){z.cil(M.aluminio,u,v,.035,0,1,8);z.cil(M.aluminio,u,v,.16,0,.03,12)}z.L.muros=z.mm}}
  senal(zI,30,-86,'u+',[{c:[['A',AZL],['B',AZL]],t:'↑ Salidas internacionales'},{c:[['C',COL.C],['D',COL.D]],t:'↑ Salidas nacionales'}],3.6,7);
  senal(zN,-30,-41,'u+',[{c:[['A',AZL],['B',AZL]],t:'Salidas internacionales →'},{c:[['C',COL.C],['D',COL.D]],t:'← Salidas nacionales'}],3.6,6.4);
  fila(zS,{eje:'u',en:-10,q0:-104.4,q1:-84,s:-1,g:'AB',t:'lector',n:15});zS.mu(-10,-107,-104.4,[],2.4,M.vsala);zS.p(N.rayas,-7.6,-3.6,-103.6,-84.6,.014,2.6);
  /* baranda de vidrio que separa la fila del hall público */
  {const P=[[-10,-84],[-17,-80],[-25,-74.6],[-35,-65],[-45,-57.4],[-55,-57.6],[-62,-64.6]];for(let i=1;i<P.length;i++){mo(zS,P[i-1],P[i],2.2,M.vsala,.05);mo(zS,P[i-1],P[i],.12,M.aluminio,.09)}}
  mo(zS,enM(MAB,-26.6,0),[-14,-105.6],ALTO,N.pizarra,.2);mo(zS,[-14,-105.6],[-10,-107],ALTO,N.pizarra,.2);
  lugar(P2,-46,-10,-107,-66,'Fila de emigración');lugar(P2,-62,-40,-86,-58,'Fila de emigración');lugar(P2,-80,-28,-118,-76,'Emigración y control de seguridad, salas A y B');lugar(P2,-84,-60,-111,-88,'Después del control de seguridad, salas A y B');
  zS.p(N.azulp,-46,-12,-104,-84,.013,6);
  /* orden que dio el usuario y que muestran un video de mayo de 2026 y el mapa público: pasabordo, migración y después el control de seguridad,
     con 12 equipos de rayos X que salen al duty free */
  zigzag(zM,-24,22,-12.4,-4.6,'v');fila(zM,{eje:'v',en:0,q0:-26.6,q1:26.6,s:1,g:'EM',t:'mig',n:39,bio:19,mod:37});
  fila(zM,{eje:'v',en:18,q0:-25.4,q1:25.4,s:1,g:'AB',t:'filtro',n:12});for(const q of [-26,26])zM.c(M.muro,q-.62,q+.62,0,3.4,17.88,18.12);
  zM.s(M.muro,-26.8,26.8,3.4,4.6,-.2,.2);nom(zM,'Migración Colombia · Emigración',10,-.32,3.9,'v-',11,'#24344f',10);nom(zM,'Biomig',-16,-.32,3.9,'v-',4,AZL);
  zM.mu(26.6,.4,18,[],3.6);zM.mu(-26.6,.4,18,[],3.6);
  senal(zM,2,10.6,'v-',[{c:[['A',AZL],['B',AZL]],t:'Control de seguridad'}],3.4,7);
  /* muros de servicio alrededor: van en diagonal, como el edificio */
  for(const L of [[enM(MAB,26.6,18),[-81.4,-84],[-82.4,-100],[-93,-108.6],[-94.3,-109.31],4.6],[[-94.3,-109.31],[-104,-114.6],[-114,-123],[-124,-123],4.6],[[-124,-123],[-129,-123]],[enM(MAB,-26.6,18),[-52,-124],[-71,-124],4.6],[enM(MAB,26.6,0),[-66.6,-61.4],[-74,-61.4],[-82.8,-61.4],[-91,-61.4],[-91,-77]],[enM(MC,50,0),[-136,-112.6],[-146,-117.8]]]){const h=typeof L[L.length-1]==='number'?L.pop():10.3;/* más bajo donde encima hay piso 3 */for(let i=1;i<L.length;i++)mo(zS2,L[i-1],L[i],h,M.muro,.12)}
  /* rendijas sin uso entre paredes: quedan macizas (v184). piso, u0, u1, v0, v1 */
  {const zr={};for(const [y,...q] of [[P2,-90.95,-90,-54.2,-46.8],[P2,3.5,12,-123.2,-122.2],[P2,11.2,12,-122.3,-113.5],[P2,-109.2,-104.3,-140.9,-139.9],[P2,-33.1,-30.2,-120.2,-119.5],[P2,-33.1,-30.2,-117,-116.6],[P2,196.5,197,-114.1,-107.4],[P2,144,144.5,-131,-124.7],[P2,57,57.5,-131,-124.7],
      [P2,136.8,137.2,-116.3,-113.8],[P2,437.3,438.2,-133.1,-127.2],[P2,-34.7,-34.2,169,179],[P2,-105.4,-104.5,76,80],[P2,-127.1,-124.3,196.8,197.4],[P2,-180.3,-165,-144.7,-143.8],[P2,-165,-150,-145.2,-143.8],[P2,-150,-136.2,-145.8,-143.8],[P2,-140.6,-140,-143.5,-139],
      [P3,-79.1,-66.9,163.7,164.3],[P3,-31.9,-30.3,-116.9,-116.1],[P1,-40.9,-34.9,-60.3,-59.5],[P1,-40.9,-34.9,-2.3,-1.7]]){const z=zr[y]=zr[y]||zona(y);z.c(M.muro,q[0],q[1],0,3.42,q[2],q[3])}}
  mo(zS,[-62,-64.6],[-63.4,-66.4],2.2,M.vsala,.05);mo(zS,[-62,-64.6],[-63.4,-66.4],.12,M.aluminio,.09);
  /* cierres que faltaban: detrás de los locales del muelle C y junto a la escalera de las comidas */
  mo(zS2,[-91,-77],[-92.1,-78.1],10.3,M.muro,.12);mo(zS2,[-113.7,-122.9],[-113.7,-101.4],4.6,M.muro,.12);
  /* donde el techo alto del salón se encuentra con el cielo bajo de los muelles */
  for(const [a,b,y] of [[[-113,-146.2],[-133.4,-92.1],4.36],[[196.3,-147.2],[196.3,-67.3],4.36],[[-106,71.7],[-79.6,71.7],4.36],[[-45.2,71.7],[-38.4,71.7],4.36]])mo(zF,a,b,10.35,M.muro,.12,y);
  /* tienda libre de impuestos que se cruza para llegar a las salas */
  for(const l of L_DUTY)local(zS2,l);zS2.mu(-92.2,-126,-111,[],4.4);zS2.mu(-70.8,-126,-111,[],4.4);nom(zS2,L_DUTY[0][6].toUpperCase(),-81.5,-110.7,3.9,'v+',9,'#8e1526',10);
  senal(zS2,-70,-104.6,'u+',[{c:[['A',AZL],['B',AZL]],t:'Todas las salas ↑'}],3.4,5);senal(zS2,-81,-128.6,'v+',[{c:[['A',AZL]],t:'A1–A14 →'},{c:[['B',AZL]],t:'← B1–B8'}],3.2,5.4);
  {const c=-111.6,pz=(z,P,H)=>placa(z,P,M.cielo,6.4,H,4.8,true),q=[[-134,-146.8],[24,-146.8],[24,c],[-93.8,c],[-93.8,-123.4],[-124.4,-123.4],[-124.4,c],[-134,c]];pz(zS2,q,[[[-115.6,-145.5],[-58.2,-145.7],[-58.2,-134.7],[-64,-131.8],[-74,-131],[-82,-131.4],[-87.4,-132.4],[-87.4,-122],[-85.3,-111.8],[-93.6,-111.8],[-93.6,-123.6],[-99.6,-123.8],[-99.6,-132.2],[-107,-131.4],[-115.6,-133.4]],[[-54.4,-124.4],[-26.2,-124.4],[-26.2,-116.3],[-38.2,-114.6],[-40.8,-111.8],[-55.8,-111.8]]]);
    LAMI(zI2,24,35,-146.8,c,6.4);LAMI(zI2,184,196.4,-146.8,c,6.4);LAMI(zI2,35,184,-146.8,-131.2,6.4)}
  zS.mv(-71,-44.6,-124.4,[],4.6);zS.mv(-44.6,-26.4,-124.4,[[-40,3]],4.6);zS.mv(-26.4,35,-124.4,[],6.4);zS.mv(35,184,-124.4,[],4.6);zS.mv(184,204.6,-124.4,[],6.4);zS.mu(204.6,-124.4,-114.2,[],4.4);for(const l of L_AB)local(l[0]>90?zI2:zS2,l);
  pant(zS2,0,-66,-124.7,2.5,'v-',2.8,2.8);pant(zI2,0,116.6,-124.7,2.5,'v-',2.8,2.8);
  /* ---- entrada al muelle C: al fondo del hall nacional, por la fachada de la plataforma ---- */
  senal(zN2,-99.4,-42.6,'v+',[{c:[['C',COL.C]],t:'Salidas nacionales'}],3.4,7);senal(zN2,-74.4,-41.4,'u+',[{c:[['C',COL.C]],t:'← Salas C'},{c:[['D',COL.D]],t:'→ Salas D'}],3.4,4.6);
  fila(zN2,{eje:'v',en:-46,q0:-107.4,q1:-91,s:-1,g:'C',t:'lector',n:9});zN2.p(N.rayas,-107,-91.4,-43.6,-39.8,.014,2.6);zN2.mu(-91,-61.4,-46.6,[],3.6);zigzag(zN2,-106,-92,-53.4,-48.6,'v');
  fila(zN2,{eje:'v',en:-64,q0:-109.4,q1:-91.2,s:-1,g:'C',t:'filtro',n:6});lugar(P2,-114,-91,-72,-46,'Filtro de seguridad, muelle C');lugar(P2,-150,-91,-116,-72,'Muelle C, después del filtro');zN2.mv(-104.6,-97.5,-38.4,[],3.4);zN2.mu(-97.4,-38.4,-34,[],3.4);
  for(const l of L_CD)local(zK,l);
  zB.mu(-231.75,-142.9,-139.3,[],4.4);zB.mu(-231.75,-107.3,-105.6,[],4.4);zB.mv(-240.2,-153.6,-117.8,[],4.4);senal(zB,-120,-88,'u+',[{c:[['C',COL.C]],t:'C1–C9'}],3.1,3.4);senal(zB,-126,-133,'u+',[{c:[['B',COL.AB]],t:'B1–B8'}],3.1,3.4);senal(zS,186,-135,'u-',[{c:[['A',COL.AB]],t:'A6–A14'}],3.2,4.4);
  for(const l of [...L_B,...L_C])local(zB,l);zB.mv(-153.6,-134.4,-119.7,[],4.4);
  /* ---- entrada al muelle D: lectores, filtro y tienda que se cruza ---- */
  senal(zD1,-58,128.6,'v-',[{c:[['D',COL.D]],t:'Salidas nacionales'}],3.3,8);fila(zD1,{eje:'v',en:131,q0:-79.4,q1:-36.4,s:1,g:'D',t:'lector',n:16});zD1.p(N.rayas,-79,-37,125.4,128.6,.014,2.6);zigzag(zD1,-78,-38,134,140.6,'v');fila(zD1,{eje:'v',en:151,q0:-79.4,q1:-36.4,s:1,g:'D',t:'filtro',n:12});
  zD1.mu(-79.9,124,189.4,[],4.4);zD1.mv(-107,-103.6,124,[],4.4);zD1.mv(-88.6,-79.9,124,[],4.4);zD1.s(M.muro,-103.6,-88.6,3.4,4.4,123.9,124.4);zD1.mu(-99.6,170,189.4,[],4.4);zD1.mv(-99.6,-79.9,189.4,[],4.4);zD1.mv(-140,-139,172.4,[],4.4);zD1.mv(-132.4,-99.6,172.4,[],4.4);zD1.mv(-36.4,-34,131,[],4.4);zD1.mv(-36.4,-34,151,[],4.4);
  lugar(P2,-80,-34,131,163,'Filtro de seguridad, muelle D');lugar(P2,-107,-79.6,71,124,'Corredor al muelle D');lugar(P2,-80,-34,113,131,'Entrada al muelle D');lugar(P2,-45.2,-38.4,71,113,'Pasarela al muelle D');lugar(P2,-148,-34,163,215,'Comidas y tiendas del muelle D');
  for(const l of L_D1)local(zD1,l);nom(zD1,L_D1.find(l=>l[5]==='duty')[6].toUpperCase(),-60,165.7,3.9,'v-',9,'#8e1526',10);
  senal(zN2,-93.2,62,'v-',[{c:[['D',COL.D]],t:'↑ Salas D'}],3.2,3.6);senal(zN,-41.8,57,'v-',[{c:[['D',COL.D]],t:'↑ Salas D'}],3.4,4.4);senal(zD1,-92,121,'v-',[{c:[['D',COL.D]],t:'Salas D →'}],3.1,3.6);
  /* ---- salas de cada nodo ---- */
  const z15=zona(E1);const zonaDe=n=>n.y?z15:n.k[0]==='D'?zD2:n.k[0]==='A'?(n.u>350?zA2:n.u>195?zA1:n.u>90?zI2:zS2):zB;
  const ncol=k=>k[0]==='C'?COL.C:k[0]==='D'?COL.D:COL.AB;
  for(const n of NODOS){const z=zonaDe(n),s=n.s,u=n.u;n.z=z;bn=n.sil=[];
    if(s){const b=n.b,v=d=>b-s*d,Q=(a,c)=>[Math.min(v(a),v(c)),Math.max(v(a),v(c))],an=n.k==='B2'?7:n.k[0]==='C'?8.6:n.k==='A13'?8:n.k==='B1'?11.6:n.k==='A5'||n.k==='A11'?10:14,pr=n.k[0]==='C'?5.2:n.k[0]==='D'?7.6:7.2;
      const izq=n.k==='C3'?0:1;n.bl=[];for(const l of [-1,1]){if(l<0&&!izq||l>0&&n.k==='B1')continue;const u0=u+(l<0?-an-1:3.4),u1=u+(l<0?-3.4:an+1);if(n.k==='C3'&&l>0){bancas(z,u+3.4,u+11,...Q(1.4,pr));n.bl.push([u+3.4,u+11]);continue}bancas(z,u0+.6,u1-.6,...Q(1.4,pr));n.bl.push([u0,u1])}
      for(const l of [-1.5,1.5]){z.c(N.azul,u+l-.5,u+l+.5,0,1.05,...Q(2.2,2.8));z.s(M.oscuro,u+l-.2,u+l+.2,1.1,1.4,...Q(2.45,2.5))}z.s(ncol(n.k)===COL.C?std2(COL.C):std2(ncol(n.k)),u-1.4,u+1.4,2.5,2.62,...Q(.1,.4));
      const f=s>0?'v-':'v+';n.rot=[u,v(.5),f];pasos.push({id:'emb:'+n.k,g:n.k,t:'emb',u,v:b,x:X(u),z:Z(b),y:P2,e:'z',a:2.3,s,nx:0,nz:s});puntos.push({t:'emb',nodo:n.k,u,v:v(3.6),y:P2,r:3.4,s});n.pe=[u,v(4)];n.es=[u,v(n.k[0]==='C'?9:10.4)];persona(P2,u+1.5,v(1.7),s>0?Math.PI:0,'f1','#24344f')}
    else{const v=n.v;for(const l of n.k==='D15C'?[1]:[-1])bancas(z,-397,-391,...(n.k==='D15C'?l<0?[]:[v+2.6,v+6]:l>0?[]:[v-6,v-2.6]));n.rot=[-401.3,v,'u+'];n.bl=[[-397,-391]];pasos.push({id:'emb:'+n.k,g:n.k,t:'emb',u:-401.8,v,x:X(-401.8),z:Z(v),y:n.y,e:'x',a:2.3,s:-1,nx:-1,nz:0});puntos.push({t:'emb',nodo:n.k,u:-398.2,v,y:n.y,r:3,s});n.pe=[-398,v];n.es=[-389,v];z.c(N.azul,-400.6,-400,0,1.05,v+1.8,v+2.8);persona(n.y,-399.4,v+2.3,Math.PI/2,'f1','#24344f')}
    n.pl=[]; lugar(n.y||P2,...(s?[u-16,u+16,...(s>0?[n.b-10,n.b]:[n.b,n.b+10])]:[-402,-387,n.v-8,n.v+8]),'@'+n.k)}
  bn=null; /* lo que sigue ya no son sillas de esas salas */
  /* ---- muelle A y muelle D ---- */
  lugar(P2,204,519,-151,-106,'Muelle A');lugar(P2,-22,204,-147,-122,'Salas A1 a A5');lugar(P2,-232,-22,-147,-117.8,'Muelle B');lugar(P2,-232,-131,-118,-92,'Muelle C');lugar(P2,-402,-147,173,215,'Muelle D');lugar(P2,366,464,-121,-107,'Plazoleta de comidas del muelle A');
  for(const l of L_A1)local(zA1,l);for(const l of L_A2)local(zA2,l);for(const l of L_D2)local(zD2,l);
  zA1.mv(204.6,365.2,-126.2,[[251,6],[343,5.6]],4.4);zA2.mu(365.4,-126.2,-107,[],4.4);zA2.mv(417.6,445.8,-127,[],4.4);zA2.mv(465,518,-126.4,[],4.4);zA2.mu(465,-126.4,-119.6,[],4.4);zA2.mv(365.4,377,-126.4,[],4.4);
  for(const [z,u,v,k] of [[zA1,268.6,-126.4,1],[zA1,314,-126.4,2],[zA1,326,-126.4,3],[zA1,350,-126.4,4],[zB,-224,-118,5],[zB,-192,-118,1],[zB,-184,-118,2]])D.publi(z,u,v,'v-',k,6.4,2.8,2);
  const cinta=(z,u0,u1,v,n)=>{z.s(N.cinta,u0,u1,.01,.04,v-.6,v+.6);for(const d of [-.72,.72]){z.c(M.vsala,u0,u1,.05,.92,v+d-.04,v+d+.04);z.s(M.goma,u0-.3,u1+.3,.92,1,v+d-.06,v+d+.06)}cintasP.push([X(Math.min(u0,u1)),X(Math.max(u0,u1)),Z(v)-.6,Z(v)+.6,z.y,Math.sign(u1-u0)])};const cintasP=[];
  cinta(zS2,36,72,-133.8);cinta(zI2,114,154,-133.8);cinta(zA1,310,336,-134.2);cinta(zA2,444,476,-134.2);cinta(zB,-210,-156,-130.2);
  /* salas VIP: entrada con letrero y puerta */
  const vip=(z,u,v,dir,n,c='#6b4e16')=>{const o=dir[0]==='v',s=dir[1]==='+'?1:-1;o?z.c(N.mader,u-2.6,u+2.6,0,3.1,v-.2,v+.2):z.c(N.mader,u-.2,u+.2,0,3.1,v-2.6,v+2.6);o?z.s(M.oscuro,u-.9,u+.9,0,2.2,v+s*.21-.02,v+s*.21+.02):z.s(M.oscuro,u+s*.21-.02,u+s*.21+.02,0,2.2,v-.9,v+.9);nom(z,n,o?u:u+s*.26,o?v+s*.26:v,2.65,dir,4,c)};
  vip(zS2,-31.6,-141.4,'v+',nombreVip('American Express, sala A1','American Express'),'#1f5fa8');vip(zA1,240,-141.6,'v+',nombreVip('American Express, sala A6','American Express'),'#1f5fa8');nom(zS2,nombreVip('LATAM, piso 3','LATAM Salón VIP')+' · piso 3',-40.4,-130.9,3.4,'v-',5,'#2a0f87',7);vip(zS2,-107,-139.6,'v+',nombreVip('Avianca internacional, piso 3','Avianca VIP · piso 3'),'#b3202c');vip(zA1,291.2,-132.8,'v-',nombreVip('El Dorado Lounge'));D.pega(zA1,D.musgo,293.05,-133.03,1.5,Math.PI,1.5,.56*1.1);for(const [u,w] of [[289.45,1.5],[293.05,1.5]])D.pega(zA1,D.celosia,u,-133.02,u>291?.65:1.1,Math.PI,w,u>291?.9:2);vip(zD1,-102.6,179.4,'v+',nombreVip('The Lounge'));
  for(let u=214;u<515;u+=24)if(!NODOS.some(n=>n.k[0]==='A'&&Math.abs(n.u-u)<17))columna(u>350?zA2:zA1,u,-138.6,MU,.42);for(let u=-385;u<-150;u+=24)for(const v of [185.4,204.4])if(!NODOS.some(n=>n.k[0]==='D'&&n.s===(v<195?-1:1)&&Math.abs(n.u-u)<17))columna(zD2,u,v,MU,.42);for(const [u,v] of [[-50,194.4],[-104,195],[-79,161.4],[-37,161.4]])columna(zD1,u,v,MU,.45);
  for(const [u,v] of [[-128,208],[-120,208],[-112,208],[-104,208],[-56,200],[-48,200],[-40,200],[-56,208],[-48,208]])mesa(zD1,u,v);for(const u of [372,384,396,408,420,432,444,451])for(const v of [-117,-112])mesa(zA2,u,v);
  function mesa(z,u,v){z.cil(M.aluminio,u,v,.05,0,.72,8);z.c(N.mader,u-.5,u+.5,.72,.76,v-.5,v+.5);for(const [a,b] of [[-.95,0],[.95,0],[0,-.95],[0,.95]]){z.s(N.silla,u+a-.21,u+a+.21,.43,.47,v+b-.21,v+b+.21);z.s(N.silla,a?u+a+Math.sign(a)*.19-.02:u-.2,a?u+a+Math.sign(a)*.19+.02:u+.2,.47,.88,b?v+b+Math.sign(b)*.19-.02:v-.2,b?v+b+Math.sign(b)*.19+.02:v+.2);for(const p of [-.18,.18])for(const q of [-.18,.18])z.s(M.aluminio,u+a+p-.015,u+a+p+.015,0,.43,v+b+q-.015,v+b+q+.015)}}
  pant(zD1,0,-38,196,2.6,'u-',2.6,2.6);zD1.c(M.oscuro,-37.95,-37.8,0,3.95,194.6,197.4);pant(zA1,0,229,-126.4,2.5,'v-',2.4,2.4);
  /* tiempo a cada grupo de salas */ 
  senal(zD1,-142,193,'u+',[{c:[['D',COL.D]],t:'D1–D8 · 3 min'},{c:[['D',COL.D]],t:'D9–D15 · 6 min'}],3.1,4.2);
  /* escalera eléctrica y ascensor a cada sala de buses, a las salas D15 del entrepiso y a las comidas del piso 3 */
  const RA=(z,h,sin)=>baranda(z,h,sin),pozo=(z,[u0,u1,v0,v1],y0,y1)=>{for(const v of [v0,v1])z.s(M.muro,u0-.06,u1+.06,y0,y1,v-.06,v+.06);for(const u of [u0,u1])z.s(M.muro,u-.06,u+.06,y0,y1,v0,v1)};
  electrica(zD2,[-285.4,201.2,P1],[-269.4,201.2,P2],'Escalera a las salas de bus D6');RA(zD2,HUECOS_P2[0],'u+');ascensor(zD2,-298.8,193.4,'v-','D6',[P1,P2]);senal(zD2,-263,201.2,'u+',[{c:[['D',COL.D]],t:'D6-A a D6-F ↓ piso 1'}],3,4.4);
  electrica(zA1,[323,-122.9,P1],[339,-122.9,P2],'Escalera a las salas de bus A9');RA(zA1,HUECOS_P2[1],'u+');zA1.mu(331,-126.2,-119.4,[],4.4);zA1.mu(346.6,-126.2,-119.6,[],4.4);ascensor(zA1,345,-121.2,'v-','A9',[P1,P2]);nom(zA1,'A9-A · A9-B ↓ piso 1',343,-126.45,3.3,'v-',5,'#1457b8',7);lugar(P2,331,347,-126.2,-119.4,'Bajada a las salas A9');
  electrica(zA1,[262.8,-122.9,E1],[254.2,-122.9,P2],'Escalera a la sala A7 y a '+nombreVip('Copa Club, entrepiso','Copa Club'));RA(zA1,HUECOS_P2[2],'u-');zA1.mu(247.2,-126.2,-111,[],4.4);zA1.mu(263.6,-126.2,-111,[],4.4);zA1.mv(247.2,263.6,-111,[],4.4);ascensor(zA1,249.8,-114,'u+','A7',[P1,E1,P2]);nom(zA1,'A7 · '+nombreVip('Copa Club, entrepiso','Copa Club')+' ↓',251,-126.45,3.3,'v-',5,'#1457b8',7);lugar(P2,247,264,-126.2,-111,'Bajada a la sala A7');
  electrica(zD2,[-368.8,195.5,E1],[-377.8,195.5,P2],'Escalera a las salas D15');RA(zD2,HUECOS_P2[3],'u-');senal(zD2,-380,190.6,'u+',[{c:[['D',COL.D]],t:'D15 ↓ entrepiso'}],3,4);
  electrica(zB,[-127.4,-120.6,P2],[-116.8,-120.6,P3],'Escalera a las comidas del piso 3');nom(zB,'Comidas, piso 3 ↑',-131.8,-123.35,3.3,'v-',4.6,'#b45309',7);lugar(P2,-136,-117,-123,-112,'Subida a las comidas del piso 3');ascensor(zS2,-107,-119.6,'v-','BC',[P2,P3]);
  electrica(zI,[-14,-71.5,P1],[1.6,-71.5,P2],'Escalera eléctrica');RA(zI,HUECOS_P2[4],'u+');
  /* baños del piso 2 */
  for(const b of BANOS_T)if(b[0]===2)bano(b[1]<-147?zD2:b[1]<-100&&b[3]<0?zB:b[1]>350?zA2:b[3]>100?zD1:b[1]>90?zI2:b[3]<-107?zI:zN2,...b.slice(1));

  /* =====================  PISO 3, COMIDAS  ===================== */
  const zP=zona(P3),bd=(z,a,c,d,e)=>{z.c(M.vsala,a,c,.05,1.1,d,e);z.s(M.aluminio,a,c,1.08,1.15,d,e);z.s(N.fach,a,c,-.45,.05,d-.03,e+.03)},losa3=(z,n,R,H=[],te)=>{poli(n,P3,R,H);placa(z,R,M.piso,0,H);placa(z,R,N.techo,-.35,H,6,true)};
  /* sobre los mostradores de Avianca */
  losa3(zP,'Plazoleta de comidas',[[-82,20],[-43.3,20],[-43.3,48.4],[-24.4,48.4],[-24.4,54.6],[-43.3,54.6],[-43.3,56],[-82,56]]);lugar(P3,-83,-24,19,57,'Plazoleta de comidas');for(const l of LOCALES3)local(zP,l);
  bd(zP,-77.6,-43.3,20,20.1);bd(zP,-82,-81.9,20,33.6);bd(zP,-82,-43.3,55.9,56);bd(zP,-43.4,-43.3,20,48.4);bd(zP,-43.4,-43.3,54.6,56);bd(zP,-43.3,-29,48.4,48.5);bd(zP,-25,-24.4,48.4,48.5);bd(zP,-43.3,-24.4,54.5,54.6);bd(zP,-24.5,-24.4,48.4,54.6);ascensor(zP,-25.7,51.6,'u-','N',[P1,P2,P3]);
  for(let u=-71;u<-51;u+=4.4)for(let v=30;v<48;v+=4.2)mesa(zP,u,v);for(const u of [-40,-35])mesa(zP,u,51.4);ascensor(zP,-80.9,30,'u+','P',[P2,P3]);pant(zP,0,-43.6,28,2.6,'u-',2.2,2.2);
  /* Crepes & Waffles, sobre el hall central */
  zP.c(M.vsala,-81.75,-81.65,.05,1.05,52.6,55.5);zP.s(M.aluminio,-81.75,-81.65,1.03,1.1,52.6,55.5);
  losa3(zP,L3_C[0][6],[[-84,-61.6],[-57.4,-61.6],[-57.4,-47],[-84,-47]],huecosEsc('C'));lugar(P3,-84,-57,-62,-46,L3_C[0][6]);for(const l of L3_C)local(zP,l);bd(zP,-84,-57.4,-47.1,-47);bd(zP,-84,-83.9,-61.6,-47);bd(zP,-57.5,-57.4,-61.6,-47);bd(zP,-84,-57.4,-61.6,-61.5);for(const [u,v] of [[-76,-51.4],[-72,-51.4],[-69.6,-58.4],[-65.4,-58.4],[-61,-58.4]])mesa(zP,u,v);ascensor(zP,-82,-49.6,'u+','W',[P2,P3]);
  /* comidas de los muelles internacionales, sobre el rincón de los muelles B y C */
  {const z=zona(P3),zk=zona(P3,MC),A=enM(MC,46,0),B=enM(MC,22,0),R=[[-123.8,-123.2],[-94.4,-123.2],[-94.4,-92],B,A,[-123.8,-118.4]],h=[-127,-117,-122.6,-118.6];losa3(z,'Comidas de los muelles A y B, piso 3',R,[h]);placa(z,R,N.techos,3.5,[],2.8,true);lugar(P3,-124,-94,-124,-91,'Comidas de los muelles A y B, piso 3');for(const l of L3_BC)local(zk,l,3);
    for(let i=0;i<R.length;i++){mo(z,R[i],R[(i+1)%R.length],3.5,M.muro,.12);mo(z,R[i],R[(i+1)%R.length],.02,M.muro,.12,-.42)}bd(z,-123.7,-117,-118.6,-118.5);bd(z,-123.7,-117,-122.7,-122.6);for(const [u,v] of [[-110,-121],[-102,-120.6],[-97.6,-120.6],[-103,-115.4],[-98,-115.4],[-103,-110],[-98,-110],[-98,-104.4],[-98,-98.4]])mesa(z,u,v);ascensor(z,-107,-119.6,'v+','BC',[P2,P3]);
    for(const [u,v] of [[-112,-120],[-104,-118],[-98,-113],[-98,-102],[-103,-107]])z.p(M.lampara,u-1.4,u+1.4,v-.15,v+.15,3.47,1,true)}
  /* comidas sobre la entrada del muelle D */
  const zP2=zona(P3);losa3(zP2,'Comidas del muelle D, piso 3',[[-82,113.4],[-34.6,113.4],[-34.6,156],[-82,156]]);lugar(P3,-83,-34,113.5,157,'Comidas del muelle D, piso 3');placa(zP2,[[-83,112],[-34,112],[-34,157],[-83,157]],N.techo,4.4,[],6,true);for(const l of L3_D)local(zP2,l);
  for(const [a,b,c,d] of [[-53,-34.6,113.4,113.5],[-82,-79.2,113.4,113.5],[-82,-34.6,155.9,156],[-82,-81.9,113.4,156],[-34.7,-34.6,113.4,156]]){zP2.c(M.vidrio,a,b,.1,4.4,c,d);zP2.s(N.fach,a,b,4.4,5.1,c-.2,d+.2)}
  for(let u=-70;u<-46;u+=5)for(let v=128;v<147;v+=4.6)mesa(zP2,u,v);

  /* =====================  PISO 1, LLEGADAS  ===================== */
  const z1=zona(P1),z1i=zona(P1),z1j=zona(P1),z1n=zona(P1),z1f=zona(P1),H1=8;poli('t1p',P1,T1B);placa(z1f,T1B,M.piso,.02);placa(z1f,T1B,N.cielo1,P2-.55,[...HUECOS2,HUECOS_P2[4],...huecosEsc('A','B','N'),...HUEM],4.8,true);
  fachada(z1f,T1B,()=>P2-.8,[...PUERTAS1.map(d=>[d.u,d.v,4]),[-92.5,71.6,9,7.9,1]],(a,b)=>!aCalle(a,b));for(const d of PUERTAS1)puertaCalle(z1f,d,T1B,0,1);
  /* techos del piso 1: alto en el hall público (con bandejas grises entre bordes blancos) y bajo sobre las bandas de equipaje, como en las fotos */
  const alto1=(z,u0,u1,v0,v1,vi)=>{z.p(N.techoh,u0,u1,v0,v1,P2-.6,7.2,true);for(const [e,q] of vi){const enU=e==='u',a=enU?u0:v0,b=enU?u1:v1;enU?z.p(M.veta,a,b,q-.55,q+.55,P2-.63,1.2,true):z.p(M.veta,q-.55,q+.55,a,b,P2-.63,1.2,true);for(let p=a+1;p<b-1.4;p+=3.6)enU?z.p(M.lampara,p,p+1.5,q-.2,q+.2,P2-.65,1,true):z.p(M.lampara,q-.2,q+.2,p,p+1.5,P2-.65,1,true)}};
  alto1(z1,80,134,-78,-69.2,[['v',106],['v',124]]);alto1(z1,155,193,-78,-69.2,[['v',174]]);alto1(z1,23,59,-78,-69.2,[['v',34],['v',52]]);alto1(z1,-28,18,-95,-75,[['v',-14],['v',4]]);alto1(z1n,-39,-24,-56,22,[['u',-46],['u',-30],['u',-14],['u',2],['u',18]]);alto1(z1n,-39,-24,43,69,[['u',50],['u',66]]);
  colgado(z1i,21.4,139.8,-121.8,-80,5.2,[['u',-112],['u',-95.5]],2.2,0);colgado(z1n,-95.6,-41.2,-97.8,48.6,5.2,[['v',-78],['v',-52]],2.2,.6);colgado(z1n,-86.6,-41.2,48.6,70.8,5.2,[['v',-64]],1.6,.6);colgado(z1i,-29.8,21,-121.8,-98.2,4.4,[['u',-110]],1.8,0);
  z1i.mu(139.9,-122,-79.8,[],.01,M.muro);z1i.s(M.muro,139.8,140,5.1,H1,-122,-79.8);
  /* paredes: reclamo nacional al occidente, reclamo internacional al norte y el hall público entre los dos */
  z1n.mv(-113,-105,-98,[],H1);z1n.mv(-105,-98.6,-98,[],4.2);z1n.mv(-98.6,-30,-98,[],H1);z1n.mu(-41,-98,71,[[-18.4,9.4],[18.4,8]],H1);z1i.mu(-30,-122,-98,[],H1);z1i.mv(-30,21,-122,[],H1);z1i.mv(-30,5.6,-98,[],H1);z1i.mv(18.4,21.2,-98,[],H1);z1i.s(M.muro,5.6,18.4,3.2,H1,-98.12,-97.88);
  z1i.mu(21.2,-122,-79.8,[[-113,11]],H1);z1i.mv(21.2,140,-122,[],H1);z1j.mv(140,195,-122,[],4.2);z1i.mv(21.2,140,-79.8,[],H1);z1j.mv(140,195,-79.8,[],H1);z1n.mu(-32,-97.6,-85.2,[],H1);z1n.mv(-41,-32,-85.6,[],H1);
  lugar(P1,-41,21,-98,-57,'Hall de llegadas');lugar(P1,20,195,-80,-67,'Llegadas internacionales');lugar(P1,-41,-21,-60,71,'Llegadas nacionales');lugar(P1,21,195,-122,-80,'Reclamo de equipaje internacional');lugar(P1,-30,21,-122,-98,'Aduana');lugar(P1,-113,-41,-98,71,'Reclamo de equipaje nacional');
  for(let u=16;u<195;u+=18){if(![70,88,142].includes(u))columna(z1,u,-70.6,8,.55);if(u===70||u===124)columna(z1i,u-(u>90?8:0),-94.4,8,.55)}for(let v=-30;v<70;v+=16)if(v!==34)columna(z1n,-30.6,v,8,.55);for(let v=-88;v<66;v+=18)columna(z1n,-90,v,8,.55);
  for(const l of LOCALES_1)local(l[1]<-30?z1n:z1,l);for(const l of L1_I)local(z1i,l);
  /* salidas: por la aduana, los internacionales; por dos puertas, los nacionales */
  fila(z1i,{eje:'v',en:-98,q0:5.6,q1:18.4,s:1,g:'AD',t:'salida',n:3});fila(z1n,{eje:'u',en:-41,q0:-23.1,q1:-13.7,s:1,g:'SN',t:'salida',n:2});fila(z1n,{eje:'u',en:-41,q0:14.4,q1:22.4,s:1,g:'SN',t:'salida',n:2,b:2});
  senal(z1,12,-97.4,'v+',[{t:'Llegadas internacionales'}],3.7,7);for(const v of [-18.4,18.4])senal(z1n,-40.4,v,'u+',[{t:'Llegadas nacionales'}],3.7,6);
  const EQ=[['#1b8a4b','🟢 Nada que declarar','Canal verde'],['#c8202c','🔴 Bienes por declarar','Canal rojo']];EQ.forEach(([c,t,q],i)=>{const v=i?-117.4:-108.6,m=std2(c);nom(z1i,t,17.4,v,3.4,'u+',6.4,c,7);nom(z1i,q,17.36,v,4.5,'u+',3.4,c);for(const d of [-4,4])z1i.c(m,-3,17,0,1.02,v+d-.06,v+d+.06);z1i.s(m,-4,17,.012,.016,v-.6,v+.6)});
  for(const u of [-2,7]){z1i.c(N.blanco,u-1.4,u+1.4,0,1.6,-118.4,-116.8);z1i.c(N.cinta,u-3.4,u+3.4,.6,.72,-118.1,-117.1);persona(P1,u,-115.8,0,'m1','#1b6b43')}persona(P1,4,-105.4,Math.PI/2,'f1','#1b6b43');z1i.c(N.gris,-29.6,-14,0,1.1,-103.4,-102.7);nom(z1i,'DIAN',-21,-98.3,3.2,'v-',3.4,'#1b6b43');nom(z1i,'Policía Nacional',-10,-98.3,3.2,'v-',3.4,'#1b6b43');z1i.mu(-13.6,-103.4,-98,[],3.2);
  /* baranda de quienes esperan */
  for(const u of [4.6,19.4])z1.c(M.aluminio,u-.05,u+.05,.9,1,-98,-93.4);for(const v of [-23.4,-13.4,14,22.8])z1n.c(M.aluminio,-41,-35.4,.9,1,v-.05,v+.05);
  for(let i=0;i<7;i++)persona(P1,21+i*1.1-(i%2),-94+(i%3)*.5+1.4,-Math.PI/2-.3,['m1','f1','f4','m1','f1','m1','f4'][i],['#e4e1da','#2f4a6d','#7a2e34','#3f5f4a','#b98f57','#24282e','#6b5876'][i]);for(let i=0;i<5;i++)persona(P1,-33.4+(i%2)*.6,-10+i*1.05,-Math.PI/2,['f1','m1','f4','m1','f1'][i],['#cfd4d9','#a9503a','#2f4a6d','#e4e1da','#7a2e34'][i]);
  pant(z1,1,10,-84.8,5.4,'v+',3.6,3.6);z1.c(M.oscuro,8.2,11.8,0,7.2,-85.2,-84.9);pant(z1n,1,-40.8,-10,5.4,'u+',3,3);pant(z1,1,70,-79.6,5,'v+',3.2,3.2);
  cajero(z1,4,-79.6,'v+',['Servibanca','Bancolombia','Banco de Bogotá','BBVA']);cajero(z1i,72,-114,'v+',['Servibanca','Scotiabank']);cajero(z1i,89,-114,'v+',['Bancolombia','Banco de Bogotá']);cajero(z1n,-40.6,11.6,'u+',['Servibanca','Banco de Bogotá']);
  BANDAS_I.forEach(([u,v],i)=>banda(u>120?z1j:z1i,u,v,30,'u',i+1));BANDAS_N.forEach(([u,v],i)=>banda(z1n,u,v,26,'u',i+7));
  /* reclamo de equipaje: columnas forradas, materas, mesón de maleteros con sus carros dorados y avisos en las paredes, como en las fotos de 2026 */
  D.forro(z1i,70,-94.4,.6,2.5,5,0);D.forro(z1i,116,-94.4,.6,2.5,5,3);for(let v=-88,k=0;v<66;v+=18,k++)D.forro(z1n,-90,v,.6,2.5,5,k+1);
  D.matera(z1i,71.8,-94.4);D.matera(z1i,114.2,-94.4);for(const v of [-52,-16,20])D.matera(z1n,-90,v+1.7);
  for(const [z,u,v] of [[z1i,66.6,-94.4],[z1n,-90,-72.6]]){z.c(N.mader,u-.9,u+.9,0,1.05,v-.35,v+.35);z.s(N.blanco,u-1,u+1,1.05,1.1,v-.4,v+.4);nom(z,'Maleteros',u,v+.37,.62,'v+',1.5,'#1c2b45');nom(z,'Maleteros',u,v-.37,.62,'v-',1.5,'#1c2b45');persona(P1,u,v+(u>0?-.75:.75),u>0?Math.PI:0,'m1','#1c2b45');D.carroOro(z,u>0?u-2.2:u,u>0?v:v-1.4)}
  senal(z1i,108,-95.5,'u+',[{t:'Salida · Aduana ↑'},{t:'Baños →'},{t:'Duty Free ↑'}],3.5,3.4);senal(z1n,-78,-44.5,'v-',[{t:'Salida →'},{t:'Baños ↑'}],3.4,3);
  [39,62,84,106,128].forEach((u,i)=>D.publi(z1i,u,-79.92,'v-',i,6.4,2.8,2));[-88,-70,-54,-37,0,33,50,64].forEach((v,i)=>D.publi(z1n,-41.12,v,'u-',i+2,6.4,2.8,2));[58,135,150,166,182].forEach((u,i)=>D.publi(u>139?z1j:z1i,u,-79.68,'v+',i+1,6,2.7,2));
  /* carros de equipaje en fila */
  for(const [z,u,v] of [[z1i,36,-95.5],[z1i,72,-95.5],[z1i,118,-95.5],[z1n,-45,-62],[z1n,-45,-44]])for(let i=0;i<6;i++){z.c(M.aluminio,u+i*.42-.25,u+i*.42+.25,.12,.2,v-.35,v+.35);z.s(M.aluminio,u+i*.42-.27,u+i*.42-.22,.2,1.02,v-.32,v+.32)}
  /* puesto de taxis dentro del hall */
  for(const [u,v] of [[1,-76.4],[-25.4,-10]]){(u>0?z1:z1n).c(N.amar,u-1.3,u+1.3,0,1.1,v-.4,v+.4);nom(u>0?z1:z1n,'Taxi Imperial',u,v-.45,2.2,'v-',2.6,'#f2b705');persona(P1,u,v+1,Math.PI,'m1','#f2b705')}
  local(z1n,L1_N[0]);
  ascensor(z1n,-25.6,51.6,'u-','N',[P1,P2,P3]);ascensor(z1,-5,-76,'v-','I',[P1,P2]);ascensor(z1n,-26,-50,'u-','H',[P1,P2]);
  for(const b of BANOS_T)if(b[0]===1&&b[1]>-200&&b[1]<200)bano(b[1]<0?z1n:b[3]<-100?z1i:z1,...b.slice(1));

  /* ---- salas de bus, debajo de los muelles: de ahí salen los pasajeros de las posiciones remotas ---- */
  for(const S of SALAS_BUS){const z=zona(P1),{u0,u1,v0,v1}=S,nm='Sala de buses '+S.k,cd=S.k[0]==='D';piso(nm,P1,u0,u1,v0,v1);lugar(P1,u0,u1,v0,v1,nm);z.p(M.piso,u0,u1,v0,v1,.034);z.mu(u0,v0,v1,[],4.02);z.mu(u1,v0,v1,[],4.02);
    for(const v of cd?[v0,v1]:[v0])muros.push([X(u0),X(u1),Z(v)-.25,Z(v)+.25,0,3.9]);if(!cd)z.mv(u0,u1,v1,[],4.02);
    for(let u=u0+5;u<u1-2;u+=6)for(let v=v0+4;v<v1-2;v+=6)z.p(M.lampara,u-.8,u+.8,v-.15,v+.15,4,1,true);
    for(const [k,u,v,d] of S.pu){const s=d==='v+'?1:-1,q=(a,b)=>[Math.min(v+s*a,v+s*b),Math.max(v+s*a,v+s*b)];nom(z,k,u,v,3.05,d,2.2,cd?COL.D:COL.AB,3);z.s(M.aluminio,u-.04,u+.04,3.4,4.02,v-.04,v+.04);for(const l of [-1.7,1.7])z.c(N.azul,u+l-.45,u+l+.45,0,1.05,...q(1,1.6));persona(P1,u+1.7,v+s*.5,s>0?0:Math.PI,'f1','#24344f')}
    for(const b of BANOS_T)if(b[0]===1&&b[1]>=u0-.1&&b[2]<=u1+.1)bano(z,...b.slice(1));
    if(cd){for(const v of [182.4,190.6])bancas(z,-294,-268,v-2.4,v+2.4);bancas(z,-280,-268,207,209);local(z,L1_BUS[0]);ascensor(z,-297.6,197.6,'u+','D6',[P1,P2]);senal(z,-287.6,201.2,'u-',[{c:[['D',COL.D]],t:'↑ Salas D, piso 2'}],3,4)}
    else if(S.k==='A7'){for(const v of [-138.6,-129.8])bancas(z,253,286,v-2.7,v+2.7);ascensor(z,249.8,-114,'u+','A7',[P1,E1,P2]);senal(z,259.6,-115.7,'u-',[{c:[['A',COL.AB]],t:'↑ Salas A, piso 2'}],3,4)}
    else{bancas(z,320,352,-140.6,-134.6);bancas(z,346.6,352,-131,-126);ascensor(z,345,-121.2,'v-','A9',[P1,P2]);senal(z,320.4,-122.9,'u-',[{c:[['A',COL.AB]],t:'↑ Salas A, piso 2'}],3,4)}}

  /* =====================  ENTREPISO 4.70: PASILLOS DE LLEGADA E INMIGRACIÓN  ===================== */
  const z4=zona(E1),z4a=zona(E1),z4d=zona(E1),z4m=zona(E1);
  const parE=(z,k,a,b,c,hu,op)=>{hu=hu===1||!hu?[]:hu;if(op)return z[k](a,b,c,hu,3.05,M.muro,.09);z[k](a,b,c,hu,3.05,M.vsala,.05);const e=k==='mv',L=e?[a,b,c]:[b,c,a],q=.08;let p=L[0];const f=(x,y)=>{if(y-x<.05)return;for(const [m,y0,y1] of [[M.muro,0,1.05],[M.aluminio,1.05,1.11],[M.muro,2.7,3.05]])e?z.s(m,x,y,y0,y1,L[2]-q,L[2]+q):z.s(m,L[2]-q,L[2]+q,y0,y1,x,y)};
    for(const [o,w] of [...hu].sort((x,y)=>x[0]-y[0])){f(p,o-w/2);p=o+w/2}f(p,L[1])};
  const pas=(z,u0,u1,v0,v1,n,cer={})=>{piso(n,E1,u0,u1,v0,v1);z.p(M.piso,u0,u1,v0,v1,0);z.s(M.losa,u0,u1,-.45,-.02,v0,v1);z.p(M.cielo,u0,u1,v0,v1,3.05,4.8,true);
    /* v187: hacia adentro del edificio, pared completa (`op`); hacia la plataforma, antepecho, ventana corrida y dintel */
    const op=cer.op||'';if(cer.v0)parE(z,'mv',u0,u1,v0,cer.v0,op.includes('n'));if(cer.v1)parE(z,'mv',u0,u1,v1,cer.v1,op.includes('s'));if(cer.u0)parE(z,'mu',u0,v0,v1,cer.u0,op.includes('o'));if(cer.u1)parE(z,'mu',u1,v0,v1,cer.u1,op.includes('e'));
    const lu=u1-u0>v1-v0;for(let q=(lu?u0:v0)+4;q<(lu?u1:v1)-1;q+=7){lu?z.p(M.lampara,q,q+1.6,(v0+v1)/2-.15,(v0+v1)/2+.15,3.03,1,true):z.p(M.lampara,(u0+u1)/2-.15,(u0+u1)/2+.15,q,q+1.6,3.03,1,true)}};
  const huE=(g,a,b)=>EMES.filter(q=>q.g===g&&q.c>a&&q.c<b).map(q=>[q.c,1.7]),hu=(q)=>NODOS.filter(q).map(n=>[n.u,3]),nI=n=>n.s===-1&&n.k[0]!=='D';
  pas(z4,-231.8,140,-139,-131.8,'Pasillo de llegadas internacionales',{v0:[...hu(n=>nI(n)&&n.u<140),...huE(-139,-232,140)],v1:[[-47,10]],op:'s'});pas(z4a,140,195,-139,-131.8,'Pasillo de llegadas internacionales',{v0:hu(n=>nI(n)&&n.u>140&&n.u<195),v1:[[167.5,50]],op:'s'});pas(z4a,195,518,-139,-131.8,'Pasillo de llegadas internacionales',{v0:[...hu(n=>nI(n)&&n.u>195),...huE(-139,195,518)],v1:[[241.8,10],[426,10]],u1:1,op:'s'});
  for(const n of NODOS.filter(nI))pas(n.u<140?z4:z4a,n.u-1.6,n.u+1.6,n.b-.2,-138.9,'Pasillo de llegadas internacionales',{u0:1,u1:1});
  /* inmigración: 2.162 m² sobre el reclamo de equipaje; de ahí se baja a las bandas */
  {const z=z4m,n='Inmigración';piso(n,E1,140,195,-131.8,-97);piso(n,E1,183,195,-97.1,-88);for(const r of [[140,195,-131.8,-97],[183,195,-97,-88]]){z.p(M.piso,...r,0);z.s(M.losa,r[0],r[1],-.45,-.02,r[2],r[3])}z.p(M.cielo,140,195,-131.8,-88,3.3,4.8,true);for(let u=144;u<194;u+=6)for(let v=-129;v<-90;v+=6)z.p(M.lampara,u-.6,u+.6,v-.12,v+.12,3.28,1,true);
    z.mu(140,-131.8,-97,[],3.3);z.mu(195,-131.8,-88,[],3.3);z.mv(140,183,-97,[],3.3);z.mu(183,-97,-88,[[-93.5,5.4]],3.3);z.mv(183,195,-88,[],3.3);zigzag(z,143,192,-126,-115,'v');
    fila(z,{eje:'v',en:-110,q0:140.2,q1:194.8,s:1,g:'IN',t:'mig',n:45,bio:17,mod:33,wb:1});nom(z,'Migración Colombia · Inmigración',154,-111.6,2.95,'v-',7,'#24344f',10);nom(z,'Biomig',180,-111.6,2.95,'v-',2.4,'#1457b8');z.s(N.blanco,140,195,3.02,3.3,-111.5,-111.3);
    senal(z,168,-103,'v-',[{t:'Reclamo de equipaje →'}],2.7,5);lugar(E1,140,195,-131.8,-88,n);electrica(z,[182.8,-93.5,E1],[174.4,-93.5,P1],'Escalera a reclamo de equipaje');ascensor(z,192.4,-100,'u-','M',[E1,P1]);ascensor(z1j,192.4,-100,'u-','M',[E1,P1])}
  pas(z4,-231.8,-128,-114,-107.6,'Pasillo de llegadas nacionales',{v0:[[-157,10]],v1:[...hu(n=>n.k[0]==='C'),...huE(-107.6,-232,-128)],op:'n'});for(const n of NODOS.filter(n=>n.k[0]==='C'))pas(z4,n.u-1.6,n.u+1.6,-107.7,n.b+.2,'Pasillo de llegadas nacionales',{u0:1,u1:1});
  pas(z4,-128,-98,-114,-107,'Pasillo de llegadas nacionales',{v0:1,u1:1,v1:[[-102,8]],op:'nes'});z4.mu(-128,-107.6,-107,[],3.05);pas(z4,-106,-98,-107,-62,'Pasillo de llegadas nacionales',{u0:1,u1:1,op:'oe'});z4.mv(-106,-104.6,-62,[],3.05);z4.mv(-99.4,-98,-62,[],3.05);electrica(z4,[-102,-62.2,E1],[-102,-53.8,P1],'Escalera a reclamo de equipaje');
  const nD=n=>n.k[0]==='D'&&n.s,fin=n=>n.u<-355;pas(z4d,-355,-88,191,199,'Pasillo de llegadas del muelle D',{v0:[...hu(n=>nD(n)&&!fin(n)&&n.s<0),...huE(191,-355,-88),[-92.5,8.6]],v1:[...hu(n=>nD(n)&&!fin(n)&&n.s>0),...huE(199,-355,-88),[-347.6,10],[-257,10]],u1:1,op:'nse'});
  /* punta del muelle D: salas D15 en el entrepiso, y a los lados y por delante el pasillo de los que llegan */
  {const n='Pasillo de llegadas del muelle D',k='Salas D15, entrepiso',c={mu:(a,b,d,h)=>parE(z4d,'mu',a,b,d,h,1)};pas(z4d,-359.6,-355,182.6,213.4,n,{v0:1,v1:1});c.mu(-355,182.6,191,[]);c.mu(-355,199,213.4,[]);c.mu(-359.6,186.8,209.2,[]);pas(z4d,-401.6,-359.6,182.6,186.8,n,{v0:[[-375.2,3]],v1:1});pas(z4d,-401.6,-359.6,209.2,213.4,n,{v0:1,v1:[[-364,3]]});
    for(const q of NODOS.filter(q=>nD(q)&&fin(q)))q.s<0?pas(z4d,q.u-1.6,q.u+1.6,q.b-.2,182.7,n,{u0:1,u1:1}):pas(z4d,q.u-1.6,q.u+1.6,213.3,q.b+.2,n,{u0:1,u1:1});
    piso(k,E1,-401.8,-359.8,187,209);lugar(E1,-401.8,-359.6,187,209,k);const z=z15;z.p(M.piso,-401.8,-359.6,186.9,209.1,.006);z.s(M.losa,-401.8,-359.6,-.45,-.02,186.9,209.1);for(const r of [[-401.8,-378,186.9,209.1],[-368.6,-359.6,186.9,209.1],[-378,-368.6,186.9,193.4],[-378,-368.6,197.6,209.1]])z.p(M.cielo,...r,3.05,4.8,true);pozo(z,HUECOS_P2[3],3.05,3.6);z.mu(-401.8,187,209,[[190,3],[206,3]],3.4,M.vsala,.06);
    for(let u=-397;u<-361;u+=6)for(const v of [189.6,200.6,206.4])z.p(M.lampara,u-.8,u+.8,v-.15,v+.15,3.03,1,true);z.mu(-366.6,187,192,[],3.05);z.mu(-366.6,199.4,209,[],3.05);senal(z,-380,195.5,'u+',[{c:[['D',COL.D]],t:'D15-B · D15-C'}],2.6,3.6);for(const [a,b] of [[188.6,190.8],[200.6,206]])bancas(z,-386,-371,a,b)}
  for(const n of NODOS.filter(q=>nD(q)&&!fin(q)))n.s<0?pas(z4d,n.u-1.6,n.u+1.6,n.b-.2,191.1,'Pasillo de llegadas del muelle D',{u0:1,u1:1}):pas(z4d,n.u-1.6,n.u+1.6,198.9,n.b+.2,'Pasillo de llegadas del muelle D',{u0:1,u1:1});
  pas(z4d,-97,-88,60,191.1,'Pasillo de llegadas del muelle D',{u0:1,u1:1,op:'oe'});z4d.mv(-97,-95.1,60,[],3.05);z4d.mv(-89.9,-88,60,[],3.05);electrica(z4d,[-92.5,59.8,E1],[-92.5,51.4,P1],'Escalera a reclamo de equipaje');

  /* avisos de luz en las paredes largas de los pasillos de llegada */
  [72,96,120,146,170].forEach((v,i)=>{D.publi(z4d,-96.9,v,'u+',i,4.4,1.7,1.6);D.publi(z4d,-88.1,v+12,'u-',i+3,4.4,1.7,1.6)});{const L=[...NODOS.filter(q=>nD(q)&&!fin(q)&&q.s>0).map(n=>n.u),-347.6,-257];let i=0;for(let u=-340;u<-100;u+=26)if(L.every(o=>Math.abs(o-u)>8.5))D.publi(z4d,u,198.9,'v-',i++,4.4,1.7,1.6)}
  [-205,-178,-90,-66,-20,12,60,104,215,270,300,345,390,460].forEach((u,i)=>D.publi(z4,u,-131.9,'v-',i,4.4,1.7,1.6));
  for(const b of BANOS_T)if(b[0]===3){const [,u0,u1,v0,v1]=b,z=b[3]>0?z4d:b[1]>195?z4a:z4;piso(b[6],E1,u0-.1,u1+.1,v0-.1,v1+.1);z.s(M.losa,u0,u1,-.45,-.02,v0,v1);z.p(M.cielo,u0,u1,v0,v1,3.05,4.8,true);z.p(M.lampara,u0+2,u1-2,(v0+v1)/2-.15,(v0+v1)/2+.15,3.03,1,true);bano(z,...b.slice(1))}
  /* bajada a la sala A7, con la entrada de Copa Club */
  {const z=zona(E1),n='Entrepiso de la sala A7',r=[247.4,288,-126.1,-110.5],h=HUECOS_E1[2];piso(n,E1,r[0],r[1],r[2],h[2]);piso(n,E1,r[0],r[1],h[3],r[3]);piso(n,E1,r[0],h[0],h[2],h[3]);piso(n,E1,h[1],r[1],h[2],h[3]);lugar(E1,...r,n);const P=[[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]]];placa(z,P,M.piso,.006,[h]);placa(z,P,M.cielo,3.3,[HUECOS_P2[2]],4.8,true);z.mv(r[0],r[1],r[2],[],3.4);z.mv(r[0],r[1],r[3],[],3.4);z.mu(r[0],r[2],r[3],[],3.4);z.mu(r[1],r[2],r[3],[],3.4);pozo(z,HUECOS_P2[2],3.3,3.7);
    electrica(z,[261.8,-115.7,P1],[272.2,-115.7,E1],'Escalera a la sala A7');RA(z,h,'u+');ascensor(z,249.8,-114,'u+','A7',[P1,E1,P2]);vip(z,287.6,-121,'u-',nombreVip('Copa Club, entrepiso','Copa Club'),'#0b3a75');senal(z,266.6,-122.9,'u-',[{c:[['A',COL.AB]],t:'A7 ↓ piso 1'}],2.7,4);for(const u of [252,268,276,284])for(const v of [-119.4,-112])z.p(M.lampara,u-.8,u+.8,v-.15,v+.15,3.28,1,true)}

  /* =====================  PUENTES  ===================== */
  const zu=[zona(0),zona(0),zona(0),zona(0)],puentes={};
  const tubo=(z,A,B,w,tapa=1)=>{const a=[X(A[0]),A[2],Z(A[1])],b=[X(B[0]),B[2],Z(B[1])],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=Math.hypot(dx,dz),l=Math.hypot(h,dy),pz=(m,x0,x1,y0,y1)=>{const g=new T.BoxGeometry(x1-x0,y1-y0,l+.1);g.translate((x0+x1)/2,(y0+y1)/2,0);g.rotateX(-Math.atan2(dy,h));g.rotateY(Math.atan2(dx,dz));g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);z.L.pon(m,g)};
    pz(M.alfombra,-w,w,-.18,0);for(const s of [-1,1]){pz(N.fach,s*w-.05,s*w+.05,-.2,.85);pz(M.vidrio,s*w-.03,s*w+.03,.85,2.2);pz(N.fach,s*w-.05,s*w+.05,2.15,2.55)}if(tapa)pz(N.fach,-w-.05,w+.05,2.5,2.6);cuesta('Puente de embarque',A,B,w-.12,.35)};
  NODOS.forEach((n,i)=>{const z=zu[n.k[0]==='D'?0:n.k[0]==='A'?n.u>195?1:2:3],s=n.s;z.L.muros=null;
    let O; /* punto donde empieza el puente, a 4,70 */
    if(s){const u=n.u,b=n.b,d=n.d,v=q=>b+s*q;
      if(d){piso('Rampa de embarque',P2,u-2,u+2,v(-.8),v(5.8));z.c(M.alfombra,u-1.8,u+1.8,P2-.2,P2,Math.min(v(0),v(5.9)),Math.max(v(0),v(5.9)));const u0=u+d*1.6,u1=u+d*20.5;tubo(z,[u0,v(4.6),P2],[u1,v(4.6),6.7],1.02);tubo(z,[u1,v(2.1),6.7],[u0,v(2.1),E1],1.02);piso('Rampa de embarque',6.7,u1-.4*d,u1+d*2.6,v(.9),v(5.8));z.c(M.alfombra,Math.min(u1,u1+d*2.7),Math.max(u1,u1+d*2.7),6.5,6.7,Math.min(v(1),v(5.8)),Math.max(v(1),v(5.8)));
        z.s(N.fach,Math.min(u1+d*2.6,u1+d*2.7),Math.max(u1+d*2.6,u1+d*2.7),6.6,9.2,Math.min(v(1),v(5.8)),Math.max(v(1),v(5.8)));z.s(N.fach,Math.min(u-d*1.8,u1+d*2.7),Math.max(u-d*1.8,u1+d*2.7),11.3,11.45,Math.min(v(.3),v(5.9)),Math.max(v(.3),v(5.9)));for(const q of [.3,1])z.s(M.aluminio,u+d*(20.5*q)-.15,u+d*(20.5*q)+.15,0,q<1?7.6:6.5,v(3.35)-.15,v(3.35)+.15);
        for(const y of [P2,E1])z.s(M.vidrio,u-d*1.75-.04,u-d*1.75+.04,y,y+2.4,Math.min(v(.2),v(5.8)),Math.max(v(.2),v(5.8)));z.s(M.vidrio,u-1.8,u+1.8,P2,P2+2.4,v(5.86)-.04,v(5.86)+.04)}
      else tubo(z,[u,v(-.2),P2],[u-4,v(9),6.6],1.1);
      if(d){piso('Puente de embarque',E1,u-2.6,u+2.6,v(-.8),v(7.4));z.s(M.alfombra,u-1.8,u+1.8,E1-.2,E1,Math.min(v(0),v(7)),Math.max(v(0),v(7)));O=[u,v(6.8),E1]}else{O=[u-4,v(9),6.6];piso('Puente de embarque',6.6,u-5.4,u-2.6,v(8),v(10.4));piso('Puente de embarque',P2,u-1.6,u+1.3,v(-.8),v(.6))}}
    else{O=[-404.4,n.v,E1];piso('Puente de embarque',E1,-406,-400.8,n.v-1.6,n.v+1.6)}
    n.o=O;for(const p of n.p){const S=SITIO[p];if(!S)continue;const [nu,nv,r,pu,pv]=S,h=r*Math.PI/180,iz=[Math.sin(h),-Math.cos(h)],C=[pu+iz[0]*1.4,pv+iz[1]*1.4,3.95],D=Math.hypot(C[0]-O[0],C[1]-O[1]);puentes[p]={n,O,C,P:[pu,pv,3.55],D,S,h}}
    /* se dibuja el tubo fijo hasta cerca de cada avión que atiende; varios puestos comparten el tramo de la rotonda */
    const lista=n.p.filter(p=>puentes[p]);for(const p of lista){const q=puentes[p];tubo(z,q.O,q.C,1.15);z.L.muros=null;z.cil(N.fach,q.C[0],q.C[1],1.7,3.7,6.5,14);z.cil(M.aluminio,q.O[0]+(q.C[0]-q.O[0])*.75,q.O[1]+(q.C[1]-q.O[1])*.75,.2,0,4.1,8)}z.cil(N.fach,O[0],O[1],2,O[2]-.4,O[2]+.0,16);z.cil(M.aluminio,O[0],O[1],.35,0,O[2]-.3,10);piso2disco('Puente de embarque',O,s?2.9:1.9);for(const p of lista)piso2disco('Puente de embarque',puentes[p].C,1.5);z.L.muros=muros;
    for(const p of lista){const q=puentes[p];cuesta('Puerta del avión',q.C,q.P,.8,.5)}});
  /* punta del muelle D: galería por donde los que llegan van de los puentes al pasillo, sin pasar por la sala */
  {const z=zu[0],n='Galería de llegadas del muelle D',a=183,b=213;z.L.muros=null;piso(n,E1,-406,-401.4,a,b);z.s(M.alfombra,-406,-401.8,E1-.2,E1,a,b);z.s(N.fach,-406.1,-401.8,E1+2.9,E1+3.05,a,b);for(const [c,d] of [[a,188.3],[191.7,204.3],[207.7,b]]){z.s(M.vidrio,-406.05,-405.95,E1,E1+2.9,c,d);muros.push([X(-406.05),X(-405.95),Z(c),Z(d),E1,E1+3])}for(const v of [a,b]){z.s(M.vidrio,-406,-401.8,E1,E1+2.9,v-.05,v+.05);muros.push([X(-406),X(-401.8),Z(v)-.05,Z(v)+.05,E1,E1+3])}for(const v of [187.4,198,208.6])z.cil(M.aluminio,-405.4,v,.2,0,E1-.2,10);z.L.muros=muros}
  function piso2disco(n,[u,v,y],r){const x=X(u),z=Z(v);pisos.push({n,x0:x-r,x1:x+r,z0:z-r,z1:z+r,en(a,b){return Math.hypot(a-x,b-z)<r?y:null}})}

  /* =====================  TERMINAL 2  ===================== */
  const z2=zona(P1,0,true),z2b=zona(P1),z2m=zona(PM);poli('t2t',P1,T2);placa(z2,T2,M.piso,.02);placa(z2,T2,N.techoh,8.6,[],7.2,true);
  /* claraboya y luces, como en la foto aérea */
  z2.s(N.clara,836,1053,8.5,8.55,-88.6,-84.4);
  /* pasarelas techadas a los aviones, donde están en la foto aérea */
  const B1=[886,893.5,-262,-111],B1B=[885,898,-126,-110.8],B2=[1053,1060.5,-308,-110.8];for(const [n,b] of [['Pasarela de las puertas H y G6',B1],['Pasarela de las puertas H y G6',B1B],['Pasarela de las puertas G',B2]]){piso(n,P1,...b);z2b.p(M.piso,...b,b===B1B?.03:.02);z2b.p(M.cielo,...b,b===B1B?7.5:3.9,4.8,true);lugar(P1,...b,n)}
  fachada(z2,T2,()=>8.4,[...PUERTAS2.map(d=>[d.u,d.v,4]),[891.5,-111.2,13,7.6],[1056.8,-111.2,7.4]]);for(const d of PUERTAS2)puertaCalle(z2,d,T2,1);
  const sal=b=>Object.values(SAL2).filter(q=>q.brazo===b).map(q=>[q.u,q.v,2.6]);
  fachada(z2b,[[885,-111],[885,-126],[886,-126],[886,-262],[893.5,-262],[893.5,-126],[898,-126],[898,-111]],(a,c)=>Math.min(a[1],c[1])>-127?7.5:3.9,sal(1),(a,c)=>a[1]===-111&&c[1]===-111);fachada(z2b,[[1053,-111],[1053,-308],[1060.5,-308],[1060.5,-111]],()=>3.9,sal(2),(a,c)=>a[1]===-111&&c[1]===-111);
  /* paredes del piso 1 */
  const GG=NODOS2.filter(n=>n.y===0).map(n=>[n.u,2.8]);z2.mv(829.5,1066,GV,[...GG,[1057,6.4]],4.3);z2.mv(884.4,955,-84,[],4.3);z2.mu(884.4,GV,-84,[],4.3);z2.mu(954.5,GV,-86,[],4.3);z2.mv(954.5,992,-86.2,[],4.3);z2.mu(1048,GV,-64.4,[],4.3);z2.mv(836,846,-103.2,[],4.3);
  lugar(P1,829,955,-103,-63,'Hall de la Terminal 2');lugar(P1,954,1048,-103,-64,'Salas G de la Terminal 2');lugar(P1,954,992,-86,-64,'Filtro de seguridad, puertas G');lugar(P1,829,1067,-111.3,-103,'Pasillo a los aviones, Terminal 2');lugar(P1,1048,1066,-103,-64,'Llegadas de la Terminal 2');
  /* filtro G: se entra por el corredor junto a la fachada */
  
  fila(z2,{eje:'u',en:974,q0:-85.6,q1:-70.6,s:1,g:'G',t:'lector',n:8});fila(z2,{eje:'u',en:984.6,q0:-86,q1:-70.8,s:1,g:'G',t:'filtro',n:4});z2.mv(974,1006,-70.7,[],3.4);z2.mu(1006,-70.7,-64.3,[],3.4);senal(z2,957,-76,'u-',[{c:[['G',COL.T2G]],t:'Salidas nacionales'}],3.4,6);senal(z2,929,-73.4,'u-',[{c:[['G',COL.T2G]],t:'↑ Puertas G1–G6'},{c:[['H',COL.T2]],t:'↓ Puertas H, piso 2'}],3.6,5);
  /* mostradores */
  for(const I of ISLAS2){isla(z2,I);zigzag(z2,I.a+2,I.b-2,-75.6,-72,'v')}
  z2.c(N.amar,893.4,900.6,0,1.05,-69.6,-68.9);nom(z2,'ⓘ Información',897,-69.7,2.7,'v-',4.4,'#f2b705');persona(P1,897,-67.8,Math.PI,'f1','#f2b705');puntos.push({t:'info',t2:1,u:897,v:-71.4,y:P1,r:2.6});cajero(z2,889.6,-66,'v-',['Bancolombia','Servibanca']);
  pant(z2,2,918,-68.6,3,'v-',3,3);z2.c(M.oscuro,916.6,919.4,0,4.4,-68.5,-68.3);pant(z2,2,1034,-81,3,'v-',2.6,2.6);z2.c(M.oscuro,1032.8,1035.2,0,4.3,-80.9,-80.7);z2.mu(867.4,-102.8,-98,[],3.4);z2.mu(874.4,-102.8,-98,[],3.4);z2.mv(867.4,874.4,-98,[[871,2]],3.4);nom(z2,'Capilla',871,-97.8,2.95,'v+',2.4,COL.gris);for(const v of [-101.6,-100.2])z2.c(N.mader,868.4,870,.35,.48,v-.2,v+.2),z2.c(N.mader,872,873.6,.35,.48,v-.2,v+.2);lugar(P1,867.4,874.4,-103,-98,'Capilla');
  for(const l of L2_1)local(z2,l);for(const b of BANOS_T)if(b[0]===4)bano(z2,...b.slice(1));
  nom(z2,'Harmony Lounge',1041,-84.9,2.8,'v+',4,'#6b4e16');z2.c(N.mader,1035,1047,0,3.2,-86.3,-85.1);
  for(const [u,v] of [[902,-66.4],[922,-66.4],[962,-66],[1015,-76],[1040,-76]])columna(z2,u,v,8.6,.45);
  /* llegadas: banda y salida */
  banda(z2,1053,-91,14,'v',1,1);fila(z2,{eje:'v',en:-78,q0:1048.4,q1:1065.6,s:1,g:'S2',t:'salida',n:3});z2.s(M.muro,1048,1066,3.2,4.3,-78.1,-77.9);senal(z2,1057,-77.4,'v+',[{t:'Llegadas nacionales'}],3.6,6);
  /* piso 2: comidas y puertas H */
  const HU2=[855.6,860.4,-83.4,-79.8],R2=[[829.6,-111],[925,-111],[925,-80],[829.6,-80]];poli('Terminal 2, piso 2',PM,R2,[HU2]);placa(z2m,R2,M.piso,0,[HU2]);placa(z2m,R2,N.techo,-.3,[HU2],6,true);lugar(PM,829,868,-111,-80,'Plazoleta de comidas de la Terminal 2');lugar(PM,868,925,-103,-80,'Salas H de la Terminal 2');lugar(PM,868,925,-111,-103,'Pasillo a los aviones, puertas H');
  const b2=(a,c,d,e)=>{z2m.c(M.vsala,a,c,.05,1.1,d,e);z2m.s(M.aluminio,a,c,1.08,1.15,d,e)};b2(829.65,829.75,-111,-103);b2(829.7,868,-111,-110.9);b2(868,886.6,-111,-110.9);b2(891.8,924.9,-111,-110.9);b2(829.6,855.6,-80.1,-80);b2(860.4,925,-80.1,-80);b2(855.55,855.65,-83.4,-80);b2(860.35,860.45,-83.4,-80);electrica(z2m,[858,-74,P1],[858,-83,PM],'Escalera eléctrica');ascensor(z2,850.4,-78,'u-','T',[P1,PM]);
  z2m.c(M.vsala,848.9,849,.05,1.1,-80,-79.9);ascensor(z2m,850.4,-82,'u-','T',[P1,PM]);
  for(const l of L2_2)local(z2m,l,2.9);for(const u of [840,845,850,855])for(const v of [-99,-94,-89])mesa(z2m,u,v);
  const HH=NODOS2.filter(n=>n.y>0).map(n=>[n.u,2.8]);z2m.mv(868,925,GV,HH,3.4);z2m.mu(868,GV-8,-97,[],3.4);z2m.mu(868,-84,-80,[],3.4);fila(z2m,{eje:'u',en:868,q0:-97,q1:-84,s:1,g:'H',t:'lector',n:7});fila(z2m,{eje:'u',en:877.6,q0:-97,q1:-81,s:1,g:'H',t:'filtro',n:2});z2m.mv(868,884,-97.2,[],3.4);z2m.mu(925,-111,-80,[],3.4,M.vsala);senal(z2m,866.6,-86,'u-',[{c:[['H',COL.T2]],t:'Puertas H1–H3'}],3.1,4.4);for(const b of BANOS_T)if(b[0]===5)bano(z2m,...b.slice(1));
  electrica(z2m,[889.2,-121.4,P1],[889.2,-111.6,PM],'Escalera a los aviones');
  for(const n of NODOS2){const {u,v,y}=n,z=y?z2m:z2;n.z=z;bn=n.sil=[];pasos.push({id:'emb:'+n.k,g:n.k,t:'emb',u,v,x:X(u),z:Z(v),y,e:'z',a:2.4,s:-1,nx:0,nz:-1});puntos.push({t:'emb',nodo:n.k,u,v:v+3,y,r:2.8,s:-1});n.pe=[u,v+3.2];n.es=[u,v+(y?8.6:11)];n.rot=[u,v+.3,'v+'];z.c(N.azul,u+1.5,u+2.5,0,1.05,v+1.6,v+2.2);persona(y,u+2,v+.9,0,'f1','#24344f');n.bl=[];
    for(const l of n.k==='H3'?[1]:n.k==='G6'?[-1]:[-1,1]){const a=u+l*(y?5:4.2);bancas(z,a-.1,a+.1,v+3.4,v+(y?8:9.4))}}
  bn=null;
  /* plataforma junto a las pasarelas: por ahí se camina al avión */
  piso('Plataforma de la Terminal 2',P1,893.2,955,-320,-126.2);piso('Plataforma de la Terminal 2',P1,897.8,955,-126.4,-112);piso('Plataforma de la Terminal 2',P1,995,1053.3,-320,-112);piso('Plataforma de la Terminal 2',P1,860,886.3,-320,-230);piso('Plataforma de la Terminal 2',P1,860,955,-320,-261.9);

  /* =====================  AFUERA  ===================== */
  const zx=zona(P1),zx2=zona(P2);const AN=[[-26,71],[-13.4,71],[-13.4,-20],[-12,-30],[-7,-40],[2,-47.4],[13,-51.6],[196,-51.6],[196,-68],[10,-68],[-2.4,-65.4],[-13,-58],[-20.4,-46.5],[-23,-33]];
  /* v179: andén que lleva de la puerta 1 a Objetos perdidos (recorrido aproximado) */
  {const Q=[[193,-66],[193,-62],[203.4,-62],[203.4,-84],[239.5,-84],[239.5,-107],[231,-107],[231,-88.4],[199,-88.4],[199,-66]];poli('Andén, puerta 1',P1,Q);placa(zx,Q,N.anden,.02);poli('Objetos perdidos',P1,[[232.9,-106.9],[239.5,-106.9],[239.5,-112.5],[232.9,-112.5]]);lugar(P1,199,240,-107,-62,'Andén hacia Objetos perdidos');}
  poli('Andén de llegadas',P1,AN);poli('Andén de salidas',P2,AN);placa(zx,AN,N.anden,.01);placa(zx2,AN,N.anden,-.015);placa(zx2,AN,N.fach,-.6,[],6,true);lugar(P2,-24,196,-68,-50,'Andén de salidas');lugar(P2,-24,-12,-50,72,'Andén de salidas');lugar(P1,-24,196,-68,-50,'Andén de llegadas');lugar(P1,-24,-12,-50,72,'Andén de llegadas');
  /* vías: siguen el andén de los dos pisos y se alejan hasta perderse de vista; la del piso 2 sube y baja por rampas */
  const via=(z,W,k,y0)=>{const R=W.R,p={},q={},n=R.length,cinta=(m,o0,o1,y,s0,s1,paso=4,esc=8)=>{const P=[],Nn=[],Q=[];for(let s=s0;s<s1-.01;s+=paso){const e=Math.min(s1,s+paso),L=[[s,o0],[s,o1],[e,o1],[s,o0],[e,o1],[e,o0]].map(([s,o])=>{W.en(s,o,p,1);return [X(p.u),(k?p.y-P2:0)+y,Z(p.v)]});if((L[1][0]-L[0][0])*(L[2][2]-L[0][2])-(L[1][2]-L[0][2])*(L[2][0]-L[0][0])>0)L.reverse();for(const v of L){P.push(...v);Nn.push(0,1,0);Q.push(v[0]/esc,v[2]/esc)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(Q,2));z.L.pon(m,g)};
    const a=W.cerca(232,-51.6),b=W.cerca(-13.4,74),anc=19.4,HO=!!window.__anfitrion,
      /* tramos: `an` con todos los carriles; `se` lo que se dibuja (en la simulación, las calles a ras de piso son las de la foto aérea) */
      tra=f=>{const o=[];let s0=-1;for(let s=0;s<W.L;s++){const q=f(s);if(q&&s0<0)s0=s;if(!q&&s0>=0){o.push([s0,s]);s0=-1}}if(s0>=0)o.push([s0,W.L]);return o},an=tra(s=>W.KS[s]>.97),se=k?[[W.H0,W.H1]]:tra(s=>!HO||W.KS[s]>.02);
    for(const [i,j] of se)cinta(N.asf,-.7,anc,y0,i,j);cinta(N.asf,anc-.1,25.6,y0,a,W.cerca(24,-51.6));
    for(const [i,j] of an)for(const [o,w] of [[4.3,.12],[8.2,.12]])for(let s=i+2;s<j-4;s+=8)cinta(N.blanco,o-w/2,o+w/2,y0+.012,s,s+3.2,3.2);for(const [i,j] of se)for(const o of [.35,anc-.35])cinta(N.blanco,o-.07,o+.07,y0+.012,i,j,8);for(const [i,j] of an)cinta(N.anden,10.4,12,y0+.12,i,j,6);
    for(const d of [167,129.2,92.6,55.4])for(let i=0;i<7;i++)z.p(N.blanco,d-3+i,d-2.5+i,-51.2,-41.4,y0+.014);
    /* rampas del piso 2: losa, barandas y columnas */
    if(k)for(const [s0,s1] of [[W.H0,a+6],[b-6,W.H1]]){for(const o of [-.25,anc+.1])for(let s=s0;s<s1;s+=5){W.en(s,o,p,1);W.en(Math.min(s1,s+5),o,q,1);if(p.y<.3&&q.y<.3)continue;const l=Math.hypot(X(q.u)-X(p.u),Z(q.v)-Z(p.v)),g=new T.BoxGeometry(.22,1.5,l+.15);g.rotateX(-Math.atan2(q.y-p.y,l));g.rotateY(Math.atan2(X(q.u)-X(p.u),Z(q.v)-Z(p.v)));g.translate((X(p.u)+X(q.u))/2,(p.y+q.y)/2-P2+.25,(Z(p.v)+Z(q.v))/2);z.L.pon(N.fach,g)}
      cinta(N.fach,anc,0,-.55,s0,s1,5);for(let s=s0;s<s1;s+=22){W.en(s,anc/2,p);if(p.y>1.8)zx.cil(M.col,p.u,p.v,.7,0,p.y-.5,14)}}
    /* postes de luz de la calle */
    for(let s=20;s<W.L;s+=k?36:34){W.en(s,11.2,p);if(p.k<.97||!k&&p.u<230&&p.v<96||p.u<4&&p.v<96||!k&&p.u>240&&p.u<330)continue;const y=k?p.y-P2:0;zx.L.muros=zx2.L.muros=null;z.cil(M.aluminio,p.u,p.v,.09,y,y+8.4,8);W.en(s,8.4,q);W.en(s,14,r2);for(const w of [q,r2]){const x0=(p.u+w.u)/2,v0=(p.v+w.v)/2;z.s(M.aluminio,Math.min(p.u,w.u)-.04,Math.max(p.u,w.u)+.04,y+8.3,y+8.38,Math.min(p.v,w.v)-.04,Math.max(p.v,w.v)+.04);z.s(M.lampara,w.u-.35,w.u+.35,y+8.2,y+8.3,w.v-.35,w.v+.35)}zx.L.muros=zx2.L.muros=muros}},r2={};
  {const [a,b]=[VIAS[1].cerca(232,-51.6),VIAS[1].cerca(-13.4,74)],P=[],p={};for(let s=a;s<=b;s+=4){VIAS[1].en(s,-1.2,p);P.push([p.u,p.v])}for(let s=b;s>=a;s-=4){VIAS[1].en(s,s<VIAS[1].cerca(24,-51.6)?25.6:19.4,p);P.push([p.u,p.v])}placa(zx2,P,N.fach,-.9,[],6,true)}
  zx2.c(M.vsala,24,232,0,1.1,-26.1,-26);zx2.c(M.vsala,5.9,6,0,1.1,-10,74);mo(zx2,[6,-10],[9,-19],1.1,M.vsala,.05);mo(zx2,[9,-19],[17,-26],1.1,M.vsala,.05);for(let u=22;u<228;u+=18){zx.cil(M.col,u,-27.4,.55,0,P2-.9,14);zx2.cil(M.col,u,-52.4,.36,0,ALTO,12)}for(let v=0;v<88;v+=18){zx.cil(M.col,4.6,v,.55,0,P2-.9,14);if(v<72)zx2.cil(M.col,-13.9,v,.36,0,ALTO,12)}
  /* letras del aeropuerto sobre el alero y número grande de cada puerta */
  {const m=mat('ELD',()=>lienzo(1024,150,(g,W,H)=>{g.clearRect(0,0,W,H);g.fillStyle='#f2b705';g.font='900 128px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('EL DORADO',W/2,H/2+6)}));m.transparent=true;m.alphaTest=.4;plano(zx2,m,96,-50.4,ALTO+1.9,0,26,3.8);plano(zx2,m,-11.4,20,ALTO+1.9,Math.PI/2,26,3.8)}
  for(const [L,z] of [[PUERTAS,zx2],[PUERTAS1,zx]])for(const d of L){const t=mat('q'+d.n,()=>letrero(String(d.n),'#f2b705','#111827',160,256)),u=d.u+(d.nu||0)*3+(d.nv||0)*2.8,v=d.v+(d.nv||0)*3-(d.nu||0)*2.8;z.c(N.amar,u-.14,u+.14,0,2.4,v-.14,v+.14);z.s(N.amar,u-.5,u+.5,2.4,3.9,v-.5,v+.5);for(const r of [0,Math.PI/2,Math.PI,-Math.PI/2])plano(z,t,u+Math.sin(r)*.52,v+Math.cos(r)*.52,3.15,r,.86,1.38)}
  /* borde del andén: franja amarilla, bolardos frente a las puertas, canecas, y luz debajo de la vía del piso 2 */
  for(const [z,k,L] of [[zx,0,PUERTAS1],[zx2,1,PUERTAS]]){const W=VIAS[k],p={},q={},a=W.cerca(195,-51.6),b=W.cerca(-13.4,70);for(let s=a;s<b;s+=3){W.en(s,-.75,p);W.en(s+3.05,-.75,q);const l=Math.hypot(X(q.u)-X(p.u),Z(q.v)-Z(p.v)),g=new T.BoxGeometry(.3,.02,l);g.rotateY(Math.atan2(X(q.u)-X(p.u),Z(q.v)-Z(p.v)));g.translate((X(p.u)+X(q.u))/2,.022,(Z(p.v)+Z(q.v))/2);z.L.pon(N.amar,g)}
    for(const d of L){const s=W.cerca(d.u+d.nu*12,d.v+d.nv*12),lib=()=>!L.some(o=>o!==d&&Math.hypot(o.u+o.nu*8-p.u,o.v+o.nv*8-p.v)<6);for(const e of [-6,-4.2,4.2,6]){W.en(s+e,-1.5,p);if(!lib())continue;z.cil(M.oscuro,p.u,p.v,.1,0,.95,10);z.s(N.amar,p.u-.1,p.u+.1,.72,.8,p.v-.1,p.v+.1)}W.en(s+9,-2.4,p);if(lib())z.c(N.gris,p.u-.3,p.u+.3,0,1,p.v-.3,p.v+.3)}
    if(!k)for(let s=a;s<b;s+=8)for(const o of [-5,4.3]){W.en(s,o,p);z.s(M.lampara,p.u-.5,p.u+.5,o<0?P2-.7:P2-1,o<0?P2-.62:P2-.92,p.v-.14,p.v+.14)}}
    senal(zx,-14.6,58.6,'u-',[{t:'🚌 Bus a la Terminal 2'}],3.2,4.2);senal(zx,26,-54.6,'v-',[{t:'🚕 Taxis'}],3.2,3);senal(zx,-16,-6,'u-',[{t:'🚕 Taxis'}],3.2,3);senal(zx,168,-54.4,'v-',[{t:'Buses y TransMilenio'}],3.2,4);puntos.push({t:'bus',a:'T2',u:-15.4,v:54,y:P1,r:3});
  const AN2=[[829.4,-66],[1066,-66],[1066,-51.6],[829.4,-51.6]];poli('Andén de la Terminal 2',P1,AN2);placa(zx,AN2,N.anden,.008);for(const [k,z,y] of [[0,zx,.006],[1,zx2,-.028]])via(z,VIAS[k],k,y);puntos.push({t:'bus',a:'T1',u:853,v:-52.4,y:P1,r:3});senal(zx,853,-55,'v-',[{t:'🚌 Bus a la Terminal 1'}],3.2,4.2);lugar(P1,829,1067,-63,-49,'Andén de la Terminal 2');
  /* plataforma y terreno alrededor */
  const zt=zona(P1);zt.p(M.concreto,-640,1250,-420,430,-.06,7.5);

  /* ---------- rótulo de cada puerta de embarque: se cambia con la hora ---------- */
  const tab={};function ponPuerta(k,tit,sub,col){const n=NODOS.find(n=>n.k===k)||NODOS2.find(n=>n.k===k)||Object.values(N4).find(n=>n.k===k),kk=tit+'|'+sub;if(!n||tab[k]?.kk===kk)return;let q=tab[k];if(!q){const c=document.createElement('canvas');c.width=384;c.height=160;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;q=tab[k]={c,t};const [u,v,d]=n.rot;q.m=new T.MeshBasicMaterial({map:t,toneMapped:false,side:T.DoubleSide});plano(n.z,q.m,u,v,n.alto||3.32,GIRO[d],n.w||2.9,n.h||1.2)}
    q.kk=kk;const g=q.c.getContext('2d');g.fillStyle=col||'#1457b8';g.fillRect(0,0,384,160);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';const pon=(t,y,h)=>{g.font=`800 ${h}px system-ui,sans-serif`;const w=g.measureText(t).width;if(w>364)g.font=`800 ${h*364/w}px system-ui,sans-serif`;g.fillText(t,192,y)};pon(tit,sub?58:84,82);if(sub)pon(sub,126,34);q.t.needsUpdate=true}
  for(const n of [...NODOS,...NODOS2])ponPuerta(n.k,n.k,'',NODOS2.includes(n)?COL.T2:ncol(n.k));

  for(const m of [M.piso,E.M8piso])pisoBrillante(m);for(const m of [M.muro,N.panel,N.pizarra])paredViva(m);for(const m of [N.asf,N.anden])calleViva(m);
  creaC4({M,N,zona,piso,lugar,nom,senal,electrica,bancas,sillas:n=>{bn=n.sil=[]},muros,pasos,puntos,ascs,ascensor,persona,COL,plano,std2});bn=null;for(const n of Object.values(N4))ponPuerta(n.k,n.k,'',COL.AB);
  const PS3=creaPisos({M,N,D,alto4,zona,placa,poli,mo,lugar,ascensor,nom,senal,bano,perZ,punto,muros,pisos,enMapa,cuesta,baranda,marca,std2,bancas,mesa,COL});
  const NV=creaNivel1({M,N,D,zona,placa,mo,lienzo,muros,TT,MU,bancas,letr:(z,u,v,d,y)=>senal(z,u,v,d,[{t:'🚌 Sala de buses'}],y,4.2)});
  PS3.cubierta(NV);
  E.emeM=1;const EMER=creaEmergencia({M,N,zona,piso,placa,lugar,lienzo,plano,pasos,puntos,gradas:PS3.gradas,tapas:PS3.tapas,TT});E.emeM=0;
  /* cubierta de la Terminal 2 y de sus pasarelas */
  placa(z2,[[828.4,-61.6],[1067.2,-62.4],[1067.4,-112.4],[828.4,-112.4]],NV.cub,9.12,[],6);placa(z2,[[828.4,-61.6],[1067.2,-62.4],[1067.4,-112.4],[828.4,-112.4]],N.fach,9.02,[],6,true);z2.s(NV.blanco,835.6,1053.4,9.1,9.7,-89,-84);z2.s(NV.vid,836,1053,9.7,9.76,-88.6,-84.4);
  z2b.p(NV.cub,885.6,893.9,-262.4,-126,4.62,6);z2b.p(NV.cub,884.6,898.4,-126.4,-111,8.22,6);z2b.p(NV.cub,1052.6,1060.9,-308.4,-111,4.62,6);
  /* v187: lo que faltaba de cada pared para llegar al techo (cierres.js, medido sobre el modelo). Donde el hueco es alto va en vidrio */
  if(!window.__sinCierres){const por=new Map();for(const [y,ya,yb,u0,v0,u1,v1,g] of CIERRES){const x0=X(u0),z0=Z(v0),x1=X(u1),z1=Z(v1),l=Math.hypot(x1-x0,z1-z0);if(l<.05)continue;const vi=u0>700&&ya-y>2.05,e=vi?.03:Math.max(.05,g/2-.005),dx=(x1-x0)/l,dz=(z1-z0)/l,B=y-.03,A0=ya+.03,A1=yb+.03,
      q=[[x0-dz*e,z0+dx*e],[x1-dz*e,z1+dx*e],[x1+dz*e,z1-dx*e],[x0+dz*e,z0-dx*e]],c=(i,h)=>[q[i][0],h,q[i][1]],hh=[A0,A1,A1,A0],P=[],W=[];
      for(const [i,j] of [[0,1],[1,2],[2,3],[3,0]]){const a=c(i,B),b=c(j,B),d=c(j,hh[j]),f=c(i,hh[i]),w=Math.hypot(b[0]-a[0],b[2]-a[2]);P.push(...a,...b,...d,...a,...d,...f);W.push(0,0,w/2,0,w/2,1,0,0,w/2,1,0,1)}
      {const a=c(0,B),b=c(1,B),d=c(2,B),f=c(3,B);P.push(...a,...d,...b,...a,...f,...d);W.push(...Array(12).fill(0))}
      const k=y<4.5?0:y<8.6?1:y<13.6?2:3,G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(W,2));G.computeVertexNormals();
      const kk=k*100+Math.floor((u0+400)/120);(por.get(kk)||por.set(kk,new Lote()).get(kk)).pon(vi?M.vsala:M.muro,G)}
    for(const L of por.values()){const g=new T.Group();L.a(g);TT.add(g)}}
  for(const z of zonas)z.fin();mapaSombra(muros);
  /* ---------- aviones de las demás posiciones: solo los más cercanos ---------- */
  const flota=[],mano=new Map();
  function aviones(L,cx,cz){L.sort((a,b)=>Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz));L=L.slice(0,9);const usa=new Set();for(const a of L){const k=a.tipo;let f=flota.find(f=>f.k===k&&f.p===a.p&&!usa.has(f))||flota.find(f=>f.k===k&&!usa.has(f)&&!L.some(b=>b.p===f.p));if(!f){f={k,g:hazAvion(k)};TT.add(f.g);flota.push(f)}usa.add(f);f.p=a.p;f.g.visible=true;f.g.position.set(a.x,0,a.z);f.g.rotation.y=a.g;f.g.userData.ponAero(a.al)}for(const f of flota)if(!usa.has(f)){f.g.visible=false;f.p=null}}

  /* índice de pisos y controles por cuadros de 8 m */
  const ix=new Map(),C8=8;for(const p of pisos)for(let i=Math.floor(p.x0/C8);i<=Math.floor(p.x1/C8);i++)for(let j=Math.floor(p.z0/C8);j<=Math.floor(p.z1/C8);j++){const k=i*4096+j;let l=ix.get(k);if(!l)ix.set(k,l=[]);l.push(p)}
  const ic=new Map();for(const q of pasos){q.X=q.x;for(let i=Math.floor((q.x-3)/4);i<=Math.floor((q.x+3)/4);i++)for(let j=Math.floor((q.z-3)/4);j<=Math.floor((q.z+3)/4);j++){const k=i*4096+j;let l=ic.get(k);if(!l)ic.set(k,l=[]);l.push(q)}}
  const PID={};for(const q of pasos)PID[q.id]=q;
  function mueve(dt){let v=false;for(const p of puertas){if(p.ab!==p.quiere){const d=p.quiere-p.ab;p.ab=Math.abs(d)<.03?p.quiere:p.ab+Math.sign(d)*Math.min(Math.abs(d),dt*2.2);for(const h of p.hojas)h.h.position.x=h.s*(.98+p.ab*.95);v=true}}for(const p of ascs)if(p.ab!==p.quiere){const d=p.quiere-p.ab;p.ab=Math.abs(d)<.03?p.quiere:p.ab+Math.sign(d)*Math.min(Math.abs(d),dt*1.5);for(const h of p.hojas)h.h.position.x=h.s*(.33+p.ab*.56);v=true}return v}
  const nomLugar=o=>{const u=U(o.x),v=V(o.z);let m=null;for(const l of lugares)if(Math.abs(l[0]-o.y)<1.6&&u>=l[1]&&u<=l[2]&&v>=l[3]&&v<=l[4]){const a=(l[2]-l[1])*(l[4]-l[3]);if(!m||a<m.a)m={a,n:l[5]}}return m&&m.n};
  /* las paredes del piso 1 llegan hasta la losa del entrepiso: no estorban a quien va por el pasillo de llegadas */
  for(const m of muros)if(m[4]<3&&m[5]>4.6&&m[5]<7&&m[0]<X(530))m[5]=4.6;
  function noche(d,a,b){N.clara.color.copy(a).lerp(b,d);N.techoh.emissiveIntensity=1.3-.4*d;N.techo.emissiveIntensity=.24-.1*d;M.veta.emissiveIntensity=.2-.06*d;N.cielo1.emissiveIntensity=.24-.08*d}
  return {noche,TT,terreno:zt.G,puentesG:zu.map(z=>z.G),zonas,pisos:(x,z)=>ix.get(Math.floor(x/C8)*4096+Math.floor(z/C8)),pasosEn:(x,z)=>ic.get(Math.floor(x/4)*4096+Math.floor(z/4)),PID,pasos,filas,puntos,EMER,gente,puertas,ascs,pantallas,banos,cintas,cintasP,puentes,ponPuerta,aviones,mueve,nomLugar,COL,ncol,NODOS,NODOS2,ISLAS,ISLAS2}
}
