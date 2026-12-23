/* ===================== v103: VUELOS DE CADA PSN (página tiempo-real/) =====================
   Al tocar una PSN el mapa no cambia (no se selecciona ni se mueve): se abre una ventana con
   lo que el robot vio en esa posición (bitácora de envivo.json, ver tools/envivo.py):
   - Llegada: hora de aterrizaje y origen (ruta del indicativo de llegada, ADSBdb).
   - Salida: itinerario y destino. Sale del tablero de salidas pegado o cargado por el usuario
     (las salas de la PSN, PSN_SALA) y, si no hay tablero, de la ruta del indicativo de salida.
   Regla de anticipación: el avión está en la PSN al menos 50 min antes de la salida si es
   categoría C o menor, 70 min si es D y 90 min si es E o mayor (TVF_ANT).
   Códigos compartidos: filas del tablero con la misma hora, destino y sala son un solo vuelo
   (tvfAgrupa); el operador es el código que coincide con el indicativo del avión. */
if(PAGINA==='vivo')(function(){
  const TVF_ANT={A:50,B:50,C:50,D:70,E:90,F:90};
  window.TVF_ANT=TVF_ANT;
  /* indicativo OACI -> código IATA del tablero */
  const IATA={AVA:'AV',TAI:'AV',LRC:'AV',TPU:'AV',ARE:'LA',LAN:'LA',LPE:'LA',TAM:'LA',LNE:'LA',LXP:'LA',
    RPB:'P5',NSE:'9R',EFY:'VE',JAT:'JA',JAP:'JA',JES:'JA',JZC:'JA',CMP:'CM',AAL:'AA',UAL:'UA',DAL:'DL',JBU:'B6',
    NKS:'NK',IBE:'IB',AEA:'UX',AFR:'AF',KLM:'KL',DLH:'LH',GLO:'G3',AMX:'AM',VOI:'Y4',VIV:'VB',VVC:'VB',ARG:'AR',
    THY:'TK',ACA:'AC',BAW:'BA',SKU:'H2',AZU:'AD',CNF:'CF',SAR:'SR',ADA:'ZQ',KRE:'7P',CCA:'CA',QTR:'QR',ANE:'YW',
    LCO:'L7',ABX:'GB',UPS:'5X',FDX:'FX',DHL:'D0',GTI:'5Y',CKS:'K4',AJT:'M6'};
  const hm=ts=>ts?new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ts*1000)):'—';
  const ahora=()=>(VIVO.os&&VIVO.os._hist&&VIVO.os.epoch)||Date.now()/1000;   /* v104: en una foto pasada, la hora de esa foto */
  /* «AVA9301» -> {al:'AV',n:'9301'}; «AV 9301» también */
  function vuelo(cs){
    cs=String(cs||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
    let m=cs.match(/^([A-Z]{3})0*(\d{1,4})[A-Z]?$/);
    if(m&&IATA[m[1]])return{al:IATA[m[1]],n:m[2]};
    m=cs.match(/^([A-Z0-9]{2})0*(\d{1,4})[A-Z]?$/);
    if(m&&/[A-Z]/.test(m[1]))return{al:m[1],n:m[2]};
    return null;
  }
  const alDe=cs=>{const v=vuelo(cs);if(v)return v.al;const k=String(cs||'').toUpperCase().slice(0,3);return IATA[k]||null;};

  /* ---------- tablero de salidas ---------- */
  const TK='psn_v103_tablero';
  let TAB=null;try{TAB=JSON.parse(localStorage.getItem(TK)||'null');}catch(e){}
  const ESTADOS=/^(programado|a tiempo|en hora|abordando|embarcando|embarque|cancelado|demorado|retrasado|sali[oó]|despeg[oó]|confirmado|cerrado|[uú]ltimo llamado|puerta|sala|vuelo|vuelos|hora|destino|estado|terminal|aerol[ií]nea|operado por|nuevo horario|estimado|ver detalle|on time|boarding|delayed|cancelled|departed|closed|gate|flight|time|status|destination)$/i;
  const RX_H=/\b([01]?\d|2[0-3])[:.h]([0-5]\d)\s*(a\.?\s?m\.?|p\.?\s?m\.?)?/i;
  const RX_SALA=/^(?:[A-H]\d{1,2}[A-F]?|T?[GH]\d{1,2})$/;   /* v107: C4D, C4E, D15C… */
  /* v107: lo que trae la tarjeta del tablero de eldorado.aero y no es destino */
  const RX_NODEST=/^(latam|avianca|wingo|satena|clic|easyfly|jetsmart|copa|american|united|delta|spirit|jetblue|iberia|air europa|air france|klm|lufthansa|turkish|aeromexico|aerom[eé]xico|viva|arajet|gol|azul|aerol[ií]neas argentinas|sky|conviasa|laser|avior|plus ultra|terminal\s*\d*|t\d|\+|informaci[oó]n de tu vuelo.*)$/i;
  function aMin(h,m,ap){h=+h;m=+m;if(ap){const p=/p/i.test(ap);if(p&&h<12)h+=12;if(!p&&h===12)h=0;}return h*60+m;}
  /* acepta: CSV/TSV con encabezados, o el texto copiado del tablero (una fila por línea o una celda por línea) */
  function leeTablero(txt){
    txt=String(txt||'').replace(/\r/g,'');
    const lin=txt.split('\n').map(x=>x.trim()).filter(Boolean);
    if(!lin.length)return[];
    const sep=lin[0].includes('\t')?'\t':lin[0].includes(';')?';':lin[0].includes(',')?',':null;
    const cab=sep?lin[0].split(sep).map(x=>x.trim().toLowerCase()):[];
    const col=k=>cab.findIndex(c=>k.some(x=>c.includes(x)));
    const iH=col(['hora','time','prog','std']),iV=col(['vuelo','flight']),iD=col(['destino','destination','ciudad']),iS=col(['sala','puerta','gate']);
    const filas=[];
    if(sep&&iH>=0&&iV>=0){
      for(const l of lin.slice(1)){const c=l.split(sep).map(x=>x.trim().replace(/^"|"$/g,''));
        const h=(c[iH]||'').match(RX_H);if(!h)continue;
        const vs=(c[iV]||'').toUpperCase().match(/\b[A-Z0-9]{2}\s?\d{1,4}\b/g)||[];
        filas.push({min:aMin(h[1],h[2],h[3]),v:vs.map(x=>x.replace(/\s/g,'')),d:iD>=0?c[iD]:'',s:iS>=0?(c[iS]||'').toUpperCase().replace(/^SALA\s*|^PUERTA\s*/,''):''});}
      return filas.filter(f=>f.v.length);
    }
    /* texto libre: se parte en celdas; cada hora nueva empieza una fila cuando la anterior ya tiene vuelo */
    const cel=[];for(const l of lin)for(const c of l.split(/\t|\s{2,}|\|/))if(c.trim())cel.push(c.trim());
    let f=null;
    const cierra=()=>{if(f&&f.v.length)filas.push(f);f=null;};
    for(let c of cel){
      const h=c.match(RX_H);
      if(h&&c.replace(RX_H,'').trim().length<3){if(f&&f.v.length&&f.min!=null)cierra();f=f||{v:[],d:'',s:'',e:''};if(f.min==null)f.min=aMin(h[1],h[2],h[3]);continue;}
      if(RX_NODEST.test(c))continue;
      if(ESTADOS.test(c)){if(f&&!f.e)f.e=c;continue;}
      /* v107: en la tarjeta de eldorado.aero el destino va primero: un destino nuevo cierra la fila que ya tiene hora y vuelo */
      const esDest=/^[a-záéíóúñü .()'-]{3,}$/i.test(c)&&/[a-záéíóúñü]/.test(c);
      if(esDest&&f&&f.v.length&&f.min!=null&&f.d)cierra();
      f=f||{v:[],d:'',s:'',e:'',min:null};
      const C=c.toUpperCase().replace(/^(SALA|PUERTA|GATE)\s*/,'');
      if(RX_SALA.test(C)&&!f.s){f.s=C;continue;}
      const vs=C.match(/\b[A-Z0-9]{2}\s?\d{1,4}\b/g);
      if(vs&&vs.every(x=>/[A-Z]/.test(x.slice(0,2)))&&C.replace(/\b[A-Z0-9]{2}\s?\d{1,4}\b|[,/·\s]/g,'').length<2){for(const x of vs)f.v.push(x.replace(/\s/g,''));continue;}
      if(esDest&&!f.d)f.d=c;
    }
    cierra();
    return filas.filter(x=>x.min!=null);
  }
  /* códigos compartidos: misma hora, destino y sala -> un solo vuelo con varios códigos */
  function tvfAgrupa(filas){
    const g=new Map();
    const nd=d=>String(d||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'');
    for(const f of filas){const k=f.min+'|'+nd(f.d)+'|'+(f.s||'');
      const o=g.get(k);if(o){for(const v of f.v)if(!o.v.includes(v))o.v.push(v);o.comp=o.v.length>1;}else g.set(k,{min:f.min,d:f.d,s:f.s,e:f.e||'',v:f.v.slice(),comp:f.v.length>1});}
    return [...g.values()];
  }
  /* minutos del día -> hora real, tomando el día en que se cargó el tablero (Bogotá) */
  function epochDe(min,t0){
    const d=new Date((t0-5*3600)*1000);d.setUTCHours(0,0,0,0);
    let e=d.getTime()/1000+5*3600+min*60;
    if(e<t0-10*3600)e+=86400;
    return e;
  }
  function salidas(){
    const L=[];
    const os=VIVO.os&&VIVO.os.salidas;            /* si algún día el robot trae el tablero */
    if(Array.isArray(os))for(const s of os)L.push(s);
    if(TAB&&TAB.filas)for(const f of tvfAgrupa(TAB.filas))L.push(Object.assign({t:epochDe(f.min,TAB.t)},f));
    return L.filter(x=>x.t>ahora()-6*3600&&x.t<ahora()+18*3600).sort((a,b)=>a.t-b.t);
  }
  const salasDe=id=>{const s=PSN_SALA[id]||{};return[s.nal,s.int].filter(Boolean);};
  const antDe=cat=>TVF_ANT[cat]||70;
  /* vuelo del tablero por indicativo (seguro) */
  function porNumero(cs,L){const v=vuelo(cs);if(!v)return null;
    return L.find(s=>s.v.some(x=>{const w=vuelo(x);return w&&w.al===v.al&&w.n===v.n;}))||null;}
  /* el próximo vuelo de las salas de la PSN que encaja con el avión y la regla de anticipación */
  function proxSalida(id,a,e,L){
    const cat=(a&&a.cat)||(P[id]&&P[id].max)||'C',ant=antDe(cat);
    for(const cs of [e&&e.cs_out,a&&a.cs])if(cs){const s=porNumero(cs,L);if(s&&s.t>ahora()-3600)return{s,seguro:true,ant,op:cs};}
    const salas=salasDe(id);if(!salas.length)return null;
    const al=alDe((a&&a.cs)||(e&&(e.cs_out||e.cs_in)));
    const llego=(e&&e.llego)||ahora();
    const c=L.filter(s=>salas.includes(s.s)&&s.t>ahora()-20*60&&s.t>=llego+ant*60-5*60&&s.t<ahora()+8*3600&&(!al||s.v.some(x=>(vuelo(x)||{}).al===al)));
    return c.length?{s:c[0],seguro:false,ant}:null;
  }
  /* PSN vacía: vuelos de sus salas cuyo avión ya debería estar o está por llegar */
  function porLlegar(id,L){
    const salas=salasDe(id);if(!salas.length)return[];
    const ant=antDe((P[id]&&P[id].max)||'C');
    return L.filter(s=>salas.includes(s.s)&&s.t>ahora()-10*60&&s.t-ant*60<ahora()+60*60).slice(0,3).map(s=>({s,ant}));
  }

  /* v108: rotación. Para cada salida del tablero se busca el avión que la opera y, con ese avión,
     el vuelo con el que llegó (su desembarque). El avión sale de, en orden:
       1. un avión visto (ADS-B o Flightradar24) que ya usa el indicativo de la salida;
       2. la bitácora del robot (el indicativo con el que salió de la PSN);
       3. Flightradar24 (resumen de vuelos: hex y matrícula del vuelo de salida);
       4. el avión que está en la PSN de la sala asignada (probable).
     La llegada sale de Flightradar24 (aterrizaje real) o de la bitácora (indicativo de llegada,
     ruta y hora aproximada). Devuelve {icao, reg, tipo, psn, como, seguro, lleg:{cs, orig, ater, llego, fuente}} o null. */
  const mismo=(x,cs)=>{const a=vuelo(x),b=vuelo(cs);return a&&b&&a.al===b.al&&a.n===b.n;};
  const esDe=(s,cs)=>!!cs&&s.v.some(x=>mismo(x,cs));
  function rotacion(s,TB){
    const t=ahora(),B=(VIVO.os&&VIVO.os.bitacora)||[],R=VIVO.frRes||[];
    const vistos=[].concat((VIVO.cruce&&VIVO.cruce.aeronaves)||[],(VIVO.fr&&VIVO.fr.aeronaves)||[]);
    let av=null;
    const a1=vistos.find(a=>esDe(s,a.cs));
    if(a1)av={icao:a1.icao,reg:a1.matricula,tipo:a1.tipo,psn:a1.psn||null,como:'ya usa el indicativo '+a1.cs,seguro:true};
    if(!av){const e=B.filter(e=>esDe(s,e.cs_out)&&(e.llego||0)<=s.t+3600).sort((a,b)=>(b.llego||0)-(a.llego||0))[0];
      if(e)av={icao:e.icao,reg:e.matricula,tipo:e.tipo,psn:e._psn||null,como:'bitácora: salió como '+e.cs_out,seguro:true};}
    if(!av){const f=R.find(x=>x.o==='SKBO'&&(esDe(s,x.vuelo)||esDe(s,x.cs))&&(!x.desp||Math.abs(x.desp-s.t)<4*3600));
      if(f&&f.hex)av={icao:f.hex,reg:f.reg,tipo:f.tipo,psn:null,como:'Flightradar24: vuelo '+(f.vuelo||f.cs),seguro:true};}
    if(!av&&TB){for(const [id,b] of TB)if(b.s.t===s.t&&b.s.v[0]===s.v[0]&&b.adsb){const a=vistos.find(z=>z.psn===id&&z.estado!=='rodando');
      if(a)av={icao:a.icao,reg:a.matricula,tipo:a.tipo,psn:id,como:'está en la PSN de la sala '+s.s,seguro:false};break;}}
    if(!av||!av.icao)return av;
    const icao=String(av.icao).toLowerCase();
    let lleg=null;
    const fl=R.filter(x=>x.hex===icao&&x.d==='SKBO'&&x.ater&&x.ater<=s.t).sort((a,b)=>b.ater-a.ater)[0];
    if(fl&&s.t-fl.ater<18*3600)lleg={cs:fl.vuelo||fl.cs,orig:fl.oi||fl.o,ater:fl.ater,fuente:'Flightradar24'};
    const e=B.filter(e=>String(e.icao).toLowerCase()===icao&&(e.llego||0)<=s.t&&s.t-(e.llego||0)<18*3600).sort((a,b)=>(b.llego||0)-(a.llego||0))[0];
    if(e){if(e._psn===undefined&&e.lat!=null){const u=vivoPsn(e.lat,e.lon,e.cs);e._psn=u.dist<=VIVO_CERCA?u.psn:null;}
      if(!av.psn&&e._psn)av.psn=e._psn;
      const ri=e.ruta_in,orig=ri&&esBog(ri[1])?ruta(ri,0):null;
      if(lleg){lleg.llego=e.llego;lleg.psn=e._psn;if(!lleg.cs&&e.cs_in)lleg.cs=e.cs_in;}
      else if(e.cs_in||e.aterrizo||orig)lleg={cs:e.cs_in&&!esDe(s,e.cs_in)?e.cs_in:(e.cs_in||null),orig,ater:e.aterrizo||null,llego:e.llego,psn:e._psn,fuente:'robot, ADS-B'};}
    if(!lleg){const a=vistos.find(z=>String(z.icao).toLowerCase()===icao&&z.destino==='SKBO'&&!esDe(s,z.cs));
      if(a)lleg={cs:a.cs,orig:(a.ruta||'').split(' – ')[0]||a.origen,ater:null,llego:null,psn:a.psn,fuente:'ruta del indicativo'};}
    av.lleg=lleg;
    return av;
  }
  /* todas las salidas del tablero con su rotación (para la lista, el Swing gate y los conteos) */
  function rotaciones(){let TB=null;try{TB=tabOcupa();}catch(e){}
    return salidas().map(s=>({s,r:rotacion(s,TB)}));}
  const txtLleg=r=>{if(!r)return '';const l=r.lleg;
    const av=esc(r.reg||r.icao||'avión');
    if(!l)return `Avión ${av}${r.seguro?'':' (probable)'}: no se encontró con qué vuelo llegó`;
    return `Avión ${av}${r.seguro?'':' (probable)'} llegó${l.cs?' como <b>'+esc(String(l.cs).replace(/^([A-Z]{2})(\d)/,'$1 $2'))+'</b>':''}${l.orig?' de <b>'+esc(l.orig)+'</b>':''}${l.ater?' · aterrizó '+hm(l.ater):''}${l.llego?' · en PSN'+(l.psn?' '+esc(l.psn):'')+' '+hm(l.llego):''} <small>(${esc(l.fuente)})</small>`;};

  /* v107: ocupación por el tablero. Si un vuelo tiene sala asignada, la PSN de esa sala se da por
     ocupada desde la anticipación (50 min cat. C o menor, 70 D, 90 E o mayor) hasta la hora de salida
     (con 10 min de gracia por la salida del avión). Si la sala tiene dos PSN, se usa la que tenga avión
     por ADS-B y si no la primera libre. Devuelve Map psn -> {s, tipo, ant, desde, hasta, adsb, cat}. */
  const TAB_GRACIA=10*60;
  function tabOcupa(){
    const M=new Map();if(!TAB)return M;
    const t=ahora(),ad=new Map();
    for(const a of ((VIVO.cruce&&VIVO.cruce.aeronaves)||[]))if(a.psn&&a.estado!=='rodando')ad.set(a.psn,a);
    for(const s of salidas()){
      if(/cancel/i.test(s.e||''))continue;
      const ps=SALA_PSN[s.s];if(!ps||!ps.length)continue;
      const c=ps.map(id=>{const a=ad.get(id),cat=(a&&a.cat)||(P[id]&&P[id].max)||'C',ant=antDe(cat);
        return{id,a,cat,ant,desde:s.t-ant*60};}).filter(o=>t>=o.desde&&t<=s.t+TAB_GRACIA&&!M.has(o.id));
      const o=c.find(o=>o.a)||c[0];if(!o)continue;
      const k=PSN_SALA[o.id]||{};
      M.set(o.id,{s,tipo:k.int===s.s&&k.nal!==s.s?'int':'nal',ant:o.ant,desde:o.desde,hasta:s.t,adsb:!!o.a,cat:o.cat});
    }
    return M;
  }
  /* salas del tablero que no están en la tabla oficial sala -> PSN (p. ej. C4D, C4E: abordaje por bus) */
  function tabSinPsn(){return salidas().filter(s=>s.s&&!SALA_PSN[s.s]&&s.t>ahora()-15*60);}
  const repinta=()=>{try{renderMap();}catch(e){}try{window.__tvPinta&&window.__tvPinta();}catch(e){}try{window.__sgMod&&window.__sgMod.pinta();}catch(e){}};

  /* ---------- bitácora del robot -> por PSN ---------- */
  function bitaPsn(id){
    const B=(VIVO.os&&VIVO.os.bitacora)||[],r=[];
    for(const e of B){if(e.lat==null)continue;
      if(e._psn===undefined){const u=vivoPsn(e.lat,e.lon,e.cs);e._psn=u.dist<=VIVO_CERCA?u.psn:null;}
      if(e._psn===id&&(e.llego||0)<=ahora()+60)r.push(e);}
    return r.sort((a,b)=>(b.llego||0)-(a.llego||0));
  }
  const ruta=(r,i)=>r?(r[i+2]||r[i]):null;
  const esBog=x=>x==='SKBO';
  function txtVuelo(s,op){
    const cods=s.v.map(x=>esc(x.replace(/^([A-Z0-9]{2})/,'$1 ')));
    const o=op?vuelo(op):null;
    let oper=null;if(o)oper=s.v.find(x=>{const w=vuelo(x);return w&&w.al===o.al;});
    return `<b>${cods[0]}</b>${s.comp?` <span class="tvf-cs" title="Código compartido: varios códigos, un solo vuelo">código compartido: ${cods.slice(1).join(', ')}</span>`:''}${oper&&s.comp&&oper!==s.v[0]?`<small> · lo opera ${esc(oper.replace(/^([A-Z0-9]{2})/,'$1 '))}</small>`:''}`;
  }
  /* ---------- la ventana ---------- */
  const pop=$('tvPop');let popId=null;
  function abre(id,x,y){
    popId=id;
    const c=VIVO.cruce,a=c?(c.aeronaves||[]).find(z=>z.psn===id&&z.estado!=='rodando'):null;
    const hist=bitaPsn(id),L=salidas();
    const abierta=z=>!z.salio||z.salio>ahora();
    const e=hist.find(z=>abierta(z)&&(!a||z.icao===a.icao))||null;
    const si=getSalaInfo(id),salas=salasDe(id);
    let h=`<div class="tvf-h"><span class="tvf-n" style="--opc:${(a&&a.opcol)||'#64748b'}">${esc(id)}</span><span><b>${esc(si.shortTag||'')}</b><small>${salas.length?'Sala '+salas.map(esc).join(' / '):esc((si.sala||'').split(' · ')[0])}</small></span><button class="pp-x" id="tvfX" aria-label="Cerrar">✕</button></div><div class="tvf-b">${INGR.html(id,a&&a.cat,new Set(((c&&c.aeronaves)||[]).filter(z=>z.psn&&z.estado!=='rodando').map(z=>z.psn)))}`;
    if(a){
      const t=a.tipoOp==='int'?'Internacional':a.tipoOp==='nal'?'Nacional':'Por confirmar';
      h+=`<div class="tvf-av"><b>${esc(a.cs||a.matricula||a.icao||'sin identificar')}</b> · ${esc(a.tipo||a.modelo||'modelo ?')} · Cat. ${esc(a.cat||'?')} · <b style="color:${a.opcol||'inherit'}">${t}</b>${a.memoria?' · <i>sin señal, último visto</i>':''}</div>`;
      /* llegada */
      const ri=e&&e.ruta_in;
      const orig=ri&&esBog(ri[1])?ruta(ri,0):(a.origen&&a.destino==='SKBO'?(a.ruta||'').split(' – ')[0]:null);
      let es=null;try{es=rdRotDe(a.icao);}catch(x){}   /* v153: su vuelo de llegada y la salida habitual que se le espera */
      /* v105: con Flightradar24, la hora real de aterrizaje y el origen de ese avión */
      const fl=window.__fr24&&window.__fr24.llegada(a.icao);
      h+=`<div class="tvf-s"><h4>🛬 Llegada</h4>`+
        (fl?`<p>Origen: <b>${esc(fl.oi||fl.o||'?')}</b> <small>(${esc(fl.cs||fl.vuelo)} · Flightradar24)</small></p><p>Aterrizó: <b>${hm(fl.ater)}</b></p>`:
        `<p>Origen: <b>${orig?esc(orig):'no se sabe'}</b>${e&&e.cs_in?` <small>(${esc(e.cs_in)})</small>`:es&&es.vin?` <small>(${esc(es.vin)})</small>`:''}</p>`+
        `<p>Aterrizó: <b>${e&&e.aterrizo?hm(e.aterrizo)+' aprox.':es&&es.ld?hm(es.ld):'no se vio'}</b></p>`)+
        `<p>En la PSN desde: <b>${e?(e.llego_ok?'':'antes de ')+hm(e.llego):'—'}</b></p></div>`;
      /* salida */
      const ps=proxSalida(id,a,e,L);
      const ro=e&&e.ruta_out||(e&&ri&&esBog(ri[0])?ri:null)||(a.origen==='SKBO'?[a.origen,a.destino,null,(a.ruta||'').split(' – ')[1]]:null);
      h+=`<div class="tvf-s"><h4>🛫 Salida</h4>`;
      if(ps){const s=ps.s;
        h+=`<p>${txtVuelo(s,ps.op||(a&&a.cs))} → <b>${esc(s.d||'destino ?')}</b></p><p>Itinerario: <b>${hm(s.t)}</b> · sala ${esc(s.s||'?')}${ps.seguro?'':' <span class="tvf-prob">(probable: misma sala y aerolínea)</span>'}</p>`+
          `<p><small>Con la regla de ${ps.ant} min el avión debía estar en la PSN desde las ${hm(s.t-ps.ant*60)}</small></p>`;
        /* v108: con qué vuelo llegó el avión que sale (desembarque) */
        const rt=rotacion(s);if(rt&&rt.lleg&&!fl&&!(e&&e.cs_in))h+=`<p class="tvf-rot">🔁 ${txtLleg(rt)}</p>`;
        else if(rt&&rt.icao&&a&&String(rt.icao).toLowerCase()!==String(a.icao).toLowerCase())h+=`<p class="tvf-rot tvf-prob">🔁 Ojo: esa salida la opera otro avión (${esc(rt.reg||rt.icao)}, ${esc(rt.como)}).</p>`;
      }else if(es&&es.esp==='sal'){h+=`<p>Se espera: <b>${esc(es.v)}</b>, sale de la PSN hacia las <b>${hm(es.tOut)}</b></p><p><small>Calculado con vuelos que se repiten. No es el itinerario oficial.</small></p>`;
      }else if(ro){h+=`<p>Destino: <b>${esc(ruta(ro,1)||'?')}</b>${e&&e.cs_out?` <small>(${esc(e.cs_out)})</small>`:''}</p><p><small>Sin tablero de salidas no se sabe la hora del itinerario.</small></p>`;}
      else h+=`<p><small>Aún no se sabe. ${L.length?'Ningún vuelo del tablero encaja con esta PSN.':'Pega el tablero de salidas (pestaña 🛫 Salidas) para ver el itinerario.'}</small></p>`;
      h+=`</div>`;
    }else{
      h+=`<div class="tvf-av tvf-libre">Sin avión ahora.</div>`;
      const pl=porLlegar(id,L);
      if(pl.length)h+=`<div class="tvf-s"><h4>⏳ Por llegar (salidas de su sala)</h4>`+pl.map(({s,ant})=>{const rt=rotacion(s);
        return `<p>${txtVuelo(s)} → <b>${esc(s.d||'?')}</b> · ${hm(s.t)} · sala ${esc(s.s)}<br><small>el avión debería estar desde las ${hm(s.t-ant*60)} (${ant} min antes)</small>${rt?`<br><small class="tvf-rot">🔁 ${txtLleg(rt)}${rt.psn&&rt.psn!==id?' · <b>está en la PSN '+esc(rt.psn)+'</b>':''}</small>`:''}</p>`;}).join('')+`</div>`;
    }
    /* vuelos operados hoy en la PSN */
    const ops=hist.filter(z=>z!==e).slice(0,8);
    if(ops.length){
      h+=`<div class="tvf-s"><h4>🕘 Operados aquí (últimas ${20} h)</h4>`+ops.map(z=>{
        const ri=z.ruta_in,ro=z.ruta_out||(ri&&esBog(ri[0])?ri:null);
        const ll=[z.aterrizo?'aterrizó '+hm(z.aterrizo):null,ri&&esBog(ri[1])?'de '+esc(ruta(ri,0)):null].filter(Boolean).join(' ');
        const sa=[z.salio&&z.salio<=ahora()?(z.como==='sin señal'?'dejó de verse ':'salió ')+hm(z.salio):'sigue',(()=>{const fs=window.__fr24&&window.__fr24.salida(z.icao,z.salio?z.salio-1800:null);if(fs&&fs.desp<=ahora())return 'despegó '+hm(fs.desp)+' a '+esc(fs.di||fs.d||'?')+' (FR24)';return z.despego&&z.despego<=ahora()?'despegó '+hm(z.despego):null;})(),ro?'a '+esc(ruta(ro,1)):null].filter(Boolean).join(' · ');
        return `<p class="tvf-op"><b>${esc(z.cs_in||z.matricula||z.icao)}${z.cs_out?' → '+esc(z.cs_out):''}</b> <small>${esc(z.tipo||'')}</small><br><small>🛬 ${hm(z.llego)}${ll?' · '+ll:''}<br>🛫 ${sa}</small></p>`;}).join('')+`</div>`;
    }
    h+=`<small class="tvf-nota">Horas aproximadas (el robot toma una foto cada 5 min). Datos públicos ADS-B, no es la asignación oficial.</small></div>`;
    pop.innerHTML=h;pop.hidden=false;
    $('tvfX').onclick=cierra;
    ubica(x,y);
  }
  function ubica(x,y){
    if(matchMedia('(max-width:899px)').matches){pop.classList.add('abajo');pop.style.left=pop.style.top='';return;}
    pop.classList.remove('abajo');
    const r=pop.getBoundingClientRect(),W=innerWidth,H=innerHeight,pan=$('tvPanel').getBoundingClientRect();
    const der=pan.width&&!$('tvPanel').hidden?pan.left-12:W-12;
    let l=x+18,t=y-r.height/2;
    if(l+r.width>der)l=x-18-r.width;
    l=Math.max(12,Math.min(l,der-r.width));t=Math.max(12,Math.min(t,H-r.height-80));
    pop.style.left=l+'px';pop.style.top=t+'px';
  }
  function cierra(){pop.hidden=true;popId=null;}
  window.__tvPop={abre:id=>abreEn(id),cierra};
  function abreEn(id){
    const n=nodes[id];let x=innerWidth/2,y=innerHeight/2;
    try{const b=n.g.getBoundingClientRect();if(b.width&&b.right>0&&b.left<innerWidth&&b.bottom>0&&b.top<innerHeight){x=b.left+b.width/2;y=b.top+b.height/2;}}catch(e){}
    abre(id,x,y);
  }
  /* tocar una PSN: solo la ventana, sin seleccionar ni mover el mapa */
  const _hnt=handleNodeTap;
  handleNodeTap=function(id){if(!P[id])return _hnt(id);abreEn(id);};
  /* la lista del panel también abre la ventana en lugar de mover el mapa */
  $('tvPanel').addEventListener('click',ev=>{const b=ev.target.closest('[data-p]');if(!b)return;
    ev.stopImmediatePropagation();abreEn(b.dataset.p);
    if(matchMedia('(max-width:899px)').matches)$('tvPanel').classList.add('min');},true);
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!pop.hidden)cierra();});
  document.getElementById('map').addEventListener('pointerdown',()=>{if(!pop.hidden&&!matchMedia('(max-width:899px)').matches)cierra();});
  /* al llegar una foto nueva se rehace la ventana abierta */
  const _vp=vivoPinta;vivoPinta=function(){_vp();
    for(const e of (VIVO.os&&VIVO.os.bitacora)||[])delete e._psn;
    if(popId&&!pop.hidden){const r=pop.getBoundingClientRect();const k=popId;abre(k,r.left-18,r.top+r.height/2);}
    tabPinta();};

  /* ---------- pestaña del tablero ---------- */
  function tabPinta(){
    const L=salidas(),q=$('tvTabQuita');
    q.hidden=!TAB;
    $('tvTabEst').innerHTML=TAB?`Tablero cargado a las ${hm(TAB.t)}: <b>${L.length}</b> salidas${L.filter(s=>s.comp).length?`, ${L.filter(s=>s.comp).length} con código compartido`:''}.`+(ahora()-TAB.t>3*3600?' <b class="tvf-prob">Tiene más de 3 h: conviene pegarlo de nuevo.</b>':''):'Sin tablero de salidas.';
    const prox=L.filter(s=>s.t>ahora()-15*60).slice(0,12);
    let TB=null;try{TB=tabOcupa();}catch(e){}
    const RT=new Map(prox.map(s=>[s,rotacion(s,TB)]));
    const nR=[...RT.values()].filter(r=>r&&r.lleg).length;
    if(TAB&&prox.length)$('tvTabEst').innerHTML+=` 🔁 Desembarque cruzado en <b>${nR}</b> de ${prox.length} próximas salidas${nR<prox.length?' (el resto aún no tiene avión visto, o le falta la clave de Flightradar24 en el menú inicial)':''}.`;
    $('tvTabList').innerHTML=prox.map(s=>{const ps=SALA_PSN[s.s]||[],rt=RT.get(s);
      return `<div class="tvf-fila">${hm(s.t)} · ${txtVuelo(s)} → ${esc(s.d||'?')} · sala ${esc(s.s||'?')}${ps.length?' · PSN '+ps.map(p=>`<button class="tvf-psn" data-p="${esc(p)}">${esc(p)}</button>`).join(' '):s.s?' · <span class="tvf-prob">sala sin PSN en la tabla oficial</span>':''}${s.e?' · '+esc(s.e):''}${rt?`<br><small class="tvf-rot">🔁 ${txtLleg(rt)}</small>`:''}</div>`;}).join('');
  }
  /* v119: cada tablero pegado se guarda también por fecha, para cruzar después las salas con la
     operación real de los días pasados (36-salas-hist.js) */
  function archiva(){try{if(TAB&&TAB.filas)salhGuarda(tvfAgrupa(TAB.filas).map(x=>({t:epochDe(x.min,TAB.t),v:x.v,s:x.s,d:x.d})),'tablero');}catch(e){}}
  setTimeout(archiva,1500);
  function usa(txt){
    const f=leeTablero(txt);
    if(!f.length){toast('No encontré salidas en ese texto (hace falta hora, vuelo y sala).',true);return;}
    TAB={t:Math.round(ahora()),filas:f};
    try{localStorage.setItem(TK,JSON.stringify(TAB));}catch(e){}
    archiva();
    toast(`Tablero leído: ${tvfAgrupa(f).length} salidas.`);
    $('tvTabTxt').value='';tabPinta();repinta();if(popId)abreEn(popId);
  }
  $('tvTabLee').onclick=()=>usa($('tvTabTxt').value);
  $('tvTabArch').onclick=()=>$('tvTabFile').click();
  $('tvTabFile').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;let t=await f.text();
    try{const j=JSON.parse(t);const a=Array.isArray(j)?j:(j.salidas||j.filas||[]);
      t='hora\tvuelo\tdestino\tsala\n'+a.map(r=>[r.h||r.hora,r.v||r.vuelo,r.d||r.destino,r.p||r.s||r.sala||r.puerta].join('\t')).join('\n');}catch(e){}
    usa(t);ev.target.value='';};
  $('tvTabQuita').onclick=()=>{TAB=null;try{localStorage.removeItem(TK);}catch(e){}tabPinta();repinta();if(popId)abreEn(popId);};
  tabPinta();
  window.__tvf={leeTablero,tvfAgrupa,vuelo,proxSalida,salidas,tabOcupa,tabSinPsn,rotacion,rotaciones,txtLleg};
  /* el tablero no cambia solo, pero el reloj sí: cada minuto se rehace quién ya debería estar en la PSN */
  setInterval(()=>{if(TAB&&!document.hidden)repinta();},60000);
  if(TAB)setTimeout(repinta,0);
})();
