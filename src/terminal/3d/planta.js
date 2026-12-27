/* La Terminal 1 completa y la Terminal 2, en metros reales: u corre a lo largo de los muelles (de noroeste a sureste) y v a lo ancho
   (hacia la calle y el muelle D). El swing gate queda donde siempre, en sus propias coordenadas; X y Z pasan de unas a otras.
   Qué es dato y qué es supuesto:
   - Dato: contorno de T1 y T2 y puertas de embarque (OpenStreetMap / Overture Maps), sitio y eje de cada avión (foto aérea y data/martillos.json),
     sala de cada PSN (data/psn_sala.json), puertas 1 a 9 de T1, qué hay cerca de cada una y número de módulos de migración (fuentes públicas).
   - Supuesto: medidas de los cuartos, número de líneas de revisión y de bandas, y el lugar exacto de cada local. */
export const K=1/1.099,X=u=>(u+396.6)*K,Z=v=>(v+123.3)*K,U=x=>x/K-396.6,V=z=>z/K-123.3;
export const P1=0,E1=4.7,P2=8.7,P3=13.7;
export const NIVEL=y=>y<2.4?'piso 1':y<6.7?'entrepiso':y<11.2?'piso 2':'piso 3';

/* contorno del piso 2, sin el muelle que ya dibuja el swing gate (termina en u = −231,8) */
export const T1=[[-147.6,214.8],[-38.4,213],[-40.2,120.5],[-79.5,120.9],[-79.9,71.6],[-21.8,70.8],[-22.2,55.9],[-22,-22],[-20.4,-26.8],[-17,-33.6],[-11.5,-40.6],[-7.3,-43.9],[-2,-47.1],[1.9,-48.8],[12.2,-49.7],[195.2,-49.7],[195.3,-85],[206.6,-85.1],[206.5,-106.6],[291.6,-107.7],[291.5,-119.2],[318.5,-119.3],[318.5,-75.8],[338.3,-75.9],[338.2,-119.2],[365.3,-119.9],[365.2,-106.5],[463.8,-106.6],[463.8,-119.5],[518.4,-120.9],[518.2,-150],[195,-147.2],[-113,-146.2],[-231.8,-143.2],[-231.8,-105.5],[-179.6,-105.6],[-171.9,-107.4],[-155.1,-104.8],[-151.5,-102.4],[-141.5,-97.7],[-133.4,-92.1],[-125.7,-85.7],[-118.8,-78.1],[-113.9,-70.2],[-110.5,-62.8],[-108.5,-52.7],[-107.2,-34.5],[-108.7,26.1],[-105.2,83.7],[-105.6,101.2],[-106.9,123.7],[-112.9,141.8],[-123,155.5],[-135.3,166.3],[-145.5,171.2],[-159.9,173.5],[-379.9,175.1],[-392.7,176.1],[-399.5,179.3],[-401.9,182.7],[-401.7,214.6]];
/* solo el procesador: piso 1 */
export const T1B=[[-79.9,71.6],[-21.8,70.8],[-22.2,55.9],[-22,-22],[-20.4,-26.8],[-17,-33.6],[-11.5,-40.6],[-7.3,-43.9],[-2,-47.1],[1.9,-48.8],[12.2,-49.7],[195.2,-49.7],[195.2,-147.2],[-113,-146.2],[-133.4,-92.1],[-125.7,-85.7],[-118.8,-78.1],[-113.9,-70.2],[-110.5,-62.8],[-108.5,-52.7],[-107.2,-34.5],[-108.7,26.1],[-106,71.6]];
export const T2=[[829.4,-63.4],[1066.1,-64.3],[1066.4,-111.2],[829.5,-111.2]];

/* puertas de la calle: n, u, v, hacia dónde se entra (dv o du), qué queda cerca. Son las mismas en el piso 1 y en el 2 */
export const PUERTAS=[
  {n:1,u:160,v:-49.7,e:'v',c:'aerolíneas internacionales y oratorio'},{n:2,u:125.7,v:-49.7,e:'v',c:'check-in de Wingo'},{n:3,u:89.6,v:-49.7,e:'v',c:'aerolíneas internacionales'},
  {n:4,u:43.6,v:-49.7,e:'v',c:'aerolíneas internacionales'},{n:5,u:1.9,v:-48.8,e:'v',c:'punto de información'},{n:6,u:-17,v:-33.6,e:'v',c:'punto de información'},
  {n:7,u:-22.1,v:9.7,e:'u',c:'check-in de LATAM'},{n:8,u:-22.1,v:20,e:'u',c:'check-in de Avianca'},{n:9,u:-22.2,v:54.5,e:'u',c:'Avianca nacional y muelle D'}];
