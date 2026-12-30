/* La línea que se pinta en el piso al caminar: el camino más corto por donde de verdad se puede pisar, entre los dos niveles.
   La red son puntos cada medio metro; se arma a medida que se necesita y se guarda, porque las paredes no se mueven. */
import * as T from 'three';
import {X,Z} from './planta.js';
const P=.5,D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const ASCR=new Set(['OF1','OF2','D','DB','VI','VL','VN','VN2','W','I','N']);
export class Red{
  constructor(M){this.M=M;this.N=new Map()}
  nodo(i,j,y){const h=this.M.suelo(i*P,j*P,y,true);if(h===null)return null;const k=i+','+j+','+Math.round(h*2);let n=this.N.get(k);if(n!==undefined)return n;
    const x=i*P,z=j*P,q=this.M.fijo(x,z,h);n=q===1?null:{k,i,j,x,y:h,z,d:q||null,c:this.M.muro(x,z,h,.6)?1.7:1,v:null};this.N.set(k,n);return n}
  vec(n){if(n.v)return n.v;const V=[],r=D8.map(([a,b])=>this.nodo(n.i+a,n.j+b,n.y));for(let q=0;q<8;q++){const m=r[q];if(!m)continue;const w=this.M.suelo((n.x+m.x)/2,(n.z+m.z)/2,(n.y+m.y)/2,true);if(w===null||Math.abs(w-(n.y+m.y)/2)>.3)continue;/* sin huecos entre los dos puntos */if(q>3){const [a,b]=D8[q];if(!r[a>0?0:1]||!r[b>0?2:3])continue}V.push(m,q>3?P*1.4142:P)}const e=this.at&&this.at.get(n);if(e)V.push(...e);return n.v=V}
  /* controles en diagonal: el paso es angosto y la cuadrícula no lo acierta, así que se cruza por su propio eje (antes, línea, después) */
  ejes(){this.at=new Map();const TR=this.M.E.TR;if(!TR)return;
    /* ascensores que hacen parte del camino (v179): los de las oficinas, las salas VIP, las comidas y el hall. Cambiar de piso cuesta como caminar 25 m */
    const AS={};for(const q of TR.puntos)if(q.t==='asc'&&ASCR.has(q.id))(AS[q.id]=AS[q.id]||[]).push(q);
    const une=(n,m,d)=>{if(n.v)n.v.push(m,d);else{if(!this.at.has(n))this.at.set(n,[]);this.at.get(n).push(m,d)}};
    for(const id in AS){const N=AS[id].map(q=>this.cerca(X(q.u),q.y,Z(q.v)));for(const n of N)for(const m of N)if(n&&m&&n!==m&&Math.abs(n.y-m.y)>1)une(n,m,25+Math.abs(n.y-m.y))}for(const q of TR.pasos){if(Math.abs(q.nx)<.05||Math.abs(q.nz)<.05)continue;const [a,b]=q.t==='mig'?[1.7,q.bio?1.6:4.4]:[1.7,1.7],pt=(d,id)=>{const x=q.x+q.nx*d,z=q.z+q.nz*d;return {k:'e'+q.id+d,i:Math.round(x/P),j:Math.round(z/P),x,y:q.y,z,d:id,c:1,v:null}},A=pt(-a,null),N=pt(0,q.id),B=pt(b,null),g=(d)=>this.cerca(q.x+q.nx*d,q.y,q.z+q.nz*d),ga=g(-a-.35),gb=g(b+.35);if(!ga||!gb)continue;
      const D=(m,n)=>Math.hypot(m.x-n.x,m.z-n.z);A.v=[ga,D(A,ga),N,a];N.v=[A,a,B,b];B.v=[N,b,gb,D(B,gb)];for(const [n,m] of [[ga,A],[gb,B]]){if(n.v)n.v.push(m,D(n,m));else{if(!this.at.has(n))this.at.set(n,[]);this.at.get(n).push(m,D(n,m))}}}}
  /* punto de la red más cercano */
  cerca(x,y,z){let m=null,md=1e9;const a=Math.round(x/P),b=Math.round(z/P);for(let r=0;r<7&&!m;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const n=this.nodo(a+i,b+j,y);if(!n)continue;const d=Math.hypot(n.x-x,n.z-z);if(d<md){md=d;m=n}}return m}
  /* pasa(id) = metros de más por cruzar esa puerta (Infinity: no se cruza). guia = recorrido oficial, que se prefiere */
  busca(de,a,pasa,guia){if(!this.at)this.ejes();const A=this.cerca(...de),metas=a.map(q=>this.cerca(...q)).filter(Boolean);if(!A||!metas.length)return null;const F=new Set(metas),g=new Map([[A,0]]),pr=new Map(),ya=new Set(),H=[[0,A]],bar=guia?this.franja(guia):null,mn=bar?.5:1;
    const h=n=>Math.min(...metas.map(m=>Math.hypot(m.x-n.x,m.z-n.z)+Math.abs(m.y-n.y)))*mn*1.02,mete=(f,n)=>{let i=H.push([f,n])-1;while(i){const p=i-1>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},saca=()=>{const r=H[0],u=H.pop();if(H.length){H[0]=u;let i=0;for(;;){let q=i*2+1;if(q>=H.length)break;if(q+1<H.length&&H[q+1][0]<H[q][0])q++;if(H[q][0]>=H[i][0])break;[H[q],H[i]]=[H[i],H[q]];i=q}}return r};
    while(H.length){const n=saca()[1];if(ya.has(n))continue;ya.add(n);if(F.has(n)){const L=[];for(let q=n;q;q=pr.get(q))L.push(q);return this.alisa(L.reverse())}
      const V=this.vec(n),gn=g.get(n);for(let q=0;q<V.length;q+=2){const m=V[q];if(ya.has(m))continue;let e=0;if(m.d&&m.d!==n.d){e=pasa(m.d);if(e===Infinity)continue}const c=gn+e+V[q+1]*m.c*(bar&&bar.has((m.i>>1)+','+(m.j>>1)+','+(m.y>6.7))?.5:1),o=g.get(m);if(o===undefined||c<o-1e-9){g.set(m,c);pr.set(m,n);mete(c+h(m),m)}}}
    return null}
  franja(L){const S=new Set();for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l)+1;for(let q=0;q<=n;q++){const x=a[0]+(b[0]-a[0])*q/n,z=a[1]+(b[1]-a[1])*q/n,f=(a[2]+(b[2]-a[2])*q/n)>.5;for(const u of [-1,0,1])for(const w of [-1,0,1])S.add((Math.round(x)+u)+','+(Math.round(z)+w)+','+f)}}return S}
  /* quita los quiebres de la cuadrícula donde se puede ir derecho; las puertas quedan anotadas en orden */
  alisa(L){const O=[L[0]],pu=[];for(const n of L)if(n.d&&pu[pu.length-1]!==n.d)pu.push(n.d);let i=0;while(i<L.length-1){let j=Math.min(L.length-1,i+44);for(;j>i+1;j=j-i>8?j-4:j-1)if(this.libre(L[i],L[j]))break;O.push(L[j]);i=j}
    const Q=O.map(n=>[n.x,n.y,n.z]);Q.pu=pu;return Q}
  libre(a,b){const l=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(l/.15),px=(b.z-a.z)/(l||1)*.2,pz=(a.x-b.x)/(l||1)*.2;let y=a.y;for(let i=1;i<n;i++){const k=i/n,x=a.x+(b.x-a.x)*k,z=a.z+(b.z-a.z)*k,h=this.M.suelo(x,z,y,true);if(h===null||Math.abs(h-(a.y+(b.y-a.y)*k))>.1||this.M.muro(x,z,h,.42)||this.M.fijo(x,z,h)===1||this.M.suelo(x+px,z+pz,h,true)===null||this.M.suelo(x-px,z-pz,h,true)===null)return false;y=h}return Math.abs(b.y-y)<.4}
}
/* si la persona está al pie de un ascensor de su línea, el punto de arriba (o de abajo) */
export function porAscensor(L,o){if(L)for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i];if(Math.hypot(a[0]-o.x,a[2]-o.z)>1.3||Math.abs(a[1]-o.y)>.6)return null;if(Math.abs(b[1]-a[1])>2.5&&Math.hypot(b[0]-a[0],b[2]-a[2])<2)return b}return null}
export const largo=L=>{let s=0;for(let i=1;i<L.length;i++)s+=Math.hypot(L[i][0]-L[i-1][0],L[i][2]-L[i-1][2]);return s};
/* recorta la línea desde el punto más cercano a la persona; devuelve cuánto se alejó de ella */
export function recorta(L,o){let m={d:1e9};for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],vx=b[0]-a[0],vz=b[2]-a[2],k=Math.max(0,Math.min(1,((o.x-a[0])*vx+(o.z-a[2])*vz)/(vx*vx+vz*vz||1))),y=a[1]+(b[1]-a[1])*k,d=Math.hypot(a[0]+vx*k-o.x,a[2]+vz*k-o.z)+Math.abs(y-o.y);if(d<m.d-1e-6)m={d,i,p:[a[0]+vx*k,y,a[2]+vz*k]}}
  if(!m.i)return 0;const Q=[m.p,...L.slice(m.i)];L.length=0;L.push(...Q);return m.d}

