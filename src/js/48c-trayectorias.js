/* ===================== v155: POR DÓNDE Y CUÁNDO SE MUEVE CADA AVIÓN (Simulación 3D) =====================
   48-plataforma-varias.js decide pista, spot y calles; aquí esa ruta se vuelve un movimiento real, segundo a segundo:
   - `SITIO(id,d)`: dónde queda parqueado (centro y rumbo). Manda el puesto del escenario oficial de X-Plane, que coincide
     con las líneas pintadas; si falta o está al revés, el del mapa. La nariz queda por lo menos a 5 m del edificio.
   - El tren principal y el de nariz van los dos sobre el eje (`arrastra`): el rumbo sale solo, sin saltos.
     El empuje es una entrada a la PSN vista al revés, hasta dejar el avión alineado en la calle; si el spot queda más
     adelante, el tractor lo hala hasta allá.
   - `programa()`: nadie empieza a moverse hasta que todo su recorrido esté libre. `sepa()` mide la distancia entre dos
     aviones con su tamaño real (fuselaje, alas y cola), contra los que se mueven y contra los parqueados.
   Todo va en metros (unidades del mapa / SC), con el ángulo del mapa (0 = oriente, crece hacia el sur). */
if(PAGINA==='sim')window.__tray=(function(){
  const M=__plat.motor,RG=window.__plReg,rad=Math.PI/180,hip=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c),PI2=2*Math.PI;
  const XPO=/*@xplane_skbo@*/;
  const met=p=>[p[0]/SC,p[1]/SC],gira=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),lim=(x,a,b)=>Math.max(a,Math.min(b,x));
  const FA=['final','pista','rueda','remolque','entra','empuje','hala','spot','cola','alinea','sube','turno'],IF=Object.fromEntries(FA.map((f,i)=>[f,i]));
  /* separación entre aviones (v158). QUI: contra uno parqueado, lo mínimo que se acepta; las líneas pintadas dejan casi siempre 4,5 m.
     mov(): entre dos que se mueven, la separación de puesto del RAC 14 / Anexo 14 (4,5 m hasta categoría C, 7,5 m de D en adelante).
     FILA: el que rueda detrás de otro guarda 50 m, o 75 m si el de adelante es de fuselaje ancho (supuesto, por el chorro) */
  const QUI=1.2,DT=1,mov=(p,q)=>Math.max(p.B,q.B)<37?4.5:7.5,FILA=q=>q.B>45?75:50;

  /* ---------- martillos (v158) ---------- */
  /* pintura real de cada PSN, leída en la foto aérea de 2025 (data/martillos.json, tools/pintura/):
     [x, y (metros), rumbo de entrada, número (m adelante), cuadro de entrada, martillos [[m adelante, aviones], …]].
     En el rótulo, | separa renglones; vacío = no se alcanzaba a leer o lo tapaba un avión. */
  const MART=/*@martillos@*/;
  /* cómo aparece cada modelo en los rótulos, del nombre más preciso al más general */
  const MODT={'318':'A318 A31X A319','319':'A319 A31X A318 A320','31N':'A319 A31X A318 A320','320':'A320 A20N A32X','32N':'A20N A320 A32X','321':'A321 A32X','32Q':'A321 A32X','732':'B732 B737 B73X','733':'B733 B737 B73X','73F':'B733 B737 B73X','73G':'B737 B73X','73H':'B738 B73X B737','73W':'B739 B73X B738','7M8':'B38M B738 B73X B737','7M9':'B39M B739 B73X B738',
    '752':'B752 B757 B75X','75F':'B752 B757 B75X','762':'B762 B767','763':'B763 B767','764':'B764 B767 B763','772':'B772 B777','77F':'B772 B777','77W':'B77W B773 B777','77X':'B77W B773 B777','788':'B788 B787','789':'B789 B787','781':'B78X B787 B789','332':'A332 A330','333':'A333 A330','33X':'A332 A330','351':'A35K A359','359':'A359','342':'A342','343':'A343 A342','345':'A345 A343','346':'A346',
    '744':'B744 B747','74H':'B747 B744','74N':'B747 B744','74U':'B744 B747','74Y':'B744 B747','388':'A380','M1F':'MD11','722':'B727','72F':'B727','72W':'B727','M82':'MD83 MD8X','M83':'MD83 MD8X','E70':'E170','E90':'E190','100':'F100','70M':'F100','ER3':'E145','ER4':'E145','AT4':'AT45 AT43 ATX','AT5':'AT45 AT43 ATX','AT6':'AT72 ATR72 AT76 ATX','AT7':'AT72 AT76 ATR72 ATX','ATR':'AT72 ATR72 AT76 ATX'};
  for(const k in MODT)MODT[k]=MODT[k].split(' ');
  const LTIP={A318:31.4,A319:33.8,A31X:33,A320:37.6,A20N:37.6,A32X:41,A321:44.5,B732:30.5,B733:33.4,B737:33.6,B738:39.5,B38M:39.5,B73X:39.5,B739:42.1,B39M:42.2,B752:47.3,B757:47.3,B75X:47.3,B762:48.5,B763:54.9,B767:54.9,B764:61.4,B772:63.7,B777:68,B773:73.9,B77W:73.9,B788:56.7,B787:60,B789:62.8,B78X:68.3,A332:58.8,A330:61,A333:63.7,A300:54,A342:59.4,A343:63.7,A345:67.9,A346:75.3,A359:66.8,A35K:73.8,A380:72.7,B744:70.7,B747:70.7,MD11:61.6,DC10:55,B727:46.7,MD83:45.1,MD8X:45.1,E170:29.9,E190:36.2,F100:35.5,E145:29.9,AT45:22.7,AT43:22.7,AT46:22.7,AT72:27.2,ATR72:27.2,AT76:27.2,ATX:27.2,JS41:19.3};
  /* metros hacia adelante donde para la rueda de nariz: el martillo de ese modelo; si no tiene, el del avión de largo más parecido */
  function martillo(id,q){const L=MART[id][5];if(!L.length)return 0;
    for(const t of q.tip||[]){const b=L.find(x=>x[1].split(/[|/]/).includes(t));if(b)return b[0];}
    let m=null;for(const [f,r] of L)for(const t of r.split(/[|/]/))if(LTIP[t]){const d=Math.abs(LTIP[t]-q.L)+(LTIP[t]<q.L?.5:0);if(!m||d<m[0])m=[d,f];}return m?m[1]:L[L.length>>1][0];}

  /* ---------- tamaño ---------- */
  const DIM=new Map();
  function dim(mod,cat){const d=avDe(mod,cat).d;let q=DIM.get(d);if(q)return q;
    const L=d.l,B=d.b,w=d.w||L*.052,al=(d.high||d.prop)?.03:.13,sw=Math.tan((d.sw||27)*rad)*(d.prop?.1:1);
    q={L,B,w,nariz:L/2-Math.min(5.2,L*.135),bat:L/2-Math.min(5.2,L*.135)+L*.01,k:Math.round(L*10)+'_'+Math.round(B*10),r:hip(L/2,B/2)+1,
      s:[[L/2-w,0,-L/2+w,0,w],[L*al,0,L*al-B/2*sw-L*.03,B/2-.8,.8],[L*al,0,L*al-B/2*sw-L*.03,-B/2+.8,.8],[-L*.42,0,-L*.45,B*.17,.6],[-L*.42,0,-L*.45,-B*.17,.6]]};
    q.tip=MODT[mod]||null;q.av=avDe(mod,cat);DIM.set(d,q);return q;}
  const cuerpo=(q,x,y,h)=>{const c=Math.cos(h),s=Math.sin(h);return q.s.map(v=>[x+c*v[0]-s*v[1],y+s*v[0]+c*v[1],x+c*v[2]-s*v[3],y+s*v[2]+c*v[3],v[4]]);};
  const ps=(px,py,a,b,c,d)=>{const x=c-a,y=d-b,q=x*x+y*y;let t=q?((px-a)*x+(py-b)*y)/q:0;t=t<0?0:t>1?1:t;return hip(px-a-x*t,py-b-y*t);};
  function sepa(A,B){let m=1e9;for(const p of A)for(const q of B){
      const o=(a,b,c,d,e,f)=>(c-a)*(f-b)-(d-b)*(e-a);let d;
      if(o(p[0],p[1],p[2],p[3],q[0],q[1])*o(p[0],p[1],p[2],p[3],q[2],q[3])<0&&o(q[0],q[1],q[2],q[3],p[0],p[1])*o(q[0],q[1],q[2],q[3],p[2],p[3])<0)d=0;
      else d=Math.min(ps(p[0],p[1],q[0],q[1],q[2],q[3]),ps(p[2],p[3],q[0],q[1],q[2],q[3]),ps(q[0],q[1],p[0],p[1],p[2],p[3]),ps(q[2],q[3],p[0],p[1],p[2],p[3]));
      d-=p[4]+q[4];if(d<m)m=d;}return m;}

  /* ---------- puestos ---------- */
  const PROPIO=new Set(['G1','E15A','80','36']); /* en X-Plane están al revés, en otro lado o encima de la vecina */
  /* 62 a 68: plataforma nueva, que X-Plane no tiene. Sale del plano de la AIP que ya usa 10b: carril que sigue la C, eje de
     cada puesto y barra donde para el tren de nariz [y del eje, x de la barra, x del carril] */
  const AIP=(x,y)=>met(OBRA.punto(x,y)),NUE=OBRA.NUE,carril=id=>{const l=OBRA.carril(id);return l&&l.map(met);};
  {const R=__plat.red,D=__plat.PLT.psn;for(const id in NUE)if(D[id]&&R.ent['62']!==undefined){R.ent[id]=R.ent['62'];D[id]={...D['62']};}}
  /* retoques de menos de 4 m [adelante, derecha] donde dos vecinas que se usan a la vez quedaban rozándose */
  const AJU={'83':[0,-2.5],'77':[-1,-4],'E18':[-3,6]};
  let BLO=null,MU2=null;/* muros del mapa y pasarelas reales del T2 */const SIT=new Map(),BAS={};
  const choca1=(x,y,h)=>{ /* metros desde el punto, hacia adelante, hasta el primer edificio */
    if(!BLO)BLO=BLDG.filter(b=>b.pts&&b.pts.length>2).flatMap(b=>b.pts.map((p,i)=>[...met(p),...met(b.pts[(i+1)%b.pts.length])]));
    if(!MU2&&window.__ent)MU2=[__ent.t2,...__ent.brazos.filter(b=>b[1]===2).map(b=>b[0])].flatMap(P=>P.map((p,i)=>{const q=P[(i+1)%P.length];return[p[0]+7000/SC,p[1]+4300/SC,q[0]+7000/SC,q[1]+4300/SC];}));
    const c=Math.cos(h),s=Math.sin(h);let m=Infinity;for(const [a,b,e,f] of MU2?BLO.concat(MU2):BLO){const dx=e-a,dy=f-b,k=c*dy-s*dx;if(Math.abs(k)<1e-9)continue;const t=((a-x)*dy-(b-y)*dx)/k,u=((a-x)*s-(b-y)*c)/k;if(u>=0&&u<=1&&t>-6&&t<m)m=t;}return m;};
  /* metros desde el centro del avión hasta la vía de servicio que le cruza por delante */
  let VSE=null;
  function viaDel(x,y,h){if(!VSE)VSE=!window.__ent?[]:__ent.serv.flatMap(v=>v.p.slice(1).map((p,i)=>[v.p[i][0]+7000/SC,v.p[i][1]+4300/SC,p[0]+7000/SC,p[1]+4300/SC]));
    const c=Math.cos(h),s=Math.sin(h);let m=Infinity;for(const [a,b,e,f] of VSE){const dx=e-a,dy=f-b,l=hip(dx,dy),k=c*dy-s*dx;if(Math.abs(k)<.3*l)continue;const t=((a-x)*dy-(b-y)*dx)/k,u=((a-x)*s-(b-y)*c)/k;if(u>=-.02&&u<=1.02&&t>4&&t<m)m=t;}return m;}
  /* un edificio debajo del avión parqueado */
  const choca2=s=>!limpio(s.x,s.y,s.h,s.q)||[0,Math.PI].some(g=>choca1(s.x,s.y,s.h+g)<s.q.L/2+1)||[1,-1].some(g=>choca1(s.x,s.y,s.h+g*Math.PI/2)<s.q.B/2);
  function base(id){
    /* zona de motores (v157): la G2 en el eje del hangar y la G1 dentro del recinto, mirando hacia la salida: el chorro da contra el
       muro de atrás. Así lo describe el fabricante (el avión entra y gira adentro) y así está en X-Plane */
    const Z=window.__ent&&(id==='G2'?[__ent.HAN,36.5,0]:id==='G1'?[__ent.GRE,42,Math.PI]:null);if(Z&&!BAS[id]){const p=Z[0].en(Z[1],0);BAS[id]={x:p[0]+7000/SC,y:p[1]+4300/SC,h:Z[0].h+Z[2],xp:0};}
    if(BAS[id])return BAS[id];const g=GEO.pos[id],[x,y]=met([g.x,g.y]),h=((g.rot||0)-90)*rad;let m=null;
    if(!PROPIO.has(id))for(const [n,la,lo,r] of XPO.ram){if(n.toUpperCase()!==id)continue;const X=((lo-GEO.lon0)*GEO.KX-GEO.EMIN)*GEO.S/SC,Y=(GEO.NMAX-(la-GEO.lat0)*GEO.KY)*GEO.S/SC,d=hip(X-x,Y-y);if(d<75&&(!m||d<m.d))m={x:X,y:Y,h:(r-90)*rad,d,xp:1};}
    return BAS[id]=m||{x,y,h,xp:0};}
  function SITIO(id,q){ /* q = dim() */
    const k=id+q.k;let s=SIT.get(k);if(s)return s;
    if(NUE[id]){const n=NUE[id],p=AIP(n[1],n[0]),z=AIP(1429,n[0]),l=hip(p[0]-z[0],p[1]-z[1]),u=[(p[0]-z[0])/l,(p[1]-z[1])/l];s={id,x:p[0]-u[0]*q.nariz,y:p[1]-u[1]*q.nariz,h:Math.atan2(u[1],u[0]),q,xp:0};s.c=cuerpo(q,s.x,s.y,s.h);SIT.set(k,s);return s;}
    /* eje pintado y martillo de ese avión (v158): la rueda de nariz queda encima de la barra */
    const Q=MART[id];if(Q){const h=Q[2]*rad,u=[Math.cos(h),Math.sin(h)],f=martillo(id,q)-q.nariz;s={id,x:Q[0]+u[0]*f,y:Q[1]+u[1]*f,h,q,xp:0};s.c=cuerpo(q,s.x,s.y,s.h);SIT.set(k,s);return s;}
    const b=base(id),c=Math.cos(b.h),e=Math.sin(b.h);if(id==='G1'||id==='G2'){const f=id==='G1'?-Math.max(0,q.L-45)*.3:0;s={id,x:b.x+c*f,y:b.y+e*f,h:b.h,q,xp:0};s.c=cuerpo(q,s.x,s.y,s.h);SIT.set(k,s);return s;}
    /* de frente y con los hombros del avión */
    const D=Math.min(...[0,3,-3].map(o=>choca1(b.x-e*o,b.y+c*o,b.h))),f0=b.xp?Math.min(0,D-q.L/2-5):Math.min(D<90&&!/^(3[67]|E15D|80)$/.test(id)?16:0,D-q.L/2-5);let f=f0;
    /* la nariz para antes de la vía de servicio que pasa por delante (vía real, 52a), si para eso basta con correrlo unos metros */
    const g=viaDel(b.x+c*f,b.y+e*f,b.h)-q.L/2-3.9;if(g<0&&g>-13)f+=g;
    const a=AJU[id]||[0,0];s={id,x:b.x+c*(f+a[0])-e*a[1],y:b.y+e*(f+a[0])+c*a[1],h:b.h,q,xp:b.xp};s.c=cuerpo(q,s.x,s.y,s.h);SIT.set(k,s);return s;}

  /* ---------- curvas ---------- */
  const largo=P=>{const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+hip(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return c;};
  function limpia(P){const o=[];for(const p of P)if(!o.length||hip(p[0]-o[o.length-1][0],p[1]-o[o.length-1][1])>.4)o.push(p);return o;}
  const en=(P,c,s)=>{if(s<=0)return P[0];if(s>=c[c.length-1])return P[P.length-1];let a=0,b=c.length-1;while(b-a>1){const m=(a+b)>>1;if(c[m]<=s)a=m;else b=m;}const f=(s-c[a])/(c[b]-c[a]||1);return[P[a][0]+(P[b][0]-P[a][0])*f,P[a][1]+(P[b][1]-P[a][1])*f];};
  /* cada 2 m y con las esquinas suavizadas (media móvil de ±v metros); las puntas no se mueven */
  function suave(P,v=11){P=limpia(P);if(P.length<2)return P;const c=largo(P),T=c[c.length-1],n=Math.max(1,Math.round(T/2)),R=[];for(let i=0;i<=n;i++)R.push(en(P,c,T*i/n));
    for(let k=0;k<2;k++){const S0=[[0,0]];for(const p of R)S0.push([S0[S0.length-1][0]+p[0],S0[S0.length-1][1]+p[1]]);const Q=R.map((p,i)=>{const w=Math.min(Math.round(v/2),i,n-i);return[(S0[i+w+1][0]-S0[i-w][0])/(2*w+1),(S0[i+w+1][1]-S0[i-w][1])/(2*w+1)];});for(let i=0;i<=n;i++)R[i]=Q[i];}
    return R;}
  function curva(A,u,B,w,k=.62){ /* une A (sentido u) con B (sentido w) */
    const d=hip(B[0]-A[0],B[1]-A[1])*k,a=[A[0]+u[0]*d,A[1]+u[1]*d],b=[B[0]-w[0]*d,B[1]-w[1]*d],n=Math.max(4,Math.round(d/k/2)),o=[];
    for(let i=0;i<=n;i++){const t=i/n,v=1-t,p=v*v*v,q=3*v*v*t,r=3*v*t*t,s=t*t*t;o.push([p*A[0]+q*a[0]+r*b[0]+s*B[0],p*A[1]+q*a[1]+r*b[1]+s*B[1]]);}return o;}
  const dirEn=(P,c,s)=>{const a=en(P,c,s-3),b=en(P,c,s+3),l=hip(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l];};
  const alarga=(P,m)=>{const n=P.length,a=P[n-1];let i=n-2;while(i>0&&hip(P[i][0]-a[0],P[i][1]-a[1])<8)i--;const l=hip(a[0]-P[i][0],a[1]-P[i][1])||1;return[...P,[a[0]+(a[0]-P[i][0])/l*m,a[1]+(a[1]-P[i][1])/l*m]];};
  /* al recinto de motores: entra por un costado, da la vuelta adentro y queda mirando hacia la salida */
  function entraGRE(R,s){const Z=__ent.GRE,q=s.q,r=q.B>45?Math.min(16,38-q.B/2):12,la=Math.max(0,Math.min(14,34-q.B/2)),X=(d,l)=>{const p=Z.en(d,l);return[p[0]+7000/SC,p[1]+4300/SC];},f=-Z.de(s.x-7000/SC,s.y-4300/SC)[0],fo=Math.min(56,90-r-q.B/2),o=[];
    const P=limpia(R),c=largo(P),k=Math.max(0,c[c.length-1]-(q.B>45?70:50)),A=en(P,c,k),B=X(4,la),h=[Math.cos(Z.h),Math.sin(Z.h)];o.push(...P.filter((_,i)=>c[i]<k-1),...curva(A,dirEn(P,c,k),B,h,.5),X(fo,la));
    for(let i=1;i<=20;i++){const a=i/20*Math.PI;o.push(X(fo+Math.sin(a)*r,la-r+Math.cos(a)*r));}
    const l1=la-2*r,d1=-f;for(let i=1;i<=12;i++){const g=i/12;o.push(X(fo+(d1-fo)*g,l1*(1-g*g*(3-2*g))));}
    return limpia(o);}
  /* de la calle (que termina frente a la PSN) a la línea de parqueo; devuelve el recorrido del centro del avión */
  function entraA(R,s){
    const q=s.q,h=[Math.cos(s.h),Math.sin(s.h)],F=[s.x,s.y],P=suave(alarga(R,70)),c=largo(P);let m=null;
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],k=dx*h[1]-dy*h[0];if(!k)continue;const t=((F[0]-a[0])*h[1]-(F[1]-a[1])*h[0])/k;if(t<0||t>1)continue;
      const X=[a[0]+dx*t,a[1]+dy*t],u=(F[0]-X[0])*h[0]+(F[1]-X[1])*h[1],l=hip(dx,dy)||1,co=(dx*h[0]+dy*h[1])/l;if(u>12&&u<260&&co>-.75)m={s:c[i-1]+l*t,u,co};}
    if(m){const an=Math.acos(lim(m.co,-1,1)),e=Math.min(lim((q.B>45?40:26)*Math.tan(an/2),4,70),m.u*.72,m.s*.97),A=en(P,c,m.s-e),B=[F[0]-h[0]*(m.u-e),F[1]-h[1]*(m.u-e)];
      return limpia([...P.filter((_,i)=>c[i]<m.s-e-1),...curva(A,dirEn(P,c,m.s-e),B,h,.55),F]);}
    const T=largo(R),a=Math.max(0,T[T.length-1]-45),A=en(P,c,a),B=[F[0]-h[0]*16,F[1]-h[1]*16];return limpia([...P.filter((_,i)=>c[i]<a-1),...curva(A,dirEn(P,c,a),B,h,.7),F]);}
  /* rumbo en cada punto: el tren principal en el punto y el de nariz más adelante, los dos sobre el eje */
  function arrastra(P,q,h0,fin){
    P=limpia(P);const n=P.length,a=P[n-1],b=fin!=null?[Math.cos(fin),Math.sin(fin)]:(()=>{let i=n-2;while(i>0&&hip(P[i][0]-a[0],P[i][1]-a[1])<6)i--;const l=hip(a[0]-P[i][0],a[1]-P[i][1])||1;return[(a[0]-P[i][0])/l,(a[1]-P[i][1])/l];})();
    const X=[...P,[a[0]+b[0]*q.bat*1.5,a[1]+b[1]*q.bat*1.5]],c=largo(X),o=[];let j=0;
    for(let i=0;i<n;i++){while(j<X.length-2&&(j<=i||hip(X[j+1][0]-P[i][0],X[j+1][1]-P[i][1])<q.bat))j++;
      const A=X[j],B=X[j+1];let lo=0,hi=1;if(hip(A[0]-P[i][0],A[1]-P[i][1])>=q.bat)hi=0;for(let k=0;k<12;k++){const m=(lo+hi)/2;if(hip(A[0]+(B[0]-A[0])*m-P[i][0],A[1]+(B[1]-A[1])*m-P[i][1])<q.bat)lo=m;else hi=m;}
      o.push([P[i][0],P[i][1],Math.atan2(A[1]+(B[1]-A[1])*hi-P[i][1],A[0]+(B[0]-A[0])*hi-P[i][0])]);}
    if(h0!=null){const e=gira(o[0][2],h0);if(Math.abs(e)>.002)o.forEach((p,i)=>{const f=lim(1-c[i]/30,0,1);p[2]+=e*f*f*(3-2*f);});}
    return o;}

  /* ---------- tiempos ---------- */
  /* pone a andar un recorrido (lista de [x,y,rumbo]); vm(s) = velocidad máxima; devuelve muestras cada segundo */
  function anda(T,C3,o){ /* o: v0,v1,ac,fr,vm(s,T),fase|fase(s,T) */
    const c=largo(C3),L=c[c.length-1],n=C3.length,v=new Float64Array(n);
    for(let i=0;i<n;i++)v[i]=o.vm(c[i],L,i);
    v[0]=Math.min(v[0],o.v0||0);v[n-1]=Math.min(v[n-1],o.v1||0);
    for(let i=1;i<n;i++)v[i]=Math.min(v[i],Math.sqrt(v[i-1]**2+2*o.ac*(c[i]-c[i-1])));
    for(let i=n-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*o.fr*(c[i+1]-c[i])));
    const t=new Float64Array(n);for(let i=1;i<n;i++)t[i]=t[i-1]+(c[i]-c[i-1])/Math.max(.12,(v[i]+v[i-1])/2);
    const D=t[n-1],N=Math.max(1,Math.ceil(D));let k=0;
    for(let j=1;j<=N;j++){const q=Math.min(D,j*D/N);while(k<n-2&&t[k+1]<q)k++;const f=t[k+1]>t[k]?(q-t[k])/(t[k+1]-t[k]):1,a=C3[k],b=C3[k+1],s=c[k]+(c[k+1]-c[k])*f;
      T.x.push(a[0]+(b[0]-a[0])*f);T.y.push(a[1]+(b[1]-a[1])*f);T.h.push(a[2]+gira(a[2],b[2])*f);T.z.push(0);T.p.push(0);T.f.push(IF[typeof o.fase==='function'?o.fase(s,L):o.fase]);T.v.push(v[k]+(v[k+1]-v[k])*f);}
    return T;}
  const nueva=(p,f)=>({x:[p[0]],y:[p[1]],h:[p[2]],z:[0],p:[0],f:[IF[f]],v:[0]});
  const quieto=(T,s,f)=>{const n=T.x.length-1;for(let i=0;i<s;i++){T.x.push(T.x[n]);T.y.push(T.y[n]);T.h.push(T.h[n]);T.z.push(T.z[n]);T.p.push(0);T.f.push(IF[f]);T.v.push(0);}};
  const sella=T=>{for(const k of ['x','y','h','z','p','v'])T[k]=Float32Array.from(T[k]);T.f=Uint8Array.from(T.f);T.n=T.x.length-1;return T;};
  /* velocidad de rodaje: más despacio en las curvas */
  const curvaV=(C3,vr)=>{const n=C3.length,c=largo(C3),o=new Float64Array(n);for(let i=0;i<n;i++){let a=i,b=i;while(a>0&&c[i]-c[a]<9)a--;while(b<n-1&&c[b]-c[i]<9)b++;const g=Math.abs(gira(C3[a][2],C3[b][2])),l=c[b]-c[a];o[i]=g<.03?vr:Math.min(vr,Math.max(2.3,Math.sqrt(.55*l/g)));}return(s,L,i)=>o[i];};

  /* ---------- pistas ---------- */
  const OP={'14L':'32R','32R':'14L','14R':'32L','32L':'14R'};
  const rw=w=>{const A=met(GEO.rw[w]),B=met(GEO.rw[OP[w]]),l=hip(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l];return{A,l,u,h:Math.atan2(u[1],u[0]),s:p=>(p[0]-A[0])*u[0]+(p[1]-A[1])*u[1],q:p=>(p[1]-A[1])*u[0]-(p[0]-A[0])*u[1],en:s=>[A[0]+u[0]*s,A[1]+u[1]*s]};};
  /* de un punto de espera al eje de la pista, por la calle dibujada */
  function conector(p,R){let m=null;
    for(const t of TAXI){const P=t.pts.map(met);for(let i=1;i<P.length;i++){const d=ps(p[0],p[1],...P[i-1],...P[i]);if(d>4||(m&&d>=m.d))continue;
        for(const e of [1,-1]){const o=[p];let j=e>0?i:i-1,q=Math.abs(R.q(p)),ok=false;for(;j>=0&&j<P.length;j+=e){const g=Math.abs(R.q(P[j]));if(g>q+6)break;o.push(P[j]);q=Math.min(q,g);if(g<9){ok=true;break;}}if(ok)m={d,o};}}}
    const o=m?m.o:[p,R.en(R.s(p))];const u=o[o.length-1];o[o.length-1]=R.en(R.s(u));return o;}

  /* ---------- un movimiento completo ---------- */
  let SINX=[],C=null;const REC=new Map();
  const N=i=>met(__plat.red.N[i]),VT=70,DES=95; /* m/s al tocar y s de aproximación que se ven */
  const lleva=(o,d)=>{try{return INGR.de(d,o.cat||'C',new Set()).some(x=>x.n===0||x.ya);}catch(e){return false;}};
  /* calle hacia atrás desde un punto, en el sentido u: por dónde se empuja */
  function atras(n,u,m){const {E,V}=__plat.red,P=[N(n)];let d=0,w=u,k=n;const ya=new Set([n]);
    while(d<m){let b=null;for(const i of V[k]){const e=E[i],c=-(e.u[0]*w[0]+e.u[1]*w[1]);if(c>.75&&(!b||c>b.c)&&!ya.has(e.t))b={c,e};}if(!b)break;k=b.e.t;ya.add(k);w=b.e.u.map(x=>-x);d+=b.e.l/SC;P.unshift(N(k));}
    if(d<m)P.unshift([P[0][0]-w[0]*(m-d),P[0][1]-w[1]*(m-d)]);return P;}
  /* tan atrás como se pueda sin que la cola llegue a un edificio */
  let EDI=null;
  const enEdi=(x,y)=>{if(!EDI)EDI=BLDG.filter(b=>b.pts&&b.pts.length>2).map(b=>b.pts.map(met)).concat(window.__ent?[__ent.t1,__ent.t2].map(P=>P.map(p=>[p[0]+7000/SC,p[1]+4300/SC])):[]);return EDI.some(P=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;});};
  const limpio=(x,y,h,q)=>{const c=Math.cos(h),e=Math.sin(h);return[[-q.L/2-3,0],[-q.L/2,q.B*.18],[-q.L/2,-q.B*.18],[-q.L*.15,q.B/2+2],[-q.L*.15,-q.B/2-2],[0,0]].every(([a,b])=>!enEdi(x+c*a-e*b,y+e*a+c*b));};
  function libre(f,q,L=[]){for(const m of [...L,72,62,54,46,40,34,...(q.B<37?[27,21,16,11,7]:[])]){if(L.length&&m>L[0])continue;const A=f(m);if(limpio(A[0][0],A[0][1],Math.atan2(A[1][1]-A[0][1],A[1][0]-A[0][0]),q))return A;}return null;}
  function saca(o,x,q){ /* empuje y, si toca, halado hasta el spot: devuelve la salida y la calle que sigue */
    const {E,V,ent,spot}=__plat.red,s=SITIO(o.psn,q),r=x.r,u=E[r.t[0]].u,e=ent[o.psn],n0=E[r.t[0]].f;let A=null,sig=[],hala=0;
    if(NUE[o.psn]){ /* se empuja hacia el fondo del carril y sale por la C */
      const L=carril(o.psn),y=NUE[o.psn][0],ad=n0===e?null:M.camino(V[e],z=>z.t===n0,'N'+n0,null);
      if(o.psn==='68'){A=[AIP(1429,775),AIP(1429,835),AIP(1429,852.5)];sig=[AIP(1429,835),AIP(1420,842),AIP(1410,847),AIP(1398,848.7),AIP(1340,848.7)];}
      else{A=[AIP(1429,Math.max(684+q.L*.12,y-62)),AIP(1429,y)];sig=L.slice(0,-1).reverse();}
      sig=[...sig,N(e),...(ad?ad.t.map(i=>N(E[i].t)):[])];hala=largo(sig).pop();}
    else if(x.s&&n0!==e){
      const ad=M.camino(V[e].filter(i=>E[i].u[0]*u[0]+E[i].u[1]*u[1]>.2),z=>z.t===n0,'n'+n0,null);
      const at=M.camino(V[n0].filter(i=>E[i].u[0]*u[0]+E[i].u[1]*u[1]>.2),z=>z.t===e,'n'+e,null);
      if(at&&(!ad||at.m<=ad.m)&&at.m<420){const Z=limpia([...atras(n0,u,70).slice(0,-1),N(n0),...at.t.map(i=>N(E[i].t))]),c=largo(Z),T=c[c.length-1];A=libre(m=>{const g=T-m;return[en(Z,c,g),...Z.filter((_,i)=>c[i]>g+1)];},q,[Math.max(70,at.m)]);}
      else if(ad&&ad.m<420){A=libre(m=>atras(e,E[ad.t[0]].u,m),q);sig=[...ad.t.map(i=>N(E[i].t))];hala=ad.m;}}
    if(!A&&!(x.s&&n0!==e&&hala)){A=libre(m=>atras(e,u,m),q);if(A&&n0!==e){sig=[N(n0)];hala=hip(N(n0)[0]-N(e)[0],N(n0)[1]-N(e)[1]);}}
    if(!A){ /* en la esquina no hay campo para la cola: sale derecho hacia atrás y el tractor lo hala girando hacia la calle */
      const h=[Math.cos(s.h),Math.sin(s.h)],p=N(e),u0=(s.x-p[0])*h[0]+(s.y-p[1])*h[1],b=u0+(q.B>45?40:28),B=[s.x-h[0]*b,s.y-h[1]*b],X=[s.x-h[0]*u0,s.y-h[1]*u0],Z=[X[0]+u[0]*32,X[1]+u[1]*32],K=arrastra([B,[s.x,s.y]].flatMap((p,i,a)=>i?[p]:Array.from({length:30},(_,k)=>[p[0]+(a[1][0]-p[0])*k/30,p[1]+(a[1][1]-p[1])*k/30])),q,s.h,s.h);
      K.reverse();return{K,A:[B,...curva(B,h,Z,u,.6),[Z[0]+u[0]*14,Z[1]+u[1]*14]],sig:[],hala:50,s};}
    /* entrada al revés: arranca en la punta de atrás, ya alineado con la calle */
    const h0=Math.atan2(A[1][1]-A[0][1],A[1][0]-A[0][0]),K=arrastra(entraA(A,s),q,h0,s.h);K[K.length-1]=[s.x,s.y,s.h];K.reverse();
    return{K,A:suave(A),sig,hala,s};}
  const NUD=.5144,PRU=[9*3600,21*3600]; /* a qué hora sale el avión hacia el recinto de motores (supuesto) */
  function recorre(o,x,w){ /* con hora 0 = toca la pista (llegada) o empieza a moverse */
    const q=dim(o.mod,o.cat),rem=o.k==='T'&&(C.tr==='rem'||!!o.pm),jal=o.k==='L'&&lleva(o,o.psn),k=[o.k,o.psn,o.dest||'',w||'',q.k,x.s,x.x||'',x.r.t.length,x.r.t[0],x.r.t[x.r.t.length-1],Math.round(x.r.m),rem,jal].join('|');
    let T=REC.get(k);if(T)return T;const vr=C.v*NUD,vt=C.vt*NUD,rp=x.r.pts.map(met);
    if(o.k==='L'){
      const R=rw(w),s=SITIO(o.psn,q),con=conector(rp[0],R).reverse(),sx=R.s(con[0]),a=Math.max(500,sx-lim(Math.abs(con.length>1?R.q(con[1]):90)*1.2,45,130));
      const Q=entraA([R.en(a),...con,...rp.slice(1),...(carril(o.psn)||[])],s),P=limpia([R.en(0),...Q]),K=arrastra(P,q,R.h,s.h);
      T={x:[],y:[],h:[],z:[],p:[],f:[],v:[]};
      for(let i=0;i<=DES;i++){const d=(DES-i)*VT,p=R.en(-d);T.x.push(p[0]);T.y.push(p[1]);T.h.push(R.h);T.z.push(d*Math.tan(3*rad)+15);T.p.push(2.6);T.f.push(0);T.v.push(VT);}
      T.tp=DES;const cv=curvaV(K,vr),TD=330,cu=largo(K),L=cu[cu.length-1],fr=lim((VT*VT-vr*vr)/2/Math.max(300,a-TD-80),.7,2.2),lj=L-(jal?lim(L*.4,60,150):0),n0=T.x.length;
      anda(T,jal?K.filter((_,i)=>cu[i]<=lj):K,{v0:VT,v1:0,ac:.5,fr,vm:(z,l,i)=>z<a-60?(z<TD?VT:Math.sqrt(Math.max(vr*vr,VT*VT-2*fr*(z-TD)))):Math.min(cv(z,l,i),L-z<45?2.2:99),fase:z=>z<sx+40?'pista':L-z<70&&!jal?'entra':'rueda'});
      for(let i=n0;i<T.x.length;i++){const z=R.s([T.x[i],T.y[i]]);if(z>TD||T.v[i]<40)break;T.z[i]=Math.max(0,15*(1-z/TD)**1.6);T.p[i]=2.6+2.2*(z/TD);}
      for(let i=n0;i<T.x.length&&T.p[i-1]>0;i++)if(!T.z[i])T.p[i]=Math.max(0,T.p[i-1]-.7);
      T.lib=T.x.findIndex((_,i)=>i>n0&&Math.abs(R.q([T.x[i],T.y[i]]))>75)-DES;
      if(jal){quieto(T,150,'remolque');const J=K.filter((_,i)=>cu[i]>=lj-2.1);J[0]=[T.x[T.x.length-1],T.y[T.y.length-1],T.h[T.h.length-1]];anda(T,J,{v0:0,v1:0,ac:.15,fr:.2,vm:()=>1.6,fase:'remolque'});}
    }else{
      const G1=o.psn==='G1',S1=G1?(()=>{const s=SITIO('G1',q),K=[];for(let i=0;i<=17;i++)K.push([s.x+Math.cos(s.h)*i*2,s.y+Math.sin(s.h)*i*2,s.h]);return{K,A:null,sig:[],hala:0,s};})():saca(o,x,q),s=S1.s;T=nueva([s.x,s.y,s.h],'empuje');
      anda(T,S1.K,{v0:0,v1:0,ac:.12,fr:.15,vm:(z,l)=>Math.min(1.5,.5+z*.03),fase:G1?rem?'remolque':'rueda':'empuje'});
      T.emp=T.x.length-1;const u=T.x.length-1,ini=[T.x[u],T.y[u],T.h[u]],nz=[ini[0],ini[1]];
      let post=rp;if(S1.hala>8||(S1.sig.length&&S1.hala)){
        const P=suave([nz,...S1.A.slice(1),...S1.sig]);
        const K=arrastra(P,q,ini[2]);anda(T,K,{v0:0,v1:0,ac:.15,fr:.2,vm:()=>rem?vt:1.9,fase:rem?'remolque':'hala'});}
      const f=T.x.length-1,p1=[T.x[f],T.y[f],T.h[f]],n1=[p1[0],p1[1]],dl=[Math.cos(p1[2]),Math.sin(p1[2])];
      quieto(T,G1?1:rem?25:Math.max(60,C.emp*60-(T.x.length-1)),G1&&rem?'remolque':'spot');T.sale=T.x.length-1;
      /* la calle que queda por delante de la nariz */
      const c=largo(rp);let j=0;while(j<rp.length-1&&((rp[j][0]-n1[0])*dl[0]+(rp[j][1]-n1[1])*dl[1]<6&&c[j]<140))j++;const R1=[n1,...rp.slice(j)];
      if(o.k==='T'){const d=SITIO(o.dest,q),P=o.dest==='G1'&&window.__ent?entraGRE(R1,d):entraA([...R1,...(carril(o.dest)||[])],d),K=arrastra(P,q,p1[2],d.h),cv=curvaV(K,rem?vt:vr);anda(T,K,{v0:0,v1:0,ac:rem?.18:.4,fr:rem?.25:.5,vm:(z,l,i)=>Math.min(cv(z,l,i),l-z<45?1.7:99),fase:(z,l)=>rem?'remolque':l-z<70?'entra':'rueda'});}
      else{
        const R=rw(w),R2=suave(R1),cr=largo(R2),R3=R2.filter((_,i)=>cr[i]<=cr[cr.length-1]-q.nariz-2),K=arrastra(R3.length>1?R3:R2.slice(0,2),q,p1[2]);anda(T,K,{v0:0,v1:0,ac:.4,fr:.5,vm:curvaV(K,vr),fase:'rueda'});
        T.esp=T.x.length-1;const g=T.esp,p2=[T.x[g],T.y[g],T.h[g]],n2=[p2[0],p2[1]],con=conector(rp[rp.length-1],R),e=con[con.length-1],pre=con[con.length-2]||n2;
        const l=hip(e[0]-pre[0],e[1]-pre[1])||1,dc=[(e[0]-pre[0])/l,(e[1]-pre[1])/l],an=Math.acos(lim(dc[0]*R.u[0]+dc[1]*R.u[1],-1,1)),t=lim(38*Math.tan(an/2),10,65),se=R.s(e),A=limpia([n2,...con.slice(0,-1)]),B=R.en(se+t),ult=A[A.length-1],hq=[e[0]-dc[0]*Math.min(t,l*.9),e[1]-dc[1]*Math.min(t,l*.9)];
        const P=limpia([...suave([...A,hq],6),...curva(hq,dc,B,R.u,.55),R.en(se+t+30)]);const K2=arrastra(P,q,p2[2],R.h);
        anda(T,K2,{v0:0,v1:0,ac:.4,fr:.5,vm:curvaV(K2,6),fase:'alinea'});quieto(T,6,'alinea');
        T.roll=T.x.length-1;let p=[T.x[T.roll],T.y[T.roll]],s0=R.s(p),v=0,d=0,z=0,cl=0,pi=0;const vr2=q.L>50?80:73,ac=q.L>50?1.75:2.05;
        for(let i=0;i<115;i++){v=Math.min(v<vr2?v+ac:v+.6,95);d+=v;if(v>=vr2)pi=Math.min(13,pi+2.6);if(pi>7)cl=Math.min(13,cl+2.2);z+=cl;const b=R.en(s0+d);T.x.push(b[0]);T.y.push(b[1]);T.h.push(R.h);T.z.push(z);T.p.push(z>120?Math.max(9,pi-2):pi);T.f.push(z>2?10:1);T.v.push(v);if(z>5&&!T.aire)T.aire=T.x.length-1;}
      }}
    sella(T);T.q=q;T.k=k;T.est=new Map();
    /* por qué calle va en cada segundo */
    const {E}=__plat.red,rf=x.r.t.map(i=>[...N(E[i].f),...N(E[i].t),E[i].ref]);T.ref=new Array(T.n+1).fill('');let j=0;
    for(let i=0;i<=T.n;i++){if(![IF.rueda,IF.remolque,IF.cola,IF.entra].includes(T.f[i]))continue;const X=T.x[i]+Math.cos(T.h[i])*q.nariz,Y=T.y[i]+Math.sin(T.h[i])*q.nariz;let m=null;for(let g=j;g<Math.min(rf.length,j+14);g++){const d=ps(X,Y,...rf[g]);if(!m||d<m.d-.3)m={d,g};}if(m){j=m.g;if(m.d<30)T.ref[i]=rf[m.g][4]||'';}}
    T.caja=[Math.min(...T.x),Math.min(...T.y),Math.max(...T.x),Math.max(...T.y)];
    REC.set(k,T);return T;}

  /* ---------- la programación ---------- */
  /* v = {T, t0, w}: recorrido T que arranca en t0 y espera w segundos antes de entrar a la pista */
  const idx=(v,t)=>{let i=t-v.t0;if(v.w&&i>v.T.esp)i=i<v.T.esp+v.w?v.T.esp:i-v.w;return lim(i,0,v.T.n);};
  const fin=v=>v.t0+v.T.n+(v.w||0);
  const CU=v=>v.T.cu||(v.T.cu=new Array(v.T.n+1));
  const cuer=(v,i)=>{const c=CU(v);return c[i]||(c[i]=cuerpo(v.T.q,v.T.x[i],v.T.y[i],v.T.h[i]));};
  /* cuándo este recorrido le pasa por encima a un avión parqueado en `s` */
  /* por dónde pasa cada tramo de 32 segundos: se salta de una vez lo que queda lejos */
  const trozos=T=>{if(T.tro)return T.tro;const o=new Float64Array(((T.n>>5)+1)*4);for(let q=0;q*32<=T.n;q++){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=q*32;i<=T.n&&i<q*32+32;i++){if(T.z[i]>25)continue;a=Math.min(a,T.x[i]);b=Math.min(b,T.y[i]);c=Math.max(c,T.x[i]);d=Math.max(d,T.y[i]);}o.set([a,b,c,d],q*4);}return T.tro=o;};
  function toca(T,s){const k=s.id+s.q.k;let r=T.est.get(k);if(r!==undefined)return r;r=null;const D=T.q.r+s.q.r+1;
    if(s.x>T.caja[0]-D&&s.x<T.caja[2]+D&&s.y>T.caja[1]-D&&s.y<T.caja[3]+D){const v={T},Q=trozos(T);for(let i=0;i<=T.n;i++){if(!(i&31)){const q=(i>>5)*4;if(s.x<Q[q]-D||s.x>Q[q+2]+D||s.y<Q[q+1]-D||s.y>Q[q+3]+D){i+=31;continue;}}if(T.z[i]>25)continue;const a=T.x[i]-s.x,b=T.y[i]-s.y;if(a*a+b*b>D*D)continue;if(sepa(cuer(v,i),s.c)<QUI){if(!r)r=[i,i];r[1]=i;}}}
    T.est.set(k,r);return r;}
  /* de segundo del recorrido a hora del día */
  const hora=(v,i,fi)=>v.t0+i+(v.w&&(i>v.T.esp||(fi&&i===v.T.esp))?v.w:0);
  function cruza(a,b){ /* primera hora en que dos en movimiento quedan muy cerca */
    const t0=Math.max(a.t0,b.t0),t1=Math.min(fin(a),fin(b));if(t0>t1)return null;const MOV=mov(a.T.q,b.T.q),D=a.T.q.r+b.T.q.r+MOV,DF=D+75;
    if(a.T.caja[0]-DF>b.T.caja[2]||b.T.caja[0]-DF>a.T.caja[2]||a.T.caja[1]-DF>b.T.caja[3]||b.T.caja[1]-DF>a.T.caja[3])return null;
    for(let t=t0;t<=t1;){const i=Math.round(idx(a,t)),j=Math.round(idx(b,t)),x=a.T.x[i]-b.T.x[j],y=a.T.y[i]-b.T.y[j],d=hip(x,y);
      if(d>DF||Math.abs(a.T.z[i]-b.T.z[j])>25){t+=Math.max(DT,Math.floor((d-DF)/170));continue;}
      if(a.T.v[i]>1&&b.T.v[j]>1&&a.T.f[i]===IF.rueda&&b.T.f[j]===IF.rueda&&Math.cos(a.T.h[i]-b.T.h[j])>.8){const c=Math.cos(a.T.h[i]),e=Math.sin(a.T.h[i]),k=-(x*c+y*e),l=Math.abs(y*c-x*e);/* k>0: b va adelante */
        if(l<12){const q=(k>0?b:a).T.q;if(Math.abs(k)-(a.T.q.L+b.T.q.L)/2<FILA(q))return{t,x:a.T.x[i],y:a.T.y[i]};}}
      if(d>D){t+=DT;continue;}
      if(sepa(cuer(a,i),cuer(b,j))<MOV)return{t,x:a.T.x[i],y:a.T.y[i]};t+=DT;}
    return null;}

  async function arma(O,ESTS,c,h){ /* h: {rutas,pistasDe,cede,falla} */
    C=c;SIT.clear();REC.clear();BLO=null;EDI=null;for(const k in BAS)delete BAS[k];
    /* zona de motores (v157): al hangar G2 y al recinto G1 no entran vuelos de itinerario. Los que la asignación mandaba a pernoctar
       allá se reubican, y un avión de mantenimiento (supuesto) sale del hangar, prueba motores en el recinto y vuelve. Con un día real
       se respeta lo que se vio: solo hay prueba si las dos están libres */
    const real=c.src==='real',ZM=e=>e.psn==='G1'||e.psn==='G2',MUDA=new Set();
    if(window.__ent&&P.G1&&P.G2&&!(real&&ESTS.some(ZM))&&!O.some(o=>o.mia&&(/^G[12]$/.test(o.psn)||/^G[12]$/.test(o.dest||'')))){
      for(const e of ESTS)if(ZM(e))MUDA.add(e);
      /* v159: el avión de mantenimiento sale del hangar por G6 (regla «MOVE» de G2): lo que pernocta ahí pasa a otra PSN, si hay */
      for(const e of ESTS)if(!real&&e.psn==='G6')MUDA.add(e);
      const E0=[{psn:'G2',modelo:'320',cat:'C',vuelo:'AV mantenimiento',cs:'AV',pm:1}],N=[];
      for(const h of PRU){const a={...E0[0],psn:'G1'},b={...E0[0]},d=E0[E0.length-1];N.push({k:'T',psn:'G2',dest:'G1',t:h,v:'AV prueba de motores',cat:'C',mod:'320',pm:1,desde:d,est:a},{k:'T',psn:'G1',dest:'G2',t:h+3300,v:'AV prueba de motores',cat:'C',mod:'320',pm:1,desde:a,est:b});E0.push(a,b);}
      O=[...O,...N].sort((a,b)=>a.t-b.t);ESTS=[...ESTS,...E0];}
    const EST=new Map(),PS={},HECHO=[],PIS={},SALE=new Map(),SIN=[];let IGN=0;
    for(const e of ESTS){const q=dim(e.modelo,e.cat),s=SITIO(e.psn,q),z={e,s,psn:e.psn,a:e.__a||0,b:Infinity,o:null};EST.set(e,z);(PS[e.psn]=PS[e.psn]||[]).push(z);}
    for(const o of O){const z=EST.get(o.k==='T'?o.desde:o.est);if(o.k!=='L'&&z){z.o=o;}const y=EST.get(o.est);if(y&&(o.k==='L'||o.k==='T')){y.a=Infinity;y.l=o;}}
    /* si en su PSN no cabe con los vecinos que ya hay, el avión que llega va a la PSN libre más cercana que lo admita */
    const MOVI=[];
    function reubica(o,z){
      const q=z.s.q,b0=base(o.psn),fin1=z.o?z.o.t+1800:Infinity,ini=o.t-300;if(o.probo===undefined)o.probo=new Set([o.psn]);if(o.probo.size>24||/^G/.test(o.psn))return false;
      const L=M.LISTA.filter(i=>!o.probo.has(i)&&!/^G/.test(i)&&/^E/.test(i)===/^E/.test(o.psn)&&psnVa(i,o.cat||'C',o.mod,esCarga({cs:o.v,vuelo:o.v}))).map(i=>[hip(base(i).x-b0.x,base(i).y-b0.y),i]).sort((a,b)=>a[0]-b[0]);
      for(const [,i] of L){const s=SITIO(i,q);let ok=!choca2(s);
        for(const id in PS){if(!ok)break;for(const y of PS[id]){if(y===z)continue;const a=y.a===Infinity?(y.l&&!y.l.nada?y.l.t:Infinity):y.a,b=y.b<Infinity?y.b:y.o?y.o.t+1500:Infinity;if(a>=fin1||b<=ini)continue;if(id===i||(hip(y.s.x-s.x,y.s.y-s.y)<q.r+y.s.q.r&&sepa(y.s.c,s.c)<3)){ok=false;break;}}}
        if(!ok)continue;const de=o.de0||o.psn;PS[z.psn]=PS[z.psn].filter(y=>y!==z);z.psn=i;z.s=s;(PS[i]=PS[i]||[]).push(z);o.probo.add(i);o.de0=de;o.psn=i;if(z.o)z.o.psn=i;return true;}
      return false;}
    for(const e of MUDA){const z=EST.get(e),q=z.s.q,b0=base('62'),ini=z.l?z.l.t-300:-1,fin1=z.o?z.o.t+1800:Infinity;let bien=null;
      const L=M.LISTA.filter(i=>!/^G/.test(i)&&psnVa(i,e.cat||'C',e.modelo,e.z==='carga')).map(i=>[hip(base(i).x-b0.x,base(i).y-b0.y)+(/^E/.test(i)?9e3:0),i]).concat(['G3','G4','G5','G7','G8','G9'].filter(i=>P[i]&&M.cabe(i,e.cat||'C')).map((i,n)=>[2e4+n,i])).sort((a,b)=>a[0]-b[0]);
      for(const [,i] of L){const s=SITIO(i,q);let ok=!choca2(s);for(const id in PS){if(!ok)break;for(const y of PS[id]){if(y===z)continue;const a=y.a===Infinity?(y.l?y.l.t:Infinity):y.a,b=y.o?y.o.t+1500:Infinity;if(a>=fin1||b<=ini)continue;if(id===i||(hip(y.s.x-s.x,y.s.y-s.y)<q.r+y.s.q.r&&sepa(y.s.c,s.c)<3)){ok=false;break;}}}if(ok){bien={i,s};break;}}
      if(!bien&&z.psn==='G6')continue;PS[z.psn]=PS[z.psn].filter(y=>y!==z);if(!bien){z.a=Infinity;for(const o of [z.l,z.o])if(o){o.nada=1;SIN.push(o);}continue;}
      const de=z.psn;z.psn=bien.i;z.s=bien.s;(PS[bien.i]=PS[bien.i]||[]).push(z);for(const o of [z.l,z.o])if(o){o.de0=o.de0||de;o.psn=bien.i;}}
    const cola=O.filter(o=>!o.nada).map(o=>({o,k:o.t+(o.k==='L'?-60:0),n:0})),sube=()=>cola.sort((a,b)=>b.k-a.k);sube();
    const mete=x=>{let a=0,b=cola.length;while(a<b){const m=(a+b)>>1;if(cola[m].k>x.k)a=m+1;else b=m;}cola.splice(a,0,x);};
    const pistaLibre=(w,a,b,tp)=>{for(const p of PIS[w]||[])if((a<p.b&&p.a<b)||Math.abs(p.tp-tp)<C.sep)return p;return null;};
    let nT=0;
    while(cola.length){
      if(!(await h.cede()))return null;
      const it=cola.pop(),o=it.o,mia=EST.get(o.k==='T'?o.desde:o.est),dst=EST.get(o.est);
      if(o.k!=='L'&&mia&&mia.a===Infinity){ /* su llegada no se ha programado todavía */
        if(it.n++<200){it.k=Math.max(it.k,mia.l.kk||mia.l.t)+30;mete(it);continue;}SIN.push(o);continue;}
      const t0=Math.max(o.t,o.k!=='L'&&mia&&mia.a>0?mia.a+1500:0,h.ahora||0);
      const ops=(o.k==='T'?[''] :h.pistasDe(o,t0)).flatMap(w=>h.rutas(o,w).map(x=>({w,x})));let mejor=null,espera=null;
      for(const p of ops){let T;try{T=recorre(o,p.x,p.w);}catch(e){console.error('recorrido',o.k,o.psn,e);continue;}
        let d=0,por=null,ig=null;const TOP=o.k==='S'?14400:3000;it.log=it.log||[];
        for(let n=0;n<400;n++){
          if(mejor&&d+T.n>=mejor.c)break;
          const v={T,t0:t0+d-(o.k==='L'?T.tp:0),w:0,o},malo=(q,f)=>{por=por||f;d+=Math.max(6,Math.ceil(q));};
          /* pista */
          if(o.k==='L'){const tp=v.t0+T.tp,x=pistaLibre(p.w,tp-25,tp+T.lib,tp);if(x){malo(Math.max(x.b-(tp-25),x.tp+C.sep-tp)+1,null);continue;}}
          else if(o.k==='S'){let k=0;for(let g=0;g<20;g++){const a=v.t0+T.esp+k,x=pistaLibre(p.w,a,v.t0+T.aire+k+8,v.t0+T.roll+k);if(!x)break;k+=Math.ceil(Math.max(x.b-a,x.tp+C.sep-(v.t0+T.roll+k)))+1;}
            if(k>150){d+=k-60;continue;}v.w=k;}
          /* parqueados */
          let mal=0;
          for(const id in PS){for(const z of PS[id]){if(z===mia||(ig&&ig.has(z)))continue;const r=toca(T,z.s);if(!r)continue;
              if(z===dst){continue;}
              const a=hora(v,r[0]),b=hora(v,r[1],1)+4;if(z.a>=b||z.b<=a)continue;
              if(z.a===Infinity)continue;
              if(d>TOP){it.log.push(p.w+' parqueado '+(por?por.o.k+por.o.psn+' '+por.o.v:''));mal=3;break;}if(z.b===Infinity){if(z.o&&!z.o.hecho&&z.o!==o){if(!espera||z.o.t<espera.t)espera=z.o;mal=2;break;}it.log.push(p.w+' '+z.psn+' ocupada sin salida');mal=3;break;} /* v158: antes se pasaba por encima; ahora ese vuelo no se simula */
              it.log.push(z.psn+'·'+Math.round(z.b-a));malo(z.b-a+3,{o:z.o||o,x:z.s.x,y:z.s.y,tipo:'spot'});mal=1;break;}if(mal)break;}
          if(mal>1||d>TOP)break;if(mal)continue;
          /* donde queda parqueado: que nadie de los ya programados pase después por ahí */
          if(o.k!=='S'){const t1=fin(v),s=dst?dst.s:SITIO(o.k==='T'?o.dest:o.psn,T.q);let m=0;for(const y of HECHO){if(fin(y)<t1)continue;const r=toca(y.T,s);if(r&&hora(y,r[1],1)+4>t1&&!(y.o.k!=='L'&&(y.o.k==='T'?y.o.desde:y.o.est)===o.est)){m=hora(y,r[1],1)+5-t1;por=por||{o:y.o,x:s.x,y:s.y,tipo:'spot'};break;}}if(m>0){d+=Math.max(6,Math.ceil(m));continue;}}
          /* los que se mueven */
          let x=null,cu=null;for(let i=HECHO.length-1;i>=0;i--){const y=HECHO[i];if(fin(y)<v.t0)continue;x=cruza(v,y);if(x){cu=y;break;}}
          if(x){malo(d<120?6:15,{o:cu.o,x:x.x,y:x.y,tipo:'cruce'});if(d>TOP){it.log.push(p.w+' '+p.x.s+' con '+cu.o.k+cu.o.psn+' '+cu.o.v+' '+Math.round(v.t0)+' vs '+Math.round(cu.t0));break;}continue;}
          mejor={c:d+T.n+(v.w||0)+(ig?600*ig.size:0),v,p,d,por,ig};break;}
      }
      if(o.k==='L'&&dst&&(!mejor||mejor.ig)&&!(espera&&!mejor&&it.n<12)&&reubica(o,dst)){it.n=0;mete(it);continue;}
      if(!mejor){
        if(espera&&it.n++<60){it.k=Math.max(it.k,(espera.kk||espera.t))+1;o.kk=it.k;mete(it);continue;}
        o.nada=1;SIN.push(o);o.log=(it.log||[]).join('; ')+' ops'+ops.length+(espera?' espera '+espera.k+espera.psn:'');o.hecho=1;if(mia&&o.k!=='L')mia.b=Infinity;else if(dst)dst.a=Infinity;continue;}
      const {v,p,d,por,ig}=mejor;v.o=o;HECHO.push(v);o.hecho=1;if(ig)IGN+=ig.size;
      o.tr=v;o.rwy=p.w;o.x=p.x;o.d=Math.max(0,v.t0+(o.k==='L'?v.T.tp:0)-o.t);o.pr=por;
      if(o.k==='L'){o.tp=v.t0+v.T.tp;(PIS[p.w]=PIS[p.w]||[]).push({a:o.tp-25,b:o.tp+v.T.lib,tp:o.tp});o.t0=o.tp;}
      else{if(mia)mia.b=v.t0;o.t0=v.t0;if(o.k==='S'){o.tp=v.t0+v.T.roll+v.w;(PIS[p.w]=PIS[p.w]||[]).push({a:v.t0+v.T.esp+v.w,b:v.t0+v.T.aire+v.w+8,tp:o.tp});}}
      if(o.k!=='S'&&dst)dst.a=fin(v);o.t1=fin(v);nT++;
    }
    /* estancias cuyo avión nunca llegó: no se dibujan */
    const est=[...EST.values()].filter(z=>z.a<z.b&&z.a<Infinity);
    SINX=SIN;return{ops:O.filter(o=>o.tr),mov:O.filter(o=>o.tr&&o.k==='L'&&o.de0).length,est,sin:SIN,ign:IGN};}

  /* ---------- dónde está ---------- */
  function pose(o,t){const v=o.tr,f=idx(v,t),i=Math.floor(f),j=Math.min(v.T.n,i+1),g=f-i,T=v.T,m=k=>T[k][i]+(T[k][j]-T[k][i])*g;
    const cola=v.w&&t-v.t0>T.esp&&t-v.t0<T.esp+v.w;
    return{x:m('x')*SC,y:m('y')*SC,h:T.h[i]+gira(T.h[i],T.h[j])*g,alt:m('z'),pitch:m('p'),vel:cola?0:m('v'),fase:cola?'cola':FA[T.f[i]],ref:T.ref[i]};}
  /* calles por las que pasa, con hora de entrada y salida */
  function calles(o){const v=o.tr,T=v.T,z=[];for(let i=0;i<=T.n;i++){const r=T.ref[i];if(!r)continue;const t=hora(v,i,1),u=z[z.length-1];if(u&&u.r===r&&t-u.b<6)u.b=t;else z.push({r,a:t,b:t});}return z.filter(q=>q.b-q.a>1);}
  return{MART,martillo,carril,hora,cuer,get SIN(){return SINX;},recorre,toca,arma,pose,calles,SITIO,dim,cuerpo,sepa,idx,fin,IF,DES,sitioDe:(id,mod,cat)=>SITIO(id,dim(mod,cat)),lleva};
})();
