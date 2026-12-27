/* ===================== v154: SIMULACIÓN 3D (página simulacion/) =====================
   El día que arma 48-plataforma-varias.js (vuelos, rutas, esperas, NOTAM y límites) visto en tres dimensiones.
   No calcula movimientos propios: toma `estado(o,t)` de ahí y le suma lo que falta fuera de la pista (la final a
   3 grados y el ascenso), los aviones parqueados y las PSN cerradas por los que están ocupando.
   - Unidades 3D en metros: X = oriente, Y = altura, Z = sur. (mx, mz pasan del mapa a metros; ll a lat/lon.)
   - WebGL 1 sin bibliotecas. Lo plano del piso se pinta primero y sin profundidad; encima, lo que tiene volumen.
   - `aviones(t)` = todos los aviones en el segundo t; lo usan el dibujo, la ficha y el enlace con X-Plane (53b).
   - Un avión conserva su `id` aunque llegue, se parquee y salga (`o.est`), así la cámara lo sigue todo el rato.
   Si el equipo no tiene WebGL, queda el mapa plano con los mismos datos. */
if(PAGINA==='sim')window.__sim=(function(){
  const V=__platVarias,M=__plat.motor,RG=window.__plReg,CX=7000,CY=4300,DIA=86400,TACT=matchMedia('(pointer:coarse)').matches;
  const mx=x=>(x-CX)/SC,mz=y=>(y-CY)/SC,rad=Math.PI/180;
  const ll=(x,y)=>[GEO.lat0+(GEO.NMAX-y/GEO.S)/GEO.KY,GEO.lon0+(x/GEO.S+GEO.EMIN)/GEO.KX];
  const deLL=(lat,lon)=>[((lon-GEO.lon0)*GEO.KX-GEO.EMIN)*GEO.S,(GEO.NMAX-(lat-GEO.lat0)*GEO.KY)*GEO.S];
  const rumboV=h=>((h/rad+90)%360+360)%360;
  const ELEV=2548; /* m sobre el nivel del mar (8.361 pies) */

  /* ---------- todos los aviones en el segundo t ---------- */
  let LK=null,LKO=null,IDX=new Map();
  function enlaza(){const O=V.ops;if(LKO===O)return;LKO=O;LK=new Map();IDX=new Map();V.ests.forEach((e,i)=>IDX.set(e,i));
    for(const o of O)if(o.est){const l=LK.get(o.est)||{};l[o.k]=o;LK.set(o.est,l);}}
  const idDe=o=>o.est&&IDX.has(o.est)?'e'+IDX.get(o.est):'o'+o.i;
  const angulo=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
  const PQ={};
  function parqueo(id){if(PQ[id])return PQ[id];const p=GEO.pos[id],R=__plat.red,q=R.N[R.ent[id]],a=[p.x,p.y];
    return PQ[id]={x:p.x,y:p.y,h:isFinite(p.rot)?(p.rot-90)*rad:M.auto(id)?angulo(a,q):angulo(q,a)};}
  /* a menos de 45 m de su PSN: cuál es y qué tan cerca está (1 = parqueado). El avión se va alineando con el rumbo del puesto */
  function junto(o,x,y){let m=null;for(const id of [o.psn,o.dest]){const g=id&&GEO.pos[id];if(!g)continue;const d=Math.hypot(g.x-x,g.y-y)/SC;if(d<45&&(!m||d<m.d))m={id,d};}
    if(m){const u=1-m.d/45;m.w=u*u*(3-2*u);}return m;}
  const OPU={'14L':'32R','32R':'14L','14R':'32L','32L':'14R'};
  const FINAL=180,SUBE=110,PEND=Math.tan(3*rad); /* s antes de tocar y después de decolar que se ven en el aire */
  function est3(o,t){
    const k=o.k3||(o.k3={});
    if(o.k==='L'&&t<o.tp+V.ROLL){
      const A=GEO.rw[o.rwy],B=GEO.rw[OPU[o.rwy]],l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l];
      if(!k.v){const p=V.estado(o,o.tp+.5);k.v=Math.max(55,Math.min(95,Math.hypot(p.x-A[0],p.y-A[1])/SC/.5));}
      if(t<o.tp){const d=(o.tp-t)*k.v;return{x:A[0]-u[0]*d*SC,y:A[1]-u[1]*d*SC,h:Math.atan2(u[1],u[0]),alt:15+d*PEND,pitch:2.5,fase:'final'};}
      const s=V.estado(o,t),d=((s.x-A[0])*u[0]+(s.y-A[1])*u[1])/SC;s.alt=Math.max(0,15-d*PEND);s.pitch=s.alt>0?3:0;return s;
    }
    if(o.k==='S'&&t>=o.tp){
      const T1=o.tp+V.ROLL;
      if(!k.v){const a=V.estado(o,T1-1),b=V.estado(o,T1-.01),d=Math.hypot(b.x-a.x,b.y-a.y)/SC/.99;k.v=Math.max(70,d);k.p=b;}
      let s,d; /* d = metros desde que despega las ruedas */
      const g=(t-o.tp)/V.ROLL,G0=.78,R=x=>{const f=Math.max(0,(x-.2)/.8);return f*f*2240;};
      if(t<T1){s=V.estado(o,t);d=Math.max(0,R(g)-R(G0));}
      else{const e=(t-T1)*k.v;s={x:k.p.x+Math.cos(k.p.h)*e*SC,y:k.p.y+Math.sin(k.p.h)*e*SC,h:k.p.h,fase:'sube'};d=R(1)-R(G0)+e;}
      s.alt=d*d/(d+320)*.13;s.pitch=g<G0-.06?0:Math.min(11,(g-G0+.06)*90);return s;
    }
    const s=V.estado(o,t),c=junto(o,s.x,s.y);s.alt=0;s.pitch=0;
    if(c){const g=parqueo(c.id).h-s.h;s.h+=Math.atan2(Math.sin(g),Math.cos(g))*c.w;}
    return s;
  }
  function aviones(t){
    if(!V.listo)return[];
    enlaza();V.prepara(t);const L=[],ya=new Map();
    const pon=(id,psn,a,x)=>{const y=ya.get(psn);if(y&&y.a>=a)return;const p=parqueo(psn);ya.set(psn,{a,q:{id,...p,alt:0,pitch:0,park:1,psn,...x}});};
    for(const e of V.ests){const l=LK.get(e)||{},s=e.__s,a=l.L?l.L.t1:s[0],b=l.S?l.S.t0:s[1];
      if(a<=t&&t<b)pon('e'+IDX.get(e),e.psn,a,{cat:e.cat||'C',mod:e.modelo,v:(l.S?l.S.v:s[3])||(l.L?l.L.v:s[2])||'',sig:l.S||null,o:null});}
    for(const o of V.ops){
      if(o.k==='T'&&(t>=o.t1||(t<o.t0&&t>=o.t0-1800)))pon(idDe(o),t>=o.t1?o.dest:o.psn,o.t1,{cat:o.cat||'C',mod:o.mod,v:o.v||'',sig:t<o.t0?o:null,o:null});
      const a=o.k==='L'?o.tp-FINAL:o.t0,b=o.k==='S'?o.t1+SUBE:o.t1;
      if(t>=a&&t<b)L.push({id:idDe(o),...est3(o,t),cat:o.cat||'C',mod:o.mod,v:o.v||'',o,psn:o.k==='T'?o.dest:o.psn});
    }
    const mov=new Set(L.map(x=>x.id));for(const {q} of ya.values())if(!mov.has(q.id))L.push(q);
    return L;
  }
  /* PSN que quedan cerradas por los que están parqueados, con las mismas reglas del mapa */
  let CIE={k:'',s:new Map()};
  function cerradas(L){
    const pk=L.filter(a=>a.park),k=pk.map(a=>a.psn+a.cat).sort().join()+'|'+RULES_VER;if(k===CIE.k)return CIE.s;
    const s=new Map(),oc=new Set(pk.map(a=>a.psn));
    for(const a of pk){let m;try{m=computeAffectedFor(a.psn,null,a.cat);}catch(e){continue;}
      for(const [id,x] of m)if(x&&x.kind==='blocked'&&!oc.has(id)&&GEO.pos[id])s.set(id,(s.get(id)||[]).concat(a.psn));}
    CIE={k,s};return s;}

  /* ---------- pantalla ---------- */
  const caja=document.createElement('div');caja.id='sim3d';
  caja.innerHTML=`<canvas id="simGL"></canvas><canvas id="simTX"></canvas>
    <div id="simFicha" hidden></div>
    <div id="simCam" role="group" aria-label="Cámara"><button data-cam="libre" class="on">🚁 Libre</button><button data-cam="torre">🗼 Torre</button><button data-cam="seguir">✈️ Seguir</button><button data-cam="cabina">👨‍✈️ Cabina</button><button data-cam="plano">🗺 Plano</button></div>`;
  $('mapWrap').after(caja);
  const cv=$('simGL'),tx=$('simTX'),c2=tx.getContext('2d');
  const gl=cv.getContext('webgl',{antialias:!TACT||devicePixelRatio<2,alpha:false,powerPreference:'high-performance'});
  document.querySelector('#plPanel .tv-head b').textContent='🎮 Simulación 3D';
  $('plTodo').title='Ver todo el aeropuerto';
  $('plNota').textContent='Simulación para analizar y entrenar, no una autorización de rodaje. Los edificios llevan una altura aproximada y los colores de cola solo ayudan a distinguir la aerolínea.';

  /* ---------- geometría ---------- */
  const PB=9; /* posición, normal y color por vértice; rojo -1 = color de la aerolínea */
  const cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norma=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l);};
  const res=(a,b)=>a.map((x,i)=>x-b[i]),pto=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function malla(){const d=[];const v=(p,n,c)=>d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2]);
    return{d,v,tri(a,b,c,n,k){v(a,n,k);v(b,n,k);v(c,n,k);},
      cuad(a,b,c,e,k,h){let n=norma(cruz(res(b,a),res(c,a)));if(pto(n,h)<0)n=n.map(x=>-x);this.tri(a,b,c,n,k);this.tri(a,c,e,n,k);},
      cinta(P,w,k){const U=[0,1,0];for(let i=0;i<P.length;i++){const a=P[i],b=P[i+1];
          if(b){const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;const x=-(b[1]-a[1])/l*w/2,z=(b[0]-a[0])/l*w/2;
            this.cuad([a[0]+x,0,a[1]+z],[b[0]+x,0,b[1]+z],[b[0]-x,0,b[1]-z],[a[0]-x,0,a[1]-z],k,U);}
          if(w>4)for(let j=0;j<8;j++){const p=j*Math.PI/4,q=p+Math.PI/4;this.tri([a[0],0,a[1]],[a[0]+Math.cos(p)*w/2,0,a[1]+Math.sin(p)*w/2],[a[0]+Math.cos(q)*w/2,0,a[1]+Math.sin(q)*w/2],U,k);}}}};}
  /* triángulos de un polígono sin huecos (recorte de orejas) */
  function orejas(P){const I=P.map((_,i)=>i),o=[];let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1];}if(s<0)I.reverse();
    const ar=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let n=0;
    while(I.length>3&&n<I.length){const k=I.length,i=n%k,a=P[I[(i+k-1)%k]],b=P[I[i]],c=P[I[(i+1)%k]];
      if(ar(a,b,c)>0&&!I.some(j=>{const p=P[j];return p!==a&&p!==b&&p!==c&&ar(a,b,p)>=0&&ar(b,c,p)>=0&&ar(c,a,p)>=0;})){o.push([a,b,c]);I.splice(i,1);n=0;}else n++;}
    if(I.length===3)o.push(I.map(i=>P[i]));return o;}
  const met=l=>l.map(p=>[mx(p[0]),mz(p[1])]);
  const TORRE=(()=>{const b=BLDG.find(b=>/Torre de Control/i.test(b.name||''))||BLDG[0],P=met(b.pts);return[P.reduce((a,p)=>a+p[0],0)/P.length,78,P.reduce((a,p)=>a+p[1],0)/P.length];})();
  function piso(){ /* pasto, plataforma, calles y pistas */
    const m=malla(),G=40000,CON=[.60,.61,.60],ASF=[.36,.37,.39],U=[0,1,0];
    m.cuad([-G,0,-G],[G,0,-G],[G,0,G],[-G,0,G],[.36,.47,.27],U);
    const R=__plat.red;
    for(const id of M.LISTA){const p=GEO.pos[id],q=R.N[R.ent[id]],e=(ENV_STD[P[id].max]||36)+14;m.cinta(met([[p.x,p.y],q]),e,CON);}
    for(const t of TAXI)m.cinta(met(t.pts),Math.max(18,Math.min(60,t.w||23)),ASF);
    for(const [a,b] of [['14L','32R'],['14R','32L']])m.cinta(met([GEO.rw[a],GEO.rw[b]]),60,[.27,.28,.30]);
    return m;}
  function marcas(){
    const m=malla(),AM=[.93,.74,.12],BL=[.93,.94,.95],U=[0,1,0];
    for(const t of TAXI)m.cinta(met(t.pts),.9,AM);
    const R=__plat.red;for(const id of M.LISTA){const p=GEO.pos[id];m.cinta(met([[p.x,p.y],R.N[R.ent[id]]]),.7,AM);}
    for(const [a,b] of [['14L','32R'],['14R','32L']]){const [A,B]=met([GEO.rw[a],GEO.rw[b]]),l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l],w=[-u[1],u[0]];
      const pt=(s,q)=>[A[0]+u[0]*s+w[0]*q,0,A[1]+u[1]*s+w[1]*q],caj=(s,e,q,n)=>m.cuad(pt(s,q-n/2),pt(e,q-n/2),pt(e,q+n/2),pt(s,q+n/2),BL,U);
      for(let s=90;s<l-90;s+=50)caj(s,s+30,0,.9);
      for(const q of [-22,22])caj(0,l,q,.9);
      for(const [s,d] of [[8,1],[l-8,-1]]){for(let i=0;i<12;i++)caj(s,s+30*d,-20.5+i*3.4+(i>5?3.4:0),1.8);for(const q of [-9,9])caj(s+300*d,s+345*d,q,5);}}
    return m;}
  function edificios(){
    const m=malla(),ALT={term:17,hang:14,oth:9};
    for(const b of BLDG){if(!b.pts||b.pts.length<3)continue;const P=met(b.pts),tor=/Torre de Control/i.test(b.name||''),h=tor?70:ALT[b.kind]||9;
      let s=0;P.forEach((a,i)=>{const c=P[(i+1)%P.length];s+=a[0]*c[1]-c[0]*a[1];});const sg=s>0?1:-1;
      const W=b.kind==='hang'?[.62,.68,.74]:b.kind==='term'?[.80,.81,.82]:[.72,.70,.66],VID=[.22,.34,.46],T=b.kind==='term'?[.86,.87,.88]:b.kind==='hang'?[.50,.57,.64]:[.58,.57,.55];
      const Q=tor?P.map(p=>[TORRE[0]+(p[0]-TORRE[0])*.45,TORRE[2]+(p[1]-TORRE[2])*.45]):P;
      const cor=b.kind==='term'?[[0,3,W],[3,13,VID],[13,h,W]]:[[0,h,W]];
      Q.forEach((a,i)=>{const c=Q[(i+1)%Q.length],n=[(c[1]-a[1])*sg,0,-(c[0]-a[0])*sg];for(const [y0,y1,k] of cor)m.cuad([a[0],y0,a[1]],[c[0],y0,c[1]],[c[0],y1,c[1]],[a[0],y1,a[1]],k,n);});
      for(const t of orejas(Q))m.tri(...t.map(p=>[p[0],h,p[1]]),[0,1,0],T);}
    /* cerros orientales: solo de referencia, para ubicarse */
    const X=8200,al=z=>380+150*Math.sin(z/1900)+90*Math.sin(z/710+1)+40*Math.sin(z/260);
    for(let z=-14000;z<14000;z+=350){const a=al(z),b=al(z+350),n=norma([-1,1.2,0]);m.cuad([X,0,z],[X,0,z+350],[X+1500,b,z+350],[X+1500,a,z],[.20,.31,.22],n);}
    m.cab=m.d.length/PB;
    /* cabina de la torre: al final, para no dibujarla cuando se mira desde adentro */
    for(let j=0;j<8;j++){const a=j*Math.PI/4,b=a+Math.PI/4,p=(r,y,q)=>[TORRE[0]+Math.cos(q)*r,y,TORRE[2]+Math.sin(q)*r],n=[Math.cos(a+.39),0,Math.sin(a+.39)];
      m.cuad(p(7,68,a),p(7,68,b),p(9,75,b),p(9,75,a),[.2,.32,.44],n);m.tri([TORRE[0],77,TORRE[2]],p(10,75,a),p(10,75,b),[0,1,0],[.85,.86,.87]);}
    return m;}
  /* avión con las medidas de 02-aeronaves.js: nariz hacia -Z, ruedas en Y = 0 */
  function avion3d(d){
    const m=malla(),L=d.l,B=d.b,r=d.w||L*.052,yc=r*1.9+.25,BLA=[.94,.95,.96],GR=[.70,.73,.76],OS=[.13,.16,.2],TIN=[-1,0,0],N=16;
    const tubo=(S,x0,y0,k,fc)=>{for(let i=0;i<S.length-1;i++)for(let j=0;j<N;j++){const a=j/N*2*Math.PI,b=(j+1)/N*2*Math.PI,[za,ra,ya]=S[i],[zb,rb,yb]=S[i+1];
        const p=(z,q,y,g)=>[x0+Math.cos(g)*q,y0+y+Math.sin(g)*q,z],na=[Math.cos(a),Math.sin(a),0],nb=[Math.cos(b),Math.sin(b),0],c=fc?fc(i,j):k;
        const A=p(za,ra,ya,a),C=p(za,ra,ya,b),D=p(zb,rb,yb,b),E=p(zb,rb,yb,a);m.v(A,na,c);m.v(C,nb,c);m.v(D,nb,c);m.v(A,na,c);m.v(D,nb,c);m.v(E,na,c);}};
    tubo([[-L/2,.05*r,-.25*r],[-L*.488,.42*r,-.2*r],[-L*.465,.7*r,-.12*r],[-L*.435,.9*r,-.04*r],[-L*.39,r,0],[L*.16,r,0],[L*.28,.82*r,.14*r],[L*.4,.48*r,.38*r],[L*.49,.16*r,.6*r]],0,yc,BLA,(i,j)=>i===2&&j>1&&j<6?OS:i===4&&(j===0||j===7)?[.30,.36,.44]:j>9&&j<14?GR:BLA);
    const caja=(x0,x1,y0,y1,z0,z1,k)=>{const q=(x,y,z)=>[x,y,z];m.cuad(q(x0,y0,z0),q(x1,y0,z0),q(x1,y1,z0),q(x0,y1,z0),k,[0,0,-1]);m.cuad(q(x0,y0,z1),q(x1,y0,z1),q(x1,y1,z1),q(x0,y1,z1),k,[0,0,1]);
      m.cuad(q(x0,y0,z0),q(x0,y0,z1),q(x0,y1,z1),q(x0,y1,z0),k,[-1,0,0]);m.cuad(q(x1,y0,z0),q(x1,y0,z1),q(x1,y1,z1),q(x1,y1,z0),k,[1,0,0]);};
    /* ala u estabilizador: raíz y punta con su grueso */
    const ala=(z0,c0,z1,c1,x1,y0,sub,k,g)=>{for(const s of [1,-1]){const a=[0,y0,z0],b=[s*x1,y0+sub,z1],c=[s*x1,y0+sub,z1+c1],e=[0,y0,z0+c0],h=c0*g,q=c1*g,ab=(p,t)=>[p[0],p[1]-t,p[2]];
        m.cuad(a,b,c,e,k,[0,1,0]);m.cuad(ab(a,h),ab(b,q),ab(c,q),ab(e,h),GR,[0,-1,0]);m.cuad(a,b,ab(b,q),ab(a,h),k,[0,0,-1]);m.cuad(e,c,ab(c,q),ab(e,h),k,[0,0,1]);m.cuad(b,c,ab(c,q),ab(b,q),k,[s,0,0]);}};
    const y0=d.high?-L*.1:-L*.03,sw=Math.tan((d.sw||27)*rad),yw=d.high?yc+r*.95:yc-r*.45,sub=B/2*(d.high?.01:.09);
    ala(y0,L*.23,y0+B/2*sw,L*.075,B/2,yw,sub,GR,.09);
    if(!d.prop&&!d.nose)for(const s of [1,-1])m.cuad([s*B/2,yw+sub,y0+B/2*sw],[s*B/2,yw+sub,y0+B/2*sw+L*.07],[s*(B/2+.4),yw+sub+L*.05,y0+B/2*sw+L*.09],[s*(B/2+.4),yw+sub+L*.05,y0+B/2*sw+L*.055],TIN,[s,0,0]);
    const hf=L*.165,yf=yc+r*.75,fin=[[yf,L*.30],[yf+hf,L*.425],[yf+hf,L*.485],[yf,L*.45]];
    for(const s of [1,-1])m.cuad(...fin.map((p,i)=>[s*(i%3?.12:.3),p[0],p[1]]),TIN,[s,0,0]);
    m.cuad([.3,yf,L*.3],[-.3,yf,L*.3],[-.12,yf+hf,L*.425],[.12,yf+hf,L*.425],TIN,[0,.5,-1]);
    const te=B*.18,tt=d.rear||d.high;ala(L*(tt?.41:.39),L*.095,L*(tt?.41:.39)+te*.55,L*.04,te,tt?yf+hf*.97:yc+r*.45,te*.06,BLA,.08);
    const mot=(x,y,z,R,l)=>{tubo([[z,R*.86,0],[z+l*.14,R,0],[z+l*.62,R*.92,0],[z+l,R*.55,0]],x,y,TIN);for(let j=0;j<N;j++){const a=j/N*2*Math.PI,b=(j+1)/N*2*Math.PI;m.tri([x,y,z+.12],[x+Math.cos(a)*R*.86,y+Math.sin(a)*R*.86,z],[x+Math.cos(b)*R*.86,y+Math.sin(b)*R*.86,z],[0,0,-1],OS);}};
    if(d.rear)for(const s of [1,-1])mot(s*r*1.75,yc+r*.45,L*.17,L*.026,L*.15);
    else if(!d.nose)for(const k of d.epos||[.33])for(const s of [1,-1]){const x=k*B/2,R=d.turbo?L*.026:L*.034,l=d.turbo?L*.2:L*.13,y=yw+sub*k+(d.high?0:-R*1.25);mot(s*x,Math.max(R+.45,y),y0+x*sw-l*.55,R,l);
      if(d.prop){const z=y0+x*sw-l*.56,Rp=B*.07;for(let j=0;j<6;j++){const a=j*Math.PI/3;m.tri([s*x,y,z],[s*x+Math.cos(a)*Rp,y+Math.sin(a)*Rp,z],[s*x+Math.cos(a+.22)*Rp,y+Math.sin(a+.22)*Rp,z],[0,0,-1],OS);}}}
    if(d.rear3)mot(0,yf+hf*.35,L*.3,L*.034,L*.17);
    const n0=m.d.length/PB; /* desde aquí, el tren: no se dibuja en vuelo alto */
    caja(-.12,.12,.4,yc-r*.8,-L*.37,-L*.365,GR);for(const s of [.32,-.32])caja(s-.12,s+.12,0,.85,-L*.373,-L*.373+.85,OS);
    const xt=Math.max(r*1.35,B*.1);for(const s of [1,-1]){caja(s*xt-.18,s*xt+.18,.5,yc-r*.5,L*.055,L*.055+.36,GR);for(const q of [.45,-.45])caja(s*xt+q-.2,s*xt+q+.2,0,1.2,L*.055-.45,L*.055+.75,OS);}
    return{m,n0,ojo:[yc+r*.42,L*.43],yc,L,B};}
  /* color de cola aproximado, solo para distinguir */
  const TAIL={AV:[.86,.06,.12],AVA:0,LA:[.13,.08,.5],ARE:0,LAN:0,LPE:0,TAM:0,P5:[.45,.12,.58],RPB:0,JA:[.10,.2,.52],JAT:0,JEC:0,VE:[.95,.45,.1],EFY:0,'9R':[.05,.36,.66],NSE:0,CM:[.04,.22,.5],CMP:0,AA:[.68,.1,.16],AAL:0,UA:[.05,.25,.6],UAL:0,DL:[.6,.08,.16],DAL:0,IB:[.83,.08,.1],IBE:0,UX:[.1,.35,.65],AEA:0,AF:[.1,.15,.42],AFR:0,KL:[.05,.6,.85],KLM:0,LH:[.05,.1,.28],DLH:0,TK:[.78,.05,.1],THY:0,AM:[.05,.15,.4],AMX:0,QT:[.75,.08,.12],TPA:0,'5X':[.35,.22,.1],UPS:0,FX:[.33,.13,.55],FDX:0,'4C':[.13,.08,.5],LCO:0,B6:[.05,.25,.55],JBU:0,NK:[.95,.8,.1],NKS:0,AC:[.8,.1,.12],ACA:0,VB:[.15,.55,.3],VIV:0};
  {let u;for(const k in TAIL)if(TAIL[k])u=TAIL[k];else TAIL[k]=u;}
  const cola=v=>{const s=String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return TAIL[(/^([A-Z]{3})\d/.exec(s)||[])[1]]||TAIL[s.slice(0,2)]||[.35,.45,.55];};

  /* ---------- WebGL ---------- */
  let PG,PP,PC,PT,BUF={},LISTO=false,MOD={},FO=null;
  function prog(v,f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
    gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);const o={p};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const u=gl.getActiveUniform(p,i).name;o[u]=gl.getUniformLocation(p,u);}
    for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i<n;i++){const u=gl.getActiveAttrib(p,i).name;o['a_'+u]=gl.getAttribLocation(p,u);}return o;}
  const sube=(d,din)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),din?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);return{b,n:d.length/PB};};
  function monta(){
    const NIE='niebla=(w-ojo)/nie;',NF='float q=dot(niebla,niebla);q=1.-exp(-q);';
    PG=prog(`attribute vec3 p,n,c;uniform mat4 pv,m;uniform vec3 ojo,sol,luz,amb,tin;uniform float nie;varying vec3 k,niebla;
      void main(){vec3 w=(m*vec4(p,1.)).xyz;vec3 a=normalize((m*vec4(n,0.)).xyz);k=(c.r<0.?tin:c)*(amb*(.8+.2*a.y)+luz*max(dot(a,sol),0.));${NIE}gl_Position=pv*vec4(w,1.);}`,
      'precision mediump float;varying vec3 k,niebla;uniform vec3 hor;void main(){'+NF+'gl_FragColor=vec4(mix(k,hor,q),1.);}');
    PP=prog(`attribute vec3 p,c;attribute float s;uniform mat4 pv;uniform float esc;varying vec3 k;void main(){gl_Position=pv*vec4(p,1.);k=c;gl_PointSize=clamp(s*esc/gl_Position.w,1.6,26.);}`,
      'precision mediump float;varying vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(k,(1.-d)*(1.-d*.4));}');
    PC=prog('attribute vec2 p;varying vec2 q;void main(){q=p;gl_Position=vec4(p,.9999,1.);}',
      'precision mediump float;varying vec2 q;uniform vec3 fr,de,ar,hor,cen;void main(){vec3 d=normalize(fr+de*q.x+ar*q.y);gl_FragColor=vec4(mix(hor,cen,pow(clamp(d.y*1.6,0.,1.),.6)),1.);}');
    PT=prog('attribute vec2 p;uniform mat4 pv;uniform vec4 r;uniform vec3 ojo;uniform float nie;varying vec2 uv;varying vec3 niebla;void main(){uv=p;vec3 w=vec3(mix(r.x,r.z,p.x),0.,mix(r.y,r.w,p.y));'+NIE+'gl_Position=pv*vec4(w,1.);}',
      'precision mediump float;varying vec2 uv;varying vec3 niebla;uniform sampler2D t;uniform vec3 luz,hor;void main(){'+NF+'gl_FragColor=vec4(mix(texture2D(t,uv).rgb*luz,hor,q),1.);}');
    BUF={piso:sube(piso().d),marcas:sube(marcas().d),edif:(()=>{const m=edificios();return{...sube(m.d),cab:m.cab};})(),cal:null,pun:gl.createBuffer(),pan:gl.createBuffer(),uni:gl.createBuffer(),calK:''};
    gl.bindBuffer(gl.ARRAY_BUFFER,BUF.pan);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,BUF.uni);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]),gl.STATIC_DRAW);
    MOD={};LISTO=true;}
  const modelo=(mod,cat)=>{const v=avDe(mod,cat),d=v.d,k=d.b+'_'+d.l+(d.rear||0)+(d.high||0);if(!MOD[k]){const a=avion3d(d);MOD[k]={...sube(a.m.d),n0:a.n0,ojo:a.ojo,yc:a.yc,L:a.L,B:a.B};}return MOD[k];};
  const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;};
  const ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  /* h = ángulo del mapa (0 = oriente, crece hacia el sur); cab en grados, positivo = nariz arriba */
  const matAv=(a,h)=>{const f=[Math.cos(h),0,Math.sin(h)],p=(a.pitch||0)*rad,z=[-f[0]*Math.cos(p),-Math.sin(p),-f[2]*Math.cos(p)],x=[-f[2],0,f[0]],y=cruz(z,x);
    return new Float32Array([...x,0,...y,0,...z,0,mx(a.x),a.alt||0,mz(a.y),1]);};
  function pinta1(p,b,ini,n,m){gl.bindBuffer(gl.ARRAY_BUFFER,b.b);for(const [q,o] of [['a_p',0],['a_n',12],['a_c',24]]){gl.enableVertexAttribArray(p[q]);gl.vertexAttribPointer(p[q],3,gl.FLOAT,false,PB*4,o);}
    gl.uniformMatrix4fv(p.m,false,m);gl.drawArrays(gl.TRIANGLES,ini,n);}

  /* ---------- cámara ---------- */
  const C3={m:'libre',tx:mx(7450),tz:mz(4300),d:1500,yaw:.55,p:.5,oy:0,op:.24,od:0,ly:0,lp:0};
  let SELI=null,HS=new Map(),LAV=[],TV=0,PV=ID,OJO=[0,0,0];
  const suave=(a,t)=>{let q=HS.get(a.id);if(!q||Math.abs(t-q.t)>6||a.park){q={h:a.h,t};HS.set(a.id,q);return a.h;}
    const g=.22*Math.abs(t-q.t);let d=a.h-q.h;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;q.h+=Math.max(-g,Math.min(g,d));q.t=t;return q.h;};
  function camara(){
    let e,f;const s=LAV.find(a=>a.id===SELI),dir=(y,p)=>[Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)]; /* y = rumbo en radianes */
    if((C3.m==='seguir'||C3.m==='cabina')&&s){
      const m=modelo(s.mod,s.cat),r=s.hs+Math.PI/2,c=[mx(s.x),s.alt||0,mz(s.y)];
      if(C3.m==='cabina'){f=dir(r+C3.ly,C3.lp-.05+(s.pitch||0)*rad*.6);const a=dir(r,0);e=[c[0]+a[0]*m.ojo[1],c[1]+m.ojo[0]+m.ojo[1]*Math.sin((s.pitch||0)*rad),c[2]+a[2]*m.ojo[1]];}
      else{const D=C3.od||m.L*2.4;f=dir(r+C3.oy,-C3.op);e=[c[0]-f[0]*D,Math.max(2,c[1]+m.yc-f[1]*D),c[2]-f[2]*D];}
    }else if(C3.m==='torre'){e=TORRE;let y=C3.ly+3.6,p=C3.lp-.09;
      if(s&&!C3.lib){const d=[mx(s.x)-e[0],(s.alt||0)+4-e[1],mz(s.y)-e[2]];y=Math.atan2(d[0],-d[2]);p=Math.atan2(d[1],Math.hypot(d[0],d[2]));C3.ly=y-3.6;C3.lp=p+.09;}f=dir(y,p);}
    else{f=dir(C3.yaw,-C3.p);e=[C3.tx-f[0]*C3.d,Math.max(3,-f[1]*C3.d),C3.tz-f[2]*C3.d];}
    return{e,f};}
  function vista(e,f,w,h,fov){
    const n=C3.m==='cabina'?.8:C3.m==='seguir'?2:3,fa=26000,z=norma(f.map(x=>-x)),x=norma(cruz([0,1,0],z)),y=cruz(z,x),t=1/Math.tan(fov/2);
    const v=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-pto(x,e),-pto(y,e),-pto(z,e),1]);
    const p=new Float32Array([t*h/w,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0]);return{pv:mul(p,v),x,y,z};}
  const proy=p=>{const w=PV[3]*p[0]+PV[7]*p[1]+PV[11]*p[2]+PV[15];if(w<=0)return null;return[(PV[0]*p[0]+PV[4]*p[1]+PV[8]*p[2]+PV[12])/w*.5+.5,.5-(PV[1]*p[0]+PV[5]*p[1]+PV[9]*p[2]+PV[13])/w*.5,w];};

  /* ---------- foto aérea del piso (opcional) ---------- */
  let conFoto=false;
  function foto(on){conFoto=on;const b=$('simFoto');if(b)b.classList.toggle('on',on);if(on&&!FO)traeFoto(['a25c','sat']);pide();}
  function traeFoto(T){
    if(!T.length||!gl){conFoto=false;const b=$('simFoto');if(b)b.classList.remove('on');toast('No se pudo traer la foto aérea. Revisa el internet.',true);return;}
    const z=16,n=2**z,tX=l=>(l+180)/360*n,tY=l=>{const r=l*rad;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n;};
    const lon=x=>x/n*360-180,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/rad;
    const Z=FOTO.ZONA,X0=Math.floor(Math.min(...Z.map(p=>tX(p[0])))),X1=Math.floor(Math.max(...Z.map(p=>tX(p[0]))))+1,Y0=Math.floor(Math.min(...Z.map(p=>tY(p[1])))),Y1=Math.floor(Math.max(...Z.map(p=>tY(p[1]))))+1;
    const W=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),TACT?2048:4096),H=W/2,c=document.createElement('canvas');c.width=W;c.height=H;const k=c.getContext('2d');k.fillStyle='#5c7845';k.fillRect(0,0,W,H);
    const [a,b]=[deLL(lat(Y0),lon(X0)),deLL(lat(Y1),lon(X1))],yo=FO={r:[mx(a[0]),mz(a[1]),mx(b[0]),mz(b[1])],t:null};
    let q=0,mal=0,bien=0;const fin=()=>{if(FO!==yo)return;if(!bien){FO=null;traeFoto(T.slice(1));return;}
      try{const t=yo.t||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4);yo.t=t;pide();}catch(e){FO=null;traeFoto(T.slice(1));}};
    for(let y=Y0;y<Y1;y++)for(let x=X0;x<X1;x++){if(!FOTO.dentro(z,x,y))continue;q++;const i=new Image();i.crossOrigin='anonymous';
      const ya=()=>{if(bien+mal===q)fin();};
      i.onload=()=>{bien++;k.drawImage(i,(x-X0)/(X1-X0)*W,(y-Y0)/(Y1-Y0)*H,W/(X1-X0)+.5,H/(Y1-Y0)+.5);ya();};i.onerror=()=>{mal++;ya();};i.src=FOTO.url(T[0],z,x,y);}
  }

  /* ---------- lo que cambia en el piso: calles cerradas, PSN cerradas y la ruta elegida ---------- */
  function calcomanias(t,CE){
    const X=RG.aHora(t,()=>RG.act().filter(r=>r.k==='calle'&&r.max==='').map(r=>[r.id,r.c.map(c=>[...RG.tramo(c,r.e)])]));
    const s=V.sel,ru=s&&s.t1+SUBE>t?s:null,k=[...X.map(x=>x[0]),[...CE.keys()].sort(),ru?ru.i+ru.k:'',(LKO||[]).length].join('|');
    if(k===BUF.calK)return;BUF.calK=k;
    const m=malla(),{N,E}=__plat.red;
    if(ru){const p=ru.x.r.pts;m.cinta(met(p),7,[.05,.72,.85]);const g=[];if(ru.k!=='L')g.push(...ru.x.emp.pts);if(g.length>1)m.cinta(met(g),6,[.96,.45,.1]);if(ru.k!=='S'){const d=GEO.pos[ru.k==='T'?ru.dest:ru.psn];m.cinta(met([p[p.length-1],[d.x,d.y]]),6,[.13,.77,.37]);}}
    for(const [,L] of X)for(const l of L)for(const u of l)m.cinta(met([N[E[2*u].f],N[E[2*u].t]]),14,[.82,.13,.13]);
    for(const id of CE.keys()){const p=GEO.pos[id],x=mx(p.x),z=mz(p.y),r=13;for(const g of [1,-1])m.cinta([[x-r*.7,z-r*.7*g],[x+r*.7,z+r*.7*g]],4,[.86,.15,.15]);
      for(let j=0;j<24;j++){const a=j*Math.PI/12,b=a+Math.PI/12;m.cinta([[x+Math.cos(a)*r,z+Math.sin(a)*r],[x+Math.cos(b)*r,z+Math.sin(b)*r]],3,[.86,.15,.15]);}}
    if(BUF.cal)gl.deleteBuffer(BUF.cal.b);BUF.cal=m.d.length?sube(m.d):null;}

  /* ---------- un cuadro ---------- */
  const mez=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f),lim=(x,a,b)=>Math.max(a,Math.min(b,x));
  function dibuja(t){
    TV=t;if(!gl||!LISTO||C3.m==='plano')return;
    const w=innerWidth,h=innerHeight,r=TACT?Math.min(devicePixelRatio||1,Math.sqrt(1.5e6/(w*h))):Math.min(devicePixelRatio||1,2),W=Math.round(w*r),H=Math.round(h*r),r2=Math.min(devicePixelRatio||1,2);
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
    const W2=Math.round(w*r2),H2=Math.round(h*r2);if(tx.width!==W2||tx.height!==H2){tx.width=W2;tx.height=H2;}
    LAV=aviones(t);for(const a of LAV)a.hs=suave(a,t);
    if(YO){const i=LAV.findIndex(a=>a.id===YO.sin);if(i>=0)LAV.splice(i,1);LAV.push({...YO,hs:YO.h});}
    const CE=cerradas(LAV);calcomanias(t,CE);
    /* luz según la hora: en Bogotá amanece y anochece cerca de las 6 todo el año */
    const hr=t/3600,el=Math.sin(Math.PI*(hr-6)/12),dia=lim((el+.1)/.35,0,1),cre=Math.exp(-(el*el)/.02);
    const cen=mez([.02,.03,.08],[.22,.46,.80],dia),hor=mez(mez([.06,.08,.15],[.74,.83,.91],dia),[.93,.55,.32],cre*.55);
    const sol=norma([Math.cos(Math.PI*(hr-6)/12),Math.max(el,.25),.3]),luz=mez([.10,.12,.18],[.72,.69,.62],dia),amb=mez([.26,.29,.40],[.50,.53,.58],dia);
    const {e,f}=camara(),fov=(C3.m==='torre'?(C3.zt||38):C3.m==='cabina'?62:45)*rad,vw3=lateral(w,h),q=vista(e,f,w,h,fov);PV=q.pv;OJO=e;
    /* deja el centro de la escena donde no tapa el panel */
    const cor=new Float32Array(ID);cor[12]=vw3[0];cor[13]=vw3[1];PV=mul(cor,PV);
    gl.viewport(0,0,W,H);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(...hor,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const ta=Math.tan(fov/2);
    gl.useProgram(PC.p);gl.bindBuffer(gl.ARRAY_BUFFER,BUF.pan);gl.enableVertexAttribArray(PC.a_p);gl.vertexAttribPointer(PC.a_p,2,gl.FLOAT,false,0,0);
    gl.uniform3fv(PC.fr,q.z.map((z,i)=>-z-q.x[i]*vw3[0]*ta*w/h-q.y[i]*vw3[1]*ta));gl.uniform3fv(PC.de,q.x.map(x=>x*ta*w/h));gl.uniform3fv(PC.ar,q.y.map(y=>y*ta));gl.uniform3fv(PC.hor,hor);gl.uniform3fv(PC.cen,cen);gl.drawArrays(gl.TRIANGLES,0,3);
    const nie=mez([9000],[15000],dia)[0],fo=conFoto&&FO&&FO.t;
    const pon=()=>{gl.useProgram(PG.p);gl.uniformMatrix4fv(PG.pv,false,PV);gl.uniform3fv(PG.ojo,e);gl.uniform3fv(PG.sol,sol);gl.uniform3fv(PG.luz,luz);gl.uniform3fv(PG.amb,amb);gl.uniform3fv(PG.hor,hor);gl.uniform1f(PG.nie,nie);gl.uniform3fv(PG.tin,[.5,.5,.5]);};
    pon();pinta1(PG,BUF.piso,0,fo?6:BUF.piso.n,ID); /* con la foto, solo el pasto de alrededor */
    if(fo){gl.disableVertexAttribArray(PG.a_n);gl.disableVertexAttribArray(PG.a_c);gl.useProgram(PT.p);gl.bindBuffer(gl.ARRAY_BUFFER,BUF.uni);gl.enableVertexAttribArray(PT.a_p);gl.vertexAttribPointer(PT.a_p,2,gl.FLOAT,false,0,0);
      gl.uniformMatrix4fv(PT.pv,false,PV);gl.uniform4fv(PT.r,FO.r);gl.uniform3fv(PT.ojo,e);gl.uniform1f(PT.nie,nie);gl.uniform3fv(PT.hor,hor);gl.uniform3fv(PT.luz,mez([.34,.37,.48],[1,1,1],dia));gl.bindTexture(gl.TEXTURE_2D,FO.t);gl.drawArrays(gl.TRIANGLES,0,6);pon();}
    if(BUF.cal)pinta1(PG,BUF.cal,0,BUF.cal.n,ID);
    pinta1(PG,BUF.marcas,0,BUF.marcas.n,ID);
    gl.enable(gl.DEPTH_TEST);pinta1(PG,BUF.edif,0,C3.m==='torre'?BUF.edif.cab:BUF.edif.n,ID);
    const cab=C3.m==='cabina'?SELI:null;
    for(const a of LAV){if(a.id===cab)continue;const X=mx(a.x)-e[0],Y=(a.alt||0)-e[1],Z=mz(a.y)-e[2],D=Math.hypot(X,Y,Z);a.D=D;if(X*f[0]+Y*f[1]+Z*f[2]<-80)continue;
      const m=modelo(a.mod,a.cat);gl.uniform3fv(PG.tin,a.yo?[.02,.75,.9]:cola(a.v));pinta1(PG,m,0,(a.alt||0)>450||D>2500?m.n0:m.n,matAv(a,a.hs));}
    luces(t,dia,W,H,ta,cab);
    rotulos(w,h,r2,CE,cab);ficha();
  }
  /* corrimiento de la imagen para centrarla en lo que el panel deja libre */
  function lateral(w,h){const p=$('plPanel');if(!p||p.hidden)return[0,0];const r=p.getBoundingClientRect();if(r.width>w*.6)return[0,Math.min(.5,(h-r.top)/h*.8)];return[-Math.min(.5,(w-r.left)/w),0];}
  function luces(t,dia,W,H,ta,cab){
    const d=[],p=(x,y,z,c,s)=>d.push(x,y,z,...c,s),no=1-dia;
    if(no>.25)for(const [a,b] of [['14L','32R'],['14R','32L']]){const [A,B]=met([GEO.rw[a],GEO.rw[b]]),l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l];
      for(let s=0;s<=l;s+=60)for(const q of [-24,24])p(A[0]+u[0]*s-u[1]*q,.5,A[1]+u[1]*s+u[0]*q,[1,.93,.75],3.2);
      for(const [s,g] of [[0,-1],[l,1]])for(let i=-3;i<=3;i++)p(A[0]+u[0]*s-u[1]*i*7,.5,A[1]+u[1]*s+u[0]*i*7,[.2,1,.4],3.2);}
    if(no>.25)for(const s of GEO.spots)p(mx(s.x),.4,mz(s.y),[1,.8,.2],2.4);
    const des=(t%1.2)<.14;
    for(const a of LAV){if(a.id===cab||a.D>6000)continue;const m=modelo(a.mod,a.cat),c=Math.cos(a.hs),s=Math.sin(a.hs),y=a.alt||0,X=mx(a.x),Z=mz(a.y),q=(ad,la,al,k,z)=>p(X+c*ad-s*la,y+al,Z+s*ad+c*la,k,z);
      if(a.park&&!a.sig)continue;
      if(!a.park&&des)q(0,0,m.yc*1.65,[1,.15,.1],7);
      if(!a.park&&no>.2){q(-m.L*.12,-m.B/2,m.yc,[1,.1,.1],3.5);q(-m.L*.12,m.B/2,m.yc,[.1,1,.3],3.5);}
      if(a.alt>0||a.fase==='pista')q(m.L*.44,0,m.yc*.7,[1,.98,.9],no>.3?14:8);}
    if(!d.length)return;
    gl.disableVertexAttribArray(PG.a_n);gl.disableVertexAttribArray(PG.a_c);gl.useProgram(PP.p);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER,BUF.pun);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);
    for(const [q,n,o] of [['a_p',3,0],['a_c',3,12],['a_s',1,24]]){gl.enableVertexAttribArray(PP[q]);gl.vertexAttribPointer(PP[q],n,gl.FLOAT,false,28,o);}
    gl.uniformMatrix4fv(PP.pv,false,PV);gl.uniform1f(PP.esc,H/ta/2);gl.drawArrays(gl.POINTS,0,d.length/7);
    for(const q of ['a_p','a_c','a_s'])gl.disableVertexAttribArray(PP[q]);gl.depthMask(true);gl.disable(gl.BLEND);}
  let PUN=[];
  function rotulos(w,h,r,CE,cab){
    c2.setTransform(1,0,0,1,0,0);c2.clearRect(0,0,tx.width,tx.height);c2.setTransform(r,0,0,r,0,0);c2.textAlign='center';c2.lineJoin='round';PUN=[];
    const oc=new Set(LAV.filter(a=>a.park).map(a=>a.psn)),esc1=(t,x,y,c,f)=>{c2.font=f;c2.lineWidth=3.5;c2.strokeStyle='rgba(8,15,30,.85)';c2.strokeText(t,x,y);c2.fillStyle=c;c2.fillText(t,x,y);};
    const RA=TACT?700:1100;
    for(const id of M.LISTA){const p=GEO.pos[id],X=mx(p.x),Z=mz(p.y);if(Math.hypot(X-OJO[0],OJO[1],Z-OJO[2])>RA)continue;const q=proy([X,oc.has(id)?0:.5,Z]);if(!q||q[0]<0||q[0]>1||q[1]<0||q[1]>1)continue;
      esc1(id,q[0]*w,q[1]*h+(oc.has(id)?16:4),CE.has(id)?'#fca5a5':'#e2e8f0','700 11px system-ui,sans-serif');}
    for(const s of GEO.spots){const X=mx(s.x),Z=mz(s.y);if(Math.hypot(X-OJO[0],OJO[1],Z-OJO[2])>RA)continue;const q=proy([X,.5,Z]);if(q&&q[0]>0&&q[0]<1&&q[1]>0&&q[1]<1)esc1('● '+s.id,q[0]*w,q[1]*h,'#facc15','800 11px system-ui,sans-serif');}
    for(const a of LAV){if(a.id===cab)continue;const m=modelo(a.mod,a.cat),q=proy([mx(a.x),(a.alt||0)+m.yc*2.6,mz(a.y)]);if(!q)continue;const x=q[0]*w,y=q[1]*h;const c=proy([mx(a.x),(a.alt||0)+m.yc,mz(a.y)]);
      if(c)PUN.push([a,c[0]*w,c[1]*h,m.B/2/c[2]*h]);
      if(x<-40||x>w+40||y<0||y>h||(a.id!==SELI&&q[2]>(a.park?(TACT?450:800):5000)))continue;
      const col=a.yo?'#22d3ee':a.o?V.COL[a.o.k]:'#cbd5e1',t=a.yo?'TÚ':a.v||a.psn;if(a.id===SELI){c2.beginPath();c2.moveTo(x,y+3);c2.lineTo(x-6,y-5);c2.lineTo(x+6,y-5);c2.fillStyle='#22d3ee';c2.fill();}
      esc1(t,x,y-8,col,(a.o||a.yo?'800 12px':'700 10px')+' system-ui,sans-serif');}
  }

  /* ---------- ficha del avión elegido ---------- */
  let FT='';const FZ={final:o=>'En final para la '+o.rwy,sube:o=>'En ascenso, salió por la '+o.rwy};
  function ficha(){
    const s=V.sel;if(s!==ULS){ULS=s;if(s)SELI=idDe(s);}
    const a=LAV.find(x=>x.id===SELI),f=$('simFicha');let h='';
    if(a){let v=0;if(a.o){const b=est3(a.o,TV+.5);v=Math.hypot(b.x-a.x,b.y-a.y)/SC/.5*1.94384;}else if(a.yo)v=a.vel;
      const fase=a.yo?'Tu avión en X-Plane':a.park?`Parqueado en la PSN ${a.psn}${a.sig&&a.sig.t0-TV<DIA?' · sale '+hms(a.sig.t0):''}`:(FZ[a.fase]||V.FASE[a.fase]||(()=>''))(a.o);
      h=`<b>${a.yo?'🎮 Tú':(a.o?V.ICO[a.o.k]+' ':'🅿️ ')+esc(a.v||'PSN '+a.psn)}</b><small>${esc(avDe(a.mod,a.cat).k.split('_').pop())} · cat. ${a.cat}</small><span>${fase}</span>
        <i><em>${Math.round(v)}</em> nudos</i><i><em>${('00'+(Math.round(rumboV(a.hs))||360)).slice(-3)}°</em> rumbo</i><i><em>${a.alt>1?Math.round(a.alt*3.28084/10)*10:0}</em> pies</i>`;}
    else if(SELI&&(C3.m==='seguir'||C3.m==='cabina'))h='<span>Ese avión no está en el aeropuerto a esta hora. Toca otro.</span>';
    if(h!==FT){FT=h;f.innerHTML=h;f.hidden=!h;}}
  const hms=t=>{t=Math.max(0,Math.floor(t));return('0'+Math.floor(t/3600)%24).slice(-2)+':'+('0'+Math.floor(t/60)%60).slice(-2);};
  let ULS=null;
  function elige(a){SELI=a?a.id:null;const o=a&&a.o||null;if(V.sel!==o)V.elige(o);ULS=V.sel;C3.lib=0;C3.oy=0;pide();}
  /* si se pide seguir y no hay avión elegido, toma el que se está moviendo más cerca de la pista */
  function cam3(m){
    if((m==='seguir'||m==='cabina')&&!LAV.some(a=>a.id===SELI)){const a=LAV.find(a=>a.yo)||LAV.find(a=>a.o&&a.fase!=='turno')||LAV.find(a=>a.o)||LAV.find(a=>a.park);if(!a){toast('No hay aviones a esta hora. Mueve la barra de la hora.',true);return;}elige(a);}
    const s=LAV.find(a=>a.id===SELI);if(m==='libre'&&s&&C3.m!=='libre'&&C3.m!=='plano'){C3.tx=mx(s.x);C3.tz=mz(s.y);C3.d=260;C3.yaw=s.hs+Math.PI/2;C3.p=.4;}
    C3.m=m;C3.lib=0;if(m==='cabina')C3.ly=C3.lp=0;const pl=m==='plano';
    document.body.classList.toggle('sim-3d',!pl);caja.classList.toggle('plano',pl);
    caja.querySelectorAll('[data-cam]').forEach(b=>b.classList.toggle('on',b.dataset.cam===m));
    V.dibuja3d(pl?null:dibuja);if(pl)$('simFicha').hidden=true;FT='';$('plLienzo').style.visibility=pl?'':'hidden';pide();}
  let ped=0;function pide(){if(!ped)ped=requestAnimationFrame(()=>{ped=0;if(!V.juega)dibuja(V.T);});}

  /* ---------- gestos ---------- */
  const DE=new Map();let mov=0,pz=null;
  tx.addEventListener('pointerdown',e=>{try{tx.setPointerCapture(e.pointerId);}catch(x){}DE.set(e.pointerId,[e.clientX,e.clientY]);if(DE.size===1)mov=0;pz=null;});
  const gira=(dx,dy)=>{const k=.005;if(C3.m==='seguir'){C3.oy+=dx*k;C3.op=lim(C3.op+dy*k,.03,1.45);}else if(C3.m==='cabina'||C3.m==='torre'){const z=C3.m==='torre'?(C3.zt||38)/60:1;C3.ly-=dx*k*.8*z;C3.lp=lim(C3.lp+dy*k*.8*z,-1.2,.9);C3.lib=1;}else{C3.yaw+=dx*k;C3.p=lim(C3.p+dy*k,.03,1.5);}};
  const zoom=f=>{if(C3.m==='seguir'){const s=LAV.find(a=>a.id===SELI);C3.od=lim((C3.od||(s?modelo(s.mod,s.cat).L*2.4:90))*f,18,2500);}else if(C3.m==='torre')C3.zt=lim((C3.zt||38)*f,4,75);else if(C3.m==='libre')C3.d=lim(C3.d*f,25,9000);};
  tx.addEventListener('pointermove',e=>{const a=DE.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];mov+=Math.abs(dx)+Math.abs(dy);DE.set(e.pointerId,[e.clientX,e.clientY]);
    if(DE.size===1){if(C3.m==='libre'&&!(e.buttons&2)&&!e.shiftKey){const k=C3.d/innerHeight*.85,s=Math.sin(C3.yaw),c=Math.cos(C3.yaw),v=k/Math.max(.35,Math.sin(C3.p));C3.tx=lim(C3.tx-c*dx*k+s*dy*v,-6000,6000);C3.tz=lim(C3.tz-s*dx*k-c*dy*v,-5000,5000);}else gira(dx,dy);}
    else if(DE.size===2){const [p,q]=[...DE.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]),g=Math.atan2(q[1]-p[1],q[0]-p[0]),y=(p[1]+q[1])/2;
      if(pz){zoom(pz.d/d);let r=g-pz.g;while(r>Math.PI)r-=2*Math.PI;while(r<-Math.PI)r+=2*Math.PI;gira(-r/.005,y-pz.y);}pz={d,g,y};}
    pide();});
  const suelta=e=>{const un=DE.size===1;DE.delete(e.pointerId);pz=null;if(e.type!=='pointerup'||!un||mov>9)return;
    let m=null;for(const [a,x,y,r] of PUN){const d=Math.hypot(x-e.clientX,y-e.clientY);if(d<Math.max(26,r)&&(!m||d<m.d))m={a,d};}
    if(m)elige(m.a);else if(C3.m==='libre')elige(null);};
  tx.addEventListener('pointerup',suelta);tx.addEventListener('pointercancel',suelta);tx.addEventListener('contextmenu',e=>e.preventDefault());
  tx.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(lim(e.deltaY,-120,120)*.0016));pide();},{passive:false});
  addEventListener('resize',pide);
  $('simCam').onclick=e=>{const b=e.target.closest('[data-cam]');if(b)cam3(b.dataset.cam);};
  $('plTodo').addEventListener('click',()=>{if(C3.m==='plano')return;Object.assign(C3,{tx:mx(7000),tz:mz(4000),d:4200,yaw:.55,p:.62});SELI=null;V.elige(null);cam3('libre');});

  /* ---------- opciones de la vista, dentro del panel ---------- */
  const sec=document.createElement('div');sec.className='sim-ops';
  sec.innerHTML='<button class="pl-b" id="simFoto">🛰 Foto aérea en el piso</button><small class="lp-note">Arrastra para moverte y con dos dedos (o el botón derecho y la rueda) gira y acércate. Toca un avión para seguirlo. En rojo: calles cerradas por NOTAM y PSN cerradas por un avión vecino.</small>';
  $('plmSel').before(sec);$('simFoto').onclick=()=>foto(!conFoto);
  let YO=null; /* el avión del usuario, que llega de X-Plane */

  if(gl){
    try{monta();}catch(e){LISTO=false;}
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();LISTO=false;});
    cv.addEventListener('webglcontextrestored',()=>{FO=null;monta();if(conFoto)foto(true);pide();});
  }
  if(LISTO){/* al armar el día llega el primer dibujo */cam3('libre');}
  else{cam3('plano');$('simCam').hidden=true;sec.innerHTML='<div class="pl-aviso">Este equipo no puede mostrar la vista 3D (le falta WebGL). La simulación queda en el mapa plano.</div>';}
  return{aviones,est3,parqueo,junto,cerradas,ll,deLL,rumboV,ELEV,C3,cam:cam3,elige,pide,foto,idDe,get lista(){return LAV;},get sel(){return SELI;},set yo(a){YO=a;pide();},get yo(){return YO;},get webgl(){return LISTO;},get puntos(){return PUN;}};
})();
