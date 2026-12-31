# Historial

## v188 — Martillos a la vista, plataformas despejadas y las G claras
- **El piso quedó sin equipos ni aviones**: se quitaron carros, escaleras, contenedores y vallas que habían quedado de la foto. Los martillos (los puntos de
  parada pintados) se ven completos y, de cerca, dicen qué modelo para en cada uno.
- **Ningún puente de embarque sale extendido.** Todos se dibujan recogidos, en Restricciones, Tiempo real y Plataforma.
- **Los aviones cargan bien**: si uno no alcanza a dibujarse se vuelve a intentar, y los que ya se vieron quedan guardados y salen de inmediato.
- **Movimiento de las G en el mapa real, como en el esquema**: se ven las dos salidas, por la G6 y por la G4, en verde si está libre y en rojo si está
  tapada. Cada G dice por cuál puede salir o si no se puede mover. La tarjeta lo resume en palabras.
- La foto de 2025 no cubre la esquina de las G: ahí el piso y la calle son un dibujo guía.

## v187 — Interior de la terminal: pasillos cerrados, salidas de emergencia y paso en un solo sentido
- **Los pasillos ya no quedan abiertos.** Cerca de 600 tramos de pared no llegaban al techo y se veía de una zona a otra por encima. Se midieron todos y
  se cerraron. Los pasillos de llegada tienen pared completa hacia adentro y ventanas hacia la plataforma. Se pusieron barandas donde faltaban.
- **Salidas de emergencia:** 14 escaleras cerradas en los muelles A, B, C y D, desde el piso 2 y el entrepiso hasta la plataforma, con puerta, letrero y
  punto de encuentro. También quedaron señaladas las escaleras de las oficinas y las puertas de la calle. **Su ubicación es supuesta**, porque no hay un
  plano público de evacuación: el letrero lo dice y no salen en la guía para pasajeros.
- **«🚨 Simular una evacuación»** en «Ir a…»: abre las salidas, traza la línea a la más cercana y no deja usar ascensores. Se termina cuando se quiera.
- **Nadie se devuelve después de un control.** Pasado el lector de pasabordo, el control de seguridad o migración, el pasajero no puede volver por ahí ni
  pedir ruta a algo que quedó atrás; el aviso explica por qué. El inspector sí puede.
- **La sala que se anuncia es la de la posición del avión.** En varios vuelos del ejemplo decía una sala y la línea llegaba a otra.

## v186 — Restricciones: todo revisado y aviones 3D a su tamaño
- **La sección arranca en el mapa real**, sobre la foto aérea sin aviones. La PSN elegida muestra su avión en 3D y las vecinas afectadas su silueta: roja si se
  cierra, naranja si queda con límite. Todos van a su tamaño real y en el punto de parada pintado. El esquema sigue en «🛰 Mapa real».
- **Cada aviso dice a cuántos metros quedarían los aviones** o si se tocarían. Se mide sobre la foto de 2025: explica la regla, no la reemplaza.
- **Las reglas ahora avisan en los dos sentidos.** Antes, con la 36 ocupada, la 35 salía libre aunque un avión ahí cerraba la 36. Eran más de 20 casos.
- **Avisos más claros**: ya no dice «puede cerrarse» cuando la tabla lo da por seguro (la 37 con categoría F).
- **Medidas de aviones corregidas**: el código CS2 es un CASA C-212 y tenía el tamaño de un A220; también 737-700, 777 carguero, A350-1000 y Boeing 707, entre
  otros. Cerca de 50 modelos usaban el tamaño de otro avión.
- **El límite de largo y envergadura de cada PSN se revisa** con el modelo elegido. Si la marca de ese modelo está pintada en el piso, solo se avisa.
- **Máxima ocupación**: dos configuraciones juntaban aviones que las reglas no permiten (29 y 32, 35 y 37, 20 y 22, 43 a 49). Corregidas.
- La sección ya no pinta la ocupación guardada, que opacaba posiciones que sí se podían usar. Los modelos salen con su nombre (A380-800) y no con el código.
- Ninguna regla de la tabla se cambió.

## v185 — Restricciones del operador y NOTAM que cuentan en todas las secciones
- **«🚧 Restricciones propias»** en el Menú de cada sección y en el menú de inicio: cierra o limita PSN, salas, calles de rodaje (completas o un tramo), spots,
  módulos de migración, filtros de seguridad u otra parte de la terminal. Con fechas, con horario diario o hasta nuevo aviso.
- **Se suben desde Excel**, con una plantilla. Si una fila no se entiende, dice cuál y por qué. Volver a subir el mismo archivo reemplaza lo que venía de él.
- **Se prenden y se apagan** una por una o todas a la vez, sin borrarlas.
- **Los NOTAM en uso cierran PSN en todas las secciones**: si subiste tu archivo, manda el tuyo. Antes solo los respetaban Plataforma, Simulación y Centro de turno.
- Una PSN cerrada no se asigna en Ocupación, Línea del tiempo, periodo ni análisis, y sale marcada en Restricciones y en Tiempo real. Las calles y los spots
  cerrados cambian las rutas de Plataforma y de la Simulación, y salen en Centro de turno.
- Subir, cambiar o quitar restricciones pide la clave de edición. Todo queda solo en este equipo.
- **Límite:** cerrar una calle no cierra sola las PSN que entran por ahí; hay una casilla para cerrarlas también.

## v184 — Migración y seguridad en su orden, con módulos que se abren y se cierran; salas C4 y B4, ascensores y escaleras
- **Botón «🛂 Controles»** en el interior de la terminal y en la simulación 3D: abre y cierra los módulos de migración y los filtros de seguridad, todos
  a la vez, por zona o uno por uno. Los pasajeros se reparten entre los abiertos; si se cierra un control completo, esperan en la fila.
- El inspector también los abre y los cierra al pasar por ellos. Lo cerrado se ve con cinta y aviso.
- **Cantidades revisadas:** migración de salida, 37 módulos y 20 Biomig; de llegada, 33 y 28. Filtros de seguridad: 12 para A y B, 6 para C, 12 para D
  (antes 10), 4 para G (antes 3) y 2 para H (antes 3).
- **Salidas internacionales en el orden real:** primero migración y después el control de seguridad. Estaba al revés. Cambió en el interior de la
  terminal, en la simulación 3D y en la guía para pasajeros. El control de seguridad de A y B tiene ahora 12 equipos.
- **Salas C4 y B4 en el piso 1:** es una sola sala, por turnos nacional (C4) o internacional (B4). Se baja por dos escaleras eléctricas o por el ascensor.
- **Cada escalera tiene su esclusa**, con un aviso de cuántas personas hay adentro. Si hay pasajeros de un tipo, la esclusa del otro no abre: ni para
  el pasajero ni para el inspector. Los vuelos que salen por ahí abordan en bus.
- **Los ascensores funcionan:** se entra a la cabina, se elige el piso y se sale en él. Antes no se podía subir al piso 3 de las oficinas.
- **Escaleras de las oficinas:** la del lado oriental une los pisos 2, 3 y 4, y se destaparon tres escaleras que tenían algo atravesado.
- **Sin rendijas entre paredes:** se revisaron los cinco pisos y se rellenaron los espacios sobrantes entre locales, muros, baños y ascensores.
- **Sala D15-B:** sus pasajeros se sentaban en sillas de otras salas y atravesaban paredes; ya esperan en la suya.
- **Avisos de las salas:** los tableros sobre las puertas de embarque no se veían; ahora sí.
- **Supuesto:** tamaño y muebles de la sala C4 y B4, su ascensor, el cupo, los turnos y qué vuelos la usan cuando el tablero no lo dice; también la
  escalera oriental entre los pisos 2 y 3. No se marcó ninguna salida de emergencia: ninguna fuente pública dice dónde están.

## v183 — NOTAM: qué trajo tu archivo y contra qué se compara
- Al cargar un archivo sale un **cuadro con la fecha y hora de carga**, la fecha en que se actualizó esa lista y el nombre del archivo.
- Dice **contra qué lista se compara** y qué cambió: nuevos, los que cambiaron, los que ya no están (si vencieron o no vienen en tu archivo) y los iguales. Si es la
  misma lista, lo dice.
- Los NOTAM nuevos y los que cambiaron quedan marcados en la lista. Si el archivo no se pudo leer, sale un aviso y la lista no cambia.

## v182 — NOTAM: el archivo que subes es la lista vigente
- **Ya lee el reporte diario** en Excel, PDF o texto (número y fechas seguidas del texto). Antes solo entendía el formato con A) B) C) E) y rechazaba el resto.
- **Lo que subes manda** sobre la lista publicada y la del robot, aunque sean más nuevas, hasta que toques «Usar la publicada». El reporte lleva la fecha de
  actualización que trae tu archivo.
- Botón «📂 Cargar mi archivo» al comienzo de la página. Si un archivo no se reconoce, se muestra lo que se alcanzó a leer.
- **Archivo local solo con el análisis de NOTAM** (`tools/informe_local.py salida.html --analisis`): mapa, lista, análisis del día y reportes, sin internet.
- **Sin probar** con un PDF original de la Aerocivil. De una foto no se puede sacar el texto.

## v181 — Pasillos de las oficinas y cómo subir al piso 3
- **Pasillos del piso 2 completos**, como en el mapa público de El Dorado: dos entradas desde el hall internacional (occidental, junto a los baños, y
  oriental), el pasillo largo y los dos ensanches. Antes solo existía un pasillo recto con una entrada.
- **Nueve oficinas en su sitio en el piso 2:** American, Air Europa, Air France · KLM, Iberia, Spirit, Gol, Plus Ultra, Turkish y United.
- **Cómo subir a los pisos 3 y 4:** avisos en el hall, en las dos entradas y en cada cruce hasta el ascensor, y un directorio por pisos.
- **Ver cada piso por dentro:** la lista de vistas tiene los pisos 1 a 4 y las oficinas de los pisos 2, 3 y 4, con lo de arriba quitado y el nombre de
  cada oficina.
- «Caminar» puede empezar en las oficinas de cada piso, y «Ir a…» lleva al ascensor y a los pisos 3 y 4.
- **Aproximado:** en el piso 2 los anchos están ajustados unos 3 m para que quepan detrás de los mostradores.

## v180 — La guía para pasajeros acompaña paso a paso y usa el tablero de El Dorado
- **Pregunta una cosa a la vez**: cuál es tu vuelo, dónde estás y qué te falta hacer. Lo contestado queda en un renglón que se puede cambiar.
- **«Empezar a guiarme»**: una indicación a la vez, con el mapa del tramo. Tocas «Ya llegué» y sigue la próxima. Dice si vas a tiempo, y en cada fila
  puedes contar si está corta o larga para ajustar la cuenta.
- **«Estoy perdido»**: dices qué ves cerca (una sala, una tienda, un baño) o usas el GPS, y la ruta se rehace desde ahí.
- **Vuelos y salas solo del tablero público de salidas de El Dorado (OPAIN)**: hora, sala, terminal y estado, leídos
  directamente cada minuto. Ya no se usa ninguna otra lista. Cuando El Dorado publica solo la zona, la guía lleva a esa zona hasta que asignen la sala.
- **Cada sala se revisa contra el mapa.** Si no está publicada, no está en el mapa o no cuadra con el tipo de vuelo, la guía lo dice.
- **Avisa si cambia algo**: sala, hora, abordaje, último llamado o cancelación. Si cambia la sala, la ruta cambia sola.

## v179 — Oficinas, salas VIP y pisos 2, 3 y 4 de la terminal
- **Oficinas de aerolíneas de los pisos 2, 3 y 4**, detrás de los mostradores internacionales, con su entrada, pasillos, baños, dos ascensores y dos
  escaleras. Cada oficina tiene su nombre y se puede entrar.
- **«Ir a…» tiene dos grupos nuevos**: «Atención y autoridades» (objetos perdidos, equipaje perdido, Aerocivil, turismo, notaría, Policía, sillas de
  ruedas) y «Oficinas de aerolíneas».
- **Objetos perdidos quedó en el piso 1**, junto a la puerta 1. Antes aparecía en el piso 2, en el hall.
- **Las salas VIP del piso 3 se recorren por dentro**: Avianca internacional, Avianca nacional y LATAM, con su recibo, ascensores y escaleras.
- **Escaleras fijas y ascensores** del hall, del muelle D y de Crepes & Waffles, donde los muestra el mapa público de El Dorado.
- **La línea del piso ya sube y baja en ascensor** cuando el destino lo necesita.
- **Simulación 3D:** se pueden abrir también los pisos 3 y 4.
- **Salidas de emergencia:** no se marcó ninguna, porque ninguna fuente pública dice cuáles son. Las escaleras dicen solo «Escalera».
- **Supuesto:** alturas, muebles y puertas de los pisos nuevos, y el andén hasta Objetos perdidos.

## v178 — La ruta de la guía, caminada en 3D

- **Botón «🚶 Recorrer esta ruta en 3D» en la guía para pasajeros:** una persona camina sola por dentro de la terminal la misma ruta del mapa, desde la
  puerta hasta la sala, siguiendo una línea en el piso.
- **Indicaciones claras:** arriba se ve una flecha grande y qué hacer, con los metros que faltan y un sitio de referencia: «En 12 m, gira a la izquierda,
  junto a Tomo». También avisa las escaleras, el ascensor, el bus, el lector del pasabordo, el control de seguridad y migración, y dice qué viene después.
- Se puede pausar, ir a la indicación anterior o a la siguiente, mover la barra, cambiar la velocidad, ver con los ojos de la persona y oír las
  indicaciones en voz alta.
- **Paso a paso con giros:** la lista de pasos también dice dónde girar y a cuántos metros.
- **Corregido:** la ruta ahora entra por la puerta elegida. Antes podía seguir por el andén y entrar por la de al lado. Las distancias salían un 9 % cortas.
- El modelo es una aproximación y se ve siempre de día. La primera vez baja unos 3 MB, solo cuando se toca el botón.

## v177 — JetSMART, Clic y SATENA salen de la Terminal 2

- **Guía para pasajeros:** al elegir un vuelo nacional de JetSMART, Clic o SATENA, la guía empieza en la Puerta 2 de la Terminal 2 y
  abre ese mapa. Antes empezaba siempre en la Terminal 1 y mandaba a tomar el bus. Quien ya esté en la Terminal 1 elige su puerta y ve
  cómo pasar en el bus.
- La lista de vuelos y la ficha del vuelo dicen de qué terminal sale. Para esas aerolíneas solo se ofrecen salas G y H.
- El vuelo de JetSMART a Santiago de Chile sigue en la Terminal 1, donde está migración. Así aparece en las fuentes consultadas.
- **Interior de la terminal y Simulación 3D:** los pasajeros nacionales de esas aerolíneas ya no van a salas de la Terminal 1.
- **Asignación:** si las posiciones F y las 62 a 68 están llenas, esos aviones van primero a otra posición remota. Una de contacto de la
  Terminal 1 queda solo si no hay ninguna otra libre.

## v176 — Cambiar los nombres de los locales
- **Botón «🏪 Locales» en Edición**: lista los 282 locales y las 9 salas VIP de las dos terminales, por piso y zona, con buscador. Se escribe el nombre
  nuevo encima y queda guardado. Cada uno dice junto a qué local queda, para distinguir los que se llaman igual, y se pueden cambiar todos a la vez.
- **El nombre nuevo se ve** en los letreros del interior de la terminal y de la Simulación 3D, en «Ir a…» y en el mapa y las indicaciones de la guía
  para pasajeros.
- **Los cambios quedan en tu equipo** hasta que los publiques para todos desde la misma ventana. También se pueden pasar a otro equipo con un archivo.

## v175 — Guía para pasajeros
- **Sección nueva «🧳 Guía para pasajeros»**: eliges tu vuelo (o una sala) y la puerta donde estás, y ves la ruta en un mapa, paso a paso, con la hora
  para empezar a ir a la sala y la hora límite. Está en el menú de inicio y en el Menú de las demás secciones.
- **Varias rutas para escoger**: la más rápida, sin escaleras, con parada a comer y con parada en el baño. Si el vuelo sale de la otra terminal, incluye
  el bus gratis.
- **Tres formas de decir dónde estás**: una puerta, un punto marcado en el mapa o el GPS del teléfono. El GPS se usa solo en ese teléfono: no se guarda ni
  se envía. Bajo techo falla por varios metros y no sabe el piso, por eso se confirma a mano.
- **La sala no se adivina**: los datos muestran que un mismo vuelo casi nunca repite sala. Si todavía no la sabes, te lleva a la zona de salas de tu
  aerolínea y cuenta el tiempo hasta la más lejana.
- **Supuesto**: los minutos de las filas (se cambian en la pantalla), el tiempo del bus y las horas de los vuelos que calcula el robot. Hay que confirmar
  la sala y la hora en las pantallas del aeropuerto.

## v174 — El interior de la terminal, comparado con el mapa de El Dorado
- **Se comparó piso por piso con el mapa interactivo publicado por el aeropuerto**: 707 sitios y los muros de cada nivel, puestos encima del modelo. Lo
  que faltaba se dibujó con trazo propio, y lo que ese mapa dice se contrastó con el directorio y con guías de 2026.
- **Salas de buses del piso 1**, a las que ya se puede bajar: A7, A9-A y A9-B, y D6-A a D6-F, con su escalera, ascensor, sillas, baños y puertas a la
  plataforma. Las B4 y C4, debajo del muelle del Swing gate, se ven por fuera pero no se entra: no se sabe por dónde se baja.
- **Las salas D15-B y D15-C pasan al entrepiso**, en la punta del muelle D. Los que llegan rodean esas salas por un pasillo propio, sin mezclarse.
- **Comidas del piso 3 para los muelles A y B**: Kokoriko, Burger King, Presto y Katíos, con escalera y ascensor. Copa Club queda en el entrepiso, camino
  a la sala A7.
- **Escalera eléctrica entre las puertas 5 y 6**, siete grupos de baños más en los pasillos y muelles, y unos 25 locales que faltaban o estaban corridos,
  en las dos terminales.
