/* ===================== v154, v155: SIMULACIÓN 3D (página simulacion/) =====================
   El día que arma 48-plataforma-varias.js (vuelos, rutas, esperas, NOTAM y límites) visto en tres dimensiones.
   No calcula movimientos propios: toma `estado(o,t)` de ahí y le suma lo que falta fuera de la pista (la final a
   3 grados y el ascenso), los aviones parqueados y las PSN cerradas por los que están ocupando.
   - Unidades 3D en metros: X = oriente, Y = altura, Z = sur. (mx, mz pasan del mapa a metros; ll a lat/lon.)
   - WebGL 2 sin bibliotecas. Las formas, los materiales y las texturas están en 52b-sim-mundo.js; aquí van la cámara, la
     luz según la hora, las sombras, los puentes que se acoplan (`puentes`), los equipos (`equipos`) y las luces.
   - El piso y la pintura van primero y sin profundidad; encima, lo que tiene volumen.
   - `aviones(t)` = todos los aviones en el segundo t; lo usan el dibujo, la ficha y el enlace con X-Plane (53b).
   - Un avión conserva su `id` aunque llegue, se parquee y salga (`o.est`), así la cámara lo sigue todo el rato.
   Si el equipo no tiene WebGL, queda el mapa plano con los mismos datos. */
