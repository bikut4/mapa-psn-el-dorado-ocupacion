/* ===================== v155: EL MUNDO DE LA SIMULACIÓN 3D (formas y texturas) =====================
   Lo que se ve en 53-simulador.js: piso, terminal, hangares, ciudad, cerros, aviones, tractores, puentes y equipos.
   - No hay imágenes: cada material se pinta en la tarjeta gráfica (`FS`) según el número que lleva el vértice en el
     cuarto color (`MA`): pintura, fuselaje con ventanas, vidrio, concreto, lámina, caucho…
   - El piso es un solo plano. `mascara()` dibuja con los datos del mapa (calles, pistas, PSN) dónde hay pavimento, dónde
     concreto y dónde edificio; el sombreador le pone losas, juntas, asfalto, caucho de las ruedas, pasto y ciudad.
   - Unidades en metros: X = oriente, Y = altura, Z = sur. Los aviones y equipos miran hacia -Z y pisan Y = 0.
   - `rotulos()` arma una sola imagen con los textos: nombres de aerolínea, números de PSN y letreros de calles. */
/* v171: Tiempo real usa de aquí solo los aviones, sus colores y el sombreador (52b3): ahí no hay edificios ni puestos */
if(PAGINA==='sim'||PAGINA==='vivo'||PAGINA==='restr')window.__mundo=(function(){
  const CX=7000,CY=4300,mx=x=>(x-CX)/SC,mz=y=>(y-CY)/SC,met=l=>l.map(p=>[mx(p[0]),mz(p[1])]),rad=Math.PI/180;
  const TACT=matchMedia('(pointer:coarse)').matches,lim=(x,a,b)=>Math.max(a,Math.min(b,x));
  const MA={mate:0,fus:1,ala:2,cola:3,motor:4,caucho:5,vidrio:6,muro:7,techo:8,luz:9,lamina:10,acero:11,cerro:12,casa:13,hoja:14,pinta:15,color:16,aspa:17,via:19,serv:20,lote:21,verde:22,relieve:23,acera:24,mancha:26,haz:27,alar:28,plano:29,corru:30,lampara:31};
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
  const VIV=PAGINA!=='sim',NADA=[[0,0],[1,0],[0,1]],LISTA=VIV?[]:__plat.motor.LISTA,ENT=VIV?{t1:NADA,t2:NADA,edi:[],hangares:[],brazos:[],serv:[],MUR:[]}:window.__ent;
  const SITIOS=LISTA.map(id=>{const s=__tray.sitioDe(id,null,GEO.pos[id]&&P[id]?P[id].max:'C');return{id,x:s.x-CX/SC,z:s.y-CY/SC,h:s.h,q:s.q};});
  /* los edificios reales (52a). Se quitan los que hoy están debajo de una PSN, de un carril o de una calle: los tumbaron */
  const CARRIL=(VIV?[]:['62','65','68']).flatMap(id=>{const c=__tray.carril(id);return c?[c.map(p=>[p[0]-CX/SC,p[1]-CY/SC])]:[];});
  const dseg=(x,z,a,b)=>{const p=b[0]-a[0],q=b[1]-a[1],t=lim(((x-a[0])*p+(z-a[1])*q)/(p*p+q*q||1),0,1);const X=x-a[0]-p*t,Z=z-a[1]-q*t;return Math.sqrt(X*X+Z*Z);};
  const estorba=P=>{const n=P.length,c=[P.reduce((a,p)=>a+p[0],0)/n,P.reduce((a,p)=>a+p[1],0)/n],T=[c,...P,...P.map((p,i)=>[(p[0]+P[(i+1)%n][0])/2,(p[1]+P[(i+1)%n][1])/2])];
    return SITIOS.some(s=>Math.hypot(s.x-c[0],s.z-c[1])<150&&([-.5,-.3,-.1,.1,.3,.5].some(f=>dentro(P,s.x+Math.cos(s.h)*s.q.L*f,s.z+Math.sin(s.h)*s.q.L*f))||T.some(p=>{const u=(p[0]-s.x)*Math.cos(s.h)+(p[1]-s.z)*Math.sin(s.h),v=(p[1]-s.z)*Math.cos(s.h)-(p[0]-s.x)*Math.sin(s.h);return Math.abs(u)<s.q.L/2+3&&Math.abs(v)<s.q.B/2+2;})))||
      CARRIL.some(l=>l.some((p,i)=>i&&T.some(q=>dseg(q[0],q[1],l[i-1],p)<28)))||CALLES.some(t=>t.l.some((p,i)=>i&&T.some(q=>dseg(q[0],q[1],t.l[i-1],p)<t.w/2+4)));};
  const KK={h:'hang',c:'carga',t:'torre',g:'oth',d:'tanque',r:'techo'};
  const T1P={k:'term',n:'T1',p:ENT.t1},T2P={k:'term',n:'Terminal 2',p:ENT.t2};
  const EDI=[T1P,T2P,...ENT.edi.filter(b=>b.zona&&(b.k==='t'||b.k==='c'||!estorba(b.p))).map(b=>({k:KK[b.k],p:b.p,n:b.n,h:b.h,c:b.c})),...ENT.hangares.map(b=>({k:'hangar',p:b.p,n:b.n,h:b.h,c:b.k}))];
  const TORRE=(()=>{const b=EDI.find(b=>b.k==='torre')||EDI[0],n=b.p.length;return[b.p.reduce((a,p)=>a+p[0],0)/n,76,b.p.reduce((a,p)=>a+p[1],0)/n];})();
  const giro=P=>{let s=0;P.forEach((a,i)=>{const c=P[(i+1)%P.length];s+=a[0]*c[1]-c[0]*a[1];});return s>0?1:-1;};
  /* corre un polígono hacia afuera (d>0) o hacia adentro */
  function corre(P,d){const s=giro(P),n=P.length;return P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],u=norma([(p[1]-a[1])*s,0,-(p[0]-a[0])*s]),w=norma([(b[1]-p[1])*s,0,-(b[0]-p[0])*s]),k=Math.max(.35,1+u[0]*w[0]+u[2]*w[2]);return[p[0]+(u[0]+w[0])*d/k,p[1]+(u[2]+w[2])*d/k];});}
  const muro=(m,P,y0,y1,k)=>{const s=giro(P);P.forEach((a,i)=>{const c=P[(i+1)%P.length];if(Math.hypot(c[0]-a[0],c[1]-a[1])<.05)return;m.cara([a[0],y0,a[1]],[c[0],y0,c[1]],[c[0],y1,c[1]],[a[0],y1,a[1]],k,[(c[1]-a[1])*s,0,-(c[0]-a[0])*s]);});};
  const tapa=(m,P,y,k,h=1)=>{for(const t of orejas(P))m.cara(...t.map(p=>[p[0],y,p[1]]),null,k,[0,h,0]);};
  const area=P=>Math.abs(P.reduce((a,p,i)=>{const c=P[(i+1)%P.length];return a+p[0]*c[1]-c[0]*p[1];},0)/2);
  const LAM=[[.80,.81,.82],[.74,.77,.80],[.82,.80,.75],[.66,.70,.74],[.84,.84,.83]],FRA=[[.16,.30,.52],[.55,.14,.12],[.35,.38,.42],[.12,.36,.30],[.75,.76,.78]];
  /* un edificio corriente: bodega de lámina si es grande y baja; si no, muros con ventanas */
  function volumen(m,P,h,c,of=0){const a=area(P),r=ruido(P[0][0],P[0][1]),te=[...c.map(x=>Math.min(.95,x*1.12+.05)),MA.techo];
    if(a>650&&h<12.5){muro(m,P,0,1.1,[.52,.52,.51,MA.muro]);muro(m,P,1.1,h-.9,[...LAM[Math.floor(r*5)],MA.lamina]);muro(m,P,h-.9,h+.5,[...FRA[Math.floor(r*37%5)],MA.mate]);tapa(m,P,h,te);}
    else{muro(m,P,0,h+.6,[r,of?0:1,1,MA.casa]);tapa(m,P,h,te);}}
  /* pasarela elevada (puentes fijos del T1 y muelles del T2): por debajo pasa la vía de servicio */
  const YB=[4.6,8.1];
  function pasarela(m,P,ancha){const V=corre(P,-.25);muro(m,P,YB[0]-.35,YB[0]+.15,[.86,.87,.88,MA.lamina]);muro(m,V,YB[0]+.15,YB[1]-.5,[.2,.3,.38,MA.vidrio]);muro(m,P,YB[1]-.5,YB[1]+.1,[.88,.89,.90,MA.lamina]);tapa(m,P,YB[0]-.35,[.45,.46,.47,MA.mate],-1);tapa(m,P,YB[1]+.1,[.74,.75,.76,MA.techo]);
    return m;}
  /* columnas de las pasarelas: en el eje, lejos de la vía de servicio */
  const ENV=(x,z,r)=>ENT.serv.some(v=>v.p.some((p,i)=>i&&dseg(x,z,v.p[i-1],p)<v.w/2+r));
  const COLU=[];
  {const eje=P=>{let L=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length];L.push([Math.hypot(b[0]-a[0],b[1]-a[1]),a,b]);});L.sort((a,b)=>b[0]-a[0]);return L;};
    for(const [P,t] of ENT.brazos){const L=eje(P);for(const [l,a,b] of L.slice(0,t===2?12:2)){if(l<9)continue;const s=giro(P),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-u[1]*s,u[0]*s];for(let d=3;d<l-1;d+=t===2?11:7){const x=a[0]+u[0]*d+n[0]*1.1,z=a[1]+u[1]*d+n[1]*1.1;if(dentro(P,x,z)&&!ENV(x,z,.9)&&!COLU.some(c=>Math.hypot(c[0]-x,c[1]-z)<2))COLU.push([x,z]);}}}}
  /* ¿el punto cae en el polígono crecido d metros? (guarda el polígono crecido y su caja) */
  const CRE=new Map();function cre(P,d,x,z){let m=CRE.get(P);if(!m)CRE.set(P,m=new Map());let c=m.get(d);if(!c){const Q=d?corre(P,d):P,X=Q.map(p=>p[0]),Z=Q.map(p=>p[1]);m.set(d,c=[Q,Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z)]);}return x>=c[1]&&x<=c[2]&&z>=c[3]&&z<=c[4]&&dentro(c[0],x,z);}
  /* los muros del hangar y del recinto de motores también cuentan: por dentro se puede andar */
  /* los edificios van en una cuadrícula de 80 m, para mirar solo los cercanos */
  let CEDI=null;const cuadEdi=()=>{CEDI=new Map();for(const b of EDI){let a=1e9,c=-1e9,e=1e9,g=-1e9;for(const p of b.p){a=Math.min(a,p[0]);c=Math.max(c,p[0]);e=Math.min(e,p[1]);g=Math.max(g,p[1]);}for(let i=Math.floor((a-60)/80);i<=Math.floor((c+60)/80);i++)for(let j=Math.floor((e-60)/80);j<=Math.floor((g+60)/80);j++){const k=i*4096+j;(CEDI.get(k)||CEDI.set(k,[]).get(k)).push(b);}}};
  const enEdi=(x,z,d)=>{if(!CEDI)cuadEdi();return(d>50?EDI:CEDI.get(Math.floor(x/80)*4096+Math.floor(z/80))||[]).some(b=>cre(b.p,d,x,z))||enMur(x,z,d);},enMur=(x,z,d)=>x<-2480&&z<-1490&&ENT.MUR.some(([a,b])=>dseg(x,z,a,b)<d+.7);
  function edificios(){
    const m=G();window.__motores.hangar(m);window.__motores.recinto(m);const mu=(...a)=>muro(m,...a),ta=(...a)=>tapa(m,...a),BL=[.90,.91,.92,MA.lamina];
    /* v164: las dos terminales van aparte (de `term` a `brz`, y sus puentes fijos hasta `cab`): cuando está cargado el interior, las dibuja él,
       menos la cubierta (`tej` a `tej1`), que tapa los cielos rasos y es la que se ve desde el aire */
    let enT=0;const TEJ=[];for(const b of [...EDI.filter(b=>b.k!=='term'),...EDI.filter(b=>b.k==='term')]){const P=b.p,h=b.h||9,ar=area(P);if(b.k==='term'&&!enT){enT=1;m.term=m.I.length;}
      if(b.k==='hangar')continue; /* v167: los dibuja 52b2 */
      if(b.k==='torre'){const c=j=>j*Math.PI/8,an=(r0,y0,r1,y1,k)=>m.reja((i,j)=>{const a=c(i),r=j?r1:r0;return[TORRE[0]+Math.cos(a)*r,j?y1:y0,TORRE[2]+Math.sin(a)*r];},16,1,k,p=>[p[0]-TORRE[0],0,p[2]-TORRE[2]],1);
        m.fuste=[c,an];an(6.5,0,5,20,[.86,.87,.88,MA.muro]);an(5,20,4.6,60,[.88,.89,.90,MA.muro]);an(4.6,60,8.5,67,[.80,.82,.84,MA.lamina]);
        mu(P,0,9,[.2,.3,.4,MA.vidrio]);ta(P,9,[.62,.63,.64,MA.techo]);continue;}
      if(b.k==='term'){const t1=b.n==='T1',H=t1?13.9:10.6;
        /* planta de servicio con portones, salas con vidrio de piso a techo, alero blanco y cubierta metálica */
        mu(P,0,4.6,[.60,.61,.62,MA.muro]);mu(corre(P,.5),4.6,5.2,BL);ta(corre(P,.5),4.6,[.5,.5,.52,MA.mate],-1);mu(corre(P,.35),5.2,H-1.3,[.20,.32,.42,MA.vidrio]);
        mu(corre(t1?ENT.t1alto:corre(P,-9),-3),H,t1?20.3:13,[.20,.32,.42,MA.vidrio]);
        TEJ.push(()=>{const A=corre(P,1.9);mu(A,H-1.3,H,BL);ta(A,H-1.3,[.82,.83,.84,MA.mate],-1);ta(A,H,[.70,.71,.72,MA.techo]);
        const Q=t1?ENT.t1alto:corre(P,-9),Y=t1?21.5:14.2; /* el salón principal, más alto */
        const C=corre(Q,-.4);mu(C,Y-1.2,Y,BL);ta(C,Y-1.2,[.84,.85,.86,MA.mate],-1);ta(C,Y,[.72,.73,.74,MA.techo]);
        /* lucernarios a lo largo y equipos de aire, solo donde caben enteros */
        const x0=Math.min(...P.map(p=>p[0])),x1=Math.max(...P.map(p=>p[0])),z0=Math.min(...P.map(p=>p[1])),z1=Math.max(...P.map(p=>p[1])),u=[Math.cos(37*rad),Math.sin(37*rad)],Di=corre(Q,-8);
        for(let x=x0;x<x1;x+=9)for(let z=z0;z<z1;z+=9){const gx=Math.round(((x-x0)*u[0]+(z-z0)*u[1])/27),gz=Math.round((-(x-x0)*u[1]+(z-z0)*u[0])/19);
          const X=x0+u[0]*gx*27-u[1]*gz*19,Zz=z0+u[1]*gx*27+u[0]*gz*19,k0=gx+'_'+gz;m.ya=m.ya||new Set();if(m.ya.has(b.n+k0))continue;m.ya.add(b.n+k0);const al=dentro(Q,X,Zz),r=ruido(gx+.5,gz+9);
          const luc=al&&gz%2===0,L=luc?10.5:1.6+r*2.4,W=luc?1.3:1.1+r*1.4,Hh=luc?1:1.1+r*1.2,q=(a,b,y)=>[X+u[0]*a-u[1]*b,y,Zz+u[1]*a+u[0]*b];if(!luc&&r>.4)continue;
          const E=[[-L,-W],[L,-W],[L,W],[-L,W]],R=al?Di:corre(P,-3);if(!E.every(e=>{const p=q(...e,0);return dentro(R,p[0],p[2])&&(al||!dentro(Q,p[0],p[2]));}))continue;const y=al?Y:H,k=luc?[.25,.4,.5,MA.vidrio]:[.72,.74,.75,MA.lamina];
          E.forEach((e,i)=>{const f=E[(i+1)%4];m.cara(q(...e,y),q(...f,y),q(...f,y+Hh),q(...e,y+Hh),k,[(e[0]+f[0])*u[0]-(e[1]+f[1])*u[1],0,(e[0]+f[0])*u[1]+(e[1]+f[1])*u[0]]);});m.cara(...E.map(e=>q(...e,y+Hh)),k,[0,1,0]);}});
        continue;}
      if(b.k==='carga'){mu(P,0,1.2,[.5,.5,.5,MA.muro]);mu(P,1.2,h+1.5,[.82,.83,.84,MA.lamina]);mu(corre(P,.25),h+1.5,h+3.2,[.16,.30,.52,MA.mate]);ta(corre(P,.25),h+1.5,[.5,.5,.5,MA.mate],-1);ta(P,h+2.6,[...b.c.map(x=>x*.9+.1),MA.techo]);
        /* muelles de carga */const s=giro(P);P.forEach((a,i)=>{const c=P[(i+1)%P.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<45)return;const u=[(c[0]-a[0])/l,(c[1]-a[1])/l],n=[u[1]*s,-u[0]*s];
          for(let d=9;d<l-8;d+=9.5){const p=(e,y,o)=>[a[0]+u[0]*(d+e)+n[0]*o,y,a[1]+u[1]*(d+e)+n[1]*o];m.cara(p(-2.1,0,.12),p(2.1,0,.12),p(2.1,4.4,.12),p(-2.1,4.4,.12),[.38,.41,.45,MA.lamina],[n[0],0,n[1]]);m.cara(p(-3.4,5.4,0),p(3.4,5.4,0),p(3.4,5.1,2.4),p(-3.4,5.1,2.4),[.55,.58,.6,MA.lamina],[0,1,0]);}});continue;}
      if(b.k==='tanque'){const n=P.length,o=[P.reduce((a,p)=>a+p[0],0)/n,P.reduce((a,p)=>a+p[1],0)/n],r=Math.sqrt(ar/Math.PI);m.reja((i,j)=>{const a=i/20*2*Math.PI;return[o[0]+Math.cos(a)*r,j?h:0,o[1]+Math.sin(a)*r];},20,1,[.90,.90,.89,MA.mate],p=>[p[0]-o[0],0,p[2]-o[1]],1);const c=m.v([o[0],h+r*.14,o[1]],[0,1,0],[.86,.86,.85,MA.mate]);for(let i=0;i<=20;i++){const a=i/20*2*Math.PI;m.v([o[0]+Math.cos(a)*r,h,o[1]+Math.sin(a)*r],[0,1,0],[.86,.86,.85,MA.mate]);if(i)m.I.push(c,c+i,c+i+1);}continue;}
      if(b.k==='techo'){mu(P,h-.6,h,[.88,.88,.88,MA.mate]);ta(P,h-.6,[.8,.8,.8,MA.mate],-1);ta(P,h,[.78,.79,.80,MA.techo]);for(const p of corre(P,-.7))m.barra([p[0],0,p[1]],[p[0],h-.5,p[1]],.14,.14,[.6,.6,.62,MA.mate],5);continue;}
      if(b.k==='hang'){const y=Math.max(h,11);mu(P,0,y-1,[.76,.78,.80,MA.lamina]);mu(corre(P,.2),y-1,y+.3,[...FRA[Math.floor(ruido(P[0][0],2)*5)],MA.mate]);ta(P,y,[...b.c.map(x=>Math.min(.95,x*1.05+.06)),MA.techo]);
        /* portones en los lados largos */const s=giro(P),L=P.map((a,i)=>[a,P[(i+1)%P.length]]).map(e=>[...e,Math.hypot(e[1][0]-e[0][0],e[1][1]-e[0][1])]).sort((a,b)=>b[2]-a[2]).slice(0,2);
        for(const [a,c,l] of L){if(l<30)continue;const u=[(c[0]-a[0])/l,(c[1]-a[1])/l],n=[u[1]*s,-u[0]*s],N=Math.max(1,Math.floor(l/38)),w=l/N;for(let i=0;i<N;i++){const p=(d,yy)=>[a[0]+u[0]*(w*(i+.5)+d)+n[0]*.15,yy,a[1]+u[1]*(w*(i+.5)+d)+n[1]*.15];m.cara(p(-w*.4,0),p(w*.4,0),p(w*.4,y*.75),p(-w*.4,y*.75),[.86,.87,.88,MA.lamina],[n[0],0,n[1]]);}}continue;}
      volumen(m,P,h,b.c,1);}
    if(!enT)m.term=m.I.length;m.tej=m.I.length;TEJ.forEach(f=>f());m.tej1=m.I.length;for(const [P,t] of ENT.brazos)if(t===2)pasarela(m,P);m.brz=m.I.length;for(const [P,t] of ENT.brazos)if(t!==2)pasarela(m,P);
    for(const [x,z] of COLU)m.barra([x,0,z],[x,YB[0]-.3,z],.38,.38,[.62,.63,.64,MA.mate],8);
    m.cab=m.I.length;
    /* cabina de la torre: al final, para no dibujarla cuando se mira desde adentro */
    if(m.fuste){const an=m.fuste[1];an(8.5,67,8.2,69,[.85,.86,.87,MA.mate]);an(8.2,69,9.6,73.5,[.12,.22,.30,MA.vidrio]);an(10.4,73.5,10.4,74.6,[.92,.93,.94,MA.mate]);const c=m.v([TORRE[0],75.6,TORRE[2]],[0,1,0],[.8,.8,.82,MA.mate]);for(let j=0;j<=16;j++){const a=j*Math.PI/8;m.v([TORRE[0]+Math.cos(a)*10.4,74.6,TORRE[2]+Math.sin(a)*10.4],[0,1,0],[.8,.8,.82,MA.mate]);if(j)m.I.push(c,c+j,c+j+1);}m.barra([TORRE[0],75,TORRE[2]],[TORRE[0],86,TORRE[2]],.25,.08,[.8,.2,.15,MA.mate],6);}
    return m;}
  /* número fijo entre 0 y 1 para cada lugar (siempre el mismo) */
  function ruido(x,y){const s=Math.sin(x*12.9898+y*78.233)*43758.5453;return s-Math.floor(s);}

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
    /* plataformas reales, y una franja de concreto alrededor de cada edificio */
    const bor=(k,P,w)=>{k.lineWidth=w;k.beginPath();P.forEach((p,i)=>i?k.lineTo(p[0],p[1]):k.moveTo(p[0],p[1]));k.closePath();k.stroke();k.fill();};
    const losa=k=>{for(const p of ENT.plata)po(k,p);puestos(k);for(const l of CARRIL)li(k,l,46);bor(k,ENT.t1,38);bor(k,ENT.t2,26);for(const [p] of ENT.brazos)bor(k,p,14);for(const b of EDI)if(b.k==='carga')bor(k,b.p,30);else if(b.k==='hang')bor(k,b.p,26);else if(b.k!=='term')bor(k,b.p,7);};
    const c1=cap(k=>{k.fillStyle=k.strokeStyle='#fff';k.lineCap='round';for(const t of CALLES)li(k,t.l,t.w+15);k.lineCap='butt';for(const [a,b] of [['14L','32R'],['14R','32L']]){const [A,B]=met([GEO.rw[a],GEO.rw[b]]),l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l];li(k,[[A[0]-u[0]*60,A[1]-u[1]*60],[B[0]+u[0]*60,B[1]+u[1]*60]],60);}losa(k);po(k,ENT.GRE.p);po(k,ENT.HAN.p);});
    const c2=cap(k=>{k.fillStyle=k.strokeStyle='#fff';losa(k);po(k,ENT.GRE.p);po(k,ENT.HAN.p);});
    const c3=cap(k=>{k.fillStyle='#fff';for(const b of EDI)po(k,b.p);});
    /* zona del aeropuerto, para separar pasto de ciudad */
    const Z=FOTO.ZONA.map(p=>[mx(((p[0]-GEO.lon0)*GEO.KX-GEO.EMIN)*GEO.S),mz((GEO.NMAX-(p[1]-GEO.lat0)*GEO.KY)*GEO.S)]);
    const c4=cap(k=>{k.fillStyle='#fff';if(Z.length>2)po(k,Z);});
    const dz=(x,z)=>dentro(Z,x,z);
    return{W,H,c:[c1,c2,c3,c4],Z,dz};}

  /* ---------- textos ---------- */
  /* color de cola, color de motor, nombre que va en el fuselaje; aproximado, solo para distinguir */
  const AER={AV:['avianca',[.80,.03,.06],[.70,.02,.045],'italic 800'],QT:['avianca cargo',[.80,.03,.06],0,'italic 800'],LA:['LATAM',[.09,.05,.42],0,'700'],L7:['LATAM CARGO',[.09,.05,.42],[.09,.05,.42],'700'],P5:['wingo',[.40,.08,.55],[.40,.08,.55],'800'],JA:['JetSMART',[.05,.15,.45],0,'800'],VE:['clic',[.95,.38,.05],0,'800'],'9R':['SATENA',[.03,.28,.58],0,'800'],CM:['CopaAirlines',[.02,.18,.45],0,'600'],AA:['American',[.10,.25,.55],0,'600'],UA:['UNITED',[.02,.15,.50],0,'700'],DL:['DELTA',[.02,.12,.32],[.02,.12,.32],'700'],IB:['IBERIA',[.80,.06,.05],0,'700'],UX:['AirEuropa',[.02,.30,.62],0,'700'],AF:['AIRFRANCE',[.92,.93,.95],0,'700'],KL:['KLM',[.92,.94,.96],0,'800',[.0,.45,.75]],LH:['Lufthansa',[.01,.05,.22],0,'700'],TK:['TURKISH AIRLINES',[.75,.03,.06],0,'600'],AM:['AEROMEXICO',[.02,.08,.30],0,'700'],TT:['tampa',[.75,.08,.12],0,'700'],'5X':['ups',[.17,.08,.03],0,'800'],FX:['FedEx',[.23,.06,.42],0,'800'],'4C':['LATAM CARGO',[.09,.05,.42],[.09,.05,.42],'700'],B6:['jetBlue',[.02,.16,.45],0,'700'],NK:['spirit',[.98,.80,.02],0,'800',[.98,.80,.02]],AC:['AIR CANADA',[.03,.03,.035],0,'700'],VB:['VIVA',[.10,.50,.25],0,'800'],AR:['Aerolíneas Argentinas',[.05,.35,.65],0,'600'],'5Y':['ATLAS AIR',[.03,.10,.38],0,'700'],K4:['Kalitta Air',[.70,.05,.08],0,'700'],D5:['DHL',[.98,.80,.02],0,'800',[.98,.80,.02]],AS:['AEROSUCRE',[.75,.08,.08],0,'700'],Y4:['volaris',[.40,.05,.45],0,'700'],G3:['GOL',[.98,.42,.02],0,'800'],AD:['Azul',[.02,.12,.42],0,'700'],'2K':['avianca',[.80,.03,.06],0,'italic 800'],H2:['SKY',[.35,.10,.55],0,'800'],BA:['BRITISH AIRWAYS',[.02,.09,.30],0,'600'],AZ:['ITA AIRWAYS',[.02,.20,.55],0,'700'],PU:['Plus Ultra',[.75,.05,.15],0,'700'],E9:['World2Fly',[.05,.45,.55],0,'700'],FF:['FUERZA AÉREA COLOMBIANA',[.45,.48,.50],0,'600',[.62,.65,.68]],PN:['POLICÍA NACIONAL',[.05,.35,.18],0,'600'],'':['',[.30,.36,.44],0,'600']};
  const OACI={AVA:'AV',AVR:'AV',LRC:'AV',TAI:'AV',GUG:'AV',TPA:'QT',LAN:'LA',ARE:'LA',LPE:'LA',TAM:'LA',LNE:'LA',DSM:'LA',LCO:'4C',LAE:'4C',LTG:'4C',RPB:'P5',WGO:'P5',JAT:'JA',JEC:'JA',EFY:'VE',NSE:'9R',CMP:'CM',AAL:'AA',UAL:'UA',DAL:'DL',IBE:'IB',AEA:'UX',AFR:'AF',KLM:'KL',DLH:'LH',THY:'TK',AMX:'AM',UPS:'5X',FDX:'FX',JBU:'B6',NKS:'NK',ACA:'AC',VIV:'VB',VVC:'VB',ARG:'AR',GTI:'5Y',CKS:'K4',DHL:'D5',DAE:'D5',ABX:'D5',KRE:'AS',VOI:'Y4',GLO:'G3',AZU:'AD',GLG:'2K',SKU:'H2',SKX:'H2',BAW:'BA',ITY:'AZ',PUE:'PU',WFL:'E9',FAC:'FF',PNC:'PN'};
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
    const MT=window.__tray.MART;for(const s of SITIOS){if(MT[s.id])continue;const q=celda(s.id,''),h=3.6,w=h*q.a,c=Math.cos(s.h),d=Math.sin(s.h),z=(a,b)=>[s.x+c*a-d*b,.02,s.z+d*a+c*b],a=-s.q.L/2-7;pon([z(a,-w/2),z(a,w/2),z(a+h,w/2),z(a+h,-w/2)],q);}
    AT.p0=LET.length/5;
    /* rótulo de cada martillo, a los dos lados del eje, y número de la PSN al final */
    x=4;y+=54;const chica=t=>{if(D['.'+t])return D['.'+t];k.font='700 24px '+fa;const w=Math.ceil(k.measureText(t).width)+8;if(x+w>AT.W-4){x=4;y+=31;}k.fillStyle='#fff';k.fillText(t,x+4,y+15);const r=D['.'+t]={u:x/AT.W,v:y/AT.H,U:(x+w)/AT.W,V:(y+28)/AT.H,a:w/28};x+=w+3;return r;};
    AT.neg=[];for(const id in MT){const M=MT[id],h=M[2]*Math.PI/180,c=Math.cos(h),d=Math.sin(h),X=M[0]-3500,Z=M[1]-2150,z=(a,b)=>[X+c*a-d*b,.02,Z+d*a+c*b],caj=(a,b,q,H,W)=>pon([z(a-H/2,b-W/2),z(a-H/2,b+W/2),z(a+H/2,b+W/2),z(a+H/2,b-W/2)],q);
      const O=M[5];O.forEach(([f,r],i)=>{if(!r)return;const L=r.split('|'),hu=Math.min(i?f-O[i-1][0]:9,i<O.length-1?O[i+1][0]-f:9),H=Math.min(.52,Math.max(.26,hu*.92/L.length)),Q=L.map(chica),W=Math.max(...Q.map(q=>q.a))*H;
        for(const s of [1,-1]){AT.neg.push([z(f,s*(1.15+W/2)),h,L.length*H+.1,W+.12]);Q.forEach((q,j)=>caj(f+((L.length-1)/2-j)*H,s*(1.15+W/2),q,H*.94,q.a*H*.94));}});
      if(M[3]){const q=celda(id,''),H=1.5;AT.neg.push([z(M[3],0),h,H+.3,H*q.a+.3]);caj(M[3],0,q,H,H*q.a);}}
    if(y>AT.H-30)console.warn('no caben los rótulos',y);
    AT.piso=LET.length/5;
    /* letreros de calle: al borde, sin estorbar a ninguna otra calle ni PSN */
    const seg=CALLES.flatMap(t=>t.l.slice(1).map((p,i)=>[...t.l[i],...p,t.w/2])),dis=(x,z,S)=>{const a=S[2]-S[0],b=S[3]-S[1],q=lim(((x-S[0])*a+(z-S[1])*b)/(a*a+b*b||1),0,1);return Math.hypot(x-S[0]-a*q,z-S[1]-b*q)-S[4];};
    AT.pos=[];const van=[];
    for(const t of TAXI){const r=t.ref||'';if(!r||r.length>4)continue;const L=met(t.pts);for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<45)continue;const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],w=Math.max(23,Math.min(60,t.w||23))/2+13;
        for(const g of [1,-1]){const x=a[0]+u[0]*l*.35-u[1]*w*g,z=a[1]+u[1]*l*.35+u[0]*w*g;if(van.some(v=>Math.hypot(v[0]-x,v[1]-z)<(v[2]===r?260:60))||seg.some(S=>dis(x,z,S)<9)||SITIOS.some(s=>Math.hypot(s.x-x,s.z-z)<55)||EDI.some(e=>dentro(corre(e.p,5),x,z)))continue;
          van.push([x,z,r]);AT.pos.push([x,z,Math.atan2(u[1],u[0]),1.5*celda(r,'N').a]);const q=celda(r,'N'),h=1.5,W=h*q.a,f=[-u[1],u[0]];for(const s of [1,-1]){const o=.2*s,p=(e,y)=>[x+f[0]*e*s+u[0]*o,.5+y,z+f[1]*e*s+u[1]*o];pon([p(W/2,0),p(-W/2,0),p(-W/2,h),p(W/2,h)],q);}break;}}}
    AT.hg0=LET.length/5;AT.hg=window.__hangares.letras(celda,pon,LET);
    return c;}
  function postes(){const m=G();for(const [x,z,h,w] of AT.pos){const u=[Math.cos(h),Math.sin(h)],q=(a,b,y)=>[x+u[0]*a-u[1]*b,y,z+u[1]*a+u[0]*b],W=w/2+.08,k=[.03,.03,.03,MA.mate];const E=[[-.17,-W],[.17,-W],[.17,W],[-.17,W]];
      E.forEach((e,i)=>{const f=E[(i+1)%4];m.cara(q(...e,.4),q(...f,.4),q(...f,2.1),q(...e,2.1),k,[(e[0]+f[0])*u[0]-(e[1]+f[1])*u[1],0,(e[0]+f[0])*u[1]+(e[1]+f[1])*u[0]]);});m.cara(...E.map(e=>q(...e,2.1)),k,[0,1,0]);for(const s of [.7,-.7])m.barra(q(0,W*s,0),q(0,W*s,.45),.05,.05,[.8,.5,.1,MA.mate],5);}return m;}

  /* ---------- pintura del piso ---------- */
  function marcas(){
    const m=G(),AM=[.85,.60,.04,MA.pinta],BL=[.86,.87,.88,MA.pinta],NE=[.05,.05,.055,MA.pinta],RO=[.72,.08,.06,MA.pinta],R=__plat.red;
    for(const t of CALLES)m.cinta(t.l,.55,NE);for(const t of CALLES)m.cinta(t.l,.24,AM);
    for(const s of SITIOS){if(s.id==='G1'||s.id==='G2')continue;const c=Math.cos(s.h),d=Math.sin(s.h),p=(a,b)=>[s.x+c*a-d*b,s.z+d*a+c*b],q=s.q,nz=q.nariz,E=R.ent[s.id]!==undefined&&R.N[R.ent[s.id]];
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

  /* ejes y martillos reales de cada PSN (v158): lo que va encima de la foto. Se llama después de rotulos() */
  function martillos(){const m=G(),AM=[.86,.60,.05,MA.pinta],NE=[.035,.035,.04,MA.pinta],MT=window.__tray.MART;
    for(const id in MT){const M=MT[id],h=M[2]*Math.PI/180,c=Math.cos(h),d=Math.sin(h),z=(a,b)=>[M[0]-3500+c*a-d*b,M[1]-2150+d*a+c*b],F=M[5].map(x=>x[0]);
      const a=Math.min(-2,...F)-5,b=M[3]?M[3]-1:Math.max(0,...F)+4;m.cinta([z(a,0),z(b,0)],.34,NE);m.cinta([z(a,0),z(b,0)],.16,AM);for(const f of F){m.cinta([z(f,-1.05),z(f,1.05)],.34,NE);m.cinta([z(f,-1.05),z(f,1.05)],.2,AM);}}
    for(const [p,h,H,W] of AT.neg){const c=Math.cos(h)*H/2,d=Math.sin(h)*H/2;m.cinta([[p[0]-c,p[2]-d],[p[0]+c,p[2]+d]],W,NE);}
    return m;}

  /* huellas de uso: goma de las ruedas en calles y entradas, aceite donde quedan motores y trenes, rastro en las vías de
     servicio. Se dibujan encima oscureciendo lo que haya. k.r = de un lado al otro, k.g = fuerza, k.b = clase */
  function manchas(){const m=G(),pon=(L,w,cl,f=1)=>{for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.2)continue;const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-u[1]*w/2,u[0]*w/2],N=[u[0],0,u[1]],k=(x,e)=>[x,Array.isArray(f)?f[e]:f,cl/255,MA.mancha];
        const o=m.v([a[0]+n[0],0,a[1]+n[1]],N,k(1,0));m.v([b[0]+n[0],0,b[1]+n[1]],N,k(1,1));m.v([b[0]-n[0],0,b[1]-n[1]],N,k(0,1));m.v([a[0]-n[0],0,a[1]-n[1]],N,k(0,0));m.I.push(o,o+1,o+2,o,o+2,o+3);}};
    for(const t of CALLES)pon(t.l,16,1);
    for(const s of SITIOS){if(s.id==='G1'||s.id==='G2')continue;const c=Math.cos(s.h),d=Math.sin(s.h),p=(a,b)=>[s.x+c*a-d*b,s.z+d*a+c*b],q=s.q,g=Math.max(2,q.B*.105);pon([p(-q.L/2-60,0),p(-q.L/2+4,0)],g*2+5,2,[0,1]);pon([p(-q.L/2+4,0),p(q.nariz-3,0)],g*2+5,2,[1,.8]);pon([p(q.nariz-3,0),p(q.nariz+2,0)],g*2+5,2,[.8,0]);
      const E=[[q.L*.02,g,4.5],[q.L*.02,-g,4.5],[q.nariz,0,3],[q.L*.10,q.B*.17,6],[q.L*.10,-q.B*.17,6],[-q.L*.44,0,5],[q.L*.2,q.B*.12+3,5]];for(const [a,b,r] of E)pon([p(a-r,b),p(a+r,b)],r*2,3,[0,1]);}
    for(const v of ENT.serv)pon(v.p,6.2,4);
    return m;}
  /* q=1: el carro de lejos, sin ruedas ni caras de abajo; a esa distancia se ve igual y cuesta la décima parte */
  function auto(q){const m=G(),V=[.03,.04,.05,MA.mate];m.caja(-.88,.88,q?.12:.3,.85,-2.15,2.15,[1,1,1,18]);if(q)m.I.length-=6;m.caja(-.78,.78,.85,1.42,-1.0,1.5,V,[1,1,1,18]);if(q){m.I.length-=6;return m;}for(const s of [.8,-.8])for(const e of [-1.3,1.3])m.rueda(s,.32,e,.32,.2,6);return m;}
  function pista(x,z){let m=1e9;for(const [a,b] of [['14L','32R'],['14R','32L']]){const [A,B]=met([GEO.rw[a],GEO.rw[b]]),p=B[0]-A[0],q=B[1]-A[1],t=lim(((x-A[0])*p+(z-A[1])*q)/(p*p+q*q),-.25,1.25);m=Math.min(m,Math.hypot(x-A[0]-p*t,z-A[1]-q*t));}return m;}
  /* casa de 1 m: la pared sale de su sitio (ladrillo, pañete, blanco) y el techo lleva el color de la imagen satelital */
  function casa(){const m=G();m.caja(-.5,.5,0,1,-.5,.5,[1,1,1,MA.casa],[1,1,1,MA.techo]);m.I.length-=6;return m;}

  /* ---------- aviones: los arma 52b1-sim-aviones.js ---------- */
  /* ---------- equipos de plataforma; miran hacia -Z ---------- */
  const EQ={};
  {const Y=[.86,.60,.05,MA.mate],B=[.86,.87,.88,MA.mate],N=[.06,.065,.07,MA.mate],V=[.10,.16,.20,MA.vidrio],G1=[.42,.44,.47,MA.mate],A=[.10,.28,.55,MA.mate],PL=[.66,.68,.70,MA.lamina],R=[.65,.10,.08,MA.mate];
    const nuevo=(n,f)=>{const m=G();f(m);EQ[n]=m;},rs=(m,x,z,r=.45,w=.3)=>{for(const s of [x,-x])for(const e of z)m.rueda(s,r,e,r,w,10);};
    const cab=(m,w,y0,y1,z0,z1,k)=>{m.caja(-w,w,y0,y0+(y1-y0)*.45,z0,z1,k);m.caja(-w*.96,w*.96,y0+(y1-y0)*.45,y1-.08,z0+.12,z1-.05,V);m.caja(-w,w,y1-.08,y1,z0+.05,z1,k);};
    nuevo('tractor',m=>{m.caja(-1.35,1.35,.35,1.15,-2.9,2.9,Y);m.caja(-1.2,1.2,1.15,1.35,-2.7,.6,G1);cab(m,1,1.15,2.15,.8,2.3,Y);rs(m,1.2,[-1.9,1.9],.55,.4);m.caja(-.9,.9,.7,.9,2.9,2.98,N);m.caja(-.12,.12,2.15,2.35,1.4,1.6,[1,.5,0,MA.luz]);});
    nuevo('barra',m=>{m.barra([0,.55,-2.1],[0,.5,2.1],.09,.09,R,6);m.caja(-.35,.35,.4,.65,-2.3,-2.05,Y);rs(m,.3,[.4],.18,.12);});
    nuevo('banda',m=>{m.caja(-1,1,.4,1.1,-3.2,2.6,B);cab(m,.5,1.1,1.9,1.4,2.5,B);rs(m,.9,[-2.1,1.7],.42,.3);m.cara([-.5,3.1,-4.6],[.5,3.1,-4.6],[.5,1,3.6],[-.5,1,3.6],N,[0,1,.3]);for(const s of [.52,-.52])m.barra([s,3.2,-4.6],[s,1.1,3.6],.08,.08,Y,6);});
    nuevo('carros',m=>{m.caja(-.75,.75,.35,1,-6.6,-4.4,Y);cab(m,.65,1,1.8,-5.3,-4.4,Y);rs(m,.65,[-6,-4.9],.36,.25);for(let i=0;i<3;i++){const z=-3.6+i*3.3;m.caja(-.8,.8,.45,.6,z,z+2.7,G1);m.caja(-.78,.78,.6,1.85,z+.1,z+2.6,[.50,.53,.57,MA.lamina]);m.caja(-.82,.82,1.85,1.95,z,z+2.7,A);rs(m,.68,[z+.4,z+2.2],.25,.16);m.barra([0,.45,z-.7],[0,.45,z],.05,.05,N,5);}});
    /* zonas de equipos pintadas en el piso: marco blanco y franjas rojas; van a ras, sin alto */
    for(const [n,l] of [['cajon',4.7],['cajonT',9]])nuevo(n,m=>{const a=1.85,K=[.86,.87,.88,MA.pinta],Q=[.70,.09,.07,MA.pinta],q=(x0,x1,z0,z1,k)=>m.cara([x0,.012,z0],[x1,.012,z0],[x1,.012,z1],[x0,.012,z1],k,[0,1,0]);for(const s of [-1,1])q(s*a-.07,s*a+.07,-l,l,K);q(-a,a,-l-.07,-l+.07,K);q(-a,a,l-.07,l+.07,Q);for(let z=-l+.8;z<l-.6;z+=1.5)for(const s of [-1,1])q(s*(a-.35)-.14,s*(a-.35)+.14,z,z+.6,Q);});
    nuevo('mula',m=>{m.caja(-.75,.75,.35,1,-1.35,1.15,Y);cab(m,.65,1,1.85,-.2,1.1,Y);rs(m,.65,[-.85,.65],.36,.25);});
    nuevo('carreta',m=>{m.caja(-.8,.8,.45,.6,-1.35,1.35,G1);m.caja(-.78,.78,.6,1.85,-1.25,1.25,[.50,.53,.57,MA.lamina]);m.caja(-.82,.82,1.85,1.95,-1.35,1.35,A);rs(m,.68,[-.95,.95],.25,.16);m.barra([0,.45,-2],[0,.45,-1.35],.05,.05,N,5);});
    nuevo('dolly',m=>{m.caja(-1.3,1.3,.35,.55,-1.7,1.7,G1);m.caja(-1.2,1.2,.55,2.55,-1.55,1.5,[.70,.72,.75,MA.lamina]);rs(m,1.1,[-1.2,1.2],.26,.18);m.barra([0,.45,-2.4],[0,.45,-1.7],.05,.05,N,5);});
    nuevo('gasolina',m=>{cab(m,1.2,.75,2.75,-4.6,-2.7,B);m.reja((i,j)=>{const a=j/14*2*Math.PI;return[Math.cos(a)*1.22,2+Math.sin(a)*.95,-2.4+i*6.6];},1,14,B,p=>[p[0],p[1]-2,0],0,1);for(const z of [-2.4,4.2]){m.caja(-1.05,1.05,1.3,2.7,z-.03,z+.03,B);}m.caja(-1.23,1.23,1.75,2.0,-1.5,3.4,R);m.caja(-1.1,1.1,.7,1.05,-4.4,4.2,N);rs(m,1.05,[-3.8,1.6,2.9],.5,.35);});
    nuevo('comida',m=>{cab(m,1.15,.7,2.5,-4.2,-2.5,B);m.caja(-1.1,1.1,.65,.9,-4,3.2,N);rs(m,1,[-3.3,1.9],.48,.32);for(const s of [.8,-.8]){m.barra([s,1,-1.4],[s,2.9,2.4],.09,.09,G1,5);m.barra([s,1,2.4],[s,2.9,-1.4],.09,.09,G1,5);}m.caja(-1.2,1.2,2.9,5.0,-2.2,3.1,[.80,.82,.84,MA.lamina]);m.caja(-1.1,1.1,2.8,2.95,-3.6,-2.2,G1);});
    nuevo('planta',m=>{m.caja(-.8,.8,.5,1.7,-1.5,1.4,Y);m.caja(-.81,.81,.8,1.4,-1.2,.2,G1);rs(m,.7,[-1,.9],.32,.2);m.barra([0,.5,-1.5],[0,.4,-2.6],.05,.05,N,5);});
    nuevo('escalera',m=>{m.caja(-1,1,.45,1,-2.6,3.6,B);cab(m,.95,1,2,2.5,3.6,B);rs(m,.9,[-1.6,2.8],.42,.3);for(let i=0;i<14;i++)m.caja(-.75,.75,1+i*.18,1.12+i*.18,2.2-i*.32,2.55-i*.32,G1);for(const s of [.8,-.8]){m.cara([s,1.05,2.5],[s,2,2.5],[s,4.55,-2.2],[s,3.6,-2.2],PL,[s,0,0]);}m.caja(-.85,.85,3.4,3.55,-3.6,-2.1,G1);for(const s of [.85,-.85])m.caja(s-.03,s+.03,3.55,4.6,-3.6,-2.1,PL);});
    nuevo('escalerilla',m=>{for(let i=0;i<5;i++)m.caja(-.36,.36,.12+i*.24,.18+i*.24,.72-i*.36,1.02-i*.36,G1);for(const s of [.4,-.4]){m.barra([s,.1,1.05],[s,1.25,-.85],.05,.05,PL,5);m.barra([s,1.0,1.0],[s,2.1,-.8],.025,.025,PL,5);m.barra([s,.1,1.0],[s,1.0,1.0],.025,.025,PL,5);}});
    nuevo('bus',m=>{m.caja(-1.45,1.45,.35,1.15,-6.8,6.8,A);m.caja(-1.43,1.43,1.15,2.55,-6.78,6.78,V);m.caja(-1.45,1.45,2.55,3.05,-6.8,6.8,B);for(let z=-6.8;z<6.9;z+=2.26)for(const s of [1.44,-1.44])m.caja(s-.03,s+.03,1.15,2.55,z-.09,z+.09,B);rs(m,1.25,[-4.2,4.1],.5,.35);});
    nuevo('cargador',m=>{m.caja(-1.7,1.7,.4,.95,-4.4,4.6,Y);m.caja(-1.75,1.75,3.0,3.25,-4.7,-2.4,G1);m.caja(-1.7,1.7,2.95,3.15,-1.9,4.4,G1);for(const s of [1.45,-1.45]){m.barra([s,.95,-1.6],[s,2.95,3.6],.12,.12,Y,5);m.barra([s,.95,3.6],[s,2.95,-1.6],.12,.12,Y,5);m.barra([s,.95,-3.5],[s,3,-3.5],.14,.14,Y,5);}cab(m,.5,3.25,4.7,-4.4,-3.4,B);rs(m,1.5,[-3.2,3.2],.5,.4);m.caja(-1.35,1.35,3.15,5.1,-1.2,1.9,[.72,.74,.76,MA.lamina]);});
    nuevo('contenedor',m=>{for(let i=0;i<2;i++){const z=-3.6+i*3.8;m.caja(-1.3,1.3,.35,.55,z,z+3.4,G1);m.caja(-1.2,1.2,.55,2.55,z+.15,z+3.2,[.70,.72,.75,MA.lamina]);rs(m,1.1,[z+.5,z+2.9],.26,.18);}});
    /* personal de rampa: chaleco reflectivo, casco y protectores de oído; brazos y piernas van aparte para poder moverlos */
    {const bola=(m,x,y,z,r,h,k)=>m.reja((i,j)=>{const a=i/10*2*Math.PI,b=(j/6-.5)*Math.PI;return[x+Math.cos(a)*Math.cos(b)*r,y+Math.sin(b)*h,z+Math.sin(a)*Math.cos(b)*r];},10,6,k,p=>[p[0]-x,p[1]-y,p[2]-z],1),PI=[.66,.46,.34,MA.mate],CH=[.80,.95,.08,MA.mate],RE=[.95,.95,.93,MA.mate],AZ=[.07,.10,.19,MA.mate];
      nuevo('persona',m=>{m.barra([0,.80,0],[0,1.02,0],.165,.175,AZ,10);m.barra([0,1.0,0],[0,1.40,0],.185,.215,CH,10);m.barra([0,1.40,0],[0,1.48,0],.215,.08,CH,10);for(const y of [1.06,1.24])m.barra([0,y,0],[0,y+.05,0],.206+(y-1.06)*.06,.208+(y-1.06)*.06,RE,10);m.barra([0,1.46,0],[0,1.56,0],.06,.06,PI,6);bola(m,0,1.63,0,.105,.13,PI);bola(m,0,1.68,.01,.125,.115,[.93,.93,.90,MA.mate]);m.caja(-.09,.09,1.66,1.68,-.19,-.08,[.93,.93,.90,MA.mate]);for(const s of [-1,1])m.caja(s*.115-.03,s*.115+.03,1.57,1.68,-.04,.05,[.75,.10,.08,MA.mate]);});
      nuevo('pierna',m=>{m.barra([0,.84,0],[0,.10,0],.085,.06,AZ,7);m.caja(-.05,.05,0,.10,-.17,.07,[.05,.05,.05,MA.mate]);});
      nuevo('brazo',m=>{m.barra([0,0,0],[0,0,-.34],.062,.052,CH,7);m.barra([0,0,-.34],[0,0,-.60],.045,.038,PI,6);});
      nuevo('baston',m=>{m.barra([0,0,-.58],[0,0,-.70],.022,.022,[.05,.05,.05,MA.mate],6);m.barra([0,0,-.70],[0,0,-1.06],.032,.026,[1,.28,.05,MA.luz],7);});
      nuevo('extintor',m=>{m.barra([0,.12,0],[0,1.05,0],.19,.19,[.72,.05,.04,MA.mate],12);m.barra([0,1.05,0],[0,1.2,0],.12,.04,[.72,.05,.04,MA.mate],10);for(const s of [.24,-.24])m.rueda(s,.17,.06,.17,.07,10);m.barra([0,1.1,.12],[0,1.0,.42],.025,.025,N,5);});
      /* luz que un faro deja en el piso: k.r = a lo ancho, k.g = a lo largo */
      nuevo('haz',m=>{const q=[[-.10,0,0,0],[.10,0,1,0],[1,-1,1,1],[-1,-1,0,1]].map(p=>m.v([p[0],0,p[1]],[0,1,0],[p[2],p[3],0,MA.haz]));m.I.push(q[0],q[1],q[2],q[0],q[2],q[3]);});
      nuevo('caseta',m=>{m.caja(-1.05,1.05,0,.12,-.85,.85,[.6,.6,.58,MA.muro]);m.caja(-1,1,.12,1.05,-.8,.8,[.86,.87,.86,MA.mate]);m.caja(-.99,.99,1.05,1.95,-.79,.79,[.16,.22,.27,MA.mate]);for(const x of [-.96,.96])for(const z of [-.76,.76])m.caja(x-.05,x+.05,.12,2.3,z-.05,z+.05,[.86,.87,.86,MA.mate]);m.caja(-1.2,1.2,2.25,2.4,-1,1,[.14,.26,.44,MA.mate]);m.caja(-.4,.4,.15,2.1,-.84,-.8,[.70,.72,.74,MA.mate]);});
      nuevo('calzo',m=>{for(const z of [-.55,.55])m.caja(-.35,.35,0,.18,z-.09,z+.09,[.86,.62,.05,MA.mate]);});}
    nuevo('cono',m=>{m.caja(-.18,.18,0,.04,-.18,.18,N);m.barra([0,.04,0],[0,.7,0],.13,.03,[.95,.25,.03,MA.mate],8);m.barra([0,.36,0],[0,.5,0],.092,.065,[.92,.92,.92,MA.mate],8);});
    /* v159: puente de abordaje, como los que se ven en la ortoimagen: tres túneles que entran uno en otro (el más ancho, junto al
       avión), techo de lámina con costillas, cabina redonda con cortina de tablillas, capota de fuelle gris oscuro sobre la puerta
       y escalera de servicio por el lado de afuera. El túnel mide 1 m y se estira; `ti.r` lleva cuánto, para que las costillas no */
    const A2=[.74,.76,.79,MA.acero],CO=[.72,.74,.76,MA.corru],BA=[.70,.72,.74,MA.mate],FU=[.085,.09,.10,MA.mate];
    nuevo('tunel',m=>{const w=1.3;m.caja(-w,w,-.32,-.02,-1,0,[.52,.54,.57,MA.mate]);for(const s of [w,-w]){const c=(y0,y1,k,o=0)=>m.cara([s-Math.sign(s)*o,y0,-1],[s-Math.sign(s)*o,y0,0],[s-Math.sign(s)*o,y1,0],[s-Math.sign(s)*o,y1,-1],k,[s,0,0]);c(-.02,.78,CO);c(.78,2.0,V,.05);c(2.0,2.62,CO);
        m.cara([s-Math.sign(s)*.05,.78,-1],[s-Math.sign(s)*.05,.78,0],[s,.78,0],[s,.78,-1],BA,[0,1,0]);m.cara([s,2.62,-1],[s,2.62,0],[s*.86,2.80,0],[s*.86,2.80,-1],CO,[s,1,0]);}
      m.cara([-w*.86,2.80,-1],[w*.86,2.80,-1],[w*.86,2.80,0],[-w*.86,2.80,0],CO,[0,1,0]);for(const x of [.95,-.95])m.caja(x-.05,x+.05,2.80,2.90,-1,0,BA);});
    /* marco de unión entre túneles */
    nuevo('marco',m=>{const w=1.42;for(const s of [1,-1])m.caja(s>0?w-.12:-w,s>0?w:-w+.12,-.42,2.86,-.16,.16,BA);m.caja(-w,w,2.76,2.95,-.16,.16,BA);m.caja(-w,w,-.45,-.30,-.16,.16,BA);});
    nuevo('cabina',m=>{const R=1.72,N0=20;/* cortina de tablillas curvas */m.reja((i,j)=>{const a=i/N0*2*Math.PI;return[Math.cos(a)*R,j?2.62:-.30,Math.sin(a)*R];},N0,1,(i)=>[i%2?.70:.80,i%2?.72:.82,i%2?.74:.84,MA.mate],p=>[p[0],0,p[2]],1);
      /* techo en gajos */const c=m.v([0,2.98,0],[0,1,0],[.84,.86,.88,MA.mate]);for(let i=0;i<N0;i++){const a=i/N0*2*Math.PI,b=(i+1)/N0*2*Math.PI,k=i%2?[.74,.76,.78,MA.mate]:[.84,.86,.88,MA.mate],n=[Math.cos((a+b)/2)*.25,1,Math.sin((a+b)/2)*.25],u=m.v([Math.cos(a)*R*1.04,2.66,Math.sin(a)*R*1.04],n,k),v=m.v([Math.cos(b)*R*1.04,2.66,Math.sin(b)*R*1.04],n,k),o=m.v([0,2.98,0],n,k);m.I.push(o,u,v);}
      m.barra([0,-.45,0],[0,-.30,0],R*.98,R*1.02,BA,16);
      /* cuello, puesto del operador con ventana, y piso que llega a la puerta */m.caja(-1.38,1.38,-.32,2.62,-2.02,-1.1,[.80,.82,.84,MA.mate]);m.caja(1.36,1.42,1.0,2.1,-1.95,-1.25,V);m.caja(-1.42,-1.36,1.0,2.1,-1.95,-1.25,V);m.caja(-1.35,1.35,-.22,-.05,-2.62,-2.0,BA);m.caja(-1.35,1.35,-.20,-.03,-2.68,-2.60,N);
      /* luz de adentro, que se ve por la puerta */m.cara([-1.2,.02,-2.03],[1.2,.02,-2.03],[1.2,2.4,-2.03],[-1.2,2.4,-2.03],[.62,.54,.42,MA.luz],[0,0,-1]);
      /* capota de fuelle: arcos que se abren hacia el avión */const arco=(t)=>{const w=1.45+.28*t,y=2.55+.34*t,z=-1.98-.92*t;return[[-w,.0-.05*t,z],[-w,y-.55,z],[-w*.80,y-.08,z-.05],[0,y+.05,z-.08],[w*.80,y-.08,z-.05],[w,y-.55,z],[w,.0-.05*t,z]];};
      const NF=6;for(let i=0;i<NF;i++){const A=arco(i/NF),M=arco((i+.5)/NF).map(p=>[p[0]*.955,p[1]*.975,p[2]]),B1=arco((i+1)/NF);for(const [P,Q] of [[A,M],[M,B1]])for(let j=0;j<6;j++)m.cara(P[j],P[j+1],Q[j+1],Q[j],FU,[(P[j][0]+P[j+1][0]),P[j][1]+P[j+1][1]-2.2,0]);}
      /* reflector sobre la plataforma y baliza */m.caja(R*.92,R*.92+.5,2.30,2.42,.35,.47,BA);m.caja(R*.92+.38,R*.92+.72,2.12,2.36,.22,.60,[.90,.92,.94,MA.lampara]);m.barra([0,2.96,.3],[0,3.14,.3],.09,.08,[1,.5,.05,MA.lampara],8);});
    /* escalera de servicio: 1 m de alto que se estira hasta el piso del puente; baja hacia +Z */
    nuevo('escaserv',m=>{const n=18,l=6.4;m.caja(-.62,.62,.965,1,-1.25,.05,G1);for(let i=0;i<n;i++){const y=1-(i+1)/(n+1),z=i/n*l;m.caja(-.5,.5,y-.012,y,z,z+.33,[.16,.17,.18,MA.mate]);}for(const s of [.58,-.58]){m.barra([s,.965,0],[s,.03,l],.09,.09,PL,5);m.barra([s,1.25,0],[s,.30,l+.05],.03,.03,PL,5);m.barra([s,1.13,0],[s,.17,l],.02,.02,PL,5);for(const t of [0,.25,.5,.75,1])m.barra([s,.98-.95*t,l*t],[s,1.25-.95*t,l*t],.028,.028,PL,5);m.barra([s,1.25,0],[s,1.25,-1.25],.03,.03,PL,5);m.barra([s,1,-1.2],[s,1.25,-1.2],.028,.028,PL,5);}for(const s of [.5,-.5])m.barra([s,0,.0],[s,.97,.0],.05,.05,G1,6);m.rueda(.45,.05,l-.1,.05,.12,8);m.rueda(-.45,.05,l-.1,.05,.12,8);});
    /* columnas del carro: 1 m de alto que se estira hasta el puente */
    nuevo('pata',m=>{for(const s of [1.62,-1.62]){m.barra([s,0,0],[s,.62,0],.19,.19,[.78,.79,.80,MA.mate],10);m.barra([s,.55,0],[s,1.0,0],.125,.125,A2,10);m.caja(s-.24,s+.24,.60,.63,-.24,.24,BA);}});
    nuevo('travesa',m=>{m.caja(-1.85,1.85,-.62,-.34,-.24,.24,BA);for(const s of [1.62,-1.62])m.caja(s-.22,s+.22,-.62,1.1,-.16,.16,BA);m.caja(-1.15,1.15,-.98,-.62,-.75,.75,[.80,.81,.82,MA.mate]);});
    nuevo('bogie',m=>{m.caja(-1.85,1.85,.62,.92,-.22,.22,Y);m.caja(-.42,.42,.36,1.02,-.5,.5,[.62,.64,.66,MA.mate]);for(const s of [1.25,-1.25]){m.caja(s-.16,s+.16,.30,.75,-.32,.32,BA);for(const g of [.36,-.36])m.rueda(s+g,.52,0,.52,.34,16);m.caja(s-.62,s+.62,.08,.20,-.95,-.86,Y);m.barra([s-.5,.14,-.9],[s-.5,.70,-.2],.035,.035,Y,5);m.barra([s+.5,.14,-.9],[s+.5,.70,-.2],.035,.035,Y,5);}m.barra([0,1.0,0],[0,1.28,0],.07,.06,[1,.5,.05,MA.lampara],8);});
    nuevo('rotonda',m=>{const N0=22,K=[.80,.82,.84,MA.mate];m.reja((i,j)=>{const a=i/N0*2*Math.PI;return[Math.cos(a)*2.15,j?7.75:4.0,Math.sin(a)*2.15];},N0,1,i=>i%2?[.70,.72,.74,MA.mate]:K,p=>[p[0],0,p[2]],1);for(const [y,h] of [[3.86,.22],[7.68,.26]])m.reja((i,j)=>{const a=i/N0*2*Math.PI;return[Math.cos(a)*2.3,y+j*h,Math.sin(a)*2.3];},N0,1,BA,p=>[p[0],0,p[2]],1);
      const c=m.v([0,8.15,0],[0,1,0],PL);for(let i=0;i<=N0;i++){const a=i/N0*2*Math.PI;m.v([Math.cos(a)*2.3,7.94,Math.sin(a)*2.3],[0,1,0],PL);if(i)m.I.push(c,c+i,c+i+1);}const e=m.v([0,3.86,0],[0,-1,0],BA);for(let i=0;i<=N0;i++){const a=i/N0*2*Math.PI;m.v([Math.cos(a)*2.3,3.86,Math.sin(a)*2.3],[0,-1,0],BA);if(i)m.I.push(e,e+i,e+i+1);}
      m.barra([0,0,0],[0,3.4,0],.62,.62,[.62,.63,.64,MA.mate],14);m.barra([0,3.3,0],[0,3.9,0],.62,1.35,BA,14);m.caja(-1.1,1.1,0,.28,-1.1,1.1,[.6,.6,.58,MA.mate]);for(const s of [1,-1])m.caja(s*1.1-.02,s*1.1+.02,.02,.26,-1.1,1.1,Y);});}

  /* ---------- sombreadores (WebGL 2) ---------- */
  const CAB=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
