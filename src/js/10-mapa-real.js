/* ===================== v29: MAPA REAL ===================== */
const GEO=/*@geo_mapa@*/;
const SC=GEO.S,CIRC=40075016.686;
window.__lay={};
const LAY={rw:true,twy:true,ap:true,bld:true,ocu:true,spot:false,pos:true,lbl:true,lines:true,pills:true,fluido:true,cache:true,limpia:true,pre:true,obra:true};
window.__lay=LAY;
const PKEY='psn_v29_prefs',TWKEY='psn_v29_twy';
const PR={geo:true,bg:'sat',op:100,dx:0,dy:0,ax:0,ay:0};
try{const s=JSON.parse(localStorage.getItem(PKEY)||'{}');Object.assign(PR,s);if(s.lay)Object.assign(LAY,s.lay);}catch(e){}
/* v143: el fondo (foto satelital o calles) arranca SIEMPRE apagado, para no descargar nada al abrir.
   PR.tipo guarda cuál se eligió la última vez; PR.bg es lo que se ve ahora ('none' = sin fondo).
   El botón #bgFab (en la barra de botones, solo en el mapa real) lo prende y lo apaga. */
/* v149: fondos.  Las tres vistas «Aérea 2025» son la misma ortofoto oficial de Bogotá (IDECA, 5 cm por píxel,
   CC BY 4.0, tomada con cielo nublado: casi sin sombras).  El servidor entrega cada cuadro ya aclarado o con más
   contraste (regla `regla`), igual para todos los cuadros, así no se notan las uniones.  `z` = acercamiento máximo.
   La esquina noroccidental no entró en el vuelo: ahí se completa con Esri (FOTO.HUECO).
   v150: direcciones, zona del aeropuerto y descarga por adelantado viven en src/foto.js. */
const AEREA_CRED='Ortoimagen Bogotá 2025 © SDP / IDECA – UAECD, CC BY 4.0';
const FONDOS={
  /* v171: la foto de la Simulación 3D, sin los aviones que había ese día (10c-piso-limpio.js) */
  pl:{nom:'piso limpio',ic:'📷',z:21,aerea:true,cred:AEREA_CRED+' (sin los aviones de ese día) · esquina NO: dibujo',
    nota:'La foto de 2025 sin los aviones que había ese día, la misma de la Simulación 3D. Pesa mucho menos que las otras.'},
  a25c:{nom:'aérea 2025 clara',ic:'📷',z:21,aerea:true,cred:AEREA_CRED+' (aclarada) · esquina NO: Esri',
    nota:'La más limpia: 5 cm por píxel, casi sin sombras y aclarada. Tomada en 2025.'},
  a25:{nom:'aérea 2025 natural',ic:'📷',z:21,aerea:true,cred:AEREA_CRED+' · esquina NO: Esri',
    nota:'La misma foto de 2025 (5 cm por píxel) con sus colores originales.'},
  a25m:{nom:'aérea 2025 marcas',ic:'📷',z:21,aerea:true,cred:AEREA_CRED+' (más contraste) · esquina NO: Esri',
    nota:'La misma foto de 2025 con más contraste: resaltan los números de PSN, los spots y las líneas pintadas.'},
  sat:{nom:'foto satelital',ic:'🛰',z:18,cred:'Imágenes © Esri, Maxar, Earthstar Geographics',nota:'Satélite de Esri: menos detalle de cerca y más antiguo.'},
  osm:{nom:'calles',ic:'🗺',z:18,cred:'© colaboradores de OpenStreetMap',nota:'Mapa de calles de OpenStreetMap.'}};
const esAerea=()=>!!(FONDOS[PR.bg]&&FONDOS[PR.bg].aerea);
/* la primera vez con v149 el botón pasa a la aérea clara; después manda lo que elija el usuario */
if(!PR.v149||!FONDOS[PR.tipo])PR.tipo='a25c';
/* v171: Tiempo real arranca en el mapa real con el piso limpio ya puesto (270 KB; el detalle se pide al acercarse).
   Lo que se cambie ahí (esquema, otro fondo o sin fondo) se recuerda en psn_v171_vivo. */
