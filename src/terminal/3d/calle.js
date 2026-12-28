/* El tráfico de afuera: carros, taxis y buses que llegan por la vía, se arriman al andén, esperan y se van, en los dos pisos de la
   Terminal 1 y frente a la Terminal 2. Se circula con el andén a la derecha. Todo sale de la hora: la cantidad depende de los vuelos, y
   cada vehículo se programa sin tocar a los que ya van en la vía. Cantidades y tiempos de parada: supuestos. */
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {X,Z,K,P2} from './planta.js';
const az=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5453;return x-Math.floor(x)},sua=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
/* borde del andén de cada vía, de donde se entra a donde se sale; y = altura del piso de la vía */
const CURVA=[[13,-51.6],[2,-47.4],[-7,-40],[-12,-30],[-13.4,-20]];
/* Recorrido real (vías de Overture Maps, las mismas de la simulación): se entra por la calle del costado oriental, se da la vuelta frente
   a la terminal y se sale hacia la avenida. Cada punto: [u, v, k, alto]; k = 1 todos los carriles, 0 uno solo (rampas y vías de acceso) */
const LLE=[[993,-10],[871,-10],[824,-14],[796,-21],[766,-32],[739,-45],[710,-50],[677,-50],[640,-45],[534,-40],[487,-35]],SAL=[[213,117],[250,115],[292,119],[417,118],[501,119]];
/* eje de la calle → borde del andén, que va 10,6 m a la derecha de quien maneja; d = carril */
const EJE=10.6,borde=(L,d=0)=>L.map((p,i)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return [p[0]-y/l*(EJE+d),p[1]+x/l*(EJE+d),0,p[2]||0]});
const VIAS=[{y:0,P:[...borde([[1224,-40],[1130,-39.4],[1094,-39]]),[1075,-51.6,1],[826,-51.6,1],...borde([[790,-42],[762,-42],[739,-45],[710,-50],[677,-50],[640,-45],[534,-40],[487,-35],[420,-32],[366,-31],[319,-33]],1.9),[262,-51.6,1],...CURVA,[-13.4,74,1],...borde([[10,113],[40,115],[83,115],[153,115],...SAL],1.9)]},
  {y:P2,P:[...borde(LLE,-1.9),...borde([[459,-39.2,.13],[431,-44,.25],[374,-42,.68],[318,-40,1]]),[262,-51.6,1,1],...CURVA.map(p=>[...p,1,1]),[-13.4,74,1,1],...borde([[14,106,1],[36,107,1],[95,107,.68],[155,107.2,.34],[190,112,.1]]),...borde(SAL,-1.9)]}];
const PASO=1;
function traza(V){const P=V.P.map(p=>[p[0],p[1],p[2]??1,p[3]??(V.y?1:0)]),R=[];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/PASO));for(let k=0;k<n;k++){const m=a.map((x,j)=>x+(b[j]-x)*k/n);R.push(m)}}R.push(P[P.length-1]);
  for(let q=0;q<2;q++){const C=[[0,0,0,0]];for(const p of R){const c=C[C.length-1];C.push(c.map((x,j)=>x+p[j]))}const w=7;for(let i=0;i<R.length;i++){const m=Math.min(w,i,R.length-1-i),a=C[i-m],b=C[i+m+1];R[i]=b.map((x,j)=>(x-a[j])/(2*m+1))}}
  V.S=[0];for(let i=1;i<R.length;i++)V.S.push(V.S[i-1]+Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]));V.R=R;V.L=V.S[V.S.length-1];
  V.N=R.map((p,i)=>{const a=R[Math.max(0,i-2)],b=R[Math.min(R.length-1,i+2)],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return [y/l,-x/l]});/* hacia la calle: a la izquierda de quien maneja */
  /* ancho = 1: para dibujar la calle, que en un solo carril mide 7 m */
  V.en=(s,o,r,ancho)=>{let a=0,b=V.S.length-1;while(b-a>1){const m=a+b>>1;V.S[m]<=s?a=m:b=m}const k=(s-V.S[a])/(V.S[b]-V.S[a]||1),p=R[a],q=R[b],n=V.N[a],w=V.N[b],kc=r.k=p[2]+(q[2]-p[2])*k;o=EJE+(o-EJE)*(ancho?Math.max(kc,.36):kc);r.nx=n[0]+(w[0]-n[0])*k;r.nv=n[1]+(w[1]-n[1])*k;r.u=p[0]+(q[0]-p[0])*k+r.nx*o;r.v=p[1]+(q[1]-p[1])*k+r.nv*o;r.y=V.y*(p[3]+(q[3]-p[3])*k);return r};
  V.cerca=(u,v)=>{let m=1e9,s=0;for(let i=0;i<R.length;i++){const d=(R[i][0]-u)**2+(R[i][1]-v)**2;if(d<m){m=d;s=V.S[i]}}return s};
  V.K0=V.S[R.findIndex(p=>p[2]>.02)]; /* de aquí para atrás todos van por un carril */V.K1=V.S[R.findLastIndex(p=>p[2]>.02)];V.H0=V.S[R.findIndex(p=>p[3]>.03)]??0;V.H1=V.S[R.findLastIndex(p=>p[3]>.03)]??V.L;V.KS=[];{let j=0;for(let s=0;s<=V.L+1;s++){while(j<V.S.length-1&&V.S[j]<s)j++;V.KS.push(R[j][2])}}V.U=s=>V.KS[s|0]<.97}
