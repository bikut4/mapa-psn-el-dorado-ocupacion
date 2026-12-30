/* ===================== v156: PUENTES Y VEHÍCULOS DE SERVICIO DE LA SIMULACIÓN 3D =====================
   - `PUE`: cada PSN de contacto con el puente fijo y la puerta de embarque que le corresponden en el mapa real (la puerta
     lleva el número de la PSN). El túnel gira y se estira desde esa puerta; recogido queda donde no estorba a nadie.
   - Vehículos: hay una flota con su puesto de espera. Cada turno en una PSN pide tareas (`tareas`); la toma el vehículo libre
     que llegue primero, que va por la vía de servicio (`RED`), entra a la PSN esquivando aviones y edificios (`acceso`),
     trabaja y vuelve. Nada aparece ni desaparece: la posición de cada uno en el segundo t sale de sus tramos (`pos`).
   - En el cruce con un avión que rueda, el vehículo espera (`rueda`).
   Los tiempos, la cantidad de vehículos y sus puestos de espera son supuestos: no hay dato público. */
if(PAGINA==='sim')window.__serv=(function(){
  const W=window.__mundo,E=window.__ent,C=window.__ciudad,TY=__tray,V=__platVarias,{dentro,corre,dseg,SITIOS}=W,hip=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c),rad=Math.PI/180,OX=7000/SC,OZ=4300/SC;
  const lim=(x,a,b)=>Math.max(a,Math.min(b,x)),gira=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),SI=Object.fromEntries(SITIOS.map(s=>[s.id,s]));
  const cuerpos=SITIOS.map(s=>TY.cuerpo(s.q,s.x,s.z,s.h)),enBr=(x,z,d=0)=>E.brazos.findIndex(b=>W.cre(b[0],d,x,z));

  /* distancias de seguridad (v158). Con lo que se mueve: OPAIN GOP-PR-0019 (tránsito en plataforma): no se cruza por delante de una
     aeronave en rodaje a menos de 200 m; por detrás se guardan 75 m, o 125 m si es de fuselaje ancho. Hasta 30 km/h, 15 km/h de
     noche y 5 km/h junto a la aeronave. De lado se usa la separación de puesto del RAC 14 / Anexo 14: 3, 4,5 o 7,5 m. */
  const DEL=200,TRAS=q=>q.B>45?125:75,marg=q=>q.B<24?3:q.B<37?4.5:7.5,noche=t=>t<21600||t>=64800,JUNTO=1.39;

  /* ---------- puentes ---------- */
  const doorOf=(s,q)=>{const r=q.w,f=q.L/2-(q.L<40?Math.min(r*2.5,6.6):Math.min(r*2.5,6.6));return[s.x+Math.cos(s.h)*f+Math.sin(s.h)*(r+2.6),s.z+Math.sin(s.h)*f-Math.cos(s.h)*(r+2.6)];};
  /* v159: cada puente sale de la base que se ve en la foto aérea y atiende solo a las PSN que le corresponden. Las que en la tabla de la
     operación son remotas (26, 30, 33, 42, 50, 57 a 68, 77, 78, 82 y 101 a 107) no tienen puente. `sob` = las que quedarían pasando
     por encima de un avión: no se dibujan y embarcan con escaleras */
  /* PSN de dos puentes para aviones D y E (OPAIN GOP-ET-008): el oriental, que normalmente atiende otra PSN, llega a la puerta L2 */
  const DOS={39:['37','38'],53:['52'],56:['55']};
  const puerta2=(s,q)=>{const a=q.av,p=W.puerta2(a.d,a.k);if(!p)return null;const f=q.L/2-p,r=q.w+2.55;return[s.x+Math.cos(s.h)*f+Math.sin(s.h)*r,s.z+Math.sin(s.h)*f-Math.cos(s.h)*r];};
  const PUE=(()=>{const M=new Map(),SOB=[],F=[];
    for(const b of E.puentes){const r=b.r,L=hip(b.c[0]-r[0],b.c[1]-r[1]),h=Math.atan2(b.c[1]-r[1],b.c[0]-r[0]),f={r,fijo:b.t2||0,p:{h,L,S:[...r,...b.c,1.9]},g:[],dos:DOS[b.g[0]]||[]};
      for(const id of b.g){const s=SI[id];if(!s)continue;const d=doorOf(s,s.q),l=hip(d[0]-r[0],d[1]-r[1]),v=[(d[0]-r[0])/l,(d[1]-r[1])/l];
        if(l>48||TY.sepa([[...r,d[0]-v[0]*2.5,d[1]-v[1]*2.5,1.6]],TY.cuerpo(s.q,s.x,s.z,s.h))<0){SOB.push(id);continue;}
        const g={id,r,s,d,l,u:f};f.g.push(g);M.set(id,g);}
      F.push(f);}
    M.fis=F;M.sob=SOB;return M;})();
  /* extremo del puente: 0 = recogido, 1 = pegado al avión */
  function tunel(p,D,f){const g=p.u.p,l=hip(D[0]-p.r[0],D[1]-p.r[1]),h=Math.atan2(D[1]-p.r[1],D[0]-p.r[0]),a=g.h+gira(g.h,h)*lim(f*1.7,0,1),b=g.L+(l-g.L)*lim(f*1.7-.7,0,1);return[p.r[0]+Math.cos(a)*b,p.r[1]+Math.sin(a)*b,gira(0,g.h+gira(g.h,D[2])*f)];}

  /* ---------- la red de vías de servicio ---------- */
  const MED={bus:[6.9,1.5],gasolina:[4.7,1.3],comida:[4.4,1.25],banda:[4.7,1.05],mula:[7.6,.9],dolly:[7.6,1.35],tractor:[3.1,1.4],planta:[2.6,.9],escalera:[4,1.05],cargador:[4.8,1.75]};
  const RED=(()=>{const N=[],A=[],K=new Map(),nodo=p=>{for(const [k,q] of K)if(hip(q[0]-p[0],q[1]-p[1])<1.2)return k;const i=N.length;N.push([p[0],p[1]]);K.set(i,N[i]);A.push([]);return i;};
    const S=[];for(const v of E.vin)for(let i=1;i<v.p.length;i++)if(hip(v.p[i][0]-v.p[i-1][0],v.p[i][1]-v.p[i-1][1])>.3)S.push([v.p[i-1],v.p[i]]);
    /* se parten donde se cruzan o donde una termina sobre otra */
    const cortes=S.map(()=>[0,1]);for(let i=0;i<S.length;i++)for(let j=0;j<S.length;j++){if(i===j)continue;const [a,b]=S[i],[c,d]=S[j],x=b[0]-a[0],y=b[1]-a[1],p=d[0]-c[0],q=d[1]-c[1],k=x*q-y*p;for(const e of [c,d])if(dseg(e[0],e[1],a,b)<4){const t=((e[0]-a[0])*x+(e[1]-a[1])*y)/(x*x+y*y);if(t>0&&t<1)cortes[i].push(t);}
        if(Math.abs(k)>1e-6){const t=((c[0]-a[0])*q-(c[1]-a[1])*p)/k,u=((c[0]-a[0])*y-(c[1]-a[1])*x)/k;if(t>0&&t<1&&u>0&&u<1)cortes[i].push(t);}}
    const T=[],techo=(a,b)=>{const l=hip(a[0]-b[0],a[1]-b[1]);for(let q=0;q<=l+1.9;q+=2){const f=Math.min(1,q/(l||1));if(W.enEdi(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,.6))return true;}return false;},mal=()=>false /* v158: las vías son las pintadas; si un avión tapa una, lo revisa `ajeno` a esa hora */;
    S.forEach(([a,b],i)=>{const c=cortes[i].sort((x,y)=>x-y);const L=hip(b[0]-a[0],b[1]-a[1]),t=[0];for(const x of c)if((x-t[t.length-1])*L>1.3)t.push(x);if(1-t[t.length-1]>1e-9){if((1-t[t.length-1])*L<1.3&&t.length>1)t[t.length-1]=1;else t.push(1);}
      for(let k=1;k<t.length;k++){const n=Math.max(1,Math.round((t[k]-t[k-1])*L/22));for(let j=0;j<n;j++){const p=t[k-1]+(t[k]-t[k-1])*j/n,q=t[k-1]+(t[k]-t[k-1])*(j+1)/n;T.push([[a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p],[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]]);}}});
    let cer=0;const ED=[],nue=[];for(const [a,b] of T){if(techo(a,b)){cer++;if(window.__cer)__cer.push([a,b]);continue;}const i=nodo(a),j=nodo(b);if(i===j||A[i].some(e=>e[0]===j))continue;const l=hip(N[i][0]-N[j][0],N[i][1]-N[j][1]);A[i].push([j,l]);A[j].push([i,l]);ED.push([i,j]);}
    /* extremos sueltos a menos de 12 m de otra vía: se unen */
    N.forEach((p,i)=>{if(A[i].length!==1)return;let b=null;N.forEach((q,j)=>{if(j===i||A[i].some(e=>e[0]===j))return;const d=hip(p[0]-q[0],p[1]-q[1]);if(d<13&&(!b||d<b.d))b={d,j};});if(b&&!mal(p,N[b.j])){A[i].push([b.j,b.d]);A[b.j].push([i,b.d]);ED.push([i,b.j]);}});
    let comp,c,tam;const cuenta=()=>{comp=N.map(()=>-1);c=0;tam=[];N.forEach((_,i)=>{if(comp[i]>=0)return;const P=[i];comp[i]=c;tam[c]=1;while(P.length)for(const [j] of A[P.pop()])if(comp[j]<0){comp[j]=c;tam[c]++;P.push(j);}c++;});};cuenta();
    /* donde una PSN nueva tapó la vía, se empalman los pedazos por el paso libre más corto (hasta 130 m) */
    const celB=new Map(),tapa=(x,z)=>{const i=Math.round(x/2),j=Math.round(z/2),k=i*8192+j;let r=celB.get(k);if(r===undefined){x=i*2;z=j*2;r=W.enEdi(x,z,4)||C.MAS.some(m=>hip(m[0]-x,m[1]-z)<3)||W.COLU.some(m=>hip(m[0]-x,m[1]-z)<2.4);celB.set(k,r);}return r;},NO=new Set(),
    libre=(a,b)=>{const l=hip(a[0]-b[0],a[1]-b[1]),kk=a+'|'+b;if(NO.has(kk))return false;NO.add(kk);for(let s=0;s<=l;s+=4)if(tapa(a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l))return false;if(mal(a,b))return false;for(let s=0;s<=l;s+=2){const x=a[0]+(b[0]-a[0])*s/l,z=a[1]+(b[1]-a[1])*s/l;if(tapa(x,z))return false;}NO.delete(kk);return true;};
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
    const mio=TY.cuerpo(q,sx,sz,s.h),VE=[];SITIOS.forEach((o,j)=>{if(o.id!==id&&hip(o.x-sx,o.z-sz)<RA+45&&TY.sepa(mio,cuerpos[j])>.5)VE.push([cuerpos[j],marg(o.q)]);});
    const marca=(S,r,f)=>{const a=Math.max(0,Math.floor((Math.min(S[0],S[2])-r-x0)/PASO)),b=Math.min(n-1,Math.ceil((Math.max(S[0],S[2])+r-x0)/PASO)),c=Math.max(0,Math.floor((Math.min(S[1],S[3])-r-z0)/PASO)),d=Math.min(n-1,Math.ceil((Math.max(S[1],S[3])+r-z0)/PASO));for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)if(dseg(x0+i*PASO,z0+j*PASO,[S[0],S[1]],[S[2],S[3]])<r)f(j*n+i);};
    const no=i=>{bl[i]=1;},caro=v=>i=>{co[i]=Math.max(co[i],v);},avion=(B,mia,mg)=>B.forEach((S,j)=>{const g=mia?2.2:3.4;if(j===0||j>2)marca(S,S[4]+g,no);else{const m=[S[0]+(S[2]-S[0])*.60,S[1]+(S[3]-S[1])*.60];marca([S[0],S[1],...m],S[4]+g+.2,no);marca(S,S[4]+g+.4,caro(7));}marca(S,S[4]+1.3+(mia?2.4:mg),caro(mia?2:5));});
    /* el eje por donde entra y sale el avión, y las calles: se cruzan solo si no hay otro camino */
    const c=Math.cos(s.h),d=Math.sin(s.h);marca([sx-c*q.L*.5,sz-d*q.L*.5,sx-c*110,sz-d*110],q.B*.42,caro(3));
    for(const [B,g] of VE)avion(B,0,g);avion(mio,1);
    const pz=(P,r)=>{const X=P.map(p=>p[0]),Z=P.map(p=>p[1]);if(Math.min(...X)>x0+2*RA||Math.max(...X)<x0||Math.min(...Z)>z0+2*RA||Math.max(...Z)<z0)return;for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!bl[j*n+i]&&dentro(P,x0+i*PASO,z0+j*PASO))bl[j*n+i]=1;P.forEach((p,i)=>marca([...p,...P[(i+1)%P.length]],r,no));};
    for(const b of W.EDI)pz(b.p,1.7);for(const p of [...W.COLU.map(c=>[c[0],c[1],2.0]),...C.MAS.map(m=>[m[0],m[1],2.3])])marca([p[0],p[1],p[0],p[1]],p[2],no);
    for(const [a,b] of E.MUR)if(hip(a[0]-sx,a[1]-sz)<RA+90)marca([...a,...b],2.6,no); /* hangar y recinto de motores: se entra solo por el frente */
    for(const f of PUE.fis||[]){marca([...f.r,...f.r],3.9,no);const S=f.p.S;marca(S,3.4,caro(8));}const P=PUE.get(id);if(P){const D=doorOf({x:sx,z:sz,h:s.h},q);marca([...P.r,...D],3.4,caro(9));marca([D[0],D[1],D[0],D[1]],3.2,no);}
    if(q.w>2.4)for(const f of PUE.fis||[])if(f.dos.includes(id)){const D=puerta2({x:sx,z:sz,h:s.h},q);if(D){marca([...f.r,...D],3.4,caro(9));marca([D[0],D[1],D[0],D[1]],3.2,no);}}
    /* los sitios de trabajo de los demás vehículos: se rodean */
    const vz=new Set();for(const b of [6000,20000])for(const T of tareas({psn:id,a:1000,b},q,q.k,'C')){const kk=T.k+T.fw;if(vz.has(kk))continue;vz.add(kk);const x=sx+c*T.fw-d*T.de,z=sz+d*T.fw+c*T.de,S=capsu({x,z,h:s.h+T.h*rad},T.k);marca(S,S[4]+1.9,caro(5));}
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
  /* las calles del parqueadero de buses son de un solo sentido: por ellas se va por el centro */
  const enLote=(x,z)=>x>-262&&x<-165&&z>80&&z<195&&E.buses.vias.some(v=>v.some((b,i)=>i&&dseg(x,z,v[i-1],b)<3));
  const derecha=(P,D)=>{P=quita(P);const n=P.length;if(n<2)return P;return P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],x=b[0]-a[0],z=b[1]-a[1],l=hip(x,z)||1,d=enLote(p[0],p[1])?0:D;return[p[0]-z/l*d,p[1]+x/l*d];});};
  function curva(P,r=7){P=quita(P);const c=suma(P),T=c[c.length-1],n=Math.max(2,Math.ceil(T/1.2)),R=[];let j=0;for(let i=0;i<=n;i++){const s=T*i/n;while(j<c.length-2&&c[j+1]<s)j++;const f=(s-c[j])/(c[j+1]-c[j]||1);R.push([P[j][0]+(P[j+1][0]-P[j][0])*f,P[j][1]+(P[j+1][1]-P[j][1])*f]);}
    const w=Math.round(r/2.4);for(let k=0;k<2;k++){const Q=R.map((p,i)=>{const m=Math.min(w,i,n-i);let x=0,z=0;for(let e=-m;e<=m;e++){x+=R[i+e][0];z+=R[i+e][1];}return[x/(2*m+1),z/(2*m+1)];});for(let i=0;i<=n;i++)R[i]=Q[i];}return R;}
  /* punto de enlace en la vía: arista e, punto p. Camino por la red entre dos enlaces */
  function porRed(e1,p1,e2,p2){if(e1===e2)return{P:[],l:hip(p1[0]-p2[0],p1[1]-p2[1])};let b=null;for(const i of RED.ED[e1]){const D=RED.desde(i);for(const j of RED.ED[e2]){const l=hip(p1[0]-RED.N[i][0],p1[1]-RED.N[i][1])+D.d[j]+hip(p2[0]-RED.N[j][0],p2[1]-RED.N[j][1]);if(l<1e8&&(!b||l<b.l))b={l,i,j,D};}}if(!b)return null;const P=[];for(let k=b.j;k>=0;k=b.D.pr[k])P.push(RED.N[k]);return{P:P.reverse(),l:b.l};}

  /* ---------- puestos de espera: concreto libre al lado de la vía ---------- */
  const PUES=(()=>{const o=[];const enP=(x,z)=>E.plata.some(p=>W.cre(p,0,x,z));
    const BU=E.buses.p,hb=E.buses.h*rad,ub=[Math.cos(hb),Math.sin(hb)],wb=[-.795,-.607],enlace=(x,z)=>{let m=null;RED.ED.forEach(([i,j],e)=>{const a=RED.N[i],b=RED.N[j],X=b[0]-a[0],Z=b[1]-a[1],t=lim(((x-a[0])*X+(z-a[1])*Z)/(X*X+Z*Z),0,1),p=[a[0]+X*t,a[1]+Z*t],d=hip(p[0]-x,p[1]-z);if(!m||d<m.d)m={d,e,p};});return m;};
    /* se usa un puesto de por medio: con todos llenos, la cola del que sale barre al vecino */
    let fi=0;for(const [k,[x,z]] of BU.entries()){if(k&&hip(x-BU[k-1][0],z-BU[k-1][1])>9)fi=k;if((k-fi)%2||k===25)continue;const q=(d,w)=>[x+ub[0]*d+wb[0]*w,z+ub[1]*d+wb[1]*w],a=enlace(...q(-13,-9)),b=enlace(...q(13,9));o.push({x,z,h:hb+Math.PI,e:a.e,p:a.p,u:ub,g:1,c:RED.comp[RED.ED[a.e][0]],o:null,m:0,bus:{x,z,h:hb,e:a.e,eb:b.e,a:a.p,b:b.p,ent:[a.p,q(-11,0),[x,z]],sal:[[x,z],q(11,0),b.p],rev:0}});}
    RED.ED.forEach(([i,j],e)=>{if(RED.tam[RED.comp[i]]<10)return;const a=RED.N[i],b=RED.N[j],l=hip(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];for(let s=2.2;s<l;s+=4.4)for(const g of [1,-1])for(const d of [7,9.5,12,18]){const x=a[0]+u[0]*s-u[1]*g*d,z=a[1]+u[1]*s+u[0]*g*d;if(o.some(p=>hip(p.x-x,p.z-z)<(p.bus?10:4.2)))continue;const p=(m,n)=>[x+u[0]*n-u[1]*g*m,z+u[1]*n+u[0]*g*m];
          if(![[0,0],[4,0],[-3,0],[4,1.5],[4,-1.5]].every(q=>enP(...p(...q)))||[-3,0,4,6].some(m=>{const q=p(m,0);return W.enEdi(q[0],q[1],1);})||[-3,0,4].some(m=>C.LIB(...p(m,0))<(m<0?-2:.8))||PUE.fis.some(f=>hip(f.r[0]-x,f.r[1]-z)<16)||E.brazos.some(b=>W.cre(b[0],5,x,z))||C.MAS.some(m=>hip(m[0]-x,m[1]-z)<5)||W.COLU.some(m=>hip(m[0]-x,m[1]-z)<5))continue;
          o.push({x,z,h:Math.atan2(-u[0]*g,u[1]*g),e,p:[a[0]+u[0]*s,a[1]+u[1]*s],u,g,c:RED.comp[i],o:null,m:[8,16,28,45].reduce((a,m)=>a+(W.enEdi(x,z,m)?0:90),0)});}});return o;})();

  /* ---------- tareas de cada estancia ---------- */
  const LAR={mula:15,cargador:5,gasolina:5.4,comida:4.6,bus:7.2,escalera:4.2,banda:4.6,planta:2.2,tractor:3.3,dolly:15};
  const carga=(z,mod)=>/F$/.test(mod||'')||(z.e?z.e.z==='carga'||!!z.e.carga||esCarga({cs:z.e.vuelo||'',vuelo:z.e.vuelo||''}):/^E/.test(z.psn));
  /* [tipo, adelante, derecha, rumbo respecto al avión, llega, se va, entra derecho por detrás] */
  function tareas(z,q,mod,cat){const a=z.a,b=z.b,r=q.w,L=q.L,B=q.B,ca=carga(z,mod),con=PUE.has(z.psn)&&L>25&&!esChico(cat,mod),o=[],n=W.ruido(a*.01+L,z.psn.charCodeAt(z.psn.length-1)),az=i=>W.ruido(n*97,i),la=a>0,lb=b<86400,lar=b-a>9000;if(L<18||z.e&&z.e.pm||z.psn==='G1'||z.psn==='G2')return o;
    const ch=esChico(cat,mod),T=(k,fw,de,h,x,y)=>{if(y-x>150&&x<86000)o.push({k,fw,de,h,a:x,b:y});};
    const lapso=(k,fw,de,h,x0,x1,y0,y1)=>{ /* llega x0 s después de parquear y se va y1 antes de salir; si la estancia es larga, son dos visitas */
      if(!lar)T(k,fw,de,h,a+x0,b-y1);else{if(la)T(k,fw,de,h,a+x0,a+x1);if(lb)T(k,fw,de,h,b-y0,b-y1);}};
    /* v159: los ATR y demás aviones pequeños no usan puente, escaleras, bandas ni cargador: traen su escalerilla atrás a la izquierda y
       el equipaje sube a mano por la puerta de adelante. En el Puente Aéreo los pasajeros van a pie; en las remotas, en bus */
    if(ch){lapso('mula',L/2-7,-(r+5),0,150+az(1)*60,1100,2300,520+az(2)*60);lapso('planta',L/2+1.5,r+3,180,70,1300,2500,330);if((lb||!la)&&az(6)>.35)T('gasolina',-1,B/2+3.6,180,lar?b-2500:a+500,lar?b-1500:Math.min(a+1200,b-700));
      if(z.psn[0]!=='F'){const e=-L/2-3;if(la)T('bus',e,-(r+8),0,a+90,a+620);if(lb)T('bus',e,-(r+8),0,b-1500,b-560);}return o;}
    if(ca&&L>34){lapso('cargador',L*.27,-(r+5.6),90,240,3300,5200,700);lapso('dolly',L*.27+4,-(r+15),180,420,3200,5000,800);if(B>40)lapso('banda',-L*.30,r+4.8,-90,300,2400,4200,760);}
    else{lapso('banda',L*.2,r+4.6,-90,120+az(1)*60,1500,3000,560+az(2)*60);lapso('mula',L*.2-3.5,r+8.4,-90,170+az(3)*60,1400,2900,620+az(4)*60);if(az(5)>.35&&L>30){lapso('banda',-L*.25,r+4.6,-90,170,1300,2700,600);}}
    if(!ca)lapso('planta',L/2-1.2,r+3,180,75,1500,3000,430);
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
  /* metros que le sobran a un punto, después de la separación de seguridad, contra el avión en movimiento más cercano */
  let SEG=new Map(); /* los aviones que se mueven en cada segundo: se arma una vez y se vacía al terminar */
  function enSeg(t){let L=SEG.get(t);if(L)return L;L=[];for(const v of MIN[lim(Math.floor(t/60),0,1440)]){if(t<v.t0||t>TY.fin(v))continue;const i=Math.round(TY.idx(v,t)),T=v.T;if(T.z[i]>12)continue;L.push([T.x[i]-OX,T.y[i]-OZ,T.q.r,v,i,null]);}SEG.set(t,L);return L;}
  function avion(x,z,t,salvo){let m=1e9;for(const e of enSeg(Math.round(t))){if(e[3]===salvo)continue;const g=marg(e[3].T.q),l=e[2]+g+Math.min(14,m),dx=e[0]-x,dz=e[1]-z;if(dx>l||dx<-l||dz>l||dz<-l||dx*dx+dz*dz>l*l)continue;for(const S of e[5]||(e[5]=TY.cuer(e[3],e[4])))m=Math.min(m,dseg(x+OX,z+OZ,[S[0],S[1]],[S[2],S[3]])-S[4]-g);}return m;}
  /* cuándo no se puede cruzar por un punto: desde que un avión que va a pasar por ahí está a 200 m hasta que quedó 75 o 125 m
     adelante. Remolcado o empujado, con los motores apagados y guías a los lados: 60 y 15 m. Y mientras prende motores y arranca,
     nadie pasa por detrás. Se calcula una vez por cuadro de 4 m */
  let VED=new Map(),BLQ=new Map(),CHO=[];const B64=64;
  function vedaArma(){VED=new Map();BLQ=new Map();CHO=[];const F=TY.IF;for(const o of V.ops){const v=o.tr,T=v.T,q=T.q;if(!T.cs){T.cs=new Float32Array(T.n+1);for(let i=1;i<=T.n;i++)T.cs[i]=T.cs[i-1]+hip(T.x[i]-T.x[i-1],T.y[i]-T.y[i-1]);}
      let k0=null,r=null;for(let i=0;i<=T.n;i++){if(T.z[i]>12){r=null;k0=null;continue;}const k=Math.floor((T.x[i]-OX)/B64)*4096+Math.floor((T.y[i]-OZ)/B64);if(k===k0){r[2]=i;continue;}k0=k;r=[v,i,i];(BLQ.get(k)||BLQ.set(k,[]).get(k)).push(r);}
      if(o.k==='S'&&T.sale){const i=T.sale,c=Math.cos(T.h[i]),d=Math.sin(T.h[i]),x=T.x[i]-OX,z=T.y[i]-OZ,a=q.L/2;CHO.push([x-c*a,z-d*a,x-c*(a+TRAS(q)),z-d*(a+TRAS(q)),Math.max(9,q.B*.36),TY.hora(v,i)-60,TY.hora(v,i)+25,v]);}}}
  function veda(x,z){const i=Math.round(x/4),j=Math.round(z/4),k=i*8192+j;let r=VED.get(k);if(r)return r;r=[];x=i*4;z=j*4;const F=TY.IF,a=Math.floor(x/B64),b=Math.floor(z/B64),J=new Map();
    for(let p=a-1;p<=a+1;p++)for(let q=b-1;q<=b+1;q++)for(const [v,i0,i1] of BLQ.get(p*4096+q)||[]){const T=v.T,R=T.q.B/2+marg(T.q)+2;let u=J.get(v);for(let e=i0;e<=i1;e++)if(hip(T.x[e]-OX-x,T.y[e]-OZ-z)<R){if(!u)J.set(v,u=[e,e]);if(e<u[0])u[0]=e;if(e>u[1])u[1]=e;}}
    for(const [v,[e,g]] of J){const T=v.T,q=T.q,tow=f=>f===F.empuje||f===F.hala||f===F.remolque,m=q.L/2;let p=e,s=g;const d1=T.cs[e]-m-(tow(T.f[e])?60:DEL),d2=T.cs[g]+m+(tow(T.f[g])?15:TRAS(q));while(p>0&&T.cs[p]>d1)p--;while(s<T.n&&T.cs[s]<d2&&T.z[s]<12)s++;r.push([TY.hora(v,p),TY.hora(v,s,1),v]);}
    for(const c of CHO)if(dseg(x,z,[c[0],c[1]],[c[2],c[3]])<c[4])r.push([c[5],c[6],c[7]]);
    VED.set(k,r);return r;}
  const vedado=(x,z,t,salvo)=>veda(x,z).some(r=>t>r[0]&&t<r[1]&&r[2]!==salvo);
  /* ¿el punto está sobre una calle de rodaje o un carril de entrada? Ahí ningún vehículo se detiene */
  const FR=[];for(const t of W.CALLES)for(let i=1;i<t.l.length;i++)FR.push([t.l[i-1],t.l[i],Math.min(20,t.w/2+7)]);for(const c of W.CARRIL)for(let i=1;i<c.length;i++)FR.push([c[i-1],c[i],17]);
  for(const f of FR)f.push(Math.min(f[0][0],f[1][0])-f[2],Math.max(f[0][0],f[1][0])+f[2],Math.min(f[0][1],f[1][1])-f[2],Math.max(f[0][1],f[1][1])+f[2]);
  const CAL=new Map(),calle=(x,z)=>{const i=Math.round(x/2),j=Math.round(z/2),k=i*8192+j;let r=CAL.get(k);if(r===undefined){x=i*2;z=j*2;r=FR.some(f=>x>f[3]&&x<f[4]&&z>f[5]&&z<f[6]&&dseg(x,z,f[0],f[1])<f[2]);CAL.set(k,r);}return r;};
  /* recorre P saliendo en t; frena en las curvas y al llegar. Antes de cruzar una calle espera a que esté libre todo el cruce y ya
     no para hasta salir de ella. Devuelve los metros recorridos en cada segundo */
  function rueda(P,t,vm,o={}){vm=Math.min(vm,noche(t)?4.16:8.33);const c=P.c||(P.c=suma(P)),T=c[c.length-1],n=P.length,vv=P.vv||new Float32Array(n),K=P.k||(P.k=Uint8Array.from(P,p=>calle(p[0],p[1])?1:0));if(!P.vv){P.vv=vv;for(let i=0;i<n;i++){const a=Math.max(0,i-3),b=Math.min(n-1,i+3),g=i>2&&i<n-3?Math.abs(gira(Math.atan2(P[i][1]-P[a][1],P[i][0]-P[a][0]),Math.atan2(P[b][1]-P[i][1],P[b][0]-P[i][0]))):0;vv[i]=Math.min(vm,1.9/Math.max(.2,g*1.6),.7+Math.sqrt(2*.8*(T-c[i])),o.lento&&T-c[i]<o.lento?(T-c[i]<o.lento*.6?JUNTO:2.4):99,o.sale&&c[i]<o.sale?(c[i]<o.sale*.6?JUNTO:2.4):99);}}
    const S=[0];let s=0,v=0,j=0,q=t,es=0;const pt=x=>{let i=Math.min(j,n-2);while(i<n-2&&c[i+1]<x)i++;while(i>0&&c[i]>x)i--;const f=(x-c[i])/(c[i+1]-c[i]||1);return[P[i][0]+(P[i+1][0]-P[i][0])*f,P[i][1]+(P[i+1][1]-P[i][1])*f];};
    /* el cruce que empieza en i, saliendo en q a velocidad v0 */
    const cruza=(i,q,v0)=>{let x=q+1,w=Math.max(1,v0),u=0;for(;i<n-1&&K[i];i++){const d=c[i+1]-c[i];w=Math.min(vv[i],w+1.1*d/w);x+=d/w;u+=d;if(u>4){u=0;if(vedado(P[i][0],P[i][1],x,o.salvo))return false;for(const e of [-2,3,9])if(avion(P[i][0],P[i][1],x+e,o.salvo)<3)return false;}}return true;};
    let den=K[0];if(den&&!cruza(0,q,1))return null;
    while(s<T-.02){while(j<n-2&&c[j+1]<=s)j++;let w=Math.min(vv[j],v+1.1),para=false;const f=s+w+w*1.4+o.lar;
      if(den){if(!K[j])den=0;}if(!den){let i=j;while(i<n-1&&!K[i]&&c[i]<f)i++;if(K[i]&&c[i]<f){if(cruza(i,q+(c[i]-s)/Math.max(1.5,w),w))den=1;else para=true;}}
      if(!K[j]||s<20){const A=pt(Math.min(T,s+w+3)),B=pt(Math.min(T,s+w*3+7)),D=Math.min(avion(...A,q+1,o.salvo),avion(...A,q+4,o.salvo),avion(...B,q+4,o.salvo),avion(...B,q+9,o.salvo));if(D<1.6)para=true;}
      if(para){w=0;den=K[j];es++;if(avion(...pt(s),q+1,o.salvo)<1.4||es>600)return null;}
      v=w;s=Math.min(T,s+w+(w?.02:0));S.push(s);q++;if(S.length>3000)return null;}
    return{t,b:t+S.length-1,P,c,S,es};}
  /* ---------- quién está dónde: ningún vehículo entra donde ya va a estar otro ----------
     Los que ruedan se anotan cada 2 segundos; los que están quietos, una sola vez con su intervalo. */
  let XM=new Float32Array(6e5),XF=new Int32Array(1e5),XS=new Int32Array(1e5),XN=0,CAB=new Int32Array(45000).fill(-1),QU=new Map();
  const limpiaX=()=>{XN=0;CAB.fill(-1);QU=new Map();};
  const anota=(sl,S,f)=>{if(sl<0||sl>=CAB.length)return;if(XN>=XF.length){const m=new Float32Array(XM.length*2);m.set(XM);XM=m;const a=new Int32Array(XF.length*2);a.set(XF);XF=a;const b=new Int32Array(XS.length*2);b.set(XS);XS=b;}XM.set(S,XN*6);XF[XN]=f;XS[XN]=CAB[sl];CAB[sl]=XN++;};
  const pega2=(a,b,o)=>{const r=a[4]+b[o+4]+.25;if(Math.min(a[0],a[2])-r>Math.max(b[o],b[o+2])||Math.max(a[0],a[2])+r<Math.min(b[o],b[o+2])||Math.min(a[1],a[3])-r>Math.max(b[o+1],b[o+3])||Math.max(a[1],a[3])+r<Math.min(b[o+1],b[o+3]))return false;return TY.sepa([a],[[b[o],b[o+1],b[o+2],b[o+3],b[o+4]]])<.25;};
  const celdas=S=>{const o=[];for(let i=Math.floor((Math.min(S[0],S[2])-4)/16);i<=Math.floor((Math.max(S[0],S[2])+4)/16);i++)for(let j=Math.floor((Math.min(S[1],S[3])-4)/16);j<=Math.floor((Math.max(S[1],S[3])+4)/16);j++)o.push(i*4096+j);return o;};
  const quieto=(S,a,b,f)=>{const o={S,a,b,f};for(const c of celdas(S))(QU.get(c)||QU.set(c,[]).get(c)).push(o);};
  /* ¿choca S en el instante t (o quieto entre t y t2)? */
  const choca=(L,t,t2,f)=>{for(const S of L){for(let k=Math.max(0,Math.floor(t/2)),e=Math.min(CAB.length-1,Math.floor(t2/2));k<=e;k++)for(let i=CAB[k];i>=0;i=XS[i])if(XF[i]!==f&&pega2(S,XM,i*6))return true;
      for(const c of celdas(S))for(const o of QU.get(c)||[])if(o.f!==f&&o.a<=t2&&o.b>=t&&pega2(S,o.S,0))return true;}return false;};
  /* lo que ocupa el vehículo k cuando va en el metro s del recorrido r; los trenes, por tramos */
  const TREN={mula:[-6.5,-11.6],dolly:[-6,-11]};
  function bulto(r,s,k){const p=enP(r,s),T=TREN[k];let h=rumbo(r,s);if(r.rev&&s<r.rev+2)h+=Math.PI;const [l,a]=MED[T?'tractor':k],m=l-a,c=Math.cos(h),d=Math.sin(h),o=[[p[0]-c*m,p[1]-d*m,p[0]+c*m,p[1]+d*m,a]];
    if(T){let u=[p[0],p[1]];for(const e of T){let q;if(s+e>=0&&!(r.rev&&s<r.rev+4))q=enP(r,s+e);else q=[p[0]+c*e,p[1]+d*e];o.push([u[0],u[1],q[0],q[1],1.05]);u=q;}}return o;}
  /* ¿algún avión que se mueve pasa por donde el vehículo va a trabajar? */
  const barrido=(S,a,b,v)=>{for(let t=a;t<=b;t+=3)if(MIN[lim(Math.floor(t/60),0,1440)].length)for(const f of [0,.25,.5,.75,1])if(avion(S[0]+(S[2]-S[0])*f,S[1]+(S[3]-S[1])*f,t,v)<S[4])return true;return false;};
  /* ¿el sitio de trabajo queda debajo de un avión parqueado en otra PSN a esa hora? (dos PSN que casi nunca se usan a la vez) */
  const parado=(S,a,b,psn)=>V.parq.some(z=>{if(z.psn===psn||z.a>=b||z.b<=a||hip(z.s.x-OX-S[0],z.s.y-OZ-S[1])>z.s.q.r+12)return false;return TY.sepa([[S[0]+OX,S[1]+OZ,S[2]+OX,S[3]+OZ,S[4]]],z.s.c)<.6;});
  /* ni pasa pegado a un avión parqueado en otra PSN: donde la vía le queda debajo de la cola, espera a que se vaya */
  let PQC=new Map();const pqArma=()=>{PQC=new Map();for(const z of V.parq){const x=z.s.x-OX,y=z.s.y-OZ,R=z.s.q.r+6;for(let i=Math.floor((x-R)/32);i<=Math.floor((x+R)/32);i++)for(let j=Math.floor((y-R)/32);j<=Math.floor((y+R)/32);j++){const k=i*4096+j;(PQC.get(k)||PQC.set(k,[]).get(k)).push(z);}if(!z.w)z.w=z.s.c.map(c=>[c[0]-OX,c[1]-OZ,c[2]-OX,c[3]-OZ,c[4]]);}};
  const ajeno=(L,t,psn)=>{const p=L[0];for(const z of PQC.get(Math.floor(p[0]/32)*4096+Math.floor(p[1]/32))||[])if(z.psn!==psn&&z.a<=t&&z.b>t&&TY.sepa(L,z.w)<1.2)return true;return false;};
  const choque=(r,k,f,psn)=>{for(let i=0;i<r.S.length;i+=2){const L=bulto(r,r.S[i],k);if(choca(L,r.t+i,r.t+i,f)||ajeno(L,r.t+i,psn))return true;}return false;};
  const apunta=(r,k,f)=>{for(let i=0;i<r.S.length;i+=2)for(const S of bulto(r,r.S[i],k))anota(Math.floor((r.t+i)/2),S,f);};
  const reves=P=>P.slice().reverse();
  /* el sitio de trabajo y por dónde se llega: camino de ida desde la vía; los últimos metros, derecho */
  function lugar(id,q,k,fw,de,hr,s){const c=Math.cos(s.h),d=Math.sin(s.h),x=s.x-OX+c*fw-d*de,z=s.y-OZ+d*fw+c*de,h=s.h+hr*rad,u=[Math.cos(h),Math.sin(h)],A=acceso(id,q);
    const m=k==='bus'?[12,9,6,3,0]:k==='tractor'||k==='gasolina'||k==='planta'?[3,0]:[8,6,4,2.5];for(const e of m){const p=[x-u[0]*e,z-u[1]*e];if(!A.libre(...p))continue;const r=A.hasta(...p);if(r)return{x,z,h,e:r.e,P:[...r.P,p,[x,z]],i:r.P[0],u,rec:e};}return null;}
  /* el tractor: dónde se engancha y dónde suelta, con el camino de cada punto */
  function remol(t){const psn=t.psn,q=t.q,n=q.nariz;
    const en=lugar(psn,q,'tractor',n+8.3,0,0,t.s)||lugar(psn,q,'tractor',n+8.3,5,0,t.s)||lugar(psn,q,'tractor',n+8.3,-5,0,t.s);if(!en)return null;let l=en,l2=en;
        const T=t.v.T,pu=i=>[T.x[i]-OX+Math.cos(T.h[i])*(n+8.3),T.y[i]-OZ+Math.sin(T.h[i])*(n+8.3),T.h[i]];
        if(t.emp&&t.emp.k==='T'){const S=TY.SITIO(t.emp.dest,q),e2=lugar(t.emp.dest,q,'tractor',n+8.3,0,0,S)||lugar(t.emp.dest,q,'tractor',n+8.3,5,0,S)||lugar(t.emp.dest,q,'tractor',n+8.3,-5,0,S);if(!e2)return null;l2={...e2,rec:0};}
        else if(t.emp){const p=pu(t.i),w=[Math.cos(p[2]),Math.sin(p[2])];/* suelta la barra, se aparta hacia el lado de la PSN y vuelve por ella, lejos de la punta del ala */
          const X=t.s.x-OX-p[0],Z=t.s.y-OZ-p[1],g=X*-w[1]+Z*w[0]>0?1:-1,at=X*w[0]+Z*w[1],la=(d,e)=>[p[0]+w[0]*d-w[1]*g*e,p[1]+w[1]*d+w[0]*g*e],m=q.B/2+7,Q=[la(7,2.5),la(6,9)];if(Math.abs(X*-w[1]+Z*w[0])>q.B*.45&&at<-8)Q.push(la(Math.max(at*.35,-9),m));
          l2={x:p[0],z:p[1],h:p[2],e:en.e,P:[...en.P,...Q.reverse(),[p[0]+w[0]*5,p[1]+w[1]*5],[p[0],p[1]]],rec:0,ade:1,v:t.v};}
        else{const p=pu(t.i);l={x:p[0],z:p[1],h:p[2],e:en.e,P:[...en.P,[t.s.x-OX,t.s.y-OZ],[p[0],p[1]]],rec:0};}
    return[l,l2];}
  /* v170: mientras se reproduce o se mueve la cámara, trabaja un rato corto después de cada cuadro; antes llenaba todo el tiempo libre y la
     imagen iba a saltos el primer minuto. Quieto, sigue de largo */
  const OCU=()=>!document.hidden&&(V.juega||window.__sim&&__sim.tocando),DEP=async()=>new Promise(r=>OCU()?requestAnimationFrame(()=>setTimeout(r,0)):setTimeout(r,0));
  async function programa(){const tk=++TOK;LISTA=false;LKO=V.ops;indice();vedaArma();pqArma();FLO=[];for(const p of PUES){p.o=null;p.x0=null;p.no=null;}limpiaX();YA.clear();SEG=new Map();TS=[...new Set(V.ops.map(o=>o.tr.T))];const TA=[];EST={tareas:0,sin:0,tarde:0,espera:0};let ul=performance.now();const cede=async()=>{if(performance.now()-ul>(OCU()?7:14)){await DEP();ul=performance.now();}return tk===TOK&&V.ops===LKO;};
    for(const z of V.parq){const e=z.e,q=TY.dim(e.modelo,e.cat),s=TY.SITIO(z.psn,q);for(const t of tareas(z,q,e.modelo,e.cat))TA.push({...t,z,q,s});}
    /* tractores: el que empuja llega antes y vuelve cuando suelta el avión; el que recibe a un avión remolcado lo espera en la calle */
    for(const o of V.ops){const v=o.tr,T=v.T,q=T.q,F=TY.IF;if(o.k!=='L'&&q.L>18){let f=0;for(let i=0;i<=T.n;i++)if([F.empuje,F.hala,F.remolque].includes(T.f[i]))f=i;const psn=o.k==='T'&&o.de0?o.psn:o.psn;TA.push({k:'tractor',emp:o,psn,q,s:TY.SITIO(psn,q),a:v.t0-300,b:TY.hora(v,f,1)+25,i:f,v});}
      else if(o.k==='L'&&q.L>18){const f=T.f.indexOf(F.remolque);if(f>=0)TA.push({k:'tractor',rec:o,psn:o.psn,q,s:TY.SITIO(o.psn,q),a:v.t0+f+110,b:TY.fin(v)+40,i:f,v});}}
    for(const o of V.ops){const v=o.tr,T=v.T,q=T.q,F=TY.IF;if(q.L<=18)continue;for(let i=0;i<=T.n;i++)if([F.empuje,F.hala,F.remolque].includes(T.f[i])){const g=Math.floor(TY.hora(v,i)/2);if(g===anota.g)continue;anota.g=g;const c=Math.cos(T.h[i]),d=Math.sin(T.h[i]),x=T.x[i]-OX,z=T.y[i]-OZ;anota(g,[x+c*(q.nariz+1),z+d*(q.nariz+1),x+c*(q.nariz+10),z+d*(q.nariz+10),1.4],-9);}}
    if(window.__ven){const [a,b]=__ven;for(let i=TA.length-1;i>=0;i--)if(TA[i].a<a||TA[i].a>b)TA.splice(i,1);}/* primero lo que se va a ver: de una hora antes de la hora en pantalla en adelante */
    const T0=(V.T||0)-3600,or=t=>(t.a>=T0?t.a:t.a+1e5)-(t.k==='tractor'?2400:t.k==='bus'?2000:0);TA.sort((a,b)=>or(a)-or(b));EST.tareas=TA.length;FIJ=[];CAM.clear();const vis=new Set();for(const t of TA)if(t.z){const k=t.k+t.z.psn+t.z.e.modelo+t.z.e.cat;if(vis.has(k))continue;vis.add(k);if(!(await cede()))return;const l=lugar(t.z.psn,t.q,t.k,t.fw,t.de,t.h,t.s);if(l){FIJ.push(capsu(l,t.k));camino_(l.P,t.k==='bus'?5.2:t.k==='mula'||t.k==='dolly'?4.3:3.8);}}
    for(const t of TA)if(t.k==='tractor'){if(!(await cede()))return;const L=remol(t);if(L){camino_(L[0].P,3.8);camino_(L[1].P,3.8);}}
    for(const s of SITIOS){const q=s.q;if(q.L>18)for(const e of [0,5,-5]){if(!(await cede()))return;const l=lugar(s.id,q,'tractor',q.nariz+8.3,e,0,{x:s.x+OX,y:s.z+OZ,h:s.h});if(l){camino_(l.P,3.8);break;}}}
    /* v170: en teléfono y tableta solo se arman las tres horas que siguen a la que se ve; el resto, a medida que avanza la hora. Si se salta
       a otra hora, se empieza de nuevo por ahí */
    let HA=T0+3600+10800;const TOCA=matchMedia('(pointer:coarse)').matches&&!window.__ven;
    for(const t of TA){if(!(await cede()))return;
      if(TOCA&&or(t)>HA){if(!(await repasa(cede)))return;if(tk!==TOK)return;LISTA=true;window.__sim&&__sim.pide();
        while(V.T>=T0&&V.T<HA-7200){await new Promise(r=>setTimeout(r,1000));if(tk!==TOK||V.ops!==LKO)return;}
        if(V.T<T0||V.T>HA+1800)return programa();HA=V.T+10800;LISTA=false;if(or(t)>HA)HA=or(t);ul=performance.now();}
      const psn=t.psn||t.z.psn,q=t.q,n=q.nariz;let l,l2;
      if(t.k!=='tractor'){l=l2=lugar(psn,q,t.k,t.fw,t.de,t.h,t.s);}
      else{const L=remol(t);if(!L){falla('sitio tractor '+psn);continue;}[l,l2]=L;}
      if(!l){falla('sitio '+t.k+' '+psn);continue;}
      const otros=t.k!=='bus'?[]:[[3,-3],[-4,-2],[7,-6],[-8,0],[0,-8]].map(([a,b])=>lugar(psn,q,'bus',t.fw+a,t.de+b,t.h,t.s)).filter(Boolean);/* si el sitio del bus está ocupado, se cuadra unos metros más allá */
      /* el vehículo libre más cercano o, si ninguno puede, otro de su puesto. Ida, trabajo y vuelta se planean juntos: si no hay
         cómo volver a su zona sin estorbar, no sale */
      const co=RED.comp[RED.ED[l.e][0]],LI=FLO.filter(f=>f.k===t.k&&f.c===co).map(f=>({f,l:hip(f.home.x-l.x,f.home.z-l.z)})).sort((a,b)=>a.l-b.l).slice(0,14);let ok=null,por='sin puesto comp'+co;
      for(const m of [l,...otros]){for(const {f} of LI){ok=await plan(f,t,m,otros.length?m:l2,cede);if(ok)break;}if(ok){l=m;break;}}
      if(!ok)for(let n=0;n<3&&!ok;n++){let b=null;for(const p of PUES){if(p.o||p.c!==co||p.x0===t||(t.k==='bus')!==!!p.bus)continue;const d=hip(p.x-l.x,p.z-l.z)+p.m;if(b&&d>=b.d)continue;if(p.no&&p.no[t.k])continue;if(!(await cede()))return;const h=hogar(p,t.k);if(!p.bus&&!cabe(h,t.k)){(p.no=p.no||{})[t.k]=1;continue;}b={d,p,h};}if(!b)break;por='sin turno '+t.k;
        const f={k:t.k,c:co,home:b.h,oc:[],tr:[],n:FLO.length};for(const m of [l,...otros]){ok=await plan(f,t,m,otros.length?m:l2,cede);if(ok){l=m;break;}}if(ok){b.p.o=f;f.pu=b.p;FLO.push(f);camino_(b.h.ent,2.6);camino_(b.h.sal,2.6);quieto(capsu(b.h,t.k),-1e9,1e9,f.n);}else b.p.x0=t;}
      if(!ok){falla(por);continue;}
      const {f,ida,vue}=ok;if(ida.b>t.a+60)EST.tarde++;EST.espera+=ida.es+vue.es;
      ida.tk=vue.tk=t;vue.casa=1;f.tr.push(ida);if(t.k==='tractor')f.tr.push({t:Math.max(ida.b,t.emp?t.v.t0:t.v.t0+t.i+150),b:t.emp?t.b-25:TY.fin(t.v),pega:t});f.tr.push(vue);f.tr.sort((a,b)=>a.t-b.t);f.oc.push([ida.t,vue.b+20]);
      apunta(ida,f.k,f.n);apunta(vue,f.k,f.n);if(t.k!=='tractor')quieto(capsu(ida.alto||l,f.k),ida.b,vue.t,f.n);else if(ida.b<t.v.t0+(t.rec?t.i+150:0))quieto(capsu(l,f.k),ida.b,t.v.t0+(t.rec?t.i+150:0),f.n);}
    {const t0=performance.now();if(!(await repasa(cede)))return;EST.repaso=Math.round(performance.now()-t0);}
    if(tk===TOK){LISTA=true;SEG=new Map();VED=new Map();BLQ=new Map();PQC=new Map();YA.clear();}window.__sim&&__sim.pide();}
  /* v159: último repaso, como lo vería alguien mirando la plataforma: cada 5 s se mide la distancia entre todos los vehículos con
     su tamaño real. Si dos se rozan se quita la salida que menos falta hace (el tractor y el bus se quedan), y se vuelve a mirar */
  const PESO={tractor:9,bus:8,escalera:7,gasolina:6,cargador:5,dolly:5,mula:4,planta:3,comida:2,banda:1};
  async function repasa(cede){const S=[],HO=new Map(),kk=(x,z)=>Math.floor(x/20)*4096+Math.floor(z/20);
    for(const f of FLO){const r=capsu(f.home,f.k),k=kk(f.home.x,f.home.z);HO.has(k)||HO.set(k,[]);HO.get(k).push([f,r]);
      for(const v of f.tr)if(v.casa){const i=f.tr.find(x=>x.tk===v.tk&&!x.casa);if(i)S.push({a:i.t,b:v.b,f,tk:v.tk});}}
    /* contra los aviones que se mueven: a menos de 3 m, esa salida no va; y si tocan un puesto de espera, ahí no se parquea nadie */
    const BU=new Map(),fuera=new Set();for(const o of S)for(let g=Math.floor(o.a/60);g<=Math.floor(o.b/60);g++){BU.has(g)||BU.set(g,[]);BU.get(g).push(o);}
    EST.cerca=0;for(const o of V.ops){const v=o.tr,T=v&&v.T;if(!T)continue;if(!(await cede()))return false;for(let i=0;i<=T.n;i+=3){const t=TY.hora(v,i),X=T.x[i]-OX,Z=T.y[i]-OZ;let cu=null;const toca=(c,m)=>{cu=cu||TY.cuerpo(T.q,X,Z,T.h[i]);return TY.sepa(cu,[c])<m;};
      for(const u of BU.get(Math.floor(t/60))||[]){if(u.no||u.f.k==='tractor'||t<u.a||t>u.b)continue;const p=pos(u.f,t);if(p.pega||p.casa||Math.abs(p.x-X)>55||Math.abs(p.z-Z)>55)continue;if(toca(capsu(p,u.f.k),3)){u.no=1;EST.cerca++;u.f.tr=u.f.tr.filter(r=>r.tk!==u.tk);u.f.oc=u.f.oc.filter(q=>q[0]!==u.a);}}
      for(let a=-3;a<4;a++)for(let b=-3;b<4;b++)for(const [f,r] of HO.get((Math.floor(X/20)+a)*4096+Math.floor(Z/20)+b)||[])if(!fuera.has(f)&&toca(r,1.6))fuera.add(f);}}
    if(fuera.size){EST.fuera=fuera.size;for(const f of fuera)if(f.pu)f.pu.o=null;FLO=FLO.filter(f=>!fuera.has(f));for(const [k,l] of HO)HO.set(k,l.filter(x=>!fuera.has(x[0])));for(let i=S.length-1;i>=0;i--)if(S[i].no||fuera.has(S[i].f))S.splice(i,1);}
    for(let i=S.length-1;i>=0;i--)if(S[i].no)S.splice(i,1);
    S.sort((a,b)=>a.a-b.a);EST.roces=0;let n=0,A=[];const quita=o=>{o.no=1;EST.roces++;const f=o.f;f.tr=f.tr.filter(r=>r.tk!==o.tk&&r.pega!==o.tk);f.oc=f.oc.filter(q=>q[0]!==o.a);};
    if(S.length)for(let t=Math.floor(S[0].a/5)*5;n<S.length||A.length;t+=5){while(n<S.length&&S[n].a<=t)A.push(S[n++]);A=A.filter(o=>!o.no&&o.b>t);if(!A.length){if(n<S.length)t=Math.floor(S[n].a/5)*5;continue;}if(!(t%60)&&!(await cede()))return false;
      const G=new Map();for(const o of A){const p=pos(o.f,t);if(p.pega||p.casa)continue;const c=capsu(p,o.f.k),x=Math.floor(p.x/20),z=Math.floor(p.z/20);
        for(let i=-1;i<2&&!o.no;i++)for(let j=-1;j<2&&!o.no;j++){const k=(x+i)*4096+z+j;for(const [g,r] of HO.get(k)||[])if(g!==o.f&&TY.sepa([c],[r])<-.05&&pos(g,t).casa){quita(o);break;}
          for(const e of G.get(k)||[]){if(e.o.no||o.no)continue;if(TY.sepa([c],[e.c])<-.05)quita(PESO[o.f.k]<=PESO[e.o.f.k]?o:e.o);}}
        if(!o.no){const k=x*4096+z;G.has(k)||G.set(k,[]);G.get(k).push({o,c});}}}
    return true;}
  /* un puesto de espera según el vehículo: de frente contra el borde (sale en reversa) o, los trenes, a lo largo de la vía */
  function hogar(p,k){if(p.bus)return p.bus;if(!TREN[k])return{x:p.x,z:p.z,h:p.h+Math.PI,e:p.e,a:p.p,b:p.p,ent:[p.p,[p.x,p.z]],sal:[[p.x,p.z],p.p],rev:hip(p.p[0]-p.x,p.p[1]-p.z)-1.5};
    const u=[p.u[0]*p.g,p.u[1]*p.g],q=(o,d)=>[o[0]+u[0]*d,o[1]+u[1]*d],c=[p.x,p.z],a=q(p.p,-15),b=q(p.p,17);return{x:p.x+u[0]*5,z:p.z+u[1]*5,h:Math.atan2(u[1],u[0]),e:p.e,a,b,ent:[a,q(c,-6),q(c,5)],sal:[q(c,5),q(c,9),b],rev:0};}
  /* de un punto de la vía a otro, por la derecha */
  const enVia=(e1,p1,e2,p2)=>{const r=porRed(e1,p1,e2,p2);return r&&{P:derecha([p1,...r.P,p2],2.1),l:r.l};};
  const ocup=(f,a,b)=>f.oc.some(o=>o[0]<b&&o[1]>a);
  const alto=(r,l)=>{const T=r.c[r.c.length-1],p=enP(r,T);return{x:p[0],z:p[1],h:rumbo(r,T)};};
  /* `cede` devuelve el turno a la página entre un intento y otro: un solo plan puede tardar más de un segundo */
  async function plan(f,t,l,l2,cede){const H=f.home,A=f.k,v=VEL[A],i=enVia(H.eb??H.e,H.b,l.e,l.P[0]),w=enVia(l2.e,l2.P[0],H.e,H.a);if(!i||!w)return null;
    const PI=curva([...H.sal,...i.P.slice(1,-1),...l.P]),sa=reves(l2.P);if(l2.ade)sa.splice(0,2,sa[0],sa[1]);const PV=curva([...sa,...w.P.slice(1,-1),...H.ent]),L=TREN[A]?13:3.5;
    PI.c=suma(PI);const du=PI.c[PI.c.length-1]/(v*.62)+30;let ida=null;
    for(const d of t.k==='tractor'?[0,-40,40,-90,90,-150,-220,-300,-400]:A==='bus'?[0,-15,15,-35,35,-60,60,90,-90,120,150,185,220,260,300,350,400,460,520,600]:[0,-25,25,-60,60,110,160,220,300,400,520,660]){const t0=t.a-du+d;if(ocup(f,t0,t.b)||t0<0&&t.a>0&&t0<-600)continue;if(!(await cede()))return null;const r=rueda(PI,Math.round(t0),v,{lento:22,sale:6,salvo:t.v,lar:3});if(!r||r.b>t.b-90)continue;r.rev=H.rev;if(choque(r,A,f.n,t.psn||t.z.psn))continue;if(t.k!=='tractor'){/* v159: el sitio que ocupa es con el rumbo con el que de verdad llega */const q=alto(r,l),S=capsu(q,A);if(choca([S],r.b,t.b,f.n)||barrido(S,r.b,t.b,t.v)||parado(S,r.b,t.b,t.z.psn)||A==='bus'&&TY.sepa([[S[0]+OX,S[1]+OZ,S[2]+OX,S[3]+OZ,S[4]]],t.s.c)<.8)continue;r.alto=q;}ida=r;break;}
    if(!ida)return null;
    /* el tractor que soltó el avión se aparta antes de que ese avión arranque */
    const TOPE=t.k==='tractor'&&t.emp&&t.emp.k==='S'?TY.hora(t.v,t.v.T.sale)-25:1e9;
    for(let k=0;k<26;k++){const t1=Math.round(t.b+k*12);if(t1>TOPE)return null;if(!(await cede()))return null;if(k&&barrido(capsu(ida.alto||l2,A),t1-12,t1,t.v))return null;const r=rueda(PV,t1,v,{lento:14,sale:16,salvo:t.v,lar:L});if(!r)continue;if(l2.rec)r.rev=l2.rec;if(choque(r,A,f.n,t.psn||t.z.psn)||k&&choca([capsu(ida.alto||l2,A)],t.b,t1,f.n))continue;if(ocup(f,ida.t,r.b+20))return null;return{f,ida,vue:r};}
    return null;}
  /* primero sale en reversa los metros por los que entró derecho */
  /* dos puestos vecinos no pueden montarse uno sobre otro con lo que mide cada vehículo */
  const capsu=(p,k)=>{const [l,a]=MED[k],m=l-a,at=k==='mula'||k==='dolly'?-6:0,c=Math.cos(p.h),d=Math.sin(p.h);return[p.x+c*(at-m),p.z+d*(at-m),p.x+c*(at+m),p.z+d*(at+m),a];};
  /* por donde se llega a cada puesto de trabajo no se parquea nadie */
  const CAM=new Set(),camino_=(P,r)=>{for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=hip(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/1.5));for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;for(let u=Math.ceil((x-r)/1.5);u*1.5<=x+r;u++)for(let v=Math.ceil((z-r)/1.5);v*1.5<=z+r;v++)if(hip(u*1.5-x,v*1.5-z)<=r)CAM.add(u*16384+v);}}};
  const enCam=s=>{const l=hip(s[2]-s[0],s[3]-s[1]),n=Math.ceil(l/1.5)+1;for(let j=0;j<=n;j++)if(CAM.has(Math.round((s[0]+(s[2]-s[0])*j/n)/1.5)*16384+Math.round((s[1]+(s[3]-s[1])*j/n)/1.5)))return true;return false;};
  /* ni donde en algún momento del día barre un avión que rueda o que empujan */
  let TS=[],HN=0;const YA=new Map();const pasan=S=>{const kk=S[0]+','+S[1]+','+S[2]+','+S[3];let y=YA.get(kk);if(y===undefined){y=pasa_(S);YA.set(kk,y);}return y;},pasa_=S=>{const s={id:'z'+HN++,x:(S[0]+S[2])/2+OX,y:(S[1]+S[3])/2+OZ,q:{k:'',r:hip(S[2]-S[0],S[3]-S[1])/2+S[4]},c:[[S[0]+OX,S[1]+OZ,S[2]+OX,S[3]+OZ,S[4]]]};const k=s.id+s.q.k;return TS.some(T=>{const r=TY.toca(T,s);T.est.delete(k);return r;});};
  const cabe=(p,k)=>{const s=capsu(p,k);if(enCam(s))return false;for(const o of FLO){const c=capsu(o.home,o.k);if(hip(c[0]-p.x,c[1]-p.z)<45)for(const L of [p.ent,p.sal])for(let i=1;i<L.length;i++)if(TY.sepa([[...L[i-1],...L[i],s[4]]],[c])<.3)return false;}if([.0,.5,1].some(f=>calle(s[0]+(s[2]-s[0])*f,s[1]+(s[3]-s[1])*f)))return false;return!FIJ.some(o=>Math.abs(o[0]-p.x)<20&&Math.abs(o[1]-p.z)<20&&TY.sepa([s],[o])<.5)&&!PUES.some(o=>o.o&&hip(o.x-p.x,o.z-p.z)<22&&TY.sepa([s],[capsu(o.o.home,o.o.k)])<.5)&&!RED.ED.some(([i,j])=>{const a=RED.N[i],b=RED.N[j];return hip(a[0]-p.x,a[1]-p.z)<40&&TY.sepa([s],[[...a,...b,3.9]])<0;})&&![[s[0],s[1]],[s[2],s[3]]].some(q=>W.enEdi(q[0],q[1],1.2)||C.LIB(q[0],q[1])<-1.6)&&!pasan(s);};
  const falla=x=>{EST.sin++;(EST.por=EST.por||{})[x]=(EST.por[x]||0)+1;};
  /* ---------- dónde está un vehículo en el segundo t ---------- */
  function enP(r,s){let a=0,b=r.c.length-1;while(b-a>1){const m=(a+b)>>1;if(r.c[m]<=s)a=m;else b=m;}const f=lim((s-r.c[a])/(r.c[b]-r.c[a]||1),0,1);return[r.P[a][0]+(r.P[b][0]-r.P[a][0])*f,r.P[a][1]+(r.P[b][1]-r.P[a][1])*f];}
  function rumbo(r,s,g=1.6){const T=r.c[r.c.length-1],a=enP(r,Math.max(0,Math.min(s,T)-g)),b=enP(r,Math.min(T,s+g));return Math.atan2(b[1]-a[1],b[0]-a[0]);}
  /* {x,z,h,r,s}: r y s sirven para los remolques, que van por el mismo camino más atrás */
  function pos(f,t){const L=f.tr;let a=-1,b=L.length;while(b-a>1){const m=(a+b)>>1;if(L[m].t<=t)a=m;else b=m;}
    if(a<0)return{x:f.home.x,z:f.home.z,h:f.home.h,casa:1};const r=L[a];if(r.pega)return t<=r.b?{pega:r.pega}:{...suelto(r.pega)};
    const u=Math.min(r.S.length-1,t-r.t),i=Math.floor(u),s=r.S[i]+((r.S[i+1]??r.S[i])-r.S[i])*(u-i),p=enP(r,s);let h=rumbo(r,s);
    if(r.rev&&s<r.rev+4){const hb=h+Math.PI,k=lim((s-r.rev)/4,0,1);h=hb+gira(hb,h)*k*k*(3-2*k);}
    if(r.casa&&t>=r.b)h=f.home.h;return{x:p[0],z:p[1],h,r,s,v:t<r.b,casa:r.casa&&t>=r.b};}
  function suelto(t){const T=t.v.T,i=t.emp?t.i:T.n,n=T.q.nariz+8.3;return{x:T.x[i]-OX+Math.cos(T.h[i])*n,z:T.y[i]-OZ+Math.sin(T.h[i])*n,h:T.h[i]};}

  /* ---------- lo que se dibuja ---------- */
  let LPU=[]; /* reflector de cada puente */
  let VEH=[]; /* vehículos en servicio a la vista: x, z, rumbo, medio largo (para sus luces) */
  function copias(t,LAV,modelo,OJO,lejos){
    VEH=[];
    if(V.listo&&V.ops!==LKO&&V.ops.length&&V.ops[0].tr)programa();
    const L={},pon=(k,x,y,z,h,c,e)=>(L[k]=L[k]||[]).push(x,y,z,h,...(c||[1,1,1]),...(e||[1,1,1,0])),cerca=(x,z)=>hip(x-OJO[0],OJO[1],z-OJO[2])<lejos,pq=new Map();for(const a of LAV)if(a.park)pq.set(a.psn,a);
    LPU=[];for(const f of PUE.fis){if(!cerca(...f.r))continue;let p=null,a=null,B=0;for(const g of f.g){const b=pq.get(g.id);if(b&&(!a||b.des>a.des)){a=b;p=PUE.get(g.id);}}p=p||PUE.get(f.g[0].id);
      if(!a)for(const id of f.dos){const b=pq.get(id);if(b&&(!a||b.des>a.des)&&b.cat>'C'){a=b;B=1;}}
      let D=null,al=3.6,k=0;const m=a&&modelo(a.mod,a.cat),pt=m&&(B?m.ptb:m.pta);if(pt&&m.L>25&&m.yc>2.4&&!esChico(a.cat,a.mod)){const c=Math.cos(a.h),d=Math.sin(a.h),X=a.x/SC-OX,Z=a.y/SC-OZ,fw=-pt[2],b=pt[0]-2.55;D=[X+c*fw-d*b,Z+d*fw+c*b,a.h+Math.PI/2];al=pt[1];const l=hip(D[0]-f.r[0],D[1]-f.r[1]);
        /* con dos puentes: en 37, 38 y 52 primero llega el de adelante y primero se va el de atrás; en 55, al revés */const o=B===(a.psn==='55'?1:0)?0:B||a.psn==='55'?45:0;if(l>(f.fijo?f.p.L-.5:5)&&l<48)k=Math.min(lim((t-a.des-60-o)/80,0,1),lim((a.has-180-(B&&a.psn!=='55'?50:0)-t)/80,0,1));k=k*k*(3-2*k);}
      const h0=f.p.h,En=D&&k>0?tunel(p,D,k):[f.r[0]+Math.cos(h0)*f.p.L,f.r[1]+Math.sin(h0)*f.p.L,h0],y=3.6+(al-3.6)*k,dx=En[0]-f.r[0],dz=En[1]-f.r[1],l=hip(dx,dz),h=Math.atan2(dz,dx),ux=dx/l,uz=dz/l,pe=(y-4.6)/l,en=(s,o,q=0)=>pon(q||'marco',f.r[0]+ux*s,4.6+pe*s,f.r[1]+uz*s,h,0,[o,1,1,0]);
      if(!f.fijo)pon('rotonda',f.r[0],0,f.r[1],h);
      /* tres túneles, o dos si es corto; cada uno se mete en el siguiente */
      const T=l<13?[[1.6,l*.62,.90],[l*.50,l-1.2,1]]:[[1.6,l*.45,.82],[l*.36,l*.74,.91],[l*.64,l-1.2,1]];for(const [a0,b0,w] of T){pon('tunel',f.r[0]+ux*a0,4.6+pe*a0+(w-1)*.35,f.r[1]+uz*a0,h,[b0-a0,0,0],[w,.93+w*.07,b0-a0,pe]);en(a0+.1,w*.985);en(b0-.1,w*.985);}
      pon('cabina',En[0],y,En[1],En[2]);const q=l*.80,yk=4.6+pe*q-.6;pon('travesa',f.r[0]+ux*q,yk+.6,f.r[1]+uz*q,h);pon('pata',f.r[0]+ux*q,.8,f.r[1]+uz*q,h,0,[1,yk-.5,1,0]);pon('bogie',f.r[0]+ux*q,0,f.r[1]+uz*q,h);
      /* la escalera va por el lado contrario al avión */
      if(l>11){const g=gira(h,En[2])>=0?-1:1,e=l-2.6,X=f.r[0]+ux*e-uz*g*1.95,Z=f.r[1]+uz*e+ux*g*1.95;pon('escaserv',X,0,Z,h,0,[1,4.6+pe*e,1,0]);}
      const cx=Math.cos(En[2]),sx=Math.sin(En[2]);LPU.push([En[0]-sx*2.1-cx*.4,y+2.2,En[1]+cx*2.1-sx*.4,En[2],k]);}
    /* el tractor va pegado a la nariz mientras empuja o hala */
    const tira=(a,m,emp)=>{const c=Math.cos(a.hs),d=Math.sin(a.hs),X=a.x/SC-OX,Z=a.y/SC-OZ,n=TY.dim(a.mod,a.cat).nariz;pon('barra',X+c*(n+2.75),0,Z+d*(n+2.75),a.hs+Math.PI,0,[1,1,1.14,0]);pon('tractor',X+c*(n+8.3),0,Z+d*(n+8.3),emp?a.hs+Math.PI:a.hs);VEH.push([X+c*(n+8.3),Z+d*(n+8.3),emp?a.hs+Math.PI:a.hs,2.9]);};
    for(const a of LAV){if(a.yo||a.park)continue;const X=a.x/SC-OX,Z=a.y/SC-OZ;if(!cerca(X,Z))continue;const m=modelo(a.mod,a.cat);if(m.L<=18)continue;if(a.fase==='empuje')tira(a,m,1);else if(a.fase==='hala'||a.fase==='remolque'&&(a.vel>.05||a.o.k!=='L'))tira(a,m,0);}
    for(const f of FLO){const p=pos(f,t);{const H=f.home;if(f.k!=='bus'&&cerca(H.x,H.z)){const [l]=MED[f.k],T=TREN[f.k],g=T?-6:0;pon(T?'cajonT':'cajon',H.x+Math.cos(H.h)*g,0,H.z+Math.sin(H.h)*g,H.h,0,[1,1,T?1:(l+.7)/4.7,0]);}}if(p.pega)continue;if(!cerca(p.x,p.z))continue;if(!p.casa)VEH.push([p.x,p.z,p.h,TREN[f.k]?1.6:MED[f.k][0]-.3]);
      if(f.k==='mula'||f.k==='dolly'){pon('mula',p.x,0,p.z,p.h);const pz=f.k==='mula'?'carreta':'dolly',D=f.k==='mula'?[3.4,6.7,10]:[4,8.2];for(const e of D){let q,h;if(p.r&&!(p.r.rev&&p.s<p.r.rev+4)&&p.s>=e){q=enP(p.r,p.s-e);h=rumbo(p.r,p.s-e);}else{q=[p.x-Math.cos(p.h)*e,p.z-Math.sin(p.h)*e];h=p.h;}pon(pz,q[0],0,q[1],h);}}
      else pon(f.k,p.x,0,p.z,p.h);}
    /* conos: los ponen y los quitan los guías de punta de ala. La gente la pone 52e */
    if(window.__gente)__gente.copias(t,pon,cerca,OJO);
    for(const a of pq.values()){const X=a.x/SC-OX,Z=a.y/SC-OZ;if(hip(X-OJO[0],OJO[1],Z-OJO[2])>lejos*.6)continue;const m=modelo(a.mod,a.cat);if(m.L<18)continue;const re=t-a.des,fa=a.has-t;if(!((re>40&&re<2400)||fa<3000))continue;if(fa<30)continue;const c=Math.cos(a.h),d=Math.sin(a.h),q=(f,b)=>[X+c*f-d*b,0,Z+d*f+c*b];
      if(re>70&&fa>240&&esChico(a.cat,a.mod)&&m.L>25)pon('escalerilla',...q(-m.L/2+7,-(m.r+.95)),a.h+Math.PI/2);
      if(re>70&&fa>330)for(const g of [1,-1]){pon('cono',...q(m.L/2+2.2,g*1.6),0);pon('cono',...q(-m.L*.03-m.B*.18,g*(m.B/2+1)),0);}
}
    return L;}
  return{get VEH(){return VEH;},get LPU(){return LPU;},marg,TRAS,DEL,PUE,RED,acceso,FLO:()=>FLO,calle,pos,copias,programa,PUES,tunel,doorOf,avion,get listo(){return LISTA;},get est(){return{...EST,flota:FLO.length,usadas:PUES.filter(p=>p.o).length,puestos:PUES.length};}};
})();
