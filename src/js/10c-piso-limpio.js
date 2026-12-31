/* ===================== v171: PISO LIMPIO (fondo «pl» del mapa real) =====================
   La misma foto aérea de la Simulación 3D (52f): ortoimagen Bogotá 2025 de IDECA con los aviones de ese día ya borrados
   (tools/pintura/).  No se limpia nada aquí ni se copia otra foto: usa simulacion/piso/.
   - `n0`  todo el aeropuerto a 2 m por punto (simulacion/piso/n0.webp, 270 KB; build.py lo saca de data/foto_piso.json)
   - `a`   cuadros de 256 m a 25 cm; `b` cuadros de 64 m a 8 cm, solo plataformas.  Se piden según el acercamiento.
   La esquina noroccidental, que no entró en el vuelo, va dibujada con las calles y pistas del mapa.
   `v` en la dirección cambia cuando cambia la foto: así la copia guardada en el equipo (src/pwa/sw.js) no queda vieja. */
const PISO=(function(){
  const D=/*@@PISOIND@@*/{a:[],b:[],v:''},LEJOS=location.protocol==='file:'; /* archivo suelto: los cuadros salen de la página publicada */
  const BASE=LEJOS?'https://bikut4.github.io/mapa-psn-el-dorado-ocupacion/simulacion/piso/':'../simulacion/piso/';
  const hay={a:new Set(D.a.map(p=>p.join('_'))),b:new Set(D.b.map(p=>p.join('_')))},LADO={a:512,b:128}; /* en unidades del mapa (SC por metro) */
  let caja=null,capas={},falla=new Map();
  function img(n,x,y,w,h,z){const i=document.createElement('img');i.alt='';i.decoding='async';
    const m=n==='n0'?0:.12;i.style.cssText='position:absolute;z-index:'+z+';left:'+(x-m)+'px;top:'+(y-m)+'px;width:'+(w+2*m)+'px;height:'+(h+2*m)+'px';
    i.src=BASE+n+'.webp?v='+D.v;return i;}
  /* lo que la foto no trae: pasto, calles y pistas dibujadas, en los colores de la foto */
  function dibujo(){
    const P=p=>'M'+p.map(q=>q[0]+' '+q[1]).join('L'),s=document.createElementNS('http://www.w3.org/2000/svg','svg');
    s.setAttribute('viewBox','0 0 '+W+' '+H);s.style.cssText='position:absolute;left:0;top:0;width:'+W+'px;height:'+H+'px';
    const calles=TAXI.map(t=>[P(t.pts),Math.max(23,Math.min(60,t.w||23))*SC]),pis=[['14L','32R'],['14R','32L']].map(([a,b])=>P([GEO.rw[a],GEO.rw[b]]));
    /* plataforma de las G (v188: una sola losa, no un círculo por posición) */
    const gp=['G8','G9','G5','G6','G2','G3','G4','G7'].map(i=>GEO.pos[i]).filter(Boolean),g1=GEO.pos.G1,G=(gp.length>2?'<path d="M'+gp.map(p=>p.x+' '+p.y).join('L')+'Z" fill="#74746f" stroke="#74746f" stroke-width="'+76*SC+'" stroke-linejoin="round"/>':'')+(g1?'<circle cx="'+g1.x+'" cy="'+g1.y+'" r="'+42*SC+'" fill="#74746f"/>':'');
    s.innerHTML='<rect width="'+W+'" height="'+H+'" fill="#515a2e"/><g fill="none" stroke-linejoin="round" stroke-linecap="round">'+
      calles.map(c=>'<path d="'+c[0]+'" stroke="#5f6060" stroke-width="'+(c[1]+14*SC)+'"/>').join('')+pis.map(p=>'<path d="'+p+'" stroke="#55565a" stroke-width="'+60*SC+'" stroke-linecap="butt"/>').join('')+'</g>'+G+
      '<g fill="none">'+calles.map(c=>'<path d="'+c[0]+'" stroke="#c39a2c" stroke-width="1"/>').join('')+pis.map(p=>'<path d="'+p+'" stroke="#d8d8d4" stroke-width="2" stroke-dasharray="60 40"/>').join('')+'</g>';
    return s;}
  function arma(){
    caja=document.createElement('div');caja.className='piso-limpio';caja.style.cssText='position:absolute;left:0;top:0';capas={};
    caja.append(dibujo(),img('n0',512,0,11264,7680,1));tileG.append(caja);marcoArma();}
  function capa(k,van){ /* pone los que faltan y quita los que quedaron lejos */
    const M=capas[k]||(capas[k]=new Map()),L=LADO[k],ah=Date.now();
    if(van){const cw=vw()/cam.k,ch=vh()/cam.k,m=L*.35,x0=Math.floor((cam.cx-cw/2-m)/L),x1=Math.floor((cam.cx+cw/2+m)/L),y0=Math.floor((cam.cy-ch/2-m)/L),y1=Math.floor((cam.cy+ch/2+m)/L);
      for(const [n,i] of M){const [x,y]=n.split('_').map(Number);if(x<x0-1||x>x1+1||y<y0-1||y>y1+1){i.remove();M.delete(n);}}
      const F=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const n=x+'_'+y;if(hay[k].has(n)&&!M.has(n)&&!(falla.get(k+n)>ah))F.push([n,x,y,Math.hypot((x+.5)*L-cam.cx,(y+.5)*L-cam.cy)]);}
      F.sort((a,b)=>a[3]-b[3]); /* primero lo del centro */
      for(const [n,x,y] of F){const i=img(k+n,x*L,y*L,L,L,k==='a'?2:3);i.onerror=()=>{i.remove();M.delete(n);falla.set(k+n,Date.now()+15000);};caja.append(i);M.set(n,i);}
    }else if(M.size){for(const i of M.values())i.remove();M.clear();}}
  function pinta(){
    if(!caja||!caja.isConnected)arma();
    const q=cam.k*Math.min(2,window.devicePixelRatio||1); /* puntos de pantalla por unidad del mapa */
    capa('a',q>.42);capa('b',q>2.1);}
  /* todavía falta algo de lo que se ve */
  const cargando=()=>!!caja&&[...caja.querySelectorAll('img')].some(i=>!i.complete);
  return{pinta,cargando,suelta(){caja=null;capas={};},BASE,D};
})();