/* v186: Restricciones también, con su propia clave */
const VREALK={vivo:'psn_v171_vivo',restr:'psn_v186_restr'}[PAGINA]||null,VREAL={geo:true,bg:'pl'};if(VREALK)try{Object.assign(VREAL,JSON.parse(localStorage.getItem(VREALK)||'{}'));}catch(e){}
const vrealGuarda=()=>{if(VREALK&&VREAL.ya)try{localStorage.setItem(VREALK,JSON.stringify({geo:!!window.__geoOn,bg:PR.bg}));}catch(e){}};
PR.v149=1;PR.bg=VREALK&&(VREAL.bg==='none'||FONDOS[VREAL.bg])?VREAL.bg:'none';if(PR.bg!=='none')PR.tipo=PR.bg;
const savePR=()=>{try{localStorage.setItem(PKEY,JSON.stringify({geo:!!window.__geoOn,tipo:PR.tipo,op:PR.op,dx:PR.dx,dy:PR.dy,ax:PR.ax,ay:PR.ay,v149:1,lay:LAY}));}catch(e){}vrealGuarda();};
const DEFV=GEO.netv||1;
let TAXI=JSON.parse(JSON.stringify(GEO.taxi)),BLDG=JSON.parse(JSON.stringify(GEO.blds||[]));
window.__netUpd=0;
function loadShapes(key,def){
  try{
    const raw=localStorage.getItem(key);if(!raw)return JSON.parse(JSON.stringify(def));
    const s=JSON.parse(raw);
    const items=Array.isArray(s)?s:(s&&Array.isArray(s.items)?s.items:null);
    const v=Array.isArray(s)?0:(s&&s.v)||0;
    if(!items||!items.length)return JSON.parse(JSON.stringify(def));
    if(v!==DEFV){
      try{localStorage.setItem(key+'_prev',raw);}catch(e){}
      window.__netUpd++;
      return JSON.parse(JSON.stringify(def));
    }
    return items.filter(x=>x&&Array.isArray(x.pts));
  }catch(e){return JSON.parse(JSON.stringify(def));}
}
TAXI=loadShapes('psn_v31_twy',GEO.taxi);
BLDG=loadShapes('psn_v31_blds',GEO.blds||[]);
const saveShapes=(key,arr)=>{try{localStorage.setItem(key,JSON.stringify({v:DEFV,items:arr}));__touch();}catch(e){toast('No se pudo guardar en este navegador.',true);}};
const saveTwy=()=>saveShapes('psn_v31_twy',TAXI);
const saveBld=()=>saveShapes('psn_v31_blds',BLDG);
const ll2w=(lat,lon)=>({x:((lon-GEO.lon0)*GEO.KX-GEO.EMIN)*SC,y:(GEO.NMAX-(lat-GEO.lat0)*GEO.KY)*SC});
const w2ll=(x,y)=>({lat:GEO.lat0+(GEO.NMAX-y/SC)/GEO.KY,lon:GEO.lon0+(x/SC+GEO.EMIN)/GEO.KX});

const GZ={
  norte:id=>/^\d+$/.test(id)&&+id>=11&&+id<=24,
  espin_norte:id=>/^\d+$/.test(id)&&+id>=26&&+id<=61,
  rem_norte:id=>/^\d+$/.test(id)&&+id>=62&&+id<=68,
  sur:id=>/^\d+$/.test(id)&&+id>=71&&+id<=89,
  rem_sur:id=>/^\d+$/.test(id)&&+id>=101&&+id<=107,
  t2:id=>/^F\d+$/.test(id),
  carga:id=>/^E/.test(id),
  manto:id=>/^G[2-9]$/.test(id),
  recinto:id=>id==='G1'
};
function geoZoneRect(key){
  const f=GZ[key];if(!f)return null;
  let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
  for(const id of IDS){if(!L[id]||!f(id))continue;x1=Math.min(x1,L[id].x);x2=Math.max(x2,L[id].x);y1=Math.min(y1,L[id].y);y2=Math.max(y2,L[id].y);}
  if(x1>x2)return null;const pad=110;
  return{x:x1-pad,y:y1-pad,w:x2-x1+2*pad,h:y2-y1+2*pad};
}
function zrect(key){return window.__geoOn?geoZoneRect(key):ZONES.find(z=>z.key===key);}

