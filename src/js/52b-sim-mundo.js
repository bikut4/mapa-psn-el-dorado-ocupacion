/* ===================== v155: EL MUNDO DE LA SIMULACIÓN 3D (formas y texturas) =====================
   Lo que se ve en 53-simulador.js: piso, terminal, hangares, ciudad, cerros, aviones, tractores, puentes y equipos.
   - No hay imágenes: cada material se pinta en la tarjeta gráfica (`FS`) según el número que lleva el vértice en el
     cuarto color (`MA`): pintura, fuselaje con ventanas, vidrio, concreto, lámina, caucho…
   - El piso es un solo plano. `mascara()` dibuja con los datos del mapa (calles, pistas, PSN) dónde hay pavimento, dónde
     concreto y dónde edificio; el sombreador le pone losas, juntas, asfalto, caucho de las ruedas, pasto y ciudad.
   - Unidades en metros: X = oriente, Y = altura, Z = sur. Los aviones y equipos miran hacia -Z y pisan Y = 0.
   - `rotulos()` arma una sola imagen con los textos: nombres de aerolínea, números de PSN y letreros de calles. */
if(PAGINA==='sim')window.__mundo=(function(){
  const CX=7000,CY=4300,mx=x=>(x-CX)/SC,mz=y=>(y-CY)/SC,met=l=>l.map(p=>[mx(p[0]),mz(p[1])]),rad=Math.PI/180;
  const TACT=matchMedia('(pointer:coarse)').matches,lim=(x,a,b)=>Math.max(a,Math.min(b,x));
  const MA={mate:0,fus:1,ala:2,cola:3,motor:4,caucho:5,vidrio:6,muro:7,techo:8,luz:9,lamina:10,acero:11,cerro:12,casa:13,hoja:14,pinta:15,color:16,aspa:17};
  /* calles del mapa con las esquinas suavizadas (Chaikin), solo para dibujarlas */
  const liso=L=>{for(let k=0;k<2;k++){const o=[L[0]];for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),q=Math.min(.25,14/(l||1));if(i)o.push([a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]);if(i<L.length-2)o.push([b[0]-(b[0]-a[0])*q,b[1]-(b[1]-a[1])*q]);}o.push(L[L.length-1]);L=o;}return L;};
  const CALLES=TAXI.map(t=>({r:t.ref||'',w:Math.max(23,Math.min(60,t.w||23)),l:liso(met(t.pts))}));
  const cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norma=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};

  /* ---------- armador de formas ---------- */
  function G(){const P=[],N=[],C=[],I=[];
    const g={P,N,C,I,get n(){return P.length/3;},
      v(p,n,c){P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);C.push(c[0],c[1],c[2],c[3]||0);return P.length/3-1;},
      cara(a,b,c,d,k,h){let n=norma(cruz([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]));if(n[0]*h[0]+n[1]*h[1]+n[2]*h[2]<0)n=[-n[0],-n[1],-n[2]];
        const i=g.v(a,n,k);g.v(b,n,k);g.v(c,n,k);I.push(i,i+1,i+2);if(d){g.v(d,n,k);I.push(i,i+2,i+3);}},
      /* superficie curva: F(i,j) -> punto; la normal sale de los vecinos y `af(p)` dice hacia dónde es afuera */
      reja(F,nu,nv,k,af,cu,cv){const Q=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)Q.push(F(i,j));
        const q=(i,j)=>Q[(cu?(i+nu)%nu:lim(i,0,nu))*(nv+1)+(cv?(j+nv)%nv:lim(j,0,nv))],b=g.n;
        for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=Q[i*(nv+1)+j],a=q(i-1,j),c=q(i+1,j),d=q(i,j-1),e=q(i,j+1);let n=cruz([c[0]-a[0],c[1]-a[1],c[2]-a[2]],[e[0]-d[0],e[1]-d[1],e[2]-d[2]]);const o=af(p,i,j);
          if(Math.hypot(...n)<1e-7)n=o;n=norma(n);if(n[0]*o[0]+n[1]*o[1]+n[2]*o[2]<0)n=[-n[0],-n[1],-n[2]];g.v(p,n,typeof k==='function'?k(i,j):k);}
        for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const o=b+i*(nv+1)+j;I.push(o,o+1,o+nv+2,o,o+nv+2,o+nv+1);}},
      caja(x0,x1,y0,y1,z0,z1,k,kt){const q=(x,y,z)=>[x,y,z];g.cara(q(x0,y0,z0),q(x1,y0,z0),q(x1,y1,z0),q(x0,y1,z0),k,[0,0,-1]);g.cara(q(x0,y0,z1),q(x1,y0,z1),q(x1,y1,z1),q(x0,y1,z1),k,[0,0,1]);
        g.cara(q(x0,y0,z0),q(x0,y0,z1),q(x0,y1,z1),q(x0,y1,z0),k,[-1,0,0]);g.cara(q(x1,y0,z0),q(x1,y0,z1),q(x1,y1,z1),q(x1,y1,z0),k,[1,0,0]);
        g.cara(q(x0,y1,z0),q(x1,y1,z0),q(x1,y1,z1),q(x0,y1,z1),kt||k,[0,1,0]);g.cara(q(x0,y0,z0),q(x1,y0,z0),q(x1,y0,z1),q(x0,y0,z1),k,[0,-1,0]);},
      /* rueda con eje en X */
      rueda(x,y,z,r,w,n=14){g.reja((i,j)=>{const a=i/n*2*Math.PI,q=[[.55,-.5],[.93,-.5],[1,-.32],[1,.32],[.93,.5],[.55,.5]][j];return[x+q[1]*w,y+Math.sin(a)*r*q[0],z+Math.cos(a)*r*q[0]];},n,5,[.05,.05,.055,MA.caucho],(p,i,j)=>[(j<2?-1:j>3?1:0),(p[1]-y),(p[2]-z)],1);
        for(const s of [-1,1]){const c=g.v([x+s*w*.3,y,z],[s,0,0],[.6,.62,.65,MA.acero]);for(let i=0;i<=n;i++){const a=i/n*2*Math.PI;g.v([x+s*w*.48,y+Math.sin(a)*r*.56,z+Math.cos(a)*r*.56],[s,0,0],[.5,.52,.55,MA.acero]);if(i)I.push(c,c+i,c+i+1);}}},
      /* tubo entre dos puntos */
      barra(a,b,r0,r1,k,n=8){const d=norma([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),u=norma(cruz(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),w=cruz(d,u);
        g.reja((i,j)=>{const t=i/n*2*Math.PI,c=j?b:a,r=j?r1:r0;return[0,1,2].map(e=>c[e]+(u[e]*Math.cos(t)+w[e]*Math.sin(t))*r);},n,1,k,p=>{const t=(p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2];return[0,1,2].map(e=>p[e]-a[e]-d[e]*t);},1);},
      cinta(L,w,k,y=0){const U=[0,1,0];for(let i=0;i<L.length;i++){const a=L[i],b=L[i+1];
          if(b){const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;const x=-(b[1]-a[1])/l*w/2,z=(b[0]-a[0])/l*w/2;g.cara([a[0]+x,y,a[1]+z],[b[0]+x,y,b[1]+z],[b[0]-x,y,b[1]-z],[a[0]-x,y,a[1]-z],k,U);}
          if(i&&b){const c=g.v([a[0],y,a[1]],U,k);for(let j=0;j<=8;j++){const p=j*Math.PI/4;g.v([a[0]+Math.cos(p)*w/2,y,a[1]+Math.sin(p)*w/2],U,k);if(j)I.push(c,c+j,c+j+1);}}}},
      datos(){const n=g.n,b=new ArrayBuffer(n*20),f=new Float32Array(b),s=new Int8Array(b),u=new Uint8Array(b);
        for(let i=0;i<n;i++){f[i*5]=P[i*3];f[i*5+1]=P[i*3+1];f[i*5+2]=P[i*3+2];for(let e=0;e<3;e++){s[i*20+12+e]=Math.round(lim(N[i*3+e],-1,1)*127);u[i*20+16+e]=Math.round(lim(C[i*4+e],0,1)*255);}u[i*20+19]=C[i*4+3];}
        return{v:b,i:n<65536?new Uint16Array(I):new Uint32Array(I),n:I.length};}};
    return g;}
  /* triángulos de un polígono sin huecos (recorte de orejas) */
  function orejas(P){const I=P.map((_,i)=>i),o=[];let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1];}if(s<0)I.reverse();
    const ar=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let n=0;
    while(I.length>3&&n<I.length){const k=I.length,i=n%k,a=P[I[(i+k-1)%k]],b=P[I[i]],c=P[I[(i+1)%k]];
      if(ar(a,b,c)>0&&!I.some(j=>{const p=P[j];return p!==a&&p!==b&&p!==c&&ar(a,b,p)>=0&&ar(b,c,p)>=0&&ar(c,a,p)>=0;})){o.push([a,b,c]);I.splice(i,1);n=0;}else n++;}
    if(I.length===3)o.push(I.map(i=>P[i]));return o;}
  const dentro=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};

  /* ---------- edificios ---------- */
  const LISTA=__plat.motor.LISTA;
  /* se quitan los del mapa que quedaron debajo de una PSN (los tumbaron para hacer la plataforma) */
  const SITIOS=LISTA.map(id=>{const s=__tray.sitioDe(id,null,GEO.pos[id]&&P[id]?P[id].max:'C');return{id,x:s.x-CX/SC,z:s.y-CY/SC,h:s.h,q:s.q};});
  const EDI=BLDG.filter(b=>b.pts&&b.pts.length>2).map(b=>({k:/Torre de Control/i.test(b.name||'')?'torre':b.kind||'oth',p:met(b.pts),n:b.name||''})).filter(b=>b.k!=='oth'||!SITIOS.some(s=>[-.4,-.2,0,.2,.4].some(f=>dentro(b.p,s.x+Math.cos(s.h)*s.q.L*f,s.z+Math.sin(s.h)*s.q.L*f))));
  /* Terminal 2 (Puente Aéreo): no está en el mapa; rectángulo aproximado frente a las F */
  {const t2=met([[8449,5129],[8827,5411],[8773,5484],[8396,5204]]);if(!EDI.some(b=>dentro(b.p,(t2[0][0]+t2[2][0])/2,(t2[0][1]+t2[2][1])/2)))EDI.push({k:'term',p:t2,n:'Terminal 2'});}
  const ALT={term:15,hang:15,oth:8,torre:66};
  const TORRE=(()=>{const b=EDI.find(b=>b.k==='torre')||EDI[0],n=b.p.length;return[b.p.reduce((a,p)=>a+p[0],0)/n,76,b.p.reduce((a,p)=>a+p[1],0)/n];})();
  const giro=P=>{let s=0;P.forEach((a,i)=>{const c=P[(i+1)%P.length];s+=a[0]*c[1]-c[0]*a[1];});return s>0?1:-1;};
  /* corre un polígono hacia afuera (d>0) o hacia adentro */
  function corre(P,d){const s=giro(P),n=P.length;return P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],u=norma([(p[1]-a[1])*s,0,-(p[0]-a[0])*s]),w=norma([(b[1]-p[1])*s,0,-(b[0]-p[0])*s]),k=Math.max(.35,1+u[0]*w[0]+u[2]*w[2]);return[p[0]+(u[0]+w[0])*d/k,p[1]+(u[2]+w[2])*d/k];});}
  function edificios(){
    const m=G();
    const muro=(P,y0,y1,k)=>{const s=giro(P);P.forEach((a,i)=>{const c=P[(i+1)%P.length];if(Math.hypot(c[0]-a[0],c[1]-a[1])<.05)return;m.cara([a[0],y0,a[1]],[c[0],y0,c[1]],[c[0],y1,c[1]],[a[0],y1,a[1]],k,[(c[1]-a[1])*s,0,-(c[0]-a[0])*s]);});};
    const tapa=(P,y,k,h=1)=>{for(const t of orejas(P))m.cara(...t.map(p=>[p[0],y,p[1]]),null,k,[0,h,0]);};
    for(const b of EDI){const P=b.p,h=ALT[b.k]||8;
      if(b.k==='torre'){const c=j=>j*Math.PI/8,an=(r0,y0,r1,y1,k)=>m.reja((i,j)=>{const a=c(i),r=j?r1:r0;return[TORRE[0]+Math.cos(a)*r,j?y1:y0,TORRE[2]+Math.sin(a)*r];},16,1,k,p=>[p[0]-TORRE[0],0,p[2]-TORRE[2]],1);
        m.fuste=[c,an];an(6.5,0,5,20,[.86,.87,.88,MA.muro]);an(5,20,4.6,60,[.88,.89,.90,MA.muro]);an(4.6,60,8.5,67,[.80,.82,.84,MA.lamina]);
        const B=corre(P,0);muro(B,0,9,[.2,.3,.4,MA.vidrio]);tapa(B,9,[.62,.63,.64,MA.techo]);continue;}
      if(b.k==='term'){const cu=b.n.includes('Carga');
        if(cu){muro(P,0,h-2,[.82,.83,.84,MA.lamina]);muro(corre(P,.25),h-2,h,[.16,.30,.52,MA.mate]);tapa(P,h-.4,[.66,.67,.68,MA.techo]);
          /* muelles de carga */ const s=giro(P);P.forEach((a,i)=>{const c=P[(i+1)%P.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<60)return;const u=[(c[0]-a[0])/l,(c[1]-a[1])/l],n=[u[1]*s,-u[0]*s];
            for(let d=9;d<l-8;d+=11){const p=(e,y,o)=>[a[0]+u[0]*(d+e)+n[0]*o,y,a[1]+u[1]*(d+e)+n[1]*o];m.cara(p(-2.4,0,.12),p(2.4,0,.12),p(2.4,4.6,.12),p(-2.4,4.6,.12),[.38,.41,.45,MA.lamina],[n[0],0,n[1]]);m.cara(p(-4,5.6,0),p(4,5.6,0),p(4,5.2,3),p(-4,5.2,3),[.55,.58,.6,MA.lamina],[0,1,0]);}});continue;}
        /* planta baja de servicio, franja, dos niveles de vidrio y cubierta con alero */
        muro(P,0,4.4,[.60,.61,.62,MA.muro]);const V=corre(P,.6);muro(V,4.4,12.6,[.20,.32,.42,MA.vidrio]);tapa(V,4.4,[.5,.5,.52,MA.mate],-1);
        const A=corre(P,2.6);muro(A,12.6,13.9,[.90,.91,.92,MA.lamina]);tapa(A,12.6,[.82,.83,.84,MA.mate],-1);tapa(A,13.9,[.70,.71,.72,MA.techo]);
        /* equipos de aire y lucernarios sobre la cubierta */
        const x0=Math.min(...P.map(p=>p[0])),x1=Math.max(...P.map(p=>p[0])),z0=Math.min(...P.map(p=>p[1])),z1=Math.max(...P.map(p=>p[1])),D=corre(P,-7),u=[Math.cos(37*rad),Math.sin(37*rad)];
        const T=P.reduce((a,p,i)=>{const c=P[(i+1)%P.length];return a+Math.hypot(c[0]-p[0],c[1]-p[1]);},0)>900;
        for(let x=x0;x<x1;x+=17)for(let z=z0;z<z1;z+=17){const r=ruido(x,z);if(!dentro(D,x,z)||r>.42)continue;const L=2+r*7,W=1.6+r*4,H=1.1+r*3,q=(a,b,y)=>[x+u[0]*a-u[1]*b,y,z+u[1]*a+u[0]*b],vi=r<.14&&T,k=vi?[.25,.4,.5,MA.vidrio]:[.70,.72,.73,MA.lamina];
          const E=[[-L,-W],[L,-W],[L,W],[-L,W]];E.forEach((e,i)=>{const f=E[(i+1)%4];m.cara(q(...e,13.9),q(...f,13.9),q(...f,13.9+H),q(...e,13.9+H),k,[(e[0]+f[0])*u[0]-(e[1]+f[1])*u[1],0,(e[0]+f[0])*u[1]+(e[1]+f[1])*u[0]]);});m.cara(...E.map(e=>q(...e,13.9+H)),k,[0,1,0]);}
        continue;}
      if(b.k==='hang'){muro(P,0,h-1,[.72,.76,.80,MA.lamina]);muro(corre(P,.2),h-1,h,[.20,.33,.50,MA.mate]);tapa(P,h-.3,[.62,.67,.72,MA.techo]);
        /* portones en los lados largos */const s=giro(P);let L=P.map((a,i)=>[a,P[(i+1)%P.length]]).map(e=>[...e,Math.hypot(e[1][0]-e[0][0],e[1][1]-e[0][1])]).sort((a,b)=>b[2]-a[2]).slice(0,2);
        for(const [a,c,l] of L){if(l<30)continue;const u=[(c[0]-a[0])/l,(c[1]-a[1])/l],n=[u[1]*s,-u[0]*s],N=Math.max(1,Math.floor(l/38)),w=l/N;for(let i=0;i<N;i++){const p=(d,y)=>[a[0]+u[0]*(w*(i+.5)+d)+n[0]*.15,y,a[1]+u[1]*(w*(i+.5)+d)+n[1]*.15];m.cara(p(-w*.4,0),p(w*.4,0),p(w*.4,11),p(-w*.4,11),[.88,.89,.90,MA.lamina],[n[0],0,n[1]]);}}continue;}
      const al=5+Math.floor(ruido(P[0][0],P[0][1])*3)*3.2;muro(P,0,al,[.78,.76,.72,MA.casa]);tapa(corre(P,.15),al,[.55,.55,.54,MA.techo]);}
    m.cab=m.I.length;
    /* cabina de la torre: al final, para no dibujarla cuando se mira desde adentro */
    if(m.fuste){const an=m.fuste[1];an(8.5,67,8.2,69,[.85,.86,.87,MA.mate]);an(8.2,69,9.6,73.5,[.12,.22,.30,MA.vidrio]);an(10.4,73.5,10.4,74.6,[.92,.93,.94,MA.mate]);const c=m.v([TORRE[0],75.6,TORRE[2]],[0,1,0],[.8,.8,.82,MA.mate]);for(let j=0;j<=16;j++){const a=j*Math.PI/8;m.v([TORRE[0]+Math.cos(a)*10.4,74.6,TORRE[2]+Math.sin(a)*10.4],[0,1,0],[.8,.8,.82,MA.mate]);if(j)m.I.push(c,c+j,c+j+1);}m.barra([TORRE[0],75,TORRE[2]],[TORRE[0],86,TORRE[2]],.25,.08,[.8,.2,.15,MA.mate],6);}
    return m;}
  /* número fijo entre 0 y 1 para cada lugar (siempre el mismo) */
  function ruido(x,y){const s=Math.sin(x*12.9898+y*78.233)*43758.5453;return s-Math.floor(s);}

  /* ---------- cerros orientales y sabana ---------- */
  function cerros(){const m=G(),nz=90,nx=9;
    const al=(i,j)=>{const z=-22000+44000*i/nz,f=j/nx,r=Math.sin(z/1900)*150+Math.sin(z/710+1)*90+Math.sin(z/260)*45+Math.sin(z/130+j)*26,x=7600+f*4200+Math.sin(z/900)*350;return[x,j?Math.max(0,(420+r)*Math.sin(Math.min(1,f*1.25)*Math.PI/2)+Math.sin(z/210+j*2.1)*38*f+Math.sin(z/95-j*1.3)*18*f):-5,z];};
    m.reja(al,nz,nx,[.13,.22,.12,MA.cerro],()=>[-.4,1,0]);
    const ot=(i,j)=>{const a=(100+160*i/60)*rad,R=17000+j*1600;return[Math.cos(a)*R,j?(260+Math.sin(i*.9)*90+Math.sin(i*2.3)*60)*(j===1?.7:1):-5,Math.sin(a)*R];};m.reja(ot,60,2,[.16,.25,.17,MA.cerro],p=>[-p[0],9000,-p[2]]);return m;}

  /* ---------- pavimento: la máscara del piso ---------- */
  const MR=[-3300,-2500,6600,4400]; /* x, z, ancho y alto en metros */
  function mascara(){const W=TACT?2048:4096,H=Math.round(W*MR[3]/MR[2]),e=W/MR[2],R=__plat.red;
    const cap=(fn)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const k=c.getContext('2d');k.fillStyle='#000';k.fillRect(0,0,W,H);k.setTransform(e,0,0,e,-MR[0]*e,-MR[1]*e);k.lineCap='butt';k.lineJoin='round';fn(k);return c;};
    const li=(k,L,w)=>{k.lineWidth=w;k.beginPath();L.forEach((p,i)=>i?k.lineTo(p[0],p[1]):k.moveTo(p[0],p[1]));k.stroke();},po=(k,P)=>{k.beginPath();P.forEach((p,i)=>i?k.lineTo(p[0],p[1]):k.moveTo(p[0],p[1]));k.closePath();k.fill();};
    const rec=(k,s,L,B)=>{const c=Math.cos(s.h),d=Math.sin(s.h);po(k,[[L/2,-B/2],[L/2,B/2],[-L/2,B/2],[-L/2,-B/2]].map(([a,b])=>[s.x+c*a-d*b,s.z+d*a+c*b]));};
    /* rojo: pavimento; verde: concreto de plataforma; azul: edificios */
    const puestos=k=>{for(const s of SITIOS){rec(k,s,s.q.L+34,s.q.B+26);const n=R.N[R.ent[s.id]];if(n){const a=[mx(n[0]),mz(n[1])],d=Math.hypot(a[0]-s.x,a[1]-s.z);if(d<230)li(k,[[s.x,s.z],a],Math.min(54,s.q.B+14));}}
      /* carriles que pasan pegados a las PSN: también son plataforma */
      for(const t of CALLES)for(let i=1;i<t.l.length;i++){const a=t.l[i-1],b=t.l[i],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/20));for(let j=0;j<n;j++){const p=e=>[a[0]+(b[0]-a[0])*e/n,a[1]+(b[1]-a[1])*e/n],q=p(j+.5),v=SITIOS.filter(s=>Math.hypot(s.x-q[0],s.z-q[1])<98);if(v.length>1)li(k,[p(j-.3),p(j+1.3)],74);}}};
    const T1=EDI.find(b=>/T1/.test(b.n)),T2=EDI.find(b=>b.n==='Terminal 2');
    const c1=cap(k=>{k.fillStyle=k.strokeStyle='#fff';k.lineCap='round';for(const t of CALLES)li(k,t.l,t.w+15);k.lineCap='butt';for(const [a,b] of [['14L','32R'],['14R','32L']]){const [A,B]=met([GEO.rw[a],GEO.rw[b]]),l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l];li(k,[[A[0]-u[0]*60,A[1]-u[1]*60],[B[0]+u[0]*60,B[1]+u[1]*60]],60);}
      puestos(k);const bor=(P,w)=>{k.lineWidth=w;k.beginPath();P.forEach((p,i)=>i?k.lineTo(p[0],p[1]):k.moveTo(p[0],p[1]));k.closePath();k.stroke();k.fill();};for(const b of EDI)bor(b.p,b===T1||b===T2?150:b.k==='term'?90:b.k==='hang'?44:20);});
    const c2=cap(k=>{k.fillStyle=k.strokeStyle='#fff';puestos(k);if(T1){k.lineWidth=78;k.beginPath();T1.p.forEach((p,i)=>i?k.lineTo(p[0],p[1]):k.moveTo(p[0],p[1]));k.closePath();k.stroke();k.fill();}if(T2)po(k,corre(T2.p,14));for(const b of EDI)if(b.k==='hang')po(k,corre(b.p,14));});
    const c3=cap(k=>{k.fillStyle='#fff';for(const b of EDI)po(k,b.p);});
    /* zona del aeropuerto, para separar pasto de ciudad */
    const Z=FOTO.ZONA.map(p=>[mx(((p[0]-GEO.lon0)*GEO.KX-GEO.EMIN)*GEO.S),mz((GEO.NMAX-(p[1]-GEO.lat0)*GEO.KY)*GEO.S)]);
    const c4=cap(k=>{k.fillStyle='#fff';if(Z.length>2)po(k,Z);});
    const dz=(x,z)=>dentro(Z,x,z);
    return{W,H,c:[c1,c2,c3,c4],Z,dz};}

  /* ---------- textos ---------- */
  /* color de cola, color de motor, nombre que va en el fuselaje; aproximado, solo para distinguir */
  const AER={AV:['avianca',[.80,.03,.06],0,'italic 800'],QT:['avianca cargo',[.80,.03,.06],0,'italic 800'],LA:['LATAM',[.09,.05,.42],[.09,.05,.42],'700'],L7:['LATAM CARGO',[.09,.05,.42],[.09,.05,.42],'700'],P5:['wingo',[.40,.08,.55],[.40,.08,.55],'800'],JA:['JetSMART',[.05,.15,.45],0,'800'],VE:['clic',[.95,.38,.05],0,'800'],'9R':['SATENA',[.03,.28,.58],0,'800'],CM:['CopaAirlines',[.02,.18,.45],0,'600'],AA:['American',[.10,.25,.55],0,'600'],UA:['UNITED',[.02,.15,.50],0,'700'],DL:['DELTA',[.02,.12,.32],[.02,.12,.32],'700'],IB:['IBERIA',[.80,.06,.05],0,'700'],UX:['AirEuropa',[.02,.30,.62],0,'700'],AF:['AIRFRANCE',[.92,.93,.95],0,'700'],KL:['KLM',[.92,.94,.96],0,'800',[.0,.45,.75]],LH:['Lufthansa',[.01,.05,.22],0,'700'],TK:['TURKISH AIRLINES',[.75,.03,.06],0,'600'],AM:['AEROMEXICO',[.02,.08,.30],0,'700'],TT:['tampa',[.75,.08,.12],0,'700'],'5X':['ups',[.17,.08,.03],0,'800'],FX:['FedEx',[.23,.06,.42],0,'800'],'4C':['LATAM CARGO',[.09,.05,.42],[.09,.05,.42],'700'],B6:['jetBlue',[.02,.16,.45],0,'700'],NK:['spirit',[.98,.80,.02],0,'800',[.98,.80,.02]],AC:['AIR CANADA',[.03,.03,.035],0,'700'],VB:['VIVA',[.10,.50,.25],0,'800'],AR:['Aerolíneas Argentinas',[.05,.35,.65],0,'600'],'5Y':['ATLAS AIR',[.03,.10,.38],0,'700'],K4:['Kalitta Air',[.70,.05,.08],0,'700'],D5:['DHL',[.98,.80,.02],0,'800',[.98,.80,.02]],AS:['AEROSUCRE',[.75,.08,.08],0,'700'],Y4:['volaris',[.40,.05,.45],0,'700'],G3:['GOL',[.98,.42,.02],0,'800'],AD:['Azul',[.02,.12,.42],0,'700'],'2K':['avianca',[.80,.03,.06],0,'italic 800'],H2:['SKY',[.35,.10,.55],0,'800'],BA:['BRITISH AIRWAYS',[.02,.09,.30],0,'600'],AZ:['ITA AIRWAYS',[.02,.20,.55],0,'700'],PU:['Plus Ultra',[.75,.05,.15],0,'700'],E9:['World2Fly',[.05,.45,.55],0,'700'],FF:['FUERZA AÉREA COLOMBIANA',[.45,.48,.50],0,'600',[.62,.65,.68]],PN:['POLICÍA NACIONAL',[.05,.35,.18],0,'600'],'':['',[.30,.36,.44],0,'600']};
  const OACI={AVA:'AV',TPA:'QT',LAN:'LA',ARE:'LA',LPE:'LA',TAM:'LA',LNE:'LA',DSM:'LA',LCO:'4C',LAE:'4C',LTG:'4C',RPB:'P5',WGO:'P5',JAT:'JA',JEC:'JA',EFY:'VE',NSE:'9R',CMP:'CM',AAL:'AA',UAL:'UA',DAL:'DL',IBE:'IB',AEA:'UX',AFR:'AF',KLM:'KL',DLH:'LH',THY:'TK',AMX:'AM',UPS:'5X',FDX:'FX',JBU:'B6',NKS:'NK',ACA:'AC',VIV:'VB',VVC:'VB',ARG:'AR',GTI:'5Y',CKS:'K4',DHL:'D5',DAE:'D5',ABX:'D5',KRE:'AS',VOI:'Y4',GLO:'G3',AZU:'AD',GLG:'2K',SKU:'H2',SKX:'H2',BAW:'BA',ITY:'AZ',PUE:'PU',WFL:'E9',FAC:'FF',PNC:'PN'};
  const IND={};Object.keys(AER).forEach((k,i)=>IND[k]=i);
  const aerolinea=v=>{const s=String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,''),o=OACI[(/^([A-Z]{3})/.exec(s)||[])[1]];return o||(AER[s.slice(0,2)]?s.slice(0,2):'');};
  const AT={W:2048,H:2048,fila:46,an:{}},LET=[];
  function rotulos(){const c=document.createElement('canvas');c.width=AT.W;c.height=AT.H;const k=c.getContext('2d');k.fillStyle='#000';k.fillRect(0,0,AT.W,AT.H);k.textBaseline='middle';k.fillStyle='#fff';
    /* rojo: tinta del texto; verde: fondo del letrero */
    const fa='system-ui,"Segoe UI",Roboto,Arial,sans-serif';
    Object.entries(AER).forEach(([a,q],i)=>{k.font=q[3]+' 34px '+fa;const w=Math.min(500,k.measureText(q[0]).width);AT.an[a]=w;k.fillText(q[0],4+(i%4)*512,Math.floor(i/4)*AT.fila+24,500);});
    const y0=Math.ceil(Object.keys(AER).length/4)*AT.fila+8;let x=4,y=y0;const D={};
    const celda=(t,f)=>{const n=f+t;if(D[n])return D[n];k.font='800 40px '+fa;const w=Math.ceil(k.measureText(t).width)+14;if(x+w>AT.W-4){x=4;y+=54;}
      if(f){k.fillStyle=f==='N'?'#000':'#0f0';k.fillRect(x,y,w,50);k.fillStyle=f==='N'?'#f00':'#fff';if(f==='N'){k.strokeStyle='#f00';k.lineWidth=2.5;k.strokeRect(x+2,y+2,w-4,46);}}else k.fillStyle='#fff';k.fillText(t,x+7,y+27);k.fillStyle='#fff';
      const r=D[n]={u:x/AT.W,v:y/AT.H,U:(x+w)/AT.W,V:(y+50)/AT.H,a:w/50};x+=w+4;return r;};
    LET.length=0;const pon=(p,s)=>{const [a,b,d,e]=p,q=s;LET.push(...a,q.u,q.V,...b,q.U,q.V,...d,q.U,q.v,...a,q.u,q.V,...d,q.U,q.v,...e,q.u,q.v);};
    /* número de la PSN pintado en el piso, detrás de la nariz y legible al entrar */
    for(const s of SITIOS){const q=celda(s.id,''),h=3.6,w=h*q.a,c=Math.cos(s.h),d=Math.sin(s.h),z=(a,b)=>[s.x+c*a-d*b,.02,s.z+d*a+c*b],a=-s.q.L/2-7;pon([z(a,-w/2),z(a,w/2),z(a+h,w/2),z(a+h,-w/2)],q);}
    AT.piso=LET.length/5;
    /* letreros de calle: al borde, sin estorbar a ninguna otra calle ni PSN */
    const seg=CALLES.flatMap(t=>t.l.slice(1).map((p,i)=>[...t.l[i],...p,t.w/2])),dis=(x,z,S)=>{const a=S[2]-S[0],b=S[3]-S[1],q=lim(((x-S[0])*a+(z-S[1])*b)/(a*a+b*b||1),0,1);return Math.hypot(x-S[0]-a*q,z-S[1]-b*q)-S[4];};
    AT.pos=[];const van=[];
    for(const t of TAXI){const r=t.ref||'';if(!r||r.length>4)continue;const L=met(t.pts);for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<45)continue;const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],w=Math.max(23,Math.min(60,t.w||23))/2+13;
        for(const g of [1,-1]){const x=a[0]+u[0]*l*.35-u[1]*w*g,z=a[1]+u[1]*l*.35+u[0]*w*g;if(van.some(v=>Math.hypot(v[0]-x,v[1]-z)<(v[2]===r?260:60))||seg.some(S=>dis(x,z,S)<9)||SITIOS.some(s=>Math.hypot(s.x-x,s.z-z)<55)||EDI.some(e=>dentro(corre(e.p,5),x,z)))continue;
          van.push([x,z,r]);AT.pos.push([x,z,Math.atan2(u[1],u[0]),1.5*celda(r,'N').a]);const q=celda(r,'N'),h=1.5,W=h*q.a,f=[-u[1],u[0]];for(const s of [1,-1]){const o=.2*s,p=(e,y)=>[x+f[0]*e*s+u[0]*o,.5+y,z+f[1]*e*s+u[1]*o];pon([p(W/2,0),p(-W/2,0),p(-W/2,h),p(W/2,h)],q);}break;}}}
    return c;}
  function postes(){const m=G();for(const [x,z,h,w] of AT.pos){const u=[Math.cos(h),Math.sin(h)],q=(a,b,y)=>[x+u[0]*a-u[1]*b,y,z+u[1]*a+u[0]*b],W=w/2+.08,k=[.03,.03,.03,MA.mate];const E=[[-.17,-W],[.17,-W],[.17,W],[-.17,W]];
      E.forEach((e,i)=>{const f=E[(i+1)%4];m.cara(q(...e,.4),q(...f,.4),q(...f,2.1),q(...e,2.1),k,[(e[0]+f[0])*u[0]-(e[1]+f[1])*u[1],0,(e[0]+f[0])*u[1]+(e[1]+f[1])*u[0]]);});m.cara(...E.map(e=>q(...e,2.1)),k,[0,1,0]);for(const s of [.7,-.7])m.barra(q(0,W*s,0),q(0,W*s,.45),.05,.05,[.8,.5,.1,MA.mate],5);}return m;}

  /* ---------- pintura del piso ---------- */
  function marcas(){
    const m=G(),AM=[.85,.60,.04,MA.pinta],BL=[.86,.87,.88,MA.pinta],NE=[.05,.05,.055,MA.pinta],RO=[.72,.08,.06,MA.pinta],R=__plat.red;
    for(const t of CALLES)m.cinta(t.l,.55,NE);for(const t of CALLES)m.cinta(t.l,.24,AM);
    for(const s of SITIOS){const c=Math.cos(s.h),d=Math.sin(s.h),p=(a,b)=>[s.x+c*a-d*b,s.z+d*a+c*b],q=s.q,nz=q.nariz,E=R.ent[s.id]!==undefined&&R.N[R.ent[s.id]];
      const a=[p(-q.L/2-14,0),p(nz+1,0)];m.cinta(a,.6,NE);m.cinta(a,.25,AM);
      if(E){const n=[mx(E[0]),mz(E[1])],o=p(-q.L/2-14,0),l=Math.hypot(n[0]-o[0],n[1]-o[1]);if(l<200&&l>2){const v=[];for(let i=0;i<=12;i++){const t=i/12,u=1-t,b=[o[0]-c*l*.45,o[1]-d*l*.45];v.push([u*u*o[0]+2*u*t*b[0]+t*t*n[0],u*u*o[1]+2*u*t*b[1]+t*t*n[1]]);}m.cinta(v,.6,NE);m.cinta(v,.25,AM);}}
      m.cinta([p(nz,-2.6),p(nz,2.6)],.35,BL);
      /* zona de seguridad: por donde no debe quedar ningún equipo */
      const w=q.B/2+3,f=q.L/2+3,S=[p(f,-5),p(q.L*.2,-w),p(-q.L*.32,-w),p(-q.L/2-3,-q.B*.24)],V=[p(f,5),p(q.L*.2,w),p(-q.L*.32,w),p(-q.L/2-3,q.B*.24)];
      m.cinta(S,.16,RO);m.cinta(V,.16,RO);m.cinta([S[0],V[0]],.16,RO);}
    for(const [a,b] of [['14L','32R'],['14R','32L']]){const [A,B]=met([GEO.rw[a],GEO.rw[b]]),l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l],w=[-u[1],u[0]];
      const pt=(s,q)=>[A[0]+u[0]*s+w[0]*q,0,A[1]+u[1]*s+w[1]*q],caj=(s,e,q,n)=>m.cara(pt(s,q-n/2),pt(e,q-n/2),pt(e,q+n/2),pt(s,q+n/2),BL,[0,1,0]);
      for(let s=90;s<l-90;s+=50)caj(s,s+30,0,.9);for(const q of [-22,22])caj(0,l,q,.9);
      for(const [s,d] of [[8,1],[l-8,-1]]){for(let i=0;i<12;i++)caj(s,s+30*d,-20.5+i*3.4+(i>5?3.4:0),1.8);for(const q of [-9,9])caj(s+300*d,s+345*d,q,6);
        for(const [e,n] of [[150,3],[450,2],[600,1],[750,1]])for(let i=0;i<n;i++)for(const g of [1,-1])caj(s+e*d,s+(e+22.5)*d,g*(10.5+i*3.2),1.9);}
      /* número de la pista */
      [[a,14,1],[b,l-14,-1]].forEach(([n,s,d])=>{const T={1:['010','110','010','010','111'],2:['111','001','111','100','111'],3:['111','001','111','001','111'],4:['101','101','111','001','001'],L:['100','100','100','100','111'],R:['110','101','110','101','101']};
        const dg=(ch,s0,q0)=>T[ch].forEach((f,r)=>[...f].forEach((x,c)=>{if(x==='1')caj(s0+(9-r*1.8-1.8)*d,s0+(9-r*1.8)*d,(q0+(c-1)*1.7)*d,1.7);}));dg(n[0],s+42,-3.6);dg(n[1],s+42,3.6);dg(n[2],s+28,0);});}
    return m;}

  /* ---------- ciudad y árboles (una forma repetida) ---------- */
  /* zona verde entre el terminal y la carga, para sembrar más árboles */
  const T1_=(()=>{const b=EDI.find(b=>/T1/.test(b.n));if(!b)return null;const x=b.p.map(p=>p[0]),z=b.p.map(p=>p[1]);return[Math.min(...x),Math.min(...z),Math.max(...x)-Math.min(...x)+250,Math.max(...z)-Math.min(...z)+250];})();
  function lejos(dz){const casas=[],arb=[],N=TACT?1600:5200,co=[[.62,.42,.33],[.72,.62,.52],[.75,.74,.70],[.58,.50,.45],[.68,.50,.40],[.60,.62,.64]];
    let i=0,n=0;while(n<N&&i<N*6){i++;const a=ruido(i,1.3),b=ruido(i,7.7),c=ruido(i,3.1),x=-3000+a*8600,z=-3900+b*7600;if(dz(x,z)||[[120,0],[-120,0],[0,120],[0,-120],[85,85],[-85,-85],[85,-85],[-85,85]].some(o=>dz(x+o[0],z+o[1])))continue;
      if(x<-1500&&c>.12)continue;const alto=c>.965?22+ruido(i,9)*26:c>.75?9+ruido(i,5)*5:5+ruido(i,5)*3,k=co[Math.floor(ruido(i,2)*co.length)],w=8+ruido(i,4)*(c>.8?26:13);casas.push(Math.round(x/22)*22,0,Math.round(z/26)*26,37*rad+(ruido(i,6)>.5?Math.PI/2:0),k[0],k[1],k[2],w,alto);n++;}
    const M=TACT?350:1400,seg=TAXI.map(t=>met(t.pts));
    for(let j=0,k=0;k<M&&j<M*8;j++){const cer=T1_&&j%3===0,x=cer?T1_[0]+ruido(j,11)*T1_[2]:-3200+ruido(j,11)*8800,z=cer?T1_[1]+ruido(j,13)*T1_[3]:-3300+ruido(j,13)*6600;if(dz(x,z)&&(seg.some(L=>L.some(p=>Math.hypot(p[0]-x,p[1]-z)<170))||SITIOS.some(s=>Math.hypot(s.x-x,s.z-z)<(cer?85:110))||pista(x,z)<230||EDI.some(e=>dentro(corre(e.p,cer?64:10),x,z))))continue;const h=6+ruido(j,17)*8,g=.75+ruido(j,19)*.4;arb.push(x,0,z,ruido(j,23)*6,.075*g,.125*g,.045*g,h*.8,h);k++;}
    const carros=[],T=EDI.filter(b=>b.k==='term'),CC=[[.75,.76,.78],[.12,.12,.13],[.45,.46,.48],[.55,.06,.05],[.07,.12,.28],[.85,.85,.84],[.9,.72,.05]];
    const lib=(x,z)=>!EDI.some(e=>dentro(corre(e.p,6),x,z))&&!SITIOS.some(s=>Math.hypot(s.x-x,s.z-z)<s.q.L*.5+52)&&!CALLES.some(t=>t.l.some(p=>Math.hypot(p[0]-x,p[1]-z)<75));
    for(const b of T){const s=giro(b.p);b.p.forEach((A,i)=>{const B=b.p[(i+1)%b.p.length],l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(l<40)return;const u=[(B[0]-A[0])/l,(B[1]-A[1])/l],n=[u[1]*s,-u[0]*s];
      for(const o of [22,28,44,50])for(let d=4;d<l;d+=2.7){const x=A[0]+u[0]*d+n[0]*o,z=A[1]+u[1]*d+n[1]*o;if(ruido(x,z)<.35||!lib(x,z))continue;const k=CC[Math.floor(ruido(z,x)*CC.length)];carros.push(x,0,z,Math.atan2(n[1],n[0])+(ruido(x,3)>.5?Math.PI:0),...k,1,1);}});}
    return{casas,arb,carros};}
  function auto(){const m=G(),V=[.03,.04,.05,MA.mate];m.caja(-.88,.88,.3,.85,-2.15,2.15,[1,1,1,18]);m.caja(-.78,.78,.85,1.42,-1.0,1.5,V,[1,1,1,18]);for(const s of [.8,-.8])for(const e of [-1.3,1.3])m.rueda(s,.32,e,.32,.2,8);return m;}
  function pista(x,z){let m=1e9;for(const [a,b] of [['14L','32R'],['14R','32L']]){const [A,B]=met([GEO.rw[a],GEO.rw[b]]),p=B[0]-A[0],q=B[1]-A[1],t=lim(((x-A[0])*p+(z-A[1])*q)/(p*p+q*q),-.25,1.25);m=Math.min(m,Math.hypot(x-A[0]-p*t,z-A[1]-q*t));}return m;}
  function casa(){const m=G();m.caja(-.5,.5,0,1,-.5,.5,[1,1,1,MA.casa],[.45,.42,.40,MA.techo]);return m;}
  function arbol(){const m=G(),n=9;for(const [y0,y1,r0,r1] of [[.16,.30,.10,.42],[.30,.52,.42,.55],[.52,.78,.55,.40],[.78,1,.40,.06]])m.reja((i,j)=>{const a=i/n*2*Math.PI,r=(j?r1:r0)*(.85+.3*ruido(i%n,j+y0));return[Math.cos(a)*r,j?y1:y0,Math.sin(a)*r];},n,1,[1,1,1,MA.hoja],p=>[p[0],.4,p[2]],1);m.caja(-.04,.04,0,.3,-.04,.04,[.4,.3,.2,MA.mate]);return m;}

  /* ---------- aviones ---------- */
  /* medio ancho real del fuselaje; los demás salen de su longitud */
  const ANCHO=[[/^(31|32)[0-9NQ]|^CS2/,1.98],[/^73|^7M|^75|^72/,1.88],[/^76/,2.52],[/^77/,3.1],[/^78/,2.88],[/^3[34]/,2.82],[/^35/,2.98],[/^74/,3.25],[/^388/,3.6],[/^M1F/,3.0],[/^M8|^100|^70M/,1.66],[/^E[79]0/,1.5],[/^CR/,1.35],[/^ER|^EM2/,1.14],[/^AT|^DH[47T]/,1.42]];
  /* q = detalle (1 de cerca, 0 de lejos) */
  function avion3d(d,k0,q){
    const m=G(),L=d.l,B=d.b,an=ANCHO.find(a=>a[0].test(k0)),r=d.w||(an?an[1]:Math.max(.75,L*.05)),alto=d.high,chico=L<18,yc=alto?r+(chico?.8:1.05):r*1.62+(chico?.25:.5),N=q?32:14,BL=[.86,.87,.88,MA.fus],GR=[.56,.58,.61,MA.ala],MO=[.86,.87,.88,MA.motor],AC=[.55,.57,.60,MA.acero],OS=[.04,.045,.05,MA.mate];
    /* fuselaje: nariz redondeada con el parabrisas inclinado y cola que sube */
    const nz=Math.min(3.3*r,L*.2),co=Math.min(6.4*r,L*.36),Z=[];
    const fr=q?[0,.004,.018,.045,.085,.14,.21,.3,.4,.52,.66,.82,1]:[0,.02,.09,.22,.45,1],tr=q?[.12,.26,.4,.54,.68,.8,.9,.97,1]:[.3,.6,.85,1];
    for(const f of fr)Z.push([-L/2+f*nz,f,0]);for(const f of [.33,.66])Z.push([-L/2+nz+(L-nz-co)*f,1,0]);Z.push([L/2-co,1,0]);for(const f of tr)Z.push([L/2-co+f*co,1,f]);
    const sec=([z,f,t])=>{if(f<1){const w=Math.sqrt(1-(1-f)**2),c=-.24*r,s=Math.min(1,f*1.02),tp=c+(r-c)*(.62*Math.pow(w,1.05)+.38*s*s*(3-2*s)),bo=c-(r+c)*Math.pow(w,.92);return[z,r*Math.pow(w,1.06),tp,bo];}
      return[z,r*(1-.94*Math.pow(t,1.75)),r*(1-.10*t*t),-r+Math.pow(t,1.45)*r*1.78];};
    const S=Z.map(sec);
    m.reja((i,j)=>{const [z,w,tp,bo]=S[i],a=j/N*2*Math.PI,c=(tp+bo)/2,h=(tp-bo)/2;return[Math.cos(a)*w,yc+c+Math.sin(a)*h,z];},S.length-1,N,BL,(p,i,j)=>{const a=j/N*2*Math.PI;return[Math.cos(a),Math.sin(a),i<2?-3+i*2:0];},0,1);
    if(q){m.barra([0,yc+r*.78,L/2-.05],[0,yc+r*.80,L/2+.25],r*.10,r*.08,OS,8);
      /* carenado entre las alas */if(!alto)m.reja((i,j)=>{const f=i/8,a=Math.PI+j/10*Math.PI,s=Math.sin(f*Math.PI);return[Math.cos(a)*r*(.98+.12*Math.sqrt(s)),yc-r*.30+Math.sin(a)*r*(.70+.16*Math.sqrt(s))*Math.min(1,.55+s),-L*.17+f*L*.27];},8,10,GR,p=>[p[0],p[1]-yc,0]);}
    /* superficie con perfil de ala: E = [distancia, altura, borde de ataque, cuerda, grueso] */
    const NP=q?18:8;
    const perfil=(E,k,vert,s)=>{m.reja((i,j)=>{const [x,y,z,c,g]=E[i],a=j/NP*2*Math.PI,t=.5*(1+Math.cos(a)),e=5*g*c*(.2969*Math.sqrt(t)-.126*t-.3516*t*t+.2843*t*t*t-.1036*t**4)*(Math.sin(a)>=0?1:-1)+(vert?0:c*.02*4*t*(1-t));return vert?[e,x,z+t*c]:[s*x-(y.n||0)*e*s,(y.y??y)+e*(1-(y.n||0)*.6),z+t*c];},E.length-1,NP,k,(p,i,j)=>{const a=j/NP*2*Math.PI,f=Math.sin(a)>=0?1:-1,t=Math.cos(a);return vert?[f,0,t*.1]:[0,f,t*.1];},0,1);
      const u=E[E.length-1];if(u[3]>.3&&!vert){const b=m.n;/* punta cerrada */}};
    const sw=Math.tan((d.sw||27)*rad),b2=B/2,z0=alto?-L*.075:-L*.215,yw=alto?yc+r*.86:yc-r*.60,dih=alto?.02:.095,c0=alto?B*.092:B*.185,c1=alto?B*.09:B*.108,c2=alto?B*.052:B*.040,k1=alto?.45:.37;
    const zl=f=>alto?z0+(f>k1?(f-k1)*b2*.06:0):z0+f*b2*sw,cu=f=>f<k1?c0+(c1-c0)*f/k1:c1+(c2-c1)*(f-k1)/(1-k1),ya=f=>yw+f*b2*dih+(alto?0:f*f*b2*.03);
    const FS=q?[0,.12,k1,.55,.75,.9,.965]:[0,k1,.965],al=FS.map(f=>[f*b2,ya(f),zl(f),cu(f),alto?.15:.135-.035*f]),W=!alto&&!d.nose&&L>17&&!/^(73[2-9F]|72|M8|100|70M|ER|CR19)/.test(k0);
    /* punta de ala doblada hacia arriba */
    const hw=W?Math.min(2.6,B*.062):0,y1=ya(.965),zw=zl(.965),cw=cu(.965);
    if(W)al.push([b2*.985,{y:y1+hw*.12,n:.4},zw+hw*.25,cw*.86,.09],[b2*.996,{y:y1+hw*.45,n:.95},zw+hw*.55,cw*.62,.08],[b2,{y:y1+hw,n:1},zw+hw*.98,cw*.34,.07]);else al.push([b2*.99,ya(.99),zl(.99)+cw*.12,cw*.7,.08],[b2,ya(1),zl(1)+cw*.3,cw*.3,.05]);
    for(const s of [1,-1])perfil(al,(i)=>W&&i>=al.length-2?[1,1,1,MA.cola]:GR,0,s);
    /* carenados de los flaps */
    if(q&&!alto&&!d.nose&&L>25)for(const s of [1,-1])for(const f of [.2,.44,.62]){const x=s*f*b2,y=ya(f)-cu(f)*.045,z=zl(f)+cu(f)*.62,l=cu(f)*.62;m.reja((i,j)=>{const t=i/6,a=j/8*2*Math.PI,w=Math.sin(t*Math.PI)**.6*B*.0062;return[x+Math.cos(a)*w,y-w*.6+Math.sin(a)*w*1.5,z+t*l];},6,8,GR,p=>[p[0]-x,p[1]-y,0],0,1);}
    /* cola vertical */
    const te=d.rear||alto,hf=alto?B*.145:L>60?L*.142:L*.158,yf=yc+r*.72,cf=alto?B*.15:L*.158,zf=alto?L*.30:L*.485-cf*1.28,sf=te?.62:.80,TI=[1,1,1,MA.cola];
    perfil([[yf-r*.3,0,zf-cf*.12,cf*1.15,.10],[yf+hf*.12,0,zf+hf*.12*sf,cf*.98,.10],[yf+hf*.55,0,zf+hf*.55*sf,cf*.70,.095],[yf+hf*.96,0,zf+hf*.96*sf,cf*.42,.09],[yf+hf,0,zf+hf*sf+cf*.05,cf*.30,.03]],TI,1);
    /* aleta delante de la cola */if(q)m.cara([.06,yc+r*.93,zf-cf*.75],[.06,yc+r*.9,zf+cf*.1],[.03,yf+hf*.14,zf+hf*.14*sf+cf*.02],null,TI,[1,0,0]);
    const eb=alto?B*.15:te?B*.17:B*.178,ec=alto?B*.062:L*.098,ez=te?zf+hf*sf-ec*.05:L*.5-ec*1.75,ey=te?yf+hf*.97:yc+r*.42;
    for(const s of [1,-1])perfil([[0,ey,ez,ec,.10],[eb*.5,ey+eb*.045,ez+eb*.5*(te?.35:.62),ec*.72,.10],[eb*.96,ey+eb*.09,ez+eb*.96*(te?.35:.62),ec*.42,.09],[eb,ey+eb*.095,ez+eb*(te?.35:.62)+ec*.08,ec*.28,.04]],te?GR:[.80,.81,.82,MA.ala],0,s);
    /* motores */
    const vuelta=(x,y,z,Q,k,n=q?24:10)=>m.reja((i,j)=>{const a=j/n*2*Math.PI;return[x+Math.cos(a)*Q[i][1],y+Math.sin(a)*Q[i][1],z+Q[i][0]];},Q.length-1,n,k,(p,i)=>{const a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],dz=b[0]-a[0],dr=b[1]-a[1],l=Math.hypot(p[0]-x,p[1]-y)||1,g=dz<0?-1:1;return[(p[0]-x)/l*Math.abs(dz)*g,(p[1]-y)/l*Math.abs(dz)*g,-dr*g];},0,1);
    const mot=(x,y,z,R,l)=>{/* capota, labio metálico, ventilador y tobera */
      vuelta(x,y,z,[[l*.30,R*.80],[l*.06,R*.80],[0,R*.86]],[.32,.33,.35,MA.mate]);vuelta(x,y,z,[[0,R*.86],[-l*.012,R*.91],[l*.015,R*.965]],[.80,.81,.83,MA.acero]);
      vuelta(x,y,z,[[l*.015,R*.965],[l*.16,R],[l*.40,R*.99],[l*.66,R*.86],[l*.74,R*.80]],MO);vuelta(x,y,z,[[l*.66,R*.62],[l*.80,R*.52],[l*.92,R*.42]],AC);vuelta(x,y,z,[[l*.86,R*.30],[l*1.02,R*.04]],[.3,.29,.28,MA.acero]);
      const f=m.v([x,y,z+l*.22],[0,0,-1],OS),n=q?24:10;for(let j=0;j<=n;j++){const a=j/n*2*Math.PI;m.v([x+Math.cos(a)*R*.80,y+Math.sin(a)*R*.80,z+l*.22],[0,0,-1],OS);if(j)m.I.push(f,f+j,f+j+1);}
      if(q){for(let j=0;j<20;j++){const a=j/20*2*Math.PI,b=a+.2;m.cara([x+Math.cos(a)*R*.24,y+Math.sin(a)*R*.24,z+l*.17],[x+Math.cos(a)*R*.79,y+Math.sin(a)*R*.79,z+l*.17],[x+Math.cos(b)*R*.79,y+Math.sin(b)*R*.79,z+l*.21],[x+Math.cos(b)*R*.24,y+Math.sin(b)*R*.24,z+l*.21],[.26,.27,.29,MA.acero],[-Math.sin(a)*.5,Math.cos(a)*.5,-1]);}vuelta(x,y,z,[[l*.07,.02],[l*.12,R*.15],[l*.18,R*.25]],[.10,.10,.11,MA.mate],12);}
      vuelta(x,y,z,[[l*.72,R*.80],[l*.72,R*.55]],OS);};
    const aspas=(x,y,z,R)=>{for(let j=0;j<6;j++){const a=j*Math.PI/3,c=Math.cos(a),s=Math.sin(a),w=R*.075;m.cara([x+c*R*.12-s*w,y+s*R*.12+c*w,z-.06],[x+c*R*.12+s*w,y+s*R*.12-c*w,z+.06],[x+c*R+s*w,y+s*R-c*w,z+.03],[x+c*R-s*w,y+s*R+c*w,z-.03],[.10,.10,.11,MA.aspa],[0,0,-1]);}vuelta(x,y,z,[[-R*.22,.01],[-R*.10,R*.10],[R*.06,R*.13]],[.7,.71,.73,MA.acero],10);};
    if(d.rear){const R=Math.max(.45,L*.021),l=L*.125,y=yc+r*.42,x=r+R*1.22,z=L*.5-co*.86;for(const s of [1,-1]){mot(s*x,y,z,R,l);m.caja(Math.min(s*r*.6,s*(x-R*.8)),Math.max(s*r*.6,s*(x-R*.8)),y-.1,y+.1,z+l*.25,z+l*.75,GR);}}
    else if(!d.nose)for(const f of d.epos||[.33])for(const s of [1,-1]){const x=s*f*b2;
      if(d.prop){const R=Math.max(.42,B*.021),y=alto?ya(f)-R*.55:ya(f)+.05,z=zl(f)-B*.085,Rp=B*.072;vuelta(x,y,z,[[0,R*.5],[.25,R*.82],[B*.05,R],[B*.13,R*.95],[B*.185,R*.35]],MO,14);aspas(x,y,z,Rp);}
      else{const R=B*.0325*(d.epos&&d.epos.length>1?.80:1),l=R*3.9,y=Math.max(R+.5,ya(f)-R*1.28),z=zl(f)-l*.56;mot(x,y,z,R,l);
        /* pilón */const w=.14,ys=ya(f)+cu(f)*.02;for(const g of [w,-w])m.cara([x+g,y+R*.92,z+l*.16],[x+g,y+R*.7,z+l*.72],[x+g,ys-cu(f)*.05,zl(f)+cu(f)*.55],[x+g,ys,zl(f)+cu(f)*.03],GR,[g,0,0]);m.cara([x+w,y+R*.92,z+l*.16],[x-w,y+R*.92,z+l*.16],[x-w,ys,zl(f)+cu(f)*.03],[x+w,ys,zl(f)+cu(f)*.03],GR,[0,1,-.3]);}}
    if(d.nose)aspas(0,yc,-L/2-.1,B*.085);
    if(d.rear3)mot(0,yf+hf*.30,L*.27,L*.026,L*.15);
    const ala_=m.I.length;
    /* tren de aterrizaje: no se dibuja en vuelo alto */
    const gr=B>45,rw=chico?.28:gr?.62:.52,zn=-L/2+Math.min(5.2,L*.135),zm=-L*.005,xm=alto?r*1.35:Math.max(r*1.25,B*.105);
    m.barra([0,yc-r*.6,zn+.1],[0,rw*.8,zn],.13,.09,AC,8);for(const s of [1,-1])m.rueda(s*rw*.55,rw*.72,zn,rw*.72,rw*.42,q?14:8);
    if(q){for(const s of [1,-1])m.cara([s*r*.28,yc-r*.95,zn-1],[s*r*.28,yc-r*.95,zn+1],[s*r*.38,yc-r*.95-.8,zn+.9],[s*r*.38,yc-r*.95-.8,zn-.9],[.8,.81,.82,MA.mate],[s,0,0]);}
    for(const s of [1,-1]){const x=s*xm;m.barra([s*(alto?r*.8:xm*.98),alto?yc-r*.5:ya(xm/b2)-.1,zm-.1],[x,rw,zm],.17,.13,AC,8);if(q)m.barra([s*r*.5,alto?yc-r*.7:yw,zm],[x,rw*1.9,zm],.08,.08,AC,6);
      const ej=gr?(L>70&&/^77|^74|^388/.test(k0)?[-1.45,0,1.45]:[-.75,.75]):[0];if(gr)m.barra([x,rw,zm+ej[0]],[x,rw,zm+ej[ej.length-1]],.13,.13,AC,6);for(const e of ej)for(const g of [1,-1])m.rueda(x+g*rw*.75,rw,zm+e,rw,rw*.72,q?16:8);}
    /* puerta delantera izquierda: ahí llega el puente */
    return{g:m,n0:ala_,ojo:[yc+r*.40,L/2-r*1.15],yc,r,L,B,pta:[-r*.98,yc-r*.42,-L/2+(chico?r*2.6:Math.min(r*2.5,6.6))],ala:[zl(.33),ya(.33)],nz:nz/r,co:co};}

  /* ---------- equipos de plataforma; miran hacia -Z ---------- */
  const EQ={};
  {const Y=[.86,.60,.05,MA.mate],B=[.86,.87,.88,MA.mate],N=[.06,.065,.07,MA.mate],V=[.10,.16,.20,MA.vidrio],G1=[.42,.44,.47,MA.mate],A=[.10,.28,.55,MA.mate],PL=[.66,.68,.70,MA.lamina],R=[.65,.10,.08,MA.mate];
    const nuevo=(n,f)=>{const m=G();f(m);EQ[n]=m;},rs=(m,x,z,r=.45,w=.3)=>{for(const s of [x,-x])for(const e of z)m.rueda(s,r,e,r,w,10);};
    const cab=(m,w,y0,y1,z0,z1,k)=>{m.caja(-w,w,y0,y0+(y1-y0)*.45,z0,z1,k);m.caja(-w*.96,w*.96,y0+(y1-y0)*.45,y1-.08,z0+.12,z1-.05,V);m.caja(-w,w,y1-.08,y1,z0+.05,z1,k);};
    nuevo('tractor',m=>{m.caja(-1.35,1.35,.35,1.15,-2.9,2.9,Y);m.caja(-1.2,1.2,1.15,1.35,-2.7,.6,G1);cab(m,1,1.15,2.15,.8,2.3,Y);rs(m,1.2,[-1.9,1.9],.55,.4);m.caja(-.9,.9,.7,.9,2.9,2.98,N);m.caja(-.12,.12,2.15,2.35,1.4,1.6,[1,.5,0,MA.luz]);});
    nuevo('barra',m=>{m.barra([0,.55,-2.1],[0,.5,2.1],.09,.09,R,6);m.caja(-.35,.35,.4,.65,-2.3,-2.05,Y);rs(m,.3,[.4],.18,.12);});
    nuevo('banda',m=>{m.caja(-1,1,.4,1.1,-3.2,2.6,B);cab(m,.5,1.1,1.9,1.4,2.5,B);rs(m,.9,[-2.1,1.7],.42,.3);m.cara([-.5,3.1,-4.6],[.5,3.1,-4.6],[.5,1,3.6],[-.5,1,3.6],N,[0,1,.3]);for(const s of [.52,-.52])m.barra([s,3.2,-4.6],[s,1.1,3.6],.08,.08,Y,6);});
    nuevo('carros',m=>{m.caja(-.75,.75,.35,1,-6.6,-4.4,Y);cab(m,.65,1,1.8,-5.3,-4.4,Y);rs(m,.65,[-6,-4.9],.36,.25);for(let i=0;i<3;i++){const z=-3.6+i*3.3;m.caja(-.8,.8,.45,.6,z,z+2.7,G1);m.caja(-.78,.78,.6,1.85,z+.1,z+2.6,[.50,.53,.57,MA.lamina]);m.caja(-.82,.82,1.85,1.95,z,z+2.7,A);rs(m,.68,[z+.4,z+2.2],.25,.16);m.barra([0,.45,z-.7],[0,.45,z],.05,.05,N,5);}});
    nuevo('gasolina',m=>{cab(m,1.2,.75,2.75,-4.6,-2.7,B);m.reja((i,j)=>{const a=j/14*2*Math.PI;return[Math.cos(a)*1.22,2+Math.sin(a)*.95,-2.4+i*6.6];},1,14,B,p=>[p[0],p[1]-2,0],0,1);for(const z of [-2.4,4.2]){m.caja(-1.05,1.05,1.3,2.7,z-.03,z+.03,B);}m.caja(-1.23,1.23,1.75,2.0,-1.5,3.4,R);m.caja(-1.1,1.1,.7,1.05,-4.4,4.2,N);rs(m,1.05,[-3.8,1.6,2.9],.5,.35);});
    nuevo('comida',m=>{cab(m,1.15,.7,2.5,-4.2,-2.5,B);m.caja(-1.1,1.1,.65,.9,-4,3.2,N);rs(m,1,[-3.3,1.9],.48,.32);for(const s of [.8,-.8]){m.barra([s,1,-1.4],[s,2.9,2.4],.09,.09,G1,5);m.barra([s,1,2.4],[s,2.9,-1.4],.09,.09,G1,5);}m.caja(-1.2,1.2,2.9,5.0,-2.2,3.1,[.80,.82,.84,MA.lamina]);m.caja(-1.1,1.1,2.8,2.95,-3.6,-2.2,G1);});
    nuevo('planta',m=>{m.caja(-.8,.8,.5,1.7,-1.5,1.4,Y);m.caja(-.81,.81,.8,1.4,-1.2,.2,G1);rs(m,.7,[-1,.9],.32,.2);m.barra([0,.5,-1.5],[0,.4,-2.6],.05,.05,N,5);});
    nuevo('escalera',m=>{m.caja(-1,1,.45,1,-2.6,3.6,B);cab(m,.95,1,2,2.5,3.6,B);rs(m,.9,[-1.6,2.8],.42,.3);for(let i=0;i<14;i++)m.caja(-.75,.75,1+i*.18,1.12+i*.18,2.2-i*.32,2.55-i*.32,G1);for(const s of [.8,-.8]){m.cara([s,1.05,2.5],[s,2,2.5],[s,4.55,-2.2],[s,3.6,-2.2],PL,[s,0,0]);}m.caja(-.85,.85,3.4,3.55,-3.6,-2.1,G1);for(const s of [.85,-.85])m.caja(s-.03,s+.03,3.55,4.6,-3.6,-2.1,PL);});
    nuevo('bus',m=>{m.caja(-1.45,1.45,.35,1.15,-6.8,6.8,A);m.caja(-1.43,1.43,1.15,2.55,-6.78,6.78,V);m.caja(-1.45,1.45,2.55,3.05,-6.8,6.8,B);for(let z=-6.8;z<6.9;z+=2.26)for(const s of [1.44,-1.44])m.caja(s-.03,s+.03,1.15,2.55,z-.09,z+.09,B);rs(m,1.25,[-4.2,4.1],.5,.35);});
    nuevo('cargador',m=>{m.caja(-1.7,1.7,.4,.95,-4.4,4.6,Y);m.caja(-1.75,1.75,3.0,3.25,-4.7,-2.4,G1);m.caja(-1.7,1.7,2.95,3.15,-1.9,4.4,G1);for(const s of [1.45,-1.45]){m.barra([s,.95,-1.6],[s,2.95,3.6],.12,.12,Y,5);m.barra([s,.95,3.6],[s,2.95,-1.6],.12,.12,Y,5);m.barra([s,.95,-3.5],[s,3,-3.5],.14,.14,Y,5);}cab(m,.5,3.25,4.7,-4.4,-3.4,B);rs(m,1.5,[-3.2,3.2],.5,.4);m.caja(-1.35,1.35,3.15,5.1,-1.2,1.9,[.72,.74,.76,MA.lamina]);});
    nuevo('contenedor',m=>{for(let i=0;i<2;i++){const z=-3.6+i*3.8;m.caja(-1.3,1.3,.35,.55,z,z+3.4,G1);m.caja(-1.2,1.2,.55,2.55,z+.15,z+3.2,[.70,.72,.75,MA.lamina]);rs(m,1.1,[z+.5,z+2.9],.26,.18);}});
    nuevo('persona',m=>{for(const s of [.1,-.1])m.caja(s-.075,s+.075,0,.82,-.08,.08,[.06,.08,.14,MA.mate]);m.caja(-.22,.22,.8,1.42,-.13,.13,[.75,.95,.10,MA.mate]);m.caja(-.225,.225,1.02,1.1,-.135,.135,[.9,.9,.9,MA.mate]);for(const s of [.27,-.27])m.caja(s-.05,s+.05,.8,1.4,-.07,.07,[.95,.42,.04,MA.mate]);m.reja((i,j)=>{const a=i/8*2*Math.PI,b=(j/4-.5)*Math.PI;return[Math.cos(a)*Math.cos(b)*.12,1.58+Math.sin(b)*.14,Math.sin(a)*Math.cos(b)*.12];},8,4,[.92,.92,.90,MA.mate],p=>[p[0],p[1]-1.58,p[2]],1);});
    nuevo('cono',m=>{m.caja(-.18,.18,0,.04,-.18,.18,N);m.barra([0,.04,0],[0,.7,0],.13,.03,[.95,.25,.03,MA.mate],8);m.barra([0,.36,0],[0,.5,0],.092,.065,[.92,.92,.92,MA.mate],8);});
    /* puente de abordaje: túnel de 1 m de largo que se estira, cabina y columnas */
    nuevo('tunel',m=>{const k=[.74,.76,.78,MA.lamina];m.caja(-1.5,1.5,-.25,.05,-1,0,G1);for(const s of [1.5,-1.5]){m.cara([s,.05,-1],[s,.05,0],[s,.95,0],[s,.95,-1],k,[s,0,0]);m.cara([s*.97,.95,-1],[s*.97,.95,0],[s*.97,2.15,0],[s*.97,2.15,-1],V,[s,0,0]);m.cara([s,2.15,-1],[s,2.15,0],[s,2.7,0],[s,2.7,-1],k,[s,0,0]);}m.cara([-1.55,2.7,-1],[1.55,2.7,-1],[1.55,2.7,0],[-1.55,2.7,0],[.80,.82,.84,MA.lamina],[0,1,0]);m.cara([-1.5,-.25,-1],[1.5,-.25,-1],[1.5,-.25,0],[-1.5,-.25,0],G1,[0,-1,0]);});
    nuevo('cabina',m=>{const k=[.78,.80,.82,MA.lamina];m.reja((i,j)=>{const a=i/12*2*Math.PI;return[Math.cos(a)*1.95,j?2.85:-.25,Math.sin(a)*1.95];},12,1,k,p=>[p[0],0,p[2]],1);const c=m.v([0,3.05,0],[0,1,0],k);for(let i=0;i<=12;i++){const a=i/12*2*Math.PI;m.v([Math.cos(a)*1.95,2.85,Math.sin(a)*1.95],[0,1,0],k);if(i)m.I.push(c,c+i,c+i+1);}
      /* fuelle negro contra el avión */m.caja(-1.55,1.55,-.2,2.65,-2.6,-1.4,N);m.caja(-1.35,1.35,0,2.5,-2.66,-2.55,[.85,.70,.45,MA.luz]);});
    nuevo('pata',m=>{/* columna de 1 m que se estira hasta la altura del puente */m.caja(-1.2,-.95,0,1,-.15,.15,G1);m.caja(.95,1.2,0,1,-.15,.15,G1);});
    nuevo('bogie',m=>{m.caja(-1.3,1.3,.45,.75,-.3,.3,Y);for(const s of [.95,-.95])m.rueda(s,.45,0,.45,.35,12);});
    nuevo('rotonda',m=>{m.reja((i,j)=>{const a=i/14*2*Math.PI;return[Math.cos(a)*2.3,j?7.9:4.0,Math.sin(a)*2.3];},14,1,[.80,.82,.84,MA.lamina],p=>[p[0],0,p[2]],1);const c=m.v([0,8.2,0],[0,1,0],PL);for(let i=0;i<=14;i++){const a=i/14*2*Math.PI;m.v([Math.cos(a)*2.3,7.9,Math.sin(a)*2.3],[0,1,0],PL);if(i)m.I.push(c,c+i,c+i+1);}m.barra([0,0,0],[0,4.1,0],.75,.75,[.6,.61,.62,MA.muro],10);});}

  /* ---------- sombreadores (WebGL 2) ---------- */
  const CAB=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
