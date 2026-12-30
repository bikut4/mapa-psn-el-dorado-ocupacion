# Guía del proyecto — Mapa PSN El Dorado

Léeme antes de tocar nada. Esta guía existe para que cada cambio cueste lo menos posible:
**no hay que explorar el proyecto otra vez ni leer el archivo grande**.

## Qué es

Consultor de restricciones entre posiciones de estacionamiento (PSN) del aeropuerto El Dorado
(SKBO/BOG), para OPAIN. Son **páginas web sin dependencias ni servidor** que se abren con doble clic y
funcionan sin internet (salvo la capa satélite y el botón de datos recientes).

**v82: una página por sección.** `index.html` (raíz) es el **menú inicial** (`src/menu.html`, a mano) y
hay nueve páginas armadas (más `turno/`, v151, y `guia/`, v175, que son aplicaciones aparte), cada una con la aplicación completa pero con su sección fija:
`restricciones/index.html`, `ocupacion/index.html`, `linea-del-tiempo/index.html`, (v85)
`edicion/index.html`, (v99) `tiempo-real/index.html` (v121) `plataforma/index.html`, (v133) `notam/index.html`, (v154) `simulacion/index.html` y (v160) `terminal/index.html`. La variable `PAGINA` (`'restr'`, `'ocu'`, `'linea'`, `'edit'`, en `00-pagina.js`)
la pone el armado. **Solo Edición** muestra «Zoom y vista» y el editor de calles y edificios (`#edBox`);
el CSS los esconde fuera de `body.pag-edit`. **v89: Edición es solo para la visual**: `25-paginas.js`
mueve `#toolsMenu` arriba (clase `ed-barra`, dentro de `.hud`), le suma Capas, Ajustes y Guía, y
`#modoTog` pasa a ser «🏠 Menú de inicio»; el CSS esconde buscador, sectores, filtros, hoja y
`#zrules`. El editor de reglas (`openRules`) vive ahora en **Restricciones** (`MODOS.restr`).
**v89: guía interactiva** en `29-guia.js` (pasos por `PAGINA`, se abre sola la primera vez con la
clave `psn_v89_guia_<página>`, se vuelve a abrir con `#openHelp` ⓘ o `window.__guia.abre()`). Si
agregas o mueves un botón importante, súmalo a los pasos de su sección. Cada página guarda sus
**propios ajustes de pantalla** (las claves de `AJ_PAG` se guardan con `@página`); reglas, posiciones,
sugeridas y periodo se comparten. Todas arrancan en el **esquema**. Las secciones se eligen desde un solo botón
«Menú» (`#modoTog`, v86) que despliega `#modoLista`. Pasar a otra sección navega
(`irPagina`), y los atajos entre secciones viajan en el `#` (`#semana`, `#per=N`, `#periodo`, ver
`25-paginas.js`). Si agregas un ajuste de pantalla que deba ser propio de cada página, súmalo a `AJ_PAG`.

- **Entrega:** se publica aquí, en `main`. El usuario prefiere que los cambios se suban al
  repositorio; además se le manda el archivo suelto cuando lo pide ("dame el HTML para local").
- **Idioma:** todo en español, de Colombia, sin tecnicismos innecesarios. El usuario trabaja en la
  operación del aeropuerto, no programa.

## Reglas de trabajo (así se ahorra)

1. **No leas `*/index.html`.** Son archivos **generados** de 700 KB. Está en el repositorio solo
   porque es lo que se publica y se descarga.
2. **Edita en `src/`**, que está partido en piezas pequeñas (ver el mapa de abajo). Para encontrar
   algo: `grep -n "texto" src/js/*.js src/styles.css src/body.html`.
3. **Edita con la herramienta de edición**, no con scripts de parches. (En sesiones viejas se usaban
   `patchNN.py`; ya no hacen falta y cuestan el triple.)
4. **Arma y prueba** con dos comandos:
   ```
   python3 -I tools/build.py     # src/ + data/ -> menú y tres páginas
   python3 -I tools/test.py      # (acepta telefono, horizontal o computador para uno solo) humo: menú y cada página en teléfono, horizontal y computador
   ```
5. **Publica** con uno:
   ```
   bash tools/release.sh "Mensaje corto en una línea"
   ```
   (arma, prueba, hace commit y push; si la prueba falla, no publica)
6. **No toques `data/*.json` a mano** salvo que el cambio sea de datos. Son grandes y se inyectan en
   el armado; abrirlos gasta contexto para nada.

## Estructura

```
src/head.html        <head> y metadatos
src/styles.css       todo el CSS (una hoja)
src/body.html        el marcado: mapa SVG, barra superior, menús, hoja inferior, modales
src/menu.html        el menú inicial (index.html de la raíz), se copia tal cual
src/js/NN-nombre.js  el código, en orden de carga (se concatenan por nombre)
src/tail.html        cierre
data/*.json          datos que se incrustan donde el código dice /*@nombre@*/
tools/build.py       arma el menú, restricciones/, ocupacion/, linea-del-tiempo/, edicion/… y textos/
tools/textos.py      saca del código la lista de textos para el editor
tools/test.py        prueba de humo
tools/release.sh     arma + prueba + commit + push
tools/split.py       partió el archivo original (no hay que volver a usarlo)
```

El armado es literal: `head + <style> + styles.css + </style> + body + <script> + js + </script> + tail`,
y cada `/*@nombre@*/` se reemplaza por `data/nombre.json`.

## Dónde está cada cosa

