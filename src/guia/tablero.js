/* v180: los vuelos y las salas son los del tablero público de salidas de El Dorado (OPAIN), y de nadie más.
   El teléfono de la persona lee la misma dirección pública que usa la página del aeropuerto; aquí no se guarda ninguna copia. */
const URLS='https://api.eldorado.aero/api/v2/flights/departures';
const TAB={act:0,mal:'',val:null};
/* las horas llegan con o sin zona horaria; sin ella son de Bogotá */
function fch(s){if(s===null||s===undefined||s==='')return 0;if(typeof s==='number')return s>1e11?s/1000:s;s=String(s).trim().replace(' ','T');const t=Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(s)?s:s+(/T/.test(s)?'':'T00:00')+'-05:00');return t?t/1000:0;}
/* estado: lo que se muestra es el texto del tablero; esto solo dice qué hacer con él */
function estDe(s){const t=String(s&&(s.es||s.en)||'').trim(),x=plano([s&&s.es,s&&s.en,s&&s.code].filter(Boolean).join(' '));
  const k=/cancel/.test(x)?'can':/despeg|depart|salio/.test(x)?'fue':/ultim|final|last call/.test(x)?'ult':/cerrad|clos/.test(x)?'cie':/abord|embarc|board/.test(x)?'abo':/en sala/.test(x)?'sal':/demor|retras|delay/.test(x)?'dem':'';
  return {k,t:{Despego:'Despegó',Aterrizo:'Aterrizó'}[t]||t||'Programado'};}
/* la sala publicada, en el plano. Las que cambian de nacional a internacional tienen dos nombres en el mismo punto: se usa el del lado del vuelo */
const pega=s=>String(s||'').toUpperCase().replace(/^(SALA|PUERTA|GATE)/,'').replace(/[^A-Z0-9]/g,'').replace(/^([A-H])0+(?=\d)/,'$1');
function salaOp(g,z){const k=pega(g);if(!k)return null;let s=SALAS.find(q=>pega(q.k)===k)||(/^[A-H]\d+$/.test(k)?SALAS.find(q=>pega(q.k).slice(0,-1)===k&&/[A-Z]$/.test(pega(q.k))):SALAS.find(q=>pega(q.k)===k.replace(/[A-F]$/,'')));if(!s)return null;
  const bien=q=>z==='int'?q.ctl==='AB':q.ctl!=='AB';if(!bien(s)){const o=SALAS.find(q=>q!==s&&bien(q)&&Math.hypot(q.x-s.x,q.z-s.z)<30&&Math.abs(q.y-s.y)<4);if(o)s=o;}return s;}
/* mientras no asigna la sala, el tablero publica solo la zona: AB, C, D, G o H */
const soloZona=g=>/^(AB|[A-H])$/.test(pega(g));
const zonaLetra=g=>{const l=pega(g)[0];return !l?'':l==='A'||l==='B'?'AB':'CDGH'.includes(l)?l:'';};
function deTablero(J){const n=ahora(),L=[],vis=new Set();for(const f of J&&Array.isArray(J.flights)?J.flights:[]){const cd=String(f.airline&&f.airline.code||'').toUpperCase(),nu=String(f.number||'').replace(/^0+(?=\d)/,''),prog=fch(f.scheduleDate),dep=fch(f.actualDate)||fch(f.estimatedDate)||prog;/* igual que la página: actualDate trae la hora vigente aunque no haya salido */if(!nu||!dep)continue;
    const id=cd+nu+'|'+(prog||dep);if(vis.has(id))continue;vis.add(id);const est=estDe(f.status);if(est.k==='fue'||dep<n-(est.k==='cie'?600:2700))continue;
    const z=f.flighttype==='I'?'int':'nal',g0=String(f.gate||'').trim(),zo=soloZona(g0)?pega(g0):'',gate=zo?'':g0,s=salaOp(gate,z),ter=+(/[12]/.exec(String(f.terminal||''))||[0])[0];
    L.push({id,op:1,n:(cd+' '+nu).trim(),cd,al:(NOMAL.find(q=>q[1]===cd)||[String(f.airline&&f.airline.name||cd)])[0],ci:String(f.city&&(f.city.es||f.city.en)||''),z,dep,prog,gate,zo,sa:s?s.k:'',ter,est});}
  /* un mismo avión sale con varios números: misma hora, destino y sala. El mostrador es el de Avianca o LATAM si solo una de las dos está en el grupo */
  const G=new Map();for(const v of L){const k=[v.prog,v.ci,v.gate||v.zo].join('|');G.has(k)?G.get(k).push(v):G.set(k,[v]);}
  for(const g of G.values()){const p=g.filter(v=>v.cd==='AV'||v.cd==='LA');if(p.length===1)for(const v of g)if(v!==p[0]){v.cm=p[0].cd;v.con=p[0].n;}}
  return L.sort((a,b)=>a.dep-b.dep||a.n.localeCompare(b.n));}
