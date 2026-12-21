/* ===================== v105: FLIGHTRADAR24 (API oficial, con la clave del usuario) =====================
   La clave se pone en el menú inicial (src/menu.html, «🔑 Flightradar24») y queda solo en este
   navegador (clave psn_v105_fr24: {token, base, int, pos, res}). No va en CKEYS: no debe viajar
   en los archivos descargados.  En Operación en tiempo real:
   - pos: aviones en tierra en El Dorado (live/flight-positions/full con bounds) -> VIVO.fr, que
     pasa a ser la segunda fuente del cruce (después de OPAIN, antes de airplanes.live).
   - res: llegadas y salidas de las últimas 12 h (flight-summary/full, airports=both:SKBO) ->
     VIVO.frRes, con hora real de aterrizaje y despegue para la ventana de cada PSN.
   Cada cuánto: C.int minutos (0 = solo con 🔄 Actualizar). El resumen se pide como mucho cada 15 min. */
if(PAGINA==='vivo')(function(){
  const K='psn_v105_fr24';
  const cfg=()=>{try{const c=JSON.parse(localStorage.getItem(K)||'null');return c&&c.token?c:null;}catch(e){return null;}};
  const B={n:4.735,s:4.665,w:-74.19,e:-74.10};
  const F={tPos:0,tRes:0,err:'',n:0,cargando:false};
  const hm=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ts*1000));
  const iso=t=>new Date(t*1000).toISOString().slice(0,19);
  const ep=s=>{if(!s)return null;const t=Date.parse(/Z|[+-]\d\d:?\d\d$/.test(s)?s:s+'Z');return isNaN(t)?null:t/1000;};
  async function pide(c,path,q){
    const u=(c.base||'https://fr24api.flightradar24.com/api').replace(/\/+$/,'')+path+'?'+new URLSearchParams(q);
    let r;
    try{r=await fetch(u,{headers:{'Authorization':'Bearer '+c.token,'Accept':'application/json','Accept-Version':'v1'}});}
    catch(e){throw new Error('el navegador no pudo llamar a la API ('+e.message+')');}
    const t=await r.text();let j=null;try{j=JSON.parse(t);}catch(e){}
    if(!r.ok)throw new Error('respondió '+r.status+((j&&(j.message||j.error))?': '+(j.message||j.error):'')+(r.status===401?' (revisa la clave en el menú inicial)':r.status===429?' (demasiadas consultas o sin créditos)':''));
    return (j&&j.data)||[];
  }
  /* un avión de Flightradar24 -> el formato de VIVO (sin claves vacías, para no pisar las de OpenSky) */
  function avion(d){
    const a={icao:String(d.hex||d.fr24_id||'').toLowerCase(),lat:d.lat,lon:d.lon,vel:d.gspeed||0,suelo:(d.alt||0)<=100&&(d.gspeed||0)<80,fr:true};
    const pon=(k,v)=>{if(v!=null&&v!=='')a[k]=v;};
    pon('cs',d.callsign||d.flight);pon('tipo',d.type);pon('matricula',d.reg);pon('origen',d.orig_icao);pon('destino',d.dest_icao);
    if(d.orig_icao&&d.dest_icao){a.intl=!(/^SK/.test(d.orig_icao)&&/^SK/.test(d.dest_icao));a.ruta=(d.orig_iata||d.orig_icao)+' – '+(d.dest_iata||d.dest_icao);}
    const v=ep(d.timestamp);if(v)a.visto=v;
    return a;
  }
  async function trae(forzar){
    const c=cfg();
    if(!c){VIVO.fr=null;VIVO.frRes=null;pinta();return;}
    if(F.cargando)return;
    const ahora=Date.now()/1000,cada=(+c.int||0)*60;
    const toca=forzar||(cada>0&&ahora-F.tPos>=cada-5);
    if(!toca){pinta();return;}
    F.cargando=true;F.err='';pinta();
    try{
      if(c.pos!==false){
        const L=await pide(c,'/live/flight-positions/full',{bounds:[B.n,B.s,B.w,B.e].join(',')});
        const av=L.map(avion).filter(a=>a.icao&&a.lat!=null&&a.suelo);
        VIVO.fr={epoch:Math.round(ahora),aeronaves:av,total:L.length};F.n=av.length;F.tPos=ahora;
      }
      if(c.res!==false&&(forzar||ahora-F.tRes>=15*60)){
        const R=await pide(c,'/flight-summary/full',{airports:'both:SKBO',flight_datetime_from:iso(ahora-12*3600),flight_datetime_to:iso(ahora)});
        VIVO.frRes=R.map(d=>({hex:String(d.hex||'').toLowerCase(),cs:d.callsign||d.flight||'',vuelo:d.flight||'',o:d.orig_icao,oi:d.orig_iata,d:d.dest_icao_actual||d.dest_icao,di:d.dest_iata,
          desp:ep(d.datetime_takeoff),ater:ep(d.datetime_landed),tipo:d.type,reg:d.reg}));
        F.tRes=ahora;
      }
    }catch(e){F.err=e.message;}
    F.cargando=false;
    try{vivoAplica();}catch(e){}
    pinta();
  }
  function pinta(){
    const el=$('tvFr'),c=cfg();
    el.hidden=!c;if(!c)return;
    el.classList.toggle('mal',!!F.err);
    el.innerHTML=F.cargando?'Flightradar24: consultando…':F.err?`Flightradar24: ${esc(F.err)}`:
      F.tPos?`Flightradar24: <b>${F.n}</b> aviones en tierra a las ${hm(F.tPos)}${VIVO.frRes?` · ${VIVO.frRes.length} llegadas y salidas en 12 h`:''} · ${+c.int?'cada '+c.int+' min':'solo con 🔄 Actualizar'}`:
      `Flightradar24 listo: ${+c.int?'se pide cada '+c.int+' min':'toca 🔄 Actualizar para pedir'}`;
  }
  /* en una foto pasada no se cruza con Flightradar24 de ahora */
  const _va=vivoAplica;vivoAplica=function(){
    if(window.TVT&&TVT.t){const f=VIVO.fr;VIVO.fr=null;try{return _va();}finally{VIVO.fr=f;}}
    return _va();};
  /* 🔄 Actualizar (vivoTrae con aviso) también pide a Flightradar24; la revisión de cada minuto, según C.int */
  const _vt=vivoTrae;vivoTrae=async function(aviso){const r=await _vt(aviso);trae(!!aviso);return r;};
  /* para la ventana de cada PSN: llegada y salida reales de ese avión (por su código hex) */
  window.__fr24={
    llegada(icao){const R=VIVO.frRes;if(!R||!icao)return null;icao=icao.toLowerCase();
      return R.filter(x=>x.hex===icao&&x.d==='SKBO'&&x.ater).sort((a,b)=>b.ater-a.ater)[0]||null;},
    salida(icao,desde){const R=VIVO.frRes;if(!R||!icao)return null;icao=icao.toLowerCase();
      return R.filter(x=>x.hex===icao&&x.o==='SKBO'&&x.desp&&(!desde||x.desp>=desde)).sort((a,b)=>a.desp-b.desp)[0]||null;},
    trae,cfg,
    /* v106: aviones en El Dorado en una hora pasada (historic/flight-positions/full) */
    async historico(t){const c=cfg();if(!c)throw new Error('sin clave');
      const L=await pide(c,'/historic/flight-positions/full',{timestamp:Math.round(t),bounds:[B.n,B.s,B.w,B.e].join(',')});
      return L.map(avion).filter(a=>a.icao&&a.lat!=null);}};
  try{$('tvLinFr').hidden=!cfg();}catch(e){}
  setTimeout(()=>trae(true),900);
  pinta();
})();