- **Corregido**: un muro que tapaba la entrada de una droguería del muelle D.
- «Ir a…» trae las salas de bus, y los ascensores de tres pisos preguntan a cuál.
- **No se copió lo que contradice las fotos recientes**: un edificio donde la foto aérea muestra el patio abierto, y los nombres de locales del tramo del
  Swing gate. Tampoco las oficinas de aerolíneas de los pisos 3 y 4, que no son para pasajeros.

## v173 — Las PSN 62 a 68, terminadas en todas las vistas
- **La plataforma 62–68 ya se ve terminada** en el mapa con foto (todas las versiones y Satélite), en Tiempo real y en la Simulación 3D, con el piso
  real: son las losas de la foto de 2025, sin la maquinaria ni las barreras de la obra. Los ejes, límites, barras y números son los del plano de la AIP.
- **Bordes completos**: la vía junto a la 65, el lote de equipos del sur y el acceso en asfalto del suroccidente. Se quitó un edificio que ya no existe y
  que aparecía encima de la 64, y los carros parqueados sobre ese acceso.
- **Supuesto**: el eje punteado de la vía entre la 65 y Puente Aéreo, y la textura donde en 2025 todavía había tierra.

## v172 — La operación de ahora, en la Simulación 3D
- **Botón «🔴 Ahora»** en la Simulación 3D y en Plataforma: muestra el aeropuerto en este momento con los mismos datos de Tiempo real, sigue el reloj de
  Bogotá y se actualiza solo. Desde Tiempo real se entra con «🎮 Ver en 3D». Dice de qué hora es la última señal y cuántos aviones están en la PSN
  donde se vieron. Entre una señal y otra el movimiento es calculado.
- **Los aviones quedan donde se vieron.** En la prueba del 30 de diciembre, de 37 aviones vistos parqueados, 29 quedaron en su PSN; antes eran 12 de 39.
  Ya no se juntan varios en la misma posición, y entran los que llevan días parqueados.
- **La pista que de verdad se usó**: sale de la señal de cada avión. Si no se vio, la del resto a esa hora o la que pide el viento. En «Qué se simula»
  puedes volver a elegirla tú.
- **Clima real en el 3D**: nubes, niebla y lluvia según el reporte del aeropuerto a esa hora. Se quita con «🌦 Clima real».
- **Más vuelos con ciudad de origen y destino**, con una tabla abierta de rutas. También ayuda a separar nacional e internacional.
- **Fuentes nuevas del robot**, todas gratuitas y permitidas: clima del servicio meteorológico de Estados Unidos y rutas de Virtual Radar Server. Se
  juntan las dos redes de respaldo y se quita airplanes.live, que ahora es de pago.
- El robot guarda hacia dónde apunta cada avión, así Tiempo real puede dibujar los que van rodando en vez de un punto.

## v171 — Tiempo real con aviones de verdad y el piso limpio
- **Cada avión se ve con su modelo y los colores de su aerolínea**, parado en su posición y con el nombre de la aerolínea escrito en el fuselaje. Son
  los mismos aviones de la Simulación 3D, vistos desde arriba. Al lado van la PSN y el vuelo; el color dice si es nacional o internacional.
- **La página abre en el mapa real, con la foto aérea sin aviones impresos.** Es el mismo piso de la simulación. Los únicos aviones que se ven son los
  que están ahora.
- **Se borraron unos 50 aviones y helicópteros más de esa foto**, que quedaban en la zona militar, la policía y los hangares. También mejora la simulación.
- El botón «▦ Ver esquema» vuelve al dibujo de posiciones, y la página recuerda cuál prefieres. «📷 Piso limpio» queda también en Capas para las demás
  páginas.
- Si la fuente no dice el modelo, se dibuja el más común de esa aerolínea. Los colores de las aerolíneas son aproximados. El avión que va rodando se
  muestra como un punto, porque la fuente todavía no dice hacia dónde apunta.

## v170 — La Simulación 3D corre más fluida
- **Dibuja mucho menos y se ve igual.** Ya no manda a dibujar lo que queda fuera de la vista, los aviones muy lejanos llevan una forma más simple y
  las sombras de lo que está quieto se guardan en vez de rehacerse en cada cuadro. En un teléfono dibuja entre 3 y 8 veces menos.
- **Sin saltos al empezar a reproducir.** El cálculo de los recorridos de los vehículos de plataforma frenaba la imagen los primeros minutos, a ratos
  más de un segundo. Ahora se hace de a poquitos, entre un cuadro y otro.
- **Se acomoda a cada equipo**: si va lento, baja la nitidez y el detalle de lejos; si sobra, los vuelve a subir. Lo recuerda para la próxima vez.
- En teléfono y tableta los recorridos de vehículos se arman para las tres horas siguientes a la que estás viendo. Si saltas a otra hora, los
  vehículos tardan unos segundos en aparecer.

## v169 — Revisión completa: datos al día y uso cómodo en teléfono y tableta
- **Ocupación abre en vivo.** Antes mostraba una foto fija del 14 de diciembre. Ahora trae la última foto del robot, los aterrizajes recientes con su
  PSN y la ocupación por hora del último día completo. Si la apagas, se acuerda. Sin internet queda la foto incluida, con su fecha.
- **PSN mejor ubicadas**: el robot daba la posición más cercana aunque el avión no cupiera (un A330 en la 28, por ejemplo). Ahora toma la que sí
  admite ese avión. En las dos semanas guardadas, los casos imposibles bajaron de 292 a 31. Vale para todas las secciones y el Centro de turno.
- **Nacional o internacional**: más de la mitad de los vuelos del robot llega sin aeropuerto y todos se contaban como nacionales. Ahora se mira la
  ruta que tuvo ese vuelo otros días, el número (Avianca usa tres cifras en los internacionales) y la aerolínea. JetSMART a Santiago, que empezó
  el 1 de diciembre, ya sale internacional.
- **Fotos más seguidas**: el robot toma 8 fotos por tanda en vez de 4, para que casi no queden huecos de media hora. El aviso de foto vieja dice la
  causa real.
- **NOTAM**: Plataforma, Simulación y NOTAM avisan cuántos días tiene la lista. Desde el 23 de diciembre la Aerocivil no deja bajar una nueva.
- **Teléfono**: el botón ◉ ya no tapa la guía ⓘ, la fecha no se monta sobre los paneles y el final de cada panel se lee por encima del Menú.
- **Acostado (teléfono y tableta)**: en Tiempo real, Plataforma y NOTAM los botones van en una fila de íconos y dejan ver el mapa. En Restricciones el
  Menú ya no tapa «Editar restricciones» ni «Ajustes».
- **Línea del tiempo en tableta**: se leen completos los nombres de las fuentes y la fecha no tapa el título.
- **Botones más grandes para el dedo** en Tiempo real, Plataforma, NOTAM y la leyenda.

## v168 — La terminal completa por fuera: nivel de plataforma, cubierta y patio

- Se cerraron los huecos del edificio. Un programa lanzó rayos por toda la fachada, los techos y los pisos para encontrar por dónde se
  veía el cielo o faltaba piso; entre ellos estaba el costado norte del hall de salidas, que no tenía vidrio.
- **Nivel de plataforma** debajo de los cuatro muelles y del hall: muro de servicio, puertas, portones, columnas, corredor y cuartos,
  el patio de equipajes detrás de las bandas y la sala de buses del muelle nacional.
- **Entrepiso** cerrado con su vidrio y su corredor, y escaleras exteriores a la plataforma en el muelle nacional.
- **Cubierta** de los muelles, del hall y de la Terminal 2, con los paneles solares y lucernarios que se ven en la foto aérea de 2025.
- **Patio** entre el hall nacional y el muelle D, que antes estaba tapado con piso, y el cuarto de enfriadores junto al muelle A.
- La fachada sigue fotos reales: columnas redondas, puertas blancas dobles, machones grises, franja verde agua y láminas junto a los puentes.
- El muelle del Swing gate arranca cerrado, como el resto del edificio; la barra «Sólido / Transparente» lo sigue abriendo.
- En la Simulación 3D ya no se cruza la cubierta vieja con el vidrio de los muelles.
- Supuesto: cuántas puertas y portones hay, cómo se reparten los cuartos y el patio de equipajes, y el sitio exacto de la sala de buses y de
  las escaleras. No hay un plano público de ese nivel.

## v167 — Los hangares del aeropuerto en la Simulación 3D
- **78 hangares y bodegas**, cada uno en su sitio y con la forma y el color de techo que se ven en la foto aérea: aviación general de la zona
  norte, entradas 1 y 2, aerolíneas, CATAM y Policía. Antes había unos pocos, dibujados como cajas iguales.
- **Puertas, techos a dos aguas, en arco y de sierra, y letreros reales** de los que lo tienen pintado (CIAC, Helistar, AerCaribe, Líneas
  Aéreas Suramericanas y Wingo). Los que están abiertos se ven por dentro, con luces de noche.
- **🛩️ Hangares**: una lista para ir directo a cualquiera. La ficha dice quién lo usa, cuánto mide y de dónde se sabe el nombre.
- **36 aviones frente a los hangares**, en el lugar y el tamaño de los que había el día de la foto. Son solo de ambiente, no de la operación.
- Se quitaron 16 edificios del mapa abierto que en la foto son plataforma vacía, equipos o pasto.
- **Es supuesto**: la altura, la fachada, el interior y qué puertas están abiertas. Los nombres sin letrero salen de directorios públicos y falta
  confirmarlos. Donde no se encontró el dato dice «Hangar sin identificar».

## v166 — El interior de la terminal, más parecido a las fotos de 2026
- **Reclamo de equipaje**: bandas inclinadas de láminas de caucho con borde de acero, la línea roja y blanca del piso, el tablero azul con el
  número grande, columnas con avisos, materas, el mesón de maleteros y sus carros dorados. Las maletas van recostadas sobre la banda.
- **Portal «Puertas de embarque»** a la entrada de las salas A y B, con los recuadros Biomig, Colombianos y Extranjeros.
- **Migración**: cada módulo tiene su recuadro encendido y los Biomig se ven como los reales. A la llegada quedan 33 módulos con funcionario y
  28 Biomig, como los inauguró la ampliación de mayo de 2026.
- **Locales**: cada marca con sus colores, vitrinas, estantes llenos y cartas encendidas. Los costados y los fondos ya no son paredes blancas.
- **Avisos luminosos, mesas con sillas y El Dorado Lounge** con su pared de musgo y su celosía. Los avisos son inventados.
- **Piso** con reflejos más suaves, sin manchas, y techo del muelle A sin picos ni rendijas.
- Todo se ve también en la Simulación 3D.

## v165 — Un solo botón para cargar archivos
- **📂 Cargar archivos**, en el menú de inicio y en el Menú de cada sección. Lee Excel (.xlsx), CSV, PDF, texto y JSON, varios a la vez, y
  también puedes pegar celdas de Excel.
- **Reconoce solo lo que trae cada archivo**: vuelos (llegadas, salidas, PSN, salas y traslados), NOTAM, tablero de salidas o aviones
  parqueados. Antes de guardar te muestra cuántos encontró, de qué días, tres ejemplos y lo que no pudo usar.
- **Si una columna quedó mal, la cambias ahí mismo** y la próxima vez se acuerda. Si el archivo no dice la fecha, te la pregunta. Si las
  horas vienen en UTC, las pasa a hora de Bogotá.
- **Todas las secciones usan esos vuelos**: Ocupación, Línea del tiempo, Tiempo real, Plataforma, Simulación 3D, Interior de la terminal (si son
  de hoy) y Centro de turno. Lo del archivo manda, y los datos del robot completan lo que falte.
- **Te avisa** si una PSN no existe en el mapa o no va con tus reglas de asignación (por ejemplo, un ATR en contacto). Respeta lo del archivo.
- Los datos quedan solo en tu equipo y se quitan con un botón. Hay una plantilla de Excel para descargar.
- El Centro de turno también abre Excel.

## v164 — Una sola simulación: la operación y la terminal juntas
- **La Simulación 3D ahora tiene las terminales por dentro.** Los aviones, los vehículos, los pasajeros, los mostradores, las salas y el Swing
  gate usan los mismos vuelos, las mismas PSN y la misma hora.
- **🏢 Interior** quita el techo y muestra el piso que elijas, con la plataforma funcionando al lado.
- **🚶 Caminar** te deja entrar desde la calle y llegar hasta tu avión. Por los vidrios se ve la operación de ese momento.
- **Minimapa al caminar**, también en Interior de la terminal y en el Swing gate: muestra dónde estás, hacia dónde miras y tu ruta. Tócalo, o
  usa la tecla M, para ver el piso completo.
- **Mejor imagen**: sombras y reflejos más suaves, fachadas de vidrio que reflejan de día y se ven encendidas de noche, y luces que brillan.
- **La vuelta de la Terminal 1** sigue su trazado real, con el viaducto de salidas, la calle de llegadas y sus rampas.
- La sección Interior de la terminal sigue disponible sola, para equipos sencillos.
- **Todo más fluido**: la simulación hace unas cuatro veces menos trabajo por imagen, sin cambiar cómo se ve. Lo lejano se dibuja con formas
  más livianas y lo que queda fuera de la vista no se dibuja. Si el equipo se queda corto, baja la nitidez mientras hay movimiento y la recupera
  al detenerse. También arranca más rápido.
- **Ocupación, Línea del tiempo y Operación en tiempo real** se quedan pegadas cerca de la mitad del tiempo que antes al abrir.

## v163 — Lo nacional y lo internacional ya no se juntan
- **Corregido**: caminando como pasajero internacional se podía pasar migración y terminar en salas nacionales, y al contrario. Ahora cada
  pasajero solo pasa por los controles de su zona.
- **En el Swing gate**, cada sala y cada pasillo compartido es del tipo de vuelo que lo está usando a esa hora. Solo entran pasajeros de ese
  tipo, y cada quien aborda por el puente de su vuelo. El inspector sigue pasando por todas partes.
- **«Ir a…» y los sitios para empezar** muestran solo lo de tu zona. Si una sala compartida es del otro tipo de vuelo a esa hora, te lo dice.

## v162 — La terminal, más real por dentro y por fuera
- **Alturas y techos de cada zona**: el hall es alto hacia la calle y baja hacia adentro, los muelles suben hacia la fachada de vidrio, y los
  mostradores internacionales, los filtros, el reclamo de equipaje y la aduana tienen su techo bajo.
- **Luz según la hora y el sitio**: de día entra por los vidrios; de noche alumbran las lámparas del techo, los avisos, los andenes y los postes.
- **Los mostradores cambian con la hora**: cada uno muestra en su pantalla la aerolínea y el vuelo que atiende, o «cerrado». Hay personal y
  fila solo donde están atendiendo, y el recorrido te dice a cuáles mostradores ir.
- **Tráfico en los dos pisos de la calle**: carros, taxis y buses que llegan, paran y se van sin chocarse, más o menos según la hora. El bus
  gratis entre terminales pasa cada 15 minutos, de 5:00 a 23:00; a otras horas se ofrece taxi.
- **Gente por dentro**: las filas se reparten, nadie se sienta donde ya hay alguien y las personas ya no se enciman.
- **Controles revisados uno por uno**: las 24 puertas de la calle y los 219 pasos de control abren y cierran como deben. A la salida
  internacional primero va seguridad y después migración, como dice la guía de El Dorado.
- **Corregido**: caminando se podía pasar de la zona nacional a la internacional por dentro del Swing gate, sin migración. Ya no.

## v161 — La terminal, corregida con información de 2026
- **Se rehízo la distribución del interior** con el directorio y el mapa públicos de El Dorado (diciembre de 2026), las guías «El Dorado a tu
  ritmo», notas de prensa, fotos y videos de 2025 y 2026, y la foto aérea de Bogotá 2025.
- **Puertas de la calle**: nueve en el piso 2, once en el piso 1 y cuatro en la Terminal 2, cada una frente a lo que atiende.
- **Filtros y migración**: control de pasabordo, rayos X y migración de salida en su sitio, con Biomig. Inmigración queda en el entrepiso, y la
  aduana tiene canal verde y canal rojo.
- **Mostradores**: islas de Avianca y LATAM, autoservicio y el mostrador largo internacional. Terminal 2 con SATENA, Clic y los suyos.
- **Tiendas y restaurantes** con su nombre real y en su zona: hall, muelles, Duty Free y las plazoletas del piso 3.
- **Equipaje**: bandas 1 a 6 internacionales y 7 a 13 nacionales, más la de la Terminal 2, que ahora tiene su filtro G, el filtro H arriba,
  las pasarelas y sus salas.
- **Sigue siendo aproximado**: no hay un plano oficial público con medidas. En «ⓘ Fuentes» dice qué tiene dato y qué es supuesto.

## Swing gate: la ronda de tiendas se repite con cada esterilización
- La copia del Swing gate en tiempo real se puso al día con este cambio.

## v160 — El aeropuerto por dentro
- **Sección nueva, «Interior de la terminal».** La Terminal 1 y la Terminal 2 por dentro, en 3D, para caminar libremente: andenes y puertas
  de la calle, check-in, filtros de seguridad, emigración, Duty Free, salas y muelles, plazoleta de comidas, inmigración, reclamo de equipaje,
  aduana, taxis y buses.
- **Sigue tu vuelo.** Se elige un vuelo y la puerta por la que se entra; la línea del piso lleva a cada control (check-in, pasabordo, rayos X,
  migración), a la sala asignada y hasta el avión. Las llegadas se hacen al revés: del avión a la maleta y a la calle.
- **Todo lo del Swing gate sigue ahí**: pasajero nacional, pasajero internacional o inspector, puertas que abren y cierran con el programa,
  revisiones, hablar con los pasajeros, baños, correr, ver con tus ojos o desde atrás, hora y velocidad.
- **«Ir a…»** traza la ruta a cualquier sala, puerta, mostrador, control, baño o servicio. Entre terminales, la línea lleva al bus gratis.
  «Seguir la línea» camina solo.
- **Vuelos** del día de ejemplo o de hoy, con la misma asignación de PSN y salas del mapa.
- **Lo que es supuesto.** No hay un plano público del interior: los contornos, puertas de la calle, salas y puentes salen de OpenStreetMap,
  Overture Maps y la foto aérea de IDECA; los mostradores, controles y locales, de información pública para pasajeros. Son supuestos la forma y la
  cantidad de equipos de cada filtro, el sitio exacto de los locales, las bandas de equipaje, las alturas, los números de las puertas de la
  Terminal 2 y la cantidad de pasajeros. Está dicho en «Fuentes».