/* ---- capas vectoriales ---- */
const APR={},APS={};window.__apr=APR;window.__aps=APS;
let geoBuilt=false;
function buildGeo(){
  if(geoBuilt)return;geoBuilt=true;
  const ga=$('g-apron');
  for(const id of IDS){const p=GEO.pos[id];if(!p||/^E15[A-D]$/.test(id))continue;
    APR[id]=S('circle',{cx:p.x,cy:p.y,r:38*SC,class:/^E/.test(id)?'ap-c':isRemotePos(id)?'ap-r':'ap-t'},ga);
    APS[id]=S('circle',{cx:p.x,cy:p.y,r:44*SC,class:'ap-sel',style:'display:none'},$('g-apsel'));}
  const gr=$('g-rw');
  for(const [a,b,nm] of [['14L','32R','PISTA 14L / 32R'],['14R','32L','PISTA 14R / 32L']]){
    const A=GEO.rw[a],B=GEO.rw[b];
    S('line',{x1:A[0],y1:A[1],x2:B[0],y2:B[1],class:'rw-body','stroke-width':45*SC},gr);
    S('line',{x1:A[0],y1:A[1],x2:B[0],y2:B[1],class:'rw-cl'},gr);
    const ang=Math.atan2(B[1]-A[1],B[0]-A[0]),ux=Math.cos(ang),uy=Math.sin(ang),deg=ang*180/Math.PI;
    const lab=(P,txt,sgn)=>{const x=P[0]+ux*sgn*190,y=P[1]+uy*sgn*190;
      const tt=S('text',{x,y,class:'rw-num',transform:`rotate(${deg+(sgn<0?180:0)} ${x} ${y})`},gr);tt.textContent=txt;};
    lab(A,a,1);lab(B,b,-1);
    const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
    const nt=S('text',{x:mx,y:my-70,class:'rw-name',transform:`rotate(${deg} ${mx} ${my-70})`},gr);nt.textContent=nm+' · 3.800 m';
  }
  const gs=$('g-spot');
  for(const s of GEO.spots){
    S('path',{d:'M0 -12 L12 0 L0 12 L-12 0 Z',transform:`translate(${s.x} ${s.y})`,class:'spot-d'},gs);
    const tt=S('text',{x:s.x,y:s.y-20,class:'spot-t'},gs);tt.textContent='SPOT '+s.id;
  }
  const nl=document.createElementNS(NS,'g');
  for(const id of IDS){if(!nodes[id]||!GEO.pos[id]||!GEO.pos[id].est)continue;
    const tt=S('text',{class:'estlb',y:nodes[id].s/2+(nodes[id].isRem?41:29)},nodes[id].g);tt.textContent='ubic. aprox.';}
  drawTwy();drawBld();
}
function drawTwy(){
  const g=$('g-twy');g.replaceChildren();
  for(const tw of TAXI){
    if(!tw.pts||tw.pts.length<2)continue;
    const d=tw.pts.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ');
    const sel=FE.kind==='twy'&&TAXI[FE.idx]===tw;
    S('path',{d,class:'twy-body'+(sel?' tsel':''),'stroke-width':(tw.w||23)*SC},g);
    S('path',{d,class:'twy-cl'},g);
    if(tw.pts.length>=2&&tw.name&&!/^Plataforma \d+$/.test(tw.name)){
      const a=tw.pts[0],b=tw.pts[tw.pts.length-1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
      const tt=S('text',{x:mx,y:my-((tw.w||23)*SC)/2-14,class:'twy-name',transform:`rotate(${ang} ${mx} ${my-((tw.w||23)*SC)/2-14})`},g);tt.textContent=tw.name||'';
    }
  }
}
let twyEdit=null;
function renderTwyEdit(){
  const g=$('g-twyedit');g.replaceChildren();
  if(twyEdit==null||!TAXI[twyEdit]||!window.__geoOn)return;
  const tw=TAXI[twyEdit],r=15/cam.k;
  const startDrag=(i,ev)=>{
    const mv=e=>{tw.pts[i]=[Math.round(cam.cx+(e.clientX-vw()/2)/cam.k),Math.round(cam.cy+(e.clientY-vh()/2)/cam.k)];drawTwy();renderTwyEdit();};
    const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);saveTwy();};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);
  };
  for(let i=0;i<tw.pts.length-1;i++){
    const mx=(tw.pts[i][0]+tw.pts[i+1][0])/2,my=(tw.pts[i][1]+tw.pts[i+1][1])/2;
    const m=S('circle',{cx:mx,cy:my,r:r*.65,class:'th-mid'},g);
    m.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();tw.pts.splice(i+1,0,[Math.round(mx),Math.round(my)]);startDrag(i+1,e);});
  }
  tw.pts.forEach((p,i)=>{
    const c=S('circle',{cx:p[0],cy:p[1],r,class:'th-pt'},g);
    c.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();startDrag(i,e);});
    c.addEventListener('dblclick',()=>{if(tw.pts.length>2){tw.pts.splice(i,1);saveTwy();drawTwy();renderTwyEdit();}});
  });
}
function renderTwyList(){
  const box=$('twyList');box.replaceChildren();
  TAXI.forEach((tw,i)=>{
    const row=document.createElement('div');row.className='twy-row';
    const nm=document.createElement('input');nm.value=tw.name||'';nm.placeholder='Nombre (ej. A, B…)';nm.oninput=()=>{tw.name=nm.value;saveTwy();drawTwy();};
    const w=document.createElement('input');w.type='number';w.value=tw.w||23;w.title='Ancho en metros';w.oninput=()=>{tw.w=Math.max(5,+w.value||23);saveTwy();drawTwy();};
    const ed=document.createElement('button');ed.textContent='✎ puntos';ed.className=twyEdit===i?'on':'';
    ed.onclick=()=>{twyEdit=twyEdit===i?null:i;renderTwyList();renderTwyEdit();};
    const del=document.createElement('button');del.textContent='🗑';del.title='Borrar calle';
    del.onclick=()=>{if(!confirm('¿Borrar la calle «'+(tw.name||'sin nombre')+'»?'))return;TAXI.splice(i,1);if(twyEdit===i)twyEdit=null;else if(twyEdit>i)twyEdit--;saveTwy();drawTwy();renderTwyList();renderTwyEdit();};
    row.append(nm,w,ed,del);box.append(row);
  });
  if(!TAXI.length)box.innerHTML='<small class="lp-note">No hay calles dibujadas. Pulsa «+ Nueva calle».</small>';
}
$('twyAdd').onclick=()=>{
  const c=cam,d=250;TAXI.push({id:'TWY-'+Date.now(),name:'Nueva calle',w:23,pts:[[Math.round(c.cx-d),Math.round(c.cy)],[Math.round(c.cx+d),Math.round(c.cy)]]});
  twyEdit=TAXI.length-1;saveTwy();drawTwy();renderTwyList();renderTwyEdit();
};
$('twyReset').onclick=()=>{if(!confirm('¿Volver al trazado de referencia de las calles de rodaje?'))return;TAXI=JSON.parse(JSON.stringify(GEO.taxi));twyEdit=null;saveTwy();drawTwy();renderTwyList();renderTwyEdit();};

/* ---- fondo (teselas) ----
   v75: las teselas son imágenes HTML en #tileLayer, fuera del SVG.  La capa se mueve
   con una sola transformación, que el navegador resuelve en la tarjeta gráfica; antes
   cada movimiento del mapa obligaba a reescalar las 35 imágenes dentro del SVG. */
