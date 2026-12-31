/* ===================== v99: OPERACIÓN EN TIEMPO REAL (página tiempo-real/) =====================
   Página propia que arranca ya en vivo: mapa de ocupación con lo último del robot (OpenSky y
   segunda red, o el archivo de OPAIN si se cargó), la hora de la última actualización siempre a la
   vista y, en un apartado aparte, la distribución del Swing gate (PSN 17, 19, 20, 22 y 24): si cada
   una está libre o con avión y si su sala trabaja como nacional (C) o internacional (B).
   El robot toma una foto cada 5 min; la página la revisa cada minuto (VIVO, 28-envivo.js). */
if(PAGINA==='vivo')(function(){
  const SW=['17','19','20','22','24'];
  /* aerolíneas que en El Dorado solo vuelan nacional; las de afuera son internacionales.
     Avianca, LATAM y Wingo hacen las dos cosas: sin ruta conocida quedan «por confirmar». */
  const SOLO_NAL=['NSE','EFY','JEC','SRC','KRE','ARP','ADA','SAR','LCO'];
  const AMBAS=['AVA','AVR','ARE','RPB','LAE','TPA','AVH','HK'];
  const TV={revisado:0,tab:'ocu'};
  LAY.ocu=true;try{applyLayers();}catch(e){}
  const panel=$('tvPanel');panel.hidden=false;
  /* en teléfono vertical arranca plegado (se ve la hora de actualización y el mapa); se despliega con ▾ o con las pestañas */
  if(matchMedia('(max-width:899px) and (orientation:portrait)').matches)panel.classList.add('min');

  /* v100: colores de este módulo: el tipo de operación manda sobre contacto/remota */
  const OPCOL={nal:'#059669',int:'#db2777','?':'#d97706'};
  window.TV_OPCOL=OPCOL;
  function tipoVuelo(a){
    if(!a)return null;
    if(a.intl===true)return{t:'int',seguro:true};
    if(a.intl===false)return{t:'nal',seguro:true};
    const cs=(a.cs||a.matricula||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(!cs)return{t:'?',seguro:false};
    if(/^JEC587/.test(cs)||/^AVA0?\d{1,3}$/.test(cs))return{t:'int',seguro:false}; /* v169: JetSMART a Santiago y Avianca de tres cifras */
    if(/^HK/.test(cs)||SOLO_NAL.includes(cs.slice(0,3)))return{t:'nal',seguro:false};
    if(AMBAS.includes(cs.slice(0,3))||AMBAS.includes(cs.slice(0,2)))return{t:'?',seguro:false};
    if(/^[A-Z]{3}\d/.test(cs))return{t:'int',seguro:false};
    return{t:'?',seguro:false};
  }
  const hora=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ts*1000));
  const hm24=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(ts*1000));
  const hace=s=>s<60?'hace '+Math.max(0,Math.round(s))+' s':s<3600?'hace '+Math.round(s/60)+' min':'hace '+(s/3600).toFixed(1).replace('.',',')+' h';
  const aero=a=>esc(a.cs||a.matricula||a.icao||'sin identificar');

  function pintaAct(){
    const os=VIVO.os,ahora=Date.now()/1000,e=os&&os.epoch;
    const edad=e?ahora-e:null,rev=TV.revisado?ahora-TV.revisado:null;
    const viejo=edad!=null&&edad>20*60&&!(os&&os._hist);
    $('tvAct').className='tv-act'+(viejo?' viejo':'')+(!e?' sin':'')+(os&&os._hist?' hist':'');
    $('tvAct').innerHTML=os&&os._hist?
      `<span class="tv-dot"></span><div><b>🕘 Viendo las ${hora(e)} <span class="tv-fecha">· ${fvDia(e)}</span></b><small>${/^Estimado/.test(os.fuente||'')?'hora sin foto: estimada con llegadas y salidas reales de OpenSky y los criterios de asignación':'foto guardada de '+hace(edad)} · toca <b>🔴 En vivo</b> en la línea del tiempo para volver</small></div>`:e?
      `<span class="tv-dot"></span><div><b>Actualizado a las ${hora(e)} <span class="tv-fecha">· ${fvDia(e)}</span></b><small>${hace(edad)} · ${esc((os.fuente||'OpenSky').replace(/ \(ADS-B\)$/,''))}${os.red2&&(os.red2.aeronaves||[]).length?' + '+esc(os.red2.fuente.replace(/ \(ADS-B\)$/,'')):''}${VIVO.op?' + OPAIN':''}</small></div>`:
      `<span class="tv-dot"></span><div><b>${VIVO.err?'Sin datos en vivo':'Buscando datos en vivo…'}</b><small>${esc(VIVO.err||'')}</small></div>`;
    const prox=rev!=null?Math.max(0,60-rev):null;
    $('tvRev').textContent=(os&&os._hist?'Mientras ves una foto pasada la página sigue trayendo las nuevas. ':'')+(rev!=null?'Revisado '+hace(rev)+(prox!=null?' · próxima revisión en '+Math.round(prox)+' s':''):'Revisando…')+
      ' · el robot toma una foto cada 6 min'+(viejo?'. La última tiene más de 20 min: el robot está entre una tanda y otra. Si pasa de 2 horas, puede haber fallado.':'');
  }
  function pinta(){
    const c=VIVO.cruce,L=(c&&c.aeronaves)||[];
    const enPsn=L.filter(a=>a.psn&&a.estado!=='rodando'),mov=L.filter(a=>a.estado==='rodando');
    const con=enPsn.filter(a=>P[a.psn]&&!['Remote','Cargo','Manto','Recinto'].includes(P[a.psn].gate)).length;
    const mem=enPsn.filter(a=>a.memoria).length;
    const nOp=k=>enPsn.filter(a=>a.tipoOp===k).length;
    const porCat=['A','B','C','D','E','F'].map(k=>[k,enPsn.filter(a=>a.cat===k).length]).filter(x=>x[1]);
    const sinCat=enPsn.filter(a=>!a.cat).length;
    /* v107: PSN ocupadas por el tablero de salidas (sala asignada y dentro de la anticipación) */
    const TB=tabOc(),tbSolo=[...TB].filter(([id])=>!enPsn.some(a=>a.psn===id)),tbConf=TB.size-tbSolo.length;
    const sinPsn=(window.__tvf&&__tvf.tabSinPsn)?__tvf.tabSinPsn():[];
    $('tvSum').innerHTML=(TB.size||sinPsn.length?`<i class="on"><b>${enPsn.length+tbSolo.length}</b>PSN ocupadas en total</i><i class="tv-tb"><b>${tbSolo.length}</b>solo por el tablero</i><i class="tv-tb ok"><b>${tbConf}</b>tablero + ADS-B</i>`:'')+`<i class="on"><b>${enPsn.length}</b>PSN con avión</i><i><b>${con}</b>de contacto</i><i><b>${enPsn.length-con}</b>remotas y otras</i><i><b>${mov.length}</b>rodando</i>`+
      (()=>{const BQ=bloqueos(new Map(enPsn.map(a=>[a.psn,a])),TB);const nb=[...BQ.values()].filter(q=>q.k==='blk').length,nl=BQ.size-nb;
        return `<i class="tv-o" style="--opc:#dc2626"><b>${nb}</b>cerradas por restricción</i>`+(nl?`<i class="tv-o" style="--opc:#ea580c"><b>${nl}</b>con límite</i>`:'');})()+
      `<i class="tv-o" style="--opc:${OPCOL.nal}"><b>${nOp('nal')}</b>nacional</i><i class="tv-o" style="--opc:${OPCOL.int}"><b>${nOp('int')}</b>internacional</i><i class="tv-o" style="--opc:${OPCOL['?']}"><b>${nOp('?')}</b>por confirmar</i>`;
    $('tvCats').innerHTML=porCat.map(([k,v])=>`<span><b>${v}</b> cat. ${k}</span>`).join('')+(sinCat?`<span><b>${sinCat}</b> sin tipo</span>`:'');
    /* Swing gate */
    const m=new Map(enPsn.map(a=>[a.psn,a])),BQ0=bloqueos(m,TB);
    let nNal=0,nInt=0,nLib=0;
    $('tvSwing').innerHTML=SW.map(id=>{
      const a=m.get(id),s=PSN_SALA[id]||{},tv=a&&a.opTab?{t:a.tipoOp,seguro:true}:tipoVuelo(a),b=TB.get(id);
      if(!a&&b){if(b.tipo==='int')nInt++;else nNal++;
        return `<button class="tv-sg ${b.tipo} tv-tbrow" data-p="${id}"><span class="sg-p">${id}</span><span class="sg-t"><b>Sala ${esc(b.s.s)} · por el tablero</b><small>${esc(b.s.v.join(' / '))} → ${esc(b.s.d||'?')} · sale ${hora(b.s.t)}</small></span><span class="sg-m">${b.tipo==='int'?'Internacional':'Nacional'}</span></button>`;}
      const q=!a&&!b?BQ0.get(id):null;
      if(q&&q.k==='blk')return `<button class="tv-sg libre tv-sgblk" data-p="${id}"><span class="sg-p">${id}</span><span class="sg-t"><b>Cerrada por restricción</b><small>${q.op?esc(q.op):'por el avión en la '+esc(q.por.join(', '))}</small></span><span class="sg-m">✕</span></button>`;
      if(!a){nLib++;return `<button class="tv-sg libre" data-p="${id}"><span class="sg-p">${id}</span><span class="sg-t"><b>Libre</b><small>Sala ${esc(s.nal||'?')} (nacional) o ${esc(s.int||'?')} (internacional)</small></span><span class="sg-m">—</span></button>`;}
      if(tv.t==='nal')nNal++;else if(tv.t==='int')nInt++;
      const sala=tv.t==='int'?s.int:tv.t==='nal'?s.nal:null;
      const modo=tv.t==='int'?'Internacional':tv.t==='nal'?'Nacional':'Por confirmar';
      const det=[aero(a),a.ruta?esc(a.ruta):null,a.tipo?esc(a.tipo):null,a.memoria?'sin señal, último visto':null].filter(Boolean).join(' · ');
      return `<button class="tv-sg ${tv.t==='int'?'int':tv.t==='nal'?'nal':'dud'}" data-p="${id}"><span class="sg-p">${id}</span><span class="sg-t"><b>${sala?'Sala '+esc(sala):'Sala '+esc(s.nal||'?')+' o '+esc(s.int||'?')}</b><small>${det}</small></span><span class="sg-m">${modo}${tv.seguro||tv.t==='?'?'':' (probable)'}</span></button>`;
    }).join('');
    $('tvSgSum').innerHTML=`<i class="nal"><b>${nNal}</b>nacional</i><i class="int"><b>${nInt}</b>internacional</i><i><b>${nLib}</b>libres</i><i class="dud"><b>${SW.length-nNal-nInt-nLib}</b>por confirmar</i>`;
    /* lista de PSN con avión */
    const fil=enPsn.slice().sort((x,y)=>x.psn.localeCompare(y.psn,undefined,{numeric:true}));
    const OPN={nal:'Nacional',int:'Internacional','?':'Por confirmar'};
    $('tvList').innerHTML=fil.length?fil.map(a=>`<button class="ocu-row" data-p="${esc(a.psn)}"><span class="oc-p tv-pp" style="--opc:${a.opcol||'#64748b'}">${esc(a.psn)}</span><span class="oc-t"><b>${aero(a)} <em class="tv-cat">Cat. ${esc(a.cat||'?')}</em></b><small><b style="color:${a.opcol||'inherit'}">${OPN[a.tipoOp]||'Por confirmar'}${a.opSeguro||a.tipoOp==='?'?'':' (probable)'}</b>${[a.tipo,a.ruta,a.memoria?'sin señal, último visto':null].filter(Boolean).map(x=>' · '+esc(x)).join('')}</small></span></button>`).join('')
      :'<div class="empty-box">Ningún avión sobre una posición en la última foto.</div>';
    if(tbSolo.length||sinPsn.length){
      const OPN2={nal:'Nacional',int:'Internacional'};
      $('tvList').innerHTML+=`<h4 class="tv-tbh">📋 Ocupadas por el tablero de salidas (sin avión visto por ADS-B)</h4>`+
        tbSolo.sort((x,y)=>x[1].s.t-y[1].s.t).map(([id,b])=>`<button class="ocu-row tv-tbrow" data-p="${esc(id)}"><span class="oc-p tv-pp" style="--opc:${OPCOL[b.tipo]}">${esc(id)}</span><span class="oc-t"><b>${esc(b.s.v.map(v=>v.replace(/^([A-Z0-9]{2})/,'$1 ')).join(' / '))} → ${esc(b.s.d||'?')}</b><small><b style="color:${OPCOL[b.tipo]}">${OPN2[b.tipo]}</b> · sala ${esc(b.s.s)} · sale ${hora(b.s.t)} · ocupada desde ${hora(b.desde)} (${b.ant} min, cat. ${esc(b.cat)})${b.s.e?' · '+esc(b.s.e):''}${(()=>{try{const r=__tvf.rotacion(b.s,TB);return r?'<br>🔁 '+__tvf.txtLleg(r):'';}catch(e){return '';}})()}</small></span></button>`).join('')+
        (sinPsn.length?`<div class="tv-tbnota">Salas sin PSN en la tabla oficial (abordaje por bus, la posición no se sabe): ${[...new Set(sinPsn.map(x=>x.s))].map(esc).join(', ')}.</div>`:'');
    }
    $('tvNota').innerHTML='Datos públicos de ADS-B: no es la asignación oficial de OPAIN. Un avión que apaga el transpondedor se sigue contando, con borde punteado, hasta que se le vea moverse. '+
      'Nacional o internacional sale de la ruta del vuelo cuando se conoce; si no, de la aerolínea («probable»). '+
      'Con el tablero de salidas pegado (🛫 Salidas), la PSN de la sala asignada se da por ocupada desde 50 min antes de la salida (cat. C o menor), 70 (D) o 90 (E o mayor); en el mapa va con borde punteado.'+(mem?` ${mem} de las posiciones con avión son de aviones sin señal.`:'');
    pintaAct();
  }
  panel.addEventListener('click',e=>{
    const b=e.target.closest('[data-p]');if(b&&typeof focusPsn==='function'){focusPsn(b.dataset.p);if(matchMedia('(max-width:899px)').matches)panel.classList.add('min');return;}
    const t=e.target.closest('button[data-tab]');if(t){TV.tab=t.dataset.tab;panel.dataset.tab=TV.tab;panel.querySelectorAll('button[data-tab]').forEach(x=>x.classList.toggle('on',x===t));panel.classList.remove('min');}
  });
  /* v104: actualizar a gusto (trae ya la última foto; el robot la toma cada 5 min) */
  panel.addEventListener('click',e=>{if(e.target.closest('#tvRef')){e.stopPropagation();const b=e.target.closest('#tvRef');b.disabled=true;b.textContent='⏳';
    Promise.resolve(vivoTrae(true)).then(()=>window.__tvLin&&window.__tvLin.trae()).catch(()=>{}).finally(()=>{b.disabled=false;b.textContent='🔄 Actualizar';pintaAct();});}},true);
  $('tvMin').onclick=()=>panel.classList.toggle('min');
  panel.dataset.tab=TV.tab;
  /* v100: cada avión lleva el color de su operación (aro del mapa, icono y leyenda) */
  const _vc=vivoCruza;vivoCruza=function(){const r=_vc();
    for(const a of r.aeronaves){const t=tipoVuelo(a);a.tipoOp=t.t;a.opSeguro=t.seguro;a.opcol=OPCOL[t.t];}
    return r;};
  /* v100: en el mapa, las PSN vacías se apagan y las ocupadas muestran la silueta de su avión a la
     escala de su categoría, el color de la operación y la letra de la categoría */
  const TVMARC=new Set();
  /* v101: en esta sección las categorías se exageran para distinguirlas de un vistazo:
     B pequeño, C normal y de ahí cada categoría bastante más grande que la anterior */
  const TV_ESC={A:.6,B:.7,C:1,D:1.45,E:1.9,F:2.35};
  const TV_MOD={B:'AT7',C:'320',D:'763',E:'788',F:'388'};  /* silueta típica cuando solo se sabe la categoría */
  function tvTam(id,a){
    let mod=a.modelo||null;
    if(!mod&&a.cat&&TV_MOD[a.cat]&&catOf(TV_MOD[a.cat])===a.cat)mod=TV_MOD[a.cat];
    const d=tamNodo(id,mod),c=a.cat||d.cat,f=TV_ESC[c]||1;
    return Object.assign({},d,{w:d.w*f,h:d.h*f,env:d.env*f});
  }
  /* v107: la sala del tablero dice si es nacional o internacional mejor que la aerolínea («probable») */
  const tabOc=()=>{let M;try{M=window.__tvf&&__tvf.tabOcupa?__tvf.tabOcupa():new Map();}catch(e){M=new Map();}
    for(const a of ((VIVO.cruce&&VIVO.cruce.aeronaves)||[])){const b=a.psn&&M.get(a.psn);
      if(b&&(!a.opSeguro||a.opTab)){a.tipoOp=b.tipo;a.opSeguro=true;a.opTab=true;a.opcol=OPCOL[b.tipo];}}
    return M;};
  /* v114: restricciones en tiempo real. Cada PSN ocupada (ADS-B o tablero) cierra o limita a sus
     vecinas con las mismas reglas de Restricciones, según la categoría del avión que hay en ella. */
  function bloqueos(m,TB){
    const out=new Map();
    const pon=(src,cat)=>{let mp;try{mp=computeAffectedFor(src,null,cat||null);}catch(e){return;}
      for(const [tg,ef] of mp){if(m.has(tg)||TB.has(tg)||!P[tg])continue;
        const k=ef.kind==='blocked'?'blk':ef.kind==='limited'?'lim':null;if(!k)continue;
        const prev=out.get(tg);
        if(!prev||(prev.k==='lim'&&k==='blk'))out.set(tg,{k,por:[src],head:ef.head,text:ef.text});
        else if(prev.k===k&&!prev.por.includes(src))prev.por.push(src);}};
    for(const [id,a] of m)pon(id,a.cat);
    for(const [id,b] of TB)if(!m.has(id))pon(id,b.cat);
    /* v185: las que cierra o limita el operador o un NOTAM a la hora de la foto; mandan sobre la de una vecina */
    try{for(const [id,x] of mantAhora((VIVO.os&&VIVO.os.epoch)||Date.now()/1000))if(P[id]&&!m.has(id)&&!TB.has(id)&&x.ef!=='aviso'){const q=out.get(id);if(x.ef==='cerrada'||!q)out.set(id,{k:x.ef==='cerrada'?'blk':'lim',por:[x.r.notam?'NOTAM':'Operador'],op:mantNom(x.r)+', '+mantHasta(x.b)});}}catch(e){}
    return out;
  }
  window.__tvBloq=function(){
    const c=VIVO.cruce,m=new Map();let TB=new Map();
    if(c)for(const a of c.aeronaves)if(a.psn&&a.estado!=='rodando')m.set(a.psn,a);
    try{TB=tabOc();}catch(e){}
    return bloqueos(m,TB);
  };
  function marca(){
    const c=VIVO.cruce,m=new Map(),TB=tabOc();
    if(c)for(const a of c.aeronaves)if(a.psn&&a.estado!=='rodando')m.set(a.psn,a);
    const BQ=bloqueos(m,TB);
    if(window.__avv)try{setTimeout(()=>__avv.dibuja(m,TB,OPCOL,BQ));}catch(e){} /* v171: aviones con su modelo y su aerolínea (52b3), con los iconos ya en su tamaño */
    for(const id in nodes){
      const n=nodes[id],g=n.g,a=m.get(id),b=TB.get(id);
      /* v107: con avión por ADS-B y sala en el tablero, el tablero dice si es nacional o internacional */
      const op=a?(a.tipoOp==='?'&&b?b.tipo:a.tipoOp):b?b.tipo:null;
      const q=BQ.get(id);
      g.classList.toggle('tv-vacia',!a&&!b&&!q);
      g.classList.toggle('tv-blk',!!q&&q.k==='blk');
      g.classList.toggle('tv-lim',!!q&&q.k==='lim');
      g.classList.toggle('tv-on',!!a);
      g.classList.toggle('tv-tab',!a&&!!b);
      g.classList.toggle('tv-tabok',!!a&&!!b);
      for(const k of ['nal','int','dud'])g.classList.toggle('tv-'+k,!!op&&(op===k||(k==='dud'&&op==='?')));
      let t=g.querySelector('text.tvcat');
      if(!a&&b){
        if(!t){t=S('text',{class:'tvcat'},g);}
        t.textContent='📋'+hm24(b.s.t);   /* solo la hora: las PSN vecinas están muy juntas; el vuelo va en la lista y en la ventana */
        t.setAttribute('x',0);t.setAttribute('y',n.s/2+(g.querySelector('.sublb')?44:32));
        t.style.fill=OPCOL[b.tipo]||'';
        if(TVMARC.has(id)){TVMARC.delete(id);n._tvk=null;try{sizeNode(id,tamNodo(id,null));}catch(e){}}
      }else if(a){
        if(!t){t=S('text',{class:'tvcat'},g);}
        const cat=a.cat||null;
        const k=(a.modelo||'')+'|'+(cat||'');
        if(n._tvk!==k){n._tvk=k;try{sizeNode(id,tvTam(id,a));}catch(e){}}
        t.textContent=cat?'Cat. '+cat:'Cat. ?';
        t.setAttribute('x',0);t.setAttribute('y',n.s/2+(g.querySelector('.sublb')?44:32));
        t.style.fill=OPCOL[op]||a.opcol||'';
        TVMARC.add(id);
      }else if(q){
        if(!t){t=S('text',{class:'tvcat'},g);}
        t.textContent=(q.k==='blk'?'✕ ':'⚠ ')+q.por[0];
        t.setAttribute('x',0);t.setAttribute('y',n.s/2+(g.querySelector('.sublb')?44:32));
        t.style.fill=q.k==='blk'?'#dc2626':'#ea580c';
        if(TVMARC.has(id)){TVMARC.delete(id);n._tvk=null;try{sizeNode(id,tamNodo(id,null));}catch(e){}}
      }else{
        if(t)t.remove();
        if(TVMARC.has(id)){TVMARC.delete(id);n._tvk=null;try{sizeNode(id,tamNodo(id,null));}catch(e){}}
      }
    }
  }
  const _rmTv=renderMap;renderMap=function(){_rmTv();try{marca();}catch(e){}};
  /* cada vez que llega algo nuevo, se vuelve a pintar */
  const _vp=vivoPinta;vivoPinta=function(){_vp();try{pinta();}catch(e){}};
  const _vt=vivoTrae;vivoTrae=async function(a){const r=await _vt(a);TV.revisado=Date.now()/1000;try{pinta();}catch(e){}return r;};
  setInterval(()=>{if(!document.hidden)pintaAct();},1000);
  setTimeout(()=>{if(!VIVO.on)vivoEnciende();else vivoTrae(false);},400);
  window.__tvPinta=()=>{try{pinta();}catch(e){}};
  pinta();
})();