## Swing gate: el bloque central por dentro
- La copia del Swing gate en tiempo real se puso al día: baños, tiendas y cuartos por dentro, y las revisiones de esterilización también los recorren.

## v159 — Asignación corregida, buses reales, y aviones, puentes y luces más reales
- **Asignación.** Los ATR y todo lo de categoría B o menor nunca van a contacto y no usan escaleras. La carga va siempre a las posiciones E.
  La PSN 82 no recibe categoría C (solo los ATR). Aplica en todas las secciones y en el Centro de turno, no solo en la simulación.
- **Parqueo real de los buses de pasajeros**, tomado de la foto aérea. Los buses de las remotas salen de ahí y vuelven ahí.
- **Puentes de embarque** ubicados donde están en la foto, cada uno acoplado a su puerta y sin cruzarse. Se rehicieron con túneles que se
  recogen, cabina, ruedas y escalera de servicio. En 37, 38, 52 y 55 los aviones grandes usan dos puentes, como pide OPAIN (GOP-ET-008).
- **Aviones rehechos** con las medidas de cada modelo y la forma que se ve en la foto aérea: alas, motores, cola, puertas y ventanas.
- **Luces.** Los faros de rodaje, salida de pista y aterrizaje alumbran de verdad el piso y a los demás aviones, desde el atardecer hasta el
  amanecer. La baliza tiñe de rojo lo que tiene cerca y la luz de logo ilumina la cola.
- **El botón de ocultar los controles esconde todo** en todas las secciones: queda solo la vista y el propio botón, casi transparente.
- **Vehículos.** Un repaso final quita la salida que rozaría a otro vehículo o pasaría a menos de 3 m de un avión en movimiento.

## Swing gate: ruta en el piso, turno del inspector y bloque interno en 3D
- **El inspector pasa libremente por todas las puertas** al caminar, también las de los puentes, las de servicio y las de emergencia: se abren a su paso y se cierran detrás. Solo lo detiene una puerta marcada como dañada.
- La copia del Swing gate en tiempo real se puso al día: flechas en el piso, puertas en orden para el inspector, puertas de los puentes, baños, locales y conversación con los pasajeros.

## v158 — La foto real como piso, ejes, martillos y distancias de seguridad
- **El piso de la simulación es la foto aérea de verdad** (Bogotá 2025, 5 cm), con todas sus señales. Se borraron los aviones y puentes que
  estaban ese día. El botón «🛰 Foto aérea» vuelve al piso dibujado. Donde la foto no sirve (obra de la 62 a la 68 y la esquina
  noroccidental) sigue el dibujo.
- **Ejes y martillos.** Se midió el eje pintado de 120 PSN y sus barras de parada, con los aviones que dice cada rótulo. Cada avión para con
  la rueda de nariz en la suya. El **mapa real** también quedó con esos ejes; las que más se movieron son E15A, 36, E15B y E6.
- **Vías internas** trazadas otra vez sobre la foto, siguiendo la pintura. Se recortaron los edificios que las tapaban.
- **Distancias de los vehículos**, según OPAIN (GOP-PR-0019): nadie cruza por delante de un avión en rodaje a menos de 200 m; por detrás se
  guardan 75 m, o 125 m si es de fuselaje ancho. Van a 30 km/h, a 15 km/h de noche y a 5 km/h junto al avión.
- **Distancias entre aviones.** Los que se mueven guardan 4,5 m hasta categoría C y 7,5 m de D en adelante, y en fila 50 o 75 m (esto último es
  supuesto). Si un avión no tiene cómo pasar en todo el día sin tocar a otro, ese vuelo no se simula: son 12 de 1.044 en el día de ejemplo.

## Swing gate: caminar por la terminal en 3D
- La copia del Swing gate en tiempo real se puso al día: botón «🚶 Caminar» para moverte por dentro como pasajero o como inspector.

## Swing gate: plataforma y edificio transparente en 3D
- La copia del Swing gate en tiempo real se puso al día con el modelo 3D nuevo: señaleros, equipos de plataforma, tractor de salida y edificio con transparencia.

## v157 — Vehículos en su sitio, zona de motores, luces y señaleros
- **Los vehículos vuelven a su zona.** Cada uno sale de su puesto de espera, trabaja y regresa. No esperan en las calles de rodaje: antes
  de cruzar, aguardan a que el cruce esté libre. Sus zonas quedaron pintadas en el piso y lejos de por donde barre un avión. Cuando no
  hay cómo atender un turno sin estorbar, ese vehículo no sale (pasa en cerca de 1 de cada 7 turnos).
- **Hangar y recinto de motores.** La G2 tiene su hangar de 74 × 73 m, por dentro y por fuera. La G1 tiene el recinto de tres paredes
  acústicas, con deflector al fondo. Un avión sale remolcado del hangar, prueba motores y vuelve, a las 09:00 y a las 21:00 (supuesto).
  El botón «🔧 Prueba de motores» lleva allá. Los vuelos de itinerario ya no pernoctan en la G1 ni en la G2 dentro de la simulación.
- **Luces de los aviones según lo que hacen**: baliza con motores prendidos, navegación, estroboscópicas en pista y en vuelo,
  aterrizaje, rodaje y logo. Los vehículos llevan baliza ámbar y farolas.
- **Señaleros.** Uno al frente y uno en cada punta de ala, 2 minutos antes de cada llegada, como pide el estándar de OPAIN. En las salidas
  y remolques caminan con el avión y se van en el tractor. En la prueba de motores hay señalero y vigía con extintor.
- **Puentes de embarque.** Se revisó el largo de todos: los de Terminal 2 salen de su brazo real y la 36, que pedía más de 45 m, usa
  escaleras.
- **Ciudad.** Solo queda la cercanía del aeropuerto, y el botón «🏙 Quitar la ciudad» deja solo el aeropuerto.
- **Más textura**: huellas de rueda, aceite, juntas y parches en losas y asfalto, techos, fachadas y paneles de los aviones.

## v156 — El aeropuerto y la ciudad como son
- **Edificios reales.** Terminal 1, Terminal 2, carga y los demás edificios salen de su contorno en mapas abiertos, no de cajas de
  relleno. Las alturas y las fachadas son aproximadas.
- **Por fuera, Bogotá.** Avenida El Dorado, viaducto de Salidas, glorietas, parqueaderos, barrios, humedales y cerros en su sitio,
  con carros que circulan. Se quitó el bosque.
- **Puentes de embarque.** Cada uno sale de la puerta que le corresponde en el mapa y ya no se montan entre sí. En 6 PSN (26, 50, 79,
  84, F9 y F10) el puente pasaría por encima de un avión o no tiene dónde recogerse, así que se ven escaleras.
- **Los vehículos ya no aparecen de la nada.** Tractores, bandas, equipaje, combustible, comida, buses y escaleras salen de su puesto
  de espera, van por la vía de servicio, ceden el paso a los aviones y vuelven. La cantidad y los tiempos son supuestos.
- **Luz del día.** El sol sigue la fecha y la hora de Bogotá y todas las sombras salen de él. De noche alumbran 57 mástiles, y cada
  avión hace la sombra que le corresponde según el mástil más cercano. La ubicación y la altura de los mástiles (25 m) son supuestas.
- **PSN 65 a 68 por la calle C**, como dice la AIP, también en **Plataforma y spots**. Antes salían por la B11.

## v155 — Simulación más real, sin aviones encimados

- **Ningún avión queda encima de otro.** Cada avión se mueve con su tamaño real y nadie arranca hasta que su recorrido
  está libre. En el día de ejemplo se pasó de 264 cruces a un solo roce de 5 segundos (E14 con E15A, 22:50).
- **Remolques corregidos.** El avión remolcado sigue siendo el mismo, va halado por un tractor y ya no se dibuja
  despegando y aterrizando otra vez. La salida se empuja con tractor y barra hasta el spot.
- **Posiciones corregidas.** Los aviones quedan en el puesto del escenario oficial de X-Plane cuando existe, con la nariz
  al menos a 5 m del edificio. La 62 a la 68 siguen el plano de la AIP y entran por la calle C.
- **Imagen nueva**: aviones con ventanas, puertas, motores, tren y el nombre de la aerolínea; puentes que se acoplan al
  llegar y se retiran antes de salir; tractores, bandas, carros de equipaje, combustible y escaleras; losas de concreto,
  asfalto con caucho, pasto, terminal de vidrio, hangares, ciudad y cerros; sombras según la hora y luces de noche.
- Si un vuelo no cabe en su PSN por el avión vecino, pasa a la PSN compatible más cercana (12 en el día de ejemplo). Tres
  movimientos no se dibujan porque no encontraron espacio.
- Necesita WebGL 2 (los navegadores de los últimos años). Si el equipo no lo tiene, queda el mapa plano.

## v154 — Simulación 3D y X-Plane, una sección nueva
Está en el menú de inicio y en **☰ Menú**. Las demás secciones siguen igual.
- **El día completo en 3D**: aterrizajes, rodaje, empujes, despegues y aviones parqueados, con las mismas rutas, esperas, NOTAM y
  límites de Plataforma. Sirve con el día de ejemplo, con vuelos reales, con lo esperado de hoy y mañana o con tus operaciones.
- **Cámaras**: libre, desde la torre, siguiendo un avión, desde la cabina o el mapa plano. Al tocar un avión se ve su ficha y su
  ruta. De noche se prenden las luces. En rojo salen las calles cerradas por NOTAM y las PSN cerradas por un avión vecino.
- **X-Plane 12**: con un programa pequeño que se descarga ahí mismo (el puente), la página pone tu avión en cualquier PSN o en
  final, le manda a X-Plane los demás vuelos de la hora y muestra tu avión en este mapa. Te dice si vas en tu ruta, si entraste a
  una calle cerrada, si la PSN admite tu avión o si te sales de la senda.
- **El Dorado de X-Plane contra el mapa**: la comparación con el escenario oficial (104453, noviembre de 2024) ya viene hecha y se ve
  sin tener X-Plane. De 137 PSN, 107 coinciden, 12 están corridas o giradas y 18 no existen allá. También dice qué calles faltan
  y se descarga en CSV. Si tienes otro escenario instalado, se compara ese.
- Donde coinciden, tu avión y los demás se parquean en el puesto exacto de X-Plane, que queda unos metros más cerca de la terminal.
- Hace falta X-Plane 12.4 en un computador. El puente se probó contra un X-Plane simulado, todavía no contra el de verdad.
- Las alturas de los edificios y los colores de cola son aproximados.

## Swing gate: ventana Esterilización
- La copia del Swing gate en tiempo real trae la ventana de procesos de esterilización: un solo inspector, con seguridad, hace todos los cambios de puertas.

## Swing gate: puertas de la sala C7/B7
- La copia del Swing gate en tiempo real muestra las dos puertas de embarque de la sala C7/B7, que abren con su vuelo, y A17 en su lugar del plano.
- La C8 y la C9 nacional piden también las esclusas A22 y A17.

## Swing gate: personas reales, cambios de sala con inspector y vuelos simulados
- La copia del Swing gate en tiempo real lleva las reglas nuevas de la 19 y la 20 (B6 cerrada, sin rutas alternas ni desembarques que se crucen) y el desembarque con pasajeros en sala.

## v153 — Los datos del robot, en todas las secciones
- **Línea del tiempo**: botón nuevo **🤖 Hoy y mañana**: hasta ahora lo que pasó y, de ahora en adelante, lo que se espera (en
  barras rayadas). **Medido** usa ahora los aviones que el robot vio en su posición en las últimas 24 horas.
- **Semana, Periodo y análisis técnico**: con «Operación real» usan la PSN y las horas medidas en tierra cuando las hay, y para lo
  demás los tiempos típicos medidos en vez de los supuestos. El análisis también puede ver **Mañana**.
- **Comparar días guardados** también está en el análisis técnico, igual que en el Centro de turno.
- **Tiempo real**: apartado **🛬 Lo que viene** con lo que está en el aire, las llegadas y salidas esperadas y la última hora. Al
  tocar una PSN se ve la salida que se le espera a ese avión.
- **Plataforma**: se pueden simular hoy y mañana con vuelos reales y esperados, y «Cuánto dura» muestra al lado lo que midió el robot.
- Las horas y PSN medidas de hoy entran el mismo día, sin esperar a que se cierre.
- Lo esperado sale de los vuelos que se repiten: no es el itinerario oficial. Siempre va marcado como esperado.

## v152 — Centro de turno: los vuelos entran solos y se guardan los datos reales
- **Vuelos automáticos**: los aviones parqueados, los que vienen en el aire, los que aterrizan y despegan y los que se esperan
  por el itinerario habitual entran solos al plan, con una PSN propuesta. Lo que tú escribes, mueves o quitas no se toca.
  Se puede pausar. El tablero, el Excel y la carga a mano siguen ahí.
- Lo esperado sale de los vuelos que se repiten en los días guardados: **no es el itinerario oficial**. Con los datos del 18 al
  21 de diciembre, volaron entre 75 y 83 de cada 100 previstos, con 10 a 15 minutos de diferencia típica.
- Si en ese equipo está la clave de Flightradar24, también trae sus llegadas, cada cuanto tengas puesto en el menú de inicio.
- **Datos** (antes Tiempos): compara un día con otro o con el promedio, hora por hora; mira lo previsto contra lo real por turno
  y descarga todos los días en Excel. El cronómetro sigue en esa pestaña.
- **Tiempos medidos**: el robot sigue los aviones en tierra minuto a minuto y mide del aterrizaje a la PSN, de la PSN al despegue y
  los remolques. El plan usa el tiempo real en la PSN: en categoría C lo típico son 1 h 20 min, no los 50 minutos supuestos.
- La foto en vivo se renueva más seguido: cada corrida del robot toma cuatro fotos en lugar de una.

## v151 — Centro de turno, una aplicación nueva
Está en el menú de inicio y en **☰ Menú** de todas las secciones. Las demás secciones siguen igual.
- **Ahora**: los conflictos de las próximas 3 horas, lo que entra y sale en 90 minutos, los cierres por NOTAM y cada posición con
  su estado. Con la barra de la hora ves cómo va a quedar más tarde. También avisa si un avión se ve en una PSN distinta a la del plan.
- **Ubicar**: escribes el vuelo o el tipo de avión y la hora, y salen las mejores posiciones con la razón de cada una y por qué
  las otras no sirven. Usa las mismas restricciones y criterios de asignación del mapa.
- **Plan**: el turno dibujado por posición. Los vuelos se traen de lo que se ve en vivo, del tablero de salidas, de Excel o a mano.
  Marca dos aviones en la misma PSN, cierres por una vecina, tamaño, mantenimientos y NOTAM. Si una PSN falla, la sacas de
  servicio y propone a dónde mover cada vuelo. Todo se puede deshacer.
- **Novedades**: bitácora del turno y **entrega de turno** que se arma sola, para compartir por WhatsApp o imprimir.
- **Tiempos**: cronómetro para medir en plataforma remolques, entradas, empujes y tránsitos, con el tiempo típico de cada uno.
- Lo que anotas queda en ese equipo. Para pasarle el turno a otro, se descarga una copia y se carga allá.

## v150 — La foto del aeropuerto se descarga desde el inicio, y las PSN 62 a 68 ya se ven terminadas
- La foto de fondo queda **limitada a la zona del aeropuerto**: el resto de la ciudad ya no se descarga ni se muestra.
- La foto **empieza a bajar apenas abres la aplicación**, desde el menú, y queda guardada en el equipo. Son unos 130 MB
  una sola vez, con el mayor detalle cerca de las PSN y los spots. La descarga cede el paso mientras mueves el mapa.
  Con datos móviles solo baja la vista general (unos 35 MB) y con el ahorro de datos no baja nada por adelantado.
  Se apaga en **Capas → Descargar la foto del aeropuerto al abrir**. El mapa sigue abriendo sin fondo.
- Cada cuadro de la foto pesa hasta diez veces menos que antes en la vista general, con el mismo detalle.
- **Plataforma 62 a 68**: la foto de 2025 se tomó cuando estaba en obra. Encima va un **dibujo** de la plataforma terminada,
  trazado con el plano oficial de la AIP (vigente desde el 9 de julio de 2026). Se apaga en **Capas → Plataforma 62–68 terminada**.
- Las PSN **62 a 68** quedaron en su ubicación y orientación oficiales: 62, 63 y 64 miraban al lado contrario. Si ya habías
  movido alguna en tu equipo, se respeta donde la dejaste.

## v149 — Foto aérea nítida del aeropuerto como fondo del mapa
- En **Capas → Fondo del mapa** hay tres opciones nuevas con la foto aérea oficial de Bogotá de 2025: **clara** (la más
  limpia), **natural** y **marcas** (con más contraste, para leer los números de PSN, los spots y las líneas del piso).
  Se tomó con cielo nublado, así que casi no tiene sombras, y su detalle es de 5 cm por píxel.
- Con esa foto se puede **acercar tres veces más** que antes, y de cerca los aviones del mapa quedan traslúcidos para ver el piso.
- **Foto despejada** (en Capas) esconde las pistas, calles y edificios dibujados para que no tapen la foto.
- El fondo sigue **arrancando apagado**; al prenderlo solo se descarga lo que estás viendo. El botón «Ver fondo» abre la
  foto clara mientras no elijas otra.
- La punta noroccidental (cabecera 14R) no entró en ese vuelo: ahí se ve el satélite de Esri.
- Fuente: Ortoimagen Bogotá D.C. 2025, SDP / IDECA – UAECD, licencia CC BY 4.0.

## v148 — Traslado remolcado o por sus propios medios
- En **Traslado** eliges si el avión va **🚜 Remolcado** o **✈️ Por sus propios medios**. Cambian la ruta, los pasos y el tiempo.
- Si por sus propios medios no está permitido en alguna PSN o calle, sale un aviso con la fuente y un botón para
  pasar a remolcado.