${window.__post&&__post.hdr?'#define HDR\n':''}`,FAROS=TACT?6:14,COM=`#define FAROS ${FAROS}
uniform vec3 ojo,sol,luz,amb,hor,cen;uniform float nie,noche,seg;uniform sampler2D M1,AT,LU,F1,F2;uniform vec4 c1,c2;uniform highp sampler2DShadow SO;uniform mat4 ms;uniform vec4 MR;uniform vec4 pi1,pi2;uniform float txs,alc,solo,nub,nieb;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7+p.y*13.7);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
${TACT?'/* v170: en teléfono y tableta, la mitad de capas de grano */float fb(vec2 p){return .66*ru(p)+.2775*ru(p*2.03+17.1);}':'float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ru(p);p=p*2.03+17.1;a*=.5;}return s;}'}
/* raya de ancho w (m) cada c metros, suavizada según la distancia */
float raya(float x,float c,float w){float f=fwidth(x),d=abs(fract(x/c+.5)-.5)*c;return clamp((w*.5+f*.5-d)/max(f,1e-4),0.,1.)*min(1.,w/max(f,1e-4))*(1.-smoothstep(c*.35,c*.9,f));}
float filo(float d){float f=max(fwidth(d),1e-5);return 1.-smoothstep(.6,1.6,abs(d)/max(f,.0022));}
vec3 cielo(vec3 d){float a=clamp(d.y,0.,1.);vec3 c=mix(hor,cen,pow(a,.45));float s=max(dot(d,sol),0.);return c+luz*(.10*pow(s,6.)+.30*pow(s,60.))*(1.-noche);}
float som(vec3 w,vec3 n){vec4 q=ms*vec4(w+n*alc*.0016,1.);vec3 p=q.xyz*.5+.5;if(p.x<.004||p.y<.004||p.x>.996||p.y>.996||p.z>1.)return 1.;p.z-=.0006;float s=0.;${TACT?'for(int i=0;i<4;i++)s+=2.25*texture(SO,vec3(p.xy+(vec2(i&1,i>>1)-.5)*txs*1.5,p.z));':'for(int i=0;i<9;i++)s+=texture(SO,vec3(p.xy+vec2(i%3-1,i/3-1)*txs*1.1,p.z));'}vec2 e=abs(p.xy-.5)*2.;return mix(s/9.,1.,smoothstep(.85,.99,max(e.x,e.y)));}
/* v164: con HDR el contraste y el color los pone 52a1 al final, una sola vez */
#ifdef HDR
#define GAM(x) pow(x,vec3(2.2))
vec3 tono(vec3 c){return max(c,vec3(0.));}
#else
#define GAM(x) x
vec3 tono(vec3 c){c=max(mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.12),0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
#endif
vec3 bruma(vec3 c,vec3 w){vec3 v=w-ojo;float d=length(v);float q=1.-exp(-pow(d/nie,1.35));return mix(c,mix(hor,cielo(normalize(v)),.35),q);}
vec2 enpista(vec2 p,vec4 r){vec2 u=normalize(r.zw-r.xy),d=p-r.xy;return vec2(dot(d,u),dot(d,vec2(-u.y,u.x)));}
/* luz de los mástiles y postes (W3.lucesMapa la calcula una vez): x = plataforma, 5.000 K; y = calle, más cálida */
vec2 foco(vec2 p){vec2 u=(p-MR.xy)/MR.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec2(0.);vec2 v=texture(LU,u).rg;return v*v*noche;}
/* v159: faros de verdad de los aviones más cercanos: faP = sitio y potencia (negativa: la baliza roja), faD = hacia dónde y
   qué tan abierto. Alumbran el piso, los demás aviones, los equipos y los edificios */
uniform vec4 faP[FAROS],faD[FAROS];uniform int nfa;
vec3 faros(vec3 w,vec3 n){vec3 s=vec3(0.);for(int i=0;i<FAROS;i++){if(i>=nfa)break;vec3 v=w-faP[i].xyz;float d2=dot(v,v),d=sqrt(d2);vec3 u=v/max(d,.01);bool ro=faP[i].w<0.;float a=faD[i].w,k=ro?1.:smoothstep(a,mix(a,1.,.7),dot(u,faD[i].xyz));if(k<=0.)continue;k*=k;
 s+=(ro?vec3(1.,.07,.04):vec3(1.,.96,.88))*k*abs(faP[i].w)*(ro?max(dot(n,-u),0.):.17+.83*max(dot(n,-u),0.))/(1.+d2/(ro?30.:900.))*smoothstep(.0,2.5,d);}return s;}
vec3 lampa(vec2 f){return vec3(.95,.98,1.)*f.x*1.25+vec3(1.,.80,.56)*f.y*.8;}
/* imagen satelital: cerca a 8 m por punto, lejos a 32 */
vec3 suelo(vec2 p){vec2 a=(p-c1.xy)/c1.zw,b=(p-c2.xy)/c2.zw;vec2 e=abs(a-.5)*2.;vec3 l=texture(F2,b).rgb,c=texture(F1,a).rgb;l=mix(c,l,smoothstep(.90,.99,max(e.x,e.y)));vec2 g=abs(b-.5)*2.;l=mix(l,vec3(.27,.33,.24),smoothstep(.93,1.,max(g.x,g.y)));return l;}
`;
  const VS=CAB+`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;layout(location=3)in vec4 i;layout(location=4)in vec3 t;layout(location=5)in vec4 e;
uniform mat4 pv;uniform float cab;out vec3 w,nn,lp;out vec4 k;out vec3 ti;flat out int ma;flat out float az;
void main(){vec3 q=p*e.xyz;q.y-=q.z*e.w;vec3 m=n/max(e.xyz,vec3(.001));float cp=cos(cab),sp=sin(cab);q=vec3(q.x,q.y*cp-q.z*sp,q.y*sp+q.z*cp);m=vec3(m.x,m.y*cp-m.z*sp,m.y*sp+m.z*cp);
 float a=cos(i.w),b=sin(i.w);w=vec3(-b*q.x-a*q.z,q.y,a*q.x-b*q.z)+i.xyz;nn=normalize(vec3(-b*m.x-a*m.z,m.y,a*m.x-b*m.z));lp=p;ma=int(c.a*255.+.5);k=c;ti=t;az=fract(i.x*.0137+i.z*.0311);gl_Position=pv*vec4(w,1.);}`;
  const FS=CAB+COM+`in vec3 w,nn,lp;in vec4 k;in vec3 ti;flat in int ma;flat in float az;out vec4 o;
uniform vec4 fus,liv;uniform vec3 tcu,tmo;uniform vec2 let_;uniform float inte,den;uniform vec3 lz;
void main(){
 if(solo>.5){vec2 U=(w.xz-MR.xy)/MR.zw;if(U.x<0.||U.y<0.||U.x>1.||U.y>1.||texture(M1,U).a<.5)discard;}
 if(ma==26){vec2 T=normalize(nn.xz);float x=k.r*2.-1.,s=dot(w.xz,T),v=0.,cl=floor(k.b*255.+.5),nu=fb(vec2(s*.06,k.r*5.)),fi=ru(vec2(s*.35,k.r*46.));
  if(cl<1.5)v=(.30*exp(-pow((abs(x)-.42)*7.,2.))+.16*exp(-pow(x*5.,2.)))*(.35+.95*nu)*(.6+.6*fi);
  else if(cl<2.5)v=(.34*exp(-pow((abs(x)-.62)*7.,2.))+.26*exp(-pow(x*8.,2.)))*(.45+.8*nu)*(.6+.6*fi)*k.g;
  else if(cl<3.5){float d=length(vec2(x,k.g*2.-1.)),q=fb(w.xz*1.3),q2=fb(w.xz*.33+40.);v=smoothstep(1.,.15,d)*(.13*smoothstep(.35,.65,q2)+.17*smoothstep(.50,.72,q)*smoothstep(.35,.6,q2));v+=.22*smoothstep(1.,.5,d)*smoothstep(.80,.86,ru(w.xz*2.6))*step(.45,q2);}
  else v=.17*exp(-pow((abs(abs(x)-.5)-.24)*8.,2.))*(.5+.8*nu)*(.6+.6*fi);
  v*=1.-smoothstep(.93,1.,abs(x));o=vec4(GAM(vec3(1.-clamp(v,0.,.7))*vec3(1.,.995,.985)),1.);return;}
 if(ma==27){float x=(k.r*2.-1.),y=k.g,a=exp(-x*x*3.4)*(1.-smoothstep(.96,1.,abs(x)))*smoothstep(0.,.10,y)*pow(1.-y,1.5);o=vec4(GAM(ti*a*.6),1.);return;}
 if(ma==17&&fus.w>.5&&h1(floor(gl_FragCoord.xy)+floor(seg*13.))>.42)discard;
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
  float dp=1e3;for(int j=0;j<3;j++){if(j==2&&liv.y<1.)break;float z=j==0?min(r*2.5,6.6):j==1?L-r*4.15:liv.y;vec2 q=abs(vec2(d-z,lp.y-fus.z-r*.05))-vec2(r*.215,r*.47);dp=min(dp,abs(max(q.x,q.y)));}c*=1.-.45*(1.-smoothstep(.012,.02+fw,dp))*(1.-smoothstep(.1,.3,fw));
  /* juntas de las láminas */
  {float ce=1.-smoothstep(50.,190.,lejos);c*=1.-.15*raya(d,2.9,.025)-.08*raya(y*r,1.1,.018);c*=1.-ce*.10*raya(d,.533,.008);c=mix(c,vec3(.20,.18,.16),ce*smoothstep(-.35,-.95,y)*(.18+.30*fb(vec2(d*.7,lp.x*4.))));c*=1.-ce*.08*fb(vec2(d*.35,y*9.));}
  /* parabrisas */
  {float z=d/r,yy=y-(.30+.10*z);float f=smoothstep(.55,.62,z)*(1.-smoothstep(1.42,1.50,z+abs(yy)*.5))*smoothstep(-.17,-.13,yy)*(1.-smoothstep(.13,.17,yy-.0*z));float an=atan(abs(lp.x),(1.75*r-d));float m=max(raya(an,.62,.05),raya(lp.x,99.,.07));f*=1.-m;c=mix(c,vec3(.012,.018,.025),f);br=mix(br,.12,f);ru0=mix(ru0,.05,f);em+=f*noche*vec3(.35,.45,.5)*.12;}
  {float q=(d-fus.x*.40)/(fus.y*2.6);em+=c*lz.y*.22*exp(-q*q)*smoothstep(-.9,.3,y);float z=d-L*.86;em+=c*lz.x*.16*exp(-z*z/(r*r*5.))*smoothstep(-.1,.9,y);em+=c*lz.z*.20*smoothstep(r*5.,0.,d)*smoothstep(.35,-.9,y);}
  /* nombre de la aerolínea, sobre las ventanas y del lado que toca */
  if(let_.x>0.){float al=r*.76,an=al*let_.x,z0=r*3.3;float U=lado>0.?(d-z0)/an:1.-(d-z0)/an,Vv=1.-(lp.y-fus.z-r*.36)/al;if(U>0.&&U<1.&&Vv>0.&&Vv<1.&&abs(lp.x)>r*.25){float s=texture(AT,vec2((mod(let_.y,4.)*512.+4.+U*let_.x*44.)/2048.,(floor(let_.y/4.)*46.+2.+Vv*44.)/2048.)).r;c=mix(c,liv.x>1.5?vec3(.01,.03,.16):liv.x>.5?ti:vec3(.9),s);}}
 }else if(ma==2||ma==3||ma==4){ if(ma==3){float ce=1.-smoothstep(120.,420.,lejos);c=ti;c*=1.-ce*(.42*filo(k.r-.69)*step(.02,k.g)+.18*filo(k.g-.06)*step(.3,k.r));c*=.94+.08*fb(lp.yz*.9);br=.05;ru0=.18;if(lp.z>fus.x*.2){float h=(lp.y-fus.z)/fus.y;em=c*lz.x*.62*exp(-pow((h-1.5)/1.15,2.));}}else if(ma==4){c=tmo;br=.05;ru0=.2;c*=1.-.12*raya(lp.z,1.7,.02);}else{br=.05;ru0=.35;float ce=1.-smoothstep(60.,220.,lejos);c*=1.-.20*raya(lp.x,1.9,.025)-.16*raya(lp.z,2.3,.025)-ce*.10*raya(lp.x,.38,.012)*step(.6,ru(lp.xz*.4));c*=.90+.15*fb(lp.xz*.8);c*=1.-ce*.20*smoothstep(.5,.85,fb(vec2(lp.x*3.,lp.z*.5)));}
 }else if(ma==28||ma==29){ /* ala y estabilizador: k.r = de borde de ataque a borde de salida, k.g = de raíz a punta */
  float t=k.r,g=k.g,ce=1.-smoothstep(140.,460.,lejos),up=step(0.,nn.y);c=vec3(.250,.262,.285)*(.92+.14*fb(lp.xz*.7));float fl=smoothstep(.66,.68,t),sl=1.-smoothstep(.085,.10,t);c=mix(c,vec3(.44,.45,.47),fl);c=mix(c,vec3(.56,.57,.59),sl);br=mix(.045,.16,sl);ru0=mix(.36,.24,sl);
  if(ma==28){float l=filo(t-.10)*step(.09,g);l=max(l,filo(t-.67)*step(.06,g)*step(g,.95));l=max(l,step(.67,t)*max(filo(g-.36),max(filo(g-.70),filo(g-.92))));l=max(l,step(t,.10)*max(filo(g-.33),max(filo(g-.55),filo(g-.76))));l=max(l,.7*up*step(.52,t)*step(t,.67)*max(max(filo(g-.40),filo(g-.50)),max(filo(g-.60),max(filo(g-.70),filo(t-.525)*step(.38,g)*step(g,.70)))));c*=1.-.60*l*ce;
   vec2 q=abs(vec2(g-.155,t-.42))-vec2(.018,.20);float e=max(q.x*8.,q.y);c=mix(c,vec3(.02),up*ce*.8*step(abs(e),.012));c*=1.-ce*(.10*raya(lp.x,.9,.015)+.22*smoothstep(.55,.85,fb(vec2(lp.x*2.4,lp.z*.35)))*step(.3,t));}
  if(ma==28)em=c*lz.y*.75*(1.-smoothstep(.04,.62,g))*(1.-.7*t);
  else{c=mix(c,vec3(.50,.51,.53),.6);c*=1.-.5*ce*filo(t-.69)*step(g,.96);}
 }else if(ma==5){c=vec3(.018);br=.02;ru0=.8;
 }else if(ma==6){ /* vidrio con montantes; de noche, luz adentro */
  float m=max(raya(u,1.5,.07),max(raya(w.y-.3,4.1,.35),raya(w.y,1.37,.05)));vec2 q=floor(vec2(u/1.5,w.y/4.1));float a=h1(q);c=mix(vec3(.018,.035,.05)*(.7+.6*a),vec3(.50,.52,.54),m);c=mix(c,vec3(.20,.21,.21),(1.-m)*step(.62,h1(q+7.))*smoothstep(.35,.4,fract(w.y/4.1))*.7);c=mix(c,vec3(.24,.25,.26),raya(w.y-4.0,4.1,.55));n=normalize(n+vec3(h1(q)-.5,(h1(q+3.)-.5)*.6,h1(q+5.)-.5)*.045);br=mix(.17,.04,m);ru0=mix(.04,.4,m);em=(1.-m)*vec3(1.,.80,.52)*noche*(.25+.55*step(.35,a))*(.6+.4*fract(w.y/4.1));
 }else if(ma==7){c*=.86+.18*fb(vec2(u*.35,w.y*.6));c*=1.-.25*raya(u,6.,.06)-.18*raya(w.y,2.2,.04);c*=mix(.62,1.,smoothstep(0.,1.6,w.y));c*=1.-.24*smoothstep(.5,.85,fb(vec2(u*1.4,w.y*.12)))*(1.-smoothstep(60.,300.,lejos));float pt=step(.55,h1(vec2(floor(u/6.),3.)))*step(abs(fract(u/6.)-.5),.26)*step(w.y,3.4)*step(k.r,.7);c=mix(c,vec3(.16,.18,.20)*(1.-.4*raya(w.y,.35,.05)),pt);
 }else if(ma==8){c*=ti;c*=.80+.30*fb(w.xz*.12);{float q1=dot(w.xz,vec2(.7986,.6018)),q2=dot(w.xz,vec2(-.6018,.7986)),ce=1.-smoothstep(90.,420.,lejos);c*=1.-.26*raya(q1,3.,.10)-.16*raya(q2,12.,.14)-ce*.22*raya(q1,.6,.07);vec2 pa=floor(vec2(q1/3.,q2/12.));c*=.93+.12*h1(pa);c=mix(c,vec3(.17,.16,.14),.38*smoothstep(.52,.82,fb(vec2(q1*.7,q2*.09)))*(.4+.6*fb(w.xz*.05)));if(ce>.01){n=normalize(n+ce*.35*vec3(.7986,0.,.6018)*cos(q1*10.47));}}c*=.92+.16*fb(w.xz*vec2(.9,.7));br=.03;ru0=.6;
 }else if(ma==30){ /* lámina de los puentes: costillas cada 40 cm en metros reales */
  float z=lp.z*ti.x,ce=1.-smoothstep(60.,220.,lejos);c*=1.-ce*.34*raya(z,.40,.05)-.20*raya(z,3.2,.09);c*=.90+.14*fb(vec2(z*.5,w.y*.8));c*=1.-.20*smoothstep(.5,.85,fb(vec2(z*1.7,lp.y*.4+lp.x)))*ce;br=.045;ru0=.42;
 }else if(ma==31){em=k.rgb*noche*2.2;br=.2;ru0=.1;
 }else if(ma==9){em=c*(1.+2.*noche);
 }else if(ma==10){float v=max(raya(u,.6,.12),0.);c*=1.-.16*v;c*=.90+.14*fb(vec2(u*.25,w.y*.5));br=.045;ru0=.4;
 }else if(ma==11||ma==17){me=.7;br=.45;ru0=.28;
 }else if(ma==12){float s=fb(w.xz*.0035),b=fb(w.xz*.018);c=mix(vec3(.035,.075,.028),vec3(.10,.13,.05),smoothstep(.45,.7,s+b*.25));c=mix(c,vec3(.17,.13,.09),smoothstep(.62,.75,fb(w.xz*.006+9.))*.6);c*=.6+.8*b;
 }else if(ma==13){ /* casas y edificios de la ciudad: ladrillo, pañete o blanco, con ventanas por piso */
  float q=h1(vec2(az*91.+k.r*57.,3.)),pi=2.75;vec3 pa=k.g<.5?(q<.5?vec3(.66,.66,.64):q<.8?vec3(.58,.58,.56):vec3(.52,.42,.34)):q<.34?vec3(.42,.27,.20):q<.52?vec3(.50,.36,.27):q<.74?vec3(.60,.56,.50):q<.86?vec3(.66,.64,.60):q<.94?vec3(.50,.47,.43):vec3(.62,.50,.30);
  c=pa*pa*1.35*(.82+.25*ru(vec2(u*.5,w.y*.7)))*(.9+.2*ru(w.xz*7.+w.y*5.));float pf=w.y/pi,U=u/2.4+q*7.,yy=fract(pf),xx=fract(U);float cer=step(floor(pf),.5);vec2 b=mix(vec2(.24,.34),vec2(.36,.08),cer);float fw=max(fwidth(U),fwidth(pf));
  float f=smoothstep(b.x-fw,b.x+fw,xx)*smoothstep(b.x-fw,b.x+fw,1.-xx)*smoothstep(b.y-fw,b.y+fw,yy)*smoothstep(.20-fw,.20+fw,1.-yy);float a=h1(floor(vec2(U,pf))+az*50.);f*=step(.18,a)*(1.-smoothstep(.35,.9,fw)*.6);
  vec3 vi=mix(vec3(.030,.040,.052),pa*.30,cer*step(.5,a));c=mix(c,vi,f);c*=1.-.22*raya(w.y,pi,.10);br=mix(.02,.06,f);em=f*noche*step(.60,a)*mix(vec3(1.,.72,.42),vec3(.85,.92,1.),step(.86,a))*.55;
}else if(ma==14){c=ti*(.7+.7*ru(w.xz*1.7+w.y*2.1));c*=mix(.55,1.1,clamp(lp.y,0.,1.));
 }else if(ma==15){c*=.72+.35*fb(w.xz*.9);br=.03;}
 else if(ma==19||ma==20||ma==24){ /* vías: k.r = de un borde al otro; la normal trae el sentido; k.g = ancho; k.b = clase + 8 si es de un sentido */
  vec2 T=normalize(nn.xz);float W=k.g*25.5,x=(k.r-.5)*W,s=dot(w.xz,T),fw=max(fwidth(x),.004),R=W*.5;int kk=int(k.b*255.+.5);int cl=kk&7;bool una=kk>7;n=vec3(0,1,0);
  #define LIN(d,a) (clamp(((a)*.5+fw*.5-abs(d))/fw,0.,1.)*min(1.,(a)/fw))
  if(ma==24){c=vec3(.26,.255,.245)*(.85+.25*fb(w.xz*.3));c*=1.-.25*raya(s,1.5,.03);}
  else{vec3 as=vec3(.070,.071,.075)*(.78+.42*fb(w.xz*.10))*(.86+.28*ru(w.xz*7.));as*=1.+.16*exp(-pow((fract((x+R)/3.3)-.5)*3.6,2.)*3.);vec3 bl=vec3(.62)*(.75+.3*fb(w.xz*.8)),am2=vec3(.62,.40,.03);
   if(ma==20){ /* vía de servicio en plataforma: bordes blancos y eje a trazos; el concreto se ve debajo */
    vec2 U=(w.xz-MR.xy)/MR.zw;float pl=smoothstep(.4,.6,texture(M1,U).g);float l=max(LIN(abs(x)-R+.12,.16),LIN(x,.13)*step(fract(s/6.),.5));if(pl>.5&&l<.04)discard;c=mix(as,bl*1.15,l);}
   else{c=as;float N=max(1.,floor((2.*R-.7)/3.3+.5)),lw=(2.*R-.7)/N,g=(x+R-.35)/lw,d=(g-floor(g+.5))*lw,j=floor(g+.5);float in_=step(.5,j)*step(j,N-.5),ma2=una?0.:step(abs(j-N*.5),.25);
    if(cl<=5&&W>6.){c=mix(c,bl,in_*(1.-ma2)*LIN(d,.12)*step(fract(s/8.),.42));if(!una)c=mix(c,am2,max(LIN(abs(x)-.13,.11),0.));if(cl<4||W>7.)c=mix(c,bl,LIN(abs(x)-R+.32,.12)*.9);}
    if(cl==7)c=vec3(.085)*(.8+.4*fb(w.xz*.15));}
   br=.025;ru0=.7;}
 }else if(ma==21){vec3 f=vec3(.080,.081,.085)*(.75+.45*fb(w.xz*.12))*(.88+.24*ru(w.xz*8.));c=f;n=vec3(0,1,0);
 }else if(ma==22){float a=fb(w.xz*.05),b=ru(w.xz*2.3);c=mix(vec3(.050,.085,.026),vec3(.115,.130,.050),a)*(.75+.5*b);vec3 f=suelo(w.xz);c*=.55+1.5*dot(f,vec3(.33));n=vec3(0,1,0);
 }else if(ma==23){vec3 f=suelo(w.xz);c=pow(f,vec3(2.1))*1.35*(.82+.36*fb(w.xz*.012));
 }else if(ma==25){c=ti*ti;br=.05;ru0=.2;}
 else if(ma==16){c=k.rgb;}else if(ma==18){c=ti*ti;br=.05;ru0=.2;}
 else{br=.035;ru0=.45;float ce=1.-smoothstep(30.,130.,lejos);float ba=smoothstep(1.3,.1,w.y)*step(.05,w.y);c*=.93+.09*ru(w.xz*3.);c*=1.-ce*(.22*raya(lp.z,1.15,.02)+.16*raya(lp.y,.72,.015)+.12*smoothstep(.55,.8,fb(vec2(lp.z*2.3,lp.y*5.))));c=mix(c,vec3(.075,.068,.055),ba*ce*(.25+.35*fb(lp.xz*3.+lp.y)));if(k.r>.8&&k.b<.12&&lp.y<.8&&abs(n.y)<.5)c=mix(c,vec3(.02),step(.5,fract((lp.x+lp.y)*1.9))*ce*step(1.05,abs(lp.z))*.85);}
 float nl=max(dot(n,sol),0.),s=nl>0.?som(w,n):0.;vec3 H=normalize(V+sol);float gl=mix(260.,6.,sqrt(ru0));float es=pow(max(dot(n,H),0.),gl)*(gl+8.)/26.;
 float ao=.62+.38*n.y*.5+.19;ao*=mix(.62,1.,smoothstep(-.2,2.6,w.y+max(n.y,0.)*3.));vec3 re=reflect(-V,n);float fr=br+(1.-br)*pow(1.-max(dot(n,V),0.),5.)*(1.-ru0*.85);
 vec3 am=amb*mix(vec3(.62,.60,.52),vec3(1.),n.y*.5+.5);vec3 fo=lampa(foco(w.xz))*(.30+.70*max(n.y,.0)+.38*abs(n.x)+.30*abs(n.z))*exp(-max(w.y-6.,0.)*.05);
 vec3 L=am*ao+luz*nl*s+fo*.85+faros(w,n)+den*vec3(1.,.88,.68)*(.72+.28*n.y);vec3 col=c*L*(1.-me*.6);
 vec3 rc=re.y>0.?cielo(re):mix(hor*.8,vec3(.16,.17,.16)*(amb+luz*.5),smoothstep(0.,-.25,re.y));col+=rc*mix(vec3(1.),c*1.4,me)*fr*(1.-ru0*.5)+luz*es*s*mix(vec3(br),c*br,me)*1.2;col+=em;
 o=vec4(tono(bruma(col,w)),1.);}`;
  /* piso */
  const VP=CAB+`layout(location=0)in vec2 p;uniform mat4 pv;uniform vec3 ojo;out vec3 w;void main(){w=vec3(p.x*26000.,0.,p.y*26000.);gl_Position=pv*vec4(w,1.);}`;
  const FP=CAB+COM+`in vec3 w;out vec4 o;uniform sampler2D FO;uniform vec4 fr;uniform float cf;
