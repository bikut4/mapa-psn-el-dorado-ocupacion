/* Guía para pasajeros: a dónde va, dónde está, la ruta y a qué hora empezar. La ubicación del GPS se usa aquí y no se guarda ni se envía. */
const CL='psn_v175_guia';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,q=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[q]);
/* aerolíneas de pasajeros: indicativo → código y nombre */
const AER={AVA:['AV','Avianca'],AVR:['AV','Avianca'],ARE:['LA','LATAM'],LAN:['LA','LATAM'],LPE:['LA','LATAM'],TAM:['LA','LATAM'],GLO:['G3','Gol'],JEC:['JA','JetSMART'],JAT:['JA','JetSMART'],JES:['JA','JetSMART'],EFY:['VE','CLIC'],NSE:['9R','SATENA'],RPB:['P5','Wingo'],CMP:['CM','Copa Airlines'],GLG:['AV','Avianca'],AAL:['AA','American'],UAL:['UA','United'],DAL:['DL','Delta'],ACA:['AC','Air Canada'],TSC:['TS','Air Transat'],IBE:['IB','Iberia'],AMX:['AM','Aeroméxico'],VIV:['VB','Viva'],VOI:['Y4','Volaris'],DWI:['DM','Arajet'],UAE:['EK','Emirates'],ARG:['AR','Aerolíneas Argentinas'],AEA:['UX','Air Europa'],PUE:['PU','Plus Ultra'],AFR:['AF','Air France'],KLM:['KL','KLM'],DLH:['LH','Lufthansa'],EDW:['WK','Edelweiss'],THY:['TK','Turkish Airlines'],QTR:['QR','Qatar Airways'],TAI:['TA','Avianca'],LRC:['LR','Avianca'],LNE:['XL','LATAM'],JBU:['B6','JetBlue'],NKS:['NK','Spirit'],FFT:['F9','Frontier'],ROI:['9V','Avior'],GUG:['GU','Avianca']};
const NOMAL=[...new Map(Object.values(AER).reverse().map(a=>[a[1],a[0]]))].sort((a,b)=>a[0].localeCompare(b[0],'es'));
/* v180: la sala y la terminal son las del tablero de El Dorado. Mientras no publica la sala se usa la zona donde hoy salen los demás vuelos de esa
   aerolínea; esto de aquí es solo el último recurso, con un vuelo escrito a mano */
const NACZ={AV:'D',P5:'D',LA:'C',JA:'G','9R':'H',VE:'G'};
const ZT={AB:'salas A y B',C:'salas C',D:'salas D',G:'puertas G',H:'puertas H'},CTL={AB:'el acceso internacional (salas A y B)',C:'el acceso a las salas C',D:'el acceso a las salas D',G:'el filtro de las puertas G',H:'el filtro de las puertas H'};
/* mostrador de cada aerolínea en el plano: isla del modelo */
const ISLA=(cd,ctl)=>{const L=PL.check.filter(q=>!q[2]),de=k=>L.filter(q=>q[1]===k),t2=ctl==='G'||ctl==='H';if(t2)return de({JA:'JA',VE:'VE','9R':'9R'}[cd]||'9R');
  if(cd==='AV'||cd==='TA'||cd==='LR'||cd==='GU')return L.filter(q=>/^AV/.test(q[1]));if(cd==='LA'||cd==='XL')return L.filter(q=>/^LA/.test(q[1]));
  const M={I5:['G3','PU','DM','JA','AR'],I4:['TK','UA','IB'],I3:['AA','AF','KL','UX','B6'],P5:['CM','P5'],I2:['DL','NK','9V'],I1:['AM','AC','LH','EK']};for(const k in M)if(M[k].includes(cd))return de(k);return [];};
/* minutos: supuestos, menos los que dice la fuente */
const FILA={nor:{nal:10,int:15,mig:40,bio:7,mal:20,mai:35},lle:{nal:20,int:25,mig:75,bio:15,mal:35,mai:55}};
const VEL={tra:480,nor:660,rap:800}; /* decímetros por minuto */
const S={modo:'vuelo',q:'',v:null,sala:'',hora:'',ini:'puerta',pta:'T1:7:2',pto:null,bio:false,mal:false,fila:'lle',min:'',paso:'nor',op:'dir',en:0};
try{const g=JSON.parse(localStorage.getItem(CL)||'null');if(g)for(const k of ['pta','bio','mal','fila','paso'])if(k in g&&typeof g[k]===typeof S[k])S[k]=g[k];}catch(e){}
if(!FILA[S.fila])S.fila='lle';if(!VEL[S.paso])S.paso='nor';if(!PL.entradas.some(e=>e[0]===S.pta))S.pta='T1:7:2';
const guarda=()=>{try{localStorage.setItem(CL,JSON.stringify({pta:S.pta,bio:S.bio,mal:S.mal,fila:S.fila,paso:S.paso}));}catch(e){}};

