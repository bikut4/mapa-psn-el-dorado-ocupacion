/* ===================== v112: OPERACIÓN EN TIEMPO REAL EN CELULAR: TABLERO DE PSN =====================
   En pantalla pequeña el esquema queda diminuto. Aquí se arma una vista que se lee de un vistazo:
   cada sector (Muelle norte, Espigón norte, Espigón sur, Remotas, Puente aéreo, Carga…) con su
   cuenta de ocupadas y una cuadrícula de PSN: ocupada = color de la operación (nacional verde,
   internacional rosado, por confirmar naranja) con la categoría y el indicativo; libre = tenue;
   por el tablero de salidas o sin señal = borde punteado. Tocar una PSN abre su ventana de vuelos.
   Botón «📋 Lista / 🗺 Mapa» en el panel (clave psn_v112_vista); en celular arranca en lista.
   Sigue la línea del tiempo: lo que se ve es la foto que esté elegida. */
if(PAGINA==='vivo')(function(){
  const K='psn_v112_vista';
  const CEL=()=>matchMedia('(max-width:700px)').matches;
  let modo=null;try{modo=localStorage.getItem(K);}catch(e){}
  const box=document.createElement('div');box.id='tvCel';box.className='tv-cel';box.hidden=true;
  document.body.appendChild(box);
  /* botón en la fila de herramientas del panel */
  const tools=document.querySelector('#tvPanel .tv-tools');
  const bt=document.createElement('button');bt.className='tv-ref';bt.id='tvVista';bt.title='Ver las PSN como lista por sector o como mapa';
  if(tools)tools.prepend(bt);
  const SECS=['norte','espin_norte','sur','t2','rem_norte','rem_sur','carga','manto'];
  const nat=(a,b)=>a.localeCompare(b,undefined,{numeric:true});
  const OPN={nal:'Nacional',int:'Internacional','?':'Por confirmar'};
  const enLista=()=>modo?modo==='lista':CEL();
  function pon(m){modo=m;try{localStorage.setItem(K,m);}catch(e){}aplica();}
  function aplica(){
    const on=enLista();
    box.hidden=!on;document.body.classList.toggle('tv-cel-on',on);
    /* en celular, con la lista, el panel se esconde: la hora y los botones van arriba de la lista */
    document.body.classList.toggle('tv-cel-solo',on&&CEL());
    bt.textContent=on?'🗺 Ver mapa':'📋 Ver lista';bt.classList.toggle('on',on);
    if(on){/* en lista el panel queda plegado para dar espacio */const p=$('tvPanel');if(p&&CEL())p.classList.add('min');pinta();}
    lugar();
  }
  bt.onclick=e=>{e.stopPropagation();pon(enLista()?'mapa':'lista');};
  /* el tablero ocupa lo que hay entre la barra de arriba y lo de abajo (panel, línea, módulo) */
  function lugar(){
    if(box.hidden)return;
    let top=8;const hud=document.querySelector('.hud');
    if(hud){const r=hud.getBoundingClientRect();if(r.height&&r.bottom<innerHeight/2)top=Math.max(top,r.bottom+6);}
    let bot=innerHeight;
    for(const id of ['tvPanel','tvLin','tvSgMod','modoRow']){const el=$(id);if(!el||el.hidden)continue;const r=el.getBoundingClientRect();if(r.height&&r.top>innerHeight/3)bot=Math.min(bot,r.top);}
    box.style.top=Math.round(top)+'px';box.style.bottom=Math.round(innerHeight-bot+6)+'px';
  }
  function pinta(){
    if(box.hidden)return;
    const c=VIVO.cruce,m=new Map();
    if(c)for(const a of c.aeronaves)if(a.psn&&a.estado!=='rodando')m.set(a.psn,a);
    let TB=new Map();try{TB=window.__tvf&&__tvf.tabOcupa?__tvf.tabOcupa():new Map();}catch(e){}
    let BQ=new Map();try{BQ=window.__tvBloq?__tvBloq():new Map();}catch(e){}
    const todas=Object.keys(P);
    let nOc=0,nTot=0;
    const secs=SECS.map(k=>{
      const ids=todas.filter(id=>{try{return SECTOR_PSN[k](id);}catch(e){return false;}}).sort(nat);
      let oc=0;
      const tiles=ids.map(id=>{
        const a=m.get(id),b=TB.get(id);
        if(a||b)oc++;
        if(a){const op=a.tipoOp||'?';
          return `<button class="tvc-p on ${op==='?'?'dud':op}${a.memoria?' mem':''}" data-p="${esc(id)}" title="${esc(id)} · ${esc(a.cs||a.matricula||'')} · ${OPN[op]}"><b>${esc(id)}</b><i>${esc(a.cat||'?')}</i><small>${esc((a.cs||a.matricula||a.icao||'').slice(0,8))}</small></button>`;}
        if(b)return `<button class="tvc-p tab ${b.tipo}" data-p="${esc(id)}" title="${esc(id)} · por el tablero"><b>${esc(id)}</b><i>📋</i><small>${esc((b.s.v[0]||'').slice(0,8))}</small></button>`;
        const q=BQ.get(id);   /* v114: cerrada o con límite por la restricción de una vecina ocupada */
        if(q)return `<button class="tvc-p ${q.k}" data-p="${esc(id)}" title="${esc(id)} · ${q.k==='blk'?'cerrada':'con límite'} ${q.op?'· '+esc(q.op):'por la '+esc(q.por.join(', '))}"><b>${esc(id)}</b><i>${q.k==='blk'?'✕':'⚠'}</i><small>${esc(q.por[0])}</small></button>`;
        return `<button class="tvc-p" data-p="${esc(id)}"><b>${esc(id)}</b></button>`;
      }).join('');
      nOc+=oc;nTot+=ids.length;
      return ids.length?`<section class="tvc-sec"><h4>${esc(SECTOR_NAMES[k]||k)}<small><b>${oc}</b> de ${ids.length} ocupadas</small><span class="tvc-bar"><span style="width:${Math.round(100*oc/ids.length)}%"></span></span></h4><div class="tvc-grid">${tiles}</div></section>`:'';
    }).join('');
    const os=VIVO.os,hist=os&&os._hist;
    const hora=os&&os.epoch?new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(os.epoch*1000)):'—';
    const nOp=k=>[...m.values()].filter(a=>(a.tipoOp||'?')===k).length;
    const edad=os&&os.epoch?Date.now()/1000-os.epoch:null,viejo=!hist&&edad!=null&&edad>20*60;
    const hace=edad==null?'':edad<3600?' · hace '+Math.max(0,Math.round(edad/60))+' min':' · hace '+(edad/3600).toFixed(1).replace('.',',')+' h';
    const lin=$('tvLin'),sg=$('tvSgMod');
    box.innerHTML=`<div class="tvc-top"><div class="tvc-tools"><button data-a="mapa">🗺 Mapa</button><button data-a="ref">🔄 Actualizar</button><button data-a="lin" class="${lin&&!lin.hidden?'on':''}">🕘 Línea</button><button data-a="sal">🛫 Salidas</button></div>`+
      `<div class="tvc-hora${viejo?' viejo':''}${hist?' hist':''}">${hist?'🕘 Viendo la foto de las ':'● Actualizado a las '}${hora}${hist?'':hace}${hist&&/^Estimado/.test(os.fuente||'')?' (estimado)':''}${viejo?' · la foto tiene más de 20 min':''}</div>`+
      `<div><b>${nOc}</b> de ${nTot} PSN ocupadas</div>`+
      `<div class="tvc-ley"><span class="nal">${nOp('nal')} nacional</span><span class="int">${nOp('int')} internacional</span><span class="dud">${nOp('?')} por confirmar</span>${TB.size?`<span class="tab">📋 ${[...TB.keys()].filter(id=>!m.has(id)).length} por tablero</span>`:''}<span class="blk">✕ ${[...BQ.values()].filter(q=>q.k==='blk').length} cerradas</span></div></div>`+
      (secs||'<div class="empty-box">Sin datos todavía.</div>')+
      `<small class="tvc-nota">Toca una PSN para ver sus vuelos. Letra = categoría del avión. Borde punteado: sin señal (último visto) o asumida por el tablero de salidas.</small>`;
  }
  box.addEventListener('click',e=>{
    const t=e.target.closest('[data-a]');
    if(t){const a=t.dataset.a;
      if(a==='mapa')pon('mapa');
      else if(a==='ref'){t.textContent='⏳';$('tvRef').click();setTimeout(pinta,2500);}
      else if(a==='lin'){$('tvLinTog').click();setTimeout(()=>{lugar();pinta();},60);}
      else if(a==='sal'){/* abre el panel en la pestaña de salidas */document.body.classList.remove('tv-cel-solo');const p=$('tvPanel');p.classList.remove('min');const tb=p.querySelector('button[data-tab="tab"]');if(tb)tb.click();
        if(!$('tvVolver')){const v=document.createElement('button');v.id='tvVolver';v.className='tv-ref on';v.textContent='📋 Volver a la lista';v.onclick=ev=>{ev.stopPropagation();v.remove();aplica();};p.querySelector('.tv-tools').prepend(v);}
        lugar();}
      return;}
    const b=e.target.closest('[data-p]');if(!b)return;
    try{window.__tvPop&&__tvPop.abre(b.dataset.p);}catch(x){}});
  /* se vuelve a pintar con cada foto, al cambiar de foto en la línea y al cambiar el tamaño */
  const _rm=renderMap;renderMap=function(){_rm.apply(this,arguments);try{pinta();}catch(e){}};
  addEventListener('resize',()=>{if(!modo)aplica();else lugar();});
  /* lo de abajo cambia de alto (panel plegado, línea, módulo): se reacomoda */
  try{const ro=new ResizeObserver(()=>lugar());for(const id of ['tvPanel','tvLin','tvSgMod'])if($(id))ro.observe($(id));}catch(e){}
  setInterval(lugar,1500);
  window.__tvCel={pinta,pon,aplica};
  setTimeout(aplica,300);
})();
