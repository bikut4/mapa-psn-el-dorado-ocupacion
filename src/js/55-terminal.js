/* ===================== v160: INTERIOR DE LA TERMINAL (página terminal/) =====================
   Un marco con terminal/interior.html (el modelo de src/terminal/3d/, armado con tools/terminal3d.sh dentro de la app de Swing gate) y
   una barra propia. Aquí solo se arman los vuelos del día: el día de ejemplo (linBuildOper) o los de hoy (linBuildHoy, robot).
   - `vuelos`: todo lo que va a una sala: {p: PSN, s: sala, z: nal/int, cd: aerolínea, an: nombre, m: modelo, c: categoría,
     ll/sa: minuto en que llega a la PSN y en que sale, vl/vs: vuelo que llega y que sale, o/d: origen y destino}.
   - `acc`: los de las PSN del Swing gate en el formato de esa app; `tk` los une con los de arriba. */
if(PAGINA==='term')window.__term=(function(){
  const SGP={'15':{nal:'C5'},'17':{nal:'C6',int:'B8'},'19':{nal:'C7A',int:'B7A'},'20':{nal:'C7B',int:'B7B'},'22':{nal:'C8',int:'B6'},'24':{nal:'C9',int:'B5'},'27':{int:'B3'}};
  const K='psn_v160_term',bar=document.createElement('div'),box=document.createElement('div');
  let fuente='ej',listo=false,ult='',D={vuelos:[],acc:[]};try{fuente=localStorage.getItem(K)==='hoy'?'hoy':'ej';}catch(e){}
  bar.className='term-bar';box.className='term-box';
  bar.innerHTML=`<b class="term-t">🚶 Interior de la terminal</b><div class="term-f" role="group" aria-label="Qué vuelos se usan"><button data-f="ej">Día de ejemplo</button><button data-f="hoy">Hoy</button></div><span class="term-n" id="termN" role="status"></span><button class="term-i" id="termInfo" aria-label="De dónde salen los datos">ⓘ<span> Fuentes</span></button>`;
  box.innerHTML='<iframe id="termIf" title="Interior de la terminal en 3D"></iframe>';
  document.body.append(bar,box);setTimeout(()=>{bar.append($('modoRow'));},0);
  const marco=box.querySelector('iframe'),ahora=()=>{const d=new Date(Date.now()-5*3600e3);return d.getUTCHours()*60+d.getUTCMinutes();};
  /* origen y destino por vuelo */
  function lugares(){const M={};for(const s of (OPER&&OPER.salidas)||[])M['s'+s.v]=s.d||'';
    if(fuente==='hoy'&&typeof RDAT!=='undefined')try{for(const d of RDAT.it?Object.values(RDAT.it.dias):[])for(const k of ['ll','sa'])for(const r of rdL(d[k])){const c=r[4]&&(typeof aeroNom==='function'?aeroNom(r[4]):r[4]);if(c)M[(k==='ll'?'l':'s')+perVueloStd(r[0])]=c;}}catch(e){}
    return M;}
  function arma(){
    let ok=false;if(fuente==='hoy')try{ok=linBuildHoy();}catch(e){ok=false;}
    let fuera=0;const real=ok;if(!ok)linBuildOper();
    const L=lugares(),q0=LIN.paso/60,V=[],A=[],mn=(i,x)=>x!=null?x:Math.round(i*q0);
    for(const s of LIN.stays){if(s.carga||s.ga||!s.psn||/^carga$/.test(s.z||''))continue;const p=String(s.psn),sg=SGP[p];
      if(!sg&&p[0]!=='F'&&!PSN_SALA[p])continue;
      let z=s.z==='int'?'int':'nal';if(sg&&!sg[z])z=sg.nal?'nal':'int';
      if(PSN_SALA[p]&&!PSN_SALA[p][z]){fuera++;continue;} /* la PSN no tiene sala para ese tipo de vuelo */
      const ll=s.i0>0?mn(s.i0,real?null:s.mLl!=null?s.mLl+10:null):null,sa=real?(s.i1<1440/q0?mn(s.i1):null):s.mSa!=null?s.mSa:null;
      if((ll==null||ll>=1440)&&sa==null)continue;
      const v={p,s:sg?sg[z]:s.sala||'',z,cd:s.cd||'',an:(s.nom||'').replace(/ *\(.*/,''),m:s.modelo||'',c:s.cat||'C',ll:ll!=null&&ll<1440?ll:null,sa,vl:s.vin||'',vs:sa!=null?s.vuelo||'':'',o:L['l'+s.vin]||'',d:L['s'+s.vuelo]||''};
      if(v.sa!=null&&v.ll!=null&&v.sa-v.ll<25)v.sa=v.ll+25;V.push(v);
      if(sg){const r='t'+V.length,n=v.an?'Vuelo de '+v.an:'Sin número';
        if(v.ll!=null)A.push({psn:p,acc:'des',tipo:z,ini:v.ll,dur:20,r,tk:p+'|d|'+v.ll,v:(v.vl||n)+(v.o?' · de '+v.o:'')});
        if(v.sa!=null&&v.sa>15){const an=Math.min(z==='int'?60:40,v.ll!=null?v.sa-v.ll-22:99,v.sa);if(an>=10)A.push({psn:p,acc:'emb',tipo:z,ini:v.sa-an,dur:an,r,tk:p+'|e|'+v.sa,v:(v.vs||n)+(v.d?' · '+v.d:'')});}}
    }
    D={vuelos:V,acc:A,real,fuera};
    bar.querySelectorAll('[data-f]').forEach(b=>{b.classList.toggle('on',b.dataset.f===fuente);b.setAttribute('aria-pressed',b.dataset.f===fuente);});
    $('termN').textContent=fuente==='hoy'&&!real?'No hay vuelos de hoy por ahora: se usa el día de ejemplo.':`${V.length} aviones en salas y puertas${real?', con los vuelos de hoy':''}`;
    return D;}
  function manda(hora){if(!listo)return;marco.contentWindow.postMessage({term:1,vuelos:D.vuelos,acc:D.acc,t:hora?ahora():null},'*');}
  function pon(f){fuente=f;try{localStorage.setItem(K,f);}catch(e){}arma();manda(true);if(f==='hoy'&&!D.real)trae();}
  function trae(){$('termN').textContent='Trayendo los vuelos de hoy…';semrTrae().then(()=>{if(fuente==='hoy'){arma();manda(true);}}).catch(()=>arma());}
  bar.querySelector('.term-f').onclick=e=>{const b=e.target.closest('[data-f]');if(b)pon(b.dataset.f);};
  addEventListener('message',e=>{if(e.source!==marco.contentWindow||!e.data)return;if(e.data.termListo){listo=true;manda(true);}});
  /* de dónde sale cada cosa */
  const dl=document.createElement('dialog');dl.className='term-dl';dl.innerHTML=`<h3>De dónde sale este modelo</h3>
    <p><b>Con dato:</b> el contorno de las dos terminales, el alero, las pasarelas de la Terminal 2 y los puentes (OpenStreetMap, Overture Maps y la foto aérea Bogotá 2025 de IDECA, CC BY 4.0); la posición de cada PSN (este proyecto); el lugar de las puertas de la calle, los filtros, migración, los mostradores, las bandas de equipaje, la aduana, los baños, las salas VIP y los locales con su nombre (directorio y mapa públicos de El Dorado, diciembre de 2026, contrastados con las guías «El Dorado a tu ritmo», notas de prensa y fotos y videos de 2025 y 2026). La cantidad de módulos de migración viene de la prensa: 37 y 20 de Biomig a la salida, 33 y 29 a la llegada. A la salida internacional primero va seguridad y después migración, como dice «El Dorado a tu ritmo». El bus gratis entre terminales pasa cada 15 minutos, de 5:00 a 23:00. El tramo del Swing gate es el mismo modelo de esa sección.</p>
    <p><b>Supuesto:</b> no hay un plano oficial público con medidas, así que las posiciones pueden correrse unos 5 metros. Son aproximados el tamaño de cada local, cuántos equipos de rayos X hay en cada filtro, el orden de las aerolíneas en los mostradores internacionales, qué PSN atiende cada puerta G y H, la banda de cada vuelo, las alturas, las filas y la cantidad de pasajeros. También son supuestos la altura exacta de cada techo y el sitio de cada lámpara (tomados de fotos y de lo que publican los fabricantes), cuántos mostradores abre cada aerolínea y a qué hora (de 3 h 20 min a 1 h antes de un vuelo internacional; de 2 h 25 min a 45 min antes de uno nacional), y cuántos carros, taxis y buses pasan y cuánto paran en los andenes. Los locales cambian seguido: algunos pueden haberse movido o cerrado. Los pocos vuelos que el ejemplo pone en una posición sin sala de su tipo no se muestran.</p>
    <p>No muestra procedimientos ni información reservada de seguridad. Sirve para orientarse y entrenar; no reemplaza la señalización del aeropuerto.</p><form method="dialog"><button>Entendido</button></form>`;
  document.body.append(dl);$('termInfo').onclick=()=>dl.showModal();
  /* 90-aviacion-general.js carga después: se arma cuando ya está todo */
  setTimeout(()=>{arma();marco.src='interior.html';if(fuente==='hoy')trae();},0);
  return {arma,pon,get D(){return D;},get fuente(){return fuente;},marco};
})();