| Archivo | Qué contiene |
|---|---|
| `00-pagina.js` | v82: qué página es (`PAGINA`), ajustes propios por página (`AJ_PAG`), `irPagina` |
| `01-datos.js` | Copia de seguridad entre dispositivos (`CKEYS`, `PRISTINE`), y los datos incrustados: `DATA` (posiciones y reglas), `SCENARIOS`, `EMB` |
| `02-aeronaves.js` | Siluetas en planta por tipo (`ACFT`, `avSymbol`), envergaduras (`ENVERG`, `ENV_STD`), tamaño por categoría, escala propia por posición (`PSZ`) |
| `03-layout.js` | Esquema: coordenadas de cada PSN, zonas y edificios (`baseLayout`, `BASE_ZONES`, `BASE_BLDS`) |
| `04-reglas.js` | Motor de restricciones: `appliesRule`, `computeAffectedFor`, `computeAllAffected`, `catAsumida`, `fits`, `verdictLines` |
| `05-mapa.js` | Construcción y dibujo del mapa: `buildMap`, `renderMap`, `tamNodo`, `sizeNode`, barra de selección, escenarios de máxima ocupación |
| `06-camara.js` | Cámara y gestos: `applyCam`, `camBox`, `goTo`, `fitAll`, `focusSel` |
| `07-hoja.js` | Hoja inferior (dock): pestañas Restricciones / Mi avión / Datos, modo oscuro |
| `08-buscador.js` | Buscador, sugerencias, filtros por zona y categoría (`FZONES`), tablas de aerolíneas (`BOG_AIRLINES`) |
| `09-sectores.js` | Selector de sectores con varios a la vez (`setSectores`, `SECTOR_PSN`), aviso inicial y guía |
| `10-mapa-real.js` | Mapa real: proyección (`GEO`), capas, teselas satélite, calles de rodaje, visibilidad de controles del HUD y las **tres pestañas** (`MODOS`, `setModo`: restr / ocu / linea) |
| `11-editor-reglas.js` | Editor de restricciones: listas, formulario, guardar reglas |
| `12-editor-posiciones.js` | Editor de posiciones: mover, rotar, tamaño del avión (`mvSizeAplica`), `POS` |
| `13-sugeridas.js` | Posiciones sugeridas por prioridad (`PREFU`, `prefUsuario`, `psnSugerida`) y descarga de la versión editada |
| `14-e15-formas.js` | E15 unificada, sombras, editor de calles y edificios, aviso de versión entre dispositivos |
| `15-lista-psn.js` | Lista de PSN y vista aislada (`focusPsn`) |
| `16-ocupacion.js` | Ocupación estimada con datos públicos: `OCU`, pintado en el mapa, histórico `HIST`, análisis `AN` |
| (v120) `etqAvion` | En `16-ocupacion.js`: `etqAvion(g,id,llega,sale,cls,estilo)` escribe el vuelo de llegada en la cola y el de salida en la nariz según `L[id].rot` (nariz hacia −y con rot 0); par / impar alterna la distancia. Lo usan `paintAsg`, `paintOcu` (en vivo, salida = `__tvf.proxSalida`) y la línea (`s.vin` / `s.vuelo`). `text.tvcat` de tiempo real va debajo del número |
| (v124) `marcaOcupadas` | En `16-ocupacion.js`: `marcaOcupadas(set,blk)` pone `body.atenua` y en cada nodo `ocu-on` (ocupada) / `ocu-blk` (cerrada por restricción); el CSS «v124» atenúa lo demás (menos `sel`, `blocked`, `limited`, `move`). Lo llaman `paintOcu` y `paintLinea`; en tiempo real no corre (usa `tv-vacia`). Los círculos `.ocu-ring`, `.lin-fill`, `.lin-in`, `.lin-out` quedan ocultos; se conservan `.lin-blk`, `.mant-ring` y los de selección |
| `17-asignacion.js` | Criterios de asignación: `asignar`, `costoPsn`, muelles por aerolínea, anticipación 40/90 min |
| `18-salidas.js` | Ejemplo de banco de salidas (`SAL`), cruce de salas, puertas de T2 |
| `19-tarjeta-psn.js` | Tarjeta al elegir una PSN (v92 también en teléfono y tablet: `popTipo()` = `pc` / `flota` / `hoja`, `popTactil()`; en táctil esconde la hoja de resultados y `POPNO` evita que se reabra sola tras cerrarla); apertura de los paneles de Ocupación (`openOcuPanel`) y de la Línea del tiempo (`openLinPanel`) |
| `19b-ingreso-remolcado.js` | v135: aviso de **ingreso** remolcado en todas las páginas (`INGR.html(id,cat,ocupadas)`, `INGR.corto`, `INGR.de`). Aquí se incrusta `data/plataforma_reglas.json` (`INGR.DAT`, lo reutiliza `45-plataforma-reglas.js`): reglas `rem` con `mov` `e`/`es` y `ocupa` con `rem`; `c` = PSN que entran por esa calle (`acceso` del JSON), `si` = solo si se detiene, `dm` = desde qué categoría. La PSN 25 de la AIP no existe en este mapa |
| `20-linea-tiempo.js` | Línea del tiempo (`LIN`): fuente medida (ADS-B) y operación del día (`OPER`), apariencia (`AP`), tamaños (`TAM`) |
| `21-init.js` | Encuadre inicial |
| `22-periodo.js` | Periodo a la medida: `periodoDatos` (arma la ocupación de N días, es también el motor de la semana), análisis completo (`analizaPeriodo`, `renderPeriodo`), curva de ocupación contra demanda, y las tres vías para traer datos: banco de pruebas, archivo propio (CSV/JSON) y OpenSky. v78: franja de horas y días (`perMask`, `PER.h0/h1/ds`), cruce de llegadas con salidas por matrícula o vuelo enlazado (`perNormVuelo` → filas A/D/R en `PERVUE`, `perCruza` → `PERROT`), PSN real del archivo (origen `real`), tipos OACI → IATA (`perModelo`), simulación (`perSimula`) y descarga (`perDescarga`). v79: columnas reconocidas en `PER_COLS` (`perDetecta`), tiempos `ld`/`tk` (aterrizaje/despegue), traslados (filas `T`, `psn1`+`tw` parten la estancia en dos tramos) |
| `23-analisis.js` | v79: deslizador del momento dentro del análisis (`PERI`, `perMomIr`, sincronizado con `linIr`), filtro por nivel de ocupación (`PER.nivel`, `perNivelFiltro`), los seis análisis a elegir (`PER.opc`, `perOpcRender`) y el módulo de carga (`perCargaPinta`, `PERFILES`). Envuelve `renderPeriodo`, `perSyncUI` y `linIr` |
| `25-paginas.js` | v82: título de la página y atajos que llegan por `#` desde otra sección |
| `26-solo-linea.js` | v82: «Solo la línea» (`linSolo`, clase `lin-solo`), velocidad (`LIN.vel`, `LVEL`), tocar/arrastrar la curva, `perSolo` (periodo en la línea sin salir de Ocupación: `perALinea(i,true)`) |
| `27-linea-arriba.js` | v88: Línea del tiempo en computador y tablet (desde 760 px): barra de tiempo arriba con los menús (`#ltBar`, clase `lt-on`), análisis en columna a la derecha (`#ltSide` dentro de `#linPanel`), sin buscador. Envuelve `linDock`, `camBox`, `kMinCalc`, `setGeo`, `openLinPanel`, `openLayers`, `openCfg` |
| `28-envivo.js` | v83: ocupación en vivo (`VIVO`): lee `envivo.json` de la rama `envivo` (lo deja `tools/envivo.py` desde `.github/workflows/envivo.yml` cada 5 min), lee el ADS-B de OPAIN (`vivoLeeOpain`, columnas en `VIVO_COLS`), ubica cada avión en su PSN (`vivoUbica`) y cruza por PSN (`vivoCruza`: ambas / distinto / solo_os / solo_op, colores en `VIVO_COL` de `16-ocupacion.js`). v97: `envivo.json` trae `red2` (airplanes.live); es la segunda fuente del cruce cuando no hay archivo de OPAIN (`vivoN2`, `vivoTxt`) |
| `29-guia.js` | v89: guía interactiva de cada sección (como la de Swing gate): pasos, resaltado, Saltar/Atrás/Siguiente |
| `30-mantenimientos.js` | v90: mantenimientos y restricciones temporales (`MANT`, clave `psn_v88_mant`, motivos `MANT_MOT`, efectos cerrada / remota (sin puente) / maxcat / aviso). `mantPsn`/`mantVista` los aplican al asignar en `periodoDatos`, `linBuildOper` y `linBuild`; `mantPinta` los marca en el mapa; `mantCambio()` rehace todo al editar. Secciones `#mantO` (Ocupación) y `#mantL` (Línea) |
| `31-analisis-tecnico.js` | v90: análisis técnico completo (`#anlPanel`, `ANL`, `anlCalcula`, `anlPinta`): periodo de 1 a 93 días (`PER_MAX_DIAS`), franja, días, agrupar por hora/día/semana/mes, picos, mapa de calor, PSN más usadas, cerradas por restricción, mantenimientos comparados contra el periodo sin ellos (`opts.sinMant`, hasta 35 días). Se abre desde Ocupación, Línea, el Menú y `ocupacion/#analisis`. v109: `R.sep` (pasajeros / carga, según `s.carga`; `perdidos` lleva `carga`) y `R.espig` (por `PER_ZONAS`: ocupación, `blkZ` cerradas por espigón a cada paso, `causaZ` de qué espigón viene quien cierra) |
| `32-una-o-varias.js` | v92: botón «☝ Una PSN / ☰ Varias PSN» (`#toggleMulti`, `state.multi`, `setMulti`). La regla vive en `selUna()`, `addSelected` y `handleNodeTap` de `05-mapa.js`: en Restricciones, sin «Varias», elegir una PSN suelta la anterior |
| `35-leyenda.js` | v95: leyenda de colores siempre visible (`#leyBar`, `leyItems`/`leyPinta`, envuelve `renderMap`). Muestra solo los colores en uso según la página y lo abierto (línea, asignación, en vivo, mantenimientos, selección). 🎨 la pliega (`psn_v93_ley@página`). Si agregas un color nuevo al mapa, súmalo en `leyItems` |
| `33-menu-abajo.js` | v93: el Menú (`#modoRow`) se muda a `body` con la clase `menu-abajo` y flota abajo a la derecha en todas las páginas; `sube()` calcula `--menu-bajo` para pasar por encima de lo que toque esa esquina (`#sheet`, `#showDockBtn`, `#linBar`, `.sug-strip`, `#psnPop`, `#hint`…). Si agregas algo fijo abajo a la derecha, súmalo a esa lista |
| `34-desliza.js` | v94: clase `desliza` en `body` mientras se desplaza cualquier menú (quita el desenfoque, ver «v94» en `styles.css`); en pantallas táctiles los menús van sin `backdrop-filter`. No vuelvas a poner desenfoque en un menú que se desplaza |
| (v95) tema | Botón fijo `#temaFab` (esquina superior izquierda, todas las páginas y el menú inicial); `setDark` en `07-hoja.js`, clave `psn_theme_eldorado_v27`. Ya no está en Ajustes (`themeSeg` no existe). CSS al final de `styles.css` |
| (v128) `src/textos.js` | **Textos editables** (`TXT`), en el menú y todas las páginas, antes del código. Cambia los textos **al mostrarlos** (MutationObserver, solo si hay cambios guardados): el código nunca ve el texto cambiado, salvo que lea `textContent` de la pantalla (usa `TXT.orig(nodo)`). Claves: `psn_v128_textos` (este equipo, en `CKEYS`) y `psn_v128_textos_pub` (copia de `textos.json` de la raíz: los publicados para todos; **solo los publica el usuario**, no lo edites sin que lo pida). `{1}` = dato. Guía: `TXT.paso(PAGINA,t,d)`, clave `página\|título`. `01b-textos.js` lo enciende después de `PRISTINE`; `47-textos.js` pone «🔤 Editar textos» en el Menú (`TXT.tocar`). Página del editor: `src/textos.html` → `textos/`; su lista la saca `tools/textos.py` del código en cada armado (textos nuevos salen solos; si creas un `NN-*.js`, súmalo a `SEC`). En `29-guia.js` no cambies las líneas `const B=(t` ni `}[PAGINA];`: el armado corta por ahí |
| (v130) copias | `src/textos.js` va **idéntico** en `mapa-psn-el-dorado` (`swing-gate/index.html`, en el `<head>`) y en `restricciones-psn-el-dorado` (`src/textos.js`): si lo cambias, cámbialo en los tres. La lista de textos de Swing gate y los pasos de su guía salen de `src/vendor/swing-gate.html`; los del estudio, de `src/vendor/estudio-textos.json` (se rehace con `tools/textos.py --estudio <carpeta>`) |
| (v140) `src/clave.js` | **Clave de edición** (`CLAVE`), copia idéntica en los tres repositorios (en `mapa-psn-el-dorado`: `src/clave.js` y dentro de `swing-gate/index.html`). **La clave nunca se escribe en el repositorio** (es público): solo su huella; se cambia con `tools/clave.py`. `CLAVE.protege(selectores, para qué, candado)` frena clic y campos hasta ponerla; `CLAVE.pagina()` tapa la página entera (Edición y `textos/`); `sessionStorage` `psn_v140_clave`, 8 h. Lo protegido se lista en `52-clave.js`: **si agregas algo que cambie reglas, mapa, spots o textos, súmalo ahí** y sube `CLAVE_NIVEL` (ahí y en `src/pwa/sw.js`). Prueba con la clave real: `PSN_CLAVE=… python3 -I tools/test.py` |
| (v96) `src/estilo.js` | **Manual de estilo visual**, compartido con Swing gate y el estudio de restricciones (copia idéntica en esos repositorios): 6 paletas (`ESTILO.PALS`), colores propios, clave `psn_v96_estilo`. Pone en `:root` `--bg-app`, `--bg-surface`, `--bg-surface-2`, `--bg-hover`, `--border-color`, `--border-strong`, `--text-primary/secondary/muted`, `--primary`, `--primary-hover`, `--accent`, `--gold`, `--success`, `--danger`, `*-soft`, `--hero-grad`, `--on-primary`. `build.py` lo mete antes del código de cada página y en `/*@@ESTILO@@*/` del menú. **El selector de paletas y todos los tamaños (`psn_v62_ap`, `psn_v55_tam`) viven solo en `src/menu.html`**; en las páginas solo queda `#temaFab` (claro/oscuro, `setDark` llama `ESTILO.aplica`). Tema, apariencia y tamaños ya no están en `AJ_PAG`: valen para todas. **En CSS nuevo usa esas variables, no grises ni azul noche fijos**; los colores del mapa (rojo, naranja, violeta, azul, verde) no se tocan. Las reglas de la sección «v96» de `styles.css` llevan `:root body` delante para ganarle a `body.dark-mode` |
| `36-salas-hist.js` | v119: salas de los días pasados (`SALH`, clave `psn_v119_salas`, 60 días): `salhGuarda` (lo llama `archiva()` de `38` con cada tablero pegado), `salhArchivo` (CSV/JSON fecha, hora, vuelo, sala; botón `#semrSalas`), `salhSala(v,t)` (vuelo normalizado con `salhVuelo`, ±2 h; suma la muestra `SAL_EMB`). `semrFilas` de `42` pone `p` (sala) en cada salida conocida → `operPsn` usa la PSN de la sala (`SEMR.nSala`/`nSal`) |
| `37-tiempo-real.js` | v99: página **Operación en tiempo real** (`PAGINA='vivo'`, carpeta `tiempo-real/`, `MODOS.vivo`): enciende `VIVO` sola, panel `#tvPanel` con la hora de la última foto (`#tvAct`, se pone roja a los 20 min), ocupación ahora (`#tvSum`, `#tvList`) y la distribución del Swing gate (`#tvSwing`, PSN 17/19/20/22/24, sala nal o int según `a.intl` del robot o la aerolínea, `tipoVuelo`). v114: `bloqueos(m,TB)` / `window.__tvBloq()` = PSN cerradas (`blk`) o con límite (`lim`) por las ocupadas, con `computeAffectedFor`; clases `tv-blk`/`tv-lim` en el mapa y `tvc-p blk/lim` en el celular. Envuelve `vivoPinta`, `vivoTrae`, `vivoCruza` (pone `tipoOp`, `opcol` en cada avión) y `renderMap` (v100, `marca()`: clases `tv-vacia` tenue, `tv-on`, `tv-nal`/`tv-int`/`tv-dud`, silueta por modelo con `tvTam`, que exagera el tamaño por categoría con `TV_ESC` (v101), texto `text.tvcat`). Colores `TV_OPCOL` (nal verde, int rosado, por confirmar naranja); `paintOcu` usa `a.opcol` si existe. El robot guarda las rutas por indicativo en `rutas.json` (ADSBdb) |
| (v171) Tiempo real en el mapa real | `10c-piso-limpio.js` (`PISO`, fondo `pl`): los cuadros de `simulacion/piso/` en `#tileLayer`, `?v=` = huella que pone `build.py` en `/*@@PISOIND@@*/`. `52b3-aviones-vivo.js` (`__avv`): `dibuja(m,TB,col,BQ)` (la llama `marca` de `37`) pinta cada modelo + aerolínea **una vez** con los sombreadores de `52b` y la deja como `<image>` en el SVG; suelta la tarjeta gráfica a los 20 s; sin WebGL 2 quedan las siluetas. Si un avión trae `rumbo` (grados) se dibuja rodando; si no, es un punto. Clases `conav`, `conav-lejos`. Botón `#tvReal`; `vrealGuarda` guarda la vista (`psn_v171_vivo`). Es la excepción a «el fondo arranca apagado» (v143) y a «arranca en el esquema» |
| (v171) `48b9-martillos.js` | `__mart` = `MART`, `martillo`, `dim` (salió de `48c`; lo usan la simulación y Tiempo real) |
| (v171) `tools/pintura/resto_piso.py` | Borró del piso los aviones de la zona militar, la policía y los hangares, copiando pedazos reales de plataforma (ya corrido). Si aparece otro impreso, súmalo a su tabla `V` |
| `38-vuelos-psn.js` | v103: en tiempo real, tocar una PSN abre `#tvPop` sin seleccionar ni mover el mapa (envuelve `handleNodeTap`): llegada (aterrizaje, origen), salida (tablero pegado en la pestaña 🛫 Salidas, clave `psn_v103_tablero`, `leeTablero`, códigos compartidos con `tvfAgrupa`, anticipación `TVF_ANT` 50/70/90 min) y vuelos operados (bitácora `bitacora` de `envivo.json`, la arma `tools/envivo.py`). eldorado.aero tiene captcha Radware: el robot no lo puede leer. v107: `tabOcupa()` da por ocupada la PSN de cada sala del tablero desde `TVF_ANT` min antes hasta la salida (+10 min); `37-tiempo-real.js` la pinta con clase `tv-tab` (punteado) y la cuenta en `#tvSum`; `leeTablero` lee las tarjetas de eldorado.aero (destino primero, `RX_NODEST`, salas con letra A–F). v108: `rotacion(s)` / `rotaciones()` / `txtLleg`: avión de cada salida (indicativo visto, bitácora `cs_out`, `VIVO.frRes`, o el de la PSN de la sala) y su llegada (FR24 `ater` o bitácora `cs_in`/`ruta_in`); `sgOps` de `40` suma esos desembarques |
| `39-linea-vivo.js` | v104: línea del tiempo de tiempo real (`#tvLin`, `TVT`, `window.__tvLin`): fotos de `historia.json` (robot, 24 h, formato compacto `[icao,cs,lat,lon,vel,tipo,memoria,red2,intl]`) + IndexedDB `psn_v104_vivo` (v106: 180 días). v106: el robot deja también `historia/AAAA-MM-DD.json` (60 días) e `historia/indice.json`; se cargan hoy y ayer, y más con `#tvLinDia`; `#tvLinFr` trae horas pasadas de Flightradar24 (`__fr24.historico`). Envuelve `vivoAplica`: en una foto pasada `VIVO.os` es la foto (`_hist`) y lo nuevo se guarda en `TVT.live`. Botones `#tvRef` (actualizar), `#tvLinTog` |
| `40-swing-modulo.js` | v104: módulo del Swing gate abajo (`#tvSgMod`, clave `psn_v104_sgmod`), solo sin `geo-mode`; pone `--tvlin-alto` y `--tv-abajo`. v106: pestañas (`psn_v106_sgtab`) Resumen / Plano 4.70 / Plano 8.70 / Llegan y salen; los planos son un `iframe` a `tiempo-real/swing.html#embebido`, **copia** de la app de Swing gate (`src/vendor/swing-gate.html`, de `bikut4/mapa-psn-el-dorado`; para actualizarla, copiarla otra vez) con el puente `src/vendor/swing-puente-*.html` (no guarda en `swingSemana3`, recibe por `postMessage` `{sgEmb,acc,t,nivel}`; `build.py` mete `window.__sgSet` dentro del bloque de la app). v117: `etiquetas()` manda también `lab` {psn:{k,a,b}} y el puente escribe `text.sg-lab` junto a cada `g[data-psn]` (envuelve `pintar` de la app). `sgOps()` arma los vuelos en el formato de esa app (`psn, acc des/emb, tipo nal/int, ini, dur` en minutos del día) |
| (v145) Swing simulado | En `40-swing-modulo.js`, al final de `sgOps`: cada avión de `VIVO.cruce` en una PSN de `SGP` sin vuelo de bitácora o tablero recibe `des` (al llegar, 20 min) y `emb` (termina al salir, salida del tablero o turno 45/90 min), con `__tvLin.estancia(icao,psn,T)` (`39-linea-vivo.js`, desde/hasta en `TVT.fotos`); sala por confirmar con `supone(a)` (4 cifras nal, 1–3 int), texto «supuesto». `#sgmPn` dice qué pasa a esa hora. El puente ubica `text.sg-lab` con `getBBox()` de la PSN. `#fechaVis` ya no sale en `vivo` |
| (v146) Swing en táctil | `body.tv-sgmod-on` (lo pone `pinta()` de `40`) sube `.tv-panel` sobre el módulo en vertical; en horizontal bajo (≤500 px) `.tv-sgmod` va de arriba a la línea y el `iframe` crece (`flex:1`); el puente esconde `.zoom` y compacta `.estado` con `max-height:360px`. CSS «v146» |
| `41-fr24.js` | v105: Flightradar24 con la clave del usuario (menú inicial `#frBox`, clave `psn_v105_fr24` {token, base, int, pos, res}; **no** va en `CKEYS`). `live/flight-positions/full` con bounds -> `VIVO.fr` (segunda fuente del cruce después de OPAIN, `vivoN2`), `flight-summary/full` airports=both:SKBO -> `VIVO.frRes` (`window.__fr24.llegada/salida` para `#tvPop`). Estado en `#tvFr`. Cabeceras `Authorization: Bearer`, `Accept-Version: v1` |
| `42-semana-real.js` | v111: operación real hacia atrás (`SEMR`, `semrTrae`, `semrFilas` → filas A/D del periodo con el icao24 como matrícula, `semrRot`). Lee `semana.json` de la rama envivo (lo deja `tools/semana.py` en cada corrida del robot; formato `dias[AAAA-MM-DD].ll/sa` = `[icao, cs, hora, aeropuerto, tipo, matrícula, [lat,lon]\|null]`) solo si `historia/indice.json` trae `semana`. Envuelve `perRotaciones` (fuente `PER.fuente='robot'`, botones `[data-f="robot"]` en `#perFuente` y `#anlFuente`, `PER.auto` = se usa sola y se corre), `semanaDatos` (la Semana de la línea con vuelos reales) v116: también `semana_adsblol.json` (clave `semana2` del índice), que deja `tools/semana_adsblol.py` desde `.github/workflows/semana-adsblol.yml` (diario, lee en flujo las releases de `adsblol/globe_history_AAAA`); `semrJunta(rob,fr,ad)`: por día manda Flightradar24, luego OpenSky, luego adsb.lol. `envivo.py` conserva las claves extra del índice. Y en tiempo real llena con fotos `est:1` las horas sin foto (`semrFotosVivo`, no se guardan en IndexedDB) |
| `43-vista-celular.js` | v112: tiempo real en celular (≤700 px): tablero de PSN por sector (`#tvCel`, `SECS` con `SECTOR_PSN`), clases `tvc-p on nal/int/dud`, `mem`, `tab`; `body.tv-cel-on` (lista) y `tv-cel-solo` (celular: esconde `#tvPanel`, la hora y los botones van en `.tvc-top`). Botón `#tvVista` en `.tv-tools`, clave `psn_v112_vista`. `lugar()` lo acomoda entre `.hud` y lo de abajo. Envuelve `renderMap` |
| `44-linea-salas.js` | v118: en la Línea del tiempo, sección `#linSg` del `#linPanel` (sigue `linIr`): salas en uso y cada PSN del Swing gate (`tipo(s)`: sala de la estancia contra `PSN_SALA`, luego `s.z`, luego el indicativo), botones Plano 4.70 / 8.70 (clave `psn_v118_linsg`) con el marco `../tiempo-real/swing.html#embebido` (mismo puente de `40`). Las estancias de `linBuildOper` y `periodoDatos` llevan ahora `z` y `sala` |
| `45-plataforma.js` | v121: página **Plataforma y spots** (`PAGINA='plat'`, carpeta `plataforma/`, `MODOS.plat`), la única que arranca en el **mapa real** (los spots no existen en el esquema). Panel `#plPanel`: Salida (PSN → spot → pista), Traslado (PSN → PSN) y Llegada. `PLT` = `data/plataforma.json` (sentido de cada spot según la imagen del usuario y asociación PSN → spot **deducida**: `s` principales, `a` alternos, `d` por qué es dudosa; se rehace con `tools/plataforma.py --ver`). Correcciones del usuario en `psn_v121_spots` (`CKEYS`). `armaRed()` parte `TAXI` en los cruces, corta a 90 m del eje de las pistas (punto de espera) y `camino()` busca la ruta por tramos dirigidos: nunca gira más de 100°, sale del spot en el sentido de la flecha y no usa las calles de `ST.cerr` (la L empieza cerrada). Reemplaza `handleNodeTap`. `window.__plat` para probar. v147: `cabe(id,cat)` / `quepan()` dejan en las listas solo las PSN que admiten `ST.cat`; `ponCat()` suelta la elegida que no la admite. v148: `[data-tr]` en Traslado elige remolcado o propios medios (`__platVarias.C.tr`, `rem`/`rod`, `remolcado()`); `propiosHtml()` avisa dónde solo se permite con remolque. v123: **no pongas animaciones CSS dentro del SVG** (repintan el mapa entero sin parar); `camino()` guarda las rutas en `MEMO`, `pon()` solo rehace el HTML que cambió y en táctil `encuadra` no anima |
| `45c-plataforma-notam.js` | v142: control `#plNot` (día, hora, franjas y botón activar/desactivar NOTAM; sin clave, no se guarda). El estado está en `45-plataforma-reglas.js`: `RG.VN` {on, dia, min}, `mom()`, `franjas` del día, cada una con su conjunto `X` (`conjunto(t)`), `con(X,fn)` / `aHora(seg,fn)` calculan con otra franja; `__plat.mide(X)` compara el movimiento |
| `46-fecha-vista.js` | v126: aviso fijo `#fechaVis` (páginas ocu, linea, vivo, plat) con la fecha que se está viendo: `LIN` (momento y rango), `VIVO.os` (en vivo / foto pasada), `PERD`+`PERI` (periodo y momento), `OCU.adsb_epoch` (foto), `ANLR.D` (va en `#anlFecha` del encabezado del análisis). Formato común `fvLarga(ts)` «lun 21 dic 2026 · 10:00», `fvDia`, `fvRango`. Otro apartado pone el suyo con `window.fechaVista(ts\|texto\|null)`. Se acomoda debajo de `#ltBar`, `.hud>*`, `.tvc-top`, `#leyBar`; en `tv-cel-solo` se esconde (la fecha va en `#tvAct`) |
| `48-plataforma-varias.js` | v129: pestaña **🔀 Varias** de Plataforma (`ST.modo='multi'`, `body.pl-multi`, `window.__platVarias`): simula el día con todas las llegadas (`L`), salidas (`S`) y traslados (`T`) a la vez. Vuelos de `linBuildOper` (`mLl`/`mSa` = minuto exacto), de la operación real (`semrRot` + `periodoDatos`) o propios (`psn_v125_ops`, en `CKEYS`); ajustes en `psn_v125_sim`. `programa()` reserva puntos (`NOD`) y tramos (`TRA`) de la red de `45`; `choca()` da la coincidencia (`frente`, `cruce`, `pegado`, `spot`) y con `C.esp` la operación espera en su origen hasta quedar libre; `hueco()` separa los usos de cada pista. Usa `__plat.motor`. **Los aviones van en un canvas encima del mapa (`#plLienzo`), nunca en el SVG**; v131: en táctil tiene un tope de puntos (`nitidez`). **No pongas `will-change` en `#mapWrap` ni `#tileLayer` en Plataforma**: el navegador guardaba el mapa entero ampliado y en tablet pasaba de 1 GB. La fecha va con `fechaVista()` (`46-fecha-vista.js`) |
| `45-plataforma-reglas.js` | v132: restricciones de calles y spots (`window.__plReg`, pestaña **🚧 Límites**, `ST.modo='reg'`). Datos en `data/plataforma_reglas.json` (tipos `calle`/`spot`/`uso`/`ocupa`/`par`/`rem`/`nota`, explicados arriba en el archivo; cada una con fuente `f` y apartado `ap`); cambios del usuario en `psn_v132_plreg` (`CKEYS`). `ctx(cat,rem,oc)` da el peso de cada tramo para `camino()` (×25 si no cumple, infinito si `duro`); `ventanas()` de `48` las vuelve esperas en la simulación. Va antes de `45-plataforma.js` por orden de nombre. v134: **orden de las fuentes, pedido por el usuario: NOTAM vigente → AIP → Plan 2019** (`nivel`, `resuelve()` quita lo que contradice a la de más peso, `CED` guarda por qué); lo del usuario se aplica siempre. `leeNotam()` toma `NOTAM.calles/spots` de `49-notam-datos.js` si existe. v138: `pistaCerrada(rw)` y `cierres()` dan los avisos de lo cerrado ahora por NOTAM (solo avisan de la pista; las rutas sí evitan calles y spots cerrados) |
| `48b-plataforma-tiempos.js` | v132: «⏱️ Cuánto dura» en Salida, Traslado y Llegada (`#plDur`): calles libres con las velocidades de `__platVarias.C`, y normal / pico con aviones de prueba cada 5 min sobre el día simulado (`sondea`; solo cuentan los que empezaron antes, para no exagerar la espera) |
| `49-notam-datos.js` | v133: `NOTAM` (en todas las páginas): lee el texto de los NOTAM (`lista`, campos A–G o texto de páginas web), horario D) en UTC (`horario`, `ratos`), qué afecta (`lee1`: calle con tramo, spot, PSN, pista, ayuda, punto) y efecto (`cerrada`/`limitada`/`fuera`/`obra`/`aviso`). `NOTAM.calles(t0,t1)` y `NOTAM.spots(t0,t1)` (segundos) para otras secciones. Datos: `data/notam.json` (`act` = última actualización de la fuente, `res:1` = texto resumido, `par` = versión en inglés), lo cargado en `psn_v133_notam` y las ubicaciones a mano en `psn_v133_notam_ubi` (`CKEYS`) |
| `50-notam.js` | v133: página **NOTAM** (`PAGINA='notam'`, carpeta `notam/`, mapa real, `#ntPanel`): día y hora de Bogotá, análisis (`analisis`, `efectos`, `base` = límite publicado en `data/plataforma_reglas.json`; orden: NOTAM, AIP, Plan Operativo), lista-selector, dibujo (`dibuja`, rótulos `#g-notam-pin` que se apartan en `escala`) y lector de PDF sin bibliotecas (`pdfTexto`). Historial de consultas en `psn_v133_notam_hist` (`NOTAM.hist/deDia/vista`): un día pasado usa la lista que había ese día. El robots.txt de la Aerocivil prohíbe a los programas las descargas (`lServicio=Tools2`): solo los baja el robot diario, con el permiso de la Aerocivil (ver «robot»). v136: `consulta(dia)` (la llaman `#ntCal` y `#ntInfCal` al cambiar) busca `data/notam.json` publicado (`NOTAM.renueva`), elige la lista del día y abre el informe `#ntInf` (`informe`, `describe`, `informeTxt`). v137: `oper(n)` clasifica a quién afecta (`si` = T1/T2/carga, `proc`, `no`, `rev`) con `data/uso_calles.json`; `quien(n)`, `alertas()`, `ayudaCat()`. En `data/notam.json`: `exp` = explicación sencilla, `ef`/`op` = corrección a mano. `window.__notam` para probar |
| `51-notam-reporte.js` | v137: reporte diario descargable (`[data-rep]`: xlsx, pdf, png, env) con el formato del usuario; Excel (zip sin comprimir) y PDF armados sin bibliotecas. `sello()` = fecha de la **lista**, no de la descarga. v139: dos formatos (`MOD`, clave `psn_v139_rep`): clásico y detallado (`detalle`, `pinta2` dibuja igual en PDF y en imagen); `libro(...hojas)` arma cualquier Excel. v144: `python3 -I tools/informe_local.py <salida.html>` arma un HTML suelto que solo pide el día y descarga los dos formatos en un Excel (`src/informe-local.html` tapa la página de NOTAM, `window.SOLO_INFORME`); no se publica, se le manda al usuario |
| (v144) robot | `tools/notam_robot.mjs` (Node, sin dependencias; usa `49` y el lector de PDF de `49b-pdf-texto.js`) corre desde `.github/workflows/notam.yml` a las 06:00 UTC y deja `notam.json` + `dias/` en la rama `notam` (`robot:1`, `act`, `sigue`, `malos`, `fallo`). `NOTAM.trae()` la lee; copia en `psn_v144_notam_rob`. Permiso de la Aerocivil confirmado por el usuario: solo Charlie2 y Alfa2, una vez al día a la 01:00; no subas la frecuencia. Prueba sin red: `node tools/notam_robot.mjs /tmp/sal <carpeta con PDF>` |
| `90-aviacion-general.js` (número alto a propósito: carga de último) | v83: aviación general (`esGA`, `gaDecide` → `null`/`'fuera'`/`'terminal'`, `gaAvisoHtml`, ajuste `GA_CFG.sacar` en `psn_v83_ga`). Todo con `var` y `gaIni()` porque el mapa se dibuja antes de que corra. Se aplica en `periodoDatos`, `linBuildOper`, la línea medida, `asignar` y `ocuByPsn`; las estancias llevan `ga:true` y se pintan en rosado (`GA_COL`). `minBog(ts)` da el minuto del día en Bogotá. v99: hangares (`GA_HANG_BASE`, clave `psn_v99_hang`, espacios `GA_UNI`), `gaZona` (ga / estado), `gaUbica(x,cat,i0,i1,L)` con libro `gaHangNuevo()` en `periodoDatos` y `linBuildOper` (`D.gaHang`), `gaHangSeccion` en el análisis técnico y chips `#anlGa`. v109: `GA_CFG.modo` = `quitar` / `hangar` / `contar` (`sacar` = modo distinto de contar), `gaModo(m)`; los botones van en cualquier `.ga-modo` (`gaModosHtml`, clic delegado) y `gaPonApartados()` los pone en `#linPanel` (`#gaL`) y en `#perBox` (`#gaO`) |
| (v125) avisos | Claves nuevas en `psn_v62_ap` (`AP0` en `20-linea-tiempo.js` y en `src/menu.html`): `bdg`, `halo`, `pulso`, `lbl`, `av`, `vac`, `cBad`, `cWarn`. `aplicaAp` las pasa a `--bdg-k`, `--halo-w`, `--lb-k`, `--vac-op`, `body.sin-pulso`, `APAV` (escala en `tamNodo`) y `--m-bad`/`--m-warn` (`apColores`, se repite tras cada evento `estilo`). CSS en la sección «v125» |
| (v143) fondo | `PR.bg` (lo que se ve) arranca **siempre** en `'none'`; `PR.tipo` (`sat`/`osm`) es lo que se guarda en `psn_v29_prefs`. `ponFondo(bg)` (`window.__fondo`) y el botón `#bgFab` de `#quickRow` (en todos los `MODOS`, solo visible con `geo-mode`) lo prenden y apagan. No vuelvas a guardar `bg`: el fin es no descargar teselas al abrir |
| (v149) foto aérea | En `10-mapa-real.js`: `FONDOS` (`a25c` clara, `a25` natural, `a25m` marcas, `sat`, `osm`; `regla(gamma,min,max)` la aplica el servidor). Ortoimagen Bogotá 2025 de IDECA (5 cm, **CC BY 4.0**; las de 2014 y 2020 son «no comercial», por eso no están). `aereaURL` pide cada cuadro por su rectángulo a 512 px; sin precarga; `AEREA_HUECO` = esquina sin foto, con Esri debajo. Ajuste fino propio (`PR.ax/ay`; Esri y calles usan `dx/dy`). `kMax` sube a 8 con la aérea. Clases `foto-aerea`, `foto-limpia` (`LAY.limpia`), `foto-cerca` (k>1,8). Las cartas de la AIP de SKBO son planos dibujados, no traen foto |
| (v150) `src/foto.js` | `FOTO`, en el menú y en todas las páginas del mapa (antes del código): dirección de cada cuadro (`url`), zona del aeropuerto (`dentro`, contorno en `data/zona_foto.json`, unidades del mapa; `build.py` lo pasa a lon/lat) y descarga por adelantado (`baja`: z14–19 de toda la zona y z20 a 65 m de cada PSN/spot, 6 a la vez, guarda en `psn-teselas-v1`, no repite lo guardado, cede con `FOTO.ocupado`; con datos móviles hasta z18). Reemplaza `aereaURL`, `regla`, `AEREA_HUECO` y `TPRE`. Pide `jpg`: con `jpgpng` el servicio devolvía PNG de 600 KB; solo se usa en la esquina sin vuelo. OpenStreetMap no se baja por adelantado (no lo permite). `marcoArma()` (en `10`) tapa lo de fuera del contorno. Casillas `LAY.pre` y `LAY.obra` |
| `10b-plataforma-62-68.js` | v150, v173: `OBRA`/`obraPon()`: plataforma 62–68 terminada sobre la foto aérea y Satélite. Piso = `simulacion/piso/z60*.webp` (losas de la foto IDECA 2025 sin la obra) y encima la pintura del plano AD 2 SKBO de la AIP, en puntos del plano con la matriz `MZ` al mapa. La Simulación 3D y el piso limpio llevan lo mismo pegado en sus cuadros: **si cambias la pintura, arma y corre en `tools/pintura/`** `z60.py baja`, `z60.py piso`, `z60_pin.py` y `z60.py sale` (`sale` parte de los cuadros actuales: sirve repetirlo). Google sí muestra la obra terminada, pero sus condiciones no permiten copiarla ni calcarla |
| (v151) `src/turno/` | **Centro de turno** (`turno/`), aplicación aparte, sin mapa: `turno.html`, `turno.css`, `base.js` y `turno.js` (`S.plan/fs/nov/cron/cfg`, claves `psn_v151_turno_*`, solo de este equipo). `tools/turno.py` la arma y **corta de `src/js/` los pedazos del motor** (lista `CORTES`: reglas, criterios, mantenimientos, NOTAM, lectura de archivos y tablero): si cambias uno de esos comienzos o finales, el armado se detiene y dice cuál. `regla(A,B)` = qué le hace A a la PSN de B; `propios(m)` = tamaño, fuera de servicio, mantenimiento, NOTAM; `conflictos()` (memoria por `VER`, súbelo con `guarda`); `opciones(m,otros)` = mejores PSN; `reubica()` = contingencia; `mete()` suma sin repetir; `informe()` = entrega de turno. Botones por `data-a` en `AC` (o en las acciones de la ventana abierta). Todo texto del usuario pasa por `esc` |
| (v152) datos solos | `tools/operacion.py` (robot, después de cada foto de `envivo.py`; `FOTOS` por corrida en `envivo.yml`) deja en la rama `envivo`: `turno.json` (`llegan` en el aire con hora calculada, `ater`, `desp`, `med` = [cuántos, típico, bajo, alto] de `in`/`out`/`rem`), `itinerario.json` (`dias[día].ll/sa` = `[indicativo, hora, probabilidad, ± min, aeropuerto, tipo]`, `rot`), `medidas/DIA.json` y `dias.json` (resumen por día, no se borra). Mide con `/states/all?time=` minuto a minuto (hasta 1 h atrás; `RESERVA` de créditos) y `tools/psn_coord.json` (lat/lon de cada PSN: si cambian las posiciones, rehacerlo). `src/turno/auto.js` se mete en `/*@auto@*/` de `turno.js`: `auArma()` junta fuentes, `sinc()` las pasa al plan (`au`, `est`, `es`, `prop`, `psnF`, `fijo`, `f0/f1/fp` previsto, `r0/r1/rp` real; `S.cfg.no` = lo que el usuario quitó), `auHist()` guarda `S.hist` por turno, `durMin` usa lo medido. Pestaña **Datos** (`DV`: dias/prev/cron). Si un camino nuevo mueve un vuelo a mano, ponle `psnF` o `fijo` |
| (v153) `42b-datos-robot.js` | `RDAT`: los datos del robot para **todas** las secciones (`rdTrae`: `turno.json`, `itinerario.json`, `dias.json`, `envivo.json`, `medidas/DIA.json`; lo llama `semrTrae`). `rdCompleta(F)` se aplica en `semrFilas` y de ahí lo toman periodo, análisis, línea, tiempo real y Plataforma: pone PSN y horas medidas, remolques (filas `T`), y las filas esperadas con `esp` (`aire`/`hab`; `sal` en la rotación = solo se espera la salida). `MEDIDO.in/out/enPsn(cat)` = tiempos medidos (los usa `perEstCorta`). `rdEsp(ts)`, `rdRotDe(icao)`, `linBuildHoy` (fuente `hoy`, `#hoy`), `linBuildFotos` (fuente `adsb` con `historia.json`), `#tvViene`. **Si el robot deja un dato nuevo, súmalo aquí, no en cada sección** |
| (v153) `42c-comparar-dias.js` | `comparaDias(H)`: comparador de días compartido por el Centro de turno (lo corta `tools/turno.py`) y el análisis técnico (`#anlComp`, `ocupacion/#dias`) |
| (v154) `53-simulador.js` | Página **Simulación 3D y X-Plane** (`PAGINA='sim'`, carpeta `simulacion/`, `MODOS.sim`). Usa el motor de Plataforma: `EN_PLAT` (en `00-pagina.js`) = `plat` o `sim`, y prende `45`, `45c`, `48` y `48b`; siempre en modo «Varias». **No calcula movimientos**: `aviones(t)` toma `estado()` de `48` y le suma la final, el ascenso (`est3`) y los parqueados (`V.ests`, `o.est`). WebGL 2 sin bibliotecas, en metros (X oriente, Z sur); `V.dibuja3d(f)` reemplaza el lienzo plano; `null` lo devuelve. El piso va sin profundidad y en orden; `calcomanias` = ruta, calles y PSN cerradas. `window.__sim` para probar |
| (v155) `48c-trayectorias.js` | `__tray` (solo `sim`): por dónde y cuándo se mueve cada avión. `SITIO(id,q)` = dónde parquea (manda X-Plane; `PROPIO`, `NUE` 62–68 y `AJU` son las excepciones), `recorre` = trayectoria segundo a segundo, `arma` = nadie arranca hasta que su recorrido está libre, `sepa` = distancia entre dos aviones con su tamaño real, `reubica` = PSN compatible más cercana. `48-plataforma-varias.js` lo usa si existe. `tools/test.py` revisa que ningún avión quede encima de otro cada media hora |
| (v155) `52b-sim-mundo.js` | `__mundo` (solo `sim`): formas y materiales del 3D, **sin imágenes**. El material es el cuarto color del vértice (`MA`) y se pinta en `FS`; el piso en `FP` con la máscara de `mascara()` (pavimento, concreto, edificios, zona). `avion3d`, `EQ` (equipos), `AER`/`OACI` (nombre y colores de aerolínea). Los sombreadores son WebGL 2; sus comentarios se quitan antes de compilar. En `53`: `puentes()`, `equipos()`, `lucesFijas()`; `NIT` baja la nitidez al reproducir si el equipo no alcanza. No copia la geometría del escenario de X-Plane (no se encontró su licencia): solo se usan sus coordenadas |
| (v156) `52a-sim-entorno.js` | `__ent` (solo `sim`): lee `data/entorno.json`: contornos reales (T1, T2, brazos y puertas de embarque, edificios, casas), vías públicas y de servicio, plataformas, parqueaderos, muros y fotos de satélite. `build.py` lo mete en `/*@@ENTORNO@@*/` **solo en `simulacion/`** (1,9 MB). Los créditos de las fuentes van en `#plNota`: no los quites |
| (v156) `52c-sim-ciudad.js` | `__ciudad`: vías, casas, parqueaderos, relieve, tránsito (`transito`), postes y `MAS` = mástiles de luz (`[x,z,alto,…]`, **ubicación supuesta**, 25 m) |
| (v156) `52d-sim-servicio.js` | `__serv`: `PUE` = puente de cada PSN según su puerta real (`PUE.sob` = PSN donde pasaría sobre un avión: escaleras); `RED` = vías de servicio; `PUES` = puestos de espera; `programa()` arma por pedazos el día de cada vehículo (≈6 s) y `pos(f,t)` dice dónde va. Nada aparece ni desaparece: todo sale de un puesto y vuelve |
| (v157) vehículos | En `52d`: `plan` arma juntos ida, trabajo y vuelta; el vehículo **siempre** vuelve a `f.home` y `rueda` no lo deja parar sobre `calle(x,z)`. `cabe`/`pasan` = dónde puede haber un puesto; `barrido`/`parado` = el sitio de trabajo no lo pisa un avión. `__ven=[a,b]` limita la programación (solo pruebas) |
| (v157) `52b0-sim-motores.js` | `__motores`: hangar G2 y recinto G1 (contornos `HAN`, `GRE`, `MUR` en `52a`). En `48c`: `entraGRE`, `PRU` = horas de las pruebas (supuestas), y los vuelos asignados a G1/G2 se reubican. Alturas supuestas. En `53`, `lucesDe(a,t)` = luces y motores de cada avión, y `CIU` = botón de la ciudad (`psn_v157_ciudad`) |
| (v157) `52e-sim-senaleros.js` | `__gente`: `plan(o)` = pasos de cada persona por movimiento (GSO-ET-0003 de OPAIN: señalero y dos guías, 2 min antes); `CAS` = casetas (supuestas) |
| (v158) `52f-sim-foto.js` | `__foto`: piso de la simulación con la foto aérea (`simulacion/piso/`, `a` 25 cm y `b` 8 cm, 34 MB; `data/foto_piso.json` = índice y vista general). Se sacó con `tools/pintura/` (`n1`, `n2` bajan, `limpia`, `e18`, `resto` borran aviones, `sale` exporta). Los sombreadores `VQ`/`FQ` están en `52b` |
| (v158) martillos y ejes | `data/martillos.json` (medido a mano sobre la foto) manda en `SITIO` y `martillo()` de `48c`. `tools/ejes.py` lo pasa al mapa real (`geo_mapa.json`, `emb.json` y `tools/psn_coord.json`): si corriges un martillo, córrelo |
| (v158) vías internas | `data/vias_internas.json` (de `tools/pintura/red.py`), en `__ent.vin`: las usa la red `RED`. `tools/vias_internas.py` recorta los edificios de `entorno.json` que las tapan (ya corrido; repetirlo si se rehace `entorno.json`) |
| (v158) distancias | En `52d`: `DEL`, `TRAS`, `marg`, `veda(x,z)` = horas en que no se puede cruzar un punto, `ajeno` = avión parqueado ajeno. En `48c`: `QUI`, `mov`, `FILA`. Un vuelo sin paso libre va a `SIN`; nunca se pasa por encima de otro |
| (v159) `psnVa` | En `17-asignacion.js`: `psnVa(id,cat,mod,carga)` = si un avión puede ir a una PSN **con las reglas del usuario** (`esChico` = ATR o categoría B o menor: nunca a `conPuente`; carga solo a E; 82 sin C). Todo lo que asigne o reubique debe pasar por ahí, no por la categoría sola |
| (v159) `data/puentes.json` | Rotondas, brazos fijos de T2, 31 cupos de buses y vías de su lote, medidos sobre la foto (`tools/pintura/puentes.py`). `DOS` en `52d` = PSN con doble puente |
| (v159) `52b1-sim-aviones.js` | `avion3d(d,k,q)`: `FORMA` por tipo (medida en la foto y en los planos del fabricante) y `luz` = dónde va cada lámpara. En `53`, `lucesDe` = qué luces lleva, `faros()` = las que alumbran de verdad (tope `FAROS`, 14 o 6 en táctil; sombreador `faros` en `52b`), `haces()` = mancha pintada para los demás. **No pongas acentos graves en los comentarios de los sombreadores** |
| (v159) `repasa` | En `52d`, al final de `programa()`: quita la salida que roza otro vehículo o queda a menos de 3 m de un avión en movimiento. La G6 se deja libre porque por ahí sale la prueba de motores |
| (v159) vista limpia | `body.hud-off` (`#hudFab`): el CSS dice lo que **queda** (mapa, 3D, clave, créditos y el botón); un panel nuevo se esconde solo |
| (v154) `53b-simulador-xplane.js` | Sección `#simXp`: habla con `src/xplane/puente_xplane.py` (se publica en `simulacion/`, corre en el computador del usuario, `127.0.0.1:8087`, **solo atiende el origen de la página publicada**: no lo abras a más orígenes). El puente usa la interfaz web de X-Plane (8086: `/api/v3/flight`, datarefs) y XPPlanes (UDP 239.255.1.1:49900, mensajes < 8 KB). `guion()` manda una hora de tráfico y el puente la reproduce solo, porque con X-Plane en pantalla completa el navegador se duerme. `analiza()` = tu avión contra ruta, NOTAM y límites; `apt()`/`compara()` = escenario contra el mapa, por número de PSN (el oficial viene en `data/xplane_skbo.json`); `PUE` = las que coinciden, donde se parquea en el punto de X-Plane. Sin probar con X-Plane real |
| (v160) `src/terminal/3d/` | **Interior de la terminal** (`PAGINA='term'`, carpeta `terminal/`, `MODOS.term`): copia del 3D del Swing gate con las dos terminales. `planta.js` = datos (contornos, puertas, nodos de embarque, locales, `SITIOS` de «Ir a…»), `terminal.js` = construcción, `vuelos.js` = vuelo ↔ sala, `viaje.js` = pasos del pasajero, controles y destinos, `pantallas.js` = tableros, `andar.js` = caminar. Metros reales (u,v) con `X(u)`, `Z(v)`; pisos P1 0, E1 4,7, P2 8,7, P3 13,7. Se arma con `bash tools/terminal3d.sh` (three + esbuild) a `terminal/terminal3d.js` **antes** de `build.py`; `terminal/gente.js` son las personas. `terminal/interior.html` lo saca `build.py` de `src/vendor/swing-gate.html` con `src/vendor/terminal-puente-*.html`. `55-terminal.js` = barra de arriba y envío de vuelos. Prueba: `__v3.prueba` dentro del marco. Si mueves un muro o un piso, revisa que la línea siga llegando a todas las salas |
| (v161) distribución | Sitios tomados del directorio y mapa públicos de El Dorado (dic 2026), contrastados con fotos y la foto aérea; no se copia su geometría. En `terminal.js`: `zona(y,F)` puede ir girada (esquina de los filtros), `mo` = muro oblicuo con choque, `fila` guarda los carriles en `TR.filas['grupo:tipo']` (los usan `vuelos.js` y `viaje.js`), `fachada` admite puertas altas. En `ruta.js`, `ejes()` agrega nodos en los carriles en diagonal y `libre` revisa el piso a los lados |
| (v162) luz, mostradores y calle | En `src/terminal/3d/`: `luz.js` = forma del techo (`sube`, `ALTO`, `pandea`) y brillo del piso y las paredes por hora; `mostradores.js` = qué mostradores atienden a cada hora (`Mostradores.estado(I,t)`, `ventana(v)`, `v.mo` por vuelo); `calle.js` = tráfico de los dos pisos (`VIAS`, `Calle.en(t)`, `bus(t,'t1'\|'t2')`), siempre igual para la misma hora. A la salida internacional: lector → filtro → `EM`. |
| (v163) `separa.js` | Separación nacional / internacional de quien camina (nunca se juntan, pedido del usuario): `UNE` = qué dos espacios une cada puerta del Swing gate, `dueno(F,k,t)` = de qué tipo es un espacio a esa hora, `permitidas()` = puertas que puede cruzar (las de su tipo y las del camino de su vuelo), `cordon` = donde no hay puerta. En `viaje.js`, `ajeno(q)` = control de la otra zona y `zona(n,p)` = de qué zona es un destino. Si agregas una puerta o un destino, súmalo ahí |
| (v164) simulación única | La simulación dibuja también el interior: `53a-sim-interior.js` (`__interior3d`: carga, pisos `PISOS`, caminar, `#simPie`) abre `terminal/interior.js` (generado por `build.py`: el interior como texto) en un `iframe` transparente `#simDentro`, y three.js dibuja en **el mismo lienzo y la misma profundidad** que `53`, con `src/terminal/3d/anfitrion.js` y `main.js` (`anfitrion()`, `deAfuera` = luz de la simulación). El reloj y la cámara son los de la simulación. `54-vuelos-terminal.js` = `vuelosTerminal()`, los vuelos para el interior, para `sim` y `term`. `52a1-sim-post.js` (`__post`) = imagen en HDR con resplandor, sombra de contacto y color final; sin HDR se dibuja directo |
| (v164) sin repetidos | Con el interior cargado, `53` no dibuja lo que ya trae él: terminales (`term`–`cab` en `52b`, y desde v168 tampoco el techo `tej`–`tej1`), vuelta de la Terminal 1 (`ani`–`ani1` en `52c`, `__ciudad.anillo(true)` quita sus carros). `VIAS` de `calle.js` sigue las vías reales `[u,v,k,alto]` (`k` = 1 todos los carriles, 0 uno) |
| (v164) minimapa | `src/terminal/3d/mapa.js` va **idéntico** en `mapa-psn-el-dorado` (`swing-gate/src3d/mapa.js`); `mapa_datos.js` = lo propio de cada edificio. Dibuja `E.muros` y `E.pisosM`: un piso nuevo se anota con `enMapa` |
| (v166) `src/terminal/3d/detalles.js` | `creaDetalles` = lo que se tomó de las fotos de 2026: `MARCA` (color de cada local), estantes, cartas y avisos **inventados** (`publi`, `forro`), banda inclinada (`cintaBanda`), recuadros del portal y de migración, `matera`, `carroOro`. `pega()` pone un letrero fundido con su zona: úsalo en vez de `plano` si se repite. `local()` en `terminal.js` mira `vecinos(z)`: si agregas otra lista de locales, súmala ahí |
| (v168) `src/terminal/3d/nivel1.js` | `creaNivel1` = lo que da a la plataforma: muro, portones, sala de buses (`BUSES`), entrepiso, patio de equipajes, patio, cuarto de máquinas y cubierta con paneles (`paneles.js`, sacados de la foto aérea). `aCalle(a,b)` decide qué borde de `T1B` lleva vidrio a la calle. `suelo.js` deja el muro del muelle del Swing gate en su propio grupo porque la simulación esconde `E.G0`. Con el interior cargado, `53` ya no dibuja el techo `tej` |
| (v174) mapa público | El interior se comparó con el mapa interactivo de El Dorado (planos por piso de `tiles.mapvx.com`: **comparar, no copiar su dibujo**; donde contradice fotos recientes ganan las fotos). En `planta.js`: `SALAS_BUS` (salas del piso 1; `nivel1.js` les pone vidrio y corre los cuartos), `HUECOS_P2` / `HUECOS_E1` (huecos de escaleras; un hueco nuevo va ahí, en los dos lados), `L3_BC`, piso 3 de `BANOS_T` = entrepiso. `NODOS` puede llevar `y` (D15B y D15C, en `E1`): usa siempre `n.y??P2`. B4 y C4 solo se ven por fuera (`suelo.js`) |
| (v165) `54-cargar.js` | **«📂 Cargar archivos»** (`window.__cargar`, `#cgAbre` en el Menú, `#cargar` en la dirección): ventana única para vuelos, NOTAM, tablero y aviones parqueados. `entiende(f)` clasifica, `guarda()` reparte. Lee con `42d-leer-archivos.js` (`ARCH`: Excel sin bibliotecas, CSV, HTML; `tabla` = fila de títulos y qué es cada columna, `vuelos` = filas para `perNormVuelo`), que el Centro de turno copia entero. `42e-mezcla-archivos.js`: `CG` (clave `psn_v165_carga`), `cgMezcla(F)` suma lo cargado a `semrFilas` (el archivo manda; `arp:1` = PSN del archivo, no se corrige con `psnVa`), `semrDias` incluye esos días y `semrDiasRob` no. Columnas corregidas a mano en `psn_v165_cols`. **Si otra sección necesita cargar algo, súmalo aquí, no hagas otro botón** |
| (v169) `42f-ocupacion-al-dia.js` | Ocupación arranca en vivo (`VIVO.on` de fábrica si `PAGINA==='ocu'`) y toma del robot los aterrizajes (`ALDIA.ll`), `HIST` y `AN` del último día cerrado. `psnMed(id,pos,cs,mod)` en `28-envivo.js`: **toda PSN que venga del robot (`turno.json`, `medidas/`) pasa por ahí**, porque el robot guarda la más cercana sin mirar el avión; `q` = `[lat,lon]` donde paró. `NOTAM.edad()` = días que tiene la lista. **Nacional / internacional**: `semrZona(cs,ap)` en `42` (ruta conocida de ese vuelo → `zonaVuelo`); un aeropuerto `SKBO` en `semana.json` no dice nada |
| (v165) `36b-tablero.js`, `49b-pdf-texto.js` | `TBL` (lectura del tablero, antes en `38`; también lo copia el Centro de turno) y `PDFTXT` (lector de PDF, antes en `50`; lo usa el robot de NOTAM) |
| (v167) hangares | `tools/hangares.py` = trazos a mano sobre la foto (contorno, techo, dueño, puertas, letreros, aviones) → `data/hangares.json`; **si se rehace `entorno.json`, córrelo otra vez** (`quita` son índices de sus edificios). `52b2-sim-hangares.js` (`__hangares`) los dibuja: `afuera`, `adentro` (solo de cerca), `letras`, `AV` = aviones de la foto (en `53` son `HAV`, fuera de `LAV`: no son operación). Para poner un nombre se cambia la tabla `D` (fuente `letrero`, `directorio` o `sin`). `tools/pintura/hangares_piso.py` borró esos aviones del piso (ya corrido) |
| (v172) `42g-fuentes.js` | `FUE`: fuentes abiertas que baja `tools/fuentes.py` (robot, después de `operacion.py`) a la rama `envivo`: `clima.json` (METAR de aviationweather.gov, dominio público, sin CORS: solo el robot) y `rutas_vrs.json` (Virtual Radar Server, CC0; indicativo sin ceros a la izquierda). `clima(ts)`, `nubes`, `lluvia`, `frase`, `ruta(cs,0\|1)`, `aeroNom(oaci)`, `pista(mat,ts,k)` y `sentido(ts)` (pistas vistas: `rw` en `turno.json` y `medidas/`; luego el viento). `airplanes.live` es de pago desde agosto de 2026 |
| (v172) «🔴 Ahora» | En `48`: `ahora()`, `refresca()` (12 min, 20 en táctil), `sueltaVivo()`; `VA` = en vivo, y el reloj es `seg()`. `arma(true)` rehace el día sin quitar lo que se ve; por eso los aviones reales se llaman `m`+matrícula en `enlaza` de `53`. **Todo lo que mueva la hora debe pasar por `va()` o llamar `sueltaVivo()`**. `pistasOp(o)` elige la pista (`C.pis`). `__a` en una estancia = desde cuándo está; `sup` en una salida = supuesta para liberar la PSN. Entrada: `simulacion/#ahora` |
| (v172) `53c-sim-clima.js` | `__clima3d.en(t)` = clima ya medido para `53` (uniformes `nub` y `nieb` en `52b`, `nie` = bruma); el interior recibe `nie` y `hor` en `prepara` y pone su propia niebla. La lluvia va en el lienzo de rótulos |
| (v175) `src/guia/` | **Guía para pasajeros** (`guia/`), aplicación aparte y liviana, sin el mapa ni el 3D. `red.js` (`RED.busca` = ruta por la red de caminos, `UBI` = lon/lat ↔ plano), `plano.js` (`PLANO` = mapa en un canvas), `guia.js` (vuelo, partida, opciones `OPC`, `horas()`, pasos). El plano y la red salen del interior 3D: **si cambia `src/terminal/3d/`, corre `bash tools/terminal3d.sh && python3 -I tools/build.py && python3 -I tools/guia_plano.py && python3 -I tools/build.py`** (deja `data/guia_plano.json`; pide Playwright). La sala nunca se deduce del vuelo (solo se repite 1 de cada 10 veces); la zona sí (`NACZ`). La ubicación del pasajero **no se guarda ni se envía**: `psn_v175_guia` lleva solo la puerta y las preferencias. `window.__guiaP` para probar |
| (v176) `src/locales.js`, `56-locales.js` | **Nombres de los locales** (`LOCN`): Edición → «🏪 Locales» (`#locDlg`) lista los locales y salas VIP. Cambios de este equipo en `psn_v176_locales` (`CKEYS`); los de todos en `locales.json` de la raíz (**solo los publica el usuario**, no lo edites sin que lo pida). Clave de cada local: `LISTA\|nombre original\|cuál repetido`, armada igual en `src/terminal/3d/nombres.js` (`nombra`, `nombreVip`) y en `tools/locales.py`. **Si cambias el nombre original en `planta.js`, se pierde el cambio que el usuario le hubiera hecho**; una lista de locales nueva va en `nombra` y en `ZONA`. El interior espera `LOCN.listo` antes de abrir. La guía los aplica en `src/guia/nombres.js` sobre `PL.tiendas[i][5]` |
| `24-menus.js` | Pila de menús: el último que se abre queda al frente y los de abajo se esconden sin cerrarse (`MENU_PILA`, `menusPinta`) |

