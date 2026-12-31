/* ===================== v121: PLATAFORMA Y SPOTS (página plataforma/) =====================
   Mapa real con calles de rodaje y SPOT.  Al elegir una PSN dice a qué spot sale, hacia dónde
   queda mirando el avión y por qué calles rueda.  Tres movimientos: salida (PSN -> pista),
   traslado (PSN -> PSN) y llegada (salida de pista -> PSN).
   - PLT: data/plataforma.json (lo arma tools/plataforma.py): sentido de cada spot y asociación
     PSN -> spot PROPUESTA por geometría (s = principales, a = alternos, d = por qué es dudosa).
   - Las correcciones del usuario van en psn_v121_spots {psn:[spots]} y viajan con la copia (CKEYS).
   - La red sale de TAXI (las calles del mapa, con las ediciones del usuario): se parte en los cruces
     y se busca el camino más corto sin giros cerrados ni pasar por una pista. */
if(EN_PLAT)(function(){
  const PLT=/*@plataforma@*/,RG=window.__plReg; /* v132: restricciones, en 45-plataforma-reglas.js */
  const KS='psn_v121_spots',KP='psn_v121_plat';
  const U={izq:[-.8,-.6],der:[.8,.6],arr:[.6,-.8],aba:[-.6,.8]};
  const DIRT={izq:'hacia el noroccidente (cabecera 14)',der:'hacia el suroriente (cabecera 32)',arr:'hacia la pista norte',aba:'hacia la pista sur'};
  const SPID=GEO.spots.map(s=>s.id).filter(i=>PLT.spots[i]);
  const RWYS={'14L':['A1','A2','A3'],'32R':['A9','A10'],'14R':['K1','K2'],'32L':['K7','K8']};
  /* salidas de pista por sentido de aterrizaje; la primera es la que se propone */
  const EXIT={'14L':['A6','A8','A5','A9','A10'],'32R':['A5','A4','A7','A3','A2'],'14R':['K5','K6','K7','K8'],'32L':['K4','K3','K2','K1']};
  let ED={};try{ED=JSON.parse(localStorage.getItem(KS)||'{}')||{};}catch(e){}
  const ST={modo:'sal',psn:null,dest:null,rwy:'14L',rwyL:'14L',exit:'',cerr:['L'],cat:'',elige:null,verSpot:null};
  try{const s=JSON.parse(localStorage.getItem(KP)||'{}');for(const k of ['modo','rwy','rwyL','cerr','cat'])if(s[k])ST[k]=s[k];}catch(e){}
  if(!['sal','tras','lleg','multi','reg'].includes(ST.modo))ST.modo='sal';
  if(PAGINA==='sim'){ST.modo='multi';ST.cerr=['L'];} /* v154: siempre el día completo, sin tocar lo que quedó en Plataforma */
  if(!RWYS[ST.rwy])ST.rwy='14L';if(!RWYS[ST.rwyL])ST.rwyL='14L';if(!Array.isArray(ST.cerr))ST.cerr=['L'];
  const guarda=()=>{if(PAGINA==='sim')return;try{localStorage.setItem(KP,JSON.stringify({modo:ST.modo,rwy:ST.rwy,rwyL:ST.rwyL,cerr:ST.cerr,cat:ST.cat}));}catch(e){}};
  const guardaED=()=>{try{localStorage.setItem(KS,JSON.stringify(ED));__touch();}catch(e){toast('No se pudo guardar en este navegador.',true);}};

  /* ---------- asociación PSN <-> spot ---------- */
  const dato=id=>PLT.psn[id]||{c:'',s:[],a:[]};
  const editada=id=>Array.isArray(ED[id]);
  const princ=id=>editada(id)?ED[id].filter(s=>PLT.spots[s]):dato(id).s;
  const alter=id=>editada(id)?[]:(dato(id).a||[]);
  const duda=id=>editada(id)||(/sin remolque/.test(dato(id).d||'')&&RG.remol(id,'s'))?'':(dato(id).d||'');
  const psnDe=(s,conAlt)=>LISTA.filter(i=>princ(i).includes(s)||(conAlt&&alter(i).includes(s)));
  const LISTA=IDS.filter(i=>PLT.psn[i]&&GEO.pos[i]);

  /* ---------- red de calles ---------- */
  const PISTA=[['14L','32R'],['14R','32L']].map(([a,b])=>{const A=GEO.rw[a],B=GEO.rw[b],l=Math.hypot(B[0]-A[0],B[1]-A[1]);
    return{A,l,u:[(B[0]-A[0])/l,(B[1]-A[1])/l]};});
  const HOLD=90*SC; /* a 90 m del eje de la pista: punto de espera */
  const dPista=(p,k)=>{const r=PISTA[k],x=p[0]-r.A[0],y=p[1]-r.A[1];return x*-r.u[1]+y*r.u[0];};
  let RED=null;
  function cerca(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;let t=q?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q:0;t=Math.max(0,Math.min(1,t));
    const x=a[0]+dx*t,y=a[1]+dy*t;return{t,x,y,d:Math.hypot(p[0]-x,p[1]-y)};}
  function armaRed(){
    const seg=[];
    for(const tw of TAXI){
      const ref=tw.ref||((/^Rodaje (\S+)$/.exec(tw.name||'')||[])[1])||((tw.name&&!/^Plataforma \d+$/.test(tw.name))?tw.name:'');
      for(let i=1;i<tw.pts.length;i++){const a=tw.pts[i-1],b=tw.pts[i];if(a[0]===b[0]&&a[1]===b[1])continue;
        seg.push({a,b,ref,c:[],x1:Math.min(a[0],b[0]),x2:Math.max(a[0],b[0]),y1:Math.min(a[1],b[1]),y2:Math.max(a[1],b[1])});}
    }
    /* cruces, y puntas que llegan a otra calle sin tocarla del todo */
    const T=8;
    for(let i=0;i<seg.length;i++)for(let j=i+1;j<seg.length;j++){
      const p=seg[i],q=seg[j];if(p.x1>q.x2+T||q.x1>p.x2+T||p.y1>q.y2+T||q.y1>p.y2+T)continue;
      const r=[p.b[0]-p.a[0],p.b[1]-p.a[1]],s=[q.b[0]-q.a[0],q.b[1]-q.a[1]],den=r[0]*s[1]-r[1]*s[0];
      if(den){const w=[q.a[0]-p.a[0],q.a[1]-p.a[1]],t=(w[0]*s[1]-w[1]*s[0])/den,u=(w[0]*r[1]-w[1]*r[0])/den;
        if(t>=0&&t<=1&&u>=0&&u<=1){const x=p.a[0]+r[0]*t,y=p.a[1]+r[1]*t;p.c.push([t,x,y]);q.c.push([u,x,y]);continue;}}
      for(const [m,n] of [[p,q],[q,p]])for(const e of [m.a,m.b]){const k=cerca(e,n.a,n.b);if(k.d<=T&&k.t>0&&k.t<1)n.c.push([k.t,e[0],e[1]]);}
    }
    /* corte en el punto de espera de cada pista */
    for(const s of seg)for(let k=0;k<2;k++)for(const h of [HOLD,-HOLD]){
      const a=dPista(s.a,k)-h,b=dPista(s.b,k)-h;if(a*b<0){const t=a/(a-b);s.c.push([t,s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t]);}}
    /* spots y entrada de cada PSN sobre su calle */
    const pega=(p,ref)=>{let m=null;for(const s of seg){if(ref?s.ref!==ref:/^CATAM$/.test(s.ref))continue;const k=cerca(p,s.a,s.b);if(!m||k.d<m.d)m={...k,s};}
      if(!m)return ref?pega(p,''):null;m.s.c.push([m.t,m.x,m.y]);return[m.x,m.y];};
    const spot={},ent={};
    for(const s of GEO.spots)if(PLT.spots[s.id])spot[s.id]=pega([s.x,s.y],PLT.spots[s.id].c);
    for(const id of LISTA){const g=GEO.pos[/^6[5-8]$/.test(id)&&dato(id).c==='C'&&GEO.pos['62']?'62':id];ent[id]=pega([g.x,g.y],dato(id).c);} /* 65 a 68: por el mismo carril de la 62 (AIP) */
    /* nodos y tramos */
    const N=[],idx=new Map(),V=[];
    const nodo=p=>{const x=Math.round(p[0]),y=Math.round(p[1]);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=idx.get((x+i)+','+(y+j));if(k!==undefined)return k;}
      idx.set(x+','+y,N.length);N.push([x,y]);V.push([]);return N.length-1;};
    const E=[];
    for(const s of seg){
      const pts=[[0,...s.a],...s.c,[1,...s.b]].sort((a,b)=>a[0]-b[0]).map(c=>nodo([c[1],c[2]]));
      for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(a===b)continue;
        const l=Math.hypot(N[b][0]-N[a][0],N[b][1]-N[a][1]),mx=[(N[a][0]+N[b][0])/2,(N[a][1]+N[b][1])/2];
        if([0,1].some(k=>Math.abs(dPista(mx,k))<HOLD-3&&proy(mx,k)))continue; /* nunca por la pista */
        for(const [f,t] of [[a,b],[b,a]]){V[f].push(E.length);E.push({f,t,l,ref:s.ref,u:[(N[t][0]-N[f][0])/l,(N[t][1]-N[f][1])/l]});}}
    }
    const nd=o=>{const r={};for(const k in o)if(o[k])r[k]=nodo(o[k]);return r;};
    RED={N,V,E,spot:nd(spot),ent:nd(ent)};
    RED.spotDe=new Map(Object.entries(RED.spot).map(([k,v])=>[v,k]));
    return RED;
  }
  const proy=(p,k)=>{const r=PISTA[k],t=(p[0]-r.A[0])*r.u[0]+(p[1]-r.A[1])*r.u[1];return t>-400&&t<r.l+400;};
  let REFS=null;
  const refsRed=()=>REFS||(REFS=[...new Set(RED.E.map(e=>e.ref).filter(r=>r&&r!=='CATAM'))].sort((a,b)=>a.localeCompare(b,'es',{numeric:true})));
  /* puntos de espera de una pista por las calles dadas; u = sentido hacia la pista (sale) o desde ella */
  function esperas(refs,haciaPista){
    const o=[];
    for(let i=0;i<RED.E.length;i++){const e=RED.E[i];if(!refs.includes(e.ref))continue;
      const k=e.ref[0]==='A'?0:1,a=Math.abs(dPista(RED.N[e.f],k)),b=Math.abs(dPista(RED.N[e.t],k));
      if(haciaPista?(Math.abs(b-HOLD)<4&&a>b):(Math.abs(a-HOLD)<4&&b>a))o.push(i);}
    return o;
  }
  /* camino más corto entre tramos, con el giro como parte del costo; ini = tramos de arranque */
  const MEMO=new Map();
  function camino(ini,fin,k,cx){ /* cx: lo que pesa para ese avión (RG.ctx) */
    const c=ini.join()+'>'+k+'|'+ST.cerr.join()+'|'+(cx?cx.k:'');
    if(!MEMO.has(c)){if(MEMO.size>1500)MEMO.clear();MEMO.set(c,camino0(ini,fin,cx));}
    return MEMO.get(c);
  }
  function camino0(ini,fin,cx){
    const {E,V}=RED,D=new Float64Array(E.length).fill(Infinity),P0=new Int32Array(E.length).fill(-1);
    const cer=new Set(ST.cerr),H=[];
    const mete=(d,i)=>{let k=H.length;H.push([d,i]);while(k){const p=(k-1)>>1;if(H[p][0]<=H[k][0])break;[H[p],H[k]]=[H[k],H[p]];k=p;}};
    const saca=()=>{const r=H[0],u=H.pop();if(H.length){H[0]=u;let k=0;for(;;){let m=k;for(const c of [2*k+1,2*k+2])if(c<H.length&&H[c][0]<H[m][0])m=c;if(m===k)break;[H[m],H[k]]=[H[k],H[m]];k=m;}}return r;};
    const peso=(e,i)=>cer.has(e.ref)?Infinity:e.l*(cx?cx.peso(i>>1):1)*(e.ref==='CATAM'?6:/^C$/.test(e.ref)?1.15:1);
    for(const i of ini){const w=peso(E[i],i);if(w<Infinity&&w<D[i]){D[i]=w;mete(w,i);}}
    while(H.length){
      const [d,i]=saca();if(d>D[i])continue;
      const e=E[i];
      if(fin(e,i)){const r=[];for(let k=i;k>=0;k=P0[k])r.unshift(k);return{t:r,k:d/SC,m:r.reduce((a,k)=>a+E[k].l,0)/SC};}
      for(const j of V[e.t]){const n=E[j],c=e.u[0]*n.u[0]+e.u[1]*n.u[1];
        if(c<-.17)continue; /* más de 100°: un avión no gira ahí */
        const w=d+peso(n,j)+Math.acos(Math.min(1,c))*80;if(w<D[j]){D[j]=w;P0[j]=i;mete(w,j);}}
    }
    return null;
  }
  const desde=(n,u)=>RED.V[n].filter(i=>!u||RED.E[i].u[0]*u[0]+RED.E[i].u[1]*u[1]>.5);
  /* calles en orden; se descartan los pedacitos de cruce (otra calle que solo se atraviesa) */
  const calles=r=>{
    const o=[];
    for(const i of r.t){const e=RED.E[i];if(!e.ref)continue;const u=o[o.length-1];if(u&&u.r===e.ref)u.l+=e.l;else o.push({r:e.ref,l:e.l,p:RED.N[e.f]});}
    for(let hay=true;hay;){hay=false;
      for(let i=0;i<o.length;i++){
        const a=o[i-1],b=o[i+1],entre=a&&b&&a.r===b.r;
        if(o.length>1&&(o[i].l<(/\d/.test(o[i].r)?12:45)||(entre&&o[i].l<200))){
          o.splice(i,1);if(entre){a.l+=b.l;o.splice(i,1);}hay=true;break;}
      }}
    /* entre la C y la B siempre hay un conector (B6 a B10); si se tomó por la curva, se nombra el más cercano */
    const s=[];
    o.forEach((x,i)=>{const a=o[i-1];
      if(a&&((a.r==='C'&&/^[AB]$/.test(x.r))||(x.r==='C'&&/^[AB]$/.test(a.r)))){let m=null;
        for(const tw of TAXI){const c=tw.ref||(tw.name||'').replace('Rodaje ','');if(!/^B([6-9]|10)$/.test(c))continue;
          for(const q of tw.pts){const d=Math.hypot(q[0]-x.p[0],q[1]-x.p[1]);if(!m||d<m.d)m={c,d};}}
        if(m&&m.d<260)s.push(m.c);}
      s.push(x.r);});
    return s;};
  const porSpots=(r,quita)=>{const o=[];for(const i of r.t){const s=RED.spotDe.get(RED.E[i].t);if(s&&s!==quita&&!o.includes(s))o.push(s);}return o;};
  const puntos=r=>r&&r.t.length?[RED.N[RED.E[r.t[0]].f],...r.t.map(i=>RED.N[RED.E[i].t])]:[];
  /* 62 a 68: el tramo entre la calle C y el puesto va por el carril de la plataforma nueva */
  const porCarril=id=>{if(dato(id).c!=='C')return null;const l=OBRA.carril(id),q=RED.N[RED.ent[id]],p=GEO.pos[id];if(!l)return null;const P=[q,...l.slice(1),[p.x,p.y]];let m=0;for(let i=1;i<P.length;i++)m+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return{P,m:m/SC,d:a=>'M'+a.map(v=>v[0].toFixed(1)+' '+v[1].toFixed(1)).join('L')};};
  /* empuje: de la PSN a su calle y, por la calle, hasta el spot */
  function empuje(id,s){
    const p=GEO.pos[id],q=RED.N[RED.ent[id]],b=RED.N[RED.spot[s]],l=Math.hypot(b[0]-q[0],b[1]-q[1]);
    const v=porCarril(id);if(v){const P=[...v.P].reverse();return{d:v.d([...P,b]),m:v.m+l/SC,pts:[...P,b]};}
    const c=l?Math.min(l,80):0,k=l?[q[0]+(b[0]-q[0])*c/l,q[1]+(b[1]-q[1])*c/l]:q;
    return{d:`M${p.x} ${p.y}Q${q[0]} ${q[1]} ${k[0]} ${k[1]}L${b[0]} ${b[1]}`,m:(Math.hypot(q[0]-p.x,q[1]-p.y)+l)/SC,pts:[[p.x,p.y],q,b]};
  }
  const entrada=id=>{const v=porCarril(id);if(v)return{d:v.d(v.P),m:v.m,pts:v.P.slice(1)};const p=GEO.pos[id],q=RED.N[RED.ent[id]];return{d:`M${q[0]} ${q[1]}L${p.x} ${p.y}`,m:Math.hypot(q[0]-p.x,q[1]-p.y)/SC,pts:[[p.x,p.y]]};};

  /* ---------- cálculo del movimiento ---------- */
  function finDe(){
    if(ST.modo==='tras'){const n=RED.ent[ST.dest];return[e=>e.t===n,'n'+n];}
    const h=new Set(esperas(RWYS[ST.rwy],true));return[(e,i)=>h.has(i),ST.rwy];
  }
  const opciones=()=>ST.psn?opcionesDe(ST.psn,...finDe(),ctxDe()):[];
  /* v132: categoría del avión; sin elegir, la mayor que admite la PSN (en traslado, la menor de las dos) */
  /* v147: con una categoría elegida, las listas y el mapa solo ofrecen las PSN que la admiten */
  const cabe=(i,c=ST.cat)=>!c||CATS.indexOf(c)<=CATS.indexOf(P[i].max);
  let AVC=''; /* aviso de la PSN que se soltó por no admitirla */
  const catDe=()=>{const m=[ST.psn,ST.modo==='tras'&&ST.dest].filter(Boolean).map(i=>P[i].max).sort();return ST.cat||m[0]||'C';};
  const remolcado=()=>ST.modo==='tras'&&(!window.__platVarias||__platVarias.C.tr==='rem');
  const ctxDe=()=>RG.ctx(catDe(),remolcado(),[]);
  /* sale rodando por sus medios: solo las F, y solo si se apaga la restricción que exige remolque */
  const auto=id=>/^F/.test(id)&&!RG.remol(id,'s');
  /* v129: suelta, para que «Varias a la vez» la use con cualquier PSN y destino */
  function opcionesDe(id,fin,kf,cx){
    const o=[];
    const lista=[...princ(id).map(s=>[s,0]),...alter(id).map(s=>[s,1])];
    for(const [s,alt] of lista){
      if(RED.spot[s]===undefined)continue;
      const emp=empuje(id,s);let m=null;
      for(const d of PLT.spots[s].d){const r=camino(desde(RED.spot[s],U[d]),fin,kf,cx);if(r&&(!m||r.k<m.r.k))m={r,d};}
      const mal=cx?RG.deSpot(s,cx.cat):[],pas=m?RG.enRuta(m.r,cx):[];
      o.push({s,alt,emp,r:m&&m.r,mal,pas,d:m?m.d:PLT.spots[s].d[0],tot:m?m.r.k+emp.m*2+(alt?250:0)+mal.reduce((a,q)=>a+(q.max?3000:9000),0):Infinity});
    }
    if(!lista.length){const r=camino(desde(RED.ent[id]),fin,kf,cx),p=entrada(id);o.push({s:'',alt:0,emp:p,r,mal:[],pas:RG.enRuta(r,cx),d:'',tot:r?r.m:Infinity});}
    return o.sort((a,b)=>a.tot-b.tot);
  }
  function llegada(){
    if(!ST.psn)return null;
    const n=RED.ent[ST.psn];let m=null;
    for(const x of ST.exit?[ST.exit]:EXIT[ST.rwyL].slice(0,1)){const r=camino(esperas([x],false),e=>e.t===n,'n'+n,ctxDe());if(r)m={x,r,mal:[],pas:RG.enRuta(r,ctxDe())};}
    return m||{x:ST.exit||EXIT[ST.rwyL][0],r:null};
  }

  /* ---------- dibujo en el mapa ---------- */
  const gR=S('g',{id:'g-plat-ruta','pointer-events':'none'},svg);svg.insertBefore(gR,nodesG);
  const gS=S('g',{id:'g-plat-spot'},svg);
  const defs=svg.querySelector('defs');
  for(const [i,c] of [['pl-fl','#06b6d4'],['pl-fe','#f97316']]){
    const m=S('marker',{id:i,viewBox:'0 0 10 10',refX:6,refY:5,markerWidth:3.4,markerHeight:3.4,orient:'auto'},defs);S('path',{d:'M0 1L9 5L0 9z',fill:c},m);}
  const spG={};
  /* nombre corto de cada calle, siempre derecho (como en la imagen): uno por tramo largo */
  const gN=S('g',{id:'g-plat-cal','pointer-events':'none'},svg);svg.insertBefore(gN,gR);
  function pintaCalles(){
    const m={};
    for(const tw of TAXI){const ref=tw.ref||((/^Rodaje (\S+)$/.exec(tw.name||'')||[])[1]);if(!ref||ref==='CATAM')continue;
      let l=0;const c=[0];for(let i=1;i<tw.pts.length;i++){l+=Math.hypot(tw.pts[i][0]-tw.pts[i-1][0],tw.pts[i][1]-tw.pts[i-1][1]);c.push(l);}
      (m[ref]=m[ref]||[]).push({l,c,p:tw.pts});}
    for(const ref in m){m[ref].sort((a,b)=>b.l-a.l);
      m[ref].forEach((t,i)=>{if(i&&t.l<700)return;const n=Math.max(1,Math.round(t.l/1500));
        for(let k=0;k<n;k++){const w=t.l*(k+.5)/n;let j=1;while(j<t.c.length-1&&t.c[j]<w)j++;
          const f=(w-t.c[j-1])/((t.c[j]-t.c[j-1])||1),a=t.p[j-1],b=t.p[j];
          const x=S('text',{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f+13,class:'pl-cal','data-r':ref},gN);x.textContent=ref;}});}
  }
  function pintaSpots(){
    gS.replaceChildren();
    for(const id of SPID){
      const n=RED.N[RED.spot[id]],inf=PLT.spots[id],g=S('g',{class:'pl-spot','data-spot':id,transform:`translate(${n[0]} ${n[1]})`},gS);
      for(const d of inf.d){const a=Math.atan2(U[d][1],U[d][0])*180/Math.PI;S('path',{d:'M20 -9H40V-19L62 0L40 19V9H20z',transform:`rotate(${a})`,class:'pl-fle'},g);}
      S('circle',{r:27,class:'pl-cir'},g);S('circle',{r:46,class:'pl-hit'},g);
      const t=S('text',{y:10,class:'pl-num'},g);t.textContent=id;
      spG[id]=g;
    }
  }
  /* de lejos (teléfono, ruta larga) lo elegido se dibuja más grande para que se alcance a leer */
  let ESC=0;
  function escala(){
    const z=Math.max(1,Math.min(4,.36/cam.k));if(Math.abs(z-ESC)<.02)return;ESC=z;
    svg.style.setProperty('--plz',z.toFixed(2));
    escSpots();
  }
  function escSpots(){for(const id in spG){const c=spG[id].classList,z=c.contains('act')?ESC:c.contains('cand')?Math.min(ESC,1.8):1,n=RED.N[RED.spot[id]];
    spG[id].setAttribute('transform',`translate(${n[0]} ${n[1]})`+(z>1.01?` scale(${z.toFixed(2)})`:''));}}
  const _gc=window.__geoCam;window.__geoCam=function(){_gc();if(RED&&!window.__gesto())escala();};
  const linea=(d,c,m)=>S('path',Object.assign({d,class:c},m?{'marker-end':`url(#${m})`}:{}),gR);
  let CAJA=null;
  function pintaRuta(o,ll){
    const en=new Set(calles((ll&&ll.r)||(o&&o.r)||{t:[]}));gN.querySelectorAll('text').forEach(t=>t.classList.toggle('en',en.has(t.dataset.r)));
    gR.replaceChildren();const pts=[];
    const ruta=r=>{const q=puntos(r);if(q.length<2)return;pts.push(...q);const d=q.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join('');
      linea(d,'pl-ruta0');linea(d,'pl-ruta','pl-fl');linea(d,'pl-anda'); /* v123: sin animación: repintaba todo el mapa sin parar y ahogaba el celular */};
    if(ll){ruta(ll.r);if(ST.psn){const e=entrada(ST.psn);linea(e.d,'pl-ent');pts.push(...e.pts);}}
    if(o){ruta(o.r);const solo=auto(ST.psn)||!o.s;linea(o.emp.d,solo?'pl-ent':'pl-emp',o.s&&!solo?'pl-fe':'');pts.push(...o.emp.pts);
      if(ST.modo==='tras'&&ST.dest&&o.r){const e=entrada(ST.dest);linea(e.d,'pl-ent');pts.push(...e.pts);}}
    CAJA=pts.length?{x1:Math.min(...pts.map(p=>p[0])),y1:Math.min(...pts.map(p=>p[1])),x2:Math.max(...pts.map(p=>p[0])),y2:Math.max(...pts.map(p=>p[1]))}:null;
  }
  const chico=()=>matchMedia('(max-width:899px)').matches;
  /* encuadre propio: deja libre el panel (a la derecha en computador, abajo en teléfono) */
  function encuadra(b,ms){
    if(!b)return;
    const cw=vw(),ch=vh(),r=$('plPanel').getBoundingClientRect(),aba=chico()&&r.width>cw*.6;
    const x2=aba?cw-14:r.left-14,y2=aba?r.top-14:ch-24,x1=14,y1=aba?100:78;
    const aw=Math.max(120,x2-x1),ah=Math.max(110,y2-y1),p=90;
    const k=Math.min(.6,clampK(Math.min(aw/(b.x2-b.x1+2*p),ah/(b.y2-b.y1+2*p))));
    goTo({k,cx:(b.x1+b.x2)/2+(cw/2-(x1+aw/2))/k,cy:(b.y1+b.y2)/2+(ch/2-(y1+ah/2))/k},ms===undefined?(chico()?0:260):ms); /* v123: en teléfono salta directo: un solo dibujo */
  }
  const PLAT={x1:5600,y1:2500,x2:9200,y2:6800};

  /* ---------- panel ---------- */
  const panel=$('plPanel');panel.hidden=false;
  const metros=m=>m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m/10)*10+' m';
  const chSpot=(s,x)=>`<span class="pl-chip${x||''}">${s}</span>`;
  const sel=(id,val,txt,ops)=>`<label class="pl-sel">${txt}<select id="${id}"><option value="">Elige…</option>${ops.map(i=>`<option>${i}</option>`).join('')}</select></label>`;
  const ordPsn=[...LISTA].sort((a,b)=>a.localeCompare(b,'es',{numeric:true})),quepan=()=>ordPsn.filter(i=>cabe(i));
  let OPS=[],ACT=null,LLE=null;
  function calcula(){
    OPS=[];ACT=null;LLE=null;
    if(ST.modo==='lleg'){LLE=llegada();}
    else if(ST.psn&&(ST.modo==='sal'||(ST.dest&&ST.dest!==ST.psn))){OPS=opciones();ACT=OPS.find(o=>o.s===ST.elige)||OPS[0]||null;}
  }
  /* v135: aviso de ingreso remolcado de la PSN tocada (la de destino en un traslado) */
  const resHtml=()=>{const id=ST.modo==='tras'&&ST.dest||ST.psn;return(id&&!ST.verSpot?(propiosHtml()||INGR.html(id,ST.cat,null,remolcado())).replace(/🚜 /g,`🚜 PSN ${id}: `):'')+(id&&!ST.verSpot&&ST.modo!=='tras'?RG.pistaCerrada(ST.modo==='lleg'?ST.rwyL:ST.rwy):'')+(id&&!ST.verSpot?RG.psnAviso([ST.psn,ST.modo==='tras'?ST.dest:'']):'')+(id&&!ST.verSpot?cambioHtml():'')+resHtml0();};
  /* v148: un traslado por propios medios que en alguna parte solo se permite con remolque: qué lo impide y su fuente */
  function propiosHtml(){
    if(ST.modo!=='tras'||remolcado()||!ST.psn||!ST.dest||ST.psn===ST.dest)return '';
    const sal=RG.remol(ST.psn,'s'),l=[];
    if(sal)l.push(`La PSN ${ST.psn} sale con remolque.${sal.n?' '+esc(sal.n):''} <small>${RG.fuente(sal)}</small>`);
    for(const x of INGR.de(ST.dest,catDe()))if(x.n===0||(x.n===1&&x.ya))l.push(`PSN ${ST.dest}: ${esc(x.t)} <small>${x.f}</small>`);
    for(const p of ACT?ACT.pas:[])if(p.r.k==='calle'&&!p.r.max)l.push(`${esc(RG.frase(p.r))} <small>${RG.fuente(p.r)}</small>`);
    return l.length?`<div class="pl-aviso pl-prop">⛔ <b>Este traslado no se puede hacer completo por sus propios medios.</b><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul><button class="pl-b" data-tr="rem">Cambiar a remolcado</button></div>`:'';}
  /* v142: el mismo movimiento con lo vigente en otra franja: null = todavía no hay movimiento; r null = sin ruta */
  function mide(X){return RG.con(X,()=>{
    if(!ST.psn||ST.verSpot||(ST.modo==='tras'&&(!ST.dest||ST.dest===ST.psn)))return null;
    let o;if(ST.modo==='lleg')o=llegada();else{const l=opciones();o=l.find(x=>x.s===ST.elige)||l[0];}
    if(!o)return null;const rw=ST.modo==='lleg'?ST.rwyL:ST.modo==='sal'?ST.rwy:'';
    return{m:o.r?o.r.m+(ST.modo==='lleg'?entrada(ST.psn).m:ST.modo==='tras'?entrada(ST.dest).m:0):null,c:o.r?calles(o.r).join(' · '):'',s:o.s||'',pis:!!rw&&RG.pistaNo(rw),
      psn:X?X.psn.some(x=>x.efecto==='cerrada'&&(x.ref===ST.psn||(ST.modo==='tras'&&x.ref===ST.dest))):false,mal:o.mal.some(r=>(r.f==='notam'||r.f==='oper')&&!r.max)};});}
  function cambioHtml(){
    if(!RG.VN.on)return '<div class="pl-aviso">⚠️ <b>Sin NOTAM.</b> Esta ruta no tiene en cuenta lo que esté cerrado o limitado por NOTAM.</div>';
    const a=mide(RG.X),b=mide(null);if(!a||!b||a.m===null||b.m===null||(a.c===b.c&&a.s===b.s))return '';
    return `<div class="pl-aviso">📌 <b>Los NOTAM cambian esta ruta:</b> ${metros(a.m)} en vez de ${metros(b.m)}. Sin NOTAM iría${b.s!==a.s?' por el spot '+b.s:''} por ${b.c}.</div>`;}
  function resHtml0(){
    if(ST.verSpot)return spotHtml(ST.verSpot);
    if(!ST.psn)return `<p class="pl-vacio">👆 Toca una PSN en el mapa para ver su spot y su ruta, o toca un spot amarillo para ver qué PSN lo usan.</p>`;
    if(ST.modo==='tras'&&!ST.dest)return `<p class="pl-vacio">Sale de la <b>PSN ${ST.psn}</b>. Ahora toca la PSN de destino.</p>`;
    if(ST.modo==='lleg'){
      if(!LLE||!LLE.r)return `<div class="pl-aviso">No hay ruta desde ${LLE?LLE.x:'esa salida'} hasta la PSN ${ST.psn} con las calles que están abiertas.${RG.cierres()}</div>`;
      const c=calles(LLE.r),t=LLE.r.m+entrada(ST.psn).m;
      return `<div class="pl-res"><div class="pl-tit">Pista ${ST.rwyL} → PSN ${ST.psn}</div>
        <ol class="pl-pasos"><li><i>1</i><span>Aterriza por la <b>${ST.rwyL}</b> y deja la pista por <b>${LLE.x}</b>.</span></li>
        <li><i>2</i><span>Rueda por <b>${c.join(' · ')||'la calle de acceso'}</b>.</span></li>
        <li><i>3</i><span>Entra a la <b>PSN ${ST.psn}</b>.</span></li></ol>
        <div class="pl-cif"><span><b>${metros(t)}</b> rodando</span></div><div id="plDur"></div></div>${limHtml({psn:ST.psn,llega:1,r:LLE.r},LLE)}`;
    }
    if(!ACT)return '';
    const o=ACT,id=ST.psn,des=ST.modo==='sal'?'Pista '+ST.rwy:'PSN '+ST.dest,solo=auto(id);
    let h=`<div class="pl-res"><div class="pl-tit">PSN ${id} → ${o.s?'Spot '+chSpot(o.s)+' → ':''}${des}</div>`;
    if(!o.r)h+=`<div class="pl-aviso">Desde ${o.s?'el spot '+o.s:'aquí'} no hay ruta con las calles que están abiertas.${RG.cierres()}</div>`;
    else{
      const c=calles(o.r),ps=porSpots(o.r,o.s),pas=[];
      const rem=remolcado(),mot=ST.modo==='tras'&&!rem&&!solo;
      if(o.s)pas.push(`${rem?'El tractor lo lleva':solo?'Sale rodando':'Retrocede con remolque'} hasta el <b>spot ${o.s}</b>, sobre la calle <b>${PLT.spots[o.s].c}</b> (${metros(o.emp.m)}), y queda mirando <b>${DIRT[o.d]}</b>.${mot?' Ahí enciende motores y suelta el tractor.':''}`);
      else pas.push(`Sale a la calle de rodaje (${metros(o.emp.m)}). No tiene spot asociado.`);
      pas.push(`${rem?'Va remolcado':'Rueda'} por <b>${c.join(' · ')||'la calle de acceso'}</b>${ps.length?`. En el camino pasa por ${ps.length>1?'los spots':'el spot'} ${ps.join(', ')}`:''}.`);
      const cel=calles(o.r).filter(x=>RWYS[ST.rwy].includes(x)).pop();
      pas.push(ST.modo==='sal'?`Llega al punto de espera de la pista <b>${ST.rwy}</b>${cel?' por <b>'+cel+'</b>':''}.`:`Entra a la <b>PSN ${ST.dest}</b>.`);
      const t=o.r.m+(ST.modo==='tras'?entrada(ST.dest).m:0);
      h+=`<ol class="pl-pasos">${pas.map((p,i)=>`<li><i>${i+1}</i><span>${p}</span></li>`).join('')}</ol>
        <div class="pl-cif"><span><b>${metros(t)}</b> ${rem?'con remolque':'rodando'}</span></div><div id="plDur"></div>`;
    }
    h+='</div>';if(o.r)h+=limHtml({psn:id,dest:ST.modo==='tras'?ST.dest:null,spot:o.s,r:o.r},o);
    const sp=opsCat();
    if(sp.length>1)h+=`<div class="pl-sub">Spots de la PSN ${id}</div><div class="pl-ops">${sp.map((x,i)=>`<button data-op="${x.s}" class="${x===o?'on':''}">${chSpot(x.s)}<span><b>${i?(x.alt?'Alterno':'Otra opción'):'Recomendado'}${x.mal.length?' · ⛔ '+(x.mal[0].max?'solo hasta cat. '+x.mal[0].max:'cerrado'):''}</b><small>${flechas([x.d])} ${x.r?metros(x.r.m)+' rodando':'sin ruta'} · ${metros(x.emp.m)} ${solo?'hasta el spot':'de empuje'}</small></span></button>`).join('')}</div>`;
    if(duda(id))h+=`<div class="pl-aviso"><b>Asociación dudosa.</b> ${duda(id)}</div>`;
    if(editada(id))h+=`<div class="pl-ok">✏️ Spots corregidos por ti.</div>`;
    if(o.s){const v=psnDe(o.s).filter(x=>x!==id&&cabe(x));if(v.length)h+=`<div class="pl-sub">También usan el spot ${o.s}</div><div class="pl-psns">${v.map(x=>`<button data-psn="${x}">${x}</button>`).join('')}</div><small class="lp-note">Si dos de estas salen a la vez, una espera: el spot es de un solo avión.</small>`;}
    return h;
  }
  /* v132: restricciones del movimiento. Arriba lo que no se cumple; debajo lo que hay que tener en cuenta */
  function limHtml(mv,o){
    const cat=catDe(),av=RG.avisos({...mv,cat}),no=[mv.psn,mv.dest].filter(i=>i&&ST.cat&&CATS.indexOf(ST.cat)>CATS.indexOf(P[i].max)),li=(q,x)=>`<li><span>${esc(RG.frase(q))}${x?' <b>'+x+'</b>':''}${q.n&&q.k!=='nota'?` <i>${esc(q.n)}</i>`:''}</span><small>${RG.fuente(q)}</small></li>`;
    const m=[...no.map(i=>`<li><span>La PSN ${i} admite hasta categoría ${P[i].max}.</span></li>`),...o.mal.map(q=>li(q,q.max?'Tu avión es '+cat+'.':'')),...o.pas.map(p=>li(p.r,mv.dest&&remolcado()?`Pasa remolcado ${metros(p.m)}.`:`Tendría que pasar remolcado ${metros(p.m)}.`))];
    return `<div class="pl-lim"><div class="pl-sub">🚧 Restricciones para categoría ${cat}</div>${m.length?`<ul class="mal">${m.join('')}</ul>`:'<p class="plr-nota">✓ La ruta cumple los límites de calles y spot.</p>'}${av.length?`<details${m.length?'':' open'}><summary>Ten en cuenta (${av.length})</summary><ul>${av.map(q=>li(q)).join('')}</ul></details>`:''}</div>`;
  }
  const opsCat=()=>OPS.filter(x=>x===ACT||!ST.cat||!x.mal.some(r=>r.max)); /* v147: sin los spots que no admiten la categoría */
  const flechas=ds=>ds.map(d=>({izq:'↖',der:'↘',arr:'↗',aba:'↙'})[d]||'').join(' ');
  function spotHtml(s){
    const i=PLT.spots[s],to=psnDe(s),v=to.filter(x=>cabe(x)),al=psnDe(s,true).filter(x=>!to.includes(x)&&cabe(x));
    const l=a=>`<div class="pl-psns">${a.map(x=>`<button data-psn="${x}" class="${duda(x)?'dud':''}">${x}</button>`).join('')}</div>`;
    return `<div class="pl-res"><div class="pl-tit">Spot ${chSpot(s)} · calle ${i.c}</div><p>El avión queda mirando <b>${i.d.map(d=>DIRT[d]).join('</b> o <b>')}</b>.</p>
      ${v.length?`<div class="pl-sub">PSN que salen a este spot</div>${l(v)}`:to.length?`<p>Ninguna de sus PSN admite categoría ${ST.cat}.</p>`:'<p>No tiene PSN asociadas. Puedes agregarlo a una PSN en «Corregir los spots».</p>'}
      ${al.length?`<div class="pl-sub">Como alterno</div>${l(al)}`:''}
      ${i.img?'':'<div class="pl-aviso">Este spot está en el listado de coordenadas, pero no sale en la imagen. El sentido de la flecha es supuesto.</div>'}
      <button class="pl-b" data-volver>← Volver</button></div>`;
  }
  function tablaHtml(){
    return `<table class="pl-tab"><thead><tr><th>PSN</th><th>Spots</th><th>Alternos</th></tr></thead><tbody>${quepan().map(i=>`<tr class="${duda(i)?'dud':''}"><td><button data-psn="${i}">${i}</button></td><td>${princ(i).join(', ')||'—'}${editada(i)?' ✏️':''}</td><td>${alter(i).join(', ')||'—'}</td></tr>`).join('')}</tbody></table>`;
  }
  let modoAnt='';
  function pinta(encuadrar){
    RG.leeNotam(); /* v134 */
    const multi=ST.modo==='multi'; /* v129: varias operaciones a la vez (48-plataforma-varias.js) */
    const reg=ST.modo==='reg'; /* v132: editor de restricciones (45-plataforma-reglas.js) */
    document.body.classList.toggle('pl-multi',multi);
    for(const i of ['plForm','plRes'])$(i).hidden=multi||reg;$('plSim').hidden=$('plMulti').hidden=!multi;$('plReg').hidden=!reg;
    $('plTabSec').hidden=$('plCerrSec').hidden=$('plNota').hidden=reg;if(reg)RG.pinta();
    if(multi||reg){ST.psn=ST.dest=ST.verSpot=ST.elige=null;}
    calcula();if(window.__platNot)__platNot.pinta();
    document.querySelectorAll('#plModo button').forEach(b=>b.classList.toggle('on',b.dataset.m===ST.modo));
    const pon=(id,h)=>{const e=$(id);if(e.__h!==h){e.__h=h;e.innerHTML=h;}}; /* v123: solo se rehace lo que cambió */
    const seg=()=>`<div class="pl-seg" role="group" aria-label="Pista">${Object.keys(RWYS).map(r=>`<button data-rwy="${r}" >${r}</button>`).join('')}</div>`;
    const fcat=`<label class="pl-sel">Categoría del avión<select id="plCat"><option value="">La mayor que admite la PSN</option>${['B','C','D','E','F'].map(c=>`<option value="${c}">${c}</option>`).join('')}</select></label>${ST.cat?`<small class="lp-note">Solo salen las ${quepan().length} PSN que admiten categoría ${ST.cat}.</small>`:''}${AVC}`;
    if(!reg)pon('plForm',fcat+(ST.modo==='sal'?sel('plPsn',ST.psn,'Sale de la PSN',quepan())+`<div class="pl-lab">Despega por la pista</div>`+seg(ST.rwy)
      :ST.modo==='tras'?`<div class="pl-dos">${sel('plPsn',ST.psn,'De la PSN',quepan())}<button id="plCamb" title="Intercambiar" aria-label="Intercambiar origen y destino">⇄</button>${sel('plDest',ST.dest,'A la PSN',quepan())}</div><div class="pl-lab">El traslado va</div><div class="pl-seg pl-seg2" role="group" aria-label="El traslado va"><button data-tr="rem">🚜 Remolcado</button><button data-tr="rod">✈️ Por sus propios medios</button></div>`
      :`<div class="pl-lab">Aterriza por la pista</div>`+seg(ST.rwyL)+`<div class="pl-dos"><label class="pl-sel">Deja la pista por<select id="plExit">${EXIT[ST.rwyL].map((x,i)=>`<option value="${x}">${x}${i?'':' (propuesta)'}</option>`).join('')}</select></label>${sel('plPsn',ST.psn,'Llega a la PSN',quepan())}</div>`));
    const val=(id,v)=>{const e=$(id);if(e&&e.value!==(v||''))e.value=v||'';};
    val('plPsn',ST.psn);val('plCat',ST.cat);val('plDest',ST.dest);val('plExit',ST.exit||EXIT[ST.rwyL][0]);
    document.querySelectorAll('#plForm [data-rwy]').forEach(b=>b.classList.toggle('on',b.dataset.rwy===(ST.modo==='lleg'?ST.rwyL:ST.rwy)));
    document.querySelectorAll('#plForm [data-tr]').forEach(b=>{const s=(b.dataset.tr==='rem')===remolcado();b.classList.toggle('on',s);b.setAttribute('aria-pressed',s);});
    pon('plRes',resHtml());
    $('plEdSec').hidden=!ST.psn;
    if(ST.psn){$('plEdTit').textContent='✏️ Corregir los spots de la PSN '+ST.psn;const p=princ(ST.psn);
      if($('plEdSec').open)pon('plEd',SPID.map(s=>`<button data-ed="${s}" class="${p.includes(s)?'on':''}" aria-pressed="${p.includes(s)}">${s}</button>`).join(''));
      $('plEdQuita').hidden=!editada(ST.psn);}
    if($('plCerrSec').open)pon('plCerr',refsRed().map(r=>`<button data-cerr="${r}" class="${ST.cerr.includes(r)?'on':''}" aria-pressed="${ST.cerr.includes(r)}">${r}</button>`).join(''));
    $('plCerrTit').textContent='🚧 Calles cerradas'+(ST.cerr.length?': '+ST.cerr.join(', '):'');
    if($('plTabSec').open)$('plTab').innerHTML=tablaHtml();
    pintaRuta(ST.verSpot?null:ACT,ST.verSpot?null:LLE);marca();
    if(reg)pintaReg();
    if(encuadrar)encuadra(multi||(reg&&!CAJA)?PLAT:CAJA);
    if(modoAnt!==ST.modo){modoAnt=ST.modo;$('plBody').scrollTop=0;try{leyPinta();}catch(e){}}
    if(window.__platTiempos)__platTiempos.pinta(ACT,LLE);
    if(window.__platVarias)__platVarias.sinc();
  }
  /* v132: en el mapa, lo que toca la restricción elegida */
  function pintaReg(){
    const v=RG.vista();CAJA=null;VR=v;marca();if(!v)return;const q=[];
    for(const u of v.e){const e=RED.E[2*u],a=RED.N[e.f],b=RED.N[e.t];q.push(a,b);linea(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`,'pl-lim-c');}
    for(const s of v.s)if(RED.spot[s]!==undefined)q.push(RED.N[RED.spot[s]]);for(const i of v.p)if(GEO.pos[i])q.push([GEO.pos[i].x,GEO.pos[i].y]);
    if(q.length)CAJA={x1:Math.min(...q.map(p=>p[0]))-150,y1:Math.min(...q.map(p=>p[1]))-150,x2:Math.max(...q.map(p=>p[0]))+150,y2:Math.max(...q.map(p=>p[1]))+150};
  }
  let VR=null;
  function marca(){
    const vr=ST.modo==='reg'?VR:null;
    const act=ST.verSpot||(ACT&&ACT.s)||'',cand=new Set(vr?vr.s:ST.verSpot?[]:opsCat().map(o=>o.s));
    const hay=!!(act||cand.size);
    for(const s in spG){spG[s].classList.toggle('act',s===act);spG[s].classList.toggle('cand',cand.has(s)&&s!==act);spG[s].classList.toggle('ten',hay&&s!==act&&!cand.has(s));}
    escSpots();if(gS.lastChild!==spG[act]&&spG[act])gS.append(spG[act]);
    const usa=vr&&vr.p.length?new Set(vr.p):ST.verSpot?new Set(psnDe(ST.verSpot)):null;
    for(const id in nodes){const c=nodes[id].g.classList;
      c.toggle('pl-ori',!ST.verSpot&&id===ST.psn);c.toggle('pl-des',!ST.verSpot&&ST.modo==='tras'&&id===ST.dest);c.toggle('pl-usa',!!usa&&usa.has(id));
      c.toggle('pl-ten',(!!ST.cat&&!vr&&ST.modo!=='multi'&&PLT.psn[id]&&!cabe(id))||(usa?!usa.has(id):!!ST.psn&&id!==ST.psn&&!(ST.modo==='tras'&&id===ST.dest)));}
  }
  const _rmP=renderMap;renderMap=function(){_rmP();if(RED)marca();};

  const noCabe=ids=>`La PSN ${ids.join(' y la ')} no admite${ids.length>1?'n':''} categoría ${ST.cat} (${ids.map(i=>'hasta '+P[i].max).join(' y ')}).`;
  function ponCat(c){ /* si la PSN elegida no admite la categoría, se suelta y se avisa */
    ST.cat=c;ST.elige=null;const f=[ST.psn,ST.dest].filter(i=>i&&!cabe(i));
    if(ST.psn&&!cabe(ST.psn))ST.psn=null;if(ST.dest&&!cabe(ST.dest))ST.dest=null;
    AVC=f.length?`<div class="pl-aviso">⚠️ ${noCabe(f)} Elige otra.</div>`:'';
  }
  function ponPsn(id,comoDest){
    if(id&&!cabe(id)){toast(noCabe([id])+' Cambia la categoría o elige otra.',true);return;}
    AVC='';
    ST.verSpot=null;ST.elige=null;
    if(comoDest){ST.dest=id;if(ST.psn===id)ST.psn=null;}else{ST.psn=id;if(ST.dest===id)ST.dest=null;}
    pinta(true);
  }
  /* tocar una PSN: en traslado, la primera es el origen y la siguiente el destino */
  handleNodeTap=function(id){
    if(!PLT.psn[id])return;
    if(ST.modo==='reg'){RG.filtra('p',id);pinta(false);return;}
    if(chico())panel.classList.remove('min');
    ponPsn(id,ST.modo==='tras'&&!!ST.psn&&id!==ST.psn&&!ST.verSpot);
  };
  function ponSpot(s){if(ST.modo==='multi')return;if(ST.modo==='reg'){RG.filtra('s',s);pinta(false);return;}ST.verSpot=s;if(chico())panel.classList.remove('min');pinta(false);
    const v=psnDe(s),n=RED.N[RED.spot[s]],ps=[n,...v.map(i=>[GEO.pos[i].x,GEO.pos[i].y])];
    encuadra({x1:Math.min(...ps.map(p=>p[0])),y1:Math.min(...ps.map(p=>p[1])),x2:Math.max(...ps.map(p=>p[0])),y2:Math.max(...ps.map(p=>p[1]))});}
  /* el mapa captura el puntero: el toque en un spot se reconoce aquí, sin arrastre */
  let toque=null;
  svg.addEventListener('pointerdown',e=>{const t=e.target.closest&&e.target.closest('.pl-spot');toque=t&&!toque?{s:t.dataset.spot,x:e.clientX,y:e.clientY,p:e.pointerId}:null;});
  svg.addEventListener('pointerup',e=>{const t=toque;toque=null;if(t&&t.p===e.pointerId&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<8)ponSpot(t.s);});
  svg.addEventListener('pointercancel',()=>{toque=null;});

  $('plModo').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;ST.modo=b.dataset.m;ST.verSpot=null;ST.elige=null;guarda();if(chico())panel.classList.remove('min');pinta(true);});
  $('plForm').addEventListener('change',e=>{const v=e.target.value;
    if(e.target.id==='plExit'){ST.exit=v;pinta(true);}
    else if(e.target.id==='plCat'){ponCat(v);guarda();pinta(true);}
    else ponPsn(v||null,e.target.id==='plDest');});
  $('plForm').addEventListener('click',e=>{
    if(e.target.closest('#plCamb')){[ST.psn,ST.dest]=[ST.dest,ST.psn];ST.elige=null;ST.verSpot=null;pinta(true);return;}
    const b=e.target.closest('[data-rwy]');if(!b)return;
    if(ST.modo==='lleg'){ST.rwyL=b.dataset.rwy;ST.exit='';}else{ST.rwy=b.dataset.rwy;ST.elige=null;}
    ST.verSpot=null;guarda();pinta(true);});
  panel.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;const d=t.dataset;
    if(d.tr){if(__platVarias.C.tr!==d.tr){__platVarias.cambia('tr',d.tr);ST.elige=null;pinta(true);}return;}
    if(d.op!==undefined){ST.elige=d.op;pinta(true);}
    else if(d.psn){if(ST.modo==='lleg'||ST.modo==='sal')ponPsn(d.psn);else{ST.dest=null;ponPsn(d.psn);}$('plBody').scrollTop=0;}
    else if('volver' in d){ST.verSpot=null;pinta(true);}
    else if(d.ed){const id=ST.psn,p=[...princ(id)],k=p.indexOf(d.ed);if(k<0)p.push(d.ed);else p.splice(k,1);ED[id]=p;ST.elige=null;guardaED();pinta(false);}
    else if(d.cerr){const k=ST.cerr.indexOf(d.cerr);if(k<0)ST.cerr.push(d.cerr);else ST.cerr.splice(k,1);guarda();pinta(false);}
  });
  $('plEdQuita').onclick=()=>{delete ED[ST.psn];ST.elige=null;guardaED();pinta(false);};
  for(const i of ['plEdSec','plCerrSec'])$(i).addEventListener('toggle',()=>{if($(i).open)pinta(false);});
  $('plTabSec').addEventListener('toggle',()=>{if($('plTabSec').open)$('plTab').innerHTML=tablaHtml();});
  $('plCsv').onclick=()=>{
    const f=[['PSN','Calle','Spots','Alternos','Corregida','Observacion'],...ordPsn.map(i=>[i,dato(i).c,princ(i).join(' '),alter(i).join(' '),editada(i)?'si':'',duda(i)])];
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+f.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    a.download='psn_spots.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
  $('plMin').onclick=()=>panel.classList.toggle('min');
  $('plTodo').onclick=()=>{ST.psn=ST.dest=ST.verSpot=ST.elige=null;pinta(false);encuadra(PLAT);};

  LAY.ocu=false;try{applyLayers();render();}catch(e){} /* la foto de ocupación no va en esta página */
  armaRed();RG.prepara(RED,LISTA);pintaSpots();pintaCalles();pinta(false);
  setTimeout(()=>encuadra(PLAT,0),500);
  /* para las pruebas y la consola */
  window.__plat={ST,PLT,mide,metros,
    /* v129: lo que usa 48-plataforma-varias.js */
    motor:{cabe,calles,RWYS,EXIT,U,LISTA:ordPsn,princ,duda,esperas,camino,opcionesDe,entrada,auto,catDe,encuadra,chico,ED:()=>ED,dPista},
    get red(){return RED;},pinta,opciones:(id,rwy)=>{ST.modo='sal';ST.psn=id;ST.rwy=rwy||ST.rwy;ST.elige=null;ST.verSpot=null;pinta(false);return OPS.map(o=>({s:o.s,d:o.d,alt:o.alt,emp:Math.round(o.emp.m),m:o.r?Math.round(o.r.m):null,c:o.r?calles(o.r):[]}));},
    ruta:()=>({act:ACT&&ACT.s,m:ACT&&ACT.r?ACT.r.m:LLE&&LLE.r?LLE.r.m:null,c:ACT&&ACT.r?calles(ACT.r):LLE&&LLE.r?calles(LLE.r):[]})};
})();
