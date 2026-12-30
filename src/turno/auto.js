/* ===================== v152: LOS VUELOS ENTRAN SOLOS =====================
   Junta lo que deja el robot (tools/envivo.py y tools/operacion.py, rama envivo) y lo pasa al plan:
   parqueados (foto en vivo), lo que viene en el aire, lo que aterrizó y despegó, y lo que se espera
   porque se repite en los días guardados.  Con la clave de Flightradar24 del equipo, también sus llegadas.
   Un movimiento automático lleva au:1 y además:
     kl / ks   indicativo con que llega / con que sale          est  de dónde sale la llegada (EST)
     es        de dónde sale la salida: real | hab | tab         p    qué tan seguido se repite (0 a 1)
     prop:1    la PSN la propuso la aplicación                   psnF:1  la PSN la puso el usuario
     fijo:1    el usuario lo editó: ya no se le cambia nada
   Y en cualquiera, para comparar: f0/f1/fp lo primero que se previó (llegada a la PSN, salida, PSN) y r0/r1/rp lo real. */
const AU={t:null,it:null,dias:null,fr:null,frT:0,frErr:'',itT:0,err:'',n:{},ya:0};
const AU_U=n=>VIVO_URL.replace(/envivo\.json$/,n);
const EST={psn:'parqueado',tierra:'aterrizó',aire:'viene en el aire',hab:'se espera por itinerario habitual'};
const auto=()=>S.cfg.autoV!==0;
const ck=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const lista=x=>Array.isArray(x)?x:[];
async function auPide(n){const r=await fetch(AU_U(n)+'?t='+Math.floor(Date.now()/60000),{cache:'no-store'});if(!r.ok)throw 0;return r.json();}
/* los tiempos medidos se guardan también en este equipo, para que sirvan sin internet */
try{AU.dias=JSON.parse(localStorage.getItem(KP+'dias')||'null');}catch(e){}
async function auTrae(mano){
  const t=ahora();
  try{const d=await auPide('turno.json');if(!d||!d.epoch)throw 0;AU.t=d;AU.err='';}catch(e){AU.err='No se pudo traer la operación automática';}
  if(t-AU.itT>H||mano){
    try{const d=await auPide('itinerario.json');if(d&&d.dias){AU.it=d;AU.itT=t;}}catch(e){}
    try{const d=await auPide('dias.json');if(d&&d.dias&&Object.keys(d.dias).length){AU.dias=d;try{localStorage.setItem(KP+'dias',JSON.stringify(d));}catch(e){}VER++;}}catch(e){}}
  await auFr(mano);}
/* Flightradar24 (API oficial): lo que viene hacia El Dorado con su hora estimada. Gasta créditos de la cuenta
   del usuario, así que respeta cada cuánto lo puso en el menú de inicio (0 = solo con «Actualizar»). */
async function auFr(mano){
  let c=null;try{c=JSON.parse(localStorage.getItem('psn_v105_fr24')||'null');}catch(e){}
  if(!c||!c.token||c.pos===false)return;const t=ahora(),cada=Math.max(+c.int||0,10)*60;
  if(!mano&&(!+c.int||t-AU.frT<cada-5))return;AU.frT=t;
  try{const r=await fetch((c.base||'https://fr24api.flightradar24.com/api').replace(/\/+$/,'')+'/live/flight-positions/full?airports=inbound:SKBO',{headers:{Authorization:'Bearer '+c.token,Accept:'application/json','Accept-Version':'v1'}});
    if(!r.ok)throw new Error('respondió '+r.status);const j=await r.json();
    AU.fr={epoch:t,l:lista(j.data).map(d=>({icao:String(d.hex||'').toLowerCase(),cs:d.callsign||d.flight||'',eta:Date.parse(/Z|[+-]\d\d:?\d\d$/.test(d.eta||'')?d.eta:d.eta+'Z')/1000,o:d.orig_icao||'',tipo:d.type||'',mat:d.reg||'',alt:d.alt})).filter(d=>d.cs&&isFinite(d.eta)&&d.alt!==0)};AU.frErr='';
    try{localStorage.setItem('psn_v153_frll',JSON.stringify(AU.fr));}catch(e){} /* para las líneas del tiempo y Tiempo real (RDAT) */
  }catch(e){AU.frErr=e.message;}}

