/* ===================== v133: NOTAM (datos y lectura del texto) =====================
   Va en todas las páginas para que otras secciones puedan preguntar qué está cerrado:
     NOTAM.calles(t0,t1) -> [{ref,efecto:'cerrada'|'limitada',max,tramo,num,texto,ini,fin}]  (t en segundos;
                               max = categoría mayor que puede usarla, '' si está cerrada, null si el límite es otro;
                               tramo = [desde,hasta] o null si es toda la calle)
     NOTAM.spots(t0,t1)  -> lo mismo con spots;  NOTAM.pistas(t0,t1) -> lo mismo con pistas (ref «14R/32L»);  NOTAM.psns(t0,t1) -> con PSN
     Un extremo del tramo que es una PSN va solo con su número («11»).
   - data/notam.json: última lista leída (con la fecha en que la fuente la actualizó).
   - psn_v133_notam {modo:'suma'|'solo',ts,fuente,lista}: lo que cargó el usuario (PDF o texto pegado).
   - psn_v133_notam_ubi {num:[[tipo,id]…]}: ubicación puesta a mano por el usuario.
   - psn_v133_notam_hist {t:{num:NOTAM},c:[{ts,f,m,l:[num…]}]}: cada consulta que hizo el usuario (qué lista había);
     cada texto se guarda una sola vez.  Un día pasado se analiza con la lista que había ese día (deDia).
   Las horas del NOTAM vienen en UTC; aquí todo queda en segundos y se muestra en hora de Bogotá. */