## v147 — Plataforma: solo las PSN donde cabe la categoría elegida
- Al elegir la **categoría del avión**, las listas de **Salida**, **Traslado**, **Llegada** y **Varias** solo muestran las PSN
  que la admiten. La categoría quedó de primera, y en el mapa las demás PSN se ven tenues.
- Si la PSN que tenías elegida no admite esa categoría, se quita y sale un aviso.
- Los spots que no admiten esa categoría tampoco salen como opción.

## v146 — Swing gate bien acomodado en celular y tablet
- Tablet o celular de pie: el panel de Operación en tiempo real ya no tapa el módulo del Swing gate,
  va encima de él.
- Celular acostado: el plano usa todo el alto que queda sobre la línea del tiempo, las puertas van
  más compactas y sin la barra de tamaño, así se ve el plano completo con sus recorridos.

## v145 — Swing gate: embarques y desembarques simulados con los vuelos de la hora
- En los planos 4.70 y 8.70 de Tiempo real, cada avión que está en una PSN del Swing gate ahora tiene
  su desembarque (al llegar a la PSN) y su embarque (antes de salir), tomados de las fotos guardadas.
  Los pasillos muestran el recorrido y las puertas que hay que abrir y cerrar salen de esos vuelos.
  Antes, en las fotos pasadas o estimadas, no llegaba ningún vuelo y decía «Abrir: ninguna».
- Si no se sabe si el vuelo es nacional o internacional, se supone por el número de vuelo (4 cifras,
  nacional; 1 a 3, internacional), y en «Llegan y salen» queda marcado como «supuesto».
- Todo cambia solo con el esquema: con cada foto nueva y al mover o reproducir la línea del tiempo.
- Arreglos: el aviso de la fecha ya no tapa el módulo del Swing gate (en Tiempo real la fecha va en
  «Actualizado a las…»), el vuelo ya no se monta sobre el número de la PSN en los planos, la hora no se
  corta y el ✕ de la línea del tiempo ya no se sale de su caja.

## v144 — Informe de NOTAM en un archivo suelto

- Hay un archivo HTML aparte, para abrir en tu equipo sin internet, que solo hace el informe diario de NOTAM: eliges
  el día, presionas un botón y descarga un Excel con dos hojas, Detallado y Clásico. Ahí mismo se carga una lista más
  nueva (los PDF de la Aerocivil o el texto pegado) y se ve de cuándo es la lista usada.
- Trae a la vista el botón «🔄 Actualizar los datos ahora»: trae en cualquier momento la última lista publicada, dice de
  cuándo es y muestra los pasos para cargar la oficial. Dice si ya se verificó hoy.
- La página de NOTAM y el archivo suelto buscan solos, al abrirse, si hay una lista publicada más nueva.
- **Los NOTAM se actualizan solos cada día a la 01:00** (hora de Bogotá): un robot baja los PDF Charlie2 y Alfa2 de la
  Aerocivil, con su permiso, y deja la lista para todos. Si la descarga o la lectura falla, queda la última lista buena
  y la página lo dice. Un NOTAM vigente de una serie que no viene en esos PDF (la D) se conserva hasta que venza.

## v143 — Botón para quitar el fondo del mapa
- En todas las secciones con mapa real (Restricciones, Ocupación, Línea del tiempo, Tiempo real,
  Plataforma, NOTAM y Edición) hay un botón **🛰 Ver fondo / Quitar fondo** junto a Capas.
- El fondo (foto satelital o calles) **siempre arranca apagado** y no se descarga ninguna imagen
  hasta que lo prendas: la página abre más rápido y gasta menos datos. Si la última vez elegiste
  Calles, el botón prende Calles.
- Sin fondo se siguen viendo las pistas, calles de rodaje, edificios, spots, PSN y aviones. En el
  esquema no aparece, porque ahí no hay fondo.

## v142 — Plataforma con los NOTAM del día que elijas
- En **Salida**, **Traslado** y **Llegada** eliges el **día y la hora**, y las rutas, los avisos y los tiempos usan los NOTAM
  vigentes en ese momento. Al abrir, siempre está en el momento actual.
- El día se muestra por **franjas**: qué se cierra en cada una y cómo queda tu movimiento (igual, más largo o sin ruta).
- Un botón **activa o desactiva los NOTAM** para comparar. Desactivados, la página lo advierte.
- También salen las PSN cerradas por NOTAM, y **Varias** usa en cada hora los NOTAM de ese día.

## v141 — Todos los editores de restricciones piden la clave
- Ahora también la piden los **mantenimientos y restricciones temporales** (Ocupación y Línea del tiempo), las **calles
  cerradas** de Plataforma, ubicar un NOTAM a mano y, en Swing gate, el **estado de las puertas**.
- Ver las restricciones, simular, cargar la lista de NOTAM y pegar el tablero siguen libres.
- Las pestañas que quedaron abiertas con una versión anterior se recargan solas una vez.

## v140 — Clave para los módulos de edición
- Piden clave: el editor de restricciones, **Edición del mapa**, la corrección de spots y los cambios en **🚧 Límites**
  de Plataforma, el **Editor de textos**, y cargar o restaurar copias de reglas. También en Swing gate (lapsos y
  textos) y en el Estudio de restricciones.
- Se pide una sola vez por pestaña (dura hasta 8 horas). En **☰ Menú → 🔒 Bloquear edición** se vuelve a pedir.
- Siguen libres la consulta, la apariencia, las simulaciones, los mantenimientos, los NOTAM y el tablero de salidas.
- Lo que ya tenías guardado en cada equipo queda igual.

## v139 — Dos formatos para el reporte diario de NOTAM
- En **📄 Reporte diario** eliges **Clásico** (la tabla amarilla) o **Detallado**, y lo descargas en Excel, PDF o imagen.
- El detallado trae el resumen del día y los NOTAM por grupos: qué pasa, a qué hora, su vigencia, a quién afecta y el
  texto original.
- Los dos muestran el día del informe, cuándo se generó y la última actualización de la lista.

## v138 — Plataforma avisa si la pista o las calles están cerradas por NOTAM
- Si la pista elegida está cerrada en este momento, sale un aviso con la hora en que abre y el número del NOTAM.
- Cuando una PSN queda sin ruta, dice qué calles están cerradas y por cuál NOTAM.

## v137 — NOTAM: alertas de operación, categorías y reporte diario
- **🚨 Alertas de operación en T1, T2 y carga**: qué se cierra o limita, a qué hora y con qué aviones. También avisa lo
  que se cierra en la madrugada siguiente.
- Cada NOTAM dice a quién afecta: **operación pública** (T1, T2 o carga), **procedimiento de vuelo**, **otras zonas** o
  **por revisar**, con filtros en la lista. Un cierre de pista o de una calle por donde ruedan esos vuelos también cuenta.
- **❓ Qué significa cada categoría** explica los tipos de NOTAM y las categorías de avión de la A a la F.
- **📄 Reporte diario** en Excel, PDF e imagen, con el formato de la tabla NOTAM / DESCRIPCIÓN. Al pie va la hora de la
  lista usada, no la de la descarga.
- La lista incluida ahora es la del reporte del 21 de diciembre de 2026, 03:43: 14 NOTAM.

## v136 — Análisis de los NOTAM del día que elijas
- En **📢 NOTAM**, al elegir una fecha en el calendario se hace la consulta y se abre el **análisis de ese día**:
  resumen, horas de cada afectación y, por cada NOTAM vigente, qué dice en palabras sencillas, qué afecta, a qué
  hora, su vigencia, cuánto le queda, el límite de la AIP y el texto original.
- Dice con qué lista se hizo la consulta y avisa si está por confirmar. Un día pasado usa la lista guardada de ese día.
- **📋 Copiar** lo deja listo para pegar en un correo o en WhatsApp, y **🖨️ Imprimir o PDF** lo guarda.
- **🗺️ Ver en el mapa** en cada NOTAM lleva a la calle, el spot o la PSN que afecta.

## v135 — Aviso de ingreso remolcado en cada PSN
- Al tocar una PSN en Restricciones, Ocupación, Línea del tiempo, Tiempo real y Plataforma sale **🚜 Ingreso
  remolcado** cuando la AIP lo exige, con la fuente. Es solo un aviso: no bloquea nada.
- Siempre: 24, 26 y E18 a E25. La 36, si la 34 o la 39 están ocupadas. La 32 y la 37, con categoría F.
- En las demás que lo piden solo si el avión se detiene al entrar, sale un aviso más discreto.
- En Ocupación, la lista de asignados marca los vuelos que entran remolcados.

## v134 — En Plataforma mandan los NOTAM y la AIP
- En **🚧 Límites** cada restricción muestra de dónde sale y cuánto pesa: primero el NOTAM vigente, luego la AIP y
  por último el Plan Operativo de 2019, que queda marcado como de menor confianza.
- Si dos fuentes se contradicen se aplica la que manda, y la otra dice por qué no se aplica.
- Los NOTAM vigentes que cierran o limitan calles y spots entran solos a las rutas y a la simulación.
- Corrección: lo que cierra la G entre la N y la P para categoría D es el **spot** 36, no la PSN 36.

## v133 — NOTAM del aeropuerto
- Sección nueva **📢 NOTAM del aeropuerto**: eliges un día y ves qué calles, spots, pistas o PSN están
  cerradas o con límite, a qué hora y por cuánto tiempo, con el análisis del día en palabras.
- La lista es también el selector del mapa: marcas cuáles ver, y al tocar uno el mapa se acerca y muestra
  la vigencia, la duración, lo que le queda, la afectación y el texto. La barra de hora muestra qué está
  activo en ese momento. Todo en hora de Bogotá, con la hora UTC del NOTAM al lado.
- Cada NOTAM muestra también el **límite base de la AIP** para esa calle, spot o PSN, y si el NOTAM lo cambia.
- **🔄 Verificar los NOTAM del día**: abre la lista oficial de la Aerocivil, cargas los PDF que descargas (o
  pegas el texto) y la página toma solo los de El Dorado. Avisa cuando falta la verificación de hoy.
- **🗂️ Historial de consultas**: cada verificación queda guardada con su fecha y lo que cambió, y los días
  pasados se analizan con la lista que había ese día.
- Si alguno queda sin ubicar, eliges en qué calle, spot o PSN va.
- La lista incluida viene de una página pública que se actualizó por última vez el 23 de octubre de 2026:
  la página lo avisa hasta que cargues la oficial.

## v132 — Restricciones de calles y spots, y cuánto dura cada movimiento
- **🚧 Límites**, pestaña nueva en Plataforma y spots: 42 restricciones de calles de rodaje, spots y PSN, cada
  una con su fuente y su fecha (AIP vigente desde el 1 de octubre de 2026 y Plan Operativo de OPAIN de 2019).
- Ahí mismo se apagan, se cambian, se agregan y se restauran. Lo que agregues sin fuente queda como supuesto.
- Las rutas evitan las calles y spots que no admiten el avión. Si no hay otro camino, avisan que pasa
  remolcado. Ahora se puede elegir la **categoría del avión**.
- **🔀 Varias** también las cumple: por ejemplo, con el spot 28 en uso esperan el 26, 27, 29 y 30.
- **⏱️ Cuánto dura**: cada salida, traslado y llegada muestra un estimado con calles libres, en hora normal y en
  hora pico, con la espera por otros aviones y una gráfica por hora. Los supuestos se ven y se cambian.
- Las posiciones F ahora salen con remolque, como dice el Plan Operativo. Antes se suponía que salían rodando.

## v131 — Plataforma y spots ya no se cierra en la tablet
- Al acercar el mapa en una tablet, la página llegaba a usar cerca de 1 GB de memoria y el navegador la
  trababa o la cerraba. Ahora usa mucho menos y el mapa se mueve más suelto, también en **🔀 Varias**.
- En tablet vertical el panel ocupa menos alto y las listas van en dos columnas, para ver más mapa. En
  tablet horizontal los botones ya no tapan la leyenda de colores.
- Se quitó una cápsula blanca vacía que salía arriba del mapa.

## v130 — El editor de textos incluye Swing gate y el Estudio de restricciones
- La lista del editor suma los textos y la guía de Swing gate y los textos del Estudio de restricciones.
- En esas dos aplicaciones, **☰ Menú → 🔤 Editar textos** también deja tocar un texto y cambiarlo.
- La barra de edición se mueve arriba o abajo con **⇅**, por si tapa el texto que quieres cambiar.

## v129 — Varias operaciones a la vez en Plataforma
- En **🛞 Plataforma y spots** hay un apartado nuevo, **🔀 Varias**: el día completo con las llegadas y
  las salidas moviéndose a la vez por sus calles y spots. Tiene reloj, reproducción y tres velocidades.
- Se ve qué tramos de calle están ocupados en cada momento, qué tan ocupada está cada calle en la hora y
  dónde coinciden dos aviones: de frente, en un cruce, muy seguidos o con el spot ocupado.
- Los aviones pueden **esperar su turno** (y dice quién espera, cuánto y por quién) o moverse **sin
  esperas**, para ver todas las coincidencias. En la pista salen y llegan con una separación mínima.
- Se simula el día de ejemplo, un día de vuelos reales o solo tus operaciones. Puedes agregar
  llegadas, salidas y traslados propios, y cambiar el sentido, las pistas y los tiempos.

## v128 — Editor de textos
- Entrada nueva **🔤 Editor de textos** en el menú de inicio: la lista de los textos de la aplicación (menús,
  botones, avisos, leyendas y los pasos de cada guía), con buscador y por sección. Escribes encima y
  queda guardado en tu equipo; **↺ Original** devuelve cada uno.
- En cualquier sección, **☰ Menú → 🔤 Editar textos**: tocas un texto en pantalla y lo cambias ahí mismo.
- Los textos con datos llevan {1}, {2}…: es el número o nombre que pone la aplicación.
- Se pueden exportar, importar en otro equipo y restaurar todos. Para que los vea todo el mundo, el
  editor copia los textos y abre el archivo en GitHub: solo se publican si tú lo confirmas allá.

## v127 — Las guías salen solas una sola vez
- La guía de cada sección se abre sola **solo la primera vez que entras a esa sección en este
  equipo**. Antes, si salías de la página, la recargabas o tocabas «atrás» sin terminar la guía, se
  volvía a abrir cada vez. Ahora queda marcada apenas aparece. Para verla otra vez, toca **ⓘ Guía**.

## v126 — Siempre se ve qué fecha se está mirando
- En la Línea del tiempo, Ocupación, Tiempo real y el análisis técnico aparece arriba un aviso con el
  día, la fecha y la hora de lo que está en el mapa: el momento de la línea (y el rango si son varios
  días), la foto en vivo o la foto pasada, el periodo y el momento elegido, o el rango analizado.
  Cambia al mover la línea. En Tiempo real también va junto a «Actualizado a las…».

## v125 — Avisos de restricción más discretos y a tu medida
- Los avisos ✕ (no se puede usar) y ! (con límite) son más pequeños, y el círculo de la PSN elegida
  es más delgado y casi transparente: se entienden sin tapar las posiciones vecinas.
- En el menú de inicio, **🎨 Apariencia → Avisos y posiciones en el mapa**, con una muestra en vivo:
  tamaño de los avisos, grosor del círculo de la elegida, con o sin latido, tamaño de los números de
  PSN, escala de los aviones, qué tan visibles quedan las PSN vacías y colores propios para «no se
  puede usar» y «con límite» (o los de la paleta). Un botón deja todo como venía. Vale para todas las
  secciones.

## v124 — Sin círculos de ocupación; PSN vacías tenues en todos los apartados
- Se quitaron los círculos que avisaban ocupación (los de asignación, los punteados, los de llegada y
  salida de la línea del tiempo y el punteado del tablero en tiempo real). Solo quedan los de
  selección y los de restricción.
- Como en Operación en tiempo real, ahora en Ocupación y en la Línea del tiempo las PSN ocupadas se
  ven destacadas y las vacías tenues; las cerradas por restricción quedan a media luz con su círculo
  rojo. Quién la ocupa y por qué sigue en la ventana de cada PSN. La leyenda cambió igual.

## v123 — Plataforma más rápida en el celular
- Al elegir una PSN la ruta aparece de una vez. Los guiones de la ruta ya no se mueven: esa animación
  obligaba al celular a redibujar todo el mapa sin parar.
- En teléfono y tablet el mapa salta directo a la ruta, y las rutas ya consultadas no se recalculan.

## v122 — Aviso cuando el celular no deja abrir el mapa
- Si abres el archivo en un visor que no deja correr la aplicación (como la vista previa del celular),
  ya no queda una pantalla vacía: sale un aviso con cómo abrirlo en Chrome.

## v121 — Plataforma y spots
- Sección nueva **🛞 Plataforma y spots**, con su entrada en el menú: el mapa real con las calles de
  rodaje y los 37 spots, cada uno con la flecha hacia donde queda mirando el avión.
- **Salida**: tocas una PSN, eliges la pista y ves a qué spot sale, por qué calles rueda y cuánto
  recorre. **Traslado**: la ruta de una PSN a otra. **Llegada**: de la salida de pista a la PSN.
- Tocar un spot muestra qué PSN lo usan. También está la tabla completa, que se descarga para Excel.
- La asociación entre PSN y spots es una **propuesta** hecha por cercanía y sentido; las dudosas
  avisan y todas se corrigen en pantalla. Puedes cerrar una calle y la ruta se vuelve a calcular.

## v120 — Vuelo de llegada en la cola y de salida en la nariz
- En los mapas, cada avión lleva ahora el vuelo con el que **llegó junto a la cola** (en cursiva) y el
  vuelo con el que **sale junto a la nariz** (en negrita), según hacia dónde apunta la posición.
- Las PSN vecinas alternan la distancia del texto para que no se monten, y en Operación en tiempo real
  la categoría pasa debajo del número de la PSN.
- La prueba automática ya no depende de los datos que el robot tenga ese día.

## v119 — Salas reales cruzadas con la operación de los días pasados
- Cada tablero de salidas que pegas en Operación en tiempo real ahora también se guarda por fecha
  (60 días, en este navegador). Con eso, y con la muestra del tablero público del 14 de diciembre,
  cada salida de la operación real (OpenSky) que tenga su sala conocida se asigna a la **PSN de su
  sala** (azul claro, «asumida por la sala»); el resto se sigue estimando con los criterios.
