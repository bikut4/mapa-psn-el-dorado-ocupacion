/* ===================== v165: LO QUE CARGA EL USUARIO, EN TODAS LAS SECCIONES =====================
   Los vuelos cargados con «📂 Cargar archivos» (54-cargar.js) quedan en PERVUE (22-periodo.js) y `cgMezcla(F)` los
   suma a la operación real (semrFilas, 42-semana-real.js): de ahí los toman la línea del tiempo, Tiempo real, Plataforma,
   la simulación 3D y la terminal.  El archivo manda; el robot solo completa lo que no trae (PSN, tipo y qué avión es):
   - el mismo vuelo en los dos lados queda una sola vez, con los datos del archivo;
   - si el archivo trae el día completo (60 % o más de lo que tiene el robot en esas horas), lo que solo tenía el robot sale.
   CG (clave psn_v165_carga): {on, ts, dia: día que se muestra primero, dias:{AAAA-MM-DD:{A,D,T}}}. */
const CGK='psn_v165_carga';
var CG={on:0,ts:0,dia:'',dias:{}};
try{const x=JSON.parse(localStorage.getItem(CGK)||'null');if(x&&x.dias)CG=x;}catch(e){}
const cgUsa=()=>!!(CG.on&&PERVUE&&PERVUE.length);
const cgDia=()=>cgUsa()?CG.dia:'';
const cgKV=v=>{const x=TBL.vuelo(v);return x?x.al+x.n:salhVuelo(v);};
const cgHora=f=>f.k==='A'?(f.ld||f.ti):f.k==='D'?(f.tk||f.to):f.tt;
/* una rotación en una sola fila son una llegada y una salida del mismo avión */
function cgParte(L){
  const o=[];let n=0;
  for(const r0 of L){const r=perFilaVieja(r0);if(!r)continue;
    const b={f:r.f,z:r.z,ar:1};if(r.m)b.m=r.m;
    if(r.k==='T'){o.push(Object.assign({},r,{ar:1}));continue;}
    const mat=r.mat||(r.k==='R'?'~'+(++n):''),A=r.k!=='D'&&r.ti,D=r.k!=='A'&&r.to; /* ~n: enlace interno cuando no hay matrícula */
    if(A){const x=Object.assign({},b,{k:'A',f:perISO(r.ti),vin:r.vin||r.v||'',ti:r.ti,mat});if(r.ld)x.ld=r.ld;const p=r.pi||r.psn;if(p){x.psn=p;x.arp=1;}if(r.k==='A'&&r.p)x.p=r.p;o.push(x);}
    if(D){const x=Object.assign({},b,{k:'D',f:perISO(r.to),v:r.v||r.vin||'',to:r.to,mat});if(r.k==='D'&&r.vin)x.vin=r.vin;if(r.tk)x.tk=r.tk;if(r.psn){x.psn=r.psn;x.arp=1;}if(r.p)x.p=r.p;o.push(x);}}
  return o;}
function cgMezcla(F){
  if(!cgUsa())return F;
  const N=cgParte(PERVUE),I=new Map(),fuera=new Set(),hex=new Map(),H=3600;
  for(const f of F)if(f.k==='A'||f.k==='D'){const k=f.k+cgKV(f.k==='A'?f.vin:f.v);(I.get(k)||I.set(k,[]).get(k)).push(f);}
  for(const x of N){if(x.k==='T')continue;
    let q=null,d=4*H;for(const f of I.get(x.k+cgKV(x.k==='A'?x.vin:x.v))||[]){if(fuera.has(f))continue;const y=Math.abs(cgHora(f)-cgHora(x));if(y<d){d=y;q=f;}}
    if(!q)continue;fuera.add(q);x.rb=q;
    if(q.mat&&x.mat)hex.set(x.mat,q.mat);}
  /* el robot conoce cada avión por su código de radio: con él quedan unidas las filas del archivo y las suyas */
  for(const x of N){if(x.mat&&hex.has(x.mat))x.mat=hex.get(x.mat);
    const q=x.rb;delete x.rb;if(!q)continue;
    if(!x.mat)x.mat=q.mat;if(!x.psn&&q.psn)x.psn=q.psn;if(!x.m&&q.m)x.m=q.m;if(!x.p&&q.p)x.p=q.p;if(q.sigue)x.sigue=q.sigue;
    if(!q.esp&&!x.ld&&q.ld&&q.ld<=x.ti)x.ld=q.ld;if(!q.esp&&!x.tk&&q.tk&&q.tk>=x.to)x.tk=q.tk;}
  /* días que el archivo trae completos */
  const g={},de=(f)=>f.k+perISO(cgHora(f));
  for(const x of N)if(x.k!=='T'){const t=cgHora(x),k=de(x),y=g[k]=g[k]||{n:0,a:t,b:t,r:[]};y.n++;y.a=Math.min(y.a,t);y.b=Math.max(y.b,t);}
  for(const f of F){const y=(f.k==='A'||f.k==='D')&&g[de(f)],t=y&&cgHora(f);if(y&&t>=y.a-1800&&t<=y.b+1800)y.r.push(f);}
  for(const k in g)if(g[k].n>=.6*g[k].r.length)g[k].r.forEach(f=>fuera.add(f));
  return F.filter(f=>!fuera.has(f)).concat(N);
}
/* días de los archivos con su cantidad de movimientos, junto a los del robot */
function cgDias(L){
  if(!cgUsa())return L;const o=new Map(L.map(x=>[x.d,x]));
  for(const d in CG.dias){const n=(CG.dias[d].A||0)+(CG.dias[d].D||0),x=o.get(d);if(n)o.set(d,{d,n:Math.max(n,x?x.n:0),ar:1});}
  return[...o.values()].sort((a,b)=>a.d<b.d?-1:1);}
