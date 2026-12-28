/* ===================== v165: LECTURA DEL TABLERO DE SALIDAS =====================
   Estaba dentro de 38-vuelos-psn.js.  Lo usan Tiempo real, «Cargar archivos» (54-cargar.js) y el Centro de turno. */
var TBL=(function(){
  /* indicativo OACI -> código IATA del tablero */
  const IATA={AVA:'AV',TAI:'AV',LRC:'AV',TPU:'AV',ARE:'LA',LAN:'LA',LPE:'LA',TAM:'LA',LNE:'LA',LXP:'LA',
    RPB:'P5',NSE:'9R',EFY:'VE',JAT:'JA',JAP:'JA',JES:'JA',JZC:'JA',CMP:'CM',AAL:'AA',UAL:'UA',DAL:'DL',JBU:'B6',
    NKS:'NK',IBE:'IB',AEA:'UX',AFR:'AF',KLM:'KL',DLH:'LH',GLO:'G3',AMX:'AM',VOI:'Y4',VIV:'VB',VVC:'VB',ARG:'AR',
    THY:'TK',ACA:'AC',BAW:'BA',SKU:'H2',AZU:'AD',CNF:'CF',SAR:'SR',ADA:'ZQ',KRE:'7P',CCA:'CA',QTR:'QR',ANE:'YW',
    LCO:'L7',ABX:'GB',UPS:'5X',FDX:'FX',DHL:'D0',GTI:'5Y',CKS:'K4',AJT:'M6'};
  /* «AVA9301» -> {al:'AV',n:'9301'}; «AV 9301» también */
  function vuelo(cs){
    cs=String(cs||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
    let m=cs.match(/^([A-Z]{3})0*(\d{1,4})[A-Z]?$/);
    if(m&&IATA[m[1]])return{al:IATA[m[1]],n:m[2]};
    m=cs.match(/^([A-Z0-9]{2})0*(\d{1,4})[A-Z]?$/);
    if(m&&/[A-Z]/.test(m[1]))return{al:m[1],n:m[2]};
    return null;
  }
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
  return{IATA,vuelo,leeTablero,tvfAgrupa,epochDe};
})();