void main(){vec2 p=w.xz,U=(p-MR.xy)/MR.zw;float f=length(fwidth(p));vec4 m=vec4(0.);float zo=0.;if(U.x>0.&&U.y>0.&&U.x<1.&&U.y<1.){m=texture(M1,U);zo=m.a;}
 /* encima va la foto: no hace falta pintarlo */
 if(cf>0.){vec2 v=(p-fr.xy)/(fr.zw-fr.xy);if(v.x>0.&&v.y>0.&&v.x<1.&&v.y<1.&&texture(FO,v).a>.995&&(solo<.5||zo>.7)){o=vec4(0.,0.,0.,1.);return;}}
 float e=.012+f*.012;float pa=smoothstep(.5-e,.5+e,m.r),co=smoothstep(.47-e,.47+e,m.g);
 /* pasto */
 float a=fb(p*.011),b=fb(p*.07+3.),g=ru(p*1.9)*.5+ru(p*6.3)*.5,ce=clamp(1.-f*2.,0.,1.);
 vec3 fs=suelo(p),fl=pow(fs,vec3(2.1))*1.35;float veg=smoothstep(-.015,.035,fs.g-.5*(fs.r+fs.b));
 {float lu_=dot(fl,vec3(.33));fl=mix(fl,vec3(lu_),.30)/(1.+3.2*max(0.,lu_-.10));fs=min(fs,vec3(.46));}
 vec3 pas=mix(vec3(.052,.082,.027),vec3(.112,.128,.050),smoothstep(.35,.7,a*.6+b*.45));pas=mix(pas,vec3(.165,.145,.075),smoothstep(.58,.78,b*.6+a*.45)*.45);pas*=mix(1.,.60+.78*g,ce);{float cc=clamp(1.-f*7.,0.,1.);if(cc>0.)pas*=1.+cc*(.75*(ru(vec2(p.x*17.+p.y*3.,p.y*15.))-.5)+.6*(ru(p*39.)-.5));}pas=mix(pas,vec3(.13,.095,.055),.55*smoothstep(.66,.80,fb(p*.21+30.))*ce);vec2 q1=enpista(p,pi1),q2=enpista(p,pi2);
 pas=mix(pas,fl*(.75+.5*g)*1.1,.35*veg);pas*=.70+1.1*dot(fs,vec3(.33))*veg+.33*(1.-veg);pas*=1.+.05*sign(sin(q1.y*.35))*(1.-smoothstep(2.,8.,f))*step(abs(q1.y),150.);
 /* donde el satélite no ve pasto (patios, techos): su propio color, con grano de suelo duro */
 vec3 dur=fl/(1.+2.1*dot(fl,vec3(.33)))*(.66+.34*fb(p*.35)+.24*mix(.5,g,ce))*.92;
 vec3 c=mix(mix(dur,pas,max(veg,smoothstep(.02,.25,m.r))),mix(dur,fl*(.72+.5*mix(.5,g,ce)),veg),1.-smoothstep(.40,.60,zo));
 
 /* franja de pasto pisado y arena al borde del pavimento */
 c=mix(c,vec3(.13,.12,.075),smoothstep(.22,.46,m.r)*.35*(.4+b));
 /* asfalto */
 float gr=mix(.5,ru(p*9.)*.6+ru(p*23.)*.4,clamp(1.-f*9.,0.,1.));vec3 as=vec3(.082,.083,.088)*(.74+.5*fb(p*.045))*(.82+.36*gr);as*=1.-.22*smoothstep(.60,.72,fb(p*.09+70.));
 as=mix(as,as*1.45,smoothstep(.72,.55,m.r)*.7);{float ca=clamp(1.-f*5.,0.,1.);if(ca>0.){float gg=ru(p*31.)*.55+ru(p*67.)*.45;as*=1.+ca*(gg-.5)*.85;as+=ca*.055*smoothstep(.80,.95,ru(p*47.+5.));}
  float cs=clamp(1.-f*3.,0.,1.);vec2 wq=p+3.*vec2(fb(p*.11),fb(p*.11+8.));as*=1.-cs*.55*(raya(wq.x*.8+wq.y*.6,23.,.09)*step(.45,ru(p*.07+3.))+raya(wq.y*.8-wq.x*.6,31.,.09)*step(.55,ru(p*.06+20.)));}
 /* concreto: losas de 7,5 m con juntas, manchas y cambios de tono */
 float s1=dot(p,vec2(.7986,.6018)),s2=dot(p,vec2(-.6018,.7986));vec2 lo=floor(vec2(s1,s2)/7.5+.5);vec3 cn=mix(vec3(.236,.231,.220),vec3(.270,.264,.250),h1(lo))*(.84+.28*fb(p*.045));cn*=.90+.2*mix(.5,gr,1.);
 float ju=max(raya(s1+3.75,7.5,.09),raya(s2+3.75,7.5,.09));cn*=1.-.50*ju;cn*=1.-.16*smoothstep(.55,.85,fb(p*.16+40.))-.20*smoothstep(.68,.78,fb(p*.7+7.))*clamp(1.-f*2.,0.,1.);cn*=.93+.10*ru(vec2(s1*.05,s2*1.4));{float cc=clamp(1.-f*4.,0.,1.),h=h1(lo+41.);cn*=mix(1.,h>.93?.80:h<.06?1.13:1.,.85);vec2 q=abs(fract(vec2(s1,s2)/7.5+.5)-.5)*7.5;
  cn*=1.-.13*smoothstep(3.1,3.7,max(q.x,q.y));if(cc>0.){float gg=ru(p*27.)*.5+ru(p*59.)*.5;cn*=1.+cc*(gg-.5)*.42;cn*=1.-cc*.5*smoothstep(.86,.97,ru(p*21.+9.))*.5;}
  float gr2=clamp(1.-f*2.5,0.,1.);if(gr2>0.&&h1(lo+13.)>.80){vec2 e=vec2(s1,s2)+1.2*vec2(fb(p*.9),fb(p*.9+4.));cn*=1.-gr2*.5*raya(e.x*.7+e.y*.7+h*9.,9.,.035);}}
 vec3 pv_=mix(as,cn,co);
 /* pistas: asfalto oscuro, ranuras y caucho donde tocan las ruedas */
 for(int i=0;i<2;i++){vec2 q=i==0?q1:q2;float L=i==0?length(pi1.zw-pi1.xy):length(pi2.zw-pi2.xy),es=smoothstep(30.5+f,30.-f,abs(q.y))*step(-60.,q.x)*step(q.x,L+60.);
  if(es>0.){vec3 r=vec3(.058,.059,.063)*(.80+.4*fb(vec2(q.x*.02,q.y*.25)))*(.85+.3*gr);r*=1.-.12*raya(q.y,7.5,.12);float d=min(q.x,L-q.x),t=smoothstep(120.,300.,d)*(1.-smoothstep(650.,1250.,d)),tr=exp(-pow((abs(q.y)-4.2)/3.4,2.));float hu=ru(vec2(q.x*.018,q.y*2.6))*.6+ru(vec2(q.x*.07,q.y*5.))*.4;r=mix(r,vec3(.016),tr*(t*.85+.18)*smoothstep(.15,.75,hu+.2));pv_=mix(pv_,r,es);pa=max(pa,es);}}
 c=mix(c,pv_,pa);
 /* sombra suave pegada a los edificios */
 c*=1.-.55*smoothstep(.02,.5,m.b);
 vec3 n=vec3(0,1,0),V=normalize(ojo-w);float s=som(w,n);{float cc=clamp(1.-f*8.,0.,1.);if(cc>0.){float e=.05,k0=mix(14.,24.,pa),h0=ru(p*k0);n=normalize(vec3((h0-ru((p+vec2(e,0.))*k0))*cc*.55,1.,(h0-ru((p+vec2(0.,e))*k0))*cc*.55));}}vec3 L=amb+luz*max(dot(n,sol),0.)*s+lampa(foco(p))*(.6+.4*n.y)+faros(w,n);vec3 col=c*L;float fr_=pow(1.-max(V.y,0.),5.)*.20*pa;col+=cielo(reflect(-V,n))*fr_;
 col+=(1.-smoothstep(.40,.60,zo))*(1.-veg)*noche*vec3(1.,.70,.40)*(.012+.030*smoothstep(3.,20.,f));
 if(solo>.5){float z=smoothstep(.35,.65,zo);col=mix((amb+luz*sol.y)*vec3(.115,.120,.118)*(.96+.08*raya(p.x,100.,.8)+.08*raya(p.y,100.,.8)),col,z);}
 o=vec4(tono(bruma(col,w)),1.);}`;
  /* v158: la foto aérea del piso. Grano fino de cerca, sombra, mástiles y brillo rasante, igual que el resto del suelo */
  const VQ=CAB+`layout(location=0)in vec2 p;uniform mat4 pv;uniform vec4 rq;out vec3 w;out vec2 q;void main(){q=p*.5+.5;w=vec3(mix(rq.x,rq.z,q.x),0.,mix(rq.y,rq.w,q.y));gl_Position=pv*vec4(w,1.);}`;
  const FQ=CAB+COM+`in vec3 w;in vec2 q;out vec4 o;uniform sampler2D FO;