const tileG=$('tileLayer');
window.__tileCam=function(cw,ch){
  if(!window.__geoOn||PR.bg==='none')return;
  const k=cam.k;
  window.__camT(tileG,'translate3d('+(cw/2-cam.cx*k)+'px,'+(ch/2-cam.cy*k)+'px,0) scale('+k+')');
};
let tileCur=null,tileCurZ=null,tileMap=new Map(),tileFail=new Set(),tileTimer=0;
/* cuadros de 512 px: con la cuarta parte de los pedidos se ve igual de nítido (ver el cálculo de z en doTiles) */
const AEREA_PX=512;
const tileURL=(z,x,y,bg=PR.bg)=>FOTO.url(bg,z,x,y);
const lonOfTx=(x,z)=>x/Math.pow(2,z)*360-180;
const latOfTy=(y,z)=>{const n=Math.PI-2*Math.PI*y/Math.pow(2,z);return 180/Math.PI*Math.atan(.5*(Math.exp(n)-Math.exp(-n)));};
const txOf=(lon,z)=>(lon+180)/360*Math.pow(2,z);
const tyOf=(lat,z)=>{const r=lat*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*Math.pow(2,z);};
function resetTiles(){tileG.replaceChildren();tileCur=null;tileCurZ=null;tileMap=new Map();tileFail=new Set();tileBase=null;tileMarco=null;PISO.suelta();}
function tileImg(z,tx,ty,ox,oy,bg=PR.bg){
  const A=ll2w(latOfTy(ty,z),lonOfTx(tx,z)),B=ll2w(latOfTy(ty+1,z),lonOfTx(tx+1,z));
  const im=document.createElement('img');
  im.decoding='async';im.loading='eager';im.alt='';
  /* cada cuadro monta apenas sobre el vecino para que no se vea la unión; de cerca medio metro ya corría las líneas (v149) */
  const m=Math.min(.5,(B.x-A.x)*.002);
  im.style.cssText='position:absolute;left:'+(A.x+ox-m)+'px;top:'+(A.y+oy-m)+'px;width:'+(B.x-A.x+2*m)+'px;height:'+(B.y-A.y+2*m)+'px';
  if(bg!=='osm'&&/^http/.test(location.protocol))im.crossOrigin='anonymous'; /* así la copia sin internet ocupa lo justo */
  im.src=tileURL(z,tx,ty,bg);
  return im;
}
/* v80: fondo fijo de baja resolución (z15, unas 30 teselas) con TODO el aeropuerto, siempre
   debajo de la capa del acercamiento actual: al arrastrar o acercar nunca queda un hueco
   blanco mientras llegan las teselas finas. */
let tileBase=null;const TILE_BASE_Z=15;
function tileBaseArma(lim,ox,oy){
  if(tileBase&&tileBase.isConnected)return;
  tileBase=document.createElement('div');tileBase.style.cssText='position:absolute;left:0;top:0';
  if(esAerea()){ /* lo que el vuelo de 2025 no cubrió, debajo de todo */
    const h=FOTO.HUECO,q=FOTO.HUECO_Z;
    for(let ty=Math.floor(tyOf(h.n,q));ty<=Math.floor(tyOf(h.s,q));ty++)
      for(let tx=Math.floor(txOf(h.w,q));tx<=Math.floor(txOf(h.e,q));tx++){
        if(!FOTO.dentro(q,tx,ty))continue;
        const im=tileImg(q,tx,ty,PR.dx*SC,-PR.dy*SC,'sat');im.addEventListener('error',()=>im.remove());tileBase.append(im);}
  }
  const z=esAerea()?TILE_BASE_Z-1:TILE_BASE_Z;
  for(let ty=Math.floor(tyOf(lim.n,z));ty<=Math.floor(tyOf(lim.s,z));ty++)
    for(let tx=Math.floor(txOf(lim.w,z));tx<=Math.floor(txOf(lim.e,z));tx++){
      if(!FOTO.dentro(z,tx,ty))continue;
      const im=tileImg(z,tx,ty,ox,oy);im.addEventListener('error',()=>im.remove());tileBase.append(im);}
  tileG.prepend(tileBase);
  marcoArma();
}
/* v150: fuera del contorno del aeropuerto no hay foto: un marco del color de la página tapa las esquinas de los
   cuadros del borde (es un solo dibujo; un recorte con clip-path costaría en cada movimiento) */
