/* ===================== v76: PERIODO A LA MEDIDA Y ANÁLISIS DE OCUPACIÓN =====================
   Un solo apartado que: (1) arma la ocupación de cualquier rango de fechas, (2) la manda a la
   línea del tiempo y (3) la analiza de punta a punta (pico, valle, tamaños, sectores, posiciones,
   vuelos que se quedaron sin posición).  Los datos pueden venir del banco de pruebas, de un
   archivo propio del AODB/tablero, o de OpenSky con el rango que el usuario elija. */
const PERK='psn_v76_per';
const PER={ini:null,fin:null,fuente:'banco',h0:'00:00',h1:'24:00',ds:'1111111'};
try{Object.assign(PER,JSON.parse(localStorage.getItem(PERK)||'{}'));}catch(e){}
let PERD=null;        /* ocupación construida del periodo */
let PERVUE=null;      /* vuelos propios (archivo o internet), cada uno con su fecha */
try{const v=JSON.parse(localStorage.getItem(PERK+'_v')||'null');if(v&&v.length)PERVUE=v;}catch(e){}
const perGuarda=()=>{try{localStorage.setItem(PERK,JSON.stringify(PER));if(typeof __touch==='function')__touch();}catch(e){}};
const perGuardaVue=()=>{try{PERVUE&&PERVUE.length?localStorage.setItem(PERK+'_v',JSON.stringify(PERVUE)):localStorage.removeItem(PERK+'_v');}catch(e){toast('Los vuelos no cupieron en la memoria del navegador; se usan solo en esta sesión.',true);}};

const perISO=ts=>new Date((ts-18000)*1000).toISOString().slice(0,10); /* Bogotá es siempre UTC−5: así es mil veces más rápido que con Intl */
const perMedianoche=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3],5,0,0)/1000:null;};
const perDiaSem=ts=>['sun','mon','tue','wed','thu','fri','sat'].indexOf(
  new Intl.DateTimeFormat('en-US',{timeZone:'America/Bogota',weekday:'short'}).format(new Date(ts*1000)).toLowerCase());
const perFecha=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',day:'2-digit',month:'short'}).format(new Date(ts*1000));

/* ---------- construcción de la ocupación de N días ---------- */
/* Generaliza lo que hacía la semana: sirve para 1 día o para 31, con el banco de pruebas o con
   vuelos reales fechados.  Devuelve pasos de 30 min (o 15 min si es un solo día). */
function periodoDatos(t0,nDiasPed,opts){
  opts=opts||{};
  const vuelos=opts.vuelos||null;
  /* se arma un día extra ANTES y otro DESPUÉS del periodo, y los dos se descartan: así la curva
     empieza con la plataforma como quedó de la noche anterior (y no con todos los aviones
     entrando a la vez en el paso 0) y no se vacía al final con los que salen al día siguiente. */
  const nDias=nDiasPed+2;
  t0=t0-86400;
  const paso=(nDiasPed<=1&&!vuelos)?900:1800,porDia=Math.round(86400/paso),n=nDias*porDia;
  if(!vuelos&&(!OPER||!OPER.salidas||!OPER.salidas.length))return null;
  const rnd=linRnd(912+nDiasPed),items=[],dias=[];
  let gaFuera=0;
  const minPaso=paso/60;
  if(vuelos){
    /* v78: cada rotación trae su hora de entrada y de salida en tiempo absoluto (perCruza), así
       que un avión que llegó anoche y sale hoy queda bien, y la franja cruza la medianoche. */
    for(let d=0;d<nDias;d++){const ts=t0+d*86400;
      dias.push({idx:d,nombre:perFecha(ts),corto:perFecha(ts),ts,salidas:0,carga:0,llegadas:0,pico:0,horaPico:''});}
    const tFin=t0+nDias*86400;
    for(const s of vuelos){
      const tt=perTiempos(s);if(!tt)continue;
      const {tIn,tOut}=tt;
      if(tOut<=t0||tIn>=tFin)continue;
      const mod=(s.m&&catOf(s.m))?s.m:salModelo({v:s.v||s.vin||''}),cat=catOf(mod)||'C';
      let i0=Math.max(0,Math.round((tIn-t0)/paso)),i1=Math.round((tOut-t0)/paso);
      if(i1<=i0)i1=i0+1;      /* una estancia dura al menos un paso: si no, se liberaba antes de ocuparse */
      const d=Math.max(0,Math.min(nDias-1,Math.floor((tOut-t0)/86400)));
      const dur=(tOut-tIn)/60;
      /* v79: un traslado interno parte la estancia en dos tramos, cada uno en su PSN */
      if(s.psn1&&s.tw&&s.tw>tIn&&s.tw<tOut){
        let iw=Math.round((s.tw-t0)/paso);if(iw<=i0)iw=i0+1;if(iw>=i1)i1=iw+1;
        const t1={s:Object.assign({},s,{psn:s.psn1==='*'?'':s.psn1,tramo:1}),mod,cat,i0,i1:iw,d,dur:(s.tw-tIn)/60,durTot:dur};
        items.push(t1);
        items.push({s:Object.assign({},s,{tramo:2}),mod,cat,i0:iw,i1,d,dur:(tOut-s.tw)/60,durTot:dur,prev:t1});
      }else items.push({s,mod,cat,i0,i1,d,dur,durTot:dur});
      if(!s.soloIn){dias[d].salidas++;if(s.z==='carga')dias[d].carga++;}
      if(s.tIn||s.in){const dl=Math.floor((tIn-t0)/86400);if(dl>=0&&dl<nDias)dias[dl].llegadas++;}
    }
  }else{
    for(let d=0;d<nDias;d++){
      const ts=t0+d*86400,idx=(perDiaSem(ts)+6)%7,f=SEM_FACT[idx];
      let salidas=0,carga=0;
      for(const s of OPER.salidas){
        if(!s.real&&f<1&&rnd()>f)continue;
        const dep=operMin(s.h);if(dep==null)continue;
        const jit=s.real?0:Math.round((rnd()-0.5)*12);
        const mod=s.m||salModelo({v:s.v}),cat=catOf(mod)||'C';
        const llg=operMin(s.in),base=d*porDia;
        const dMin=Math.max(0,Math.min(1439,dep+jit));
        let i1=base+Math.round(dMin/minPaso),i0;
        if(llg!=null&&llg<dep)i0=base+Math.max(0,Math.round((llg+10)/minPaso));
        else i0=Math.max(0,base-Math.round((s.z==='carga'?240:300)/minPaso));
        if(i1<=i0)i1=i0+1;
        items.push({s,mod,cat,i0,i1,d});
        salidas++;if(s.z==='carga')carga++;
        if(!s.real&&f>1&&rnd()<f-1){
          const dep2=Math.max(0,Math.min(1439,dep+Math.round((rnd()-0.5)*40)));
          const j0=base+Math.max(0,Math.round((dep2-(s.z==='carga'?200:70))/minPaso));
          items.push({s:Object.assign({},s,{v:s.v+'·'}),mod,cat,i0:j0,
            i1:Math.max(j0+1,base+Math.round(dep2/minPaso)),d});
          salidas++;if(s.z==='carga')carga++;
        }
      }
      dias.push({idx,nombre:SEM_DIAS[idx]+' '+perFecha(ts),corto:SEM_CORTO[idx],ts,salidas,carga,pico:0,horaPico:''});
    }
  }
  /* v83/v99: la aviación general y la de Estado van a sus hangares mientras quepan; si están
     llenos, la de C o mayor busca posición en la terminal y se marca en rosado */
  const gaL=gaHangNuevo();
  items.sort((a,b)=>a.i0-b.i0||a.i1-b.i1);
  const quedan=[];
  for(const it of items){
    const g=it.s.tramo===2&&it.prev?(it.prev.__ga||null):gaUbica(it.s,it.cat,it.i0,it.i1,gaL);
    it.__ga=g;
    if(g==='fuera'){
      if(it.s.tramo!==2){gaFuera++;
        const dd=dias[it.d];if(dd&&!it.s.soloIn&&dd.salidas>0){dd.salidas--;if(it.s.z==='carga'&&dd.carga>0)dd.carga--;}}
      continue;
    }
    it.ga=g==='terminal';quedan.push(it);
  }
  items.length=0;items.push(...quedan);
  /* v172: con vuelos reales, el que se vio en su PSN va primero, y a los demás no se les da una PSN que otro va a tener confirmada
     en esas horas. Antes los que se estiman la tomaban antes y el avión visto ahí terminaba en otra */
  const conf=it=>!vuelos||!P[it.s.psn]?0:it.s.arp?3:it.s.sigue?2:1,resv={},resI={};
  items.sort((a,b)=>a.i0-b.i0||conf(b)-conf(a)||a.i1-b.i1);
  if(vuelos)for(const it of items)if(conf(it)&&(it.s.arp||psnVa(it.s.psn,it.cat,it.mod,it.s.z==='carga')))(resv[it.s.psn]=resv[it.s.psn]||[]).push(it);
  const libres=(taken,it)=>{let m=taken;for(const id in resv){if(taken.has(id))continue;const L=resv[id];let k=resI[id]||0;while(k<L.length&&L[k].i1<=it.i0)k++;resI[id]=k;
    for(;k<L.length&&L[k].i0<it.i1;k++)if(L[k]!==it&&L[k].i1>it.i0){if(m===taken)m=new Map(taken);m.set(id,L[k]);break;}}return m;};
  const ev=[];items.forEach((it,k)=>{ev.push([it.i0,0,k]);ev.push([it.i1,1,k]);});
  ev.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
  const taken=new Map(),blk=new Map(),stays=[];
  let sinPsn=0,choque=0;const sinCat={},perdidos=[];
  for(const [,tipo,k] of ev){
    const it=items[k];
    if(tipo===1){if(!it.psn)continue;taken.delete(it.psn);linLibera(it.psn,it.cat,blk);continue;}
    /* v78: si el archivo trae la posición real, manda esa (si está libre); si no, se simula */
    let r=null,pr=it.s.psn;
    /* v159: en los datos del robot la PSN se deduce de la posición del avión: si ese avión no puede ir ahí, es la vecina que sí lo admite */
    if(pr&&P[pr]&&vuelos&&vuelos===SEMR.rot&&!it.s.arp&&!psnVa(pr,it.cat,it.mod,it.s.z==='carga')){
      const a=GEO.pos[pr];let b=null;if(a)for(const id of IDS){const q=GEO.pos[id];if(!q||taken.has(id)||P[id].gate==='Manto'||P[id].gate==='Recinto'||!psnVa(id,it.cat,it.mod,it.s.z==='carga'))continue;const d=Math.hypot(q.x-a.x,q.y-a.y)/SC;if(d<70&&(!b||d<b.d))b={d,id};}
      pr=b?b.id:null;}
    if(pr&&P[pr]){
      if(!taken.has(pr))r={psn:pr,origen:'real',motivo:'posición real del archivo'};
      else{choque++;}
    }
    /* v88: los mantenimientos y restricciones temporales cierran posiciones mientras duran */
    if(!r){const TK=vuelos?libres(taken,it):taken;r=mantPsn(blk,t0+it.i0*paso,t0+it.i1*paso,it.cat,b=>operPsn(it.s,it.cat,TK,b,(it.i1-it.i0)*paso>=4*3600,Math.floor(((it.i0*paso)%86400)/60)),opts.sinMant);
      if(!r.psn&&TK!==taken){const z=mantPsn(blk,t0+it.i0*paso,t0+it.i1*paso,it.cat,b=>operPsn(it.s,it.cat,taken,b,(it.i1-it.i0)*paso>=4*3600,Math.floor(((it.i0*paso)%86400)/60)),opts.sinMant);if(z.psn)r=z;}}
    if(!r.psn){if(it.i1>porDia){sinPsn++;sinCat[it.cat]=(sinCat[it.cat]||0)+1;perdidos.push({i0:it.i0-porDia,i1:it.i1-porDia,cat:it.cat,v:it.s.v||'',carga:it.s.z==='carga'});}continue;}
    it.psn=r.psn;taken.set(r.psn,it);linOcupa(r.psn,it.cat,blk);
    stays.push({cs:it.s.v,vuelo:it.s.v,cd:(it.s.v||'').split(' ')[0],
      nom:(AL[(it.s.v||'').split(' ')[0]]||{}).name||'',modelo:it.mod,cat:it.cat,psn:r.psn,
      i0:Math.max(0,it.i0),i1:it.i1,origen:r.origen,real:!!it.s.real,carga:it.s.z==='carga',dia:it.d,ga:it.ga,z:it.s.z||'',sala:it.s.p||'',
      motivo:(it.ga?GA_MOTIVO:'')+(it.s.esp?RD_ESP[it.s.esp]+' · ':'')+(it.s.z==='carga'?'carga · ':'')+(r.motivo||'')+(it.s.tramo===1?' · remolcado a '+it.s.psn+' a las '+perHMde(it.s.tw):it.s.tramo===2?' · llegó remolcado desde '+((it.prev&&it.prev.psn)||it.s.psn1):'')+(it.s.soloIn?' · llegó '+(it.s.in||'')+', sin salida en los datos':it.s.tramo===1?'':' · sale '+it.s.h)+(it.s.d?' a '+it.s.d:'')+(it.s.mat?' · '+it.s.mat:''),
      mat:it.s.mat||'',vin:it.s.vin||'',cruce:it.s.cruce||'',
      dur:it.dur!=null?it.dur:(it.i1-it.i0)*paso/60,durTot:it.durTot!=null?it.durTot:(it.i1-it.i0)*paso/60,
      tIn:it.s.tIn||null,tOut:it.s.tOut||null,ld:it.s.ld||null,tk:it.s.tk||null,tramo:it.s.tramo||0,tw:it.s.tramo?it.s.tw:null,esp:it.s.esp||'',
      desde:it.s.tramo===2?((it.prev&&it.prev.psn)||(it.s.psn1!=='*'?it.s.psn1:'')):'',sinSal:!!(it.s.soloIn||it.s.tramo===1)});
  }
  const nivE=new Array(n).fill(0);
  for(const st of stays)for(let i=Math.max(0,st.i0);i<st.i1&&i<n;i++)nivE[i]++;
  /* demanda: todos los aviones que querían estar en tierra, hayan encontrado posición o no */
  const demE=new Array(n).fill(0);
  for(const it of items)for(let i=Math.max(0,it.i0);i<it.i1&&i<n;i++)demE[i]++;
  /* se descarta el día de calentamiento */
  const nR=nDiasPed*porDia,t0R=t0+86400;
  const niv=nivE.slice(porDia,porDia+nDiasPed*porDia),dem=demE.slice(porDia,porDia+nDiasPed*porDia);
  const staysR=[];
  for(const st of stays){
    const i0=st.i0-porDia,i1=st.i1-porDia;
    if(i1<=0||i0>=nR)continue;
    staysR.push(Object.assign({},st,{i0:Math.max(0,i0),i1:Math.min(nR,i1),dia:Math.max(0,st.dia-1)}));
  }
  const diasR=dias.slice(1,1+nDiasPed);
  for(let d=0;d<diasR.length;d++){
    let mx=0,mi=d*porDia;
    for(let i=d*porDia;i<(d+1)*porDia&&i<nR;i++)if(niv[i]>mx){mx=niv[i];mi=i;}
    const min=((mi-d*porDia)*paso/60)|0;
    diasR[d].pico=mx;diasR[d].horaPico=('0'+Math.floor(min/60)).slice(-2)+':'+('0'+(min%60)).slice(-2);
  }
  return{stays:staysR,dias:diasR,n:nR,paso,t0:t0R,niv,dem,sinPsn,sinCat,choque,porDia,nDias:nDiasPed,perdidos,gaFuera,gaHang:{reg:gaL.reg.map(r=>Object.assign({},r,{i0:Math.max(0,r.i0-porDia),i1:Math.min(nDiasPed*porDia,r.i1-porDia)})).filter(r=>r.i1>r.i0),desb:gaL.desb,llenoB:gaL.llenoB},sinMant:!!opts.sinMant,
         fuente:vuelos?'propios':'banco',robot:!!vuelos&&vuelos===SEMR.rot};
}