CSS: `src/styles.css` está en orden histórico; las secciones nuevas están marcadas
`/* ===== vNN: ... ===== */`. Las variables que controlan la apariencia están en `:root`:
`--ui-fs` (letra), `--panel-op` (transparencia **solo de los menús**), `--panel-w`, `--panel-vh`,
`--lin-h` (alto de la curva), `--lin-fs`.

## Decisiones ya tomadas (no hay que volver a preguntarlas)

- **PSN 62–68 por la calle C** (v156, AIP): el carril está en `OBRA.carril(id)` (`10b`) y lo usan Plataforma y la simulación.
- **Simulación**: sin relleno; lo supuesto (alturas, mástiles, vehículos, tránsito) se dice en pantalla. La luz sale de la fecha y hora reales (`astro` en `53`).
- **Aviación general** (v83, v99): con «Sacar la aviación general» (de fábrica), toda la general va a
  los hangares privados de la zona norte (B1–B4) y la de Estado a CATAM/Policía mientras quepan; si están
  llenos, la de C o mayor se ubica en la terminal, en rosado, con la alerta «Se asume aviación general en la
  terminal». Los espacios son supuestos (no hay dato público) y se cambian en el análisis técnico. La aviación de Estado (FAC, EJC, ARC, PNC) cuenta como aviación general.