let tileMarco=null;
function marcoArma(){
  if(tileMarco&&tileMarco.isConnected)return;
  const m=6000,P=FOTO.ZONA.map(p=>{const q=ll2w(p[1],p[0]);return Math.round(q.x)+' '+Math.round(q.y);});
  tileMarco=document.createElementNS('http://www.w3.org/2000/svg','svg');
  tileMarco.setAttribute('viewBox',[-m,-m,W+2*m,H+2*m].join(' '));
  tileMarco.style.cssText='position:absolute;z-index:3;left:'+-m+'px;top:'+-m+'px;width:'+(W+2*m)+'px;height:'+(H+2*m)+'px';
  tileMarco.innerHTML='<path fill-rule="evenodd" style="fill:var(--bg-app)" d="M'+-m+' '+-m+'H'+(W+m)+'V'+(H+m)+'H'+-m+'ZM'+P.join('L')+'Z"/>';
  tileG.append(tileMarco);
}
/* v150: la descarga por adelantado (FOTO.baja) cede el paso mientras se mueve el mapa o falta algo de lo que se ve */
FOTO.ocupado=()=>{
  if(window.__gesto&&window.__gesto())return true;
  if(window.__geoOn&&PR.bg==='pl')return PISO.cargando();
  if(!window.__geoOn||PR.bg==='none'||!tileCur)return false;
  for(const im of tileMap.values())if(!im.complete)return true;
  return false;
};
function fotoNota(){const e=$('fotoNota');if(!e)return;const t=FOTO.texto();e.textContent=t;e.style.display=t?'':'none';}
addEventListener('foto',fotoNota);
function updateTiles(){clearTimeout(tileTimer);tileTimer=setTimeout(doTiles,100);}
function doTiles(){
  if(!window.__geoOn||PR.bg==='none'){if(tileG.firstChild)resetTiles();return;}
  if(PR.bg==='pl'){PISO.pinta();obraPon();tileG.style.opacity=PR.op/100;window.__tileCam(vw(),vh());return;} /* v171 */
  const cw=vw(),ch=vh(),k=cam.k,ae=esAerea(),ox=(ae?PR.ax:PR.dx)*SC,oy=-(ae?PR.ay:PR.dy)*SC;
  const nw=w2ll(cam.cx-cw/2/k-ox,cam.cy-ch/2/k-oy),se=w2ll(cam.cx+cw/2/k-ox,cam.cy+ch/2/k-oy);
  const ppm=CIRC*Math.cos(GEO.lat0*Math.PI/180)*SC*k;
  let z=ae?Math.round(Math.log2(ppm*Math.min(2,window.devicePixelRatio||1)/AEREA_PX)+.15):Math.round(Math.log2(ppm/256)+.4);z=Math.max(11,Math.min(FONDOS[PR.bg].z,z));
  const bm=300*SC,a0=w2ll(-bm-ox,-bm-oy),a1=w2ll(W+bm-ox,H+bm-oy);
  const lim={n:Math.max(a0.lat,a1.lat),s:Math.min(a0.lat,a1.lat),w:Math.min(a0.lon,a1.lon),e:Math.max(a0.lon,a1.lon)};
  let x0,x1,y0,y1;
  for(;;){x0=Math.floor(txOf(nw.lon,z))-0;x1=Math.floor(txOf(se.lon,z));y0=Math.floor(tyOf(nw.lat,z));y1=Math.floor(tyOf(se.lat,z));
    /* v77: solo se piden las teselas que caen sobre el aeropuerto (con 300 m de borde) */
    x0=Math.max(x0,Math.floor(txOf(lim.w,z)));x1=Math.min(x1,Math.floor(txOf(lim.e,z)));
    y0=Math.max(y0,Math.floor(tyOf(lim.n,z)));y1=Math.min(y1,Math.floor(tyOf(lim.s,z)));
    if(x1<x0||y1<y0)break;
    if((x1-x0+1)*(y1-y0+1)<=64||z<=11)break;z--;}
  tileBaseArma(lim,ox,oy);
  if(z!==tileCurZ){
    /* v80: la capa anterior se queda hasta que la nueva termine de cargar (o 5 s), así al
       acercar nunca se ve un hueco */
    const old=tileCur;
    tileCur=document.createElement('div');tileCur.style.cssText='position:absolute;left:0;top:0';
    tileG.append(tileCur);tileCurZ=z;tileMap=new Map();
    if(old){const cur=tileCur;let n=0;const quita=()=>{if(old.isConnected)old.remove();};setTimeout(quita,ae?15000:5000);
      cur.__listo=()=>{if(++n>=cur.__total)quita();};}
  }
  const keep=new Set(),cur=tileCur;
  const ver=[];
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(FOTO.dentro(z,tx,ty))ver.push([tx,ty]);
  if(cur.__total==null)cur.__total=ver.length;
  for(const [tx,ty] of ver){
    const key=z+'/'+tx+'/'+ty;keep.add(key);
    if(tileMap.has(key)||tileFail.has(key))continue;
    const im=tileImg(z,tx,ty,ox,oy);
    const fin=()=>{if(cur.__listo)cur.__listo();};
    im.addEventListener('load',fin,{once:true});
    im.addEventListener('error',()=>{im.remove();tileMap.delete(key);tileFail.add(key);fin();});
    tileCur.append(im);
    tileMap.set(key,im);
  }
  for(const [key,im] of tileMap)if(!keep.has(key)){const [,a,b]=key.split('/').map(Number);if(a<x0-1||a>x1+1||b<y0-1||b>y1+1){im.remove();tileMap.delete(key);}}
  obraPon();
  tileG.style.opacity=PR.op/100;
  window.__tileCam(vw(),vh());
}
/* v149: con la aérea, esconder lo dibujado que tapa la foto (casilla «Foto despejada»; en Edición no) */
function limpiaUI(){
  const ae=esAerea()&&!!window.__geoOn;
  document.body.classList.toggle('foto-aerea',ae);
  document.body.classList.toggle('foto-limpia',ae&&LAY.limpia!==false&&PAGINA!=='edit');
}
function applyBgUI(){
  const on=PR.bg!=='none';
  $('geo').classList.toggle('has-bg',on&&!!window.__geoOn);
  document.body.classList.toggle('has-bg-on',on);
  const F=FONDOS[on?PR.bg:PR.tipo],ae=esAerea();
  if(on)$('attrib').textContent=F.cred;
  $('bgNota').textContent=on?F.nota:'El botón «Ver fondo» prende: '+F.nom+'.';
  if(on&&(PR.bg==='pl'||(esAerea()||PR.bg==='sat')&&LAY.obra!==false))$('attrib').textContent+=' · PSN 62–68: losas de '+(PR.bg==='sat'?'la ortoimagen Bogotá 2025 © SDP / IDECA – UAECD, CC BY 4.0,':'esa foto,')+' retocadas, y pintura según el plano de la AIP';
  limpiaUI();
  /* v149: con la aérea se puede acercar hasta unos 6 cm por punto de pantalla */
  kMax=ae&&window.__geoOn?8:2.5;if(cam.k>kMax){cam.k=kMax;camPinta();}
  document.querySelectorAll('#bgSeg button').forEach(b=>b.classList.toggle('on',b.dataset.bg===PR.bg));
  const f=$('bgFab');if(f){f.classList.toggle('on',on);f.setAttribute('aria-pressed',on);
    f.innerHTML='<span>'+F.ic+'</span><span class="plbl">'+(on?'Quitar fondo':'Ver fondo')+'</span>';
    f.title=on?'Quitar el fondo del mapa (deja de descargar imágenes)':'Mostrar el fondo del mapa ('+F.nom+')';}
  $('bgOp').value=PR.op;$('bgDx').value=ae?PR.ax:PR.dx;$('bgDy').value=ae?PR.ay:PR.dy;
}
function applyLayers(){
  const D=(id,on)=>$(id).style.display=on?'':'none';
  D('g-rw',LAY.rw);D('g-twy',LAY.twy);D('g-apron',LAY.ap);D('g-spot',LAY.spot);
  D('nodes',LAY.pos);D('lines',LAY.lines&&LAY.pos);
  nodesG.classList.toggle('hide-lb',!LAY.lbl);
  document.body.classList.toggle('fluido',LAY.fluido!==false);
  limpiaUI();
  document.querySelectorAll('[data-lay]').forEach(c=>c.checked=!!LAY[c.dataset.lay]);
  if(window.__updatePills)window.__updatePills();
}
function niceLen(m){const a=[1,2,5,10,20,50,100,200,500,1000,2000];for(const v of a)if(v>=m)return v;return 5000;}
window.__geoCam=function(){
  if(!window.__geoOn)return;
  updateTiles();
  if(window.__edActive&&window.__edActive())renderTwyEdit();
  if(window.__gesto())return;/* v80: la escala gráfica se actualiza al soltar */
  document.body.classList.toggle('foto-cerca',cam.k>1.8);
  const mpp=1/(SC*cam.k),target=mpp*110,len=Math.max(1,niceLen(target/2)),px=len/mpp;
  $('sbLine').style.width=px+'px';$('sbTxt').textContent=len>=1000?(len/1000)+' km':len+' m';
};