export const PUERTAS2=[{n:1,u:858,v:-64,e:'v',c:'check-in de Clic'},{n:2,u:905,v:-64,e:'v',c:'información'},{n:3,u:950,v:-64,e:'v',c:'check-in de JetSMART y SATENA'},{n:4,u:1010,v:-64,e:'v',c:'plazoleta de comidas'}];

/* sitio de cada avión: punta de la nariz (u, v), rumbo en grados y puerta delantera (u, v), para un A320 */
export const SITIO={'11':[-141.5,-57.4,269.3,-143.5,-52.4],'12':[-181.9,-66.1,269.8,-183.9,-61],'13':[-222.6,-62.9,269.3,-224.5,-57.9],'26':[-337.5,-169.8,89.6,-335.5,-174.8],'28':[-228.8,-168.5,69.9,-228.7,-173.9],'29':[-220.8,-172.8,89.6,-218.8,-177.8],'30':[-206.5,-211.6,89.6,-204.6,-216.6],'31':[-155.4,-168.6,81.8,-154.1,-173.9],'32':[-148.2,-171.4,89.5,-146.3,-176.4],'33':[-122.5,-212.4,89.5,-120.6,-217.4],'34':[-81.4,-180.7,89.4,-79.5,-185.7],'35':[-79.3,-171.6,95.4,-76.8,-176.4],'36':[-9.8,-162.7,69.4,-9.7,-168.1],'37':[-7.8,-170.1,89.5,-5.9,-175.1],'38':[-5.5,-176.2,95.5,-3,-181],'39':[13.3,-193.2,87.3,15,-198.3],'40':[69,-168.4,78.1,69.9,-173.7],'41':[72.7,-168.7,89.4,74.6,-173.7],'42':[97.7,-213.5,89.2,99.7,-218.5],'43':[138.9,-185.8,89.4,140.9,-190.8],'45':[198.6,-185.1,89.6,200.5,-190.1],'47':[258.6,-186.6,89.6,260.5,-191.6],'48':[304.7,-171.4,82.6,306,-176.6],'49':[318.7,-178.5,89.5,320.6,-183.5],'50':[340.9,-208.6,89.5,342.9,-213.6],'51':[393.8,-168.7,89.2,395.8,-173.8],'52':[408.6,-168.8,89.3,410.5,-173.8],'53':[431.2,-197.4,96.6,433.7,-202.1],'54':[474.7,-165.7,89.4,476.6,-170.7],'55':[476.9,-179.5,114.2,480.8,-183.3],'56':[512.1,-198.4,96.6,514.7,-203.1],'71':[-178.3,133.2,99.6,-175.5,128.6],'72':[-220.3,139.4,99.5,-217.5,134.8],'73':[-260.2,132.6,99.6,-257.4,128],'74':[-303.1,138.8,100.5,-300.2,134.3],'75':[-355.2,140.6,84.7,-353.7,135.4],'76':[-408.1,145,58.5,-409,139.7],'77':[-454.3,170.3,25.9,-457.9,166.3],'78':[-427.8,192,359.7,-432.8,190],'79':[-440.2,202.5,355.6,-445.3,200.9],'80':[-431.7,246.1,355.2,-436.9,244.5],'81':[-428,247.8,338.8,-433.3,247.8],'82':[-424,268.8,313.6,-428.9,271],'83':[-372.6,256.2,299.4,-376.8,259.6],'84':[-339.2,252.2,269.6,-341.2,257.2],'85':[-298.7,251.9,269.6,-300.7,256.9],'86':[-258.6,253.8,269,-260.5,258.9],'87':[-217.8,253.5,269.5,-219.7,258.5],'88':[-177.2,252.6,269.6,-179.2,257.7],'89':[-136.8,251.4,269.4,-138.8,256.4]};
/* Terminal 2: centro del avión y rumbo */
export const SITIO2={F1:[1025,-296,0],F2:[1025,-256,0],F3:[1025,-215,0],F4:[1026,-175,0],F5:[1031,-138,0],F6:[928,-141,180],F7:[928,-182,180],F8:[928,-222,180],F9:[928,-263,180],F10:[926,-305,180]};

/* Nodos de embarque: cada uno es una puerta de la fachada, con su puente. s = hacia dónde sale (−1 = v menor, 1 = v mayor, 0 = punta del muelle),
   b = borde de la fachada, d = hacia dónde corre la rampa, p = PSN que atiende. Las del swing gate (15 a 27) no van aquí. */
