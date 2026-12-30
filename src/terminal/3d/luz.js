/* Alturas y luz de la terminal. El techo no es plano: el del salón sube hacia la calle y el de los muelles sube hacia el vidrio de la
   plataforma. El piso brillante refleja las lámparas del techo, tiene sombra al pie de muros y muebles, y se aclara cerca del vidrio de
   día. Alturas supuestas a partir de fotos: no hay plano público con medidas. */
import * as T from 'three';
import {U,V,X,Z,K,P2,T1,T1B,T2,TECHO} from './planta.js';
const sua=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
const dSeg=(L,u,v,cerr)=>{let m=1e9;for(let i=cerr?0:1;i<L.length;i++){const a=L[(i||L.length)-1],b=L[i],x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y||1,k=Math.max(0,Math.min(1,((u-a[0])*x+(v-a[1])*y)/l)),d=Math.hypot(u-a[0]-x*k,v-a[1]-y*k);if(d<m)m=d}return m};
const dentro=(P,u,v)=>{let d=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(a[1]>v!==b[1]>v&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])d=!d}return d};
const CALLE=[[-12,73],[-12,-22],[-10.6,-32],[-5.4,-41.4],[3,-48],[13,-51],[196.5,-51]];
export const ALTO=10.4;
/* v179: sobre las oficinas de los pisos 3 y 4 la cubierta va más alta (supuesto: tiene que caber el piso 4) */
const ofi=(u,v)=>3.6*sua((u-8)/24)*sua((-90-v)/19)*(.35+.65*sua((v+147)/14));
/* cuánto sube o baja el techo en cada punto, sobre la altura con la que se dibujó */
const memo=new Map();
export function sube(u,v){const k=Math.round(u*5)*20000+Math.round(v*5);let r=memo.get(k);if(r)return r;
  if(u>700)r=[1.3*(1-Math.min(1,Math.abs(v+86.5)/24))-.3,0];
  else if(dentro(TECHO,u,v)||dSeg(TECHO,u,v,1)<.6||dSeg(CALLE,u,v)<17&&v<75&&v>-68.5&&u<197&&u>-24)r=[12.4-3.8*sua(dSeg(CALLE,u,v)/62)-ALTO+ofi(u,v),0];
  else{const dv=u>195&&v<0?Math.max(0,v+147.2+(u-195)*.0087):dSeg(T1,u,v,1);/* en el muelle A sube solo hacia los aviones: el otro costado queda detrás del muro */let f=2.7*Math.max(0,1-dv/14)*sua(dSeg(TECHO,u,v,1)/10);if(v<0&&u<-140)f*=sua((u+231.8)/14);if(u>-84&&v>0)f*=sua((v-158)/8);r=[0,f]}
  memo.set(k,r);return r}