void main(){vec2 p=w.xz,U=(p-MR.xy)/MR.zw;float f=length(fwidth(p));vec4 t=texture(FO,q);vec4 m=U.x>0.&&U.y>0.&&U.x<1.&&U.y<1.?texture(M1,U):vec4(0.);float a=t.a*mix(1.,smoothstep(.35,.65,m.a),solo);if(a<.004)discard;
 vec3 c=pow(clamp((t.rgb-.02)/.86,0.,1.),vec3(1.95))*.68;float veg=smoothstep(.0,.05,t.g-max(t.r,t.b)),cc=clamp(1.-f*9.,0.,1.);
 if(cc>0.)c*=1.+cc*mix(.30,.9,veg)*(ru(p*31.)*.55+ru(p*67.)*.45-.5);
 float pa=(1.-veg)*smoothstep(.45,.55,m.r);vec3 n=vec3(0,1,0),V=normalize(ojo-w);float s=som(w,n);vec3 L=amb+luz*max(dot(n,sol),0.)*s+lampa(foco(p))+faros(w,n);vec3 col=c*L;col+=cielo(reflect(-V,n))*pow(1.-max(V.y,0.),5.)*.18*pa;
 o=vec4(tono(bruma(col,w)),a);}`;
  const VC=CAB+`layout(location=0)in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,.99999,1.);}`;
  const FC=CAB+COM+`in vec2 q;out vec4 o;uniform vec3 fr,de,ar;void main(){vec3 d=normalize(fr+de*q.x+ar*q.y);vec3 c=cielo(d);if(d.y>0.){c+=luz*3.*smoothstep(.99985,.99995,dot(d,sol))*(1.-noche);
 vec2 p=d.xz/(d.y+.09);float n=fb(p*1.15+vec2(seg*.00006,2.)),m=fb(p*3.9+n*2.);float u0=nub<0.?.46:mix(.70,.02,nub);float v=smoothstep(u0,u0+.28,n*.72+m*.34)*smoothstep(.0,.16,d.y);float cl=smoothstep(.5,.9,n*.6+m*.5);vec3 nu=mix(luz*.95+amb*.55,amb*.95+hor*.12,cl*.8);c=mix(c,nu,v*(nub<0.?.82:mix(.82,.96,nub)));
 c+=noche*(1.-v)*step(.9975,h1(floor(d.xz/(d.y+.4)*420.)))*.5*smoothstep(.05,.3,d.y);}c=mix(c,hor,nieb*(1.-.35*max(d.y,0.)));o=vec4(tono(c),1.);}`;
  /* solo profundidad, para las sombras */
  const FZ=CAB+`in vec3 w;void main(){}`;
  /* textos del piso y letreros */
  const VL=CAB+`layout(location=0)in vec3 p;layout(location=1)in vec2 u;uniform mat4 pv;out vec3 w;out vec2 q;void main(){w=p;q=u;gl_Position=pv*vec4(p,1.);}`;
  const FL=CAB+COM+`in vec3 w;in vec2 q;out vec4 o;uniform float piso;uniform vec3 tin;void main(){vec3 t=texture(AT,q).rgb;if(piso<-.5){if(t.r<.45)discard;o=vec4(tono(bruma(tin*(amb+luz*.55),w)),1.);return;}if(piso>.5){float a=t.r*.85;if(a<.03)discard;vec3 c=vec3(.80,.55,.03)*(.75+.3*fb(w.xz*.9))*(amb+luz*sol.y*som(w,vec3(0,1,0))+lampa(foco(w.xz))+faros(w,vec3(0,1,0)));o=vec4(tono(bruma(c,w)),a);}
 else{vec3 c=mix(vec3(.01),vec3(.95,.66,.02),t.r);o=vec4(tono(bruma(c*(amb+luz*.45)+c*noche*.9,w)),1.);}}`;
  const VX=CAB+`layout(location=0)in vec3 p;layout(location=1)in vec3 c;layout(location=2)in float s;uniform mat4 pv;uniform float esc;out vec3 k;void main(){gl_Position=pv*vec4(p,1.);k=c;gl_PointSize=clamp(s*esc/gl_Position.w,1.8,40.);}`;
  const FX=CAB+`in vec3 k;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,2.4)*.55+smoothstep(.34,.12,d);
