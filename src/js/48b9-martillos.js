/* ===================== v171: MARTILLOS Y MEDIDAS DE CADA AVIÓN =====================
   Salió de 48c: dónde está pintado el eje y la barra de cada PSN y dónde para la rueda de nariz de cada modelo.
   Lo usan la Simulación 3D (48c), Tiempo real (52b3) y Restricciones (57), para que los aviones queden en el mismo sitio en las dos. */
if(PAGINA==='sim'||PAGINA==='vivo'||PAGINA==='restr')window.__mart=(function(){
  const rad=Math.PI/180,hip=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c);
  /* ---------- martillos (v158) ---------- */
  /* pintura real de cada PSN, leída en la foto aérea de 2025 (data/martillos.json, tools/pintura/):
     [x, y (metros), rumbo de entrada, número (m adelante), cuadro de entrada, martillos [[m adelante, aviones], …]].
     En el rótulo, | separa renglones; vacío = no se alcanzaba a leer o lo tapaba un avión. */
  const MART=PINTADO; /* v186: se incrusta en 04-reglas.js, que también lo usa */
  /* cómo aparece cada modelo en los rótulos, del nombre más preciso al más general */
  const MODT={'318':'A318 A31X A319','319':'A319 A31X A318 A320','31N':'A319 A31X A318 A320','320':'A320 A20N A32X','32N':'A20N A320 A32X','321':'A321 A32X','32Q':'A321 A32X','732':'B732 B737 B73X','733':'B733 B737 B73X','73F':'B733 B737 B73X','73G':'B737 B73X','73H':'B738 B73X B737','73W':'B737 B73X','73C':'B733 B737 B73X','73Y':'B733 B737 B73X','734':'B734 B737 B73X','735':'B733 B737 B73X','32A':'A320 A20N A32X','32B':'A321 A32X','32C':'A318 A31X A319','32D':'A319 A31X A318 A320','7M8':'B38M B738 B73X B737','7M9':'B39M B739 B73X B738',
    '752':'B752 B757 B75X','75F':'B752 B757 B75X','762':'B762 B767','763':'B763 B767','764':'B764 B767 B763','772':'B772 B777','77F':'B772 B777','77W':'B77W B773 B777','77X':'B772 B777','788':'B788 B787','789':'B789 B787','781':'B78X B787 B789','332':'A332 A330','333':'A333 A330','33X':'A332 A330','351':'A35K A359','359':'A359','342':'A342','343':'A343 A342','345':'A345 A343','346':'A346',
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

  /* ---------- silueta y separación (v155; v186: aquí, porque también las usa Restricciones) ---------- */
  const cuerpo=(q,x,y,h)=>{const c=Math.cos(h),s=Math.sin(h);return q.s.map(v=>[x+c*v[0]-s*v[1],y+s*v[0]+c*v[1],x+c*v[2]-s*v[3],y+s*v[2]+c*v[3],v[4]]);};
  const ps=(px,py,a,b,c,d)=>{const x=c-a,y=d-b,q=x*x+y*y;let t=q?((px-a)*x+(py-b)*y)/q:0;t=t<0?0:t>1?1:t;return hip(px-a-x*t,py-b-y*t);};
  function sepa(A,B){let m=1e9;for(const p of A)for(const q of B){
      const o=(a,b,c,d,e,f)=>(c-a)*(f-b)-(d-b)*(e-a);let d;
      if(o(p[0],p[1],p[2],p[3],q[0],q[1])*o(p[0],p[1],p[2],p[3],q[2],q[3])<0&&o(q[0],q[1],q[2],q[3],p[0],p[1])*o(q[0],q[1],q[2],q[3],p[2],p[3])<0)d=0;
      else d=Math.min(ps(p[0],p[1],q[0],q[1],q[2],q[3]),ps(p[2],p[3],q[0],q[1],q[2],q[3]),ps(q[0],q[1],p[0],p[1],p[2],p[3]),ps(q[2],q[3],p[0],p[1],p[2],p[3]));
      d-=p[4]+q[4];if(d<m)m=d;}return m;}
  return{MART,martillo,dim,cuerpo,ps,sepa};
})();