/* ---------- la línea del tiempo también puede mostrar el periodo ---------- */
function linBuildRango(){
  if(!PERD)PERD=perConstruye();
  if(!PERD)return false;
  LIN.stays=PERD.stays;LIN.t0=PERD.t0;LIN.paso=PERD.paso;LIN.n=PERD.n;LIN.niv=PERD.niv;LIN.blkCache=new Map();
  return true;
}
var PER_MAX_DIAS=93;   /* v88: hasta tres meses */
function perDias(){
  const a=perMedianoche(PER.ini),b=perMedianoche(PER.fin);
  if(a==null||b==null)return null;
  const d=Math.round((b-a)/86400)+1;
  if(d<1)return null;
  return{t0:a,dias:Math.min(PER_MAX_DIAS,d)};
}
function perConstruye(){
  const r=perDias();if(!r)return null;
  const rot=PER.fuente!=='banco'?perRotaciones():null;
  return periodoDatos(r.t0,r.dias,rot&&rot.length?{vuelos:rot}:null);
}

/* ---------- v78: franja horaria y días de la semana ---------- */
const PER_DSEM=['L','M','X','J','V','S','D'];
const PER_FRANJAS=[['00:00','24:00','Todo el día'],['00:00','05:00','Madrugada'],['05:00','10:00','Pico mañana'],
  ['10:00','14:00','Mediodía'],['14:00','19:00','Tarde'],['19:00','24:00','Noche'],['22:00','06:00','Pernocta']];
const perHM=s=>{const m=/^(\d{1,2}):(\d{2})/.exec(s||'');return m?Math.min(1440,(+m[1])*60+(+m[2])):null;};
function perFranjaTxt(){
  const a=PER.h0||'00:00',b=PER.h1||'24:00',ds=PER.ds||'1111111';
  const todo=(perHM(a)%1440)===(perHM(b)%1440);
  const dTxt=ds==='1111111'?'':ds==='1111100'?' · lunes a viernes':ds==='0000011'?' · fines de semana':
    ' · '+PER_DSEM.filter((x,i)=>ds[i]==='1').join(' ');
  return{todo:todo&&ds==='1111111',txt:(todo?'todo el día':a+'–'+b)+dTxt};
}
/* qué pasos del periodo caen dentro de la franja */
function perMask(D){return perMaskDe(D,PER.h0,PER.h1,PER.ds);}
function perMaskDe(D,h0,h1,ds){
  const a=perHM(h0||'00:00'),b=perHM(h1||'24:00');ds=ds||'1111111';
  const M=new Uint8Array(D.n);
  const todo=(a%1440)===(b%1440);
  for(let i=0;i<D.n;i++){
    const loc=D.t0+i*D.paso-18000;            /* Bogotá es UTC-5 todo el año */
    const m=Math.floor(((loc%86400)+86400)%86400/60);
    let ok=todo||(a<b?(m>=a&&m<b):(m>=a||m<b));
    let dia=new Date(loc*1000).getUTCDay();
    if(!todo&&a>b&&m<b)dia=(dia+6)%7;         /* la madrugada pertenece a la franja que empezó la noche anterior */
    if(ok&&ds[(dia+6)%7]!=='1')ok=false;
    M[i]=ok?1:0;
  }
  return M;
}