#ifdef HDR
o=vec4(pow(k,vec3(2.2))*(1.5+4.5*smoothstep(.5,.0,d)),a);
#else
o=vec4(k,a);
#endif
}`;
  /* sombra de un mástil sobre el piso: cada vértice se proyecta desde la luz que le toca a su avión o equipo.
     `mas` = mástiles cercanos (x, z, altura, potencia); `cual` = 0 el que más lo alumbra, 1 el segundo… */
  const NM=TACT?14:28;
  const VN=CAB+`layout(location=0)in vec3 p;layout(location=3)in vec4 i;layout(location=5)in vec4 e;uniform mat4 pv;uniform vec4 mas[${NM}];uniform int nm,cual;uniform float cab;out vec3 w;flat out vec4 luzm;
void main(){vec3 q=p*e.xyz;q.y-=q.z*e.w;float a=cos(i.w),b=sin(i.w);vec3 v=vec3(-b*q.x-a*q.z,max(q.y,0.),a*q.x-b*q.z)+i.xyz;
 int s0=-1,s1=-1,s2=-1;float v0=0.,v1=0.,v2=0.;for(int j=0;j<nm;j++){vec2 d=mas[j].xy-i.xz;float r=dot(d,d)+mas[j].z*mas[j].z,E=mas[j].w*mas[j].z/(r*sqrt(r));if(E>v0){v2=v1;s2=s1;v1=v0;s1=s0;v0=E;s0=j;}else if(E>v1){v2=v1;s2=s1;v1=E;s1=j;}else if(E>v2){v2=E;s2=j;}}
 int s=cual==0?s0:cual==1?s1:s2;if(s<0||i.y>1.){gl_Position=vec4(2.,2.,2.,1.);w=vec3(0.);luzm=vec4(0.);return;}
 luzm=mas[s];float H=mas[s].z;float y=min(v.y,H*.86);vec2 g=mas[s].xy+(v.xz-mas[s].xy)*(H/(H-y));w=vec3(g.x,.0,g.y);gl_Position=pv*vec4(w,1.);}`;
  const FN=CAB+COM+`in vec3 w;flat in vec4 luzm;out vec4 o;void main(){vec2 d=luzm.xy-w.xz;float r=dot(d,d)+luzm.z*luzm.z,E=luzm.w*luzm.z/(r*sqrt(r));vec2 f=foco(w.xz)/max(noche,.01);float a=clamp(E/max(f.x+f.y*.6+.02,E),0.,1.);if(a<.02)discard;
#ifdef HDR
o=vec4(0.,0.,0.,1.-pow(1.-a*.82*noche,2.2));
#else
o=vec4(0.,0.,0.,a*.82*noche);
#endif
}`;
  return{FAROS,cre,enEdi,COLU,area,NM,G,MA,EDI,TORRE,SITIOS,EQ,AER,OACI,IND,AT,LET,MR,mx,mz,met,ruido,dentro,corre,orejas,giro,aerolinea,edificios,mascara,rotulos,postes,marcas,martillos,manchas,casa,auto,muro,tapa,volumen,dseg,estorba,CARRIL,CALLES,SH:{VQ,FQ,VN,FN,VS,FS,VP,FP,VC,FC,FZ,VL,FL,VX,FX}};
})();
