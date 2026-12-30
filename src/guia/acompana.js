/* v180: el acompañante. Una indicación a la vez, la persona dice cuándo la cumplió, y aquí se le dice si va a tiempo.
   Si se pierde, dice qué ve cerca y la ruta se rehace desde ahí. Nada de dónde está se guarda. */
const ACO=(function(){
  const c=document.createElement('section');c.id='aco';c.hidden=true;c.setAttribute('role','dialog');c.setAttribute('aria-modal','true');c.setAttribute('aria-label','Guía paso a paso');
  c.innerHTML=`<header><div class="acv"></div><button type="button" data-c="v" aria-pressed="false" aria-label="Leer en voz alta">🔊</button><button type="button" data-c="x" aria-label="Cerrar la guía">✕</button></header><div class="avs" role="alert"></div><div class="acr" role="status"></div>
   <div class="acm"></div><div class="act"><div class="acp" aria-hidden="true"></div><div class="aci"></div><div class="acb"></div></div>`;
  document.body.append(c);const q=s=>c.querySelector(s);
  let i=0,voz=false,modo='paso',antes=null,malo=null,luz=null,hueco=null,busco='',filas={};
  const R=()=>RU&&RU.O&&RU.O[S.op];
  function di(t){if(!voz||c.hidden||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/(\d+) m\b/g,'$1 metros')),V=speechSynthesis.getVoices(),w=V.find(v=>/^es[-_](CO|419|US|MX)/i.test(v.lang))||V.find(v=>/^es/i.test(v.lang));if(w)u.voice=w;u.lang=w?w.lang:'es-CO';speechSynthesis.speak(u);}
  const min=(p,k)=>k in filas?filas[k]:p.mi;
  /* lo que falta de camino contra la hora de abordar */
  function ritmo(){const r=R(),d=dep();if(!r||!d)return ['','Escribe la hora de tu vuelo y te digo si vas a tiempo.'];const f=modo==='fin'?0:r.P.slice(i).reduce((s,p,k)=>s+min(p,i+k),0),H=horas(r,d),n=ahora(),sob=(H.sala-n)/60-f,cie=(H.puerta-n)/60-f;
    if(S.v&&S.v.est&&S.v.est.k==='can')return ['mal','El tablero muestra el vuelo cancelado. Habla con tu aerolínea.'];
    if(d<n)return ['mal','La hora de salida ya pasó. Habla con tu aerolínea.'];const es=S.v&&S.v.est?S.v.est.k:'';if(es==='cie'||es==='ult')return ['mal',es==='ult'?'Último llamado. Ve directo a la sala.':'La sala aparece cerrada. Habla ya con tu aerolínea.'];
    if(es==='sal'&&modo!=='fin')return ['ya','El tablero ya dice «En sala». Ve directo.'];
    if(es==='abo')return [modo==='fin'?'bien':'ya',modo==='fin'?'Tu vuelo está abordando.':'Tu vuelo ya está abordando. Ve directo a la sala.'];
    if(modo==='fin')return [n>H.sala?'ya':'bien',n>H.sala?'Ya debería estar abordando. Atento al llamado.':`El abordaje empieza cerca de las ${hm(H.sala)}`];
    if(cie<0)return ['mal','Con las filas que calculamos podrías no alcanzar. Ve directo y avísale a tu aerolínea.'];
    if(sob<0)return ['ya',`Vas justo: la puerta cierra a las ${hm(H.puerta)}. Ve directo.`];
    return ['bien',`Vas bien: te sobran ${dura(sob)} antes del abordaje.`];}
  function cab(){const v=S.modo==='vuelo'&&S.v,d=dep(),F=finDe();q('.acv').innerHTML=`<b>${v?esc(v.n+(v.ci?' a '+v.ci:'')):'Sala '+esc(S.sala)}</b><small>${[F&&F.s?'Sala '+F.s.k:v?salaTx(v):'',d?'sale '+hm(d):'',v&&v.est?esc(v.est.t):''].filter(Boolean).join(' · ')}</small>`;}
  const detalle=(r,p)=>p.ic==='🚶'?enPalabras(r,p):p.su;
  const HECHO={'🚶':'Ya llegué','↗️':'Ya subí o bajé','🛗':'Ya salí del ascensor','🚌':'Ya me bajé del bus','🎫':'Ya pasé','🛄':'Ya pasé seguridad','🛂':'Ya pasé migración','🧳':'Ya entregué','☕':'Listo, sigo','🚻':'Listo, sigo','👀':'Ya vi mi sala'};
  function pinta(){if(c.hidden)return;cab();const [k,t]=ritmo(),e=q('.acr');e.className='acr '+k;if(e.textContent!==t)e.textContent=t;const r=R(),P=q('.acp'),I=q('.aci'),B=q('.acb');
    if(modo==='perdido'){pPerdido();return;}
    if(!r){I.innerHTML='<div class="acn"><b>No encontré camino desde ahí</b><small>Dime qué ves cerca y lo intento otra vez.</small></div>';B.innerHTML='<button type="button" class="btn pri" data-c="perdido">Decir dónde estoy</button>';P.innerHTML='';return;}
    if(i>=r.P.length)modo='fin';P.innerHTML=r.P.map((_,j)=>`<i class="${j<i||modo==='fin'?'h':j===i?'a':''}"></i>`).join('');
    if(modo==='fin'){const F=r.F;I.innerHTML=`<span class="acg">🏁</span><div class="acn"><b>${F.s?'Llegaste a la sala '+F.s.k:'Llegaste a la zona de '+ZT[F.ctl]}</b><small>${F.s?'Mira que la pantalla de la sala muestre tu vuelo.':'Todavía no han asignado la sala.'} Deja esta página abierta: si el tablero cambia, te aviso.</small></div>`;
      B.innerHTML='<button type="button" class="btn" data-c="-">Atrás</button><button type="button" class="btn pri" data-c="x">Terminar</button>';return;}
    const p=r.P[i],s=r.P[i+1],fila=p.ic==='🛄'||p.ic==='🛂'||p.ic==='🧳',m=min(p,i);
    I.innerHTML=`<span class="acg">${p.ic}</span><div class="acn"><small>Paso ${i+1} de ${r.P.length} · ${p.m>5?Math.round(p.m)+' m · ':''}${Math.max(1,Math.round(m))} min</small><b>${esc(p.tx)}</b><small>${esc(fila?p.su.replace(/^Fila[^.]*\.? ?/,''):detalle(r,p)||'')}</small>${s?`<small class="sig">Después: ${esc(s.tx[0].toLowerCase()+s.tx.slice(1))}</small>`:''}</div>
      ${fila?`<div class="acf"><span class="eti">¿Cómo ves la fila?</span>${seg('acfila',[['6','Corta'],['20','Normal'],['45','Larga']],i in filas?String(filas[i]):'')}</div>`:''}`;
    B.innerHTML=`<button type="button" class="btn" data-c="-"${i?'':' disabled'}>Atrás</button><button type="button" class="btn pri" data-c="+">✓ ${HECHO[p.ic]||'Listo'}</button><button type="button" class="btn" data-c="perdido">Estoy perdido</button><button type="button" class="btn" data-c="tres">Ver en 3D</button>`;}
  /* qué se ve cerca: salas, tiendas, baños y puertas, con su piso */
  let LUG=null;
  function lugares(){if(LUG)return LUG;const L=[],pon=(n,x,z,y)=>{const t2=x>T2X;L.push({n,x,z,y,s:`Terminal ${t2?2:1}, ${nomPiso(nivel(y),t2).toLowerCase()}`});};for(const s of SALAS)pon('Sala '+s.k,s.x,s.z,s.y);for(const [g,Q] of PL.sitios)if(!/^(Salas de|Puertas de)/.test(g))for(const s of Q)pon(s[0].replace(/, (piso \d|entrepiso|Terminal 2)$/,''),s[1],s[2],s[3]);
    for(const t of PL.tiendas)pon(t[0],t[2],t[3],t[4]);for(const b of PL.banos)pon(b[3]||'Baño',b[0],b[1],b[2]);const V=new Set();return LUG=L.filter(l=>{const k=l.n+l.s+Math.round(l.x/200)+'|'+Math.round(l.z/200);if(V.has(k))return false;V.add(k);return true;});}
  const donde=()=>{const r=R();return r&&r.pts[(r.P[Math.min(i,r.P.length-1)]||{a:0}).a]||iniDe();};
  function lisPer(){const a=donde(),t=plano(busco).trim(),L=lugares().filter(l=>!t||plano(l.n).includes(t)).map(l=>({l,d:a?Math.hypot(l.x-a.x,l.z-a.z)+Math.abs(l.y-a.y)*40:0})).sort((x,y)=>x.d-y.d).slice(0,t?30:14);
    return L.length?`<ul class="vue">${L.map(({l})=>`<li><button type="button" data-l="${lugares().indexOf(l)}"><b>${esc(l.n)}</b><span>${esc(l.s)}</span></button></li>`).join('')}</ul>`:'<p class="nota">No encontré ese sitio. Prueba con otro nombre.</p>';}
  function pPerdido(){q('.acp').innerHTML='';const I=q('.aci'),f=document.activeElement&&document.activeElement.id==='acQ';if(!f)I.innerHTML=`<div class="acl"><b>¿Qué ves cerca de ti?</b><input type="search" id="acQ" value="${esc(busco)}" placeholder="Una sala, una tienda, un baño…" autocomplete="off" aria-label="Sitio que ves cerca"><div id="acL">${lisPer()}</div><div id="acG"></div></div>`;
    const g=$('acG');if(g)g.innerHTML=S.ini==='gps'&&GP.txt?`<p class="${GP.est==='mal'?'ojo':'nota'}" role="status">${GP.txt}</p>${GP.p&&GP.V.length>1?seg('piso',GP.V.map(v=>[String(nivel(v.y)),nomPiso(nivel(v.y),v.y>=0&&GP.p.x>T2X)]),String(nivel(S.pto?S.pto.y:0))):''}`:'';
    q('.acb').innerHTML=`<button type="button" class="btn" data-c="vuelve">Volver</button>${S.ini==='gps'&&GP.p?'<button type="button" class="btn pri" data-c="gpsok">Seguir desde aquí</button>':'<button type="button" class="btn" data-c="gps">Usar mi GPS</button>'}`;}
  function ve(){const r=R();if(c.hidden||!r)return;if(modo==='fin'){sel=r.P.length-1;}else sel=Math.min(i,r.P.length-1);ver();pPisos();}
  function habla(){const r=R();if(!r)return;const p=r.P[i];di(modo==='fin'?q('.aci b').textContent:p?p.tx+'. '+(detalle(r,p)||''):'');}
  function va(j){const r=R();if(!r)return;if(j>i&&r.check!==undefined&&i>=r.check)entrego();i=Math.max(0,Math.min(r.P.length,j));modo=i>=r.P.length?'fin':'paso';if(modo==='fin')i=r.P.length;pinta();ve();habla();}
  /* lo de la maleta ya quedó hecho: si se rehace la ruta, no se vuelve al mostrador */
  function entrego(){if(malo===null)malo=S.mal;}
  function pone(p){if(malo!==null)S.mal=false;if(/^(com|ban)$/.test(S.op))S.op='dir';S.ini=S.ini==='gps'&&!p?'gps':'mapa';if(p)S.pto=p;puesta=0;i=0;filas={};modo='paso';busco='';pIni();calcula();pRes();pinta();ve();habla();}
  /* cambió la sala a mitad de camino: la ruta nueva empieza en el paso donde va */
  function desdeAqui(){if(c.hidden)return;const p=donde();if(i===0&&modo==='paso')return;if(malo!==null)S.mal=false;S.ini='mapa';S.pto={x:p.x,z:p.z,y:p.y,t:'Aquí estás'};puesta=0;i=0;filas={};if(modo==='fin')modo='paso';setTimeout(()=>{ve();pinta();},0);}
  function abre(){if(!R())return;i=0;modo='paso';filas={};malo=null;antes=document.activeElement;hueco=document.createComment('');$('mapa').before(hueco);q('.acm').append($('mapa'));c.hidden=false;document.documentElement.classList.add('con3d','conaco');pAvs();pinta();requestAnimationFrame(ve);habla();q('[data-c="+"]').focus();
    try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>{c.hidden?l.release():luz=l;}).catch(()=>{});}catch(e){}}
  function cierra(){if(c.hidden)return;c.hidden=true;hueco.replaceWith($('mapa'));document.documentElement.classList.remove('con3d','conaco');if(window.speechSynthesis)speechSynthesis.cancel();if(luz){luz.release().catch(()=>{});luz=null;}if(malo!==null){S.mal=malo;malo=null;}sel=-1;pIni();pAj();todo();const b=document.querySelector('.irya');if(b)b.focus({preventScroll:true});}
  c.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.c,sg=b.closest('[data-seg]');
    if(sg){if(sg.dataset.seg==='acfila'){filas[i]=+b.dataset.k;pinta();}else if(sg.dataset.seg==='piso'){const w=GP.V.find(w=>nivel(w.y)===+b.dataset.k);S.pto={x:RED.x(w.n),z:RED.z(w.n),y:RED.y(w.n),t:'Aquí estás'};pinta();}return;}
    if(b.dataset.l){const l=lugares()[+b.dataset.l],n=RED.cerca(l.x,l.z,l.y,150);if(n<0)return;pone({x:RED.x(n),z:RED.z(n),y:RED.y(n),t:'Aquí estás'});return;}
    if(k==='x')cierra();else if(k==='+')va(i+1);else if(k==='-')va(modo==='fin'?R().P.length-1:i-1);else if(k==='perdido'){modo='perdido';busco='';pinta();}
    else if(k==='vuelve'){modo='paso';if(!R()){cierra();return;}pinta();ve();}else if(k==='gps'){S.ini='gps';gps();pinta();}else if(k==='gpsok')pone(null);
    else if(k==='tres'){const r=R();TRES.abre(r,indica(r).C[r.P[Math.min(i,r.P.length-1)].a]);}
    else if(k==='v'){voz=!voz;b.setAttribute('aria-pressed',voz);if(voz)habla();else if(window.speechSynthesis)speechSynthesis.cancel();}});
  c.addEventListener('input',e=>{if(e.target.id==='acQ'){busco=e.target.value;$('acL').innerHTML=lisPer();}});
  c.addEventListener('keydown',e=>{if(e.key==='Tab'){const L=[...c.querySelectorAll('button,input,canvas')].filter(b=>b.offsetParent&&!b.disabled),a=L[0],z=L[L.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!c.hidden&&$('tres').hidden)cierra();});
  setInterval(()=>{if(!c.hidden&&!document.hidden&&modo!=='perdido'){const [k,t]=ritmo(),e=q('.acr');e.className='acr '+k;if(e.textContent!==t)e.textContent=t;}},15000);
  return {abre,cierra,pinta,di,desdeAqui,va,ritmo,get on(){return !c.hidden;},get i(){return i;},get modo(){return modo;}};
})();