if(PAGINA==='sim')window.__sim=(function(){
  const V=__platVarias,M=__plat.motor,RG=window.__plReg,CX=7000,CY=4300,DIA=86400,TACT=matchMedia('(pointer:coarse)').matches;
  const HGR=window.__hangares;
  const mx=x=>(x-CX)/SC,mz=y=>(y-CY)/SC,rad=Math.PI/180;
  const ll=(x,y)=>[GEO.lat0+(GEO.NMAX-y/GEO.S)/GEO.KY,GEO.lon0+(x/GEO.S+GEO.EMIN)/GEO.KX];
  const deLL=(lat,lon)=>[((lon-GEO.lon0)*GEO.KX-GEO.EMIN)*GEO.S,(GEO.NMAX-(lat-GEO.lat0)*GEO.KY)*GEO.S];
  const rumboV=h=>((h/rad+90)%360+360)%360;
  const ELEV=2548; /* m sobre el nivel del mar (8.361 pies) */

  /* ---------- todos los aviones en el segundo t (el movimiento lo calcula 48c-trayectorias.js) ---------- */
  let LKO=null,IDE=new Map(),SIG=new Map();
  const TY=__tray,SUBE=0;
  /* un mismo avión conserva su identificación aunque lo remolquen a otra PSN */
  function enlaza(){const O=V.ops;if(LKO===O)return;LKO=O;IDE=new Map();SIG=new Map();let n=0;
    const VZ={};for(const z of V.parq){const m=V.real&&z.e.mat;/* v172: el mismo nombre aunque se rehaga el día con datos nuevos */if(m){VZ[m]=(VZ[m]||0)+1;IDE.set(z.e,'m'+m+'_'+VZ[m]);}else IDE.set(z.e,'e'+n++);}
    for(const o of O){if(o.k==='T'&&o.desde&&IDE.has(o.desde))IDE.set(o.est,IDE.get(o.desde));if(o.k!=='L')SIG.set(o.k==='T'?o.desde:o.est,o);}}
  const idDe=o=>{enlaza();return o.est&&IDE.get(o.est)||'o'+o.i;};
  const PQ={};
  function parqueo(id){return PQ[id]||(PQ[id]={x:GEO.pos[id].x,y:GEO.pos[id].y,h:((GEO.pos[id].rot||0)-90)*rad});}
  const quieto=(id,psn,mod,cat,x)=>{const s=TY.sitioDe(psn,mod,cat);return{id,x:s.x*SC,y:s.y*SC,h:s.h,alt:0,pitch:0,vel:0,park:1,psn,mod,cat:cat||'C',...x};};
  function est3(o,t){return TY.pose(o,t);}
  function aviones(t){
    if(!V.listo)return[];
    enlaza();V.prepara(t);const L=[];
    for(const z of V.parq)if(z.a<=t&&t<z.b){const S=SIG.get(z.e),e=z.e,l=e.__s||[];L.push(quieto(IDE.get(e),z.psn,e.modelo,e.cat,{v:(S?S.v:l[3])||l[2]||e.vuelo||'',sig:S||null,o:null,des:z.a,has:z.b}));}
    for(const o of V.ops){const v=o.tr,b=TY.fin(v);
      if(t>=v.t0&&t<b)L.push({id:idDe(o),...TY.pose(o,t),cat:o.cat||'C',mod:o.mod,v:o.v||'',o,psn:o.k==='T'?o.dest:o.psn});
      else if(!o.est){if(o.k!=='L'&&t<v.t0&&t>v.t0-1800)L.push(quieto(idDe(o),o.psn,o.mod,o.cat,{v:o.v||'',sig:o,o:null,des:v.t0-1800,has:v.t0}));if(o.k!=='S'&&t>=b&&t<b+3600)L.push(quieto(idDe(o),o.dest||o.psn,o.mod,o.cat,{v:o.v||'',sig:null,o:null,des:b,has:b+3600}));}}
    return L;
  }
  /* PSN que quedan cerradas por los que están parqueados, con las mismas reglas del mapa */
  let CIE={k:'',s:new Map()};
  function cerradas(L){
    const pk=L.filter(a=>a.park),k=pk.map(a=>a.psn+a.cat).sort().join()+'|'+RULES_VER;if(k===CIE.k)return CIE.s;
    const s=new Map(),oc=new Set(pk.map(a=>a.psn));
    for(const a of pk){let m;try{m=computeAffectedFor(a.psn,null,a.cat);}catch(e){continue;}
      for(const [id,x] of m)if(x&&x.kind==='blocked'&&!oc.has(id)&&GEO.pos[id])s.set(id,(s.get(id)||[]).concat(a.psn));}
    CIE={k,s};return s;}

  /* ---------- pantalla ---------- */
  const caja=document.createElement('div');caja.id='sim3d';
  caja.innerHTML=`<canvas id="simGL"></canvas><canvas id="simTX"></canvas>
    <div id="simFicha" hidden></div>
    <div id="simCam" role="group" aria-label="Cámara"><button data-cam="libre" class="on">🚁 Libre</button><button data-cam="torre">🗼 Torre</button><button data-cam="seguir">✈️ Seguir</button><button data-cam="cabina">👨‍✈️ Cabina</button><button data-cam="plano">🗺 Plano</button></div>`;
  $('mapWrap').after(caja);
  const cv=$('simGL'),tx=$('simTX'),c2=tx.getContext('2d');
  const PT_=window.__post,IN=()=>window.__interior3d,gl=cv.getContext('webgl2',{antialias:!PT_.hdr&&(!TACT||devicePixelRatio<2),alpha:false,stencil:true,powerPreference:'high-performance'});
  document.querySelector('#plPanel .tv-head b').textContent='🎮 Simulación 3D';
  $('plTodo').title='Ver todo el aeropuerto';
  $('plNota').textContent='Simulación para analizar y entrenar, no una autorización de rodaje. El contorno de los edificios, las vías, las puertas de embarque y la ciudad son datos reales; sus alturas y fachadas, los mástiles de luz, los vehículos, el tránsito y los colores de cada aerolínea son aproximados. El hangar de la G2 y el recinto de motores de la G1 van en su contorno real; su altura, su interior y las pruebas de las 09:00 y las 21:00 son supuestos. Los hangares llevan el contorno, el techo y el color que se ven en la foto aérea; quién los usa sale del letrero del techo o de directorios públicos, y su altura, su fachada, su interior y las puertas abiertas son supuestos. Los aviones frente a ellos son los que había el día de la foto. Los señaleros siguen el estándar de plataforma de OPAIN. El interior de las terminales es el de la sección Interior de la terminal: la distribución sale de información pública y la foto aérea, y son aproximados los locales, los equipos, las alturas, los pasajeros y las horas de los mostradores. Los puestos se compararon con el escenario oficial de X-Plane. El piso es la ortoimagen de Bogotá 2025 de IDECA (5 cm, CC BY 4.0), con los aviones parqueados ese día borrados; los carros y equipos quietos de la foto son pintura. Los puentes de embarque y el parqueo de buses se ubicaron con esa foto; el lado de cada puente, las ventanas y la altura de los aviones son aproximados. Vías internas, ejes y martillos se leyeron en ella; los de 62 a 68 salen de la AIP y el de la F10 es supuesto. Vehículos: distancias del procedimiento GOP-PR-0019 de OPAIN. Datos: © colaboradores de OpenStreetMap, Overture Maps, Esri Community Maps, Google Open Buildings y Microsoft; contiene datos modificados de Copernicus Sentinel 2026; relieve de Mapzen y SRTM. Clima: METAR del Aviation Weather Center (NOAA). Rutas de los vuelos: Virtual Radar Server (CC0). Señal de los aviones: OpenSky Network, adsb.fi y adsb.lol (ODbL).';

  /* ---------- lo que se sube a la tarjeta gráfica (las formas y materiales están en 52b-sim-mundo.js) ---------- */
  const W3=window.__mundo,CI=window.__ciudad,EN=window.__ent,{G,MA,TORRE,SH,AER,IND,AT}=W3,met=W3.met;
  const norma=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l);},cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],pto=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  let PO,PS,PP,PC,PL,PT,PN,PFO,BUF={},LISTO=false,MOD={},EQB={},TEX={};
  function prog(v,f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s.replace(/\/\*[^]*?\*\//g,''));gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error(gl.getProgramInfoLog(p));const o={p};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const u=gl.getActiveUniform(p,i).name;o[u]=o[u.replace('[0]','')]=gl.getUniformLocation(p,u);}return o;}
  const NI=11; /* por cada copia: x, y, z, rumbo; color; escala x, y, z e inclinación */
  /* v170: parte un modelo grande en pedazos de terreno (celdas de `l` metros) para no dibujar los que no se ven. `c` = cortes que
     deben seguir enteros (piezas que se dibujan por separado). Solo para lo que tiene volumen: en el piso manda el orden de dibujo */
  function trozos(d,{l,c=[],orden}){const F=new Float32Array(d.v),I=d.i,T=[];if(orden){/* sin cambiar el orden: tramos seguidos */for(let i=0;i<I.length;i+=orden){const n=Math.min(orden,I.length-i),A=[1e9,1e9,1e9],B=[-1e9,-1e9,-1e9];for(let j=i;j<i+n;j++)for(let q=0;q<3;q++){const y=F[I[j]*5+q];if(y<A[q])A[q]=y;if(y>B[q])B[q]=y;}T.push({i,n,x:(A[0]+B[0])/2,y:(A[1]+B[1])/2,z:(A[2]+B[2])/2,r:Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])/2});}return T;}
    const O=new I.constructor(I.length),C=[...new Set([0,...c,I.length])].sort((a,b)=>a-b);let j=0;
    for(let s=1;s<C.length;s++){const M=new Map();for(let i=C[s-1];i<C[s];i+=3){let x=0,z=0;for(let e=0;e<3;e++){x+=F[I[i+e]*5];z+=F[I[i+e]*5+2];}const k=Math.floor(x/3/l)*4096+Math.floor(z/3/l);let a=M.get(k);if(!a)M.set(k,a=[]);a.push(i);}
      for(const k of [...M.keys()].sort((a,b)=>a-b)){const a=M.get(k),i0=j,A=[1e9,1e9,1e9],B=[-1e9,-1e9,-1e9];for(const i of a)for(let e=0;e<3;e++){const v=I[i+e];O[j++]=v;for(let q=0;q<3;q++){const y=F[v*5+q];if(y<A[q])A[q]=y;if(y>B[q])B[q]=y;}}
        T.push({i:i0,n:j-i0,x:(A[0]+B[0])/2,y:(A[1]+B[1])/2,z:(A[2]+B[2])/2,r:Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])/2});}}
    d.i=O;return T;}
  function sube(g,copias,parte){const d=g.datos(),tr=parte&&trozos(d,parte),a=gl.createVertexArray();gl.bindVertexArray(a);const v=gl.createBuffer(),i=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,d.v,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,20,16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d.i,gl.STATIC_DRAW);let c=null;
    if(copias){c=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,c);for(const [k,n,o] of [[3,4,0],[4,3,16],[5,4,28]]){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,gl.FLOAT,false,NI*4,o);gl.vertexAttribDivisor(k,1);}}
    gl.bindVertexArray(null);return{a,v,i,c,n:d.n,t:d.i.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,k:0,T:tr||null,max:parte&&parte.max||1e9,x(){gl.deleteVertexArray(a);gl.deleteBuffer(v);gl.deleteBuffer(i);if(c)gl.deleteBuffer(c);}};}
  const copias=(m,d,fijo)=>{gl.bindBuffer(gl.ARRAY_BUFFER,m.c);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),fijo?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);m.k=d.length/NI;};
  /* copias quietas por cuadros del terreno: solo se dibujan los cuadros que se ven, y los lejanos con la forma liviana `m2`.
     `v` = {pl: planos de lo que se ve, e: ojo o nada, cer: hasta dónde va la forma completa, max: desde dónde ya no se distingue} */
  function cuadros(m,d,l,m2){const n=d.length/NI,M=new Map();for(let i=0;i<n;i++){const k=Math.floor(d[i*NI]/l)*4096+Math.floor(d[i*NI+2]/l);let a=M.get(k);if(!a)M.set(k,a=[]);a.push(i);}
    const o=new Float32Array(d.length),C=[];let j=0;for(const k of [...M.keys()].sort((a,b)=>a-b)){const a=M.get(k);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,h=2;const i0=j;for(const i of a){const b=i*NI,x=d[b],z=d[b+2],t=Math.max(d[b+7],d[b+9])/2+2;x0=Math.min(x0,x-t);x1=Math.max(x1,x+t);z0=Math.min(z0,z-t);z1=Math.max(z1,z+t);h=Math.max(h,d[b+8]*1.5);for(let q=0;q<NI;q++)o[j*NI+q]=d[b+q];j++;}
      C.push({i:i0,k:a.length,x:(x0+x1)/2,y:h/2,z:(z0+z1)/2,r:Math.hypot(x1-x0,h,z1-z0)/2});}
    copias(m,o,1);m.C=C;m.m2=m2;return m;}
  const planos=m=>{const f=i=>[m[i],m[4+i],m[8+i],m[12+i]],w=f(3),L=[];for(const i of [0,1])for(const s of [1,-1]){const q=f(i).map((x,j)=>w[j]+s*x),l=Math.hypot(q[0],q[1],q[2])||1;L.push(q.map(x=>x/l));}return L;};
  const dentro=(L,x,y,z,r)=>{for(const p of L)if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r)return false;return true;};
  const apunta=(b,c,i)=>{gl.bindVertexArray(b.a);gl.bindBuffer(gl.ARRAY_BUFFER,c);for(const [k,n,o] of [[3,4,0],[4,3,16],[5,4,28]])gl.vertexAttribPointer(k,n,gl.FLOAT,false,NI*4,i*NI*4+o);};
  function pintaQ(m,v){let a=null;const suelta=()=>{if(a){apunta(a.b,m.c,a.i);gl.drawElementsInstanced(gl.TRIANGLES,a.b.n,a.b.t,0,a.k);a=null;}};
    for(const c of m.C){const D=v.e?Math.hypot(c.x-v.e[0],c.y-v.e[1],c.z-v.e[2])-c.r:0;if(v.e&&D>v.max||!dentro(v.pl,c.x,c.y,c.z,c.r)){suelta();continue;}const b=m.m2&&(!v.e||D>v.cer)?m.m2:m;if(a&&a.b===b)a.k+=c.k;else{suelta();a={b,i:c.i,k:c.k};}}suelta();}
  const TACHO=TACT?1024:2048;
  function textura(src,o){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,o.i,o.f,gl.UNSIGNED_BYTE,src);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.m?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(o.m){gl.generateMipmap(gl.TEXTURE_2D);const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,TACT?4:8);}return t;}
  /* junta los cuatro dibujos en una textura y los difumina: el borde queda suave y las esquinas de las calles, redondeadas */
  function tapete(){const M=W3.mascara(),W=M.W,H=M.H,V='#version 300 es\nlayout(location=0)in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    const A=prog(V,'#version 300 es\nprecision highp float;in vec2 q;out vec4 o;uniform sampler2D a,b,c,d;uniform vec2 s;void main(){vec4 v=vec4(0.);float t=0.;for(int i=-7;i<=7;i++){float w=exp(-float(i*i)/18.);vec2 u=q+s*float(i);v+=w*vec4(texture(a,u).r,texture(b,u).r,texture(c,u).r,texture(d,u).r);t+=w;}o=v/t;}');
    const B=prog(V,'#version 300 es\nprecision highp float;in vec2 q;out vec4 o;uniform sampler2D a;uniform vec2 s;void main(){vec4 v=vec4(0.);float t=0.;for(int i=-7;i<=7;i++){float w=exp(-float(i*i)/18.);v+=w*texture(a,q+s*float(i));t+=w;}o=v/t;}');
    const T=M.c.map(c=>textura(c,{i:gl.R8,f:gl.RED})),F=[0,1].map(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(W))+1,gl.RGBA8,W,H);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f};});
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.viewport(0,0,W,H);gl.bindVertexArray(BUF.pan);gl.useProgram(A.p);gl.bindFramebuffer(gl.FRAMEBUFFER,F[0].f);T.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(A['abcd'[i]],i);});gl.uniform2f(A.s,2.1/W3.MR[2],0);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.useProgram(B.p);gl.bindFramebuffer(gl.FRAMEBUFFER,F[1].f);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,F[0].t);gl.uniform1i(B.a,0);gl.uniform2f(B.s,0,2.1/W3.MR[3]);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);for(const t of T)gl.deleteTexture(t);for(const f of F)gl.deleteFramebuffer(f.f);gl.deleteTexture(F[0].t);gl.deleteProgram(A.p);gl.deleteProgram(B.p);
    gl.bindTexture(gl.TEXTURE_2D,F[1].t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4);return{t:F[1].t,dz:M.dz};}
  function monta(){
    PO=prog(SH.VS,SH.FS);PS=prog(SH.VS,SH.FZ);PT=prog(SH.VP,SH.FP);PC=prog(SH.VC,SH.FC);PL=prog(SH.VL,SH.FL);PP=prog(SH.VX,SH.FX);PN=prog(SH.VN,SH.FN);PFO=prog(SH.VQ,SH.FQ);__foto.monta(gl,()=>pide());PT_.monta(gl);
    const plano=(d,n)=>{const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,n,gl.FLOAT,false,0,0);gl.bindVertexArray(null);return a;};
    BUF={calK:'',cal:null,pan:plano([-1,-1,3,-1,-1,3],2),sue:plano([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1],2)};
    TEX={};const T=tapete();TEX.m1=T.t;
    const ed=W3.edificios();BUF.edif=sube(ed,0,{l:220,c:[ed.cab,ed.term,ed.brz,ed.tej,ed.tej1].filter(x=>x!==undefined)});BUF.edif.cab=ed.cab;BUF.edif.term=ed.term;BUF.edif.brz=ed.brz;BUF.edif.tej=ed.tej;BUF.edif.tej1=ed.tej1;{const m=W3.G();HGR.afuera(m);BUF.hang=sube(m,0,{l:260});BUF.hin=Array.from({length:HGR.zonas},(_,z)=>{const m=W3.G();HGR.adentro(m,z);const b=sube(m);b.L=HGR.L.filter(h=>h.abre&&HGR.norte(h)===z);return b;});}BUF.marcas=sube(W3.marcas(),0,{orden:900});BUF.manchas=sube(W3.manchas(),0,{orden:900});BUF.piso=sube(CI.piso(),0,{orden:900});{const al=CI.alto();BUF.alto=sube(al,0,{l:450,c:[al.ani,al.ani1]});BUF.alto.ani=al.ani;BUF.alto.ani1=al.ani1;}BUF.cerros=null;
    {const l=CI.lucesMapa();TEX.lu=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,TEX.lu);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,l.w,l.h,0,gl.RG,gl.UNSIGNED_BYTE,l.u);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);}
    /* imagen satelital y relieve: se descomprimen aparte; mientras tanto, un verde apagado */
    {const g=new Uint8Array([92,104,78]);for(const n of ['cerca','lejos']){const t=TEX[n]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,g);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      EN.foto(n).then(i=>{if(gl.isContextLost()||TEX[n]!==t)return;TEX[n]=textura(i,{i:gl.RGB8,f:gl.RGB,m:1});gl.deleteTexture(t);pide();}).catch(()=>{});}}
    CI.relieve().then(m=>{if(gl.isContextLost())return;BUF.cerros=sube(m,0,{l:2500});pide();}).catch(()=>{});
    TEX.at=textura(W3.rotulos(),{i:gl.RGB8,f:gl.RGB,m:1});BUF.mart=sube(W3.martillos(),0,{orden:900});BUF.postes=sube(W3.postes(),0,{l:260,max:TACT?1500:2600});
    BUF.let=gl.createVertexArray();gl.bindVertexArray(BUF.let);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(W3.LET),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);BUF.letN=W3.LET.length/5;
    BUF.pun=gl.createBuffer();BUF.punA=gl.createVertexArray();gl.bindVertexArray(BUF.punA);gl.bindBuffer(gl.ARRAY_BUFFER,BUF.pun);for(const [k,n,o] of [[0,3,0],[1,3,12],[2,1,24]]){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,gl.FLOAT,false,28,o);}gl.bindVertexArray(null);
