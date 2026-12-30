/* ===================== v153: LOS DATOS DEL ROBOT, PARA TODAS LAS SECCIONES =====================
   Un solo lugar (RDAT) con lo que deja el robot en la rama envivo (tools/operacion.py): lo que viene en el
   aire, lo que aterrizó y despegó, los tiempos medidos, el itinerario habitual y el resumen de cada día.
   `rdCompleta(F)` lo suma a las filas de la operación real (semrFilas, 42-semana-real.js), y de ahí lo toman
   el periodo, el análisis técnico, las líneas del tiempo, Tiempo real y Plataforma:
   - días pasados: PSN y horas medidas en tierra, remolques y rodajes medidos en vez de supuestos;
   - de ahora en adelante (hoy y mañana): lo que viene en el aire y los vuelos que se repiten, con esp:
     'aire' | 'hab' = la llegada se espera; 'sal' = el avión ya llegó y solo se espera la salida. */
var RDAT={t:null,it:null,dias:null,foto:null,med:{},fr:null,prom:null,hora:0};
const RD_U=n=>VIVO_URL.replace(/envivo\.json$/,n),RD_H=3600;
const RD_FRLL='psn_v153_frll';   /* llegadas de Flightradar24 que trajo el Centro de turno en este equipo */
const RD_ESP={aire:'viene en el aire',hab:'llegada esperada (vuelo habitual)',sal:'salida esperada (vuelo habitual)'};
const rdL=x=>Array.isArray(x)?x:[];
const rdCs=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
/* tiempos típicos en minutos: lo medido cuando hay suficientes casos; si no, null */
window.MEDIDO={
  de(k){const x=RDAT.t&&RDAT.t.med&&RDAT.t.med[k];return x&&x[0]>=15?x[1]:null;},
  in(){return this.de('in')||8;},out(){return this.de('out')||15;},
  /* en la PSN: del aterrizaje al despegue, menos los dos rodajes */
  enPsn(c){const x=RDAT.dias&&RDAT.dias.cat&&RDAT.dias.cat[c];return x&&x[0]>=20?Math.max(25,Math.round((x[1]-this.in()-this.out())/5)*5):null;}};