/* revisa cada vuelo contra el plano: con sala, sin publicar, sala que no está en el plano, y sala que no cuadra con el tipo de vuelo o la terminal */
function validaT(L){const V={n:L.length,con:0,sin:0,zona:0,falta:[],raro:[]};for(const v of L){if(!v.gate){v.zo?V.zona++:V.sin++;const z=zonaLetra(v.zo);if(z&&((v.z==='int')!==(z==='AB')||v.ter&&(v.ter===2)!==esT2(z))){v.raro=1;V.raro.push(v.n+' '+v.zo);}continue;}if(!v.sa){V.falta.push(v.n+' '+v.gate);continue;}V.con++;const c=salaDe(v.sa).ctl;if((v.z==='int')!==(c==='AB')||v.ter&&(v.ter===2)!==esT2(c)){v.raro=1;V.raro.push(v.n+' '+v.gate);}}return V;}
/* dónde salen hoy los demás vuelos de esa aerolínea, para el que todavía no tiene sala */
const usual=v=>{const C={};for(const q of VUE||[])if(q.op&&q.cd===v.cd&&q.z===v.z){const z=zonaLetra(q.gate||q.zo);if(z)C[z]=(C[z]||0)+1;}return Object.keys(C).sort((a,b)=>C[b]-C[a])[0]||'';};
const viejo=()=>TAB.act?Math.round((ahora()-TAB.act)/60):0;
const hace=()=>{const m=viejo();return m<2?'recién actualizado':m<90?`actualizado hace ${m} min`:`actualizado a las ${hm(TAB.act)}${cuando(TAB.act)}`;};
const URLT='https://eldorado.aero/vuelos/salidas';
function pon(J){const L=deTablero(J);if(J&&J.flights)TAB.act=J.act||ahora();TAB.mal='';
  if(!J||!Array.isArray(J.flights))TAB.mal='No se pudo traer el tablero de salidas de El Dorado.';else if(viejo()>360)TAB.mal='El tablero de salidas no se actualiza desde hace varias horas.';else if(!L.length)TAB.mal='El tablero de El Dorado no muestra salidas en este momento.';
  if(TAB.mal){if(!VUE||!VUE.length||J&&J.flights||viejo()>360){VUE=[];TAB.val=null;}}else{VUE=L;TAB.val=validaT(L);}
  falla=VUE.length?'':TAB.mal;
  const v=S.v;if(v&&v.op){const q=VUE.find(q=>q.id===v.id);if(q)cambia(v,q);}
  else if(S.en===0&&!mano&&document.activeElement?.id!=='fSala'){if($('lis'))$('lis').innerHTML=lista();else pDest();}}
let pide1=0;
async function trae(){if(pide1)return;pide1=1;let J=null;try{const r=await fetch(URLS,{credentials:'omit',referrerPolicy:'no-referrer'});if(r.ok)J=await r.json();}catch(e){}pide1=0;if(J&&Array.isArray(J.flights)||VUE===null)pon(J);else pinta5();}
setInterval(()=>{if(!document.hidden)trae();},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)trae();});
/* sin señal: la lista queda, pero dice de qué hora es */
function pinta5(){if(S.en===0&&$('lis')&&viejo()>5)$('lis').innerHTML=lista();}
/* lo que cambió en el tablero mientras la persona usa la guía */
function cambia(a,b){const T=[];let ruta=false;
  if(b.est.k==='can'&&a.est.k!=='can')T.push(['mal',`El Dorado muestra tu vuelo ${b.n} como cancelado. Habla con ${b.al}.`]);
  if(b.gate!==a.gate&&b.gate){T.push(['ojo',a.gate?`Cambió la sala: ahora es la ${b.gate}. Antes era la ${a.gate}.`:`Ya publicaron tu sala: es la ${b.gate}.`]);ruta=true;}
  else if(b.gate!==a.gate){T.push(['ojo','El tablero ya no muestra la sala. Espera a que la publiquen de nuevo.']);ruta=true;}
  else if(b.zo!==a.zo){if(b.zo)T.push(['ojo',`Cambió la zona de tu vuelo: ahora es la ${ZT[zonaLetra(b.zo)]||b.zo}.`]);ruta=true;}
  if(Math.abs(b.dep-a.dep)>=300)T.push(['ojo',`Nueva hora de salida: ${hm(b.dep)}. Antes era ${hm(a.dep)}.`]);
  if(b.est.k!==a.est.k&&b.est.k!=='can'&&/abo|ult|cie|sal/.test(b.est.k))T.push([/abo|sal/.test(b.est.k)?'ojo':'mal',b.est.k==='sal'?'El tablero ya dice «En sala»: ve a tu sala.':b.est.k==='abo'?'Tu vuelo ya está abordando.':b.est.k==='ult'?'Último llamado de tu vuelo. Ve directo a la sala.':'El tablero muestra la sala cerrada. Habla ya con el personal de tu aerolínea.']);
  const igual=!T.length&&b.est.t===a.est.t&&b.dep===a.dep&&b.ter===a.ter&&!ruta;S.v=b;b.dep0=b.dep;S.hora=h24(b.dep);if(ruta)S.sala=b.sa;if(igual)return;
  if(ruta)ACO.desdeAqui();acomoda();pDest();if(ruta)calcula();
  if(T.length)avisa(T);pRes();ACO.pinta();}
/* avisos: quedan a la vista hasta que la persona los cierra */
let AVS=[];
function avisa(T){AVS=T.concat(AVS).slice(0,4);pAvs();try{navigator.vibrate&&navigator.vibrate([200,100,200]);}catch(e){}ACO.di(T.map(t=>t[1]).join(' '));}
function pAvs(){for(const e of document.querySelectorAll('.avs'))e.innerHTML=AVS.map(([k,t],i)=>`<p class="ojo ${k==='mal'?'mal':''}"><span>${esc(t)}</span><button type="button" data-av="${i}" aria-label="Quitar el aviso">✕</button></p>`).join('');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-av]');if(b){AVS.splice(+b.dataset.av,1);pAvs();}});