- **Sugeridas con franja** (v83): `h0`/`h1` en minutos del día (puede cruzar la medianoche); sin hora
  conocida una sugerida con franja no cuenta. `operPsn` recibe el minuto como sexto parámetro.
- **App instalable** (v83): `manifest.webmanifest`, `sw.js` (lo arma `build.py` con una versión que
  cambia con cada armado) e `icons/` (`tools/iconos.py`) en la raíz. Solo se registra en https; las
  páginas van primero a la red y las teselas se guardan (hasta 2500).

- **Criterios de asignación**: posición ya vista con esa aerolínea → sugeridas configuradas (manda
  la de mayor prioridad libre) → muelle por aerolínea (AV, P5 y VB en el sur/muelle D; LA en el
  norte/muelle C) → contacto antes que remotas (v114: JA, VE y 9R primero a las F, `PUENTE_AL`/`prefF` en `17-asignacion.js`; `vivoPsn(lat,lon,cs)` entre varias PSN a menos de `VIVO_ENTRE` m elige F, luego contacto) → menor cierre de vecinas (`costoPsn`, pesa más
  cerrar posiciones grandes) → ajuste de tamaño.
- **Terminal 2** (v177, pedido del usuario): los nacionales de JA, VE y 9R salen todos de T2, aunque el avión esté en una remota (`t2rem` en `zonaPsn`, `deT2` en
  `54-vuelos-terminal.js`, `esT2`/`acomoda` en la guía). Lo internacional de JA (5870/5871, Santiago) va por T1.