`,COM=`uniform vec3 ojo,sol,luz,amb,hor,cen;uniform float nie,noche,seg;uniform sampler2D M1,AT;uniform highp sampler2DShadow SO;uniform mat4 ms;uniform vec4 MR;uniform vec4 pi1,pi2;uniform float txs,alc;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7+p.y*13.7);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ru(p);p=p*2.03+17.1;a*=.5;}return s;}
/* raya de ancho w (m) cada c metros, suavizada según la distancia */
float raya(float x,float c,float w){float f=fwidth(x),d=abs(fract(x/c+.5)-.5)*c;return clamp((w*.5+f*.5-d)/max(f,1e-4),0.,1.)*min(1.,w/max(f,1e-4))*(1.-smoothstep(c*.35,c*.9,f));}
vec3 cielo(vec3 d){float a=clamp(d.y,0.,1.);vec3 c=mix(hor,cen,pow(a,.45));float s=max(dot(d,sol),0.);return c+luz*(.10*pow(s,6.)+.30*pow(s,60.))*(1.-noche);}
float som(vec3 w,vec3 n){vec4 q=ms*vec4(w+n*alc*.0016,1.);vec3 p=q.xyz*.5+.5;if(p.x<.004||p.y<.004||p.x>.996||p.y>.996||p.z>1.)return 1.;p.z-=.0006;float s=0.;for(int i=0;i<9;i++)s+=texture(SO,vec3(p.xy+vec2(i%3-1,i/3-1)*txs*1.1,p.z));vec2 e=abs(p.xy-.5)*2.;return mix(s/9.,1.,smoothstep(.85,.99,max(e.x,e.y)));}
vec3 tono(vec3 c){c=max(mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.12),0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 bruma(vec3 c,vec3 w){vec3 v=w-ojo;float d=length(v);float q=1.-exp(-pow(d/nie,1.35));return mix(c,mix(hor,cielo(normalize(v)),.35),q);}
vec2 enpista(vec2 p,vec4 r){vec2 u=normalize(r.zw-r.xy),d=p-r.xy;return vec2(dot(d,u),dot(d,vec2(-u.y,u.x)));}
float foco(vec2 p){vec2 u=(p-MR.xy)/MR.zw;return smoothstep(.35,.75,texture(M1,u).g)*noche;}
`;
  const VS=CAB+`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;layout(location=3)in vec4 i;layout(location=4)in vec3 t;layout(location=5)in vec4 e;
uniform mat4 pv;uniform float cab;out vec3 w,nn,lp;out vec4 k;out vec3 ti;flat out int ma;flat out float az;
void main(){vec3 q=p*e.xyz;q.y-=q.z*e.w;vec3 m=n/max(e.xyz,vec3(.001));float cp=cos(cab),sp=sin(cab);q=vec3(q.x,q.y*cp-q.z*sp,q.y*sp+q.z*cp);m=vec3(m.x,m.y*cp-m.z*sp,m.y*sp+m.z*cp);
 float a=cos(i.w),b=sin(i.w);w=vec3(-b*q.x-a*q.z,q.y,a*q.x-b*q.z)+i.xyz;nn=normalize(vec3(-b*m.x-a*m.z,m.y,a*m.x-b*m.z));lp=p;ma=int(c.a*255.+.5);k=c;ti=t;az=fract(i.x*.0137+i.z*.0311);gl_Position=pv*vec4(w,1.);}`;
  const FS=CAB+COM+`in vec3 w,nn,lp;in vec4 k;in vec3 ti;flat in int ma;flat in float az;out vec4 o;
uniform vec4 fus,liv;uniform vec3 tcu,tmo;uniform vec2 let_;uniform float inte;
void main(){
 vec3 n=normalize(nn),V=normalize(ojo-w),c=pow(k.rgb,vec3(1.6));float br=.0,ru0=.6,me=0.,lu=0.;vec3 em=vec3(0.);float lejos=length(ojo-w);
 vec2 tg=normalize(vec2(-n.z,n.x)+vec2(1e-5));float u=dot(w.xz,tg);
 if(ma==1){ /* fuselaje: x = ancho, y = altura, z = largo */
  float d=lp.z+fus.x*.5,y=(lp.y-fus.z)/fus.y,L=fus.x,r=fus.y,fw=max(fwidth(d),fwidth(lp.y));c=mix(tcu,vec3(.44,.46,.49),smoothstep(-.50,-.56,y)*liv.w);br=.055;ru0=.16;
  float lado=lp.x<0.?1.:-1.;
  /* color de la aerolínea en la parte de atrás */
  float g=d-(L*.80)-(y+1.)*r*.55;float bn=smoothstep(-fw,fw,g)*step(.5,liv.z);c=mix(c,ti,bn);
  /* ventanas */
  if(liv.z<1.5&&L>17.){float a=r*2.9,b=L-r*4.6;if(d>a&&d<b){float x=(fract(d/.533)-.5)*.533,yy=lp.y-fus.z-r*.20;vec2 q=abs(vec2(x,yy))-vec2(.115,.17)+.07;float s=length(max(q,0.))-.07;float v=1.-smoothstep(-.5,.5,s/max(fw,.004));v=mix(v,.42*step(abs(yy),.17),smoothstep(.12,.45,fw));
     float ab=h1(vec2(floor(d/.533),lado+az*77.));vec3 vi=mix(vec3(.025,.035,.05),vec3(.45,.45,.44),step(.72,ab));c=mix(c,vi,v);br=mix(br,.10,v);em+=v*noche*vec3(1.,.78,.48)*step(ab,.72)*.9*inte;}}
  /* puertas */
  float dp=1e3;for(int j=0;j<2;j++){float z=j==0?min(r*2.5,6.6):L-r*4.15;vec2 q=abs(vec2(d-z,lp.y-fus.z-r*.05))-vec2(r*.215,r*.47);dp=min(dp,abs(max(q.x,q.y)));}c*=1.-.45*(1.-smoothstep(.012,.02+fw,dp))*(1.-smoothstep(.1,.3,fw));
  /* juntas de las láminas */
  c*=1.-.10*raya(d,2.9,.02)-.05*raya(y*r,1.1,.015);
  /* parabrisas */
  {float z=d/r,yy=y-(.30+.10*z);float f=smoothstep(.55,.62,z)*(1.-smoothstep(1.42,1.50,z+abs(yy)*.5))*smoothstep(-.17,-.13,yy)*(1.-smoothstep(.13,.17,yy-.0*z));float an=atan(abs(lp.x),(1.75*r-d));float m=max(raya(an,.62,.05),raya(lp.x,99.,.07));f*=1.-m;c=mix(c,vec3(.012,.018,.025),f);br=mix(br,.12,f);ru0=mix(ru0,.05,f);em+=f*noche*vec3(.35,.45,.5)*.12;}
  /* nombre de la aerolínea, sobre las ventanas y del lado que toca */
  if(let_.x>0.){float al=r*.62,an=al*let_.x,z0=r*3.3;float U=lado>0.?(d-z0)/an:1.-(d-z0)/an,Vv=1.-(lp.y-fus.z-r*.36)/al;if(U>0.&&U<1.&&Vv>0.&&Vv<1.&&abs(lp.x)>r*.25){float s=texture(AT,vec2((mod(let_.y,4.)*512.+4.+U*let_.x*44.)/2048.,(floor(let_.y/4.)*46.+2.+Vv*44.)/2048.)).r;c=mix(c,liv.x>1.5?vec3(.01,.03,.16):liv.x>.5?ti:vec3(.9),s);}}
 }else if(ma==2||ma==3||ma==4){ if(ma==3){c=ti*mix(1.,.80,smoothstep(.0,.05,fract((lp.y*.9+lp.z)*.11)-.72));br=.05;ru0=.18;}else if(ma==4){c=tmo;br=.05;ru0=.2;c*=1.-.12*raya(lp.z,1.7,.02);}else{br=.05;ru0=.35;c*=1.-.14*raya(lp.x,1.9,.02)-.12*raya(lp.z,2.3,.02);c*=.93+.1*fb(lp.xz*.8);}
 }else if(ma==5){c=vec3(.018);br=.02;ru0=.8;
 }else if(ma==6){ /* vidrio con montantes; de noche, luz adentro */
  float m=max(raya(u,1.5,.07),max(raya(w.y-.3,4.1,.35),raya(w.y,1.37,.05)));vec2 q=floor(vec2(u/1.5,w.y/4.1));float a=h1(q);c=mix(vec3(.018,.035,.05)*(.7+.6*a),vec3(.50,.52,.54),m);br=mix(.14,.04,m);ru0=mix(.04,.4,m);em=(1.-m)*vec3(1.,.80,.52)*noche*(.25+.55*step(.35,a))*(.6+.4*fract(w.y/4.1));
 }else if(ma==7){c*=.86+.18*fb(vec2(u*.35,w.y*.6));c*=1.-.25*raya(u,6.,.06)-.18*raya(w.y,2.2,.04);c*=mix(.72,1.,smoothstep(0.,1.6,w.y));float pt=step(.55,h1(vec2(floor(u/6.),3.)))*step(abs(fract(u/6.)-.5),.26)*step(w.y,3.4)*step(k.r,.7);c=mix(c,vec3(.16,.18,.20)*(1.-.4*raya(w.y,.35,.05)),pt);
 }else if(ma==8){c*=.80+.30*fb(w.xz*.12);c*=1.-.16*raya(dot(w.xz,vec2(.7986,.6018)),3.,.10)-.10*raya(dot(w.xz,vec2(-.6018,.7986)),12.,.12);c*=.92+.16*fb(w.xz*vec2(.9,.7));br=.03;ru0=.6;
 }else if(ma==9){em=c*(1.+2.*noche);
 }else if(ma==10){float v=max(raya(u,.6,.12),0.);c*=1.-.16*v;c*=.90+.14*fb(vec2(u*.25,w.y*.5));br=.045;ru0=.4;
 }else if(ma==11||ma==17){me=.7;br=.45;ru0=.28;
 }else if(ma==12){float s=fb(w.xz*.0035),b=fb(w.xz*.018);c=mix(vec3(.035,.075,.028),vec3(.10,.13,.05),smoothstep(.45,.7,s+b*.25));c=mix(c,vec3(.17,.13,.09),smoothstep(.62,.75,fb(w.xz*.006+9.))*.6);c*=.6+.8*b;
 }else if(ma==13){float f=raya(w.y-1.3,2.8,1.1)*step(.25,fract(u/2.6))*step(fract(u/2.6),.78);c=pow(k.rgb*ti,vec3(1.8))*(.85+.2*ru(w.xz*.4));if(ti.r>.99&&ti.g>.99)c=c;float a=h1(floor(vec2(u/2.6,w.y/2.8))+az*50.);c=mix(c,vec3(.04,.055,.07),f*.85);br=.03;em=f*noche*step(.62,a)*vec3(1.,.70,.38)*.8;
 }else if(ma==14){c=ti*(.7+.7*ru(w.xz*1.7+w.y*2.1));c*=mix(.55,1.1,clamp(lp.y,0.,1.));
 }else if(ma==15){c*=.72+.35*fb(w.xz*.9);br=.03;}
 else if(ma==16){c=k.rgb;}else if(ma==18){c=ti*ti;br=.05;ru0=.2;}
 else{br=.035;ru0=.45;c*=.94+.08*ru(w.xz*3.);}
 float nl=max(dot(n,sol),0.),s=nl>0.?som(w,n):0.;vec3 H=normalize(V+sol);float gl=mix(260.,6.,sqrt(ru0));float es=pow(max(dot(n,H),0.),gl)*(gl+8.)/26.;
 float ao=.62+.38*n.y*.5+.19;ao*=mix(.62,1.,smoothstep(-.2,2.6,w.y+max(n.y,0.)*3.));vec3 re=reflect(-V,n);float fr=br+(1.-br)*pow(1.-max(dot(n,V),0.),5.)*(1.-ru0*.85);
 vec3 am=amb*mix(vec3(.62,.60,.52),vec3(1.),n.y*.5+.5);float fo=foco(w.xz)*(.35+.65*max(n.y,.0)+.35*abs(n.x)+.2*abs(n.z))*exp(-w.y*.03);
 vec3 L=am*ao+luz*nl*s+vec3(1.,.92,.78)*fo*.75;vec3 col=c*L*(1.-me*.6);
 vec3 rc=re.y>0.?cielo(re):mix(hor*.8,vec3(.16,.17,.16)*(amb+luz*.5),smoothstep(0.,-.25,re.y));col+=rc*mix(vec3(1.),c*1.4,me)*fr*(1.-ru0*.5)+luz*es*s*mix(vec3(br),c*br,me)*1.2;col+=em;
 o=vec4(tono(bruma(col,w)),1.);}`;
  /* piso */
  const VP=CAB+`layout(location=0)in vec2 p;uniform mat4 pv;uniform vec3 ojo;out vec3 w;void main(){w=vec3(p.x*26000.,0.,p.y*26000.);gl_Position=pv*vec4(w,1.);}`;
  const FP=CAB+COM+`in vec3 w;out vec4 o;uniform sampler2D FO;uniform vec4 fr;uniform float cf;
void main(){vec2 p=w.xz,U=(p-MR.xy)/MR.zw;float f=length(fwidth(p));vec4 m=vec4(0.);float zo=0.;if(U.x>0.&&U.y>0.&&U.x<1.&&U.y<1.){m=texture(M1,U);zo=m.a;}
 float e=.012+f*.012;float pa=smoothstep(.5-e,.5+e,m.r),co=smoothstep(.47-e,.47+e,m.g);
 /* pasto */
 float a=fb(p*.011),b=fb(p*.07+3.),g=ru(p*1.9)*.5+ru(p*6.3)*.5,ce=clamp(1.-f*2.,0.,1.);
 vec3 pas=mix(vec3(.058,.088,.030),vec3(.122,.135,.056),smoothstep(.35,.7,a*.6+b*.45));pas=mix(pas,vec3(.19,.165,.085),smoothstep(.58,.78,b*.6+a*.45)*.55);pas*=mix(1.,.68+.62*g,ce);vec2 q1=enpista(p,pi1),q2=enpista(p,pi2);
 pas*=1.+.07*sign(sin(q1.y*.35))*(1.-smoothstep(2.,8.,f))*step(abs(q1.y),150.);
 if(cf>0.){vec2 v=(p-fr.xy)/(fr.zw-fr.xy);if(v.x>0.&&v.y>0.&&v.x<1.&&v.y<1.)pas=pow(texture(FO,v).rgb,vec3(2.1))*.95;}
 /* ciudad alrededor y potreros al occidente */
 vec2 cg=mat2(.7986,-.6018,.6018,.7986)*p;vec2 mz=vec2(raya(cg.x,88.,9.),raya(cg.y,62.,8.));vec3 ciu=mix(vec3(.20,.13,.10),vec3(.27,.25,.23),h1(floor(cg/vec2(22.,15.))));ciu=mix(ciu,vec3(.08,.12,.05),step(.80,h1(floor(cg/vec2(88.,62.))+5.)));ciu=mix(ciu,vec3(.10,.10,.105),max(mz.x,mz.y));ciu=mix(ciu,vec3(.19,.15,.125),smoothstep(12.,45.,f));
 vec2 pg=floor(cg/vec2(310.,190.));vec3 pot=mix(vec3(.075,.12,.035),vec3(.16,.17,.07),h1(pg));pot=mix(pot,vec3(.42,.43,.42),step(.78,h1(pg+9.))*.7);pot*=.85+.3*a;float oc=smoothstep(-1900.,-2600.,p.x+p.y*.45+a*900.);
 vec3 fu=mix(ciu,pot,oc);if(cf>0.)fu=mix(fu,pas,0.);vec3 c=mix(fu,pas,smoothstep(.40,.60,zo));
 /* franja de pasto pisado y arena al borde del pavimento */
 c=mix(c,vec3(.15,.14,.085),smoothstep(.22,.46,m.r)*.40*(.4+b));
 /* asfalto */
 float gr=mix(.5,ru(p*9.)*.6+ru(p*23.)*.4,clamp(1.-f*9.,0.,1.));vec3 as=vec3(.082,.083,.088)*(.74+.5*fb(p*.045))*(.82+.36*gr);as*=1.-.22*smoothstep(.60,.72,fb(p*.09+70.));
 as=mix(as,as*1.45,smoothstep(.72,.55,m.r)*.7);
 /* concreto: losas de 7,5 m con juntas, manchas y cambios de tono */
 float s1=dot(p,vec2(.7986,.6018)),s2=dot(p,vec2(-.6018,.7986));vec2 lo=floor(vec2(s1,s2)/7.5+.5);vec3 cn=mix(vec3(.225,.220,.208),vec3(.295,.288,.270),h1(lo))*(.80+.34*fb(p*.06));cn*=.90+.2*mix(.5,gr,1.);
 float ju=max(raya(s1+3.75,7.5,.09),raya(s2+3.75,7.5,.09));cn*=1.-.50*ju;cn*=1.-.32*smoothstep(.58,.80,fb(p*.16+40.))-.30*smoothstep(.66,.74,fb(p*.55+7.))*clamp(1.-f*2.,0.,1.);
 vec3 pv_=mix(as,cn,co);
 /* pistas: asfalto oscuro, ranuras y caucho donde tocan las ruedas */
 for(int i=0;i<2;i++){vec2 q=i==0?q1:q2;float L=i==0?length(pi1.zw-pi1.xy):length(pi2.zw-pi2.xy),es=smoothstep(30.5+f,30.-f,abs(q.y))*step(-60.,q.x)*step(q.x,L+60.);
  if(es>0.){vec3 r=vec3(.058,.059,.063)*(.80+.4*fb(vec2(q.x*.02,q.y*.25)))*(.85+.3*gr);r*=1.-.12*raya(q.y,7.5,.12);float d=min(q.x,L-q.x),t=smoothstep(120.,300.,d)*(1.-smoothstep(650.,1250.,d)),tr=exp(-pow((abs(q.y)-4.2)/3.4,2.));float hu=ru(vec2(q.x*.018,q.y*2.6))*.6+ru(vec2(q.x*.07,q.y*5.))*.4;r=mix(r,vec3(.016),tr*(t*.85+.18)*smoothstep(.15,.75,hu+.2));pv_=mix(pv_,r,es);pa=max(pa,es);}}
 c=mix(c,pv_,pa);
 /* sombra suave pegada a los edificios */
 c*=1.-.55*smoothstep(.02,.5,m.b);
 vec3 n=vec3(0,1,0),V=normalize(ojo-w);float s=som(w,n);vec3 L=amb+luz*sol.y*s+vec3(1.,.92,.78)*foco(p)*(.55+.35*fb(p*.02));vec3 col=c*L;float fr_=pow(1.-max(V.y,0.),5.)*.20*pa;col+=cielo(reflect(-V,n))*fr_;
 col+=(1.-smoothstep(.40,.60,zo))*(1.-oc)*noche*vec3(1.,.62,.28)*(max(mz.x,mz.y)*.20*(1.-smoothstep(12.,45.,f))+smoothstep(12.,45.,f)*.035+.02*step(.9,h1(floor(p/9.))));
 o=vec4(tono(bruma(col,w)),1.);}`;
  const VC=CAB+`layout(location=0)in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,.99999,1.);}`;
  const FC=CAB+COM+`in vec2 q;out vec4 o;uniform vec3 fr,de,ar;void main(){vec3 d=normalize(fr+de*q.x+ar*q.y);vec3 c=cielo(d);if(d.y>0.){c+=luz*3.*smoothstep(.99985,.99995,dot(d,sol))*(1.-noche);
 vec2 p=d.xz/(d.y+.09);float n=fb(p*1.15+vec2(seg*.00006,2.)),m=fb(p*3.9+n*2.);float v=smoothstep(.46,.74,n*.72+m*.34)*smoothstep(.0,.16,d.y);float cl=smoothstep(.5,.9,n*.6+m*.5);vec3 nu=mix(luz*.95+amb*.55,amb*.95+hor*.12,cl*.8);c=mix(c,nu,v*.82);
 c+=noche*(1.-v)*step(.9975,h1(floor(d.xz/(d.y+.4)*420.)))*.5*smoothstep(.05,.3,d.y);}o=vec4(tono(c),1.);}`;
  /* solo profundidad, para las sombras */
  const FZ=CAB+`in vec3 w;void main(){}`;
  /* textos del piso y letreros */
  const VL=CAB+`layout(location=0)in vec3 p;layout(location=1)in vec2 u;uniform mat4 pv;out vec3 w;out vec2 q;void main(){w=p;q=u;gl_Position=pv*vec4(p,1.);}`;
  const FL=CAB+COM+`in vec3 w;in vec2 q;out vec4 o;uniform float piso;void main(){vec3 t=texture(AT,q).rgb;if(piso>.5){float a=t.r*.85;if(a<.03)discard;vec3 c=vec3(.80,.55,.03)*(.75+.3*fb(w.xz*.9))*(amb+luz*sol.y*som(w,vec3(0,1,0))+vec3(1.,.92,.78)*foco(w.xz)*.7);o=vec4(tono(bruma(c,w)),a);}
 else{vec3 c=mix(vec3(.01),vec3(.95,.66,.02),t.r);o=vec4(tono(bruma(c*(amb+luz*.45)+c*noche*.9,w)),1.);}}`;
  const VX=CAB+`layout(location=0)in vec3 p;layout(location=1)in vec3 c;layout(location=2)in float s;uniform mat4 pv;uniform float esc;out vec3 k;void main(){gl_Position=pv*vec4(p,1.);k=c;gl_PointSize=clamp(s*esc/gl_Position.w,1.8,40.);}`;
  const FX=CAB+`in vec3 k;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,2.4)*.55+smoothstep(.34,.12,d);o=vec4(k,a);}`;
  return{G,MA,EDI,TORRE,SITIOS,EQ,AER,IND,AT,LET,MR,mx,mz,met,ruido,dentro,corre,orejas,giro,aerolinea,edificios,cerros,mascara,rotulos,postes,marcas,lejos,casa,arbol,auto,CALLES,avion3d,SH:{VS,FS,VP,FP,VC,FC,FZ,VL,FL,VX,FX}};
})();
