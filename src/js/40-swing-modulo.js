/* ===================== v104/v106: MÓDULO DEL SWING GATE (tiempo real, abajo, solo en el esquema) =====================
   Pestañas:
   - Resumen: cada PSN de puente flexible (17, 19, 20, 22, 24) con sus dos salas (C nacional /
     B internacional), cuál está activa según el vuelo y, si hay tablero, el próximo vuelo.
   - Plano 4.70 y Plano 8.70 (v106): la app de Swing gate dentro de un marco (tiempo-real/swing.html,
     copia de bikut4/mapa-psn-el-dorado con el puente de src/vendor/), con las puertas abiertas y
     cerradas que calcula esa app para los vuelos de ahora (o de la foto vista en la línea del tiempo).
   - Llegan y salen (v106): los vuelos que se le mandan al plano, en lista.
   Vuelos (sgOps): desembarques de la bitácora del robot (llegada a la PSN, hora real de Flightradar24
   si la hay) y embarques del tablero de salidas pegado o de la bitácora (salida de la PSN), con la
   anticipación de la app de Swing gate (40 min) o la de TVF_ANT si se conoce la categoría.
   Se prende y apaga con «🚪 Módulo Swing gate» (clave psn_v104_sgmod); pestaña en psn_v106_sgtab. */