function rdTrae(forzar){
  if(RDAT.prom&&!forzar&&Date.now()-RDAT.hora<5*60000)return RDAT.prom;
  RDAT.hora=Date.now();
  const pide=n=>fetch(RD_U(n)+'?t='+Math.floor(Date.now()/60000),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
  return RDAT.prom=Promise.all(['turno.json','itinerario.json','dias.json','envivo.json','clima.json','rutas_vrs.json'].map(pide)).then(async([t,it,di,fo,cl,ru])=>{
    FUE.pon(cl,ru);
    if(t&&t.epoch)RDAT.t=t;if(it&&it.dias)RDAT.it=it;if(di&&di.dias)RDAT.dias=di;if(fo&&fo.epoch)RDAT.foto=fo;
    try{RDAT.fr=JSON.parse(localStorage.getItem(RD_FRLL)||'null');}catch(e){}
    /* recorridos en tierra: solo los días que tienen medidas (turno.json los lista en md, también hoy); los cerrados no cambian */
    const D=RDAT.dias?RDAT.dias.dias:{};
    const md=new Set(rdL(RDAT.t&&RDAT.t.md).concat(Object.keys(D).filter(d=>D[d].med&&Object.keys(D[d].med).length)));
    await Promise.all([...md].filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)&&!(RDAT.med[d]&&RDAT.med[d].fin)).sort().slice(-31).map(async d=>{
      const j=await pide('medidas/'+d+'.json');if(j&&Array.isArray(j.ev))RDAT.med[d]={ev:j.ev,fin:!!(D[d]&&D[d].cerrado)};}));
    return RDAT;});
}
function rdCompleta(F){
  const T=RDAT.t||{},I=RDAT.it,t=Date.now()/1000,rin=MEDIDO.in()*60,rout=MEDIDO.out()*60;
  const por={A:{},D:{}},pon=f=>{F.push(f);(por[f.k][f.mat]=por[f.k][f.mat]||[]).push(f);return f;};
  for(const f of F)(por[f.k][f.mat]=por[f.k][f.mat]||[]).push(f);
  const hora=f=>f.k==='A'?f.ld:f.tk,halla=(k,mat,x,m)=>(por[k][mat]||[]).filter(f=>Math.abs(hora(f)-x)<m*60).sort((a,b)=>Math.abs(hora(a)-x)-Math.abs(hora(b)-x))[0];
  const M=s=>String(s||'').toUpperCase(),dias=I?Object.values(I.dias):[],hab={};
  for(const d of dias)for(const k of ['ll','sa'])for(const r of rdL(d[k]))hab[k+rdCs(r[0])]={o:r[4]||'',tipo:r[5]||''};
  const nueva=(k,cs,mat,x,ap,tipo,mas)=>{const h=hab[(k==='A'?'ll':'sa')+cs]||{},o={k,f:perISO(x),z:semrZona(cs,ap||h.o),mat:M(mat)};
    if(k==='A'){o.vin=cs;o.ld=x;o.ti=x+rin;}else{o.v=cs;o.tk=x;o.to=x-rout;}
    const m=perModelo(tipo||h.tipo||'');if(m)o.m=m;return pon(Object.assign(o,mas||{}));};
  /* 1. aterrizajes y despegues vistos en tierra: hora exacta y PSN */
  for(const [L,k] of [[T.ater,'A'],[T.desp,'D']])for(const y of rdL(L)){const cs=rdCs(y.cs);if(!y.icao||!y.t)continue;
    const f=halla(k,M(y.icao),y.t,30)||(/^[A-Z]{3}\d/.test(cs)?nueva(k,cs,y.icao,y.t):null);if(!f)continue;
    if(k==='A'){f.ld=y.t;f.ti=y.t+rin;}else{f.tk=y.t;f.to=y.t-rout;}
    if(P[y.psn])f.psn=psnMed(y.psn,y.q,cs,f.m);}
  /* 2. recorridos medidos: a qué hora paró en la PSN, a qué hora salió de ella y los remolques */
  let nMed=0;
  for(const d in RDAT.med)for(const e of RDAT.med[d].ev){const mat=M(e.icao);
    if(e.k==='rem'){if(P[e.psn]){const c=(por.A[mat]||[]).concat(por.D[mat]||[])[0]||{},m=c.m,cs=c.vin||c.v||e.cs,a=psnMed(e.psn,e.q,cs,m),de=P[e.de]?psnMed(e.de,null,cs,m):'';
      if(a!==de)F.push({k:'T',f:d,mat,tt:e.t0,psn:a,po:de});}continue;}
    const f=e.k==='in'?halla('A',mat,e.t0,30):e.k==='out'?halla('D',mat,e.t1,30):null;if(!f)continue;nMed++;
    if(e.k==='in'){f.ld=e.t0;f.ti=e.t1;}else{f.tk=e.t1;f.to=e.t0;}
    if(P[e.psn])f.psn=psnMed(e.psn,e.q,f.k==='A'?f.vin:f.v,f.m);}
  RDAT.nMed=nMed;
  /* 3. los que siguen parqueados en la última foto: no se van antes de esa hora */
  const ultA={},ultD={};for(const f of F){if(f.k==='A'&&!(ultA[f.mat]&&ultA[f.mat].ld>f.ld))ultA[f.mat]=f;if(f.k==='D'&&!(ultD[f.mat]>f.tk))ultD[f.mat]=f.tk;}
  const fo=RDAT.foto;
  if(fo&&t-fo.epoch<3*RD_H)for(const a of rdL(fo.aeronaves).concat(rdL(fo.memoria))){if(a.suelo===false||(a.vel||0)>=VIVO_QUIETO||a.lat==null)continue;
    const mt=M(a.icao);let f=ultA[mt];
    if(!f||ultD[mt]>f.ld){
      /* v172: está parqueado y no se le conoce la llegada (o ya había salido y volvió): entra con la hora en que se le empezó a ver.
         Si su última señal es anterior al despegue, es que ya se fue */
      if(ultD[mt]&&(a.visto||0)<=ultD[mt]+300||vivoNoAvion(a))continue;
      const cs=rdCs(a.cs),mo=perModelo(a.tipo||''),u=vivoPsn(a.lat,a.lon,cs,mo);if(u.dist>VIVO_CERCA||!cs&&!a.matricula)continue;
      const b=rdL(fo.bitacora).filter(b=>b.icao===a.icao&&!b.salio&&b.llego).pop(),ti=Math.max((ultD[mt]||0)+900,b?b.llego:(a.visto||fo.epoch)-3600);
      f=ultA[mt]=nueva('A',cs||rdCs(a.matricula),a.icao,ti-rin,a.destino==='SKBO'?a.origen:'',a.tipo,{sigue:fo.epoch,psn:u.psn});continue;}
    f.sigue=fo.epoch;
    const u=vivoPsn(a.lat,a.lon,a.cs,f.m);if(u.dist>VIVO_CERCA)continue;if(!f.psn)f.psn=u.psn;
    /* v172: lo último que se vio manda: si está en otra PSN, lo remolcaron desde que llegó */
    else if(f.psn!==u.psn&&u.dist<=VIVO_EN&&!F.some(x=>x.k==='T'&&x.mat===mt&&x.tt>f.ti))F.push({k:'T',f:perISO(fo.epoch),mat:mt,tt:Math.max(f.ti+900,Math.min((a.visto||fo.epoch)-600,fo.epoch-600)),psn:u.psn,po:f.psn});}
  /* 4. de ahora en adelante: lo que viene en el aire y lo habitual */
  if(!I&&!T.ll_epoch&&!RDAT.fr)return F;
  const cs1={};for(const f of F)if((f.k==='A'?f.ld:f.tk)>t-12*RD_H){const k=f.k+(f.k==='A'?f.vin:f.v);(cs1[k]=cs1[k]||[]).push(hora(f));}
  const ya=(k,cs,x)=>{const L=cs1[k+cs]=cs1[k+cs]||[];if(L.some(y=>Math.abs(y-x)<6*RD_H))return true;L.push(x);return false;},E={A:[],D:[]};
  const aire=(RDAT.fr&&t-RDAT.fr.epoch<40*60?rdL(RDAT.fr.l):[]).concat(T.ll_epoch&&t-T.ll_epoch<75*60?rdL(T.llegan):[]);
  for(const y of aire){const cs=rdCs(y.cs);if(!cs||!(y.eta>t-20*60)||ya('A',cs,y.eta))continue;E.A.push(nueva('A',cs,y.icao,y.eta,y.o,y.tipo,{esp:'aire'}));}
  for(const d of dias){for(const r of rdL(d.ll)){const cs=rdCs(r[0]);if(r[1]>t-35*60&&!ya('A',cs,r[1]))E.A.push(nueva('A',cs,'',r[1],r[4],r[5],{esp:'hab',pr:r[2]}));}
    for(const r of rdL(d.sa)){const cs=rdCs(r[0]);if(r[1]>t-20*60&&!ya('D',cs,r[1]))E.D.push(nueva('D',cs,'',Math.max(r[1],t+300),r[4],r[5],{esp:'hab',pr:r[2]}));}}
  /* qué avión hace cada salida esperada: el enlace de siempre y, si no hay, el de esa aerolínea que lleva más tiempo listo */
  const L=Object.values(ultA).filter(f=>f.mat&&!(ultD[f.mat]>f.ld)&&(f.sigue||f.ld>t-10*RD_H)&&!f.esp).concat(E.A).sort((a,b)=>a.ld-b.ld),usa=new Set(),rot=I&&I.rot||{};
  const une=(a,d)=>{usa.add(a);if(a.mat)d.mat=a.mat;else d.vin=a.vin;if(!d.m&&a.m)d.m=a.m;d.lib=1;};
  E.D.sort((a,b)=>a.tk-b.tk);
  for(const a of L)if(rot[a.vin]){const d=E.D.find(d=>!d.lib&&d.v===rdCs(rot[a.vin])&&d.tk>a.ld+35*60&&d.tk<a.ld+14*RD_H);if(d)une(a,d);}
  const cat=f=>f.m&&catOf(f.m)||'C';
  for(const d of E.D){if(d.lib)continue;const c=cat(d),al=d.v.slice(0,3),min=(CATS.indexOf(c)>CATS.indexOf('C')?80:45)*60;
    const a=L.find(a=>!usa.has(a)&&a.vin.slice(0,3)===al&&(a.z==='carga')===(d.z==='carga')&&d.tk-a.ld>min&&(d.tk-a.ld<7*RD_H||a.sigue)&&(!a.m||!d.m||cat(a)===c));if(a)une(a,d);}
  return F;
}
/* ¿lo que se ve a esa hora es esperado? (los datos reales llegan hasta ahora) */
const rdEsp=ts=>!!(SEMR.j&&RDAT.it&&ts>Date.now()/1000);
const rdHM=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ts*1000));
/* la rotación de un avión que está en tierra ahora: con qué llegó y qué salida se le espera */
function rdRotDe(icao){const t=Date.now()/1000,m=String(icao||'').toUpperCase();if(!m)return null;
  return (semrRot()||[]).filter(r=>r.mat===m&&r.tIn&&r.tIn<t+900&&r.tOut>t-900).pop()||null;}

