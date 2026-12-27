/* Todo el interior de la terminal alrededor del swing gate: dos pisos, entrepiso de llegadas, plazoleta de comidas y Terminal 2.
   Usa las medidas de planta.js. Además de dibujar, anota por dónde se puede pisar (pisos), con qué se choca (muros) y en qué puntos hay
   un control o algo que hacer (pasos y puntos). */
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {X,Z,U,V,K,P1,E1,P2,P3,T1,T1B,T2,PUERTAS,PUERTAS2,NODOS,NODOS2,SITIO,LOCALES2,LOCALES3,LOCALES_1,BANOS_T} from './planta.js';
import {hazAvion} from './avion.js';
const ang=(a,b)=>Math.atan2(X(b[0])-X(a[0]),Z(b[1])-Z(a[1]));
const enPoli=(P,x,z)=>{let d=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])d=!d}return d};
const AZ='#12233d',COL={AB:'#1457b8',C:'#e8710a',D:'#1b8a4b',T2:'#7a3fb0',gris:'#374151'};
export const HUECOS2=[[-35.8,-30.2,27.6,44],[61.6,78,-58,-52.4]],HUECOS3=[[-67.8,-61,-21.2,-11.8]];
/* mostradores: una isla por grupo de aerolíneas */
export const ISLAS=[
  {k:'LA',n:['LATAM'],e:'u',c:-10,a:-60,b:-42},{k:'LA2',n:['LATAM'],e:'u',c:6,a:-60,b:-42},{k:'AV',n:['Avianca'],e:'u',c:23,a:-60,b:-42},{k:'AV2',n:['Avianca'],e:'u',c:39,a:-60,b:-42},{k:'AV3',n:['Avianca'],e:'u',c:56,a:-60,b:-42},
  {k:'I5',n:['Air Europa','Arajet','JetSMART'],e:'v',c:26,a:-80,b:-62,al:['UX','DM','JA','NK','B6','VE','9R']},{k:'I4',n:['United','Turkish','Iberia','Lufthansa'],e:'v',c:55,a:-80,b:-62,al:['UA','TK','IB','LH','AC','AR','G3']},{k:'P5',n:['Wingo'],e:'v',c:113,a:-80,b:-62,al:['P5']},{k:'I2',n:['Delta','American','Copa'],e:'v',c:141,a:-80,b:-62,al:['DL','AA','CM']},{k:'I1',n:['Aeroméxico','Air France','KLM'],e:'v',c:172,a:-78,b:-62,al:[]}];
export const ISLAS2=[{k:'VE',n:['CLIC'],u0:838,u1:868},{k:'9R',n:['SATENA'],u0:872,u1:898},{k:'JA',n:['JetSMART'],u0:902,u1:930}];
/* isla de cada aerolínea: Avianca y LATAM en el ala nacional; Wingo en la internacional */
export const islaDe=(cd,t2)=>t2?ISLAS2.find(i=>i.k===cd)||ISLAS2[1]:cd==='AV'?ISLAS[2]:cd==='LA'||cd==='4C'?ISLAS[0]:ISLAS.find(i=>i.al&&i.al.includes(cd))||ISLAS[9];

