/* La red de caminos de la guía: puntos cada medio metro por donde de verdad se puede pisar, sacados del modelo de la
   terminal (tools/guia_plano.py). Todo en decímetros del plano; `y` va en medios metros. No dibuja nada. */
const PL=/*@@PLANO@@*/null;
const T2X=10000; /* de ahí en adelante, Terminal 2 */
const ENT_NAL=['A5','A20','A28','A27','A29','A22','A23','A24','A17','A16','A13'],ENT_INT=['A1','A4','A10','A12','A13','A16','A17','A3'],ENT_BC=['A5','A27','A29','A22','A23','A24'];
const RED=(function(){
  let N=0,I,J,Y,NB,MU,DO,G,EX,BL,HT,g,pr,ve,gen=0,listo=null;const HM=(1<<20)-1,NOM=[''];
  const clave=(i,j,y)=>y*4000000+(j+300)*4000+(i+300),hsh=k=>Math.imul(k,2654435761)>>>12&HM;
  function en(i,j,y){const k=clave(i,j,y);for(let h=hsh(k);HT[h]>=0;h=h+1&HM){const n=HT[h];if(I[n]===i&&J[n]===j&&Y[n]===y)return n;}return -1;}
  /* vecino en esa dirección, aunque quede medio metro más arriba o más abajo (escaleras) */
  const paso=(i,j,y)=>{let n=en(i,j,y);if(n<0)n=en(i,j,y+1);if(n<0)n=en(i,j,y-1);return n;};
  async function abre(){
    const b=Uint8Array.from(atob(PL.red),c=>c.charCodeAt(0)),q=new Int16Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    const n0=PL.n;N=n0+PL.raro.length;I=new Int16Array(N);J=new Int16Array(N);Y=new Int8Array(N);
    let c=0;for(let t=0;t<q.length;t+=4)for(let s=0;s<q[t+3];s++){Y[c]=q[t];J[c]=q[t+1];I[c]=q[t+2]+s;c++;}
    HT=new Int32Array(HM+1).fill(-1);for(let n=0;n<n0;n++){let h=hsh(clave(I[n],J[n],Y[n]));while(HT[h]>=0)h=h+1&HM;HT[h]=n;}
    BL=new Set();for(let t=0;t<PL.no.length;t+=2){BL.add(PL.no[t]*N+PL.no[t+1]);BL.add(PL.no[t+1]*N+PL.no[t]);}
    NB=new Int32Array(n0*8).fill(-1);MU=new Uint8Array(N);const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for(let n=0;n<n0;n++){let f=0;const o=n*8;for(let d=0;d<8;d++){const m=paso(I[n]+D[d][0],J[n]+D[d][1],Y[n]);if(m<0){f=1;continue;}
        if(d>3){const [a,e]=D[d];if(NB[o+(a>0?0:1)]<0||NB[o+(e>0?2:3)]<0)continue;}else if(BL.has(n*N+m))continue;NB[o+d]=m;}MU[n]=f;}
    DO=new Uint16Array(N);for(const d in PL.puertas){NOM.push(d);for(const n of PL.puertas[d])DO[n]=NOM.length-1;}
    EX=new Map();const une=(a,b,c,asc)=>{const L=EX.get(a)||[];L.push([b,c,asc||0]);EX.set(a,L);};
    PL.raro.forEach((r,k)=>{const n=n0+k;I[n]=Math.round(r.x*2);J[n]=Math.round(r.z*2);Y[n]=r.y;if(r.d){let d=NOM.indexOf(r.d);if(d<0)d=NOM.push(r.d)-1;DO[n]=d;}});
    PL.raro.forEach((r,k)=>{const n=n0+k;for(const m of r.v){const c=Math.max(3,Math.hypot(X(n)-X(m),Z(n)-Z(m)));une(n,m,c);if(m<n0)une(m,n,c);}});
    const A={};for(const [id,x,z,y] of PL.asc)(A[id]=A[id]||[]).push(cerca(x,z,y,60));
    for(const id in A){const L=A[id].filter(n=>n>=0);for(let i=0;i<L.length;i++)for(let j=0;j<L.length;j++)if(i!==j&&Y[L[i]]!==Y[L[j]])une(L[i],L[j],700,1);}
    g=new Float32Array(N);pr=new Int32Array(N);ve=new Uint16Array(N);}
  const X=n=>n<PL.n?I[n]*5:PL.raro[n-PL.n].x*10,Z=n=>n<PL.n?J[n]*5:PL.raro[n-PL.n].z*10;
  function cerca(x,z,y,r=250){const a=Math.round(x/5),b=Math.round(z/5),R=Math.ceil(r/5);let m=-1,md=1e9;
    for(let q=0;q<=R&&(m<0||q*5<=md);q++)for(let i=-q;i<=q;i++)for(let j=-q;j<=q;j+=Math.abs(i)===q?1:2*q||1){const n=paso(a+i,b+j,y);if(n<0)continue;const d=Math.hypot(X(n)-x,Z(n)-z);if(d<md){md=d;m=n;}}
    return m;}
  /* o: {ctl: acceso que puede cruzar ('AB','C','D','G','H'), bio, tipo: 'nal'|'int', bc: sala B7 o B8, sin: sin escaleras} */
  function permiso(o){const P=new Uint8Array(NOM.length),SG=new Set(o.tipo==='int'?o.bc?ENT_INT.concat(ENT_BC):ENT_INT:ENT_NAL),bio=new Map(PL.pasos.map(q=>[q[0],q[6]]));P[0]=1;
    for(let d=1;d<NOM.length;d++){const s=NOM[d],k=s.split(':');P[d]=k.length<2?SG.has(s)?1:0:k[0]==='EM'?o.ctl==='AB'&&!!bio.get(s)===!!o.bio?1:0:k[0]===o.ctl?1:0;}
    return P;}
  /* camino más corto entre un punto y varias metas. Devuelve la lista de puntos o nada; `todas`: metros a cada meta */
  function busca(a,metas,o,todas){if(a<0)return null;metas=metas.filter(m=>m>=0);if(!metas.length)return null;const P=permiso(o),F=new Set(metas);if(++gen>65500){ve.fill(0);gen=1;}
    const mx=metas.map(X),mz=metas.map(Z),h=n=>{if(todas)return 0;let m=1e9;const x=X(n),z=Z(n);for(let q=0;q<mx.length;q++){const d=Math.hypot(mx[q]-x,mz[q]-z);if(d<m)m=d;}return m;};
    const Hf=[],Hn=[],mete=(f,n)=>{let i=Hf.length;Hf.push(f);Hn.push(n);while(i){const p=i-1>>1;if(Hf[p]<=f)break;Hf[i]=Hf[p];Hn[i]=Hn[p];i=p;}Hf[i]=f;Hn[i]=n;};
    const saca=()=>{const r=Hn[0],f=Hf.pop(),n=Hn.pop(),l=Hf.length;if(l){let i=0;for(;;){let q=i*2+1;if(q>=l)break;if(q+1<l&&Hf[q+1]<Hf[q])q++;if(Hf[q]>=f)break;Hf[i]=Hf[q];Hn[i]=Hn[q];i=q;}Hf[i]=f;Hn[i]=n;}return r;};
    const ya=new Uint8Array(N),D=new Map();g[a]=0;pr[a]=-1;ve[a]=gen;mete(h(a),a);
    const pon=(n,m,c)=>{if(m<0||ya[m]||!P[DO[m]])return;const t=g[n]+c;if(ve[m]!==gen||t<g[m]-.01){ve[m]=gen;g[m]=t;pr[m]=n;mete(t+h(m),m);}};
    while(Hf.length){const n=saca();if(ya[n])continue;ya[n]=1;if(F.has(n)){if(todas){D.set(n,g[n]);if(D.size===F.size)break;}else{const L=[];for(let q=n;q>=0;q=pr[q])L.push(q);return L.reverse();}}
      if(n<PL.n){const u=n*8;for(let d=0;d<8;d++){const m=NB[u+d];if(m<0||o.sin&&Y[m]!==Y[n])continue;pon(n,m,(d>3?7.07:5)*(MU[m]?1.5:1));}}
      const E=EX.get(n);if(E)for(const [m,c] of E)pon(n,m,c);}
    return todas?D:null;}
  const ascensor=(a,b)=>{const E=EX.get(a);return !!E&&E.some(e=>e[0]===b&&e[2]);};
  /* quita los quiebres de la cuadrícula donde se puede ir derecho */
  function libre(a,b){if(Y[a]!==Y[b])return false;const l=Math.hypot(I[b]-I[a],J[b]-J[a]),k=Math.ceil(l*1.6);for(let q=1;q<k;q++){const n=en(Math.round(I[a]+(I[b]-I[a])*q/k),Math.round(J[a]+(J[b]-J[a])*q/k),Y[a]);if(n<0||MU[n])return false;}return true;}
  function alisa(L){const O=[0];let i=0;while(i<L.length-1){let j=Math.min(L.length-1,i+140);for(let k=i+1;k<j;k++)if(DO[L[k]]||ascensor(L[k],L[k+1])||Y[L[k]]!==Y[L[k+1]]){j=Math.max(i+1,k);break;}for(;j>i+1;j=j-i>10?j-5:j-1)if(libre(L[i],L[j]))break;O.push(j);i=j;}return O;}
  return {abre:()=>listo||(listo=abre()),cerca,busca,ascensor,alisa,x:X,z:Z,y:n=>Y[n],puerta:n=>NOM[DO[n]],get N(){return N;},paso};
})();
/* de longitud y latitud a decímetros del plano, y al revés */
const UBI=(function(){const M=PL.ll,D=M.a*M.a+M.b*M.b;
  return {deLL(lat,lon){const x=(lon-M.lon0)*M.KX-M.ox,z=(M.lat0-lat)*M.KY-M.oz;return [(M.a*x+M.b*z)/D*10,(M.a*z-M.b*x)/D*10];},
    aLL(x,z){x/=10;z/=10;return [M.lat0-(M.b*x+M.a*z+M.oz)/M.KY,M.lon0+(M.a*x-M.b*z+M.ox)/M.KX];}};})();
