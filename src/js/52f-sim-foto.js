/* ===================== v158: LA FOTO AÉREA ES EL PISO (Simulación 3D) =====================
   Ortoimagen Bogotá 2025 de IDECA (5 cm, CC BY 4.0), con los aviones y puentes que había ese día borrados para que no se vean
   dos veces (tools/pintura/). Tres detalles: `n0` = todo el aeropuerto a 2 m por punto, va dentro de la página; cuadros
   `a` de 256 m a 25 cm y `b` de 64 m a 8 cm (solo plataformas) en simulacion/piso/, que se piden según lo cerca que se mira
   y se sueltan cuando sobran. Donde la foto no sirve (plataforma 62–68 en obra, esquina sin vuelo) es transparente y se ve
   el piso dibujado. Coordenadas del mundo 3D: x = metros − 3500, z = metros − 2150. */
if(PAGINA==='sim')window.__foto=(function(){
  const D=/*@@FOTOPISO@@*/null,BASES=location.protocol==='file:'?['https://raw.githubusercontent.com/bikut4/mapa-psn-el-dorado-ocupacion/main/simulacion/piso/','https://bikut4.github.io/mapa-psn-el-dorado-ocupacion/simulacion/piso/']:['piso/'];
  const T=new Map(),TACT=matchMedia('(pointer:coarse)').matches,TOPE=TACT?{a:12,b:20}:{a:44,b:90},ALC=TACT?{a:1500,b:230}:{a:3600,b:460};
  for(const k of ['a','b'])for(const [i,j] of D[k]){const l=k==='a'?256:64;T.set(k+i+'_'+j,{k,n:k+i+'_'+j,r:[i*l-3500,j*l-2150,(i+1)*l-3500,(j+1)*l-2150],l,t:null,d:0,est:0,mal:0});}
  let gl=null,yo=0,base=null,pide=()=>{},bajando=0,N0={r:[256-3500,-2150,5888-3500,3840-2150],t:null},QUI=[],MB=0;
  function sube(img,m){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,TACT?4:8);return t;}
  const abre=b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  /* prepara todo para este contexto gráfico; si el navegador lo perdió, se vuelve a llamar */
  function monta(g,p){gl=g;pide=p;const v=++yo;bajando=0;for(const q of T.values()){q.t=null;q.est=0;}N0.t=null;
    const u=atob(D.n0),b=new Uint8Array(u.length);for(let i=0;i<b.length;i++)b[i]=u.charCodeAt(i);
    abre(new Blob([b],{type:'image/webp'})).then(i=>{if(v!==yo||gl.isContextLost())return;N0.t=sube(i);pide();}).catch(()=>{});}
  function trae(q){const v=yo,B=base?[base]:BASES;q.est=1;bajando++;let i=0;
    const va=()=>fetch(B[i]+q.n+'.webp').then(r=>{if(!r.ok)throw 0;base=B[i];return r.blob();}).then(abre).then(m=>{if(v!==yo)return;bajando--;if(gl.isContextLost())return;q.t=sube(m);q.est=2;m.close();pide();})
      .catch(()=>{if(v!==yo)return;if(++i<B.length)return va();bajando--;q.est=0;q.mal=performance.now()+8000*(1+Math.min(8,q.ve=(q.ve||0)+1));});va();}
  /* cuadros que tocan ahora, del más grueso al más fino. e = ojo, f = hacia dónde mira, ap = apertura en radianes */
  function lista(e,f,ap){if(!gl||!N0.t)return[];const zo=Math.max(1,.785/ap),o=[N0],c={a:[],b:[]},ah=performance.now(),me=Math.cos(Math.min(1.5,ap*1.15+.12));
    for(const q of T.values()){const x=Math.max(q.r[0]-e[0],0,e[0]-q.r[2]),z=Math.max(q.r[1]-e[2],0,e[2]-q.r[3]),d=Math.hypot(x,z,e[1])/zo;if(d>ALC[q.k])continue;
      const cx=(q.r[0]+q.r[2])/2-e[0],cz=(q.r[1]+q.r[3])/2-e[2],l=Math.hypot(cx,e[1],cz),h=q.l*.75;if(l>h*1.6&&(cx*f[0]-e[1]*f[1]+cz*f[2])/l<me-h/l)continue;q.d=d;c[q.k].push(q);}
    for(const k of ['a','b']){c[k].sort((a,b)=>a.d-b.d);c[k].length=Math.min(c[k].length,TOPE[k]);for(const q of c[k]){q.us=ah;if(q.t)o.push(q);else if(!q.est&&bajando<8&&!(q.mal>ah))trae(q);}
      const L=[...T.values()].filter(q=>q.k===k&&q.t);if(L.length>TOPE[k]*1.25)for(const q of L.sort((a,b)=>a.us-b.us).slice(0,L.length-TOPE[k]))if(q.us!==ah){gl.deleteTexture(q.t);q.t=null;q.est=0;}}
    return o;}
  return{monta,lista,N0,T,get bajando(){return bajando;}};
})();