for(const V of VIAS)traza(V);
export {VIAS};
/* carriles, en metros desde el andén: parada, el de al lado y el rápido, del otro lado del separador */
const O1=2.3,O2=6.2,O3=15,VC=9.5,FR=1.9,AC=1.5,LAR={carro:4.4,suv:4.7,taxi:4.3,bus:11.6,van:5.4},ANC={bus:2.5,van:2};
const CRUCES=[167,129.2,92.6,55.4]; /* pasos de cebra */
/* puestos de parada: [vía, tipo, s, corrimiento] */
const PUESTOS=[[],[]];
{const pon=(k,t,u,v,o=O1)=>PUESTOS[k].push({t,s:VIAS[k].cerca(u,v),o,L:[]});
  for(let u=190;u>=22;u-=7.6){if(CRUCES.some(c=>Math.abs(c-u)<7))continue;if(!(u>78&&u<83)&&!(u>108&&u<113))pon(1,'carro',u,-51.6);if(u<48)pon(0,'taxi',u,-51.6);else if(u<150&&!(u>78&&u<83))pon(0,'carro',u,-51.6)}
  for(let v=-12;v<68;v+=7.6)pon(1,'carro',-13.4,v);for(let v=-12;v<32;v+=7.4)pon(0,'taxi',-13.4,v);
  pon(0,'t2',-13.4,52);pon(0,'sitp',178,-51.6);pon(0,'t1',853,-51.6);for(const u of [1046,1036,1026,1010,1000,990,940,930,920,884,875])pon(0,'c2',u,-51.6)}
/* tiempo que gasta desde que entra a la vía hasta que se arrima, y al revés */
const DF=VC*VC/2/FR,DA=VC*VC/2/AC;
/* dónde va a la hora t (segundos): s y corrimiento. c = {t0, pu, d (parada)} */
function donde(c,t,r){let x=t-c.t0;if(x<0)return false;const S=c.pu?c.pu.s:0,L=VIAS[c.k].L;if(!c.pu){r.s=x*VC;r.o=O3;r.f=0;return r.s<L}
  const a=(S-DF)/VC;if(x<a){r.s=x*VC;r.o=O2;r.f=0}else if(x<a+VC/FR){x-=a;r.s=S-DF+VC*x-FR*x*x/2;r.f=1}else if(x<a+VC/FR+c.d){r.s=S;r.f=2}else{x-=a+VC/FR+c.d;if(x<VC/AC){r.s=S+AC*x*x/2;r.f=3}else{r.s=S+DA+(x-VC/AC)*VC;r.f=0}}
  const q=r.s-S;r.o=q<=0?c.pu.o+(O2-c.pu.o)*sua((-q-2.5)/17):c.pu.o+(O2-c.pu.o)*sua((q-2.5)/17);return r.s<L}