const alza=(y,u,v)=>{const [s,m]=sube(u,v);return u>700?(y>6.4?s:0):s?(y>6.4?s*Math.min(1,(y-6.4)/4):0):y>4.25?m:0};
export const alzaP=alza;
/* dobla una malla ya armada; parte los triángulos largos donde el techo cambia de altura */
export function pandea(g,aUV){const P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.uv.array,nt=P.length/9,p=[],n=[],c=[];let toca=false;
  for(let i=1;i<P.length;i+=3)if(P[i]>4.25){toca=true;break}if(!toca)return g;
  const dy=(q)=>{const [u,v]=aUV(q[0],q[2]);return alza(q[1],u,v)};
  const med=(a,b)=>a.map((x,i)=>(x+b[i])/2);
  /* cada borde decide solo si se parte: así los dos triángulos que lo comparten quedan iguales y no se abren rendijas */
  const parte=(q,w)=>{const l=Math.hypot(q[0]-w[0],q[2]-w[2]);if(l<1.6)return null;const M=med(q,w);return Math.abs(dy(M)-(dy(q)+dy(w))/2)+(l>26?l:0)>.05?M:null};
  const pon=(a,b,d,r)=>{const A=r<18?parte(a,b):null,B=r<18?parte(b,d):null,D=r<18?parte(d,a):null,k=(A?1:0)+(B?1:0)+(D?1:0);r++;
    if(k===3){pon(a,A,D,r);pon(A,b,B,r);pon(D,B,d,r);pon(A,B,D,r);return}
    if(k===2){if(!D){pon(A,b,B,r);pon(a,A,B,r);pon(a,B,d,r)}else if(!A){pon(B,d,D,r);pon(b,B,D,r);pon(b,D,a,r)}else{pon(D,a,A,r);pon(d,D,A,r);pon(d,A,b,r)}return}
    if(k===1){if(A){pon(a,A,d,r);pon(A,b,d,r)}else if(B){pon(b,B,a,r);pon(B,d,a,r)}else{pon(d,D,b,r);pon(D,a,b,r)}return}
    for(const q of [a,b,d]){p.push(q[0],q[1]+dy(q),q[2]);n.push(q[3],q[4],q[5]);c.push(q[6],q[7])}};
  const el=i=>[P[i*3],P[i*3+1],P[i*3+2],N[i*3],N[i*3+1],N[i*3+2],C[i*2],C[i*2+1]];
  for(let t=0;t<nt;t++){const a=el(t*3),b=el(t*3+1),d=el(t*3+2);if(a[1]>4.25||b[1]>4.25||d[1]>4.25)pon(a,b,d,0);else for(const q of [a,b,d]){p.push(q[0],q[1],q[2]);n.push(q[3],q[4],q[5]);c.push(q[6],q[7])}}
  const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(p,3));r.setAttribute('normal',new T.Float32BufferAttribute(n,3));r.setAttribute('uv',new T.Float32BufferAttribute(c,2));g.dispose();return r}

/* ---- luz ---- */
const vacia=()=>{const t=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);t.needsUpdate=true;return t};
export const UL={uDia:{value:1},uSom:{value:vacia()},uSom2:{value:vacia()}};
const R1=[-404,522,-152,217],R2=[826,1070,-114,-60];
const COMUN=`uniform float uDia;uniform sampler2D uSom,uSom2;varying vec3 vMun;
float luces(vec2 p,float e,float s){p/=e;s/=e;vec2 a=fract(p-vec2(.125,.875)+.5)-.5,b=fract(p-vec2(.625,.625)+.5)-.5,c=fract(p-vec2(.375,.125)+.5)-.5;float k=.5/(s*s);return exp(-dot(a,a)*k)+exp(-dot(b,b)*k)+exp(-dot(c,c)*k);}
vec2 aUV(){return vMun.xz*${(1/K).toFixed(4)}-vec2(396.6,123.3);}
`;
const inyecta=(m,color,luz)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,UL);s.vertexShader='varying vec3 vMun;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMun=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=COMUN+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+color).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+luz).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+(/luces/.test(luz)?'reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=.3;':''))};m.customProgramCacheKey=()=>color.length+'|'+luz.length;m.needsUpdate=true;return m};
/* piso pulido: refleja las lámparas del techo de cada zona */
export const pisoBrillante=m=>inyecta(m,`vec2 w=aUV();vec3 so=w.x>700.?texture2D(uSom2,vec2((w.x-${R2[0]}.)/${R2[1]-R2[0]}.,(w.y+${-R2[2]}.)/${R2[3]-R2[2]}.)).rgb:texture2D(uSom,vec2((w.x+${-R1[0]}.)/${R1[1]-R1[0]}.,(w.y+${-R1[2]}.)/${R1[3]-R1[2]}.)).rgb;
  float y0=vMun.y,sm=abs(y0-8.7)<.3?so.r:abs(y0)<.3?so.g:w.x>700.&&abs(y0-4.6)<.3?so.r:0.;float vt=abs(y0-8.7)<.3||abs(y0)<.3?so.b:0.;diffuseColor.rgb*=1.-.62*sm;`,
 `{float h=4.4,e=4.8;if(w.x>700.){if(y0<1.){h=8.6;e=7.2;}}else if(y0<1.){if(w.x<-41.||(w.x>21.&&w.y<-79.8))h=5.2;else{h=8.;e=7.2;}}else if(y0<6.){h=3.1;}else if(y0<9.5&&w.x>-108.&&w.x<196.&&w.y<71.&&w.y>-111.){h=9.2;e=7.2;}
  float ar=smoothstep(12.,34.,cameraPosition.y-vMun.y);vec3 q=normalize(cameraPosition-vMun);if(q.y>.012){float D=h/q.y,s=.3+.034*D;float F=.03+.42*pow(1.-q.y,4.);totalEmissiveRadiance+=vec3(1.,.94,.84)*luces(vMun.xz-q.xz/q.y*h,e,s)*min(1.,.06/(s*s))*F*exp(-D/60.)*(6.5-1.*uDia)*(1.-ar);} /* ar: visto desde arriba, sin techo, la luz se ve pareja */
  totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.92,.8)*mix(luces(vMun.xz,e,2.5)*.21,2.6,ar)*(.13-.08*uDia)*(1.-sm)+vec3(.72,.86,1.)*vt*.42*uDia);}`);