/* ---------- análisis ---------- */
const PER_ZONAS=[['norte','Muelle norte (11–24)'],['espin_norte','Espigón norte (26–61)'],
  ['rem_norte','Remotas norte (62–68)'],['sur','Muelle sur (71–89)'],['rem_sur','Remotas sur (101–107)'],
  ['t2','Terminal 2 (F)'],['carga','Carga (E)'],['manto','Mantenimiento (G)'],['recinto','Recinto (G1)']];
function perZonaDe(id){for(const [k] of PER_ZONAS)if(GZ[k]&&GZ[k](id))return k;return 'otra';}
function perCurvas(stays,n,clave){
  const m={};
  for(const s of stays){
    const k=clave(s);if(k==null)continue;
    let a=m[k];if(!a)a=m[k]=new Int32Array(n+2);
    const i0=Math.max(0,s.i0),i1=Math.min(n,s.i1);if(i1<=i0)continue;
    a[i0]++;a[i1]--;
  }
  const out={};
  for(const k in m){const a=m[k],c=new Int32Array(n);let acc=0;for(let i=0;i<n;i++){acc+=a[i];c[i]=acc;}out[k]=c;}
  return out;
}
/* máximo de una curva, solo dentro de la franja (M) si se da */
const perMaxI=(c,M)=>{let m=0,i=-1;for(let j=0;j<c.length;j++)if((!M||M[j])&&(i<0||c[j]>m)){m=c[j];i=j;}return{max:m,i:Math.max(0,i)};};
function perHora(D,i){
  const ts=D.t0+i*D.paso;
  return new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',weekday:'short',day:'2-digit',month:'short',
    hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(ts*1000));
}
function analizaPeriodo(D){
  const n=D.n,niv=D.niv;
  let M=perMask(D),nM=0;
  const fr=perFranjaTxt();
  /* v79: además de la franja, el nivel de ocupación (bajo, medio, alto, pico o «como este momento») */
  const nv=perNivelFiltro(D,M);if(nv){for(let i=0;i<n;i++)if(M[i]&&!nv.ok(niv[i]))M[i]=0;fr.txt+=' · '+nv.txt;fr.todo=false;}
  for(let i=0;i<n;i++)nM+=M[i];
  if(!nM){M=new Uint8Array(n).fill(1);nM=n;fr.vacia=true;}
  const pre=new Int32Array(n+1);for(let i=0;i<n;i++)pre[i+1]=pre[i]+M[i];
  const dentro=[];for(let i=0;i<n;i++)if(M[i])dentro.push(niv[i]);
  const ord=dentro.slice().sort((a,b)=>a-b);
  const pico=perMaxI(niv,M);
  let valle={max:1e9,i:0};for(let i=0;i<n;i++)if(M[i]&&niv[i]<valle.max){valle={max:niv[i],i};}
  const prom=dentro.reduce((a,b)=>a+b,0)/Math.max(1,nM);
  const med=ord[ord.length>>1]||0;
  const cat=perCurvas(D.stays,n,s=>s.cat);
  const zona=perCurvas(D.stays,n,s=>perZonaDe(s.psn));
  const tipo=perCurvas(D.stays,n,s=>isRemotePos(s.psn)?'remota':'contacto');
  const ori=perCurvas(D.stays,n,s=>s.origen||'criterio');
  /* uso por posición, solo contando el tiempo dentro de la franja */
  const uso={},vue={};
  let salen=0,llegan=0;const enF=i=>i>=0&&i<n&&M[i];
  for(const s of D.stays){
    const i0=Math.max(0,s.i0),i1=Math.min(n,s.i1),h=pre[i1]-pre[i0];
    if(h>0){uso[s.psn]=(uso[s.psn]||0)+h;vue[s.psn]=(vue[s.psn]||0)+1;}
    if(s.i1<n&&!s.sinSal&&!/sin salida/.test(s.motivo||'')&&enF(s.i1))salen++;
    if(s.i0>0&&s.tramo!==2&&enF(s.i0))llegan++;
  }
  const aptas=IDS.filter(id=>P[id]&&P[id].gate!=='Manto'&&P[id].gate!=='Recinto');
  const nunca=aptas.filter(id=>!uso[id]);
  const top=Object.keys(uso).sort((a,b)=>uso[b]-uso[a]).slice(0,12)
    .map(id=>({id,horas:uso[id]*D.paso/3600,vuelos:vue[id],pct:Math.round(uso[id]/nM*100)}));
  /* cuánto cierra la restricción, muestreado a lo largo de la franja */
  const idxF=[];for(let i=0;i<n;i++)if(M[i])idxF.push(i);
  let bloq=[],bMax={n:0,i:idxF[0]||0};
  const muestras=Math.min(16,idxF.length);
  for(let k=0;k<muestras;k++){
    const i=idxF[Math.round(k*(idxF.length-1)/Math.max(1,muestras-1))];
    const ocu=new Map();
    for(const s of D.stays)if(s.i0<=i&&i<s.i1)ocu.set(s.psn,s);
    const blk=new Set();
    for(const [id,s] of ocu)for(const [tg,ef] of computeAffectedFor(id,null,s.cat))
      if(ef.kind==='blocked'&&!ocu.has(tg))blk.add(tg);
    const c=blk.size;bloq.push(c);if(c>bMax.n)bMax={n:c,i};
  }
  const bProm=bloq.reduce((a,b)=>a+b,0)/Math.max(1,bloq.length);
  /* saturación */
  const capC=(AN&&AN.capacidad_practica&&AN.capacidad_practica.C_total)||aptas.length;
  let sobre=0;for(let i=0;i<n;i++)if(M[i]&&niv[i]>=capC*0.8)sobre++;
  /* demanda contra lo que la plataforma pudo atender */
  const dem=D.dem||niv,picoDem=perMaxI(dem,M);
  let falta=0,faltaMax=0;for(let i=0;i<n;i++){if(!M[i])continue;const f=dem[i]-niv[i];if(f>0){falta++;if(f>faltaMax)faltaMax=f;}}
  const utilPax=IDS.filter(id=>P[id]&&!/^E/.test(id)&&P[id].gate!=='Manto'&&P[id].gate!=='Recinto').length;
  const utilCarga=IDS.filter(id=>P[id]&&/^E/.test(id)).length;
  /* por hora del día */
  const porHora=new Array(24).fill(0),cuenta=new Array(24).fill(0);
  for(let i=0;i<n;i++){if(!M[i])continue;const h=new Date((D.t0+i*D.paso)*1000).getUTCHours();const hb=(h+19)%24;porHora[hb]+=niv[i];cuenta[hb]++;}
  for(let h=0;h<24;h++)porHora[h]=cuenta[h]?porHora[h]/cuenta[h]:0;
  return{D,M,nM,fr,pico,valle,prom,med,cat,zona,tipo,ori,uso,vue,nunca,top,aptas:aptas.length,salen,llegan,
    bloq:{prom:bProm,max:bMax},capC,sobre,pctSobre:Math.round(sobre/Math.max(1,nM)*100),porHora,
    dem,picoDem,falta,pctFalta:Math.round(falta/Math.max(1,nM)*100),faltaMax,utilPax,utilCarga};
}

