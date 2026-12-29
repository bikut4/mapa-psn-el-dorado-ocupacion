/* ===================== v167: LOS HANGARES DE LA SIMULACIÓN 3D =====================
   `__hangares` dibuja los hangares de data/hangares.json (contorno, techo y dueño leídos sobre la foto aérea; tools/hangares.py).
   - `afuera(m)`: muros, puertas corredizas, techo con sus franjas y canales. Va siempre.
   - `adentro(m,z)`: lo que se ve por las puertas abiertas (cerchas, luces, piso y bancos), por zonas; solo se dibuja de cerca.
   - `letras`: los nombres que de verdad están pintados en los techos o la fachada.
   - Un punto del hangar es (s,t): s = de A a B por el lado de la puerta, t = hacia el fondo. Las alturas, la fachada y qué
     puertas están abiertas son supuestas. En cada hangar: h alto del muro, te techo, cu cumbrera, k color, fr franjas,
     np puertas, ab abiertas (-1 no hay), c de dónde se sabe quién lo usa. */
if(PAGINA==='sim')window.__hangares=(function(){
  const E=window.__ent,W=window.__mundo,MA=W.MA,L=E.hangares,hip=Math.hypot;
  const LAM=[.78,.80,.82,MA.lamina],INT=[.74,.72,.67,MA.lamina],ZOC=[.52,.52,.51,MA.muro],AC=[.52,.55,.58,MA.mate],TRA=[.55,.63,.66,MA.vidrio],PU=[[.72,.75,.78,MA.lamina],[.64,.68,.72,MA.lamina]];
  for(const b of L){const [A,B,C,D]=b.p;b.w=hip(B[0]-A[0],B[1]-A[1]);b.f=(hip(D[0]-A[0],D[1]-A[1])+hip(C[0]-B[0],C[1]-B[1]))/2;
    b.sub=b.te==='arco'?Math.min(7,(b.cu==='t'?b.w:b.f)*.17):b.te==='dos'?Math.min(4.2,(b.cu==='t'?b.w:b.f)*.085):b.te==='sierra'?2.4:.25;
    b.pt=(s,t)=>[A[0]+(B[0]-A[0])*s+(D[0]-A[0])*t+(A[0]-B[0]+C[0]-D[0])*s*t,A[1]+(B[1]-A[1])*s+(D[1]-A[1])*t+(A[1]-B[1]+C[1]-D[1])*s*t];
    b.x=b.pt(.5,.5);b.r=hip(b.w,b.f)/2;b.area=Math.abs(b.p.reduce((a,q,i)=>{const r=b.p[(i+1)%4];return a+q[0]*r[1]-r[0]*q[1];},0))/2;
    const n=Math.max(3,Math.round(b.f/9));
    /* alto del techo sobre el muro: u va de un alero al otro */
    b.alt=(s,t)=>{const u=b.cu==='t'?s:t;return b.h+(b.te==='arco'?b.sub*(1-(2*u-1)**2):b.te==='dos'?b.sub*(1-Math.abs(2*u-1)):b.te==='sierra'?b.sub*(1-((t*n)%1)):b.sub);};
    b.ns=n;b.hd=b.h-(b.h>9?1.5:1);b.abre=b.ab.length>0;
    /* de frente a la puerta, afuera */
    const m=b.pt(.5,0),q=b.x,l=hip(m[0]-q[0],m[1]-q[1]);b.o=[(m[0]-q[0])/l,(m[1]-q[1])/l];}
  const norte=b=>b.x[0]<-1000?0:b.x[0]<0?1:b.x[0]<1290?2:3;
  /* herramientas en (s,t,y); of = metros hacia adentro desde el muro */
  const local=(m,b)=>{const p=(s,t,y)=>{const q=b.pt(s,t);return[q[0],y,q[1]];},dir=(a,c)=>{const q=b.pt(...a),r=b.pt(...c),l=hip(r[0]-q[0],r[1]-q[1])||1;return[(r[0]-q[0])/l,0,(r[1]-q[1])/l];};
    const S=dir([0,.5],[1,.5]),T=dir([.5,0],[.5,1]),q4=(a,c,d,e,k,n)=>m.cara(a,c,d,e,k,n);
    /* tablero parado entre dos puntos, corrido `o` metros hacia n */
    const pared=(a,c,y0,y1,k,n,o=0)=>{const g=(z,y)=>{const v=p(z[0],z[1],y);return[v[0]+n[0]*o,y,v[2]+n[2]*o];};q4(g(a,y0),g(c,y0),g(c,y1),g(a,y1),k,n);};
    const caja=(s0,s1,t0,t1,y0,y1,k,kt)=>{const N=x=>x.map(v=>-v);pared([s0,t0],[s1,t0],y0,y1,k,N(T));pared([s0,t1],[s1,t1],y0,y1,k,T);pared([s0,t0],[s0,t1],y0,y1,k,N(S));pared([s1,t0],[s1,t1],y0,y1,k,S);q4(p(s0,t0,y1),p(s1,t0,y1),p(s1,t1,y1),p(s0,t1,y1),kt||k,[0,1,0]);};
    return{p,S,T,pared,caja};};
  /* un lado puede medir cero: se empieza por el otro, para que la luz salga bien */
  const tri=(m,a,b,c,d,z,k,n)=>z?m.cara(d,a,b,c,k,n):m.cara(a,b,c,d,k,n);
  const cortes=L=>[...new Set(L.map(x=>+x.toFixed(5)))].sort((a,b)=>a-b);
  /* cortes del techo en cada sentido: la forma y las franjas de luz */
  function malla(b,av){const [nf,ej]=b.fr,F=[];for(let i=0;i<nf;i++){const c=(i+.5)/nf,g=Math.min(.16/nf,1.1/(ej==='t'?b.w:b.f));F.push([c-g,c+g]);}
    const fo=b.te==='arco'?Array.from({length:13},(_,i)=>i/12):b.te==='dos'?[0,.5,1]:[0,1],si=b.te==='sierra'?Array.from({length:b.ns+1},(_,i)=>i/b.ns):null;
    let sx=b.cu==='t'?fo:[0,1],tx=b.cu==='t'?[0,1]:fo;if(si)tx=si;if(av){const x=F.flat();if(ej==='t')sx=cortes([...sx,...x]);else tx=cortes([...tx,...x]);}
    return{sx,tx,es:(s,t)=>{const v=ej==='t'?s:t;return F.some(f=>v>f[0]&&v<f[1]);}};}
  const techo=(b,q,y)=>{for(const [i,s] of q.sx.slice(1).entries())for(const [j,t] of q.tx.slice(1).entries())y(q.sx[i],s,q.tx[j],t);};
  function afuera(m){
    for(const b of L){const {p,S,T,pared,caja}=local(m,b),h=b.h,N=x=>x.map(v=>-v),q=malla(b,1),K=[...b.k.map(x=>Math.min(.95,x*1.02)),MA.techo],FJ=[...b.k.map(x=>x*.45+.42),MA.techo],FR=[...b.k.map(x=>Math.min(.9,x*.75+.08)),MA.mate],e=.25;
      const Y=(s,t,s1,t1)=>b.te==='sierra'?b.h+b.sub*(1-((t*b.ns)-Math.floor(t1*b.ns+1e-6))):b.alt(s,t);
      techo(b,q,(a,s,t0,t1)=>{const y=(u,v)=>p(u,v,Y(u,v,s,t0+1e-5));m.cara(y(a,t0),y(s,t0),y(s,t1),y(a,t1),q.es((a+s)/2,(t0+t1)/2)?FJ:K,[0,1,0]);
        if(b.te==='sierra')m.cara(p(a,t0,h),p(s,t0,h),p(s,t0,h+b.sub),p(a,t0,h+b.sub),TRA,N(T));});
      /* cubierta abierta: solo techo y columnas */const cub=b.i==='heli2';
      /* lo que queda entre el muro y el techo */
      for(const [k,n] of [[0,N(T)],[1,T]])for(let i=1;i<q.sx.length;i++){const a=q.sx[i-1],s=q.sx[i],y0=b.te==='sierra'?h:b.alt(a,k),y1=b.te==='sierra'?h:b.alt(s,k);if(y0+y1>2*h+.02){tri(m,p(a,k,h),p(s,k,h),p(s,k,y1),p(a,k,y0),y0>y1,k?LAM:FR,n);}}
      for(const [k,n] of [[0,N(S)],[1,S]])for(let i=1;i<q.tx.length;i++){const a=q.tx[i-1],t=q.tx[i],sr=b.te==='sierra',y0=sr?h+b.sub:b.alt(k,a),y1=sr?h:b.alt(k,t);if(y0+y1>2*h+.02)tri(m,p(k,a,h),p(k,t,h),p(k,t,y1),p(k,a,y0),y0>y1,LAM,n);}
      if(cub){m.cara(p(0,0,.02),p(1,0,.02),p(1,1,.02),p(0,1,.02),[.50,.48,.45,MA.pinta],[0,1,0]);for(const s of [.03,.27,.5,.73,.97])for(const t of [.08,.92])m.barra(p(s,t,0),p(s,t,h),.18,.18,AC,6);for(const [a,c,n] of [[[0,0],[1,0],N(T)],[[0,1],[1,1],T],[[0,0],[0,1],N(S)],[[1,0],[1,1],S]])pared(a,c,h-.7,h+.05,FR,n);continue;}
      /* fondo y costados: zócalo, lámina, franja de luz natural y remate del color del techo */
      const alt=h>9.5;for(const [a,c,n] of [[[0,1],[1,1],T],[[0,0],[0,1],N(S)],[[1,0],[1,1],S]]){pared(a,c,0,1.2,ZOC,n);if(alt){pared(a,c,1.2,h-3.2,LAM,n);pared(a,c,h-3.2,h-1.6,TRA,n);pared(a,c,h-1.6,h-.5,LAM,n);}else pared(a,c,1.2,h-.5,LAM,n);pared(a,c,h-.5,h+.12,FR,n,.12);}
      /* frente */
      const nt=N(T),hd=b.hd;pared([0,0],[1,0],hd,h+.12,FR,nt,.12);
      if(!b.np){pared([0,0],[1,0],0,1.2,ZOC,nt);pared([0,0],[1,0],1.2,hd,LAM,nt);continue;}
      const mg=Math.min(.06,1.2/b.w),ta=(1-mg*(b.np+1))/b.np;
      for(let i=0;i<=b.np;i++){const s=i*(ta+mg);pared([s,0],[s+mg,0],0,hd,LAM,nt);}
      for(let i=0;i<b.np;i++){const s0=mg+i*(ta+mg),wm=ta*b.w,ho=Math.max(2,Math.round(wm/6.5)),op=b.ab.includes(i);
        if(b.t==='bod'){pared([s0,0],[s0+ta,0],0,hd,LAM,nt);const n=Math.max(1,Math.floor(wm/6));for(let j=0;j<n;j++){const c=s0+ta*(j+.5)/n,g=2/b.w;pared([c-g,0],[c+g,0],1.1,5,PU[1],nt,.06);pared([c-g*1.5,0],[c+g*1.5,0],5.2,5.5,AC,nt,1.1);}continue;}
        for(let j=0;j<ho;j++){const a=op?(j<ho/2?s0:s0+ta-ta*.13):s0+ta*j/ho,c=op?a+ta*.13:s0+ta*(j+1)/ho,o=-.1-(j%2)*.35-(op?Math.floor((j<ho/2?j:ho-1-j)/2)*.25:0);
          pared([a,0],[c,0],.08,hd,PU[j%2],nt,o);if(op)pared([a,0],[c,0],.08,hd,INT,T,-o+.02);
          if(!op||j===0||j===ho-1){const g=(c-a)*.12;pared([a+g,0],[c-g,0],hd*.62,hd*.62+1.1,[.16,.24,.30,MA.vidrio],nt,o+.04);}}
        /* puerta de personal */if(!op&&!i){const c=s0+ta*.5/ho,g=.5/b.w;pared([c-g,0],[c+g,0],.08,2.15,[.20,.26,.34,MA.mate],nt,.0);}}
      /* rieles, canales y bajantes */
      for(const o of [.35,.7])pared([0,0],[1,0],.0,.035,AC,nt,-o);
      for(const [s,n] of [[0,-1],[1,1]])for(const t of [.02,.5,.98]){const a=p(s,t,0);m.barra([a[0]+S[0]*n*.15,0,a[2]+S[2]*n*.15],[a[0]+S[0]*n*.15,h-.4,a[2]+S[2]*n*.15],.09,.09,AC,5);}
    }}
  function adentro(m,z){
    for(const b of L){if(!b.abre||norte(b)!==z)continue;const {p,S,T,pared,caja}=local(m,b),h=b.h,N=x=>x.map(v=>-v),q=malla(b,0),ds=1/b.w,dt=1/b.f,CI=[.62,.64,.65,MA.mate];
      const Y=(s,t)=>b.te==='sierra'?h:b.alt(s,t);
      if(b.te==='sierra')for(let i=1;i<q.tx.length;i++)m.cara(p(0,q.tx[i-1],h-.1),p(1,q.tx[i-1],h-.1),p(1,q.tx[i],h-.1),p(0,q.tx[i],h-.1),CI,[0,-1,0]);
      else techo(b,q,(a,s,t0,t1)=>{const y=(u,v)=>p(u,v,Y(u,v)-.22);m.cara(y(a,t0),y(s,t0),y(s,t1),y(a,t1),CI,[0,-1,0]);});
      /* muros por dentro */
      for(const [a,c,n] of [[[0,1],[1,1],N(T)],[[0,0],[0,1],S],[[1,0],[1,1],N(S)]]){pared(a,c,0,2.4,[.60,.62,.62,MA.muro],n,.25);pared(a,c,2.4,h,INT,n,.25);}
      pared([0,0],[1,0],b.hd,h,INT,T,.1);
      /* piso claro y línea amarilla de guía hasta el fondo */
      const pi=(s0,s1,t0,t1,y,k)=>m.cara(p(s0,t0,y),p(s1,t0,y),p(s1,t1,y),p(s0,t1,y),k,[0,1,0]);
      pi(.35*ds,1-.35*ds,0,1-.35*dt,.02,[.50,.47,.42,MA.pinta]);
      const mg=Math.min(.06,1.2/b.w),ta=(1-mg*(b.np+1))/b.np,AM=[.85,.62,.05,MA.pinta];
      for(const i of b.ab){const c=mg+i*(ta+mg)+ta/2;pi(c-.12*ds,c+.12*ds,0,1-6*dt,.035,AM);}
      for(const s of [2.6*ds,1-2.7*ds])pi(s,s+.13*ds,1.5*dt,1-2.6*dt,.034,AM);pi(2.6*ds,1-2.6*ds,1-2.7*dt,1-2.57*dt,.034,AM);
      /* pórticos cada 8 m, en el sentido que carga el techo, y luminarias */
      const alo=b.cu==='t',largo=alo?b.f:b.w,luz=alo?b.w:b.f,n=Math.max(2,Math.round(largo/8)),P=(u,v,y)=>alo?p(u,v,y):p(v,u,y),yy=u=>alo?Y(u,.5):Y(.5,u),nu=b.te==='arco'?10:Math.max(4,Math.round(luz/7/2)*2),lib=v=>alo||b.te==='sierra'||v>0;
      for(let i=0;i<=n;i++){const v=Math.min(1-.4/largo,Math.max(.4/largo,i/n));
        for(const u of [.45/luz,1-.45/luz])if(alo||u>.5||!i||i===n)m.barra(P(u,v,0),P(u,v,h-.3),.16,.16,AC,5);
        for(let j=0;j<nu;j++){const a=j/nu,c=(j+1)/nu,su=u=>yy(u)-.35,in_=u=>Math.max(h-.75,yy(u)-1.7);m.barra(P(a,v,su(a)),P(c,v,su(c)),.09,.09,AC,4);if(b.te==='sierra')continue;m.barra(P(a,v,in_(a)),P(c,v,in_(c)),.08,.08,AC,4);m.barra(P(a,v,in_(a)),P(c,v,su(c)),.05,.05,AC,4);}}
      for(let i=0;i<n;i++)for(const u of luz>30?[.2,.5,.8]:[.3,.7]){const c=P(u,(i+.5)/n,0),y=Math.max(h-1,yy(u)-1.9);m.caja(c[0]-.45,c[0]+.45,y,y+.12,c[2]-.45,c[2]+.45,[1,.97,.90,MA.luz]);}
      /* estantes al fondo y bancos a los lados, por fuera de la línea */
      for(let x=4;x<b.w-8;x+=8){caja(x*ds,(x+4.4)*ds,1-1.5*dt,1-.6*dt,0,2.1,[.17,.29,.45,MA.lamina]);}
      for(let y=7;y<b.f-8;y+=14)for(const g of [0,1]){const a=g?1-1.7*ds:.6*ds;caja(a,a+1.1*ds,y*dt,(y+3.2)*dt,.78,.9,[.55,.42,.28,MA.mate]);for(const e of [y+.1,y+3])caja(a+.1*ds,a+1*ds,e*dt,(e+.1)*dt,0,.78,AC);caja(a+.1*ds,a+.9*ds,(y+4.2)*dt,(y+5.2)*dt,0,1.1,[.66,.09,.07,MA.mate]);}
    }}
  /* nombres pintados: [texto, s, t, alto, sentido, color]; sentido f = en la fachada, sobre la puerta */
  function letras(celda,pon,LET){const o=[];for(const b of L)for(const [tx,s,t,H,d,k] of b.l||[]){const q=celda(tx,''),i=LET.length/5,c=b.pt(s,t),v=d.slice(-1)==='t'?[b.pt(s,0),b.pt(s,1)]:[b.pt(0,t),b.pt(1,t)],l=hip(v[1][0]-v[0][0],v[1][1]-v[0][1]),g=d[0]==='-'?-1:1;let r=[(v[1][0]-v[0][0])/l*g,(v[1][1]-v[0][1])/l*g];const w=H*q.a/2;
      if(d==='f'){/* de frente, la derecha de quien mira */const O=b.o;r=[O[1],-O[0]];const y=b.h-H+.1,P=(e,yy)=>[c[0]+r[0]*e+O[0]*.4,yy,c[1]+r[1]*e+O[1]*.4];pon([P(-w,y),P(w,y),P(w,y+H),P(-w,y+H)],q);}
      else{const n=[r[1],-r[0]],P=(e,f)=>{const x=c[0]+r[0]*e+n[0]*f,z=c[1]+r[1]*e+n[1]*f;/* altura del techo ahí */const vs=[b.p[1][0]-b.p[0][0],b.p[1][1]-b.p[0][1]],vt=[b.p[3][0]-b.p[0][0],b.p[3][1]-b.p[0][1]],D=vs[0]*vt[1]-vs[1]*vt[0],X=x-b.p[0][0],Z=z-b.p[0][1];return[x,b.alt((X*vt[1]-Z*vt[0])/D,(vs[0]*Z-vs[1]*X)/D)+.12,z];};pon([P(-w,-H/2),P(w,-H/2),P(w,H/2),P(-w,H/2)],q);}
      o.push([i,LET.length/5-i,k]);}return o;}
  /* aviones que había ese día frente a los hangares: quietos, sin vuelo. Van aparte de los de la operación */
  const AV=E.avHang.map(([mod,x,z,x1,z1,v],i)=>{const d=avDe(mod,'C').d,h=Math.atan2(z-z1,x-x1);return{id:'hg'+i,X:x-Math.cos(h)*d.l/2,Z:z-Math.sin(h)*d.l/2,hs:h,alt:0,pitch:0,park:1,mod,cat:'C',v,psn:'',des:-1e9,has:1e9,sig:null,o:null,x:0,y:0,D:0,ve:true};});
  /* opciones de «Ir a un hangar», por zona; los que no tienen nombre van al final, numerados */
  function lista(){const Z=new Map();for(const b of L){if(!Z.has(b.z))Z.set(b.z,[]);Z.get(b.z).push(b);}
    return[...Z].map(([z,l])=>{const n={},T={};for(const b of l)T[b.n]=(T[b.n]||0)+1;return`<optgroup label="${z}">`+l.slice().sort((a,b)=>(a.c==='sin')-(b.c==='sin')||a.n.localeCompare(b.n,'es')).map(b=>`<option value="${b.i}">${b.n}${T[b.n]>1?' '+(n[b.n]=(n[b.n]||0)+1):''}</option>`).join('')+'</optgroup>';}).join('');}
  return{L,AV,lista,afuera,adentro,letras,zonas:4,norte};
})();
