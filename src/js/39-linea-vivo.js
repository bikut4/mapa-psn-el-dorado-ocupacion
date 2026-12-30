/* ===================== v104: LÍNEA DEL TIEMPO DE OPERACIÓN EN TIEMPO REAL =====================
   Guarda cada foto que llega y deja volver atrás con una línea del tiempo del mismo formato que
   la de las otras secciones (.lin-bar: barras de ocupación, horas, deslizador, ◀ ▶ ▶, velocidad).
   Fotos: historia.json del robot (rama envivo, últimas 24 h, ver tools/envivo.py) y las que esta
   página va trayendo, guardadas en el navegador (IndexedDB «psn_v104_vivo», 7 días).
   Mientras se ve una foto pasada (TVT.t), vivoAplica pinta esa foto (VIVO.os con _hist) y la
   página sigue trayendo las nuevas por debajo; «🔴 En vivo» vuelve a la última. */
if(PAGINA==='vivo')(function(){
  const HIST_URL=VIVO_URL.replace(/envivo\.json$/,'historia.json');
  /* v106: el navegador guarda las fotos hasta 180 días (tanto como se pueda); el robot deja un
     archivo por día en historia/AAAA-MM-DD.json (60 días) con su índice historia/indice.json */
  const DIAS=180,TVLK='psn_v104_lin',DIA_URL=d=>VIVO_URL.replace(/envivo\.json$/,'historia/'+d+'.json'),IDX_URL=VIVO_URL.replace(/envivo\.json$/,'historia/indice.json');
  const TVT={t:null,i:-1,fotos:[],snap:null,live:null,play:null,vel:1,ocu:new Map()};
  window.TVT=TVT;
  const bar=$('tvLin'),rng=$('tvLinRange');
  const hm=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ts*1000));
  const dia=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',weekday:'short',day:'numeric'}).format(new Date(ts*1000));

  /* ---------- fotos: formato compacto [icao, cs, lat, lon, vel, tipo, memoria, red2, intl] ---------- */
  function compacta(os){
    const f=(a,m,r)=>[a.icao,a.cs||'',a.lat,a.lon,a.vel||0,a.tipo||'',m,r,a.intl==null?null:(a.intl?1:0)];
    const r2=os.red2||{};
    return{e:os.epoch,h:os.hora_local,a:[].concat(
      (os.aeronaves||[]).filter(a=>a.suelo!==false).map(a=>f(a,0,0)),(os.memoria||[]).map(a=>f(a,1,0)),
      (r2.aeronaves||[]).filter(a=>a.suelo!==false).map(a=>f(a,0,1)),(r2.memoria||[]).map(a=>f(a,1,1)))};
  }
  function expande(fo){
    const os={epoch:fo.e,hora_local:fo.h,fuente:'Foto guardada',aeronaves:[],memoria:[],red2:{fuente:'segunda red',epoch:fo.e,aeronaves:[],memoria:[]},_hist:true,
      bitacora:(TVT.live&&TVT.live.bitacora)||[]};
    if(fo.est)os.fuente='Estimado (vuelos reales de OpenSky, PSN por criterios)';
    for(const r of fo.a){
      const a={icao:r[0],cs:r[1],lat:r[2],lon:r[3],vel:r[4],suelo:true,visto:fo.e};
      if(r[5])a.tipo=r[5];if(r[8]!=null)a.intl=!!r[8];
      (r[7]?(r[6]?os.red2.memoria:os.red2.aeronaves):(r[6]?os.memoria:os.aeronaves)).push(a);
    }
    if(TVT.live&&TVT.live.red2)os.red2.fuente=TVT.live.red2.fuente;
    return os;
  }
  /* PSN ocupadas en una foto (para las barras), sin rehacer todo el cruce */
  function ocupadas(fo){
    if(TVT.ocu.has(fo.e))return TVT.ocu.get(fo.e);
    const s=new Set();
    for(const r of fo.a){if((r[4]||0)>=VIVO_QUIETO)continue;const u=vivoPsn(r[2],r[3],r[1],perModelo(r[5]));if(u.dist<=VIVO_CERCA)s.add(u.psn);}
    TVT.ocu.set(fo.e,s.size);return s.size;
  }

  /* ---------- guardado en el navegador (IndexedDB) ---------- */
  let dbp=null;
  const db=()=>dbp||(dbp=new Promise((ok,mal)=>{try{const q=indexedDB.open('psn_v104_vivo',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('fotos',{keyPath:'e'});q.onsuccess=()=>ok(q.result);q.onerror=()=>mal(q.error);}catch(e){mal(e);}}));
  async function guardaLocal(fo){try{const d=await db();const tx=d.transaction('fotos','readwrite');tx.objectStore('fotos').put(fo);}catch(e){}}
  async function leeLocal(){try{const d=await db();return await new Promise(ok=>{const q=d.transaction('fotos','readwrite').objectStore('fotos').getAll();
    q.onsuccess=()=>{const lim=Date.now()/1000-DIAS*86400,st=d.transaction('fotos','readwrite').objectStore('fotos');
      ok(q.result.filter(f=>{if(f.e<lim){try{st.delete(f.e);}catch(e){}return false;}return true;}));};q.onerror=()=>ok([]);});}catch(e){return[];}}
  function mezcla(L){
    const m=new Map(TVT.fotos.map(f=>[f.e,f]));
    for(const f of L)if(f&&f.e&&!m.has(f.e))m.set(f.e,f);
    TVT.fotos=[...m.values()].sort((a,b)=>a.e-b.e);
  }
  const pideJ=async u=>{const r=await fetch(u+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();};
  const nuevas=L=>{const k=new Set(TVT.fotos.map(f=>f.e));const n=(L||[]).filter(f=>f&&f.e&&!k.has(f.e));mezcla(n);for(const f of n)guardaLocal(f);return n.length;};
  TVT.dias=[];TVT.diasCargados=new Set();
  async function trae(){
    try{nuevas((await pideJ(HIST_URL)).fotos);}catch(e){}
    /* días guardados por el robot: hoy y ayer de entrada, los demás con «📅 Día anterior» */
    try{TVT.dias=((await pideJ(IDX_URL)).dias||[]).map(d=>d.dia).sort();
      for(const d of TVT.dias.slice(-2))await cargaDia(d,true);}catch(e){}
    pinta();
  }
  async function cargaDia(d,quedo){
    if(TVT.diasCargados.has(d)&&!quedo)return 0;
    try{const n=nuevas((await pideJ(DIA_URL(d))).fotos);TVT.diasCargados.add(d);return n;}catch(e){return -1;}
  }
  async function diaAnterior(){
    const b=$('tvLinDia');b.disabled=true;b.textContent='⏳';
    const t0=TVT.fotos.length?TVT.fotos[0].e:Date.now()/1000;
    const d0=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota'}).format(new Date(t0*1000));
    const cand=TVT.dias.filter(d=>d<=d0&&!TVT.diasCargados.has(d)).sort().reverse()[0];
    let n=0;if(cand)n=await cargaDia(cand);
    b.disabled=false;b.textContent='📅 Día anterior';
    if(cand){toast(n>0?`Se cargaron ${n} fotos del ${cand}.`:`El ${cand} no trajo fotos nuevas.`);pinta();return;}
    /* v113: sin fotos del robot más viejas (empezó a guardarlas el 21 de diciembre), se usa la
       operación real de la última semana (OpenSky) para estimar esas horas */
    let ne=0;try{if(window.__semr){await __semr.trae(true);ne=__semr.fotosVivo();}}catch(e){}
    if(ne>0){toast(`El robot guarda fotos desde el ${TVT.dias[0]||'21 de diciembre'}. Para los días anteriores se muestran ${ne} momentos estimados con las llegadas y salidas reales de la última semana (barras rayadas).`);
      const F=TVT.fotos;if(F.length)ir(0);}
    else if(window.__semr&&__semr.frCfg()){toast(`El robot guarda fotos desde el ${TVT.dias[0]||'21 de diciembre'}. ${SEMR.robErr||''}. Puedes traer la semana de Flightradar24 con tu clave.`);
      const n2=await __semr.botonFr();if(n2&&TVT.fotos.length)ir(0);}
    else toast(`El robot guarda fotos desde el ${TVT.dias[0]||'21 de diciembre'}; no hay días más viejos. ${SEMR.robErr?SEMR.robErr+'. ':''}Para ver la semana pasada: pon la clave de Flightradar24 en el menú inicial, o crea una cuenta gratis de OpenSky para el robot.`,true);
    pinta();
  }

  /* ---------- la foto que se ve ---------- */
  const _va=vivoAplica;
  vivoAplica=function(){
    if(VIVO.os&&!VIVO.os._hist){
      const nueva=!TVT.live||TVT.live.epoch!==VIVO.os.epoch;
      TVT.live=VIVO.os;
      if(nueva&&VIVO.os.epoch){const fo=compacta(VIVO.os);mezcla([fo]);guardaLocal(fo);setTimeout(pinta,0);}
    }
    if(TVT.t&&TVT.snap)VIVO.os=TVT.snap;else if(TVT.live)VIVO.os=TVT.live;
    return _va();
  };
  function ir(i){
    const n=TVT.fotos.length;if(!n)return;
    i=Math.max(0,Math.min(n,i));
    if(i>=n||(i===n-1&&TVT.live&&TVT.fotos[n-1].e===TVT.live.epoch)){vivo();return;}
    TVT.i=i;TVT.t=TVT.fotos[i].e;TVT.snap=expande(TVT.fotos[i]);
    try{vivoAplica();}catch(e){}
    pinta();
  }
  function vivo(){
    TVT.t=null;TVT.snap=null;TVT.i=-1;para();
    if(TVT.live)VIVO.os=TVT.live;
    try{vivoAplica();}catch(e){}
    pinta();
  }
  const VELS=[[1,'Normal'],[2,'Rápido'],[4,'Muy rápido'],[.5,'Lento']];
  function para(){clearInterval(TVT.play);TVT.play=null;$('tvLinPlay').textContent='▶';}
  function juega(){
    if(TVT.play){para();return;}
    if(!TVT.t){const n=TVT.fotos.length;if(n<2)return;ir(Math.max(0,n-1-36));}   /* desde 3 h atrás */
    $('tvLinPlay').textContent='⏸';
    TVT.play=setInterval(()=>{const n=TVT.fotos.length;if(!TVT.t||TVT.i>=n-1){vivo();return;}ir(TVT.i+1);},Math.round(800/TVT.vel));
  }

  /* ---------- la barra ---------- */
  function pinta(){
    const F=TVT.fotos,n=F.length;
    if(!n){$('tvLinT').textContent='Aún no hay fotos guardadas';$('tvLinStrip').replaceChildren();return;}
    const cur=TVT.t?TVT.i:n;
    rng.max=n;rng.value=cur;
    /* barras: como mucho 144 (cada barra junta varias fotos si hay muchas) */
    const paso=Math.max(1,Math.ceil(n/144)),st=$('tvLinStrip');
    const vals=[];for(let i=0;i<n;i+=paso){let m=0;for(let k=i;k<Math.min(n,i+paso);k++)m=Math.max(m,ocupadas(F[k]));vals.push([i,m]);}
    const mx=Math.max(1,...vals.map(v=>v[1]));
    st.replaceChildren(...vals.map(([i,m])=>{const b=document.createElement('i');b.style.height=(8+92*m/mx)+'%';b.dataset.i=i;
      if(TVT.t&&TVT.i>=i&&TVT.i<i+paso)b.className='now';else if(!TVT.t&&i+paso>=n)b.className='now';
      if(F[i].est)b.classList.add('est');b.title=hm(F[i].e)+' · '+m+' PSN con avión'+(F[i].est?' (estimado)':'');return b;}));
    /* horas */
    const t0=F[0].e,t1=F[n-1].e,span=Math.max(1,t1-t0),tk=$('tvLinTicks');
    const marcas=[];const salto=span>2*86400?6:span>86400?4:span>8*3600?3:1;
    let h=Math.ceil(t0/3600)*3600;for(;h<=t1;h+=3600){const hh=+new Intl.DateTimeFormat('en-US',{timeZone:'America/Bogota',hour:'numeric',hour12:false}).format(new Date(h*1000))%24;if(hh%salto===0)marcas.push(h);}
    tk.innerHTML=marcas.slice(0,9).map(x=>`<span>${hh(x)}</span>`).join('');
    const f=TVT.t?F[TVT.i]:null;
    $('tvLinT').textContent=f?`${dia(f.e)} · ${hm(f.e)} · ${ocupadas(f)} PSN${f.est?' (estimado)':''}`:`🔴 Ahora${TVT.live?' · foto de las '+hm(TVT.live.epoch):''}`;
    $('tvLinVivo').classList.toggle('on',!TVT.t);
    const nE=F.filter(x=>x.est).length;
    $('tvLinN').textContent=`${n-nE} fotos guardadas, del robot (cada 5 min cuando GitHub lo deja correr) y las que esta página ha traído; quedan guardadas en este navegador.`+(nE?` Las barras rayadas (${nE}) son horas sin foto, estimadas con las llegadas y salidas reales de OpenSky y los criterios de asignación. Desde ${dia(t0)} ${hm(t0)}.`:` Desde ${dia(t0)} ${hm(t0)}.`);
    document.body.classList.toggle('tv-pasado',!!TVT.t);
  }
  const hh=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',hour12:true}).format(new Date(ts*1000)).replace(/\s?a\.\s?m\.|\s?p\.\s?m\./,m=>/p/.test(m)?'p':'a');
  rng.addEventListener('input',()=>{para();ir(+rng.value);});
  $('tvLinStrip').addEventListener('click',e=>{const b=e.target.closest('i');if(b){para();ir(+b.dataset.i);}});
  $('tvLinPrev').onclick=()=>{para();ir((TVT.t?TVT.i:TVT.fotos.length)-1);};
  $('tvLinNext').onclick=()=>{para();if(TVT.t)ir(TVT.i+1);};
  $('tvLinPlay').onclick=juega;
  $('tvLinVivo').onclick=vivo;
  $('tvLinDia').onclick=diaAnterior;
  $('tvLinFr').onclick=()=>frPasado();
  $('tvLinVel').onclick=()=>{const k=VELS.findIndex(v=>v[0]===TVT.vel);const v=VELS[(k+1)%VELS.length];TVT.vel=v[0];$('tvLinVel').textContent=v[1];if(TVT.play){para();juega();}};
  /* mostrar u ocultar la línea (se recuerda) */
  function muestra(on){bar.hidden=!on;try{localStorage.setItem(TVLK,on?'1':'0');}catch(e){}$('tvLinTog').classList.toggle('on',on);
    if(!on&&TVT.t)vivo();setTimeout(()=>{try{window.__menuSube&&window.__menuSube();window.__tvAltos&&window.__tvAltos();}catch(e){}},30);}
  $('tvLinX').onclick=()=>muestra(false);
  $('tvLinTog').onclick=()=>muestra(bar.hidden);
  let ini='1';try{ini=localStorage.getItem(TVLK)||'1';}catch(e){}
  muestra(ini==='1');
  /* v106: horas pasadas desde Flightradar24 (posiciones históricas, gasta créditos): una foto cada 15 min */
  async function frPasado(){
    const F=window.__fr24,c=F&&F.cfg();
    if(!c){toast('Para traer horas pasadas pon la clave de Flightradar24 en el menú inicial.',true);return;}
    const h=+prompt('¿Cuántas horas hacia atrás traer de Flightradar24? (una foto cada 15 min; cada foto gasta créditos)','6');
    if(!h||h<0)return;
    const b=$('tvLinFr');b.disabled=true;
    const fin=Math.floor(Date.now()/1000/900)*900,ini=fin-Math.min(h,72)*3600,ya=new Set(TVT.fotos.map(f=>Math.round(f.e/300)));
    let n=0,mal='';
    for(let t=ini;t<fin;t+=900){
      if(ya.has(Math.round(t/300)))continue;
      b.textContent='⏳ '+new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit'}).format(new Date(t*1000));
      try{const L=await F.historico(t);
        const fo={e:t,h:'',fr:1,a:L.filter(a=>a.suelo).map(a=>[a.icao,a.cs||'',a.lat,a.lon,a.vel||0,a.tipo||'',0,0,a.intl==null?null:(a.intl?1:0)])};
        nuevas([fo]);n++;}catch(e){mal=e.message;break;}
    }
    b.disabled=false;b.textContent='⏪ Horas pasadas (FR24)';
    toast(mal?`Flightradar24: ${mal}${n?` (alcanzaron a llegar ${n} fotos)`:''}`:`Llegaron ${n} fotos de Flightradar24.`,!!mal);
    pinta();
  }
  /* v145: desde cuándo y hasta cuándo estuvo un avión en una PSN, según las fotos guardadas (para
     simular su desembarque y su embarque en el Swing gate). hasta=null si sigue en la última foto. */
  const ESTM=new Map();
  function estancia(icao,p,T){
    const F=TVT.fotos;if(!icao||!F.length)return null;
    let k=-1;for(let i=F.length-1;i>=0;i--)if(F[i].e<=T+60){k=i;break;}
    if(k<0)return null;
    const mk=icao+'|'+p+'|'+F[k].e+'|'+F.length;if(ESTM.has(mk))return ESTM.get(mk);
    const en=fo=>{const r=fo.a.find(x=>x[0]===icao);if(!r||r[2]==null)return false;const u=vivoPsn(r[2],r[3],r[1],perModelo(r[5]));return u.psn===p&&u.dist<=VIVO_CERCA;};
    let res=null;
    if(en(F[k])){
      let i=k;while(i>0&&F[i].e-F[i-1].e<5400&&en(F[i-1]))i--;
      let j=k;while(j<F.length-1&&F[j+1].e-F[j].e<5400&&en(F[j+1]))j++;
      res={desde:F[i].e,desdeVisto:i>0,hasta:j<F.length-1?F[j].e+150:null};
    }
    if(ESTM.size>400)ESTM.clear();ESTM.set(mk,res);return res;
  }
  window.__tvLin={trae,ir,vivo,pinta,diaAnterior,frPasado,estancia};
  leeLocal().then(L=>{mezcla(L);pinta();trae();});
  setInterval(()=>{if(!document.hidden)trae();},5*60000);
  pinta();
})();