/* ---------- tiempos reales ---------- */
const RODA={in:8,out:15}; /* minutos supuestos mientras no haya suficientes medidos */
const medR=k=>{const x=AU.t&&AU.t.med&&AU.t.med[k];return x&&x[0]>=15?x[1]:null;};
const roda=k=>(S.cfg.real!==0&&medR(k)||RODA[k])*60;
/* minutos en la PSN que muestran los datos: del aterrizaje al despegue, menos los dos rodajes; null si no alcanza */
function enPsn(c){const x=AU.dias&&AU.dias.cat&&AU.dias.cat[c];return x&&x[0]>=20?Math.max(25,Math.round((x[1]-(medR('in')||RODA.in)-(medR('out')||RODA.out))/5)*5):null;}
const durMin=c=>(S.cfg.real!==0&&enPsn(c)||perEstCorta(c))*60;

/* ---------- armar lo que se sabe ---------- */
const auCat=(tipo,cs,op)=>{const k=tipo?perModelo(tipo):'',m=modelGroups[k]?k:'';return{m,cat:catOf(m)||catOf(k)||catDe({vuelo:'',cs,op})};};
const auOp=(cs,ap)=>opCs({cs,intl:ap&&ap!=='SKBO'?!/^SK/.test(ap):undefined});
function auArma(t,b){
  const A=[],T=AU.t||{},fresco=T.epoch&&t-T.epoch<2*H,dd=AU.it?Object.values(AU.it.dias):[],rot=AU.it&&AU.it.rot||{};
  const por=(cs,icao,x,h)=>A.find(a=>(icao&&a.icao===icao||cs&&a.cs===cs)&&Math.abs(a.x-x)<h*H);
  /* llegadas, de lo más seguro a lo menos seguro */
  for(const y of lista(T.ater))if(ck(y.cs)||y.icao)A.push({cs:ck(y.cs),icao:y.icao,x:y.t,est:'tierra',psn:P[y.psn]?y.psn:'',q:y.q,o:'',tipo:''});
  for(const v of LV.epoch&&t-LV.epoch<H?LV.l:[]){let a=A.filter(y=>y.icao===v.icao&&y.x<LV.epoch).sort((p,q)=>q.x-p.x)[0];
    if(!a){a={cs:'',icao:v.icao,x:(v.desde||LV.epoch)-roda('in'),o:'',tipo:''};A.push(a);}
    a.vivo=v;a.est='psn';a.psn=v.psn;a.t0=Math.min(v.desde||LV.epoch,LV.epoch);if(a.t0<a.x)a.t0=a.x+roda('in');}
  /* el mismo avión que aterrizó dos veces: solo la última estancia sigue abierta */
  const aire=(AU.fr&&t-AU.fr.epoch<40*60?AU.fr.l:[]).concat(fresco&&T.ll_epoch&&t-T.ll_epoch<75*60?lista(T.llegan):[]);
  for(const y of aire){const cs=ck(y.cs);if(y.eta<t-20*60||y.eta>b||por(cs,'',y.eta,4))continue;A.push({cs,icao:y.icao,x:y.eta,est:'aire',o:y.o||'',tipo:y.tipo||'',mat:y.mat||''});}
  for(const d of dd)for(const [cs,x,p,mm,o,tipo] of lista(d.ll)){const k=ck(cs),a=A.find(y=>y.cs===k&&Math.abs(y.x-x)<6*H);
    if(a){a.o=a.o||o;a.tipo=a.tipo||tipo;a.p=p;a.hx=x;continue;}
    if(x>t-35*60&&x<b)A.push({cs:k,icao:'',x,est:'hab',p,mm,o,tipo});}
  /* salidas */
  const D=[];for(const y of lista(T.desp))D.push({cs:ck(y.cs),icao:y.icao,x:y.t,es:'real',psn:P[y.psn]?y.psn:'',q:y.q,o:'',tipo:''});
  for(const d of dd)for(const [cs,x,p,mm,o,tipo] of lista(d.sa)){const k=ck(cs),a=D.find(y=>y.cs===k&&Math.abs(y.x-x)<6*H);if(a){a.o=a.o||o;a.tipo=a.tipo||tipo;a.hx=x;continue;}
    if(x>t-20*60&&x<b+2*H)D.push({cs:k,icao:'',x,es:'hab',p,mm,o,tipo});}
  D.sort((p,q)=>p.x-q.x);A.sort((p,q)=>p.x-q.x);
  const une=(a,d)=>{a.d=d;d.a=a;};
  for(const d of D)if(d.es==='real'){const a=A.filter(y=>!y.d&&y.icao===d.icao&&y.x<d.x&&y.est!=='aire').pop();if(a&&!(a.vivo&&d.x<a.t0))une(a,d);}
  const libre=k=>D.find(d=>!d.a&&d.cs===k);
  for(const a of A)if(!a.d&&a.vivo){const k=ck(a.vivo.cs);if(k&&k!==a.cs&&D.some(d=>d.cs===k)&&!A.some(y=>y!==a&&y.cs===k)){const d=libre(k);if(d&&d.x>t-20*60)une(a,d);}}
  for(const a of A)if(!a.d&&rot[a.cs]){const d=libre(ck(rot[a.cs]));if(d&&d.x>a.x+35*60&&d.x<a.x+14*H)une(a,d);}
  /* las demás, por orden: el avión de esa aerolínea, de tamaño parecido, que lleva más tiempo listo */
  const al=k=>codeOf({cs:k})||k.slice(0,3);
  for(const d of D){if(d.a||d.es==='real')continue;const c=auCat(d.tipo,d.cs).cat,op=auOp(d.cs,d.o);
    const a=A.find(y=>!y.d&&y.est!=='aire0'&&y.cs&&al(y.cs)===al(d.cs)&&y.x+(ic(c)>ic('C')?80:45)*60<d.x&&d.x-y.x<7*H&&(!y.tipo||auCat(y.tipo,y.cs).cat===c)&&(op==='carga')===(auOp(y.cs,y.o)==='carga'));if(a)une(a,d);}
  /* de ahí salen los movimientos */
  const o=[];
  for(const a of A){if(!a.vivo&&(!/^[A-Z]{3}\d/.test(a.cs)||auOp(a.cs)==='ga'))continue; /* la aviación general va a sus hangares */
    const v=a.vivo,d=a.d,tp=a.tipo||(v&&v.tipo)||(d&&d.tipo)||'',cs=a.cs||(v&&ck(v.cs))||'';
    let op=v&&!a.o?v.op:auOp(cs,a.o);if(op==='nal'&&d&&auOp(d.cs,d.o)==='int')op='int';
    const g=auCat(tp,cs,op);if(v&&!g.m){g.m=modelGroups[v.modelo]?v.modelo:'';g.cat=catOf(g.m)||v.cat;}
    const t0=r5(a.t0||a.x+roda('in')),real=d&&d.es==='real';let t1=real?r5(d.x-roda('out')):d?r5(d.x-roda('out')):0;
    if(!d||t1<t0+15*60)t1=t0+durMin(g.cat);if(!real&&(a.est==='psn'||a.est==='tierra')&&t1<t+15*60)t1=Math.ceil((t+30*60)/300)*300;
    if(real&&t1<=t0)t1=t0+300;
    if(!v&&!d&&a.est==='tierra'&&t>t0+durMin(g.cat)+90*60)continue; /* ni se ve ni se sabe de su salida: ya se habrá ido */
    const gen=!/^[A-Z]{3}\d/.test(cs)&&!vuelo(cs);
    o.push({v:gen?'':fv(cs),vs:d?fv(d.cs):'',kl:gen?'':cs,ks:d?d.cs:'',icao:a.icao||(d&&d.icao)||'',mat:(v&&v.matricula)||a.mat||(gen?cs:''),m:g.m,cat:g.cat,op,psn:(v&&a.psn)||psnMed(a.psn,a.q,cs,g.m)||(real&&psnMed(d.psn,d.q,cs,g.m))||'',t0,t1,sup:real?0:1,est:a.est,es:d?d.es:'',p:a.p||0,
      r0:a.est==='psn'||a.est==='tierra'?t0:0,r1:real?t1:0,rp:(v&&a.psn)||psnMed(a.psn,a.q,cs,g.m)||'',nota:[a.o&&'de '+a.o,d&&d.o&&'a '+d.o].filter(Boolean).join(', ')});}
  /* salidas sin llegada conocida: el avión ya estaba aquí (durmió en Bogotá o llegó sin señal) */
  for(const d of D){if(d.a||d.es==='real'&&d.x<t-H)continue;const op=auOp(d.cs,d.o),g=auCat(d.tipo,d.cs,op),t1=r5(d.x-roda('out')),real=d.es==='real';
    if(!/^[A-Z]{3}\d/.test(d.cs)||op==='ga'||t1<t-H)continue;
    o.push({v:'',vs:fv(d.cs),kl:'',ks:d.cs,icao:d.icao||'',mat:'',m:g.m,cat:g.cat,op,psn:real&&psnMed(d.psn,d.q,d.cs,g.m)||'',t0:t1-ANT[g.cat]*60,t1,sup:real?0:1,est:'',es:d.es,p:d.p||0,r0:0,r1:real?t1:0,rp:'',nota:d.o?'a '+d.o:''});}
  return o.filter(x=>x.t1>t-H&&x.t0<b);}