const llegaA=c=>c.t0+(c.pu.s-DF)/VC+VC/FR;
export class Calle{
  constructor(){this.H=new Map();this.L=[[],[]];this.dem=null;this.ver=-1}
  /* carros por hora en cada piso, según los vuelos que salen o llegan */
  pon(VU){if(this.ver===VU.ver)return;this.ver=VU.ver;const s=Array(26).fill(0),l=Array(26).fill(0),s2=Array(26).fill(0);for(const v of VU.V){const p=v.ancho?2:1;if(v.llega){const h=Math.floor((v.ini+35)/60);if(h<26)(v.t2?s2:l)[h]+=v.t2?p*.6:p}else{const h=Math.floor((v.fin-(v.a.tipo==='int'?170:110))/60);if(h>=0)(v.t2?s2:s)[h]+=v.t2?p*.6:p}}
    this.dem=[l,s,s2];this.H.clear();this.L=[[],[]];for(const V of PUESTOS)for(const p of V)p.L=[]}
  /* programa una hora. Los vecinos ya programados se respetan */
  hora(h){if(this.H.has(h)||h<-1||h>24)return;this.H.set(h,1);const hh=(h+24)%24;
    for(const k of [0,1]){const R=[],J=(t,x)=>R.push({t,...x}),pu=PUESTOS[k],D=this.dem[k?1:0][hh],n=Math.round(Math.min(k?230:130,26+D*(k?9:6)));
      for(let i=0;i<n;i++){const q=az(h*7+k*3,i),w=az(h*11+k,i+.5);J((h+(i+q*.8)/n)*3600,{t_:'carro',m:w<.45?'carro':w<.8?'suv':w<.9?'van':'taxi',d:(k?55:70)+90*az(i,h+k)})}
      const pas=Math.round(20+n*.25);for(let i=0;i<pas;i++)J((h+(i+az(h,i*3+k)*.8)/pas)*3600,{t_:0,m:az(i,h*5+k)<.3?'taxi':az(i,h+9)<.5?'suv':'carro'});
      if(!k){const tx=Math.round(Math.min(110,18+D*5));for(let i=0;i<tx;i++)J((h+(i+az(h+3,i))/tx)*3600,{t_:'taxi',m:'taxi',d:120+170*az(i,h*2)});
        if(hh>=5&&hh<=22)for(let q=0;q<4;q++){J(h*3600+q*900,{t_:'t2',m:'bus',b:0,d:240,fijo:1});J(h*3600+q*900+420,{t_:'t1',m:'bus',b:1,d:240,fijo:1})}
        if(hh>=4&&hh<=22)for(let q=0;q<7;q++)J(h*3600+q*514+90,{t_:'sitp',m:'bus',b:2,d:70,fijo:1});
        const c2=Math.round(6+this.dem[2][hh]*5);for(let i=0;i<c2;i++)J((h+(i+az(h+5,i))/c2)*3600,{t_:'c2',m:az(i,h)<.35?'taxi':az(i,h+2)<.5?'carro':'suv',d:60+70*az(i,h+6)})}
      R.sort((a,b)=>(b.fijo||0)-(a.fijo||0)||a.t-b.t);
      for(const x of R){const c={k,m:x.m,b:x.b,d:Math.round(x.d||0),pu:null,id:this.sig=(this.sig||0)+1,col:az(this.sig,3)};const La=LAR[c.m];
        for(let z=0,ok=0;z<(x.fijo?60:26)&&!ok;z++){const lle=x.t+z*(x.fijo?4:5);if(x.t_){const P=pu.filter(p=>p.t===x.t_),i0=Math.floor(az(c.id,z)*P.length);let p=null;for(let i=0;i<P.length&&!p;i++){const q=P[(i+i0)%P.length];if(!q.L.some(e=>e[0]<lle+c.d+14&&e[1]>lle-14))p=q}if(!p)continue;c.pu=p;c.t0=lle-((p.s-DF)/VC+VC/FR)}else{c.pu=null;c.t0=lle-VIAS[k].L/2/VC}
          ok=this.cabe(c);if(ok){if(c.pu)c.pu.L.push([lle,lle+c.d]);this.L[k].push(c)}}}
      this.L[k].sort((a,b)=>a.t0-b.t0)}}
  /* tabla de por dónde va, cada medio segundo */
  tabla(c){if(c.tb)return c.tb;const r={},S=[],O=[];const i0=Math.ceil(c.t0*2);for(let i=i0;donde(c,i/2,r);i++){S.push(r.s);O.push(r.o)}c.i0=i0;c.i1=i0+S.length;c.w=ANC[c.m]||1.85;c.l=LAR[c.m];return c.tb={S,O}}
  cabe(c){c.tb=null;const a=this.tabla(c),W=[];for(const e of this.L[c.k]){if(e.i1<c.i0||e.i0>c.i1)continue;W.push(e)}
    for(const e of W){const b=e.tb,G=(c.l+e.l)/2,A=(c.w+e.w)/2+.45;for(let i=Math.max(c.i0,e.i0),n=Math.min(c.i1,e.i1);i<n;i++){const x=i-c.i0,y=i-e.i0,d=Math.abs(a.S[x]-b.S[y]);if(d>G+26){i+=Math.floor((d-G-14)/VC);continue}const v=x?(a.S[x]-a.S[x-1])*2:0;if(d<G+1+v*.75&&(Math.abs(a.O[x]-b.O[y])<A||VIAS[c.k].U(a.S[x])))return false}}
    return true}
  /* los que van en la vía a la hora t (minutos) */
  en(t){const h=Math.floor(t/60),R=[];for(const q of [h,h-1,h+1])this.hora(q);const s=t*60,r={};for(const k of [0,1])for(const c of this.L[k]){if(c.t0>s)break;if(c.i1/2<s)continue;if(!donde(c,s,r))continue;const p=VIAS[k].en(r.s,r.o,{}),q=VIAS[k].en(Math.min(VIAS[k].L,r.s+1.2),(donde(c,s+.13,r),r.o),{});let g=Math.atan2(X(q.u)-X(p.u),Z(q.v)-Z(p.v));donde(c,s,r);const n=Math.atan2(X(0)+p.nv*0,1);p.f=r.f;p.o=r.o;p.s=r.s;if(r.f===2){const w=VIAS[k].en(r.s+2,r.o,{});g=Math.atan2(X(w.u)-X(p.u),Z(w.v)-Z(p.v))}p.g=g;p.p=Math.atan2(q.y-p.y,Math.hypot(q.u-p.u,q.v-p.v))*(r.f===2?0:1);p.c=c;p.k=k;R.push(p)}return R}
  /* minutos que faltan para el próximo bus gratis (0 = hay uno parado) */
  bus(t,cual){const h=Math.floor(t/60);for(const q of [h,h+1])this.hora(q);let m=null;for(const c of this.L[0]){if(!c.pu||c.pu.t!==cual)continue;const a=llegaA(c)/60,b=a+c.d/60;if(b<t+.3)continue;if(m===null||a<m)m=a}return m===null||m-t>40?null:Math.max(0,m-t)}
}
/* ---- dibujo ---- */
const color=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),q=new T.Color(c);for(let i=0;i<n;i++){a[i*3]=q.r;a[i*3+1]=q.g;a[i*3+2]=q.b}g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g};
/* carrocería: el perfil visto de lado, estirado a lo ancho y más angosto arriba */
const perfil=(P,w,ang=0,y0=.7)=>{const s=new T.Shape(P.map(p=>new T.Vector2(p[0],p[1]))),g=new T.ExtrudeGeometry(s,{depth:w-.12,bevelEnabled:true,bevelSize:.05,bevelThickness:.06,bevelSegments:2,curveSegments:4});g.translate(0,0,-(w-.12)/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>y0)p.setZ(i,p.getZ(i)*(1-ang*(y-y0)))}g.computeVertexNormals();g.rotateY(-Math.PI/2);return g};
const FORMA={
  carro:{h:1.45,car:[[-2.12,.3],[2.1,.3],[2.18,.55],[2.1,.78],[1.15,.92],[-1.5,.95],[-2.08,.9],[-2.18,.6]],vid:[[1.2,.9],[.45,1.36],[-.75,1.4],[-1.55,.93]],r:[1.32,-1.3]},
  taxi:{h:1.5,car:[[-1.98,.3],[1.98,.3],[2.08,.55],[2,.82],[1.2,.98],[-1.75,1],[-2,.92],[-2.06,.6]],vid:[[1.25,.96],[.6,1.44],[-1.1,1.48],[-1.72,.98]],r:[1.24,-1.22]},
  suv:{h:1.72,car:[[-2.2,.36],[2.2,.36],[2.3,.65],[2.22,.98],[1.25,1.12],[-2.1,1.14],[-2.24,.95],[-2.3,.62]],vid:[[1.3,1.1],[.7,1.62],[-1.75,1.66],[-2.08,1.12]],r:[1.4,-1.38]},
  van:{h:2.1,car:[[-2.6,.34],[2.5,.34],[2.66,.7],[2.5,1.05],[2.1,1.2],[-2.55,1.22],[-2.64,.8]],vid:[[2.15,1.18],[1.45,1.96],[-2.35,2.02],[-2.52,1.2]],r:[1.7,-1.6]}};
