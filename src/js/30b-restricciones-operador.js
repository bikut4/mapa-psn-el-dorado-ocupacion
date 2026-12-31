/* ===================== v185: RESTRICCIONES DEL OPERADOR (datos) =====================
   Los cierres propios viven con los mantenimientos (MANT, 30-mantenimientos.js), con tres alcances más:
     'calle' {lista:'L, K', e0, e1 = tramo opcional, lpsn = PSN que quedan cerradas con ella}   'spot' {lista:'5, 26'}
     'term'  {lista:'EM-mod-7, AB-fil', otra:'baño del muelle D'}   módulos, filtros u otra parte de la terminal
   Quién los usa: las PSN, por mantIdx(); calles y spots, ROPER.calles/spots/psns(t0,t1) en 45-plataforma-reglas.js (mismo formato que NOTAM);
   la terminal, por la clave psn_oper_controles = [{id,d,h,m}] (segundos UTC, null = sin límite) que solo escribe ROPER.escribe() y lee
   el interior 3D.  Identificadores: grupo-tipo-número (EM-mod-7) o el grupo completo (EM-mod); 'sala-C5'; 'zona-<texto>'.
   mantNotam() suma a mantIdx() las PSN que cierran o limitan los NOTAM en uso: el archivo que cargó el usuario o, si no hay, la lista publicada.
   La ventana, el archivo de Excel y los avisos en el mapa están en 54b-restricciones-operador.js. */