/* ---------- pasarlo al plan sin tocar lo que hizo el usuario ---------- */
function sinc(){
  if(!auto()||hayEj()||!LV.epoch&&!AU.t&&!AU.it&&!AU.fr)return false;
  const t=ahora(),w=W();
  const b=Math.max(t+9*H,w.a<t+DIA?w.b+H:0),X=auArma(t,b),antesJ=JSON.stringify(S.plan),usa=new Set(),no=lista(S.cfg.no).filter(n=>n.t>t-DIA);
  const avion=(m,x)=>!!m.icao&&m.icao===x.icao&&m.t0<x.t1+H&&x.t0<m.t1+3*H;
  const antesDe=(m,x)=>!!m.r1&&x.t0>=m.r1; /* m ya salió: x es otra venida del mismo avión */
  const igual=(m,x)=>!antesDe(m,x)&&(avion(m,x)||x.kl&&(m.kl===x.kl||mismoV(m.v,x.v))&&Math.abs(m.t0-x.t0)<6*H||x.ks&&(m.ks===x.ks||mismoV(m.vs,x.vs))&&Math.abs(m.t1-x.t1)<6*H||mismaM(m.mat,x.mat)&&cruzan(m,x));
  const n={psn:0,aire:0,hab:0,sale:0};
  for(const x of X){
    if(no.some(q=>igual(q,x)))continue;
    let e=S.plan.find(m=>!usa.has(m)&&!m.au&&igual(m,x))||S.plan.find(m=>!usa.has(m)&&!antesDe(m,x)&&avion(m,x))||S.plan.find(m=>!usa.has(m)&&(!m.icao||!x.icao||m.icao===x.icao)&&igual(m,x));
    if(!e){e={id:nid(),src:'auto',au:1,psn:'',f0:x.r0?0:x.t0,f1:x.r1?0:x.t1,fh:t};S.plan.push(e);}
    usa.add(e);n[x.est==='psn'||x.est==='tierra'?'psn':x.est||'sale']++;
    if(!e.au||e.fijo){                                   /* del usuario: solo se completa lo vacío y se anota lo real */
      if(e.f0==null){e.f0=e.t0;e.f1=e.t1;e.fp=e.psn;e.fh=t;}
      for(const k of ['icao','mat','m','kl','ks'])if(x[k]&&!e[k])e[k]=x[k];
      if(e.m&&catOf(e.m))e.cat=catOf(e.m);
      if(e.fijo||!e.sup){e.est=x.est||e.est;}else if(x.r1){e.t1=Math.max(x.t1,e.t0+300);delete e.sup;}
    }else{
      const q=e.psn;if(e.es!=='real'||x.es==='real'){if(e.ks!==x.ks)e.f1=x.r1?0:x.t1;e.vs=x.vs;e.ks=x.ks;}for(const k of ['v','kl','icao','mat','m','nota','p'])if(x[k])e[k]=x[k];
      Object.assign(e,{cat:x.cat,op:x.op,t0:x.t0,t1:x.t1,est:x.est,es:x.es});x.sup?e.sup=1:delete e.sup;
      if(e.psnF)e.psn=q;else if(x.psn){e.psn=x.psn;delete e.prop;}}
    if(x.r0)e.r0=x.r0;if(x.r1)e.r1=x.r1;if(x.rp)e.rp=x.rp;}
  /* lo automático que ya no se espera sale; lo que ya pasó se guarda 36 horas para comparar */
  const otro=m=>[...usa].some(q=>m.icao&&q.icao===m.icao&&q.t0<m.t1&&m.t0<q.t1);
  S.plan=S.plan.filter(m=>!m.au||m.fijo||usa.has(m)||!otro(m)&&(m.r0||m.r1)&&m.t1<=t&&m.t1>t-36*H||m.r0&&m.t0<=t&&m.t1>t-36*H);
  /* un automático que se dejó de ver no se queda para siempre ocupando la PSN */
  for(const m of S.plan)if(m.au&&!m.fijo&&!usa.has(m)){if(m.t1>t)m.t1=Math.max(m.t0+300,r5(t));
    if(m.es!=='real'&&m.ks&&[...usa].some(q=>q.ks===m.ks&&Math.abs(q.t1-m.t1)<6*H)){m.vs='';m.ks='';m.es='';}} /* esa salida la hizo otro avión */
  auPsn(t);
  if(no.length!==lista(S.cfg.no).length){S.cfg.no=no;guarda('cfg');}
  AU.n=n;AU.ya=t;const c=JSON.stringify(S.plan)!==antesJ;if(c)guarda('plan');auHist();return c;}