/* ---------- dibujo ---------- */
function perCurvaSVG(A){
  const D=A.D,n=D.n,w=600,h=120,mx=Math.max(1,A.picoDem.max,A.pico.max,...[perMaxI(D.niv).max,perMaxI(D.dem||D.niv).max]);
  const X=i=>(i*w/Math.max(1,n-1)).toFixed(1),Y=v=>(h-(v||0)/mx*(h-12)).toFixed(1);
  let d='M0 '+h;
  for(let i=0;i<n;i++)d+=' L'+X(i)+' '+Y(D.niv[i]);
  d+=' L'+w+' '+h+' Z';
  let dd='';
  if(D.dem)for(let i=0;i<n;i++)dd+=(i?' L':'M')+X(i)+' '+Y(D.dem[i]);
  let sep='';
  if(D.nDias>1&&D.nDias<=16)for(let k=1;k<D.nDias;k++){const x=X(k*D.porDia);sep+=`<line x1="${x}" y1="0" x2="${x}" y2="${h}" class="pc-sep"/>`;}
  /* v78: lo que queda fuera de la franja se apaga en gris */
  let fuera='';
  if(A.nM<n){let i=0;while(i<n){if(A.M[i]){i++;continue;}let j=i;while(j<n&&!A.M[j])j++;
    const x0=i*w/n,x1=j*w/n;fuera+=`<rect x="${x0.toFixed(1)}" y="0" width="${Math.max(0.5,x1-x0).toFixed(1)}" height="${h}" class="pc-fuera"/>`;i=j;}}
  const yl=Y(A.utilPax);
  return `<svg viewBox="0 0 ${w} ${h}" class="per-sv" preserveAspectRatio="none" role="img" aria-label="Curva de ocupación del periodo">
    <path d="${d}" class="pc-area"/>${dd?`<path d="${dd}" class="pc-dem"/>`:''}${fuera}${sep}
    <line x1="0" y1="${yl}" x2="${w}" y2="${yl}" class="pc-lim"/>
    <circle cx="${X(A.pico.i)}" cy="${Y(A.pico.max)}" r="4" class="pc-pico"/></svg>`;
}
let PERA=null;    /* último análisis, para simular y descargar */
function renderPeriodo(){
  const box=$('perBox');if(!box)return;
  const est=$('perEstado');
  if(!PERD){est.textContent='Elige las fechas y pulsa «Actualizar el periodo».';PERA=null;window.__perMask=null;
    ['perCurva','perConc','perCat','perZona','perPsn'].forEach(id=>{const e=$(id);if(e)e.innerHTML='';});return;}
  const A=analizaPeriodo(PERD),D=PERD;PERA=A;
  window.__perMask=A.nM<D.n?A.M:null;
  const horas=Math.round(D.n*D.paso/3600),hF=Math.round(A.nM*D.paso/3600);
  est.innerHTML='<b>'+D.dias.length+(D.dias.length===1?' día':' días')+'</b> · franja <b>'+esc(A.fr.txt)+'</b>'+
    (A.nM<D.n?' ('+hF+' de '+horas+' h)':' ('+horas+' h)')+' · pasos de '+(D.paso/60)+' min · '+
    D.stays.length+' estancias · fuente: <b>'+rdFuente(D)+'</b>'+
    (A.fr.vacia?'<br><b>Ninguna hora del periodo cae en esa franja</b>; se muestra el periodo completo.':'')+
    gaAvisoHtml(D.stays,D.gaFuera||0);
  /* curva */
  const cur=$('perCurva');
  cur.innerHTML=perCurvaSVG(A)+
    '<div class="per-ejes"><span>'+perFecha(D.t0)+'</span><span>toca la curva para ir a ese momento</span><span>'+perFecha(D.t0+(D.nDias-1)*86400)+'</span></div>'+
    '<div class="per-leg"><span class="l1">ocupadas (pico '+A.pico.max+')</span><span class="l2">demanda (pico '+A.picoDem.max+')</span><span class="l3">posiciones de pasajeros ('+A.utilPax+')</span>'+
    (A.nM<D.n?'<span class="l4">fuera de la franja</span>':'')+'</div>';
  const sv=cur.querySelector('svg');
  if(sv)sv.onclick=e=>{
    const r=sv.getBoundingClientRect();
    const i=Math.max(0,Math.min(D.n-1,Math.round((e.clientX-r.left)/r.width*(D.n-1))));
    perALinea(i);
  };
  /* conclusiones */
  const cs=[];
  const pctPico=Math.round(A.pico.max/A.capC*100);
  const enFr=A.nM<D.n?'En la franja '+esc(A.fr.txt)+', el':'El';
  cs.push(['ok','1',`${enFr} máximo fue de <b>${A.pico.max} aeronaves en tierra a la vez</b>, el <b>${perHora(D,A.pico.i)}</b>: el <b>${pctPico}%</b> de las ${A.capC} posiciones que se pueden usar simultáneamente con aviones tamaño C. El mínimo fue <b>${A.valle.max}</b> (${perHora(D,A.valle.i)}) y el promedio <b>${A.prom.toFixed(1)}</b>. En ese tiempo <b>llegaron ${A.llegan}</b> y <b>salieron ${A.salen}</b> vuelos.`]);
  const cm=['F','E','D','C','B'].filter(c=>A.cat[c]).map(c=>({c,...perMaxI(A.cat[c],A.M)}));
  const grande=cm.filter(x=>(x.c==='E'||x.c==='F')&&x.max>0);
  if(grande.length){
    const txt=grande.map(x=>`<b>${x.max} tamaño ${x.c}</b> a la vez (de ${(AN.capacidad[x.c]||{}).total||'?'} posiciones aptas)`).join(' y ');
    cs.push([grande.some(x=>x.max/(((AN.capacidad[x.c]||{}).total)||99)>0.8)?'w':'ok','2',
      `Aviones grandes: en el pico hubo ${txt}. Ese es el cuello de botella real del aeropuerto, porque las posiciones que los admiten son pocas y cerrarlas arrastra vecinas.`]);
  }
  if(D.sinPsn)cs.push(['w','3',`La <b>demanda llegó a ${A.picoDem.max} aviones en tierra a la vez</b> y la plataforma solo pudo atender <b>${A.pico.max}</b>: <b>${D.sinPsn} vuelos del periodo se quedaron sin posición</b>${Object.keys(D.sinCat||{}).length?' ('+Object.entries(D.sinCat).sort((a,b)=>b[1]-a[1]).map(([c,v])=>v+' de tamaño '+c).join(', ')+')':''}, y en la franja faltaron puestos durante el <b>${A.pctFalta}%</b> del tiempo, hasta <b>${A.faltaMax}</b> a la vez. Son ${A.utilPax} posiciones de pasajeros y ${A.utilCarga} de carga: con esta demanda no alcanzan.`]);
  else cs.push(['g','3',`Todos los vuelos encontraron posición: la demanda tocó <b>${A.picoDem.max}</b> y las ${A.utilPax} posiciones de pasajeros más las ${A.utilCarga} de carga alcanzaron en todo momento.`]);
  cs.push(['w','4',`Las restricciones entre posiciones dejan fuera de uso <b>${A.bloq.prom.toFixed(1)} posiciones en promedio</b> y hasta <b>${A.bloq.max.n}</b> en el momento más apretado (${perHora(D,A.bloq.max.i)}), sin que haya un avión encima: ahí está el margen que daría revisar las reglas.`]);
  const usadas=Object.keys(A.uso).length;
  cs.push([A.nunca.length>A.aptas*0.3?'w':'g','5',`Se usaron <b>${usadas} posiciones distintas</b> de ${A.aptas} aptas; <b>${A.nunca.length} no se usaron nunca</b>${A.nM<D.n?' en la franja':' en todo el periodo'}. El aeropuerto estuvo por encima del 80% de su capacidad práctica el <b>${A.pctSobre}%</b> del tiempo.`]);
  /* v78: de dónde salió cada posición: real del archivo, sala cruzada con la tabla oficial o criterio */
  if(D.fuente==='propios'){
    const nOri={real:0,sala:0,criterio:0};for(const s of D.stays)nOri[s.origen in nOri?s.origen:'criterio']++;
    const C=PERCRUCE||{};
    let t=`Cruce de los datos: <b>${C.rot||D.stays.length} rotaciones</b>`;
    const partes=[];
    if(C.mat)partes.push(`${C.mat} armadas juntando llegada y salida por <b>matrícula</b>`);
    if(C.vuelo)partes.push(`${C.vuelo} por <b>vuelo de llegada enlazado</b>`);
    if(C.fila)partes.push(`${C.fila} que ya traían las dos horas`);
    if(C.soloOut)partes.push(`${C.soloOut} salidas sin su llegada (se asume que el avión ocupa la posición 40 min antes, o 90 si es mayor que C)`);
    if(C.soloIn)partes.push(`${C.soloIn} llegadas sin su salida (se asume una estancia corta según el tamaño)`);
    if(partes.length)t+=': '+partes.join('; ');
    t+=`. Posición: <b>${nOri.real} con la PSN real del archivo</b>, <b>${nOri.sala} cruzadas de la sala a la PSN</b> con la tabla oficial y <b>${nOri.criterio} por nuestro criterio</b>.`;
    if(D.choque)t+=` En <b>${D.choque}</b> casos la PSN real ya estaba ocupada por otro vuelo del archivo (datos que se pisan); se le buscó otra.`;
    cs.push([D.choque?'w':'g','6',t]);
  }
  $('perConc').innerHTML=cs.map(([k,n2,t])=>`<div class="an-c ${k==='ok'?'':k}"><i>${n2}</i><span>${t}</span></div>`).join('');
  /* tabla por tamaño */
  let h='<div class="h">Tamaño</div><div class="h">Pico a la vez</div><div class="h">Aptas</div><div class="h">Uso del pico</div>';
  const mxc=Math.max(1,...cm.map(x=>x.max));
  for(const c of ['B','C','D','E','F']){
    const cu=A.cat[c],m=cu?perMaxI(cu,A.M):{max:0,i:0},ap=((AN.capacidad[c]||{}).total)||0;
    h+=`<div class="c" title="${esc(CATNOM[c]||c)}">${c}</div>`+
       `<div><div class="an-bar" style="width:${Math.round(m.max/mxc*100)}%"></div><small>${m.max}</small></div>`+
       `<div>${ap||'—'}</div><div>${ap?Math.round(m.max/ap*100)+'%':'—'}</div>`;
  }
  $('perCat').innerHTML=h;
  /* tabla por sector */
  let z='<div class="h">Sector</div><div class="h">Pico</div><div class="h">Posiciones</div><div class="h">Uso</div>';
  for(const [k,nom] of PER_ZONAS){
    const cu=A.zona[k];if(!cu)continue;
    const m=perMaxI(cu,A.M),tot=IDS.filter(id=>perZonaDe(id)===k).length;
    z+=`<div class="c">${esc(nom)}</div><div>${m.max}</div><div>${tot}</div><div>${tot?Math.round(m.max/tot*100)+'%':'—'}</div>`;
  }
  const ct=A.tipo.contacto?perMaxI(A.tipo.contacto,A.M).max:0,rt=A.tipo.remota?perMaxI(A.tipo.remota,A.M).max:0;
  z+=`<div class="c">Contacto / remotas</div><div>${ct} / ${rt}</div><div>—</div><div>—</div>`;
  $('perZona').innerHTML=z;
  /* posiciones */
  const pb=$('perPsn');
  pb.innerHTML='<div class="lin-uso">'+A.top.map(x=>`<button data-psn="${esc(x.id)}">${esc(x.id)}<small>${x.horas.toFixed(0)} h · ${x.vuelos} vuelos · ${x.pct}%</small></button>`).join('')+'</div>'+
    (A.nunca.length?'<div class="ocu-stamp" style="margin-top:8px">Nunca usadas'+(A.nM<D.n?' en la franja':' en el periodo')+' ('+A.nunca.length+'): '+A.nunca.slice(0,40).map(esc).join(', ')+(A.nunca.length>40?'…':'')+'</div>':'');
  pb.querySelectorAll('[data-psn]').forEach(b=>b.onclick=()=>{openOcuPanel(false);addSelected(b.dataset.psn);goTo(camBox(boxOf([b.dataset.psn]),160),420);});
  $('perNota').innerHTML='El pico «a la vez» por tamaño cuenta las aeronaves de ese tamaño que estuvieron en tierra al mismo tiempo dentro de la franja; «aptas» son las posiciones que admiten ese tamaño según las reglas cargadas en este mapa. '+
    (D.fuente==='propios'?'Los vuelos son los que tú cargaste; donde el archivo no trae la PSN, la posición es simulada con los criterios de asignación.':'Los vuelos son el banco de pruebas armado con horarios públicos; sirve para dimensionar, no para operar.');
}
function perALinea(i,aqui){
  /* aqui: se queda en la página (Ocupación → «Solo la línea») */
  if(!aqui&&PAGINA&&PAGINA!=='linea'){irPagina('linea','per='+i);return;}
  if(!aqui)setModo('linea',false);
  LIN.src='rango';LIN.stays=null;
  document.querySelectorAll('#linSrc button').forEach(b=>b.classList.toggle('on',b.dataset.s==='rango'));
  if(!linArma()){toast('No hay periodo construido.',true);return;}
  const r=$('linRange');if(r)r.max=LIN.n-1;
  linPintaStrip();linTicks();
  if(!LIN.on)linAbrir(true,true);
  linIr(Math.max(0,Math.min(LIN.n-1,i)));
  openOcuPanel(false);
  toast('Línea del tiempo en el periodo elegido · '+perHora(PERD,i));
}
/* v78: simulación — abre la línea del tiempo al comienzo de la franja y la reproduce,
   saltando las horas que quedan fuera */