/* de dónde salen los vuelos de un periodo armado, para decirlo en pantalla */
function rdFuente(D){if(D.fuente!=='propios')return'banco de pruebas';if(!D.robot)return'datos propios';
  if(cgUsa()&&Object.keys(CG.dias).some(d=>{const x=perMedianoche(d);return x<D.t0+D.n*D.paso&&x+86400>D.t0;}))return'tus archivos, completados con la operación real';
  const t=Date.now()/1000;return D.t0>t?'vuelos esperados':D.t0+D.n*D.paso>t&&RDAT.it?'operación real hasta ahora y vuelos esperados después':'operación real';}

/* ---------- línea del tiempo: «Hoy y mañana» ---------- */
let RD_HOY=null;
function linBuildHoy(){
  const rot=semrRot();if(!rot||!rot.length)return false;
  if(!RD_HOY||RD_HOY.rot!==rot||RD_HOY.ga!==GA_CFG.modo||RD_HOY.mv!==MANT_VER){const S=periodoDatos(operMedianoche(),2,{vuelos:rot});if(!S)return false;RD_HOY={rot,ga:GA_CFG.modo,mv:MANT_VER,S};}
  const S=RD_HOY.S;LIN.stays=S.stays;LIN.t0=S.t0;LIN.paso=S.paso;LIN.n=S.n;LIN.niv=S.niv;LIN.blkCache=new Map();return true;
}
/* ---------- línea del tiempo: «Medido», con las fotos del robot de las últimas 24 horas ---------- */
let RD_FOTOS=null;
function rdFotos(){return fetch(RD_U('historia.json')+'?t='+Math.floor(Date.now()/300000),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{
  const L=rdL(j&&j.fotos).filter(f=>f&&f.e&&Array.isArray(f.a)).sort((a,b)=>a.e-b.e);if(L.length>=4)RD_FOTOS=L;return RD_FOTOS;}).catch(()=>null);}