/* PSN para lo que viene, con los criterios de siempre; si un avión real ocupa la propuesta, se propone otra */
function auPsn(t){
  const L=S.plan.filter(m=>m.au&&!m.fijo&&!m.psnF);
  const falta=L.filter(m=>!P[m.psn]);
  const mira=L.filter(m=>m.prop&&P[m.psn]&&m.t1>t);
  if(mira.length){VER++;const s=new Set(conflictos().filter(c=>c.s==='mal'&&c.tb>t).flatMap(c=>c.ids));for(const m of mira)if(s.has(m.id)){m.ant=m.psn;m.psn='';falta.push(m);}}
  falta.sort((a,b)=>a.t0-b.t0);
  for(const m of falta){if(m.t1<=t)continue;const c=S.plan.filter(x=>x!==m&&P[x.psn]&&x.t0<m.t1+H&&m.t0<x.t1+H),q=opciones(m,c,true).si[0];m.psn=q?q.id:'';if(q)m.prop=1;delete m.ant;if(q&&!m.fp)m.fp=q.id;}}

/* ---------- lo previsto contra lo real, turno por turno (queda en este equipo) ---------- */
function auHist(){
  const t=ahora(),mitad=v=>{v.sort((a,b)=>a-b);return v.length?[v.length,Math.round(v[Math.floor(v.length/2)]),Math.round(v[Math.floor(v.length*.8)])]:null;};let ca=false;
  for(const x of [t,t-8*H]){const k=turnoDe(x),d=k==='n'&&minDe(x)<360?perISO(x-DIA):perISO(x),a=mantTs(d+'T'+TURNOS[k][1]),b=a+8*H,id=d+k;
    const L=S.plan.filter(m=>m.src!=='ejemplo'),ll=L.filter(m=>m.f0&&m.r0>=(m.fh||0)&&m.r0>=a&&m.r0<b&&m.est!=='hab'),sa=L.filter(m=>m.f1&&m.r1>=(m.fh||0)&&m.r1>=a&&m.r1<b),ps=ll.filter(m=>m.fp&&m.rp);
    if(!ll.length&&!sa.length)continue;
    const h={id,d,k,ll:mitad(ll.map(m=>Math.abs(m.r0-m.f0)/60)),sa:mitad(sa.map(m=>Math.abs(m.r1-m.f1)/60)),psn:[ps.filter(m=>m.fp===m.rp).length,ps.length],fin:t>=b?1:0};
    const i=S.hist.findIndex(y=>y.id===id);if(i<0)S.hist.push(h);else if(JSON.stringify(S.hist[i])!==JSON.stringify(h))S.hist[i]=h;else continue;ca=true;}
  if(ca){S.hist.sort((p,q)=>p.id<q.id?-1:1);S.hist=S.hist.slice(-500);guarda('hist');}}