- En el periodo de Ocupación se ve cuántas salidas quedaron con sala real. Si algún día consigues un
  archivo con las salas, el botón **📥 Cargar salas** lo recibe (fecha, hora, vuelo y sala).

## v118 — Salas y Swing gate en la Línea del tiempo
- En la Línea del tiempo, dentro del análisis, hay una sección nueva **🚪 Salas y Swing gate** que
  sigue la hora elegida mientras recorres el día: cuántas salas trabajan como nacionales y cuántas
  como internacionales, cada PSN del Swing gate (17, 19, 20, 22 y 24) con su vuelo, su avión y la
  sala a la que da el puente, y la lista de salas en uso.
- Con **Plano 4.70** o **Plano 8.70** se ve el plano de la app de Swing gate con las puertas abiertas
  y cerradas a esa hora y el vuelo escrito junto a cada PSN.
- En la operación del día y en la semana, nacional o internacional sale de la sala y del destino del
  vuelo; en la línea medida (ADS-B) se estima por el indicativo, y lo que no se sabe queda en naranja
  «por confirmar».

## v117 — Vuelo y avión en cada PSN de los planos del Swing gate
- En el módulo del Swing gate de Operación en tiempo real, los planos 4.70 y 8.70 ahora escriben al
  lado de cada PSN qué avión la ocupa (indicativo y modelo) y su próxima salida o su categoría, en
  verde si es nacional, rosado si es internacional y naranja si está por confirmar. Si la PSN está
  ocupada solo por el tablero, sale el vuelo del tablero con 📋.

## v116 — Semana pasada sin cuenta, con el archivo abierto de adsb.lol
- El robot seguía entrando a OpenSky sin cuenta, y OpenSky no entrega vuelos pasados así. Ahora hay un
  segundo robot que lee cada día el **archivo histórico abierto de adsb.lol** (gratis, sin cuenta):
  saca de ahí los aviones que estuvieron en tierra en El Dorado, con hora de aterrizaje, de despegue y
  el lugar donde se quedaron quietos (la PSN real). Con eso se llenan la semana de la línea del tiempo,
  el periodo de Ocupación y los días anteriores de Operación en tiempo real.
- Si hay datos de Flightradar24 o de OpenSky para un día, se usan esos primero; adsb.lol completa el
  resto.

## v115 — Operación en tiempo real de primera en el menú
- En el menú inicial la tarjeta **🔴 Operación en tiempo real** pasa a ser la primera: en el celular
  quedaba de cuarta y había que bajar para verla.

## v114 — Restricciones en tiempo real y PSN F para JetSMART, Clic y SATENA
- En **Operación en tiempo real** cada PSN ocupada (por ADS-B o por el tablero) cierra a sus vecinas
  con las mismas reglas de Restricciones, según la categoría del avión que tiene. Las cerradas se ven
  en rojo con «✕» y la PSN que las cierra, tanto en el esquema como en el tablero del celular; las que
  quedan con límite, en naranja. El resumen cuenta cuántas hay cerradas y el Swing gate dice cuál está
  cerrada y por quién.
- Cuando la última posición de un avión queda entre varias PSN, se elige primero la de contacto.
- JetSMART (JA), Clic (VE) y SATENA (9R) van siempre primero a las PSN F del Puente Aéreo, al asignar
  y al estimar (también en los días estimados de la semana). Sus indicativos en vivo son JEC, EFY y NSE.

## v113 — Días pasados en Operación en tiempo real
- El robot empezó a guardar fotos por día el 21 de diciembre, por eso **📅 Día anterior** decía que
  no había nada. Ahora, si no hay fotos más viejas, muestra esos días **estimados** con las
  llegadas y salidas reales de la última semana (barras rayadas) y lo explica en el aviso.
- El robot ya corrió, pero **OpenSky le negó los vuelos pasados** (error 403): el robot entra sin
  cuenta y esa consulta exige una cuenta (gratis) de OpenSky. Mientras tanto, si tienes la clave de
  Flightradar24 en el menú inicial, el botón **✈ Traer 7 días de Flightradar24** (en el periodo y al
  pedir el día anterior) trae la semana real y la guarda solo en este navegador.
- El robot ahora también corre cada vez que se publica un cambio, además de su horario (GitHub
  atrasa mucho el horario de cada 5 minutos).

## v112 — Operación en tiempo real en el celular: tablero de PSN por sector
- En el celular, Operación en tiempo real abre en una **lista por sector** (Muelle norte, Espigón
  norte, Espigón sur, Puente aéreo, Remotas, Carga, Mantenimiento) con cuántas PSN están ocupadas
  y una cuadrícula de PSN: ocupada en verde (nacional), rosado (internacional) o naranja (por
  confirmar), con la categoría y el indicativo; libre en tenue; con borde punteado si es por el
  tablero de salidas o un avión sin señal. Tocar una PSN abre su ventana de vuelos.
- Arriba quedan la hora de la última foto y los botones 🗺 Mapa, 🔄 Actualizar, 🕘 Línea y
  🛫 Salidas. La línea del tiempo también mueve la lista. En el panel, **📋 Ver lista / 🗺 Ver mapa**
  cambia entre las dos vistas (se recuerda), también en tablet y computador.
- El botón redondo ◉ ya no tapa «Ajustes» en el celular.

## v111 — Una semana de operación real hacia atrás en todas las líneas del tiempo
- El robot ahora trae de OpenSky las **llegadas y salidas reales de El Dorado de los últimos 7
  días** (un día por consulta) y las va guardando hasta **60 días**. Los días ya cerrados no se
  vuelven a pedir; hoy y ayer se renuevan cada 3 horas.
- **Ocupación → periodo** y el **📊 Análisis técnico** tienen la fuente **🛰 Operación real**.
  Si no has cargado archivos propios, se usa sola con los últimos 7 días y se va corriendo cada día.
- **Línea del tiempo → 📅 Semana** muestra esos siete días reales (antes era el banco de pruebas),
  y **📈 Periodo** sigue lo que elijas en Ocupación.
- **Operación en tiempo real**: las horas sin foto del robot se llenan con **fotos estimadas**
  (barras rayadas en la línea del tiempo): los vuelos son reales y la PSN sale de los criterios
  de asignación, o la real si el robot vio dónde parqueó el avión.
- Límites: OpenSky da la última señal en el aire al llegar y la primera al salir (no la hora en
  calzos), procesa cada día en la noche (el día de hoy llega incompleto) y no trae la PSN.

## v110 — El botón ▾ de Operación en tiempo real vuelve a plegar el panel
- En teléfono y tablet en vertical, el botón ▾ del panel no lo dejaba ocultar: cualquier toque
  dentro del panel lo volvía a abrir. Ya se pliega y se despliega normal.

## v109 — aviación general, sugeridas por franja horaria y app instalable
- **📊 Análisis técnico: pasajeros y carga por separado.** Una tabla nueva compara las dos
  operaciones: vuelos, llegadas y salidas, pico en tierra y a qué hora, promedio, horas en tierra,
  PSN usadas, % en contacto, vuelos sin posición, cuántas horas-PSN le cierra cada una a sus vecinas
  y dónde se parquea más.
- **📊 Análisis técnico: ocupación y restricciones por espigón.** Para cada espigón (muelle norte,
  espigón norte, remotas norte, muelle sur, remotas sur, T2, carga, mantenimiento): pico y cuándo,
  promedio, uso, horas de pasajeros y de carga, cuántas posiciones quedaron cerradas a la vez por
  restricción y cuándo, horas-PSN cerradas, cuántas quedaban libres de verdad en el pico, la PSN
  más cerrada y desde qué espigón vienen los aviones que más le cierran posiciones.
- **«🚫 Quitarla de todo».** Nuevo apartado «🛩 Aviación general y militar» en la **Línea del
  tiempo**, en **📈 Ocupación del aeropuerto en el periodo** y en **📊 Análisis técnico**, con tres
  opciones que valen en todas partes: **Quitarla de todo** (no cuenta en ningún análisis ni línea
  del tiempo: día, semana, periodo, lo medido), **A sus hangares** (como se explica abajo) o
  **Contarla en las terminales** (en rosado).
- **Aviación general y militar a sus hangares.** Con «Sacar la aviación general y la militar»
  encendido, toda la aviación general (de cualquier tamaño) se manda a los hangares privados de la
  zona norte, por los rodajes B1 a B4, y la de Estado (FAC, Ejército, Armada, Policía) a CATAM y la
  plataforma de la Policía. Solo si esos hangares están llenos a esa hora, la de categoría C o
  mayor busca posición en la terminal, en rosado y con la alerta.
- **Nuevo apartado en 📊 Análisis técnico: «Aviación general y militar».** Con un toque la dejas
  **fuera del análisis** (a sus hangares) o la cuentas en las terminales. Muestra cuántas aeronaves
  fueron a cada hangar, el pico a la vez, a qué hora y qué tan lleno quedó. Los espacios de cada
  hangar se pueden cambiar ahí mismo.
- Los espacios supuestos (30 para aviación general y 40 para la de Estado, contados en jets
  ejecutivos: una B usa 1, una C 2, una D 4, una E 6 y una F 8) salen de los hangares que se ven en
  el mapa (unos 30.000 m² y 11.500 m² más la plataforma de CATAM). **No hay un dato público con el
  número real de posiciones**; si OPAIN te lo da, se cambia en el análisis.
- **Aviación general fuera de las terminales** (primera versión, ver arriba cómo quedó). (En la leyenda de colores sale como «Aviación general», en rosado.) En la sección Restricciones, ✏️ Editar restricciones → ⭐ Sugeridas
  y criterios, hay un ajuste nuevo, «Sacar la aviación general», encendido de fábrica. Se reconoce por la matrícula en
  vez de número de vuelo (HK4563, N123AB), por ser aviación de Estado (FAC, Ejército, Armada,
  Policía) o por ser un avión ejecutivo sin aerolínea. Con el ajuste encendido:
  - la de **categoría B** queda fuera de todo: ocupación, asignación, línea del tiempo, semana y
    periodo, porque opera en hangares privados;
  - la de **categoría C o mayor** sí se ubica, pero se pinta en **rosado** y sale la alerta
    «⚠ Se asume aviación general en la terminal», con los vuelos y las posiciones que tomó.
  Apagado, se ubica toda, también en rosado y con la alerta. En un archivo propio, la columna de
  zona o tipo de vuelo con «general», «privado», «ejecutivo», «taxi» o «Estado» la marca como tal.
- **Sugeridas por franja horaria y por tipo de operación.** Cada sugerida puede tener una franja
  (desde–hasta, también de noche, como 22:00 a 05:00): fuera de esa franja no cuenta. «Tipo de
  vuelo» pasa a llamarse «Tipo de operación» y suma **Aviación general** a nacional,
  internacional, puente aéreo y carga. La hora que se usa es la de llegada a la posición.
- **Se puede instalar como app** en el celular y en el computador, con su icono, en pantalla
  completa y **sin internet** (una vez abierta con conexión). Desde el menú inicial sale el botón
  «📲 Instalar en este dispositivo» (en iPhone: Compartir → Agregar a inicio). Las teselas del
  satélite que ya se vieron quedan guardadas para usarlas sin conexión. Funciona cuando la página
  se abre desde su enlace en línea (GitHub Pages); con doble clic sigue funcionando como siempre.
- Nueva herramienta `tools/revisa_reglas.py` que busca reglas repetidas, contradictorias o que no
  limitan nada.
- **Reglas revisadas contra la tabla oficial AMS6 (Stand Availability)** que entregó Victor. Las
  categorías y grupos de las 137 posiciones coinciden con la tabla (la 37 admite D y F, no E, como
  dice la tabla). Se agregaron **4 reglas que faltaban** y se quitó **1 repetida**; quedan 153:
  - F7 con un C5 de remota: la F6 no recibe C5.
  - F8 con un C5 de remota: la F7 no recibe C5.
  - 32 con un F (A380, B747-8): cierra la 29.
  - 37 con un F: cierra la 35.
  - La 27→28 estaba dos veces («E,D» y «D,E»).
  Las 56 posiciones sin ninguna restricción tampoco tienen restricciones en la tabla oficial: es lo
  normal en ellas.
## v108 — Del avión que sale al vuelo con que llegó (desembarques)
- Para cada salida del tablero, la app busca **qué avión la opera** y, con ese avión, **con qué
  vuelo llegó**: indicativo, origen, hora de aterrizaje y hora en que entró a la PSN.
- El avión se encuentra, en este orden: un avión que ya usa el indicativo de la salida, la
  bitácora del robot, Flightradar24 (con tu clave, trae matrícula y aterrizaje real) y, si nada
  de eso, el avión que está en la PSN de la sala asignada (sale como «probable»).
- Se ve con 🔁 en la pestaña 🛫 Salidas (con cuántas salidas quedaron cruzadas), en la lista de
  PSN ocupadas por el tablero y en la ventana de cada PSN. Si la salida la opera otro avión
  distinto al que está en la posición, la ventana lo avisa.
- El módulo del **Swing gate** suma esos **desembarques** (vuelo de llegada y origen, nacional o
  internacional) a los planos 4.70 y 8.70 y a «Llegan y salen».

## v107 — Posiciones ocupadas según el tablero de salidas
- En **Operación en tiempo real → 🛫 Salidas** ya se puede pegar el texto de las tarjetas de
  eldorado.aero tal como se copia (destino, hora, sala, vuelo, Terminal, estado). Antes se
  descuadraban los destinos; ahora también se leen salas como C4D o C4E.
- Si un vuelo tiene **sala asignada**, la PSN de esa sala se da por **ocupada** desde
  **50 min** antes de la salida (cat. C o menor), **70 min** (cat. D) o **90 min** (cat. E o mayor),
  hasta la hora de salida (con 10 min de gracia). Se toma la categoría del avión que se ve en la
  PSN; si no hay, la mayor que admite la posición.
- En el mapa esas PSN dejan de verse tenues y quedan con **borde punteado**, el color nacional o
  internacional de la sala y la hora de salida (📋05:05). Si además hay un avión
  visto por ADS-B, se cuenta como «tablero + ADS-B».
- El panel suma **PSN ocupadas en total**, **solo por el tablero** y **tablero + ADS-B**, y lista
  las que salen solo del tablero. Las salas que no están en la tabla oficial sala → PSN (como
  C4D y C4E, abordaje por bus) se avisan aparte, sin inventar la posición.

## v106 — Swing gate con planos 4.70 y 8.70, y la línea del tiempo guarda más
- El **módulo del Swing gate** de Operación en tiempo real ahora tiene pestañas: **Resumen**,
  **Plano 4.70**, **Plano 8.70** y **Llegan y salen**. Los planos son los de la app de Swing gate,
  con las **puertas abiertas y cerradas** que ella calcula para los vuelos de ahora (o de la foto
  que estés viendo en la línea del tiempo). No cambia nada de lo que tengas guardado en esa app.
- Los vuelos que llegan salen de la bitácora del robot (y de Flightradar24 si pusiste la clave);
  los que salen, del tablero de salidas pegado o de lo que el robot vio salir.
- **Línea del tiempo**: el robot guarda ahora un archivo por día y conserva **60 días**; el
  navegador guarda lo que trae hasta **180 días**. **📅 Día anterior** carga el día de antes, y con
  la clave de Flightradar24 aparece **⏪ Horas pasadas (FR24)** para traer horas que ya pasaron
  (gasta créditos).

## v105 — Flightradar24 con tu clave
- En el **menú inicial** hay una sección **🔑 Flightradar24 (API oficial)**: pegas la clave (token)
  de tu cuenta de la API, eliges cada cuánto pedir (solo con 🔄 Actualizar, 2, 5, 10 o 15 min) y
  qué traer, y la pruebas con **🧪 Probar conexión**. La clave queda solo en ese computador: no se
  sube al repositorio ni viaja en los archivos descargados.
- **Operación en tiempo real** la usa sola: los aviones en tierra de Flightradar24 pasan a ser la
  segunda fuente del cruce (antes de airplanes.live), y la ventana de cada PSN muestra la **hora
  real de aterrizaje y el origen**, y la hora real de despegue de los que ya salieron.

## v104 — tiempo real: actualizar, línea del tiempo y módulo del Swing gate
- Botón **🔄 Actualizar** para traer la última foto cuando quieras, sin esperar el minuto.
- **Línea del tiempo** abajo, con el mismo formato de las otras secciones (barras de ocupación,
  horas, deslizador, ◀ ▶ ▶ y velocidad): se puede volver a cualquier foto guardada y con
  **🔴 En vivo** se regresa a ahora. Se guardan las fotos del robot de las últimas 24 h
  (`historia.json`) y las que la página va trayendo, en el navegador, por 7 días.
- **Módulo del Swing gate** abajo, solo en el esquema: las PSN 17, 19, 20, 22 y 24 con sus dos
  salas (C nacional, B internacional), cuál está activa según el vuelo y, si hay tablero, el
  próximo vuelo. Se prende y apaga con **🚪 Módulo Swing gate**.

## v103 — tiempo real: ventana con los vuelos de cada PSN
- En **Operación en tiempo real**, tocar una PSN ya no mueve ni cambia el mapa: abre una ventana con
  el avión que está ahí, su **llegada** (hora de aterrizaje y origen) y su **salida** (itinerario,
  destino y sala), y los vuelos que se operaron en esa posición en las últimas 20 horas.
- El robot ahora lleva una **bitácora** de cada avión: cuándo aterrizó, cuándo quedó en su sitio,
  cuándo salió de él y cuándo despegó, con el indicativo de llegada y el de salida.
- Nueva pestaña **🛫 Salidas**: se pega la tabla de salidas de eldorado.aero (o un CSV con hora,
  vuelo, destino y sala) y cada PSN busca su vuelo por las salas que atiende. El robot no la puede
  leer solo porque esa página tiene captcha.
- Regla de anticipación: el avión está en la PSN al menos **50 min** antes de la salida si es
  categoría C o menor, **70 min** si es D y **90 min** si es E o mayor.
- **Códigos compartidos**: las filas con la misma hora, destino y sala se toman como un solo vuelo
  con varios códigos, y se muestra cuál lo opera.