- **Carga**: a las posiciones E; si la aeronave es categoría C o menor, a E18–E28.
- **Ocupación por salida**: la PSN se ocupa 40 min antes del despegue (categoría C o menor) y
  90 min antes (mayor).
- **Colores de asignación**: café = criterio propio, azul claro = asumida por la sala, verde azulado
  = confirmada por ADS-B. Contacto en azul, remotas en morado, cerrada en rojo, elegida en verde,
  ✓ verde = cabe el avión elegido.
- **Tamaño de los iconos**: por categoría OACI (B 22, C 35, D 48, E 62, F 78 m); se puede cambiar a
  envergadura real en Capas → Apariencia. Sin avión elegido, cada posición se dibuja con **la mayor
  categoría que admite**; una categoría o un modelo que la posición no admite **no** cambia el
  tamaño y se avisa con un mensaje (`avisoNoCabe`, `avisoSelNoCabe` en `05-mapa.js`).
- **Sala ↔ PSN**: tabla oficial que entregó el usuario, en `PSN_SALA` / `SALA_PSN`. Las puertas G y
  H de Terminal 2 se reparten a F1–F10 por orden (eso **no** es oficial, está advertido en pantalla).
- **Espigón norte** empieza en la 11, no en la 13.

## Datos

| Archivo | Qué es | Cómo se renueva |
|---|---|---|
| `data/reglas.json` | Posiciones, categorías y las 153 reglas de restricción (revisadas contra la tabla AMS6 en v83) | A mano o desde el editor de la aplicación |
| `data/geo_mapa.json` | Proyección, calles, edificios y plataformas del mapa real | `tools/build_geo.py`, `tools/osm_net.py` |
| `data/xplane_skbo.json` | Puestos, calles y pistas de SKBO en el escenario oficial de X-Plane (104453) | `python3 -I tools/xplane_skbo.py` con red a `gateway.x-plane.com` |
| `data/ocupacion_emb.json` | Foto de ocupación (ADS-B + tablero) | `tools/build_ocu2.py` con red |
| `data/entorno.json` | Edificios, vías, puertas, casas, relieve y satélite alrededor de SKBO (Overture Maps, Sentinel-2, Mapzen) | `tools/entorno.py` (`--baja`, `--fotos`, `--arma CARPETA`), con red |
| `data/plataforma.json` | Sentido de los 37 spots y PSN asociadas (propuesta) | `tools/plataforma.py` |
| `data/notam.json` | NOTAM de SKBO incluidos (reporte diario del usuario, 21 dic 2026 03:43 HL) | A mano, con la lista oficial que mande el usuario |
| `data/uso_calles.json` | Calles y spots que usan los vuelos de T1, T2 y carga (deducido de las rutas) | `tools/uso_calles.py`, después de armar |
| `data/historico_emb.json` | Movimientos por hora de 19 h | `tools/hist.py` |
| `data/analisis_emb.json` | Análisis de capacidad | `tools/analisis.py` |
| `data/salidas_emb.json` | Banco de salidas con puerta real | leído de tableros públicos |
| `data/operacion_emb.json` | Banco de pruebas: 446 salidas del día con rotación | `tools/genoper.py` |