/* ---------- pantalla ---------- */
function hAuto(){
  const n=AU.n,on=auto(),ej=hayEj(),va=[n.psn&&n.psn+' en tierra',n.aire&&n.aire+' en el aire',n.hab+n.sale>0&&(n.hab+n.sale)+' esperados'].filter(Boolean).join(', '),e=AU.t&&AU.t.epoch;
  return '<div class="auto'+(on?' on':'')+'"><div><b>'+(on?'🤖 Vuelos automáticos':'✋ Vuelos a mano')+'</b> <span>'+(!on?'La aplicación no trae nada sola.':ej?'En pausa mientras esté el ejemplo.':AU.ya?(va||'Sin vuelos por ahora')+(e?'. Datos de las '+hmd(e)+'.':'.'):AU.err||'Trayendo los vuelos…')+(on&&AU.t&&ahora()-e>2*H?' ⚠️ Están viejos.':'')+'</span></div>'+btn('auSw',on?'Pausar':'Activar',on?'chico':'pri chico')+'</div>';}
function dAuto(){return '<section class="ancho"><h3>🤖 Automático</h3><p class="fuente">Con internet, los vuelos entran solos y se corrigen a medida que pasan. Lo que tú escribes o mueves no se toca.</p><ul class="fte">'+
  [['Parqueados',LV.epoch?LV.l.length+' vistos, foto de las '+hmd(LV.epoch):'sin foto todavía','OpenSky y adsb.fi'],
   ['Vienen en el aire',AU.t&&AU.t.ll_epoch?lista(AU.t.llegan).length+', a las '+hmd(AU.t.ll_epoch):'sin datos todavía','OpenSky, hora calculada con la distancia'],
   ['Se esperan',AU.it?'según '+lista(AU.it.base).length+' días guardados':'sin datos todavía','Vuelos que se repiten. No es el itinerario oficial'],
   ['Flightradar24',AU.frErr?'falló: '+AU.frErr:AU.fr?AU.fr.l.length+' llegadas, a las '+hmd(AU.fr.epoch):(()=>{try{return JSON.parse(localStorage.getItem('psn_v105_fr24')||'null')?'solo con «Actualizar»':'sin clave en este equipo';}catch(e){return'sin clave en este equipo';}})(),'Opcional, con la clave que pones en el menú de inicio']].map(([a,b,c])=>'<li><b>'+a+'</b><span>'+esc(b)+'</span><small>'+c+'</small></li>').join('')+
  '</ul><div class="fila">'+btn('auSw',auto()?'Pausar':'Activar',auto()?'':'pri')+btn('auYa','🔄 Actualizar ahora')+'</div></section>';}