export function creaTerminal(E,Lote,lienzo,letrero){
  const M=E.M,TT=new T.Group();E.S.add(TT);const muros=E.muros,pisos=[],pasos=[],puntos=[],gente=[],lugares=[],puertas=[],pantallas=[],rotulos=[];
  const std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.6,...o});
  const N={cinta:std('#15181c',{roughness:.85}),gris:std('#565d66',{roughness:.6}),grisc:std('#aab0b6',{roughness:.5}),azul:std(AZ,{roughness:.5}),rojo:std('#a3202c',{roughness:.5}),morado:std('#4b2a7b'),verde:std('#1b6b43'),mader:std('#8a6238',{map:M.veta.map}),blanco:std('#f1f1ee',{roughness:.45}),techo:std('#eceae4',{roughness:.9,emissive:'#fff4e0',emissiveIntensity:.16,side:T.DoubleSide}),asf:std('#4a4d50',{roughness:.95}),anden:std('#b9b7b0',{roughness:.9}),pasto:std('#6f8a4e',{roughness:1}),fach:std('#dfe3e5',{roughness:.45}),viga:std('#c9cdd1',{metalness:.35,roughness:.45}),
    verdeL:new T.MeshBasicMaterial({color:'#27d07c',toneMapped:false}),rojoL:new T.MeshBasicMaterial({color:'#ff4a3d',toneMapped:false}),cielob:std('#d8d6d0',{roughness:.8,side:T.DoubleSide})};
  /* ---- una zona = un piso y una parte del edificio; así la tarjeta gráfica descarta lo que no se ve ---- */
  const zonas=[];
  const zona=(y)=>{const L=Object.assign(new Lote(),{muros,y}),G=new T.Group();G.position.y=y;TT.add(G);const z={L,G,y,
    c:(m,u0,u1,y0,y1,v0,v1)=>L.caja(m,X(u0),X(u1),y0,y1,Z(v0),Z(v1)),
    s:(m,u0,u1,y0,y1,v0,v1)=>{L.muros=null;L.caja(m,X(u0),X(u1),y0,y1,Z(v0),Z(v1));L.muros=muros}, /* solo dibujo: no estorba */
    p:(m,u0,u1,v0,v1,h=.012,e=3.6,ab)=>L.losa(m,X(Math.min(u0,u1)),X(Math.max(u0,u1)),Z(Math.min(v0,v1)),Z(Math.max(v0,v1)),h,e,ab),
    cil:(m,u,v,r,y0,y1,n=14)=>L.cil(m,X(u),Z(v),r,y0,y1,n),
    /* pared con huecos: [centro, ancho] */
    mv(u0,u1,v,hu=[],h=3.4,m=M.muro,g=.12){let a=u0;for(const [c,w] of [...hu].sort((p,q)=>p[0]-q[0])){if(c-w/2>a)z.c(m,a,c-w/2,0,h,v-g,v+g);z.s(m,c-w/2,c+w/2,2.7,h,v-g,v+g);a=c+w/2}if(u1>a)z.c(m,a,u1,0,h,v-g,v+g)},
    mu(u,v0,v1,hu=[],h=3.4,m=M.muro,g=.12){let a=v0;for(const [c,w] of [...hu].sort((p,q)=>p[0]-q[0])){if(c-w/2>a)z.c(m,u-g,u+g,0,h,a,c-w/2);z.s(m,u-g,u+g,2.7,h,c-w/2,c+w/2);a=c+w/2}if(v1>a)z.c(m,u-g,u+g,0,h,a,v1)},
    fin(){L.a(G);for(const m of G.children)if(m.geometry)m.geometry.computeBoundingSphere()}};zonas.push(z);return z};
  const piso=(n,y,u0,u1,v0,v1,pr=0)=>{pisos.push({n,x0:X(Math.min(u0,u1)),x1:X(Math.max(u0,u1)),z0:Z(Math.min(v0,v1)),z1:Z(Math.max(v0,v1)),en(x,z){return x>=this.x0&&x<=this.x1&&z>=this.z0&&z<=this.z1?y:null}})};
  const poli=(n,y,P,H=[])=>{const Q=P.map(p=>[X(p[0]),Z(p[1])]),h=H.map(r=>[X(r[0]),X(r[1]),Z(r[2]),Z(r[3])]);pisos.push({n,x0:Math.min(...Q.map(p=>p[0])),x1:Math.max(...Q.map(p=>p[0])),z0:Math.min(...Q.map(p=>p[1])),z1:Math.max(...Q.map(p=>p[1])),en(x,z){if(h.some(r=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3]))return null;return enPoli(Q,x,z)?y:null}})};
  /* franja en pendiente entre [u,v,y] y [u,v,y], de medio ancho w (en metros del modelo) */
  const cuesta=(n,A,B,w,mas=.25)=>{const a=[X(A[0]),A[2],Z(A[1])],b=[X(B[0]),B[2],Z(B[1])],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;pisos.push({n,x0:Math.min(a[0],b[0])-w-mas,x1:Math.max(a[0],b[0])+w+mas,z0:Math.min(a[2],b[2])-w-mas,z1:Math.max(a[2],b[2])+w+mas,en(x,z){const p=x-a[0],q=z-a[2],s=(p*dx+q*dz)/l;if(s<-mas||s>l+mas||Math.abs(p*dz-q*dx)/l>w)return null;return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,s/l))}})};
  const lugar=(y,u0,u1,v0,v1,n)=>lugares.push([y,u0,u1,v0,v1,n]);

  /* ---- letreros ---- */
  const mem={};
  const mat=(k,f)=>mem[k]=mem[k]||new T.MeshBasicMaterial({map:f(),toneMapped:false});
  const plano=(z,m,u,v,y,g,w,h)=>{const p=new T.Mesh(new T.PlaneGeometry(w,h),m);p.position.set(X(u),y,Z(v));p.rotation.y=g;p.updateMatrix();p.matrixAutoUpdate=false;z.G.add(p);return p};
  const GIRO={'v+':0,'v-':Math.PI,'u+':Math.PI/2,'u-':-Math.PI/2};
  /* respaldo: por detrás el letrero se ve liso, no con las letras al revés */
  const dorso=(z,u,v,y,dir,w,h)=>{const o=dir[0]==='v',a=w*K/2,d=dir[1]==='+'?-1:1,e=d*.05,f=d*.012;z.s(N.azul,o?u-a:u+Math.min(e,f),o?u+a:u+Math.max(e,f),y-h/2,y+h/2,o?v+Math.min(e,f):v-a,o?v+Math.max(e,f):v+a)};
  const nom=(z,t,u,v,y,dir,w=3,c=AZ,r=5)=>{dorso(z,u,v,y,dir,w,w/r);return plano(z,mat('n'+t+c+r,()=>letrero(t,c,'#fff',r>6?640:320,64*(r>6?1.25:1))),u,v,y,GIRO[dir],w,w/r)};
  /* letrero colgado de señalización, que se lee por la cara que mira a dir: cuadros de color con la letra del muelle y texto */
  const senal=(z,u,v,dir,filas,y=3.1,w=5.2)=>{const k='s'+JSON.stringify(filas),h=w*.13*filas.length+.12,m=mat(k,()=>lienzo(768,filas.length*100+20,(g,W,H)=>{g.fillStyle=AZ;g.fillRect(0,0,W,H);g.textBaseline='middle';filas.forEach((f,i)=>{let x=18;const y=10+i*100+50;for(const [t,c] of f.c||[]){g.fillStyle=c;g.beginPath();g.roundRect(x,y-38,76,76,12);g.fill();g.fillStyle='#fff';g.textAlign='center';g.font='800 56px system-ui,sans-serif';g.fillText(t,x+38,y+3);x+=88}g.textAlign='left';g.fillStyle='#fff';let q=50;g.font=`700 ${q}px system-ui,sans-serif`;const a=g.measureText(f.t).width;if(a>W-x-24){q*=(W-x-24)/a;g.font=`700 ${q}px system-ui,sans-serif`}g.fillText(f.t,x+6,y+3)})}));
    plano(z,m,u,v,y,GIRO[dir],w,h);const o=dir[0]==='v';z.s(N.azul,o?u-w/2/K*K:u-.05,o?u+w/2:u+.05,y-h/2,y+h/2,o?v-(dir[1]==='+'?.12:-.02):v-w/2,o?v+(dir[1]==='+'?-.02:.12):v+w/2);for(const d of [-w*.4,w*.4])z.s(M.aluminio,(o?u+d:u)-.02,(o?u+d:u)+.02,y+h/2,y+h/2+1.2,(o?v:v+d)-.02,(o?v:v+d)+.02)};
  /* pantalla de vuelos: la imagen la pinta vuelos.js */
  const pant=(z,q,u,v,y,dir,w=2.6,h=2.6)=>{const m=pantallas[q]=pantallas[q]||(()=>{const c=document.createElement('canvas');c.width=1024;c.height=1024;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return Object.assign(new T.MeshBasicMaterial({map:t,toneMapped:false}),{c})})();plano(z,m,u,v,y,GIRO[dir],w,h);const o=dir[0]==='v',s=dir[1]==='+'?-1:1;z.s(M.oscuro,o?u-w/2-.06:u+(s>0?.02:-.12),o?u+w/2+.06:u+(s>0?.12:-.02),y-h/2-.06,y+h/2+.06,o?v+(s>0?.02:-.12):v-w/2-.06,o?v+(s>0?.12:-.02):v+w/2+.06)};
  const persona=(y,u,v,g,id,ar,ab='#1f2937')=>gente.push({x:X(u),y,z:Z(v),g,id,ar,ab});

  /* ---- piezas ---- */
  /* escalera eléctrica entre dos puntos, sobre un eje; las dos van de lado a lado */
  function electrica(z,A,B,n){const dy=B[2]-A[2],enU=Math.abs(B[0]-A[0])>.1,l=enU?B[0]-A[0]:B[1]-A[1],s=Math.sign(l),k=Math.round(Math.abs(l)/.42);
    for(let q=0;q<2;q++){const o=q?1.3:-1.3,P=(p)=>enU?[p[0],p[1]+o,p[2]]:[p[0]+o,p[1],p[2]],a=P(A),b=P(B);cuesta(n,a,b,.46,.35);for(const [e,w] of [[b,s],[a,-s]])if(enU)piso(n,e[2],...[e[0]-w*.2,e[0]+w*1.5].sort((p,q)=>p-q),e[1]-.5,e[1]+.5);else piso(n,e[2],e[0]-.5,e[0]+.5,...[e[1]-w*.2,e[1]+w*1.5].sort((p,q)=>p-q));
      for(let i=0;i<k;i++){const t0=i/k,t1=(i+1)/k,y=a[2]+dy*(i+.5)/k-z.y;if(enU)z.s(M.goma,a[0]+l*t0,a[0]+l*t1,y-.35,y,a[1]-.5,a[1]+.5);else z.s(M.goma,a[0]-.5,a[0]+.5,y-.35,y,a[1]+l*t0,a[1]+l*t1)}
      for(const d of [-.66,.66])for(let i=0;i<8;i++){const t0=i/8,t1=(i+1)/8,y=a[2]+dy*(i+.5)/8-z.y;const r=enU?[a[0]+l*t0,a[0]+l*t1,a[1]+d-.05,a[1]+d+.05]:[a[0]+d-.05,a[0]+d+.05,a[1]+l*t0,a[1]+l*t1];muros.push([X(Math.min(r[0],r[1])),X(Math.max(r[0],r[1])),Z(Math.min(r[2],r[3])),Z(Math.max(r[2],r[3])),y-.5+z.y,y+1+z.y]);z.c(M.aluminio,r[0],r[1],y-.5,y+.12,r[2],r[3]);z.s(M.vsala,r[0],r[1],y+.1,y+.95,r[2],r[3]);z.s(M.goma,r[0],r[1],y+.93,y+1.02,r[2],r[3])}
    }}
  /* baranda de vidrio alrededor de un hueco, con el lado de llegada abierto */
  const baranda=(z,[u0,u1,v0,v1],sin)=>{const b=(a,c,d,e)=>{z.c(M.vsala,a,c,.05,1.05,d,e);z.s(M.aluminio,a,c,1.03,1.1,d,e)};if(sin!=='u-')b(u0-.05,u0+.05,v0,v1);if(sin!=='u+')b(u1-.05,u1+.05,v0,v1);if(sin!=='v-')b(u0,u1,v0-.05,v0+.05);if(sin!=='v+')b(u0,u1,v1-.05,v1+.05)};
  function ascensor(z,u,v,dir,id,ys){const o=dir[0]==='v',s=dir[1]==='+'?1:-1;z.c(M.vsala,u-1.3,u+1.3,0,3.4,v-1.2,v+1.2);const f=o?[u-.7,u+.7,v+s*1.22-.03,v+s*1.22+.03]:[u+s*1.32-.03,u+s*1.32+.03,v-.7,v+.7];z.s(M.aluminio,f[0],f[1],0,2.3,f[2],f[3]);nom(z,'Ascensor',o?u:u+s*1.4,o?v+s*1.3:v,2.75,dir,1.5,COL.gris);
    puntos.push({t:'asc',id,u:o?u:u+s*2.4,v:o?v+s*2.3:v,y:z.y,r:1.9,ys})}
  /* mostrador de aerolínea: dos filas de puestos espalda con espalda y banda en el medio */
  function isla(z,I){const en=(a,c,b0,b1)=>I.e==='u'?[a,b0+0,c,b1]:0,cj=(m,a0,a1,y0,y1,b0,b1)=>I.e==='u'?z.c(m,a0,a1,y0,y1,I.c+b0,I.c+b1):z.c(m,I.c+b0,I.c+b1,y0,y1,a0,a1),sj=(m,a0,a1,y0,y1,b0,b1)=>I.e==='u'?z.s(m,a0,a1,y0,y1,I.c+b0,I.c+b1):z.s(m,I.c+b0,I.c+b1,y0,y1,a0,a1),pt=(a,b)=>I.e==='u'?[a,I.c+b]:[I.c+b,a];
    const n=Math.floor((I.b-I.a)/2.25),w=(I.b-I.a)/n;cj(N.cinta,I.a,I.b,0,.35,-.7,.7);cj(M.aluminio,I.a,I.b,0,.5,-.82,-.72);cj(M.aluminio,I.a,I.b,0,.5,.72,.82);sj(M.muro,I.a,I.b,2.6,3.3,-.35,.35);for(const a of [I.a,(I.a+I.b)/2,I.b])cj(M.aluminio,a-.08,a+.08,0,2.6,-.08,.08);
    I.pu=[];for(const s of [-1,1])for(let i=0;i<n;i++){const a=I.a+(i+.5)*w;cj(N.gris,a-.95,a+.05,0,1.12,s*2.5-.32,s*2.5+.32);sj(N.blanco,a-1,a+.1,1.12,1.16,s*2.5-.38,s*2.5+.38);sj(M.oscuro,a-.75,a-.3,1.2,1.5,s*2.35-.02,s*2.35+.02);cj(M.aluminio,a+.15,a+.95,0,.3,s*2.5-.45,s*2.5+.45);sj(N.cinta,a+.2,a+.9,.3,.33,s*2.5-.42,s*2.5+.42);
      const [u,v]=pt(a-.45,s*1.55),g=I.e==='u'?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2);if((i*7+(s>0?3:0))%5<3)persona(z.y,u,v,g,i%2?'f1':'m1',I.k.startsWith('AV')?'#b3202c':I.k.startsWith('LA')?'#2a2a6c':I.k==='P5'?'#5a2d91':'#26364f');I.pu.push([...pt(a-.2,s*3.7),g+Math.PI])}
    const L=I.n;for(const s of [-1,1])L.forEach((t,i)=>{const a=I.a+(I.b-I.a)*(i+.5)/L.length,[u,v]=pt(a,s*.38);nom(z,t,u,v,2.95,I.e==='u'?(s>0?'v+':'v-'):(s>0?'u+':'u-'),Math.min(4,(I.b-I.a)/L.length-.4),I.k.startsWith('AV')?'#c21f2c':I.k.startsWith('LA')?'#2a0f87':I.k==='P5'?'#5a2d91':COL.gris)});
    /* fila con cintas, a cada lado */
    for(const s of [-1,1]){const [u,v]=pt((I.a+I.b)/2,s*4.1);puntos.push({t:'check',isla:I.k,u,v,y:z.y,r:2.6,larga:I.e,l:(I.b-I.a)/2,n:I.n.join(', ')})}}
  /* control que se cruza en la dirección `eje` (u o v); fila de n pasos desde q0 a q1. tipo: lector, filtro, mig, aduana */
  function fila(z,o){const {eje,en,q0,q1,s,g,t,n}=o,w=(q1-q0)/n,R=(m,a0,a1,y0,y1,b0,b1,solo)=>eje==='v'?z[solo?'s':'c'](m,a0,a1,y0,y1,en+Math.min(b0*s,b1*s),en+Math.max(b0*s,b1*s)):z[solo?'s':'c'](m,en+Math.min(b0*s,b1*s),en+Math.max(b0*s,b1*s),y0,y1,a0,a1),PT=(q,d)=>eje==='v'?[q,en+d*s]:[en+d*s,q],mira=eje==='v'?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2);
    for(let i=0;i<n;i++){const a=q0+i*w,b=a+w;let c,an;
      if(t==='lector'){c=(a+b)/2;an=.95;R(M.aluminio,a,c-.5,0,1.05,-.7,.7);R(M.oscuro,a+.02,c-.5,1.05,1.1,-.7,-.3,1);if(i===n-1)R(M.aluminio,c+.5,b,0,1.05,-.7,.7);else R(M.aluminio,c+.5,b,0,1.05,-.7,.7);R(N.verdeL,c-.62,c-.54,1.06,1.09,-.6,-.4,1)}
      else if(t==='filtro'){ /* rodillos, equipo de rayos X y arco */
        const e=a+.35,f=a+1.35;c=a+(w+1.35)/2+.05;an=1.05;for(const [d0,d1] of [[-5.4,-1.4],[1.4,5.2]]){R(M.aluminio,e,f,.62,.72,d0,d1);R(N.cinta,e+.06,f-.06,.72,.76,d0+.05,d1-.05,1);for(let d=d0+.2;d<d1;d+=1.2)for(const x of [e+.03,f-.09])R(M.aluminio,x,x+.06,0,.62,d,d+.06,1)}
        R(N.blanco,e-.08,f+.08,0,1.65,-1.4,1.4);R(M.oscuro,e+.06,f-.06,.74,1.3,-1.42,-1.36,1);R(M.oscuro,e+.06,f-.06,.74,1.3,1.36,1.42,1);R(N.azul,e-.09,f+.09,1.3,1.4,-1.2,1.2,1);R(M.oscuro,f+.1,f+.16,1.25,1.65,.1,.7,1);
        for(const x of [c-.62,c+.5])R(N.blanco,x,x+.12,0,2.2,-.3,.3);R(N.blanco,c-.62,c+.62,2.2,2.36,-.3,.3,1);R(N.verdeL,c-.12,c+.12,2.26,2.31,-.32,-.3,1);R(M.vsala,c+.62,b,0,1.9,-.05,.05);if(i===0)R(M.vsala,a,e,0,1.9,-.05,.05);
        const p=PT(f+.35,3.2),q=PT(c+.05,2.4);persona(z.y,p[0],p[1],mira+Math.PI,i%2?'f1':'m1','#1d2b4a','#1d2b4a');if(i%2===0)persona(z.y,q[0]+(eje==='v'?.9:0),q[1]+(eje==='u'?.9:0),mira+Math.PI,'m1','#1d2b4a','#1d2b4a')}
      else if(t==='mig'){const bio=o.bio&&i>=o.bio;c=bio?(a+b)/2:b-.55;an=.85;if(bio){R(M.aluminio,a,c-.44,0,1.1,-1,1);if(i===n-1)R(M.aluminio,c+.44,b,0,1.1,-1,1);R(N.azul,a+.02,c-.46,1.1,1.75,-.3,-.2,1);R(N.verdeL,a+.08,c-.5,1.4,1.55,-.32,-.3,1)}
        else{R(N.gris,a,b-1.05,0,1.05,-1.2,1.2);R(M.vsala,a,b-1.05,1.05,2.1,-1.2,1.2);R(N.azul,a,b-1.05,2.1,2.3,-1.25,1.25,1);if(i%3!==1){const p=PT((a+b-1.05)/2+.0,.3);persona(z.y,p[0],p[1],mira+Math.PI,i%2?'m1':'f1','#24344f')}if(i===n-1)R(N.gris,b-.1,b,0,1.05,-1.2,1.2)}}
      else{c=(a+b)/2;an=w-.5;R(M.aluminio,a,a+.2,0,1,-.6,.6);R(M.aluminio,b-.2,b,0,1,-.6,.6)}
      const [u,v]=PT(c,0),id=g+':'+t+(i+(o.b||0));pasos.push({id,g,t,i,u,v,x:X(u),z:Z(v),y:z.y,e:eje==='v'?'z':'x',a:an+.5,s,bio:t==='mig'&&o.bio&&i>=o.bio});}
    const [u,v]=PT((q0+q1)/2,t==='filtro'?-6.2:-2);puntos.push({t,g,u,v,y:z.y,r:t==='filtro'?4.2:3,larga:eje==='v'?'u':'v',l:(q1-q0)/2,s,eje,en})}
  /* fila en zigzag: postes y cintas, sin tapar el paso de frente */
  function zigzag(z,u0,u1,v0,v1,eje){const n=Math.max(1,Math.floor((eje==='v'?u1-u0:v1-v0)/2.6));for(let i=0;i<=n;i++){const q=(eje==='v'?u0:v0)+(eje==='v'?u1-u0:v1-v0)*i/n;const a=eje==='v'?v0:u0,b=eje==='v'?v1:u1;for(let d=a;d<=b+.01;d+=(b-a)/3){const [u,v]=eje==='v'?[q,d]:[d,q];z.L.muros=null;z.cil(M.oscuro,u,v,.035,0,.98,8);z.cil(M.oscuro,u,v,.16,0,.03,10);z.L.muros=muros}
      eje==='v'?z.c(N.azul,q-.02,q+.02,.88,.94,a,b):z.c(N.azul,a,b,.88,.94,q-.02,q+.02)}}
  /* sillas en tándem: filas a lo largo de v (o de u) */
  let bn=null;
  function bancas(z,u0,u1,v0,v1){z.p(M.tapete,u0-.8,u1+.8,v0-.6,v1+.6,.014,2.4);for(let u=u0;u<=u1+.01;u+=3){z.c(M.aluminio,u-.05,u+.05,.3,.38,v0-.3,v1+.3);for(let v=v0;v<=v1+.01;v+=.68)for(const l of [-1,1]){z.s(M.silla,u+l*.42-.25,u+l*.42+.25,.4,.46,v-.28,v+.28);z.s(M.silla,u+l*.14-.03,u+l*.14+.03,.46,.95,v-.28,v+.28);bn&&bn.push([u+l*1.25,v,u+l*.46,l])}z.c(M.silla,u-.6,u+.6,.38,.47,v0-.3,v1+.3)}}
  function local(z,[u0,u1,v0,v1,dir,tipo,n],h=3.2){const o=dir[0]==='v',s=dir[1]==='+'?1:-1,a0=o?u0:v0,a1=o?u1:v1,f=o?(s>0?v1:v0):(s>0?u1:u0),b=o?(s>0?v0:v1):(s>0?u0:u1),H=Math.abs(f-b),
      c=(m,p,q,y0,y1,d0,d1,solo)=>{const A=f-s*d0,B=f-s*d1,x=Math.min(A,B),y=Math.max(A,B);o?z[solo?'s':'c'](m,p,q,y0,y1,x,y):z[solo?'s':'c'](m,x,y,y0,y1,p,q)};
    const C={cafe:'#5b2f1a',grande:'#1b2a4a',joyas:'#0f6b4a',farma:'#13795b',banco:'#374151',duty:'#7a1f4d'}[tipo],w=a1-a0,cen=(a0+a1)/2,FF=(d)=>o?[cen,f-s*d]:[f-s*d,cen];
    if(tipo==='duty'){for(let p=a0+1;p<a1-5;p+=6.5)for(const d of [.6,H-2]){c(N.blanco,p,p+4.6,0,1.35,d,d+1.2);for(let y=.35;y<1.3;y+=.45)for(let x=p+.1;x<p+4.4;x+=.42)c([M.pa,M.pb,M.pc,M.base][Math.round(x*7+y*9)%4],x,x+.26,y,y+.28,d-.06,d+.04,1);c(M.lampara,p,p+4.6,1.36,1.4,d,d+1.2,1)}
      c(N.morado,a0,a1,3.1,3.6,-.1,.1,1);nom(z,n,cen,f+s*.14,3.35,dir,5,'#7a1f4d',8);nom(z,n,cen,b-s*.14,3.35,dir==='v+'?'v-':'v+',5,'#7a1f4d',8);c(N.morado,a0,a1,3.1,3.6,H-.1,H+.1,1);persona(z.y,cen,(v0+v1)/2+2,0,'f1','#7a1f4d');return}
    c(M.muro,a0,a1,0,h,H-.15,H);c(M.muro,a0,a0+.15,0,h,0,H);c(M.muro,a1-.15,a1,0,h,0,H);c(M.muro,a0,a1,h,h+.12,0,H,1);o?z.p(tipo==='cafe'?M.pisob:M.veta,u0,u1,v0,v1,.016,1.8):z.p(tipo==='cafe'?M.pisob:M.veta,u0,u1,v0,v1,.016,1.8);
    c(std2(C),a0,a1,2.45,h+.12,-.05,.12,1);const q=FF(-.12);nom(z,n,q[0],q[1],2.86,dir,Math.min(w-.6,4.6),C);c(M.lampara,a0+.3,a1-.3,h-.06,h-.02,H*.35,H*.45,1);c(M.lampara,a0+.3,a1-.3,h-.06,h-.02,H*.75,H*.8,1);
    const g=o?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2),at=(p,d)=>o?[p,f-s*d]:[f-s*d,p];
    if(tipo==='cafe'||tipo==='banco'){const d=Math.min(H-2,2.4);c(tipo==='cafe'?N.mader:N.gris,a0+.6,a1-1.6,0,1.05,d,d+.6);c(N.blanco,a0+.55,a1-1.55,1.05,1.1,d-.05,d+.65,1);if(tipo==='cafe'){c(M.vsala,a0+.8,a0+Math.min(3.4,w*.5),1.1,1.5,d+.05,d+.5,1);c(M.oscuro,a0+.5,a1-.5,1.9,2.5,H-.22,H-.16,1);c(M.pizarra,a0+.6,a1-.6,1.95,2.45,H-.25,H-.22,1);c(M.tapa,a0+.4,a1-.4,0,.92,H-.8,H-.16);for(let p=a0+1;p<a1-1;p+=1.5)c([M.oscuro,M.aluminio][Math.round(p)&1],p,p+.6,.92,1.35,H-.7,H-.3,1)}else for(let p=a0+1.4;p<a1-2;p+=2)c(M.oscuro,p,p+.4,1.12,1.45,d+.3,d+.34,1);
      const [pu,pv]=at(cen-.3,d+1.15);persona(z.y,pu,pv,g,Math.round(cen)&1?'f1':'m1',C);const e=at(cen-.3,d-1);puntos.push({t:'tienda',u:e[0],v:e[1],y:z.y,r:1.5,n,tipo})}
    else{for(const d of [H-.55])for(let y=.25;y<2.2;y+=.5){c(M.veta,a0+.3,a1-.3,y,y+.04,d,d+.38,1);for(let p=a0+.4;p<a1-.6;p+=.42)if((Math.round(p*13+y*7))%6)c([M.pa,M.pb,M.pc,M.base,M.caja][Math.abs(Math.round(p*11+y*5))%5],p,p+.28,y+.04,y+.36,d+.05,d+.3,1)}c(M.muro,a0+.2,a1-.2,0,2.2,H-.2,H-.15);
      for(let p=a0+1.6;p<a1-3;p+=3.2){const d=H*.38;c(M.veta,p,p+1.9,.1,1,d,d+.7);for(let x=p+.1;x<p+1.7;x+=.4)c([M.pa,M.pb,M.pc,M.base][Math.abs(Math.round(x*9))%4],x,x+.26,1,1.25,d+.15,d+.5,1)}
      c(N.gris,a1-2,a1-.9,0,1.05,H*.55,H*.55+.5);const [pu,pv]=at(a1-1.4,H*.55+1);persona(z.y,pu,pv,g,Math.round(cen)&1?'m1':'f1',C);const e=at(a1-1.5,H*.55-1);puntos.push({t:'tienda',u:e[0],v:e[1],y:z.y,r:1.5,n,tipo})}
    lugar(z.y,u0,u1,v0,v1,n)}
  const cst={};function std2(c){return cst[c]=cst[c]||std(c)}
  const banos=[];
  function bano(z,u0,u1,v0,v1,dir,n){const o=dir[0]==='v',s=dir[1]==='+'?1:-1,a0=o?u0:v0,a1=o?u1:v1,f=o?(s>0?v1:v0):(s>0?u1:u0),b=o?(s>0?v0:v1):(s>0?u0:u1),H=Math.abs(f-b),cen=(a0+a1)/2,
      c=(m,p,q,y0,y1,d0,d1,solo)=>{const A=f-s*d0,B=f-s*d1,x=Math.min(A,B),y=Math.max(A,B);o?z[solo?'s':'c'](m,p,q,y0,y1,x,y):z[solo?'s':'c'](m,x,y,y0,y1,p,q)},at=(p,d)=>o?[p,f-s*d]:[f-s*d,p];
    z.p(M.pisob,u0,u1,v0,v1,.016,1.2);c(M.muro,a0,a1,0,3.2,H-.15,H);for(const p of [a0,cen-.07,a1-.15])c(M.muro,p,p+.15,0,3.2,0,H);c(M.muro,a0,a1,3.2,3.3,0,H,1);
    for(const [q,ti] of [[0,'Hombres'],[1,'Mujeres']]){const p0=q?cen:a0,p1=q?a1:cen,e=q?p1-1.3:p0+1.3;c(M.muro,p0,Math.max(p0,e-.75),0,3.2,0,.15);c(M.muro,Math.min(p1,e+.75),p1,0,3.2,0,.15);c(M.muro,e-.75,e+.75,2.3,3.2,0,.15,1);nom(z,ti,...at(q?p1-3.4:p0+3.4,-.05),2.1,dir,1.5,'#1457b8');
      /* lavamanos al frente y cubículos al fondo */
      const l0=q?p0+.5:p0+2.6,l1=q?p1-2.6:p1-.5;if(l1-l0>.8){c(N.blanco,l0,l1,.75,.88,.2,.75);c(M.espejo,l0,l1,1.1,2,.16,.19,1)}
      if(H>4.5)for(let x=p0+.25;x+1.05<=p1-.1;x+=1.1){c(N.grisc,x,x+.05,.15,2.05,H-1.7,H-.15);c(N.grisc,x+.05,x+1.05,.15,2.05,H-1.75,H-1.7);c(N.blanco,x+.35,x+.75,0,.42,H-.8,H-.25,1)}}
    banos.push([...at(a0+1.3,1.3),z.y,n]);banos.push([...at(a1-1.3,1.3),z.y,n]);lugar(z.y,u0,u1,v0,v1,n)}
  /* banda de equipaje: óvalo de acero con la cinta alrededor */
  const cintas=[];
  function banda(z,cu,cv,l,eje,num){const r=1.9,W=eje==='u'?[cu-l/2,cu+l/2,cv-r,cv+r]:[cu-r,cu+r,cv-l/2,cv+l/2];z.c(M.aluminio,...W.slice(0,2),0,.38,...W.slice(2));z.s(N.cinta,W[0]+.08,W[1]-.08,.38,.42,W[2]+.08,W[3]-.08);const i=eje==='u'?[W[0]+1.15,W[1]-1.15,W[2]+1.15,W[3]-1.15]:[W[0]+1.15,W[1]-1.15,W[2]+1.15,W[3]-1.15];z.c(N.blanco,i[0],i[1],.38,1.15,i[2],i[3]);
    z.c(M.aluminio,cu-.12,cu+.12,1.15,2.9,cv-.12,cv+.12);const k={n:num,cu,cv,l:l/2-.6,r:1.3,eje,y:z.y};cintas.push(k);for(const d of eje==='u'?['v+','v-']:['u+','u-']){const s=d[1]==='+'?.14:-.14;const c=document.createElement('canvas');c.width=512;c.height=160;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=k.m=k.m||Object.assign(new T.MeshBasicMaterial({map:t,toneMapped:false}),{c});plano(z,k.m,eje==='u'?cu:cu+s,eje==='u'?cv+s:cv,2.75,d,2.9,.9)}z.s(M.oscuro,eje==='u'?cu-1.5:cu-.12,eje==='u'?cu+1.5:cu+.12,2.28,3.22,eje==='u'?cv-.12:cv-1.5,eje==='u'?cv+.12:cv+1.5);
    for(const s of [-1,1])puntos.push({t:'maleta',k,u:eje==='u'?cu:cu+s*3,v:eje==='u'?cv+s*3:cv,y:z.y,r:1.8,larga:eje,l:l/2})}
  const columna=(z,u,v,h,r=.5)=>{z.cil(M.col,u,v,r,1.1,h,18);z.cil(M.base,u,v,r+.04,0,1.1,18)};
  /* losa de un contorno, con huecos: piso o cielo raso */
  function placa(z,P,m,y,H=[],esc=3.6,abajo){const sh=new T.Shape(P.map(p=>new T.Vector2(X(p[0]),-Z(p[1]))));for(const h of H){const q=[[h[0],h[2]],[h[1],h[2]],[h[1],h[3]],[h[0],h[3]]].map(p=>new T.Vector2(X(p[0]),-Z(p[1])));sh.holes.push(new T.Path(q))}
    const g=new T.ShapeGeometry(sh);g.rotateX(-Math.PI/2);g.translate(0,y,0);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/esc,p.getZ(i)/esc);if(abajo){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+2];ix[i+2]=t}const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setY(i,-1)}z.L.pon(m,g)}
  /* fachada de vidrio que sigue el contorno. alto(p) = hasta dónde sube; huecos = puertas [u, v, ancho] */
  function fachada(z,P,alto,hu,salta=()=>false){for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05||salta(a,b))continue;const du=(b[0]-a[0])/l,dv=(b[1]-a[1])/l,h=alto(a,b),Q=[[0,l]];
      for(const [hu0,hv0,w] of hu){const s=(hu0-a[0])*du+(hv0-a[1])*dv,d=Math.abs((hu0-a[0])*dv-(hv0-a[1])*du);if(d>1.2||s<-w||s>l+w)continue;for(let k=Q.length-1;k>=0;k--){const [p,q]=Q[k];if(s-w/2<q&&s+w/2>p){Q.splice(k,1);if(s-w/2>p)Q.push([p,s-w/2]);if(s+w/2<q)Q.push([s+w/2,q])}}}
      const recta=Math.abs(du)<.02||Math.abs(dv)<.02;
      const pan=(m,s0,s1,y0,y1,g=.06)=>{const L=(s1-s0)*K,B=new T.BoxGeometry(L,y1-y0,g);B.rotateY(Math.atan2(-dv,du));const s=(s0+s1)/2;B.translate(X(a[0]+du*s),(y0+y1)/2,Z(a[1]+dv*s));z.L.pon(m,B)};
      pan(N.fach,0,l,h,h+.7,.5);pan(M.vidrio,0,l,2.9,h);
      for(const [p,q] of Q){if(q-p<.05)continue;pan(M.vidrio,p,q,.12,2.9);pan(M.aluminio,p,q,0,.14,.14);
        if(recta){const u0=a[0]+du*p,u1=a[0]+du*q,v0=a[1]+dv*p,v1=a[1]+dv*q;muros.push([X(Math.min(u0,u1))-.08,X(Math.max(u0,u1))+.08,Z(Math.min(v0,v1))-.08,Z(Math.max(v0,v1))+.08,z.y,z.y+3])}
        else for(let s=p;s<q;s+=.45){const u=a[0]+du*s,v=a[1]+dv*s;muros.push([X(u)-.22,X(u)+.22,Z(v)-.22,Z(v)+.22,z.y,z.y+3])}}
      for(const y of [2.9,h-.05])pan(M.aluminio,0,l,y-.05,y+.05,.14);for(let s=0;s<=l;s+=3.2)if(Q.some(([p,q])=>s>=p-.1&&s<=q+.1))pan(M.aluminio,Math.max(0,s-.05),Math.min(l,s+.05),0,h,.16);else pan(M.aluminio,Math.max(0,s-.05),Math.min(l,s+.05),2.9,h,.16)}}
  /* puerta automática de la calle, con su número */
  function puertaCalle(z,d,P,t2){let g=0,m=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),s=((d.u-a[0])*(b[0]-a[0])+(d.v-a[1])*(b[1]-a[1]))/(l*l),q=s<-.02||s>1.02?1e9:Math.abs((d.u-a[0])*(b[1]-a[1])-(d.v-a[1])*(b[0]-a[0]))/l;if(q<m-.01){m=q;const du=(b[0]-a[0])/l,dv=(b[1]-a[1])/l;let nu=-dv,nv=du;if(enPoli(P,d.u+nu*2,d.v+nv*2)){nu=-nu;nv=-nv}g=Math.atan2(nu,nv);d.nu=nu;d.nv=nv}}
    const G=new T.Group();G.position.set(X(d.u),0,Z(d.v));G.rotation.y=g;z.G.add(G);const L=new Lote();for(const s of [-1,1])L.caja(M.aluminio,s*2-.08,s*2+.08,0,2.9,-.12,.12);L.caja(N.azul,-2.1,2.1,2.5,2.95,-.16,.16);L.a(G);
    const hojas=[-1,1].map(s=>{const h=new T.Mesh(new T.BoxGeometry(1.95,2.42,.05),M.vsala);h.position.set(s*.98,1.25,0);h.renderOrder=2;G.add(h);return {h,s}});
    const tx=mat('p'+d.n+(t2||''),()=>letrero(String(d.n),'#f2b705','#111827',128,128));for(const [zz,r] of [[.2,0],[-.2,Math.PI]]){const q=new T.Mesh(new T.PlaneGeometry(1.15,1.15),tx);q.position.set(0,3.55,zz);q.rotation.y=r;G.add(q)}
    puertas.push({d,y:z.y,hojas,x:X(d.u),z:Z(d.v),ab:0,quiere:0,t2:!!t2,g})}

  /* =====================  PISO 2, SALIDAS  ===================== */
  const CR=[X,Z],ALTO=10.4,MU=4.4;/* alto libre del salón y de los muelles */
  poli('t2p',P2,T1,HUECOS2);
  const zI=zona(P2),zN=zona(P2),zS=zona(P2),zA1=zona(P2),zA2=zona(P2),zB=zona(P2),zD1=zona(P2),zD2=zona(P2),zF=zona(P2);
  placa(zF,T1,M.piso,0,HUECOS2);placa(zF,T1,M.losa,-.5,HUECOS2,3.6,true);
  const enProc=(a,b)=>{const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;return u>-150&&u<196&&v<72&&v>-147.5&&!(u<-113&&v<-140)};
  fachada(zF,T1,(a,b)=>enProc(a,b)?ALTO:MU,[...PUERTAS.map(d=>[d.u,d.v,4]),...NODOS.map(n=>n.s?[n.u,n.b,2.8]:[n.b,n.v,2.8])],(a,b)=>a[0]===-231.8&&b[0]===-231.8);
  for(const d of PUERTAS)puertaCalle(zF,d,T1);
  /* cielo: salón alto y muelles bajos */
  const LAMI=(z,u0,u1,v0,v1,h)=>{z.p(M.cielo,u0,u1,v0,v1,h,4.8,true)};
  placa(zI,T1B,N.techo,ALTO-.05,[],8,true);
  LAMI(zA1,195,518.4,-150,-75.8,MU);LAMI(zB,-231.8,-113,-146.3,-92,MU-.02);LAMI(zD1,-147.6,-38.4,120.5,214.8,MU);LAMI(zD1,-107,-79.5,71.6,121,MU);LAMI(zD2,-402,-147.6,173.4,214.8,MU);
  for(const [z,u0,u1,v0,v1] of [[zA1,195,350,-148,-108],[zA2,350,518,-148,-108],[zB,-231,-116,-145,-120]])for(let u=u0+8;u<u1;u+=10){z.p(M.veta,u-.6,u+.6,v0,v1,MU-.04,1.2,true);for(let v=v0+2;v<v1-2;v+=3.4)z.p(M.lampara,u+.16,u+.42,v,v+1.5,MU-.06,1,true)}
  for(let u=-392;u<-150;u+=10){zD2.p(M.veta,u-.6,u+.6,175,214,MU-.04,1.2,true);for(let v=178;v<212;v+=3.4)zD2.p(M.lampara,u+.16,u+.42,v,v+1.5,MU-.06,1,true)}
  /* vigas y luces del salón */
  for(let u=-14;u<195;u+=14){zI.s(N.viga,u-.25,u+.25,ALTO-1.3,ALTO-.1,-146,-50.2);for(let v=-140;v<-52;v+=9)zI.s(M.lampara,u+3,u+6.5,ALTO-.5,ALTO-.42,v,v+.5);if(u>0)columna(zI,u,-57.2,ALTO,.55)}
  for(let v=-46;v<70;v+=14){zN.s(N.viga,-107,-22,ALTO-1.3,ALTO-.1,v-.25,v+.25);for(let u=-100;u<-24;u+=9)zN.s(M.lampara,u,u+.5,ALTO-.5,ALTO-.42,v+3,v+6.5);columna(zN,-39.5,v+(v===38?1.5:0),ALTO,.55);if(v>-34)columna(zN,-73.4,v,v<48&&v>-32?4.4:ALTO,.5)}
  for(const [u,v] of [[-30,-60],[-30,-80],[-55,-60],[-55,-80]])columna(zN,u,v,ALTO,.55);
  /* paredes del salón internacional */
  zI.mv(-101,62,-90,[],3.6,M.muro);zI.mv(106,195.2,-90,[],3.6,M.muro);zI.s(M.muro,62,106,3,3.6,-90.12,-89.88);
  zN.mv(-101,-22,-98,[],3.6);zN.mu(-22,-98,-90,[],3.6);
  for(const z of LOCALES2.filter(l=>l[3]>-99&&l[2]>-99&&l[0]>-60&&l[2]<-80))local(zI,z);
  for(const i of ISLAS)isla(i.e==='u'?zN:zI,i);
  lugar(P2,-22,195,-90,-49,'Hall de salidas internacionales');lugar(P2,-75,-21,-50,71,'Hall de salidas nacionales');lugar(P2,-80,-10,-98,-50,'Hall central de salidas');lugar(P2,-113,-80,-72,-40,'Hall central de salidas');
  /* detrás del ala nacional: oficinas, y encima la plazoleta */
  zN.mu(-75,-40,-34,[],4.6);zN.mu(-75,-16,36,[],4.6);zN.mv(-109,-75,-40,[],4.6);zN.mv(-109,-75,36,[],4.6);
  /* punto de información, entre las puertas 5 y 6 */
  {const z=zN;z.c(N.azul,-9.2,-3.8,0,1.05,-58.4,-57.7);z.c(N.azul,-9.2,-8.5,0,1.05,-57.7,-55.4);z.c(N.azul,-4.5,-3.8,0,1.05,-57.7,-55.4);z.s(N.blanco,-9.3,-3.7,1.05,1.1,-58.5,-57.6);for(const u of [-9.1,-3.9])z.c(M.aluminio,u-.05,u+.05,1.05,2.6,-58.1,-58);nom(z,'ⓘ Información',-6.5,-58.6,2.75,'v-',4.4,'#f2b705');nom(z,'ⓘ Información',-6.5,-58.4,2.75,'v+',4.4,'#f2b705');persona(P2,-7.4,-56.6,Math.PI,'f1','#f2b705');persona(P2,-5.4,-56.6,Math.PI,'m1','#f2b705');puntos.push({t:'info',u:-6.5,v:-60,y:P2,r:2.6})}
  pant(zN,0,-6.5,-70,4.4,'v+',4.4,4.4);zN.c(M.oscuro,-8.9,-4.1,0,2.1,-70.3,-70.1);pant(zI,0,84,-89.6,5.4,'v+',4,4);pant(zN,0,-74.6,10,3.2,'u+',2.8,2.8);pant(zI,0,134,-55.4,3.6,'v+',2.4,2.4);zI.c(M.aluminio,133.9,134.1,0,2.4,-55.6,-55.5);
  /* oratorio, cajeros */
  zI.mu(181,-66,-49.9,[[-58,1.6]],3.4);zI.mv(181,195.1,-66,[],3.4);nom(zI,'Oratorio',180.8,-60.8,2.4,'u-',2,COL.gris);for(let v=-62;v<-53;v+=2)zI.c(N.mader,186,190,.35,.48,v,v+.5);lugar(P2,181,195,-66,-50,'Oratorio');
  const cajero=(z,u,v,dir)=>{const o=dir[0]==='v',s=dir[1]==='+'?1:-1;for(let i=0;i<3;i++){const p=(o?u:v)+(i-1)*1.1;o?z.c([N.rojo,N.verde,N.azul][i],p-.45,p+.45,0,2.1,v-.35,v+.35):z.c([N.rojo,N.verde,N.azul][i],u-.35,u+.35,0,2.1,p-.45,p+.45);o?z.s(M.oscuro,p-.28,p+.28,1.15,1.5,v+s*.36-.02,v+s*.36+.02):z.s(M.oscuro,u+s*.36-.02,u+s*.36+.02,1.15,1.5,p-.28,p+.28)}nom(z,'Cajeros',o?u:u+s*.38,o?v+s*.38:v,2.4,dir,1.8,COL.gris)};
  cajero(zI,191,-80,'v+');cajero(zN,-60,68.5,'v-');cajero(zN,-24,68.5,'v-');
  /* escaleras y ascensores */
  electrica(zN,[-33,43.2,P1],[-33,28.2,P2],'Escalera eléctrica');baranda(zN,HUECOS2[0],'v-');electrica(zI,[62.4,-55.2,P1],[77.2,-55.2,P2],'Escalera eléctrica');baranda(zI,HUECOS2[1],'u+');
  electrica(zN,[-64.6,-12.2,P2],[-64.6,-20.8,P3],'Escalera eléctrica a la plazoleta');
  ascensor(zN,-27,47.5,'u-','N',[P1,P2]);ascensor(zI,84,-55,'v-','I',[P1,P2]);ascensor(zN,-73,-46,'u+','P',[P2,P3]);
  /* ---- acceso y filtro A/B ---- */
  senal(zI,84,-86,'v+',[{c:[['A',COL.AB],['B',COL.AB]],t:'Salidas internacionales'}],3.4,8);senal(zI,84,-61,'v+',[{c:[['A',COL.AB],['B',COL.AB]],t:'↑ Salidas internacionales'},{c:[['C',COL.C],['D',COL.D]],t:'→ Salidas nacionales'}],3.5,7);
  fila(zS,{eje:'v',en:-91.6,q0:62,q1:106,s:-1,g:'AB',t:'lector',n:16});zigzag(zS,64,104,-98.4,-93.6,'v');fila(zS,{eje:'v',en:-105.6,q0:62,q1:106,s:-1,g:'AB',t:'filtro',n:10});
  zS.mu(62,-122,-90,[],3.6);zS.mu(106.1,-112,-90,[],3.6);lugar(P2,62,106,-112,-90,'Filtro de seguridad, salas A y B');lugar(P2,62,178,-122,-112,'Emigración');lugar(P2,106,178,-122,-90,'Emigración');
  zS.mu(180,-122,-90,[],3.6);fila(zS,{eje:'v',en:-117.4,q0:108.2,q1:178.6,s:-1,g:'EM',t:'mig',n:57,bio:37});zS.c(M.vsala,62,108.2,0,2.4,-117.5,-117.3);zS.c(M.vsala,178.6,180,0,2.4,-117.5,-117.3);zigzag(zS,112,176,-110,-98,'v');nom(zS,'Migración Colombia · Emigración',140,-116.2,3.2,'v+',9,'#24344f',10);nom(zS,'Biomig',166,-116.1,2.5,'v+',2.4,'#1457b8');
  zI.mv(-22,62,-122,[],4.4);zI.mv(180,195,-122,[],4.4);zI.s(M.muro,62,180,3.4,4.4,-122.1,-121.9);senal(zS,143,-119.4,'v+',[{c:[['A',COL.AB],['B',COL.AB]],t:'Todas las salas A y B'}],3.2,6);
  LAMI(zS,-101,195.3,-146.8,-90.1,6.4);
  senal(zS,143,-124.6,'v+',[{c:[['A',COL.AB]],t:'A6–A14 →'},{c:[['A',COL.AB],['B',COL.AB]],t:'← A1–A5 y B'}],3.2,5.4);pant(zS,0,118,-122.4+.0,2.4,'v-',2.6,2.6);
  /* ---- filtro C ---- */
  senal(zN,-74,-84,'u+',[{c:[['C',COL.C]],t:'Salidas nacionales, muelle C'}],3.4,7);fila(zN,{eje:'u',en:-80,q0:-97.4,q1:-72.2,s:-1,g:'C',t:'lector',n:9});zigzag(zN,-88.6,-83,-95.5,-74,'u');fila(zN,{eje:'u',en:-95.4,q0:-97.4,q1:-72.2,s:-1,g:'C',t:'filtro',n:6});
  zN.mv(-113,-79,-72,[],3.6);lugar(P2,-103,-79,-98,-72,'Filtro de seguridad, muelle C');lugar(P2,-125,-103,-98,-72,'Muelle C, después del filtro');
  /* la pared que separa la circulación nacional (C) de la internacional (A y B) */
  zB.mv(-240.2,-101,-117.8,[],4.4);zN.mv(-101,-22,-122,[],4.4);zN.mu(-101,-122,-98,[],4.4);senal(zB,-126,-106,'u+',[{c:[['C',COL.C]],t:'C1–C9'}],3.1,3.4);senal(zB,-139,-128,'u+',[{c:[['B',COL.AB]],t:'B1–B8'}],3.1,3.4);senal(zS,186,-130,'u-',[{c:[['A',COL.AB]],t:'A6–A14'}],3.2,4.4);
  local(zB,LOCALES2.find(l=>l[6]==='Kokoriko C'));
  /* ---- filtro D ---- */
  senal(zN,-70,41,'u+',[{c:[['D',COL.D]],t:'Salidas nacionales, muelle D'}],3.4,7);fila(zN,{eje:'v',en:46.4,q0:-104.6,q1:-76,s:1,g:'D',t:'lector',n:10});zigzag(zN,-103,-78,48.6,53.4,'v');fila(zN,{eje:'v',en:60.6,q0:-104.8,q1:-76,s:1,g:'D',t:'filtro',n:7});zN.mu(-75.8,45.6,71.3,[],3.6);
  zN.c(M.muro,-79.5,-75.8,0,3.6,70.9,71.2);senal(zD1,-92,82,'v-',[{c:[['D',COL.D]],t:'D1–D15'}],3.1,3.6);lugar(P2,-107,-76,45,71,'Filtro de seguridad, muelle D');lugar(P2,-107,-79,71,121,'Pasarela al muelle D');lugar(P2,-148,-38,121,215,'Zona de comidas del muelle D');
  /* ---- salas de cada nodo ---- */
  const zonaDe=n=>n.k[0]==='D'?zD2:n.k[0]==='A'?(n.u>350?zA2:n.u>195?zA1:zS):zB;
  const ncol=k=>k[0]==='C'?COL.C:k[0]==='D'?COL.D:COL.AB;
  for(const n of NODOS){const z=zonaDe(n),s=n.s,u=n.u;n.z=z;bn=n.sil=[];
    if(s){const b=n.b,v=d=>b-s*d,Q=(a,c)=>[Math.min(v(a),v(c)),Math.max(v(a),v(c))],an=n.k[0]==='C'?8.6:n.k==='A5'||n.k==='A13'?10:14,pr=n.k[0]==='C'?5.2:n.k[0]==='D'?7.6:7.2;
      const izq=n.k==='C3'?0:1;n.bl=[];for(const l of [-1,1]){if(l<0&&!izq)continue;const u0=u+(l<0?-an-1:3.4),u1=u+(l<0?-3.4:an+1);if(n.k==='C3'&&l>0){bancas(z,u+3.4,u+11,...Q(1.4,pr));n.bl.push([u+3.4,u+11]);continue}bancas(z,u0+.6,u1-.6,...Q(1.4,pr));n.bl.push([u0,u1])}
      for(const l of [-1.5,1.5]){z.c(N.azul,u+l-.5,u+l+.5,0,1.05,...Q(2.2,2.8));z.s(M.oscuro,u+l-.2,u+l+.2,1.1,1.4,...Q(2.45,2.5))}z.s(ncol(n.k)===COL.C?std2(COL.C):std2(ncol(n.k)),u-1.4,u+1.4,2.5,2.62,...Q(.1,.4));
      const f=s>0?'v-':'v+';n.rot=[u,v(.5),f];pasos.push({id:'emb:'+n.k,g:n.k,t:'emb',u,v:b,x:X(u),z:Z(b),y:P2,e:'z',a:2.3,s});puntos.push({t:'emb',nodo:n.k,u,v:v(3.6),y:P2,r:3.4,s});n.pe=[u,v(4)];n.es=[u,v(n.k[0]==='C'?7.4:10.4)];persona(P2,u+1.5,v(1.7),s>0?Math.PI:0,'f1','#24344f')}
    else{const v=n.v;for(const l of [-1,1])bancas(z,-398.6,-391,...(l<0?[v-6.4,v-2.4]:[v+2.4,v+6.4]));n.rot=[-401.3,v,'u+'];n.bl=[[-398.6,-391]];pasos.push({id:'emb:'+n.k,g:n.k,t:'emb',u:-401.8,v,x:X(-401.8),z:Z(v),y:P2,e:'x',a:2.3,s:-1});puntos.push({t:'emb',nodo:n.k,u:-398.2,v,y:P2,r:3,s});n.pe=[-398,v];n.es=[-389,v];persona(P2,-399.6,v+1.4,Math.PI/2,'f1','#24344f')}
    n.pl=[]; lugar(P2,...(s?[u-16,u+16,...(s>0?[n.b-10,n.b]:[n.b,n.b+10])]:[-402,-389,n.v-7.4,n.v+7.4]),'@'+n.k)}
  /* ---- muelle A y muelle D ---- */
  lugar(P2,180,519,-151,-75,'Muelle A');lugar(P2,-22,180,-147,-122,'Salas A1 a A5');lugar(P2,-232,-22,-147,-117.8,'Muelle B');lugar(P2,-232,-101,-118,-92,'Muelle C');lugar(P2,-402,-147,173,215,'Muelle D');
  for(const l of LOCALES2.filter(l=>l[2]<-100&&l[6]!=='Kokoriko C'))local(l[0]>350?zA2:l[0]>195?zA1:l[0]>-22?zS:zB,l);
  for(const l of LOCALES2.filter(l=>l[2]>100))local(l[1]<-147?zD2:zD1,l);
  zA1.mv(195.3,318.5,-124,[],0.01);zA1.mu(206.6,-106.6,-85.1,[],4.4);zA1.mv(195.2,206.6,-106.4,[],4.4);zA1.mv(318.5,338.3,-119.3,[],4.4);zA1.mu(195.2,-122,-106.4,[],4.4);
  const cinta=(z,u0,u1,v,n)=>{z.s(N.cinta,u0,u1,.01,.04,v-.6,v+.6);for(const d of [-.72,.72]){z.c(M.vsala,u0,u1,.05,.92,v+d-.04,v+d+.04);z.s(M.goma,u0-.3,u1+.3,.92,1,v+d-.06,v+d+.06)}cintasP.push([X(Math.min(u0,u1)),X(Math.max(u0,u1)),Z(v)-.6,Z(v)+.6,z.y,Math.sign(u1-u0)])};const cintasP=[];
  cinta(zA1,232,268,-131.2);cinta(zA1,292,330,-131.2);cinta(zA2,362,426,-131.2);cinta(zB,-210,-150,-130.2);
  /* salas VIP: entrada con letrero y puerta */
  const vip=(z,u,v,dir,n,c='#6b4e16')=>{const o=dir[0]==='v',s=dir[1]==='+'?1:-1;o?z.c(N.mader,u-2.6,u+2.6,0,3.1,v-.2,v+.2):z.c(N.mader,u-.2,u+.2,0,3.1,v-2.6,v+2.6);o?z.s(M.oscuro,u-.9,u+.9,0,2.2,v+s*.21-.02,v+s*.21+.02):z.s(M.oscuro,u+s*.21-.02,u+s*.21+.02,0,2.2,v-.9,v+.9);nom(z,n,o?u:u+s*.26,o?v+s*.26:v,2.65,dir,4,c)};
  vip(zS,168,-122.4,'v-','Centurion Lounge');vip(zA1,200,-120,'v-','VIP LATAM · Avianca');vip(zA1,243,-117.4,'v-','Copa Club');vip(zA1,304,-126.4,'v-','El Dorado Lounge');vip(zD1,-126,160,'u+','VIP Avianca');vip(zD2,-358,199.2,'v-','Amex VIP');zA1.mv(296,318,-119.4,[],4.4);
  zA1.c(M.muro,291.6,318.5,0,4.4,-119.6,-119.2);
  for(let u=214;u<515;u+=24)if(!NODOS.some(n=>Math.abs(n.u-u)<3))columna(u>350?zA2:zA1,u,-136.6,MU,.42);for(let u=-385;u<-150;u+=24)for(const v of [185.4,204.4])if(!NODOS.some(n=>n.s&&Math.abs(n.u-u)<3))columna(zD2,u,v,MU,.42);for(const [u,v] of [[-60,190],[-85,190],[-110,180],[-85,150],[-110,150],[-62,128]])columna(zD1,u,v,MU,.45);
  for(const [u,v] of [[-85,165],[-76,165],[-85,175],[-76,175],[-67,165],[-67,175],[-76,140],[-67,140]]){mesa(zD1,u,v)}
  function mesa(z,u,v){z.cil(M.aluminio,u,v,.05,0,.72,8);z.c(N.mader,u-.5,u+.5,.72,.76,v-.5,v+.5);for(const [a,b] of [[-.95,0],[.95,0],[0,-.95],[0,.95]])z.s(M.silla,u+a-.22,u+a+.22,0,.45,v+b-.22,v+b+.22)}
  pant(zD1,0,-79.8,176,2.6,'v-',2.6,2.6);zD1.c(M.oscuro,-81.2,-78.4,0,3.95,176.05,176.2);pant(zA1,0,226,-117.3,2.5,'v-',2.4,2.4);
  /* tiempo a cada grupo de salas */
  senal(zD1,-140,193,'u+',[{c:[['D',COL.D]],t:'D1–D8 · 3 min'},{c:[['D',COL.D]],t:'D9–D15 · 6 min'}],3.1,4.2);
  /* baños del piso 2 */
  for(const b of BANOS_T)if(b[0]===2)bano(b[1]<-230?zD2:b[1]<-100&&b[3]<0?zB:b[1]>350?zA2:b[1]>195?zA1:b[3]>100?zD1:b[1]>100?zI:zN,...b.slice(1));

  /* =====================  PISO 3, PLAZOLETA  ===================== */
  const zP=zona(P3),R3=[[-107,-40],[-61,-40],[-61,36],[-107,36]];poli('Plazoleta de comidas',P3,R3,HUECOS3);placa(zP,R3,M.piso,0,HUECOS3);placa(zP,R3,N.techo,-.35,HUECOS3,6,true);lugar(P3,-108,-60,-41,47,'Plazoleta de comidas');
  poli('Plazoleta de comidas',P3,[[-107,35.9],[-72,35.9],[-72,47],[-107,47]]);placa(zP,[[-107,35.9],[-72,35.9],[-72,47],[-107,47]],M.piso,0);placa(zP,[[-107,35.9],[-72,35.9],[-72,47],[-107,47]],N.techo,-.35,[],6,true);
  for(const l of LOCALES3)local(zP,l);zP.mu(-104,-40,47,[],3.6);const bd=(a,c,d,e)=>{zP.c(M.vsala,a,c,.05,1.1,d,e);zP.s(M.aluminio,a,c,1.08,1.15,d,e);zP.s(N.fach,a,c,-.45,.05,d-.03,e+.03)};bd(-61.1,-61,-40,-21.2);bd(-61.1,-61,-11.8,36);bd(-67.9,-67.8,-21.2,-11.8);bd(-67.8,-61,-11.9,-11.8);bd(-107,-61,-40,-39.9);bd(-72,-61,35.9,36);bd(-72.1,-72,36,47);bd(-107,-72,46.9,47);
  for(let u=-90;u<-70;u+=4.6)for(let v=-34;v<44;v+=4.6)mesa(zP,u,v);
  ascensor(zP,-73,-37.5,'u+','P',[P2,P3]);pantallaMenu();function pantallaMenu(){pant(zP,0,-61.6,20,3.4,'u-',2.4,2.4);zP.c(M.aluminio,-61.55,-61.45,0,2.2,19.9,20.1)}

  /* =====================  PISO 1, LLEGADAS  ===================== */
  const z1=zona(P1),z1i=zona(P1),z1n=zona(P1),z1f=zona(P1);poli('t1p',P1,T1B);placa(z1f,T1B,M.piso,.02);placa(z1f,T1B,M.cielo,P2-.55,HUECOS2,4.8,true);
  fachada(z1f,T1B,()=>P2-.6,PUERTAS.map(d=>[d.u,d.v,4]));for(const d of PUERTAS)puertaCalle(z1f,d,T1B);
  z1.mv(-113,-106,-66,[],8);z1.mv(-106,-98,-66,[],4.2);z1.mv(-98,44,-66,[],8);z1.mv(56,195,-66,[],8);z1.s(M.muro,44,56,3.2,8,-66.12,-65.88);z1.mu(-46,-66,71,[[0,9],[17,9]],8);
  lugar(P1,-22,195,-66,-49,'Llegadas internacionales');lugar(P1,-46,-21,-50,71,'Llegadas nacionales');lugar(P1,-46,-10,-66,-49,'Hall de llegadas');
  for(let u=6;u<195;u+=14)columna(z1,u,-60.6,8,.5);for(let v=-32;v<70;v+=14)if(Math.abs(v-38)>5)columna(z1n,-36.5,v,8,.5);
  senal(z1,50,-63.6,'v+',[{t:'Salida de pasajeros internacionales'}],3.8,6.4);senal(z1n,-43.6,8.5,'u+',[{t:'Salida de pasajeros nacionales'}],3.8,6.4);
  for(const l of LOCALES_1)local(l[0]<0?z1n:z1,l);pant(z1,1,30,-65.7,4.2,'v+',3.6,3.6);pant(z1n,1,-45.7,24,4.4,'u+',3.4,3.4);
  /* baranda de quienes esperan */
  for(const u of [43,57])z1.c(M.aluminio,u-.05,u+.05,.9,1,-66,-61.5);for(const v of [-5,5,12,22])z1n.c(M.aluminio,-46,-41.5,.9,1,v-.05,v+.05);
  for(let i=0;i<7;i++)persona(P1,58.6+i*1.1-(i%2),-61.8+(i%3)*.5,-Math.PI/2-.3,['m1','f1','f4','m1','f1','m1','f4'][i],['#e4e1da','#2f4a6d','#7a2e34','#3f5f4a','#b98f57','#24282e','#6b5876'][i]);for(let i=0;i<5;i++)persona(P1,-39.6+(i%2)*.6,6.2+i*1.05,-Math.PI/2,['f1','m1','f4','m1','f1'][i],['#cfd4d9','#a9503a','#2f4a6d','#e4e1da','#7a2e34'][i]);
  /* inmigración */
  z1i.mv(20,62,-122,[],8);z1i.mv(150,195,-122,[],8);for(const u of [20,62]){z1i.mu(u,-146.4,-139,[],8);z1i.mu(u,-139,-131.8,[],4.2);z1i.mu(u,-131.8,u===20?-66:-122,[],8)} /* más bajos donde pasa el entrepiso de llegadas */
  z1i.mu(172,-122,-66,[],8);fila(z1i,{eje:'v',en:-122,q0:63,q1:149.8,s:1,g:'IN',t:'mig',n:62,bio:33});z1i.s(M.muro,62,150,3.4,8,-122.1,-121.9);nom(z1i,'Migración Colombia · Inmigración',100,-124,3.6,'v-',10,'#24344f',10);nom(z1i,'Biomig',130,-123.9,2.7,'v-',2.4,'#1457b8');zigzag(z1i,66,146,-139,-128,'v');
  lugar(P1,62,195,-147,-122,'Inmigración');lugar(P1,20,172,-122,-76,'Reclamo de equipaje internacional');lugar(P1,20,172,-76,-66,'Aduana');[36,58,80,102,124].forEach((u,i)=>banda(z1i,u,-97,22,'v',i+1));
  for(const u of [40,60]){z1i.c(N.blanco,u-.7,u+.7,0,1.5,-75,-72);z1i.c(N.cinta,u-.5,u+.5,.6,.72,-79,-68.6);persona(P1,u+1.4,-73,-Math.PI/2,'m1','#1b6b43')}fila(z1i,{eje:'v',en:-67.4,q0:44.2,q1:55.8,s:1,g:'AD',t:'salida',n:3});nom(z1i,'Aduana · DIAN',50,-70.5,3.4,'v-',4.4,'#1b6b43');z1i.mv(20,40,-78,[],0.01);
  /* reclamo nacional */
  lugar(P1,-113,-46,-66,71,'Reclamo de equipaje nacional');[-42,-26,-10,6,22,38].forEach((v,i)=>banda(z1n,-76,v,24,'u',i+6));fila(z1n,{eje:'u',en:-46.6,q0:-4.4,q1:4.4,s:1,g:'SN',t:'salida',n:2});fila(z1n,{eje:'u',en:-46.6,q0:12.6,q1:21.4,s:1,g:'SN',t:'salida',n:2,b:2});
  /* servicios del piso 1 */
  z1.c(N.gris,178,188,0,1.1,-64.6,-64);nom(z1,'Sanidad · Vacunación',183,-65.7,2.6,'v+',4.4,'#1b6b43');persona(P1,183,-65.1,0,'f1','#f4f6f8');nom(z1,'Objetos perdidos',172,-65.7,2.6,'v+',3.4,COL.gris);z1.c(N.gris,169,175,0,1.1,-64.6,-64);persona(P1,172,-65.1,0,'m1','#2f4a6d');nom(z1n,'Guardaequipaje',-45.7,62,2.6,'u+',3.4,COL.gris);z1n.c(N.gris,-44.6,-44,0,1.1,59,65);persona(P1,-45.1,62,Math.PI/2,'m1','#5b2f1a');
  electricaBaranda();function electricaBaranda(){}
  ascensor(z1n,-27,47.5,'u-','N',[P1,P2]);ascensor(z1,84,-55,'v-','I',[P1,P2]);
  for(const b of BANOS_T)if(b[0]===1)bano(b[1]<0?z1n:b[3]<-100?z1i:z1,...b.slice(1));

  /* =====================  ENTREPISO 4.70, PASILLOS DE LLEGADA  ===================== */
  const z4=zona(E1),z4a=zona(E1),z4d=zona(E1);
  const pas=(z,u0,u1,v0,v1,n,cer={})=>{piso(n,E1,u0,u1,v0,v1);z.p(M.piso,u0,u1,v0,v1,0);z.s(M.losa,u0,u1,-.45,-.02,v0,v1);z.p(M.cielo,u0,u1,v0,v1,3.05,4.8,true);
    const g=(m)=>[m];if(cer.v0)z.mv(u0,u1,v0,cer.v0===1?[]:cer.v0,3.05,M.vsala,.05);if(cer.v1)z.mv(u0,u1,v1,cer.v1===1?[]:cer.v1,3.05,M.vsala,.05);if(cer.u0)z.mu(u0,v0,v1,cer.u0===1?[]:cer.u0,3.05,M.vsala,.05);if(cer.u1)z.mu(u1,v0,v1,cer.u1===1?[]:cer.u1,3.05,M.vsala,.05);
    const lu=u1-u0>v1-v0;for(let q=(lu?u0:v0)+4;q<(lu?u1:v1)-1;q+=7){lu?z.p(M.lampara,q,q+1.6,(v0+v1)/2-.15,(v0+v1)/2+.15,3.03,1,true):z.p(M.lampara,(u0+u1)/2-.15,(u0+u1)/2+.15,q,q+1.6,3.03,1,true)}};
  const hu=(q)=>NODOS.filter(q).map(n=>[n.u,3]);
  const nB=n=>n.s===-1&&n.k[0]!=='D'&&n.u<150,nA=n=>n.s===-1&&n.k[0]==='A'&&n.u>150;
  pas(z4,-231.8,150,-139,-131.8,'Pasillo de llegadas internacionales',{v0:[...hu(nB),[143,5]],v1:1});for(const n of NODOS.filter(nB))pas(z4,n.u-1.6,n.u+1.6,n.b-.2,-138.9,'Pasillo de llegadas internacionales',{u0:1,u1:1});
  z4.mu(150,-139,-137.4,[],3.05,M.vsala,.05);z4.mu(150,-133,-131.8,[],3.05,M.vsala,.05);electrica(z4,[150.2,-135.2,E1],[158.6,-135.2,P1],'Escalera a inmigración');
  pas(z4a,178,518,-139,-131.8,'Pasillo de llegadas internacionales',{v0:hu(nA),v1:1,u1:1});for(const n of NODOS.filter(nA))if(n.u>178)pas(z4a,n.u-1.6,n.u+1.6,n.b-.2,-138.9,'Pasillo de llegadas internacionales',{u0:1,u1:1});
  z4a.mu(178,-139,-137.4,[],3.05,M.vsala,.05);z4a.mu(178,-133,-131.8,[],3.05,M.vsala,.05);electrica(z4a,[177.8,-135.2,E1],[169.4,-135.2,P1],'Escalera a inmigración');
  /* A5 queda entre las dos escaleras: su pasillo corto llega a la de B */
  {const n=NODOS.find(n=>n.k==='A5');pas(z4,140,163.6,n.b-.2,-140.6,'Pasillo de llegadas internacionales',{v0:[[162,3]],u1:1,v1:[[143,5]]});pas(z4,140,146,-140.7,-138.9,'Pasillo de llegadas internacionales',{u0:1,u1:1})}
  pas(z4,-231.8,-128,-114,-107.6,'Pasillo de llegadas nacionales',{v0:1,v1:hu(n=>n.k[0]==='C')});for(const n of NODOS.filter(n=>n.k[0]==='C'))pas(z4,n.u-1.6,n.u+1.6,-107.7,n.b+.2,'Pasillo de llegadas nacionales',{u0:1,u1:1});
  pas(z4,-128,-98,-114,-107,'Pasillo de llegadas nacionales',{v0:1,u1:1,v1:[[-102,8]]});z4.mu(-128,-107.6,-107,[],3.05,M.vsala,.05);pas(z4,-106,-98,-107,-62,'Pasillo de llegadas nacionales',{u0:1,u1:1});z4.mv(-106,-104.6,-62,[],3.05,M.vsala,.05);z4.mv(-99.4,-98,-62,[],3.05,M.vsala,.05);electrica(z4,[-102,-62.2,E1],[-102,-53.8,P1],'Escalera a reclamo de equipaje');
  const nD=n=>n.k[0]==='D'&&n.s;pas(z4d,-401.8,-88,191,199,'Pasillo de llegadas del muelle D',{v0:[...hu(n=>nD(n)&&n.s<0),[-92.5,8.6]],v1:hu(n=>nD(n)&&n.s>0),u1:1,u0:[[195,3]]});for(const n of NODOS.filter(nD))n.s<0?pas(z4d,n.u-1.6,n.u+1.6,n.b-.2,191.1,'Pasillo de llegadas del muelle D',{u0:1,u1:1}):pas(z4d,n.u-1.6,n.u+1.6,198.9,n.b+.2,'Pasillo de llegadas del muelle D',{u0:1,u1:1});
  pas(z4d,-97,-88,60,191.1,'Pasillo de llegadas del muelle D',{u0:1,u1:1});z4d.mv(-97,-95.1,60,[],3.05,M.vsala,.05);z4d.mv(-89.9,-88,60,[],3.05,M.vsala,.05);electrica(z4d,[-92.5,59.8,E1],[-92.5,51.4,P1],'Escalera a reclamo de equipaje');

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
    else{O=[-404.4,n.v,P2];piso('Puente de embarque',P2,-406,-400.8,n.v-1.6,n.v+1.6);z.s(M.alfombra,-406,-401.8,P2-.2,P2,n.v-1.7,n.v+1.7)}
    n.o=O;for(const p of n.p){const S=SITIO[p];if(!S)continue;const [nu,nv,r,pu,pv]=S,h=r*Math.PI/180,iz=[Math.sin(h),-Math.cos(h)],C=[pu+iz[0]*1.4,pv+iz[1]*1.4,3.95],D=Math.hypot(C[0]-O[0],C[1]-O[1]);puentes[p]={n,O,C,P:[pu,pv,3.55],D,S,h}}
    /* se dibuja el tubo fijo hasta cerca de cada avión que atiende; varios puestos comparten el tramo de la rotonda */
    const lista=n.p.filter(p=>puentes[p]);for(const p of lista){const q=puentes[p];tubo(z,q.O,q.C,1.15);z.L.muros=null;z.cil(N.fach,q.C[0],q.C[1],1.7,3.7,6.5,14);z.cil(M.aluminio,q.O[0]+(q.C[0]-q.O[0])*.75,q.O[1]+(q.C[1]-q.O[1])*.75,.2,0,4.1,8)}z.cil(N.fach,O[0],O[1],2,O[2]-.4,O[2]+.0,16);z.cil(M.aluminio,O[0],O[1],.35,0,O[2]-.3,10);piso2disco('Puente de embarque',O,s?2.9:1.9);for(const p of lista)piso2disco('Puente de embarque',puentes[p].C,1.5);z.L.muros=muros;
    for(const p of lista){const q=puentes[p];cuesta('Puerta del avión',q.C,q.P,.8,.5)}});
  /* punta del muelle D: galería entre los dos puentes y escalera al pasillo de llegadas del entrepiso */
  {const z=zu[0],n='Galería de llegadas del muelle D';z.L.muros=null;piso(n,P2,-406,-404.6,187.6,205.4);z.s(M.alfombra,-406,-404.6,P2-.2,P2,187.6,205.4);piso(n,P2,-404.8,-402.4,202.3,205.4);cuesta(n,[-403.6,202.4,P2],[-403.6,196.4,E1],.9,.2);piso(n,E1,-404.8,-401,193.4,196.8);z.s(M.alfombra,-404.7,-401.8,E1-.2,E1,193.4,196.8);
    for(let i=0;i<14;i++){const t=(i+.5)/14;z.s(M.goma,-404.5,-402.7,E1+4*(1-t)-.3,E1+4*(1-t),202.4-6*t-.22,202.4-6*t+.22)}z.s(M.vidrio,-406.05,-405.95,P2,P2+2.4,187.6,205.4);z.s(N.fach,-406.1,-402,P2+2.5,P2+2.65,187.6,205.4);z.L.muros=muros;muros.push([X(-404.8),X(-404.6),Z(190.7),Z(202.2),E1,P2+1.2])}
  function piso2disco(n,[u,v,y],r){const x=X(u),z=Z(v);pisos.push({n,x0:x-r,x1:x+r,z0:z-r,z1:z+r,en(a,b){return Math.hypot(a-x,b-z)<r?y:null}})}

  /* =====================  TERMINAL 2  ===================== */
  const z2=zona(P1),z2b=zona(P1),z2m=zona(4.6);poli('t2t',P1,T2);placa(z2,T2,M.piso,.02);placa(z2,T2,N.techo,8.6,[],6,true);
  const B1=[884.8,905.2,-257,-111],B2=[1049.5,1064,-313,-111];for(const [n,b] of [['Terminal 2, puertas H1 a H5',B1],['Terminal 2, puertas G1 a G5',B2]]){piso(n,P1,...b);z2b.p(M.piso,...b,.02);z2b.p(M.cielo,...b,3.9,4.8,true);lugar(P1,...b,n)}
  fachada(z2,T2,()=>8.4,[...PUERTAS2.map(d=>[d.u,d.v,4]),[895,-111.2,19],[1056.8,-111.2,13]]);for(const d of PUERTAS2)puertaCalle(z2,d,T2,1);
  const pg=n=>[n.brazo===1?(n.lado>0?905.2:884.8):1049.5,n.v];const bz=(b,z0)=>{fachada(z2b,[[b[0],b[3]],[b[0],b[2]],[b[1],b[2]],[b[1],b[3]]],()=>3.9,NODOS2.map(n=>[...pg(n),2.6]),(a,c)=>a[1]===b[3]&&c[1]===b[3])};bz(B1);bz(B2);
  z2.mv(829.5,945,-104,[[870,3.4]],4.4);fila(z2,{eje:'v',en:-104,q0:868.4,q1:871.6,s:1,g:'S2',t:'salida',n:1});nom(z2,'Salida',870,-104.2,2.95,'v-',2.6,'#1b8a4b');z2.mv(985,1066,-104,[],4.4);z2.s(M.muro,945,985,3.2,4.4,-104.1,-103.9);z2.mu(945,-104,-84,[],3.4);z2.mu(985,-104,-84,[],3.4);
  fila(z2,{eje:'v',en:-85,q0:945,q1:985,s:-1,g:'T2',t:'lector',n:14});fila(z2,{eje:'v',en:-96.4,q0:945,q1:985,s:-1,g:'T2',t:'filtro',n:9});senal(z2,965,-82.6,'v+',[{c:[['G',COL.T2]],t:'Todas las puertas · filtro de seguridad'}],3.4,8);
  for(const I of ISLAS2){I.pu=[];z2.mv(I.u0,I.u1,-96.4,[],3.4);nom(z2,I.n[0],(I.u0+I.u1)/2,-96.2,2.95,'v+',5,{VE:'#0c8f6e','9R':'#1a4f8b',JA:'#0e2a5c'}[I.k]);for(let u=I.u0+1.5;u<I.u1-1;u+=2.6){z2.c(N.gris,u-.6,u+.6,0,1.1,-94,-93.3);z2.s(N.blanco,u-.65,u+.65,1.1,1.14,-94.05,-93.25);z2.c(M.aluminio,u+.7,u+1.6,0,.3,-94.2,-93.2);if(Math.round(u)%3)persona(P1,u,-95.2,0,Math.round(u)&1?'f1':'m1',{VE:'#0c8f6e','9R':'#1a4f8b',JA:'#c8102e'}[I.k]);I.pu.push([u,-92.2,Math.PI])}puntos.push({t:'check',isla:I.k,t2:1,u:(I.u0+I.u1)/2,v:-91.8,y:P1,r:2.6,larga:'u',l:(I.u1-I.u0)/2,n:I.n[0]});zigzag(z2,I.u0+3,I.u1-3,-88.5,-84.5,'v')}
  bano(z2,836,852,-83,-76,'v+','Baños de la Terminal 2');local(z2,[1000,1012,-103.8,-97,'v+','cafe','Café de la terminal']);
  z2.c(N.azul,902,908,0,1.05,-79.5,-78.8);nom(z2,'ⓘ Información',905,-78.7,2.7,'v+',4.4,'#f2b705');persona(P1,905,-80.4,0,'f1','#f2b705');puntos.push({t:'info',t2:1,u:905,v:-77.2,y:P1,r:2.6});pant(z2,2,920,-69.6,3.4,'v-',3,3);z2.c(M.oscuro,918.4,921.6,0,5,-69.5,-69.3);
  lugar(P1,829,1067,-104,-63,'Hall de la Terminal 2');lugar(P1,945,985,-104,-84,'Filtro de seguridad, Terminal 2');lugar(P1,829,1067,-111.3,-104,'Pasillo a las puertas de la Terminal 2');
  for(let u=842;u<1066;u+=16)if(Math.abs(u-970)>18)columna(z2,u,-88+(u>940?12:0),8.6,.45);
  piso('Plazoleta de la Terminal 2',4.6,1018,1064,-96,-67);z2m.s(M.piso,1018,1064,-.4,0,-96,-67);z2m.p(M.piso,1018,1064,-96,-67,.01);const b2=(a,c,d,e)=>{z2m.c(M.vsala,a,c,.05,1.1,d,e);z2m.s(M.aluminio,a,c,1.08,1.15,d,e)};b2(1018,1018.1,-96,-74.4);b2(1018,1018.1,-69.6,-67);b2(1018,1064,-67.1,-67);b2(1018,1064,-96,-95.9);electrica(z2m,[1009.4,-72,P1],[1017.8,-72,4.6],'Escalera eléctrica');[[1024,1034,-95.6,-88,'v+','cafe','Punto Rápido'],[1036,1048,-95.6,-88,'v+','cafe','Kokoriko T2'],[1050,1062,-95.6,-88,'v+','cafe','Presto T2']].forEach(l=>local(z2m,l,2.9));for(let u=1026;u<1062;u+=5)for(const v of [-82,-77,-72])mesa(z2m,u,v);lugar(4.6,1018,1064,-96,-67,'Plazoleta de comidas de la Terminal 2');
  for(const n of NODOS2){const [u,v]=pg(n),s=n.lado;n.pt=[u,v];piso('Salida a la plataforma',P1,u-1,u+1,v-1.1,v+1.1);bn=n.sil=[];pasos.push({id:'emb:'+n.k,g:n.k,t:'emb',u,v,x:X(u),z:Z(v),y:P1,e:'x',a:2.2,s});puntos.push({t:'emb',nodo:n.k,u:u-s*3,v,y:P1,r:2.8,s});n.pe=[u-s*3,v];n.es=[u-s*(n.brazo===1?10:9),v];n.rot=[u-s*.4,v,s>0?'u-':'u+'];n.z=z2b;z2b.c(N.azul,u-s*2-.3,u-s*2+.3,0,1.05,v+1.3,v+2.3);persona(P1,u-s*1.4,v+1.8,s>0?-Math.PI/2:Math.PI/2,'f1','#24344f');
    n.bl=[];const x0=u-s*5.4;for(const l of [-1,1]){const a=v+l*7;bancas(z2b,Math.min(x0,u-s*2),Math.max(x0,u-s*2),a-4,a+2)}
    /* andén pintado hasta la escalerilla del avión */
    const q=n.f,S=[n.brazo===1?-1:1];}
  /* plataforma junto a los brazos: por ahí se camina al avión */
  piso('Plataforma de la Terminal 2',P1,905.3,955,-320,-112);piso('Plataforma de la Terminal 2',P1,995,1049.4,-320,-112);piso('Plataforma de la Terminal 2',P1,866,884.7,-320,-230);piso('Plataforma de la Terminal 2',P1,866,955,-320,-257.3);

  /* =====================  AFUERA  ===================== */
  const zx=zona(P1),zx2=zona(P2);const AN=[[-26,71],[-10,71],[-10,-18],[-4,-29],[5,-37.4],[12,-39.7],[195.2,-39.7],[195.2,-52],[0,-52],[-26,-30]];
  poli('Andén de llegadas',P1,AN);poli('Andén de salidas',P2,AN);placa(zx,AN,N.anden,.01);placa(zx2,AN,N.anden,-.015);placa(zx2,AN,N.fach,-.6,[],6,true);lugar(P2,-30,196,-50,-36,'Andén de salidas');lugar(P2,-22,-9,-40,72,'Andén de salidas');lugar(P1,-30,196,-50,-36,'Andén de llegadas');lugar(P1,-22,-9,-40,72,'Andén de llegadas');
  const CA=[[-10,90],[4,90],[4,-14],[8,-22],[15,-26],[230,-26],[230,-39.7],[12,-39.7],[5,-37.4],[-4,-29],[-10,-18]];placa(zx,CA,N.asf,.005,[],8);placa(zx2,CA,N.asf,-.03,[],8);placa(zx2,CA,N.fach,-.9,[],6,true);
  for(const z of [zx,zx2]){for(let u=16;u<226;u+=7)z.p(N.blanco,u,u+3,-33,-32.8,z===zx?.02:-.015);for(let v=-12;v<88;v+=7)z.p(N.blanco,-3.1,-2.9,v,v+3,z===zx?.02:-.015)}
  zx2.c(M.vsala,12,230,0,1.1,-26.1,-26);zx2.c(M.vsala,4,4.1,0,1.1,-14,90);for(let u=20;u<228;u+=18)zx.cil(M.col,u,-27.4,.55,0,P2-.9,14);for(let v=0;v<88;v+=18)zx.cil(M.col,2.6,v,.55,0,P2-.9,14);
  const carro=(z,u,v,eje,c,h=1.45,l=4.3)=>{const w=.9,q=(m,a0,a1,y0,y1,b)=>eje==='u'?z.c(m,u+a0,u+a1,y0,y1,v-b,v+b):z.c(m,u-b,u+b,y0,y1,v+a0,v+a1);q(c,-l/2,l/2,.32,h*.62,w);q(M.oscuro,-l*.3,l*.28,h*.62,h,w*.88);for(const a of [-l*.32,l*.32])q(M.goma,a-.32,a+.32,0,.62,w+.02)};
  for(let i=0;i<9;i++)carro(zx,-3+i*6,-36.6+(i<3?6-i*2.4:0),'u',M.raya);for(const u of [96,110,128,150])carro(zx2,u,-37.4,'u',[N.blanco,N.gris,N.rojo,N.azul][Math.round(u)%4]);for(const v of [2,16,30,48,62])carro(zx2,-7.6,v,'v',[N.blanco,N.gris,N.grisc][v%3]);
  const bus=(z,u,v,c,t,n)=>{z.c(c,u-6,u+6,.4,3.1,v-1.25,v+1.25);z.s(M.vidrio,u-5.8,u+5.8,1.5,2.7,v-1.28,v+1.28);z.s(M.oscuro,u-5.7,u+5.7,1.5,2.65,v-1.26,v+1.26);for(const a of [-4,4])z.s(M.goma,u+a-.5,u+a+.5,0,1,v-1.3,v+1.3);nom(z,t,u,v-1.4,2.9,'v-',4.6,n)};
  bus(zx,152,-37.6,N.morado,'Terminal 2 · gratis','#4b2a7b');bus(zx,57,-37.6,N.rojo,'TransMilenio','#a3202c');senal(zx,152,-43,'v-',[{t:'🚌 Bus a la Terminal 2'}],3.2,4.2);senal(zx,4,-44.6,'v-',[{t:'🚕 Taxis'}],3.2,3);senal(zx,43.6,-42.4,'v-',[{t:'Buses y TransMilenio'}],3.2,4);puntos.push({t:'bus',a:'T2',u:152,v:-41.6,y:P1,r:3});
  const AN2=[[829.4,-66],[1066,-66],[1066,-50],[829.4,-50]];poli('Andén de la Terminal 2',P1,AN2);placa(zx,AN2,N.anden,.008);placa(zx,[[820,-50],[1080,-50],[1080,-38],[820,-38]],N.asf,.005,[],8);bus(zx,872,-47.6,N.morado,'Terminal 1 · gratis','#4b2a7b');puntos.push({t:'bus',a:'T1',u:872,v:-52.4,y:P1,r:3});senal(zx,872,-55,'v-',[{t:'🚌 Bus a la Terminal 1'}],3.2,4.2);lugar(P1,829,1067,-63,-49,'Andén de la Terminal 2');
  /* plataforma y terreno alrededor */
  zx.p(M.concreto,-640,1250,-420,430,-.06,7.5);

  /* ---------- rótulo de cada puerta de embarque: se cambia con la hora ---------- */
  const tab={};function ponPuerta(k,tit,sub,col){const n=NODOS.find(n=>n.k===k)||NODOS2.find(n=>n.k===k),kk=tit+'|'+sub;if(!n||tab[k]?.kk===kk)return;let q=tab[k];if(!q){const c=document.createElement('canvas');c.width=384;c.height=160;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;q=tab[k]={c,t};const [u,v,d]=n.rot;q.m=new T.MeshBasicMaterial({map:t,toneMapped:false,side:T.DoubleSide});plano(n.z,q.m,u,v,3.32,d,2.9,1.2)}
    q.kk=kk;const g=q.c.getContext('2d');g.fillStyle=col||'#1457b8';g.fillRect(0,0,384,160);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';const pon=(t,y,h)=>{g.font=`800 ${h}px system-ui,sans-serif`;const w=g.measureText(t).width;if(w>364)g.font=`800 ${h*364/w}px system-ui,sans-serif`;g.fillText(t,192,y)};pon(tit,sub?58:84,82);if(sub)pon(sub,126,34);q.t.needsUpdate=true}
  for(const n of [...NODOS,...NODOS2])ponPuerta(n.k,n.k,'',n.z===z2b?COL.T2:ncol(n.k));

  for(const z of zonas)z.fin();
  /* ---------- aviones de las demás posiciones: solo los más cercanos ---------- */
  const flota=[],mano=new Map();
  function aviones(L,cx,cz){L.sort((a,b)=>Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz));L=L.slice(0,9);const usa=new Set();for(const a of L){const k=a.tipo;let f=flota.find(f=>f.k===k&&f.p===a.p&&!usa.has(f))||flota.find(f=>f.k===k&&!usa.has(f)&&!L.some(b=>b.p===f.p));if(!f){f={k,g:hazAvion(k)};TT.add(f.g);flota.push(f)}usa.add(f);f.p=a.p;f.g.visible=true;f.g.position.set(a.x,0,a.z);f.g.rotation.y=a.g;f.g.userData.ponAero(a.al)}for(const f of flota)if(!usa.has(f)){f.g.visible=false;f.p=null}}

  /* índice de pisos y controles por cuadros de 8 m */
  const ix=new Map(),C8=8;for(const p of pisos)for(let i=Math.floor(p.x0/C8);i<=Math.floor(p.x1/C8);i++)for(let j=Math.floor(p.z0/C8);j<=Math.floor(p.z1/C8);j++){const k=i*4096+j;let l=ix.get(k);if(!l)ix.set(k,l=[]);l.push(p)}
  const ic=new Map();for(const q of pasos){q.X=q.x;for(let i=Math.floor((q.x-2)/4);i<=Math.floor((q.x+2)/4);i++)for(let j=Math.floor((q.z-2)/4);j<=Math.floor((q.z+2)/4);j++){const k=i*4096+j;let l=ic.get(k);if(!l)ic.set(k,l=[]);l.push(q)}}
  const PID={};for(const q of pasos)PID[q.id]=q;
  function mueve(dt){let v=false;for(const p of puertas){if(p.ab!==p.quiere){const d=p.quiere-p.ab;p.ab=Math.abs(d)<.03?p.quiere:p.ab+Math.sign(d)*Math.min(Math.abs(d),dt*2.2);for(const h of p.hojas)h.h.position.x=h.s*(.98+p.ab*.95);v=true}}return v}
  const nomLugar=o=>{const u=U(o.x),v=V(o.z);let m=null;for(const l of lugares)if(Math.abs(l[0]-o.y)<1.6&&u>=l[1]&&u<=l[2]&&v>=l[3]&&v<=l[4]){const a=(l[2]-l[1])*(l[4]-l[3]);if(!m||a<m.a)m={a,n:l[5]}}return m&&m.n};
  /* las paredes del piso 1 llegan hasta la losa del entrepiso: no estorban a quien va por el pasillo de llegadas */
  for(const m of muros)if(m[4]<3&&m[5]>4.6&&m[5]<7&&m[0]<X(530))m[5]=4.6;
  return {TT,zonas,pisos:(x,z)=>ix.get(Math.floor(x/C8)*4096+Math.floor(z/C8)),pasosEn:(x,z)=>ic.get(Math.floor(x/4)*4096+Math.floor(z/4)),PID,pasos,puntos,gente,puertas,pantallas,banos,cintas,cintasP,puentes,ponPuerta,aviones,mueve,nomLugar,COL,ncol,NODOS,NODOS2,ISLAS,ISLAS2}
}