**Límites conocidos de las fuentes**: Flightradar24 prohíbe la extracción automatizada de su página (no se usa); su **API oficial** sí, con la clave del usuario (v105, `41-fr24.js`);
`eldorado.aero` tiene control antibot y no se resuelven captchas; OpenSky solo entrega ventanas que
terminan en el momento de la consulta (máximo ~18 h) y limita por frecuencia; el contenedor de
trabajo suele no tener salida a esos servicios, así que los datos se traen con las herramientas web
o se dejan como están.

## Rendimiento de la simulación (v170)

- En `53`: `sube(g,0,{l})` parte un modelo en pedazos de terreno y `pinta1` solo dibuja los que se ven (`VIS`); en el piso va `{orden}`, que no
  cambia el orden de dibujo. Un modelo grande nuevo debe ir partido.
- Sombras: `mundo(PS,1)` = lo quieto, guardado en `BUF.fsq` y rehecho solo si cambia la clave `BUF.soK`; `mundo(PS,2)` = lo que se mueve. **Si agregas
  algo quieto que pueda cambiar, súmalo a esa clave.** Aviones: `m`, `m.lejos`, `m.mini`.
- `ESCA`/`ESC` = escalones de nitidez, acabado y detalle (`DET`), en `psn_v170_fluidez`; `__sim.fluidez` para verlo o fijarlo.
- `52d`: `programa()` tarda unos 24 s de cálculo; todo ciclo largo debe llamar `await cede()`. En táctil arma tres horas y espera.
- En táctil: grano de dos capas (`fb`), sombra de 4 muestras, bordes de 2 y color de 32 bits (`COL`).