BUF.casas=sube(W3.casa(),1);BUF.autoL=sube(W3.auto(1),1);cuadros(BUF.casas,CI.casas(),450);BUF.carros=sube(W3.auto(),1);cuadros(BUF.carros,CI.parqueados(),60,BUF.autoL);BUF.trans=sube(W3.auto(),1);BUF.transL=sube(W3.auto(1),1);
    EQB={};for(const k in W3.EQ)EQB[k]=sube(W3.EQ[k],1);
    /* mapa de sombras */
    const s=TEX.so=gl.createTexture();BUF.soK='';gl.bindTexture(gl.TEXTURE_2D,s);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,TACHO,TACHO);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    BUF.fso=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,BUF.fso);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,s,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    /* v170: la sombra de lo que está quieto se guarda aparte y solo se rehace cuando cambia */
    {const q=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,q);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,TACHO,TACHO);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);BUF.fsq=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,BUF.fsq);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,q,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    MOD={};LISTO=true;}
  const modelo=(mod,cat)=>{const v=avDe(mod,cat),d=v.d,k=v.k+'_'+d.b+'_'+d.l;let m=MOD[k];if(!m){const f=q=>{const a=W3.avion3d(d,v.k,q);return{...a,...sube(a.g),n0:a.n0};};m=MOD[k]=f(1);m.lejos=f(0);m.mini=f(-1);m.k0=v.k;}return m;};
  const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;};
  const ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  /* h = ángulo del mapa (0 = oriente, crece hacia el sur); cab en grados, positivo = nariz arriba */
  /* dibuja una forma: en un sitio, o todas sus copias */
  const quieta=()=>{gl.vertexAttrib4f(3,0,0,0,-Math.PI/2);gl.vertexAttrib3f(4,1,1,1);gl.vertexAttrib4f(5,1,1,1,0);};
  let VIS=null; /* lo que se ve en esta pasada: {pl, e}; nada = se dibuja completo */
  const tramo=(b,i,n)=>gl.drawElements(gl.TRIANGLES,n,b.t,i*(b.t===gl.UNSIGNED_SHORT?2:4));
  const pinta1=(b,n,d=0)=>{n=(n===undefined?b.n:n)-d;if(n>0&&b.T&&VIS){gl.bindVertexArray(b.a);let i=0,k=0;const V=VIS,M=b.max*(V.kz||1);for(const c of b.T){if(c.i<d||c.i+c.n>d+n||!dentro(V.pl,c.x,c.y,c.z,c.r)||V.e&&M<1e8&&Math.hypot(c.x-V.e[0],c.y-V.e[1],c.z-V.e[2])-c.r>M)continue;if(k&&i+k===c.i)k+=c.n;else{if(k)tramo(b,i,k);i=c.i;k=c.n;}}if(k)tramo(b,i,k);return;}
    if(n>0){gl.bindVertexArray(b.a);gl.drawElements(gl.TRIANGLES,n,b.t,d*(b.t===gl.UNSIGNED_SHORT?2:4));}};
  const pintaC=b=>{if(!b.k)return;gl.bindVertexArray(b.a);gl.drawElementsInstanced(gl.TRIANGLES,b.n,b.t,0,b.k);};

  /* ---------- cámara ---------- */
  const C3={m:'libre',tx:mx(7450),tz:mz(4300),d:1500,yaw:.55,p:.5,oy:0,op:.24,od:0,ly:0,lp:0};
  const YT=(()=>{const b=W3.EDI.find(b=>b.n==='T1');if(!b)return 3.6;const n=b.p.length;return Math.atan2(b.p.reduce((a,p)=>a+p[0],0)/n-TORRE[0],-(b.p.reduce((a,p)=>a+p[1],0)/n-TORRE[2]));})(); /* la torre arranca mirando al terminal */
  /* v170: si el equipo no alcanza a dibujar fluido, baja un escalón: [nitidez, acabado de 52a1, detalle (0 completo, 1 y 2 más liviano de lejos)].
     El escalón se recuerda en este equipo; si vuelve a sobrar, sube otra vez. Quieto y con equipo que alcanza (`FINO`), va completo */
  const ESCA=TACT?[[1,1,0],[.86,1,0],[.76,1,1],[.68,0,1],[.58,0,2],[.48,0,2]]:[[1,2,0],[1,1,0],[.86,1,0],[.74,1,1],[.62,1,1],[.52,0,2]],LENTO=TACT?40:30,HOLGA=TACT?36:21;
  let ESC=0,TOPE=0,LEN=LENTO*.6,CUA=0,BIEN=0,RARO=0,FINO=0,finT=0,NIT=1,DET=0;try{ESC=Math.max(0,Math.min(ESCA.length-1,(+localStorage.getItem('psn_v170_fluidez')||0)-1));}catch(e){}
  const ponEsc=i=>{ESC=i;[NIT,PT_.nivel,DET]=ESCA[i];};ponEsc(ESC);
  const guardaEsc=()=>{try{localStorage.setItem('psn_v170_fluidez',ESC);}catch(e){}};
  /* x = milisegundos de un cuadro. Uno solo muy largo (cambiar de pestaña, cargar algo) no cuenta */
  function mide1(x,a){if(FINO)return;if(x>LEN*3&&!RARO){RARO=1;return;}RARO=0;LEN=LEN*.9+Math.min(x,500)*.1;
    if(LEN>LENTO&&ESC<ESCA.length-1){ponEsc(Math.min(ESCA.length-1,ESC+(LEN>LENTO*2?2:1)));TOPE=ESC;LEN=LENTO*.6;BIEN=a;guardaEsc();}else if(LEN>HOLGA)BIEN=a;
    else if(a-BIEN>5000&&ESC>TOPE){ponEsc(ESC-1);BIEN=a;guardaEsc();}else if(a-BIEN>40000&&TOPE>0){TOPE--;BIEN=a;}}
  /* reproduciendo, el tiempo entre cuadros; moviendo la cámara con la hora quieta, lo que tarda en llegar el siguiente */
  let JUG=false;const mideCuadro=()=>{const a=performance.now(),d=a-CUA;CUA=a;if(V.juega){if(JUG)mide1(d,a);JUG=true;}else{JUG=false;if(!FINO&&DE.size)requestAnimationFrame(()=>mide1(performance.now()-a,performance.now()));}};
  /* v167: hangares. HAV = aviones de la foto frente a ellos: se dibujan igual que los demás, pero no son de la operación ni se eligen */
  const HAV=HGR.AV;for(const a of HAV){a.x=a.X*SC+CX;a.y=a.Z*SC+CY;a.h=a.hs;}
  let SELH=null,HAC=[],HIC=[];
  let SELI=null,HS=new Map(),LAV=[],TV=0,PV=ID,OJO=[0,0,0];
  const suave=(a,t)=>{let q=HS.get(a.id);if(!q||Math.abs(t-q.t)>6||a.park){q={h:a.h,t};HS.set(a.id,q);return a.h;}
    const g=.22*Math.abs(t-q.t);let d=a.h-q.h;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;q.h+=Math.max(-g,Math.min(g,d));q.t=t;return q.h;};
  let PIE=null; /* v164: quien camina por la terminal pone la cámara (53a) */
  function camara(){
    let e,f;if(C3.m==='pie'&&PIE)return PIE;const s=LAV.find(a=>a.id===SELI),dir=(y,p)=>[Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)]; /* y = rumbo en radianes */
    if((C3.m==='seguir'||C3.m==='cabina')&&s){
      const m=modelo(s.mod,s.cat),r=s.hs+Math.PI/2,c=[mx(s.x),s.alt||0,mz(s.y)];
      if(C3.m==='cabina'){f=dir(r+C3.ly,C3.lp-.05+(s.pitch||0)*rad*.6);const a=dir(r,0);e=[c[0]+a[0]*m.ojo[1],c[1]+m.ojo[0]+m.ojo[1]*Math.sin((s.pitch||0)*rad),c[2]+a[2]*m.ojo[1]];}
      else{const D=C3.od||m.L*2.4;f=dir(r+C3.oy,-C3.op);e=[c[0]-f[0]*D,Math.max(2,c[1]+m.yc-f[1]*D),c[2]-f[2]*D];}
    }else if(C3.m==='torre'){e=TORRE;let y=C3.ly+YT,p=C3.lp-.09;
      if(s&&!C3.lib){const d=[mx(s.x)-e[0],(s.alt||0)+4-e[1],mz(s.y)-e[2]];y=Math.atan2(d[0],-d[2]);p=Math.atan2(d[1],Math.hypot(d[0],d[2]));C3.ly=y-YT;C3.lp=p+.09;}f=dir(y,p);}
    else{f=dir(C3.yaw,-C3.p);e=[C3.tx-f[0]*C3.d,Math.max(3,-f[1]*C3.d),C3.tz-f[2]*C3.d];}
    return{e,f};}
  function vista(e,f,w,h,fov){
    const n=C3.m==='pie'?.12:C3.m==='cabina'?.8:C3.m==='seguir'?Math.min(2,(C3.od||90)*.04):C3.m==='torre'?3:lim(C3.d*.012,.3,3),fa=C3.m==='pie'?9000:26000,z=norma(f.map(x=>-x)),x=norma(cruz([0,1,0],z)),y=cruz(z,x),t=1/Math.tan(fov/2);
    const v=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-pto(x,e),-pto(y,e),-pto(z,e),1]);
    const p=new Float32Array([t*h/w,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0]);return{pv:mul(p,v),x,y,z,v,p,n,fa};}
  const proy=p=>{const w=PV[3]*p[0]+PV[7]*p[1]+PV[11]*p[2]+PV[15];if(w<=0)return null;return[(PV[0]*p[0]+PV[4]*p[1]+PV[8]*p[2]+PV[12])/w*.5+.5,.5-(PV[1]*p[0]+PV[5]*p[1]+PV[9]*p[2]+PV[13])/w*.5,w];};

  /* ---------- foto aérea del piso ---------- */
  /* 2 = con la ciudad cercana; 0 = solo el aeropuerto. Se recuerda en este equipo */
  let CIU=2;try{CIU=localStorage.getItem('psn_v157_ciudad')==='0'?0:2;}catch(e){}
  /* la foto aérea es el piso de fábrica (52f); el botón la quita y deja el piso dibujado */
  let conFoto=true;
  function foto(on){conFoto=on;const b=$('simFoto');if(b)b.classList.toggle('on',on);pide();}

  /* ---------- lo que cambia en el piso: calles cerradas, PSN cerradas y la ruta elegida ---------- */
  function calcomanias(t,CE){
    const X=RG.aHora(t,()=>RG.act().filter(r=>r.k==='calle'&&r.max==='').map(r=>[r.id,r.c.map(c=>[...RG.tramo(c,r.e)])]));
    const s=V.sel,ru=s&&s.tr&&TY.fin(s.tr)>t?s:null,k=[...X.map(x=>x[0]),[...CE.keys()].sort(),ru?ru.i+ru.k:'',(LKO||[]).length].join('|');
    if(k===BUF.calK)return;BUF.calK=k;
    const m=G(),{N,E}=__plat.red,co=(r,g,b)=>[r,g,b,MA.color];
    if(ru){const T=ru.tr.T,L=[];for(let i=0;i<=T.n;i+=2)if(T.z[i]<1){const p=[T.x[i]-CX/SC,T.y[i]-CY/SC],u=L[L.length-1];if(!u||Math.hypot(p[0]-u[0],p[1]-u[1])>5)L.push(p);}m.cinta(L,.8,co(.02,.50,.75));}
    for(const [,L] of X)for(const l of L)for(const u of l)m.cinta(met([N[E[2*u].f],N[E[2*u].t]]),14,co(.50,.05,.04));
    for(const id of CE.keys()){const q=TY.sitioDe(id,null,P[id].max),x=q.x-CX/SC,z=q.y-CY/SC,r=13;for(const g of [1,-1])m.cinta([[x-r*.7,z-r*.7*g],[x+r*.7,z+r*.7*g]],2.4,co(.62,.05,.05));
      const L=[];for(let j=0;j<=24;j++)L.push([x+Math.cos(j*Math.PI/12)*r,z+Math.sin(j*Math.PI/12)*r]);m.cinta(L,1.8,co(.62,.05,.05));}
    if(BUF.cal)BUF.cal.x();BUF.cal=m.I.length?sube(m):null;}

  /* ---------- puentes de abordaje y vehículos de servicio (los calcula 52d-sim-servicio.js) ---------- */
  let ULT={};
  function equipos(t,no){const L=ULT=window.__serv?__serv.copias(t,LAV,modelo,OJO,TACT?700:1500):{};L.haz=haces(t,no);const pl=planos(PV);for(const k in EQB){let d=L[k]||[];/* lo que queda lejos de la vista no se manda a dibujar; 90 m de margen por su sombra */if(k!=='haz'&&d.length){const o=[];for(let i=0;i<d.length;i+=NI)if(dentro(pl,d[i],d[i+1],d[i+2],90))for(let j=0;j<NI;j++)o.push(d[i+j]);d=o;}if(d.length||EQB[k].k)copias(EQB[k],d);}}

  /* ---------- un cuadro ---------- */
  const mez=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f),lim=(x,a,b)=>Math.max(a,Math.min(b,x));
  /* hacia dónde está el sol: [oriente, arriba, sur] */
  function astro(t){const R=V.real,d=new Date(((R||Date.now()/1000-18000-43200)+(R?-18000:0)+43200)*1000),n=(d-Date.UTC(d.getUTCFullYear(),0,0))/864e5,b=2*Math.PI*(n-81)/364,ec=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b),de=-23.44*rad*Math.cos(2*Math.PI*(n+10)/365.24),la=4.7*rad,H=(t/3600-12+(ec+3.4)/60)*15*rad;
    return[-Math.cos(de)*Math.sin(H),Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(H),-(Math.cos(la)*Math.sin(de)-Math.sin(la)*Math.cos(de)*Math.cos(H))];}
  const PUEN=new Set(['rotonda','tunel','marco','cabina','travesa','pata','bogie','escaserv']); /* puentes: al caminar se usan los del interior, que se pisan */
  /* deja la tarjeta gráfica como la espera este archivo, después de que dibuja el interior (three.js) */
  function limpia(){for(const k of ['CULL_FACE','BLEND','STENCIL_TEST','SCISSOR_TEST','POLYGON_OFFSET_FILL','SAMPLE_ALPHA_TO_COVERAGE'])gl.disable(gl[k]);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.colorMask(true,true,true,true);gl.blendEquation(gl.FUNC_ADD);gl.clearDepth(1);gl.stencilMask(255);gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL);for(const k of ['UNPACK_ROW_LENGTH','UNPACK_SKIP_ROWS','UNPACK_SKIP_PIXELS'])gl.pixelStorei(gl[k],0);gl.activeTexture(gl.TEXTURE0);}
  let TRA=0,CUA0=0;
  function dibuja(t){
    TV=t;if(!gl||!LISTO||C3.m==='plano')return;
    mideCuadro();const w=innerWidth,h=innerHeight,r=(FINO?1:NIT)*(TACT?Math.min(devicePixelRatio||1,Math.sqrt(1.3e6/(w*h))):Math.min(devicePixelRatio||1,Math.sqrt(3.4e6/(w*h)),2)),W=Math.round(w*r),H=Math.round(h*r),r2=Math.min(devicePixelRatio||1,2);
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
    const W2=Math.round(w*r2),H2=Math.round(h*r2);if(tx.width!==W2||tx.height!==H2){tx.width=W2;tx.height=H2;}
    LAV=aviones(t);for(const a of LAV)a.hs=suave(a,t);
    if(YO){const i=LAV.findIndex(a=>a.id===YO.sin);if(i>=0)LAV.splice(i,1);LAV.push({...YO,hs:YO.h});}
    const CE=cerradas(LAV);calcomanias(t,CE);
    /* luz según el día y la hora: la posición real del sol en Bogotá (en junio pasa por el norte; en diciembre, por el sur) */
    const SO=astro(t),el=SO[1],dia=lim((el+.12)/.34,0,1),cre=Math.exp(-(el*el)/.030)*lim((el+.20)/.14,0,1),noche=1-lim((el+.05)/.15,0,1),di=lim(el/.10,0,1);
    let cen=mez([.006,.010,.030],[.085,.215,.52],dia),hor=mez(mez([.024,.030,.055],[.46,.58,.70],dia),[.88,.38,.15],cre*.62);
    const CM=window.__clima3d?__clima3d.en(t):null,GR=CM?Math.max(CM.gris,CM.niebla):0;if(GR){const g=mez([.022,.026,.036],[.44,.48,.52],dia);cen=mez(cen,g.map(x=>x*.82),GR*.85);hor=mez(hor,g,GR*.85);}
    /* de día manda el sol; de noche queda el resplandor del cielo, que viene de arriba y no hace sombra */
    const deDia=el>0,sol=deDia?norma([SO[0],Math.max(el,.045),SO[2]]):[.12,.985,.12],baja=1-lim(el/.42,0,1),luz=deDia?mez([1.66,1.52,1.30],[1.70,.74,.26],baja*baja).map(x=>x*di*(1-.8*GR)):[.020,.027,.050].map(x=>x*lim(-el/.12,0,1)),amb=mez([.040,.050,.085],mez([.27,.33,.42],[.31,.27,.31],cre*.7),dia);
    let {e,f}=camara();const fov=(C3.m==='torre'?(C3.zt||38):C3.m==='pie'?(w<h?74:58):C3.m==='cabina'?62:45)*rad,vw3=C3.m==='pie'?[0,0]:lateral(w,h),N3=IN(),con=N3&&N3.listo;
    if(con){PIE=N3.prepara({t,e,f,fov,w,h,sol,luz,amb,hor,nie:CM&&CM.nie?CM.nie*Math.max(1,e[1]/150):0});if(C3.m==='pie'&&PIE){e=PIE.e;f=PIE.f;}}
    const q=vista(e,f,w,h,fov);PV=q.pv;OJO=e;
    /* deja el centro de la escena donde no tapa el panel */
    const cor=new Float32Array(ID);cor[12]=vw3[0];cor[13]=vw3[1];PV=mul(cor,PV);
    const PLV=planos(PV),cab=C3.m==='cabina'?SELI:null,s=LAV.find(a=>a.id===SELI);
    for(const a of LAV){const X=mx(a.x)-e[0],Y=(a.alt||0)-e[1],Z=mz(a.y)-e[2];a.D=Math.hypot(X,Y,Z);a.ve=X*f[0]+Y*f[1]+Z*f[2]>-80;a.vi=a.ve&&dentro(PLV,X+e[0],Y+e[1]+5,Z+e[2],45);}
    HAC=HAV.filter(a=>{const X=a.X-e[0],Z=a.Z-e[2];a.D=Math.hypot(X,e[1],Z);a.ve=X*f[0]-e[1]*f[1]+Z*f[2]>-40;a.vi=a.ve&&dentro(PLV,a.X,5,a.Z,45);return a.D<3200*lim(38*rad/fov,1,4)&&!LAV.some(b=>(b.alt||0)<5&&Math.hypot(mx(b.x)-a.X,mz(b.y)-a.Z)<22);});
    HIC=BUF.hin.filter(b=>b.L.some(h=>Math.hypot(h.x[0]-e[0],h.x[1]-e[2],e[1])<700*lim(38*rad/fov,1,8)));
    {const c=C3.m==='libre'?[C3.tx,C3.tz]:s?[mx(s.x),mz(s.y)]:[e[0],e[2]];faros(t,noche,...c);}equipos(t,noche);
    if(BUF.trans){const g=V.juega?lim(t-TRA,0,4*(performance.now()-CUA0)/1000):0;CUA0=performance.now();TRA=t;if(g>0||!BUF.TR)BUF.TR=CI.transito(g);const a=[],b=[],R=BUF.TR,D=220*220;for(let i=0;i<R.length;i+=NI){const X=R[i]-e[0],Y=R[i+1]-e[1],Z=R[i+2]-e[2],l=X*X+Y*Y+Z*Z;if(l>7.8e6)continue;const o=l<D?a:b;for(let j=0;j<NI;j++)o.push(R[i+j]);}copias(BUF.trans,a);copias(BUF.transL,b);}
    /* sombras: un cuadrado alrededor de lo que se mira */
    let ce,al;if((C3.m==='seguir'||C3.m==='cabina')&&s){ce=[mx(s.x),0,mz(s.y)];al=lim((C3.m==='cabina'?120:(C3.od||90))*1.7,90,1500);}else if(C3.m==='torre'){const k=Math.min(900,s?s.D:700);ce=[e[0]+f[0]*k,0,e[2]+f[2]*k];al=TACT?380:560;}else if(C3.m==='pie'){ce=[e[0]+f[0]*60,0,e[2]+f[2]*60];al=150;}else{ce=[C3.tx,0,C3.tz];al=lim(C3.d*1.15,70,2600);}
    /* v170: el tamaño, el centro y el sol de las sombras van por pasos: mientras no cambien, la sombra de lo quieto es la misma y no se rehace.
       El sol se corre un cuarto de grado por minuto */
    al=Math.pow(2,Math.ceil(Math.log2(al*1.06)*4)/4);
    const S1=deDia?astro(Math.round(t/60)*60):null,zl=S1?norma([S1[0],Math.max(S1[1],.045),S1[2]]):sol,xl=norma(cruz([0,1,0],zl)),yl=cruz(zl,xl),pas=2*al/TACHO*Math.round(TACHO/20),cx=Math.round(pto(ce,xl)/pas)*pas,cy=Math.round(pto(ce,yl)/pas)*pas,cz=Math.round(pto(ce,zl)/pas)*pas,F=1800+pas;
    ce=[0,1,2].map(i=>xl[i]*cx+yl[i]*cy+zl[i]*cz);
    const ms=new Float32Array([xl[0]/al,yl[0]/al,-zl[0]/F,0,xl[1]/al,yl[1]/al,-zl[1]/F,0,xl[2]/al,yl[2]/al,-zl[2]/F,0,-cx/al,-cy/al,cz/F,1]);
    const nc=C3.m==='torre'?BUF.edif.cab:BUF.edif.n;
    const VS={pl:planos(ms)},kz=lim(38*rad/fov,1,8),kd=kz*[1,.65,.45][DET],VV={pl:planos(PV),e,kz:kd,cer:150*kd,max:2600*kd},VC={pl:VV.pl,e,cer:0,max:(TACT?[7000,4500,3000]:[1e9,7000,4000])[DET]};
    /* so: 0 = la imagen; 1 = sombra de lo quieto; 2 = sombra de lo que se mueve */
    const MEN=/^(persona|cono|pierna|brazo|baston|haz|calzo|cajon|cajonT)$/;
    const mundo=(P0,so)=>{quieta();gl.uniform1f(P0.cab,0);VIS=so?VS:VV;if(so!==2){if(CIU!==2&&!so)gl.uniform1f(P0.solo,1);if(con&&!so){pinta1(BUF.edif,BUF.edif.term);pinta1(BUF.edif,nc,C3.m==='pie'?BUF.edif.cab:BUF.edif.brz);}else pinta1(BUF.edif,nc);pinta1(BUF.hang);if(!so||al<700){if(!so)gl.uniform1f(PO.den,.12+.55*noche);for(const b of HIC)pinta1(b);if(!so)gl.uniform1f(PO.den,0);}if(!so||al<900)pinta1(BUF.postes);if(con){pinta1(BUF.alto,BUF.alto.ani);pinta1(BUF.alto,undefined,BUF.alto.ani1);}else pinta1(BUF.alto);if(!so||al<700){pintaQ(BUF.carros,so?VS:VV);if(!so){pintaC(BUF.trans);pintaC(BUF.transL);}}if(!so)gl.uniform1f(P0.solo,0);if(CIU===2){if(!so&&BUF.cerros)pinta1(BUF.cerros);if(!so||al>380)pintaQ(BUF.casas,so?VS:VC);}}else if(al<700){pintaC(BUF.trans);pintaC(BUF.transL);}VIS=null;
      if(so!==1)for(const k in EQB)if(k!=='haz'&&!(so&&al>450&&MEN.test(k))&&!(C3.m==='pie'&&!so&&PUEN.has(k)))pintaC(EQB[k]);quieta();
      for(const a of HAC.length?LAV.concat(HAC):LAV){if(a.id===cab&&!so||!so&&!a.vi||so&&(so===1)!==!!a.park)continue;const X=mx(a.x),Z=mz(a.y);if(so&&Math.hypot(X-ce[0],Z-ce[2])>al*1.6+60)continue;const M=modelo(a.mod,a.cat),m=so?(al>900?M.mini:al>220?M.lejos:M):a.D>(TACT?900:1500)*kd?M.mini:a.D>(TACT?260:520)*kd?M.lejos:M;
        if(!so){const k=W3.aerolinea(a.v),A=AER[k],ca=/^E/.test(a.psn||'')&&a.park||/F$|CARGO|cargo|UPS|ups|DHL|FedEx|ATLAS|Kalitta|AEROSUCRE/.test((a.mod||'')+A[0]),cl=A[1][0]+A[1][1]+A[1][2]>1.9,cu=a.yo?[.55,.85,.95]:A[4]||[.66,.67,.69];gl.vertexAttrib3f(4,...(a.yo?[.01,.45,.65]:A[1]));
          gl.uniform4f(PO.fus,M.L,M.r,M.yc,lucesDe(a,t).mot?1:0);gl.uniform4f(PO.liv,cl||A[4]&&k!=='FF'?2:1,M.p2||0,(ca?2:0)+(/^(AV|QT|LA|L7|4C|P5|JA|VE|5X|FX|K4|2K|VB|G3|AD|H2)$/.test(k)&&!ca?1:0)||(ca?2:0),k==='D5'||k==='NK'?0:1);{const l=lucesDe(a,t),n=Math.pow(noche,.7);gl.uniform3f(PO.lz,l.log?n:0,l.ala?n:0,l.rod||l.ate?n:0);}gl.uniform3fv(PO.tcu,cu);gl.uniform3fv(PO.tmo,A[2]||[.60,.61,.63]);gl.uniform2f(PO.let_,k?(AT.an[k]||0)/44:0,IND[k]||0);gl.uniform1f(PO.inte,a.park&&!a.sig&&a.has-t>14400?.12:1);}
        gl.vertexAttrib4f(3,X,a.alt||0,Z,a.hs);gl.uniform1f(P0.cab,(a.pitch||0)*rad);pinta1(m,(a.alt||0)>380?m.n0:undefined);}};
    gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
    gl.viewport(0,0,TACHO,TACHO);
    if(deDia){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);gl.useProgram(PS.p);gl.uniformMatrix4fv(PS.pv,false,ms);
      const k=ms.join()+'|'+nc+CIU+(con?1:0)+'|'+(BUF.cerros?1:0)+HIC.map(b=>BUF.hin.indexOf(b)).join()+'|'+LAV.filter(a=>a.park).map(a=>a.id+a.psn+a.mod).join()+'|'+HAC.map(a=>HAV.indexOf(a)).join();
      if(k!==BUF.soK){BUF.soK=k;gl.bindFramebuffer(gl.FRAMEBUFFER,BUF.fsq);gl.clear(gl.DEPTH_BUFFER_BIT);mundo(PS,1);}
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,BUF.fsq);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,BUF.fso);gl.blitFramebuffer(0,0,TACHO,TACHO,0,0,TACHO,TACHO,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,BUF.fso);
      mundo(PS,2);gl.disable(gl.POLYGON_OFFSET_FILL);}
    else{gl.bindFramebuffer(gl.FRAMEBUFFER,BUF.fso);gl.clear(gl.DEPTH_BUFFER_BIT);}
    const FB=PT_.empieza(W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,FB);gl.viewport(0,0,W,H);gl.clearColor(...hor,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const FT=conFoto?__foto.lista(e,f,fov*Math.max(1,w/h)):[];
    [TEX.m1,TEX.at,TEX.so,FT.length?FT[0].t:TEX.at].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x);});
    const [p1,p2]=[['14L','32R'],['14R','32L']].map(([a,b])=>met([GEO.rw[a],GEO.rw[b]]).flat()),nie0=mez([6500],[11000],dia)[0],nie=CM&&CM.nie?Math.min(nie0,CM.nie*Math.max(1,e[1]/150)):nie0; /* v172: la niebla es una capa baja; desde arriba se atraviesa menos */
    const usa=p=>{gl.useProgram(p.p);const v3=(n,x)=>p[n]!==undefined&&gl.uniform3fv(p[n],x),v1=(n,x)=>p[n]!==undefined&&gl.uniform1f(p[n],x),v4=(n,x)=>p[n]!==undefined&&gl.uniform4fv(p[n],x),s1=(n,x)=>p[n]!==undefined&&gl.uniform1i(p[n],x);
      if(p.pv)gl.uniformMatrix4fv(p.pv,false,PV);if(p.ms)gl.uniformMatrix4fv(p.ms,false,ms);v3('ojo',e);v3('sol',sol);v3('luz',luz);v3('amb',amb);v3('hor',hor);v3('cen',cen);v1('nie',nie);v1('nub',CM?CM.nub:-1);v1('nieb',CM?CM.niebla/Math.max(1,e[1]/150):0);v1('noche',noche);v1('seg',t);v1('txs',1/TACHO);v1('solo',p===PT&&CIU!==2?1:0);v1('alc',al);v4('MR',W3.MR);v4('pi1',p1);v4('pi2',p2);if(p.nfa!==undefined){gl.uniform1i(p.nfa,FAN);if(FAN){gl.uniform4fv(p.faP,FAP);gl.uniform4fv(p.faD,FAD);}}s1('M1',0);s1('AT',1);s1('SO',2);s1('LU',4);s1('F1',5);s1('F2',6);v4('c1',EN.cuadros.cerca);v4('c2',EN.cuadros.lejos);};
    [TEX.lu,TEX.cerca,TEX.lejos].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE4+i);gl.bindTexture(gl.TEXTURE_2D,x);});
    const ta=Math.tan(fov/2);gl.disable(gl.DEPTH_TEST);
    usa(PC);gl.uniform3fv(PC.fr,q.z.map((z,i)=>-z-q.x[i]*vw3[0]*ta*w/h-q.y[i]*vw3[1]*ta));gl.uniform3fv(PC.de,q.x.map(x=>x*ta*w/h));gl.uniform3fv(PC.ar,q.y.map(y=>y*ta));gl.bindVertexArray(BUF.pan);gl.drawArrays(gl.TRIANGLES,0,3);
    usa(PT);if(PT.FO!==undefined)gl.uniform1i(PT.FO,3);gl.uniform1f(PT.cf,FT.length?1:0);gl.uniform4fv(PT.fr,FT.length?FT[0].r:[0,0,1,1]);gl.bindVertexArray(BUF.sue);gl.drawArrays(gl.TRIANGLES,0,6);
    usa(PO);gl.uniform1f(PO.cab,0);quieta();if(CIU!==2)gl.uniform1f(PO.solo,1);VIS=VV;pinta1(BUF.piso);pinta1(BUF.marcas);gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);pinta1(BUF.manchas);VIS=null;gl.disable(gl.BLEND);
    usa(PL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(PL.piso,1);gl.bindVertexArray(BUF.let);gl.drawArrays(gl.TRIANGLES,0,AT.p0);
    /* encima de lo dibujado, la foto (transparente donde no sirve); y sobre ella, los martillos de cada PSN */
    if(FT.length){usa(PFO);gl.uniform1i(PFO.FO,3);gl.uniform1f(PFO.solo,CIU!==2?1:0);gl.activeTexture(gl.TEXTURE3);gl.bindVertexArray(BUF.sue);for(const q of FT){gl.bindTexture(gl.TEXTURE_2D,q.t);gl.uniform4fv(PFO.rq,q.r);gl.drawArrays(gl.TRIANGLES,0,6);}}
    gl.disable(gl.BLEND);usa(PO);quieta();VIS=VV;pinta1(BUF.mart);VIS=null;if(EQB.haz.k){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);pintaC(EQB.haz);quieta();}
    usa(PL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(PL.piso,1);gl.bindVertexArray(BUF.let);gl.drawArrays(gl.TRIANGLES,AT.p0,AT.piso-AT.p0);gl.disable(gl.BLEND);
    if(BUF.cal&&!document.body.classList.contains('hud-off')){usa(PO);gl.enable(gl.BLEND);gl.blendColor(0,0,0,.62);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);quieta();pinta1(BUF.cal);gl.disable(gl.BLEND);}
    /* de noche: la sombra que hace cada avión y cada equipo con los tres mástiles que más lo alumbran */
    if(noche>.05){const c=(C3.m==='seguir'||C3.m==='cabina')&&s?[mx(s.x),mz(s.y)]:C3.m==='torre'?[ce[0],ce[2]]:[C3.tx,C3.tz],Q=CI.MAS.map(m=>[Math.hypot(m[0]-c[0],m[1]-c[1]),m]).sort((a,b)=>a[0]-b[0]).slice(0,W3.NM).map(m=>m[1]);
      usa(PN);gl.uniform4fv(PN['mas[0]'],Q.flatMap(m=>[m[0],m[1],m[2],620*.8]));gl.uniform1i(PN.nm,Q.length);gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.STENCIL_TEST);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);
      for(let j=0;j<(TACT?2:3);j++){gl.clear(gl.STENCIL_BUFFER_BIT);gl.stencilFunc(gl.EQUAL,0,255);gl.uniform1i(PN.cual,j);if(C3.m!=='libre'||C3.d<900)for(const k in EQB)if(EQB[k].k&&!MEN.test(k))pintaC(EQB[k]);
        gl.vertexAttrib4f(5,1,1,1,0);for(const a of HAC.length?LAV.concat(HAC):LAV){if((a.alt||0)>1||!a.ve||a.D>1100)continue;const X=mx(a.x),Z=mz(a.y);if(Math.hypot(X-c[0],Z-c[1])>600)continue;gl.vertexAttrib4f(3,X,0,Z,a.hs);{const m=modelo(a.mod,a.cat);pinta1(a.D>500*kd?m.mini:a.D>160*kd?m.lejos:m);}}}
      gl.disable(gl.STENCIL_TEST);gl.disable(gl.BLEND);}
    gl.enable(gl.DEPTH_TEST);usa(PO);mundo(PO,0);
    usa(PL);gl.uniform1f(PL.piso,0);gl.bindVertexArray(BUF.let);gl.drawArrays(gl.TRIANGLES,AT.piso,AT.hg0-AT.piso);gl.uniform1f(PL.piso,-1);for(const [i,n,k] of AT.hg){gl.uniform3fv(PL.tin,k);gl.drawArrays(gl.TRIANGLES,i,n);}
    if(con){gl.bindVertexArray(null);const P=new Float32Array(q.p);P[8]=-vw3[0];P[9]=-vw3[1];N3.dibuja(FB,W,H,q.v,P);limpia();gl.bindFramebuffer(gl.FRAMEBUFFER,FB);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);}
    luces(t,noche,W,H,ta,cab);gl.bindVertexArray(null);
    PT_.termina({n:q.n,f:q.fa,tx:ta*w/h,ty:ta,cx:vw3[0],cy:vw3[1],noche,rad:C3.m==='pie'?.9:1.5});
    rotulos(w,h,r2,CE,cab);if(CM&&CM.llu&&C3.m!=='pie')__clima3d.lluvia(c2,w,h,r2,t,e[1],noche);ficha();
  }
  /* corrimiento de la imagen para centrarla en lo que el panel deja libre */
  function lateral(w,h){const p=$('plPanel');if(!p||p.hidden)return[0,0];const r=p.getBoundingClientRect();if(r.width>w*.6)return[0,Math.min(.5,(h-r.top)/h*.8)];return[-Math.min(.5,(w-r.left)/w),0];}
  /* luces de pista, de calle, de los postes y de los aviones */
  let LFI=null;
  function lucesFijas(){if(LFI)return LFI;const d=[],p=(x,y,z,c,s)=>d.push(x,y,z,...c,s);
    for(const [a,b] of [['14L','32R'],['14R','32L']]){const [A,B]=met([GEO.rw[a],GEO.rw[b]]),l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l],q=(s,o,c,k,y=.4)=>p(A[0]+u[0]*s-u[1]*o,y,A[1]+u[1]*s+u[0]*o,c,k);
      for(let s=0;s<=l;s+=60)for(const o of [-24,24])q(s,o,s>l-600||s<600?[1,.80,.35]:[1,.95,.82],2.2);for(let s=30;s<l;s+=30)q(s,0,[1,.97,.9],1.3);
      for(const [s,g] of [[0,-1],[l,1]]){for(let i=-6;i<=6;i++)q(s+g*3,i*3.6,[.1,1,.35],2.2);for(let k=1;k<=24;k++){for(const o of [-1.5,0,1.5])q(s+g*30*k,o,[1,.96,.86],2.4,1);if(k===10)for(let o=-15;o<=15;o+=3)q(s+g*300,o,[1,.96,.86],2.4,1);}for(let i=0;i<4;i++)q(s-g*380,(33+i*9),i<2?[1,1,1]:[1,.08,.05],3);}}
    for(const t of TAXI){const L=met(t.pts);let r=0;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(;r<l;r+=22)p(a[0]+(b[0]-a[0])*r/l,.15,a[1]+(b[1]-a[1])*r/l,[.05,.95,.35],.85);r-=l;}}
    for(const m of CI.MAS){const u=[Math.cos(m[4]),Math.sin(m[4])];for(const b of [-1.5,-.5,.5,1.5])p(m[0]+u[0]*.7-u[1]*b,m[2]+.5,m[1]+u[1]*.7+u[0]*b,[.93,.97,1],3.6);}
    for(const q of CI.POS)p(q[0]+q[3]*2,q[2]+.1,q[1]+q[4]*2,[1,.86,.62],2.2);
    /* alumbrado de las vías de la ciudad */
    for(const v of EN.vias)if(v.k<4&&!v.tunel){let r=0;for(let i=1;i<v.p.length;i++){const a=v.p[i-1],b=v.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;for(;r<l;r+=38){const x=a[0]+(b[0]-a[0])*r/l,z=a[1]+(b[1]-a[1])*r/l;if(!CI.POS.some(q=>Math.hypot(q[0]-x,q[1]-z)<30))p(x,9,z,[1,.84,.60],2.6);}r-=l;}}
    p(TORRE[0],87,TORRE[2],[1,.1,.08],4);return LFI=d;}
  /* qué luces lleva prendidas un avión, como en la operación real:
     - baliza roja: desde antes de prender motores (en el empuje) hasta que se apagan en la PSN. Remolcado sin motores no la lleva;
       el estándar de OPAIN deja acercarse al personal cuando está apagada.
     - navegación (roja izquierda, verde derecha, blanca atrás): siempre que se mueve, y parqueado cuando está energizado.
     - estroboscópicas: desde que entra a la pista, en vuelo y hasta que la libera; también al cruzar una pista.
     - aterrizaje: en la carrera, en ascenso y en final. Rodaje: solo si rueda con sus motores.
     `mot` = motores prendidos; `cab_` = cabina iluminada; `log` = luz del logo en la cola */
  const RWS=[['14L','32R'],['14R','32L']].map(([a,b])=>met([GEO.rw[a],GEO.rw[b]]).flat()),enPista=(x,z)=>RWS.some(([a,b,c,d])=>{const l=Math.hypot(c-a,d-b),u=[(c-a)/l,(d-b)/l],s=(x-a)*u[0]+(z-b)*u[1],q=(z-b)*u[0]-(x-a)*u[1];return s>-20&&s<l+20&&Math.abs(q)<34;});
  function lucesDe(a,t){const f=a.fase,L={};
    if(a.park){const re=t-a.des,fa=a.has-t,pr=a.psn==='G1'&&/prueba/.test(a.v||''),sale=a.sig&&a.sig.k==='S';
      L.mot=pr?re>420&&fa>420:a.des>0&&re<25&&!(a.ult&&a.ult.rem);L.bal=L.mot||pr&&re>360&&fa>400||sale&&fa<45;L.nav=a.des>0&&re<900||fa<2700||pr;L.log=L.nav&&!pr;L.ala=L.nav&&!pr&&(re<900||fa<1500);return L;}
    const v=a.o&&a.o.tr,i=v?t-v.t0:0,rem=f==='remolque';
    L.mot=!rem&&(f==='empuje'?i>45:true);L.bal=!rem;L.nav=true;L.log=!rem&&(a.alt||0)<3000;L.ala=f==='empuje'||f==='hala';
    const pi=a.alt>0||f==='pista'||f==='sube'||f==='final'||f==='alinea'||enPista(mx(a.x),mz(a.y));
    L.est=pi&&!rem;L.ate=(a.alt>0||f==='pista'||f==='sube'||f==='final')&&!rem;L.rod=!rem&&!L.ate&&f!=='empuje'&&f!=='hala'&&f!=='spot'&&a.vel>.3;return L;}
  /* v159: faros que alumbran de verdad. De los aviones con luces de rodaje o de aterrizaje más cercanos a lo que se mira:
     - faro de rodaje en la pata de nariz, derecho y un poco hacia abajo;
     - dos luces de salida de pista en la raíz de las alas, abiertas unos 38° a cada lado;
     - en la pista y en final, las dos de aterrizaje;
     - la baliza, que tiñe de rojo lo que tiene cerca cuando destella.
     Prenden desde el atardecer, no solo de noche cerrada. A los demás les queda la mancha de luz pintada en el piso */
  let FAN=0,FAX=new Set();const FAP=new Float32Array(W3.FAROS*4),FAD=new Float32Array(W3.FAROS*4),desf=a=>(a.x*.37+a.cat.charCodeAt(0))%1,destello=(a,t)=>{const e=(t+desf(a))%1.2;return e<.16;};
  function faros(t,no,cx,cz){FAN=0;FAX=new Set();if(no<.04)return;const K=Math.pow(no,.7),L=[];for(const a of LAV){if((a.alt||0)>70)continue;const X=mx(a.x),Z=mz(a.y),D=Math.min(a.D,Math.hypot(X-cx,Z-cz));if(D>900)continue;const l=lucesDe(a,t);if(l.rod||l.ate||l.bal)L.push([D-(l.rod||l.ate?0:-400),a,l,X,Z]);}L.sort((a,b)=>a[0]-b[0]);
    const pon=(x,y,z,p,h,ab,c)=>{if(FAN>=W3.FAROS)return;const e=Math.cos(ab);FAP.set([x,y,z,p],FAN*4);FAD.set([Math.cos(h)*e,-Math.sin(ab),Math.sin(h)*e,c],FAN*4);FAN++;};
    for(const [,a,l,X,Z] of L){const n=(l.ate?3:l.rod?3:0)+(l.bal&&destello(a,t)?1:0);if(!n)continue;if(FAN+n>W3.FAROS)break;const m=modelo(a.mod,a.cat),u=m.luz,c=Math.cos(a.hs),s=Math.sin(a.hs),y=a.alt||0,q=(la,al,z)=>[X-c*z-s*la,y+al,Z-s*z+c*la];
      if(l.rod||l.ate){FAX.add(a.id);pon(...q(0,u.nar[0],u.nar[1]),(l.ate?2.6:2.4)*K,a.hs,.075,.945);for(const g of [1,-1])pon(...q(g*u.raiz[0],u.raiz[1],u.raiz[2]),(l.ate?3.4:1.0)*K,a.hs+(l.ate?0:g*.66),l.ate?.07:.10,l.ate?.965:.86);}
      if(l.bal&&destello(a,t))pon(...q(0,u.aba[0],u.aba[1]),-1.5*K,0,0,-1);}}
  /* de noche, el charco de luz que dejan los faros en el piso */
  function haces(t,no){const d=[],K=no*no;if(no>.06){for(const a of LAV){if(a.park||a.D>2500||!a.ve||(a.alt||0)>60||FAX.has(a.id))continue;const l=lucesDe(a,t);if(!l.rod&&!l.ate)continue;const m=modelo(a.mod,a.cat),c=Math.cos(a.hs),s=Math.sin(a.hs),b=l.ate?[34,180,.7]:[22,75,.55],y=a.alt||0,e=Math.pow(no,.8)*b[2]/(1+y*.04),k=m.L*.36+y*6;d.push(mx(a.x)+c*k,.05,mz(a.y)+s*k,a.hs,e,e*.96,e*.86,b[0],1,b[1],0);}
      if(window.__serv){for(const v of __serv.VEH)d.push(v[0]+Math.cos(v[2])*v[3],.05,v[1]+Math.sin(v[2])*v[3],v[2],.5*K,.47*K,.40*K,3.4,1,17,0);
        /* reflector de cada puente sobre el sitio de trabajo */for(const v of __serv.LPU)d.push(v[0]-Math.cos(v[3])*3,.05,v[2]-Math.sin(v[3])*3,v[3],.42*K,.41*K,.38*K,6,1,13,0);}}
    return d;}
  function luces(t,no,W,H,ta,cab){
    const d=no>.08?lucesFijas().slice():[],p=(x,y,z,c,s)=>d.push(x,y,z,...c,s);
    if(no<=.08)for(const [a,b] of [['14L','32R'],['14R','32L']]){const [A,B]=met([GEO.rw[a],GEO.rw[b]]),l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l];for(const [s,g] of [[0,-1],[l,1]])for(let i=0;i<4;i++){const o=33+i*9,k=s-g*380;p(A[0]+u[0]*k-u[1]*o,.5,A[1]+u[1]*k+u[0]*o,i<2?[1,1,1]:[1,.08,.05],2.2);}}
    /* luces de cada avión según lo que está haciendo (`lucesDe`) */
    for(const a of LAV){if(a.id===cab||a.D>9000||!a.ve)continue;const m=modelo(a.mod,a.cat),c=Math.cos(a.hs),s=Math.sin(a.hs),y=a.alt||0,X=mx(a.x),Z=mz(a.y),q=(ad,la,al,k,z)=>p(X+c*ad-s*la,y+al,Z+s*ad+c*la,k,z),l=lucesDe(a,t),pu=-m.L*.10,ds=(a.x*.37+a.cat.charCodeAt(0))%1;
      if(a.park&&a.D>2600)continue;
      const u=m.luz,k=no>.15?2:1,ca=[OJO[0]-X,OJO[1]-y-2,OJO[2]-Z],cl=Math.hypot(...ca)||1,fr=(ca[0]*c+ca[2]*s)/cl,de=Math.cos(.66),la=(ca[2]*c-ca[0]*s)/cl;
      /* un faro se ve desde donde apunta: de frente encandila, de lado casi no y por detrás nada */const ve=x=>x<.05?0:.35+.65*lim((x-.3)/.5,0,1)+1.1*Math.pow(lim((x-.90)/.10,0,1),2);
      if(l.bal&&destello(a,t)){q(-u.arr[1],0,u.arr[0],[1,.12,.08],4);q(-u.aba[1],0,u.aba[0],[1,.12,.08],4);}
      if(l.est){const e=(t+ds)%1.05;if(e<.06||e>.13&&e<.18)for(const g of [1,-1])q(-u.ti[2],g*u.ti[0],u.ti[1],[1,1,1],6);if(e<.08)q(-u.col[1],0,u.col[0],[1,1,1],4);}
      if(l.nav){q(-u.ti[2]+.25,-u.ti[0],u.ti[1],[1,.08,.06],k);q(-u.ti[2]+.25,u.ti[0],u.ti[1],[.05,1,.3],k);q(-u.col[1],0,u.col[0]-.2,[1,1,1],k*.8);}
      if(l.ate||l.rod){const f=ve(fr),b=no>.3?1:no>.04?.8:.45;if(f){for(const g of [.17,-.17])q(-u.nar[1]+.05,g,u.nar[0],[1,.97,.88],(l.ate?6:4.2)*f*b);}
        for(const g of [1,-1]){const v=ve(l.ate?fr:fr*de+la*g*Math.sin(.66));if(v)q(-u.raiz[2]+.1,g*u.raiz[0],u.raiz[1],[1,.97,.88],(l.ate?8:3)*v*b);}}
      if(l.log&&no>.15)for(const g of [1,-1])q(-u.est[2],g*u.est[0],u.est[1],[1,.95,.85],.9);}
    if(no>.15&&window.__serv)for(const v of __serv.LPU)if(Math.hypot(v[0]-OJO[0],v[2]-OJO[2])<1500)p(v[0],v[1],v[2],[.95,.98,1],1.7);
    /* vehículos: baliza ámbar mientras trabajan y farolas de noche */
    if(window.__serv)for(const v of __serv.VEH){const c=Math.cos(v[2]),s=Math.sin(v[2]);if((t+v[0]*.13)%1<.35)p(v[0],2.65,v[1],[1,.55,.04],no>.3?3:1.8);if(no>.15){for(const g of [.7,-.7])p(v[0]+c*v[3]-s*g,.95,v[1]+s*v[3]+c*g,[1,.95,.82],1.8);p(v[0]-c*v[3],.9,v[1]-s*v[3],[1,.08,.04],1.1);}}
    if(window.__gente)for(const b of __gente.BAS)p(b[0],b[1],b[2],[1,.35,.06],no>.15?1.5:.7);
    if(no>.08)for(const q of window.__motores.LUC)p(...q,[1,.97,.90],3);
    if(no>.15)for(const c of CI.CARROS){if(Math.hypot(c.x-OJO[0],c.z-OJO[2])>1800)continue;const x=Math.cos(c.h),z=Math.sin(c.h),l=c.bus?5.6:2.1;p(c.x+x*l,c.y+.7,c.z+z*l,[1,.95,.82],2);p(c.x-x*l,c.y+.8,c.z-z*l,[1,.10,.05],1.3);}
    if(!d.length)return;
    gl.useProgram(PP.p);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);gl.bindVertexArray(BUF.punA);gl.bindBuffer(gl.ARRAY_BUFFER,BUF.pun);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(PP.pv,false,PV);gl.uniform1f(PP.esc,H/ta/2);gl.drawArrays(gl.POINTS,0,d.length/7);gl.depthMask(true);gl.disable(gl.BLEND);}
  let PUN=[],PUH=[];const ROT=new Map();
  function rotulos(w,h,r,CE,cab){
    c2.setTransform(1,0,0,1,0,0);c2.clearRect(0,0,tx.width,tx.height);c2.setTransform(r,0,0,r,0,0);c2.textAlign='center';c2.lineJoin='round';PUN=[];
    const oc=new Set(LAV.filter(a=>a.park).map(a=>a.psn)),/* cada letrero se dibuja una vez y se guarda: escribir texto con borde en cada cuadro cuesta mucho en un teléfono */
      esc1=(t,x,y,c,f)=>{const k=r+f+c+t;let g=ROT.get(k);if(!g){if(ROT.size>900)ROT.clear();g=document.createElement('canvas');const q=g.getContext('2d');q.font=f;const w=Math.ceil(q.measureText(t).width)+8;g.width=Math.ceil(w*r);g.height=Math.ceil(22*r);q.scale(r,r);q.font=f;q.textAlign='center';q.lineJoin='round';q.lineWidth=3.5;q.strokeStyle='rgba(8,15,30,.85)';q.strokeText(t,w/2,16);q.fillStyle=c;q.fillText(t,w/2,16);ROT.set(k,g);}
        c2.drawImage(g,Math.round(x*r-g.width/2)/r,Math.round((y-16)*r)/r,g.width/r,g.height/r);};
    const RA=TACT?700:1100;
    for(const id of M.LISTA){const p=GEO.pos[id],X=mx(p.x),Z=mz(p.y);if(Math.hypot(X-OJO[0],OJO[1],Z-OJO[2])>RA)continue;const q=proy([X,oc.has(id)?0:.5,Z]);if(!q||q[0]<0||q[0]>1||q[1]<0||q[1]>1)continue;
      if(oc.has(id))continue;esc1(id,q[0]*w,q[1]*h+4,CE.has(id)?'#fca5a5':'#e2e8f0','700 11px system-ui,sans-serif');}
    PUH=[];const RH=TACT?700:1200,hv=[];for(const b of HGR.L){const D=Math.hypot(b.x[0]-OJO[0],OJO[1],b.x[1]-OJO[2]);if(b!==SELH&&(b.c==='sin'||D>RH))continue;hv.push([b===SELH?-1:D,b]);}
    hv.sort((a,b)=>a[0]-b[0]);const hp=[];for(const [,b] of hv){const q=proy([b.x[0],b.h+b.sub+3,b.x[1]]);if(!q||q[0]<0||q[0]>1||q[1]<0||q[1]>1)continue;const x=q[0]*w,y=q[1]*h;if(hp.some(v=>Math.abs(v[0]-x)<(v[2]===b.n?170:(v[2].length+b.n.length)*3.3+6)&&Math.abs(v[1]-y)<(v[2]===b.n?60:15)))continue;hp.push([x,y,b.n]);PUH.push([b,x,y]);esc1(b.n,x,y,b===SELH?'#67e8f9':'#fde68a','700 11px system-ui,sans-serif');}
    for(const s of GEO.spots){const X=mx(s.x),Z=mz(s.y);if(Math.hypot(X-OJO[0],OJO[1],Z-OJO[2])>RA)continue;const q=proy([X,.5,Z]);if(q&&q[0]>0&&q[0]<1&&q[1]>0&&q[1]<1)esc1('● '+s.id,q[0]*w,q[1]*h,'#facc15','800 11px system-ui,sans-serif');}
    for(const a of LAV){if(a.id===cab)continue;const m=modelo(a.mod,a.cat),q=proy([mx(a.x),(a.alt||0)+m.yc*2.6,mz(a.y)]);if(!q)continue;const x=q[0]*w,y=q[1]*h;const c=proy([mx(a.x),(a.alt||0)+m.yc,mz(a.y)]);
      if(c)PUN.push([a,c[0]*w,c[1]*h,m.B/2/c[2]*h]);
      if(x<-40||x>w+40||y<0||y>h||(a.id!==SELI&&q[2]>(a.park?(TACT?450:800):5000)))continue;
      const col=a.yo?'#22d3ee':a.o?V.COL[a.o.k]:'#cbd5e1',t=a.yo?'TÚ':a.park?(a.v?a.v+' · ':'')+a.psn:a.v||a.psn;if(a.id===SELI){c2.beginPath();c2.moveTo(x,y+3);c2.lineTo(x-6,y-5);c2.lineTo(x+6,y-5);c2.fillStyle='#22d3ee';c2.fill();}
      esc1(t,x,y-8,col,(a.o||a.yo?'800 12px':'700 10px')+' system-ui,sans-serif');}
  }

  /* ---------- ficha del avión elegido ---------- */
  let FT='';const FZ={final:o=>'En final para la '+o.rwy,sube:o=>'En ascenso, salió por la '+o.rwy};
  function ficha(){
    const s=V.sel;if(s!==ULS){ULS=s;if(s)SELI=idDe(s);}
    const a=LAV.find(x=>x.id===SELI),f=$('simFicha');let h='';
    if(a){let v=0;if(a.o){const b=est3(a.o,TV+.5);v=Math.hypot(b.x-a.x,b.y-a.y)/SC/.5*1.94384;}else if(a.yo)v=a.vel;
      const fase=a.yo?'Tu avión en X-Plane':a.park?`Parqueado en la PSN ${a.psn}${a.sig&&a.sig.t0-TV<DIA?' · sale '+hms(a.sig.t0):''}`:(FZ[a.fase]||V.FASE[a.fase]||(()=>''))(a.o);
      h=`<b>${a.yo?'🎮 Tú':(a.o?V.ICO[a.o.k]+' ':'🅿️ ')+esc(a.v||'PSN '+a.psn)}</b><small>${esc(avDe(a.mod,a.cat).k.split('_').pop())} · cat. ${a.cat}</small><span>${fase}</span>
        <i><em>${Math.round(v)}</em> nudos</i><i><em>${('00'+(Math.round(rumboV(a.hs))||360)).slice(-3)}°</em> rumbo</i><i><em>${a.alt>1?Math.round(a.alt*3.28084/10)*10:0}</em> pies</i>`;}
    else if(SELI&&(C3.m==='seguir'||C3.m==='cabina'))h='<span>Ese avión no está en el aeropuerto a esta hora. Toca otro.</span>';
    if(!a&&SELH&&C3.m!=='pie'&&C3.m!=='plano'){const b=SELH;h=`<b>🛩️ ${esc(b.n)}</b><small>${b.z}</small><span>${HFU[b.c]}</span><i><em>${Math.round(b.w)} × ${Math.round(b.f)}</em> metros</i><i><em>${Math.round(b.area)}</em> m²</i>`;}
    if(h!==FT){FT=h;f.innerHTML=h;f.hidden=!h;}}
  const HFU={letrero:'Lo dice el letrero pintado en el techo o la fachada.',directorio:'Según directorios públicos; falta confirmarlo en sitio.',sin:'No se encontró en fuentes públicas quién lo usa.'};
  const hms=t=>{t=Math.max(0,Math.floor(t));return('0'+Math.floor(t/3600)%24).slice(-2)+':'+('0'+Math.floor(t/60)%60).slice(-2);};
  let ULS=null;
  function elige(a){SELI=a?a.id:null;SELH=null;const o=a&&a.o||null;if(V.sel!==o)V.elige(o);ULS=V.sel;C3.lib=0;C3.oy=0;pide();}
  /* si se pide seguir y no hay avión elegido, toma el que se está moviendo más cerca de la pista */
  function cam3(m){
    if((m==='seguir'||m==='cabina')&&!LAV.some(a=>a.id===SELI)){const a=LAV.find(a=>a.yo)||LAV.find(a=>a.o&&a.fase!=='turno')||LAV.find(a=>a.o)||LAV.find(a=>a.park);if(!a){toast('No hay aviones a esta hora. Mueve la barra de la hora.',true);return;}elige(a);}
    const s=LAV.find(a=>a.id===SELI);if(m==='libre'&&s&&C3.m!=='libre'&&C3.m!=='plano'){C3.tx=mx(s.x);C3.tz=mz(s.y);C3.d=260;C3.yaw=s.hs+Math.PI/2;C3.p=.4;}
    C3.m=m;C3.lib=0;if(m==='cabina')C3.ly=C3.lp=0;const pl=m==='plano';
    document.body.classList.toggle('sim-3d',!pl);caja.classList.toggle('plano',pl);
    caja.querySelectorAll('[data-cam]').forEach(b=>b.classList.toggle('on',b.dataset.cam===m));
    V.dibuja3d(pl?null:dibuja);if(pl)$('simFicha').hidden=true;FT='';$('plLienzo').style.visibility=pl?'':'hidden';pide();}
  let ped=0;function pide(){if(!ped)ped=requestAnimationFrame(()=>{ped=0;if(V.juega)return;const k=V.T+JSON.stringify(C3),q=k===QUI3&&C3.m!=='pie';QUI3=k;/* sin moverse la cámara ni la hora, va nítido de una vez */
    clearTimeout(finT);FINO=q&&ESC<3?1:0;try{dibuja(V.T);}finally{FINO=0;}if(!q&&NIT<1&&ESC<3&&C3.m!=='pie')finT=setTimeout(pide,220);});}let QUI3='';

  /* ---------- gestos ---------- */
  const DE=new Map();let mov=0,pz=null;
  tx.addEventListener('pointerdown',e=>{try{tx.setPointerCapture(e.pointerId);}catch(x){}DE.set(e.pointerId,[e.clientX,e.clientY]);if(DE.size===1)mov=0;pz=null;});
  const gira=(dx,dy)=>{const k=.005;if(C3.m==='seguir'){C3.oy+=dx*k;C3.op=lim(C3.op+dy*k,.03,1.45);}else if(C3.m==='cabina'||C3.m==='torre'){const z=C3.m==='torre'?(C3.zt||38)/60:1;C3.ly-=dx*k*.8*z;C3.lp=lim(C3.lp+dy*k*.8*z,-1.2,.9);C3.lib=1;}else{C3.yaw+=dx*k;C3.p=lim(C3.p+dy*k,.03,1.5);}};
  const zoom=f=>{if(C3.m==='seguir'){const s=LAV.find(a=>a.id===SELI);C3.od=lim((C3.od||(s?modelo(s.mod,s.cat).L*2.4:90))*f,18,2500);}else if(C3.m==='torre')C3.zt=lim((C3.zt||38)*f,4,75);else if(C3.m==='libre')C3.d=lim(C3.d*f,IN()&&IN().listo?8:25,9000);};
  tx.addEventListener('pointermove',e=>{const a=DE.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];mov+=Math.abs(dx)+Math.abs(dy);DE.set(e.pointerId,[e.clientX,e.clientY]);
    if(DE.size===1){if(C3.m==='libre'&&!(e.buttons&2)&&!e.shiftKey){const k=C3.d/innerHeight*.85,s=Math.sin(C3.yaw),c=Math.cos(C3.yaw),v=k/Math.max(.35,Math.sin(C3.p));C3.tx=lim(C3.tx-c*dx*k+s*dy*v,-6000,6000);C3.tz=lim(C3.tz-s*dx*k-c*dy*v,-5000,5000);}else gira(dx,dy);}
    else if(DE.size===2){const [p,q]=[...DE.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]),g=Math.atan2(q[1]-p[1],q[0]-p[0]),y=(p[1]+q[1])/2;
      if(pz){zoom(pz.d/d);let r=g-pz.g;while(r>Math.PI)r-=2*Math.PI;while(r<-Math.PI)r+=2*Math.PI;gira(-r/.005,y-pz.y);}pz={d,g,y};}
    pide();});
  const suelta=e=>{const un=DE.size===1;DE.delete(e.pointerId);pz=null;if(e.type!=='pointerup'||!un||mov>9)return;
    let m=null;for(const [a,x,y,r] of PUN){const d=Math.hypot(x-e.clientX,y-e.clientY);if(d<Math.max(26,r)&&(!m||d<m.d))m={a,d};}
    if(m)elige(m.a);else if(C3.m==='libre'){elige(null);for(const [b,x,y] of PUH)if(Math.abs(x-e.clientX)<60&&Math.abs(y-4-e.clientY)<16){SELH=b;break;}}};
  tx.addEventListener('pointerup',suelta);tx.addEventListener('pointercancel',suelta);tx.addEventListener('contextmenu',e=>e.preventDefault());
  tx.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(lim(e.deltaY,-120,120)*.0016));pide();},{passive:false});
  addEventListener('resize',pide);
  $('simCam').onclick=e=>{const b=e.target.closest('[data-cam]');if(b)cam3(b.dataset.cam);};
  $('plTodo').addEventListener('click',()=>{if(C3.m==='plano')return;Object.assign(C3,{tx:mx(7000),tz:mz(4000),d:4200,yaw:.55,p:.62});SELI=null;V.elige(null);cam3('libre');});

  /* ---------- opciones de la vista, dentro del panel ---------- */
  const sec=document.createElement('div');sec.className='sim-ops';
  sec.innerHTML=`<button class="pl-b" id="simCiu">🏙 Ciudad</button><button class="pl-b" id="simMot">🔧 Prueba de motores</button><button class="pl-b on" id="simFoto">🛰 Foto aérea</button><label class="sim-hg">🛩️ Hangares <select id="simHang"><option value="">Ir a un hangar…</option>${HGR.lista()}</select></label><small class="lp-note">Arrastra para moverte y con dos dedos (o el botón derecho y la rueda) gira y acércate. Toca un avión para seguirlo. En rojo: calles cerradas por NOTAM y PSN cerradas por un avión vecino.</small>`;
  $('plmSel').before(sec);setTimeout(()=>{if($('simFoto'))__clima3d.monta(sec,pide);},0);$('simFoto').onclick=()=>foto(!conFoto);
  /* lleva la hora y la cámara a la prueba de motores más cercana, unos segundos antes de que prendan */
  $('simMot').onclick=()=>{const L=V.ops.filter(o=>o.pm&&o.dest==='G1'&&o.tr).sort((a,b)=>Math.abs(a.t-TV)-Math.abs(b.t-TV));if(!L.length){toast('Ese día no hay prueba de motores: la G1 o la G2 están ocupadas.',true);return;}
    cam3('libre');SELI=null;V.elige(null);const g=EN.GRE.en(34,0);Object.assign(C3,{tx:g[0],tz:g[1],d:125,yaw:EN.GRE.h+Math.PI/2-.35,p:.38});V.va(TY.fin(L[0].tr)+375);pide();};const pCiu=()=>{const b=$('simCiu'),c=CIU===2;b.classList.toggle('on',c);b.setAttribute('aria-pressed',c);b.textContent=c?'🏙 Quitar la ciudad':'🏙 Mostrar la ciudad';};$('simCiu').onclick=()=>{CIU=CIU===2?0:2;try{localStorage.setItem('psn_v157_ciudad',CIU);}catch(e){}pCiu();pide();};pCiu();
  /* v167: va al hangar elegido, de frente a sus puertas */
  const aHangar=i=>{const b=HGR.L.find(h=>h.i===i);if(!b)return;elige(null);cam3('libre');SELH=b;const m=b.pt(.5,.2);Object.assign(C3,{tx:m[0],tz:m[1],d:Math.max(80,b.r*2.9),yaw:Math.atan2(-b.o[0],b.o[1])+.35,p:.36});pide();};
  $('simHang').onchange=e=>{aHangar(e.target.value);e.target.value='';};
  let YO=null; /* el avión del usuario, que llega de X-Plane */

  if(gl){
    try{monta();}catch(e){LISTO=false;console.warn('Simulación 3D: '+e.message);}
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();LISTO=false;});
    cv.addEventListener('webglcontextrestored',()=>{monta();pide();});
  }
  if(LISTO){/* al armar el día llega el primer dibujo */cam3('libre');}
  else{cam3('plano');$('simCam').hidden=true;sec.innerHTML='<div class="pl-aviso">Este equipo no puede mostrar la vista 3D (le falta WebGL). La simulación queda en el mapa plano.</div>';}
  return{gl,cv,aviones,est3,parqueo,cerradas,ll,deLL,rumboV,ELEV,C3,cam:cam3,elige,aHangar,get hangar(){return SELH;},pide,foto,idDe,get lista(){return LAV;},get equipo(){return ULT;},get sel(){return SELI;},set yo(a){YO=a;pide();},get yo(){return YO;},get webgl(){return LISTO;},get puntos(){return PUN;},get fluidez(){return{esc:ESC,nit:NIT,det:DET,ms:LEN};},set fluidez(i){ponEsc(i);TOPE=i;pide();},get tocando(){return DE.size>0;}};
})();