export const NODOS=[
  {k:'C1',u:-157,b:-104.9,s:1,d:-1,p:['11']},{k:'C2',u:-190,b:-105.6,s:1,d:-1,p:['12']},{k:'C3',u:-222,b:-105.5,s:1,d:-1,p:['13']},
  {k:'B2',u:-188,b:-144.3,s:-1,d:-1,p:['28','29','30']},{k:'B1',u:-120,b:-146.1,s:-1,d:-1,p:['31','32','33']},
  {k:'A1',u:-54.2,b:-146.4,s:-1,d:-1,p:['34','35']},{k:'A2',u:27.8,b:-146.7,s:-1,d:-1,p:['36','37','38','39']},{k:'A4',u:106,b:-146.9,s:-1,d:-1,p:['40','41','42']},{k:'A5',u:162,b:-147.1,s:-1,d:-1,p:['43']},
  {k:'A6',u:220,b:-147.4,s:-1,d:-1,p:['44','45','46']},{k:'A8',u:281.9,b:-147.9,s:-1,d:-1,p:['47']},{k:'A10',u:341,b:-148.4,s:-1,d:-1,p:['48','49','50']},{k:'A11',u:440,b:-149.3,s:-1,d:-1,p:['51','52','53']},{k:'A13',u:508,b:-149.9,s:-1,d:-1,p:['54','55','56']},
  {k:'D1',u:-163,b:173.5,s:-1,d:-1,p:['71']},{k:'D3',u:-203,b:173.8,s:-1,d:-1,p:['72']},{k:'D5',u:-243.4,b:174.1,s:-1,d:-1,p:['73']},{k:'D9',u:-285.4,b:174.4,s:-1,d:-1,p:['74']},{k:'D11',u:-327.2,b:174.7,s:-1,d:-1,p:['75']},{k:'D13',u:-375.2,b:175.1,s:-1,d:1,p:['76']},
  {k:'D2',u:-157.5,b:214.8,s:1,d:-1,p:['89']},{k:'D4',u:-194.7,b:214.7,s:1,d:-1,p:['88']},{k:'D8',u:-243.1,b:214.7,s:1,d:-1,p:['87']},{k:'D10',u:-284.9,b:214.7,s:1,d:-1,p:['86']},{k:'D12',u:-327,b:214.6,s:1,d:-1,p:['85']},{k:'D14',u:-364,b:214.6,s:1,d:-1,p:['84','83']},
  {k:'D15C',u:-401.8,b:-401.8,v:189,s:0,p:['77','78','79']},{k:'D15B',u:-401.8,b:-401.8,v:204,s:0,p:['80','81','82']}];
export const PIER={C:'C',B:'B',A:'A',D:'D'};
/* sala de los puestos que la tabla de salas no nombra: la del mismo nodo */
export const nodoDe=p=>NODOS.find(n=>n.p.includes(p));
/* puertas de T2: por la calle de cada brazo, a nivel de plataforma */
export const NODOS2=Object.entries(SITIO2).map(([p,[u,v,h]],i)=>({k:i<5?'G'+(i+1):'H'+(i-4),p:[p],f:p,brazo:i<5?2:1,lado:i===9?-1:i<5?-1:1,u:i<5?1050:i===9?886:904,v:i>=8?-250:v}));

/* locales: [u0,u1,v0,v1,frente (hacia dónde mira: 'v+','v-','u+','u-'),tipo,nombre]. Nombres y sector de fuentes públicas; tamaño y orden, supuestos */
export const LOCALES2=[
  /* hall público, contra el muro del fondo */
  [-18,-4,-90,-84,'v+','banco','Cambio de divisas'],[0,14,-90,-83,'v+','cafe','Juan Valdez Café'],[16,34,-90,-83,'v+','grande','Tiendas y librería'],[36,54,-90,-83,'v+','cafe','Oma'],[112,128,-90,-83,'v+','grande','Farmatodo'],[130,142,-90,-83,'v+','cafe','Dunkin’'],[146,160,-90,-83,'v+','banco','Bancos y seguros'],
  [-58,-46,-98,-91,'v+','cafe','Café del hall'],[-44,-32,-98,-91,'v+','grande','Artesanías de Colombia'],
  /* sala azul, muelle B, muelle A */
  [40,100,-134.5,-123.5,'v+','duty','Duty Free'],
  [-100,-84,-126,-119.6,'v-','cafe','Kokoriko'],[-82,-66,-126,-119.6,'v-','cafe','Presto'],[-140,-124,-126,-119.6,'v-','cafe','Burger King'],[-170,-150,-126,-119.6,'v-','grande','Tienda de viaje'],[-60,-46,-126,-122.4,'v-','joyas','Joyería'],[-20,-4,-126,-122.4,'v-','joyas','Relojes'],
  [207,222,-117,-107.8,'v-','cafe','Popsy'],[232,252,-117,-108.2,'v-','grande','Carolina Herrera'],[256,268,-117,-108.4,'v-','cafe','Juan Valdez Café'],[272,290,-117,-108.6,'v-','grande','Duty Free A'],[376,390,-117,-107.4,'v-','cafe','Burger Joint'],[394,410,-117,-107.4,'v-','cafe','Zona R'],[414,428,-117,-107.4,'v-','cafe','Amazonia Café'],[450,463,-117,-107.4,'v-','cafe','Cumbia House'],
  /* muelle C, antes del swing gate */
  [-132,-120,-104.6,-98.6,'v-','cafe','Kokoriko C'],
  /* bloque D */
  [-52,-40.6,126,136,'u-','cafe','Subway'],[-52,-40.6,137,148,'u-','cafe','Archies'],[-52,-39.8,149,160,'u-','cafe','Juan Valdez Café'],[-52,-39.6,161,170,'u-','cafe','Starbucks'],[-52,-39.4,171,182,'u-','farma','Droguería Colsubsidio'],[-100,-88,203,213.4,'v-','cafe','Irish Pub'],[-122,-108,203,213.6,'v-','cafe','Dogger'],
  [-232,-218,192,199,'v-','cafe','Oma'],[-216,-206,192,199,'v+','grande','Tienda de viaje'],[-274,-262,192,199,'v-','cafe','Crepes & Waffles'],[-316,-302,192,199,'v-','cafe','Katios'],[-350,-338,192,199,'v+','cafe','Vista Corona']];