## Rendimiento de la simulación (v164)

- En `53`: `cuadros()` guarda las copias quietas (carros, casas) por cuadros del terreno; `pintaQ()` dibuja solo los que se ven y, lejos, la
  forma liviana (`auto(1)`). Algo nuevo que se repita mucho va por ahí, no con `pintaC`. `mideCuadro()` ajusta la nitidez (`NIT`); quieto, `FINO`.
- En `main.js`, `lejanos()` apaga con `layers` (no con `visible`, que lo usa el resto) lo que mide menos de un par de puntos en pantalla.
- `enEdi` y `LIB` buscan en cuadrículas, `toca()` salta por trozos de 32 s y `programa()` cede cada 5 ms si está corriendo.
- `mejorDe()` y `_natCmp` en vez de ordenar con `localeCompare`; `costoPsn` se recuerda hasta que cambien las reglas (`RULES_VER`).
- Archivo suelto para el usuario: `python3 -I tools/suelto.py <salida.html>`.

## Rendimiento (v80)

- **Durante un gesto el SVG no se redibuja.** `moviendo(true)` activa `_gesto` (clase `gesto` en
  `body`) y `applyCam` solo transforma `#mapWrap` (el div que envuelve `#map`); al soltar (120 ms
  después) pone el `viewBox` una vez. Fuera del gesto el `viewBox` es lo único que cambia.