var NOTAM=(function(){
  const EMBN=/*@notam@*/;
  const KR='psn_v144_notam_rob',KL='psn_v133_notam',KU='psn_v133_notam_ubi',KH='psn_v133_notam_hist',MAXH=400;
  const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')||d;}catch(e){return d;}};
  /* v144: lo último que dejó el robot diario (rama «notam») queda guardado para todas las páginas */
  {const r=lee(KR,null);if(r&&Array.isArray(r.lista)&&r.lista.length&&Date.parse(r.consulta)>Date.parse(EMBN.consulta))Object.assign(EMBN,r);}
  /* ---------- fechas ---------- */
  function fecha(s){ /* 2610180000 o 2026-10-18 00:00 */
    s=String(s||'').trim();let m=/^(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)/.exec(s);
    if(m)m=[0,2000+ +m[1],+m[2],+m[3],+m[4],+m[5]];else{m=/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):?(\d\d)/.exec(s);if(m)m=m.map(Number);}
    if(!m||m[2]<1||m[2]>12||m[3]<1||m[3]>31||m[4]>24||m[5]>59)return null;
    return Date.UTC(m[1],m[2]-1,m[3],m[4],m[5])/1000;
  }
  /* ---------- horario del campo D) en UTC ---------- */
  const DS={SUN:0,DOM:0,MON:1,LUN:1,TUE:2,MAR:2,WED:3,MIE:3,THU:4,JUE:4,FRI:5,VIE:5,SAT:6,SAB:6};
  const MS={JAN:0,ENE:0,FEB:1,APR:3,ABR:3,MAY:4,JUN:5,JUL:6,AUG:7,AGO:7,SEP:8,OCT:9,NOV:10,DEC:11,DIC:11};
  /* devuelve [{dias:fn|null,h:[[ini,fin]…]}] o null si no se entiende */
  function horario(d){
    let s=String(d||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[,;:.]/g,' ').replace(/\s*-\s*/g,'-').replace(/\s+(?:TO|A|AL|HASTA)\s+(?=\d|[A-Z]{3}\b)/g,'-').replace(/\b(DLY|DAILY|DIARIO|DIARIAMENTE|TODOS LOS DIAS|BTN|ENTRE|UTC)\b/g,' ').replace(/\s+/g,' ').trim();
    if(!s||s==='H24')return[];
    const T=s.split(' '),o=[];let ds=[],hs=[],mes=null;
    const cierra=()=>{if(hs.length){o.push({ds,h:hs});ds=[];hs=[];}};
    for(const t of T){let m;
      if((m=/^(\d{4})-(\d{4})$/.exec(t))){const a=+t.slice(0,2)*60+ +t.slice(2,4),b=+t.slice(5,7)*60+ +t.slice(7,9);if(a>1440||b>1440)return null;hs.push([a,b]);}
      else if(t==='H24'){hs.push([0,1440]);}
      else if(t in DS&&!(t==='MAR'&&mes===null&&/\bMAR \d{1,2}\b/.test(s))){cierra();ds.push({s:[DS[t],DS[t]]});}
      else if((m=/^([A-Z]{3})-([A-Z]{3})$/.exec(t))&&m[1] in DS&&m[2] in DS){cierra();ds.push({s:[DS[m[1]],DS[m[2]]]});}
      else if(t in MS||t==='MAR'){cierra();mes=t==='MAR'?2:MS[t];}
      else if((m=/^(\d{1,2})(?:-(\d{1,2}))?$/.exec(t))&&mes!==null&&+m[1]>=1&&+m[1]<=31&&+(m[2]||1)<=31){cierra();ds.push({m:mes,d:[+m[1],+(m[2]||m[1])]});}
      else return null;
    }
    if(!hs.length)return null;
    cierra();return o;
  }
  const diaVa=(ds,f)=>!ds.length||ds.some(x=>x.s?(x.s[0]<=x.s[1]?f.getUTCDay()>=x.s[0]&&f.getUTCDay()<=x.s[1]:f.getUTCDay()>=x.s[0]||f.getUTCDay()<=x.s[1]):f.getUTCMonth()===x.m&&f.getUTCDate()>=x.d[0]&&f.getUTCDate()<=x.d[1]);
  /* ratos en que el NOTAM está activo entre t0 y t1 */
  function ratos(n,t0,t1){
    const a=Math.max(t0,n.ini),b=Math.min(t1,n.fin);if(b<=a)return[];
    if(!n.hor||!n.hor.length)return[[a,b]];
    const o=[];
    for(let d=Math.floor(a/86400)*86400-86400;d<b;d+=86400){const f=new Date(d*1000);
      for(const g of n.hor)if(diaVa(g.ds,f))for(const [x,y] of g.h){const i=Math.max(a,d+x*60),e=Math.min(b,d+(y<=x?y+1440:y)*60);if(e>i)o.push([i,e]);}}
    o.sort((p,q)=>p[0]-q[0]);
    const r=[];for(const x of o){const u=r[r.length-1];if(u&&x[0]<=u[1])u[1]=Math.max(u[1],x[1]);else r.push(x);}
    return r;
  }
  /* ---------- qué dice el texto ---------- */
  const refs=()=>new Set(TAXI.map(t=>t.ref||((/^Rodaje (\S+)$/.exec(t.name||'')||[])[1])).filter(Boolean));
  const SP=()=>new Set(GEO.spots.map(s=>s.id));
  const plano=s=>String(s||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
  function efecto(t){
    if(/\b(CLSD|CLOSED|CERRAD[AO]S?|CIERRE|NOT AVBL|NO DISPONIBLES?|NO DISP|SUSPENDID[AO]S?|PROHIBID[AO]S?|PROHIBITED)\b/.test(t))return'cerrada';
    if(/\b(LTD|LIMITED|LIMITAD[AO]S?|RESTRICTED TO|RESTRINGID[AO]S? A|RESTRICCION(?:ES)?|SOLO PARA|ONLY FOR|O\/R|ON REQUEST|A SOLICITUD)\b/.test(t))return'limitada';
    if(/(\bU\/S\b|\bUNSERVICEABLE\b|\bFUERA DE SERVICIO\b|\bF\/S\b|\bINOP\b)/.test(t))return'fuera';
    if(/(\bWIP\b|\bWORK IN PROGRESS\b|\bOBRAS?\b|\bTRABAJOS\b|\bMAINT\b|\bMANTENIMIENTO\b|\bCESPED\b|\bGRASS CUTTING\b|\bMOWING\b)/.test(t))return'obra';
    return'aviso';
  }
  const AYU=/\b(ILS|LOC|GP|GLIDE|PAPI|VASIS|ALS|LGT|LGTS|LIGHTS?|LUCES|LUZ|ILUMINACION|RVR|DME|VOR|DVOR|NDB|RADAR|ANEMOMETRO|WDI)\b/;
  /* lista de nombres a partir de i: «B15 Y TWY B16», «45-48», «1A, 2 Y 4» */
  function nombres(t,i,clave,uno){
    const o=[];let r=t.slice(i),pri=true;
    for(;;){
      const m=(pri?new RegExp('^\\s*(?:NR\\.?|NO\\.?|N\\u00ba)?\\s*('+uno+')\\b'):new RegExp('^\\s*(,|/|&|\\+|-|THRU|TIL|AL|TO|Y|E|AND|O|OR)\\s*(?:(?:Y|E|AND)\\s+)?(?:(?:'+clave+')\\s+)?('+uno+')\\b')).exec(r);
      if(!m)break;
      o.push(pri?['',m[1]]:[m[1],m[2]]);i+=m[0].length;r=r.slice(m[0].length);pri=false;
    }
    return{o,i};
  }
  const RANGO=/^(-|THRU|TIL|AL|TO)$/;
  /* «BTN TWY P Y PSN PRKG ACFT 11»: cada extremo es una calle, una pista o una PSN (la PSN queda como número) */
  const EXT='(?:(?:LA|LAS|EL)\\s+)?(?:(?:PSNS?|STANDS?|POSICION)\\s+(?:(?:PRKG|ACFT|DE ESTACIONAMIENTO)\\s+)*([A-Z]?\\d{1,3}[A-Z]?)|(?:(?:TWYS?|RWYS?|PISTAS?|CALLES?|INT)\\s+)?([A-Z]{1,2}\\d{0,2}|\\d\\d[LR](?:\\/\\d\\d[LR])?))';
  const TRAMO=new RegExp('^(?:(?!\\b(?:TWYS?|RWYS?|SPOTS?)\\b)[^,.;]){0,40}?\\s(?:BTN|BETWEEN|ENTRE|DESDE|FROM)\\s+'+EXT+'\\s+(?:AND|Y|E|HASTA|TO|TIL)\\s+'+EXT+'\\b');
  function lee1(t){ /* texto plano -> elementos [{t,id,tramo,ok,rol}] */
    const el=[],R=refs(),S0=SP(),pon=(tp,id,x)=>{if(!el.some(e=>e.t===tp&&e.id===id))el.push(Object.assign({t:tp,id},x));};
    const KT='TWYS?|TAXIWAYS?|CALLES? DE RODAJE|RODAJES?',KP='PSNS?(?: PRKG)?(?: ACFT)?|STANDS?|ACFT STANDS?|PRKG STANDS?|POSICION(?:ES)?(?: DE ESTACIONAMIENTO)?|PUESTOS? DE ESTACIONAMIENTO|GATES?',KS='SPOTS?';
    let q;
    /* calles: el tramo («BTN TWY D AND TWY B») y las excepciones se apartan para no tomarlas como cerradas */
    let tx=t;
    const re=new RegExp('\\b('+KT+')\\s+','g');
    const muda=(a,b)=>{tx=tx.slice(0,a)+' '.repeat(b-a)+tx.slice(b);};
    const EXC=/\b(?:EXC|EXCEPT|EXCEPTO|SALVO|XNG|CROSSING|CRUCE CON|INTERSECTION WITH|INTERSECCION CON|VIA|POR LA|USE|USAR|USING)\b[^,.;]*/g;
    let exc=[];while((q=EXC.exec(t))){exc.push(q[0].trim());muda(q.index,q.index+q[0].length);}
    let p;while((p=re.exec(tx))){
      const L=nombres(tx,p.index+p[0].length,KT,'[A-Z]{1,2}\\d{0,2}');if(!L.o.length)continue;
      const T=TRAMO.exec(tx.slice(L.i));
      const tr=T?[T[1]||T[2],T[3]||T[4]]:null;let ant=null;
      for(const [sep,id] of L.o){
        if(!R.has(id)&&!/\d/.test(id))continue;
        const a=/^([A-Z]+)(\d+)$/.exec(ant||''),b=/^([A-Z]+)(\d+)$/.exec(id);
        if(RANGO.test(sep)&&a&&b&&a[1]===b[1])for(let k=+a[2]+1;k<+b[2];k++)pon('calle',a[1]+k,{ok:R.has(a[1]+k)});
        pon('calle',id,{tramo:tr,ok:R.has(id)});ant=id;
      }
      re.lastIndex=T?L.i+T[0].length:L.i;
      if(T)muda(L.i,L.i+T[0].length);
    }
    const rs=new RegExp('\\b('+KS+')\\s+','g');
    while((p=rs.exec(tx))){const L=nombres(tx,p.index+p[0].length,KS,'\\d{1,2}[A-C]?');
      const solo=/\b(ONLY|SOLO|SOLAMENTE|UNICAMENTE|EXCLUSIVAMENTE)\s+(?:(?:ON|EN|IN|AT|DESDE|FROM)\s+)?(?:(?:EL|LOS|THE)\s+)?$/.test(tx.slice(0,p.index));
      let ant=null;for(const [sep,id] of L.o){if(RANGO.test(sep)&&/^\d+$/.test(ant||'')&&/^\d+$/.test(id))for(let k=+ant+1;k<+id;k++)if(S0.has(''+k))pon('spot',''+k,{ok:true});
        pon('spot',id,{ok:S0.has(id),rol:solo?'permitido':''});ant=id;}}
    const rp=new RegExp('\\b('+KP+')\\s+','g');
    while((p=rp.exec(tx))){const L=nombres(tx,p.index+p[0].length,KP,'[A-Z]?\\d{1,3}[A-Z]?');let ant=null;
      for(const [sep,id] of L.o){const a=/^([A-Z]?)(\d+)$/.exec(ant||''),b=/^([A-Z]?)(\d+)$/.exec(id);
        if(RANGO.test(sep)&&a&&b&&(a[1]===b[1]||!b[1]))for(let k=+a[2]+1;k<+b[2];k++)if(IDS.includes(a[1]+k))pon('psn',a[1]+k,{ok:true});
        const id2=!IDS.includes(id)&&a&&IDS.includes(a[1]+id)?a[1]+id:id;pon('psn',id2,{ok:IDS.includes(id2)});ant=id2;}}
    const ay=AYU.test(t);
    const rr=/\b(?:RWYS?|PISTAS?)\s+((?:\d\d[LRC]?)(?:\s*(?:\/|,|Y|AND|&)\s*(?:RWY\s+)?\d\d[LRC]?)*)/g;
    while((p=rr.exec(tx)))for(const id of p[1].match(/\d\d[LRC]?/g)){if(ay)pon('ayuda',id,{ok:!!GEO.rw[id]});
      else{const par={'14L':'14L/32R','32R':'14L/32R','14R':'14R/32L','32L':'14R/32L'}[id];pon('pista',par||id,{ok:!!par});}}
    return{el,exc};
  }
  const gms=(s,n)=>{const e=s.split('.')[0];const g=+s.slice(0,n),m=+(s.slice(n,n+2)||0),x=e.length>n+2?+s.slice(n+2):0;return e.length>n+2?g+m/60+x/3600:g+(+s.slice(n)||0)/60;};
  function coord(t){
    const m=/\b(\d{4,6}(?:\.\d+)?)\s*([NS])\s*(\d{5,7}(?:\.\d+)?)\s*([EW])/.exec(t);if(!m)return null;
    const r=/(?:RADIO|RADIUS|RDO)\s*(?:DE\s*|OF\s*)?([\d.]+)\s*(NM|KM|M)\b/.exec(t)||/([\d.]+)\s*(NM|KM|M)\s+(?:RADIO|RADIUS|RDO)\b/.exec(t);
    return[gms(m[1],2)*(m[2]==='S'?-1:1),gms(m[3],3)*(m[4]==='W'?-1:1),r?+r[1]*{NM:1852,KM:1000,M:1}[r[2]]:0];
  }
  const UBI=()=>lee(KU,{});
  function arma(x){
    /* v137: explicación sencilla y correcciones de los NOTAM conocidos, también si el usuario carga el mismo número */
    const k=x.mio?EMBN.lista.find(y=>y.n===x.n):null;if(k)x={...['tit','exp','nota','ll','ef','op'].reduce((o,q)=>(k[q]&&(o[q]=k[q]),o),{}),...x};
    const t=plano(x.e),L=lee1(t),ef=x.ef||efecto(t);
    /* una salida, llegada o carta nombra la pista, pero no la cierra ni la limita */
    const proc=/^(?:AD )?(?:SID|STAR|IAC|PROC|APCH|RNAV|RNP|CARTAS?|ZONA (?:RESTRINGIDA|PROHIBIDA|PELIGROSA)|(?:RESTRICTED|PROHIBITED|DANGER) AREA)\b/.test(t);
    const ini=x.b?fecha(x.b):0,perm=/PERM/i.test(x.c||''),est=/EST/i.test(x.c||''),sinFin=perm||/UFN/i.test(x.c||'');
    const hor=x.d?horario(x.d):[];
    const n={num:x.n,par:x.par||'',ini:ini===null?0:ini,fin:sinFin?Infinity:(fecha(x.c)||Infinity),perm,est,ufn:!perm&&sinFin,sinFecha:!sinFin&&!fecha(x.c),d:x.d||'',hor:hor||[],horNo:!!x.d&&hor===null,
      texto:x.e||'',otro:'',res:!!x.res,nota:x.nota||'',ef,exc:L.exc,b:x.b||'',c:x.c||'',exp:x.exp||'',op:x.op||null,proc,tit:x.tit||'',mio:!!x.mio};
    /* un aviso que solo nombra una pista (cartas, SID) no la afecta */
    n.el=x.op?[]:ef==='aviso'||proc?L.el.filter(e=>e.t!=='pista'&&e.t!=='ayuda'):L.el;
    const ll=x.ll||coord(t);if(ll)n.el.push({t:'punto',id:'',ll,ok:true});
    const cm=/\bCAT(?:EGORIA|EGORY)?\.?\s+([A-F])\b(?:\s*(?:AND|Y|E|O|OR)?\s*(?:BLW|BELOW|INFERIOR(?:ES)?|MENOR(?:ES)?|SMALLER|LOWER))/.exec(t);if(cm)n.cat=cm[1];
    const wm=/\b(?:WINGSPAN|WING SPAN|ENVERGADURA|WS)\b\D{0,24}?([\d.]+)\s*M\b/.exec(t);if(wm)n.env=+wm[1];
    n.motor=/\bENG(?:INE)?S? START|INICIO DE (?:ENG|MOTORES)|ENCENDIDO DE MOTORES|START ?UP\b/.test(t);
    const u=UBI()[x.n]||UBI()[x.par];if(u){n.el=u.map(([a,b])=>({t:a,id:b,ok:true,mano:true}));n.manual=true;}
    n.ubicado=n.el.some(e=>e.ok);
    return n;
  }
  /* ---------- leer una lista pegada o un PDF ya convertido a texto ---------- */
  function conCampos(txt){
    const s=String(txt||'').replace(/\r/g,'\n').replace(/\u00a0/g,' ');
    const NUM=/\b([A-Z])\s?-?\s?(\d{4})\s?[\/-]\s?(?:20)?(\d\d)\b/g,cab=[];let m;
    while((m=NUM.exec(s))){
      const antes=s.slice(Math.max(0,m.index-14),m.index),des=s.slice(NUM.lastIndex,NUM.lastIndex+70);
      if(/(NOTAM[RC]?|RPLC|REF\.?|REEMPLAZA(?: A(?:L)?)?|CANCELA)\s*:?\s*$/i.test(antes)&&!/^\s*NOTAM[NRC]/i.test(des))continue;
      if(/^\s*\)?\s*(NOTAM[NRC]\b|[QAB]\s?\))/i.test(des)||/^[^\n]{0,40}\d{4}-\d\d-\d\d \d\d:\d\d/.test(des)||(/^[^\n]{0,20}\bPERM\b/.test(des)&&!/^\W*(\d{10}\W+)?PERM\b/.test(des))||(/(^|\n)[\s(•*-]*$/.test(antes)&&/\b[ABE]\s?\)/.test(s.slice(NUM.lastIndex,NUM.lastIndex+260))))cab.push([m.index,NUM.lastIndex,m[1]+m[2]+'/'+m[3]]);
    }
    const o=[],fuera=[],malos=[],baja=new Set();
    cab.forEach((c,i)=>{
      const b=s.slice(c[1],i+1<cab.length?cab[i+1][0]:s.length),x={n:c[2]};
      const tp=/^\s*NOTAM([NRC])(?:\s+([A-Z]\s?\d{4}\s?\/\s?\d\d))?/i.exec(b);
      if(tp&&tp[2]&&/[RC]/i.test(tp[1]))baja.add(tp[2].replace(/\s/g,'').toUpperCase());
      if(tp&&/C/i.test(tp[1]))return;
      /* campos en orden: una vez en E) solo pueden seguir F) y G) */
      const F={},re=/(^|[\s(])([QABCDEFG])\s?\)\s*/g;let k,ult='',ini=0;
      while((k=re.exec(b))){const l=k[2];if(l==='Q'?ult:ult&&(ult==='Q'?l==='Q':l<=ult))continue;if(ult)F[ult]=b.slice(ini,k.index);ult=l;ini=re.lastIndex;if(l==='G')break;}
      if(ult)F[ult]=b.slice(ini);
      const lim=v=>(v||'').replace(/\s+/g,' ').trim();
      if(F.E){x.a=lim(F.A);x.b=(lim(F.B).match(/\d{10}/)||[''])[0];const cc=lim(F.C);x.c=(cc.match(/^(?:\d{10}\s*(?:EST)?|PERM|UFN)/i)||[''])[0].toUpperCase();x.d=lim(F.D);
        x.e=F.E.replace(/\n\s*\n[\s\S]*$/,'').replace(/\)\s*$/,z=>(F.E.match(/\(/g)||[]).length<(F.E.match(/\)/g)||[]).length?'':z);x.e=lim(x.e);}
      else{ /* listas de páginas web: «C-4397-26 LTD 2026-10-18 00:00 → 2027-01-10 23:59 UTC …» */
        const f=b.match(/\d{4}-\d\d-\d\d \d\d:\d\d/g)||[];x.b=f[0]||'';x.c=f[1]?f[1]+(/\bEST\b/.test(b.split('\n')[0])?' EST':''):/\bPERM\b/.test(b)?'PERM':'';
        x.e=lim(b.replace(/^[\s\S]*?(?:Decodificar|UTC)\b/,'').replace(/^\W*Decodificar/,''));x.a='';}
      if(!x.e||(!x.b&&!/PERM/.test(x.c))||(x.b&&fecha(x.b)===null)||!x.c){malos.push(x.n);return;}
      if(x.a&&!/SKBO/.test(x.a)&&!/\b(SKBO|EL ?DORADO)\b/i.test(x.e)){fuera.push(x.n);return;}
      delete x.a;if(!x.d)delete x.d;x.mio=1;if(!o.some(y=>y.n===x.n))o.push(x);
    });
    return{lista:o.filter(x=>!baja.has(x.n)),fuera,malos,baja:[...baja]};
  }
  /* v182: listas sin campos A)…E), como el reporte diario («C 5414 | 2612230500 2612230900 TWY E…») y las listas por
     aeropuerto (un renglón con SKxx y debajo sus NOTAM).  Devuelve también act = «última actualización» escrita en la
     lista (segundos) y rep = es un reporte completo. */
  const MES={JAN:1,ENE:1,FEB:2,MAR:3,APR:4,ABR:4,MAY:5,JUN:6,JUL:7,AUG:8,AGO:8,SEP:9,OCT:10,NOV:11,DEC:12,DIC:12},d2=n=>String(n).padStart(2,'0');
  const FE=[[/^(\d{10})(?!\d)/,m=>m[1]],[/^(\d{6})\s(\d{4})(?!\d)/,m=>m[1]+m[2]],[/^20(\d\d)-(\d\d)-(\d\d)[ T](\d\d):?(\d\d)/,m=>m.slice(1,6).join('')],
    [/^(\d\d?)[-\/](\d\d?)[-\/](?:20)?(\d\d)\s+(\d\d):?(\d\d)/,m=>m[3]+d2(m[2])+d2(m[1])+m[4]+m[5]],
    [/^(\d\d?)[ -]?([A-Z]{3})[ -]?(?:20)?(\d\d)\s+(\d\d):?(\d\d)/i,m=>MES[m[2].toUpperCase()]?m[3]+d2(MES[m[2].toUpperCase()])+d2(m[1])+m[4]+m[5]:'']];
  function tomaF(s){for(const [re,f] of FE){const m=re.exec(s);if(m){const v=f(m);if(v&&fecha(v)!==null)return[v,s.slice(m[0].length)];}}return null;}
  function sinCampos(txt,ya){
    const L=String(txt||'').replace(/\r/g,'\n').replace(/\u00a0/g,' ').split('\n'),R={lista:[],fuera:[],malos:[],act:null,rep:false,juntos:false},CO={};
    for(const x of EMBN.lista.concat((lee(KL,null)||{}).lista||[]))for(const n of [x.n,x.par])if(n)CO[n.slice(0,5)]=n;
    let ae=null,cab=false,cur=null,pen='';const otros=new Set();
    const cierra=()=>{if(!cur)return;const x=cur;cur=null;if(ya.has(x.n))return;
      const T=x.e.replace(/\s+/g,' ').trim().split(' ');
      /* horario al comienzo del texto: «0500-1000», «DLY 0500-1000», «MON-FRI 1100-2300» */
      for(let k=Math.min(12,T.length-1);k>0;k--){const h=T.slice(0,k).join(' ');if(/\d{4}-\d{4}$|H24$/.test(h)){const r=horario(h);if(r&&r.length){x.d=h;T.splice(0,k);break;}}}
      x.e=T.join(' ');const a=x.a;delete x.a;
      if(!x.e||!x.c){R.malos.push(x.n);return;}
      if(a&&a!=='SKBO'){R.fuera.push(x.n);return;}
      x.mio=1;if(!R.lista.some(y=>y.n===x.n))R.lista.push(x);};
    for(let i=0;i<L.length;i++){
      const l=L[i],u=l.trim();if(!u)continue;let m;
      if((m=/(?:[UÚ]LTIMA ACTUALIZACI[OÓ]N|LISTA DE NOTAM ACTUALIZADA)\W*(\d\d?)[-\/](\d\d?)[-\/](\d{4})\s+(\d\d?):(\d\d)/i.exec(u))){cierra();R.act=Date.UTC(+m[3],m[2]-1,+m[1],+m[4]+5,+m[5])/1000;R.rep=true;continue;}
      if(/^(INFORME DEL D[IÍ]A|REPORTE DIARIO DE NOTAM)/i.test(u)){cierra();R.rep=true;continue;}
      if(/^(P[AÁ]G(INA)?\b\.?\s*\d|PAGE \d|LISTA DE |NOTAM\s+DESCRIPCI)/i.test(u))continue;
      if((m=/^[\s|•*(-]*([A-Z])\s?-?\s?(\d{4})(?:\s?[\/-]\s?(?:20)?(\d\d))?(?![\d\/])\)?(.*)$/.exec(l))){
        /* las fechas pueden venir en el mismo renglón o en los dos siguientes */
        let r=m[4],j=i,a=null,x=null;
        for(;;){let s=r.replace(/^[\s|:;".,–-]+/,'').replace(/^NOTAM[NR]?(?:\s+[A-Z]\d{4}\/\d\d)?\s*/i,'');const p=/^\(?(SK[A-Z]{2})\)?[\s|:,-]+/.exec(s);if(p){a=p[1];s=s.slice(p[0].length);}
          s=s.replace(/^(?:B\s?\)|DESDE:?|FROM:?|DE:?)\s*/i,'');
          if(/^PERM\b/i.test(s)){x={b:'',c:'PERM',e:s.slice(4)};break;}
          const f=tomaF(s);
          if(f){const t=f[1].replace(/^\s*(?:UTC|Z)\b/,'').replace(/^[\s|\/→–-]*(?:C\s?\)|HASTA:?|TO\b|AL?\b)?\s*/i,''),g=/^(PERM|UFN)\b/i.exec(t)||null,h=g?[g[1].toUpperCase(),t.slice(g[0].length)]:tomaF(t);
            if(h){const es=/^\s*EST\b/.exec(h[1]);x={b:f[0],c:h[0]+(es?' EST':''),e:es?h[1].slice(es[0].length):h[1]};break;}
            if(t.trim()){x={b:f[0],c:'',e:t};break;}}
          else if(s.trim())break;
          if(j-i>=2||j+1>=L.length)break;j++;r+=' '+L[j];}
        if(x){cierra();const k=m[1]+m[2],hoy=new Date().getUTCFullYear()%100;
          cur={n:m[3]?k+'/'+m[3]:CO[k]||k+'/'+d2(Math.min(x.b?+x.b.slice(0,2):hoy,hoy)),b:x.b,c:x.c,e:x.e.replace(/^\s*(?:UTC|Z)\b/,'').replace(/^[\s|]+/,'')+' ',a:a||ae};pen='';i=j;continue;}
        if(m[3]&&(!m[4].trim()||(R.rep&&/^\s+[A-ZÁÉÍÓÚ0-9].*[a-záéíóú]{3}/.test(m[4])))){cierra();pen=m[1]+m[2]+'/'+m[3];continue;}}
      /* reporte detallado en PDF: el número va al comienzo de la fila y el texto original en la última columna */
      if(R.rep&&pen&&/^(\d{10}\s+(\d{10}|PERM)|PERM)\b/.test(u)){L[i--]=pen+' '+u;pen='';continue;}
      if(R.rep&&/^[A-ZÁÉÍÓÚ][a-záéíóú].*\(\d+\)$/.test(u)){cierra();continue;}
      if(R.rep&&/^(Horas en hora (?:local )?de Bogot|\d\d:\d\d a |Todo el d[ií]a|Todav[ií]a no|Desde \d|Permanente|Sin (cierre|horario|efecto)|Reporte diario|Ya )/.test(u)){cierra();continue;}
      /* renglón que nombra el aeropuerto de los que siguen */
      const sk=/^\W*(?:A\s?\)|AD|AERODROMO|AER[OÓ]DROMO|AEROPUERTO)?\W*(SK[A-Z]{2})\b(?!\s+(?:GEN|AD \d|ENR|SE |SID|STAR))/.exec(u)||(/\bELEV\b|\d{4,6}(?:\.\d+)?[NS]\s?\/?\d{5,7}(?:\.\d+)?[WE]/.test(u)&&/\b(SK[A-Z]{2})\b/.exec(u))||/^[^\d.,]{3,60}\((SK[A-Z]{2})\)\s*$/.exec(u);
      if(sk){cierra();ae=sk[1];cab=true;if(ae!=='SKBO')otros.add(ae);continue;}
      if(/\bELEV\b/.test(u)&&/\d{4,6}[NS]/.test(u)){cierra();ae=/EL ?DORADO/i.test(u)?'SKBO':'otro';cab=true;continue;}
      if(cur)cur.e+=u+' ';}
    cierra();
    /* lista nacional en la que no se ve de qué aeropuerto es cada uno: mejor no tomarla que mezclarla */
    if(!cab){const o=new Set((String(txt).match(/\bSK[A-Z]{2}\b/g)||[]).filter(x=>x!=='SKBO'));if(o.size>3||R.lista.length>80){R.juntos=true;R.lista=[];}}
    return R;}
  function lista(txt){
    const r=conCampos(txt),q=sinCampos(txt,new Set([...r.lista.map(x=>x.n),...r.fuera,...r.baja])),n=new Set(q.lista.map(x=>x.n).concat(q.fuera));
    return{lista:r.lista.concat(q.lista),fuera:r.fuera.concat(q.fuera),malos:[...new Set(r.malos.filter(x=>!n.has(x)).concat(q.malos))],baja:r.baja,act:q.act,rep:q.rep,juntos:q.juntos};}
  /* una hoja de Excel (filas de celdas) como texto que lista() entiende */
  const deHoja=f=>f.map(c=>{c=c.map(x=>String(x==null?'':x));const i=c.findIndex(x=>x.trim());if(i>=0&&/^\s*[A-Z]\s?-?\s?\d{4}(\s?\/\s?\d\d)?\s*$/.test(c[i])){const t=c.slice(i+1).find(x=>/^\s*(\d{10}|PERM)\b[\s\S]*[A-Z]{3}/.test(x));if(t)return c[i].trim()+' '+t.replace(/\s+/g,' ');}return c.filter(x=>x.trim()).join(' ');}).join('\n');
  /* cuándo se hizo un PDF (segundos; 0 si no lo dice): sirve de fecha de la lista si el texto no la trae */
  function hechoPdf(b){
    const m=/\/(?:ModDate|CreationDate)\s*\(D:(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(?:\d\d)?(?:([+-])(\d\d)'?(\d\d)?)?/.exec(new TextDecoder('latin1').decode(b));if(!m)return 0;
    const t=Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5])/1000-(m[6]?(m[6]==='-'?-1:1)*(m[7]*3600+(m[8]||0)*60):0);return t<=Date.now()/1000+3600?t:0;}
  /* cualquier archivo que cargue el usuario -> {txt, pdf, hecho} */
  async function deArchivo(f){
    const c=new Uint8Array(await f.slice(0,8).arrayBuffer());
    if(/\.pdf$/i.test(f.name)||(c[0]===37&&c[1]===80)){const B=await f.arrayBuffer(),t=await PDFTXT.pdfTexto(B);if(!t.trim())throw Error('es una imagen, sin texto que se pueda leer');
      return{txt:t,pdf:true,hecho:hechoPdf(B)};}
    if(/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|gif)$/i.test(f.name))throw Error('es una foto: de una imagen no se puede sacar el texto. Usa el PDF o el Excel, o pega el texto');
    const a=await ARCH.abre(f),h=(a.hojas||[]).map(h=>deHoja(h.f)).join('\n\n'),t=a.txt||'';
    return{txt:h&&(!t||lista(h).lista.length>lista(t).lista.length)?h:t||new TextDecoder().decode(await f.arrayBuffer())};}
  /* ---------- la lista vigente, con las versiones en inglés y español juntas ---------- */
  let G=null,VIS=null; /* VIS: consulta pasada que se está viendo */
  const hist=()=>{const h=lee(KH,null);return h&&h.t&&Array.isArray(h.c)?h:{t:{},c:[]};};
  const deCon=ts=>{const h=hist(),c=h.c.find(x=>x.ts===ts);return c?c.l.map(n=>h.t[n]).filter(Boolean):null;};
  /* la última consulta hecha ese mismo día; null si no hay (entonces se usa la lista actual) */
  const deDia=fin=>{const c=hist().c.filter(x=>x.ts<fin&&x.ts>=fin-86400).pop();return c?c.ts:null;};
  function vista(ts){if(ts===VIS)return;VIS=ts;G=null;}
  /* v182: lo que cargó el usuario manda siempre, hasta que lo quite (pedido suyo); si se publica una lista posterior solo se avisa */
  const mia=()=>lee(KL,null),nueva=()=>{const u=mia();return!!(u&&EMBN.robot&&!EMBN.fallo&&Date.parse(EMBN.consulta)/1000>u.ts);};
  function crudos(){const v=VIS&&deCon(VIS);if(v)return v;const u=mia();if(!u||!Array.isArray(u.lista))return EMBN.lista;if(u.modo==='solo')return u.lista;
    const n=new Set(u.lista.map(x=>x.n).concat(u.baja||[]));/* si se va una versión (español o inglés), se va la pareja */
    const pa=x=>x.par||(EMBN.lista.find(y=>y.par===x.n)||{}).n;return u.lista.concat(EMBN.lista.filter(x=>!n.has(x.n)&&!n.has(pa(x))));}
  function todos(){
    if(G)return G;
    const A=crudos().map(arma),o=[],por={};
    const llave=n=>n.el.length&&n.ini?[n.ini,n.fin,n.ef,n.d,n.el.map(e=>e.t+e.id).sort().join()].join('|'):n.num;
    const pares={};A.forEach(n=>{if(n.par)pares[n.par]=n;});
    for(const n of A.sort((a,b)=>(b.num[0]==='C')-(a.num[0]==='C'))){ /* primero la serie en español */
      const g=pares[n.num]&&pares[n.num]!==n?por['#'+pares[n.num].num]:por[llave(n)];
      if(g&&g.num[0]!==n.num[0]){g.nums.push(n.num);g.otro=n.texto;continue;}
      n.nums=[n.num];por[llave(n)]=por['#'+n.num]=n;o.push(n);
    }
    return G=o;
  }
  const estado=()=>({emb:EMBN,mio:mia()});
  /* v183: qué cambió frente a la lista que se estaba usando */
  function compara(antes,l,modo,baja){
    const ll=t=>String(t||'').toUpperCase().replace(/[^A-Z0-9]/g,''),A={},N=new Set(l.map(x=>x.n)),t=Date.now()/1000,u=mia(),c=x=>String(x.e||'').replace(/\s+/g,' ').slice(0,110);
    antes.forEach(x=>{A[x.n]=x;});const nu=[],ca=[],no=[];let ig=0;
    for(const x of l){const v=A[x.n];if(!v){nu.push([x.n,c(x)]);continue;}
      const k=[ll(v.b)!==ll(x.b)&&(v.b||x.b)&&v.c!=='PERM'||ll(v.c)!==ll(x.c)?'vigencia':'',ll(v.d)!==ll(x.d)?'horario':'',ll(v.e)!==ll(x.e)?'texto':''].filter(Boolean);if(k.length)ca.push([x.n,k.join(' y '),c(x)]);else ig++;}
    if(modo==='solo')for(const x of antes)if(!N.has(x.n)&&!N.has(x.par)&&!l.some(y=>y.par===x.n))no.push([x.n,!/PERM|UFN/.test(x.c)&&fecha(x.c)<=t?'ya venció':'no viene en tu archivo',c(x)]);
    return{f:u?u.fuente:EMBN.robot?'la lista bajada de la Aerocivil':'la lista que trae la aplicación',mio:u?1:0,ts:u?u.ts:null,act:u?u.act||null:Date.parse(EMBN.act||EMBN.consulta)/1000||null,n:antes.length,nu,ca,no,ig};}
  function guarda(l,modo,fuente,baja,act,adeq){
    VIS=null;const antes=crudos(),l0=l,m0=modo;
    /* si el texto es el mismo, se conservan las explicaciones escritas a mano */
    const ll=t=>String(t).toUpperCase().replace(/[^A-Z0-9]/g,''),V={};for(const x of EMBN.lista)V[x.n]=x;
    l=l.map(x=>{const v=V[x.n];if(!v)return x;x={...x};if(v.par)x.par=v.par;if(ll(v.e)===ll(x.e))for(const k of ['tit','exp','ef','op','nota','ll'])if(v[k]!==undefined&&x[k]===undefined)x[k]=v[k];return x;});
    let u=mia();
    if(modo==='suma'&&u&&u.lista){const n=new Set(l.map(x=>x.n).concat(baja||[]));l=l.concat(u.lista.filter(x=>!n.has(x.n)));baja=(baja||[]).concat(u.baja||[]);if(u.modo==='solo')modo='solo';}
    const cmp=compara(antes,l0,m0,baja);
    localStorage.setItem(KL,JSON.stringify({modo,ts:Math.floor(Date.now()/1000),fuente,lista:l,baja:baja||[],...(act?{act}:{}),...(act&&adeq?{adeq}:{}),cmp}));G=null;VIS=null;
    /* la consulta queda en el historial; si el navegador no tiene espacio se sueltan las más viejas */
    const h=hist(),ya=crudos(),ts=Math.floor(Date.now()/1000);let guardo=true;
    ya.forEach(x=>{h.t[x.n]=x;});h.c=h.c.filter(x=>x.ts!==ts);h.c.push({ts,f:fuente,m:modo,l:ya.map(x=>x.n)});h.c=h.c.slice(-MAXH);
    for(;;){const us=new Set(h.c.flatMap(c=>c.l));for(const n in h.t)if(!us.has(n))delete h.t[n];
      try{localStorage.setItem(KH,JSON.stringify(h));break;}catch(e){if(h.c.length<2){guardo=false;break;}h.c.splice(0,Math.ceil(h.c.length/4));}}try{__touch();}catch(e){}
    return guardo;
  }
  const olvidaCon=ts=>{const h=hist();h.c=h.c.filter(x=>x.ts!==ts);const us=new Set(h.c.flatMap(c=>c.l));for(const n in h.t)if(!us.has(n))delete h.t[n];localStorage.setItem(KH,JSON.stringify(h));if(VIS===ts)vista(null);try{__touch();}catch(e){}};
  /* v136: lista más nueva publicada en el sitio (data/notam.json); devuelve si cambió */
  function renueva(d){if(!d||!Array.isArray(d.lista)||!d.lista.length||!isFinite(Date.parse(d.consulta)))return false;
    const mas=Date.parse(d.consulta)-Date.parse(EMBN.consulta),fa=JSON.stringify(d.fallo||null)!==JSON.stringify(EMBN.fallo||null);
    if(mas<0||(!mas&&!fa))return false;
    delete EMBN.robot;delete EMBN.fallo;delete EMBN.sigue;delete EMBN.malos;Object.assign(EMBN,d);G=null;
    if(d.robot)try{localStorage.setItem(KR,JSON.stringify(d));}catch(e){}
    return true;}
  /* busca la lista publicada: la del sitio y la del robot diario.  Con doble clic (sin servidor) las pide al repositorio */
  const RAMA='https://raw.githubusercontent.com/bikut4/mapa-psn-el-dorado-ocupacion/';
  async function trae(){
    const pide=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);
      try{const r=await fetch(u+'?t='+Date.now(),{cache:'no-store',signal:c.signal});return r.ok?await r.json():null;}catch(e){return null;}finally{clearTimeout(t);}};
    const x=(await Promise.all([/^https?:$/.test(location.protocol)?'../data/notam.json':RAMA+'main/data/notam.json',RAMA+'notam/notam.json'].map(pide))).filter(Boolean);
    const l0=JSON.stringify(EMBN.lista),c=x.map(renueva).some(Boolean);return c?(JSON.stringify(EMBN.lista)===l0?'estado':'nueva'):x.length?'igual':'sin';}
  /* v144: NOTAM que siguen vigentes pero cuya serie no viene en los archivos leídos (p. ej. la D): no se pueden dar por
     cancelados, así que se conservan.  r = lo que devolvió lista() */
  function sigue(antes,r,t){const S=new Set([...r.lista.map(x=>x.n),...r.fuera,...r.malos].map(n=>n[0])),ya=new Set([...r.lista.map(x=>x.n),...r.baja]);
    return r.lista.length?antes.filter(x=>!S.has(x.n[0])&&!ya.has(x.n)&&(/PERM/.test(x.c)||fecha(x.c)>t)):[];}
  function quita(){localStorage.removeItem(KL);VIS=null;G=null;try{__touch();}catch(e){}}
  function ubica(num,el){const u=UBI();if(el)u[num]=el;else delete u[num];localStorage.setItem(KU,JSON.stringify(u));G=null;try{__touch();}catch(e){}}
  const pide=(tp,t0,t1)=>{const o=[];for(const n of todos()){if(n.ef!=='cerrada'&&n.ef!=='limitada')continue;
    for(const [i,f] of ratos(n,t0,t1))for(const e of n.el)if(e.t===tp&&e.ok&&e.rol!=='permitido')o.push({ref:e.id,efecto:n.ef,tramo:e.tramo||null,max:n.ef==='cerrada'?'':(n.cat||null),num:n.nums.join(' / '),texto:n.texto,ini:i,fin:f});}return o;};
  /* v169: días que tiene la lista que se está usando (la del usuario o la incluida); null si no se sabe */
  function edad(){const s=estado(),t=s.mio?s.mio.ts:Date.parse(s.emb.act||s.emb.consulta)/1000;return isFinite(t)?(Date.now()/1000-t)/86400:null;}
  return{deArchivo,deHoja,hechoPdf,nueva,edad,trae,sigue,crudos,renueva,hist,deDia,vista,olvidaCon,get viendo(){return VIS;},todos,ratos,lista,guarda,quita,ubica,estado,arma,horario,fecha,calles:(a,b)=>pide('calle',a,b),pistas:(a,b)=>pide('pista',a,b),spots:(a,b)=>pide('spot',a,b),psns:(a,b)=>pide('psn',a,b),olvida:()=>{G=null;}};
})();
