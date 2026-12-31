/* ===================== v151: CENTRO DE TURNO =====================
   Aplicación aparte (carpeta turno/).  Todo en segundos de época y en hora de Bogotá.
   S.plan: movimientos {id,v (vuelo que llega),vs (vuelo que sale),mat,m (modelo),cat,op,psn,t0,t1,nota,src,sup}
           sup: 1 = la hora de salida es supuesta;  src: 'mano'|'vivo'|'tablero'|'archivo'|'ejemplo'
   S.fs:   PSN fuera de servicio {id,psns:[…],t0,t1,mot}   (solo valen para este plan)
   S.nov:  novedades {id,t,k,psn,txt,p (1 alta),tc (cerrada),res}
   S.cron: tiempos medidos {id,k,psn,a,v,cat,t0,mar:[{n,t}],t1,nota}
   Las reglas entre PSN, los criterios, los mantenimientos y los NOTAM son los mismos de las demás páginas. */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KP='psn_v151_turno_',DIA=86400,H=3600;
const lee=(k,d)=>{try{const x=JSON.parse(localStorage.getItem(KP+k)||'null');return x==null?d:x;}catch(e){return d;}};
const S={plan:lee('plan',[]),fs:lee('fs',[]),nov:lee('nov',[]),cron:lee('cron',[]),cfg:lee('cfg',{}),hist:lee('hist',[])};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ahora=()=>Math.floor(Date.now()/1000);
const nat=(a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true});
const ic=c=>CATS.indexOf(c==='A'?'B':c);
let VER=0; /* sube con cada cambio del plan: olvida lo calculado */
function guarda(k){VER++;try{localStorage.setItem(KP+k,JSON.stringify(S[k]));}catch(e){avisa('Este equipo no dejó guardar: el espacio del navegador está lleno.');}}
/* deshacer: copia del plan antes de cada cambio */
const PASOS=[];
function antes(){PASOS.push(JSON.stringify([S.plan,S.fs]));if(PASOS.length>25)PASOS.shift();}
function deshace(){const x=PASOS.pop();if(!x)return avisa('No hay nada por deshacer.');[S.plan,S.fs]=JSON.parse(x);guarda('plan');guarda('fs');pinta();avisa('Listo, el plan volvió a como estaba.');}