function linBuildFotos(){
  const L=RD_FOTOS;if(!L||L.length<4)return false;
  const paso=900,t0=Math.floor(L[0].e/paso)*paso,n=Math.floor((L[L.length-1].e-t0)/paso)+1,abre=new Map(),st=[];
  const ix=e=>Math.floor((e-t0)/paso),HUECO=100*60;
  for(const f of L){const v=new Map();
    for(const r of f.a){if((r[4]||0)>=VIVO_QUIETO||r[2]==null||vivoNoAvion({cs:r[1]}))continue;const u=vivoPsn(r[2],r[3],r[1],perModelo(r[5]));if(u.dist>VIVO_CERCA)continue;
      const y=v.get(u.psn);if(!y||y.r[6]&&!r[6]||y.r[6]===r[6]&&u.dist<y.d)v.set(u.psn,{r,d:u.dist});}
    for(const [psn,{r}] of v){const s=abre.get(psn);
      if(s&&s.icao===r[0]&&f.e-s.ult<=HUECO){s.ult=f.e;if(r[1]&&r[1]!==s.cs)s.cs=r[1];if(r[5])s.tipo=r[5];if(r[8]!=null)s.intl=r[8];continue;}
      const q={psn,icao:r[0],cs:r[1]||'',tipo:r[5]||'',intl:r[8],a:f.e,ult:f.e};abre.set(psn,q);st.push(q);}
    /* el que ya no está: salió entre la foto anterior y esta */
    for(const [psn,s] of abre)if(s.ult<f.e&&(v.has(psn)||f.e-s.ult>HUECO))abre.delete(psn);else if(s.ult<f.e&&!s.sig)s.sig=f.e;else if(s.ult===f.e)s.sig=0;}
  const rot={};for(const r of semrRot()||[])if(r.mat)(rot[r.mat]=rot[r.mat]||[]).push(r);
  LIN.stays=[];const fin=L[L.length-1].e,niv=new Array(n).fill(0),ocu=new Map();
  for(const s of st){const g=vivoTipo({tipo:s.tipo}),i0=Math.max(0,ix(s.a)),b=s.ult>=fin?n:Math.max(i0+1,ix(s.sig?(s.ult+s.sig)/2:s.ult)+1);
    let i1=Math.min(n,b);const ant=ocu.get(s.psn);if(ant&&ant.i1>i0)ant.i1=Math.max(ant.i0+1,i0);if(ant&&ant.i1>i0)continue;
    const r=(rot[String(s.icao).toUpperCase()]||[]).find(r=>r.tIn<s.ult+1800&&r.tOut>s.a-1800&&!r.soloIn),cs=perVueloStd(r&&r.v||s.cs||s.icao),cat=g.cat||(r&&r.m&&catOf(r.m))||'C',cd=codeOf({cs:s.cs})||'';
    const x={cs,vuelo:cs,vin:r?perVueloStd(r.vin||''):'',cd,nom:(AL[cd]||{}).name||'',modelo:g.modelo||(r&&r.m)||null,cat,psn:s.psn,i0,i1,origen:'adsb',real:true,z:r&&r.z||(s.intl?'int':s.intl===0?'nal':''),carga:!!(r&&r.z==='carga'),
      motivo:'visto en esa posición por el robot (ADS-B)',sinSal:!r};
    ocu.set(s.psn,x);LIN.stays.push(x);}
  for(const s of LIN.stays)for(let i=s.i0;i<s.i1&&i<n;i++)niv[i]++;
  LIN.t0=t0;LIN.paso=paso;LIN.n=n;LIN.niv=niv;LIN.blkCache=new Map();return true;
}
if(PAGINA==='linea')setTimeout(()=>Promise.all([semrTrae(),rdFotos()]).then(([,f])=>{
  if(!f)return;const b=document.querySelector('#linSrc [data-s="adsb"]');if(b){b.title='Aviones vistos en su posición por el robot en las últimas 24 h';const s=b.querySelector('.slbl');if(s)s.textContent=' Medido (24 h)';}
  if(LIN.src==='adsb'&&!LIN.play){if(LIN.on)linFuente('adsb',true);else LIN.stays=null;}}),1300);
