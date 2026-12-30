/* ===================== v129: VARIAS OPERACIONES A LA VEZ (Plataforma, pestaña «🔀 Varias») =====================
   Simula el día completo: cada llegada, salida y traslado rueda por la ruta que calcula 45-plataforma.js.
   - Operación (`O`): k = 'L' llegada | 'S' salida | 'T' traslado, t = segundo del día en que empieza.
   - `arma()` le pone horas a cada una; `reserva` guarda quién pasa por cada nodo y tramo de la red y a
     qué hora, y de ahí salen las coincidencias. Con «Esperan su turno», la salida espera en su PSN y la
     llegada en la salida de pista hasta que su ruta quede libre; sin esperas, solo se anotan.
   - Las pistas se reparten con una separación mínima; los que esperan para despegar hacen cola.
   - Los aviones se pintan en un canvas ENCIMA del mapa (#plLienzo). No los pases al SVG: cada cuadro
     redibujaría el mapa entero y en celular se ahoga (ver v123). */
if(EN_PLAT)(function(){
  const M=__plat.motor,ST=__plat.ST,PLT=__plat.PLT,RG=window.__plReg,red=()=>__plat.red;
  const KC=PAGINA==='sim'?'psn_v154_sim':'psn_v125_sim',KO='psn_v125_ops',DIA=86400;
  const COL={L:'#22c55e',S:'#f97316',T:'#a855f7'},ICO={L:'🛬',S:'🛫',T:'🔁'},NOM={L:'Llegada',S:'Salida',T:'Traslado'};
  const HOLG=15,COLA=70*SC,ROLL=55,TOPE=1800; /* s entre dos aviones por un punto; m entre los de la cola; s en pista; espera máxima */
  const C={src:'banco',pis:'uso',dir:'14',lle:'amb',sal:'amb',esp:true,v:15,emp:5,sep:90,x:PAGINA==='sim'?1:30,
    vt:8,tr:'rem',con:5,len:10}; /* v132: nudos remolcado, traslado remolcado o rodando ('rod'), min para enganchar el tractor, % más lento en hora pico */
  try{const s=JSON.parse(localStorage.getItem(KC)||'{}');for(const k in C)if(typeof s[k]===typeof C[k])C[k]=s[k];}catch(e){}
  if(!['banco','real','mias'].includes(C.src))C.src='banco';
  let MIAS=[];try{MIAS=JSON.parse(localStorage.getItem(KO)||'[]');}catch(e){}
  if(!Array.isArray(MIAS))MIAS=[];
  MIAS=MIAS.filter(o=>o&&COL[o.k]&&M.LISTA.includes(o.psn)&&o.t>=0&&o.t<DIA);
  const guardaC=()=>{try{localStorage.setItem(KC,JSON.stringify(C));}catch(e){}};
  const guardaO=()=>{try{localStorage.setItem(KO,JSON.stringify(MIAS));__touch();}catch(e){toast('No se pudo guardar en este navegador.',true);}};
  const dos=n=>('0'+n).slice(-2);
  const hms=(t,seg)=>{t=Math.max(0,Math.min(DIA-1,Math.floor(t)));return dos(Math.floor(t/3600))+':'+dos(Math.floor(t/60)%60)+(seg?':'+dos(t%60):'');};
  const dura=s=>s<60?Math.round(s)+' s':Math.floor(s/60)+' min'+(Math.round(s%60)?' '+Math.round(s%60)+' s':'');
  const PIS=(q,d)=>({'14':{n:'14L',s:'14R'},'32':{n:'32R',s:'32L'}})[d||C.dir][q];
  const pistasDe=(q,d)=>{const l=q==='amb'?[PIS('n',d),PIS('s',d)]:[PIS(q,d)],a=l.filter(w=>!RG.pistaNo(w));return a.length?a:l;}; /* v142: la cerrada por NOTAM a esa hora no se usa, si hay otra */

  /* v172: con vuelos reales, la pista en que se vio a ese avión; si no se vio, el sentido que llevaban los demás a esa hora o el del viento */
  const pistasOp=o=>{const q=o.k==='L'?C.lle:C.sal;if(C.src!=='real'||C.pis!=='uso'||!REAL.t0||o.mia)return pistasDe(q);
    const t=REAL.t0+o.t,w=FUE.pista(o.est&&o.est.mat,t,o.k);if(w){o.vista=1;return[w];}
    const s=FUE.sentido(t);return pistasDe('amb',s&&s.d);};

  /* ---------- de dónde salen los vuelos ---------- */
  let ESTS=[],L3=null; /* v154: L3 = quien dibuja en 3D (53-simulador.js) */
  let OPS=[],FUERA=0,OCUP={}, /* OCUP: a qué horas está ocupada cada PSN */REAL={dia:'',dias:[],stays:null};
  const deEstancias=(L,m)=>{const o=[],T1=new Map(); /* v155: el primer tramo de los que se remolcan a otra PSN */
    for(const s of L){
      if(!PLT.psn[s.psn]||!M.LISTA.includes(s.psn)){FUERA++;continue;}
      let {ll,sa,vl,vs}=m(s),tras=null;const tk=(s.mat||s.vuelo)+'|'+s.tIn+'|'+s.tOut;
      if(s.tramo===1){sa=s.tw?s.tw-REAL.t0:null;T1.set(tk,s);}
      else if(s.tramo===2){tras=T1.get(tk)||null;if(tras&&tras.psn===s.psn)tras=null;ll=s.tw?s.tw-REAL.t0:null;}
      const b={psn:s.psn,mod:s.modelo,cat:s.cat,est:s};
      s.__s=[ll==null?0:ll+600,sa==null?DIA:sa,vl||'',vs||''];ESTS.push(s); /* v154: la estancia, para dibujar los parqueados en 3D */
      (OCUP[s.psn]=OCUP[s.psn]||[]).push([ll==null?0:ll+600,sa==null?DIA:sa]);
      if(s.tramo===2){if(tras&&ll>=0&&ll<DIA)o.push({...b,k:'T',psn:tras.psn,dest:s.psn,desde:tras,v:vl||vs,t:ll});}
      else if(ll!=null&&ll>=0&&ll<DIA)o.push({...b,k:'L',v:vl,t:ll});
      if(s.tramo!==1&&sa!=null&&sa>=0&&sa<DIA)o.push({...b,k:'S',v:vs,t:sa});
      s.__ll=ll;
    }
    /* v172: de una salida real sin llegada conocida no se sabe desde cuándo está el avión. Antes quedaba parqueado desde la medianoche,
       y en una misma PSN se juntaban varios: ahora entra cuando se va el que estaba antes */
    if(C.src==='real'){const Q={};for(const s of L)if(s.__s)(Q[s.psn]=Q[s.psn]||[]).push(s);
      for(const id in Q)for(const s of Q[id]){s.__a=0;if(s.__ll!=null||s.__s[1]>=DIA)continue;
        for(const y of Q[id])if(y!==s&&y.__s[1]<s.__s[1])s.__a=Math.max(s.__a,Math.min(y.__s[1]+600,s.__s[1]-1800));
        if(s.__a>0)s.__s[0]=s.__a;}
      /* y al revés: si no se conoce la salida y otro avión necesita esa PSN, se supone una salida antes; si no, la PSN quedaba tomada hasta la medianoche */
      for(const id in Q)for(const s of Q[id]){if(s.__s[1]<DIA||s.tramo===1)continue;let y=null;for(const z of Q[id])if(z!==s&&z.__s[0]>s.__s[0]&&(!y||z.__s[0]<y.__s[0]))y=z;
        if(!y||y.__s[0]>=DIA)continue;const a=s.__s[0],t=Math.min(y.__s[0]-1500,s.tOut&&s.tOut-REAL.t0>a+1800?s.tOut-REAL.t0:DIA);if(t<a+1500||s.sigue&&t<s.sigue-REAL.t0)continue;
        s.__s[1]=t;o.push({psn:s.psn,mod:s.modelo,cat:s.cat,est:s,k:'S',v:'',t,sup:1});}
      for(const id in Q)OCUP[id]=Q[id].map(s=>[s.__s[0],s.__s[1]]);}
    return o;};
  function vuelos(){
    FUERA=0;OCUP={};ESTS=[];let o=[];
    if(C.src==='banco'){if(linBuildOper())o=deEstancias(LIN.stays,s=>({ll:s.mLl==null?null:s.mLl*60,sa:s.mSa==null?null:s.mSa*60,vl:s.vuelo,vs:s.vuelo}));}
    else if(C.src==='real'&&REAL.stays){const t0=REAL.t0;
      o=deEstancias(REAL.stays,s=>({ll:s.tIn?(s.ld||s.tIn-480)-t0:null,sa:s.sinSal||!s.tOut?null:s.tOut-t0,vl:s.vin||s.vuelo||'',vs:s.vuelo||''}));}
    return o.concat(MIAS.map(x=>({...x,cat:x.cat||'C',mia:x})));
  }
  /* un día de la operación real que guarda el robot */
  async function traeReal(dia){
    const j=await semrTrae();const D=j?semrDias():[];
    if(!D.length)throw new Error(SEMR.err||'no hay vuelos guardados');
    REAL.dias=D.concat(rdFuturo());dia=dia||cgDia();if(VA&&!REAL.dias.some(x=>x.d===dia))REAL.dias.push({d:dia,n:0});REAL.dia=REAL.dias.some(x=>x.d===dia)?dia:(D.length>1?D[D.length-2]:D[0]).d; /* el último día completo */
    REAL.t0=perMedianoche(REAL.dia);
    const p=periodoDatos(REAL.t0,1,{vuelos:semrRot()});REAL.stays=p?p.stays:[];
  }

  /* ---------- rutas ---------- */
  let RUT=new Map(),HX={};
  const enSpot=(id,s)=>{ /* puntos de la calle que tapa el empuje, de la entrada de la PSN al spot */
    const R=red(),a=R.N[R.ent[id]],b=R.N[R.spot[s]],dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,o=[];
    R.N.forEach((p,i)=>{let t=q?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q:0;t=Math.max(0,Math.min(1,t));if(Math.hypot(a[0]+dx*t-p[0],a[1]+dy*t-p[1])<2)o.push(i);});
    return o;};
  function via(r){ /* recorrido con distancias acumuladas, en metros */
    if(r.pts)return r;const {N,E}=red();r.pts=[N[E[r.t[0]].f],...r.t.map(i=>N[E[i].t])];r.cum=[0];
    for(const i of r.t)r.cum.push(r.cum[r.cum.length-1]+E[i].l/SC);return r;}
  const ocupadas=t=>RG.de('ocupa').flatMap(r=>r.p).filter(p=>(OCUP[p]||[]).some(([a,b])=>a<=t&&t<b));
  const ctxOp=o=>RG.ctx(o.cat||'C',o.k==='T'&&C.tr==='rem',ocupadas(o.t).filter(p=>p!==o.psn&&p!==o.dest));
  function rutas(o,rwy){
    const cx=ctxOp(o),kk=[o.k,o.psn,o.dest||'',rwy||'',cx.k].join('|');if(RUT.has(kk))return RUT.get(kk);
    const R=red();let L=[];
    if(o.k==='L'){const n=R.ent[o.psn];
      for(const x of M.EXIT[rwy]){const r=M.camino(M.esperas([x],false),e=>e.t===n,'n'+n,cx);if(r){L=[{r,x,mal:RG.enRuta(r,cx)}];break;}}
    }else{
      let fin,k;
      if(o.k==='T'){const n=R.ent[o.dest];fin=e=>e.t===n;k='n'+n;}
      else{const h=HX[rwy]||(HX[rwy]=new Set(M.esperas(M.RWYS[rwy],true)));fin=(e,i)=>h.has(i);k=rwy;}
      const T=M.opcionesDe(o.psn,fin,k,cx).filter(x=>x.r),B=T.filter(x=>!x.mal.length&&!x.pas.length),P=(B.length?B:T).filter(x=>!x.alt);
      L=(P.length?P:B.length?B:T).slice(0,B.length?2:1).map(x=>deOp(o.psn,x));
    }
    L.forEach(x=>{via(x.r);x.reg=ventanas(o,x);});RUT.set(kk,L);return L;
  }
  const deOp=(id,x)=>({r:x.r,s:x.s,d:x.d,emp:x.emp,tapa:x.s?enSpot(id,x.s):[red().ent[id]],mal:[...x.mal.map(r=>({r,m:0})),...x.pas]});
  /* v132: en qué parte del movimiento pesa cada restricción: rol T = la causa, V = la que espera, P = una de las que no van a la vez */
  function ventanas(o,x){
    const w=[],sal=o.k==='L'?null:o.psn,ent=o.k==='L'?o.psn:o.dest,n0=red().E[x.r.t[0]].f,n1=red().E[x.r.t[x.r.t.length-1]].t;
    for(const r of RG.act()){
      if(r.k==='par'){if(sal&&r.p.includes(sal))w.push({r,rol:'P',q:'emp',n:n0});continue;}
      if(r.k!=='uso')continue;const p=r.vp||[];
      if(x.s&&r.s.includes(x.s))w.push({r,rol:'T',q:'emp',n:n0});
      else if((x.s&&(r.vs||[]).includes(x.s))||(sal&&p.includes(sal)))w.push({r,rol:'V',q:'emp',n:n0});
      if(ent&&p.includes(ent))w.push({r,rol:'V',q:'ent',n:n1});
      if(r.vc&&RG.pesa(r,o.cat||'C')){const s=RG.tramo(r.vc,r.ve);let a=-1,b=-1;x.r.t.forEach((i,j)=>{if(s.has(i>>1)){if(a<0)a=j;b=j;}});if(a>=0)w.push({r,rol:'V',q:'cal',a,b,n:red().E[x.r.t[a]].f});}
    }
    return w;}

  /* ---------- tramos: la calle entre dos cruces, para pintar lo ocupado ---------- */
  let TRAMO=null,TPATH={},VEC=[]; /* VEC: puntos a menos de 30 m, por si dos calles van casi pegadas */
  function tramos(){
    const {V,E,N}=red(),n=E.length/2,p=Array.from({length:n},(_,i)=>i),f=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i;};
    for(const v of V)if(v.length===2&&E[v[0]].ref===E[v[1]].ref)p[f(v[0]>>1)]=f(v[1]>>1);
    VEC=N.map(a=>N.reduce((o,b,j)=>{if(Math.hypot(a[0]-b[0],a[1]-b[1])<30*SC)o.push(j);return o;},[]));
    TRAMO=p.map((_,i)=>f(i));TPATH={};
    for(let i=0;i<n;i++){const t=TRAMO[i],q=TPATH[t]||(TPATH[t]=new Path2D()),a=N[E[2*i].f],b=N[E[2*i].t];q.moveTo(a[0],a[1]);q.lineTo(b[0],b[1]);}
  }

  /* ---------- tiempos y coincidencias ---------- */
  let NOD,TRA,REGS,PISTA;
  const mps=()=>C.v*.5144;
  function visitas(o,x,t0){ /* t0 = empieza a moverse en plataforma (empuje o salida de la pista) */
    const {E}=red(),rem=o.k==='T'&&C.tr==='rem',v=(rem?C.vt*.5144:mps())/(o.lento||1),n=[],e=[];let a=t0,b=t0;
    if(o.k!=='L'){const auto=M.auto(o.psn)||!x.s;
      b=t0+(rem?Math.max(60,x.emp.m/1.2):auto?Math.max(40,x.emp.m/2.5):Math.max(C.emp*60,x.emp.m/1.5+30));
      for(const i of x.tapa)n.push({n:i,a,b,fijo:1});}
    const r=x.r;
    r.t.forEach((i,j)=>{const ta=b+r.cum[j]/v,tb=b+r.cum[j+1]/v,w=E[i];e.push({u:i>>1,d:i&1,a:ta,b:tb,i});
      if(j<r.t.length-1||o.k!=='S')n.push({n:w.t,a:tb,b:tb+(j===r.t.length-1?20:0),i});});
    const c=b+r.m/v,g=(x.reg||(x.reg=ventanas(o,x))).map(w=>({r:w.r.id,rol:w.rol,n:w.n,psn:o.psn,...(w.q==='emp'?{a,b}:w.q==='ent'?{a:c-20,b:c+15}:{a:b+r.cum[w.a]/v,b:b+r.cum[w.b+1]/v})}));
    return{n,e,g,a,b,c,v};
  }
  /* primera coincidencia (o todas) con lo que ya está programado */
  function choca(V,todas,antes){ /* antes: solo contra los que empezaron hasta esa hora; los que vienen después ceden */
    const {E}=red(),fuera=y=>antes!=null&&y.o.ini>antes,H=todas?new Map():null;
    const anota=(o,tipo,nodo,t,falta,i)=>{const c={o,tipo,nodo,t,falta,ref:i!=null?E[i].ref:''};if(!todas)return c;
      const p=['pegado','cruce','spot','regla','frente'],y=H.get(o);if(!y||p.indexOf(tipo)>p.indexOf(y.tipo))H.set(o,c);return null;};
    for(const x of V.e){const L=TRA.get(x.u);if(L)for(const y of L)if(!fuera(y)&&x.d!==y.d&&x.a<y.b&&y.a<x.b){
      const c=anota(y.o,'frente',E[x.i].t,Math.max(x.a,y.a),y.b-x.a+1,x.i);if(c)return c;}}
    for(const x of V.n)for(const k of VEC[x.n]){const L=NOD.get(k);if(L)for(const y of L)if(!fuera(y)&&x.a<y.b+HOLG&&y.a<x.b+HOLG){
      const tipo=x.fijo||y.fijo?'spot':(x.i===y.i?'pegado':'cruce');
      const c=anota(y.o,tipo,x.n,Math.max(x.a,y.a),y.b+HOLG-x.a+1,x.i!=null?x.i:y.i);if(c)return c;}}
    for(const x of V.g){const L=REGS.get(x.r);if(L)for(const y of L)if(!fuera(y)&&(x.rol==='P'||x.rol!==y.rol)&&x.a<y.b+HOLG&&y.a<x.b+HOLG){
      const q=anota(y.o,'regla',x.n,Math.max(x.a,y.a),y.b+HOLG-x.a+1,null);if(q){q.regla=x.r;return q;}
      const z=H&&H.get(y.o);if(z&&z.tipo==='regla')z.regla=x.r;}}
    return todas?[...H.values()]:null;
  }
  const mete=(m,k,x)=>{const l=m.get(k);if(l)l.push(x);else m.set(k,[x]);};
  function hueco(rwy,t){ /* primer momento libre de la pista desde t */
    const L=PISTA[rwy]||(PISTA[rwy]=[]);let i=0;
    for(const u of L){if(u-t>=C.sep)break;if(t-u<C.sep)t=u+C.sep;i++;}
    return{t,i};}
  const ocupaPista=(rwy,h)=>PISTA[rwy].splice(h.i,0,h.t);
  function programaLlegada(o){
    let m=null;
    for(const w of pistasOp(o)){const x=rutas(o,w)[0];if(!x)continue;const h=hueco(w,o.t),k=h.t+x.r.m/mps();if(!m||k<m.k)m={w,x,h,k};}
    if(!m)return false;ocupaPista(m.w,m.h);o.rwy=m.w;o.x=m.x;o.tp=m.h.t;return true;
  }
  function programa(o){
    let ops;
    if(o.k==='L')ops=[{w:o.rwy,x:o.x}];
    else if(o.k==='T')ops=rutas(o).map(x=>({w:'',x}));
    else ops=pistasOp(o).flatMap(w=>rutas(o,w).map(x=>({w,x})));
    let m=null;
    for(const q of ops){
      const ini=o.k==='L'?o.tp+ROLL:o.t;let d=0,V=visitas(o,q.x,ini),por=null,falla=false;
      if(C.esp)for(let n=0;;n++){const c=choca(V);if(!c)break;por=por||c;d+=Math.max(5,c.falta);
        if(d>TOPE||n>80){d=0;V=visitas(o,q.x,ini);falla=true;break;}V=visitas(o,q.x,ini+d);}
      const h=o.k==='S'?hueco(q.w,V.c):null,k=(h?h.t:V.c)+(falla?1e5:0);
      if(!m||k<m.k-20)m={...q,d,V,por,h,k,falla};
    }
    if(!m)return false;
    o.ini=o.k==='L'?o.tp+ROLL:o.t;o.rwy=m.w;o.x=m.x;o.d=m.d;o.V=m.V;o.por=m.d>=1?m.por:null;o.hit=(C.esp&&!m.falla)?[]:choca(m.V,true);
    if(m.h){ocupaPista(m.w,m.h);o.tp=m.h.t;}
    for(const v of m.V.n){v.o=o;mete(NOD,v.n,v);}for(const v of m.V.e){v.o=o;mete(TRA,v.u,v);}for(const v of m.V.g){v.o=o;mete(REGS,v.r,v);}
    o.lim=limites(o);
    o.t0=o.k==='L'?o.tp:o.t;o.t1=o.k==='S'?o.tp+ROLL:m.V.c+15;
    /* calles que ocupa, seguidas */
    const {E}=red(),z=[];
    if(o.k!=='L'&&o.x.s)z.push({r:PLT.spots[o.x.s].c,a:m.V.a,b:m.V.b});
    for(const e of m.V.e){const r=E[e.i].ref;if(!r)continue;const u=z[z.length-1];if(u&&u.r===r&&e.a-u.b<3)u.b=e.b;else z.push({r,a:e.a,b:e.b});}
    if(o.k==='S'&&z.length)z[z.length-1].b=Math.max(z[z.length-1].b,o.tp);
    o.z=z;return true;
  }
  /* v132: restricciones que este movimiento no cumple tal como quedó */
  function limites(o){
    const oc=ocupadas(o.t).filter(p=>p!==o.psn),q=[o.psn,o.dest];
    return[...o.x.mal.map(x=>x.r),...RG.de('ocupa').filter(r=>r.vp&&r.vp.some(p=>q.includes(p))&&r.p.some(p=>oc.includes(p)))];}
  /* v132: un avión de prueba a la hora t, sin meterlo en el día: cuánto espera (d) y cuánto hace cola en la pista (q) */
  function sondea(o,x,t){
    via(x.r);let d=0,V=visitas(o,x,t);
    for(let n=0;;n++){const c=choca(V,false,t);if(!c)break;d+=Math.max(5,c.falta);if(d>TOPE||n>80)return null;V=visitas(o,x,t+d);}
    return{d,q:o.k==='S'?fila1(o.rwy,V.c)-V.c:0,m:V.c-V.a};}
  function fila1(w,c){ /* hora de despegue de quien llega a la cola en c: detrás de los que ya estaban y sin quitarle el turno a un aterrizaje */
    let t=c;const L=[];for(const o of OPS)if(o.rwy===w){if(o.k==='L')L.push(o.tp);else if(o.k==='S'&&o.V.c<=c)t=Math.max(t,o.tp+C.sep);}
    for(const a of L.sort((x,y)=>x-y))if(Math.abs(a-t)<C.sep)t=a+C.sep;
    return t;}
  /* lo mismo con las calles libres: segundos de empuje y de rodaje */
  function mide(o,x){via(x.r);const V=visitas(o,x,0);return{emp:V.b-V.a,rod:V.c-V.b};}
  const cambia=(k,v)=>{C[k]=v;guardaC();if(k!=='con'&&k!=='len')FIRMA='';opciones();};
  let LISTO=false,TURNO=0,EV=[],SINR=0,FIRMA='';
  const pausa=()=>new Promise(r=>setTimeout(r,0));
  /* arma el día por partes, para no congelar el celular */
  /* v172: `callado` = la actualización en vivo: sigue a la vista lo anterior hasta que lo nuevo esté listo */
  async function arma(callado){
    callado=callado===true&&LISTO;const yo=++TURNO,eraS=callado&&SEL;if(!callado){LISTO=false;SEL=null;}NOD=new Map();TRA=new Map();REGS=new Map();PISTA={};RUT=new Map();HX={};SINR=0;tramos();
    if(!callado){$('plsRes').textContent='Calculando…';lienzo();}
    const O=vuelos().sort((a,b)=>a.t-b.t),ok=[];let t=performance.now();
    const cede=async()=>{if(performance.now()-t<24)return true;await pausa();t=performance.now();return yo===TURNO;};
    if(window.__tray){ /* v155: en la simulación 3D, movimiento segundo a segundo (48c-trayectorias.js) */
      const R=await __tray.arma(O,ESTS,C,{cede,pistasDe:(o,h)=>RG.aHora(h,()=>pistasOp(o)),rutas:(o,w)=>RG.aHora(o.t,()=>rutas(o,w))});
      if(!R||yo!==TURNO)return;OPS=R.ops;PARQ=R.est;SINR=R.sin.length;SINL=R.sin;MOVI=R.mov;
      const {N,E}=red();
      for(const o of OPS){o.hit=[];o.lim=limites(o);o.z=__tray.calles(o);const T0=o.tr.t0,q=o.tr.T;o.V={a:o.k==='L'?o.tp:T0,b:o.k==='L'?o.tp:T0+(q.sale||0),c:o.k==='S'?T0+q.esp:o.t1,v:mps(),n:[],e:[],g:[]};
        const p=o.pr;if(p&&o.d>=20&&p.o!==o){let m=0,d=1e12;N.forEach((n,i)=>{const g=Math.hypot(n[0]/SC-p.x,n[1]/SC-p.y);if(g<d){d=g;m=i;}});const e=E.find(e=>e.t===m);o.por={o:p.o,tipo:p.tipo,nodo:m,t:o.t0,falta:o.d,ref:e?e.ref:''};}else o.por=null;}
      listo(eraS);return;}
    for(const o of O)if(o.k==='L'){o.listo=RG.aHora(o.t,()=>programaLlegada(o));if(!await cede())return;}
    /* las llegadas ya tienen pista y van primero cuando empatan */
    O.sort((a,b)=>(a.k==='L'?a.tp+ROLL:a.t)-(b.k==='L'?b.tp+ROLL:b.t));
    for(const o of O){if((o.k==='L'&&!o.listo)||!RG.aHora(o.t,()=>programa(o))){SINR++;continue;}ok.push(o);if(!await cede())return;}
    OPS=ok;listo(eraS);}
  let PARQ=[],MOVI=0,SINL=[];
  function listo(eraS){
    if(eraS)SEL=OPS.find(o=>o.k===eraS.k&&o.est&&eraS.est&&o.est.mat===eraS.est.mat&&Math.abs(o.t-eraS.t)<5400)||null;if(VA){T=seg();YAFUE=true;}
    OPS.sort((a,b)=>a.t0-b.t0);OPS.forEach((o,i)=>o.i=i);
    EV=[];for(const o of OPS){if(o.por)EV.push({o,...{c:o.por},t:o.k==='L'?o.V.a-o.d:o.t});for(const c of o.hit)EV.push({o,c,t:c.t});}
    EV.sort((a,b)=>a.t-b.t);
    LISTO=true;HORA=-1;tira();
    if(!OPS.some(o=>o.t0<T+300&&o.t1>T)&&OPS.length&&!YAFUE){T=Math.max(0,OPS.reduce((m,o)=>Math.abs(o.t0-T)<Math.abs(m.t0-T)?o:m).t0);}
    YAFUE=true;opciones();mias();muestra(true);
  }

  /* ---------- dónde va cada avión ---------- */
  const lerpA=(a,b,f)=>{let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return a+d*f;};
  const rumbo=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
  function en(r,s){s=Math.max(0,Math.min(r.m,s));let lo=0,hi=r.cum.length-2;while(lo<hi){const m=(lo+hi+1)>>1;if(r.cum[m]<=s)lo=m;else hi=m-1;}
    const a=r.pts[lo],b=r.pts[lo+1],l=r.cum[lo+1]-r.cum[lo],f=l?(s-r.cum[lo])/l:0;return{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,j:lo};}
  const porVia=(r,s)=>{const p=en(r,s),a=en(r,s-14),b=en(r,s+14);p.h=Math.atan2(b.y-a.y,b.x-a.x);return p;};
  const porLinea=(L,f)=>{let t=0;const l=[];for(let i=1;i<L.length;i++){l.push(Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));t+=l[i-1];}
    let s=t*f,i=0;while(i<l.length-1&&s>l[i]){s-=l[i];i++;}const g=l[i]?Math.min(1,s/l[i]):0;
    return{x:L[i][0]+(L[i+1][0]-L[i][0])*g,y:L[i][1]+(L[i+1][1]-L[i][1])*g,h:rumbo(L[i],L[i+1])};};
  function sobrePista(rwy,p,ade){const op={'14L':'32R','32R':'14L','14R':'32L','32L':'14R'}[rwy],A=GEO.rw[rwy],B=GEO.rw[op],l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l];
    const t=Math.max(0,Math.min(l,(p[0]-A[0])*u[0]+(p[1]-A[1])*u[1]+ade*SC));return[A[0]+u[0]*t,A[1]+u[1]*t];}
  /* lugar, rumbo y qué está haciendo en el momento t */
  function estado(o,t){
    if(o.tr)return __tray.pose(o,t);
    const V=o.V,r=o.x.r,P0=GEO.pos[o.psn];
    if(o.k==='L'){
      if(t<o.tp+ROLL){const f=(t-o.tp)/ROLL,A=GEO.rw[o.rwy],q=r.pts[0],L=[A,sobrePista(o.rwy,q,-140),q];
        return{...porLinea(L,1-(1-f)*(1-f)*(.6+.4*(1-f))),fase:'pista'};}
      if(t<V.a){const p=porVia(r,0);p.fase='turno'; /* si hay varios esperando en la misma salida, quedan en fila hacia la pista */
        const n=VIVAS.filter(q=>q!==o&&q.k==='L'&&q.x.x===o.x.x&&q.tp<o.tp&&t<q.V.a).length;p.x-=Math.cos(p.h)*45*SC*n;p.y-=Math.sin(p.h)*45*SC*n;return p;}
      if(t<V.c){const p=porVia(r,(t-V.b)*V.v);p.fase='rueda';return p;}
      const p=porLinea([r.pts[r.pts.length-1],[P0.x,P0.y]],Math.min(1,(t-V.c)/15));p.fase='entra';return p;
    }
    const emp=o.x.emp.pts,e1=emp[1]||r.pts[0];
    const h0=M.auto(o.psn)||!o.x.s?rumbo([P0.x,P0.y],e1):rumbo(e1,[P0.x,P0.y]);
    if(t<V.a)return{x:P0.x,y:P0.y,h:h0,fase:'turno'};
    if(t<V.b){
      const auto=M.auto(o.psn)||!o.x.s,dur=auto?V.b-V.a:Math.min((V.b-V.a)*.75,Math.max(30,o.x.emp.m/1.5)),f=Math.min(1,(t-V.a)/dur);
      const L=o.x.s?[[P0.x,P0.y],e1,r.pts[0]]:[[P0.x,P0.y],r.pts[0]],p=porLinea(L,f);
      const u=o.x.s?M.U[o.x.d]:null,h1=u?Math.atan2(u[1],u[0]):p.h;p.h=lerpA(h0,h1,f*f*(3-2*f));p.fase=f<1?'empuje':'spot';return p;}
    if(t<V.c||o.k==='T'){
      if(o.k==='T'&&t>=V.c){const D=GEO.pos[o.dest],p=porLinea([r.pts[r.pts.length-1],[D.x,D.y]],Math.min(1,(t-V.c)/15));p.fase='entra';return p;}
      let s=(t-V.b)*V.v;const q=cola(o,t),tope=r.m-q.m;const p=porVia(r,Math.min(s,tope));p.fase=s>tope?'cola':'rueda';p.q=q.n;return p;}
    if(t<o.tp){const q=cola(o,t),p=porVia(r,r.m-q.m);p.fase='cola';p.q=q.n;return p;}
    const f=(t-o.tp)/ROLL,q=r.pts[r.pts.length-1],a=sobrePista(o.rwy,q,60),b=sobrePista(o.rwy,q,2300);
    if(f<.2)return{...porLinea([q,a],f/.2),fase:'pista'};
    const g=(f-.2)/.8;return{...porLinea([a,b],g*g),fase:'pista',al:g>.85?(1-g)/.15:1};
  }
  /* los que llegaron antes al mismo punto de espera; al despegar el primero, los demás avanzan */
  function cola(o,t){
    let m=0,n=0;const f=o.x.r.t[o.x.r.t.length-1];
    for(const q of VIVAS)if(q!==o&&q.k==='S'&&q.x.r.t[q.x.r.t.length-1]===f&&q.V.c<o.V.c&&q.tp<o.tp&&t<q.tp+10&&q.V.c<=t){
      m+=70*Math.min(1,Math.max(0,1-(t-q.tp)/10));if(t<q.tp)n++;}
    return{m:Math.min(m,Math.max(0,o.x.r.m-20)),n};}

  /* ---------- lienzo ---------- */
  const cv=document.createElement('canvas');cv.id='plLienzo';cv.hidden=true;$('mapWrap').after(cv);
  const cx=cv.getContext('2d');
  let T=(()=>{const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bogota',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()).split(':').map(Number);return(h%24)*3600+m*60;})();
  let VIVAS=[],SEL=null,JUEGA=false,raf=0,ult=0,HORA=-1,YAFUE=false,PUNTOS=[];
  const SIL={};
  function silueta(o){
    const v=avDe(o.mod,o.cat),d=v&&v.d,k=d?d.b+'_'+d.l:'';if(!d)return null;
    return SIL[k]||(SIL[k]={d,p:[avAla(d),...avWinglets(d),avEstab(d),avFus(d)].map(s=>new Path2D(s))});}
  const activa=()=>ST.modo==='multi';
  /* v131: en pantallas táctiles el lienzo no pasa de 1,6 millones de puntos (unos 6 MB) */
  const TACTIL=matchMedia('(pointer:coarse)').matches;
  const nitidez=(w,h)=>{const d=Math.min(devicePixelRatio||1,2);return TACTIL?Math.max(1,Math.min(d,Math.sqrt(1.6e6/(w*h)))):d;};
  function lienzo(){
    if(!activa())return;
    if(L3){prepara(T);L3(T);return;}
    const w=vw(),h=vh(),r=nitidez(w,h),W=Math.round(w*r),H=Math.round(h*r);
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;cv.style.width=w+'px';cv.style.height=h+'px';}
    cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,W,H);PUNTOS=[];if(!LISTO)return;
    const K=cam.k,mapa=()=>cx.setTransform(K*r,0,0,K*r,(w/2-cam.cx*K)*r,(h/2-cam.cy*K)*r);
    const X=x=>(x-cam.cx)*K+w/2,Y=y=>(y-cam.cy)*K+h/2;
    VIVAS=OPS.filter(o=>o.t0-.5<=T&&T<o.t1);
    const E=red().E,oc=new Map();
    for(const o of VIVAS){const s=o.s=estado(o,T);let u=-1;
      if(s.j!=null&&s.fase!=='turno')u=o.x.r.t[s.j]>>1;else if(s.fase==='empuje'||s.fase==='spot')u=o.x.r.t[0]>>1;
      if(u>=0){const t=TRAMO[u];oc.set(t,(oc.get(t)||0)+1);}}
    mapa();cx.lineCap='round';cx.lineJoin='round';
    for(const [t,n] of oc){cx.lineWidth=Math.max(24,9/K);cx.strokeStyle=n>1?'rgba(249,115,22,.75)':'rgba(250,204,21,.7)';cx.stroke(TPATH[t]);}
    if(SEL&&SEL.t1>T){const q=SEL.x.r.pts,l=()=>{cx.beginPath();if(SEL.k!=='L'){const p=GEO.pos[SEL.psn];cx.moveTo(p.x,p.y);if(SEL.x.emp.pts[1])cx.lineTo(...SEL.x.emp.pts[1]);cx.lineTo(...q[0]);}else cx.moveTo(...q[0]);
        for(const p of q)cx.lineTo(p[0],p[1]);if(SEL.k!=='S'){const p=GEO.pos[SEL.k==='T'?SEL.dest:SEL.psn];cx.lineTo(p.x,p.y);}cx.stroke();};
      cx.lineWidth=Math.max(18,7/K);cx.strokeStyle='#083344';l();cx.lineWidth=Math.max(11,4/K);cx.strokeStyle='#06b6d4';l();}
    /* coincidencias de este momento */
    cx.setTransform(r,0,0,r,0,0);
    for(const e of EV){if(e.c.t>T+25)continue;if(e.c.t<T-25||e.c===e.o.por)continue;const n=red().N[e.c.nodo];
      cx.beginPath();cx.arc(X(n[0]),Y(n[1]),Math.max(20,60*K),0,7);cx.fillStyle='rgba(220,38,38,.2)';cx.fill();cx.lineWidth=3;cx.strokeStyle='#dc2626';cx.stroke();}
    for(const o of VIVAS){const s=o.s,v=silueta(o),env=v?v.d.b:35,x=X(s.x),y=Y(s.y),px=Math.max(env*SC*K,M.chico()?19:22);
      PUNTOS.push([o,x,y]);if(x<-60||y<-60||x>w+60||y>h+60)continue;
      cx.globalAlpha=s.al==null?1:s.al;
      if(o===SEL){cx.beginPath();cx.arc(x,y,px*.8,0,7);cx.lineWidth=3;cx.strokeStyle='#06b6d4';cx.stroke();}
      cx.save();cx.translate(x,y);cx.rotate(s.h+Math.PI/2);
      if(v){const z=px/env;cx.scale(z,z);cx.lineWidth=2.4/z;cx.strokeStyle='#0b1220';for(const p of v.p)cx.stroke(p);cx.fillStyle=COL[o.k];for(const p of v.p)cx.fill(p);}
      cx.restore();cx.globalAlpha=1;}
    const rot=K>.17||VIVAS.length<(M.chico()?4:9);
    if(rot||SEL){cx.font='800 11px system-ui,sans-serif';cx.textAlign='center';cx.lineWidth=3;cx.lineJoin='round';
      for(const [o,x,y] of PUNTOS){if(!rot&&o!==SEL)continue;const t=o.v||o.psn,f=y+Math.max(24,env2(o)*K*.6+12);cx.strokeStyle='#0f172a';cx.strokeText(t,x,f);cx.fillStyle='#fff';cx.fillText(t,x,f);}}
  }
  /* v154: deja listos los que se mueven en t (la cola de la pista depende de ellos) */
  function prepara(t){VIVAS=LISTO?OPS.filter(o=>o.t0-.5<=t&&t<o.t1):[];for(const o of VIVAS)o.s=estado(o,t);return VIVAS;}
  const env2=o=>(ENV_STD[o.cat]||35)*SC;
  /* sigue al mapa cuando se mueve o se acerca */
  let pend=0;const _gcV=window.__geoCam;
  window.__geoCam=function(){_gcV();if(activa()&&!pend)pend=requestAnimationFrame(()=>{pend=0;lienzo();});};

  /* ---------- reloj ---------- */
  let ultTxt=0;
  function cuadro(w){
    raf=0;if(!JUEGA||!activa())return;
    const dt=Math.min(200,w-ult);if(VA&&C.x!==1){sueltaVivo();}
    if(dt>=(TACTIL&&!(window.__sim&&__sim.tocando)?31:15)){ult=w;if(VA){const s=seg();if(s>=DIA)return void ahora();T=s;}else T+=dt/1000*C.x;if(T>=DIA){T=DIA-1;para();}
      lienzo();if(w-ultTxt>450){ultTxt=w;muestra(false,true);}}
    if(JUEGA)raf=requestAnimationFrame(cuadro);
  }
  function para(){JUEGA=false;$('plsPlay').textContent='▶ Reproducir';muestra();}
  function anda(){if(!LISTO)return;if(T>=DIA-2)T=0;JUEGA=true;ult=performance.now();$('plsPlay').textContent='⏸ Pausar';if(!raf)raf=requestAnimationFrame(cuadro);}
  function va(t){sueltaVivo();T=Math.max(0,Math.min(DIA-1,t));muestra(true);}

  /* ---------- v172: «🔴 Ahora» ----------
     Los mismos datos de Tiempo real, con el reloj de Bogotá. Entre una señal y la siguiente el movimiento es calculado.
     Cambiar la hora, el día, la velocidad o pausar sale de este modo. */
  let VA=false,XANT=0,VEZ=0,EPO='',OCUPADO=false;
  const seg=()=>Date.now()/1000-REAL.t0,epo=()=>(RDAT.t?RDAT.t.epoch:0)+'|'+(RDAT.foto?RDAT.foto.epoch:0),CADA=(TACTIL?20:12)*60000;
  function sueltaVivo(){if(!VA)return;VA=false;if(C.x===1&&XANT){C.x=XANT;vel();}pintaVivo();}
  async function ahora(){
    if(OCUPADO)return;OCUPADO=true;const antes=C.src,sigue=VA;if(!VA)XANT=C.x;VA=true;C.x=1;vel();pintaVivo();
    try{if(!sigue)$('plsRes').textContent='Trayendo la operación de ahora…';C.src='real';
      await semrTrae(sigue||Date.now()-RDAT.hora>300000);await traeReal(perISO(Date.now()/1000));if(!VA)return;FIRMA=firma();VEZ=Date.now();EPO=epo();guardaC();opciones();
      ARMA=arma(sigue);await ARMA;if(VA&&LISTO){T=seg();anda();}
    }catch(x){sueltaVivo();if(!sigue)C.src=antes==='real'&&REAL.stays?'real':'banco';toast('No se pudo traer la operación de ahora: '+x.message+'.',true);if(!LISTO){FIRMA='';asegura();}}
    finally{OCUPADO=false;pintaVivo();}}
  /* si el robot dejó datos nuevos, rehace el día sin quitar lo que se está viendo */
  async function refresca(ya){
    if(!VA||OCUPADO||document.hidden||!activa())return;if(seg()>=DIA)return ahora();pintaVivo();if(ya!==true&&Date.now()-VEZ<CADA)return;VEZ=Date.now();OCUPADO=true;
    try{await semrTrae(true);if(!VA||epo()===EPO)return;EPO=epo();await traeReal(perISO(Date.now()/1000));if(VA){ARMA=arma(true);await ARMA;}}catch(x){}finally{OCUPADO=false;pintaVivo();}}
  setInterval(()=>refresca(),30000);
  /* de los aviones quietos en la última foto, cuántos están aquí en la PSN donde se vieron */
  function cotejo(){const F=RDAT.foto;if(!F||!LISTO)return null;const t=F.epoch-REAL.t0,Z=new Map();let n=0,si=0;
    for(const z of PARQ.length?PARQ:ESTS.map(e=>({e,psn:e.psn,a:e.__s[0],b:e.__s[1]})))if(z.a<=t&&t<z.b&&z.e.mat)Z.set(z.e.mat,z.psn);
    for(const a of rdL(F.aeronaves).concat(rdL(F.memoria))){if(a.suelo===false||(a.vel||0)>=VIVO_QUIETO||a.lat==null||vivoNoAvion(a))continue;const u=vivoPsn(a.lat,a.lon,a.cs,perModelo(a.tipo||''));if(u.dist>VIVO_CERCA)continue;n++;if(Z.get(String(a.icao).toUpperCase())===u.psn)si++;}
    return{n,si};}
  const hace=e=>{const m=Math.max(0,Math.round((Date.now()/1000-e)/60));return m<1?'hace menos de un minuto':m<60?'hace '+m+' min':'hace '+Math.floor(m/60)+' h '+m%60+' min';};
  function pintaVivo(){
    const b=$('plsAhora'),x=$('plmVivo');if(!b)return;b.classList.toggle('on',VA);b.setAttribute('aria-pressed',VA);
    const F=RDAT.foto;if(!VA||!F||!LISTO){pon('plmVivo',VA?'<div class="pl-res"><p>Trayendo la operación de ahora…</p></div>':'');return;}
    const q=cotejo(),s=FUE.sentido(REAL.t0+T),cl=FUE.clima(REAL.t0+T),vj=Date.now()/1000-F.epoch>2700;
    pon('plmVivo',`<div class="pl-res plm-vivo"><div class="pl-tit">🔴 Operación de ahora</div>
      <p>Última señal del robot: <b>${rdHM(F.epoch)}</b>, ${hace(F.epoch)}.${q&&q.n?` De los ${q.n} aviones que se vieron parqueados, <b>${q.si}</b> están aquí en esa misma PSN.`:''}</p>
      ${s?`<p>Pistas: <b>${s.d==='14'?'por las 14':'por las 32'}</b>, ${s.de}.</p>`:''}${cl&&PAGINA!=='sim'?`<p>🌦 ${FUE.frase(cl)}</p>`:''}
      ${vj?'<div class="pl-aviso">Los datos están atrasados. Lo que se ve desde esa hora es lo esperado, no lo confirmado.</div>':''}
      <small class="lp-note">Entre una señal y otra el movimiento es calculado. Los vuelos sin señal van a su hora habitual y en la PSN que propone la asignación.</small></div>`);}

  /* ---------- panel ---------- */
  const pon=(id,h)=>{const e=$(id);if(e.__h!==h){e.__h=h;e.innerHTML=h;}};
  const FASE={pista:o=>(o.k==='L'?'Aterrizando por la ':'Despegando por la ')+o.rwy,entra:o=>'Entrando a la PSN '+(o.k==='T'?o.dest:o.psn),
    empuje:o=>M.auto(o.psn)||!o.x.s?'Saliendo de la PSN':'Empuje hasta el spot '+o.x.s,spot:o=>'Encendiendo en el spot '+o.x.s,
    cola:o=>'En espera para la '+o.rwy+(o.s.q?', '+(o.s.q+1)+'.º en la cola':''),
    turno:o=>'Espera su turno'+(o.k==='L'?' al dejar la pista':' en la PSN')+(o.por?' por '+nomV(o.por.o):''),
    rueda:o=>{const r=o.tr?o.s.ref:red().E[o.x.r.t[o.s.j]].ref;return 'Rodando'+(r?' por '+r:'');},
    remolque:o=>'🚜 Remolcado'+(o.s.vel>.3?' a la PSN '+(o.k==='T'?o.dest:o.psn):': enganchando el tractor'),hala:o=>'🚜 El tractor lo lleva al spot '+(o.x.s||''),alinea:o=>'Entrando a la pista '+o.rwy,sube:o=>'Ascendiendo de la '+o.rwy,final:o=>'En final para la '+o.rwy};
  const nomV=o=>esc(o.v||NOM[o.k]+' '+o.psn);
  const deA=o=>o.k==='L'?o.rwy+' → '+o.psn:o.k==='S'?o.psn+' → '+o.rwy:o.psn+' → '+o.dest;
  const TIPO={frente:'de frente',cruce:'en un cruce',pegado:'muy seguidos',spot:'con el spot o el empuje ocupado',regla:'por una restricción'};
  const porQue=c=>c.regla?` (${esc(RG.frase(RG.todas().find(r=>r.id===c.regla)||{}))})`:donde(c);
  const donde=c=>c.ref?' en '+esc(c.ref):'';
  const fila=(o,txt,att)=>`<button ${att} class="${o===SEL?'on':''}" style="--c:${COL[o.k]}"><b>${ICO[o.k]} ${nomV(o)}</b><small>${deA(o)}</small><span>${txt}</span></button>`;
  function calles(h){ /* minutos con al menos un avión y máximo a la vez, en la hora h */
    const a=h*3600,b=a+3600,m={};
    for(const o of OPS){if(o.t1<a||o.t0>b)continue;for(const z of o.z)if(z.b>a&&z.a<b)(m[z.r]=m[z.r]||[]).push([Math.max(a,z.a),Math.min(b,z.b),o]);}
    return Object.entries(m).filter(([r])=>r!=='CATAM').map(([r,L])=>{L.sort((x,y)=>x[0]-y[0]);let oc=0,f=a;for(const [i,j] of L){if(j>f){oc+=j-Math.max(f,i);f=j;}}
      const q=[];for(const [i,j] of L)q.push([i,1],[j,-1]);q.sort((x,y)=>x[0]-y[0]||x[1]-y[1]);let n=0,mx=0;for(const x of q){n+=x[1];mx=Math.max(mx,n);}
      return{r,oc:oc/36,mx,n:new Set(L.map(x=>x[2])).size};}).sort((x,y)=>y.oc-x.oc);
  }
  function muestra(todo,juega){
    if(!activa())return;
    $('plsHora').textContent=hms(T,1);const R=$('plsT');if(document.activeElement!==R||juega||todo)R.value=T;
    fecha();if(!juega)lienzo();
    if(!LISTO)return;
    const n=k=>VIVAS.filter(o=>o.k===k).length,ref=new Map();
    $('plsRes').innerHTML=VIVAS.length?`<b>${VIVAS.length}</b> en movimiento <span class="pls-n">🛬 ${n('L')} · 🛫 ${n('S')}${n('T')?' · 🔁 '+n('T'):''}</span>`:'Nadie se mueve ahora';
    if($('plPanel').classList.contains('min')&&M.chico()&&!todo)return;
    for(const o of VIVAS)for(const z of o.z)if(z.a<=T&&T<z.b)ref.set(z.r,(ref.get(z.r)||0)+1);
    pon('plmAhora',VIVAS.length?VIVAS.map(o=>fila(o,FASE[o.s.fase](o),`data-o="${o.i}"`)).join(''):`<p class="pl-vacio">${OPS.length?'Reproduce o mueve la barra para ver el siguiente movimiento.':C.src==='mias'?'Todavía no tienes operaciones. Agrégalas abajo, en «Mis operaciones».':'No hay operaciones para simular.'}</p>`);
    const h=Math.floor(T/3600),hh=dos(h)+':00 a '+dos(h+1)+':00';
    if(h!==HORA||todo){HORA=h;HC=calles(h);
      $('plmCalT').textContent='Calles de rodaje · '+hh;
      const E1=EV.filter(e=>e.t>=h*3600&&e.t<h*3600+3600),esp=E1.filter(e=>e.c===e.o.por),hi=E1.length-esp.length;
      $('plmCoiT').textContent=(C.esp?'Quién espera':'Coincidencias')+' · '+hh+(E1.length?' ('+E1.length+')':'');
      pon('plmCoi',E1.length?E1.slice(0,60).map(e=>{const i=EV.indexOf(e);
        return e.c===e.o.por?fila(e.o,`${hms(e.t)} · Espera <b>${dura(e.o.d)}</b> ${e.o.k==='L'?'al dejar la pista':'en la PSN'} para no coincidir ${TIPO[e.c.tipo]} con ${nomV(e.c.o)}${porQue(e.c)}.`,`data-e="${i}"`)
          :fila(e.o,`${hms(e.t)} · Coincide ${TIPO[e.c.tipo]} con ${nomV(e.c.o)} (${deA(e.c.o)})${porQue(e.c)}.`,`data-e="${i}"`);}).join('')+(E1.length>60?`<small class="lp-note">Y ${E1.length-60} más en esta hora.</small>`:'')
        :`<p class="pl-vacio">${C.esp?'En esta hora nadie tiene que esperar.':'En esta hora no coincide nadie.'}</p>`);
      const W=OPS.filter(o=>o.lim.length&&o.t0>=h*3600&&o.t0<h*3600+3600);
      $('plmRegT').textContent='Restricciones que no se cumplen · '+hh+(W.length?' ('+W.length+')':'');
      pon('plmReg',W.length?W.slice(0,40).map(o=>fila(o,`${hms(o.t0)} · cat. ${o.cat}. ${o.lim.map(r=>esc(RG.frase(r))).join(' ')}`,`data-o="${o.i}"`)).join(''):'<p class="pl-vacio">En esta hora todos cumplen los límites.</p>');}
    const K=[...HC];for(const r of ref.keys())if(!K.some(x=>x.r===r))K.push({r,oc:0,mx:1,n:1});
    pon('plmCal',K.length?`<table class="plm-tab"><thead><tr><th>Calle</th><th>Ocupada en la hora</th><th title="Máximo de aviones a la vez">Máx.</th><th>Ahora</th></tr></thead><tbody>${K.slice(0,TODAS?99:8).map(x=>`<tr class="${ref.has(x.r)?'oc':''}"><td><b>${esc(x.r)}</b></td><td><i style="--w:${Math.round(x.oc)}%"></i><span>${Math.round(x.oc)} %</span></td><td>${x.mx}</td><td>${ref.get(x.r)||'—'}</td></tr>`).join('')}</tbody></table>${K.length>8?`<button class="pl-b" data-mascal>${TODAS?'Ver menos':'Ver las '+K.length+' calles'}</button>`:''}`:'<p class="pl-vacio">Ninguna calle se usa en esta hora.</p>');
    selec();
  }
  let HC=[],TODAS=false,FEC=null;
  /* qué día se está mirando, en el aviso común de 46-fecha-vista.js; solo cambia con el minuto */
  function fecha(){
    const m=Math.floor(T/60)*60,x=!activa()?null:C.src==='real'&&REAL.t0?REAL.t0+m:(C.src==='mias'?'Solo tus operaciones · ':'Día de ejemplo · ')+hms(m);
    if(x!==FEC){FEC=x;fechaVista(x);}}
  function selec(){
    if(!SEL){pon('plmSel','');return;}
    const o=SEL,c=nombres(o);
    pon('plmSel',`<div class="pl-res plm-sel" style="--c:${COL[o.k]}"><div class="pl-tit">${ICO[o.k]} ${nomV(o)} · ${deA(o)}</div>
      ${o.sup?'<p>🕓 Salida supuesta: no se conoce el vuelo con que sigue este avión y la PSN la necesita otro.</p>':o.est&&(o.est.esp==='hab'||o.est.esp==='sal'&&o.k==='S'||o.est.esp==='aire')?`<p>🕓 ${o.est.esp==='aire'?'Viene en el aire; la hora es calculada':'Esperado por su horario habitual, todavía sin señal'}.</p>`:''}<p>${o.k==='L'?`Aterriza a las <b>${hms(o.tp)}</b> y deja la pista por <b>${o.x.x}</b>`:`Sale de la PSN a las <b>${hms(o.V.a)}</b>${o.x.s?' por el spot '+`<span class="pl-chip">${o.x.s}</span>`:''}`}. Rueda por <b>${c||'la calle de acceso'}</b> y ${o.k==='S'?`despega a las <b>${hms(o.tp)}</b>`:`llega a la PSN a las <b>${hms(o.V.c+15)}</b>`}.</p>
      ${o.d>=1?`<p>⏳ Esperó ${dura(o.d)}${o.por?' por '+nomV(o.por.o)+porQue(o.por):''}.</p>`:''}${o.k==='S'&&o.tp-o.V.c>=30?`<p>⏳ ${dura(o.tp-o.V.c)} en el punto de espera de la pista.</p>`:''}
      ${o.lim.length?`<div class="pl-aviso">🚧 Categoría ${o.cat}. ${o.lim.map(r=>esc(RG.frase(r))).join(' ')}</div>`:''}
      <button class="pl-b" data-suelta>✕ Soltar</button></div>`);
  }
  const nombres=o=>o.z.filter((z,i)=>(z.b-z.a>12||o.z.length===1)&&(!i||o.z[i-1].r!==z.r)).map(z=>z.r).filter((r,i,a)=>r!==a[i-1]).join(' · ');
  function tira(){ /* aviones a la vez cada 5 minutos, y en rojo donde hay coincidencias sin resolver */
    const n=new Array(288).fill(0),x=new Set(EV.filter(e=>e.c!==e.o.por).map(e=>Math.floor(e.t/300)));
    for(const o of OPS)for(let i=Math.max(0,Math.floor(o.t0/300));i<=Math.min(287,Math.floor(o.t1/300));i++)n[i]++;
    const m=Math.max(4,...n);let a='',b='';n.forEach((q,i)=>{if(!q)return;const h=26*q/m,s=`M${i} 30V${(30-h).toFixed(1)}h.8V30z`;if(x.has(i))b+=s;else a+=s;});
    $('plsTira').innerHTML=`<path class="a" d="${a}"/><path class="b" d="${b}"/>`;
  }
  const bot=(g,v,txt)=>`<button data-c="${g}" data-v="${v}" class="${String(C[g])===String(v)?'on':''}">${txt}</button>`;
  const grupo=(t,l)=>`<div class="pl-lab">${t}</div><div class="pl-seg plm-seg" role="group" aria-label="${t}">${l.join('')}</div>`;
  function opciones(){
    pon('plmOpc',grupo('Vuelos',[bot('src','banco','Día de ejemplo'),bot('src','real','Vuelos reales'),bot('src','mias','Solo los míos')])
      +(C.src==='real'&&REAL.dias.length?`<label class="pl-sel">Día<select id="plmDia">${REAL.dias.map(d=>`<option value="${d.d}"${d.d===REAL.dia?' selected':''}>${d.d} (${d.n} ${d.esp?'esperados':'movimientos'})</option>`).join('')}</select></label>`:'')
      +(window.__tray?'':grupo('Cuando dos coinciden',[bot('esp',true,'Esperan su turno'),bot('esp',false,'Sin esperas')]))
      +(C.src==='real'?grupo('Pistas',[bot('pis','uso','Las que se usaron'),bot('pis','mano','Las que yo elija')]):'')
      +(C.src==='real'&&C.pis==='uso'?`<small class="lp-note">La pista de cada avión sale de su señal. Si no se vio, sigue el sentido de los demás a esa hora o el del viento.</small>`:grupo('Sentido de la operación',[bot('dir','14','Por las 14'),bot('dir','32','Por las 32')])
      +grupo('Aterrizan por',[bot('lle','amb','Las dos'),bot('lle','n',PIS('n')),bot('lle','s',PIS('s'))])
      +grupo('Despegan por',[bot('sal','amb','Las dos'),bot('sal','n',PIS('n')),bot('sal','s',PIS('s'))]))
      +grupo('Velocidad de rodaje',[10,15,20].map(v=>bot('v',v,v+' nudos')))
      +grupo('Empuje y encendido',[3,5,7].map(v=>bot('emp',v,v+' min')))
      +grupo('Los traslados van',[bot('tr','rem','Remolcados'),bot('tr','rod','Por sus propios medios')])
      +(C.tr==='rem'?grupo('Velocidad con remolque',[5,8,10].map(v=>bot('vt',v,v+' nudos'))):'')
      +grupo('Separación en la misma pista',[60,90,120].map(v=>bot('sep',v,dura(v))))
      +`<small class="lp-note tv-nota">${LISTO?`Se simulan <b>${OPS.length}</b> movimientos.${FUERA?` ${FUERA} estancias quedaron por fuera porque su PSN no está en este mapa.`:''}${SINR?` ${SINR} no ${window.__tray?'se dibujan porque no cabían sin tocar a otro avión, o no tienen ruta':'tienen ruta con las calles abiertas a su hora'}.`:''}${MOVI?` ${MOVI} llegadas van a una PSN cercana, porque en la suya se tocaban con un vecino.`:''} `:''}${C.src==='banco'?'En el día de ejemplo la llegada lleva el número del vuelo que ese avión saca después. ':C.src==='real'?'Las horas salen de la señal de cada avión y son aproximadas; la PSN es la que se vio o, si no, la que propone la asignación. ':''}Con «Las dos», cada avión usa la pista que le quede más rápido. Es una simulación para analizar, no reemplaza las instrucciones de la torre.</small>`);
  }
  let FO={k:'S',psn:'',dest:'',hora:'',v:'',cat:'C'};
  function mias(){
    $('plmMiasT').textContent='➕ Mis operaciones'+(MIAS.length?' ('+MIAS.length+')':'');
    const sel=(id,t,v)=>`<label class="pl-sel">${t}<select data-f="${id}"><option value="">Elige…</option>${M.LISTA.filter(i=>M.cabe(i,FO.cat)).map(i=>`<option${i===v?' selected':''}>${i}</option>`).join('')}</select></label>`;
    pon('plmForm',`<div class="pl-seg plm-seg" role="group" aria-label="Tipo">${['S','L','T'].map(k=>`<button data-k="${k}" class="${FO.k===k?'on':''}">${ICO[k]} ${NOM[k]}</button>`).join('')}</div>
      <div class="pl-dos">${sel('psn',FO.k==='L'?'Llega a la PSN':'Sale de la PSN',FO.psn)}${FO.k==='T'?sel('dest','A la PSN',FO.dest):''}</div>
      <div class="pl-dos"><label class="pl-sel">${FO.k==='L'?'Aterriza':'Sale'} a las<input type="time" data-f="hora" value="${FO.hora||hms(T+300)}"></label><label class="pl-sel">Vuelo<input type="text" data-f="v" maxlength="10" placeholder="Opcional" value="${esc(FO.v)}"></label>
      <label class="pl-sel plm-cat">Cat.<select data-f="cat">${['B','C','D','E','F'].map(c=>`<option${c===FO.cat?' selected':''}>${c}</option>`).join('')}</select></label></div><small class="lp-note">Solo salen las PSN que admiten categoría ${FO.cat}.</small>
      <button class="pl-b" data-agrega>➕ Agregar a la simulación</button><small class="lp-note">También puedes tocar la PSN en el mapa. Se guardan en este equipo y se suman a los vuelos que tengas elegidos.</small>`);
    pon('plmLista',MIAS.map((o,i)=>`<div class="plm-mia" style="--c:${COL[o.k]}"><span><b>${ICO[o.k]} ${esc(o.v||NOM[o.k])}</b> ${hms(o.t)} · ${o.k==='T'?o.psn+' → '+o.dest:'PSN '+o.psn} · cat. ${o.cat}</span><button data-quita="${i}" aria-label="Quitar">✕</button></div>`).join('')+(MIAS.length>1?'<button class="pl-b" data-quitat>Quitar todas</button>':''));
  }
  function elige(o,centra){
    SEL=o;if(o&&centra){const s=o.t0<=T&&T<o.t1?estado(o,T):null;if(s)goTo({k:Math.max(cam.k,.2),cx:s.x,cy:s.y+(M.chico()?vh()*.2/Math.max(cam.k,.2):0)},M.chico()?0:260);}
    muestra(true);if(o)$('plBody').scrollTop=0;}

  const panel=$('plPanel');
  $('plMulti').addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.o!==undefined)elige(OPS[+d.o]===SEL?null:OPS[+d.o],true);
    else if(d.e!==undefined){const v=EV[+d.e];if(!v)return;if(JUEGA)para();T=Math.max(0,(v.c===v.o.por?v.t+Math.min(20,v.o.d/2):v.c.t-4));const n=red().N[v.c.nodo];VIVAS=OPS.filter(o=>o.t0<=T&&T<o.t1);
      SEL=v.o;M.encuadra({x1:n[0]-500,y1:n[1]-400,x2:n[0]+500,y2:n[1]+400});muestra(true);$('plBody').scrollTop=0;}
    else if('suelta' in d){SEL=null;muestra(true);}
    else if('mascal' in d){TODAS=!TODAS;muestra(true);}
    else if(d.c){const v=typeof C[d.c]==='number'?+d.v:typeof C[d.c]==='boolean'?d.v==='true':d.v;if(C[d.c]===v&&d.c!=='src')return;
      const antes=C[d.c];C[d.c]=v;if(d.c==='src')sueltaVivo();
      if(d.c==='src'&&v==='real'){$('plsRes').textContent='Trayendo los vuelos reales…';try{await traeReal();}catch(x){C.src=antes==='real'?'banco':antes;toast('No se pudieron traer los vuelos reales: '+x.message+'.',true);}}
      guardaC();opciones();arma();}
    else if(d.k){FO.k=d.k;mias();}
    else if('agrega' in d)agrega();
    else if(d.quita!==undefined){MIAS.splice(+d.quita,1);guardaO();mias();arma();}
    else if('quitat' in d){MIAS=[];guardaO();mias();arma();}
  });
  function agrega(){
    const m=/^(\d\d):(\d\d)/.exec(($('plmForm').querySelector('[data-f=hora]')||{}).value||'');
    if(!FO.psn||(FO.k==='T'&&!FO.dest)){toast('Elige la PSN.',true);return;}
    if(FO.k==='T'&&FO.dest===FO.psn){toast('El destino tiene que ser otra PSN.',true);return;}
    if(!m){toast('Escribe la hora.',true);return;}
    const o={k:FO.k,psn:FO.psn,t:+m[1]*3600+ +m[2]*60,v:FO.v.trim(),cat:FO.cat};if(o.k==='T')o.dest=FO.dest;
    const p=P[o.k==='T'?o.dest:o.psn];
    MIAS.push(o);guardaO();if(o.t<T||o.t>T+600)T=Math.max(0,o.t-30);FO.v='';FO.hora='';mias();
    arma().then(()=>{const x=OPS.find(q=>q.mia===o);if(!x){if(LISTO)toast('Esa operación no tiene ruta con las calles que están abiertas.',true);return;}SEL=x;muestra(true);$('plBody').scrollTop=0;
      toast(CATS.indexOf(p.max)<CATS.indexOf(o.cat)?`Agregada, pero la PSN ${o.k==='T'?o.dest:o.psn} admite hasta categoría ${p.max}.`:'Agregada a la simulación.',CATS.indexOf(p.max)<CATS.indexOf(o.cat));});
  }
  $('plMulti').addEventListener('input',e=>{const f=e.target.dataset.f;if(f)FO[f]=e.target.value;
    if(f==='cat'){const q=['psn','dest'].filter(k=>FO[k]&&!M.cabe(FO[k],FO.cat));if(q.length)toast(`La PSN ${q.map(k=>FO[k]).join(' y la ')} no admite${q.length>1?'n':''} categoría ${FO.cat}. Elige otra.`,true);q.forEach(k=>FO[k]='');mias();}}); /* v147 */
  $('plMulti').addEventListener('change',async e=>{if(e.target.id==='plmDia'){sueltaVivo();await traeReal(e.target.value);arma();}});
  $('plsPlay').onclick=()=>{if(JUEGA)sueltaVivo();JUEGA?para():anda();};
  $('plsAhora').onclick=()=>VA?(sueltaVivo(),para()):ahora();
  $('plsAtr').onclick=()=>va(T-300);$('plsAde').onclick=()=>va(T+300);
  $('plsT').addEventListener('input',e=>{sueltaVivo();T=+e.target.value;if(!pendT)pendT=requestAnimationFrame(()=>{pendT=0;muestra();});});let pendT=0;
  const vel=()=>document.querySelectorAll('#plsVel button').forEach(b=>b.classList.toggle('on',+b.dataset.x===C.x));
  $('plsVel').onclick=e=>{const b=e.target.closest('[data-x]');if(b){if(VA&&b.dataset.x!=='1')XANT=0,sueltaVivo();C.x=+b.dataset.x;guardaC();vel();}};vel();

  /* tocar un avión lo elige; tocar una PSN la pone en «Mis operaciones» */
  let baja=null,ignora=0;
  svg.addEventListener('pointerdown',e=>{baja=activa()?[e.clientX,e.clientY]:null;},true);
  svg.addEventListener('pointerup',e=>{const q=baja;baja=null;if(!q||Math.hypot(e.clientX-q[0],e.clientY-q[1])>8)return;
    let m=null;for(const [o,x,y] of PUNTOS){const d=Math.hypot(x-e.clientX,y-e.clientY);if(d<24&&(!m||d<m.d))m={o,d};}
    if(m){ignora=performance.now();elige(m.o);}},true);
  const _hn=handleNodeTap;
  handleNodeTap=function(id){
    if(!activa())return _hn(id);
    if(performance.now()-ignora<400||!PLT.psn[id])return;
    if(!M.cabe(id,FO.cat)){toast(`La PSN ${id} no admite categoría ${FO.cat} (hasta ${P[id].max}).`,true);return;}
    if(FO.k==='T'&&FO.psn&&id!==FO.psn)FO.dest=id;else FO.psn=id;
    $('plmMias').open=true;panel.classList.remove('min');mias();$('plmMias').scrollIntoView({block:'nearest'});
  };

  /* la llama 45-plataforma.js en cada pinta(): entrar, salir, o rehacer si cambiaron calles o spots */
  function sinc(){
    const on=activa();cv.hidden=!on;
    if(!on){if(JUEGA)para();fecha();return;}
    try{leyPinta();}catch(e){}
    if(firma()===FIRMA){muestra(true);return;}
    opciones();mias();muestra(true);asegura();
  }
  const firma=()=>ST.cerr.join()+JSON.stringify(M.ED())+RG.ver;
  /* v132: deja el día armado con las calles, spots y restricciones de ahora; también lo pide 48b-plataforma-tiempos.js */
  let ARMA=null;
  function asegura(){
    if(firma()===FIRMA&&ARMA)return ARMA;
    FIRMA=firma();LISTO=false;TURNO++;
    return ARMA=(C.src==='real'&&!REAL.stays?traeReal().catch(x=>{C.src='banco';toast('No se pudieron traer los vuelos reales: '+x.message+'. Se usa el día de ejemplo.',true);}):pausa()).then(arma);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&JUEGA)para();else if(!document.hidden&&VA&&activa()&&LISTO){if(seg()>=DIA)ahora();else{T=seg();anda();refresca();}}});
  addEventListener('resize',()=>{if(activa())requestAnimationFrame(lienzo);});
  window.__platVarias={prepara,rutasDe:o=>pistasOp(o).flatMap(w=>rutas(o,w).map(x=>({w,x}))),elige,nomV,deA,FASE,COL,ICO,ROLL,dibuja3d:f=>{L3=f;lienzo();},get ests(){return ESTS;},get parq(){return PARQ;},get sel(){return SEL;},get juega(){return JUEGA;},get real(){return C.src==='real'&&REAL.t0?REAL.t0:null;},sinc,asegura,sondea,mide,cambia,deOp,firma,C,arma,va,estado,get T(){return T;},get listo(){return LISTO;},get ops(){return OPS;},get ev(){return EV;},get mias(){return MIAS;},anda,para(){sueltaVivo();para();},ahora,refresca,get vivo(){return VA;},get ocupado(){return OCUPADO;},cotejo,calles,get sinRuta(){return SINR;},get sinLista(){return SINL;},get puntos(){return PUNTOS;}};
  if(/^#ahora/.test(location.hash)&&PAGINA==='sim'){try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}FIRMA=firma();sinc();setTimeout(ahora,0);}
  else if(activa())sinc();
})();