export function creaCalle(TR,lienzo){
  const TOPE=window.__anfitrion?180:60;
  const G=new T.Group();TR.TT.add(G);const C=new Calle();TR.CL=C;const mp=new T.MeshStandardMaterial({roughness:.28,metalness:.25}),mo=new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.1}),luzD=new T.MeshBasicMaterial({color:'#fff',toneMapped:false}),luzT=new T.MeshBasicMaterial({color:'#f00',toneMapped:false});
  const I=(g,m,n)=>{const x=new T.InstancedMesh(g,m,n);x.frustumCulled=false;x.count=0;x.castShadow=true;G.add(x);return x},M={};
  for(const k in FORMA){const f=FORMA[k],w=ANC[k]||1.84,ot=[color(perfil(f.vid,w-.1,.2,1),'#161c23')];/* techo del mismo color del carro */
    const te=perfil([[f.vid[1][0]-.08,f.vid[1][1]-.02],[f.vid[1][0]-.14,f.vid[1][1]+.04],[f.vid[2][0]+.1,f.vid[2][1]+.05],[f.vid[2][0]+.02,f.vid[2][1]-.02]],w-.24,.2,1);
    for(const z of f.r)for(const s of [-1,1]){const c=new T.CylinderGeometry(.33,.33,.22,14);c.rotateZ(Math.PI/2);c.translate(s*(w/2-.1),.33,z);ot.push(color(c,'#15171a'));const d=new T.CylinderGeometry(.19,.19,.235,10);d.rotateZ(Math.PI/2);d.translate(s*(w/2-.1),.33,z);ot.push(color(d,'#aab0b6'))}
    const cj=(a,b,c,x,y,z,q)=>{const g=new T.BoxGeometry(a,b,c);g.translate(x,y,z);return color(g,q)},L=LAR[k]/2;ot.push(cj(w-.3,.16,.05,0,.45,L-.02,'#23272c'),cj(.52,.12,.03,0,.52,-L+.0,'#e8c21b'),cj(.52,.12,.03,0,.4,L+.01,'#e8c21b'));for(const s of [-1,1])ot.push(cj(.16,.12,.1,s*(w/2+.06),f.vid[0][1]+.08,f.vid[0][0]-.25,'#20242a'));if(k==='taxi')ot.push(cj(.7,.16,.24,0,f.h+.1,-.1,'#f6f3e6'));
    const pa=mergeGeometries([color(perfil(f.car,w),'#fff'),color(te,'#fff')]);pa.deleteAttribute('color');M[k]=[I(pa,mp,TOPE),I(mergeGeometries(ot),mo,TOPE)]}
  const far=(z,y,s)=>{const L=[];for(const q of [-1,1]){const g=new T.BoxGeometry(.34,.13,.04);g.translate(q*s,y,z);L.push(g)}return mergeGeometries(L)};
  const FD=I(far(0,0,.62),luzD,TOPE*2),FT=I(far(0,0,.66),luzT,TOPE*2);
  const hz=new T.PlaneGeometry(4.2,12);hz.rotateX(-Math.PI/2);const mh=new T.MeshBasicMaterial({map:lienzo(64,128,(g,w,h)=>{const q=g.createRadialGradient(w/2,h*.78,4,w/2,h*.6,h*.6);q.addColorStop(0,'rgba(255,240,205,1)');q.addColorStop(1,'rgba(255,240,205,0)');g.scale(1,1);g.fillStyle=q;g.fillRect(0,0,w,h)}),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0});const HZ=I(hz,mh,140);HZ.castShadow=false;HZ.renderOrder=1;
  /* buses: dos de cada uno */
  const BUS=[['Terminal 2 · gratis','#4b2a7b'],['Terminal 1 · gratis','#4b2a7b'],['TransMilenio · SITP','#a3202c']].map(([t,c],b)=>Array.from({length:b===2?4:3},()=>{const g=new T.Group(),L=[],q=(a,h,l,x,y,z,k)=>{const m=new T.BoxGeometry(a,h,l);m.translate(x,y,z);L.push(color(m,k))};q(2.5,1.1,11.6,0,.95,0,c);q(2.46,1.3,11.5,0,2.1,0,'#1a2129');q(2.5,.45,11.6,0,2.95,0,c);for(const z of [-5.4,-3.4,-1.2,1,3.2,5.5])for(const s of [-1,1])q(.06,1.3,.12,s*1.235,2.1,z,c);for(const z of [-3.6,3.8])for(const s of [-1,1]){const r=new T.CylinderGeometry(.5,.5,.3,16);r.rotateZ(Math.PI/2);r.translate(s*1.12,.5,z);L.push(color(r,'#15171a'))}for(const z of [4.7,.4])q(.05,2.05,1.15,1.27,1.5,z,'#39434f');q(2,.6,.06,0,2.95,5.8,'#0c1016');q(1.6,.5,1.4,0,3.35,-2,'#d9dde0');
      g.add(new T.Mesh(mergeGeometries(L),mo));const m=new T.MeshBasicMaterial({map:lienzo(512,64,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='800 44px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h/2+3)}),toneMapped:false});for(const s of [-1,1]){const p=new T.Mesh(new T.PlaneGeometry(4.6,.58),m);p.position.set(s*1.262,1.0,0);p.rotation.y=s*Math.PI/2;g.add(p)}const p=new T.Mesh(new T.PlaneGeometry(1.9,.3),m);p.position.set(0,2.96,5.84);g.add(p);g.visible=false;G.add(g);return g}));
  const mm=new T.Matrix4(),LEJ=window.__anfitrion?1e5:620,e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),p3=new T.Vector3(),un=new T.Vector3(1,1,1),cc=new T.Color(),COL=['#eceeef','#d9dcde','#b9bec3','#8b9197','#3c4146','#17191c','#17191c','#7a1f26','#1f3d63','#eceeef','#5e6469','#8c7a5a'];
  let ult=[];
  function pinta(VU,t,cam,d){C.pon(VU);const L=ult=C.en(t),n=1-d;luzD.color.setRGB(1,.97,.88).multiplyScalar(.75+1.5*n);luzT.color.setRGB(.55+.9*n,.03,.02);mh.opacity=.34*n;for(const x of G.children)if(x.isInstancedMesh)x.count=0;const nb=[0,0,0];for(const B of BUS)for(const g of B)g.visible=false;
    for(const a of L){const x=X(a.u),z=Z(a.v),D=Math.hypot(x-cam.position.x,z-cam.position.z);if(D>LEJ)continue;const c=a.c;e.set(-a.p,a.g,0);q.setFromEuler(e);p3.set(x,a.y+.02,z);mm.compose(p3,q,un);
      if(c.m==='bus'){const g=BUS[c.b][nb[c.b]++];if(g){g.visible=true;g.position.copy(p3);g.quaternion.copy(q)}}
      else{const [A,B]=M[c.m],i=A.count;if(i>=TOPE)continue;A.setMatrixAt(i,mm);A.setColorAt(i,cc.set(c.m==='taxi'?'#f3b600':COL[Math.floor(c.col*COL.length)]));B.setMatrixAt(i,mm);A.count=B.count=i+1}
      const l=LAR[c.m]/2,y=c.m==='bus'?.8:c.m==='suv'||c.m==='van'?.82:.68,f=(I,dz,dy)=>{if(I.count>=TOPE*2)return;const v=new T.Vector3(0,dy,dz).applyQuaternion(q).add(p3);mm.compose(v,q,un);I.setMatrixAt(I.count++,mm)};f(FD,l+.03,y);f(FT,-l-.03,y+.08);if(n>.05&&a.f!==2)f(HZ,l+6.2,.06)}
    for(const x of G.children)if(x.isInstancedMesh){x.instanceMatrix.needsUpdate=true;if(x.instanceColor)x.instanceColor.needsUpdate=true}}
  return {pinta,C,VIAS,PUESTOS,get ult(){return ult}}}