const origen=m=>m.au||m.est?[m.est&&EST[m.est],m.est==='hab'&&m.p&&'aparece en '+Math.round(m.p*10)+' de cada 10 días',!m.est&&m.es==='hab'&&'la salida se espera por itinerario habitual',m.est&&m.es==='hab'&&'salida por itinerario habitual',m.es==='real'&&'ya despegó',m.prop&&'PSN propuesta por la aplicación',m.nota].filter(Boolean).join(' · '):'';

/* ---------- Datos: comparar días (el componente está en src/js/42c-comparar-dias.js) ---------- */
let DV='dias';
function hPrev(){
  const diaT=CD.fecha,h=S.hist.slice().reverse();
  return '<section class="tarj"><h2>Lo previsto y lo real, por turno</h2><p class="fuente">Compara la primera hora y la PSN que tuvo cada vuelo en tu plan con lo que pasó. Se llena mientras la aplicación está abierta y queda en este equipo.</p>'+(h.length?'<div class="tabla"><table><thead><tr><th>Turno</th><th>Llegadas</th><th>Diferencia típica</th><th>Salidas</th><th>Diferencia típica</th><th>Misma PSN</th></tr></thead><tbody>'+h.slice(0,60).map(x=>'<tr><td>'+diaT(x.d)+', '+TURNOS[x.k][0].toLowerCase()+(x.fin?'':' (va en curso)')+'</td><td>'+(x.ll?x.ll[0]:0)+'</td><td>'+(x.ll?dur(x.ll[1]*60):'—')+'</td><td>'+(x.sa?x.sa[0]:0)+'</td><td>'+(x.sa?dur(x.sa[1]*60):'—')+'</td><td>'+(x.psn[1]?x.psn[0]+' de '+x.psn[1]:'—')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="fuente">Todavía no hay vuelos previstos que ya hayan pasado.</p>')+'</section>'+CD.acierto();}
