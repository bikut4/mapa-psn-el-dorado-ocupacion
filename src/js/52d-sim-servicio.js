/* ===================== v156: PUENTES Y VEHÍCULOS DE SERVICIO DE LA SIMULACIÓN 3D =====================
   - `PUE`: cada PSN de contacto con el puente fijo y la puerta de embarque que le corresponden en el mapa real (la puerta
     lleva el número de la PSN). El túnel gira y se estira desde esa puerta; recogido queda donde no estorba a nadie.
   - Vehículos: hay una flota con su puesto de espera. Cada turno en una PSN pide tareas (`tareas`); la toma el vehículo libre
     que llegue primero, que va por la vía de servicio (`RED`), entra a la PSN esquivando aviones y edificios (`acceso`),
     trabaja y vuelve. Nada aparece ni desaparece: la posición de cada uno en el segundo t sale de sus tramos (`pos`).
   - En el cruce con un avión que rueda, el vehículo espera (`rueda`).
   Los tiempos, la cantidad de vehículos y sus puestos de espera son supuestos: no hay dato público. */
if(PAGINA==='sim')window.__serv=(function(){
  const W=window.__mundo,E=window.__ent,C=window.__ciudad,TY=__tray,V=__platVarias,{dentro,corre,dseg,SITIOS}=W,hip=Math.hypot,rad=Math.PI/180,OX=7000/SC,OZ=4300/SC;
  const lim=(x,a,b)=>Math.max(a,Math.min(b,x)),gira=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),SI=Object.fromEntries(SITIOS.map(s=>[s.id,s]));
  const cuerpos=SITIOS.map(s=>TY.cuerpo(s.q,s.x,s.z,s.h)),enBr=(x,z,d=0)=>E.brazos.findIndex(b=>W.cre(b[0],d,x,z));

  /* ---------- puentes ---------- */
  const doorOf=(s,q)=>{const r=q.w,f=q.L/2-(q.L<40?Math.min(r*2.5,6.6):Math.min(r*2.5,6.6));return[s.x+Math.cos(s.h)*f+Math.sin(s.h)*(r+2.6),s.z+Math.sin(s.h)*f-Math.cos(s.h)*(r+2.6)];};
  const PUE=(()=>{const M=new Map(),br=new Map(),SOB=[],chi=TY.dim('AT7','C'),cuA=SITIOS.map(s=>{if(s.id[0]!=='F')return null;const p=TY.SITIO(s.id,chi);return TY.cuerpo(chi,p.x-OX,p.y-OZ,p.h);});
    for(const [x,z,ref] of E.puertas){let i=enBr(x,z,2.5);if(i<0)continue;const id=(E.brazos[i][1]===2?'F':'')+ref,s=SI[id];if(!s)continue;const k=E.brazos[i][1]===2?'F'+ref:i;(br.get(k)||br.set(k,[]).get(k)).push({id,x,z,i});}
    for(const L of br.values()){const usa=[];
      for(const g of L){const s=SI[g.id],d=doorOf(s,s.q);let x=g.x,z=g.z;const l=hip(d[0]-x,d[1]-z)||1,u=[(d[0]-x)/l,(d[1]-z)/l];let k=0;const P=E.brazos[g.i][0];while(k<30&&dentro(P,x,z)){x+=u[0]*.5;z+=u[1]*.5;k++;}x+=u[0]*1.2;z+=u[1]*1.2;
        g.r=[x,z];g.d=d;g.l=hip(d[0]-x,d[1]-z);g.s=s;}
      /* dos PSN que no se usan a la vez comparten puente */
      L.sort((a,b)=>a.l-b.l);for(const g of L){const o=usa.find(u=>u.g.every(h=>TY.sepa(TY.cuerpo(h.s.q,h.s.x,h.s.z,h.s.h),TY.cuerpo(g.s.q,g.s.x,g.s.z,g.s.h))<1.5));if(o)o.g.push(g);else usa.push({g:[g],r:g.r});}
      /* un puente que tendría que pasar por encima de su avión o del vecino no se dibuja: esa PSN embarca con escaleras */
      for(const u of usa)u.g=u.g.filter(g=>{const c=TY.cuerpo(g.s.q,g.s.x,g.s.z,g.s.h),l=hip(g.d[0]-u.r[0],g.d[1]-u.r[1]),v=[(g.d[0]-u.r[0])/l,(g.d[1]-u.r[1])/l],T=[u.r[0],u.r[1],g.d[0]-v[0]*2.5,g.d[1]-v[1]*2.5,1.6],bien=TY.sepa([T],c)>=0&&SITIOS.every((o,j)=>o.id===g.id||hip(o.x-g.s.x,o.z-g.s.z)>90||TY.sepa(cuerpos[j],c)<1.5||TY.sepa([T],cuerpos[j])>=0);if(!bien)SOB.push(g.id);return bien;});
      for(const u of usa)for(const g of u.g)M.set(g.id,{id:g.id,r:u.r,s:g.s,i:g.i,u});}
    const F=[...new Set([...M.values()].map(p=>p.u))],mu=[E.t1,E.t2],PK=[];
    for(const f of F){let b=null;const r=f.r,d=f.g[0].d,h0=Math.atan2(d[1]-r[1],d[0]-r[0]);
      for(const L of [11,9,7.5])for(let i=0;i<48;i++){const h=i*7.5*rad,e=[r[0]+Math.cos(h)*L,r[1]+Math.sin(h)*L],S=[...r,...e,1.9];let m=1e9;cuerpos.forEach((c,j)=>{if(hip(SITIOS[j].x-r[0],SITIOS[j].z-r[1])<90)m=Math.min(m,TY.sepa([S],c),cuA[j]?TY.sepa([S],cuA[j]):9);});for(const o of PK)m=Math.min(m,TY.sepa([S],[o])-.5);
          for(const o of F)if(o!==f)m=Math.min(m,TY.sepa([S],[[...o.r,o.r[0]+.1,o.r[1],2.4]]));
          for(const q of [.45,.75,1.12]){const x=r[0]+(e[0]-r[0])*q,z=r[1]+(e[1]-r[1])*q;if(mu.some(p=>W.cre(p,2.2,x,z))||q>.5&&enBr(x,z,2)>=0)m=-9;}
          const n=Math.min(m,2)*3-Math.abs(gira(h,h0))*1.1+(L>10?.4:0);if(!f.mm||m>f.mm)f.mm=m;if(m>.15&&(!b||n>b.n))b={n,h,L,S,m};}
      f.p=b;if(b)PK.push(b.S);}
    M.mal=[...M].filter(([,p])=>!p.u.p).map(([id,p])=>[id,p.u.mm]);for(const [id,p] of [...M])if(!p.u.p)M.delete(id);
    M.fis=F.filter(f=>f.p);M.sob=SOB;return M;})();
  /* extremo del puente: 0 = recogido, 1 = pegado al avión */
  function tunel(p,D,f){const g=p.u.p,l=hip(D[0]-p.r[0],D[1]-p.r[1]),h=Math.atan2(D[1]-p.r[1],D[0]-p.r[0]),a=g.h+gira(g.h,h)*lim(f*1.7,0,1),b=g.L+(l-g.L)*lim(f*1.7-.7,0,1);return[p.r[0]+Math.cos(a)*b,p.r[1]+Math.sin(a)*b,gira(0,g.h+gira(g.h,D[2])*f)];}

  /* ---------- la red de vías de servicio ---------- */
  const RED=(()=>{const N=[],A=[],K=new Map(),nodo=p=>{for(const [k,q] of K)if(hip(q[0]-p[0],q[1]-p[1])<1.2)return k;const i=N.length;N.push([p[0],p[1]]);K.set(i,N[i]);A.push([]);return i;};
    const S=[];for(const v of E.serv)for(let i=1;i<v.p.length;i++)if(hip(v.p[i][0]-v.p[i-1][0],v.p[i][1]-v.p[i-1][1])>.3)S.push([v.p[i-1],v.p[i]]);
    /* se parten donde se cruzan o donde una termina sobre otra */
    const cortes=S.map(()=>[0,1]);for(let i=0;i<S.length;i++)for(let j=0;j<S.length;j++){if(i===j)continue;const [a,b]=S[i],[c,d]=S[j],x=b[0]-a[0],y=b[1]-a[1],p=d[0]-c[0],q=d[1]-c[1],k=x*q-y*p;for(const e of [c,d])if(dseg(e[0],e[1],a,b)<4){const t=((e[0]-a[0])*x+(e[1]-a[1])*y)/(x*x+y*y);if(t>0&&t<1)cortes[i].push(t);}
        if(Math.abs(k)>1e-6){const t=((c[0]-a[0])*q-(c[1]-a[1])*p)/k,u=((c[0]-a[0])*y-(c[1]-a[1])*x)/k;if(t>0&&t<1&&u>0&&u<1)cortes[i].push(t);}}
    const T=[],mal=(a,b)=>cuerpos.some((c,j)=>hip(SITIOS[j].x-a[0],SITIOS[j].z-a[1])<120+hip(a[0]-b[0],a[1]-b[1])&&TY.sepa([[...a,...b,1.3]],c)<.7);
    S.forEach(([a,b],i)=>{const c=cortes[i].sort((x,y)=>x-y);const L=hip(b[0]-a[0],b[1]-a[1]),t=[0];for(const x of c)if((x-t[t.length-1])*L>1.3)t.push(x);if(1-t[t.length-1]>1e-9){if((1-t[t.length-1])*L<1.3&&t.length>1)t[t.length-1]=1;else t.push(1);}
      for(let k=1;k<t.length;k++){const n=Math.max(1,Math.round((t[k]-t[k-1])*L/22));for(let j=0;j<n;j++){const p=t[k-1]+(t[k]-t[k-1])*j/n,q=t[k-1]+(t[k]-t[k-1])*(j+1)/n;T.push([[a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p],[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]]);}}});
    let cer=0;const ED=[],nue=[];for(const [a,b] of T){if(mal(a,b)){cer++;continue;}const i=nodo(a),j=nodo(b);if(i===j||A[i].some(e=>e[0]===j))continue;const l=hip(N[i][0]-N[j][0],N[i][1]-N[j][1]);A[i].push([j,l]);A[j].push([i,l]);ED.push([i,j]);}
    /* extremos sueltos a menos de 12 m de otra vía: se unen */
    N.forEach((p,i)=>{if(A[i].length!==1)return;let b=null;N.forEach((q,j)=>{if(j===i||A[i].some(e=>e[0]===j))return;const d=hip(p[0]-q[0],p[1]-q[1]);if(d<13&&(!b||d<b.d))b={d,j};});if(b&&!mal(p,N[b.j])){A[i].push([b.j,b.d]);A[b.j].push([i,b.d]);ED.push([i,b.j]);}});
    let comp,c,tam;const cuenta=()=>{comp=N.map(()=>-1);c=0;tam=[];N.forEach((_,i)=>{if(comp[i]>=0)return;const P=[i];comp[i]=c;tam[c]=1;while(P.length)for(const [j] of A[P.pop()])if(comp[j]<0){comp[j]=c;tam[c]++;P.push(j);}c++;});};cuenta();
    /* donde una PSN nueva tapó la vía, se empalman los pedazos por el paso libre más corto (hasta 130 m) */
    const libre=(a,b)=>{const l=hip(a[0]-b[0],a[1]-b[1]);if(mal(a,b))return false;for(let s=0;s<=l;s+=2){const x=a[0]+(b[0]-a[0])*s/l,z=a[1]+(b[1]-a[1])*s/l;if(W.enEdi(x,z,2)||C.MAS.some(m=>hip(m[0]-x,m[1]-z)<3)||W.COLU.some(m=>hip(m[0]-x,m[1]-z)<2.4))return false;}return true;};
    for(let k=0;k<12;k++){let b=null;for(let i=0;i<N.length;i++)if(tam[comp[i]]>9)for(let j=i+1;j<N.length;j++)if(comp[j]!==comp[i]&&tam[comp[j]]>9){const d=hip(N[i][0]-N[j][0],N[i][1]-N[j][1]);if(d<130&&(!b||d<b.d)&&libre(N[i],N[j]))b={d,i,j};}if(!b)break;A[b.i].push([b.j,b.d]);A[b.j].push([b.i,b.d]);ED.push([b.i,b.j]);nue.push([N[b.i],N[b.j]]);cuenta();}
    /* y si no hay paso derecho, con un rodeo de un quiebre */
    const arco=(i,j)=>{const d=hip(N[i][0]-N[j][0],N[i][1]-N[j][1]);A[i].push([j,d]);A[j].push([i,d]);ED.push([i,j]);nue.push([N[i],N[j]]);};
    for(let k=0;k<8;k++){let b=null;for(let i=0;i<N.length;i++)if(tam[comp[i]]>5)for(let j=i+1;j<N.length;j++){if(comp[j]===comp[i]||tam[comp[j]]<6)continue;const p=N[i],q=N[j],d=hip(p[0]-q[0],p[1]-q[1]);if(d>170||d<8||b&&d>=b.d)continue;for(const m of [.5,.25,.75])for(const g of [12,-12,24,-24,36,-36,50,-50,70,-70]){const l=hip(hip(d*m,g),0)+hip(d*(1-m),g);if(b&&l>=b.d)continue;const w=[p[0]+(q[0]-p[0])*m-(q[1]-p[1])/d*g,p[1]+(q[1]-p[1])*m+(q[0]-p[0])/d*g];if(libre(p,w)&&libre(w,q))b={d:l,i,j,w};}}
      if(!b)break;const n=N.length;N.push(b.w);A.push([]);arco(b.i,n);arco(n,b.j);cuenta();}
    const D=new Map();function desde(i){let r=D.get(i);if(r)return r;const d=new Float64Array(N.length).fill(1e9),pr=new Int32Array(N.length).fill(-1),P=[[0,i]];d[i]=0;while(P.length){let m=0;for(let k=1;k<P.length;k++)if(P[k][0]<P[m][0])m=k;const [x,n]=P.splice(m,1)[0];if(x>d[n])continue;for(const [j,l] of A[n])if(x+l<d[j]){d[j]=x+l;pr[j]=n;P.push([d[j],j]);}}r={d,pr};D.set(i,r);return r;}
    return{nue,tam,N,A,ED,comp,desde,cer,ncomp:c};})();

  /* ---------- cómo se entra a una PSN: una inundación desde la vía hasta cada punto ---------- */
  const PASO=1.5,RA=112,ACC=new Map();
  function acceso(id,q){const k=id+q.k;let a=ACC.get(k);if(a)return a;const s=TY.SITIO(id,q),sx=s.x-OX,sz=s.y-OZ,n=Math.ceil(2*RA/PASO),x0=sx-RA,z0=sz-RA,co=new Float32Array(n*n).fill(1),bl=new Uint8Array(n*n);
    const mio=TY.cuerpo(q,sx,sz,s.h),VE=[];SITIOS.forEach((o,j)=>{if(o.id!==id&&hip(o.x-sx,o.z-sz)<RA+45&&TY.sepa(mio,cuerpos[j])>.5)VE.push(cuerpos[j]);});
    const marca=(S,r,f)=>{const a=Math.max(0,Math.floor((Math.min(S[0],S[2])-r-x0)/PASO)),b=Math.min(n-1,Math.ceil((Math.max(S[0],S[2])+r-x0)/PASO)),c=Math.max(0,Math.floor((Math.min(S[1],S[3])-r-z0)/PASO)),d=Math.min(n-1,Math.ceil((Math.max(S[1],S[3])+r-z0)/PASO));for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)if(dseg(x0+i*PASO,z0+j*PASO,[S[0],S[1]],[S[2],S[3]])<r)f(j*n+i);};
    const no=i=>{bl[i]=1;},caro=v=>i=>{co[i]=Math.max(co[i],v);},avion=B=>B.forEach((S,j)=>{if(j===0||j>2)marca(S,S[4]+1.9,no);else{const m=[S[0]+(S[2]-S[0])*.60,S[1]+(S[3]-S[1])*.60];marca([S[0],S[1],...m],S[4]+2.2,no);marca(S,S[4]+2.4,caro(7));}});
    /* el eje por donde entra y sale el avión, y las calles: se cruzan solo si no hay otro camino */
    const c=Math.cos(s.h),d=Math.sin(s.h);marca([sx-c*q.L*.5,sz-d*q.L*.5,sx-c*110,sz-d*110],q.B*.42,caro(3));
    for(const B of VE)avion(B);avion(mio);
    const pz=(P,r)=>{const X=P.map(p=>p[0]),Z=P.map(p=>p[1]);if(Math.min(...X)>x0+2*RA||Math.max(...X)<x0||Math.min(...Z)>z0+2*RA||Math.max(...Z)<z0)return;for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!bl[j*n+i]&&dentro(P,x0+i*PASO,z0+j*PASO))bl[j*n+i]=1;P.forEach((p,i)=>marca([...p,...P[(i+1)%P.length]],r,no));};
    for(const b of W.EDI)pz(b.p,1.7);for(const p of [...W.COLU.map(c=>[c[0],c[1],2.0]),...C.MAS.map(m=>[m[0],m[1],2.3])])marca([p[0],p[1],p[0],p[1]],p[2],no);
    for(const f of PUE.fis||[]){marca([...f.r,...f.r],3.9,no);const S=f.p.S;marca(S,3.4,caro(8));}const P=PUE.get(id);if(P){const D=doorOf({x:sx,z:sz,h:s.h},q);marca([...P.r,...D],3.4,caro(9));marca([D[0],D[1],D[0],D[1]],3.2,no);}
    /* inundación */
    const di=new Float64Array(n*n).fill(1e9),pr=new Int32Array(n*n).fill(-1),or=new Int32Array(n*n).fill(-1),H=[];const mete=(v,i)=>{let j=H.length;H.push([v,i]);while(j){const p=(j-1)>>1;if(H[p][0]<=v)break;H[j]=H[p];j=p;H[j]=[v,i];}},saca=()=>{const r=H[0],u=H.pop();if(H.length){let j=0;for(;;){let l=2*j+1;if(l>=H.length)break;if(l+1<H.length&&H[l+1][0]<H[l][0])l++;if(H[l][0]>=u[0])break;H[j]=H[l];j=l;}H[j]=u;}return r;};
    RED.ED.forEach(([i,j],e)=>{const a=RED.N[i],b=RED.N[j];if(RED.tam[RED.comp[i]]<10)return;if(Math.max(hip(a[0]-sx,a[1]-sz),hip(b[0]-sx,b[1]-sz))>RA*1.6)return;marca([...a,...b],1.1,v=>{if(!bl[v]&&di[v]>0){di[v]=0;or[v]=e;mete(0,v);}});});
    while(H.length){const [v,i]=saca();if(v>di[i])continue;const x=i%n,y=(i-x)/n;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){if(!a&&!b)continue;const X=x+a,Y=y+b;if(X<0||Y<0||X>=n||Y>=n)continue;const j=Y*n+X;if(bl[j])continue;const w=v+(a&&b?1.414:1)*PASO*co[j];if(w<di[j]){di[j]=w;pr[j]=i;or[j]=or[i];mete(w,j);}}}
    const vis=(A,B)=>{const l=hip(B[0]-A[0],B[1]-A[1]),m=Math.ceil(l);let g=0;for(let i=0;i<=m;i++){const X=Math.round((A[0]+(B[0]-A[0])*i/m-x0)/PASO),Y=Math.round((A[1]+(B[1]-A[1])*i/m-z0)/PASO),j=Y*n+X;if(X<0||Y<0||X>=n||Y>=n||bl[j])return 1e9;g+=co[j];}return g/(m+1)*l;};
    /* camino de la vía al punto; null si no se puede llegar */
    const hasta=(x,z)=>{let b=null;for(let r=0;r<=2&&!b;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const X=Math.round((x-x0)/PASO)+i,Y=Math.round((z-z0)/PASO)+j;if(X<0||Y<0||X>=n||Y>=n)continue;const k=Y*n+X;if(!bl[k]&&di[k]<1e8&&(!b||di[k]<b.v))b={v:di[k],k};}
      if(!b)return null;const L=[];for(let i=b.k;i>=0;i=pr[i])L.push([x0+(i%n)*PASO,z0+Math.floor(i/n)*PASO,di[i]]);L.reverse();const O=[L[0]];let i=0;while(i<L.length-1){let j=L.length-1;while(j>i+1&&vis(L[i],L[j])>(L[j][2]-L[i][2])*1.03+.4)j--;O.push(L[j]);i=j;}
      return{e:or[b.k],P:O.map(p=>[p[0],p[1]]),v:b.v};};
    a={hasta,libre:(x,z)=>{const X=Math.round((x-x0)/PASO),Y=Math.round((z-z0)/PASO);return X>=0&&Y>=0&&X<n&&Y<n&&!bl[Y*n+X];}};ACC.set(k,a);return a;}

  /* ---------- caminos ---------- */
  const suma=P=>{const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+hip(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return c;};
  const quita=P=>{const o=[];for(const p of P)if(!o.length||hip(p[0]-o[o.length-1][0],p[1]-o[o.length-1][1])>.25)o.push(p);return o;};
  /* se corre a la derecha y se redondean las esquinas */
  const derecha=(P,d)=>{P=quita(P);const n=P.length;if(n<2)return P;return P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],x=b[0]-a[0],z=b[1]-a[1],l=hip(x,z)||1;return[p[0]-z/l*d,p[1]+x/l*d];});};
  function curva(P,r=7){P=quita(P);const c=suma(P),T=c[c.length-1],n=Math.max(2,Math.ceil(T/1.2)),R=[];let j=0;for(let i=0;i<=n;i++){const s=T*i/n;while(j<c.length-2&&c[j+1]<s)j++;const f=(s-c[j])/(c[j+1]-c[j]||1);R.push([P[j][0]+(P[j+1][0]-P[j][0])*f,P[j][1]+(P[j+1][1]-P[j][1])*f]);}
    const w=Math.round(r/2.4);for(let k=0;k<2;k++){const Q=R.map((p,i)=>{const m=Math.min(w,i,n-i);let x=0,z=0;for(let e=-m;e<=m;e++){x+=R[i+e][0];z+=R[i+e][1];}return[x/(2*m+1),z/(2*m+1)];});for(let i=0;i<=n;i++)R[i]=Q[i];}return R;}
  /* punto de enlace en la vía: arista e, punto p. Camino por la red entre dos enlaces */
  function porRed(e1,p1,e2,p2){if(e1===e2)return{P:[],l:hip(p1[0]-p2[0],p1[1]-p2[1])};let b=null;for(const i of RED.ED[e1]){const D=RED.desde(i);for(const j of RED.ED[e2]){const l=hip(p1[0]-RED.N[i][0],p1[1]-RED.N[i][1])+D.d[j]+hip(p2[0]-RED.N[j][0],p2[1]-RED.N[j][1]);if(l<1e8&&(!b||l<b.l))b={l,i,j,D};}}if(!b)return null;const P=[];for(let k=b.j;k>=0;k=b.D.pr[k])P.push(RED.N[k]);return{P:P.reverse(),l:b.l};}

  /* ---------- puestos de espera: concreto libre al lado de la vía ---------- */
  const PUES=(()=>{const o=[];const enP=(x,z)=>E.plata.some(p=>W.cre(p,0,x,z));RED.ED.forEach(([i,j],e)=>{if(RED.tam[RED.comp[i]]<10)return;const a=RED.N[i],b=RED.N[j],l=hip(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];for(let s=2.2;s<l;s+=4.4)for(const g of [1,-1])for(const d of [7,9.5,12,18]){const x=a[0]+u[0]*s-u[1]*g*d,z=a[1]+u[1]*s+u[0]*g*d;if(o.some(p=>hip(p.x-x,p.z-z)<4.2))continue;const p=(m,n)=>[x+u[0]*n-u[1]*g*m,z+u[1]*n+u[0]*g*m];
          if(![[0,0],[4,0],[-3,0],[4,1.5],[4,-1.5]].every(q=>enP(...p(...q)))||[-3,0,4,6].some(m=>{const q=p(m,0);return W.enEdi(q[0],q[1],1);})||[-3,0,4].some(m=>C.LIB(...p(m,0))<(m<0?-2:.8))||PUE.fis.some(f=>hip(f.r[0]-x,f.r[1]-z)<16)||E.brazos.some(b=>W.cre(b[0],5,x,z))||C.MAS.some(m=>hip(m[0]-x,m[1]-z)<5)||W.COLU.some(m=>hip(m[0]-x,m[1]-z)<5))continue;
          o.push({x,z,h:Math.atan2(-u[0]*g,u[1]*g),e,p:[a[0]+u[0]*s,a[1]+u[1]*s],c:RED.comp[i],o:null,m:[8,16,28,45].reduce((a,m)=>a+(W.enEdi(x,z,m)?0:70),0)});}});return o;})();

  /* ---------- tareas de cada estancia ---------- */
  const LAR={mula:15,cargador:5,gasolina:5.4,comida:4.6,bus:7.2,escalera:4.2,banda:4.6,planta:2.2,tractor:3.3,dolly:15};
  const carga=(z,mod)=>/^E/.test(z)||/F$/.test(mod||'');
  /* [tipo, adelante, derecha, rumbo respecto al avión, llega, se va, entra derecho por detrás] */
  function tareas(z,q,mod,cat){const a=z.a,b=z.b,r=q.w,L=q.L,B=q.B,ca=carga(z.psn,mod),con=PUE.has(z.psn)&&L>25,o=[],n=W.ruido(a*.01+L,z.psn.charCodeAt(z.psn.length-1)),az=i=>W.ruido(n*97,i),la=a>0,lb=b<86400,lar=b-a>9000;if(L<18)return o;
    const T=(k,fw,de,h,x,y)=>{if(y-x>150&&x<86000)o.push({k,fw,de,h,a:x,b:y});};
    const lapso=(k,fw,de,h,x0,x1,y0,y1)=>{ /* llega x0 s después de parquear y se va y1 antes de salir; si la estancia es larga, son dos visitas */
      if(!lar)T(k,fw,de,h,a+x0,b-y1);else{if(la)T(k,fw,de,h,a+x0,a+x1);if(lb)T(k,fw,de,h,b-y0,b-y1);}};
    if(ca&&L>34){lapso('cargador',L*.27,-(r+5.6),90,240,3300,5200,700);lapso('dolly',L*.27+4,-(r+15),180,420,3200,5000,800);if(B>40)lapso('banda',-L*.30,r+4.8,-90,300,2400,4200,760);}
    else{lapso('banda',L*.2,r+4.6,-90,120+az(1)*60,1500,3000,560+az(2)*60);lapso('mula',L*.2-3.5,r+8.4,-90,170+az(3)*60,1400,2900,620+az(4)*60);if(az(5)>.35&&L>30){lapso('banda',-L*.25,r+4.6,-90,170,1300,2700,600);}}
    if(!ca)lapso('planta',L/2+2.6,5.2,200,75,1500,3000,430);
    if(lb||!la)if(az(6)>.25&&(con||ca||L>33))T('gasolina',q.s[1][0]+(q.s[1][2]-q.s[1][0])*.76+5.8,q.s[1][3]*.76*(ca?1:-1),180,lar?b-2700:a+540+az(8)*200,lar?b-1500:Math.min(a+1500,b-900));
    if(!ca&&az(9)>.4&&L>30)T('comida',L/2-Math.min(r*2.6,7),r+7.4,-90,lar?b-2500:a+330,lar?b-1300:Math.min(a+1150,b-800));
    if(!con&&!ca){lapso('escalera',L/2-Math.min(r*2.5,6.6),-(r+3.7),90,60,1500,2700,430);if(L>25){if(la)T('bus',L*.5+5,-(r+17),12,a+110,a+800);if(lb)T('bus',L*.5+5,-(r+17),12,b-1900,b-760);}}
    return o;}

  /* ---------- la programación ---------- */
  let FIJ=[],FLO=[],LKO=null,LISTA=false,TOK=0,EST={};
  const VEL={tractor:5.5,mula:5.5,dolly:5,banda:5,planta:4.5,cargador:3.6,gasolina:7,comida:7,bus:7,escalera:5};
  /* aviones que se mueven, por minuto del día */
  let MIN=[];
  function indice(){MIN=Array.from({length:1441},()=>[]);for(const o of V.ops){const v=o.tr;for(let m=Math.max(0,Math.floor(v.t0/60));m<=Math.min(1440,Math.floor(TY.fin(v)/60));m++)MIN[m].push(v);}}
  /* metros entre un punto y el avión en movimiento más cercano */
  function avion(x,z,t,salvo){let m=1e9;for(const v of MIN[lim(Math.floor(t/60),0,1440)]){if(v===salvo||t<v.t0||t>TY.fin(v))continue;const i=Math.round(TY.idx(v,t)),T=v.T;if(T.z[i]>12)continue;const dx=T.x[i]-OX-x,dz=T.y[i]-OZ-z,d=hip(dx,dz)-T.q.r;if(d>14||d>m)continue;for(const S of TY.cuer(v,i))m=Math.min(m,dseg(x+OX,z+OZ,[S[0],S[1]],[S[2],S[3]])-S[4]);}return m;}
  /* recorre P saliendo en t; frena en las curvas y al llegar; si va a pasar un avión, espera. Devuelve [t, s] por segundo */
  function rueda(P,t,vm,o={}){const c=suma(P),T=c[c.length-1],n=P.length,vv=new Float32Array(n);for(let i=0;i<n;i++){const a=Math.max(0,i-3),b=Math.min(n-1,i+3),g=i>2&&i<n-3?Math.abs(gira(Math.atan2(P[i][1]-P[a][1],P[i][0]-P[a][0]),Math.atan2(P[b][1]-P[i][1],P[b][0]-P[i][0]))):0;vv[i]=Math.min(vm,1.9/Math.max(.2,g*1.6),.7+Math.sqrt(2*.8*(T-c[i])),o.lento&&T-c[i]<o.lento?2.4:99,o.sale&&c[i]<o.sale?2.4:99);}
    const S=[0];let s=0,v=0,j=0,q=t,es=0;const pt=x=>{let i=Math.min(j,n-2);while(i<n-2&&c[i+1]<x)i++;while(i>0&&c[i]>x)i--;const f=(x-c[i])/(c[i+1]-c[i]||1);return[P[i][0]+(P[i+1][0]-P[i][0])*f,P[i][1]+(P[i+1][1]-P[i][1])*f];};
    while(s<T-.02){while(j<n-2&&c[j+1]<=s)j++;let w=Math.min(vv[j],v+1.1);const A=pt(Math.min(T,s+w+3)),B=pt(Math.min(T,s+w*3+7)),X=pt(s),D=Math.min(avion(...A,q+1,o.salvo),avion(...A,q+4,o.salvo),avion(...B,q+4,o.salvo),avion(...B,q+9,o.salvo));
      if(D<5.5){w=0;es++;if(avion(...X,q+1,o.salvo)<2.6)return null;if(es>900)return null;}
      v=w;s=Math.min(T,s+w+(w?.02:0));S.push(s);q++;if(S.length>4000)return null;}
    return{t,b:t+S.length-1,P,c,S,es};}
  const reves=P=>P.slice().reverse();
  /* el sitio de trabajo y por dónde se llega: camino de ida desde la vía; los últimos metros, derecho */
  function lugar(id,q,k,fw,de,hr,s){const c=Math.cos(s.h),d=Math.sin(s.h),x=s.x-OX+c*fw-d*de,z=s.y-OZ+d*fw+c*de,h=s.h+hr*rad,u=[Math.cos(h),Math.sin(h)],A=acceso(id,q);
    const m=k==='bus'||k==='tractor'||k==='gasolina'||k==='planta'?[3,0]:[8,6,4,2.5];for(const e of m){const p=[x-u[0]*e,z-u[1]*e];if(!A.libre(...p))continue;const r=A.hasta(...p);if(r)return{x,z,h,e:r.e,P:[...r.P,p,[x,z]],i:r.P[0],u,rec:e};}return null;}
  const DEP=async()=>new Promise(r=>setTimeout(r,0));
  async function programa(){const tk=++TOK;LISTA=false;LKO=V.ops;indice();FLO=[];for(const p of PUES)p.o=null;const TA=[];EST={tareas:0,sin:0,tarde:0,espera:0};let ul=performance.now();const cede=async()=>{if(performance.now()-ul>14){await DEP();ul=performance.now();}return tk===TOK&&V.ops===LKO;};
    for(const z of V.parq){const e=z.e,q=TY.dim(e.modelo,e.cat),s=TY.SITIO(z.psn,q);for(const t of tareas(z,q,e.modelo,e.cat))TA.push({...t,z,q,s});}
    /* tractores: el que empuja llega antes y vuelve cuando suelta el avión; el que recibe a un avión remolcado lo espera en la calle */
    for(const o of V.ops){const v=o.tr,T=v.T,q=T.q,F=TY.IF;if(o.k!=='L'&&q.L>18){let f=0;for(let i=0;i<=T.n;i++)if([F.empuje,F.hala,F.remolque].includes(T.f[i]))f=i;const psn=o.k==='T'&&o.de0?o.psn:o.psn;TA.push({k:'tractor',emp:o,psn,q,s:TY.SITIO(psn,q),a:v.t0-300,b:TY.hora(v,f,1)+25,i:f,v});}
      else if(o.k==='L'&&q.L>18){const f=T.f.indexOf(F.remolque);if(f>=0)TA.push({k:'tractor',rec:o,psn:o.psn,q,s:TY.SITIO(o.psn,q),a:v.t0+f+110,b:TY.fin(v)+40,i:f,v});}}
    TA.sort((a,b)=>a.a-b.a);EST.tareas=TA.length;FIJ=[];const vis=new Set(),OCU={};for(const t of TA)if(t.z){const k=t.k+t.z.psn+t.z.e.modelo+t.z.e.cat;if(vis.has(k))continue;vis.add(k);const l=lugar(t.z.psn,t.q,t.k,t.fw,t.de,t.h,t.s);if(l)FIJ.push(capsu(l,t.k));}
    for(const t of TA){if(!(await cede()))return;const psn=t.psn||t.z.psn,q=t.q,n=q.nariz;let l,l2;
      if(t.k!=='tractor'){l=l2=lugar(psn,q,t.k,t.fw,t.de,t.h,t.s);}
      else{const en=lugar(psn,q,'tractor',n+8.3,0,0,t.s)||lugar(psn,q,'tractor',n+8.3,5,0,t.s)||lugar(psn,q,'tractor',n+8.3,-5,0,t.s);if(!en){falla('sitio tractor '+psn);continue;}l=l2=en;
        const T=t.v.T,pu=i=>[T.x[i]-OX+Math.cos(T.h[i])*(n+8.3),T.y[i]-OZ+Math.sin(T.h[i])*(n+8.3),T.h[i]];
        if(t.emp){const p=pu(t.i),w=[Math.cos(p[2]),Math.sin(p[2])];/* suelta la barra, se aparta hacia el lado de la PSN y vuelve por ella, lejos de la punta del ala */
          const X=t.s.x-OX-p[0],Z=t.s.y-OZ-p[1],g=X*-w[1]+Z*w[0]>0?1:-1,at=X*w[0]+Z*w[1],la=(d,e)=>[p[0]+w[0]*d-w[1]*g*e,p[1]+w[1]*d+w[0]*g*e],m=q.B/2+7,Q=[la(7,2.5),la(6,9)];if(Math.abs(X*-w[1]+Z*w[0])>q.B*.45&&at<-8)Q.push(la(Math.max(at*.35,-9),m));
          l2={x:p[0],z:p[1],h:p[2],e:en.e,P:[...en.P,...Q.reverse(),[p[0]+w[0]*5,p[1]+w[1]*5],[p[0],p[1]]],rec:0,ade:1,v:t.v};}
        else{const p=pu(t.i);l={x:p[0],z:p[1],h:p[2],e:en.e,P:[...en.P,[t.s.x-OX,t.s.y-OZ],[p[0],p[1]]],rec:0};}}
      if(!l){falla('sitio '+t.k+' '+psn);continue;}
      /* el vehículo libre que llegue antes; si ninguno alcanza, sale otro de su puesto */
      const co=RED.comp[RED.ED[l.e][0]];let m=null;for(const f of FLO){if(f.k!==t.k||f.c!==co||f.li+20>t.a)continue;const r=porRed(f.e,f.p,l.e,l.P[0]);if(!r)continue;const du=r.l/(VEL[t.k]*.62)+75;if(f.li+du>t.a)continue;if(!m||r.l<m.l)m={f,l:r.l,du};}
      if(!m){let b=null;for(const p of PUES){if(p.o||p.c!==co||!cabe(p,t.k))continue;const d=hip(p.x-l.x,p.z-l.z)+p.m;if(!b||d<b.d)b={d,p};}if(!b){falla('sin puesto comp'+co);continue;}const f={k:t.k,c:co,home:b.p,li:-1e9,e:b.p.e,p:b.p.p,tr:[],x:b.p.x,z:b.p.z,h:b.p.h,sal:null};b.p.o=f;FLO.push(f);const r=porRed(f.e,f.p,l.e,l.P[0]);m={f,l:r?r.l:0,du:(r?r.l:0)/(VEL[t.k]*.62)+75};}
      const f=m.f;
      /* si falta mucho, primero vuelve a su puesto */
      if(f.sal&&t.a-f.li>m.du+420)aCasa(f);
      const ida=viaje(f,l.e,l.P);let r=null;for(let k=0;k<14&&!r;k++){const t0=Math.max(f.li+(f.sal?5:0),t.a-m.du+(k<5?-k*35:(k-4)*40));if(f.li>-1e8&&t0<f.li)continue;r=rueda(ida,t0,VEL[t.k],{lento:22,sale:f.sal?16:6,salvo:f.sal&&f.sal.v||t.v});}
      const kk=t.k+psn+(t.fw>0);if(t.z&&r&&OCU[kk]>r.b-60){falla('ocupado '+t.k);continue;}if(!r||r.b>t.b-90){falla(r?'tarde '+t.k:'sin paso '+t.k);continue;}if(r.b>t.a+60)EST.tarde++;EST.espera+=r.es;
      atras_(f,r);r.tk=t;f.tr.push(r);f.li=Math.max(t.b,r.b+90);if(t.z)OCU[kk]=f.li;f.sal=l2;f.e=l2.e;f.p=l2.P[0];if(t.k==='tractor')f.tr.push({t:Math.max(r.b,t.emp?t.v.t0:t.v.t0+t.i+150),b:t.emp?f.li-25:TY.fin(t.v),pega:t});}
    for(const f of FLO){if(!(await cede()))return;if(f.sal)aCasa(f);}
    if(tk===TOK)LISTA=true;window.__sim&&__sim.pide();}
  /* primero sale en reversa los metros por los que entró derecho */
  /* dos puestos vecinos no pueden montarse uno sobre otro con lo que mide cada vehículo */
  const MED={bus:[6.9,1.5],gasolina:[4.7,1.3],comida:[4.4,1.25],banda:[4.7,1.05],mula:[7.6,.9],dolly:[7.6,1.35],tractor:[3.1,1.4],planta:[2.6,.9],escalera:[4,1.05],cargador:[4.8,1.75]};
  const capsu=(p,k)=>{const [l,a]=MED[k],m=l-a,at=k==='mula'||k==='dolly'?-6:0,c=Math.cos(p.h),d=Math.sin(p.h);return[p.x+c*(at-m),p.z+d*(at-m),p.x+c*(at+m),p.z+d*(at+m),a];};
  const cabe=(p,k)=>{const s=capsu(p,k);return!FIJ.some(o=>Math.abs(o[0]-p.x)<20&&Math.abs(o[1]-p.z)<20&&TY.sepa([s],[o])<.5)&&!PUES.some(o=>o.o&&hip(o.x-p.x,o.z-p.z)<22&&TY.sepa([s],[capsu(o,o.o.k)])<.5)&&!RED.ED.some(([i,j])=>{const a=RED.N[i],b=RED.N[j];return hip(a[0]-p.x,a[1]-p.z)<40&&TY.sepa([s],[[...a,...b,2.6]])<0;})&&![[s[0],s[1]],[s[2],s[3]]].some(q=>W.enEdi(q[0],q[1],1.2)||C.LIB(q[0],q[1])<-1.6);};
  const falla=x=>{EST.sin++;(EST.por=EST.por||{})[x]=(EST.por[x]||0)+1;};
  function atras_(f,r){if(f.sal&&f.sal.rec)r.rev=f.sal.rec;}
  /* de donde está hasta la vía, por la red, y de la vía al punto */
  function viaje(f,e,P){const sal=f.sal?reves(f.sal.P):[[f.x,f.z],[f.home.x,f.home.z],f.home.p],r=porRed(f.e,f.p,e,P[0]);const M=r?r.P:[];
    if(f.sal&&f.sal.ade)sal.splice(0,2,sal[0],sal[1]);
    return curva([...sal,...derecha([sal[sal.length-1],...M,P[0]],1.7).slice(M.length?1:0,M.length?-1:undefined),...P]);}
  function aCasa(f){const p=f.home,P=[p.p,[p.x+Math.cos(p.h)*3.2,p.z+Math.sin(p.h)*3.2],[p.x,p.z]],via=viaje(f,p.e,[p.p,[p.x,p.z]]);let r=null;for(let k=0;k<30&&!r;k++)r=rueda(via,f.li+k*30,VEL[f.k],{lento:14,sale:16,salvo:f.sal&&f.sal.v});if(!r){EST.casa=(EST.casa||0)+1;return;}
    EST.espera+=r.es;atras_(f,r);f.tr.push(r);f.li=r.b;f.sal=null;f.x=p.x;f.z=p.z;f.e=p.e;f.p=p.p;f.casa=1;}

  /* ---------- dónde está un vehículo en el segundo t ---------- */
  function enP(r,s){let a=0,b=r.c.length-1;while(b-a>1){const m=(a+b)>>1;if(r.c[m]<=s)a=m;else b=m;}const f=lim((s-r.c[a])/(r.c[b]-r.c[a]||1),0,1);return[r.P[a][0]+(r.P[b][0]-r.P[a][0])*f,r.P[a][1]+(r.P[b][1]-r.P[a][1])*f];}
  function rumbo(r,s,g=1.6){const T=r.c[r.c.length-1],a=enP(r,Math.max(0,Math.min(s,T)-g)),b=enP(r,Math.min(T,s+g));return Math.atan2(b[1]-a[1],b[0]-a[0]);}
  /* {x,z,h,r,s}: r y s sirven para los remolques, que van por el mismo camino más atrás */
  function pos(f,t){const L=f.tr;let a=-1,b=L.length;while(b-a>1){const m=(a+b)>>1;if(L[m].t<=t)a=m;else b=m;}
    if(a<0)return{x:f.home.x,z:f.home.z,h:f.home.h};const r=L[a];if(r.pega)return t<=r.b?{pega:r.pega}:{...suelto(r.pega)};
    const u=Math.min(r.S.length-1,t-r.t),i=Math.floor(u),s=r.S[i]+((r.S[i+1]??r.S[i])-r.S[i])*(u-i),p=enP(r,s);let h=rumbo(r,s);
    if(r.rev&&s<r.rev+4){const hb=h+Math.PI,k=lim((s-r.rev)/4,0,1);h=hb+gira(hb,h)*k*k*(3-2*k);}
    return{x:p[0],z:p[1],h,r,s,v:t<r.b};}
  function suelto(t){const T=t.v.T,i=t.emp?t.i:T.n,n=T.q.nariz+8.3;return{x:T.x[i]-OX+Math.cos(T.h[i])*n,z:T.y[i]-OZ+Math.sin(T.h[i])*n,h:T.h[i]};}

  /* ---------- lo que se dibuja ---------- */
  function copias(t,LAV,modelo,OJO,lejos){
    if(V.listo&&V.ops!==LKO&&V.ops.length&&V.ops[0].tr)programa();
    const L={},pon=(k,x,y,z,h,c,e)=>(L[k]=L[k]||[]).push(x,y,z,h,...(c||[1,1,1]),...(e||[1,1,1,0])),cerca=(x,z)=>hip(x-OJO[0],OJO[1],z-OJO[2])<lejos,pq=new Map();for(const a of LAV)if(a.park)pq.set(a.psn,a);
    for(const f of PUE.fis){if(!cerca(...f.r))continue;let p=null,a=null;for(const g of f.g){const b=pq.get(g.id);if(b&&(!a||b.des>a.des)){a=b;p=PUE.get(g.id);}}p=p||PUE.get(f.g[0].id);
      let D=null,al=3.6,k=0;const m=a&&modelo(a.mod,a.cat);if(m&&m.L>25&&m.yc>2.4){const c=Math.cos(a.h),d=Math.sin(a.h),X=a.x/SC-OX,Z=a.y/SC-OZ,fw=-m.pta[2],b=m.pta[0]-2.55;D=[X+c*fw-d*b,Z+d*fw+c*b,a.h+Math.PI/2];al=m.pta[1];const l=hip(D[0]-f.r[0],D[1]-f.r[1]);if(l>5&&l<62)k=Math.min(lim((t-a.des-60)/80,0,1),lim((a.has-180-t)/80,0,1));k=k*k*(3-2*k);}
      const h0=f.p.h,En=D&&k>0?tunel(p,D,k):[f.r[0]+Math.cos(h0)*f.p.L,f.r[1]+Math.sin(h0)*f.p.L,h0],y=3.6+(al-3.6)*k,dx=En[0]-f.r[0],dz=En[1]-f.r[1],l=hip(dx,dz),h=Math.atan2(dz,dx),ux=dx/l,uz=dz/l,pe=(y-4.6)/l;
      pon('rotonda',f.r[0],0,f.r[1],h);const l1=l*.56,l2=l*.52;pon('tunel',f.r[0]+ux*1.6,4.6+pe*1.6,f.r[1]+uz*1.6,h,0,[1.04,1,l1,pe]);pon('tunel',f.r[0]+ux*(l-l2),4.66+pe*(l-l2),f.r[1]+uz*(l-l2),h,0,[.88,.92,Math.max(.5,l2-1.2),pe]);pon('cabina',En[0],y,En[1],En[2]);const q=l*.74,yk=4.35+pe*q;pon('pata',f.r[0]+ux*q,.6,f.r[1]+uz*q,h,0,[1.25,yk-.7,1,0]);pon('bogie',f.r[0]+ux*q,0,f.r[1]+uz*q,h);}
    /* el tractor va pegado a la nariz mientras empuja o hala */
    const tira=(a,m,emp)=>{const c=Math.cos(a.hs),d=Math.sin(a.hs),X=a.x/SC-OX,Z=a.y/SC-OZ,n=TY.dim(a.mod,a.cat).nariz;pon('barra',X+c*(n+2.75),0,Z+d*(n+2.75),a.hs+Math.PI,0,[1,1,1.14,0]);pon('tractor',X+c*(n+8.3),0,Z+d*(n+8.3),emp?a.hs+Math.PI:a.hs);};
    for(const a of LAV){if(a.yo||a.park)continue;const X=a.x/SC-OX,Z=a.y/SC-OZ;if(!cerca(X,Z))continue;const m=modelo(a.mod,a.cat);if(m.L<=18)continue;if(a.fase==='empuje')tira(a,m,1);else if(a.fase==='hala'||a.fase==='remolque'&&(a.vel>.05||a.o.k!=='L'))tira(a,m,0);}
    for(const f of FLO){const p=pos(f,t);if(p.pega)continue;if(!cerca(p.x,p.z))continue;
      if(f.k==='mula'||f.k==='dolly'){pon('mula',p.x,0,p.z,p.h);const pz=f.k==='mula'?'carreta':'dolly',D=f.k==='mula'?[3.4,6.7,10]:[4,8.2];for(const e of D){let q,h;if(p.r&&!(p.r.rev&&p.s<p.r.rev+4)&&p.s>=e){q=enP(p.r,p.s-e);h=rumbo(p.r,p.s-e);}else{q=[p.x-Math.cos(p.h)*e,p.z-Math.sin(p.h)*e];h=p.h;}pon(pz,q[0],0,q[1],h);}}
      else pon(f.k,p.x,0,p.z,p.h);}
    /* personas y conos: solo donde se está trabajando, y llegan con la gente */
    for(const a of pq.values()){const X=a.x/SC-OX,Z=a.y/SC-OZ;if(hip(X-OJO[0],OJO[1],Z-OJO[2])>lejos*.6)continue;const m=modelo(a.mod,a.cat);if(m.L<18)continue;const re=t-a.des,fa=a.has-t;if(!((re>40&&re<2400)||fa<3000))continue;if(fa<30)continue;const c=Math.cos(a.h),d=Math.sin(a.h),q=(f,b)=>[X+c*f-d*b,0,Z+d*f+c*b];
      if(re>70&&fa>330)for(const g of [1,-1]){pon('cono',...q(m.L/2+2.2,g*1.6),0);pon('cono',...q(-m.L*.03-m.B*.18,g*(m.B/2+1)),0);}
      const n=W.ruido(X,Z)*6,pa=Math.sin(t*.05+n)*1.2;pon('persona',...q(m.L/2+3.4,-2.6),a.h+Math.PI);if(re>150&&fa>560)pon('persona',...q(m.L*.2+2.2+pa*.3,m.r+2.6),a.h+n);}
    return L;}
  return{PUE,RED,acceso,FLO:()=>FLO,pos,copias,programa,PUES,tunel,doorOf,avion,get listo(){return LISTA;},get est(){return{...EST,flota:FLO.length,usadas:PUES.filter(p=>p.o).length,puestos:PUES.length};}};
})();
