/* ===================== v160: INTERIOR DE LA TERMINAL (página terminal/) =====================
   Un marco con terminal/interior.html (el modelo de src/terminal/3d/, armado con tools/terminal3d.sh dentro de la app de Swing gate) y
   una barra propia. Aquí solo se arman los vuelos del día: el día de ejemplo (linBuildOper) o los de hoy (linBuildHoy, robot).
   Cómo se arman está en 54-vuelos-terminal.js. */
if(PAGINA==='term')window.__term=(function(){
  const K='psn_v160_term',bar=document.createElement('div'),box=document.createElement('div');
  let fuente='ej',listo=false,ult='',D={vuelos:[],acc:[]};try{fuente=localStorage.getItem(K)==='hoy'?'hoy':'ej';}catch(e){}
  bar.className='term-bar';box.className='term-box';
  bar.innerHTML=`<b class="term-t">🚶 Interior de la terminal</b><div class="term-f" role="group" aria-label="Qué vuelos se usan"><button data-f="ej">Día de ejemplo</button><button data-f="hoy">Hoy</button></div><span class="term-n" id="termN" role="status"></span><button class="term-i" id="termInfo" aria-label="De dónde salen los datos">ⓘ<span> Fuentes</span></button>`;
  box.innerHTML='<iframe id="termIf" title="Interior de la terminal en 3D"></iframe>';
  document.body.append(bar,box);setTimeout(()=>{bar.append($('modoRow'));},0);
  const marco=box.querySelector('iframe'),ahora=()=>{const d=new Date(Date.now()-5*3600e3);return d.getUTCHours()*60+d.getUTCMinutes();};
  function arma(){
    let ok=false;if(fuente==='hoy')try{ok=linBuildHoy();}catch(e){ok=false;}
    const real=ok;if(!ok)linBuildOper();
    const q0=LIN.paso/60,mn=(i,x)=>x!=null?x:Math.round(i*q0),R=vuelosTerminal(LIN.stays.map(s=>({s,ll:s.i0>0?mn(s.i0,real?null:s.mLl!=null?s.mLl+10:null):null,sa:real?(s.i1<1440/q0?mn(s.i1):null):s.mSa!=null?s.mSa:null})),lugaresVuelo(fuente==='hoy'));
    D={...R,real};const V=R.vuelos;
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
    <p><b>Con dato:</b> el contorno de las dos terminales, el alero, las pasarelas de la Terminal 2 y los puentes (OpenStreetMap, Overture Maps y la foto aérea Bogotá 2025 de IDECA, CC BY 4.0); la posición de cada PSN (este proyecto); el lugar de las puertas de la calle, los filtros, migración, los mostradores, las bandas de equipaje, la aduana, los baños, las salas VIP y los locales con su nombre (directorio y mapa públicos de El Dorado, diciembre de 2026, contrastados con las guías «El Dorado a tu ritmo», notas de prensa y fotos y videos de 2025 y 2026). La cantidad de módulos de migración viene de la prensa: 37 y 20 de Biomig a la salida, 33 y 28 a la llegada (ampliación inaugurada en mayo de 2026). A la salida internacional primero va seguridad y después migración, como dice «El Dorado a tu ritmo». El bus gratis entre terminales pasa cada 15 minutos, de 5:00 a 23:00. El tramo del Swing gate es el mismo modelo de esa sección. Las salas de buses del piso 1 (A7, A9, D6, y B4 y C4 vistas por fuera), las D15-B y D15-C en el entrepiso, y las comidas del piso 3 de los muelles A y B salen de ese mismo mapa, comparado piso por piso; el dibujo es propio. De ahí salen también las oficinas de aerolíneas de los pisos 2, 3 y 4, sus pasillos, baños, ascensores y escaleras, las salas VIP del piso 3 y las escaleras fijas del hall. Objetos perdidos está en el piso 1, junto a la puerta 1, como dice eldorado.aero.</p>
    <p><b>Supuesto:</b> no hay un plano oficial público con medidas, así que las posiciones pueden correrse unos 5 metros. Son aproximados el tamaño de cada local, cuántos equipos de rayos X hay en cada filtro, el orden de las aerolíneas en los mostradores internacionales, qué PSN atiende cada puerta G y H, la banda de cada vuelo, las alturas, las filas y la cantidad de pasajeros. También son supuestos la altura exacta de cada techo y el sitio de cada lámpara (tomados de fotos y de lo que publican los fabricantes), cuántos mostradores abre cada aerolínea y a qué hora (de 3 h 20 min a 1 h antes de un vuelo internacional; de 2 h 25 min a 45 min antes de uno nacional), y cuántos carros, taxis y buses pasan y cuánto paran en los andenes. En los pisos 3 y 4 son supuestos las alturas, los muebles, las puertas y el andén hasta Objetos perdidos. Las aerolíneas cambian de oficina: conviene confirmar antes de ir. Los avisos publicitarios son inventados, y el sitio de las materas, los maleteros y los avisos es aproximado, igual que el orden de los recuadros de migración. Los colores de cada local son aproximados. En las salas de buses son supuestos las sillas, los mostradores y cuántas puertas de vidrio hay. En el nivel de plataforma son supuestos cuántas puertas y portones hay, el reparto de los cuartos y del patio de equipajes, y el sitio exacto de las escaleras exteriores; la cubierta, los paneles solares y el patio salen de la foto aérea de 2025. Los locales cambian seguido: algunos pueden haberse movido o cerrado. Los pocos vuelos que el ejemplo pone en una posición sin sala de su tipo no se muestran.</p>
    <p><b>Oficinas de aerolíneas:</b> los pasillos y las oficinas de los pisos 2, 3 y 4 siguen el mapa público de El Dorado. En el piso 2, el ancho de los pasillos y el fondo de las oficinas están ajustados unos 3 metros para que quepan detrás de los mostradores. Desde el piso 2 ese mapa solo muestra ascensor para subir; las dos escaleras aparecen a partir del piso 3.</p>
    <p><b>Salidas de emergencia:</b> no están marcadas, porque ninguna fuente pública dice cuáles son. Las escaleras aparecen solo como «Escalera». En una emergencia siga la señalización del aeropuerto y al personal, no este modelo.</p>
    <p>No muestra procedimientos ni información reservada de seguridad. Sirve para orientarse y entrenar; no reemplaza la señalización del aeropuerto.</p><form method="dialog"><button>Entendido</button></form>`;
  document.body.append(dl);$('termInfo').onclick=()=>dl.showModal();
  /* 90-aviacion-general.js carga después: se arma cuando ya está todo */
  setTimeout(()=>{arma();LOCN.listo.then(()=>{marco.src='interior.html';});if(fuente==='hoy')trae();},0);
  return {arma,pon,get D(){return D;},get fuente(){return fuente;},marco};
})();