/* flechas en el piso y rótulos con número que se ven a través de las paredes */
export class Linea{
  constructor(S,max=90){const g=new T.BufferGeometry(),w=.34,p=[[-w,-.3],[0,.12],[0,.42],[-w,0],[w,-.3],[w,0]],t=[[0,1,2],[0,2,3],[4,2,1],[4,5,2]],v=[];for(const q of t)for(const i of q)v.push(p[i][0],0,p[i][1]);g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    this.m=new T.InstancedMesh(g,new T.MeshBasicMaterial({toneMapped:false,side:T.DoubleSide,transparent:true,opacity:.92,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),max);this.m.frustumCulled=false;this.m.renderOrder=3;this.m.count=0;this.max=max;S.add(this.m);this.R=[];this.S=S;this.d=new T.Object3D()}
  pinta(L,col){const m=this.m;m.count=0;if(!L||L.length<2){m.visible=false;return}m.visible=true;m.material.color.set(col);const f=performance.now()*.0011%1;let s=.55+f,n=0,ac=0;const d=this.d;
    for(let i=1;i<L.length&&n<this.max;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<1e-4)continue;const g=Math.atan2(b[0]-a[0],b[2]-a[2]),inc=-Math.atan2(b[1]-a[1],l);while(s<=ac+l&&n<this.max){const k=(s-ac)/l;d.position.set(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k+(Math.abs(inc)>.3?.14:.035),a[2]+(b[2]-a[2])*k);d.rotation.set(inc,g,0,'YXZ');d.updateMatrix();m.setMatrixAt(n++,d.matrix);s+=1}ac+=l}
    m.count=n;m.instanceMatrix.needsUpdate=true}
  /* Q: [texto, x, y, z, color] */
  rotulos(Q){for(let i=0;i<Math.max(Q.length,this.R.length);i++){let s=this.R[i];if(!s){s=this.R[i]=new T.Sprite(new T.SpriteMaterial({depthTest:false,transparent:true,sizeAttenuation:false,toneMapped:false}));s.renderOrder=11;s.center.set(.5,0);this.S.add(s)}const q=Q[i];s.visible=!!q;if(!q)continue;const kk=q[0]+q[4];
      if(s.kk!==kk){s.kk=kk;s.material.map?.dispose();const c=document.createElement('canvas'),g=c.getContext('2d'),F='700 40px system-ui,sans-serif';g.font=F;const w=Math.ceil(g.measureText(q[0]).width)+44;c.width=w;c.height=84;g.font=F;g.fillStyle=q[4];g.beginPath();g.roundRect(3,3,w-6,60,18);g.fill();g.lineWidth=4;g.strokeStyle='#fff';g.stroke();g.beginPath();g.moveTo(w/2-10,64);g.lineTo(w/2+10,64);g.lineTo(w/2,82);g.closePath();g.fillStyle='#fff';g.fill();g.textAlign='center';g.textBaseline='middle';g.fillText(q[0],w/2,35);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;s.material.map=t;s.material.needsUpdate=true;s.r=w/84}
      const e=i?.034:.044;s.scale.set(e*s.r,e,1);s.position.set(q[1],q[2],q[3])}}
}