/* ---- cambio de vista ---- */
let ESQ=null;
function setGeo(on,opt={}){
  const was=!!window.__geoOn;
  if(on&&!was){ESQ={};for(const id in L)ESQ[id]={x:L[id].x,y:L[id].y,rot:L[id].rot};}
  if(!on&&was&&state.edit){try{$('zedit').click();}catch(e){}}
  window.__geoOn=on;
  if(on){
    buildGeo();
    for(const id in GEO.pos)if(L[id])Object.assign(L[id],{x:GEO.pos[id].x,y:GEO.pos[id].y,rot:GEO.pos[id].rot});
    W=GEO.W;H=GEO.H;
  }else if(ESQ){
    for(const id in ESQ)if(L[id])Object.assign(L[id],ESQ[id]);
    W=3660;H=1680;
  }
  document.body.classList.toggle('geo-mode',on);
  $('geo').style.display=on?'':'none';
  $('zones').style.display=on?'none':'';
  for(const id of IDS)if(nodes[id]&&L[id]){sizeNode(id,tamNodo(id,null));placeNode(id);}
  kMin=kMinCalc();
  const g=$('toggleGeo');g.classList.toggle('active',on);g.setAttribute('aria-pressed',on);
  g.querySelector('.plbl').textContent=on?'Mapa real':'Esquema';g.firstElementChild.textContent=on?'🛰':'▦';
  document.querySelectorAll('#modeSeg button').forEach(b=>b.classList.toggle('on',(b.dataset.geo==='1')===on));
  $('lpGeo').style.display=on?'':'none';$('cfgGeo').style.display=on?'':'none';
  applyBgUI();applyLayers();
  if(on)doTiles();else resetTiles();
  render();
  if(!opt.noFit){const t=camBox({x1:0,y1:0,x2:W,y2:H},10);if(opt.instant){Object.assign(cam,t);applyCam();}else goTo(t,500);}
  savePR();
}
$('toggleGeo').onclick=()=>setGeo(!window.__geoOn);
document.querySelectorAll('#modeSeg button').forEach(b=>b.onclick=()=>setGeo(b.dataset.geo==='1'));
function ponFondo(bg){const t=PR.tipo;if(bg!=='none')PR.tipo=bg;PR.bg=bg;resetTiles();applyBgUI();doTiles();savePR();if(PR.tipo!==t)FOTO.baja(PR.tipo);}
window.__fondo=ponFondo;
document.querySelectorAll('#bgSeg button').forEach(b=>b.onclick=()=>ponFondo(b.dataset.bg));
$('bgFab').onclick=e=>{e.stopPropagation();ponFondo(PR.bg==='none'?(PR.tipo||'a25c'):'none');};
$('bgOp').oninput=e=>{PR.op=+e.target.value;tileG.style.opacity=PR.op/100;savePR();};
const nudge=()=>{const x=+$('bgDx').value||0,y=+$('bgDy').value||0;if(esAerea()){PR.ax=x;PR.ay=y;}else{PR.dx=x;PR.dy=y;}resetTiles();doTiles();savePR();};
$('bgDx').onchange=nudge;$('bgDy').onchange=nudge;
document.querySelectorAll('[data-lay]').forEach(c=>c.onchange=()=>{const l=c.dataset.lay;LAY[l]=c.checked;applyLayers();savePR();
  if(l==='obra')doTiles();if(l==='pre'){if(LAY.pre)FOTO.baja();else FOTO.para();}});