## v102 — el inspector de plataforma no cuenta como avión
- Los indicativos que empiezan por **IP** son el inspector de plataforma (personal de OPAIN
  haciendo verificaciones), no aviones: ya no ocupan PSN ni aparecen en la ocupación en vivo,
  en Operación en tiempo real ni en la memoria del robot.

## v101 — tiempo real: tamaños de categoría bien distintos
- En **Operación en tiempo real** cada categoría se dibuja con un tamaño claramente distinto para
  reconocerla de un vistazo: B pequeña, C normal, D casi una vez y media, E casi el doble y F más
  del doble. Si solo se conoce la categoría y no el modelo, se usa la silueta típica de esa
  categoría. Las demás secciones siguen a escala real.

## v100 — tiempo real: se distingue lo ocupado, la categoría y si es nacional o internacional
- En **Operación en tiempo real** las PSN vacías se ven **tenues**, para que resalten las ocupadas.
- Cada PSN con avión muestra la **silueta de su avión a la escala de su categoría** y la letra
  encima (**Cat. C**, **Cat. E**…).
- El color dice el **tipo de operación**: **verde = nacional**, **rosado = internacional**,
  **naranja = por confirmar** (sin ruta conocida). El aro y el icono llevan ese color, y la
  leyenda de arriba cambia a esos colores en esta sección.
- El panel cuenta cuántos aviones hay de cada categoría y cuántos nacionales e internacionales, y
  en la lista cada avión trae su categoría y su operación.

## v99 — operación en tiempo real, en su propia página
- **🔴 Operación en tiempo real**: nueva entrada en el menú de inicio y en ☰ Menú. Arranca sola en
  vivo, sin tocar nada: el mapa marca las posiciones con avión según la última foto del robot.
- **La hora de la última actualización siempre en pantalla**: «Actualizado a las 3:45 p. m., hace 2
  min», cuándo se revisó y cuándo es la próxima revisión. Se pone en rojo si la foto tiene más de
  20 minutos. El robot toma una foto cada 5 minutos y la página la revisa cada minuto.
- **Distribución del Swing gate en un apartado aparte**: las PSN 17, 19, 20, 22 y 24, libres o con
  avión, y si su sala está trabajando como **nacional (C)** o **internacional (B)**. Eso sale de la
  ruta del vuelo, que el robot ahora busca (origen y destino); si no se conoce, se deduce de la
  aerolínea y se marca «probable».
- En teléfono el panel va abajo con dos pestañas (Ocupación y Swing gate) y arranca plegado, para
  ver el mapa y la hora; en computador va en una columna a la derecha.

## v96e — vuelve a verse la foto satelital
- Con la paleta nueva, el fondo del mapa tapaba la foto satelital: al mover el mapa se veía negro
  (o gris claro) y las capas parecían cortadas. Ahora, con el satélite o las calles encendidas, el
  mapa vuelve a ser transparente y la foto se ve detrás, en claro y en oscuro.

## v96d — la barra de la Línea del tiempo sigue la paleta
- En computador, la barra de arriba de la Línea del tiempo ya no es negra fija: toma el degradado
  de la paleta elegida en el menú de inicio, con botones redondeados, y el menú «Mostrar» usa los
  colores claros u oscuros de esa paleta.

## v96c — más paletas claras
- Tres paletas claras nuevas en el menú de inicio: **Institucional** (azul marino y dorado, sobria,
  pensada para presentaciones técnicas a externos), **Cielo despejado** (azul petróleo y celeste) y
  **Aurora** (astronomía en claro: violeta y cian). Ahora las paletas claras van primero.

## v98 — en vivo más confiable
- La segunda red ya no depende de una sola: si **airplanes.live** no responde (hoy bloquea al
  robot), se usa **adsb.fi** y, si tampoco, **adsb.lol**. La app muestra cuál se usó.
- Los aviones que se recuerdan por haber apagado el transpondedor se **limpian solos**: si otro
  avión se parquea en ese mismo sitio, o si cada 20 minutos OpenSky lo ve volando o en otro lado,
  deja de contarse en esa PSN. Antes se acumulaban (llegaron a 55).

## v97 — en vivo con dos redes: OpenSky y airplanes.live
- El robot de cada 5 minutos ahora trae también **airplanes.live**, otra red pública de antenas
  ADS-B, y la app **cruza las dos redes por PSN** sin que tengas que cargar nada: coinciden, solo
  OpenSky, solo airplanes.live o avión distinto.
- Si algún día cargas el ADS-B de OPAIN, el cruce se hace contra OPAIN en vez de airplanes.live.
- Si una de las dos redes no responde, se usa la otra y se conserva la última foto.
- airplanes.live pide uso no comercial.
## v96b — el mapa también cambia con la paleta, y paleta Nebulosa
- **El mapa y el esquema siguen la paleta elegida**: el fondo, las zonas, los edificios, los nombres
  de sector y los aviones de cada posición. Cada color conserva lo que significa (contacto, remota,
  elegida, no se puede usar, con límite), pero toma el tono de la paleta; si dos tonos se parecen
  demasiado, se cambia uno para que no se confundan. La leyenda de colores cambia igual.
- Lo mismo en el mapa del estudio de restricciones y en el plano de Swing gate (puertas abiertas,
  errores y alertas).
- **Paleta nueva «Nebulosa»**, inspirada en la astronomía: fondo de espacio profundo, violeta de
  nebulosa, azul de estrella, dorado de sol y verde de aurora.

## v96 — un solo estilo visual para todas las aplicaciones
- **Todas las aplicaciones se ven igual**, según el manual de estilo: tarjetas redondeadas,
  botones y pestañas en forma de píldora, encabezados de los menús con el degradado de la paleta,
  letra del sistema más gruesa en títulos y cifras, y los colores sacados de las mismas 14
  variables. Vale para el menú de inicio, las cinco secciones, Swing gate y el estudio de
  restricciones.
- **Los colores se eligen en el menú de inicio**, en «🎨 Apariencia de todas las aplicaciones»:
  seis paletas (Lavanda, Obsidiana y carmesí, Cyberpunk neón, Astral y esmeralda, Cobalto
  profundo, Claro minimalista) y cinco colores propios (primario, acento, destacado, éxito y
  fondo). Ahí mismo quedaron la densidad, el tamaño de letra, la transparencia, el ancho y alto
  de los menús, el tamaño de los aviones y los tamaños de la línea del tiempo.
- **Dentro de cada aplicación solo queda el botón 🌙 / ☀️** para pasar de claro a oscuro, y vale
  para todas a la vez. Ajustes ya no trae apariencia ni tamaños.
- Los colores del mapa (rojo no se puede usar, naranja con límite, violeta remota, azul
  contacto, verde elegida) no cambian con la paleta.

## v95 — leyenda de colores siempre a la vista
- **En Restricciones, Ocupación y Línea del tiempo hay una franja pequeña con lo que significa
  cada color del mapa**, siempre visible: en el teléfono va justo debajo de los botones de arriba;
  en el computador y de lado, arriba a la izquierda del mapa; en la Línea del tiempo del
  computador, abajo a la izquierda.
- **Solo muestra los colores que se están viendo**: contacto y remota siempre; al elegir una PSN,
  elegida, no se puede usar y con límite; con un avión elegido, ✓ cabe; con la línea del tiempo,
  criterio propio, por la sala, confirmada ADS-B, llega, sale y cerrada; con ocupación en vivo, el
  cruce de fuentes; y los mantenimientos cuando hay alguno.
- Tocar **🎨** la deja en solo los puntos de color (ocupa menos); tocar otra vez, o tocar un color,
  vuelve a mostrar los nombres. Cada página lo recuerda. Se puede quitar en Ajustes → controles
  («Leyenda de colores»). La guía de cada sección tiene un paso nuevo que la explica.
## v95 — botón fijo de claro u oscuro
- **El cambio entre versión clara y oscura salió de Ajustes** y ahora es un botón redondo y
  pequeño (🌙 / ☀️) **siempre en la esquina de arriba a la izquierda**, en el menú inicial y en
  todas las secciones, en teléfono, de lado y en computador. Un toque cambia el tema y se recuerda
  en todas las páginas.
- En horizontal y en computador el botón ◉ (ocultar los controles) bajó un poco para quedar justo
  debajo del tema.
- El menú inicial ahora usa el mismo tema que se eligió en las secciones (si nunca se eligió,
  sigue el del equipo).

## v94 — los menús ya no se quedan en blanco al desplazarse
- En tablet y teléfono, al bajar o subir dentro de un menú (por ejemplo Ajustes de Ocupación) el
  contenido podía quedarse en blanco un momento. Era el desenfoque del fondo detrás del menú, que
  el navegador tenía que volver a calcular en cada movimiento. En pantallas táctiles los menús ya
  no desenfocan el fondo (la transparencia que eligió en Ajustes se mantiene); en el computador el
  desenfoque se quita solo mientras se desplaza y vuelve al soltar.
- Desplazar una lista dentro de un menú ya no arrastra el mapa ni la página de fondo.

## v93 — el botón Menú, abajo a la derecha

- El botón **☰ Menú** queda ahora en el mismo lugar en todas las secciones: flotando abajo a la
  derecha. La lista de secciones se abre hacia arriba.
- Si abajo hay algo abierto (la hoja de resultados, la tarjeta de la PSN, la línea del tiempo,
  las sugeridas o un aviso), el botón sube solo para no taparlo.
- En Edición, el botón «🏠 Menú de inicio» también va abajo a la derecha.

## v92 — una PSN o varias, y la tarjeta de la PSN en teléfono y tablet
- **Restricciones arranca eligiendo una sola PSN**: al tocar otra posición, la anterior se suelta
  y el mapa muestra solo lo que restringe la nueva. El botón **☝ Una PSN / ☰ Varias PSN** (en la
  fila de herramientas) deja marcar varias a la vez, como antes. Al volver a «Una PSN» se queda la
  última elegida. Cada vez que se abre la página vuelve a «Una PSN».
- **La tarjeta que salía al elegir una PSN en el computador ahora sale también en teléfono y
  tablet**, con botones grandes para el dedo: tamaño (B, C, D…), aviones comunes, cuántas cierra,
  y los botones **⚠ Qué bloquea**, **✈ Mi avión** y **Quitar**.
  - En el teléfono va abajo, a lo ancho (a la izquierda si está de lado), y se cierra con ✕,
    deslizándola hacia abajo o tocando un lugar vacío del mapa. Si tapa la posición, el mapa se
    corre solo para que se vea.
  - En la tablet flota junto a la posición, igual que en el computador.
  - Mientras está la tarjeta, la hoja de resultados se esconde para no tapar el mapa; «Qué
    bloquea» y «Mi avión» la abren en esa pestaña.
  - Arrastrar el mapa ya no cierra la tarjeta (antes se cerraba con cualquier toque).
  - Se puede apagar en Ajustes → Controles en pantalla → «Tarjeta al elegir una PSN».

## v91 — el Menú se ve completo
- El desplegable de **☰ Menú** ya no sale cortado. Con la densidad compacta o la letra grande cada
  opción quedaba de 44 px y solo se veía el ícono y la primera letra. Ahora el desplegable toma el
  ancho del nombre más largo, se acomoda para no salirse de la pantalla y, si la pantalla es muy
  baja, se desplaza por dentro.
- Revisado en las cuatro páginas, en teléfono vertical y horizontal, tableta vertical y horizontal
  y computador, con densidad normal, compacta y cómoda, y con letra al 100 % y al 130 %.

## v90 — mantenimientos y análisis técnico
- **Nuevo módulo 🔧 Mantenimientos y restricciones temporales**, en Ocupación y en la Línea del
  tiempo. Se anota el motivo (hay 20 sugeridos: mantenimiento preventivo y correctivo de la PSN o
  del puente, pavimento, demarcación, hidrantes, derrames, falla de 400 Hz o de la guía de atraque,
  sala o puerta cerrada, obras, aeronave inmovilizada, operación especial y otros), a qué afecta
  (PSN sueltas o rangos como 80-83, salas o puertas, o un sector entero), el efecto (cerrada, sin
  puente, solo hasta un tamaño de avión, o solo aviso) y el tiempo, que puede repetirse cada día en
  un horario (trabajos nocturnos).
- Las simulaciones los respetan: una PSN cerrada no se asigna, una sin puente se usa solo si no hay
  otra. En el mapa se marcan con 🔧 en el momento de la línea del tiempo, y la línea muestra cuántas
  PSN están en mantenimiento.
- **Nuevo 📊 Análisis técnico completo**: horarios de máxima ocupación, los 10 momentos pico, mapa
  de calor por día y hora, tabla por hora, día, semana o mes, PSN más ocupadas, PSN más afectadas por
  restricciones y quién las cierra, mantenimientos con su efecto (vuelos que cambiaron de posición o
  se quedaron sin ella), tamaños, sectores y aerolíneas. Se filtra por periodo (hoy, semana, mes,
  hasta tres meses o fechas a la medida), franja de horas y días de la semana, y se descarga en CSV.
  Se abre desde Ocupación, la Línea del tiempo, el botón Menú y el menú principal.
- El periodo de Ocupación ahora llega hasta 93 días.
## v89 — guía en cada sección y Edición solo para la visual
- **Guía interactiva al entrar a cada sección**, igual a la de Swing gate: oscurece la pantalla,
  resalta cada parte (el menú, el buscador, los sectores, el mapa, los resultados, las
  herramientas) y explica para qué sirve, con **Saltar, Atrás, Siguiente y Empezar**. Se abre sola
  la primera vez que entras a Restricciones, Ocupación, Línea del tiempo o Edición del mapa, y se
  vuelve a ver con **ⓘ** (el antiguo botón «?»). La ventana de colores y palabras útiles ya no
  sale sola: está en el último paso de la guía.
- **Las mismas palabras en todas:** «☰ Menú», «🏠 Menú de inicio» (antes «Menú principal»),
  «ⓘ Guía», «Edición del mapa» y los mismos íconos que en el menú de inicio.
- **El menú de inicio usa la misma visual de las secciones**: fondo claro, tarjetas blancas y el
  color de cada sección arriba (en oscuro si el equipo está en modo oscuro).
- **✏️ Edición del mapa queda solo para cambiar la visual**, pensada para quien desarrolla la
  aplicación. Ya no trae buscador, sectores, lista de PSN, filtros, resultados ni reglas. Arriba
  quedan **🏠 Menú de inicio** y los botones de **Zoom y vista** (acercar, alejar, todo, centrar,
  tema, ubicar, formas, guardar, mover), más **Capas**, **Ajustes** y **Guía**.
- **✏️ Editar restricciones pasa a la sección Restricciones**, para que el editor de reglas no se
  pierda al sacarlo de Edición.

## v87 — el menú lleva a todo
- El botón **☰ Menú** también trae **Swing gate** y **Estudio de restricciones**.
- Todo se abre en la misma pestaña, también desde el menú inicial, donde las cinco opciones (más
  Edición) van juntas.

## v86 — un solo botón Menú
- Arriba queda **un solo botón, «☰ Menú · sección actual»**. Al tocarlo se despliegan
  Restricciones, Ocupación, Línea del tiempo, Edición y 🏠 Menú principal. Se cierra al elegir, al
  tocar fuera o con Esc.
## v88 — Línea del tiempo pensada para computador y tablet
- **La barra de tiempo va arriba, de lado a lado**, como en Swing gate: ▶ Reproducir, «Ver a las»
  con la hora en grande, la barra naranja para recorrer el día, pasos de 15 min, pico y velocidad.
  En la misma barra quedan los menús: 📊 Análisis, 🗂 Mostrar (ver todo el aeropuerto, cambiar al
  mapa real o volver al esquema, Capas y Ajustes), ⓘ Guía y el ☰ Menú con las secciones.
- **El análisis va en una columna fija a la derecha**: fuente (Medido, Día, Semana, Periodo), las
  cifras, la curva, lo que llegó y salió, la leyenda y el resumen de posiciones. El esquema se
  encuadra en lo que queda libre, así que ya no queda nada encima del mapa. Con 📊 Análisis se
  esconde la columna y el esquema ocupa toda la pantalla.
- En esta página **ya no hay buscador**. En teléfono la línea del tiempo sigue como antes.

## v85 — edición aparte
- **Nueva página ✏️ Edición del mapa** (`…/edicion/`). Es la única que trae el menú **Zoom y
  vista** con todas sus herramientas: acercar y alejar, ubicar y mover posiciones, reglas, formas
  (calles y edificios), tema y guardar. También el editor de restricciones y el de calles y
  edificios de Capas. Lo que cambies ahí se ve en las demás páginas.
- Restricciones, Ocupación y Línea del tiempo ya no muestran **Zoom y vista** ni los editores. El
  mapa se sigue moviendo y acercando con los dedos, la rueda o «Todo el aeropuerto».
- El botón **🏠 Menú** para volver al menú principal ahora lleva el nombre a la vista. La barra de
  secciones muestra el nombre solo de la sección en la que estás.

## v83 — ocupación en vivo, cruzando OpenSky con el ADS-B de OPAIN
- **🔴 En vivo** (arriba en Ocupación): un robot en GitHub pide a OpenSky cada 5 minutos los
  aviones que hay en El Dorado; la app los pone en la PSN más cercana, con las posiciones que tú
  hayas ajustado, y se refresca sola cada minuto mientras esté encendido.
- **Cruce con OPAIN**: carga el ADS-B de OPAIN como archivo (CSV o JSON, con PSN o con latitud y
  longitud) o pega un enlace que se lea cada minuto. Cada posición queda marcada: **coinciden**
  (verde azulado), **solo OpenSky** (ámbar), **solo OPAIN** (azul) o **avión distinto** (rojo), y
  abajo sale la lista de las que no coinciden para ir a cada una.
- Un avión que estaba quieto y apagó el transpondedor se sigue contando hasta 10 horas, con el
  borde punteado, hasta que se le vea moverse.
- Si la foto de OpenSky tiene más de 20 minutos, la app avisa (puede ser que se acabaron las
  consultas gratis del día).
