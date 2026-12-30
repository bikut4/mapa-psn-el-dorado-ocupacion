/* ===================== v156: CIUDAD, VÍAS Y MÁSTILES DE LA SIMULACIÓN 3D =====================
   Con los datos reales de 52a: la avenida El Dorado y las demás vías con sus carriles, el viaducto de Salidas, los barrios
   alrededor, los parqueaderos, los cerros con su relieve, y los mástiles de iluminación.
   - `piso()`: lo que va pintado sobre el suelo (zonas verdes, parqueaderos, andenes, vías), en ese orden y sin profundidad.
   - `alto()`: lo que tiene volumen y no se repite (edificios grandes, viaductos, muros, mástiles y postes).
   - `casas()`, `parqueados()`: copias para dibujar muchas a la vez. `transito(dt)`: los carros que ruedan.
   - `MAS`: mástiles [x, z, altura, potencia]. No hay un plano público con su ubicación: se suponen donde irían (frente a las
     PSN, fuera de las vías y de los aviones). Luz blanca de 5.000 K, como la que instaló el aeropuerto en 2021. */
if(PAGINA==='sim')window.__ciudad=(function(){
  const W=window.__mundo,E=window.__ent,{G,MA,MR,dentro,giro,corre,ruido,dseg}=W,TACT=matchMedia('(pointer:coarse)').matches,hip=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c),lim=(x,a,b)=>Math.max(a,Math.min(b,x));
  /* cinta con esquinas a inglete; la normal lleva el sentido de la vía (la usa el sombreador) */
  function cinta(m,L,w,k,y){const n=L.length;if(n<2)return;const D=[];for(let i=0;i<n-1;i++){const x=L[i+1][0]-L[i][0],z=L[i+1][1]-L[i][1],l=hip(x,z)||1;D.push([x/l,z/l]);}
    const lado=i=>{const a=D[Math.max(0,i-1)],b=D[Math.min(n-2,i)],x=-(a[1]+b[1]),z=a[0]+b[0],l=hip(x,z)||1,c=Math.max(.45,(x*-a[1]+z*a[0])/l);return[x/l/c*w/2,z/l/c*w/2];};
    for(let i=0;i<n-1;i++){const p=L[i],q=L[i+1],s=lado(i),t=lado(i+1),N=[D[i][0],0,D[i][1]],h=y?y(p):0,g=y?y(q):0,a=m.v([p[0]+s[0],h,p[1]+s[1]],N,[1,k[1],k[2],k[3]]);m.v([q[0]+t[0],g,q[1]+t[1]],N,[1,k[1],k[2],k[3]]);m.v([q[0]-t[0],g,q[1]-t[1]],N,[0,k[1],k[2],k[3]]);m.v([p[0]-s[0],h,p[1]-s[1]],N,[0,k[1],k[2],k[3]]);m.I.push(a,a+1,a+2,a,a+2,a+3);}}
  const cod=v=>(Math.min(7,v.k)+(v.una?8:0))/255,cerca=TACT?1500:1e9,enR=v=>v.k<=3||v.p.some(p=>p[0]>-3300-0&&p[0]<cerca&&Math.abs(p[1])<cerca);
  const VI=E.vias.filter(v=>!v.tunel&&enR(v));
  /* v164: vuelta de la Terminal 1 y su llegada. Cuando está cargado el interior, la dibuja él con sus carros y buses, que se arriman a los
     andenes (`calle.js` de src/terminal/3d/, con este mismo recorrido). Las coordenadas son las de `planta.js`, por eso se convierten */
  const PLA=p=>{const x=p[0]+.50995,z=p[1]+.37745;return[(x*.795339+z*.608978)/1.003418,(z*.795339-x*.608978)/1.003418];},
    LLE=[[993,-10],[871,-10],[824,-14],[796,-21],[766,-32],[739,-45],[710,-50],[677,-50],[640,-45],[534,-40],[487,-35],[366,-31],[318,-32]],RAM=[[620,-15],[602,-24],[573,-30],[487,-35],[431,-44],[374,-42],[318,-40]],
    enA=([u,v])=>u>-12&&u<332&&v>-50&&v<-20||u>-12&&u<22&&v>-30&&v<120||u>0&&u<215&&v>100&&v<121||[LLE,RAM].some(L=>L.some((q,i)=>i&&dseg(u,v,L[i-1],q)<7));
  for(const v of E.vias)if(v.k!==6&&v.k!==7&&v.p.every(p=>enA(PLA(p)))){v.anillo=1;if(v.alta)v.p=v.p.map(p=>[p[0],p[1],p[2]*8.7/6.2]);} /* la vía alta llega al nivel de la puerta de Salidas */
  let DENT=false;/* true: el anillo es del interior */
  function piso(){const m=G();
    for(const p of E.verde)W.tapa(m,p,0,[1,1,1,MA.verde]);
    for(const p of E.lotes)W.tapa(m,p,0,[1,1,1,MA.lote]);
    for(const v of VI)if(!v.alta&&v.k<=5&&v.k!==0)cinta(m,v.p,v.w+(v.k===4?3.2:4.4),[1,Math.min(1,(v.w+3)/25.5),0,MA.acera]);
    for(const k of [7,6,4,5,3,2,1,0])for(const v of VI)if(v.k===k&&!v.alta)cinta(m,v.p,v.w,[1,v.w/25.5,cod(v),MA.via]);
    for(const l of LOTES)for(const [a,b] of l.lin)cinta(m,[a,b],.11,[1,1,1,MA.pinta]);
    for(const v of E.serv)cinta(m,v.p,7,[1,7/25.5,6/255,MA.serv]);
    return m;}
  /* ---------- parqueaderos: carros a los dos lados de los pasillos, en sus puestos ---------- */
  /* v173: el acceso de la plataforma 62–68 era un parqueadero en los datos viejos */
  const Z60=[[1326,670],[1400,670],[1400,622],[1326,622]].map(p=>{const q=OBRA.punto(...p);return[q[0]/2-3500,q[1]/2-2150];});
  const LOTES=(()=>{const o=[],cj=E.lotes.map(p=>[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))]),PA=E.vias.filter(v=>v.k>=6&&!v.alta),dl=(x,z)=>E.lotes.some((p,i)=>x>cj[i][0]&&x<cj[i][2]&&z>cj[i][1]&&z<cj[i][3]&&dentro(p,x,z));
    const cel=new Map(),ck=(x,z)=>Math.floor(x/12)+'_'+Math.floor(z/12);for(const v of E.vias)if(!v.alta)v.p.forEach((q,i)=>{if(!i)return;const a=v.p[i-1],l=hip(q[0]-a[0],q[1]-a[1]);for(let s=0;s<=l;s+=6){const x=a[0]+(q[0]-a[0])*s/(l||1),z=a[1]+(q[1]-a[1])*s/(l||1);for(const i of [-1,0,1])for(const j of [-1,0,1]){const k=(Math.floor(x/12)+i)+'_'+(Math.floor(z/12)+j);(cel.get(k)||cel.set(k,new Set()).get(k)).add([a,q,v.w]);}}});
    const via=(x,z,r)=>{for(const [a,b,w] of cel.get(ck(x,z))||[])if(dseg(x,z,a,b)<w/2+r)return true;return false;},oc=new Map(),EB=E.edi.filter(b=>b.zona||b.p.length),col=[[.80,.81,.82],[.14,.14,.15],[.50,.51,.53],[.60,.08,.07],[.10,.16,.34],[.88,.88,.87],[.33,.34,.36]];
    for(const v of PA)for(let i=1;i<v.p.length;i++){const a=v.p[i-1],b=v.p[i],l=hip(b[0]-a[0],b[1]-a[1]);if(l<8)continue;const u=[(b[0]-a[0])/l,(b[1]-a[1])/l];if(!dl((a[0]+b[0])/2,(a[1]+b[1])/2))continue;const L={lin:[],car:[]};
      for(const g of [1,-1]){const f=[-u[1]*g,u[0]*g];for(let s=1.3;s<l-1.2;s+=2.6){const x=a[0]+u[0]*s+f[0]*5.2,z=a[1]+u[1]*s+f[1]*5.2;if(!dl(x,z)||dentro(Z60,x,z)||via(x,z,2.1))continue;const k=ck(x,z);let mal=false;for(const i of [-1,0,1])for(const j of [-1,0,1])for(const c of oc.get((Math.floor(x/12)+i)+'_'+(Math.floor(z/12)+j))||[])if(hip(c[0]-x,c[1]-z)<2.45)mal=true;if(mal)continue;
          (oc.get(k)||oc.set(k,[]).get(k)).push([x,z]);const p=(d,e)=>[a[0]+u[0]*(s+d)+f[0]*e,a[1]+u[1]*(s+d)+f[1]*e];L.lin.push([p(-1.3,2.7),p(-1.3,7.6)]);const r=ruido(x,z);if(r<.68)L.car.push([x,z,Math.atan2(f[1],f[0])+(r<.3?Math.PI:0),col[Math.floor(ruido(z,x)*col.length)]]);}}
      o.push(L);}
    return o;})();
  const parqueados=()=>{const o=[];for(const l of LOTES)for(const [x,z,h,c] of l.car)o.push(x,0,z,h,...c,1,1,1,0);return o;};

  /* ---------- barrios ---------- */
  const casas=()=>{const o=[];for(const c of E.casas(TACT?24000:69200)){const g=.20+c.v*.62,t=c.teja?[g*1.08,g*.86,g*.74]:[g,g*.985,g*.96];o.push(c.x,0,c.z,c.a+Math.PI/2,...t,c.w,c.h,c.l,0);}return o;};
  const ALT=v=>p=>p[2]||0;
  function alto(){const m=G();
    for(const b of E.edi)if(!b.zona&&!(TACT&&hip(b.p[0][0],b.p[0][1])>2600)){if(b.k==='r'){W.muro(m,b.p,4.4,5,[.86,.86,.86,MA.mate]);W.tapa(m,b.p,5,[...b.c,MA.techo]);W.tapa(m,b.p,4.4,[.7,.7,.7,MA.mate],-1);}else W.volumen(m,b.p,b.h,b.c);}
    /* viaductos y puentes: tablero, barandas y columnas */
    for(const v of [...E.vias].sort((a,b)=>(a.anillo||0)-(b.anillo||0)))if(v.alta){if(v.anillo&&m.ani===undefined)m.ani=m.I.length;const w=v.w+1.2,y=p=>Math.max(.02,p[2]);cinta(m,v.p,v.w,[1,v.w/25.5,cod(v),MA.via],y);
      for(const g of [1,-1])for(let i=1;i<v.p.length;i++){const a=v.p[i-1],b=v.p[i],l=hip(b[0]-a[0],b[1]-a[1]);if(l<.1||a[2]+b[2]<.3)continue;const n=[-(b[1]-a[1])/l*g,(b[0]-a[0])/l*g],q=(p,o,h)=>[p[0]+n[0]*o,Math.max(0,p[2]+h),p[1]+n[1]*o],K=[.70,.70,.69,MA.muro];
        m.cara(q(a,w/2,-.95),q(b,w/2,-.95),q(b,w/2,.85),q(a,w/2,.85),K,[n[0],0,n[1]]);m.cara(q(a,w/2-.25,0),q(b,w/2-.25,0),q(b,w/2-.25,.85),q(a,w/2-.25,.85),K,[-n[0],0,-n[1]]);m.cara(q(a,w/2-.25,.85),q(b,w/2-.25,.85),q(b,w/2,.85),q(a,w/2,.85),K,[0,1,0]);
        if(g>0)m.cara(q(a,w/2,-.95),q(b,w/2,-.95),q(b,-w/2,-.95),q(a,-w/2,-.95),[.5,.5,.5,MA.mate],[0,-1,0]);}
      let s=0;for(let i=1;i<v.p.length;i++){const a=v.p[i-1],b=v.p[i],l=hip(b[0]-a[0],b[1]-a[1]);for(;s<l;s+=22){const f=s/l,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,h=a[2]+(b[2]-a[2])*f;if(h>3.6&&!E.vias.some(o=>!o.alta&&o.p.some((p,j)=>j&&Math.abs(p[0]-x)<200&&dseg(x,z,o.p[j-1],p)<o.w/2+.7)))m.barra([x,0,z],[x,h-.9,z],.55,.55,[.66,.66,.65,MA.muro],10);}s-=l;}}
    m.ani1=m.I.length;if(m.ani===undefined)m.ani=m.ani1;
    for(const p of E.muros)if(!p.some(q=>hip(q[0]-E.GRE.p[4][0],q[1]-E.GRE.p[4][1])<9))for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=hip(b[0]-a[0],b[1]-a[1]);if(l<.3||W.CALLES.some(t=>t.l.some((q,j)=>j&&dseg((a[0]+b[0])/2,(a[1]+b[1])/2,t.l[j-1],q)<t.w/2+6)))continue;m.cara([a[0],0,a[1]],[b[0],0,b[1]],[b[0],2.1,b[1]],[a[0],2.1,a[1]],[.62,.62,.60,MA.muro],[-(b[1]-a[1]),0,b[0]-a[0]]);}
    /* mástiles: columna de acero que se adelgaza, corona y proyectores hacia las PSN */
    const AC=[.62,.64,.66,MA.mate],NE=[.12,.125,.13,MA.mate];
    for(const M of MAS){const [x,z,h]=M,u=[Math.cos(M[4]),Math.sin(M[4])];m.barra([x,0,z],[x,h,z],.34,.13,AC,10);m.caja(x-.55,x+.55,0,.5,z-.55,z+.55,[.55,.55,.54,MA.muro]);
      const q=(a,b,y)=>[x+u[0]*a-u[1]*b,h+y,z+u[1]*a+u[0]*b];m.barra(q(0,-2.1,.1),q(0,2.1,.1),.09,.09,AC,6);m.barra(q(0,-2.1,.95),q(0,2.1,.95),.08,.08,AC,6);
      for(const y of [.1,.95])for(const b of [-1.75,-.58,.58,1.75]){const c=(a,d,e)=>q(a,b+d,y+e),f=[u[0]*.62,-.78,u[1]*.62];m.cara(c(.15,-.42,.28),c(.15,.42,.28),c(.62,.42,-.12),c(.62,-.42,-.12),NE,[u[0]*.5,.8,u[1]*.5]);m.cara(c(.12,-.40,.22),c(.12,.40,.22),c(.60,.40,-.18),c(.60,-.40,-.18),[.92,.96,1,MA.luz],f);}}
    for(const p of POS){m.barra([p[0],0,p[1]],[p[0],p[2],p[1]],.10,.06,AC,5);m.barra([p[0],p[2],p[1]],[p[0]+p[3]*2,p[2]+.25,p[1]+p[4]*2],.05,.05,AC,4);m.caja(p[0]+p[3]*2-.22,p[0]+p[3]*2+.22,p[2]+.17,p[2]+.27,p[1]+p[4]*2-.22,p[1]+p[4]*2+.22,[1,.92,.78,MA.luz]);}
    return m;}

  /* ---------- cerros y sabana: relieve real con la imagen satelital encima ---------- */
  async function relieve(){const i=await E.foto('relieve'),[nx,nz]=E.reli,c=document.createElement('canvas');c.width=nx;c.height=nz;const k=c.getContext('2d');k.drawImage(i,0,0);const d=k.getImageData(0,0,nx,nz).data,[x0,z0,w,h]=E.cuadros.lejos,m=G(),P=(i,j)=>{const y=d[(lim(j,0,nz-1)*nx+lim(i,0,nx-1))*4]*6,x=x0+w*i/(nx-1),z=z0+h*j/(nz-1),r=hip(x,z);return[x,r<5200?0:Math.max(0,y-9)*lim((r-5200)/1500,0,1),z];},ID=new Map();
    const v=(i,j)=>{const q=j*nx+i;let n=ID.get(q);if(n===undefined){const p=P(i,j),a=P(i-1,j),b=P(i+1,j),e=P(i,j-1),f=P(i,j+1),g=[-(b[1]-a[1])/(w/(nx-1)*2),1,-(f[1]-e[1])/(h/(nz-1)*2)],l=hip(...g);n=m.v(p,g.map(x=>x/l),[1,1,1,MA.relieve]);ID.set(q,n);}return n;};
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){if(![[0,0],[1,0],[1,1],[0,1]].some(([a,b])=>P(i+a,j+b)[1]>0))continue;const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),e=v(i,j+1);m.I.push(a,b,c,a,c,e);}
    return m;}

  /* ---------- mástiles ---------- */
  /* lo que no puede tapar un mástil: calles, carriles y vías, con cuánto hay que apartarse */
  const OBS=(()=>{const o=[],pon=(L,r)=>{for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i];if(a[0]<MR[0]-200&&b[0]<MR[0]-200||Math.abs(a[0])>4000)continue;o.push([a,b,r,Math.min(a[0],b[0])-r,Math.max(a[0],b[0])+r,Math.min(a[1],b[1])-r,Math.max(a[1],b[1])+r]);}};for(const t of W.CALLES)pon(t.l,t.l.every(p=>p[0]>700&&p[0]<1120&&p[1]>280&&p[1]<620)?22:31); /* entre las F solo entran aviones de categoría C */for(const c of W.CARRIL)pon(c,24);for(const v of E.serv)pon(v.p,4.6);for(const v of E.vias)if(v.p.some(p=>p[0]>MR[0]&&p[0]<2300&&p[1]>-2000&&p[1]<1700))pon(v.p,v.w/2+1);return o;})();
  /* cuadrícula de 60 m con lo que queda a menos de 60 m de cada cuadro */
  const COB=new Map();for(const o of OBS)for(let i=Math.floor((o[3]-60)/60);i<=Math.floor((o[4]+60)/60);i++)for(let j=Math.floor((o[5]-60)/60);j<=Math.floor((o[6]+60)/60);j++){const k=i*4096+j;(COB.get(k)||COB.set(k,[]).get(k)).push(o);}
  const LIB=(x,z)=>{ /* metros libres alrededor de un punto en plataforma, hasta 60 */
    let m=60;for(const s of W.SITIOS){const c=Math.cos(s.h),d=Math.sin(s.h),u=(x-s.x)*c+(z-s.z)*d,v=(z-s.z)*c-(x-s.x)*d,a=Math.max(Math.abs(u)-s.q.L/2,0),b=Math.max(Math.abs(v)-s.q.B/2,0);m=Math.min(m,hip(a,b)-3);if(u<0&&u>-120&&Math.abs(v)<s.q.B/2+4)return-1;}
for(const [a,b,r,x0,x1,z0,z1] of COB.get(Math.floor(x/60)*4096+Math.floor(z/60))||[])if(x>x0-m&&x<x1+m&&z>z0-m&&z<z1+m){m=Math.min(m,dseg(x,z,a,b)-r);if(m<-1)return m;}return m;};
  const MAS=(()=>{const C=[],S=W.SITIOS,cub=S.map(()=>0),pon=(x,z)=>{if(W.dentro(E.HAN.p,x,z)||W.dentro(E.GRE.p,x,z))return;if(!W.enEdi(x,z,.9)&&!E.brazos.some(b=>W.cre(b[0],1.6,x,z))&&LIB(x,z)>.4)C.push([x,z]);};
    /* candidatos: al pie de los edificios y a los lados de las vías de servicio */
    for(const b of W.EDI)if(b.k==='term'||b.k==='carga')b.p.forEach((a,i)=>{const s=giro(b.p),q=b.p[(i+1)%b.p.length],l=hip(q[0]-a[0],q[1]-a[1]);for(let d=6;d<l;d+=8)for(const o of [2.4,4,7,12,16])pon(a[0]+(q[0]-a[0])*d/l+(q[1]-a[1])/l*s*o,a[1]+(q[1]-a[1])*d/l-(q[0]-a[0])/l*s*o);});
    for(const v of E.serv)for(let i=1;i<v.p.length;i++){const a=v.p[i-1],q=v.p[i],l=hip(q[0]-a[0],q[1]-a[1]);for(let d=5;d<l;d+=9)for(const o of [5.6,-5.6,8,-8])pon(a[0]+(q[0]-a[0])*d/l-(q[1]-a[1])/l*o,a[1]+(q[1]-a[1])*d/l+(q[0]-a[0])/l*o);}
    const C1=C.splice(0);for(const s of S)for(const o of [1,-1])for(const f of [.5,.25,0,-.2])for(const e of [3.4,5,8])pon(s.x+Math.cos(s.h)*s.q.L*f-Math.sin(s.h)*o*(s.q.B/2+e),s.z+Math.sin(s.h)*s.q.L*f+Math.cos(s.h)*o*(s.q.B/2+e));
    const C2=C.splice(0),M=[];let CC=C1;for(let n=0;n<110;n++){let b=null;for(const c of CC){if(M.some(m=>hip(m[0]-c[0],m[1]-c[1])<48))continue;let g=0;S.forEach((s,i)=>{if(cub[i]>1)return;const d=hip(s.x-c[0],s.z-c[1]);if(d<78)g+=(cub[i]?.55:1)*(1-d/150);});if(!b||g>b.g)b={g,c};}if(!b||b.g<.5){if(CC===C2)break;CC=C2;S.forEach((s,i)=>{if(cub[i])cub[i]=9;});continue;}const [x,z]=b.c;let ax=0,az=0;S.forEach((s,i)=>{const d=hip(s.x-x,s.z-z);if(d<78){cub[i]++;ax+=(s.x-x)/d;az+=(s.z-z)/d;}});M.push([x,z,25,1,Math.atan2(az,ax)]);}
    M.solas=S.filter((s,i)=>!cub[i]).map(s=>s.id);return M;})();
  /* postes de las vías y parqueaderos dentro del aeropuerto [x, z, altura, hacia dónde] */
  const POS=(()=>{const o=[];for(const v of E.vias){if(v.alta||v.tunel||v.k>3&&v.k!==5)continue;let s=12;for(let i=1;i<v.p.length;i++){const a=v.p[i-1],b=v.p[i],l=hip(b[0]-a[0],b[1]-a[1]);if(!l)continue;const n=[(b[1]-a[1])/l,-(b[0]-a[0])/l];for(;s<l;s+=36){const x=a[0]+(b[0]-a[0])*s/l+n[0]*(v.w/2+1.1),z=a[1]+(b[1]-a[1])*s/l+n[1]*(v.w/2+1.1);if(x<MR[0]||x>MR[0]+MR[2]||z<MR[1]||z>MR[1]+MR[3])continue;if(o.some(p=>hip(p[0]-x,p[1]-z)<17)||E.vias.some(q=>q!==v&&q.p.some((c,j)=>j&&Math.abs(c[0]-x)<300&&dseg(x,z,q.p[j-1],c)<q.w/2+.5))||W.CALLES.some(t=>t.l.some((c,j)=>j&&dseg(x,z,t.l[j-1],c)<t.w/2+9))||E.edi.some(b=>W.cre(b.p,0,x,z)))continue;o.push([x,z,9.5,-n[0],-n[1]]);}s-=l;}}return o;})();
  /* cuánta luz llega a cada punto del piso, en una imagen de dos colores (plataforma y calle) */
  function lucesMapa(){const w=TACT?1024:2048,h=Math.round(w*MR[3]/MR[2]),e=w/MR[2],A=new Float32Array(w*h*2);
    const pinta=(x,z,H,p,ang,R,c)=>{const i0=Math.max(0,Math.floor((x-R-MR[0])*e)),i1=Math.min(w-1,Math.ceil((x+R-MR[0])*e)),j0=Math.max(0,Math.floor((z-R-MR[1])*e)),j1=Math.min(h-1,Math.ceil((z+R-MR[1])*e));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=(i+.5)/e+MR[0]-x,dz=(j+.5)/e+MR[1]-z,d=dx*dx+dz*dz;if(d>R*R)continue;const r=d+H*H,l=Math.sqrt(d)||1,f=ang===null?1:.42+.58*Math.max(0,(dx*Math.cos(ang)+dz*Math.sin(ang))/l*.8+.35);A[(j*w+i)*2+c]+=p*f*H/(r*Math.sqrt(r))*(1-Math.pow(l/R,4));}};
    for(const m of MAS)pinta(m[0],m[1],m[2],620,m[4],150,0);for(const p of POS)pinta(p[0]+p[3]*2,p[1]+p[4]*2,p[2],62,null,42,1);
    /* luces de adentro del hangar y reflectores de los muros del recinto de motores */
    for(const d of [12,36,60])for(const l of [-24,0,24]){const q=E.HAN.en(d,l);pinta(...q,16,150,null,34,0);}for(const d of [22,48,74])for(const l of [-37,37]){const q=E.GRE.en(d,l);pinta(...q,12,260,E.GRE.h+(l<0?1:-1)*Math.PI/2,60,0);}
    const u=new Uint8Array(w*h*2);for(let i=0;i<A.length;i++)u[i]=255*Math.sqrt(Math.min(1,A[i]));return{w,h,u};}

  /* ---------- tránsito de las vías públicas ----------
     Cada carro tiene su carril y sigue por la red real; guarda distancia con el de adelante y en los cruces pasa uno a la vez.
     Se mueve al ritmo de la simulación, pero sin pasar de 4 veces lo normal: más rápido no se entiende. */
  const T=(()=>{const N=new Map(),A=[],k=p=>Math.round(p[0]*4)+','+Math.round(p[1]*4),cl=E.vias.filter(v=>v.k<=5||v.k===6&&v.p.some(p=>hip(p[0],p[1])<1300)&&v.w>=5&&!v.tunel),cu=new Map();
    for(const v of cl)for(const q of new Set(v.p.map(k)))cu.set(q,(cu.get(q)||0)+1);
    for(const v of cl){let i=0;for(let j=1;j<v.p.length;j++){if(j<v.p.length-1&&cu.get(k(v.p[j]))<2)continue;const P=v.p.slice(i,j+1);i=j;const c=[0];for(let q=1;q<P.length;q++)c.push(c[q-1]+hip(P[q][0]-P[q-1][0],P[q][1]-P[q-1][1]));if(c[c.length-1]<.5)continue;
        const n=Math.max(1,Math.round((v.w-.7)/3.3)),por=v.una?n:Math.max(1,Math.floor(n/2)),lw=(v.w-.7)/n,vm=[22,16.5,13,11,8,11,6][v.k];
        for(const d of v.una?[1]:[1,-1]){const L=d>0?P:P.slice().reverse(),cc=d>0?c:c.map(x=>c[c.length-1]-x).reverse(),a={ani:v.anillo,L,c:cc,l:c[c.length-1],a:k(L[0]),b:k(L[L.length-1]),v:vm,por,off:g=>v.una?(g-(n-1)/2)*lw:n===1?1.5:(g+.5)*lw,k:v.k,car:Array.from({length:por},()=>[])};A.push(a);(N.get(a.a)||N.set(a.a,[]).get(a.a)).push(a);}}}
    for(const a of A)a.sig=(N.get(a.b)||[]).filter(b=>{if(b.b===a.a&&b.l===a.l)return false;const p=a.L[a.L.length-2],q=a.L[a.L.length-1],r=b.L[1],x=(q[0]-p[0])*(r[0]-q[0])+(q[1]-p[1])*(r[1]-q[1]);return x>-.5*hip(q[0]-p[0],q[1]-p[1])*hip(r[0]-q[0],r[1]-q[1]);});
    return{A,N};})();
  const CARROS=[];let semilla=7;const az=()=>{semilla=(semilla*16807)%2147483647;return semilla/2147483647;};
  {const B=T.A.filter(a=>a.sig.length&&a.k<=5&&a.l>24&&hip(a.L[0][0]-300,a.L[0][1]-200)<(TACT?1700:2900)),P=[];let s=0;for(const a of B){s+=a.l*a.por*[3.2,3.4,1.6,1,0.12,2.2][a.k];P.push(s);}
    const col=[[.82,.83,.84],[.13,.13,.14],[.50,.51,.53],[.60,.08,.07],[.10,.16,.34],[.90,.90,.89],[.95,.72,.05],[.95,.72,.05]],n=TACT?260:760;
    for(let i=0;i<n*3&&CARROS.length<n;i++){const r=az()*s;let j=P.findIndex(x=>x>=r);const a=B[j],g=Math.floor(az()*a.por),d=az()*a.l,t=az();if(a.car[g].some(c=>Math.abs(c.s-d)<13))continue;const c={a,g,s:d,v:a.v*.7,f:.86+az()*.24,o:null,oa:0,col:col[Math.floor(az()*col.length)],bus:t<.045,cam:t>.95,x:0,z:0,y:0,h:0};a.car[g].push(c);CARROS.push(c);}
    for(const a of T.A)for(const g of a.car)g.sort((x,y)=>y.s-x.s);}
  const CRU=new Map();let RELO=0;
  function paso(dt){RELO+=dt;for(const c of CARROS){const a=c.a,fila=a.car[c.g],i=fila.indexOf(c);let lib=1e9;if(i>0)lib=fila[i-1].s-c.s-(fila[i-1].bus?12.5:6.5);
      if(!c.sg){let s=a.sig;if(DENT&&!a.ani){const q=s.filter(b=>!b.ani);if(q.length)s=q;}c.sg=s.length?s.map(b=>[b,(b.k<=a.k?3:1)*(b.v+2)*(az()+.05)]).sort((x,y)=>y[1]-x[1])[0][0]:null;}
      const fal=a.l-c.s;if(c.sg){const g2=Math.min(c.g,c.sg.por-1),f2=c.sg.car[g2],u=f2[f2.length-1];if(u)lib=Math.min(lib,fal+u.s-(u.bus?12.5:6.5));
        if((T.N.get(a.b)||[]).length>2&&fal<14){const q=CRU.get(a.b);if(q&&q.c!==c&&RELO-q.t<5&&q.a!==a)lib=Math.min(lib,fal-3);else CRU.set(a.b,{c,a,t:q&&q.c===c?q.t:RELO});}}
      else lib=Math.min(lib,fal);
      const cur=c.sg&&fal<22?Math.min(a.v,c.sg.v,9):a.v,ob=Math.min(cur*c.f,Math.sqrt(Math.max(0,2*2.2*(lib-1.5))));c.v+=lim(ob-c.v,-5*dt,1.8*dt);c.v=Math.max(0,c.v);c.s+=c.v*dt;
      if(c.s>=a.l){fila.splice(i,1);const b=c.sg||(T.N.get(a.b)||[])[0];if(!b){c.s=0;fila.push(c);continue;}const q=CRU.get(a.b);if(q&&q.c===c)CRU.delete(a.b);const o0=a.off(c.g);c.s=Math.min(c.s-a.l,b.l);c.g=Math.min(c.g,b.por-1);c.oa=(c.oa||0)+o0-b.off(c.g);c.a=b;c.sg=null;const f=b.car[c.g];let j=f.length;while(j>0&&f[j-1].s<c.s)j--;f.splice(j,0,c);}
      c.oa*=Math.exp(-dt*Math.min(1.2,c.v*.14));}}
  function anillo(si){if(si===DENT)return;DENT=si;for(const c of CARROS)if(c.sg&&c.sg.ani)c.sg=null;}
  function transito(dt){dt=Math.min(dt,1.2);while(dt>0){paso(Math.min(.3,dt));dt-=.3;}
    const o=[];for(const c of CARROS){const a=c.a,C=a.c;if(DENT&&a.ani)continue;let i=1;while(i<C.length-1&&C[i]<c.s)i++;const p=a.L[i-1],q=a.L[i],l=C[i]-C[i-1]||1,f=lim((c.s-C[i-1])/l,0,1),u=[(q[0]-p[0])/l,(q[1]-p[1])/l],e=a.off(c.g)+c.oa;c.x=p[0]+(q[0]-p[0])*f-u[1]*e;c.z=p[1]+(q[1]-p[1])*f+u[0]*e;c.y=p[2]+(q[2]-p[2])*f;const h=Math.atan2(u[1],u[0]);c.h=c.h===0?h:c.h+Math.atan2(Math.sin(h-c.h),Math.cos(h-c.h))*Math.min(1,dt0(c));
      o.push(c.x,c.y,c.z,c.h,...(c.bus?[.75,.10,.08]:c.col),c.bus?1.38:c.cam?1.25:1,c.bus?2.05:c.cam?1.9:1,c.bus?2.7:c.cam?1.75:1,0);}
    return o;}
  const dt0=c=>.25+c.v*.02;
  return{piso,alto,casas,parqueados,relieve,MAS,POS,lucesMapa,transito,anillo,CARROS,LIB,LOTES,T};
})();