/* ===== visibilidad de los controles ===== */
const hudTop=()=>{const lsc=matchMedia('(orientation:landscape) and (min-width:560px)').matches;if(lsc||document.body.classList.contains('hud-off'))return 'max(10px,env(safe-area-inset-top))';return((document.querySelector('.hud')||{offsetHeight:120}).offsetHeight+8)+'px';};
const MODOS={
  /* v89: el editor de restricciones pasa a Restricciones; Edición queda solo con lo visual */
  restr:{ver:['toggleMulti','searchWrap','openHelp','__sec','__leg','openPsn','toggleFilters','openRules','toggleGeo','bgFab','openLayers','openCfg','__pop']},
  /* v89: página de edición: solo la visual del mapa (Zoom y vista, capas, ajustes); sin buscador ni filtros */
  edit:{ver:['bgFab','openLayers','openCfg']},
  ocu:{ver:['searchWrap','openHelp','__sec','__leg','openOcu','toggleOcc','toggleFilters','toggleGeo','bgFab','openLayers','openCfg','__pop']},
  /* v72: pestaña dedicada a la línea del tiempo */
  linea:{ver:['searchWrap','openHelp','__sec','__leg','openLin','toggleGeo','bgFab','openLayers','openCfg']},
  /* v99: operación en tiempo real: solo el mapa en vivo y su panel (36-tiempo-real.js) */
  vivo:{ver:['openHelp','__sec','__leg','toggleGeo','bgFab','openLayers','openCfg','__pop']},
  /* v121: plataforma, calles de rodaje y spots (45-plataforma.js) */
  plat:{ver:['openHelp','__leg','bgFab','openLayers','openCfg']},
  /* v154: simulación 3D y X-Plane (53-simulador.js) */
  sim:{ver:['openHelp','bgFab','openLayers','openCfg']},
  /* v160: interior de la terminal (55-terminal.js): el mapa no se ve */
  term:{ver:[]},
  /* v133: NOTAM (50-notam.js) */
  notam:{ver:['openHelp','__leg','bgFab','openLayers','openCfg']}
};
let MODO='restr';
try{MODO=localStorage.getItem('psn_v48_modo')||'restr';}catch(e){}
if(!MODOS[MODO])MODO='restr';
if(PAGINA)MODO=PAGINA; /* v82: cada página tiene su sección fija */
const HUDK='psn_v41_hud';
const HUD_ITEMS=[['__pop','Tarjeta al elegir una PSN'],['toggleMulti','Una PSN / Varias PSN'],['searchWrap','Buscador'],['openOcu','Ocupación'],['openLin','Línea del tiempo'],['openPsn','Lista de PSN'],['toggleFilters','Filtros'],['toggleOcc','Máx. ocupación'],['toggleGeo','Mapa real / Esquema'],['bgFab','Ver / quitar el fondo (mapa real)'],['openLayers','Capas'],['openCfg','Ajustes de pantalla'],['openRules','Editar restricciones'],['openHelp','Ayuda (?)'],['__sec','Lista de sectores'],['__leg','Leyenda de colores']];
let HUDV={};
try{HUDV=JSON.parse(localStorage.getItem(HUDK)||'{}');}catch(e){}
/* v80: Mapa real / Esquema se cambia en Ajustes de pantalla; el botón de la barra queda apagado
   de entrada (se puede volver a mostrar en «Controles en pantalla») */