function perSimula(){
  const ir=()=>{
    if(!PERD)return;
    if(!PERA)renderPeriodo();
    const M=PERA&&PERA.M;let i=0;if(M){while(i<M.length&&!M[i])i++;if(i>=M.length)i=0;}
    perALinea(i);
    setTimeout(()=>{linPlay(true);toast('Simulando la franja '+(PERA?PERA.fr.txt:'')+': cada paso son '+(PERD.paso/60)+' min. Pausa con ⏸.');},250);
  };
  if(!PERD){perActualiza(true);setTimeout(ir,400);}else ir();
}
/* v78: descarga la simulación (qué vuelo estuvo en qué PSN y cuándo) para abrirla en Excel */
function perDescarga(){
  if(!PERD||!PERA){toast('Primero actualiza el periodo.',true);return;}
  const D=PERD,M=PERA.M;
  const f=ts=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date(ts*1000));
    const g=t=>(p.find(x=>x.type===t)||{}).value;return g('year')+'-'+g('month')+'-'+g('day')+' '+(g('hour')==='24'?'00':g('hour'))+':'+g('minute');};
  const ori={real:'real del archivo',sala:'sala cruzada a PSN',criterio:'criterio de asignación',adsb:'ADS-B'};
  const q=s=>{s=(s==null?'':''+s);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  const filas=[['PSN','Vuelo salida','Vuelo llegada','Matrícula','Aerolínea','Tipo','Categoría','Entra','Sale','Minutos','Origen de la posición','Cruce','Detalle']];
  const st=D.stays.filter(s=>{for(let i=Math.max(0,s.i0);i<Math.min(D.n,s.i1);i++)if(M[i])return true;return false;})
    .sort((a,b)=>a.i0-b.i0||(''+a.psn).localeCompare(''+b.psn,undefined,{numeric:true}));
  for(const s of st)filas.push([s.psn,s.vuelo,s.vin||'',s.mat||'',s.nom||'',s.modelo||'',s.cat,f(D.t0+s.i0*D.paso),f(D.t0+s.i1*D.paso),
    Math.round((s.i1-s.i0)*D.paso/60),ori[s.origen]||s.origen||'',{mat:'por matrícula',vuelo:'por vuelo enlazado',fila:'misma fila',soloOut:'solo salida',soloIn:'solo llegada'}[s.cruce]||'',s.motivo||'']);
  const csv='﻿'+filas.map(r=>r.map(q).join(';')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download='simulacion_psn_'+(PER.ini||'')+'_'+(PER.fin||'')+((PER.h0||'00:00')+(PER.h1||'24:00')!=='00:0024:00'?'_'+(PER.h0||'').replace(':','')+'-'+(PER.h1||'').replace(':',''):'')+'.csv';
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
  toast(st.length+' estancias descargadas.');
}
function perPlantilla(){
  const csv='﻿fecha;movimiento;vuelo;vuelo_llegada;matricula;aterrizaje;calzos_dentro;calzos_fuera;despegue;hora;tipo;sala;psn;psn_destino;zona\r\n'+
    '2026-12-01;llegada;AV9311;;N123AV;05:31;05:40;;;;A320;;76;;nal\r\n'+
    '2026-12-01;salida;AV9312;AV9311;N123AV;;;06:35;06:48;;A320;A3;76;;nal\r\n'+
    '2026-12-01;llegada;LA4060;;CC-BAW;13:52;14:05;;;;B788;;38;;int\r\n'+
    '2026-12-01;traslado;;;CC-BAW;;;;;15:10;;;;62;\r\n'+
    '2026-12-01;salida;LA4061;;CC-BAW;;;20:20;20:34;;B788;;62;;int\r\n'+
    '2026-12-01;;QT4010;;N332QT;03:12;03:25;07:10;07:24;;B763;;E5;;carga\r\n';
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download='plantilla_vuelos.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
  toast('Plantilla descargada. Una fila por llegada, otra por salida y otra por cada traslado; o una sola fila con las dos horas.');
}

/* ---------- traer datos ---------- */
/* v78: cada fila del archivo es una llegada (A), una salida (D) o una rotación completa (R).
   Se guardan las filas tal cual y se cruzan al usarlas (perCruza), para poder sumar archivos:
   por ejemplo, las llegadas del AODB en un archivo y las salidas en otro. */
const perSinTilde=s=>(''+s).normalize('NFD').replace(/[̀-ͯ]/g,'');
/* hora o fecha-hora de una celda → segundos (época), con la fecha de la fila si la celda solo trae la hora */
function perTsCelda(val,fecha){
  val=(val||'').trim();if(!val)return null;
  if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$/.test(val)){const t=Date.parse(val);return isNaN(t)?null:Math.round(t/1000);}
  let f=fecha,m=/(\d{4})-(\d{2})-(\d{2})/.exec(val);
  if(m)f=m[1]+'-'+m[2]+'-'+m[3];
  else if((m=/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/.exec(val)))f=m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);
  const r=val.replace(/\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{4}/,'');
  const h=/(\d{1,2})[:h.](\d{2})/.exec(r);
  if(!h||!f)return null;
  const b=perMedianoche(f);return b==null?null:b+((+h[1])*60+(+h[2]))*60;
}
const perHMde=ts=>new Date((ts-18000)*1000).toISOString().slice(11,16);   /* v153: sin Intl, que era lo más lento de cruzar miles de vuelos */
/* El AODB y los tableros traen el tipo en código OACI (A20N, B788…); el mapa usa el de IATA (32N, 788…) */
const PER_OACI={A318:'318',A319:'319',A320:'320',A321:'321',A19N:'31N',A20N:'32N',A21N:'32Q',A332:'332',A333:'333',
  A339:'333',A338:'332',A342:'342',A343:'343',A345:'345',A346:'346',A359:'359',A35K:'351',A388:'388',A306:'ABY',A30B:'ABY',
  B732:'732',B733:'733',B734:'734',B735:'735',B736:'73G',B737:'73G',B738:'73H',B739:'73H',B38M:'7M8',B39M:'7M9',
  B752:'752',B753:'752',B762:'762',B763:'763',B764:'764',B772:'772',B77L:'77X',B77W:'77W',B778:'77W',B779:'77W',
  B788:'788',B789:'789',B78X:'781',B744:'744',B748:'74N',B74F:'74Y',MD11:'M1F',MD82:'M82',MD83:'M83',MD88:'M83',
  E170:'E70',E175:'E70',E190:'E90',E195:'E90',E290:'E90',E295:'E90',AT43:'AT4',AT45:'AT5',AT72:'AT7',AT75:'AT7',AT76:'AT7',
  DH8A:'DH2',DH8C:'DH3',DH8D:'DH4',CRJ7:'CR7',CRJ9:'CR7',F50:'F50',C130:'C13',C17:'C17',IL76:'IL7',AN12:'ANF',B190:'B20'};
function perModelo(m){
  if(!m)return null;
  const s=(''+m).toUpperCase().replace(/\s/g,'');
  if(catOf(s))return s;
  const k=s.replace(/-.*$/,'');
  if(PER_OACI[k])return PER_OACI[k];
  if(PER_OACI[s.slice(0,4)])return PER_OACI[s.slice(0,4)];
  const b=/^B?7([2-8])7-?(\d)/.exec(s);           /* 787-9, 767-300, B737-800 */
  if(b){const x='7'+b[1]+(b[1]==='3'?(b[2]==='8'||b[2]==='9'?'H':'G'):b[2]);if(catOf(x))return x;}
  return s;
}
/* v79: columnas que se reconocen, por campo (sin tildes, sin espacios, en minúscula) */
const PER_COLS={
  fecha:['fecha','date','dia','day','fechavuelo','fechaoperacion','fechaprogramada'],
  mov:['movimiento','tipomovimiento','mov','ad','arrdep','operacion','sentido','direction','llegadasalida'],
  vuelo:['vuelo','flight','numerovuelo','flightnumber','callsign','identificador','vuelosalida','outbound','nrovuelo','novuelo'],
  vin:['vuelollegada','inbound','vueloentrada','vueloarribo','vuelolleg','inboundflight'],
  mat:['matricula','registro','registration','reg','tail','icao24','hex','placa'],
  salida:['salida','departure','horasalida','std','etd','atd','sobt','fechahorasalida'],
  obt:['calzosfuera','aobt','offblock','offblocks','horacalzosfuera','retirocalzos','pushback'],
  tot:['despegue','atot','takeoff','horadespegue','ruedasarriba','airborne'],
  llegada:['llegada','arrival','horallegada','sta','eta','ata','sibt','fechahorallegada','in'],
  ibt:['calzosdentro','calzos','aibt','onblock','onblocks','horacalzos','horacalzosdentro','puestacalzos'],
  ldt:['aterrizaje','aldt','touchdown','landing','horaaterrizaje','ruedasabajo'],
  hora:['hora','time','horaprogramada','horareal','fechahora','datetime','horalocal','horatraslado','horaremolque'],
  psn:['posicion','psn','stand','pos','parking','posicionestacionamiento','plataforma','psnasignada','posicionasignada'],
  psnIn:['psnllegada','standllegada','psnentrada','posicionllegada','psnarribo'],
  psnOut:['psnsalida','standsalida','posicionsalida'],
  psnDest:['psndestino','destino','hacia','standdestino','posiciondestino','psnnueva'],
  psnOrig:['psnorigen','desde','standorigen','posicionorigen','psnanterior'],
  sala:['sala','gate','puerta','muelle','salaembarque'],
  tipo:['tipo','equipo','aircraft','actype','equipment','modelo','tipoaeronave','aeronave','icaotype'],
  zona:['zona','tipovuelo','sector','servicio','naturaleza','clase']};