var ROPER=(function(){
  const KC='psn_oper_controles',ts0=()=>Date.now()/1000,dos=n=>('0'+n).slice(-2);
  /* si no está src/controles.js (CTRL), estos: conteos de la ANI y de Migración Colombia (mayo de 2026) y del mapa público de El Dorado */
  const BASE=[['EM-mod','Migración de salida: ventanillas',37],['EM-bio','Migración de salida: Biomig',20],['IN-mod','Migración de llegada: ventanillas',33],['IN-bio','Migración de llegada: Biomig',28],
    ['AB-fil','Filtro de seguridad internacional (muelles A y B)',12],['C-fil','Filtro de seguridad del muelle C',6],['D-fil','Filtro de seguridad del muelle D',12],['G-fil','Filtro de seguridad G (Terminal 2)',4],['H-fil','Filtro de seguridad H (Terminal 2)',2]];
  const grupos=()=>{try{const g=window.CTRL&&(Array.isArray(CTRL.G)?CTRL.G:Object.values(CTRL.G));if(g&&g.length)return g.map(x=>[x.id,x.nom,x.n]);}catch(e){}return BASE;};
  const parte=s=>String(s||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
  const MA=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();
  const y=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1];
  const CAL=()=>new Set((TAXI||[]).map(t=>t.ref).filter(Boolean)),SPO=()=>new Set((GEO.spots||[]).map(s=>String(s.id)));
  /* ---------- nombres ---------- */
  const calles=r=>[...new Set(MA(r.lista).replace(/CALLES?|TWY|RODAJE|\bDE\b/g,' ').split(/[\s,;]+/).filter(Boolean))];
  const spots=r=>[...new Set(MA(r.lista).replace(/SPOTS?/g,' ').split(/[\s,;]+/).filter(Boolean).flatMap(t=>{const m=/^(\d+)-(\d+)$/.exec(t);if(!m||+m[2]<+m[1])return[t];const S=SPO(),o=[];for(let k=+m[1];k<=+m[2]&&o.length<60;k++)if(S.has(''+k))o.push(''+k);return o;}))];
  function extremo(x){x=MA(x);if(!x)return'';let m=/^(?:PSN|POSICION)\s*(\S+)$/.exec(x);if(m)return'PSN '+m[1];m=/^SPOT\s*(\S+)$/.exec(x);if(m)return'spot '+m[1];return x.replace(/^(CALLE|TWY)\s+/,'');}
  const okExt=x=>{const m=/^(PSN|spot) (.+)$/.exec(x);return m?(m[1]==='PSN'?!!P[m[2]]:SPO().has(m[2])):CAL().has(x);};
  /* módulos y filtros: identificadores de un texto escrito por una persona. Lo que no se entiende queda como zona */
  function ids(txt){
    const G=grupos(),o=[],zo=[];
    for(const t of parte(txt)){
      const q=MA(t),w=q.replace(/\s*-\s*/g,'-');let m=/^(EM|IN|AB|C|D|G|H)-(MOD|BIO|FIL)(?:-(\d+)(?:-(\d+))?)?$/.exec(w),g=[],a=0,b=0;
      if(m){g=[m[1]+'-'+m[2].toLowerCase()];a=+m[3]||0;b=+m[4]||a;}
      else{
        const n=/(\d+)(?:\s*(?:-|A|AL|HASTA)\s*(\d+))?\s*$/.exec(q);if(n){a=+n[1];b=+n[2]||a;}
        const lle=/INMIG|LLEGA|ENTRA|ARRIB|INGRES/.test(q),bio=/BIOMIG/.test(q);
        if(bio||/MIGRA/.test(q)){const p=lle?'IN':'EM';g=bio?[p+'-bio']:/VENTAN|MODUL|CABINA|PUESTO/.test(q)||a?[p+'-mod']:[p+'-mod',p+'-bio'];}
        else if(/FILTRO|SEGURIDAD|RAYOS|ESCANER/.test(q)){
          const z=/INTERNAC|\bAB\b|\bA Y B\b/.test(q)?'AB':(/(?:MUELLE|FILTRO|ZONA|SEGURIDAD|T2)\s+(?:DEL?\s+)?(?:MUELLE\s+)?([ABCDGH])\b/.exec(q)||[])[1];
          if(z)g=[(z==='A'||z==='B'?'AB':z)+'-fil'];}
      }
      const ok=g.map(k=>G.find(x=>x[0]===k)).filter(Boolean);
      if(!ok.length||(a&&(a>ok[0][2]||b>ok[0][2]||b<a))){zo.push(t);continue;}
      for(const x of ok)if(!a)o.push(x[0]);else for(let k=a;k<=b;k++)o.push(x[0]+'-'+k);
    }
    /* el grupo completo sobra si están todos, y al revés */
    const s=new Set(o);for(const [k,,n] of G){let c=0;for(let i=1;i<=n;i++)if(s.has(k+'-'+i))c++;if(c===n)s.add(k);if(s.has(k))for(let i=1;i<=n;i++)s.delete(k+'-'+i);}
    return{ids:[...s],zo};}
  function nomIds(L){ /* «Filtro del muelle C: 2, 3» */
    const o=[];for(const [k,n] of grupos()){if(L.includes(k)){o.push(n+' (todos)');continue;}
      const q=L.filter(x=>x.startsWith(k+'-')).map(x=>+x.slice(k.length+1)).sort((a,b)=>a-b);if(!q.length)continue;
      const r=[];for(const v of q){const u=r[r.length-1];if(u&&v===u[1]+1)u[1]=v;else r.push([v,v]);}
      o.push(n+' '+r.map(([a,b])=>a===b?a:a+(b===a+1?' y ':' a ')+b).join(', '));}
    return o.join('; ');}
  /* en palabras, dónde es; '' si es de PSN, sala o sector */
  function lugar(r){
    if(r.alc==='calle'){const l=calles(r);return(l.length>1?'calles ':'calle ')+y(l)+(r.e0&&r.e1?' entre '+extremo(r.e0)+' y '+extremo(r.e1):'')+(r.lpsn?' (con '+mantPsns(r).length+' PSN)':'');}
    if(r.alc==='spot'){const l=spots(r);return(l.length>1?'spots ':'spot ')+y(l);}
    if(r.alc==='term')return[nomIds(ids(r.lista).ids),parte(r.otra).join(', ')].filter(Boolean).join('; ')||'—';
    return'';}
  const accesoDe=r=>{const A=(INGR.DAT&&INGR.DAT.acceso)||{};return[...new Set(calles(r).flatMap(c=>A[c]||[]))].filter(id=>P[id]);};
  function efectos(f){const L=f.alc==='calle'||f.alc==='spot'?['cerrada','maxcat','aviso']:f.alc==='term'?['cerrada','aviso']:Object.keys(MANT_EF);return Object.fromEntries(L.map(k=>[k,MANT_EF[k]]));}
  function alcance(f,a){f.alc=a;f.lista=f.otra=f.e0=f.e1=f.lpsn='';f.conpsn=false;if(a==='psn')f.lista=(state.selected||[]).join(', ');if(!efectos(f)[f.ef])f.ef='cerrada';
    const g={calle:'twyc',spot:'sptc',term:'modt',sala:'sala',zona:'obra',psn:'prev'};if(f.motivo!=='otro'&&mantMot(f.motivo)[2]!==a)f.motivo=g[a];}
  /* ---------- formulario ---------- */
  let AB=new Set();
  function campos(f){
    const tx=(k,t,ph,w)=>`<label${w?' class="mf-w"':''}>${t}<input data-k="${k}" value="${esc(f[k]||'')}" placeholder="${ph}" autocomplete="off"></label>`;
    if(f.alc==='calle'){const ac=accesoDe(f);
      return tx('lista','Calles (ej. K, L)','K, L',1)+tx('e0','Tramo desde (opcional)','P, PSN 11 o spot 5')+tx('e1','Tramo hasta (opcional)','B6')+
        (ac.length?`<label class="mf-w mf-chk"><input type="checkbox" data-k="conpsn"${f.conpsn?' checked':''}> Cerrar también las ${ac.length} PSN que entran por ahí: ${esc(ac.slice(0,14).join(', '))}${ac.length>14?'…':''}</label>`:'');}
    if(f.alc==='spot')return tx('lista','Spots (ej. 5, 26-28)','5, 26',1);
    const L=new Set(ids(f.lista).ids);
    return`<div class="mf-w op-mods"><span class="mf-l">Módulos de migración y filtros. Toca los que quedan fuera</span>${grupos().map(([k,n,c])=>{const t=L.has(k);let q=0;for(let i=1;i<=c;i++)if(t||L.has(k+'-'+i))q++;
      return`<details data-gr="${k}"${AB.has(k)?' open':''}><summary>${esc(n)}<b>${q?q+' de '+c:c}</b></summary><div><button type="button" class="op-t${t?' on':''}" data-tm="${k}" aria-pressed="${t}">${t?'Todos fuera':'Todos'}</button>${Array.from({length:c},(_,i)=>{const v=t||L.has(k+'-'+(i+1));return`<button type="button" data-tm="${k}-${i+1}" class="${v?'on':''}" aria-pressed="${v}">${i+1}</button>`;}).join('')}</div></details>`;}).join('')}</div>`+
      tx('otra','Otra parte de la terminal (opcional)','Baño del muelle D, escalera junto a D5',1);}
  function dice(f){
    if(f.alc==='calle'){const l=calles(f),C=CAL(),m=l.filter(c=>!C.has(c));return m.length?'No encuentro la calle '+esc(y(m))+'.':l.length?'Las rutas de Plataforma y de la Simulación '+(f.ef==='aviso'?'muestran el aviso.':'evitan '+(l.length>1?'esas calles.':'esa calle.')):'<i>Escribe la calle.</i>';}
    if(f.alc==='spot'){const l=spots(f),C=SPO(),m=l.filter(c=>!C.has(c));return m.length?'No encuentro el spot '+esc(y(m))+'.':l.length?'Las salidas buscan otro spot cuando lo hay.':'<i>Escribe el spot.</i>';}
    const q=lugar(f);return q==='—'?'<i>Todavía no elegiste ninguna parte.</i>':esc(q)+'.';}
  function eventos(box){
    box.querySelectorAll('.op-mods details').forEach(d=>d.addEventListener('toggle',()=>{d.open?AB.add(d.dataset.gr):AB.delete(d.dataset.gr);}));
    box.querySelectorAll('[data-tm]').forEach(b=>b.onclick=()=>{mantLeeForm(box);const k=b.dataset.tm,m=/^(\w+-\w+)-(\d+)$/.exec(k),s=new Set(ids(MANT_FORM.lista).ids);
      if(!m)s.has(k)?s.delete(k):s.add(k);
      else if(s.has(m[1])){s.delete(m[1]);const n=grupos().find(x=>x[0]===m[1])[2];for(let i=1;i<=n;i++)if(i!==+m[2])s.add(m[1]+'-'+i);}
      else s.has(k)?s.delete(k):s.add(k);
      MANT_FORM.lista=ids([...s].join(', ')).ids.join(', ');const d=box.closest('dialog'),c=d&&d.querySelector('.cg-cu'),t=c&&c.scrollTop;mantRender();if(c)c.scrollTop=t;const z=box.querySelector('[data-tm="'+k+'"]');if(z)z.focus({preventScroll:true});});}
  /* deja la restricción lista para guardar, o devuelve qué le falta */
  function revisa(f){
    if(f.alc==='calle'){const l=calles(f),C=CAL(),m=l.filter(c=>!C.has(c));if(!l.length)return'Escribe la calle de rodaje.';if(m.length)return'No encuentro la calle '+y(m)+' en el mapa.';
      const e=[extremo(f.e0),extremo(f.e1)];if(!!e[0]!==!!e[1])return'Para un tramo hacen falta los dos extremos.';const x=e.filter(q=>q&&!okExt(q));if(x.length)return'No encuentro «'+x.join('» ni «')+'» para el tramo.';
      f.lista=l.join(', ');[f.e0,f.e1]=e;f.lpsn=f.conpsn&&f.ef!=='aviso'?accesoDe(f).join(', '):'';return'';}
    if(f.alc==='spot'){const l=spots(f),C=SPO(),m=l.filter(c=>!C.has(c));if(!l.length)return'Escribe el spot.';if(m.length)return'No encuentro el spot '+y(m)+' en el mapa.';f.lista=l.join(', ');return'';}
    if(f.alc==='term'){const q=ids(f.lista);f.lista=q.ids.join(', ');f.otra=[...new Set([...parte(f.otra),...q.zo])].join(', ');return f.lista||f.otra?'':'Elige un módulo o un filtro, o escribe qué parte se cierra.';}
    if(f.alc==='sala'){const l=salas(f),m=l.filter(s=>!okSala(s));if(!l.length)return'Escribe la sala.';if(m.length)return'No reconozco la sala '+y(m)+'.';return'';}
    return mantPsns(f).length?'':'Escribe al menos una PSN que exista.';}
  const salas=r=>[...new Set(MA(r.lista).replace(/SALAS?|PUERTAS?|GATES?/g,' ').split(/[\s,;]+/).filter(Boolean))],okSala=s=>!!(SALA_PSN[s]||T2_PSN[s]||P[s])||/^[A-H]\d{1,2}[A-Z]?$/.test(s);
  /* a dónde ir a verla; true si ya se encargó */
  function ver(r){const m={calle:'plat',spot:'plat',term:'term'}[r.alc]||(r.alc==='sala'&&!mantPsns(r).length?'term':'');if(!m)return false;if(PAGINA===m){const d=document.getElementById('opDlg');if(d&&d.open)d.close();return true;}irPagina(m);return true;}
  /* ---------- para Plataforma y la Simulación: igual que NOTAM.calles / spots / psns ---------- */
  function trae(q,t0,t1){
    const o=[],alc=q==='calles'?'calle':q==='spots'?'spot':'';
    for(const r of MANT){if(r.off)continue;let L;
      if(q==='psns')L=mantPsns(r).filter(()=>r.ef!=='remota');else if(r.alc===alc)L=alc==='calle'?calles(r):spots(r);else continue;
      if(!L.length)continue;
      for(const [a,b] of mantIntervalos(r)){if(a>=t1||b<=t0)continue;
        for(const ref of L)o.push({ref,efecto:r.ef==='cerrada'?'cerrada':'limitada',tramo:r.alc==='calle'&&r.e0&&r.e1?[r.e0,r.e1]:null,max:r.ef==='cerrada'?'':r.ef==='maxcat'?r.max:null,num:'',oper:r.id,texto:mantNom(r)+(r.nota?'. '+r.nota:''),ini:a,fin:b});}}
    return o;}
  /* ---------- para el interior de la terminal ---------- */
  function escribe(){
    const t=ts0(),o=[];
    for(const r of MANT){if(r.off||r.ef==='aviso'||r.ef==='maxcat')continue;
      const L=r.alc==='sala'?salas(r).filter(okSala).map(s=>'sala-'+s):r.alc==='term'?[...ids(r.lista).ids,...parte(r.otra).map(z=>'zona-'+z)]:[];if(!L.length)continue;
      const m=(mantNom(r)+(r.nota?': '+r.nota:'')).slice(0,120);
      for(const [a,b] of mantIntervalos(r)){if(b<t-100*86400||a>t+400*86400)continue;for(const id of L)o.push({id,d:a,h:r.fin||r.diario?b:null,m});}}
    const s=JSON.stringify(o);try{if((localStorage.getItem(KC)||'[]')!==s){localStorage.setItem(KC,s);if(window.CTRL&&CTRL.relee)CTRL.relee();}}catch(e){}
    return o;}
  /* ---------- cuadro con los NOTAM que cuentan ---------- */
  function notam(){let L=[];try{L=mantNotam()||[];}catch(e){}const t=mantMomento(),v=L.filter(x=>x.b>t&&x.ef!=='aviso');
    let q='';try{const e=NOTAM.estado(),ts=e.mio?e.mio.ts:Date.parse(e.emb.act||e.emb.consulta)/1000;q=e.mio?'tu archivo «'+e.mio.fuente+'», cargado el '+mantTxtTs(ts):'la lista publicada'+(isFinite(ts)?' del '+mantTxtTs(ts):'');}catch(e){return'';}
    const p=[...new Set(v.map(x=>x.id))];
    return`<p class="op-not">📢 <b>NOTAM:</b> también se tiene en cuenta ${esc(q)}. ${p.length?'Cierra o limita '+(p.length>1?'las PSN ':'la PSN ')+esc(p.slice(0,20).join(', '))+(p.length>20?'…':'')+'.':'Hoy no cierra ni limita ninguna PSN.'}</p>`;}
  /* ---------- qué le pasa a una PSN, para la tarjeta y la ventana de tiempo real ---------- */
  function html(id,t){const a=(mantIdx().get(id)||[]).filter(x=>x.a<=t&&t<x.b);if(!a.length)return'';
    return`<div class="op-av">${a.sort((p,q)=>MANT_PESO[q.ef]-MANT_PESO[p.ef]).slice(0,3).map(x=>`<p>${x.ef==='cerrada'?'⛔':x.ef==='aviso'?'⚠️':'🚫'} <b>${x.ef==='cerrada'?'Cerrada':x.ef==='maxcat'?'Solo hasta categoría '+esc(x.max):x.ef==='remota'?'Sin puente':'Aviso'}</b>: ${esc(mantNom(x.r))}, ${mantHasta(x.b)}.</p>`).join('')}</div>`;}

  /* ---------- tabla de Excel o CSV ---------- */
  const COL=[['tipo',/^(tipo|alcance|que se cierra)$/],['lista',/^(elemento|elementos|lugar|sitio|ubicacion|cual|afecta|psn|posicion|posiciones)$/],['e0',/^tramo (desde|de)$/],['e1',/^tramo (hasta|a)$/],['ini',/^(desde|inicio|fecha inicio|fecha de inicio|desde fecha)$/],['fin',/^(hasta|fin|final|fecha fin|fecha de fin|hasta fecha)$/],
    ['h0',/^(cada dia desde|hora desde|hora inicio)$/],['h1',/^(cada dia hasta|hora hasta|hora fin)$/],['ef',/^(efecto|estado|afectacion)$/],['max',/^(categoria maxima|categoria|max|maximo|tamano maximo)$/],['mot',/^(motivo|causa|razon)$/],['nota',/^(nota|notas|observacion|observaciones|detalle|descripcion)$/]];
  const nor=s=>MA(s).toLowerCase().replace(/[*:.]/g,'').replace(/\(.*?\)/g,'').replace(/\s+/g,' ').trim();
  function hora(s){const m=/(\d{1,2})[:.h](\d{2})(?::\d{2})?\s*([ap])?/i.exec(String(s||''));if(!m)return'';let h=+m[1];if(m[3])h=h%12+(/p/i.test(m[3])?12:0);return h<25&&+m[2]<60?dos(h%24)+':'+m[2]:'';}
  function momento(s,fin){s=String(s||'').trim();if(!s)return'';
    let a,m=/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s);if(m)a=[+m[1],+m[2],+m[3]];else if(m=/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2,4})/.exec(s))a=[+m[3]<100?2000+ +m[3]:+m[3],+m[2],+m[1]];else return null;
    const d=new Date(Date.UTC(a[0],a[1]-1,a[2]));if(d.getUTCMonth()!==a[1]-1)return null;
    const r=s.slice(m[0].length),h=hora(r);if(!h&&/\d/.test(r))return null;if(!h&&fin)d.setUTCDate(d.getUTCDate()+1); /* «hasta el 5» incluye el 5 */
    return d.toISOString().slice(0,10)+'T'+(h||'00:00');}
  /* filas de una hoja -> {L: restricciones, mal: [texto]}, o null si la hoja no es de cierres */
  function deTabla(F,nombre){
    let i=-1,C=null;for(let k=0;k<Math.min(F.length,20);k++){const o={},q=(F[k]||[]).map(nor);q.forEach((x,j)=>{const c=COL.find(z=>z[1].test(x));if(c&&o[c[0]]===undefined)o[c[0]]=j;});
      if(o.lista!==undefined&&(o.tipo!==undefined||(o.ef!==undefined&&o.ini!==undefined))&&!q.some(x=>/^(vuelo|vuelos|matricula|aerolinea|callsign|indicativo)/.test(x))){i=k;C=o;break;}}
    if(i<0)return null;
    const L=[],mal=[],g=(r,k)=>C[k]===undefined?'':String(r[C[k]]??'').trim();
    for(let k=i+1;k<F.length;k++){const r=F[k]||[];if(!r.some(x=>String(x||'').trim()))continue;
      const err=t=>mal.push('Fila '+(k+1)+': '+t),ti=nor(g(r,'tipo')),el=g(r,'lista');if(!el){err('falta qué se cierra.');continue;}
      const alc=!ti?'psn':/calle|rodaje|taxi|twy/.test(ti)?'calle':/spot/.test(ti)?'spot':/sala|puerta|gate/.test(ti)?'sala':/sector/.test(ti)?'zona':/psn|posicion|puente|parqueo/.test(ti)?'psn':/term|migra|filtro|modulo|segur|biomig|intern|zona|otra|otro/.test(ti)?'term':'';
      if(!alc){err('no conozco el tipo «'+g(r,'tipo')+'».');continue;}
      const f={id:'x'+Date.now().toString(36)+k,motivo:'otro',alc,lista:el,ef:'cerrada',max:'C',nota:g(r,'nota'),otro:g(r,'mot')||'Restricción del operador',h0:'',h1:'',diario:false,arch:nombre||'archivo'};
      const mo=nor(g(r,'mot')),M=mo&&MANT_MOT.find(x=>nor(x[1])===mo);if(M){f.motivo=M[0];f.otro='';}
      const ef=nor(g(r,'ef'));if(ef){if(/sin puente|remot/.test(ef))f.ef='remota';else if(/aviso|informa/.test(ef))f.ef='aviso';else if(/limit|hasta|categoria|tamano|restring/.test(ef))f.ef='maxcat';else if(!/cerr|fuera|clsd|no disp|inoper/.test(ef)){err('no conozco el efecto «'+g(r,'ef')+'».');continue;}}
      if(!efectos(f)[f.ef]){if(alc==='term'){err('en la terminal el efecto es «cerrada» o «aviso».');continue;}err('ese efecto no va con «'+g(r,'tipo')+'».');continue;}
      if(f.ef==='maxcat'){const c=/\b([A-F])\b/.exec(MA(g(r,'max')||'').replace(/CATEGORIA/,' '))||/CATEGORIA ([A-F])\b/.exec(MA(g(r,'ef')));if(!c||!CATS.includes(c[1])){err('falta la categoría máxima, de '+CATS[0]+' a '+CATS[CATS.length-1]+'.');continue;}f.max=c[1];}
      if(alc==='zona'){const z=PER_ZONAS.find(([a,b])=>nor(b)===nor(el)||a===nor(el));if(!z){err('no conozco el sector «'+el+'».');continue;}f.zona=z[0];}
      if(alc==='term'){const q=ids((/migra|filtro|biomig|segur/.test(ti)&&!/[a-z]-(mod|bio|fil)/i.test(el)?parte(el).map(x=>/migra|filtro|biomig|segur/.test(nor(x))?x:g(r,'tipo')+' '+x).join(', '):el));f.lista=q.ids.join(', ');f.otra=q.zo.join(', ');}
      if(alc==='calle'){f.e0=g(r,'e0');f.e1=g(r,'e1');}
      const a=momento(g(r,'ini')),b=momento(g(r,'fin'),1);if(a===null||b===null){err('no entiendo la fecha «'+(a===null?g(r,'ini'):g(r,'fin'))+'». Escríbela así: 2026-12-31 08:00.');continue;}
      f.ini=a||mantLocal(ts0());f.fin=b||'';if(f.fin&&mantTs(f.fin)<=mantTs(f.ini)){err('«hasta» tiene que ser después de «desde».');continue;}
      const h0=hora(g(r,'h0')),h1=hora(g(r,'h1'));if(!!h0!==!!h1){err('para un horario diario hacen falta las dos horas.');continue;}if(h0){f.diario=true;f.h0=h0;f.h1=h1;}
      const m=revisa(f);if(m){err(m);continue;}
      if(alc==='psn'){const n=mantPsns(f),pd=MA(el).replace(/PSN/g,'').split(/[\s,;]+/).filter(t=>t&&!P[t]&&!/^[A-Z]?\d+-[A-Z]?\d+$/.test(t));if(pd.length)err('no encuentro la PSN '+y(pd)+'; tomé '+n.join(', ')+'.');}
      L.push(f);}
    return{L,mal};}
  /* suma al archivo ya cargado: si vuelve el mismo nombre, reemplaza lo que venía de él */
  function suma(L){const N=new Set(L.map(x=>x.arch)),fir=x=>[x.alc,x.lista,x.otra,x.zona,x.e0,x.e1,x.ef,x.max,x.ini,x.fin,x.h0,x.h1].join('|');
    const q=MANT.filter(x=>x.arch&&N.has(x.arch)).length;MANT=MANT.filter(x=>!x.arch||!N.has(x.arch));const v=new Set(MANT.map(fir));let rep=0;
    for(const x of L){if(v.has(fir(x))){rep++;continue;}v.add(fir(x));MANT.push(x);}
    mantCambio();return{n:L.length-rep,rep,q};}
  return{grupos,ids,lugar,campos,dice,efectos,alcance,eventos,revisa,ver,notam,html,escribe,deTabla,suma,calles:(a,b)=>trae('calles',a,b),spots:(a,b)=>trae('spots',a,b),psns:(a,b)=>trae('psns',a,b)};
})();
/* PSN cerradas o limitadas por los NOTAM en uso. La lista es siempre la misma mientras no cambien los NOTAM: mantIdx() la compara */
var __notRef=null,__notL=null;
function mantNotam(){
  let t=null;try{t=window.NOTAM?NOTAM.todos():null;}catch(e){}
  if(t===__notRef)return __notL;
  __notRef=t;const o=[],R={},n=Date.now()/1000;
  if(t)for(const x of NOTAM.psns(n-100*86400,n+400*86400)){
    const ef=x.efecto==='cerrada'?'cerrada':CATS.includes(x.max)?'maxcat':'aviso',k=x.num+ef+x.max,r=R[k]||(R[k]={id:'n:'+x.num,notam:x.num,motivo:'otro',otro:'NOTAM '+x.num,alc:'psn',lista:'',ef,max:x.max||'C',nota:x.texto,ini:mantLocal(x.ini),fin:mantLocal(x.fin)});
    if(!r.lista.split(', ').includes(x.ref))r.lista+=(r.lista?', ':'')+x.ref;
    if(x.fin>mantTs(r.fin))r.fin=mantLocal(x.fin);
    o.push({id:x.ref,a:x.ini,b:x.fin,ef,max:r.max,r});}
  return __notL=o.length?o:null;}
/* otra pestaña cambió los cierres o los NOTAM: aquí también */
addEventListener('storage',e=>{
  if(e.key===MANTK){try{const v=JSON.parse(e.newValue||'[]');MANT=Array.isArray(v)?v:[];}catch(x){MANT=[];}mantRehace();}
  else if(e.key==='psn_v133_notam'){try{NOTAM.olvida();}catch(x){}mantRehace();}});