/* ---------- hora de Bogotá ---------- */
const BO=5*3600,ahora=()=>Date.now()/1000,diaDe=t=>Math.floor((t-BO)/86400),mn=t=>Math.floor((t-BO)/60)-diaDe(t)*1440;
const hm=t=>{const m=mn(t),h=Math.floor(m/60);return `${h%12||12}:${String(m%60).padStart(2,'0')} ${h<12?'a. m.':'p. m.'}`;};
const h24=t=>{const m=mn(t);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
const cuando=t=>{const d=diaDe(t)-diaDe(ahora());return d===0?'':d===1?' de mañana':d===-1?' de ayer':' del '+new Date(t*1000).toLocaleDateString('es-CO',{timeZone:'America/Bogota',day:'numeric',month:'long'});};
const dura=m=>{m=Math.max(0,Math.round(m));return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');};
/* la hora escrita, en el día que toca: cerca de la que se esperaba o, si no hay, la próxima */
function conHora(txt,cerca){const m=/^(\d\d):(\d\d)/.exec(txt||'');if(!m)return null;const mi=+m[1]*60+ +m[2],base=cerca||ahora()+9*3600;let r=null;for(const d of [-1,0,1]){const t=(diaDe(base)+d)*86400+BO+mi*60;if(!cerca&&t<ahora()-3600)continue;if(r===null||Math.abs(t-base)<Math.abs(r-base))r=t;}return r;}

/* ---------- vuelos ---------- */
let VUE=null,falla='';
const plano=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function busca(q){q=plano(q).trim();const L=VUE||[];if(!q)return L;const j=q.replace(/\s/g,'');return L.filter(v=>plano(v.n).replace(/\s/g,'').includes(j)||q.split(/\s+/).every(w=>plano(v.al+' '+v.ci+' '+v.n).includes(w)));}
function accesoDe(v){const s=v.sa&&salaDe(v.sa);if(s)return s.ctl;const g=zonaLetra(v.gate||v.zo);if(g)return g;if(v.z==='int')return 'AB';const z=usual(v)||NACZ[v.cd]||'D';
  return v.ter===2&&!esT2(z)?'G':v.ter===1&&esT2(z)?'D':z;}
/* v177: los nacionales de JetSMART, Clic y SATENA salen todos de la Terminal 2 (lo dijo Victor y lo confirman las posiciones medidas); los internacionales,
   como el JetSMART a Santiago, de la Terminal 1, que es la que tiene migración */
const esT2=c=>c==='G'||c==='H',terDe=v=>esT2(accesoDe(v))?2:1;

/* ---------- salas ---------- */
const SALAS=[];/* «A1», «C7 / C9», «Salas A9-A y A9-B, piso 1», «Salas D6-A a D6-F, piso 1» */
function nomSala(n){const t=n.replace(/^(Salas?|Puertas?) /,'').replace(/ \(.*|, piso.*/,''),m=/^(\w+-)([A-Z]) a \1([A-Z])$/.exec(t);if(!m)return t.split(/ \/ | y /);const L=[];for(let c=m[2].charCodeAt(0);c<=m[3].charCodeAt(0);c++)L.push(m[1]+String.fromCharCode(c));return L;}
for(const [g,L] of PL.sitios)if(/^Salas de|^Puertas de/.test(g))for(const [n,x,z,y] of L){for(const k of nomSala(n))SALAS.push({k,x,z,y,ctl:/^[AB]/.test(k)?'AB':k[0]});}
SALAS.sort((a,b)=>a.k.localeCompare(b.k,'es',{numeric:true}));
SALAS.sort((a,b)=>a.k[0]<b.k[0]?-1:a.k[0]>b.k[0]?1:parseInt(a.k.slice(1))-parseInt(b.k.slice(1))||(a.k<b.k?-1:1));
const salaDe=k=>SALAS.find(s=>s.k===k),opSalas=(sel,solo)=>[['AB','Internacionales, A y B'],['C','Nacionales, C'],['D','Nacionales, D'],['G','Terminal 2, G'],['H','Terminal 2, H']].filter(([c])=>!solo||solo(c)).map(([c,t])=>`<optgroup label="${t}">${SALAS.filter(s=>s.ctl===c).map(s=>`<option value="${s.k}"${s.k===sel?' selected':''}>Sala ${s.k}</option>`).join('')}</optgroup>`).join('');

/* ---------- formularios ---------- */
const seg=(id,L,sel)=>`<div class="seg" role="group"${id?` data-seg="${id}"`:''}>${L.map(([k,t])=>`<button type="button" data-k="${k}" aria-pressed="${k===sel}">${t}</button>`).join('')}</div>`;
let mano=false;
const salaTx=v=>v.gate?'Sala '+esc(v.gate):v.zo?({AB:'Salas A y B'}[v.zo]||'Salas '+v.zo)+', sin asignar':'Sala sin publicar';
const marca=v=>v.est?`<em class="es ${v.est.k}">${esc(v.est.t)}</em>`:'';
const fte=()=>`<p class="nota">Salidas de <a href="${URLT}" target="_blank" rel="noopener">El Dorado (OPAIN)</a>${TAB.act?', '+hace():''}.</p>${TAB.act&&viejo()>20&&!TAB.mal?'<p class="ojo">Estos datos ya tienen un rato. Confirma la sala en las pantallas.</p>':''}`;
function lista(){const L=busca(S.q),h=L.slice(0,80).map(v=>`<li><button type="button" data-v="${esc(v.id)}"><b>${esc(v.n)}</b><span>${esc(v.ci||'Destino por confirmar')} · ${esc(v.al)}</span><time>${hm(v.dep)}${diaDe(v.dep)>diaDe(ahora())?' mañ.':''}</time><small>${salaTx(v)}${v.ter?' · Terminal '+v.ter:''}</small>${marca(v)}</button></li>`).join('');
  return VUE===null?'<p class="nota">Trayendo las salidas de El Dorado…</p>':falla?`<p class="ojo">${esc(falla)} Mira tu vuelo en <a href="${URLT}" target="_blank" rel="noopener">la página del aeropuerto</a> y escribe los datos aquí, o elige la sala.</p>`:(h?`<ul class="vue">${h}</ul>`:'<p class="nota">Ese vuelo no está en el tablero de El Dorado. Revisa el número.</p>')+fte();}
/* las salas que tienen vuelos en el tablero, con el próximo */
function enUso(){const M=new Map();for(const v of VUE||[])if(v.sa&&v.est.k!=='can'&&!M.has(v.sa))M.set(v.sa,v);return M;}
function salasTab(){const M=enUso();if(!M.size)return opSalas(S.sala);return [['AB','Internacionales, A y B'],['C','Nacionales, C'],['D','Nacionales, D'],['G','Terminal 2, G'],['H','Terminal 2, H']].map(([c,t])=>{const L=SALAS.filter(s=>s.ctl===c&&M.has(s.k));return L.length?`<optgroup label="${t}">${L.map(s=>{const v=M.get(s.k);return `<option value="${s.k}"${s.k===S.sala?' selected':''}>Sala ${s.k} · ${esc(v.n)} a ${esc(v.ci)}, ${hm(v.dep)}</option>`;}).join('')}</optgroup>`:'';}).join('');}
/* v180: una pregunta a la vez. Lo contestado queda en un renglón que se puede tocar para cambiarlo */
const PREG=['¿Cuál es tu vuelo?','¿Dónde estás?','¿Qué te falta hacer?'];
const cabP=i=>`<p class="cu">Pregunta ${i+1} de 3</p><h2 tabindex="-1">${PREG[i]}</h2>`;
const hecho=(i,a,b,x)=>`<button type="button" class="hecho" data-en="${i}"><i aria-hidden="true">✓</i><span><small>${a}</small><b>${b}</b>${x?`<small>${x}</small>`:''}</span><em>Cambiar</em></button>`;
function ir(k,foco=true){S.en=k;pDest();pIni();pAj();todo();if(foco){const h=k<3?$(['sDest','sIni','sAj'][k]).querySelector('h2'):$('sRes').querySelector('.irya');if(h){h.focus({preventScroll:true});(k<3?h.closest('section'):$('sRes')).scrollIntoView({behavior:'smooth',block:'start'});}}}
function avVuelo(v){const s=v.sa,F=accesoDe(v),ot=(v.n+' '+v.gate);let h='';
  if(v.est&&v.est.k==='can')h+=`<p class="ojo mal">El Dorado muestra este vuelo como cancelado. Habla con ${esc(v.al)} antes de ir a la sala.</p>`;
  if(v.op&&v.prog&&Math.abs(v.dep-v.prog)>=300)h+=`<p class="ojo">Estaba programado a las ${hm(v.prog)} y ahora sale a las ${hm(v.dep)}. La hora puede volver a cambiar.</p>`;
  if(v.op&&!v.gate&&!S.sala)h+=`<p class="ojo">${v.zo?`El Dorado todavía no asigna la sala: solo publica la zona. Te llevo a las ${ZT[F]}. Cuando salga la sala, te aviso y cambio la ruta.</p>`:`El Dorado todavía no publica la sala de este vuelo. Por ahora te llevo a las ${ZT[F]}, ${v.z==='int'?'de donde salen los vuelos internacionales':usual(v)?'de donde salen hoy otros vuelos de '+esc(v.al):'que es lo usual para '+esc(v.al)}. Cuando la publiquen, te aviso y cambio la ruta.</p>`}`;
  if(v.op&&v.gate&&!s&&!S.sala)h+=`<p class="ojo">El Dorado publica la sala ${esc(v.gate)}, que no está en este mapa. Te llevo a las ${ZT[F]}: sigue los letreros desde ahí.</p>`;
  if(v.con)h+=`<p class="nota">Sale con el ${esc(v.con)}: es el mismo avión, con otro número. Por eso el mostrador es el de ${v.cm==='AV'?'Avianca':'LATAM'}.</p>`;
  if(v.raro)h+=`<p class="ojo">La sala publicada (${esc(v.gate||v.zo)}) no es la usual para un vuelo ${v.z==='int'?'internacional':'nacional'}${v.ter?' de la Terminal '+v.ter:''}. Confírmala en las pantallas.</p>`;
  if(!v.op&&!S.sala)h+=`<p class="ojo">Este vuelo no viene del tablero. Mientras miras la sala en las pantallas, te llevo a las ${ZT[F]}.</p>`;
  return h;}
function pDest(){const v=S.v,e=$('sDest');
  if(S.en>0&&(v||S.sala)){const n=S.modo==='sala';e.className='tarj lista';e.innerHTML=hecho(0,n?'Vas a':`Tu vuelo${v.est?' · '+esc(v.est.t):''}`,n?'Sala '+esc(S.sala):esc(v.n+(v.ci?' a '+v.ci:'')),n?S.hora?'El vuelo sale a las '+hm(conHora(S.hora)):'':`Sale a las ${hm(dep()||v.dep)}${cuando(dep()||v.dep)} · ${S.sala?'Sala '+esc(v.sa===S.sala?v.gate:S.sala):salaTx(v)} · Terminal ${terDe(v)}`)+(n?'':avVuelo(v)+(v.op?fte():`<label class="cam"><span>Sala</span><select id="fSala"><option value="">Todavía no la sé</option>${opSalas(S.sala,c=>v.z==='int'?c==='AB':c!=='AB')}</select></label>`));return;}
  e.className='tarj';let h=cabP(0)+seg('modo',[['vuelo','Buscar mi vuelo'],['sala','Elegir una sala']],S.modo);
  if(S.modo==='sala')h+=`<label class="cam"><span>Sala</span><select id="fSala"><option value="">Elige la sala</option>${salasTab()}</select></label>${enUso().size?'<p class="nota">Son las salas que tienen vuelos en el tablero de El Dorado.</p>':`<label class="cam"><span>Hora de salida del vuelo (opcional)</span><input type="time" id="fHora" value="${esc(S.hora)}"></label>`}<button type="button" class="btn pri" data-a="sig0"${S.sala?'':' disabled'}>Seguir</button>`;
  else if(mano)h+=`<div class="dos"><label class="cam"><span>Aerolínea</span><select id="mAl">${NOMAL.map(([n,c])=>`<option value="${c}">${esc(n)}</option>`).join('')}</select></label><label class="cam"><span>Número de vuelo (opcional)</span><input id="mNu" inputmode="numeric" maxlength="5" autocomplete="off"></label><label class="cam"><span>Hora de salida</span><input type="time" id="mHo"></label><label class="cam"><span>Tipo de vuelo</span><select id="mZo"><option value="nal">Nacional</option><option value="int">Internacional</option></select></label></div><p class="ojo" id="mMal" role="alert" hidden></p><div class="dos"><button type="button" class="btn pri" data-a="mOk">Usar este vuelo</button><button type="button" class="btn" data-a="mNo">Volver a la lista</button></div>`;
  else h+=`<label class="cam"><span>Busca por número, ciudad o aerolínea</span><input id="fQ" type="search" value="${esc(S.q)}" placeholder="AV 9427, Cali, LATAM…" autocomplete="off" enterkeyhint="search"></label><div id="lis">${lista()}</div><button type="button" class="lig" data-a="mano">Mi vuelo no aparece</button>`;
  e.innerHTML=h;}
const ENT=[['Terminal 1, piso 2 (salidas)',/^T1:\d+:2/],['Terminal 1, piso 1 (llegadas)',/^T1:\d+:1/],['Terminal 2',/^T2/]];
/* si el vuelo sale de la otra terminal, se empieza en la suya: así el mapa abre donde es. Quien ya esté en la otra elige su puerta y ve el bus */
let puesta=0;const ptaDe={1:'T1:7:2',2:'T2:2:1'};if(/^T1/.test(S.pta))ptaDe[1]=S.pta;else ptaDe[2]=S.pta;
function acomoda(){const F=finDe();if(!F||S.ini!=='puerta')return;const t=esT2(F.ctl)?2:1;if(S.pta[1]===String(t)){if(puesta&&puesta!==t)puesta=0;pIni();return;}S.pta=ptaDe[t];puesta=t;pIni();}
function avisoTer(){const F=finDe();if(!F)return'';const t=esT2(F.ctl)?2:1,o=3-t;
  if(S.pta[1]!==String(t))return `<p class="ojo">Tu ${S.modo==='sala'?'sala queda en':'vuelo sale de'} la Terminal ${t} y esa puerta es de la Terminal ${o}. La ruta incluye el bus gratis entre las dos.</p><button type="button" class="btn" data-a="ter">Voy directo a la Terminal ${t}</button>`;
  return puesta===t?`<p class="nota">Puse la Puerta ${S.pta.split(':')[1]} de la Terminal ${t} porque ${S.modo==='sala'?'tu sala queda allí':'tu vuelo sale de allí'}. Si ya estás en la Terminal ${o}, elige tu puerta y te muestro cómo pasar.</p>`:'';}
let GP={est:'',txt:'',v:null,p:null,sigue:null};
function pIni(){const e=$('sIni');e.hidden=S.en<1;e.className='tarj'+(S.en>1?' lista':'');
  if(S.en>1){const q=PL.entradas.find(q=>q[0]===S.pta);e.innerHTML=hecho(1,'Estás en',S.ini==='puerta'?`Puerta ${S.pta.split(':')[1]}, Terminal ${S.pta[1]}`:S.pto?S.ini==='gps'?'Tu ubicación por GPS':'El punto que marcaste':'Falta decir dónde',S.ini==='puerta'&&q?esc(q[1].split(' · ')[1]||''):S.pto?nomPiso(nivel(S.pto.y),S.pto.x>T2X):'')+avisoTer();ACO.on&&ACO.modo==='perdido'&&ACO.pinta();return;}
  let h=cabP(1)+seg('ini',[['puerta','En una puerta'],['mapa','Marcar en el mapa'],['gps','Usar mi GPS']],S.ini);
  if(S.ini==='puerta')h+=`<label class="cam"><span>Puerta por la que entras</span><select id="fPta">${ENT.map(([t,r])=>`<optgroup label="${t}">${PL.entradas.filter(q=>r.test(q[0])).map(q=>`<option value="${q[0]}"${q[0]===S.pta?' selected':''}>Puerta ${q[0].split(':')[1]} · ${esc(q[1].split(' · ')[1]||'')}</option>`).join('')}</optgroup>`).join('')}</select></label><p class="nota">El número está encima de cada puerta. Cada piso tiene su propia numeración.</p>`+avisoTer();
  else if(S.ini==='mapa')h+=`<p class="nota">${S.pto?'Listo. Si no quedó bien, elige el piso y toca otra vez el mapa.':'Elige el piso y toca el mapa en el punto donde estás. Guíate por las tiendas y las salas cercanas.'}</p><button type="button" class="btn" data-a="alMapa">Ir al mapa</button>`;
  else h+=`${GP.txt?`<p class="${GP.est==='mal'?'ojo':'nota'}" role="status">${GP.txt}</p>`:'<p class="nota">El GPS se usa solo en este teléfono: no se guarda ni se envía. Bajo techo puede fallar por varios metros y no sabe en qué piso estás.</p>'}<div class="dos"><button type="button" class="btn${GP.p?'':' pri'}" data-a="gps"${GP.est==='busca'?' disabled':''}>${GP.est==='busca'?'Buscando…':GP.p?'Buscar otra vez':'Encontrar mi ubicación'}</button>${GP.p?`<button type="button" class="btn" data-a="alMapa">Corregir en el mapa</button>`:''}</div>${GP.p?`<div><span class="eti">¿En qué piso estás?</span>${seg('piso',GP.pisos.map(k=>[k,nomPiso(k,GP.p.x>T2X)]),S.pto?nivel(S.pto.y):-1)}</div>`:''}`;
  h+=`<button type="button" class="btn pri" data-a="sig1"${iniDe()?'':' disabled'}>Seguir</button>`;
  e.innerHTML=h;}
function pAj(){const int=S.modo==='sala'?/^[AB]/.test(S.sala):S.v&&S.v.z==='int',e=$('sAj');e.hidden=S.en<2;e.className='tarj'+(S.en>2?' lista':'');
  if(S.en>2){e.innerHTML=hecho(2,'Antes de la sala',S.mal?'Pasas por el mostrador':'Vas directo a los controles',(int?S.bio?'Migración por Biomig · ':'Migración por ventanilla · ':'')+(S.min!==''?S.min+' min de fila':S.fila==='lle'?'aeropuerto lleno':'día normal'));return;}
  const ab=e.querySelector('details')?.open;
  const sn=(id,t,v)=>`<div><span class="pre">${t}</span>${seg(id,[['1','Sí'],['','No']],v?'1':'')}</div>`;
  e.innerHTML=cabP(2)+sn('mal','¿Tienes que entregar maleta o recoger el pasabordo en el mostrador?',S.mal)+(int?sn('bio','¿Estás inscrito en Biomig, la migración con el iris o la cara?',S.bio):'')+`
  <details class="mas"${ab?' open':''}><summary>Filas y paso: ${S.min!==''?S.min+' min de fila':S.fila==='lle'?'aeropuerto lleno':'día normal'}, paso ${{tra:'tranquilo',nor:'normal',rap:'rápido'}[S.paso]}</summary><div>
  <div><span class="eti">¿Cómo están las filas?</span>${seg('fila',[['nor','Día normal'],['lle','Muy lleno']],S.min!==''?'':S.fila)}</div>
  <label class="cam"><span>O escribe los minutos que publica El Dorado para tu acceso</span><input type="number" id="fMin" min="0" max="240" inputmode="numeric" value="${esc(S.min)}"></label><a class="lig" href="https://eldorado.aero/informacion-en-tiempo-real/tiempo-en-filas" target="_blank" rel="noopener">Ver el tiempo en filas de El Dorado</a>
  <div><span class="eti">¿A qué paso caminas?</span>${seg('paso',[['tra','Tranquilo'],['nor','Normal'],['rap','Rápido']],S.paso)}</div></div></details><button type="button" class="btn pri" data-a="sig2">Ver mi ruta</button>`;}

/* ---------- ruta ---------- */
let RU=null,sel=-1,listoRed=false;
const finDe=()=>{if(S.modo==='sala'){const s=salaDe(S.sala);return s?{ctl:s.ctl,s,int:s.ctl==='AB',cd:''}:null;}if(!S.v)return null;const s=S.sala&&salaDe(S.sala);return {ctl:s?s.ctl:accesoDe(S.v),s,int:S.v.z==='int',cd:S.v.cm||S.v.cd};};
const iniDe=()=>{if(S.ini==='puerta'){const q=PL.entradas.find(e=>e[0]===S.pta);/* q está en el andén; e, dos metros adentro: la ruta entra por esa puerta y no por la de al lado */
    let e=null;for(const g of (PL.sitios.find(g=>g[0]==='Entradas')||[0,[]])[1]){const d=Math.hypot(g[1]-q[2],g[2]-q[3]);if(Math.abs(g[3]-q[4])<2&&d>5&&d<90&&(!e||d<e.d))e={d,x:g[1],z:g[2],y:g[3]};}
    return {x:q[2],z:q[3],y:q[4],e,t:'Puerta '+q[0].split(':')[1]};}return S.pto;};
const punto=(p,r)=>RED.cerca(p.x,p.z,p.y,r);
/* tramos: [desde, metas, opciones]; entre las dos terminales se va en el bus */
function traza(ini,F,o){const op={ctl:F.ctl,tipo:F.int?'int':'nal',bio:S.bio,bc:F.s&&/^B[78]$/.test(F.s.k),sin:o.sin},T=[],a0=punto(ini);if(a0<0)return null;let a=a0;const dT2=F.ctl==='G'||F.ctl==='H';
  const va=(metas,k)=>{const L=RED.busca(a,metas,op);if(!L)return false;T.push({L,k});a=L[L.length-1];return true;};
  /* solo se queda afuera quien ya está en el andén del bus */
  const bus=ini.x>T2X!==dT2;let pre=null;if(ini.e&&!(bus&&nivel(ini.y)===0)){const n=punto(ini.e),L=n<0?null:RED.busca(a,[n],op);if(L&&L.length<90){pre=L;a=n;}}
  if(bus){const b=PL.bus.find(q=>q[0]===(dT2?'T2':'T1')),c=PL.bus.find(q=>q[0]===(dT2?'T1':'T2'));if(!va([RED.cerca(b[1],b[2],b[3])],'bus'))return null;a=RED.cerca(c[1],c[2],c[3]);}
  const control=PL.pasos.filter(q=>q[2]===F.ctl&&q[1]==='lector').map(q=>RED.cerca(q[3],q[4],q[5],40));
  if(S.mal){const M=ISLA(F.cd,F.ctl);if(M.length)if(!va(M.map(q=>RED.cerca(q[3],q[4],q[5])),'check'))return null;}
  const metas=F.s?[punto(F.s)]:SALAS.filter(s=>s.ctl===F.ctl).map(s=>punto(s));let lejos=0;
  if(o.para){ /* la parada: el sitio que menos alarga el camino, después del filtro si se puede */
    const M=RED.busca(a,o.para.map(p=>RED.cerca(p.x,p.z,p.y,60)),op,true);if(!M||!M.size)return null;const meta=metas[0],C=[...M].sort((x,y)=>x[1]-y[1]).slice(0,40).map(([n,d])=>({n,d,h:Math.hypot(RED.x(n)-RED.x(meta),RED.z(n)-RED.z(meta))})).filter(c=>c.d>0);
    /* lo que falta hasta la sala se mide al revés, con una sola búsqueda desde la sala */
    C.sort((x,y)=>x.d+x.h-y.d-y.h);const V=RED.busca(meta,C.slice(0,12).map(c=>c.n),op,true);let m=null;if(V)for(const c of C)if(V.has(c.n)){const d=c.d+V.get(c.n);if(!m||d<m.d)m={d,n:c.n};}
    if(!m||!va([m.n],'para'))return null;T[T.length-1].p=o.para.find(p=>RED.cerca(p.x,p.z,p.y,60)===m.n);}
  if(!va(F.s?metas:[metas[0]],'fin'))return null;
  if(!F.s){ /* sin sala: se dibuja hasta pasar los controles y el tiempo cuenta hasta la más lejana */
    const D=RED.busca(T.length>1?T[T.length-1].L[0]:a0,metas,op,true),u=T[T.length-1];let k=0;u.L.forEach((n,i)=>{if(/:/.test(RED.puerta(n)))k=i;});const cor=u.L.slice(0,Math.min(u.L.length,k+36));lejos=Math.max(0,Math.max(...D.values())*1.099-mideC(u.L.slice(0,cor.length)));u.L=cor;}
  if(pre){T[0].pre=pre.length-1;T[0].L=pre.concat(T[0].L.slice(1));}
  return {T,lejos,ini:a0,F,entra:!!pre};}
const mide=L=>{let d=0;for(let i=1;i<L.length;i++)if(!RED.ascensor(L[i-1],L[i]))d+=Math.hypot(RED.x(L[i])-RED.x(L[i-1]),RED.z(L[i])-RED.z(L[i-1]));return d*1.099;};/* 1,099: metros de verdad por metro del plano */
const mideC=L=>mide(L);
/* de puntos a pasos en palabras */
function relata(r){const P=[],pts=[],marcas=[],F=r.F,f=FILA[S.fila],vel=VEL[S.paso];let desde=0;const t2=n=>RED.x(n)>T2X;
  const paso=(ic,tx,su,mi,m,n)=>{P.push({ic,tx,su,mi,m,a:desde,b:pts.length-1});desde=Math.max(0,pts.length-1);if(n!==undefined)marcas.push({x:RED.x(n),z:RED.z(n),y:RED.y(n),t:ic});};
  const cerca=L=>{const V=[];for(let i=Math.floor(L.length*.2);i<L.length*.95;i+=6)for(const t of PL.tiendas){if(t[1]==='banco'||V.includes(t[0])||V.length>1)continue;if(Math.abs(t[4]-RED.y(L[i]))<2&&Math.hypot(t[2]-RED.x(L[i]),t[3]-RED.z(L[i]))<75){V.push(t[0]);i+=30;}}return V.length?'Pasas por '+V.join(' y '):'';};
  for(const {L,k,p,pre} of r.T){const A=pre?[0,...RED.alisa(L.slice(pre)).map(i=>i+pre)]:RED.alisa(L);let tr=[L[0]],m=0;const pon=n=>pts.push({x:RED.x(n),z:RED.z(n),y:RED.y(n)});pon(L[0]);desde=pts.length-1;let hecho={},ult=0;
    const camina=(hasta,b)=>{const d=mide(L.slice(ult,b+1));if(d>60)paso('🚶',hasta,cerca(L.slice(ult,b+1)),d/vel,d/10);ult=b;};
    let q=1;for(let i=1;i<A.length;i++){const n=L[A[i]],an=L[A[i-1]],dy=RED.y(n)!==RED.y(an);pon(n);
      if(RED.ascensor(an,n)){pts[pts.length-2].salto=1;ult=A[i];paso('🛗',`Toma el ascensor al ${nomPiso(nivel(RED.y(n)),t2(n)).toLowerCase()}`,'',1.5,0,an);continue;}
      /* escalera: del primer punto que cambia de altura al último */
      if(dy){let j=i;while(j+1<A.length&&(RED.y(L[A[j+1]])!==RED.y(L[A[j]])||RED.y(L[A[Math.min(A.length-1,j+3)]])!==RED.y(L[A[j]])&&!RED.ascensor(L[A[j]],L[A[j+1]]))){j++;pon(L[A[j]]);}
        const na=nivel(RED.y(an)),nb=nivel(RED.y(L[A[j]]));if(na!==nb){pts.splice(pts.length-(j-i+1),0);const pf=pts.length;camina(`Camina hasta la escalera`,A[i-1]);if(P.length&&P[P.length-1].b===pf-1)P[P.length-1].b=pf-1-(j-i+1);desde=pf-1-(j-i+1);ult=A[j];const d=mide(L.slice(A[i-1],A[j]+1));paso('↗️',`${nb>na?'Sube':'Baja'} al ${nomPiso(nb,t2(n)).toLowerCase()} por la escalera`,'',d/vel,d/10,an);}i=j;continue;}
      const d=RED.puerta(n);if(/:/.test(d)){const [g,x]=d.split(':'),t=x.replace(/\d+$/,'');if(!hecho[t]){hecho[t]=1;
          const cz=S.min!==''?+S.min:null;
          if(t==='lector'){camina('Camina hasta '+CTL[g],A[i]);paso('🎫','Pasa tu pasabordo por el lector',F.int?'Ten a la mano también el pasaporte o la cédula':'',1,0,n);}
          else if(t==='filtro'){camina('Sigue al control de seguridad',A[i]);paso('🛄','Control de seguridad',`${cz===null?'Fila supuesta':hecho.mig?'Ya contada en la fila que escribiste':'Fila que escribiste (controles juntos)'}. Saca líquidos y computador si te lo piden`,cz!==null?hecho.mig?0:cz:F.int?f.int:f.nal,0,n);}
          else{camina('Sigue a migración',A[i]);paso('🛂',S.bio?'Migración por Biomig':'Migración, fila de ventanillas',cz===null?'Fila supuesta':hecho.filtro?'Ya contada en la fila que escribiste':'Fila que escribiste (controles juntos)',cz!==null?hecho.filtro?0:cz:S.bio?f.bio:f.mig,0,n);}}}}
    const n=L[L.length-1];
    if(k==='bus'){camina('Camina al paradero del bus gratis',L.length-1);const g=t2(n);pts[pts.length-1].salto=1;paso('🚌',`Toma el bus gratis a la Terminal ${g?1:2}`,`Pasa cada 15 minutos. De madrugada no hay: ve en taxi. Si aún no has llegado al aeropuerto, ve directo a la Terminal ${g?1:2}`,23,0,n);}
    else if(k==='check'){camina('Camina al mostrador de '+(S.v?S.v.cm?{AV:'Avianca',LA:'LATAM'}[S.v.cm]:S.v.al:'tu aerolínea'),L.length-1);paso('🧳','Entrega la maleta o recoge tu pasabordo','Fila supuesta',F.int?f.mai:f.mal,0,n);r.check=P.length-1;}
    else if(k==='para'){camina('Camina a '+p.n,L.length-1);paso(p.i,p.n,p.i==='🚻'?'Parada de 5 minutos':'Parada de 15 minutos',p.i==='🚻'?5:15,0,n);}
    else if(F.s)camina('Camina a la sala '+F.s.k,L.length-1);else{camina('Llegas a la zona de '+ZT[F.ctl],L.length-1);paso('👀','Busca tu sala en las pantallas',`La más lejana de esta zona queda a ${Math.round(r.lejos/10)} m`,r.lejos/vel,r.lejos/10);}}
  pts.marcas=marcas;return {P,pts,min:P.reduce((s,p)=>s+p.mi,0),m:Math.round(P.reduce((s,p)=>s+p.m,0)),check:r.check,F,entra:r.entra};}
/* las horas: cuándo empezar y cuándo ya es tarde */
function horas(R,dep){const F=R.F,int=F.int,cd=F.cd,ant=int?60:40,mb=dep-ant*60;let a=mb-(R.min+10)*60,b=dep-20*60-R.min*60,ci=null;
  if(R.check!==undefined){ci=dep-(cd==='JA'?int?70:50:int?60:45)*60;const w=R.P.slice(0,R.check).reduce((s,p)=>s+p.mi,0),q=R.P[R.check].mi;a=Math.min(a,ci-(w+q+10)*60);b=Math.min(b,ci-(w+q)*60);}
  const r5=t=>Math.floor(t/300)*300;return {a:r5(a),b:Math.floor(b/60)*60,sala:mb,puerta:dep-20*60,ci,llega:dep-(int?3:2)*3600};}
const OPC={dir:'Más rápida',sin:'Sin escaleras',com:'Con parada a comer',ban:'Con parada en el baño'};
function calcula(){sel=-1;RU=null;const F=finDe(),i=iniDe();PLANO.ini=i;PLANO.fin=null;$('guiado').hidden=true;
  if(!F||!i||!listoRed){PLANO.ruta=null;return;}
  const O={},com=PL.tiendas.filter(t=>t[1]==='cafe').map(t=>({n:t[0],i:'☕',x:t[2],z:t[3],y:t[4]})),ban=PL.banos.map(b=>({n:b[3],i:'🚻',x:b[0],z:b[1],y:b[2]})),t2=F.ctl==='G'||F.ctl==='H',de=L=>L.filter(p=>p.x>T2X===t2);
  for(const [k,o] of [['dir',{}],['sin',{sin:1}],['com',{para:de(com)}],['ban',{para:de(ban)}]]){if(k==='sin'&&O.dir&&!O.dir.P.some(p=>p.ic==='↗️'))continue;const r=traza(i,F,o);if(r)O[k]=relata(r);}
  if(O.dir&&!O.dir.P.some(p=>p.ic==='↗️')){O.plana=1;}
  const L=Object.keys(OPC).filter(k=>O[k]);if(!L.length){RU={O:null};PLANO.ruta=null;return;}
  if(!O[S.op])S.op=L[0];RU={O,L,F};}
const dep=()=>S.modo==='vuelo'&&S.v?conHora(S.hora,S.v.dep0)||null:conHora(S.hora);
function pRes(){const e=$('sRes'),s=$('sPasos'),F=finDe();s.innerHTML='';if(S.en<3){e.innerHTML='';pinta();return;}
  if(!F){e.innerHTML='';pinta();return;}
  if(!listoRed){e.innerHTML='<p class="tarj">Preparando el mapa…</p>';return;}
  if(!iniDe()){e.innerHTML='<p class="tarj">Falta decir dónde estás para trazar la ruta.</p>';pinta();return;}
  if(!RU||!RU.O){e.innerHTML=`<p class="ojo">Desde ese punto no encontré un camino a ${F.s?'la sala '+F.s.k:'las '+ZT[F.ctl]}. Marca otro punto, o elige una puerta. Si ya pasaste un control que no es el de tu vuelo, pregunta al personal del aeropuerto.</p>`;pinta();return;}
  const {O,L}=RU,R=O[S.op],d=dep(),t=ahora();let h='';
  if(d){const H=horas(R,d),fal=(H.a-t)/60,tar=(H.b-t)/60,sal=(d-t)/60;let c='',m='';
    if(sal<0){c='mal';m='Ese vuelo ya debió salir. Revisa la hora.';}else if(tar<0){c='mal';m='Vas muy justo. Ve directo y avísale ya al personal de tu aerolínea.';}else if(fal<=0){c='ya';m='Ya es hora de ir a la sala.';}else m='Te quedan '+dura(fal)+'.';
    h+=`<div class="hora ${c}"><p class="g">Empieza a ir a tu sala a las</p><div class="h">${hm(H.a)}</div><p class="est">${m}${cuando(H.a)?' Es la hora'+cuando(H.a)+'.':''}</p><dl><dt>A más tardar</dt><dd>${hm(H.b)}</dd><dt>El recorrido con filas toma</dt><dd>${dura(R.min)}</dd>${H.ci?`<dt>Cierra el mostrador${F.cd==='JA'||F.cd==='AV'?'':' (aprox.)'}</dt><dd>${hm(H.ci)}</dd>`:''}<dt>Conviene estar en la sala</dt><dd>${hm(H.sala)}</dd><dt>Cierran la puerta (aprox.)</dt><dd>${hm(H.puerta)}</dd><dt>Sale el vuelo</dt><dd>${hm(d)}</dd></dl><p class="nota">El Dorado pide estar en el aeropuerto desde las ${hm(H.llega)} (${F.int?3:2} horas antes). Las filas son un cálculo: si puedes, sal con más tiempo.</p></div>`;}
  else h+=`<div class="hora"><p class="g">El recorrido con filas toma</p><div class="h">${dura(R.min)}</div><p class="nota">Escribe la hora de salida del vuelo y te digo a qué hora empezar.</p></div>`;
  h+=`<div class="rutas" role="group" aria-label="Opciones de ruta">${L.map(k=>{const r=O[k],q=d&&horas(r,d);return `<button type="button" data-op="${k}" aria-pressed="${k===S.op}"><b>${OPC[k]}</b><small>${k==='dir'?(O.plana?'No tiene escaleras':'Usa escaleras'):k==='sin'?'Usa ascensor':esc((r.P.find(p=>p.ic==='☕'||p.ic==='🚻')||{}).tx||'')} · ${r.m} m caminando</small><em>${dura(r.min)}${q?`<i>desde ${hm(q.a)}</i>`:''}</em></button>`;}).join('')}</div>`;
  h='<button type="button" class="btn pri irya" data-a="ya">▶ Empezar a guiarme</button>'+h+'<button type="button" class="btn ir3d" data-a="tres">🚶 Recorrer esta ruta en 3D</button>';
  if(!O.plana&&!O.sin)h+='<p class="ojo" style="margin-top:8px">No encontré una ruta sin escaleras hasta allá. Pide ayuda en el mostrador de tu aerolínea o en información.</p>';
  if(!F.cd&&S.mal)h+='<p class="nota" style="margin-top:8px">Para contar el mostrador, elige tu vuelo en vez de una sala.</p>';
  e.innerHTML=h;
  s.innerHTML=`<h2>Paso a paso</h2><ol>${R.P.map((p,i)=>`<li><button type="button" data-p="${i}"><i>${p.ic}</i><span><b>${esc(p.tx)}</b>${p.ic==='🚶'?`<small>${esc(enPalabras(R,p))}</small>`:p.su?`<small>${esc(p.su)}</small>`:''}</span><em>${p.m>5?Math.round(p.m)+' m · ':''}${Math.max(1,Math.round(p.mi))} min</em></button></li>`).join('')}</ol>`;
  pinta();}
function pinta(){const R=RU&&RU.O&&RU.O[S.op],F=finDe();PLANO.ruta=R?R.pts:null;
  const f=R&&(F.s||{...R.pts[R.pts.length-1]});PLANO.fin=f?{x:f.x,z:f.z,y:f.y,t:F.s?'Sala '+F.s.k:'Zona de '+ZT[F.ctl]}:null;
  const i=iniDe();if(sel<0&&i&&(R||S.ini!=='gps'))PLANO.niv=nivel(i.y);else if(sel<0&&!R)PLANO.niv=2;pGuiado();ver();pPisos();}
/* sin paso elegido se ve toda la ruta de la terminal donde se está; con uno, solo ese tramo */
function ver(){const R=RU&&RU.O&&RU.O[S.op],i=iniDe();if(sel>=0&&R){const p=R.P[sel],L=R.pts.slice(p.a,p.b+1);PLANO.resalta=[p.a,p.b];PLANO.niv=nivel((L[p.ic==='↗️'||p.ic==='🛗'?0:L.length-1]||L[0]).y);PLANO.encuadra(L,500);return;}
  PLANO.resalta=null;if(R){const t=i.x>T2X;PLANO.encuadra(R.pts.filter(p=>p.x>T2X===t));}else if(i)PLANO.encuadra([i],2200);else PLANO.encuadra([{x:-50,z:-150},{x:8300,z:3100}]);}
function pPisos(){const t2=PLANO.centro()[0]>T2X,R=PLANO.ruta,us=new Set(R?R.filter(p=>p.x>T2X===t2).map(p=>nivel(p.y)):[]);
  $('pisos').innerHTML=(t2?[1,0]:[3,2,...(us.has(1)?[1]:[]),0]).map(k=>`<button type="button" data-k="${k}" class="${us.has(k)?'ruta':''}" aria-pressed="${k===PLANO.niv}">${nomPiso(k,t2)}</button>`).join('')+`<button type="button" data-t="${t2?1:2}">Ir a T${t2?1:2}</button>`;}
function pGuiado(){const e=$('guiado'),R=RU&&RU.O&&RU.O[S.op];e.hidden=!R;if(!R)return;const p=R.P[sel];
  e.innerHTML=`<button type="button" data-g="-1" aria-label="Paso anterior"${sel<0?' disabled':''}>‹</button><p>${p?`${p.ic} ${esc(p.tx)}<small>Paso ${sel+1} de ${R.P.length}</small>`:`Toda la ruta<small>${R.m} m caminando. Toca › para ir paso a paso</small>`}</p><button type="button" data-g="1" aria-label="Paso siguiente"${sel>=R.P.length-1?' disabled':''}>›</button>`;
  document.querySelectorAll('.pasos li').forEach((l,i)=>l.classList.toggle('on',i===sel));}
function todo(){calcula();pRes();}
function aviso(t){const a=$('aviso');a.textContent=t||'';a.hidden=!t;$('mapa').classList.toggle('toca',!!t);}

/* ---------- dónde está ---------- */
function marcar(){aviso('Toca el punto donde estás');$('mapa').scrollIntoView({behavior:'smooth',block:'center'});}
PLANO.tocar=(x,z,k)=>{if(S.ini==='puerta')return;const y=k===3?27:k===2?17:k===1?9:0,n=RED.cerca(x,z,y,150);if(n<0){aviso('Ahí no hay por dónde caminar. Toca dentro del edificio');return;}aviso('');S.pto={x:RED.x(n),z:RED.z(n),y:RED.y(n),t:'Aquí estás'};if(S.ini==='gps')GP.txt='Usamos el punto que marcaste.';pIni();todo();};
function gps(){if(!navigator.geolocation){GP.est='mal';GP.txt='Este navegador no permite usar el GPS. Elige una puerta o marca el punto en el mapa.';pIni();return;}
  GP={est:'busca',txt:'Buscando tu ubicación. Acércate a una ventana si puedes.',p:null};S.pto=null;let m=null,fin=0;pIni();
  const acaba=()=>{if(fin)return;fin=1;navigator.geolocation.clearWatch(id);clearTimeout(t);if(m)ubica(m);};
  const t=setTimeout(()=>{if(m)acaba();},9000),id=navigator.geolocation.watchPosition(p=>{const c=p.coords;if(!m||c.accuracy<m.accuracy)m={latitude:c.latitude,longitude:c.longitude,accuracy:c.accuracy};if(m.accuracy<=12)acaba();},
    e=>{if(m){acaba();return;}if(fin)return;fin=1;navigator.geolocation.clearWatch(id);clearTimeout(t);GP.est='mal';GP.txt=e.code===1?'No diste permiso para usar la ubicación. Actívalo en los ajustes del navegador, o elige una puerta.':'El teléfono no encontró tu ubicación. Elige una puerta o marca el punto en el mapa.';pIni();},{enableHighAccuracy:true,maximumAge:5000,timeout:20000});}
function ubica(c){if(S.ini!=='gps')return;const [x,z]=UBI.deLL(c.latitude,c.longitude),r=Math.max(5,c.accuracy);
  /* el punto donde se puede caminar más cercano, en cada piso */
  const L=[0,9,17,27].map(y=>({y,n:RED.cerca(x,z,y,Math.max(600,Math.min(1500,r*10)))})).filter(q=>q.n>=0).map(q=>({...q,d:Math.hypot(RED.x(q.n)-x,RED.z(q.n)-z)}));
  if(!L.length){const d=Math.min(...PL.entradas.map(e=>Math.hypot(e[2]-x,e[3]-z)))/10000;GP={est:'mal',txt:`${d<1?`Estás a unos ${Math.round(d*100)*10} metros de la entrada más cercana`:`Estás a unos ${d<10?d.toFixed(1).replace('.',','):Math.round(d)} km del aeropuerto`}. Cuando llegues, inténtalo otra vez o elige la puerta por la que vas a entrar.`,p:null};S.pto=null;PLANO.gps=null;pIni();todo();return;}
  const md=Math.min(...L.map(q=>q.d)),V=L.filter(q=>q.d<md+Math.max(200,r*10)),q=V.find(q=>q.y===17)||V[0];GP={est:'ok',p:{x,z},V,pisos:V.map(q=>nivel(q.y)),txt:`Tu ubicación tiene un margen de unos ${Math.round(r)} metros${r>30?', que es bastante: revisa el punto en el mapa':''}. El GPS no sabe el piso: confírmalo aquí.`};
  PLANO.gps={x,z,r};S.pto={x:RED.x(q.n),z:RED.z(q.n),y:RED.y(q.n),t:'Aquí estás'};pIni();todo();}

/* ---------- botones ---------- */
function elige(v){S.v=v;S.sala=v.sa||'';if(S.en<1)S.en=1;S.hora=h24(v.dep);S.op='dir';mano=false;acomoda();pDest();pIni();pAj();todo();}
$('col').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const sg=b.closest('[data-seg]'),a=b.dataset.a;
  if(sg){const k=b.dataset.k,c=sg.dataset.seg;
    if(c==='modo'){if(S.modo===k)return;S.modo=k;S.sala='';if(k==='sala')S.hora='';else if(S.v)S.hora=h24(S.v.dep);puesta=0;acomoda();if(!finDe()&&S.ini==='puerta')pIni();pDest();pAj();todo();}
    else if(c==='ini'){if(S.ini===k)return;S.ini=k;puesta=0;S.pto=null;GP={est:'',txt:'',p:null};PLANO.gps=null;aviso('');pIni();todo();if(k==='mapa')marcar();}
    else if(c==='piso'){const q=GP.V.find(q=>nivel(q.y)===+k);S.pto={x:RED.x(q.n),z:RED.z(q.n),y:RED.y(q.n),t:'Aquí estás'};pIni();todo();}
    else{S[c]=c==='mal'||c==='bio'?k==='1':k;if(c==='fila')S.min='';guarda();pAj();todo();}
    const f=document.querySelector(`[data-seg=${c}] [data-k="${k}"]`);if(f)f.focus({preventScroll:true});return;}
  if(b.dataset.v){const v=VUE.find(q=>q.id===b.dataset.v);v.dep0=v.dep;elige(v);ir(1);}
  else if(b.dataset.op){S.op=b.dataset.op;sel=-1;pRes();document.querySelector(`[data-op=${S.op}]`).focus({preventScroll:true});}
  else if(b.dataset.en){const k=+b.dataset.en;if(k===0){S.v=null;S.sala='';S.hora='';puesta=0;}ir(k);}
  else if(a==='sig0'||a==='sig1'||a==='sig2')ir(+a[3]+1);
  else if(a==='ya')ACO.abre();
  else if(a==='mano'||a==='mNo'){mano=a==='mano';pDest();}
  else if(a==='mOk'){const cd=$('mAl').value,t=conHora($('mHo').value),m=$('mMal');if(!t){m.textContent='Falta la hora de salida.';m.hidden=false;$('mHo').focus();return;}const nu=$('mNu').value.replace(/\D/g,''),al=NOMAL.find(q=>q[1]===cd)[0];elige({id:'mano',n:nu?cd+' '+nu:'Tu vuelo',cd,al,ci:'',z:$('mZo').value,dep:t});ir(1);}
  else if(a==='ter'){acomoda();todo();$('fPta').focus({preventScroll:true});}
  else if(a==='tres')TRES.abre(RU.O[S.op]);else if(a==='gps')gps();else if(a==='alMapa')marcar();});
$('col').addEventListener('input',e=>{if(e.target.id==='fQ'){S.q=e.target.value;$('lis').innerHTML=lista();}});
$('col').addEventListener('change',e=>{const t=e.target,i=t.id;
  if(i==='fSala'){S.sala=t.value;const v=S.modo==='sala'&&enUso().get(S.sala);if(v)S.hora=h24(v.dep);acomoda();pDest();pAj();todo();$('fSala')?.focus({preventScroll:true});}else if(i==='fHora'){S.hora=t.value;pRes();}else if(i==='fPta'){S.pta=t.value;ptaDe[S.pta[1]]=S.pta;puesta=0;guarda();pIni();$('fPta').focus({preventScroll:true});todo();}
  else if(i==='fMin'){S.min=t.value===''?'':String(Math.max(0,Math.min(240,Math.round(+t.value)||0)));pAj();todo();}});
$('pisos').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t){const t2=b.dataset.t==='2',R=PLANO.ruta,L=R?R.filter(p=>p.x>T2X===t2):[];PLANO.niv=L.length?nivel(L[0].y):t2?0:2;PLANO.encuadra(L.length?L:t2?[{x:11150,z:250},{x:13300,z:560}]:[{x:-50,z:-150},{x:8300,z:3100}]);}else PLANO.niv=+b.dataset.k;pPisos();};
document.querySelector('.zoom').onclick=e=>{const z=e.target.closest('button')?.dataset.z;if(z==='0'){sel=-1;pinta();}else if(z)PLANO.acerca(z==='1'?1.5:1/1.5);};
const irA=i=>{sel=i;ver();pPisos();pGuiado();};
$('guiado').onclick=e=>{const g=e.target.closest('button')?.dataset.g;if(!g)return;const n=RU.O[S.op].P.length;sel=Math.max(-1,Math.min(n-1,sel+ +g));if(sel<0)pinta();else irA(sel);$('guiado').querySelector(`[data-g="${g}"]`).focus({preventScroll:true});};
$('sPasos').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;irA(+b.dataset.p);$('mapa').scrollIntoView({behavior:'smooth',block:'nearest'});};
PLANO.alCambiar=()=>ver();
/* ---------- arranque ---------- */
function tema(d){document.documentElement.classList.toggle('dark',d);document.documentElement.classList.toggle('dark-mode',d);document.documentElement.style.colorScheme=d?'dark':'light';$('tema').textContent=d?'☀️':'🌙';$('tema').setAttribute('aria-label',d?'Versión clara':'Versión oscura');ESTILO.aplica(d);PLANO.pide();}
$('tema').onclick=()=>{const d=!document.documentElement.classList.contains('dark');try{localStorage.setItem(ESTILO.TKEY,d?'1':'0');}catch(e){}tema(d);};
tema(ESTILO.oscuroGuardado());if(location.protocol==='file:')$('menu').href='../index.html';
const reloj=()=>{$('reloj').textContent=hm(ahora());};reloj();setInterval(()=>{reloj();if(!document.hidden&&RU&&RU.O&&dep()&&!document.activeElement?.closest('#sRes')){const s=sel;pResHora();sel=s;}},20000);
/* cada rato cambia solo el aviso de cuánto falta */
function pResHora(){const y=document.querySelector('#sRes .hora');if(!y)return;const s=sel,g=PLANO.niv;const t=document.createElement('div');const R=RU.O[S.op],d=dep(),H=horas(R,d),n=ahora(),fal=(H.a-n)/60,tar=(H.b-n)/60;t.textContent=d<n?'Ese vuelo ya debió salir. Revisa la hora.':tar<0?'Vas muy justo. Ve directo y avísale ya al personal de tu aerolínea.':fal<=0?'Ya es hora de ir a la sala.':'Te quedan '+dura(fal)+'.'+(cuando(H.a)?' Es la hora'+cuando(H.a)+'.':'');y.className='hora '+(d<n||tar<0?'mal':fal<=0?'ya':'');const p=y.querySelector('.est');if(p.textContent!==t.textContent)p.textContent=t.textContent;}
pDest();pIni();pAj();pinta();trae();
setTimeout(()=>RED.abre().then(()=>{listoRed=true;todo();}).catch(()=>{$('sRes').innerHTML='<p class="ojo">Este navegador es muy antiguo para trazar la ruta. Actualízalo o usa otro.</p>';}),60);
window.__guiaP={TRES,ACO,TAB,pon,ir,validaT,deTablero,indica,S,RED,PLANO,UBI,elige,ubica,horas,get RU(){return RU;},get VUE(){return VUE;},todo,irA};
