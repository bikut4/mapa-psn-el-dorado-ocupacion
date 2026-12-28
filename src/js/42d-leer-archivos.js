/* ===================== v165: LEER CUALQUIER ARCHIVO =====================
   Lo usan el botón «Cargar archivos» (54-cargar.js) y el Centro de turno (tools/turno.py lo copia entero).
   ARCH.abre(File)   -> {nombre, hojas:[{n, f:[[celda…]…]}]} | {nombre, json} | {nombre, txt}   (Excel, CSV, texto, JSON)
   ARCH.tabla(filas,{nombre,hoja}) -> busca la fila de títulos y dice qué es cada columna:
        {cab, datos, cam:[campo|''…], fecha (del nombre o de los títulos), mov ('A'|'D'|''), utc}
   ARCH.vuelos(tabla,{fecha,utc})  -> {filas (formato de perNormVuelo), malas:[nº de fila], sinPsn:[PSN que no existen]}
   No usa bibliotecas: el .xlsx es un zip y lo abre el propio navegador. */
var ARCH=(function(){
  const dos=n=>String(n).padStart(2,'0');
  /* ---------- Excel ---------- */
  async function unzip(buf){
    const B=new Uint8Array(buf),V=new DataView(buf);let e=B.length-22;
    while(e>=0&&V.getUint32(e,true)!==0x06054b50)e--;
    if(e<0)throw Error('el archivo está incompleto o dañado');
    const D={};let p=V.getUint32(e+16,true);
    for(let k=V.getUint16(e+10,true);k>0;k--){
      if(V.getUint32(p,true)!==0x02014b50)break;
      const met=V.getUint16(p+10,true),tam=V.getUint32(p+20,true),nl=V.getUint16(p+28,true),off=V.getUint32(p+42,true);
      D[new TextDecoder().decode(B.subarray(p+46,p+46+nl)).replace(/\\/g,'/')]=[met,tam,off];
      p+=46+nl+V.getUint16(p+30,true)+V.getUint16(p+32,true);}
    return{D,async lee(n){const x=D[n];if(!x)return null;const [met,tam,off]=x,a=off+30+V.getUint16(off+26,true)+V.getUint16(off+28,true),b=B.subarray(a,a+tam);
      if(met===0)return new TextDecoder().decode(b);
      if(met!==8||typeof DecompressionStream==='undefined')throw Error('este navegador no puede abrir Excel: guárdalo como CSV');
      return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();}};
  }
  const xml=t=>new DOMParser().parseFromString(t,'text/xml'),hijos=(d,n)=>[...d.getElementsByTagNameNS('*',n)];
  /* número de serie de Excel -> «2026-12-28 05:40», «2026-12-28» o «05:40» */
  function serie(v,s1904){
    if(s1904&&v>=1)v+=1462;
    const m=Math.round(v*1440),d=Math.floor(m/1440),r=m-d*1440,h=dos(Math.floor(r/60))+':'+dos(r%60);
    if(d<1)return h;const f=new Date(Date.UTC(1899,11,30)+d*864e5).toISOString().slice(0,10);
    return r?f+' '+h:f;}
  async function excel(buf){
    const Z=await unzip(buf),wb=await Z.lee('xl/workbook.xml');
    if(!wb)throw Error(Z.D['content.xml']?'es de LibreOffice (.ods): guárdalo como .xlsx':'no es un libro de Excel');
    const W=xml(wb),s04=hijos(W,'workbookPr').some(x=>/^(1|true)$/.test(x.getAttribute('date1904')||''));
    const REL={};for(const r of hijos(xml(await Z.lee('xl/_rels/workbook.xml.rels')||'<a/>'),'Relationship')){const t=r.getAttribute('Target')||'';REL[r.getAttribute('Id')]=t[0]==='/'?t.slice(1):'xl/'+t.replace(/^\.\//,'');}
    const SS=[];{const t=await Z.lee('xl/sharedStrings.xml');if(t)for(const si of hijos(xml(t),'si'))SS.push(hijos(si,'t').filter(x=>x.parentNode.localName!=='rPh').map(x=>x.textContent).join(''));}
    /* qué estilos son fecha u hora */
    const FE=[];{const t=await Z.lee('xl/styles.xml');if(t){const S=xml(t),nf={};
      for(const x of hijos(S,'numFmt'))nf[x.getAttribute('numFmtId')]=(x.getAttribute('formatCode')||'').replace(/"[^"]*"|\\.|\[(?!h|m|s)[^\]]*\]/gi,'');
      const c=hijos(S,'cellXfs')[0];if(c)for(const x of hijos(c,'xf')){const i=+x.getAttribute('numFmtId');FE.push(nf[i]!==undefined?/[ymdhs]/i.test(nf[i])&&!/^general$/i.test(nf[i]):(i>=14&&i<=22)||(i>=27&&i<=36)||(i>=45&&i<=47)||(i>=50&&i<=58));}}}
    const H=[];
    for(const h of hijos(W,'sheet')){
      if(/hidden/i.test(h.getAttribute('state')||''))continue;
      const id=[...h.attributes].find(a=>a.localName==='id'&&a.name!=='sheetId'),t=id&&REL[id.value]&&await Z.lee(REL[id.value]);if(!t)continue;
      const f=[];
      for(const r of hijos(xml(t),'row')){const o=[];
        for(const c of r.children){if(c.localName!=='c')continue;
          const L=/^[A-Z]+/.exec(c.getAttribute('r')||'');let i=o.length;if(L){i=0;for(const k of L[0])i=i*26+k.charCodeAt(0)-64;i--;}
          const T=c.getAttribute('t')||'n',v=[...c.children].find(x=>x.localName==='v');let x=v?v.textContent:'';
          if(T==='s')x=SS[+x]||'';else if(T==='inlineStr')x=hijos(c,'t').map(q=>q.textContent).join('');else if(T==='e')x='';
          else if(T==='d')x=x.replace('T',' ').slice(0,16);
          else if(T==='n'&&x!==''&&isFinite(+x)){x=FE[+(c.getAttribute('s')||0)]&&+x>=0&&+x<2958466?serie(+x,s04):String(+(+x).toPrecision(15));}
          while(o.length<i)o.push('');o[i]=String(x).trim();}
        f.push(o);}
      if(f.some(o=>o.some(x=>x)))H.push({n:h.getAttribute('name')||'',f});}
    return H;}
  /* ---------- texto ---------- */
  function texto(buf){
    const b=new Uint8Array(buf);
    if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(b);
    if(b[0]===254&&b[1]===255)return new TextDecoder('utf-16be').decode(b);
    try{return new TextDecoder('utf-8',{fatal:true}).decode(b);}catch(e){return new TextDecoder('windows-1252').decode(b);}} /* CSV de Excel en español */
  function csv(t){
    const L=t.split(/\r?\n/).filter(x=>x.trim()).slice(0,30),n=s=>L.reduce((a,l)=>a+l.split(s).length-1,0);
    const sep=[['\t',n('\t')],[';',n(';')],['|',n('|')],[',',n(',')*.6]].sort((a,b)=>b[1]-a[1])[0];if(!sep[1])return null;
    const o=[];let f=[],c='',q=false;
    for(let i=0;i<t.length;i++){const k=t[i];
      if(q){if(k==='"'){if(t[i+1]==='"'){c+='"';i++;}else q=false;}else c+=k;}
      else if(k==='"'&&!c.trim()){q=true;c='';}else if(k===sep[0]){f.push(c.trim());c='';}else if(k==='\n'){f.push(c.trim());o.push(f);f=[];c='';}else if(k!=='\r')c+=k;}
    if(c||f.length){f.push(c.trim());o.push(f);}
    return o.filter(x=>x.some(y=>y));}
  function html(t){
    const d=new DOMParser().parseFromString(t,'text/html');
    return[...d.querySelectorAll('table')].map((x,i)=>({n:'tabla '+(i+1),f:[...x.rows].map(r=>[...r.cells].map(c=>c.textContent.replace(/\s+/g,' ').trim()))})).filter(h=>h.f.length>1);}
  /* un texto suelto: JSON, tabla o texto corrido */
  function deTexto(t,nombre){
    t=String(t||'').replace(/^\uFEFF/,'');const s=t.trim();
    if(/^[\[{]/.test(s))try{return{nombre,json:JSON.parse(s)};}catch(e){if(s[0]==='{')throw Error('el JSON está dañado');}
    if(/^</.test(s)&&/<table/i.test(s)){const h=html(s);if(h.length)return{nombre,hojas:h,txt:t};}
    const f=csv(s);return{nombre,hojas:f&&f.length>1?[{n:'',f}]:[],txt:t};}
  async function abre(f){
    if(f.size>40e6)throw Error('pesa más de 40 MB: divídelo en menos días');
    const buf=await f.arrayBuffer(),b=new Uint8Array(buf),nombre=f.name||'archivo';
    if(!b.length)throw Error('está vacío');
    if(b[0]===0x50&&b[1]===0x4b)return{nombre,hojas:await excel(buf)};
    if(b[0]===0xd0&&b[1]===0xcf)throw Error('es un Excel antiguo (.xls) o tiene contraseña: ábrelo y guárdalo como .xlsx');
    if(b[0]===0x25&&b[1]===0x50&&b[2]===0x44)return{nombre,pdf:buf};
    if(b[0]===0xff&&b[1]===0xd8||b[0]===0x89&&b[1]===0x50||/^(image|video|audio)\//.test(f.type||''))throw Error('es una imagen: de una foto no se pueden sacar los datos');
    return deTexto(texto(buf),nombre);}

  /* ---------- horas y fechas ---------- */
  const MES={ene:1,jan:1,feb:2,mar:3,abr:4,apr:4,may:5,jun:6,jul:7,ago:8,aug:8,sep:9,set:9,oct:10,nov:11,dic:12,dec:12};
  const iso=(y,m,d)=>{y=+y;if(y<100)y+=2000;m=+m;d=+d;if(y<2000||y>2100||m<1||m>12||d<1||d>31)return'';const t=new Date(Date.UTC(y,m-1,d));return t.getUTCDate()===d?t.toISOString().slice(0,10):'';};
  /* mdy: el archivo escribe mes/día (se deduce mirando toda la columna) */
  function fecha(v,mdy){
    v=String(v||'').trim();let m;
    if((m=/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(v)))return iso(m[1],m[2],m[3]);
    if((m=/(?:^|\D)(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})(?!\d|:)/.exec(v)))return mdy?iso(m[3],m[1],m[2]):iso(m[3],m[2],m[1]);
    if((m=/(?:^|\D)(20\d\d)(\d\d)(\d\d)(?!\d)/.exec(v))&&iso(m[1],m[2],m[3]))return iso(m[1],m[2],m[3]);
    if((m=/(?:^|\D)(\d\d)(\d\d)(20\d\d)(?!\d)/.exec(v))&&iso(m[3],m[2],m[1]))return iso(m[3],m[2],m[1]);
    if((m=/(\d{1,2})[\s\-_\/.]*(?:de\s+)?([a-záéíóú]{3,10})\.?[\s\-_\/.]*(?:del?\s+)?(\d{4}|\d{2}(?![\d:]))?/i.exec(v))){const k=MES[m[2].slice(0,3).toLowerCase()];
      if(k){if(m[3])return iso(m[3],k,m[1]);
        const h=Date.now(),y=new Date(h).getUTCFullYear();let b='';for(const q of [y-1,y,y+1]){const x=iso(q,k,m[1]);if(x&&(!b||Math.abs(Date.parse(x)-h)<Math.abs(Date.parse(b)-h)))b=x;}return b;}}
    if(/^4\d{4}(\.\d+)?$|^5\d{4}(\.\d+)?$/.test(v))return serie(+v).slice(0,10); /* fecha de Excel sin formato */
    return'';}
  /* -> [«HH:MM», días que se suman] o null */
  function hora(v){
    v=String(v||'').trim();if(!v)return null;let mas=0,m;
    const r=/\s*\(?\+\s?(\d)\s*(?:d[ií]as?|d)?\)?\s*$/i.exec(v);if(r&&!/T\d\d:\d\d/.test(v)){mas=+r[1];v=v.slice(0,r.index);}
    if((m=/(?:^|[^\d:])(\d{1,2})\s?[:h]\s?(\d{2})(?::\d{2})?(?:\.\d+)?\s*(a|p)?(?:\.?\s?m\b)?/i.exec(' '+v))){let h=+m[1];if(m[3]){if(/p/i.test(m[3])&&h<12)h+=12;if(/a/i.test(m[3])&&h===12)h=0;}
      if(h===24&&+m[2]===0){h=0;mas++;}return h<24&&+m[2]<60?[dos(h)+':'+m[2],mas]:null;}
    if((m=/^(\d{1,2})(\d{2})\s*(?:L|HL|LT|Z|UTC)?$/i.exec(v))&&+m[1]<24&&+m[2]<60)return[dos(m[1])+':'+m[2],mas];
    if(/^0?\.\d+$/.test(v))return[serie(+v),mas];
    if(/^[45]\d{4}\.\d+$/.test(v))return[serie(+v).slice(11)||'00:00',mas];
    return null;}

  /* ---------- qué es cada columna ---------- */
  const sinT=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const CAMPOS=[['','No usar'],['fecha','Fecha'],['mov','Llegada, salida o traslado'],['aero','Aerolínea'],['vuelo','Vuelo (o vuelo de salida)'],['vin','Vuelo de llegada'],['mat','Matrícula'],['tipo','Tipo de avión'],['zona','Nacional, internacional o carga'],
    ['fIn','Fecha de llegada'],['llegada','Hora de llegada'],['ldt','Hora de aterrizaje'],['ibt','Entra a la PSN (calzos dentro)'],['fOut','Fecha de salida'],['salida','Hora de salida'],['obt','Sale de la PSN (calzos fuera)'],['tot','Hora de despegue'],['hora','Hora (llegada o salida)'],
    ['psn','PSN'],['psnIn','PSN de llegada'],['psnOut','PSN de salida'],['psnDest','PSN destino del traslado'],['psnOrig','PSN origen del traslado'],['sala','Sala o puerta'],['orig','Ciudad de origen'],['dest','Ciudad de destino'],['lat','Latitud'],['lon','Longitud']];
  /* por palabras, cuando el título no es uno de los de siempre (PER_COLS) */
  function porTitulo(h){
    const t=' '+sinT(h).replace(/[^a-z0-9]+/g,' ').trim()+' ',es=r=>r.test(t);
    const ll=es(/ (llegad\w*|lleg|arr\w*|arribo|entrada|ent|in|inbound|sta|eta|ata|sibt|eibt|aibt|aldt|eldt)( |$)/),sa=es(/ (salid\w*|sal|dep\w*|out|outbound|std|etd|atd|sobt|eobt|aobt|atot|etot|ctot|tobt|partida)( |$)/);
    if(es(/ (latitud|latitude|lat) /))return'lat';if(es(/ (longitud|longitude|lon|lng) /))return'lon';
    if(es(/ (matricula|registro|registration|reg|tail|placa|mat) /))return'mat';
    if(es(/ (psn|stand|parking|posicion|posiciones|bay|puesto|parqueo|pos) /))return es(/ (destino|hacia|nueva|to) /)?'psnDest':es(/ (origen|desde|anterior|from) /)?'psnOrig':ll&&!sa?'psnIn':sa&&!ll?'psnOut':'psn';
    if(es(/ (gate|sala|puerta|muelle) /))return ll&&!sa?'':'sala';
    if(es(/ (aerolinea|airline|operador|operator|carrier|compania|cia|explotador) /))return'aero';
    if(es(/ (aldt|eldt|aterrizaje|touchdown|landing) /))return'ldt';
    if(es(/ (aibt|eibt|sibt|calzos dentro|in block|on block|calzos in|calzos on|blocks on) /))return'ibt';
    if(es(/ (aobt|eobt|sobt|tobt|calzos fuera|off block|calzos out|calzos off|blocks off|pushback) /))return'obt';
    if(es(/ (atot|etot|ctot|despegue|take off|takeoff|airborne) /))return'tot';
    if(es(/ (fecha|date|dia|day) /)&&!es(/ (hora|time) /))return ll&&!sa?'fIn':sa&&!ll?'fOut':'fecha';
    if(es(/ (vuelo|flight|flt|vlo|vuelos|callsign|indicativo) /)&&!es(/ (tipo|clase|type|estado|status) /))return ll&&!sa?'vin':'vuelo';
    if(es(/ (origen|origin|procedencia|from|orig) /))return'orig';if(es(/ (destino|destination|dest|to) /))return'dest';
    if(es(/ (movimiento|mov|sentido|operacion|arr dep|a d) /))return'mov';
    if(es(/ (tipo|type|equipo|equipment|aeronave|aircraft|avion|modelo|a c|ac) /))return'tipo';
    if(es(/ (zona|naturaleza|clase|servicio|sector) /))return'zona';
    if(ll&&!sa)return'llegada';if(sa&&!ll)return'salida';
    if(es(/ (hora|time|itinerario|programada|programado|estimada|estimado|real) /))return'hora';
    return'';}
  function campo(h){const k=perColKey(h);if(!k)return'';
    if(k==='destino')return'dest';if(k==='origen')return'orig';if(k==='aerolinea')return'aero';
    if(k==='operacion'||k==='tipomovimiento')return'mov';
    for(const c in PER_COLS)if(PER_COLS[c].includes(k))return c;
    return porTitulo(h);}
  /* real antes que estimada, y estimada antes que programada */
  const rango=h=>{const t=' '+sinT(h).replace(/[^a-z0-9]+/g,' ')+' ';return/ (real|actual|ata|atd|aibt|aobt|aldt|atot|efectiva) /.test(t)?0:/ (estimad\w*|eta|etd|eibt|eobt|eldt|etot|ctot|tobt) /.test(t)?1:2;};
  const RMOV=/^(a|d|t|arr\w*|dep\w*|lleg\w*|sal\w*|in|out|tow\w*|remol\w*|trasl\w*|arribo\w*|desp\w*|aterr\w*|entrada\w*|inbound|outbound)$/;
  const mayor=(L,fn)=>{const v=L.filter(x=>x!=null&&x!=='').slice(0,300);return v.length>0&&v.filter(fn).length>=v.length*.6;};
  const esPsn=v=>!!P[String(v).toUpperCase().replace(/^PSN\s*/,'').replace(/\s/g,'')];
  const firma=cab=>cab.map(perColKey).join('|');
  function tabla(f,o){
    o=o||{};let hi=-1,mejor=0;
    for(let i=0;i<Math.min(25,f.length-1);i++){
      const n=f[i].filter(x=>x&&!/^\d/.test(x)&&campo(x)).length,p=n+(n&&n===f[i].filter(Boolean).length?.5:0);if(p>mejor){mejor=p;hi=i;}}
    if(mejor<2)return null;
    /* títulos en dos filas: «LLEGADA | | SALIDA» encima de «Vuelo | Hora | Vuelo | Hora» */
    let cab=f[hi].slice(),rep=cab.filter(Boolean).map(perColKey);rep=new Set(rep).size<rep.length;
    if(rep&&hi>0){let g='';const arr=f[hi-1];cab=cab.map((h,i)=>{if(arr[i])g=arr[i];return h&&g?g+' '+h:h||arr[i]||'';});}
    const datos=f.slice(hi+1).filter(r=>r.some(x=>x));const col=i=>datos.map(r=>r[i]);
    const g=o.guardado&&o.guardado[firma(cab)];
    const cam=cab.map((h,i)=>{if(g)return g[i]||'';
      if(!h)return'';let c=campo(h);const V=col(i);
      if((c==='dest'||c==='orig')&&mayor(V,esPsn)&&V.some(Boolean))c=c==='dest'?'psnDest':'psnOrig';
      if(/^psn(In|Out)?$/.test(c)&&V.some(Boolean)&&!V.some(esPsn))c='';
      if(c==='psnDest'&&!mayor(V,esPsn))c='dest';if(c==='psnOrig'&&!mayor(V,esPsn))c='orig';
      if(['tipo','zona','hora','aero','mov','llegada','salida'].includes(c)&&mayor(V,x=>RMOV.test(sinT(x))))c='mov';else if(c==='mov')c=mayor(V,x=>/nac|int|carg|dom/.test(sinT(x)))?'zona':'';
      if(['llegada','salida','hora'].includes(c)&&!V.some(x=>hora(x)))c=V.some(x=>fecha(x)||fecha(x,true))?(c==='hora'?'fecha':c==='llegada'?'fIn':'fOut'):mayor(V,x=>/^[A-Z0-9]{2,3}\s?\d{1,4}[A-Z]?$/i.test(x))?(c==='llegada'?'vin':'vuelo'):'';
      if(c==='fecha'&&!V.some(x=>fecha(x)||fecha(x,true)))c='';
      return c;});
    if(!g){ /* solo una columna de cada cosa; las horas repetidas se quedan (se escoge la mejor en cada fila) */
      const vis={};cam.forEach((c,i)=>{if(!c||['llegada','salida','ldt','ibt','obt','tot','hora'].includes(c))return;const n=col(i).filter(Boolean).length;if(vis[c]!==undefined){if(n>vis[c][1]){cam[vis[c][0]]='';vis[c]=[i,n];}else cam[i]='';}else vis[c]=[i,n];});}
    /* pistas de los títulos, la hoja y el nombre del archivo */
    const alto=f.slice(0,hi).flat().filter(Boolean).join(' '),pista=[alto,o.hoja||'',(o.nombre||'').replace(/\.\w+$/,'').replace(/_/g,' ')];
    let fe='';for(const p of pista)if(p&&(fe=fecha(p)))break;
    let mov='';if(!cam.includes('mov')){for(const p of pista){const t=sinT(p),a=/llegad|arriv|arrib/.test(t),d=/salid|depart/.test(t);if(a!==d){mov=a?'A':'D';break;}}
      if(!mov&&cam.includes('dest')!==cam.includes('orig'))mov=cam.includes('dest')?'D':'A';}
    const utc=/\b(utc|gmt|zulu)\b|\(z\)/i.test(cab.join(' ')+' '+alto);
    return{cab,datos,cam,fecha:fe,mov,utc,fila0:hi+2};}
  const tieneF=T=>['fecha','fIn','fOut'].some(c=>T.cam.includes(c))||T.cam.some((c,i)=>['llegada','salida','hora','ibt','obt','ldt','tot'].includes(c)&&T.datos.slice(0,40).some(r=>fecha(r[i])||fecha(r[i],true)));
  /* ¿vuelos con hora, aviones parqueados (una foto) o nada? */
  function clase(T){const h=c=>T.cam.includes(c),t=['llegada','salida','hora','ibt','obt','ldt','tot'].some(h);
    if(h('lat')&&h('lon'))return'aviones';
    if((h('vuelo')||h('vin')||h('mat'))&&t)return'vuelos';
    if((h('vuelo')||h('vin')||h('mat'))&&(h('psn')||h('psnIn')))return'aviones';return'';}
  const AEN={};
  function aero(v){v=String(v||'').trim().toUpperCase();if(/^[A-Z0-9]{2}$/.test(v)||/^[A-Z]{3}$/.test(v))return v;
    if(AEN[v]===undefined){const s=sinT(v),A=typeof AL!=='undefined'?AL:{};AEN[v]=s.length>3&&Object.keys(A).find(k=>{const n=sinT(A[k].name||'');return n&&(n===s||n.startsWith(s)||s.startsWith(n));})||'';}return AEN[v];}
  function vuelos(T,o){
    o=o||{};const out=[],malas=[],sinPsn=new Set(),ix=c=>T.cam.map((x,i)=>x===c?i:-1).filter(i=>i>=0).sort((a,b)=>rango(T.cab[a])-rango(T.cab[b])),I={};
    for(const [c] of CAMPOS)if(c)I[c]=ix(c);
    const fc=[...I.fecha,...I.fIn,...I.fOut,...I.llegada,...I.salida,...I.hora,...I.ibt,...I.obt,...I.ldt,...I.tot];
    let m2=0,d2=0;for(const r of T.datos)for(const i of fc){const m=/(?:^|\D)(\d{1,2})[-\/.](\d{1,2})[-\/.]\d{2,4}/.exec(r[i]||'');if(m){if(+m[2]>12)m2++;if(+m[1]>12)d2++;}}
    const mdy=m2>d2;let ultF='';
    T.datos.forEach((r,n)=>{
      const G=c=>{for(const i of I[c])if(r[i])return r[i];return'';};
      const f0=fecha(G('fecha'),mdy)||(I.fecha.length&&!G('fecha')?ultF:'')||o.fecha||T.fecha||'';if(G('fecha'))ultF=f0;
      const F={fIn:fecha(G('fIn'),mdy)||f0,fOut:fecha(G('fOut'),mdy)||f0};
      /* cada hora queda con su fecha completa */
      const pon=(c,f)=>{for(const i of I[c]){const h=hora(r[i]);if(!h)continue;let d=fecha(r[i],mdy)||f;if(!d)return'';if(h[1])d=new Date(Date.parse(d)+h[1]*864e5).toISOString().slice(0,10);return d+' '+h[0];}return'';};
      const x={fecha:f0||F.fIn||F.fOut,movimiento:G('mov')||{A:'llegada',D:'salida'}[T.mov]||'',matricula:G('mat').replace(/^N\/?A$|^-+$/i,''),tipo:G('tipo'),zona:G('zona'),sala:G('sala').replace(/^(sala|puerta|gate)\s*/i,''),
        llegada:pon('llegada',F.fIn),aterrizaje:pon('ldt',F.fIn),calzosdentro:pon('ibt',F.fIn),salida:pon('salida',F.fOut),calzosfuera:pon('obt',F.fOut),despegue:pon('tot',F.fOut),hora:pon('hora',f0)};
      const al=aero(G('aero')),V=v=>{v=String(v||'').toUpperCase().split(/[\/,;]/)[0].replace(/[\s.\-]+/g,' ').trim();return/^\d{1,4}[A-Z]?$/.test(v)&&al?al+' '+v:v;};
      x.vuelo=V(G('vuelo'));x.vuelollegada=V(G('vin'));
      /* «AV 9301/9302»: llega con uno y sale con el otro */
      const dv=/^([A-Z0-9]{2,3}?)\s?(\d{1,4})\s?[\/\-]\s?(?:[A-Z0-9]{2,3}\s?)?(\d{1,4})$/.exec(G('vuelo').toUpperCase().trim());
      if(dv&&!x.vuelollegada&&(x.llegada||x.calzosdentro)&&(x.salida||x.calzosfuera)){x.vuelollegada=dv[1]+' '+dv[2];x.vuelo=dv[1]+' '+dv[3];}
      for(const c of ['psn','psnIn','psnOut','psnDest','psnOrig']){const v=G(c).toUpperCase().replace(/^PSN\s*/,'').replace(/\s/g,'').replace(/^([A-Z]?)0+(?=\d)/,'$1');if(!v||/^-+$|^N\/?A$/.test(v))continue;
        if(P[v])x[{psn:'psn',psnIn:'psnllegada',psnOut:'psnsalida',psnDest:'psndestino',psnOrig:'psnorigen'}[c]]=v;else sinPsn.add(v);}
      /* fechas separadas no hacen falta corregirlas; si solo hay una y la llegada es «mayor», es de la noche anterior (perNormVuelo) */
      let y=null;try{y=perNormVuelo(x);}catch(e){}
      if(!y){if(r.filter(Boolean).length>1)malas.push(T.fila0+n);return;}
      if(y.tt==null&&y.ti&&y.to&&y.to-y.ti>30*86400){malas.push(T.fila0+n);return;}
      if(o.utc!==undefined?o.utc:T.utc){for(const k of ['ti','to','ld','tk','tt'])if(y[k])y[k]-=18000;y.f=perISO(y.tt||y.to||y.ti);}
      const cd=G('dest')||'',co=G('orig')||'';if(cd&&y.k!=='A')y.ds=cd.slice(0,40);if(co&&y.k!=='D')y.og=co.slice(0,40);
      out.push(y);});
    return{filas:out,malas,sinPsn:[...sinPsn]};}
  /* objetos de un JSON -> misma tabla */
  function deJson(j){let L=Array.isArray(j)?j:null;if(!L&&j&&typeof j==='object')for(const k of ['vuelos','salidas','flights','movimientos','plan','filas','data','aeronaves','aircraft','ac'])if(Array.isArray(j[k])){L=j[k];break;}
    if(!L||!L.length||typeof L[0]!=='object')return null;const cab=[...new Set(L.slice(0,200).flatMap(o=>Object.keys(o||{})))];
    return[cab].concat(L.map(o=>cab.map(k=>o&&o[k]!=null&&typeof o[k]!=='object'?String(o[k]).trim():'')));}
  return{abre,deTexto,deJson,tabla,clase,vuelos,tieneF,firma,CAMPOS,fecha,hora,campo};
})();