## v82 — una página por sección y menú inicial
- **Al abrir aparece un menú inicial** con tres opciones: ⚠️ Restricciones, 🛩️ Ocupación y
  ⏱️ Línea del tiempo. Cada una es una página aparte, con su propio enlace:
  `…/restricciones/`, `…/ocupacion/` y `…/linea-del-tiempo/`.
- **Cada página tiene sus propios ajustes de pantalla.** Lo que cambies en ⚙️ Ajustes (mapa real o
  esquema, tema, fluidez, apariencia, controles en pantalla, capas) se queda en esa página y no
  cambia las otras. La primera vez cada una arranca con los ajustes que ya tenías. Las reglas, las
  posiciones, las sugeridas y el periodo cargado sí se comparten.
- El menú también lleva a **Swing gate** y al **Estudio de restricciones**, que se abren en otra
  pestaña.
- **Las tres arrancan siempre en el esquema.** El mapa real se activa desde Ajustes.
- Arriba sigue la barra de secciones, ahora con 🏠 para volver al menú; tocar otra sección abre
  su página. Los atajos entre secciones («Ver en la línea del tiempo», «Ver la semana») llevan a la
  página que corresponde y la dejan lista.
- En el teléfono la barra muestra el nombre solo de la sección en la que estás, para que quepa en
  una línea.
- **▭ Solo la línea.** En la línea del tiempo hay un botón que oculta el análisis (el menú, los
  números y los movimientos) y deja solo la línea sobre el mapa. Se toca o se arrastra sobre la
  curva para ir a esa hora, ▶ la reproduce y la velocidad cambia entre **Lento, Normal y Rápido**.
  📊 devuelve el análisis. En Ocupación, dentro del periodo, «▭ Solo la línea» muestra el periodo en
  la línea sin salir de la página.

## v80 — el mapa se mueve y se acerca sin trabarse
- **Al arrastrar, pellizcar o usar la rueda, el mapa ya no se vuelve a dibujar en cada cuadro.**
  Se mueve y se escala la imagen que ya estaba pintada, y al soltar se dibuja una sola vez en el
  sitio nuevo. En un teléfono simulado el trabajo por cuadro bajó de unos 32 ms a unos 7 ms, y los
  nombres de las PSN ya no desaparecen mientras mueves el mapa. Mientras acercas mucho de un solo
  gesto la imagen se ve un poco borrosa medio segundo, hasta que la vuelve a dibujar nítida.
- **El satélite se precarga.** Al abrir queda un fondo de todo el aeropuerto en baja resolución,
  siempre debajo, para que nunca se vea un hueco blanco. Después, con el mapa quieto, se descargan
  en segundo plano los acercamientos medios y cercanos de todo el aeropuerto (unas 460 imágenes);
  abajo a la derecha se ve «precargando satélite N %». Fuera del aeropuerto no se pide nada.
- Al cambiar de acercamiento, las imágenes anteriores se quedan hasta que llegan las nuevas.
- Mientras el mapa se mueve, los botones y menús dejan de desenfocar lo que tienen detrás (eso
  obligaba a recalcular cada cuadro); al soltar vuelve el desenfoque.
- Las listas de calles y edificios del editor solo se arman cuando las abres.
- Se juntaron en una sola versión los arreglos de la v77 con la v78–v79.
- **⚙️ Ajustes de pantalla, en una ventana aparte.** Todo lo que es vista, fluidez y apariencia
  quedó ahí y solo ahí: **mapa real o esquema**, **tema claro u oscuro**, cómo se mueve el mapa,
  densidad, tamaño de los aviones, letra, transparencia, ancho y alto de los menús, transparencia y
  ajuste fino del fondo satelital, el modo de movimiento y qué botones se ven en pantalla. Se abre
  con el botón **⚙️ Ajustes** de la barra o desde el primer botón de Capas, y se puede ocultar como
  cualquier otro botón.
- **Capas quedó más corta**: fondo y qué mostrar. El botón «Mapa real» de la barra y el de tema de
  «Zoom y vista» ya no salen (el de la barra se puede volver a mostrar en Controles en pantalla). El editor de calles y edificios va
  plegado en «✏️ Editar calles y edificios».
- Opción nueva en Ajustes: «Mover el mapa como imagen ya pintada». Viene encendida; si la apagas,
  el mapa se mueve como antes.

## v79 — la línea del tiempo dentro del análisis, seis análisis nuevos y un módulo para cargar tiempos y PSN
- **📂 Cargar tiempos y PSN asignadas**: apartado propio en Ocupación para subir los archivos del
  AODB, del FIDS o tuyos (uno o varios a la vez, o sumándolos). De cada archivo muestra cuántas
  filas sirvieron, de qué fechas, cuántas llegadas, salidas y traslados trae, **qué columnas
  entendió** y cuáles no usó. Ahora lee por aparte **aterrizaje, calzos dentro, calzos fuera y
  despegue**, la **PSN de llegada y de salida** y las filas de **traslado/remolque** (matrícula,
  hora y PSN destino). La plantilla trae todas esas columnas.
- **Línea del tiempo dentro del análisis**: debajo de la curva hay un deslizador con el momento
  elegido: ocupadas, contacto y remotas, cerradas por restricción, libres, por tamaño, por sector y
  qué vuelo está en cada PSN. Va de la mano con la línea del tiempo del mapa: si mueves una, se
  mueve la otra. «🗺 Ver este momento en el mapa» lo pinta.
- **El análisis cambia según el nivel de ocupación**: todo, baja, media, alta, pico, o
  **«≈ Como este momento»**, que analiza solo los ratos con una ocupación parecida a la del punto
  elegido y se actualiza al mover el deslizador.
- **Más análisis**, a elegir:
  - **Uso de cada posición**: las 137 PSN con su porcentaje de uso, horas, vuelos, estancia
    promedio y tipo de avión más común.
  - **Duración en posición**: cuánto se quedan los aviones (por tramos, por tamaño y por sector).
  - **Ingreso a PSN y tránsitos**: tiempo de aterrizaje a calzos, de calzos a despegue (en
    general, por sector y por hora) y duración de los tránsitos por tamaño y por aerolínea.
  - **Traslados internos**: cuántos, de qué PSN a cuál, cuánto estuvo el avión antes de moverlo y
    a qué hora se hacen. Un traslado parte la estancia en dos y el mapa lo muestra así.
  - **Aeronaves por PSN**: los tipos más comunes en la franja y los tres primeros de cada posición.
  - **Categorías por hora**: aviones en tierra de cada tamaño, en promedio y máximo, hora por hora.
- Con el banco de pruebas no hay tiempos de aterrizaje ni traslados; el análisis lo dice y explica
  qué columnas hacen falta.

## v78 — vuelos pasados cruzados, por la franja de horas que elijas, y su simulación
- En **Ocupación → «📈 Ocupación del aeropuerto en el periodo»** ahora, además de las fechas, eliges
  la **franja de horas** (madrugada, pico de la mañana, mediodía, tarde, noche, pernocta que cruza la
  medianoche, o las horas que quieras) y los **días de la semana** (por ejemplo, solo de lunes a
  viernes). Todo el análisis se calcula solo dentro de esa franja: pico, mínimo, promedio, cuántos
  vuelos llegaron y salieron, tamaños, sectores, posiciones más usadas y las que nunca se usaron. En
  la curva, lo que queda fuera se ve en gris. Cambiar la franja no vuelve a armar nada: es inmediato.
- **Los archivos se cruzan.** Puedes cargar varios a la vez o sumarlos (por ejemplo, las llegadas
  del AODB en uno y las salidas en otro). Cada llegada se junta con su salida por **matrícula** o por
  **vuelo de llegada enlazado**, y así se sabe cuánto estuvo cada avión en tierra, aunque haya llegado
  la noche anterior. Si el archivo trae la **PSN**, se usa esa; si trae la sala, se pasa a PSN con la
  tabla oficial; si no trae ninguna, se simula con los criterios de asignación. El análisis dice
  cuántas rotaciones salieron de cada cruce y en cuántos casos dos vuelos del archivo se pisan la
  misma PSN.
- Entiende horas con fecha (`2026-12-01 14:35`, `01/12/2026 14:35` o con zona horaria), una columna
  de **movimiento** (llegada/salida), el tipo en código OACI (A20N, B788, B38M…) y los números de
  vuelo con código OACI de la aerolínea (AVA9311 se lee como AV 9311).
- **▶ Simular la franja**: abre la línea del tiempo al comienzo de la franja y la reproduce paso a
  paso, saltándose las horas que quedan fuera, con el mapa mostrando qué PSN está ocupada y por qué
  vuelo.
- **⬇ Descargar la simulación**: un CSV para Excel con cada estancia de la franja: PSN, vuelos de
  llegada y salida, matrícula, tipo, entrada, salida, minutos y de dónde salió la posición.
- **⬇ Plantilla**: archivo de ejemplo con las columnas que entiende.
- OpenSky ahora pasa por el mismo cruce (empareja por el código del avión) y suma las llegadas que
  no tuvieron salida en el rango.
- La línea del tiempo de un periodo de varios días se rotula por fecha y no por hora.
## v77 — arreglos de acomodo en horizontal, teléfono y computador
- El botón **«▲ Ver resultados y elegir avión»** salía medio afuera de la pantalla en el
  computador y con el teléfono acostado: solo se veía una franja oscura sin letras. Ya se ve
  completo.
- Las pestañas de arriba (**Restricciones, Ocupación, Línea**) ya no se cortan en «Restricci…»:
  cada una toma el ancho de su nombre.
- En el teléfono el botón **◉** (mostrar u ocultar controles) tapaba la pestaña «Línea». Ahora
  queda al lado.
- Con el teléfono acostado, los menús (Ocupación, Capas, Lista de PSN) tapaban el botón ◉, y la
  pestaña «Zoom y vista» tapaba los botones de la columna derecha. Ya no.
- **Los menús ya no se tapan entre sí.** Capas, Ocupación, Línea del tiempo y Lista de PSN se abren
  en el mismo sitio, y al abrir Capas encima de Ocupación parecía que la información se perdía (o
  el menú nuevo quedaba escondido detrás). Ahora el último que abres queda al frente, el de abajo
  se guarda tal como estaba y vuelve a aparecer al cerrar el de arriba. Si tocas el botón de un
  menú que quedó tapado, lo trae al frente en vez de cerrarlo.
- **El mapa ya no se aleja de más ni se escapa del aeropuerto.** El alejamiento máximo es el que
  muestra el aeropuerto entero, y al arrastrar siempre queda al menos una cuarta parte de la
  pantalla sobre el aeropuerto.
- **El fondo satelital solo se descarga sobre el aeropuerto** (con 300 m de borde). Antes, al
  arrastrar lejos, seguía pidiendo imágenes de la ciudad sin límite y eso iba llenando la memoria;
  ahora, fuera del aeropuerto, no pide ninguna. Al abrir pide menos imágenes que antes.

## v76 — la ocupación de todo el aeropuerto en el periodo que tú elijas
- Apartado nuevo en Ocupación: **«📈 Ocupación del aeropuerto en el periodo»**. Eliges **desde** y
  **hasta** (hasta 31 días) y arma la ocupación completa, la analiza y la manda a la línea del
  tiempo. La línea del tiempo tiene ahora una cuarta fuente, **📈 Periodo**.
- **Curva de ocupación contra demanda**: en azul las posiciones ocupadas, en rojo punteado los
  aviones que querían estar en tierra y en ámbar la línea de las posiciones de pasajeros. Tocas la
  curva y la línea del tiempo salta a ese momento, con el mapa pintado.
- El análisis dice, en español: pico y a qué hora, mínimo, promedio, **pico simultáneo por tamaño
  de avión** contra las posiciones que lo admiten, **ocupación por sector**, contacto contra
  remotas, posiciones más usadas, las que **no se usaron nunca**, cuántos vuelos **se quedaron sin
  posición** y cuánta plataforma **cierran las restricciones** (14 posiciones en promedio, hasta 31
  en el momento más apretado: cerca de la cuarta parte, sin un avión encima).
- **Tres formas de traer los datos**, a demanda: el banco de pruebas, un **archivo propio** del
  AODB o del tablero (CSV o JSON, con fecha, vuelo, hora de salida, hora de llegada, sala y tipo;
  entiende los nombres de columna en español y en inglés) y **OpenSky** para el rango elegido,
  emparejando llegadas con salidas para reconstruir cada rotación. Lo que cargues queda guardado y
  viaja en la versión descargada.
- Tres correcciones del modelo que cambian los números para bien:
  - Se arma un día **antes** y otro **después** del periodo y se descartan: antes la curva
    arrancaba con todos los aviones entrando a la vez y terminaba vaciándose sola.
  - Una estancia que empezaba y terminaba en el mismo paso **liberaba la posición antes de
    ocuparla** y la dejaba tomada para siempre: el pico caía día tras día (110 → 75 en una semana).
    Ahora la semana da 110 todos los días.
  - Una aeronave que se queda **más de cuatro horas** ya se parquea donde quepa, incluida la
    plataforma de carga y mantenimiento, en vez de retener una posición de contacto toda la noche.
- Un tipo de avión desconocido ya no tumba nada: antes `catOf` reventaba y se caía la importación.

## v75 — se acabó el congelamiento al mover el mapa real
- Arrastrar y hacer zoom en el mapa real pasó de **66 ms por cuadro a 17 ms** (medido con el
  procesador frenado 4 veces, que simula un equipo lento). Tres cambios:
- El tamaño del lienzo se mide una vez y se guarda. Antes, cada movimiento preguntaba por el
  tamaño de la ventana y eso obligaba al navegador a recalcular toda la página: **12 ms perdidos
  en cada cuadro**, tanto en mapa real como en esquema.
- El **fondo satelital salió del dibujo**: ahora es una capa aparte que el navegador desliza con
  la tarjeta gráfica. Antes volvía a escalar las 35 imágenes del fondo en cada cuadro.
- Mientras arrastras, el mapa **suelta los rótulos** (números de posición, nombres de calles,
  números de pista, «ubic. aprox.») y los devuelve al soltar. Los textos eran un tercio del costo
  de dibujar. Se puede apagar en Capas → «Movimiento fluido».
- Los movimientos se agrupan en **un solo repintado por cuadro**: aunque el dedo o el ratón manden
  120 eventos por segundo, el mapa se dibuja 60 veces.
- Los nombres de sector ya no recorren las 137 posiciones ni vuelven a medir su propio ancho en
  cada cuadro: se calculan una vez y se guardan.

## v74 — la semana completa y la carga
- Tercera fuente en la línea del tiempo: «📅 Semana», siete días seguidos de 30 en 30 minutos
  (336 pasos) que terminan hoy. Cada día lleva su propio número de vuelos y su jitter, así que no
  son siete copias iguales: de 511 a 573 salidas según el día.
- El banco de pruebas del día incorpora **vuelos de carga** (29 al día, 154 en la semana): QT de
  Avianca Cargo, UPS, Amerijet, LATAM Cargo, Atlas, Kalitta, FedEx, Martinair y Cargolux, de
  madrugada y de noche, con 767F, 777F, A330F, 747F y MD-11F.
- La carga se reparte en la plataforma E y la de categoría C o menor en E18–E28, como manda el
  criterio; el resto cruza la sala del tablero cuando la hay.
- Se incorporaron 48 vuelos reales leídos de tableros públicos: la tarde del 14 y el banco
  internacional y de carga de la madrugada del 15, con sus puertas (A3, A4, A12, D5, D12, C9…).
- Apartado «📅 Semana completa» en Ocupación: salidas y carga por día, pico de cada día con su
  hora y las diez posiciones más usadas de la semana.
- Las aeronaves que se quedan buena parte del día en tierra (una de cada cinco) ya se reflejan en
  la curva: el día va de 24 posiciones ocupadas de madrugada a 66 en la noche.

## v73 — rendimiento
- Arranque en dos tiempos: la interfaz se pinta de una vez (≈0,3 s en un teléfono lento) y el mapa
  real se arma en el cuadro siguiente, en vez de dejar la pantalla en blanco hasta terminar.
- Los datos incrustados pasan a leerse con `JSON.parse`, bastante más rápido que un objeto escrito
  dentro del código.
- El cálculo de restricciones y el mapa de la selección se recuerdan mientras no cambie la
  selección ni las reglas: con 60 posiciones elegidas, dibujar pasó de 102 ms a 22 ms.
- El deslizador de la línea del tiempo se acompasa al refresco de pantalla: arrastrarlo pasó de
  308 ms a 3 ms por cada 20 pasos, y cada paso de 19 ms a 9 ms.
- Cada nodo del mapa solo reescribe sus clases cuando cambian, y las siluetas de aeronave se
  resuelven una sola vez por tipo.

## v72
- Tres pestañas: «⚠ Restricciones», «🛩 Ocupación» (todo el análisis: aeronaves sobre posición,
  asignación sugerida, banco de salidas, aterrizajes, rodaje, ocupación por hora y puertas) y
  «⏱ Línea del tiempo», que queda sola con su propio menú para ver avanzar la ocupación en el mapa.
- Al entrar a la pestaña de la línea del tiempo se abre sola; al salir a Restricciones o a Ocupación
  se apaga y el mapa vuelve a lo de siempre.
- Las búsquedas sugeridas salen de la barra: ahora solo aparecen al tocar el buscador, en cualquier
  dispositivo.

## v71
- Cada posición se dibuja con la mayor categoría que admite (antes se dibujaban todas como C), así
  el tamaño del icono dice de entrada hasta qué avión le cabe.
- Elegir una categoría o un modelo que la posición no admite ya no cambia el tamaño del icono:
  aparece un aviso («No puedes asignar categoría E en la 73: solo de B a C») y la posición conserva
  su tamaño máximo. El aviso sale al tocar la posición y también al cambiar de avión con varias
  elegidas.

## v70
- La transparencia de Apariencia ya solo cambia el fondo de los menús (Capas, Lista de PSN,
  Ocupación y el editor de posiciones). Los botones de la barra superior y la hoja de resultados
  vuelven a tener fondo fijo.

## v69
- En densidad Compacta la barra de arriba muestra solo iconos: los botones de Lista de PSN,
  Filtros, Mapa real, Capas, Editar restricciones, Ocupación y Máx. ocupación quedan cuadrados de
  40 px, las dos pestañas se reducen a ⚠ y 🛩, y el selector de sectores abrevia («Esp. sur»,
  «M. norte», «T2») o muestra solo 🗺 cuando está todo el aeropuerto.
