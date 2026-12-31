/* ===== v89: guía interactiva de cada sección (misma forma que la de Swing gate) =====
   Se abre sola la primera vez que se entra a cada sección y se vuelve a ver con ⓘ.
   Cada paso resalta una parte de la pantalla y explica para qué sirve.  Todas las secciones usan
   las mismas palabras: «☰ Menú», «🏠 Menú de inicio», «ⓘ Guía», Saltar / Atrás / Siguiente / Empezar.
   Un paso es [selector o función, título, texto]; sin selector (o si no se ve) la caja va al centro. */
(function(){
  if(!PAGINA)return;
  const B=(t,c='')=>`<span class="g-demo ${c}">${t}</span>`;
  const LTON=()=>document.body.classList.contains('lt-on');
  const MENU=['#modoTog','El menú',`Con ${B('☰ Menú','suave')} pasas a otra sección: Restricciones, Ocupación, Línea del tiempo, Edición del mapa, Swing gate o Estudio de restricciones. Abajo está ${B('🏠 Menú de inicio','suave')}.`];
  const BUSCA=['#searchWrap','Busca',`Escribe una posición (por ejemplo 29), una aerolínea o un avión y el mapa te lleva a ella.`];
  const SECT=['#zonePills','Ubícate',`Toca un sector (Espigón norte, Remotas, Carga…) para ir allá, o ${B('🗺 Todo el aeropuerto','suave')} para verlo completo.`];
  const VOLVER=['#openHelp','Volver a esta guía',`Con ${B('ⓘ','suave')} vuelves a ver esta guía cuando quieras. Ahí mismo están todos los colores y las palabras útiles.`];
  const VISTA=['#quickRow','Herramientas',`${B('🗂 Capas','suave')} elige qué se ve en el mapa y ${B('⚙️ Ajustes','suave')} cambia la vista (mapa real o esquema) y los tamaños. Lo que cambies en Ajustes se queda en esta sección. El botón 🌙 / ☀️ de la esquina de arriba a la izquierda cambia entre versión clara y oscura.`];
  const LEY=['#leyBar','Los colores',`Esta franja siempre dice qué significa cada color que ves en el mapa, y cambia sola según lo que tengas abierto. Toca ${B('🎨','suave')} para dejar solo los puntos de color y otra vez para ver los nombres.`];
  const P={
    restr:[
      [null,'⚠️ Restricciones',`Aquí ves qué posiciones (PSN) quedan bloqueadas o con límite cuando ocupas una. Te mostramos cada parte en pocos pasos.`],
      MENU,BUSCA,SECT,
      ['#nodes','Toca una posición',`Se pinta de ${B('verde','ok')} y el mapa marca sus vecinas: ${B('rojo','mal')} no se puede usar, ${B('naranja','lim')} se usa con límite. Sale una tarjeta con su tamaño, aviones comunes y ${B('⚠ Qué bloquea','suave')}.`],
      ['#nodes','Aviones a su tamaño',`Sobre el mapa real, el avión elegido y los de las vecinas se ven en 3D, a su tamaño y en el punto de parada pintado. Cada aviso dice por qué se cierra y a cuántos metros quedarían. Con ${B('🛰 Mapa real','suave')} vuelves al esquema.`],
      ['#nodes','Las G y sus dos salidas',`Al tocar una posición de la G2 a la G9 ves la calle de remolque y sus dos salidas, por la G6 y por la G4: ${B('verde','ok')} libre, ${B('rojo','mal')} cerrada. Las de color morado se mueven solo por una de las dos y las rojas no se pueden mover.`],
      ['#toggleMulti','Una o varias',`Empiezas con ${B('☝ Una PSN','suave')}: al tocar otra posición, la anterior se suelta. Toca ${B('☰ Varias PSN','suave')} para marcar varias a la vez y ver qué pasa si están ocupadas juntas.`],
      ['#showDockBtn','Los resultados',`En ${B('▲ Ver resultados y elegir avión','suave')} están ${B('⚠ Qué bloquea','suave')}, ${B('✈ Mi avión','suave')} (elige el tamaño o el modelo y el resultado se ajusta) y ${B('ℹ Sala y datos','suave')}.`],
      ['#quickRow','Herramientas',`${B('📋 Lista de PSN','suave')} muestra una posición y solo lo que restringe · ${B('Filtros','suave')} por aerolínea, sector, tipo o avión · ${B('✏️ Editar restricciones','suave')} cambia las reglas · ${B('🗂 Capas','suave')} y ${B('⚙️ Ajustes','suave')} cambian la vista.`],
      LEY,VOLVER],
    ocu:[
      [null,'🛩️ Ocupación',`Aquí ves qué posiciones parecen ocupadas, con la señal pública de los aviones (ADS-B) y el tablero de vuelos. Es una estimación, no la asignación real.`],
      MENU,
      ['#openOcu','Abre la ocupación',`${B('🛩 Ocupación','suave')} trae la foto del momento, la asignación sugerida y el análisis de un periodo. Colores: ${B('café','cafe')} criterio propio, ${B('azul claro','sala')} asumida por la sala y ${B('verde azulado','adsb')} confirmada por ADS-B.`],
      ['#modoTog','Carga tus archivos',`En el Menú, ${B('📂 Cargar archivos','suave')} lee Excel, CSV, PDF o texto con vuelos, PSN, salas o NOTAM. Te dice qué encontró antes de guardar, y después lo usan todas las secciones.`],
      ['#toggleOcc','Máxima ocupación',`${B('Máx. ocupación','suave')} carga configuraciones de capacidad máxima y cuenta cuántos aviones de cada tamaño caben.`],
      BUSCA,SECT,
      ['#quickRow','Herramientas',`${B('Filtros','suave')} por aerolínea, sector, tipo o avión · ${B('🗂 Capas','suave')} y ${B('⚙️ Ajustes','suave')} cambian la vista.`],
      LEY,VOLVER],
    linea:[ /* en computador y tablet (v88, clase lt-on) la barra de tiempo va arriba y el análisis a la derecha */
      [null,'⏱️ Línea del tiempo',`Aquí recorres el día o la semana y ves en el mapa cómo se van ocupando las posiciones, hora por hora.`],
      MENU,
      ['#linPlay','Reproduce y elige la hora',`${B('▶ Reproducir','suave')} recorre el día. Desliza la barra para ir a otra hora; con ‹ › vas paso a paso, y la velocidad cambia entre Lento, Normal y Rápido.`,LTON],
      ['#ltSide','El análisis',`A la derecha están las cifras, la curva, los movimientos y el uso de las posiciones. ${B('📊 Análisis','suave')} lo muestra u oculta.`,LTON],
      ['#openLin','Abre la línea',`${B('⏱ Línea del tiempo','suave')} abre la curva. Elige de dónde salen los datos (medido, hoy y mañana, operación del día o la semana), toca ${B('▶','suave')} para reproducir y ${B('▭ Solo la línea','suave')} para dejar solo la curva sobre el mapa.`,()=>!LTON()],
      ['#tvRef','Actualizar',`${B('🔄 Actualizar','suave')} trae ya la última foto del robot, sin esperar el minuto. ${B('🕘 Línea del tiempo','suave')} y ${B('🚪 Módulo Swing gate','suave')} muestran u ocultan esos módulos de abajo. ${B('📋 Ver lista','suave')} cambia el mapa por una lista de PSN por sector, la vista de entrada en el celular.`],
      ['#tvLin','Línea del tiempo',`Cada foto se guarda. Mueve la línea, toca una barra o usa ◀ ▶ para volver a cualquier momento, ▶ para reproducir, y ${B('🔴 En vivo','mal')} para regresar a ahora. Las barras rayadas son horas sin foto, estimadas con la operación real de la última semana.`],
      ['#tvSgMod','Módulo del Swing gate',`Solo en el esquema: cada PSN de puente flexible con sus dos salas (C nacional y B internacional) y cuál está activa según el vuelo que hay ahí.`],
      ['#nodes','El mapa',`Las posiciones se pintan según la hora elegida. Toca una para ver quién la ocupa.`],
      ['#linSg','Salas y Swing gate',`En el análisis, ${B('🚪 Salas y Swing gate','suave')} sigue la hora elegida: qué sala usa cada avión, si va nacional (verde) o internacional (rosado), y con ${B('Plano 4.70','suave')} o ${B('Plano 8.70','suave')} las puertas abiertas y cerradas del Swing gate.`,()=>{const p=$('linPanel');return !!(p&&p.classList.contains('open'));}],
      ['#ltMas','Mostrar',`${B('🗂 Mostrar','suave')} trae Ver todo el aeropuerto, mapa real o esquema, ${B('🗂 Capas','suave')} y ${B('⚙️ Ajustes','suave')}.`,LTON],
      [SECT[0],SECT[1],SECT[2],()=>!LTON()],[VISTA[0],VISTA[1],VISTA[2],()=>!LTON()],
      LEY,
      [()=>LTON()?'#ltGuia':'#openHelp',VOLVER[1],`Con ${B('ⓘ Guía','suave')} vuelves a ver esta guía cuando quieras. Ahí mismo están todos los colores y las palabras útiles.`]],
    vivo:[ /* v99 */
      [null,'🔴 Operación en tiempo real',`Aquí ves la ocupación de ahora, con la señal pública de los aviones (ADS-B). Se actualiza sola: no tienes que tocar nada.`],
      MENU,
      ['#tvAct','Última actualización',`Siempre a la vista: a qué hora es la foto y hace cuánto llegó. El robot toma una foto cada 5 minutos y la página la revisa cada minuto. Si se pone en ${B('rojo','mal')}, la foto es vieja.`],
      ['#tvPanel','Ocupación y Swing gate',`${B('🛩️ Ocupación','suave')} cuenta las posiciones con avión y las lista. ${B('🚪 Swing gate','suave')} muestra las PSN 17, 19, 20, 22 y 24 y si su sala está trabajando como nacional o internacional. Toca una fila para ver sus vuelos. ${B('🛬 Lo que viene','suave')} trae las llegadas y salidas que se esperan. En ${B('🛫 Salidas','suave')} pegas la tabla de salidas de eldorado.aero para que cada PSN muestre su itinerario. Con el tablero pegado, la PSN de cada sala asignada se marca ocupada (borde punteado 📋) desde 50, 70 o 90 min antes de la salida, según la categoría, y 🔁 muestra con qué vuelo llegó el avión que va a salir (su desembarque).`],
      ['#nodes','El mapa',`Cada avión se ve con su modelo y los colores de su aerolínea, y al lado su PSN y su vuelo. Si se ve transparente, no hay señal: se espera por el tablero de salidas. Un punto es un avión que va rodando. Con ${B('▦ Ver esquema','suave')} pasas al dibujo de posiciones. Toca una PSN y se abre una ventana con su llegada (aterrizaje y origen), su salida (itinerario y destino) y lo que se operó ahí; el mapa no se mueve.`],
      LEY,VOLVER],
    plat:[ /* v121 */
      [null,'🛞 Plataforma y spots',`Aquí ves a qué spot sale cada PSN, hacia dónde queda mirando el avión y por qué calles de rodaje se mueve.`],
      MENU,
      ['#plModo','Los movimientos',`${B('🛫 Salida','suave')} de la PSN a la pista, ${B('🔁 Traslado','suave')} de una PSN a otra y ${B('🛬 Llegada','suave')} de la pista a la PSN. En ${B('🔀 Varias','suave')} se mueven muchos aviones a la vez con el reloj corriendo, y ves qué calles están ocupadas y dónde coinciden dos.`],
      ['#plNot','NOTAM del día',`Elige el día y la hora: las rutas, los avisos y los tiempos usan los NOTAM vigentes en ese momento. Con el botón los activas o los desactivas para comparar.`],
      ['#plModo [data-m="reg"]','Restricciones',`${B('🚧 Límites','suave')} reúne las restricciones de calles y spots, cada una con su fuente y fecha. Las puedes apagar, cambiar o agregar, y las rutas se ajustan.`],
      ['#nodes','Toca el mapa',`Toca una PSN para ver su ruta. En Traslado, la primera es el origen y la segunda el destino. Toca un spot amarillo para ver qué PSN lo usan.`],
      ['#plPanel','El resultado',`Muestra el spot recomendado, las calles en orden, ${B('⏱️ cuánto dura','suave')} con calles libres, normal y hora pico, y las restricciones que pesan. Si la asociación es dudosa te avisa, y en ${B('✏️ Corregir los spots','suave')} la cambias. En ${B('🚧 Calles cerradas','suave')} pruebas la ruta sin una calle.`],
      LEY,VOLVER],
    sim:[ /* v154 */
      [null,'🎮 Simulación 3D y X-Plane',`Todo el aeropuerto en una sola simulación: la operación en plataforma y las terminales por dentro, con los mismos vuelos, las mismas PSN y la misma hora.`],
      MENU,
      ['#plSim','El reloj',`Toca ${B('▶ Reproducir','suave')} y los aviones se mueven. ${B('×1','suave')} es la velocidad real. Arrastra la barra para ir a otra hora: de noche se prenden las luces.`],
      ['#plsAhora','La operación de ahora',`${B('🔴 Ahora','suave')} pone la simulación en este momento, con los mismos datos de Tiempo real, y sigue el reloj. Entre una señal y otra el movimiento es calculado. Para salir, pausa o mueve la hora.`],
      ['#simCam','Las cámaras',`${B('🚁 Libre','suave')} para recorrer, ${B('🗼 Torre','suave')} para mirar desde la torre, ${B('✈️ Seguir','suave')} y ${B('👨‍✈️ Cabina','suave')} para ir con un avión, y ${B('🗺 Plano','suave')} para verlo en el mapa.`],
      ['#simInt','La terminal por dentro',`Quita el techo y muestra el piso que elijas: salas y salidas, llegadas o equipaje y calle, con la gente de los vuelos de esa hora.`],
      ['#simCamina','Camina por el aeropuerto',`Eliges quién eres, tu vuelo y por dónde entras, y sigues la línea hasta el avión. Por los vidrios ves la operación. El minimapa muestra dónde estás; tócalo para ver el piso completo.`],
      ['#simTX','Toca un avión',`Queda elegido, con su ficha y su ruta en azul. La cámara lo acompaña aunque llegue, se parquee y vuelva a salir.`],
      ['#simHang','Los hangares',`Elige uno y la cámara va hasta su puerta. La ficha dice quién lo usa y de dónde se sabe.`],
      ['#plPanel','Los movimientos',`La lista de lo que se mueve, las calles ocupadas y quién espera. En ${B('⚙️ Qué se simula','suave')} eliges el día de ejemplo, vuelos reales o los tuyos.`],
      ['#simXp','Volarlo en X-Plane',`Si tienes X-Plane 12 en tu computador, aquí te pones en una PSN o en final, ves estos vuelos dentro del simulador y tu avión aparece en este mapa.`],
      VOLVER],
    term:[ /* v160 */
      [null,'🚶 Interior de la terminal',`Las dos terminales por dentro, en 3D. Caminas por donde quieras: puertas de la calle, check-in, filtros, migración, comidas, muelles y salas.`],
      MENU,
      ['.term-f','Los vuelos',`${B('Día de ejemplo','suave')} tiene un día completo. ${B('Hoy','suave')} usa los vuelos reales que ya conoce la aplicación.`],
      ['.term-box','Elige quién eres',`Toca ${B('🚶 Caminar','suave')} y elige pasajero nacional, pasajero internacional o inspector. Después eliges el vuelo y la puerta por la que entras.`],
      ['.term-box','Sigue la línea',`La línea del piso te lleva por cada paso: check-in, pasabordo, migración (si es internacional), seguridad, sala y avión. En cada control sale un botón para hacerlo. ${B('👣 Seguir la línea','suave')} camina solo.`],
      ['.term-box','Pide otra ruta',`Con ${B('🧭 Ir a…','suave')} vas a cualquier sala, puerta, mostrador, banco, comida o salida, y con ${B('🚻 Baño','suave')} al más cercano. Acércate a la gente para hablar.`],
      ['.term-box','Ver piso por piso',`En la lista de vistas, arriba, están los pisos 1 a 4 y las oficinas de los pisos 2, 3 y 4: lo de más arriba se quita y ves los pasillos. A pie, a los pisos 3 y 4 de oficinas se sube en ascensor; usa «Ir a…» → Oficinas de aerolíneas.`],
      ['.term-box','El minimapa',`Mientras caminas, arriba a la derecha está el mapa del piso con tu flecha y tu ruta. Tócalo, o usa la tecla M, para verlo completo.`],
      ['#termInfo','Qué es dato y qué es supuesto',`Aquí dice de dónde sale cada parte del modelo y qué es aproximado.`]],
    notam:[ /* v133 */
      [null,'📢 NOTAM del aeropuerto',`Aquí ves los avisos oficiales (NOTAM) que afectan a El Dorado: qué cierran o limitan, a qué hora y por cuánto tiempo.`],
      MENU,
      ['#ntDia','Elige el día',`Con ${B('‹','suave')} y ${B('›','suave')} cambias de día, o tocas la fecha para elegirla en el calendario. Al elegirla se hace la consulta y se abre el análisis de ese día, en hora de Bogotá.`],
      ['#ntInfo','El análisis del día',`${B('📋 Análisis de este día','suave')} describe cada NOTAM vigente: qué afecta, a qué hora y cuánto dura. Lo puedes copiar, imprimir o guardar en PDF.`],
      ['#ntHoras','La hora',`Por defecto ves todo el día. Mueve la barra para ver qué está activo a una hora exacta.`],
      ['#ntAl','Alertas de operación',`Lo que cierra o limita vuelos de T1, T2 o carga: a qué hora y con qué aviones. En ${B('❓ Qué significa cada categoría','suave')} se explica cada una.`],
      ['.nt-rep','Reporte diario',`Elige el formato: ${B('Clásico','suave')} es la tabla amarilla; ${B('Detallado','suave')} trae resumen, horarios y a quién afecta. Se descarga en Excel, PDF o imagen, con el día del informe, cuándo se generó y la hora de la lista.`],
      ['#ntLista','La lista',`Marca o desmarca cada NOTAM para verlo u ocultarlo en el mapa. Tócalo para acercarte y leer el texto original y la afectación.`],
      ['#ntCarga','Verificar cada día',`${B('🔄 Verificar los NOTAM del día','suave')} abre la lista oficial de la Aerocivil. Descargas los PDF y los cargas aquí: la página los interpreta sola.`],
      ['#ntHist','El historial',`Cada consulta queda guardada con su fecha, con lo que apareció y lo que salió. ${B('👁 Ver ese día','suave')} muestra cómo estaba la lista en ese momento.`],
      LEY,VOLVER],
    edit:[
      [null,'✏️ Edición del mapa',`Este módulo es solo para cambiar la visual del mapa, para el personal que desarrolla la aplicación. Lo que cambies aquí se ve en todas las secciones.`],
      ['#modoTog','Volver al menú',`${B('🏠 Menú de inicio','suave')} te devuelve al menú para entrar a otra sección.`],
      ['#toolsMenu','Zoom y vista',`${B('+ Acercar','suave')} ${B('− Alejar','suave')} ${B('⤢ Todo','suave')} ${B('◎ Centrar','suave')}: mueve la vista. También puedes usar los dedos o la rueda del ratón.`],
      ['#zmove','Ubicar posiciones',`${B('✥ Ubicar','suave')} elige una o varias posiciones y muévelas o gíralas con precisión. ${B('✎ Mover','suave')} las arrastra con el dedo.`],
      ['#openShapes','Calles y edificios',`${B('🏢 Formas','suave')} dibuja y corrige calles de rodaje y edificios.`],
      ['#ed-locales','Nombres de los locales',`${B('🏪 Locales','suave')} lista los locales y salas VIP de las dos terminales. Escribe el nombre nuevo y se ve en el interior, la simulación 3D y la guía para pasajeros.`],
      ['#ed-openLayers','Capas y ajustes',`${B('📷 Ver fondo','suave')} prende o quita la foto de atrás (siempre arranca apagada). ${B('🗂 Capas','suave')} elige el fondo (la foto aérea de 2025 clara, natural o con las marcas resaltadas, el satélite o las calles) y qué se ve en el mapa. ${B('⚙️ Ajustes','suave')} cambia la vista, la fluidez y los controles. Los colores y tamaños se eligen en el menú de inicio; aquí solo queda el botón 🌙 / ☀️ de la esquina para claro u oscuro.`],
      ['#zsave','Guardar',`${B('💾 Guardar','suave')} descarga una copia de la aplicación con tus cambios, para compartirla o abrirla en otro equipo.`],
      ['#ed-guia','Volver a esta guía',`Con ${B('ⓘ Guía','suave')} vuelves a ver esta guía cuando quieras.`]]
  }[PAGINA];
  if(!P||window.SOLO_INFORME||window.SOLO_NOTAM)return;
  const TODOS0=P.slice();
  const KEY='psn_v89_guia_'+PAGINA;
  const g=document.createElement('div');g.className='g-tour';g.hidden=true;g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','gTit');
  g.innerHTML=`<div class="g-foco" id="gFoco"></div><div class="g-caja" id="gCaja"><div class="g-paso" id="gPaso"></div><div class="g-puntos" id="gPuntos"></div>
    <div class="g-bot"><button type="button" class="g-b suave" id="gSaltar">Saltar</button><span></span><button type="button" class="g-b suave" id="gAtras">Atrás</button><button type="button" class="g-b" id="gSig">Siguiente</button></div></div>`;
  document.body.append(g);
  const q=id=>document.getElementById(id),foco=q('gFoco'),caja=q('gCaja');
  let k=0;
  const objetivo=()=>{let s=P[k][0];if(typeof s==='function')s=s();if(!s)return null;const el=document.querySelector(s);if(!el)return null;
    const r=el.getBoundingClientRect();if(r.width<2||r.height<2||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return null;
    for(let e=el;e&&e.nodeType===1;e=e.parentElement){const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return null;}
    return el;};
  const ubica=()=>{const el=objetivo();
    if(!el){foco.style.cssText='left:50%;top:50%;width:0;height:0';caja.style.cssText='left:50%;top:50%;transform:translate(-50%,-50%)';return;}
    const r=el.getBoundingClientRect(),m=6,W=innerWidth,H=innerHeight;
    const top=Math.max(4,r.top-m),bot=Math.min(H-4,r.bottom+m),lf=Math.max(4,r.left-m),rt=Math.min(W-4,r.right+m);
    foco.style.cssText=`left:${lf}px;top:${top}px;width:${Math.max(0,rt-lf)}px;height:${Math.max(0,bot-top)}px`;
    const ch=caja.offsetHeight,cw=caja.offsetWidth;
    let y=bot+12,x=Math.min(Math.max(8,r.left),W-cw-8);
    if(y+ch>H-8)y=top-ch-12;
    if(y<8){ /* no cabe arriba ni abajo: al lado, o abajo de la pantalla si el resaltado es grande */
      if(lf-cw-12>=8){x=lf-cw-12;y=Math.min(Math.max(8,r.top),H-ch-8);}
      else if(rt+cw+12<=W-8){x=rt+12;y=Math.min(Math.max(8,r.top),H-ch-8);}
      else y=Math.max(8,H-ch-8);}
    caja.style.cssText=`left:${x}px;top:${y}px`;};
  const pinta=()=>{const [t,d]=TXT.paso(PAGINA,P[k][1],P[k][2]); /* v128: textos editables */q('gPaso').innerHTML=`<h3 id="gTit">${t}</h3><p>${d}</p>`+(k===P.length-1?`<p class="g-mas"><button type="button" class="g-b suave" id="gColores">🎨 Ver todos los colores y palabras</button></p>`:'');
    q('gPuntos').innerHTML=P.map((_,j)=>`<span class="${j===k?'on':''}"></span>`).join('');
    q('gAtras').hidden=!k;q('gSig').textContent=k===P.length-1?'Empezar':'Siguiente';
    const c=q('gColores');if(c)c.onclick=()=>{cierra();$('helpModal').classList.add('open');};
    const el=objetivo();if(el&&el.scrollIntoView&&!(el instanceof SVGElement))try{el.scrollIntoView({block:'nearest',inline:'nearest'});}catch(e){}
    ubica();setTimeout(()=>{if(!g.hidden)ubica();},350);};
  const abre=()=>{P.length=0;TODOS0.forEach(x=>{if(!x[3]||x[3]())P.push(x);});try{$('modoRow').classList.remove('abierto');}catch(e){}k=0;g.hidden=false;document.body.classList.add('g-on');marca();pinta();q('gSig').focus();};
  /* v127: la marca se guarda apenas se abre (no al cerrarla): si se sale de la página, se recarga o se
     usa «atrás» a mitad de la guía, ya no vuelve a salir sola en este dispositivo */
  const marca=()=>{try{localStorage.setItem(KEY,'1');}catch(e){}};
  const cierra=()=>{g.hidden=true;document.body.classList.remove('g-on');marca();};
  q('gSig').onclick=()=>{if(k<P.length-1){k++;pinta();}else cierra();};
  q('gAtras').onclick=()=>{if(k){k--;pinta();}};
  q('gSaltar').onclick=cierra;
  addEventListener('resize',()=>{if(!g.hidden)ubica();});
  document.addEventListener('keydown',e=>{if(g.hidden)return;if(e.key==='Escape')cierra();if(e.key==='ArrowRight')q('gSig').click();if(e.key==='ArrowLeft')q('gAtras').click();});
  const oh=$('openHelp');if(oh)oh.onclick=abre;
  window.__guia={abre,cierra,paso:()=>g.hidden?null:{k:PAGINA+'|'+P[k][1],t:P[k][1],d:P[k][2]},repinta:()=>{if(!g.hidden)pinta();},abierta:()=>!g.hidden};
  /* la primera vez se abre sola (si se llegó con un atajo de otra sección, se deja para la próxima) */
  let visto=null;try{visto=localStorage.getItem(KEY);}catch(e){}
  if(!visto&&!location.hash)setTimeout(abre,900);
})();
