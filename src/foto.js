/* v150: la foto de fondo y su descarga.  Va en el menú y en todas las páginas, para empezar a bajar la foto
   desde que se abre la aplicación (antes de llegar al mapa).
   - FOTO.dentro(z,x,y): ¿el cuadro toca la zona del aeropuerto?  Fuera de ella no se pide nada.
   - FOTO.url(tipo,z,x,y): dirección del cuadro.
   - FOTO.baja(): descarga en segundo plano la zona del aeropuerto del fondo elegido y la deja guardada en el
     equipo (caché psn-teselas-v1, la misma de sw.js); lo que ya está guardado no se vuelve a pedir. */
var FOTO=(function(){
  var CIRC=40075016.686,PKEY='psn_v29_prefs',CACHE='psn-teselas-v1';
  var URLA='https://serviciosgis.catastrobogota.gov.co/image/rest/services/imagenesfunciones/orthourbana2025funcion/ImageServer/exportImage';
  /* esquina noroccidental que no entró en el vuelo de 2025: ahí se ve Esri por debajo */
  var HUECO={w:-74.1745,e:-74.1525,s:4.704,n:4.7185},HUECO_Z=17;
  /* contorno del aeropuerto [lon,lat] y puntos (PSN y spots) donde se baja el mayor detalle: los pone tools/build.py */
  var ZONA=/*@@ZONA@@*/[],PUNTOS=/*@@PUNTOS@@*/[];
  function regla(g,lo,hi){return '&renderingRule='+encodeURIComponent(JSON.stringify({rasterFunction:'Stretch',rasterFunctionArguments:{StretchType:5,DRA:false,UseGamma:true,
    Gamma:[g,g,g],Min:0,Max:255,Statistics:[0,0,0].map(function(){return [lo,hi,100,40];}),Raster:{rasterFunction:'ExtractBand',rasterFunctionArguments:{BandIDs:[0,1,2]}}}}));}
  var TONO={a25c:[1.6,8,190],a25:null,a25m:[1,45,175]},REG={};
  for(var k in TONO)REG[k]=TONO[k]?regla.apply(null,TONO[k]):'';
  function tx(lon,z){return (lon+180)/360*Math.pow(2,z);}
  function ty(lat,z){var r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*Math.pow(2,z);}
  /* contorno en cuadros de cada acercamiento */
  var PZ={};
  function pol(z){return PZ[z]||(PZ[z]=ZONA.map(function(p){return [tx(p[0],z),ty(p[1],z)];}));}
  function en(P,x,y){var r=false;for(var i=0,j=P.length-1;i<P.length;j=i++){var a=P[i],b=P[j];
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])r=!r;}return r;}
  function lado(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
  function corta(a,b,c,d){return lado(a,b,c)*lado(a,b,d)<0&&lado(c,d,a)*lado(c,d,b)<0;}
  function dentro(z,x,y){
    var P=pol(z),C=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],i,j;
    if(!P.length)return true;
    for(i=0;i<4;i++)if(en(P,C[i][0],C[i][1]))return true;
    for(i=0;i<P.length;i++){var a=P[i],b=P[(i+1)%P.length];
      if(a[0]>=x&&a[0]<=x+1&&a[1]>=y&&a[1]<=y+1)return true;
      for(j=0;j<4;j++)if(corta(a,b,C[j],C[(j+1)%4]))return true;}
    return false;
  }
  function enHueco(z,x,y){return x+1>tx(HUECO.w,z)&&x<tx(HUECO.e,z)&&y+1>ty(HUECO.n,z)&&y<ty(HUECO.s,z);}
  function url(t,z,x,y){
    if(t==='sat')return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+z+'/'+y+'/'+x;
    if(!(t in TONO))return 'https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png';
    /* el servicio no trae cuadros hechos: se le pide el rectángulo exacto a 512 px.  Con transparencia solo
       donde el vuelo no llegó; en lo demás JPG, que pesa hasta diez veces menos */
    var M=CIRC/2,q=CIRC/Math.pow(2,z);
    return URLA+'?bbox='+[x*q-M,M-(y+1)*q,(x+1)*q-M,M-y*q].map(function(v){return v.toFixed(3);}).join(',')+
      '&bboxSR=3857&imageSR=3857&size=512,512&format='+(enHueco(z,x,y)?'jpgpng':'jpg')+'&f=image'+REG[t];
  }
  function cuadros(z,f){
    var P=pol(z),X=P.map(function(p){return p[0];}),Y=P.map(function(p){return p[1];}),o=[];
    for(var y=Math.floor(Math.min.apply(0,Y));y<=Math.max.apply(0,Y);y++)
      for(var x=Math.floor(Math.min.apply(0,X));x<=Math.max.apply(0,X);x++)if((!f||f(x,y))&&dentro(z,x,y))o.push([z,x,y]);
    return o;
  }
  /* cuadros a menos de unos 65 m de una PSN o un spot, para el acercamiento de mayor detalle */
  function cerca(z){var r=65/(CIRC*.9966/Math.pow(2,z)),Q=PUNTOS.map(function(p){return [tx(p[0],z)-.5,ty(p[1],z)-.5];});
    return function(x,y){for(var i=0;i<Q.length;i++)if(Math.hypot(Q[i][0]-x,Q[i][1]-y)<r)return true;return false;};}
  /* la terminal primero, después lo demás */
  var CEN=[-74.1385,4.6975];
  function orden(L){return L.sort(function(a,b){function d(c){return Math.hypot(c[1]+.5-tx(CEN[0],c[0]),c[2]+.5-ty(CEN[1],c[0]))/Math.pow(2,c[0]);}
    return a[0]-b[0]||d(a)-d(b);});}
  function lista(t,corta){
    var L=[],z,u=function(t){return function(c){return url(t,c[0],c[1],c[2]);};};
    if(t==='sat'){for(z=15;z<=(corta?17:18);z++)L=L.concat(orden(cuadros(z)));return L.map(u('sat'));}
    if(!(t in TONO))return []; /* OpenStreetMap no permite bajar zonas enteras: solo lo que se ve; el piso limpio (v171) pesa poco y se pide al acercarse */
    for(z=14;z<=(corta?18:19);z++)L=L.concat(orden(cuadros(z)));
    L=L.map(u(t));
    var h=cuadros(HUECO_Z,function(x,y){return enHueco(HUECO_Z,x,y);}).map(u('sat'));
    return h.concat(L,corta?[]:orden(cuadros(20,cerca(20))).map(u(t)));
  }
  function prefs(){try{return JSON.parse(localStorage.getItem(PKEY)||'{}')||{};}catch(e){return {};}}
  function tipo(){var p=prefs();return p.v149&&(p.tipo in TONO||p.tipo==='sat'||p.tipo==='osm'||p.tipo==='pl')?p.tipo:'a25c';}
  var F={HUECO:HUECO,HUECO_Z:HUECO_Z,ZONA:ZONA,TONO:TONO,regla:REG,url:url,dentro:dentro,enHueco:enHueco,lista:lista,
    total:0,listos:0,estado:'',ocupado:null}; /* ocupado(): la página avisa que se está moviendo el mapa o cargando lo que se ve */
  var turno=0;
  function avisa(){try{dispatchEvent(new Event('foto'));}catch(e){}}
  F.texto=function(){
    if(F.estado==='baja')return '📷 Descargando la foto del aeropuerto: '+Math.floor(100*F.listos/Math.max(1,F.total))+' %';
    if(F.estado==='lista')return F.corta?'📷 Vista general de la foto guardada. Con datos móviles, el detalle se baja al acercarte o al conectarte a wifi.':'📷 Foto del aeropuerto guardada en este equipo.';
    if(F.estado==='pausa')return '📷 La descarga de la foto quedó en pausa: sigue la próxima vez que abras la aplicación con internet.';
    return '';
  };
  F.para=function(){turno++;F.estado='';avisa();};
  F.baja=async function(t){
    var yo=++turno,p=prefs(),con=navigator.connection||{};
    t=t||tipo();F.estado='';
    /* con el ahorro de datos del teléfono, con la casilla apagada o abierta desde un archivo no se baja nada por adelantado */
    if((p.lay&&p.lay.pre===false)||con.saveData||!/^http/.test(location.protocol)||!('caches' in window)){avisa();return;}
    F.corta=con.type==='cellular';
    var c,ya=new Set();
    try{c=await caches.open(CACHE);(await c.keys()).forEach(function(r){ya.add(r.url);});}catch(e){return;}
    if(yo!==turno)return;
    var L=lista(t,F.corta),Q=L.filter(function(u){return !ya.has(u);}),mal=0,i=0;
    F.total=L.length;F.listos=L.length-Q.length;F.estado=!L.length?'':Q.length?'baja':'lista';avisa();
    async function uno(){
      while(i<Q.length&&yo===turno&&mal<8){
        if(F.ocupado&&F.ocupado()){await new Promise(function(r){setTimeout(r,300);});continue;}
        var u=Q[i++];
        try{
          var r=await fetch(u,{mode:'cors',credentials:'omit',priority:'low'});
          if(!r.ok)throw 0;
          /* si el trabajador de la aplicación ya manda en la página, él la guarda */
          if(navigator.serviceWorker&&navigator.serviceWorker.controller)await r.arrayBuffer();else await c.put(u,r);
          mal=0;
        }catch(e){mal++;Q.push(u);if(Q.length>L.length+60)mal=8;await new Promise(function(r){setTimeout(r,1500);});continue;}
        if(yo!==turno)return;
        F.listos++;if(F.listos%10===0)avisa();
      }
    }
    await Promise.all([1,2,3,4,5,6].map(uno));
    if(yo!==turno)return;
    F.estado=mal>=8?'pausa':'lista';avisa();
  };
  addEventListener('online',function(){if(F.estado==='pausa')F.baja();});
  addEventListener('load',function(){setTimeout(function(){if(!F.estado)F.baja();},1500);});
  return F;
})();
window.FOTO=FOTO;