- Cada botón conserva su nombre en el tooltip y en la etiqueta de accesibilidad.

## v68
- Pestaña «⭐ Sugeridas» en el editor de restricciones: posiciones sugeridas por aerolínea, tamaño
  de avión, modelo o tipo de vuelo (nacional, internacional, puente aéreo, carga), con prioridad
  Alta, Media o Baja. No restringen nada: solo ordenan la elección.
- La sugerida de mayor prioridad que esté libre y admita el avión manda sobre el orden de muelles;
  si está ocupada se pasa a la siguiente, y si ninguna sirve se sigue con los criterios de siempre.
- Se aplican en los tres repartos: asignación de llegadas, línea del tiempo y banco de salidas. Se
  guardan con la versión descargada.
- Botón para cargar un ejemplo con los muelles de hoy (AV y P5 en el D, LA en el C, puente aéreo en
  las F, internacional en el espigón norte, grandes y carga).

## v67
- Banco de pruebas con la operación de un día completo: 446 salidas con su hora, aerolínea, destino,
  sala y la rotación del avión (a qué hora llegó el que sale). Los vuelos que se pudieron leer de
  tableros públicos van tal cual; el resto se genera respetando los movimientos por hora medidos por
  ADS-B y la mezcla real de aerolíneas y rutas.
- La línea del tiempo tiene dos fuentes: «📡 Medido (18 h)» y «🗓 Operación del día» (00:00 a 24:00
  en pasos de 15 min). La segunda simula toda la plataforma: 493 estancias sobre 74 posiciones,
  143 asignadas por sala, con pico de 65 aeronaves en tierra y valle de 13.
- En cada paso se ven las llegadas y salidas de esos 15 minutos y las posiciones que quedan cerradas
  por restricción.

## v66
- Ajuste de comodidad por plataforma: en teléfono vertical las búsquedas sugeridas solo aparecen al
  tocar el buscador (la barra superior baja de ~200 a 154 px) y en pantallas bajas los botones se
  encogen; en horizontal de teléfono la columna de controles pasa a 300 px y los menús se acomodan
  al costado izquierdo; las tabletas grandes usan la misma disposición que el computador; en
  tableta vertical los menús y la hoja inferior se ensanchan.
- Nuevo control de densidad en Capas → Apariencia: Compacta, Normal o Cómoda, que cambia el tamaño
  de botones, letra y espaciado de los controles.
- Detalles de uso táctil: sin destello azul al tocar, sin selección accidental de texto y el
  desplazamiento de los menús deja de arrastrar el mapa.

## v65
- Apartado «🛫 Ejemplo: banco de salidas» en Ocupación, con los vuelos de salida del tablero
  público: hora programada, puerta real, destino y el avión que suele operar la ruta.
- Cada salida ocupa su posición desde 40 min antes del despegue (tamaño C o menor) o 90 min antes
  (mayor). Se elige el momento con las fichas de hora y se ve cuántas posiciones estaban ocupadas.
- La PSN sale de la sala cuando está en la tabla (D12→85, D14→84, D10→86, C1→11, C6→17, C7A→19,
  D3→72, D9→74, D15B→80/81, A8→47); las puertas G y H de Terminal 2 van a F1–F10 por orden, y las
  salas que no están en la tabla se resuelven con los criterios propios.
- Botón para poner el banco en el mapa como escenario, con las restricciones que genera.

## v64
- Arreglado: la E15 del mapa (que representa a E15, E15A, E15B, E15C y E15D) no cambiaba de tamaño
  ni de silueta al elegir una variante. Ahora toma la categoría, el avión y el tamaño de la
  variante en uso, con su círculo de plataforma al tamaño que corresponde.

## v63
- Los aviones se dibujan con el tamaño estándar de su categoría OACI (B 22 m, C 35 m, D 48 m,
  E 62 m, F 78 m), así el tamaño del icono dice de un vistazo qué categoría es. La silueta sigue
  siendo la del tipo.
- La categoría sale del avión elegido, de la asignada a esa posición o del tamaño más corriente que
  admite, en ese orden.
- En Capas → Apariencia se puede cambiar a «Real por tipo» para volver a la envergadura exacta de
  cada modelo.

## v62
- Apartado «🎨 Apariencia y tamaños» en Capas: tamaño de letra (85–135 %), transparencia de los
  menús, y ancho y alto de los menús, con botón para volver a lo de fábrica. Se recuerda entre
  sesiones.
- Menús, hoja inferior, botones del HUD y editor pasan a fondo translúcido con desenfoque, en claro
  y en oscuro.
- En computador todos los menús se acomodan al costado izquierdo, a la misma altura y con el mismo
  ancho, y el mapa se corre al abrirlos o cerrarlos para que lo que se está mirando no quede debajo.
  El encuadre también tiene en cuenta el menú abierto.

## v61
- Arreglado el recorte de los iconos: el recuadro de cada silueta se amplía hasta donde llega el
  dibujo (estabilizador, winglets y trazo del contorno), que antes quedaba cortado en los aviones
  de cola ancha como el 747 o el A340.
- El círculo de plataforma de cada posición crece con la aeronave: nunca es menor que los 38 m de
  siempre, pero se amplía para que el avión quepa entero con su margen.

## v60
- Las plantas pasan a estar ilustradas: contorno oscuro, góndolas de motor como piezas aparte,
  winglets en las puntas del ala, deriva marcada, cabina y techo de cabina en claro, y hélices con
  su disco en los turbohélices. Siguen tomando el color del estado de la posición.

## v59
- Siluetas en planta dibujadas con las medidas reales de cada tipo: envergadura y longitud, flecha
  del ala, número y posición de los motores, hélices en los turbohélices y motores en la cola en
  los regionales. Hay plantilla propia para A320/A320neo/A321, 737/MAX, 757, 767, 777, 787, A330,
  A340, A350, 747, A380, MD-11, 727, MD-80, E170/E190, CRJ, F100, ATR 42/72, Dash 8, Beech, Cessna
  Caravan, Hawker y Learjet; el resto usa la de su familia escalada a su envergadura.
- El icono ocupa en el mapa los metros que mide el avión de verdad, a lo largo y a lo ancho.

## v58
- Siluetas por tipo de aeronave: narrowbody, widebody, cuatrimotor, turbohélice, regional (motores
  en la cola), ejecutivo y avioneta. El icono cambia solo cuando se sabe qué avión hay: el que se
  elige en la tarjeta, el de la ocupación, el de la asignación o el de la línea del tiempo.
- Tamaños a escala real sobre el mapa: cada icono mide su envergadura en metros (A320 35,8 m,
  B787 60,1 m, B747 64,4 m, ATR 72 27 m…). Sin avión conocido se dibuja el tamaño más corriente de
  esa posición, para que el mapa se parezca a lo que se ve en el satélite.
- En el editor de posiciones, control «✈ Tamaño» para escalar las aeronaves de las posiciones
  elegidas entre 40 % y 220 %, con botón para volver al tamaño real. Se guarda con la versión.

## v57
- La zona de carga del esquema se reorganiza como la plataforma real: E15, E16, E17, E19 y E20 en
  la fila de arriba; E18 bajo E19; E21 y E22 en la columna de la derecha, y la fila de abajo de
  E28 a E23. Cada avión queda con la orientación que le corresponde.

## v56
- El selector de sectores admite varios a la vez: se abre con casillas (cada una con cuántas
  posiciones tiene), el mapa deja a la vista la suma de los elegidos y los encuadra juntos.
- El botón muestra el sector cuando hay uno solo y «N sectores» cuando hay varios; «Todo el
  aeropuerto» los quita todos.

## v55
- Arreglado: la capa de ocupación (anillos, línea del tiempo y aviones) no se veía en el modo
  esquema porque colgaba del grupo del mapa real. Ahora es independiente y funciona en los dos modos.
- Apartado «📐 Tamaños» en Ocupación: alto de la curva, tamaño de letra de la línea del tiempo, y
  ancho y alto del menú, con botón para volver a los de fábrica. Se recuerdan entre sesiones.
- Panel de ocupación más compacto: todo queda en secciones plegables (análisis, línea del tiempo,
  aeronaves, asignación, aterrizajes, rodaje, ocupación por hora, puertas) con solo dos abiertas de
  entrada, menos relleno y notas más cortas.

## v54
- Disposición de análisis en computador: el panel de ocupación pasa al costado izquierdo, el mapa
  queda en el centro y la línea del tiempo se extiende a lo ancho de la parte de abajo.
- La barra incorpora cifras grandes (ocupadas, de contacto, remotas, cerradas, libres y % del
  aeropuerto), la curva más alta con las horas debajo y hasta seis movimientos por paso.
- El encuadre del mapa tiene en cuenta el panel de la izquierda y la barra de abajo, así que lo que
  se mira queda centrado en el espacio libre.
- En teléfono y tableta no cambia nada: la línea sigue acoplada al fondo del panel.

## v53
- La línea del tiempo queda fija abajo del apartado de Ocupación y se usa como navegación: al
  moverla cambia lo que muestra el mapa. Al cerrar el panel la misma barra pasa a flotar sobre el
  mapa.
- Cada vuelo toma su posición con los criterios propios y el mapa la pinta según su origen: café
  (criterio), azul (asumida por la sala) y verde azulado (confirmada por ADS-B), con la leyenda en
  la barra.
- En cada paso se marcan las llegadas con un aro verde y ↓ y las salidas con un aro gris y ↑, y la
  barra dice qué vuelo llegó o salió de cada posición.
- Al tocar una posición ocupada, la barra cuenta su vuelo, por qué quedó ahí y desde cuándo hasta
  cuándo la ocupa; si está cerrada, lo dice.

## v52
- Las posiciones de contacto (con puente) pasan a azul; las remotas siguen en morado. Los estados
  (elegida, cerrada, con límite, movimiento) mandan sobre ese color.
- Al elegir un avión o un tamaño, las posiciones donde cabe quedan marcadas con un ✓ verde y un
  aro punteado. No se marcan las que están elegidas ni las que quedan cerradas por la selección.

## v51
- Línea del tiempo de ocupación en el apartado de Ocupación: barra flotante con ◀ ▶, reproducción
  automática, barra deslizante y salto al pico. Recorre las últimas 18 h de 15 en 15 minutos.
- En cada momento el mapa resalta en azul las posiciones ocupadas (con la matrícula del vuelo) y en
  rojo las que quedan cerradas por restricción; la barra cuenta ocupadas, de contacto, remotas y
  cerradas.
- Resumen del uso de cada posición en la ventana: posiciones distintas usadas, estancias y las que
  más horas acumulan, con un toque para verlas en el mapa.
- El número de aeronaves en tierra en cada paso es el medido por ADS-B; el reparto entre posiciones
  se calcula con los mismos criterios de la asignación sugerida (aerolínea, muelle, contacto antes
  que remotas y menor cierre de vecinas).

## v50
- Al elegir un sector en la lista, el mapa lo centra, oculta su letrero y deja a la vista solo las
  posiciones de ese sector (y las que estén elegidas o restringidas). «Todo el aeropuerto» vuelve
  a mostrarlo todo.
- Corregido el encuadre en horizontal y en pantallas anchas: antes el alto disponible se calculaba
  con los controles del costado y el mapa quedaba descentrado.

## v49
- La tarjeta que sale sobre una PSN es translúcida (se ve el mapa detrás), más corta y se cierra
  con un clic fuera de ella.
- Al elegir una PSN sin decir qué avión llega, se asume la aeronave de mayor categoría que admite
  esa posición, de modo que las restricciones se ven de una vez.

## v48
- La aplicación se divide en dos pestañas: Restricciones (mapa, lista de PSN, filtros, editor de
  reglas, selección manual) y Ocupación (datos públicos y escenarios de máxima ocupación). La
  pestaña elegida se recuerda.
- Todos los sectores del aeropuerto pasan a una sola lista desplegable, en vez de una fila de
  botones.

## v47
- El globo de la posición sale encima de ella, con flecha, y en dos pasos: primero los tamaños que
  admite y después las tres aeronaves de ese tamaño con más operación en el aeropuerto.

## v46
- Tarjeta flotante en computador al elegir una posición: sala, tamaños, restricciones que genera y
  las aeronaves más comunes ahí, elegibles con un clic. Se detecta el equipo por el tipo de puntero
  y el ancho de pantalla; en móvil no aparece.

## v45
- Una salida se considera ocupando su posición desde 40 min antes del despegue en tamaño C o menor,
  y desde 90 min antes en tamaño mayor, hasta que el tablero la dé como despegada. Las demoras
  mantienen la posición ocupada; las canceladas y despegadas la liberan.

## v44
- Muelle nacional por aerolínea: Avianca y Wingo en el D, LATAM en el C, tal como operan.
- Los iconos de restricción ya no quedan tapados: los nodos con aviso se dibujan encima, en orden
  (seleccionada > cerrada > movimiento > con límite), la insignia se separa del icono y las
  etiquetas de vuelo se alternan en altura.

## v43
- Tabla real sala ↔ PSN de las posiciones de contacto (C1–C9, B1–B8, A1–A14, D1–D15). Sustituye al
  supuesto anterior de que la sala llevaba el mismo número que la posición, que era incorrecto.
- Las salas compartidas por dos posiciones quedan señaladas, y las puertas del tablero público se
  traducen directamente a PSN.
- Corregida la asignación de sector en el muelle internacional: 27–32 son salas B, 34–56 son A.

## v42
- La asignación prioriza restringir la menor cantidad de posiciones de categoría grande (costo
  ponderado: cerrar una F pesa 8, una E 5, una D 3).
- La carga de categoría C o menor va a E18–E28; la de categoría mayor, al resto de posiciones E.
- Color por origen de la asignación: turquesa (ADS-B), azul claro (asumida por la sala), café
  (criterio propio), tanto en la lista como en el mapa.
- Apartado para ver solo las posiciones asignadas y las que restringen, con el detalle de cuáles
  cierra o limita cada una.

## v41
- Asignación sugerida de llegadas: reparte los vuelos priorizando las posiciones ya vistas con cada
  aerolínea y su zona habitual, llena contacto antes que remotas y manda la carga a posiciones E,
  respetando categoría y restricciones.
- En horizontal los controles pasan al costado derecho; botón ◉ para ocultarlos todos y lista en
  «Capas» para elegir cuáles se ven, que se recuerda entre sesiones.

## v40
- Apartado «Análisis de ocupación»: conclusiones en lenguaje claro, capacidad teórica y práctica por
  tamaño de avión, posiciones que más capacidad cuestan al ocuparlas y llegadas por zona.

## v39
- Apartado «Ocupación por hora» con 19 horas continuas de llegadas, salidas y aeronaves en tierra,
  barras seleccionables y horas de mayor ocupación destacadas primero.

## v38
- Cruce de cada aeronave con su vuelo de llegada y su banda de equipaje (tablero de OPAIN) para
  acotar la posición: PSN confirmada por ADS-B, PSN probable por banda ya observada, o solo zona.
- Tabla banda ↔ PSN que se alimenta con cada foto, y validación: las dos posiciones confirmadas
  caen en la zona que predice su banda.

## v37
- Tipo de aeronave, matrícula y operador de cada avión (ADSBdb), y con ellos la categoría real con
  la que se calculan las restricciones en lugar del avión más grande admitido.
- Apartado «Últimos aterrizajes» con ventana de 30 min, 1 hora o 2 horas y botón para poner en el
  mapa los que tienen posición conocida.

## v36
- Botón en «Ocupación» para poner de una vez todas las posiciones con avión en el mapa y ver las
  restricciones que generan entre sí, en lugar de revisarlas una por una. El mismo botón las quita.

## v35
- Módulo «Ocupación estimada»: aeronaves en tierra por ADS-B (OpenSky) asignadas a la PSN más
  cercana, vuelos y puertas del tablero público de OPAIN, y resumen por muelle.
- Anillos sobre el mapa con el indicativo de cada aeronave, capa apagable y botón para traer una
  foto más reciente desde este repositorio.
- Primer par puerta ↔ PSN confirmado al cruzar ambas fuentes: D3 = PSN 72.

## v34
- Terminal T1 rehecho a partir del contorno real de OSM: se le quitaron las pasarelas de abordaje
  y se ortogonalizaron las paredes (30 puntos, desviación mediana 0,9 m).
- Mismo ajuste de ángulos rectos en los otros 114 edificios, solo donde ningún vértice se movía
  más de 5 m.
- Las etiquetas de los edificios en forma de T o L se colocan en un punto interior.

## v33
- Apartado «Lista de PSN»: las 137 posiciones por sector, con cuántas cierra y cuántas limita cada
  una, buscador y filtros.
- Vista aislada: al elegir una posición el mapa deja a la vista solo esa y las que restringe.

## v32
- Calles de rodaje y edificios reales desde OpenStreetMap: 295 calles con sus nombres del AIP
  (A–A10, B–B16, C, D, E, F, G, H–H4, J, J1, J2, K–K8, L, M, N, P) y 115 edificios.
- Editor completo de formas: mover, girar, cambiar tamaño, editar puntos, calcar sobre el satélite,
  duplicar, deshacer y borrar.
- Corregido el fallo de sincronización entre dispositivos: abrir el archivo ya no marcaba cambios,
  se compara el contenido y no la hora, y hay aviso cuando hay conflicto.

## v31
- E15 unificada en el mapa con selector de variante (E15, E15A–E15D) y sus restricciones cruzadas.
- Sombras de plataforma ligadas a cada aeronave.
- Edificios en bloques y editor de calles con calcado.

## v30
- Modo oscuro sin fondos blancos.
- «Ubicar»: elegir posiciones y moverlas con precisión (arrastre, flechas de 1/5/20 m, giro).
- Lista de restricciones por posición, editable en línea.
- Guardar y descargar la versión con los cambios incrustados.

## v29
- Mapa real con coordenadas del AIP, fondo satelital o de calles, capas y escala.
- Editor de restricciones: reglas entre posiciones y límites por posición.

## v28
- Guía de bienvenida, navegación por sectores y lenguaje simplificado.