const PER_COLNOM={fecha:'fecha',mov:'llegada/salida/traslado',vuelo:'vuelo',vin:'vuelo de llegada',mat:'matrícula',salida:'hora de salida',
  obt:'calzos fuera',tot:'despegue',llegada:'hora de llegada',ibt:'calzos dentro',ldt:'aterrizaje',hora:'hora',psn:'PSN',psnIn:'PSN de llegada',
  psnOut:'PSN de salida',psnDest:'PSN destino (traslado)',psnOrig:'PSN origen (traslado)',sala:'sala',tipo:'tipo de avión',zona:'zona'};
const perColKey=kk=>perSinTilde(kk).toLowerCase().replace(/[\s_\-.()\/]/g,'');
/* qué columnas de un archivo se entendieron y cuáles no */
function perDetecta(cab){
  const cols={},usadas=new Set();
  for(const c in PER_COLS)for(const h of cab){if(PER_COLS[c].includes(perColKey(h))&&!cols[c]){cols[c]=h;usadas.add(h);break;}}
  return{cols,sin:cab.filter(h=>h&&!usadas.has(h))};
}
const perPsnStd=x=>{x=(x||'').toUpperCase().replace(/^PSN\s*/,'').replace(/\s/g,'');return x&&P[x]?x:'';};
function perNormVuelo(o){
  /* acepta nombres de columna en español o inglés, del AODB, del FIDS o de una exportación propia */
  const keys={};for(const kk in o)keys[perColKey(kk)]=kk;
  const G=c=>{for(const k of PER_COLS[c]){if(k in keys){const x=o[keys[k]];if(x!=null&&(''+x).trim()!=='')return(''+x).trim();}}return'';};
  const f0=G('fecha');
  let fecha='';{
    let m=/(\d{4})-(\d{2})-(\d{2})/.exec(f0);if(m)fecha=m[1]+'-'+m[2]+'-'+m[3];
    else if((m=/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/.exec(f0)))fecha=m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);
  }
  const movTxt=perSinTilde(G('mov')).toLowerCase();
  let mov=/^(t|tow|remol|trasl|reubic|reposic)/.test(movTxt)?'T':/^(a|arr|lleg|in|ent|arribo|aterr)/.test(movTxt)?'A':/^(d|dep|sal|out|desp)/.test(movTxt)?'D':'';
  if(!mov&&G('psnDest')&&!G('salida')&&!G('llegada'))mov='T';
  let v=G('vuelo'),vin=G('vin');
  const mat=G('mat').toUpperCase().replace(/\s/g,'');
  /* hora en PSN: calzos si los hay; si no, la hora de llegada/salida; si no, aterrizaje/despegue */
  let sOut=G('obt')||G('salida')||G('tot'),sIn=G('ibt')||G('llegada')||G('ldt');
  const sLd=G('ldt'),sTk=G('tot'),sGen=G('hora');
  if(!sOut&&!sIn&&sGen){if(mov==='A')sIn=sGen;else if(mov!=='T')sOut=sGen;}
  if(mov==='A'&&!sIn&&sOut){sIn=sOut;sOut='';}
  const ts=x=>perTsCelda(x,fecha);
  let tOut=ts(sOut),tIn=ts(sIn);
  if(!fecha){const t=tOut||tIn||ts(sGen);if(t)fecha=perISO(t);}
  if(!fecha)return null;
  if(tOut==null)tOut=ts(sOut);
  if(tIn==null)tIn=ts(sIn);
  const sala0=G('sala').toUpperCase().replace(/\s/g,'');
  if(mov==='T'){
    const tt=ts(sGen||sIn||sOut);const dst=perPsnStd(G('psnDest')||G('psn'));
    if(!tt||!dst||!mat)return null;
    const r={k:'T',f:fecha,mat,tt,psn:dst,z:'nal'};const po=perPsnStd(G('psnOrig'));if(po)r.po=po;if(v)r.v=v;
    return r;
  }
  let ld=ts(sLd),tk=ts(sTk);
  if(mov==='A'){if(!vin&&v){vin=v;v='';}tOut=null;tk=null;}
  if(mov==='D'){tIn=null;ld=null;}
  if(!mov)mov=tOut&&tIn?'R':tOut?'D':tIn?'A':'';
  if(!mov)return null;
  if(mov==='R'&&tIn>tOut){tIn-=86400;if(ld&&ld>tOut)ld-=86400;if(tOut-tIn>20*3600)tIn=null;}
  if(mov==='R'&&!tIn)mov='D';
  if(mov==='D'&&!tOut)return null;
  if(mov==='A'&&!tIn)return null;
  if(!v&&!vin)return null;
  /* aterrizaje después de los calzos, o despegue antes de soltarlos: es del día siguiente/anterior */
  if(ld&&tIn&&ld>tIn+3600)ld-=86400;
  if(tk&&tOut&&tk<tOut-3600)tk+=86400;
  /* la PSN real se separa de la sala: si el valor es una posición del mapa, manda esa */
  const pv=G('psn').toUpperCase().replace(/^PSN\s*/,'').replace(/\s/g,'');
  let sala=sala0;
  let psn=pv&&P[pv]?pv:'';
  if(pv&&!psn&&!sala)sala=pv;
  if(!psn&&sala&&P[sala]&&!SALA_PSN[sala])psn=sala;
  let pIn=perPsnStd(G('psnIn')),pOut=perPsnStd(G('psnOut'));
  if(mov==='A'&&!pIn)pIn=psn;
  if(mov==='D'&&!pOut)pOut=psn;
  if(mov==='R'){if(!pIn&&!pOut){pIn=pOut=psn;}else{pIn=pIn||psn||pOut;pOut=pOut||psn||pIn;}}
  const m=perModelo(G('tipo'))||null;
  const zz=(G('zona')||'').toLowerCase();
  const z=/general|privad|ejecutiv|taxi|\bga\b|estado|militar/.test(zz)?'ga':/carg|freight|cao|cgo/.test(zz)?'carga':/int/.test(zz)?'int':/t2|terminal\s*2|puente/.test(zz)?'t2':'nal';
  const r={k:mov,f:fecha,z};
  if(v)r.v=v;if(vin)r.vin=vin;if(mat)r.mat=mat;if(tOut)r.to=tOut;if(tIn)r.ti=tIn;
  if(ld&&mov!=='D')r.ld=ld;if(tk&&mov!=='A')r.tk=tk;
  if(sala)r.p=sala;if(m)r.m=m;
  if(mov==='A'){if(pIn)r.psn=pIn;}
  else if(mov==='D'){if(pOut)r.psn=pOut;}
  else{if(pOut)r.psn=pOut;if(pIn&&pIn!==pOut)r.pi=pIn;}
  return r;
}
/* filas guardadas por versiones anteriores (v76): {v,h,in,fecha,...} */
function perFilaVieja(s){
  if(s.k)return s;
  const b=perMedianoche(s.fecha);if(b==null)return null;
  const dep=operMin(s.h),llg=operMin(s.in);if(dep==null)return null;
  const r={k:'D',f:s.fecha,z:s.z||'nal',v:s.v,to:b+dep*60};
  if(llg!=null&&llg<dep){r.k='R';r.ti=b+llg*60;}
  if(s.p)r.p=s.p;if(s.m)r.m=s.m;
  return r;
}
const perEstCorta=cat=>(window.MEDIDO&&MEDIDO.enPsn(cat))||({A:40,B:40,C:50,D:90,E:150,F:150}[cat]||60);
/* empareja llegadas con salidas: primero por matrícula, después por vuelo de llegada enlazado */
let PERCRUCE=null,PERROT=null;
/* v79: qué archivos se cargaron y qué columnas se entendieron de cada uno */
let PERFILES=null;try{PERFILES=JSON.parse(localStorage.getItem(PERK+'_f')||'null');}catch(e){}
const perGuardaFil=()=>{try{PERFILES&&PERFILES.length?localStorage.setItem(PERK+'_f',JSON.stringify(PERFILES)):localStorage.removeItem(PERK+'_f');}catch(e){}};
function perCruza(filas){
  const rot=[],C={filas:filas.length,mat:0,vuelo:0,fila:0,soloOut:0,soloIn:0,rot:0,tras:0,trasSin:0};
  const A=[],D=[],T=[];
  for(const f0 of filas){const f=perFilaVieja(f0);if(!f)continue;
    if(f.k==='R'){rot.push(perRot(null,f,'fila'));C.fila++;}
    else if(f.k==='A')A.push(f);else if(f.k==='D')D.push(f);else if(f.k==='T')T.push(f);}
  const usada=new Set();
  /* por matrícula: cada salida toma la última llegada del mismo avión, de menos de 24 h antes */
  const porMat={};
  for(const a of A)if(a.mat)(porMat[a.mat]=porMat[a.mat]||[]).push(a);
  for(const k in porMat)porMat[k].sort((x,y)=>x.ti-y.ti);
  D.sort((x,y)=>x.to-y.to);
  const pend=[];
  for(const d of D){
    let par=null;
    if(d.mat&&porMat[d.mat]){
      const l=porMat[d.mat];
      for(let j=l.length-1;j>=0;j--){const a=l[j];if(a.ti<d.to&&!usada.has(a)){if(d.to-a.ti<=24*3600)par=a;break;}}
    }
    if(par){usada.add(par);rot.push(perRot(par,d,'mat'));C.mat++;}else pend.push(d);
  }
  /* por vuelo de llegada enlazado (o el mismo número de vuelo que llega y sale) */
  const porVue={};
  const kV=x=>perVueloStd(x).replace(/\s/g,'');
  for(const a of A)if(!usada.has(a)&&a.vin){const k=kV(a.vin);(porVue[k]=porVue[k]||[]).push(a);}
  for(const d of pend){
    const kv=d.vin?kV(d.vin):'';
    let par=null;
    if(kv&&porVue[kv])for(const a of porVue[kv]){if(!usada.has(a)&&a.ti<d.to&&d.to-a.ti<=20*3600&&(!par||a.ti>par.ti))par=a;}
    if(par){usada.add(par);rot.push(perRot(par,d,'vuelo'));C.vuelo++;}
    else{rot.push(perRot(null,d,'soloOut'));C.soloOut++;}
  }
  for(const a of A)if(!usada.has(a)){rot.push(perRot(a,null,'soloIn'));C.soloIn++;}
  /* v79: traslados internos (remolques): una fila de traslado con matrícula, hora y PSN destino parte
     la estancia de ese avión en dos; si la llegada y la salida traen PSN distintas, también hubo traslado */
  const rPorMat={};for(const r of rot)if(r.mat)(rPorMat[r.mat]=rPorMat[r.mat]||[]).push(r);
  T.sort((x,y)=>x.tt-y.tt);
  for(const t of T){
    const r=(rPorMat[t.mat]||[]).find(r=>r.tIn&&r.tIn<t.tt&&t.tt<r.tOut&&!r.twFila);
    if(!r){C.trasSin++;continue;}
    const antes=t.po||r.psn1||(r.psn!==t.psn?r.psn:'')||'*';   /* '*': no se sabe la primera PSN, se simula */
    if(antes===t.psn){continue;}
    r.psn1=antes;r.psn=t.psn;r.tw=t.tt;r.twFila=1;
  }
  for(const r of rot)if(r.psn1&&r.psn&&r.psn1!==r.psn){C.tras++;if(!r.tw)r.tw=r.tIn?Math.round((r.tIn+r.tOut)/2):null;if(!r.tw)r.psn1='';}
  C.rot=rot.length;
  return{rot,C};
}
/* «AVA9312», «AV9312» y «AV 9312» quedan todos como «AV 9312», para que se reconozca la aerolínea */
function perVueloStd(v){
  v=(v||'').toUpperCase().trim();
  const m=/^([A-Z]{3}|[A-Z0-9]{2})\s*(\d{1,5}[A-Z]?)$/.exec(v);
  if(!m)return v;
  const cd=m[1].length===3&&typeof ICAO2IATA!=='undefined'&&ICAO2IATA[m[1]]?ICAO2IATA[m[1]]:m[1];
  return cd+' '+m[2].replace(/^0+(?=\d)/,'');
}
function perRot(a,d,cruce){
  const s=d||a,mod=perModelo(s.m||(a&&a.m)||null);
  const cat=(mod&&catOf(mod))||catOf(salModelo({v:(d&&d.v)||(a&&a.vin)||''}))||'C';
  const tIn=a?a.ti:(d.ti||null);
  let tOut=d?d.to:null;
  const soloIn=!d;
  if(soloIn)tOut=a.ti+perEstCorta(cat)*60*((a.z==='carga')?1.6:1);
  if(soloIn&&a.sigue)tOut=Math.max(tOut,a.sigue+1800);   /* v153: sigue parqueado en la última foto */
  const v=(d&&d.v)||(a&&(a.v||a.vin))||'';
  const pIn=a?(a.psn||''):(d.pi||d.psn||''),pOut=d?(d.psn||''):'';
  return{v:perVueloStd(v),vin:a?(a.vin||a.v||''):(d.vin||''),mat:(s.mat||(a&&a.mat)||'').replace(/^~.*/,''),
    h:perHMde(tOut),in:tIn?perHMde(tIn):null,tOut,tIn,fecha:perISO(tOut),
    ld:(a&&a.ld)||(d&&d.ld)||null,tk:(d&&d.tk)||null,
    p:(d&&d.p)||(a&&a.p)||'',psn:pOut||pIn,psn1:(pIn&&pOut&&pIn!==pOut)?pIn:'',z:(d&&d.z!=='nal'?d.z:(a&&a.z))||(d&&d.z)||'nal',
    m:mod,real:1,cruce,soloIn,sigue:(a&&a.sigue)||0,arp:(pOut?d.arp:a?a.arp:d.arp)?1:0,esp:(a&&a.esp)||(d&&d.esp?(a?'sal':'hab'):'')};
}
/* hora de entrada y de salida de una rotación; sin llegada, la regla 40/90 min antes de salir */
function perTiempos(s){
  if(!s.tOut)return null;
  let tIn=s.tIn;
  if(!tIn){const cat=(s.m&&catOf(s.m))||'C';tIn=s.tOut-(CATS.indexOf(cat)<=CATS.indexOf('C')?40:90)*60*(s.z==='carga'?2:1);}
  return{tIn,tOut:s.tOut};
}
function perRotaciones(){
  if(!PERVUE||!PERVUE.length)return null;
  if(!PERROT){const r=perCruza(PERVUE);PERROT=r.rot;PERCRUCE=r.C;}
  return PERROT;
}
function perLeeCSV(txt){
  const l0=txt.split('\n')[0];
  const cuenta=c=>(l0.split(c).length-1);
  const sep=cuenta('\t')>cuenta(';')&&cuenta('\t')>cuenta(',')?'\t':cuenta(';')>cuenta(',')?';':',';
  /* lector con comillas: una coma dentro de "..." no parte la columna */
  const filas=[];let fila=[],cel='',q=false;
  for(let i=0;i<txt.length;i++){
    const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){cel+='"';i++;}else q=false;}else cel+=c;continue;}
    if(c==='"')q=true;else if(c===sep){fila.push(cel);cel='';}
    else if(c==='\n'){fila.push(cel);filas.push(fila);fila=[];cel='';}
    else if(c!=='\r')cel+=c;
  }
  if(cel||fila.length){fila.push(cel);filas.push(fila);}
  const ok=filas.filter(f=>f.some(x=>x.trim()));
  if(ok.length<2)return[];
  const cab=ok[0].map(s=>s.trim());
  const out=[];
  for(let i=1;i<ok.length;i++){
    const o={};cab.forEach((k,j)=>o[k]=(ok[i][j]||'').trim());
    const v=perNormVuelo(o);if(v)out.push(v);
  }
  out.cab=cab;out.leidas=ok.length-1;
  return out;
}
const perClave=r=>[r.k,r.v||'',r.vin||'',r.mat||'',r.to||'',r.ti||''].join('|');
function perSumaFilas(nuevas,sumar){
  const base=sumar&&PERVUE?PERVUE.map(perFilaVieja).filter(Boolean):[];
  const vistas=new Set(base.map(perClave));
  let rep=0;
  for(const r of nuevas){const k=perClave(r);if(vistas.has(k)){rep++;continue;}vistas.add(k);base.push(r);}
  PERVUE=base;PERROT=null;PERCRUCE=null;perGuardaVue();
  return rep;
}
function perLeeTexto(t){
  t=(''+t).replace(/^﻿/,'').trim();
  if(t[0]==='['||t[0]==='{'){
    const j=JSON.parse(t);
    const arr=Array.isArray(j)?j:(j.salidas||j.vuelos||j.flights||j.movimientos||j.data||[]);
    const out=arr.map(perNormVuelo).filter(Boolean);
    out.cab=arr[0]&&typeof arr[0]==='object'?Object.keys(arr[0]):[];out.leidas=arr.length;
    return out;
  }
  return perLeeCSV(t);
}
function perCargaArchivo(files,sumar){
  files=[...(files.length!=null?files:[files])];
  if(!files.length)return;
  Promise.all(files.map(f=>new Promise((ok,mal)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=()=>mal(new Error('no se pudo abrir '+f.name));fr.readAsText(f);})))
  .then(txts=>{
    let vs=[];const metas=[];
    for(let k=0;k<txts.length;k++){
      try{const r=perLeeTexto(txts[k]);vs=vs.concat(r);
        const dt=perDetecta(r.cab||[]),fs=r.map(x=>x.f).sort(),tipos={};r.forEach(x=>tipos[x.k]=(tipos[x.k]||0)+1);
        metas.push({n:files[k].name,leidas:r.leidas||r.length,filas:r.length,ini:fs[0]||'',fin:fs[fs.length-1]||'',cols:dt.cols,sin:dt.sin.slice(0,20),tipos,t:Date.now()});
      }catch(e){toast('No pude leer '+files[k].name+': '+e.message,true);return;}
    }
    PERFILES=(sumar?(PERFILES||[]):[]).concat(metas);perGuardaFil();
    if(!vs.length){toast('El archivo no trajo vuelos que pueda entender. Necesito al menos la fecha, el número de vuelo y una hora (de llegada o de salida). Descarga la plantilla para ver el formato.',true);return;}
    const rep=perSumaFilas(vs,sumar);
    perRotaciones();
    const fs=PERVUE.map(v=>v.f||v.fecha).filter(Boolean).sort();
    PER.ini=fs[0];PER.fin=fs[fs.length-1];
    if(perDias()&&Math.round((perMedianoche(PER.fin)-perMedianoche(PER.ini))/86400)+1>PER_MAX_DIAS){PER.ini=perISO(perMedianoche(PER.fin)-(PER_MAX_DIAS-1)*86400);}
    PER.fuente='archivo';perGuarda();perSyncUI();
    toast(vs.length+' filas leídas'+(files.length>1?' de '+files.length+' archivos':'')+(rep?' ('+rep+' repetidas, no se sumaron)':'')+
      ' → '+PERROT.length+' rotaciones, del '+fs[0]+' al '+fs[fs.length-1]+'.');
    perActualiza(true);
  },e=>toast(e.message,true));
}
const OSKY='https://opensky-network.org/api';
async function perTraeRed(){
  const r=perDias();if(!r){toast('Elige primero las fechas.',true);return;}
  if(r.dias>7){toast('Para traer de internet, el rango no puede pasar de 7 días.',true);return;}
  const est=$('perEstado');
  const salidas=[],llegadas=[];
  for(let d=0;d<r.dias;d++){
    const a=r.t0+d*86400,b=a+86400;
    est.textContent='Trayendo el día '+(d+1)+' de '+r.dias+'…';
    for(const [tipo,arr] of [['departure',salidas],['arrival',llegadas]]){
      try{
        const res=await fetch(OSKY+'/flights/'+tipo+'?airport=SKBO&begin='+a+'&end='+b,{cache:'no-store'});
        if(res.status===404){continue;}
        if(!res.ok)throw new Error('respuesta '+res.status);
        const j=await res.json();
        if(Array.isArray(j))arr.push(...j);
      }catch(e){
        est.innerHTML='<b>No se pudo traer de internet.</b> '+esc(e.message)+
          '. OpenSky limita las consultas anónimas y solo guarda un tiempo corto de historia; el tablero de El Dorado bloquea la lectura automática y Flightradar24 no permite extracción. Puedes cargar un archivo propio del AODB (descarga la plantilla) o usar el banco de pruebas.';
        return;
      }
    }
  }
  if(!salidas.length&&!llegadas.length){est.innerHTML='<b>OpenSky no devolvió vuelos para ese rango.</b> Su histórico anónimo es corto; prueba con los últimos días o carga un archivo propio.';return;}
  /* llegadas y salidas sueltas, con el código del avión (icao24) como matrícula: perCruza las empareja */
  const zona=cs=>/^(AVA|LAN|VVC|RPB|ARE|SRT|EFY)$/.test(cs.slice(0,3))?'nal':'int';
  const filas=[];
  for(const s of salidas){const cs=(s.callsign||'').trim();if(!cs||!s.firstSeen)continue;
    filas.push({k:'D',f:perISO(s.firstSeen),z:zona(cs),v:cs,mat:(s.icao24||'').toUpperCase(),to:s.firstSeen});}
  for(const a of llegadas){const cs=(a.callsign||'').trim();if(!cs||!a.lastSeen)continue;
    filas.push({k:'A',f:perISO(a.lastSeen),z:zona(cs),vin:cs,mat:(a.icao24||'').toUpperCase(),ti:a.lastSeen});}
  perSumaFilas(filas,false);perRotaciones();
  PER.fuente='red';perGuarda();perSyncUI();
  est.textContent=salidas.length+' salidas y '+llegadas.length+' llegadas traídas de OpenSky → '+PERROT.length+' rotaciones.';
  perActualiza(true);
}
function perActualiza(quieto){
  const r=perDias();
  if(!r){toast('Elige las fechas: desde y hasta.',true);return;}
  const est=$('perEstado');est.textContent='Armando la ocupación de '+r.dias+(r.dias===1?' día':' días')+'…';
  setTimeout(()=>{
    const t0=performance.now();
    PERD=perConstruye();
    if(!PERD){est.textContent='No se pudo armar el periodo.';return;}
    if(LIN.src==='rango'){LIN.stays=null;linArma();const q=$('linRange');if(q)q.max=LIN.n-1;linPintaStrip();linTicks();linIr(Math.min(LIN.i,LIN.n-1));}
    renderPeriodo();
    if(!quieto)toast('Periodo listo: '+PERD.stays.length+' estancias en '+r.dias+(r.dias===1?' día':' días')+' ('+Math.round(performance.now()-t0)+' ms).');
  },30);
}
function perSyncUI(){
  const a=$('perIni'),b=$('perFin');
  if(a)a.value=PER.ini||'';
  if(b)b.value=PER.fin||'';
  const h0=$('perH0'),h1=$('perH1');
  if(h0)h0.value=PER.h0||'00:00';
  if(h1)h1.value=(PER.h1==='24:00'||!PER.h1)?'23:59':PER.h1;
  const ds=PER.ds||'1111111';
  document.querySelectorAll('#perDsem button').forEach((x,i)=>x.classList.toggle('on',ds[i]==='1'));
  document.querySelectorAll('#perFranja button').forEach(x=>x.classList.toggle('on',x.dataset.a===(PER.h0||'00:00')&&x.dataset.b===(PER.h1||'24:00')));
  document.querySelectorAll('#perFuente button').forEach(x=>x.classList.toggle('on',x.dataset.f===PER.fuente));
  const nv=$('perVue');
  if(nv){
    if(PERVUE&&PERVUE.length){perRotaciones();const C=PERCRUCE||{};
      nv.innerHTML='<b>'+PERVUE.length+' filas propias</b> → '+(C.rot||0)+' rotaciones ('+[C.mat?C.mat+' por matrícula':'',C.vuelo?C.vuelo+' por vuelo enlazado':'',C.fila?C.fila+' en la misma fila':'',C.soloOut?C.soloOut+' solo salida':'',C.soloIn?C.soloIn+' solo llegada':''].filter(Boolean).join(', ')+')'+
        (PER.fuente==='banco'?' · <i>no se están usando: elige «Archivo propio»</i>':'');}
    else nv.textContent='';
  }
  const ac=$('perArch');if(ac)ac.hidden=PER.fuente==='banco'&&!(PERVUE&&PERVUE.length);
}
setTimeout(()=>{
  if(!$('perBox'))return;
  if(!PER.ini||!PER.fin){const hoy=operMedianoche();PER.fin=perISO(hoy);PER.ini=perISO(hoy-6*86400);}
  perSyncUI();
  const reAnaliza=()=>{perGuarda();perSyncUI();if(PERD)renderPeriodo();};
  $('perIni').onchange=()=>{PER.ini=$('perIni').value;perGuarda();};
  $('perFin').onchange=()=>{PER.fin=$('perFin').value;perGuarda();};
  /* la franja no vuelve a armar la ocupación: solo cambia qué parte se analiza */
  $('perH0').onchange=()=>{PER.h0=$('perH0').value||'00:00';reAnaliza();};
  $('perH1').onchange=()=>{const v=$('perH1').value;PER.h1=(!v||v==='23:59'||v==='00:00')?'24:00':v;reAnaliza();};
  document.querySelectorAll('#perFranja button').forEach(x=>x.onclick=()=>{PER.h0=x.dataset.a;PER.h1=x.dataset.b;reAnaliza();});
  document.querySelectorAll('#perDsem button').forEach((x,i)=>x.onclick=()=>{
    const d=(PER.ds||'1111111').split('');d[i]=d[i]==='1'?'0':'1';
    if(!d.includes('1')){toast('Deja al menos un día.',true);return;}
    PER.ds=d.join('');reAnaliza();});
  document.querySelectorAll('#perFuente button').forEach(x=>x.onclick=()=>{
    PER.fuente=x.dataset.f;perGuarda();perSyncUI();
    if(x.dataset.f==='archivo'){if(PERVUE&&PERVUE.length)perActualiza(true);else{__perSumar=false;$('perFile').click();}}
    else if(x.dataset.f==='red')perTraeRed();
    else perActualiza(true);
  });
  let __perSumar=false;
  $('perFile').onchange=e=>{const f=e.target.files;if(f&&f.length)perCargaArchivo(f,__perSumar);e.target.value='';};
  $('perAdd').onclick=()=>{__perSumar=!!(PERVUE&&PERVUE.length);$('perFile').click();};
  $('perNuevo').onclick=()=>{__perSumar=false;$('perFile').click();};
  $('perTpl').onclick=perPlantilla;
  $('perBorra').onclick=()=>{PERVUE=null;PERROT=null;PERCRUCE=null;PERFILES=null;perGuardaFil();perGuardaVue();PER.fuente='banco';perGuarda();perSyncUI();perActualiza(true);toast('Datos propios quitados; se vuelve al banco de pruebas.');};
  $('perRun').onclick=()=>perActualiza();
  $('perSim').onclick=perSimula;
  $('perCsv').onclick=perDescarga;
  $('perVer').onclick=()=>{if(!PERD)perActualiza(true);setTimeout(()=>perALinea(PERD?Math.round(PERD.n*0.5):0),120);};
  $('perBox').addEventListener('toggle',()=>{if($('perBox').open&&!PERD)perActualiza(true);});
  const atajo=$('perDesdeLinea');
  if(atajo)atajo.onclick=()=>{if(PAGINA&&PAGINA!=='ocu'){irPagina('ocu','periodo');return;}setModo('ocu',false);openOcuPanel(true);$('perBox').open=true;if(!PERD)perActualiza(true);else renderPeriodo();};
},0);