/* ---------- horas ---------- */
const _f=o=>new Intl.DateTimeFormat('es-CO',Object.assign({timeZone:'America/Bogota'},o));
const F1=_f({hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),F2=_f({weekday:'short',day:'numeric',month:'short'}),F3=_f({weekday:'long',day:'numeric',month:'long',year:'numeric'});
const hm=t=>F1.format(new Date(t*1000));
const dia=t=>F2.format(new Date(t*1000)).replace(/[.,]/g,'').replace(' de ',' '),diaL=t=>F3.format(new Date(t*1000)).replace(',','');
const hoy=()=>perISO(ahora());
const hmd=t=>perISO(t)===hoy()?hm(t):hm(t)+' ('+dia(t)+')';
const rango=(a,b)=>b-a>5*365*DIA?'desde '+hmd(a)+', hasta nuevo aviso':b>Date.now()/1000+5*365*DIA?'hasta nuevo aviso':hmd(a)+'–'+(perISO(a)===perISO(b)?hm(b):hmd(b));
const dur=s=>{s=Math.max(0,Math.round(s/60));return s<60?s+' min':Math.floor(s/60)+' h'+(s%60?' '+s%60+' min':'');};
const minDe=t=>{const x=hm(t);return +x.slice(0,2)*60+ +x.slice(3);};
const TURNOS={m:['Mañana','06:00','14:00'],t:['Tarde','14:00','22:00'],n:['Noche','22:00','06:00']};
function turnoDe(t){const h=minDe(t)/60;return h>=6&&h<14?'m':h>=14&&h<22?'t':'n';}
function ponTurno(k,d){S.cfg.k=k;S.cfg.dia=d;if(TURNOS[k]){S.cfg.ini=TURNOS[k][1];S.cfg.fin=TURNOS[k][2];}}
function turnoActual(){const t=ahora(),k=turnoDe(t);ponTurno(k,k==='n'&&minDe(t)<360?perISO(t-DIA):perISO(t));S.cfg.auto=1;}
if(!S.cfg.dia||S.cfg.auto)turnoActual();
if(S.cfg.margen==null)S.cfg.margen=15;
function W(){const c=S.cfg,a=mantTs(c.dia+'T'+c.ini);let b=mantTs(c.dia+'T'+c.fin);if(b<=a)b+=DIA;return{a,b,n:TURNOS[c.k]?TURNOS[c.k][0]:'Propio'};}

/* ---------- vuelos ---------- */
const OP={nal:'Nacional',int:'Internacional',carga:'Carga',ga:'Av. general'},OPZ={nal:'nacional',int:'internacional',carga:'carga',ga:'ga'};
const fv=s=>{s=String(s||'').toUpperCase().trim();const x=vuelo(s);return x?x.al+' '+x.n:s.replace(/\s+/g,' ');};
const nom=m=>m.vs||m.v||m.mat||'avión sin vuelo';
const nomL=m=>(m.v&&m.vs&&m.v!==m.vs?m.v+' → '+m.vs:nom(m))+(m.mat&&(m.v||m.vs)?' · '+m.mat:'');
const catM=m=>{const c=catOf(m.m)||m.cat||'C';return c==='A'?'B':c;};
const paraMotor=m=>({vuelo:m.vs||m.v||'',cs:'',zona:OPZ[m.op]==='ga'?'':OPZ[m.op],op:m.op,m:m.m,cat:m.cat});
const alDe=m=>codeOf(paraMotor(m));
const mismoV=(a,b)=>{if(!a||!b)return false;const x=vuelo(a),y=vuelo(b);return x&&y?x.al===y.al&&x.n===y.n:String(a).replace(/\W/g,'').toUpperCase()===String(b).replace(/\W/g,'').toUpperCase();};
const mismaM=(a,b)=>!!a&&!!b&&vivoMat(a)===vivoMat(b);

/* ---------- qué le pasa a un avión en una PSN ---------- */
const RS={};for(const r of RULES)(RS[r.source]=RS[r.source]||[]).push(r);
/* PSN que tienen alguna regla con cada una: con las demás no hay nada que revisar */
const VEC={};for(const i of IDS)VEC[i]=new Set([i]);for(const r of RULES)if(VEC[r.source]&&VEC[r.target]){VEC[r.source].add(r.target);VEC[r.target].add(r.source);}
const cruzan=(a,b)=>a.t0<b.t1&&b.t0<a.t1;
function cabe(id,m){const p=P[id];if(!p)return false;
  const g=m.m&&modelGroups[m.m];if(g)return g.some(x=>p.groups.includes(x))&&!physBanned(id,m.m);
  const c=catM(m);return c>=p.min&&c<=p.max&&p.groups.some(x=>x[0]===c);}
/* A está parqueado: ¿qué le hace a la PSN de B con el avión de B? → null | {s:'mal'|'ojo',c:corto} */
function regla(A,B){
  if(A.psn==='G8')return null; /* la G8 no restringe a otras (04-reglas.js) */
  let w=null;const pon=(s,c)=>{if(!w||s==='mal'&&w.s!=='mal')w={s,c};};
  for(const r of RS[A.psn]||[]){if(r.target!==B.psn)continue;
    const ap=appliesRule(r.condition,catM(A),modelGroups[A.m]||null,P[A.psn]&&P[A.psn].groups);if(!ap.on)continue;
    const U=r.effect.trim().toUpperCase();let k;
    if(U==='X')ap.maybe?pon('ojo','puede quedar cerrada según el modelo exacto'):pon('mal','queda cerrada');
    else if((k=/^MAX\s*([B-F])/.exec(U))){if(ic(catM(B))>ic(k[1]))pon('mal','solo admite hasta categoría '+k[1]);}
    else if((k=/^NO\s*(.+)$/.exec(U))){const l=k[1].replace(/\s+/g,'').split(',').filter(Boolean),g=modelGroups[B.m];
      if(g){if(l.includes(B.m)||g.some(x=>l.includes(x)))pon('mal','no admite el '+B.m);}
      else if(l.some(x=>x[0]===catM(B)&&/^[B-F]\d/.test(x)))pon('ojo','no admite '+l.join(', ')+': confirma el modelo');}
  }
  return w;}
/* plataforma G: ¿puede entrar o salir a esa hora con lo que hay parqueado? */
function encerrada(m,otros,t){
  if(!/^G[2-9]$/.test(m.psn))return null;
  const o=otros.filter(x=>/^G\d$/.test(x.psn)&&x.psn!==m.psn&&x.t0<t&&t<x.t1);if(!o.length)return null;
  state.selected=[...new Set(o.map(x=>x.psn))];state.scenarioAssign={};for(const x of o)state.scenarioAssign[x.psn]=catM(x);
  const e=computeAllAffected().get(m.psn),r=e&&e.reasons.find(x=>x.noTow);return r?r.text:null;}
/* cierres por NOTAM de las PSN: se piden una vez por hora */
let NPS=null,NPT=0;
/* se piden de un día antes a tres después; x.h dice las horas sin el corte de esa ventana */
function notamDe(k,a,b){const A=a-DIA,B=b+3*DIA;let o=[];try{o=NOTAM[k](A,B);}catch(e){}
  for(const x of o)x.h=x.ini<=A&&x.fin>=B?'sin interrupción':x.ini<=A?'hasta '+hmd(x.fin):x.fin>=B?'desde '+hmd(x.ini):rango(x.ini,x.fin);return o.filter(x=>x.ini<b&&x.fin>a);}
function notamPsn(){const h=Math.floor(ahora()/H);if(!NPS||NPT!==h){NPT=h;NPS={};for(const x of notamDe('psns',(h-24)*H,(h+72)*H))(NPS[x.ref]=NPS[x.ref]||[]).push(x);}return NPS;}
/* v185: calles y spots que cierra o limita el operador (se anotan en «Restricciones del operador») */
function calOper(a,b){const o=[];for(const r of MANT)if(!r.off&&(r.alc==='calle'||r.alc==='spot'))for(const [p,q] of mantIntervalos(r))if(p<b&&q>a){
  o.push([(r.alc==='calle'?'Calle ':'Spot ')+r.lista+(r.e0&&r.e1?', entre '+r.e0+' y '+r.e1:'')+': '+(r.ef==='maxcat'?'hasta categoría '+r.max:MANT_EF_CORTO[r.ef])+' por el operador ('+mantNom(r)+'), '+rango(p,q),r.ef]);break;}return o;}
const NTN={psns:'PSN ',pistas:'Pista ',calles:'Calle ',spots:'Spot '};
const notamAct=()=>{try{const e=NOTAM.estado(),t=e.mio?e.mio.ts:Date.parse(e.emb.act||e.emb.consulta)/1000;return isFinite(t)?t:null;}catch(e){return null;}};
/* problemas de la PSN en sí: tamaño, fuera de servicio, mantenimientos y NOTAM */
function propios(m){
  const o=[],id=m.psn;
  if(!cabe(id,m))o.push({s:'mal',t:'La '+id+' no admite '+(m.m?'el '+m.m:'categoría '+catM(m))+(catM(m)>=P[id].min&&catM(m)<=P[id].max?', aunque sí otros de categoría '+catM(m)+'.':': recibe '+(P[id].min===P[id].max?'solo categoría '+P[id].min:'de '+P[id].min+' a '+P[id].max)+'.')});
  for(const f of S.fs)if(f.psns.includes(id)&&cruzan(m,f))o.push({s:'mal',t:'La '+id+' está fuera de servicio '+rango(f.t0,f.t1)+(f.mot?' ('+f.mot+')':'')+'.'});
  for(const x of mantIdx().get(id)||[])if(x.a<m.t1&&x.b>m.t0){const n=mantNom(x.r)+', '+rango(x.a,x.b);
    if(x.ef==='cerrada')o.push({s:'mal',t:'La '+id+' está cerrada: '+n+'.'});
    else if(x.ef==='maxcat'){if(ic(catM(m))>ic(x.max))o.push({s:'mal',t:'La '+id+' solo admite hasta categoría '+x.max+': '+n+'.'});}
    else o.push({s:'ojo',t:(x.ef==='remota'?'La '+id+' está sin puente: ':'Aviso en la '+id+': ')+n+'.'});}
  for(const x of notamPsn()[id]||[])if(x.ini<m.t1&&x.fin>m.t0){
    if(x.efecto==='cerrada')o.push({s:'mal',t:'La '+id+' está cerrada por el NOTAM '+x.num+', '+x.h+'.'});
    else if(!x.max||ic(catM(m))>ic(x.max))o.push({s:'ojo',t:'La '+id+' está limitada por el NOTAM '+x.num+', '+x.h+'.'});}
  if(PSN_SALA[id]&&(m.op==='int'||m.op==='nal')&&!PSN_SALA[id][m.op])o.push({s:'ojo',k:'sala',t:'La sala de la '+id+' es '+(m.op==='int'?'nacional':'internacional')+': los pasajeros irían por otra sala.'});
  return o;}
const sup=m=>m.sup?' (hora de salida supuesta)':'';
/* problemas entre dos movimientos con PSN */
function entre(a,b){
  const o=[];
  if(a.psn===b.psn){
    if(cruzan(a,b))o.push({s:'mal',t:'La '+a.psn+' queda con dos aviones: '+nom(a)+' '+rango(a.t0,a.t1)+sup(a)+' y '+nom(b)+' '+rango(b.t0,b.t1)+sup(b)+'.'});
    else{const [x,y]=a.t1<=b.t0?[a,b]:[b,a],g=(y.t0-x.t1)/60;if(g<S.cfg.margen)o.push({s:'ojo',t:'Muy justo en la '+a.psn+': '+nom(y)+' entra '+Math.round(g)+' min después de que sale '+nom(x)+sup(x)+'.'});}
  }else if(cruzan(a,b))for(const [x,y] of [[a,b],[b,a]]){const r=regla(x,y);
    if(r)o.push({s:r.s,t:'Con '+nom(x)+' en la '+x.psn+', la '+y.psn+' '+r.c+', y ahí está '+nom(y)+' de '+rango(Math.max(a.t0,b.t0),Math.min(a.t1,b.t1))+'.'});}
  return o;}
/* todos los problemas del plan, el más próximo primero */
let CFV=-1,CF=[];
function conflictos(){
  if(CFV===VER)return CF;
  const L=S.plan.filter(m=>P[m.psn]).sort((a,b)=>a.t0-b.t0),o=[],mg=S.cfg.margen*60;
  L.forEach((m,i)=>{
    for(const x of propios(m))if(!(x.k==='sala'))o.push(Object.assign(x,{ids:[m.id],ta:m.t0,tb:m.t1}));
    for(let j=i+1;j<L.length&&L[j].t0<m.t1+mg;j++)if(VEC[m.psn].has(L[j].psn))for(const x of entre(m,L[j]))o.push(Object.assign(x,{ids:[L[j].id,m.id],ta:Math.max(m.t0,L[j].t0),tb:Math.min(m.t1,L[j].t1)}));
    if(/^G/.test(m.psn))for(const [t,n] of [[m.t0,'entrar a'],[m.t1,'salir de']]){const e=encerrada(m,L,t);if(e)o.push({s:'mal',t:nom(m)+' no podría '+n+' la '+m.psn+' a las '+hm(t)+': '+e,ids:[m.id],ta:t,tb:t+1});}
  });
  o.sort((a,b)=>a.ta-b.ta||(a.s==='mal'?0:1)-(b.s==='mal'?0:1));
  CFV=VER;return CF=o;}
const afecta=(id,m,k)=>id==='G8'?[]:[...computeAffectedFor(id,m.m||null,catM(m))].filter(q=>q[1].kind===k&&!q[1].isMove).map(q=>q[0]);
const evalua=(m,otros)=>{const o=propios(m);for(const x of otros)if(P[x.psn]&&x.id!==m.id&&VEC[m.psn].has(x.psn))o.push(...entre(m,x));
  for(const [t,n] of [[m.t0,'entrar a'],[m.t1,'salir de']]){const e=encerrada(m,otros,t);if(e)o.push({s:'mal',t:'No podría '+n+' la '+m.psn+' a las '+hm(t)+': '+e});}return o;};

/* ---------- ¿dónde lo pongo?  Mismos criterios de asignación de Ocupación ---------- */
function opciones(m,otros,rap){ /* rap: sin las vecinas que cierra, para asignar muchos */
  const cat=catM(m),cd=alDe(m),carga=m.op==='carga',info={cd,cat,modelo:m.m||null,zona:OPZ[m.op],min:minDe(m.t0)};
  let zs=carga?['carga']:m.op==='ga'?[]:zonasDe(paraMotor(m));
  if(carga&&ic(cat)<=ic('C'))zs=['cargaCD','carga'];
  const cerca=otros.filter(x=>x.id!==m.id&&P[x.psn]&&x.t0<m.t1+H&&m.t0<x.t1+H),si=[],no=[];
  for(const id of IDS){
    const g=P[id].gate;if(g==='Recinto'||g==='Manto'&&m.op!=='ga'&&m.t1-m.t0<4*H)continue;
    if(!cabe(id,m)){no.push({id,t:'no admite '+(m.m||'categoría '+cat)});continue;}
    if(!psnVa(id,cat,m.m,carga)){no.push({id,t:carga?'la carga va a las posiciones E':esChico(cat,m.m)&&conPuente(id)?'es de contacto y este avión no usa puente':'no admite '+(m.m||'categoría '+cat)});continue;}
    const x=Object.assign({},m,{psn:id}),e=evalua(x,cerca),mal=e.find(q=>q.s==='mal');
    if(mal){no.push({id,t:mal.t});continue;}
    const zi=zs.findIndex(z=>z==='cargaCD'?/^E(1[89]|2[0-8])$/.test(id):zonaPsn(z,id));
    si.push({id,ojo:e.map(q=>q.t),sala:e.some(q=>q.k==='sala')?1:0,sug:prefUsuario(id,info),f:prefF(cd,id),z:zi<0?9:zi,zn:zi<0?'':zs[zi],
      con:isContactPos(id)?0:1,co:costoPsn(id,cat),aj:ic(P[id].max)-ic(cat),lib:Math.min(...cerca.filter(q=>q.psn===id&&q.t0>=m.t1).map(q=>q.t0),Infinity),
      cie:rap?[]:afecta(id,m,'blocked'),lim:rap?[]:afecta(id,m,'limited')});
  }
  si.sort((a,b)=>b.sug-a.sug||a.sala-b.sala||(a.z===9)-(b.z===9)||a.f-b.f||a.z-b.z||a.con-b.con||a.ojo.length-b.ojo.length||a.co-b.co||a.aj-b.aj||nat(a.id,b.id));
  return{si,no};}
function razones(o,m){
  const r=[],cd=alDe(m);
  if(o.sug)r.push('sugerida que configuraste');
  if(!o.f)r.push(cd+' va primero a Puente Aéreo');
  if(o.zn==='cargaCD')r.push('carga pequeña');else if(o.zn&&FZONES[o.zn])r.push(FZONES[o.zn].t.replace(/ \(.*| \+ Remotas/,''));
  r.push(P[o.id].gate==='Cargo'?'plataforma de carga':o.con?'remota':'contacto');
  const s=PSN_SALA[o.id];if(s&&(m.op==='int'?s.int:s.nal))r.push('sala '+(m.op==='int'?s.int:s.nal));
  r.push(o.cie.length?'cierra '+o.cie.join(', '):'no cierra vecinas');if(o.lim.length)r.push('limita '+o.lim.join(', '));
  if(isFinite(o.lib))r.push('libre hasta '+hm(o.lib));
  return r;}

/* ---------- en vivo (el mismo robot de Operación en tiempo real) ---------- */
let LV={epoch:0,l:[],por:new Map(),err:'',pid:0};
const opCs=a=>{const cs=String(a.cs||a.matricula||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(/^(HK|FAC|EJC|ARC|PNC|N)\d/.test(cs))return'ga';if(esCarga({cs}))return'carga';
  if(a.intl===true)return'int';if(a.intl===false)return'nal';
  if(/^JEC587/.test(cs)||/^AVA0?\d{1,3}$/.test(cs))return'int'; /* v169 */
  if(/^(NSE|EFY|JEC)/.test(cs))return'nal';return/^(AVA|ARE|RPB|AVR|LAE)/.test(cs)?'nal':/^[A-Z]{3}\d/.test(cs)?'int':'nal';};
function ponVivo(d){
  const l=[],por=new Map(),bit={};for(const b of d.bitacora||[])if(b.icao&&!b.salio)bit[b.icao]=b;
  for(const [L,mem] of [[d.aeronaves,0],[d.memoria,1]])for(const x of L||[]){
    let a;try{a=vivoUbica(Object.assign({},x,mem?{vel:0}:{}),'os');}catch(e){continue;}
    if(!a||a.estado!=='en_psn'||!a.psn||por.has(a.psn)||l.some(y=>y.icao===a.icao))continue;
    const b=bit[a.icao]||{};a.desde=b.llego||null;a.cs=a.cs||b.cs_in||'';a.matricula=a.matricula||b.matricula||'';a.op=opCs(a);
    if(!a.cat){const p=P[a.psn],c=catDe({vuelo:'',cs:a.cs,op:a.op});a.cat=ic(c)<ic(p.min)?p.min:ic(c)>ic(p.max)?p.max:c;a.catSup=1;}
    por.set(a.psn,a);l.push(a);}
  LV={epoch:d.epoch||0,l,por,err:'',pid:LV.pid};}
async function traeVivo(mano){
  try{const r=await fetch(VIVO_URL+'?t='+Math.floor(Date.now()/30000),{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();if(!d||!d.aeronaves)throw 0;ponVivo(d);
    /* los que se trajeron del vivo con salida supuesta y siguen ahí: se corre la salida */
    let n=0;const t=ahora();if(t-LV.epoch<30*60)for(const m of S.plan)if(m.src==='vivo'&&m.sup&&m.t1<t+15*60&&m.t1>t-3*H){const a=LV.por.get(m.psn);if(a&&esEl(a,m)){m.t1=Math.ceil((t+20*60)/300)*300;n++;}}
    if(n)guarda('plan');if(mano)avisa('Listo: '+LV.l.length+' aviones vistos en posición.');
  }catch(e){LV.err='No se pudo traer la foto en vivo';if(mano)avisa(LV.err+'. Revisa la conexión.');}
  await auTrae(mano);const c=sinc();
  if(!escribe()&&!D.open&&!document.querySelector('.guia')&&(tab==='ahora'||mano||c||tab==='cron'))pinta();insignias();}
const traeTodo=()=>traeVivo();
/* lo que el usuario quita no vuelve a entrar solo */
function olvida(L){S.cfg.no=lista(S.cfg.no).concat(L.map(m=>({v:m.v,vs:m.vs,kl:m.kl,ks:m.ks,icao:m.icao,mat:m.mat,t0:m.t0,t1:m.t1,t:ahora()}))).slice(-200);guarda('cfg');}
const esEl=(a,m)=>mismaM(a.matricula,m.mat)||mismoV(a.cs,m.v)||mismoV(a.cs,m.vs)||(!!m.icao&&m.icao===a.icao);
const vivoSirve=()=>LV.epoch&&ahora()-LV.epoch<30*60;
/* plan contra lo que se ve */
function contraste(){
  const o={otra:[],dist:[],sin:[],novisto:0};if(!vivoSirve()||!S.plan.length||S.plan.every(m=>m.src==='ejemplo'))return o;
  const t=LV.epoch,L=S.plan.filter(m=>m.t0<=t&&t<m.t1&&P[m.psn]),usa=new Set();
  for(const m of L){const a=LV.l.find(x=>esEl(x,m));
    if(a){usa.add(a.psn);if(a.psn!==m.psn)o.otra.push({m,a});continue;}
    const b=LV.por.get(m.psn);if(b&&(b.cs||b.matricula)&&(m.v||m.vs||m.mat)){usa.add(b.psn);o.dist.push({m,a:b});}else if(!b)o.novisto++;}
  for(const a of LV.l)if(!usa.has(a.psn)&&!L.some(m=>m.psn===a.psn))o.sin.push(a);
  return o;}

/* ---------- traer movimientos al plan ---------- */
const r5=t=>Math.round(t/300)*300;
/* suma sin repetir: si ya está (vuelo o matrícula a la misma hora) completa lo que falta */
function mete(L){
  let n=0,u=0;
  for(const x of L){
    const e=S.plan.find(m=>(mismoV(m.vs,x.vs)&&Math.abs(m.t1-x.t1)<4*H)||(mismoV(m.v,x.v)&&Math.abs(m.t0-x.t0)<4*H)||(mismaM(m.mat,x.mat)&&cruzan(m,x)));
    if(!e){S.plan.push(Object.assign({id:nid()},x));n++;continue;}
    for(const k in x)if(x[k]&&!e[k]&&k!=='sup')e[k]=x[k];
    if(x.src!=='vivo'){if(!x.sup0&&x.t0<x.t1)e.t0=x.t0;if(!x.sup){e.t1=x.t1;delete e.sup;}if(x.psn&&x.src==='archivo'){e.psn=x.psn;e.psnF=1;delete e.prop;}if(e.au&&x.src==='archivo')e.fijo=1;}
    if(e.t1<=e.t0)e.t1=e.t0+durMin(catM(e));u++;}
  return{n,u};}
function deVivo(){const t=ahora();return LV.l.map(a=>{const t0=Math.floor(Math.min(a.desde||a.visto||t,LV.epoch)/300)*300,c=a.cat;let t1=r5(t0+durMin(c));if(t1<t+15*60)t1=Math.ceil((t+30*60)/300)*300;
  return{v:!/^HK/.test(a.cs||'')&&(/^[A-Z]{3}\d/.test(a.cs||'')||vuelo(a.cs))?fv(a.cs):'',vs:'',mat:a.matricula||(/^HK/.test(a.cs||'')?a.cs:''),m:modelGroups[a.modelo]?a.modelo:'',cat:c,op:a.op,psn:a.psn,t0,t1,sup:1,icao:a.icao,src:'vivo'};});}
const ANT={B:50,C:50,D:70,E:90,F:90}; /* la misma anticipación de Operación en tiempo real */
function deTablero(filas,t0){
  const o=[];let nada=0;
  for(const f of tvfAgrupa(filas)){const t1=epochDe(f.min,t0);if(/cancel/i.test(f.e||''))continue;if(t1<ahora()-H){nada++;continue;}
    const vs=fv(f.v[0]),s=String(f.s||'').toUpperCase(),c=catDe({vuelo:vs,cs:''}),cand=(SALA_PSN[s]||[]).concat(T2_PSN[s]||[],P[s]?[s]:[]);
    const x={v:'',vs,mat:'',m:'',cat:c,op:esCarga({vuelo:vs})?'carga':/^[AB]\d/.test(s)?'int':'nal',psn:'',t0:t1-ANT[c]*60,t1,sup0:1,src:'tablero',nota:[f.d,s&&'sala '+s,f.v.length>1&&'también '+f.v.slice(1).join(', ')].filter(Boolean).join(' · ')};
    /* si en una PSN de esa sala ya hay un avión sin vuelo de salida, es ese */
    const y=S.plan.find(m=>cand.includes(m.psn)&&!m.vs&&m.sup&&m.t0<t1&&(!m.v||vuelo(m.v)&&vuelo(vs)&&vuelo(m.v).al===vuelo(vs).al));
    if(y&&!S.plan.some(m=>mismoV(m.vs,vs)&&Math.abs(m.t1-t1)<4*H)){y.vs=vs;y.t1=t1;delete y.sup;y.nota=y.nota||x.nota;continue;}
    const l=S.plan.concat(o);x.psn=cand.filter(id=>cabe(id,x)).sort((a,b)=>evalua(Object.assign({},x,{psn:a}),l).filter(q=>q.s==='mal').length-evalua(Object.assign({},x,{psn:b}),l).filter(q=>q.s==='mal').length)[0]||'';
    o.push(x);}
  return{o,nada};}
/* v165: Excel, CSV, JSON o celdas pegadas: a = lo que devuelve ARCH (src/js/42d-leer-archivos.js) */
function deArchivo(a){
  let R=[],mal=0,filas=0;const w=W(),H0=a.hojas||(a.json?[{n:'',f:ARCH.deJson(a.json)||[]}]:[]);
  for(const h of H0){const T=ARCH.tabla(h.f,{nombre:a.nombre==='texto'?'':a.nombre,hoja:h.n});if(!T||ARCH.clase(T)!=='vuelos')continue;
    const conF=ARCH.tieneF(T)||T.fecha,r=ARCH.vuelos(T,{fecha:conF?'':S.cfg.dia});filas+=T.datos.length;mal+=r.malas.length;
    /* sin fecha, son del turno: lo de la madrugada en un turno de noche es del día siguiente */
    if(!conF)for(const x of r.filas)if((x.to||x.ti)<w.a-2*H){if(x.to)x.to+=DIA;if(x.ti)x.ti+=DIA;}
    R=R.concat(r.filas);}
  return Object.assign(deFilas(R),{mal:mal+R.filter(r=>r.k==='T').length,filas});}
function deFilas(R){
  /* llegadas y salidas en filas distintas: se juntan por matrícula o, si no hay, por PSN */
  const A=R.filter(r=>r.k==='A').sort((a,b)=>a.ti-b.ti),o=[];
  const pon=(a,d)=>{const m=(d&&d.m)||(a&&a.m)||'',z=(d||a).z,x={v:fv(a&&a.vin||''),vs:fv(d&&d.v||''),mat:(d&&d.mat)||(a&&a.mat)||'',m:modelGroups[m]?m:'',psn:(a&&(a.pi||a.psn))||(d&&d.psn)||'',op:z==='t2'?'nal':z,src:'archivo'};
    x.cat=catOf(x.m)||catDe({vuelo:x.vs||x.v,cs:'',op:x.op});if(x.op==='nal'&&esCarga({vuelo:x.vs||x.v}))x.op='carga';
    if(!x.psn){const s=(d&&d.p)||(a&&a.p)||'';x.psn=(SALA_PSN[s]||[]).concat(T2_PSN[s]||[]).find(id=>cabe(id,x))||'';}
    x.t0=a?a.ti:null;x.t1=d?d.to:null;if(x.t0==null){x.t0=x.t1-durMin(x.cat);x.sup0=1;}if(x.t1==null||x.t1<=x.t0){x.t1=x.t0+durMin(x.cat);x.sup=1;}o.push(x);};
  for(const r of R)if(r.k==='R')pon(Object.assign({},r),r);
  for(const d of R.filter(r=>r.k==='D').sort((a,b)=>a.to-b.to)){let i=-1;
    A.forEach((a,j)=>{if(a.ti<d.to&&d.to-a.ti<DIA&&(d.mat&&a.mat?a.mat===d.mat:d.psn&&a.psn===d.psn&&d.to-a.ti<8*H))i=j;});
    pon(i>=0?A.splice(i,1)[0]:null,d);}
  for(const a of A)pon(a,null);
  return{o};}
/* v165: los vuelos que se cargaron con «📂 Cargar archivos» en las otras secciones entran solos, una vez por carga */
function deCarga(){
  let c=null,L=null;try{c=JSON.parse(localStorage.getItem('psn_v165_carga')||'null');if(!c||!c.on||!c.ts||c.ts===S.cfg.cg)return;L=JSON.parse(localStorage.getItem('psn_v76_per_v')||'null');}catch(e){return;}
  if(hayEj()||!Array.isArray(L))return;
  const t=ahora(),x=deFilas(L.filter(r=>r&&r.k&&r.k!=='T'&&(r.to||r.ti)>t-8*H&&(r.ti||r.to)<t+40*H)).o.filter(m=>m.t1>t-H);
  S.cfg.cg=c.ts;guarda('cfg');if(!x.length)return;
  antes();const r=mete(x);guarda('plan');pinta();avisa('Entraron '+(r.n+r.u)+' movimientos de los archivos que cargaste.','Deshacer',deshace);}
function deEjemplo(){
  const w=W(),o=[];
  for(const [h,v,i,s,z,m] of EJEMPLO){const x=+h.slice(0,2)*60+ +h.slice(3),b=mantTs(S.cfg.dia);let t1=b+x*60;if(t1<w.a)t1+=DIA;if(t1>w.b+H)continue;
    const c=catOf(m)||'C',e={id:nid(),v:'',vs:v,mat:'',m:modelGroups[m]?m:'',cat:c,op:z==='int'?'int':z==='carga'||esCarga({vuelo:v})?'carga':'nal',psn:'',t1,src:'ejemplo'};
    const y=i&&+i.slice(0,2)*60+ +i.slice(3);e.t0=t1-(i&&y<x?Math.min(x-y,240):perEstCorta(c))*60;
    const cand=(SALA_PSN[s]||[]).concat(T2_PSN[s]||[]).filter(id=>cabe(id,e)&&!evalua(Object.assign({},e,{psn:id}),o).some(q=>q.s==='mal'));
    e.psn=cand[0]||'';if(!e.psn){const q=opciones(e,o).si[0];e.psn=q?q.id:'';}
    o.push(e);}
  return o;}
function asignaTodos(){let n=0,f=0;for(const m of S.plan.filter(x=>!P[x.psn]).sort((a,b)=>a.t0-b.t0)){const q=opciones(m,S.plan,true).si[0];if(q){m.psn=q.id;n++;}else f++;}return{n,f};}

/* ---------- contingencia: sacar PSN de servicio y reubicar ---------- */
function reubica(psns,t0,t1,yo){
  const L=S.plan.filter(m=>psns.includes(m.psn)&&m.t0<t1&&m.t1>t0).sort((a,b)=>a.t0-b.t0),fijos=S.plan.filter(m=>!L.includes(m)),f={id:yo||'prueba',psns,t0,t1,mot:''};
  S.fs.push(f);const o=[];
  for(const m of L){const q=opciones(m,fijos).si.slice(0,8);const y=q[0];if(y)fijos.push(Object.assign({},m,{psn:y.id}));o.push({m,q});}
  S.fs.pop();return o;}

/*@auto@*/
/* ===================== pantalla ===================== */
let tab='ahora',T=null,avT=0; /* T: momento del tablero de PSN; null = ahora */
const UB={v:'',m:'',cat:'',op:'nal',t0:null,t1:null,ver:6,no:false,id:null};
let NF='abiertas',CK='remolque';
function avisa(t,b,fn){const a=$('aviso');a.innerHTML='<span>'+esc(t)+'</span>'+(b?'<button type="button">'+esc(b)+'</button>':'');a.hidden=false;if(b)a.querySelector('button').onclick=()=>{a.hidden=true;fn();};clearTimeout(avT);avT=setTimeout(()=>{a.hidden=true;},b?8000:4500);}
const dos=(t)=>avisa(t,'Deshacer',deshace);
const btn=(a,t,c,x)=>'<button type="button" class="btn '+(c||'')+'" data-a="'+a+'"'+(x||'')+'>'+t+'</button>';
const seg=(a,o,v)=>'<div class="seg" role="group">'+Object.entries(o).map(([k,t])=>'<button type="button" data-a="'+a+'" data-v="'+k+'" aria-pressed="'+(k===v)+'">'+t+'</button>').join('')+'</div>';
const campo=(t,h,c)=>'<label class="cam '+(c||'')+'"><span>'+t+'</span>'+h+'</label>';
const inp=(n,v,x)=>'<input name="'+n+'" value="'+esc(v)+'" autocomplete="off" '+(x||'')+'>';
const LMOD='<datalist id="lmod">'+Object.keys(modelGroups).sort().map(m=>'<option value="'+m+'">'+m+' · categoría '+catOf(m)+'</option>').join('')+'</datalist><datalist id="lpsn">'+IDS.map(i=>'<option value="'+i+'">').join('')+'</datalist>';
const selCat=(v,auto)=>'<select name="cat"><option value="">'+(auto||'Automática')+'</option>'+CATS.map(c=>'<option'+(c===v?' selected':'')+'>'+c+'</option>').join('')+'</select>';
const selOp=v=>'<select name="op">'+Object.entries(OP).map(([k,t])=>'<option value="'+k+'"'+(k===v?' selected':'')+'>'+t+'</option>').join('')+'</select>';
const hayEj=()=>S.plan.some(m=>m.src==='ejemplo');
const avEj=()=>hayEj()?'<div class="nota ej"><b>Plan de ejemplo.</b> No es la operación de hoy: sirve para conocer la aplicación. '+btn('quitaEj','Quitar el ejemplo','chico')+'</div>':'';

/* ---------- Ahora ---------- */
function ocupantes(t){ /* psn → {m} del plan o {a} visto en vivo */
  const o=new Map();for(const m of S.plan)if(P[m.psn]&&m.t0<=t&&t<m.t1&&!o.has(m.psn))o.set(m.psn,{m,op:m.op,cat:catM(m),n:nom(m)});
  if(Math.abs(t-ahora())<10*60&&vivoSirve())for(const a of LV.l)if(!o.has(a.psn))o.set(a.psn,{a,op:a.op,cat:a.cat,n:a.cs||a.matricula||a.icao});
  return o;}
function estadoPsn(t){
  const o=ocupantes(t),st={};
  for(const id of IDS){const c=propios({psn:id,cat:P[id].max,op:'',t0:t,t1:t+1}).filter(x=>x.s==='mal'&&!/no admite/.test(x.t))[0];if(c)st[id]={k:'fs',t:c.t};}
  for(const [src,x] of o)for(const [tg,ef] of src==='G8'?[]:computeAffectedFor(src,x.m&&modelGroups[x.m.m]?x.m.m:null,x.cat)){
    if(o.has(tg)||st[tg]&&st[tg].k!=='lim'||ef.isMove)continue;
    if(ef.kind==='blocked')st[tg]={k:'blk',t:'Cerrada por la '+src+' ('+x.n+').',por:src};else if(!st[tg])st[tg]={k:'lim',t:ef.head+' por la '+src+' ('+x.n+').',por:src};}
  return{o,st};}
const SECN={norte:'Muelle norte',espin_norte:'Espigón norte',sur:'Espigón sur',t2:'Puente aéreo',rem_norte:'Remotas norte',rem_sur:'Remotas sur',carga:'Carga',manto:'Mantenimiento'};
function hTablero(){
  const t=T==null?ahora():T,{o,st}=estadoPsn(t),w=W(),a=Math.min(w.a,ahora()),b=Math.max(w.b,ahora()+H);
  let h='<section class="tarj"><div class="tit"><h2>Posiciones a las <b id="tabH">'+hmd(t)+'</b></h2>'+(T==null?'':btn('tAhora','Volver a ahora','chico'))+'</div>'+
   '<input type="range" id="tabR" min="'+a+'" max="'+b+'" step="300" value="'+t+'" aria-label="Hora que se ve en las posiciones"><div class="esc"><span>'+hm(a)+'</span><span>'+hm(b)+'</span></div>'+
   '<div class="ley"><span class="p nal">Nacional</span><span class="p int">Internacional</span><span class="p carga">Carga</span><span class="p ga">Av. general</span><span class="p blk">Cerrada por vecina</span><span class="p lim">Con límite</span><span class="p fs">Fuera de servicio</span><span class="p vis">Vista en vivo, sin plan</span></div>';
  for(const k in SECN){const ids=IDS.filter(GZ[k]).sort(nat),n=ids.filter(i=>o.has(i)).length,cer=ids.filter(i=>!o.has(i)&&st[i]&&st[i].k!=='lim').length;
    h+='<div class="sec"><h3>'+SECN[k]+' <small>'+n+' de '+ids.length+' ocupadas'+(cer?' · '+cer+' cerradas':'')+'</small></h3><div class="psns">'+ids.map(i=>{const x=o.get(i),s=st[i];
      return x?'<button type="button" class="p '+x.op+(x.a?' vis':'')+'" data-a="psn" data-v="'+i+'" aria-label="PSN '+i+', '+esc(x.n)+'"><b>'+i+'</b><i>'+x.cat+'</i><small>'+esc(String(x.n).replace(' ','').slice(0,8))+'</small></button>':
        '<button type="button" class="p '+(s?s.k:'')+'" data-a="psn" data-v="'+i+'" aria-label="PSN '+i+(s?', '+esc(s.t):', libre')+'"><b>'+i+'</b>'+(s?'<i>'+(s.k==='lim'?'!':'✕')+'</i><small>'+esc(s.por||'')+'</small>':'')+'</button>';}).join('')+'</div></div>';}
  return h+'</section>';}
const hConf=(c)=>'<li class="'+c.s+'"><div><b>'+(c.ta<=ahora()&&c.tb>ahora()?'Ahora':hmd(c.ta))+'</b> '+esc(c.t)+'</div>'+btn('resuelve','Resolver','chico',' data-v="'+c.ids[0]+'"')+'</li>';
function hAhora(){
  const t=ahora(),{o,st}=estadoPsn(t),lib=IDS.filter(i=>!o.has(i)&&(!st[i]||st[i].k==='lim')&&!['Manto','Recinto','Cargo'].includes(P[i].gate));
  const cf=conflictos().filter(c=>c.tb>t&&c.ta<t+3*H),mal=cf.filter(c=>c.s==='mal'),ct=contraste();
  const pr=[];for(const m of S.plan){if(m.t0>t-10*60&&m.t0<t+90*60)pr.push([m.t0,'🛬',m,'entra a la ']);if(m.t1>t-10*60&&m.t1<t+90*60)pr.push([m.t1,'🛫',m,'sale de la ']);}pr.sort((a,b)=>a[0]-b[0]);
  const ab=S.nov.filter(n=>!n.tc),ed=LV.epoch?t-LV.epoch:null;
  const cal=[],nv=new Set(),na=notamAct();for(const k of ['pistas','calles'])for(const x of notamDe(k,t,t+3*H))if(x.efecto==='cerrada'&&!nv.has(x.ref)){nv.add(x.ref);cal.push([NTN[k],x]);}
  const cop=calOper(t,t+3*H).filter(x=>x[1]==='cerrada');
  let h=avEj()+hAuto()+'<div class="kpi"><div><b>'+o.size+'</b><span>ocupadas ahora</span></div><div><b>'+lib.filter(isContactPos).length+'</b><span>de contacto libres</span></div><div><b>'+lib.filter(i=>!isContactPos(i)).length+'</b><span>remotas libres</span></div><div class="'+(mal.length?'mal':'bien')+'"><b>'+mal.length+'</b><span>conflictos en 3 horas</span></div></div>';
  h+='<p class="fuente">'+(ed==null?(LV.err?esc(LV.err)+'. Se muestra solo tu plan.':'Buscando la foto en vivo…'):(ed>30*60?'⚠️ La última foto en vivo es de las '+hmd(LV.epoch)+' ('+dur(ed)+'): por vieja, no se cuenta aquí.':'Foto en vivo de las '+hm(LV.epoch)+', hace '+dur(ed)+'. Los aviones con el transpondedor apagado pueden faltar.'))+' '+btn('vivo','🔄 Actualizar','chico')+'</p>';
  if(!S.plan.length)h+='<section class="tarj vacio"><h2>Empieza por el plan del turno</h2><p>'+(auto()?'Los vuelos entran solos cuando hay internet; también puedes ponerlos tú. ':'')+'Con los vuelos y sus posiciones, aquí verás los conflictos antes de que pasen, lo que entra y sale en la próxima hora y media, y dónde reubicar.</p><div class="fila">'+btn('traer','📥 Traer vuelos','pri')+btn('nuevo','＋ Agregar uno')+btn('ejemplo','Ver un ejemplo')+'</div></section>';
  h+='<div class="dos"><div>';
  h+='<section class="tarj"><h2>Atención</h2>'+(cf.length||ct.otra.length||ct.dist.length||cal.length||cop.length?'<ul class="lista">'+cf.slice(0,8).map(hConf).join('')+
    ct.otra.map(x=>'<li class="ojo"><div>'+esc(nom(x.m))+' está en la <b>'+x.a.psn+'</b> y en el plan aparece en la <b>'+x.m.psn+'</b>.</div>'+btn('corrige','Corregir plan','chico',' data-v="'+x.m.id+'" data-w="'+x.a.psn+'"')+'</li>').join('')+
    ct.dist.map(x=>'<li class="ojo"><div>En la <b>'+x.m.psn+'</b> se ve '+esc(x.a.cs||x.a.matricula)+' y el plan dice '+esc(nom(x.m))+'.</div>'+btn('edita','Revisar','chico',' data-v="'+x.m.id+'"')+'</li>').join('')+
    cal.map(([k,x])=>'<li class="ojo"><div><b>'+k+esc(x.ref)+'</b> cerrada por NOTAM '+esc(x.num)+', '+x.h+(x.tramo?', entre '+esc(x.tramo.join(' y ')):'')+'.</div></li>').join('')+cop.map(x=>'<li class="ojo"><div>'+esc(x[0])+'.</div></li>').join('')+'</ul>'+(cf.length>8?btn('irPlan','Ver los '+cf.length+' en el plan','chico'):''):'<p class="ok">Nada por atender en las próximas 3 horas'+(S.plan.length?'.':', según los NOTAM. Sin plan no se pueden buscar conflictos.')+'</p>')+
    (ct.sin.length?'<p class="fuente">'+ct.sin.length+(ct.sin.length===1?' avión visto no está':' aviones vistos no están')+' en el plan. '+btn('sumaVivo','Agregarlos','chico')+'</p>':'')+(ct.novisto?'<p class="fuente">'+ct.novisto+' del plan no se ven en vivo: pueden tener el transpondedor apagado o no haber llegado.</p>':'')+(na?'<p class="fuente">NOTAM según la lista del '+dia(na)+', '+hm(na)+'.</p>':'')+'</section>';
  h+='</div><div><section class="tarj"><h2>Próximos 90 minutos</h2>'+(pr.length?'<ul class="lista mov">'+pr.slice(0,14).map(([x,i,m,q])=>'<li><button type="button" class="lin" data-a="edita" data-v="'+m.id+'"><b>'+hm(x)+'</b><span>'+i+' '+esc(nom(m))+' '+(P[m.psn]?q+'<b>'+m.psn+'</b>':'<b class="mal">sin PSN</b>')+(i==='🛬'&&m.est==='hab'?' <small>se espera</small>':i==='🛬'&&m.est==='aire'?' <small>viene en el aire</small>':m.sup&&i==='🛫'?' <small>'+(m.es==='hab'?'se espera':'hora supuesta')+'</small>':'')+(m.prop?' <small>PSN propuesta</small>':'')+'</span><small>'+(x>t?'en '+dur(x-t):(t-x<60?'ahora':'hace '+dur(t-x)))+'</small></button></li>').join('')+'</ul>'+(pr.length>14?'<p class="fuente">y '+(pr.length-14)+' más en el plan.</p>':''):'<p class="fuente">Sin movimientos en el plan.</p>')+'</section>';
  if(ab.length)h+='<section class="tarj"><h2>Novedades abiertas</h2><ul class="lista">'+ab.sort((a,b)=>(b.p||0)-(a.p||0)||b.t-a.t).slice(0,5).map(hNov).join('')+'</ul></section>';
  return h+'</div></div>'+hTablero();}

/* ---------- Ubicar ---------- */
function movUb(){const t=UB.t0||r5(ahora()+15*60),m={id:UB.id||'ub',v:fv(UB.v),vs:'',m:(perModelo(UB.m)&&modelGroups[perModelo(UB.m)])?perModelo(UB.m):'',cat:UB.cat,op:UB.op,psn:'',t0:t};
  if(!m.cat)m.cat=catOf(m.m)||catDe({vuelo:m.v,cs:'',op:m.op});if(m.op==='nal'&&esCarga({vuelo:m.v}))m.op='carga';
  m.t1=UB.t1&&UB.t1>t?UB.t1:t+durMin(catM(m));return m;}
function hUbicar(){const m=movUb();return avEj()+'<section class="tarj"><h2>¿Dónde pongo este avión?</h2><p class="fuente">Compara todas las posiciones con tu plan, las restricciones entre PSN, los mantenimientos y los NOTAM, y las ordena con los criterios de asignación de siempre.</p><form id="fUb" class="forma">'+
  campo('Vuelo o aerolínea',inp('v',UB.v,'placeholder="AV 9301 o AV"'))+campo('Tipo de avión',inp('m',UB.m,'list="lmod" placeholder="320, 789, B738…"'))+campo('Categoría',selCat(UB.cat))+campo('Operación',selOp(UB.op))+
  campo('Entra a la PSN',inp('t0',mantLocal(m.t0),'type="datetime-local"'))+campo('Sale de la PSN',inp('t1',mantLocal(m.t1),'type="datetime-local"'))+LMOD+'</form></section><div id="rUb">'+rUbicar()+'</div>';}
function rUbicar(){
  const m=movUb(),q=opciones(m,S.plan.concat(vivoExtra(m))),mal=UB.m&&!m.m;
  let h='<section class="tarj"><div class="tit"><h2>'+(q.si.length?q.si.length+' posiciones le sirven':'Ninguna posición libre le sirve')+'</h2><span class="chip">'+(m.m?m.m+' · ':'')+'categoría '+catM(m)+' · '+OP[m.op]+' · '+rango(m.t0,m.t1)+'</span></div>'+(mal?'<p class="nota">No conozco el tipo «'+esc(UB.m)+'»: se usa la categoría.</p>':'')+
    (m.op==='ga'?'<p class="nota">La aviación general va primero a sus hangares privados. Usa una posición de la terminal solo si están llenos.</p>':'')+(UB.id?'<p class="nota">Estás reubicando '+esc(nom(S.plan.find(x=>x.id===UB.id)||m))+' del plan. '+btn('ubSuelta','Dejar de reubicar','chico')+'</p>':'');
  h+='<ol class="ops">'+q.si.slice(0,UB.ver).map((o,i)=>'<li><b class="num">'+o.id+'</b><div>'+(i?'':'<span class="chip bien">Mejor opción</span> ')+esc(razones(o,m).join(' · '))+o.ojo.map(t=>'<small class="ojo">⚠️ '+esc(t)+'</small>').join('')+'</div>'+btn('ubPon',UB.id?'Mover aquí':'Poner en el plan',i?'chico':'pri chico',' data-v="'+o.id+'"')+'</li>').join('')+'</ol>'+(q.si.length>UB.ver?btn('ubMas','Ver más opciones'):'')+
    '<details'+(UB.no?' open':'')+' id="ubNo"><summary>Por qué las otras '+q.no.length+' no</summary><ul class="no">'+q.no.sort((a,b)=>nat(a.id,b.id)).map(x=>'<li><b>'+x.id+'</b> '+esc(x.t)+'</li>').join('')+'</ul></details></section>';
  return h;}
/* lo visto en vivo que no está en el plan también ocupa */
function vivoExtra(m){return m.t0<ahora()+60*60?contrasteSin().map(a=>({id:'v'+a.icao,v:a.cs||a.matricula,vs:'',m:modelGroups[a.modelo]?a.modelo:'',cat:a.cat,op:a.op,psn:a.psn,t0:LV.epoch-H,t1:ahora()+60*60,sup:1})):[];}
function contrasteSin(){if(!vivoSirve())return[];const t=ahora();return LV.l.filter(a=>!S.plan.some(m=>m.t0<=t&&t<m.t1&&(m.psn===a.psn||esEl(a,m))));}

/* ---------- Plan ---------- */
let PC=false;
function hPlan(){
  const w=W(),a=w.a-H,b=w.b+H,cf=conflictos().filter(c=>c.tb>w.a&&c.ta<w.b),peor={};
  for(const c of cf)for(const i of c.ids)if(peor[i]!=='mal')peor[i]=c.s;
  const V=S.plan.filter(m=>m.t0<b&&m.t1>a),sin=V.filter(m=>!P[m.psn]&&!(m.au&&m.t1<=ahora())),fsV=S.fs.filter(f=>f.t0<b&&f.t1>a),mal=cf.filter(c=>c.s==='mal').length;
  let filas=[...new Set(V.filter(m=>P[m.psn]).map(m=>m.psn).concat(fsV.flatMap(f=>f.psns)))];if(PC)filas=filas.filter(p=>V.some(m=>m.psn===p&&peor[m.id]));filas.sort((x,y)=>nat(/^\d/.test(x)?'0'+x:x,/^\d/.test(y)?'0'+y:y));
  const pc=t=>((Math.max(a,Math.min(b,t))-a)/(b-a)*100).toFixed(3),n=Math.round((b-a)/H);
  let h=avEj()+hAuto()+'<section class="tarj"><div class="tit"><h2>Plan del turno</h2><span class="chip">'+dia(w.a)+' · '+hm(w.a)+'–'+hm(w.b)+'</span></div><div class="fila">'+seg('turno',{m:'Mañana',t:'Tarde',n:'Noche',p:'Otro'},S.cfg.k)+'<input type="date" id="tDia" value="'+S.cfg.dia+'" aria-label="Día del turno">'+(S.cfg.auto?'':btn('tHoy','Turno actual','chico'))+'</div>'+
   (S.cfg.k==='p'?'<div class="fila">'+campo('Desde','<input type="time" id="tIni" value="'+S.cfg.ini+'">')+campo('Hasta','<input type="time" id="tFin" value="'+S.cfg.fin+'">')+'</div>':'')+
   '<div class="fila">'+btn('traer','📥 Traer vuelos','pri')+btn('nuevo','＋ Movimiento')+btn('fuera','🚫 PSN fuera de servicio')+btn('deshace','↩ Deshacer','',PASOS.length?'':' disabled')+btn('csv','⬇ Descargar','',S.plan.length?'':' disabled')+btn('vacia','🗑 Vaciar','',S.plan.length||S.fs.length?'':' disabled')+'</div></section>';
  if(sin.length)h+='<div class="nota"><b>'+sin.length+(sin.length===1?' movimiento no tiene':' movimientos no tienen')+' PSN:</b> '+sin.slice(0,12).map(m=>btn('edita',esc(nom(m))+' '+hm(m.t0),'chico',' data-v="'+m.id+'"')).join(' ')+(sin.length>12?' …':'')+' '+btn('asigna','Asignarlas con los criterios','pri chico')+'</div>';
  if(cf.length)h+='<section class="tarj"><div class="tit"><h2>'+[mal&&mal+(mal===1?' conflicto':' conflictos'),cf.length>mal&&(cf.length-mal)+(cf.length-mal===1?' aviso':' avisos')].filter(Boolean).join(' y ')+'</h2></div><ul class="lista alto">'+cf.sort((x,y)=>(x.s==='mal'?0:1)-(y.s==='mal'?0:1)||x.ta-y.ta).slice(0,60).map(hConf).join('')+'</ul></section>';
  else if(V.length)h+='<p class="ok tarj">Sin conflictos en este turno.</p>';
  if(!filas.length&&!V.length)return h+'<section class="tarj vacio"><h2>No hay vuelos en este turno</h2><p>Tráelos de lo que se ve en vivo, del tablero de salidas o de un archivo de Excel, o mira un ejemplo.</p><div class="fila">'+btn('traer','📥 Traer vuelos','pri')+btn('ejemplo','Ver un ejemplo')+'</div></section>';
  h+='<section class="tarj"><div class="tit"><h2>'+V.length+' movimientos en '+filas.length+' posiciones</h2><label class="chk"><input type="checkbox" id="pcf"'+(PC?' checked':'')+'> Solo con conflicto</label></div><div class="gan" id="gan" tabindex="0" aria-label="Línea del turno por posición"><div class="gin" style="--n:'+n+'"><div class="gh"><b></b><div>'+Array.from({length:n},(_,i)=>'<span style="left:'+(i/n*100)+'%">'+hm(a+i*H)+'</span>').join('')+'</div></div>';
  const t=ahora();
  for(const p of filas)h+='<div class="gf"><b>'+p+'</b><div>'+fsV.filter(f=>f.psns.includes(p)).map(f=>'<button type="button" class="gfs" data-a="fsVer" data-v="'+f.id+'" style="left:'+pc(f.t0)+'%;width:'+(pc(f.t1)-pc(f.t0))+'%">🚫 '+esc(f.mot||'Fuera de servicio')+'</button>').join('')+
    V.filter(m=>m.psn===p).sort((x,y)=>x.t0-y.t0).map(m=>'<button type="button" class="gb '+m.op+(m.sup?' sup':'')+(m.prop?' prop':'')+(peor[m.id]?' c-'+peor[m.id]:'')+'" data-a="edita" data-v="'+m.id+'" title="'+esc([nomL(m),rango(m.t0,m.t1)+sup(m),origen(m)].filter(Boolean).join(' · '))+'" style="left:'+pc(m.t0)+'%;width:'+Math.max(.8,pc(m.t1)-pc(m.t0))+'%">'+(peor[m.id]?(peor[m.id]==='mal'?'✕ ':'! '):'')+esc(nom(m))+'</button>').join('')+'</div></div>';
  return h+(t>a&&t<b?'<div class="gnow" style="--x:'+(pc(t)/100)+'"></div>':'')+'</div></div><div class="ley"><span class="p nal">Nacional</span><span class="p int">Internacional</span><span class="p carga">Carga</span><span class="p ga">Av. general</span><span class="p supu">Salida supuesta</span><span class="p propu">PSN propuesta</span></div></section>';}

/* ---------- Novedades y entrega ---------- */
const NK=['Puente o equipo','Posición o plataforma','Derrame u objeto en el piso (FOD)','Vuelo demorado o cancelado','Remolque','Seguridad operacional','Personal','Otra'];
const hNov=n=>'<li class="'+(n.tc?'cer':n.p?'mal':'')+'"><div><b>'+hmd(n.t)+'</b> <span class="chip">'+esc(n.k)+'</span>'+(n.psn?' <span class="chip">'+esc(n.psn)+'</span>':'')+(n.p?' <span class="chip rojo">Urgente</span>':'')+'<p>'+esc(n.txt)+'</p>'+(n.tc?'<small>Cerrada a las '+hmd(n.tc)+(n.res?': '+esc(n.res):'')+'</small>':'')+'</div><span class="acc">'+(n.tc?btn('novAbre','Reabrir','chico',' data-v="'+n.id+'"'):btn('novCierra','Cerrar','chico',' data-v="'+n.id+'"'))+btn('novEd','✎','chico',' data-v="'+n.id+'" aria-label="Editar novedad"')+'</span></li>';
function hNovs(){
  const w=W(),L=S.nov.filter(n=>NF==='abiertas'?!n.tc:NF==='turno'?(n.t>=w.a&&n.t<w.b||n.tc>=w.a&&n.tc<w.b):true).sort((a,b)=>b.t-a.t);
  return '<div class="dos"><div><section class="tarj"><h2>Anotar una novedad</h2><form id="fNov" class="forma">'+campo('Tipo','<select name="k">'+NK.map(k=>'<option>'+k+'</option>').join('')+'</select>')+campo('PSN o lugar',inp('psn','','placeholder="45, calle B, sala A3…"'))+campo('Qué pasó','<textarea name="txt" rows="3" required placeholder="Escribe la novedad con tus palabras"></textarea>','ancho')+'<label class="chk"><input type="checkbox" name="p"> Urgente</label><div class="fila">'+'<button class="btn pri">Guardar novedad</button></div></form></section>'+
  '<section class="tarj"><div class="tit"><h2>Bitácora</h2>'+seg('nf',{abiertas:'Abiertas',turno:'De este turno',todas:'Todas'},NF)+'</div>'+(L.length?'<ul class="lista">'+L.slice(0,100).map(hNov).join('')+'</ul>':'<p class="fuente">No hay novedades '+(NF==='abiertas'?'abiertas':NF==='turno'?'en este turno':'guardadas')+'.</p>')+'</section></div><div>'+
  '<section class="tarj"><h2>Entrega de turno</h2><p class="fuente">Se arma sola con tu plan, las novedades, los NOTAM y los tiempos medidos. Turno '+w.n.toLowerCase()+' del '+dia(w.a)+', '+hm(w.a)+'–'+hm(w.b)+' (se cambia en Plan).</p><form id="fEnt" class="forma">'+campo('Entrega',inp('entrega',S.cfg.entrega||''))+campo('Recibe',inp('recibe',S.cfg.recibe||''))+campo('Observaciones para quien recibe','<textarea name="obs" rows="2">'+esc(S.cfg.obs||'')+'</textarea>','ancho')+'</form>'+
  '<div class="fila">'+btn('infComp','📤 Compartir','pri')+btn('infCopia','📋 Copiar texto')+btn('infPdf','🖨 Imprimir o PDF')+'</div><div id="informe" class="informe">'+infHtml(informe())+'</div></section>'+
  '<section class="tarj"><h2>Pasar el turno a otro equipo</h2><p class="fuente">Lo que anotas queda solo en este equipo. Para que quien recibe siga desde donde vas, descarga la copia y cárgala en el suyo.</p><div class="fila">'+btn('copBaja','⬇ Descargar copia')+btn('copSube','⬆ Cargar copia')+'</div></section></div></div>';}
function informe(){
  const w=W(),sg=w.b+8*H,o=[],pon=(t,l)=>{if(l.length)o.push({t,l});};
  const V=S.plan.filter(m=>m.t0<w.b&&m.t1>w.a),L=V.filter(m=>m.t0>=w.a),Sa=V.filter(m=>m.t1<=w.b);
  if(V.length){let mx=0,mt=w.a;for(let t=w.a;t<w.b;t+=300){const n=new Set(V.filter(m=>P[m.psn]&&m.t0<=t&&t<m.t1).map(m=>m.psn)).size;if(n>mx){mx=n;mt=t;}}
    pon('Resumen'+(V.some(m=>m.src==='ejemplo')?' (PLAN DE EJEMPLO)':''),[L.length+' entradas y '+Sa.length+' salidas de posición.','Mayor ocupación del plan: '+mx+' posiciones a las '+hm(mt)+'.']);}
  if(S.cfg.obs)pon('Observaciones',S.cfg.obs.split('\n').filter(x=>x.trim()));
  const n1=n=>hmd(n.t)+' · '+n.k+(n.psn?' · '+n.psn:'')+': '+n.txt;
  pon('Novedades abiertas',S.nov.filter(n=>!n.tc).sort((a,b)=>(b.p||0)-(a.p||0)||a.t-b.t).map(n=>(n.p?'URGENTE · ':'')+n1(n)));
  pon('Novedades cerradas en el turno',S.nov.filter(n=>n.tc>=w.a&&n.tc<w.b+2*H).sort((a,b)=>a.t-b.t).map(n=>n1(n)+' → cerrada '+hm(n.tc)+(n.res?': '+n.res:'')));
  const lim=Math.min(Math.max(w.a,ahora()),w.b);
  pon('Conflictos por resolver',conflictos().filter(c=>c.s==='mal'&&c.tb>lim&&c.ta<sg).slice(0,25).map(c=>c.t));
  pon('Quedan en posición al cierre del turno',V.filter(m=>P[m.psn]&&m.t0<w.b&&m.t1>w.b).sort((a,b)=>nat(a.psn,b.psn)).map(m=>'PSN '+m.psn+(m.prop?' (propuesta)':'')+': '+nomL(m)+', sale '+hmd(m.t1)+sup(m)));
  const ce=S.fs.filter(f=>f.t1>lim&&f.t0<sg).map(f=>'PSN '+f.psns.join(', ')+': fuera de servicio '+rango(f.t0,f.t1)+(f.mot?' ('+f.mot+')':''));
  for(const [id,l] of mantIdx())for(const x of l)if(x.b>lim&&x.a<sg)ce.push('PSN '+id+': '+MANT_EF_CORTO[x.ef]+', '+mantNom(x.r)+', '+rango(x.a,x.b));
  for(const x of calOper(lim,sg))ce.push(x[0]);
  for(const k in NTN)for(const x of notamDe(k,lim,sg)){const y=NTN[k]+x.ref+': '+(x.efecto==='cerrada'?'cerrada':'limitada')+' por NOTAM '+x.num+', '+x.h+(x.tramo?', entre '+x.tramo.join(' y '):'');if(!ce.includes(y))ce.push(y);}
  const na=notamAct();if(ce.some(x=>/NOTAM/.test(x))&&na)ce.push('NOTAM según la lista del '+dia(na)+', '+hm(na)+'.');
  pon('Cierres y límites hasta '+hmd(sg),ce);
  const c=S.cron.filter(x=>x.t1&&x.t0>=w.a&&x.t0<w.b);pon('Tiempos medidos en el turno',Object.keys(CR).filter(k=>c.some(x=>x.k===k)).map(k=>{const e=est(c.filter(x=>x.k===k));return CR[k][0]+': '+e.n+(e.n===1?' medición':' mediciones')+', típico '+rel(e.med);}));
  return{w,o};}
const infCab=i=>['Entrega de turno · Aeropuerto El Dorado','Turno '+i.w.n.toLowerCase()+' · '+diaL(i.w.a)+' · '+hm(i.w.a)+'–'+hm(i.w.b),'Entrega: '+(S.cfg.entrega||'—')+' · Recibe: '+(S.cfg.recibe||'—'),'Generado '+hmd(ahora())];
const infTxt=i=>'*'+infCab(i)[0]+'*\n'+infCab(i).slice(1).join('\n')+i.o.map(s=>'\n\n*'+s.t+'*\n'+s.l.map(x=>'• '+x).join('\n')).join('')+(i.o.length?'':'\n\nSin novedades registradas.');
const infHtml=i=>'<h3>'+esc(infCab(i)[0])+'</h3>'+infCab(i).slice(1).map(x=>'<p>'+esc(x)+'</p>').join('')+i.o.map(s=>'<h4>'+esc(s.t)+'</h4><ul>'+s.l.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>').join('')+(i.o.length?'':'<p>Sin novedades registradas.</p>');

/* ---------- Tiempos (cronómetro) ---------- */
const CR={remolque:['Remolque','🚜',['Enganchado','Empieza a mover','Llega a la PSN']],entrada:['Entrada a la PSN','🛬',['Deja la calle de rodaje','Calzos puestos','Puente conectado']],salida:['Salida y empuje','🛫',['Puente retirado','Empieza el empuje','Empieza a rodar']],transito:['Tránsito completo','🔁',['Puertas abiertas','Fin del desembarque','Inicio del embarque','Puertas cerradas']],desembarque:['Desembarque','🚶',['Primer pasajero','Último pasajero']],embarque:['Embarque','🎫',['Primer pasajero','Último pasajero']],otro:['Otro','⏱️',['Marca']]};
const rel=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/H),m=Math.floor(s%H/60);return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0');};
function est(L){const d=L.map(x=>x.t1-x.t0).sort((a,b)=>a-b),n=d.length,q=p=>{const i=(n-1)*p,k=Math.floor(i);return d[k]+(d[Math.min(k+1,n-1)]-d[k])*(i-k);};return{n,med:q(.5),p90:q(.9),min:d[0],max:d[n-1]};}
function hDatos(){return seg('dv',{dias:'Comparar días',prev:'Previsto y real',cron:'⏱️ Cronómetro'},DV)+(DV==='dias'?CD.dias()+CD.medido():DV==='prev'?hPrev():hCron());}
function hCron(){
  const act=S.cron.filter(x=>!x.t1).sort((a,b)=>b.t0-a.t0),fin=S.cron.filter(x=>x.t1).sort((a,b)=>b.t0-a.t0),ks=Object.keys(CR).filter(k=>fin.some(x=>x.k===k));
  return '<div class="dos"><div><section class="tarj"><h2>Medir un tiempo</h2><p class="fuente">Mide en plataforma cuánto toma de verdad cada maniobra. Puedes tener varias a la vez y cerrar la aplicación: el tiempo sigue corriendo.</p>'+seg('ck',Object.fromEntries(Object.entries(CR).map(([k,v])=>[k,v[1]+' '+v[0]])),CK)+'<form id="fCron" class="forma">'+campo(CK==='remolque'?'Desde la PSN':'PSN',inp('psn','','list="lpsn"'))+(CK==='remolque'?campo('Hasta la PSN',inp('a','','list="lpsn"')):'')+campo('Vuelo o matrícula',inp('v',''))+campo('Categoría',selCat('','Sin anotar'))+LMOD+'<div class="fila ancho"><button class="btn pri grande">▶ Empezar</button></div></form></section>'+
  act.map(x=>{const l=CR[x.k][2].filter(n=>x.k==='otro'||!x.mar.some(m=>m.n===n));return '<section class="tarj corre"><div class="tit"><h2>'+CR[x.k][1]+' '+esc(titC(x))+'</h2><b class="cr" data-t="'+x.t0+'">'+rel(ahora()-x.t0)+'</b></div>'+(x.mar.length?'<ul class="marcas">'+x.mar.map(m=>'<li><span>'+esc(m.n)+'</span><b>'+rel(m.t-x.t0)+'</b></li>').join('')+'</ul>':'')+'<div class="fila">'+l.map(n=>btn('marca','⚑ '+esc(n),'grande',' data-v="'+x.id+'" data-w="'+esc(n)+'"')).join('')+btn('para','⏹ Terminar','pri grande',' data-v="'+x.id+'"')+btn('cronQ','Descartar','chico',' data-v="'+x.id+'"')+'</div></section>';}).join('')+'</div><div>'+
  '<section class="tarj"><div class="tit"><h2>Lo medido</h2>'+(fin.length?btn('cronCsv','⬇ Descargar','chico'):'')+'</div>'+(ks.length?'<div class="tabla"><table><thead><tr><th>Maniobra</th><th>Veces</th><th>Típico</th><th>9 de cada 10</th><th>Menor–mayor</th></tr></thead><tbody>'+ks.map(k=>{const L=fin.filter(x=>x.k===k),e=est(L),cs=CATS.filter(c=>L.some(x=>x.cat===c));return '<tr><td>'+CR[k][0]+'</td><td>'+e.n+'</td><td><b>'+rel(e.med)+'</b></td><td>'+(e.n<5?'<small>faltan mediciones</small>':'hasta '+rel(e.p90))+'</td><td>'+rel(e.min)+'–'+rel(e.max)+'</td></tr>'+(cs.length>1?cs.map(c=>{const g=est(L.filter(x=>x.cat===c));return '<tr class="sub"><td>Categoría '+c+'</td><td>'+g.n+'</td><td>'+rel(g.med)+'</td><td>'+(g.n<5?'':'hasta '+rel(g.p90))+'</td><td>'+rel(g.min)+'–'+rel(g.max)+'</td></tr>';}).join(''):'');}).join('')+'</tbody></table></div><ul class="lista">'+fin.slice(0,30).map(x=>'<li><div><b>'+rel(x.t1-x.t0)+'</b> '+esc(titC(x))+'<br><small>'+hmd(x.t0)+(x.mar.length?' · '+x.mar.map(m=>esc(m.n)+' '+rel(m.t-x.t0)).join(' · '):'')+'</small></div>'+btn('cronQ','🗑','chico',' data-v="'+x.id+'" aria-label="Borrar medición"')+'</li>').join('')+'</ul>':'<p class="fuente">Todavía no hay mediciones. Los tiempos de rodaje y remolque de Plataforma y spots son supuestos: con unas cuantas mediciones de aquí se pueden ajustar a la realidad.</p>')+'</section></div></div>';}
const titC=x=>CR[x.k][0]+(x.psn?' '+x.psn:'')+(x.a?' → '+x.a:'')+(x.v?' · '+x.v:'')+(x.cat?' · cat. '+x.cat:'');

/* ---------- pintar ---------- */
const HOJAS={ahora:hAhora,ubicar:hUbicar,plan:hPlan,nov:hNovs,cron:hDatos};
function pinta(){
  const g=$('gan'),sx=g&&[g.scrollLeft,g.scrollTop],y=scrollY;
  $('pag').innerHTML=HOJAS[tab]();$('pag').className='t-'+tab;
  document.querySelectorAll('#nav [data-tab]').forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle('on',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');});
  const n=$('gan');if(n){if(sx){n.scrollLeft=sx[0];n.scrollTop=sx[1];}else{const w=W(),t=ahora();if(t>w.a&&t<w.b)n.scrollLeft=(t-w.a)/(w.b-w.a+2*H)*n.scrollWidth-20;}}
  scrollTo(0,y);insignias();}
function ir(t){if(tab===t)return scrollTo(0,0);tab=t;try{history.replaceState(null,'','#'+t);}catch(e){}pinta();scrollTo(0,0);}
function insignias(){const t=ahora(),p=(i,n)=>{const e=$(i);e.hidden=!n;e.textContent=n>99?'99+':n;};
  const c=conflictos().filter(x=>x.s==='mal'&&x.tb>t);p('nAhora',c.filter(x=>x.ta<t+3*H).length);p('nPlan',c.length);p('nNov',S.nov.filter(n=>!n.tc).length);p('nCron',S.cron.filter(x=>!x.t1).length);}
const escribe=()=>{const a=document.activeElement;return !!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName)&&$('pag').contains(a);};
function reloj(){const t=ahora();$('reloj').textContent=hm(t);$('fecha').textContent=dia(t);document.querySelectorAll('.cr').forEach(e=>{e.textContent=rel(t-+e.dataset.t);});}

/* ---------- ventanas ---------- */
const D=$('dlg');let dAc=null;
function abre(t,h,ac){dAc=ac||{};D.innerHTML='<form method="dialog" class="dcab"><h2 id="dlgT">'+t+'</h2><button class="btn chico" aria-label="Cerrar">✕</button></form><div class="din">'+h+'</div>';if(!D.open)D.showModal();D.querySelector('.din').scrollTop=0;}
const cierra=()=>{if(D.open)D.close();};
D.addEventListener('click',e=>{if(e.target===D)cierra();});
const datosDe=f=>{const o={};for(const e of f.elements)if(e.name)o[e.name]=e.type==='checkbox'?e.checked:e.value.trim();return o;};
function dMov(m,nuevo){
  const w=W(),t=r5(Math.max(ahora()+15*60,w.a));m=m||{id:nid(),v:'',vs:'',mat:'',m:'',cat:'',op:'nal',psn:'',t0:t,t1:t+50*60,nota:'',src:'mano'};
  const L=()=>{const d=datosDe($('fMov')),x=Object.assign({},m,{v:fv(d.v),vs:fv(d.vs),mat:d.mat.toUpperCase(),op:d.op,psn:d.psn.toUpperCase().replace(/^PSN\s*/,''),nota:d.nota});
    const k=d.m?perModelo(d.m):'';x.m=modelGroups[k]?k:'';x.cat=catOf(x.m)||d.cat||catDe({vuelo:x.vs||x.v,cs:'',op:x.op});x.t0=mantTs(d.t0);x.t1=mantTs(d.t1);if(x.t1!==m.t1)delete x.sup;x._m=d.m&&!x.m;return x;};
  const ver=()=>{const x=L(),e=$('mvE');if(x.t0==null||x.t1==null||x.t1<=x.t0){e.innerHTML='<p class="nota">La hora de salida tiene que ser después de la entrada.</p>';return;}
    const o=S.plan.filter(y=>y.id!==x.id),p=P[x.psn]?evalua(x,o):[];
    e.innerHTML=(x._m?'<p class="nota">No conozco ese tipo de avión: se usa la categoría '+catM(x)+'.</p>':'')+(!x.psn?'<p class="nota">Sin PSN todavía.</p>':!P[x.psn]?'<p class="nota">La PSN «'+esc(x.psn)+'» no existe en el mapa.</p>':p.length?'<ul class="lista">'+p.map(q=>'<li class="'+q.s+'"><div>'+esc(q.t)+'</div></li>').join('')+'</ul>':'<p class="ok">La '+x.psn+' le sirve y no choca con nadie.</p>')+
      '<p class="fuente">Mejores opciones a esa hora:</p><div class="fila">'+(opciones(x,o).si.slice(0,7).map(q=>btn('mvPsn',q.id,'chico'+(q.id===x.psn?' pri':''),' data-v="'+q.id+'" title="'+esc(razones(q,x).join(' · '))+'"')).join('')||'Ninguna libre')+'</div>';};
  abre(nuevo?'Nuevo movimiento':'Movimiento','<form id="fMov" class="forma">'+campo('Vuelo que llega',inp('v',m.v,'placeholder="AV 9301"'))+campo('Vuelo que sale',inp('vs',m.vs))+campo('Tipo de avión',inp('m',m.m,'list="lmod"'))+campo('Categoría',selCat(m.m?'':m.cat))+campo('Matrícula',inp('mat',m.mat))+campo('Operación',selOp(m.op))+campo('Entra a la PSN',inp('t0',mantLocal(m.t0),'type="datetime-local"'))+campo('Sale de la PSN'+(m.sup?' (supuesta)':''),inp('t1',mantLocal(m.t1),'type="datetime-local"'))+campo('PSN',inp('psn',m.psn,'list="lpsn"'))+campo('Nota',inp('nota',m.nota||''))+LMOD+'</form>'+(!nuevo&&origen(m)?'<p class="fuente">'+(m.au&&!m.fijo?'🤖 ':'')+esc(origen(m))+(m.au&&!m.fijo?'. Si lo guardas, la aplicación ya no lo cambia.':'.')+'</p>':'')+'<div id="mvE"></div><div class="fila pie">'+btn('mvGuarda','Guardar','pri')+(nuevo?'':btn('mvBorra','Quitar del plan'))+'</div>',{
    mvPsn:b=>{$('fMov').elements.psn.value=b.dataset.v;ver();},
    mvGuarda:()=>{const x=L();if(x.t0==null||x.t1==null||x.t1<=x.t0)return avisa('Revisa las horas: la salida va después de la entrada.');if(x.psn&&!P[x.psn])return avisa('Esa PSN no existe en el mapa.');delete x._m;if(x.au)x.fijo=1;delete x.prop;antes();const i=S.plan.findIndex(y=>y.id===x.id);i<0?S.plan.push(x):S.plan[i]=x;guarda('plan');cierra();pinta();dos('Guardado en el plan.');},
    mvBorra:()=>{antes();if(m.au)olvida([m]);S.plan=S.plan.filter(y=>y.id!==m.id);guarda('plan');cierra();pinta();dos(nom(m)+' salió del plan.');}});
  let tm;$('fMov').oninput=()=>{clearTimeout(tm);tm=setTimeout(ver,250);};$('fMov').onsubmit=e=>e.preventDefault();ver();}
function dPsn(id){
  const t=T==null?ahora():T,{o,st}=estadoPsn(t),x=o.get(id),s=st[id],L=S.plan.filter(m=>m.psn===id&&m.t1>t-H&&m.t0<t+DIA).sort((a,b)=>a.t0-b.t0),p=P[id],sl=PSN_SALA[id];
  abre('PSN '+id,'<p><span class="chip">Categoría '+p.min+(p.min===p.max?'':' a '+p.max)+'</span> <span class="chip">'+(p.gate==='Manto'?'Mantenimiento':p.gate==='Cargo'?'Carga':p.gate==='Recinto'?'Prueba de motores':isContactPos(id)?'Contacto':'Remota')+'</span>'+(sl?' <span class="chip">Sala '+[sl.nal,sl.int].filter(Boolean).join(' / ')+'</span>':'')+'</p><p>'+(x?'A las '+hm(t)+': <b>'+esc(x.n)+'</b>, categoría '+x.cat+(x.a?(x.a.catSup?' (supuesta)':'')+'. Se ve en vivo y no está en el plan.':'.'):s?esc(s.t):'Libre a las '+hm(t)+'.')+'</p>'+
   (L.length?'<ul class="lista mov">'+L.map(m=>'<li><button type="button" class="lin" data-a="edita" data-v="'+m.id+'"><b>'+rango(m.t0,m.t1)+'</b><span>'+esc(nomL(m))+'</span></button></li>').join('')+'</ul>':'<p class="fuente">Sin vuelos en el plan para las próximas 24 horas.</p>')+
   '<div class="fila pie">'+btn('pPon','＋ Poner un avión','pri')+btn('pFs','🚫 Fuera de servicio')+btn('pNov','📝 Novedad')+'</div>',{
    pPon:()=>{const a=x&&x.a;dMov(a?Object.assign({id:nid()},deVivo().find(m=>m.icao===a.icao)):{id:nid(),v:'',vs:'',mat:'',m:'',cat:'',op:(sl&&!sl.nal)?'int':/^E/.test(id)?'carga':'nal',psn:id,t0:r5(Math.max(t,ahora())),t1:r5(Math.max(t,ahora())+50*60),nota:'',src:'mano'},true);},
    pFs:()=>dFuera(id),pNov:()=>{cierra();ir('nov');$('fNov').elements.psn.value=id;$('fNov').elements.txt.focus();}});}
function dFuera(ids,f){
  const t=r5(f?f.t0:ahora());f=f||null;
  const L=()=>{const d=datosDe($('fFs'));return{psns:mantPsns({alc:'psn',lista:d.psn}).sort(nat),t0:mantTs(d.t0),t1:mantTs(d.t1),mot:d.mot};};let R=[];
  const ver=()=>{const x=L(),e=$('fsE');R=[];if(!x.psns.length||x.t0==null||x.t1==null||x.t1<=x.t0){e.innerHTML='<p class="fuente">Escribe las PSN y las horas para ver qué vuelos se afectan.</p>';return;}
    const q=f?S.fs.indexOf(f):-1;if(q>=0)S.fs.splice(q,1);R=reubica(x.psns,x.t0,x.t1);if(q>=0)S.fs.splice(q,0,f);
    e.innerHTML='<h3>'+(R.length?R.length+(R.length===1?' vuelo afectado':' vuelos afectados'):'Ningún vuelo del plan se afecta')+'</h3>'+(R.length?'<ul class="lista">'+R.map((r,i)=>'<li><div><b>'+esc(nom(r.m))+'</b> '+rango(r.m.t0,r.m.t1)+(r.m.t0<ahora()&&r.m.t1>ahora()?'<br><small class="ojo">⚠️ Ya está parqueado: tocaría remolcarlo.</small>':'')+'</div><label class="mv">'+r.m.psn+' → <select data-i="'+i+'" aria-label="Nueva PSN para '+esc(nom(r.m))+'">'+r.q.map(o=>'<option value="'+o.id+'">'+o.id+' · '+(o.con?'remota':'contacto')+'</option>').join('')+'<option value="">'+(r.q.length?'Dejarlo sin PSN':'Ninguna le sirve')+'</option><option value="=">Dejarlo en la '+r.m.psn+'</option></select></label></li>').join('')+'</ul>':'');};
  abre(f?'PSN fuera de servicio':'Sacar PSN de servicio','<p class="fuente">Vale solo para este plan. Para que lo vean las demás secciones, usa Mantenimientos en Ocupación.</p><form id="fFs" class="forma">'+campo('PSN',inp('psn',f?f.psns.join(', '):ids||'','placeholder="45, 47, 80-83"'))+campo('Motivo',inp('mot',f?f.mot:'','placeholder="Falla del puente, derrame…"'))+campo('Desde',inp('t0',mantLocal(t),'type="datetime-local"'))+campo('Hasta',inp('t1',mantLocal(f?f.t1:t+4*H),'type="datetime-local"'))+'</form><div id="fsE"></div><div class="fila pie">'+btn('fsGuarda','Guardar y mover los vuelos','pri')+(f?btn('fsQuita','Volver a servicio'):'')+'</div>',{
    fsGuarda:()=>{const x=L();if(!x.psns.length)return avisa('Escribe al menos una PSN que exista en el mapa.');if(x.t0==null||x.t1==null||x.t1<=x.t0)return avisa('Revisa las horas.');
      const v=[...D.querySelectorAll('#fsE select')].map(s=>[R[s.dataset.i].m,s.value]);antes();let n=0;for(const [m,p] of v)if(p!=='='){m.psn=p;m.psnF=1;delete m.prop;n++;}
      if(f)Object.assign(f,x);else S.fs.push(Object.assign({id:nid()},x));guarda('plan');guarda('fs');cierra();pinta();
      dos('PSN '+x.psns.join(', ')+' fuera de servicio'+(n?': '+n+(n===1?' vuelo movido':' vuelos movidos'):'')+'.');},
    fsQuita:()=>{antes();S.fs=S.fs.filter(y=>y!==f);guarda('fs');cierra();pinta();dos('PSN '+f.psns.join(', ')+' otra vez en servicio.');}});
  let tm;$('fFs').oninput=()=>{clearTimeout(tm);tm=setTimeout(ver,300);};$('fFs').onsubmit=e=>e.preventDefault();ver();}
function leeTab(){try{const x=JSON.parse(localStorage.getItem('psn_v103_tablero')||'null');return x&&x.filas&&x.filas.length&&ahora()-x.t<16*H?x:null;}catch(e){return null;}}
function traido(r,ex){guarda('plan');cierra();if(tab!=='plan'){tab='ahora';ir('plan');}else pinta();dos((r.n?r.n+(r.n===1?' movimiento nuevo':' movimientos nuevos'):'Nada nuevo')+(r.u?', '+r.u+' actualizados':'')+(ex||'')+'.');}
function dTraer(){
  const tb=leeTab(),w=W();
  abre('Traer vuelos al plan','<div class="ops2">'+dAuto()+'<section><h3>🔴 Lo que se ve en vivo</h3><p class="fuente">'+(vivoSirve()?LV.l.length+' aviones parqueados, foto de las '+hm(LV.epoch)+'. La salida queda supuesta hasta que la confirmes.':LV.epoch?'La última foto es de las '+hmd(LV.epoch)+': está muy vieja para usarla.':'Todavía no hay foto en vivo.')+'</p>'+btn('trVivo','Traer los parqueados','pri',vivoSirve()&&LV.l.length?'':' disabled')+'</section>'+
   '<section><h3>🛫 Tablero de salidas</h3><p class="fuente">Copia la lista de salidas de la página del aeropuerto y pégala aquí. La PSN sale de la sala.</p>'+(tb?'<div class="fila">'+btn('trTab','Usar el que pegaste en Tiempo real ('+tb.filas.length+' salidas, '+hmd(tb.t)+')','pri')+'</div>':'')+'<textarea id="trT" rows="3" placeholder="Pega aquí el tablero" aria-label="Tablero de salidas"></textarea>'+btn('trTabP','Leer el tablero')+'</section>'+
   '<section><h3>📄 Archivo o Excel</h3><p class="fuente">Copia las celdas de Excel con sus títulos y pégalas, o carga el archivo de Excel o CSV. Entiende columnas como vuelo llegada, vuelo, llegada, salida, PSN, sala, tipo y matrícula. Si no traen fecha, se toma el turno del '+dia(w.a)+'.</p><textarea id="trX" rows="3" placeholder="Pega aquí las celdas" aria-label="Celdas de Excel"></textarea><div class="fila">'+btn('trXls','Leer lo pegado')+btn('trArch','Cargar un archivo')+btn('trPlant','⬇ Plantilla')+'</div></section>'+
   '<section><h3>🧪 Ejemplo</h3><p class="fuente">Un turno inventado a partir de vuelos públicos, para conocer la aplicación. Reemplaza lo que haya en el plan.</p>'+btn('ejemplo','Cargar el ejemplo')+'</section></div>',{
    trVivo:()=>{antes();traido(mete(deVivo()));},trTab:()=>tablero(tb.filas,tb.t),trTabP:()=>{const f=leeTablero($('trT').value);if(!f.length)return avisa('No encontré salidas en ese texto. Copia hora, vuelo, destino y sala.');tablero(f,ahora());},
    trXls:()=>{try{archivo(ARCH.deTexto($('trX').value,'texto'));}catch(e){avisa('No pude leer lo que pegaste.');}},trArch:()=>elige('.xlsx,.xlsm,.csv,.txt,.tsv,.json',archivo,1),trPlant:()=>baja('plantilla-plan.csv',PLANT)});}
function tablero(f,t){antes();const y=JSON.stringify(S.plan),x=deTablero(f,t),en=S.plan.filter((m,i)=>JSON.stringify(JSON.parse(y)[i])!==JSON.stringify(m)).length,r=mete(x.o);r.u+=en;traido(r,x.nada?', '+x.nada+' ya habían salido':'');}
function archivo(a){let x;try{x=deArchivo(a);}catch(e){return avisa('No pude leer ese archivo. Guárdalo como CSV o pega las celdas con sus títulos.');}
  if(!x.o.length)return avisa(x.filas?'Leí '+x.filas+' filas, pero ninguna trae vuelo y hora. Revisa los títulos de las columnas.':'No encontré filas.');
  antes();const r=mete(x.o),s=S.plan.filter(m=>m.psn==='').length;
  const l=x.o.map(m=>m.t0),w=W();if(!x.o.some(m=>m.t0<w.b&&m.t1>w.a)){const t=Math.min(...l);S.cfg.auto=0;const k=turnoDe(t);ponTurno(k,k==='n'&&minDe(t)<360?perISO(t-DIA):perISO(t));guarda('cfg');}
  traido(r,(x.mal?', '+x.mal+' filas no se entendieron':'')+(s?', '+s+' sin PSN':''));}
const PLANT='\uFEFFVuelo llegada;Llegada;Vuelo;Salida;PSN;Tipo;Matrícula;Zona\r\nAV 9301;08:10;AV 9302;09:00;74;A320;HK-1234;nacional\r\nAV 25;07:30;AV 26;10:15;45;B788;;internacional\r\n';
function baja(n,t,tp){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:(tp||'text/csv')+';charset=utf-8'}));a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}
let archFn=null,archT=0;function elige(ac,fn,tabla){archFn=fn;archT=tabla;const a=$('arch');a.accept=ac;a.value='';a.click();}
$('arch').onchange=function(){const f=this.files[0];if(f)(archT?ARCH.abre(f):f.text()).then(archFn,e=>avisa('No se pudo abrir el archivo'+(archT&&e.message?': '+e.message:'')+'.'));};
/* una celda que empieza por = + - @ se ejecutaría como fórmula en Excel */
const celda=x=>{x=String(x==null?'':x);if(/^[=+\-@\t]/.test(x))x="'"+x;return/[;"\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;};
const csv=L=>'\uFEFF'+L.map(f=>f.map(celda).join(';')).join('\r\n')+'\r\n';
/* comparar días: el mismo componente del análisis técnico (src/js/42c-comparar-dias.js) */
const CD=comparaDias({dias:()=>AU.dias,med:()=>AU.t&&AU.t.med,err:()=>AU.err,btn,campo,seg,esc,dur,dia,ts:mantTs,roda:RODA,enPsn,corta:perEstCorta,csv,baja,
  pie:()=>'<label class="chk"><input type="checkbox" id="reU"'+(S.cfg.real!==0?' checked':'')+'> Usar lo medido en el plan</label>'});
const iso=t=>mantLocal(t).replace('T',' ');
async function copia(t){try{await navigator.clipboard.writeText(t);return true;}catch(e){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();const o=document.execCommand('copy');a.remove();return o;}}
function dNov(n){abre('Editar novedad','<form id="fNe" class="forma">'+campo('Tipo','<select name="k">'+NK.map(k=>'<option'+(k===n.k?' selected':'')+'>'+k+'</option>').join('')+'</select>')+campo('PSN o lugar',inp('psn',n.psn))+campo('Hora',inp('t',mantLocal(n.t),'type="datetime-local"'))+campo('Qué pasó','<textarea name="txt" rows="4">'+esc(n.txt)+'</textarea>','ancho')+'<label class="chk"><input type="checkbox" name="p"'+(n.p?' checked':'')+'> Urgente</label></form><div class="fila pie">'+btn('neG','Guardar','pri')+btn('neB','Borrar')+'</div>',{
  neG:()=>{const d=datosDe($('fNe'));if(!d.txt)return avisa('Escribe qué pasó.');Object.assign(n,{k:d.k,psn:d.psn,txt:d.txt,p:d.p?1:0,t:mantTs(d.t)||n.t});guarda('nov');cierra();pinta();},
  neB:()=>{const i=S.nov.indexOf(n);S.nov.splice(i,1);guarda('nov');cierra();pinta();avisa('Novedad borrada.','Deshacer',()=>{S.nov.splice(i,0,n);guarda('nov');pinta();});}});}
const SITIOS=[['ocupacion/#cargar','📂 Cargar archivos'],['tiempo-real/','🔴 Operación en tiempo real'],['restricciones/','⚠️ Restricciones'],['ocupacion/','🛩️ Ocupación'],['linea-del-tiempo/','⏱️ Línea del tiempo'],['plataforma/','🛞 Plataforma y spots'],['simulacion/','🎮 Simulación 3D y X-Plane'],['notam/','📢 NOTAM del aeropuerto'],['https://bikut4.github.io/mapa-psn-el-dorado/swing-gate/','🚪 Swing gate'],['https://bikut4.github.io/restricciones-psn-el-dorado/dist/app/','📐 Estudio de restricciones'],['','🏠 Menú de inicio']];
const dMenu=()=>abre('Menú','<nav class="menu">'+SITIOS.map(([u,t])=>'<a href="'+(/^http/.test(u)?u:'../'+(location.protocol==='file:'?u.replace(/(#.*)?$/,'index.html$1'):u))+'">'+t+'</a>').join('')+'</nav>');

/* ---------- qué hace cada botón ---------- */
const de=v=>S.plan.find(m=>m.id===v);
const AC={
  menu:dMenu,guia:()=>guia(true),vivo:()=>traeVivo(true),tAhora:()=>{T=null;pinta();},traer:dTraer,nuevo:()=>dMov(null,true),fuera:()=>dFuera(),deshace,irPlan:()=>ir('plan'),
  psn:b=>dPsn(b.dataset.v),edita:b=>{const m=de(b.dataset.v);if(m)dMov(m);},
  corrige:b=>{const m=de(b.dataset.v);if(!m)return;antes();m.psn=b.dataset.w;m.psnF=1;delete m.prop;guarda('plan');pinta();dos(nom(m)+' quedó en la '+m.psn+'.');},
  sumaVivo:()=>{antes();const s=new Set(contraste().sin.map(a=>a.icao)),r=mete(deVivo().filter(m=>s.has(m.icao)));guarda('plan');pinta();dos(r.n+(r.n===1?' avión agregado':' aviones agregados')+' al plan.');},
  resuelve:b=>{const m=de(b.dataset.v);if(!m)return;Object.assign(UB,{id:m.id,v:m.vs||m.v,m:m.m,cat:m.m?'':m.cat,op:m.op,t0:m.t0,t1:m.t1,ver:6,no:false});ir('ubicar');},
  ubMas:()=>{UB.ver+=10;$('rUb').innerHTML=rUbicar();},ubSuelta:()=>{Object.assign(UB,{id:null,v:'',m:'',cat:'',t0:null,t1:null});pinta();},
  ubPon:b=>{const x=movUb(),v=b.dataset.v;antes();const m=UB.id&&de(UB.id);if(m){const d=m.psn;m.psn=v;m.psnF=1;delete m.prop;if(UB.t0&&UB.t0!==m.t0){m.t0=x.t0;m.fijo=1;}if(UB.t1&&UB.t1!==m.t1){m.t1=x.t1;m.fijo=1;delete m.sup;}guarda('plan');Object.assign(UB,{id:null,v:'',m:'',cat:'',t0:null,t1:null});ir('plan');dos(nom(m)+(d?' pasó de la '+d+' a la '+v:' quedó en la '+v)+'.');return;}
    S.plan.push(Object.assign({},x,{id:nid(),psn:v,mat:'',nota:'',src:'mano'},UB.t1?{}:{sup:1}));guarda('plan');pinta();dos((x.v||'El avión')+' quedó en la '+v+', '+rango(x.t0,x.t1)+'.');},
  turno:b=>{const k=b.dataset.v;S.cfg.auto=0;ponTurno(k,S.cfg.dia);guarda('cfg');T=null;sinc();pinta();},tHoy:()=>{turnoActual();guarda('cfg');sinc();pinta();},
  fsVer:b=>{const f=S.fs.find(x=>x.id===b.dataset.v);if(f)dFuera('',f);},
  asigna:()=>{antes();const r=asignaTodos();guarda('plan');pinta();dos(r.n+' con PSN'+(r.f?', '+r.f+' sin opción':'')+'.');},
  vacia:()=>{antes();const a=auto()&&S.plan.some(m=>m.au);S.plan=[];S.fs=[];if(a){S.cfg.autoV=0;guarda('cfg');}guarda('plan');guarda('fs');pinta();dos(a?'El plan quedó vacío y los vuelos automáticos, en pausa.':'El plan quedó vacío.');},
  ejemplo:()=>{antes();S.plan=deEjemplo();S.fs=[];guarda('plan');guarda('fs');cierra();if(tab!=='plan')ir('plan');else pinta();dos('Ejemplo cargado: '+S.plan.length+' movimientos.');},
  quitaEj:()=>{antes();S.plan=S.plan.filter(m=>m.src!=='ejemplo');guarda('plan');sinc();pinta();dos('Se quitó el ejemplo.');},
  csv:()=>baja('plan-turno-'+S.cfg.dia+'.csv',csv([['Vuelo llegada','Llegada','Vuelo','Salida','PSN','Tipo','Matrícula','Zona','Categoría','Salida supuesta','Nota','PSN propuesta','Origen']].concat(S.plan.slice().sort((a,b)=>a.t0-b.t0).map(m=>[m.v,iso(m.t0),m.vs,iso(m.t1),m.psn,m.m,m.mat,{nal:'nacional',int:'internacional',carga:'carga',ga:'aviacion general'}[m.op],catM(m),m.sup?'sí':'',m.nota||'',m.prop?'sí':'',m.au?origen(Object.assign({},m,{nota:'',prop:0})):''])))),
  nf:b=>{NF=b.dataset.v;pinta();},novEd:b=>{const n=S.nov.find(x=>x.id===b.dataset.v);if(n)dNov(n);},
  novCierra:b=>{const n=S.nov.find(x=>x.id===b.dataset.v);if(!n)return;abre('Cerrar novedad','<p>'+esc(n.txt)+'</p><form id="fNc" class="forma">'+campo('Cómo se resolvió (opcional)',inp('res',''),'ancho')+'</form><div class="fila pie">'+btn('ncG','Cerrar novedad','pri')+'</div>',{ncG:()=>{n.tc=ahora();n.res=datosDe($('fNc')).res;guarda('nov');cierra();pinta();}});$('fNc').onsubmit=e=>{e.preventDefault();dAc.ncG();};},
  novAbre:b=>{const n=S.nov.find(x=>x.id===b.dataset.v);if(n){delete n.tc;delete n.res;guarda('nov');pinta();}},
  infCopia:async()=>avisa(await copia(infTxt(informe()))?'Copiado. Pégalo en WhatsApp o en un correo.':'El navegador no dejó copiar.'),
  infComp:async()=>{const t=infTxt(informe());if(navigator.share)try{await navigator.share({title:'Entrega de turno',text:t});return;}catch(e){if(e.name==='AbortError')return;}avisa(await copia(t)?'Este equipo no tiene «compartir»: lo copié para que lo pegues.':'El navegador no dejó compartir ni copiar.');},
  infPdf:()=>{$('impreso').innerHTML=infHtml(informe());print();},
  copBaja:()=>baja('copia-centro-de-turno-'+hoy()+'.json',JSON.stringify({centroDeTurno:1,ts:ahora(),plan:S.plan,fs:S.fs,nov:S.nov,cron:S.cron,cfg:S.cfg}),'application/json'),
  copSube:()=>elige('.json',cargaCopia),
  dv:b=>{DV=b.dataset.v;pinta();},dm:b=>{CD.cual(b.dataset.v);pinta();},diCsv:()=>CD.csv(),
  auSw:()=>{S.cfg.autoV=auto()?0:1;guarda('cfg');cierra();if(auto()){sinc();traeTodo();}pinta();avisa(auto()?'Los vuelos entran solos otra vez.':'En pausa: lo que ya está en el plan se queda como está.');},
  auYa:()=>{cierra();traeVivo(true);},
  ck:b=>{CK=b.dataset.v;pinta();},marca:b=>{const x=S.cron.find(y=>y.id===b.dataset.v);if(!x)return;let n=b.dataset.w;if(x.k==='otro')n+=' '+(x.mar.length+1);x.mar.push({n,t:ahora()});guarda('cron');pinta();},
  para:b=>{const x=S.cron.find(y=>y.id===b.dataset.v);if(x){x.t1=Math.max(ahora(),x.t0+1);guarda('cron');pinta();avisa(titC(x)+': '+rel(x.t1-x.t0)+'.','Seguir midiendo',()=>{delete x.t1;guarda('cron');pinta();});}},
  cronQ:b=>{const i=S.cron.findIndex(y=>y.id===b.dataset.v);if(i<0)return;const [x]=S.cron.splice(i,1);guarda('cron');pinta();avisa('Medición borrada.','Deshacer',()=>{S.cron.splice(i,0,x);guarda('cron');pinta();});},
  cronCsv:()=>baja('tiempos-medidos-'+hoy()+'.csv',csv([['Maniobra','PSN','Hasta PSN','Vuelo','Categoría','Inicio','Fin','Segundos','Minutos','Marcas']].concat(S.cron.filter(x=>x.t1).map(x=>[CR[x.k][0],x.psn,x.a||'',x.v,x.cat,iso(x.t0),iso(x.t1),x.t1-x.t0,((x.t1-x.t0)/60).toFixed(1).replace('.',','),x.mar.map(m=>m.n+' '+rel(m.t-x.t0)).join(' | ')]))))
};
/* una copia de otro equipo: se revisa campo por campo y se suma a lo que haya */
function cargaCopia(t){
  let d;try{d=JSON.parse(t);}catch(e){}if(!d||d.centroDeTurno!==1)return avisa('Ese archivo no es una copia del Centro de turno.');
  const s=(x,n)=>typeof x==='string'?x.slice(0,n||200):'',n=x=>typeof x==='number'&&isFinite(x)?x:null,id=x=>/^[a-z0-9]{4,24}$/.test(x)?x:nid(),L=x=>Array.isArray(x)?x.filter(y=>y&&typeof y==='object'):[];
  const nv={plan:L(d.plan).map(m=>({id:id(m.id),v:s(m.v,20),vs:s(m.vs,20),mat:s(m.mat,20),m:modelGroups[m.m]?m.m:'',cat:CATS.includes(m.cat)?m.cat:'C',op:OP[m.op]?m.op:'nal',psn:P[m.psn]?m.psn:'',t0:n(m.t0),t1:n(m.t1),nota:s(m.nota),src:['vivo','tablero','archivo','ejemplo','auto'].includes(m.src)?m.src:'mano',icao:s(m.icao,8),kl:s(m.kl,10),ks:s(m.ks,10),est:EST[m.est]?m.est:'',es:['hab','real'].includes(m.es)?m.es:'',...Object.fromEntries(['au','fijo','prop','psnF'].filter(k=>m[k]).map(k=>[k,1])),...Object.fromEntries(['p','f0','f1','fh','r0','r1'].filter(k=>n(m[k])!=null).map(k=>[k,m[k]])),...(P[m.fp]?{fp:m.fp}:{}),...(P[m.rp]?{rp:m.rp}:{}),...(m.sup?{sup:1}:{})})).filter(m=>m.t0&&m.t1>m.t0),
    fs:L(d.fs).map(f=>({id:id(f.id),psns:(Array.isArray(f.psns)?f.psns:[]).filter(p=>P[p]),t0:n(f.t0),t1:n(f.t1),mot:s(f.mot)})).filter(f=>f.psns.length&&f.t1>f.t0),
    nov:L(d.nov).map(x=>({id:id(x.id),t:n(x.t),k:s(x.k,60),psn:s(x.psn,60),txt:s(x.txt,4000),p:x.p?1:0,...(n(x.tc)?{tc:x.tc,res:s(x.res,1000)}:{})})).filter(x=>x.t&&x.txt),
    cron:L(d.cron).map(x=>({id:id(x.id),k:CR[x.k]?x.k:'otro',psn:s(x.psn,10),a:s(x.a,10),v:s(x.v,20),cat:CATS.includes(x.cat)?x.cat:'',t0:n(x.t0),mar:L(x.mar).map(m=>({n:s(m.n,60),t:n(m.t)})).filter(m=>m.t),...(n(x.t1)?{t1:x.t1}:{})})).filter(x=>x.t0)};
  const ed=n(d.ts);
  abre('Cargar copia','<p>La copia es de las <b>'+(ed?hmd(ed):'—')+'</b> y trae '+nv.plan.length+' movimientos, '+nv.nov.length+' novedades y '+nv.cron.length+' mediciones.</p><p class="fuente">El plan de la copia reemplaza el de este equipo. Las novedades y mediciones se suman, y si una está en los dos lados queda la de la copia.</p><div class="fila pie">'+btn('ccG','Cargar','pri')+'</div>',{ccG:()=>{
    const y=JSON.stringify(S);antes();S.plan=nv.plan;S.fs=nv.fs;for(const k of ['nov','cron']){const q=new Set(nv[k].map(x=>x.id));S[k]=S[k].filter(x=>!q.has(x.id)).concat(nv[k]);}
    const c=d.cfg||{};if(/^\d{4}-\d\d-\d\d$/.test(c.dia)&&/^\d\d:\d\d$/.test(c.ini)&&/^\d\d:\d\d$/.test(c.fin))Object.assign(S.cfg,{dia:c.dia,ini:c.ini,fin:c.fin,k:TURNOS[c.k]?c.k:'p',auto:0});S.cfg.obs=s(c.obs,4000);S.cfg.entrega=s(c.entrega,80);S.cfg.recibe=s(c.recibe,80);
    for(const k in S)guarda(k);cierra();pinta();avisa('Copia cargada.','Deshacer',()=>{Object.assign(S,JSON.parse(y));for(const k in S)guarda(k);pinta();});}});}
document.addEventListener('click',e=>{
  const n=e.target.closest('#nav [data-tab]');if(n)return ir(n.dataset.tab);
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const f=(D.contains(b)&&dAc&&dAc[b.dataset.a])||AC[b.dataset.a];if(f){e.preventDefault();f(b);}});
document.addEventListener('submit',e=>{const f=e.target;if(f.method==='dialog')return;e.preventDefault();const d=datosDe(f);
  if(f.id==='fNov'){if(!d.txt)return;S.nov.push({id:nid(),t:ahora(),k:d.k,psn:d.psn,txt:d.txt,p:d.p?1:0});guarda('nov');pinta();avisa('Novedad guardada.');}
  if(f.id==='fCron'){S.cron.push({id:nid(),k:CK,psn:d.psn.toUpperCase(),a:(d.a||'').toUpperCase(),v:fv(d.v),cat:d.cat,t0:ahora(),mar:[]});guarda('cron');pinta();}});
let tUb;
document.addEventListener('input',e=>{const x=e.target;
  if(x.id==='tabR'){T=+x.value;if(Math.abs(T-ahora())<150)T=null;clearTimeout(tUb);tUb=setTimeout(()=>{const s=x.closest('section'),d=document.createElement('div');d.innerHTML=hTablero();const nv=d.firstChild;for(const q of ['.tit',...[]])s.querySelector(q).replaceWith(nv.querySelector(q));
    const a=s.querySelectorAll('.sec'),b=nv.querySelectorAll('.sec');b.forEach((y,i)=>a[i].replaceWith(y));},30);}
  if(x.form&&x.form.id==='fUb'){clearTimeout(tUb);tUb=setTimeout(()=>{if(!$('fUb'))return;const d=datosDe($('fUb')),q=movUb();UB.v=d.v;UB.m=d.m;UB.cat=d.cat;UB.op=d.op;const a=mantTs(d.t0),b=mantTs(d.t1);
    if(x.name==='t0'&&a){const l=UB.t1?UB.t1-(UB.t0||q.t0):0;UB.t0=a;if(l>0)UB.t1=a+l;}if(x.name==='t1'&&b){UB.t0=UB.t0||a;UB.t1=b;}UB.ver=6;
    const m=movUb();if(x.name!=='t1')$('fUb').elements.t1.value=mantLocal(m.t1);$('rUb').innerHTML=rUbicar();},250);}
  if(x.form&&x.form.id==='fEnt'){Object.assign(S.cfg,datosDe(x.form));guarda('cfg');$('informe').innerHTML=infHtml(informe());}});
document.addEventListener('change',e=>{const x=e.target;
  if(x.id==='pcf'){PC=x.checked;pinta();}
  if(CD.cambia(x))pinta();
  if(x.id==='reU'){S.cfg.real=x.checked?1:0;guarda('cfg');sinc();pinta();avisa(x.checked?'El plan usa los tiempos medidos.':'El plan usa los tiempos supuestos.');}
  if((x.id==='tDia'||x.id==='tIni'||x.id==='tFin')&&x.value){S.cfg[{tDia:'dia',tIni:'ini',tFin:'fin'}[x.id]]=x.value;S.cfg.auto=0;guarda('cfg');T=null;sinc();pinta();}});
document.addEventListener('toggle',e=>{if(e.target.id==='ubNo')UB.no=e.target.open;},true);
/* otra pestaña cambió algo */
addEventListener('storage',e=>{if(!e.key)return;if(e.key.startsWith(KP)){const k=e.key.slice(KP.length);if(k in S){S[k]=lee(k,k==='cfg'?S.cfg:[]);VER++;if(!escribe()&&!D.open)pinta();}}
  if(e.key===MANTK){try{MANT=JSON.parse(e.newValue||'[]');}catch(x){}__mantIdx=null;VER++;if(!escribe())pinta();}
  if(e.key===ESTILO.KEY||e.key===ESTILO.TKEY)tema(ESTILO.oscuroGuardado());});

/* ---------- guía: la misma forma de las demás secciones, sola la primera vez ---------- */
const GK='psn_v89_guia_turno';
const GP=[[null,null,'🧭 Centro de turno','Aquí llevas el turno: el plan de posiciones con sus conflictos, dónde ubicar un avión, las novedades con la entrega y los tiempos medidos. Te mostramos cada parte en pocos pasos.'],
 ['ahora','[data-tab=ahora]','Ahora','Lo que hay que atender en las próximas 3 horas, lo que entra y sale, y cada posición con su estado. Mueve la barra de la hora para ver cómo va a quedar.'],
 ['ubicar','[data-tab=ubicar]','Ubicar','Escribe el vuelo o el tipo de avión y la hora: salen las mejores posiciones, con la razón de cada una y por qué las otras no.'],
 ['plan','[data-tab=plan]','Plan','Los vuelos entran solos y ves el turno por posición; también puedes traerlos o ponerlos a mano. Si una PSN falla, sácala de servicio y la aplicación propone a dónde mover cada vuelo.'],
 ['nov','[data-tab=nov]','Novedades','Anota lo que pasa y la entrega de turno se arma sola, para compartirla o imprimirla.'],
 ['cron','[data-tab=cron]','Datos','Los días reales que se guardan solos: compara un día con otro y lo previsto con lo que pasó. También está el cronómetro para medir en plataforma.'],
 [null,'[data-a=menu]','El menú','Con ☰ Menú pasas a las otras secciones. Con ⓘ vuelves a ver esta guía.']];
function guia(mano){
  let i=0;const v=document.createElement('div');v.className='guia';const c0=tab;
  const fin=()=>{v.remove();document.querySelectorAll('.g-on').forEach(e=>e.classList.remove('g-on'));removeEventListener('keydown',tec);try{localStorage.setItem(GK,'1');}catch(e){}tab=c0;pinta();scrollTo(0,0);};
  const tec=e=>{if(e.key==='Escape')fin();};
  const p=()=>{const [t,s,a,b]=GP[i];if(t&&t!==tab)ir(t);document.querySelectorAll('.g-on').forEach(e=>e.classList.remove('g-on'));const q=s&&document.querySelector('#nav '+s);if(q)q.classList.add('g-on');
    v.innerHTML='<div class="g-caja" role="dialog" aria-modal="true" aria-labelledby="gT"><h2 id="gT">'+a+'</h2><p>'+b+'</p><div class="fila">'+btn('gS','Saltar')+(i?btn('gA','Atrás'):'')+btn('gN',i===GP.length-1?'Empezar':'Siguiente','pri')+'</div><small>'+(i+1)+' de '+GP.length+'</small></div>';v.querySelector('.pri').focus();};
  v.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;e.stopPropagation();const k=b.dataset.a;if(k==='gS')return fin();if(k==='gA')i--;else if(++i>=GP.length)return fin();p();};
  addEventListener('keydown',tec);document.body.append(v);p();}
window.__turno={AU,sinc,auArma,S,conflictos,opciones,evalua,deArchivo,mete,deEjemplo,ponVivo,contraste,informe,infTxt,reubica,pinta,ir,cargaCopia,W,get LV(){return LV;}};

/* ---------- arranque ---------- */
function tema(d){document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';$('tema').textContent=d?'☀️':'🌙';$('tema').setAttribute('aria-label',d?'Versión clara':'Versión oscura');ESTILO.aplica(d);}
$('tema').onclick=()=>{const d=!document.documentElement.classList.contains('dark');try{localStorage.setItem(ESTILO.TKEY,d?'1':'0');}catch(e){}tema(d);};
tema(ESTILO.oscuroGuardado());
{const h=location.hash.slice(1);if(HOJAS[h])tab=h;if(S.cron.some(x=>!x.t1))DV='cron';}
pinta();reloj();TXT.inicia('../');deCarga();
try{if(!localStorage.getItem(GK))guia();}catch(e){}
setInterval(reloj,1000);
/* cada minuto cambia lo que es «ahora»; no se repinta mientras se escribe o hay una ventana abierta */
setInterval(()=>{if(document.hidden)return;traeVivo();if(S.cfg.auto){const x=S.cfg.dia+S.cfg.k;turnoActual();if(x!==S.cfg.dia+S.cfg.k)guarda('cfg');}insignias();if((tab==='ahora'||tab==='plan')&&!escribe()&&!D.open&&!document.querySelector('.guia'))pinta();},60000);
traeVivo();NOTAM.trae().then(r=>{if(r==='nueva'){NPS=null;VER++;if(!escribe()&&!D.open)pinta();}}).catch(()=>{});
/* lectura de la gráfica de Datos: ratón, dedo o flechas */
for(const q of ['pointermove','pointerdown'])$('pag').addEventListener(q,CD.mueve);
$('pag').addEventListener('keydown',CD.tecla);
