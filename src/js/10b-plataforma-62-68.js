/* ===================== v150 / v173: PLATAFORMA 62 A 68 TERMINADA =====================
   La foto aérea de 2025 (IDECA) se tomó cuando esa plataforma, junto a Puente Aéreo, estaba en obra.  Encima va la plataforma
   terminada, en dos partes:
   - el PISO (simulacion/piso/z60*.webp): las losas de la misma foto, que ya estaban fundidas, sin la maquinaria, y con la misma
     textura donde todavía había tierra (tools/pintura/z60.py);
   - la PINTURA: ejes, límites, barras y números, trazados con el plano oficial de la AIP (AD 2 SKBO, plano de
     estacionamiento y atraque T1, AIRAC 9 jul 2026).  El eje punteado de la vía al oriente de la 65 a la 68 es supuesto.
   La imagen de Google solo se miró para comparar: sus condiciones no dejan copiarla ni calcarla.
   La Simulación 3D y el piso limpio llevan lo mismo ya pegado en sus cuadros (si cambias la pintura, corre z60.py otra vez).
   Las medidas están en puntos del plano (≈1 m), con el norte del plano hacia arriba; la matriz MZ las lleva al mapa
   (ajuste con las marcas pintadas de las PSN 60 y 61 y las coordenadas publicadas: error de 1,2 m o menos).
   Se apaga en Capas con «Plataforma 62–68 terminada» (LAY.obra).  Va sin animaciones ni filtros. */