if(!('toggleGeo' in HUDV))HUDV.toggleGeo=PAGINA==='restr'; /* v186: en Restricciones se ve, porque arranca en el mapa real */
function applyHud(){
  const perm=(MODOS[MODO]||MODOS.restr).ver;
  document.querySelectorAll('#modoRow button').forEach(b=>b.classList.toggle('on',b.dataset.m===MODO));
  document.body.classList.toggle('modo-ocu',MODO==='ocu'||MODO==='vivo');
  document.body.classList.toggle('modo-restr',MODO==='restr'||MODO==='edit');
  document.body.classList.toggle('modo-edit',MODO==='edit');
  document.body.classList.toggle('modo-linea',MODO==='linea');
  for(const [id] of HUD_ITEMS){
    const on=HUDV[id]!==false&&perm.includes(id);
    if(id==='__pop'){if(!on)try{hidePop();}catch(e){}continue;} /* hidePop usa variables que aún no existen al cargar */
    if(id==='__sec'){document.querySelectorAll('.sec-chip,.sec-sel').forEach(e=>e.style.display=on?'':'none');continue;}
    if(id==='__leg'){document.body.classList.toggle('ley-off',!on);continue;} /* v95: la leyenda vive en #leyBar */
    const e=$(id);if(e)e.style.display=on?'':'none';
  }
  const sr=document.querySelector('.search-row');
  if(sr)sr.style.display=(HUDV.searchWrap===false&&HUDV.openHelp===false)?'none':'';
  document.body.classList.add('hud-fab-on');
  try{localStorage.setItem(HUDK,JSON.stringify(HUDV));}catch(e){}
}
function renderHudList(){
  const box=$('hudList');if(!box)return;box.replaceChildren();
  const perm=(MODOS[MODO]||MODOS.restr).ver;
  for(const [id,lbl] of HUD_ITEMS){
    if(PAGINA&&!perm.includes(id))continue;
    const l=document.createElement('label');
    const c=document.createElement('input');c.type='checkbox';c.checked=HUDV[id]!==false;
    c.onchange=()=>{HUDV[id]=c.checked;applyHud();};
    l.append(c,document.createTextNode(lbl));box.append(l);
  }
}
function setModo(m,manual){
  if(!MODOS[m])return;
  if(PAGINA&&m!==PAGINA){irPagina(m);return;}
  MODO=m;try{localStorage.setItem('psn_v48_modo',m);}catch(e){}
  if(m==='restr'){
    if(typeof openOcuPanel==='function')openOcuPanel(false);
    if(typeof openLinPanel==='function')openLinPanel(false);
    if(typeof LIN!=='undefined'&&LIN.on&&typeof linAbrir==='function')linAbrir(false);
    occDrawer.classList.remove('open');toggleOcc.classList.remove('active');
  }else{
    if(typeof openRules==='function')openRules(false);
    if(typeof openPsnPanel==='function')openPsnPanel(false);
    if(typeof closeFE==='function'&&window.__edActive&&window.__edActive())closeFE();
    if(m==='ocu'){
      if(typeof openLinPanel==='function')openLinPanel(false);
      if(typeof LIN!=='undefined'&&LIN.on&&typeof linAbrir==='function')linAbrir(false);
    }else{
      if(typeof openOcuPanel==='function')openOcuPanel(false);
      occDrawer.classList.remove('open');toggleOcc.classList.remove('active');
    }
  }
  applyHud();
  if(manual&&m==='ocu'&&typeof openOcuPanel==='function')openOcuPanel(true);
  if(manual&&m==='linea'&&typeof openLinPanel==='function')openLinPanel(true);
  if(manual)toast(m==='ocu'?'Pestaña de análisis: ocupación con datos reales, asignación y escenarios.'
    :m==='linea'?'Pestaña de la línea del tiempo: recorre el día y mira avanzar la ocupación en el mapa.'
    :'Pestaña de restricciones: elige posiciones en el mapa y mira qué bloquean.');
}
document.querySelectorAll('#modoRow button').forEach(b=>b.onclick=()=>(b.dataset.m==='inicio'||b.dataset.m==='turno'||b.dataset.m==='guia'||PAG_EXT[b.dataset.m])?irPagina(b.dataset.m):setModo(b.dataset.m,true));
applyHud();renderHudList();
applyHud();renderHudList();
$('hudFab').onclick=()=>{
  const off=document.body.classList.toggle('hud-off');
  $('hudFab').textContent=off?'◎':'◉';
  $('hudFab').title=off?'Mostrar los controles':'Ocultar los controles';
  /* v159: queda solo la vista (ver «vista limpia» en styles.css); al volver, todo aparece como estaba */
  requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));if(window.__sim)__sim.pide();});
  if(off){openLayers(false);openCfg(false);openOcuPanel(false);if(typeof openPsnPanel==='function')openPsnPanel(false);}
};
function openLayers(open){
  const p=$('layersPanel');
  if(open){p.style.top=hudTop();renderTwyList();renderHudList();}
  p.classList.toggle('open',open);
  if(!open){twyEdit=null;renderTwyEdit();}
  syncDock();
}
$('openLayers').onclick=()=>openLayers(!$('layersPanel').classList.contains('open'));
$('lpClose').onclick=()=>openLayers(false);
/* v80: Ajustes de pantalla, ventana aparte de Capas.  La lista de botones se arma al abrirla. */
function openCfg(open){
  const p=$('cfgPanel');
  if(open){p.style.top=hudTop();renderHudList();}
  p.classList.toggle('open',open);
  syncDock();
}
window.openCfg=openCfg;
$('openCfg').onclick=()=>openCfg(!$('cfgPanel').classList.contains('open'));
$('cfgClose').onclick=()=>openCfg(false);
$('lpCfg').onclick=()=>openCfg(true);
$('openLayers').classList.remove('active');