/* lo que va de ahora en adelante se marca en la curva */
{const o=linPintaStrip;linPintaStrip=function(){o();if(!['hoy','semana','rango'].includes(LIN.src)||LIN.src==='rango'&&PER.fuente!=='robot')return;
  [...$('linStrip').children].forEach((b,i)=>{if(rdEsp(LIN.t0+i*LIN.paso)){b.classList.add('esp');b.title+=' (esperado)';}});};}

/* ---------- Tiempo real: «Lo que viene» ---------- */
if(PAGINA==='vivo')(function(){
  const tabs=document.querySelector('#tvPanel .tv-tabs'),ocu=document.querySelector('#tvPanel .tv-ocu');if(!tabs||!ocu)return;
  const s=document.createElement('section');s.className='tv-sec tv-viene';s.innerHTML='<h3>🛬 Lo que viene</h3><div id="tvViene"></div>';ocu.after(s);
  const b=document.createElement('button');b.dataset.tab='viene';b.textContent='🛬 Lo que viene';tabs.children[0].after(b);
  const fv=cs=>esc(perVueloStd(cs)),lug=o=>esc(o);
  function pinta(){
    const el=$('tvViene'),t=Date.now()/1000,rot=semrRot();if(!el)return;
    if(!rot||!RDAT.it&&!RDAT.t){el.innerHTML='<small class="lp-note">'+(SEMR.err?'Todavía no hay datos del robot.':'Trayendo los vuelos…')+'</small>';return;}
    const F=SEMR.filas||[],de={};for(const d of RDAT.it?Object.values(RDAT.it.dias):[])for(const k of ['ll','sa'])for(const r of rdL(d[k]))de[k+rdCs(r[0])]=/^[A-Z]{4}$/.test(r[4])?r[4]:'';   /* los campos sin código OACI no dicen nada */
    const aire=F.filter(f=>f.k==='A'&&f.esp==='aire'&&f.ld>t-1200).sort((a,b)=>a.ld-b.ld),hab=F.filter(f=>f.k==='A'&&f.esp==='hab'&&f.ld>t-600&&f.ld<t+3*RD_H).sort((a,b)=>a.ld-b.ld),
      sal=F.filter(f=>f.k==='D'&&f.esp&&f.tk<t+2*RD_H).sort((a,b)=>a.tk-b.tk),ult=F.filter(f=>!f.esp&&(f.k==='A'||f.k==='D')&&(f.k==='A'?f.ld:f.tk)>t-RD_H).sort((a,b)=>(b.ld||b.tk)-(a.ld||a.tk));
    const enP={};for(const a of (VIVO.cruce&&VIVO.cruce.aeronaves)||[])if(a.psn&&a.icao)enP[String(a.icao).toUpperCase()]=a.psn;
    const psn=f=>f.psn||enP[f.mat]||'';
    const fila=(f,x,s)=>`<li><b>${rdHM(x)}</b><span><b>${fv(f.k==='A'?f.vin:f.v)}</b>${s?' <small>'+s+'</small>':''}</span>${psn(f)?`<button class="tvf-psn" data-p="${esc(psn(f))}">PSN ${esc(psn(f))}</button>`:''}</li>`;
    const cada=f=>f.pr?'vuela '+Math.round(f.pr*10)+' de cada 10 días':'',junta=(...a)=>a.filter(Boolean).join(' · ');
    const blo=(k,tt,L,fn,vac)=>`<details class="tv-vb" data-k="${k}"${AB[k]?' open':''}><summary>${tt} <b>${L.length}</b></summary>${L.length?'<ul>'+L.map(fn).join('')+'</ul>':'<small class="lp-note">'+vac+'</small>'}</details>`;
    const h=blo('aire','✈ En el aire hacia Bogotá',aire,f=>fila(f,f.ld,junta(de['ll'+f.vin]&&'de '+lug(de['ll'+f.vin]),'hora calculada')),'El robot no ve aviones viniendo en este momento.')+
      blo('hab','🛬 Llegadas esperadas, 3 horas',hab,f=>fila(f,f.ld,junta(de['ll'+f.vin]&&'de '+lug(de['ll'+f.vin]),cada(f))),'Ninguna.')+
      blo('sal','🛫 Salidas esperadas, 2 horas',sal,f=>fila(f,f.tk,junta(de['sa'+f.v]&&'a '+lug(de['sa'+f.v]),cada(f))),'Ninguna.')+
      blo('ult','🕘 Última hora',ult,f=>fila(f,f.ld||f.tk,f.k==='A'?'aterrizó':'despegó'),'Sin movimientos vistos.')+
      '<div class="lp-actions ocu-act"><button id="tvIrHoy">⏱ Ver hoy y mañana en la Línea del tiempo</button></div>'+
      '<small class="lp-note">Lo esperado sale de los vuelos que se repiten en los días guardados. No es el itinerario oficial.</small>';
    if(el.__h!==h){el.__h=h;el.innerHTML=h;}
  }
  const AB={aire:1,hab:0,sal:0,ult:0};
  s.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k)AB[k]=e.target.open?1:0;},true);
  s.addEventListener('click',e=>{if(e.target.closest('#tvIrHoy'))irPagina('linea','hoy');});
  const trae=()=>semrTrae(true).then(()=>{pinta();try{window.__tvPinta&&__tvPinta();}catch(e){}});
  setTimeout(()=>semrTrae().then(pinta),1500);
  setInterval(()=>{if(!document.hidden)trae();},6*60000);
  const o=vivoPinta;vivoPinta=function(){o();try{pinta();}catch(e){}};
  window.__rdViene=pinta;
})();
/* días que faltan por volar y se pueden simular en Plataforma */
function rdFuturo(){if(!RDAT.it)return[];const h=perISO(Date.now()/1000);
  return Object.keys(RDAT.it.dias).filter(d=>(d>h||d===h&&!semrDias().some(x=>x.d===d))&&!(cgUsa()&&CG.dias[d])).sort().map(d=>({d,n:rdL(RDAT.it.dias[d].ll).length+rdL(RDAT.it.dias[d].sa).length,esp:1}));}