export const LOCALES3=[[-104,-96,-30,-20,'u+','cafe',"McDonald’s"],[-104,-96,-19,-9,'u+','cafe','El Corral'],[-104,-96,-8,2,'u+','cafe','Frisby'],[-104,-96,3,13,'u+','cafe','Typykos'],[-104,-96,14,24,'u+','cafe','Leños y Carbón'],[-104,-96,25,35,'u+','cafe','Kokoriko'],[-104,-96,36,46,'u+','cafe','Presto']];
export const LOCALES_1=[[60,74,-66,-59,'v+','banco','Cambio de divisas'],[78,90,-66,-59,'v+','cafe','Café de llegadas'],[94,108,-66,-59,'v+','banco','Alquiler de carros'],[112,126,-66,-59,'v+','grande','SIM y viajes'],[-46,-39,28,40,'u+','cafe','Café de llegadas'],[-46,-39,42,54,'u+','banco','Alquiler de carros']];

/* baños: [piso, u0, u1, v0, v1, frente, nombre] */
export const BANOS_T=[[2,166,184,-90,-81,'v+','Baños del hall internacional'],[2,-84,-75,-34,-16,'u+','Baños del hall nacional'],[2,-40,-24,-126,-122.4,'v-','Baños de la sala azul'],[2,-196,-180,-126,-119.6,'v-','Baños del muelle B'],[2,296,312,-126,-119.8,'v-','Baños del muelle A'],[2,432,448,-117,-107.4,'v-','Baños del muelle A, A11'],[2,-72,-58,203,213.2,'v-','Baños del muelle D'],[2,-256,-240,192,199,'v+','Baños del muelle D, D5'],[2,-298,-288,192,199,'v+','Baños del muelle D, D9'],
  [1,130,146,-66,-59,'v+','Baños de llegadas'],[1,-46,-39,-14,-2,'u+','Baños de llegadas nacionales'],[1,152,168,-112,-104,'v+','Baños de reclamo internacional'],[1,-104,-97,40,54,'u+','Baños de reclamo nacional'],[4,836,852,-104,-97,'v+','Baños de la Terminal 2']];
/* otros lugares a los que se puede pedir ruta: [grupo, nombre, u, v, y] */
export const SITIOS=[
  ['Servicios','Punto de información',-6.5,-60,P2],['Servicios','Oratorio',188,-58,P2],['Servicios','Cajeros automáticos, hall internacional',179,-79,P2],['Servicios','Cajeros automáticos, hall nacional',-60,64,P2],['Servicios','Sanidad y vacunación',182,-62,P1],['Servicios','Objetos perdidos',172,-62,P1],['Servicios','Guardaequipaje',-36,62,P1],
  ['Comida','Plazoleta de comidas, piso 3',-82,8,P3],['Comida','Comidas de la sala azul',-84,-128,P2],['Comida','Comidas del muelle D',-58,150,P2],
  ['Salas VIP','El Dorado Lounge',304,-128.5,P2],['Salas VIP','Copa Club',243,-120,P2],['Salas VIP','LATAM y Avianca, piso 3 del muelle A',200,-121,P2],['Salas VIP','Centurion Lounge',168,-124.5,P2],['Salas VIP','Avianca nacional',-126,166,P2],['Salas VIP','Amex, muelle D',-358,195.5,P2],
  ['Salir','Taxis, puerta 5',4,-44,P1],['Salir','Bus a la Terminal 2',152,-45,P1],['Salir','Buses y TransMilenio, puerta 4',43.6,-45,P1]];