const OBRA={
  MZ:[1.62086,1.20975,-1.20975,1.62086,5271.970,4448.164],
  /* del plano al mapa; por dónde se llega a cada puesto: carril que sale de la C (AIP), eje de cada puesto y barra donde
     para el tren de nariz [y del eje, x de la barra] */
  punto(x,y){const m=this.MZ;return[m[0]*x+m[2]*-y+m[4],m[1]*x+m[3]*-y+m[5]];},
  NUE:{'62':[784,1367],'63':[743.6,1367],'64':[703.5,1367],'65':[708.5,1490.5],'66':[753.2,1491.7],'67':[797.8,1491.7],'68':[852.5,1491.7]},
  carril(id){const n=this.NUE[id];if(!n)return null;return(id==='68'?[[1340,848.7],[1400,848.7],[1415,850],[1441,852.5],[1475,852.5]]:[[1340,848.7],[1398,848.7],[1410,846],[1420,840],[1427,830],[1429,818],[1429,n[0]]]).map(p=>this.punto(...p));},
 caja:[8090,4600,800,720],
  /* AXES: amarillo; ROJ: límites de los puestos; BLA: vías de vehículos.  y hacia abajo = −Y del plano */
  dibujo(tipo,solo){ /* solo = nada más la pintura */
    const T=FOTO.TONO[tipo],c=(r,g,b)=>'rgb('+[r,g,b].map(v=>T?Math.round(255*Math.pow(Math.max(0,Math.min(1,(v-T[1])/(T[2]-T[1]))),1/T[0])):v).join(',')+')';
    const LOSA=c(158,158,159),AMA=c(190,142,28),ROJ=c(150,52,54),BLA=c(196,196,198),NEG=c(34,33,32),ASF=c(78,78,80);
    const d=(p,o)=>'<path d="'+p+'" '+o+'/>',lin=(s,w,x='')=>'fill="none" stroke="'+s+'" stroke-width="'+w+'" '+x;
    const P=a=>'M'+a.map(p=>p[0]+' '+-p[1]).join('L'),Z=a=>P(a)+'Z';
    let h='';
    /* piso */
    const piso=Z([[1334,860.5],[1395,860.5],[1395,878.5],[1503,881.5],[1524,881.5],[1524,861.5],[1514,861.5],[1514,812],[1511.3,812],[1511.3,727],[1504.7,727],[1504.7,668],[1326,668],[1326,706],[1334,714]]);
    h+=d(Z([[1330,669],[1398,669],[1398,626],[1352,626],[1344,637],[1343,648],[1331,656]]),'fill="'+ASF+'"');
    h+=d(piso,'fill="'+LOSA+'"');
    h+='<image href="'+PISO.BASE+'z60'+({a25c:'c',a25m:'m'}[tipo]||'')+'.webp?v='+PISO.D.v+'" x="1290" y="-910" width="260" height="320" preserveAspectRatio="none"/>';if(solo)h='';
    /* vías de vehículos: bordes y eje punteado */
    h+=d('M1338 -825V-797M1338 -722V-720Q1338 -690 1346 -684Q1352 -678 1361 -678H1504M1349 -793V-692M1346 -668H1504M1326 -706Q1333 -700 1333 -690Q1334 -674 1346 -668'+
      'M1406.5 -697V-800L1405 -804L1394 -818L1377 -825H1338M1402 -800V-692M1402 -800L1391 -814L1376 -820.5H1362M1452 -880V-697M1509.5 -861V-727L1504.5 -716V-686',lin(BLA,.3));
    h+=d('M1343.7 -818V-797M1343.7 -722V-690Q1344 -673 1360 -673H1504M1404.2 -690V-800M1454.2 -686V-874M1514.6 -860V-728L1509.2 -716V-690Q1509 -673 1500 -673',lin(BLA,.25,'stroke-dasharray="3 3"'));
    h+='<circle cx="1352" cy="-811" r="6" '+lin(BLA,.3)+'/>';
    /* límites rojos de los puestos */
    const R=[
      'M1349 -793V-692Q1351 -681 1361 -681H1391Q1402 -681 1402 -692V-800L1398 -806H1374L1362 -793H1349',
      Z([[1349,774],[1362,774],[1372,764],[1362,753],[1349,753]]),Z([[1349,734],[1362,734],[1372,723.5],[1362,713],[1349,713]]),P([[1349,694],[1362,694],[1374.5,681]]),
      'M1406.5 -800V-697Q1406.5 -681 1420 -681H1440Q1452 -681 1452 -697V-836',
      'M1467 -686H1494Q1504.5 -686 1504.5 -697V-716L1509.5 -743.7V-864Q1509.5 -875 1499 -875H1467Q1456.5 -875 1456.5 -864V-697Q1456.5 -686 1467 -686',
      P([[1509.5,863],[1497,862],[1484,875]]),P([[1509.5,843],[1497,843],[1486,832],[1456.5,832]]),P([[1456.5,820],[1484,820],[1497,807.5],[1509.5,807.5]]),
      P([[1509.5,788],[1497,788],[1484,775.5],[1497,763],[1509.5,763]]),'M1484 -775.5H1456.5',P([[1509.5,743.7],[1497,743.7],[1484,731],[1497,718],[1504.5,718]]),'M1484 -731H1456.5',P([[1504.5,699],[1497,699],[1484,686]])];
    h+=d(R.join(''),lin(ROJ,.32));
    const ray=(x0,x1,y0,y1)=>{let p='M'+x0+' '+-y0+'H'+x1+'V'+-y1+'H'+x0+'Z';for(let x=x0;x<x1-2;x+=2.6)p+='M'+x+' '+-y0+'L'+Math.min(x1,x+(y1-y0)*.6)+' '+-y1;return p;};
    h+=d(ray(1373,1402,761.5,766)+ray(1373,1402,721.5,726)+ray(1456.5,1508,826,832),lin(ROJ,.28));
    /* pasos peatonales */
    let z='';for(let i=0;i<5;i++)z+='M1373.5 '+-(669.6+i*1.9)+'h4M1481 '+-(669.6+i*1.9)+'h4';h+=d(z,lin(BLA,.8));
    /* ejes de rodaje y de cada puesto, con borde oscuro para que se lean */
    const IZ=[['62',784],['63',743.6],['64',703.5]],DE=[['68',852.5,1509,1447],['67',797.8,1509,1429],['66',753.2,1509,1429],['65',708.5,1504,1429]];
    let e='M1326 -848.7H1400Q1429 -848.7 1429 -820V-703.5M1400 -848.7L1415 -850Q1430 -852.5 1441 -852.5H1509M1429 -836Q1430 -852.5 1447 -852.5';
    for(const [,y] of IZ)e+='M1429 '+-y+'H1349';for(const [,y,b] of DE.slice(1))e+='M1429 '+-y+'H'+b;
    h+=d(e,lin(NEG,.62,'opacity=".55"'))+d(e,lin(AMA,.34));
    let b='';const bar=(x,y,m)=>{b+='M'+x+' '+-(y-m)+'V'+-(y+m);};
    for(const [,y] of IZ){bar(1363,y,4.5);bar(1367,y,6);bar(1369.5,y,6);}
    for(const [n,y] of DE)n==='65'?(bar(1487,y,6),bar(1490.5,y,6)):(bar(1489,y,6),bar(1491.7,y,6),bar(1495.7,y,4.5));
    h+=d(b,lin(NEG,.8,'opacity=".6"'))+d(b,lin(AMA,.4));
    /* número de cada puesto, leído desde la cabina al entrar */
    const caja=(x,y,t,g)=>'<g transform="translate('+x+' '+-y+') rotate('+g+')"><rect x="-2" y="-2" width="4" height="4" fill="'+AMA+'" stroke="'+NEG+'" stroke-width=".35"/><text y="1.15" text-anchor="middle" style="font:800 3.1px Arial,sans-serif;fill:'+NEG+';stroke:none">'+t+'</text></g>';
    for(const [t,y] of IZ)h+=caja(1423.5,y,t,-90);for(const [t,y] of DE)h+=t==='68'?caja(1415.3,850.1,t,86):caja(1434.5,y,t,90);
    return h;
  }
};
/* pone o quita el dibujo sobre la capa de la foto; lo llama doTiles */
function obraPon(){
  const G=$('tileLayer'),v=G.querySelector('.obra60'),va=(esAerea()&&PR.bg!=='pl'||PR.bg==='sat')&&LAY.obra!==false&&!!window.__geoOn;
  if(v&&va&&v.dataset.t===PR.bg)return;
  if(v)v.remove();if(!va)return;
  const [x,y,w,h]=OBRA.caja,ae=esAerea(),ox=(ae?PR.ax:PR.dx)*SC,oy=-(ae?PR.ay:PR.dy)*SC,s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('class','obra60');s.setAttribute('viewBox',[x,y,w,h].join(' '));s.setAttribute('width',w);s.setAttribute('height',h);s.dataset.t=PR.bg;
  s.style.cssText='position:absolute;z-index:2;left:'+(x+ox)+'px;top:'+(y+oy)+'px;width:'+w+'px;height:'+h+'px';
  s.innerHTML='<g transform="matrix('+OBRA.MZ.join(' ')+')">'+OBRA.dibujo(PR.bg)+'</g>';
  G.append(s);
}