/* pared: se oscurece un poco en el encuentro con el piso */
export const paredViva=m=>inyecta(m,`float y1=vMun.y>8.6?vMun.y-8.7:vMun.y;if(y1>=0.&&y1<.7)diffuseColor.rgb*=.74+.26*smoothstep(0.,.7,y1);vec3 nw=abs(normalize(cross(dFdx(vMun),dFdy(vMun))));if(nw.y<.5){float hx=(nw.x>nw.z?vMun.z:vMun.x)/2.2,hy=vMun.y/1.1;vec2 g=vec2(hx,hy),j=abs(fract(g-.5)-.5)/max(fwidth(g),vec2(1e-4));float l=1.-min(min(j.x,j.y),1.);diffuseColor.rgb*=1.-.22*l*(1.-smoothstep(.1,.5,max(fwidth(g).x,fwidth(g).y)));}`,`float y2=vMun.y>8.6?vMun.y-8.7:vMun.y;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.88,.7)*smoothstep(1.4,3.4,y2)*(.13-.07*uDia);`);
/* calle y andén: de noche, charcos de luz bajo los postes */
export const calleViva=m=>inyecta(m,'',`totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.84,.6)*luces(vMun.xz,20.,3.6)*1.1*(1.-uDia);`);
/* sombra al pie de muros y muebles, y claridad junto a los vidrios, dibujadas una sola vez a partir de los muros del modelo */
export function mapaSombra(muros){const hazlo=(R,px,P1P,P2P,pisoAlto)=>{const w=px,h=Math.round(px*(R[3]-R[2])/(R[1]-R[0])),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),e=w/(R[1]-R[0]),x=u=>(u-R[0])*e,z=v=>(v-R[2])*e;g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';
    for(const m of muros){const y=m[4],q=Math.abs(y-pisoAlto)<.4?'rgb(26,0,0)':Math.abs(y)<.4?'rgb(0,26,0)':0;if(!q||m[5]-y<.3)continue;const u0=U(m[0]),u1=U(m[1]),v0=V(m[2]),v1=V(m[3]);if(u1<R[0]||u0>R[1])continue;g.fillStyle=q;const f=m[6];
      for(const [d,n] of [[1.5,1],[1,1],[.6,1],[.25,2]])for(let i=0;i<n;i++){if(f){g.save();g.translate(x(U(f.x)),z(V(f.z)));g.rotate(Math.atan2(f.s,f.c));const a=(f.hl/K+d)*e,b=(f.hg/K+d)*e;g.fillRect(-a,-b,2*a,2*b);g.restore()}else g.fillRect(x(u0-d),z(v0-d),(u1-u0+2*d)*e,(v1-v0+2*d)*e)}}
    g.lineJoin='round';for(const P of [P1P,P2P])if(P)for(const [a,q] of [[5,34],[10,26],[17,18],[26,12]]){g.strokeStyle=`rgb(0,0,${P1P===P2P||P===P2P?q:q>>1})`;g.lineWidth=a*e;g.beginPath();P.forEach((p,i)=>i?g.lineTo(x(p[0]),z(p[1])):g.moveTo(x(p[0]),z(p[1])));g.closePath();g.stroke()}
    const t=new T.CanvasTexture(c);t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t};
  UL.uSom.value=hazlo(R1,2048,null,T1,P2);UL.uSom2.value=hazlo(R2,512,null,T2,4.6)}