if(PAGINA==='vivo')(function(){
  const SW=['17','19','20','22','24'],K='psn_v104_sgmod',KT='psn_v106_sgtab';
  /* posiciones y salas que conoce la app de Swing gate (11, 12 y 13 quedan fuera) */
  const SGP={'22':{nal:'C8',int:'B6'},'24':{nal:'C9',int:'B5'},'27':{int:'B3'},'20':{nal:'C7B',int:'B7B'},'19':{nal:'C7A',int:'B7A'},'17':{nal:'C6',int:'B8'},'15':{nal:'C5'}};
  const mod=$('tvSgMod'),tog=$('tvSgTog');
  let on=innerWidth>=900;try{const v=localStorage.getItem(K);if(v)on=v==='1';}catch(e){}
  let tab='res';try{tab=localStorage.getItem(KT)||'res';}catch(e){}
  const hm=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ts*1000));
  /* comienzo del día (Bogotá) de una hora */
  const dia0=ts=>{const d=new Date((ts-5*3600)*1000);d.setUTCHours(0,0,0,0);return d.getTime()/1000+5*3600;};
  const esquema=()=>!document.body.classList.contains('geo-mode');
  const ahora=()=>(VIVO.os&&VIVO.os._hist&&VIVO.os.epoch)||Date.now()/1000;
  const mm0=()=>{const T=ahora();return Math.round((T-dia0(T))/60);};

  mod.innerHTML=`<div class="sgm-h"><b>🚪 Swing gate</b>
      <div class="sgm-tabs" role="tablist"><button data-t="res">Resumen</button><button data-t="470">Plano 4.70</button><button data-t="870">Plano 8.70</button><button data-t="vue">Llegan y salen</button></div>
      <button class="lp-x" id="sgmX" aria-label="Ocultar el módulo">✕</button></div>
    <div class="sgm-row" id="sgmRes"></div>
    <div class="sgm-plano" id="sgmPlano" hidden><iframe id="sgmIf" title="Plano del Swing gate"></iframe><small class="sgm-pn" id="sgmPn"></small></div>
    <div class="sgm-vue" id="sgmVue" hidden></div>`;
  $('sgmX').onclick=()=>pon(false);
  mod.querySelector('.sgm-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;tab=b.dataset.t;try{localStorage.setItem(KT,tab);}catch(x){}ultEnvio='';pinta();});

  /* ---------- vuelos para la app de Swing gate ---------- */
  function sgOps(){
    const T=ahora(),d0=dia0(T),mm=ts=>Math.round((ts-d0)/60);
    const B=(VIVO.os&&VIVO.os.bitacora)||[],F=window.__tvf,L=F?F.salidas():[],FR=window.__fr24;
    const ops=[],vistos=new Set();
    const intDe=r=>r&&r[0]&&r[1]?!(/^SK/.test(r[0])&&/^SK/.test(r[1])):null;
    const tipoOk=(p,t)=>SGP[p][t]?t:(SGP[p].nal?'nal':'int');
    const c=VIVO.cruce,m=new Map();if(c)for(const a of c.aeronaves)if(a.psn&&a.estado!=='rodando')m.set(a.psn,a);
    for(const e of B){
      if(e.lat==null)continue;
      if(e._psn===undefined){const u=vivoPsn(e.lat,e.lon,e.cs_in||e.cs,perModelo(e.tipo));e._psn=u.dist<=VIVO_CERCA?u.psn:null;}
      const p=e._psn;if(!p||!SGP[p]||(e.llego||0)>T)continue;
      const a=m.get(p),aqui=a&&a.icao===e.icao&&(!e.salio||e.salio>T);
      /* desembarque */
      const fl=FR&&FR.llegada(e.icao);
      const ll=fl&&fl.ater&&Math.abs(fl.ater-e.llego)<3*3600?Math.max(fl.ater+5*60,e.llego-15*60):e.llego;
      let ti=intDe(e.ruta_in);if(ti==null&&aqui&&a.tipoOp!=='?')ti=a.tipoOp==='int';
      if(ll>=d0-3600){const ini=Math.max(0,mm(ll));if(ini<1440)ops.push({psn:p,acc:'des',tipo:tipoOk(p,ti?'int':'nal'),ini,dur:20,
        v:`${e.cs_in||e.matricula||e.icao} · desembarque${e.ruta_in?' · de '+(e.ruta_in[2]||e.ruta_in[0]):''}`});}
      /* embarque ya hecho (salió de la PSN) */
      if(e.salio&&e.salio<=T){const to=intDe(e.ruta_out)??ti;const fin=mm(e.salio),ini=Math.max(0,fin-40);
        if(fin>0&&fin<1440)ops.push({psn:p,acc:'emb',tipo:tipoOk(p,to?'int':'nal'),ini,dur:Math.max(5,fin-ini),v:`${e.cs_out||e.cs_in||e.icao} · embarque${e.ruta_out?' · a '+(e.ruta_out[3]||e.ruta_out[1]):''}`});
        if(e.cs_out)vistos.add(e.cs_out.replace(/\s/g,''));}
    }
    /* embarques del tablero de salidas en las salas del Swing gate */
    const sala2={};for(const p in SGP)for(const k in SGP[p])sala2[SGP[p][k]]={p,k};
    sala2.C7=sala2.C7A;sala2.B7=sala2.B7A;
    const desHechos=new Set(ops.filter(o=>o.acc==='des').map(o=>o.psn+'|'+o.ini));
    for(const s of L){const x=sala2[s.s];if(!x)continue;
      /* v108: el desembarque del avión que va a salir (rotación: con qué vuelo llegó) */
      let rt=null;try{rt=F.rotacion(s);}catch(e){}
      const l=rt&&rt.lleg,lt=l&&(l.llego||(l.ater&&l.ater+8*60));
      if(lt&&lt<=T&&lt>=d0-3600&&(!rt.psn||rt.psn===x.p)){const ini=Math.max(0,mm(lt)),k=x.p+'|'+ini;
        const oi=l.orig&&String(l.orig).length===4?!/^SK/.test(l.orig):null;
        if(![...desHechos].some(z=>z.split('|')[0]===x.p&&Math.abs(+z.split('|')[1]-ini)<25)){desHechos.add(k);
          ops.push({psn:x.p,acc:'des',tipo:tipoOk(x.p,oi?'int':'nal'),ini,dur:20,v:`${l.cs||rt.reg||rt.icao} · desembarque${l.orig?' · de '+l.orig:''} · luego sale ${s.v[0]}`});}}
      if(s.v.some(v=>vistos.has(v)))continue;
      const a=m.get(x.p),ant=(a&&a.cat&&window.TVF_ANT&&TVF_ANT[a.cat])||40;
      const fin=mm(s.t),ini=Math.max(0,fin-ant);if(fin<=0||ini>=1440)continue;
      ops.push({psn:x.p,acc:'emb',tipo:x.k,ini,dur:Math.max(5,fin-ini),v:`${s.v.join(' / ')} · ${s.d||'?'} · ${hm(s.t)}`});}
    /* v145: los aviones que están en una PSN del Swing gate y no tienen vuelo en la bitácora ni en el
       tablero (fotos pasadas, horas estimadas, OPAIN): se simula su desembarque al llegar y su embarque
       antes de salir, con las fotos guardadas; si la sala no se sabe, se supone por el número de vuelo. */
    const cubre=(p,a0,a1)=>ops.some(o=>o.psn===p&&o.ini<a1&&o.ini+o.dur>a0);
    for(const [p,a] of m){
      if(!SGP[p])continue;
      let ti=a.tipoOp==='int'?'int':a.tipoOp==='nal'?'nal':null,sup='';
      if(!ti){const g=supone(a);ti=g.t;sup=' · supuesto: '+g.porque;}
      const tp=tipoOk(p,ti),cs=a.cs||a.matricula||a.icao||'avión';
      const turno=(a.cat&&a.cat>'C')?90:45,ant=(a.cat&&window.TVF_ANT&&TVF_ANT[a.cat])||40;
      let es=null;try{es=window.__tvLin&&__tvLin.estancia(a.icao,p,T);}catch(e){}
      const t=mm(T);
      /* sin fotos de su llegada se supone que acaba de llegar (desembarca ahora y embarca al final del turno) */
      const visto=es&&es.desdeVisto,desde=visto?es.desde:T-5*60,sl=visto?'llegó a la PSN '+hm(desde):'supuesto: sin fotos de su llegada';
      /* desembarque: al llegar a la PSN (20 min) */
      {const ini=Math.max(0,mm(desde));if(ini<1440&&!cubre(p,ini,ini+20))ops.push({psn:p,acc:'des',tipo:tp,ini,dur:20,v:`${cs} · desembarque (${sl})${sup}`});}
      /* embarque: termina cuando sale de la PSN (o la salida del tablero, o lo usual de un turno) */
      let ps=null;try{ps=F&&F.proxSalida(p,a,null,L);}catch(e){}
      let fin=es&&es.hasta?mm(es.hasta):ps&&ps.s?mm(ps.s.t):null,cual=es&&es.hasta?'salió de la PSN':ps&&ps.s?'salida del tablero':'';
      /* v153: la salida que se espera para ese avión */
      if(fin==null){let r=null;try{r=rdRotDe(a.icao);}catch(e){}if(r&&r.esp&&!r.soloIn&&r.tOut>T){fin=mm(r.tOut);cual='salida esperada, vuelo habitual '+r.v;}}
      if(fin==null){fin=Math.max(t+10,mm(desde)+turno);cual='supuesto: turno de '+turno+' min';}
      const ini=Math.max(mm(desde)+20,fin-ant);
      if(fin>ini&&ini<1440&&!cubre(p,ini,fin))ops.push({psn:p,acc:'emb',tipo:tp,ini,dur:Math.max(5,fin-ini),v:`${cs} · embarque (${cual})${sup}`});
    }
    return{ops:ops.sort((a,b)=>a.ini-b.ini),t:mm(T)};
  }
  /* sala de un vuelo por confirmar: los indicativos de 4 cifras de las aerolíneas que vuelan en los
     dos (AVA, ARE, LAN…) son nacionales y los de 1 a 3 cifras internacionales; si no, nacional */
  function supone(a){
    const cs=(a.cs||'').toUpperCase().replace(/[^A-Z0-9]/g,''),mt=cs.match(/^[A-Z]{2,3}(\d+)/);
    if(mt){const n=mt[1].replace(/^0+/,'');return n.length>=4?{t:'nal',porque:'nacional por el número de vuelo'}:{t:'int',porque:'internacional por el número de vuelo'};}
    return{t:'nal',porque:'nacional, sin dato de ruta'};
  }
  /* v117: qué avión y qué vuelo hay en cada PSN del Swing gate (lo que se escribe en los planos) */
  function etiquetas(){
    const c=VIVO.cruce,m=new Map(),out={};
    if(c)for(const a of c.aeronaves)if(a.psn&&a.estado!=='rodando')m.set(a.psn,a);
    const F=window.__tvf,L=F?F.salidas():[];
    let TB=null;try{TB=F&&F.tabOcupa?F.tabOcupa():null;}catch(e){}
    for(const p in SGP){
      const a=m.get(p),b=TB&&TB.get(p);
      let ps=null;try{ps=F&&F.proxSalida(p,a,null,L);}catch(e){}
      const sal=ps&&ps.s?`🛫 ${ps.s.v[0]} ${hm(ps.s.t)}`:'';
      if(a){const k=a.tipoOp==='int'?'int':a.tipoOp==='nal'?'nal':'dud';
        out[p]={k,a:`${a.cs||a.matricula||a.icao||'avión'}${a.modelo||a.tipo?' · '+(a.modelo||a.tipo):''}`,b:sal||(a.cat?'Cat. '+a.cat:'')};}
      else if(b)out[p]={k:b.tipo==='int'?'int':'nal',a:'📋 '+b.s.v[0],b:'sale '+hm(b.s.t)+' · sin avión visto'};
    }
    return out;
  }
  /* ---------- el marco con la app de Swing gate ---------- */
  let ifListo=false,ifCargado=false,ultEnvio='';
  function manda(){
    if(!ifListo)return;
    const {ops,t}=sgOps(),lab=etiquetas(),k=JSON.stringify(ops)+'|'+t+'|'+tab+'|'+JSON.stringify(lab);
    if(k===ultEnvio)return;ultEnvio=k;
    try{$('sgmIf').contentWindow.postMessage({sgEmb:1,acc:ops,lab,t,nivel:tab==='870'?'870':'470'},'*');}catch(e){}
    {const t=mm0(),act=ops.filter(o=>o.ini<=t&&o.ini+o.dur>t),sup=act.filter(o=>/supuesto/.test(o.v)).length;
    $('sgmPn').textContent=`${act.length?act.map(o=>(o.acc==='des'?'🛬 ':'🛫 ')+o.psn+' '+(o.tipo==='int'?'int':'nal')).join(' · '):'Ningún embarque ni desembarque'} a las ${hm(ahora())} (${ops.length} en el día)${sup?' · '+sup+' con sala supuesta: mira «Llegan y salen»':''}. Los pasillos muestran el recorrido y las puertas salen de esos vuelos.`;}
  }
  addEventListener('message',e=>{const d=e.data;if(!d)return;
    if(d.sgEmbListo){ifListo=true;ultEnvio='';manda();}
    if(d.sgEmbErr)$('sgmPn').textContent='El plano no pudo pintar estos vuelos: '+d.sgEmbErr;});
  function carga(){if(ifCargado)return;ifCargado=true;$('sgmIf').src='swing.html#embebido';}

  function pinta(){
    const ver=on&&esquema();
    mod.hidden=!ver;tog.classList.toggle('on',ver);document.body.classList.toggle('tv-sgmod-on',ver);
    tog.title=esquema()?'Módulo del Swing gate abajo':'El módulo del Swing gate solo se ve en el esquema';
    mod.dataset.tab=tab;
    mod.querySelectorAll('.sgm-tabs [data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
    $('sgmRes').hidden=tab!=='res';$('sgmPlano').hidden=!(tab==='470'||tab==='870');$('sgmVue').hidden=tab!=='vue';
    altos();
    if(!ver)return;
    if(tab==='470'||tab==='870'){carga();manda();return;}
    if(tab==='vue'){pintaVuelos();return;}
    const c=VIVO.cruce,m=new Map();
    if(c)for(const a of c.aeronaves)if(a.psn&&a.estado!=='rodando')m.set(a.psn,a);
    const F=window.__tvf,L=F?F.salidas():[];
    let h='';
    for(const id of SW){
      const s=PSN_SALA[id]||{},a=m.get(id);
      let TB=null;try{TB=F&&F.tabOcupa?F.tabOcupa():null;}catch(e){}
      const b=TB&&TB.get(id);
      let t=a?a.tipoOp:b?b.tipo:null,porque=a?(a.opTab?'por el tablero de salidas':a.opSeguro?'por la ruta del vuelo':'por la aerolínea (probable)'):b?'ocupada por el tablero':'';
      let ps=null;try{ps=F&&F.proxSalida(id,a,null,L);}catch(e){}
      /* el tablero dice qué sala usa el próximo vuelo: manda sobre lo probable */
      if(ps&&ps.s&&ps.s.s){const ts=ps.s.s===s.int?'int':ps.s.s===s.nal?'nal':null;if(ts&&(!a||!a.opSeguro)){t=ts;porque='por el tablero de salidas';}}
      const cls=(t==='int'?'int':t==='nal'?'nal':a?'dud':'libre')+(!a&&b?' tv-tbrow':'');
      h+=`<button class="sgm ${cls}" data-p="${id}">
        <span class="sgm-p">${id}</span>
        <span class="sgm-salas"><i class="sgm-c${t==='nal'?' act':''}">${esc(s.nal||'C')}<small>nacional</small></i><i class="sgm-b${t==='int'?' act':''}">${esc(s.int||'B')}<small>internacional</small></i></span>
        <span class="sgm-av">${a?`<b>${esc(a.cs||a.matricula||'avión')}</b> ${esc(a.tipo||'')} · Cat. ${esc(a.cat||'?')}`:b?`<b>📋 ${esc(b.s.v.join(' / '))}</b> sin avión visto`:'<b>Libre</b>'}</span>
        <small class="sgm-q">${t==='int'?'Puente a sala '+esc(s.int||'B'):t==='nal'?'Puente a sala '+esc(s.nal||'C'):a?'Sala por confirmar':'Sin avión'}${porque?' · '+porque:''}</small>
        ${ps&&ps.s?`<small class="sgm-sal">🛫 ${esc(ps.s.v[0])} ${hm(ps.s.t)} → ${esc(ps.s.d||'?')} (sala ${esc(ps.s.s||'?')})</small>`:''}
      </button>`;
    }
    $('sgmRes').innerHTML=h;
  }
  function pintaVuelos(){
    const {ops,t}=sgOps(),hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
    const ahoraO=ops.filter(o=>o.ini<=t&&o.ini+o.dur>t),prox=ops.filter(o=>o.ini>t).slice(0,10),ant=ops.filter(o=>o.ini+o.dur<=t).slice(-6).reverse();
    const fila=o=>`<div class="sgm-op ${o.tipo}"><b>${o.acc==='des'?'🛬':'🛫'} PSN ${esc(o.psn)}</b> <span>${o.acc==='des'?'Desembarque':'Embarque'} ${o.tipo==='int'?'internacional':'nacional'} · sala ${esc(SGP[o.psn][o.tipo]||'?')}</span><small>${hh(o.ini)}–${hh(o.ini+o.dur)} · ${esc(o.v)}</small></div>`;
    $('sgmVue').innerHTML=(ahoraO.length?`<h5>Ahora</h5>${ahoraO.map(fila).join('')}`:'<h5>Ahora</h5><small class="sgm-nada">Ningún embarque ni desembarque en este momento.</small>')+
      (prox.length?`<h5>Siguen</h5>${prox.map(fila).join('')}`:`<h5>Siguen</h5><small class="sgm-nada">${window.__tvf&&__tvf.salidas().length?'No hay más salidas del tablero en estas salas.':'Pega el tablero de salidas (pestaña 🛫 Salidas) para ver los embarques que vienen.'}</small>`)+
      (ant.length?`<h5>Ya pasaron</h5>${ant.map(fila).join('')}`:'');
  }
  function pon(v){on=v;try{localStorage.setItem(K,v?'1':'0');}catch(e){}pinta();setTimeout(()=>{try{window.__menuSube&&window.__menuSube();}catch(e){}},30);}
  /* alto de lo que hay abajo (línea + módulo) para que el panel y la ventana no queden debajo */
  function altos(){
    let a=0;const lin=$('tvLin');
    if(lin&&!lin.hidden)a+=lin.getBoundingClientRect().height+8;
    document.documentElement.style.setProperty('--tvlin-alto',Math.round(a)+'px');
    if(!mod.hidden)a+=mod.getBoundingClientRect().height+8;
    document.documentElement.style.setProperty('--tv-abajo',Math.round(a)+'px');
  }
  window.__tvAltos=altos;
  window.__sgMod={sgOps,pinta};
  tog.onclick=()=>{if(!esquema()){setGeo(false,{instant:true});fitAll();if(!on)pon(true);toast('El Swing gate se ve en el esquema. Con «🛰 Ver mapa real» vuelves a la foto.');return;}pon(!on);}; /* v171: pasa solo al esquema */
  $('sgmRes').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&window.__tvPop)window.__tvPop.abre(b.dataset.p);});
  const _vp=vivoPinta;vivoPinta=function(){_vp();for(const e of (VIVO.os&&VIVO.os.bitacora)||[])delete e._psn;try{pinta();}catch(e){}};
  const _sg=setGeo;setGeo=function(){const r=_sg.apply(this,arguments);try{pinta();}catch(e){}return r;};
  addEventListener('resize',()=>setTimeout(altos,80));
  setInterval(altos,1500);
  pinta();
})();