- Las transformaciones durante el gesto van con `camT(el,t)` (`window.__camT`), que usa una
  animación del navegador con `setKeyframes`: con `style.transform` Chrome rehace las capas de la
  página entera cada cuadro (~18 ms con los rótulos visibles). Úsalo para todo lo que se mueva con
  el mapa (teselas, nombres de sector). `camTFin` las cancela al soltar.
- `toWorld`/`zoomAt`/pellizco usan `R0={left:0,top:0}`: no leas `svg.getBoundingClientRect()`
  durante el gesto, está transformado.
- En el editor (`state.edit` o `__edActive()`) o con `LAY.cache=false` (Ajustes → «Mover el mapa como imagen») se usa el camino viejo con la clase `moviendo`.
- **Ajustes de pantalla** (`#cfgPanel`, `openCfg` en `10-mapa-real.js`, botón `openCfg` en el HUD y `lpCfg` en Capas): vista (`modeSeg`, tema `themeSeg`; `ztheme` sigue oculto para que funcione `setDark`; `toggleGeo` del HUD apagado de entrada), fluidez, apariencia (`apBox` ya no existe), transparencia y ajuste fino del fondo (`#cfgGeo`), movimiento y `hudList`. Capas (`#layersPanel`) solo lleva fondo, qué mostrar y el editor plegado (`#edBox`).
- La escala gráfica se actualiza al soltar (`__gesto()` en `__geoCam`).
- Teselas: capa base fija z15 (`tileBaseArma`), la capa anterior se queda hasta que la nueva cargue,
  y precarga z16–z17 del aeropuerto (`TPRE`, 4 a la vez, se pausa en el gesto).
- Para comparar antes/después: medir Layerize+Paint+Layout del hilo principal con un trazo de
  Playwright (CPU 4x) durante 60 movimientos de arrastre.

## Rendimiento (v75)

- **El tamaño del lienzo se mide una vez** (`vw()`/`vh()` en `06-camara.js`). No vuelvas a leer
  `svg.clientWidth` dentro de un gesto: obliga a recalcular la página entera (12 ms por cuadro).
  Si algo cambia el tamaño del lienzo, llama `window.__vInval()`.
- Los movimientos se agrupan con `camPinta()` (un `applyCam` por cuadro). No llames `applyCam`
  directamente desde `pointermove`.
- Mientras hay gesto, `document.body` lleva la clase `moviendo`, y con `fluido` (capa opcional)
  también se ocultan los rótulos de las PSN. Los textos son un tercio del costo de dibujar.
- **El fondo satelital está fuera del SVG**, en `#tileLayer` (HTML), y se mueve con una sola
  transformación (`window.__tileCam`). No lo devuelvas a `<image>` dentro del SVG.
- Los nombres de sector cachean el rectángulo de cada zona y su propio ancho; si mueves posiciones
  desde código, sube `window.__zrVer`.
- Para medir: `python3 -I tools/perf_geo.py 4` (costo por cuadro), `tools/perf_capas.py` (qué capa
  cuesta) y `tools/perf_exp.py` (probar candidatos).

## Rendimiento (v73)

- Los datos se incrustan como `JSON.parse('…')` (lo hace `tools/build.py`); **`emb` es la excepción**
  y sigue siendo literal porque «Guardar y descargar» reescribe ese bloque entre `/*EMB*/` y
  `/*EMB_END*/`.
- `computeAllAffected` y `getSelectedRestrictionMap` están memorizados por firma de la selección;
  si tocas las reglas desde código, sube `RULES_VER` para que olviden lo guardado.
- El arranque va en dos tiempos (`21-init.js`): primero `render()` y después, en el cuadro
  siguiente, `setGeo(...)`. No lo juntes otra vez.
- La línea del tiempo coalesce los pasos con `requestAnimationFrame`; no llames `linIr` en bucle
  desde un evento de entrada.
- Para medir: Playwright con `Emulation.setCPUThrottlingRate` 4x u 8x simula bien un teléfono.

## Cosas que conviene saber

- Los ajustes del usuario viven en `localStorage` y viajan en la versión descargada: reglas
  (`psn_v29_rules`), posiciones (`psn_v30_pos`), calles y edificios (`psn_v31_*`), sugeridas
  (`psn_v68_pref`), apariencia (`psn_v62_ap`), tamaños de la línea (`psn_v55_tam`), pestaña
  (`psn_v48_modo`). Si agregas un ajuste que deba viajar, súmalo a `CKEYS` en `01-datos.js`.
- Varias variables globales se declaran con `let`/`const` cerca del final (por ejemplo `POS`, `AP`,
  `PREFU`). Si una función que corre **al cargar** las usa, hay que protegerla con una variable
  `var` auxiliar (como `PSZ` o `APTAM`) o con `try/catch`: `typeof` no sirve para `let` sin inicializar.
- **Las reglas que manda son las de `data/emb.json`** (clave `psn_v29_rules`), no las de `data/reglas.json`: al abrir, EMB se copia al navegador y el editor las aplica encima. Si cambias reglas en `reglas.json`, cambia también ese bloque y sube `ts` de `emb.json` para que los equipos que ya tenían la copia vieja la reemplacen.
- **Una estancia tiene que durar al menos un paso.** Si `i1<=i0`, el barrido de eventos libera la
  posición antes de ocuparla y queda tomada para siempre: el pico bajaba día a día sin motivo.
- `catOf` devuelve `null` para un modelo desconocido (antes reventaba, y eso tumbaba la
  importación de archivos con tipos que el mapa no conoce).
- Una aeronave que se queda más de 4 h se parquea donde quepa, incluidas la plataforma de carga y
  mantenimiento (quinto parámetro `largo` de `operPsn`). Sin eso el modelo saturaba de noche.
- `renderMap` está envuelto varias veces (ocupación, sectores, E15). Lo que dependa del tamaño o del
  icono de un nodo debe correr **después** de esas envolturas.
- Cuando cambies algo visual, revisa teléfono (390×800), horizontal (880×420) y computador
  (1440×900): `python3 -I tools/test.py --shot` deja capturas en `tools/_shot_*.png`.
- El `CHANGELOG.md` se escribe en español y en la misma frase que entendería el usuario.
