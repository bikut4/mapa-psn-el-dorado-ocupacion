/* El plano en pantalla: pisos, muros, nombres, la ruta y dónde está la persona. Se mueve con un dedo, se acerca con dos o con la rueda. */
const $=i=>document.getElementById(i);
const nivel=y=>y<4?0:y<13?1:y<22?2:3;
/* cómo se llama el piso: en la Terminal 2 el de arriba es el piso 2 y queda a la altura del entrepiso de la Terminal 1 */
const nomPiso=(k,t2)=>k===0?'Piso 1':k===1?t2?'Piso 2':'Entrepiso':k===2?'Piso 2':'Piso 3';
const PLANO=(function(){
  const cv=$('cv'),c=cv.getContext('2d'),T=()=>document.documentElement.classList.contains('dark')?
    {fondo:'#0d1624',piso:'#25334a',esc:'#3b5276',muro:'#8a9bb4',tex:'#e8eefb',sub:'#b8c5dc',halo:'#0d1624',ruta:'#6db1ff',borde:'#07101d'}:
    {fondo:'#dfe5ec',piso:'#ffffff',esc:'#cbd8ea',muro:'#6b7a90',tex:'#14213a',sub:'#46556f',halo:'#ffffff',ruta:'#1457b8',borde:'#ffffff'};
  let W=1,H=1,R=1,v={x:3400,z:1000,m:.1,a:0},niv=2,ruta=null,ini=null,fin=null,gps=null,pin=0,tocar=null,resal=null,alCambiar=()=>{};
  const cap={};
  function capa(k){if(cap[k])return cap[k];const pi=[],mu=new Path2D();
    for(const [r,P,H] of PL.pisos[k]){const p=new Path2D();P.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));p.closePath();for(const h of H)p.rect(h[0],h[2],h[1]-h[0],h[3]-h[2]);pi.push([r,p]);}
    pi.sort((a,b)=>a[0]-b[0]);
    for(const m of PL.muros[k]){if(m[0]){const [,x,z,co,si,l,g]=m,a=co*l,b=si*l,e=-si*g,f=co*g;mu.moveTo(x-a-e,z-b-f);mu.lineTo(x+a-e,z+b-f);mu.lineTo(x+a+e,z+b+f);mu.lineTo(x-a+e,z-b+f);mu.closePath();}else mu.rect(m[1],m[3],m[2]-m[1],m[4]-m[3]);}
    return cap[k]={pi,mu};}
  /* a: 0 = plano acostado; 1 = de pie (pantallas altas) */
  const aP=(x,z)=>v.a?[W/2-(z-v.z)*v.m,H/2+(x-v.x)*v.m]:[W/2+(x-v.x)*v.m,H/2+(z-v.z)*v.m];
  const deP=(sx,sy)=>v.a?[v.x+(sy-H/2)/v.m,v.z-(sx-W/2)/v.m]:[v.x+(sx-W/2)/v.m,v.z+(sy-H/2)/v.m];
  function mide(){const b=cv.getBoundingClientRect(),r=Math.min(devicePixelRatio||1,2);if(!b.width)return false;if(cv.width!==Math.round(b.width*r)||cv.height!==Math.round(b.height*r)){cv.width=Math.round(b.width*r);cv.height=Math.round(b.height*r);}W=b.width;H=b.height;R=r;return true;}
  function pinta(){pin=0;if(!mide())return;const C=T(),L=capa(niv);c.setTransform(R,0,0,R,0,0);c.fillStyle=C.fondo;c.fillRect(0,0,W,H);
    c.save();if(v.a)c.transform(0,v.m,-v.m,0,W/2+v.z*v.m,H/2-v.x*v.m);else c.transform(v.m,0,0,v.m,W/2-v.x*v.m,H/2-v.z*v.m);
    for(const [r,p] of L.pi){c.fillStyle=r?C.esc:C.piso;c.fill(p,'evenodd');}
    c.fillStyle=C.muro;c.fill(L.mu);c.strokeStyle=C.muro;c.lineWidth=Math.min(6,.5/v.m);c.globalAlpha=v.m>.12?1:.6;c.stroke(L.mu);c.restore();c.globalAlpha=1;
    const Z=[];if(ini&&nivel(ini.y)===niv)Z.push([...aP(ini.x,ini.z),70,44]);if(fin&&nivel(fin.y)===niv)Z.push([...aP(fin.x,fin.z),70,44]);
    if(gps){const [x,y]=aP(gps.x,gps.z),r=Math.max(8,gps.r*10*v.m);c.fillStyle='rgba(20,120,220,.16)';c.strokeStyle='rgba(20,120,220,.6)';c.lineWidth=1.5;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke();}
    if(ruta){c.lineJoin=c.lineCap='round';const t=(w,col,k0,k1,dash)=>{c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash||[]);c.beginPath();for(let i=Math.max(1,k0+1);i<=k1;i++){const a=ruta[i-1],b=ruta[i],si=nivel(a.y)===niv||nivel(b.y)===niv;if(!si||a.salto)continue;c.moveTo(...aP(a.x,a.z));c.lineTo(...aP(b.x,b.z));}c.stroke();c.setLineDash([]);};
      const n=ruta.length-1;t(10,C.borde,0,n);c.globalAlpha=resal?.45:1;t(6,C.ruta,0,n);c.globalAlpha=1;if(resal)t(8,C.ruta,resal[0],resal[1]);flechas(C);}
    rotulos(C,Z);
    for(const q of ruta?ruta.marcas:[])if(nivel(q.y)===niv)ficha(...aP(q.x,q.z),q.t);
    if(ini&&nivel(ini.y)===niv)punto(...aP(ini.x,ini.z),'#15803d',ini.t||'Aquí estás');if(fin&&nivel(fin.y)===niv)punto(...aP(fin.x,fin.z),'#c2185b',fin.t);
    escala(C);}
  function flechas(C){let s=0;const paso=64/v.m;c.fillStyle=C.borde;for(let i=1;i<ruta.length;i++){const a=ruta[i-1],b=ruta[i];if(a.salto)continue;const l=Math.hypot(b.x-a.x,b.z-a.z);if(nivel(a.y)===niv&&l>0)for(let d=paso-s%paso;d<l;d+=paso){const [x,y]=aP(a.x+(b.x-a.x)*d/l,a.z+(b.z-a.z)*d/l),[p,q]=aP(a.x,a.z),[e,f]=aP(b.x,b.z),g=Math.atan2(f-q,e-p);c.save();c.translate(x,y);c.rotate(g);c.beginPath();c.moveTo(3.4,0);c.lineTo(-2,-2.8);c.lineTo(-2,2.8);c.fill();c.restore();}s+=l;}}
  function punto(x,y,col,t){c.beginPath();c.moveTo(x,y);c.lineTo(x-8,y-13);c.lineTo(x+8,y-13);c.closePath();c.font='700 13px system-ui,sans-serif';const w=c.measureText(t).width+18;let bx=Math.max(4,Math.min(W-w-4,x-w/2));c.fillStyle=col;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.roundRect(bx,y-37,w,25,8);c.stroke();c.fill();c.beginPath();c.moveTo(x-7,y-13);c.lineTo(x+7,y-13);c.lineTo(x,y-3);c.closePath();c.fill();c.fillStyle='#fff';c.textAlign='left';c.textBaseline='middle';c.fillText(t,bx+9,y-24);c.beginPath();c.arc(x,y,5,0,7);c.fillStyle=col;c.fill();c.stroke();}
  function ficha(x,y,t){c.beginPath();c.arc(x,y,13,0,7);c.fillStyle='#fff';c.strokeStyle='#1457b8';c.lineWidth=2.5;c.fill();c.stroke();c.font='14px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#14213a';c.fillText(t,x,y+1);}
  let SAL;function rotula(){SAL=[];for(const [g,L] of PL.sitios){const P=/^Salas de/.test(g)?0:/^Puertas de/.test(g)?0:g==='Entradas'?1:g==='Salir'||g==='Check-in'?3:2;for(const [n,x,z,y] of L)SAL.push([P,P===0?n.replace(/^(Salas?|Puertas?) /,'').replace(/ \(.*|, piso.*/,''):P===1?n.replace(/, piso \d$/,'').replace('Terminal 2, puerta','Puerta'):n,x,z,y]);}
  for(const b of PL.banos)SAL.push([4,'🚻',b[0],b[1],b[2]]);for(const t of PL.tiendas)SAL.push([5,t[0],t[2],t[3],t[4]]);}
  rotula();
  function rotulos(C,Z){c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';const ya=new Set();
    for(let p=0;p<6;p++){if(p===1&&v.m<.12||p===2&&v.m<.3||p===3&&v.m<.45||p===4&&v.m<.3||p===5&&v.m<.55)continue;
      for(const [q,n,x,z,y] of SAL){if(q!==p||nivel(y)!==niv||p===0&&ya.has(n))continue;const [a,b]=aP(x,z);if(a<-20||b<-20||a>W+20||b>H+20)continue;const f=p===0?13:p===4?14:12;c.font=(p<3?'700 ':'500 ')+f+'px system-ui,sans-serif';const w=c.measureText(n).width+6,h=f+5;
        if(Z.some(r=>Math.abs(r[0]-a)<(r[2]+w)/2&&Math.abs(r[1]-b)<(r[3]+h)/2))continue;Z.push([a,b,w,h]);ya.add(n);
        if(p<2){c.fillStyle=p?'#8a4b08':'#24406e';c.beginPath();c.roundRect(a-w/2-1,b-h/2,w+2,h,5);c.fill();c.fillStyle='#fff';c.fillText(n,a,b+.5);}else{c.strokeStyle=C.halo;c.lineWidth=3;if(p!==4)c.strokeText(n,a,b);c.fillStyle=p===5?C.sub:C.tex;c.fillText(n,a,b);}}}}
  function escala(C){const L=[10,20,50,100,200,500].find(l=>l*10*v.m>50)||500,w=L*10*v.m,y=$('guiado').hidden?H-14:H-88;c.strokeStyle=C.tex;c.lineWidth=2;c.beginPath();c.moveTo(12,y-5);c.lineTo(12,y);c.lineTo(12+w,y);c.lineTo(12+w,y-5);c.stroke();c.font='600 12px system-ui,sans-serif';c.textAlign='left';c.textBaseline='alphabetic';c.strokeStyle=C.halo;c.lineWidth=3;c.strokeText(L+' m',16,y-6);c.fillStyle=C.tex;c.fillText(L+' m',16,y-6);}
  const pide=()=>{if(!pin)pin=requestAnimationFrame(pinta);};
  /* encuadra unos puntos; elige acostado o de pie según lo que quepa más grande */
  function encuadra(P,min=250){if(!mide()||!P.length)return;let a=1e9,b=-1e9,d=1e9,e=-1e9;for(const p of P){a=Math.min(a,p.x);b=Math.max(b,p.x);d=Math.min(d,p.z);e=Math.max(e,p.z);}
    /* lo que tapan los botones de piso, los de acercar, los rótulos y la tarjeta de abajo */
    const iz=132,de=64,ar=50,ab=$('guiado').hidden?24:96,aw=Math.max(120,W-iz-de),ah=Math.max(110,H-ar-ab),ox=(iz-de)/2,oy=(ar-ab)/2,w=Math.max(min,b-a),h=Math.max(min,e-d);
    v.a=W<700&&H>W*.9?1:0;v.m=Math.min(1.6,v.a?Math.min(aw/h,ah/w):Math.min(aw/w,ah/h));v.x=(a+b)/2-(v.a?oy:ox)/v.m;v.z=(d+e)/2+(v.a?ox:-oy)/v.m;pide();}
  function acerca(k,sx=W/2,sy=H/2){const p=deP(sx,sy);v.m=Math.max(.03,Math.min(4,v.m*k));const q=deP(sx,sy);v.x+=p[0]-q[0];v.z+=p[1]-q[1];pide();}
  const D=new Map();let mov=0;const loc=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);D.set(e.pointerId,loc(e));if(D.size===1)mov=0;});
  cv.addEventListener('pointermove',e=>{const a=D.get(e.pointerId);if(!a)return;const b=loc(e);
    if(D.size===1){mov+=Math.hypot(b[0]-a[0],b[1]-a[1]);const p=deP(...a),q=deP(...b);v.x+=p[0]-q[0];v.z+=p[1]-q[1];pide();}
    else if(D.size===2){mov=99;const o=[...D].find(q=>q[0]!==e.pointerId)[1],l0=Math.hypot(a[0]-o[0],a[1]-o[1]),l1=Math.hypot(b[0]-o[0],b[1]-o[1]),m0=[(a[0]+o[0])/2,(a[1]+o[1])/2],m1=[(b[0]+o[0])/2,(b[1]+o[1])/2],p=deP(...m0),q=deP(...m1);v.x+=p[0]-q[0];v.z+=p[1]-q[1];if(l0>8)acerca(l1/l0,...m1);}
    D.set(e.pointerId,b);});
  const suelta=e=>{const a=D.get(e.pointerId);D.delete(e.pointerId);if(a&&e.type==='pointerup'&&mov<8&&tocar){const [x,z]=deP(...a);tocar(x,z,niv);}};
  cv.addEventListener('pointerup',suelta);cv.addEventListener('pointercancel',suelta);
  cv.addEventListener('wheel',e=>{e.preventDefault();acerca(Math.exp(-e.deltaY*.0016),...loc(e));},{passive:false});
  cv.addEventListener('keydown',e=>{const d={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[e.key];if(d){e.preventDefault();const p=deP(W/2+d[0],H/2+d[1]);v.x=p[0];v.z=p[1];pide();}else if(e.key==='+'||e.key==='=')acerca(1.3);else if(e.key==='-')acerca(1/1.3);});
  new ResizeObserver(()=>{if(ruta)alCambiar();pide();}).observe(cv);
  return {pide,rotula(){rotula();pide();},encuadra,acerca,get niv(){return niv;},set niv(k){niv=k;pide();},set ruta(r){ruta=r;resal=null;pide();},get ruta(){return ruta;},set ini(p){ini=p;pide();},set fin(p){fin=p;pide();},set gps(p){gps=p;pide();},set resalta(r){resal=r;pide();},set tocar(f){tocar=f;},set alCambiar(f){alCambiar=f;},get v(){return v;},aP,centro:()=>deP(W/2,H/2)};
})();
