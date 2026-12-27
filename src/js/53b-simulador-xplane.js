/* ===================== v154: ENLACE CON X-PLANE 12 (sección #simXp de simulacion/) =====================
   La página no puede hablarle directo a X-Plane: habla con `puente_xplane.py` (src/xplane/, se descarga aquí), que corre
   en el computador del usuario en 127.0.0.1:8087 y solo atiende a la página publicada.
   - Poner el avión: X-Plane 12.4 (interfaz web v3) con latitud, longitud y rumbo de NUESTRA PSN; no depende de los
     nombres que use el escenario.
   - Tráfico: `guion()` toma una hora de `__sim.aviones(t)` y el puente la reproduce con su propio reloj, porque con
     X-Plane en pantalla completa el navegador se duerme. Los dibuja el complemento XPPlanes.
   - Tu avión: llega 2 veces por segundo; `analiza()` lo compara con la ruta, los NOTAM, los límites y los vecinos.
   - Escenario: `apt()` lee el bloque SKBO de un apt.dat (filas 1300 y 1301 = puestos, 1202 = calles) y lo compara.
     El oficial viene incluido en `data/xplane_skbo.json`. `PUE` = PSN que coinciden: ahí se parquea en el puesto de X-Plane. */
if(PAGINA==='sim')window.__simXp=(function(){
  const V=__platVarias,M=__plat.motor,RG=window.__plReg,SI=__sim,PU='http://127.0.0.1:8087',KX='psn_v154_xp';
  const movil=matchMedia('(pointer:coarse)').matches&&matchMedia('(max-width:899px)').matches;
  const AF={ruta:'Aircraft/Laminar Research/Boeing 737-800/b738.acf',mot:true,clima:true};try{Object.assign(AF,JSON.parse(localStorage.getItem(KX)||'{}'));}catch(e){}
  const guarda=()=>{try{localStorage.setItem(KX,JSON.stringify(AF));}catch(e){}};
  let CON=false,ES=null,FAL=0,AVS=null,VUE=null,DON='',ESC=null,PUE=new Map(),OCU1=false,rel=0;
  const sec=document.createElement('details');sec.className='pl-sec';sec.id='simXp';sec.innerHTML='<summary>🎮 Volarlo en X-Plane</summary><div id="xpC"></div><div id="xpAv" aria-live="polite"></div><div id="xpEsc"></div>';
  $('plmMias').before(sec);
  const inf=document.createElement('details');inf.className='pl-sec';inf.id='simInf';$('plmCfg').after(inf);
  inf.innerHTML=`<summary>📚 Qué hay en X-Plane</summary><ul class="xp-l">
    <li><b>El Dorado ya viene incluido.</b> En la galería oficial de escenarios la versión recomendada de SKBO es la 104453, de noviembre de 2024: edificios en 3D, puestos de parqueo, calles de rodaje y control de tierra. La hacen voluntarios, así que puede no coincidir con lo de hoy. <a href="https://gateway.x-plane.com/airports/SKBO/show" target="_blank" rel="noopener">Verla ↗</a></li>
    <li><b>Interfaz web local</b> (12.1.1 o más nuevo; para poner un avión en un lugar, 12.4). Es la que usa el puente. <a href="https://developer.x-plane.com/article/x-plane-web-api/" target="_blank" rel="noopener">Documentación ↗</a></li>
    <li><b>Tráfico externo:</b> X-Plane admite hasta 63 aviones en su pantalla anticolisión; dibujarlos lo hace un complemento. Aquí se usa <a href="https://github.com/TwinFan/XPPlanes" target="_blank" rel="noopener">XPPlanes ↗</a>, gratuito.</li>
    <li><b>Archivo del aeropuerto (apt.dat):</b> pistas, puestos y calles en texto. De ahí sale la comparación de «Volarlo en X-Plane». <a href="https://developer.x-plane.com/article/airport-data-apt-dat-12-00-file-format-specification" target="_blank" rel="noopener">Formato ↗</a></li>
    <li><b>Clima real y hora:</b> el vuelo empieza a la hora de esta simulación y, si quieres, con el clima real que baja X-Plane.</li>
    <li>X-Plane es un producto aparte y con licencia propia; esta página no lo trae.</li></ul>`;

  const va=async(ruta,d)=>{
    const o={method:d?'POST':'GET',cache:'no-store'};if(d){o.body=JSON.stringify(d);o.headers={'Content-Type':'application/json'};}
    const r=await fetch(PU+ruta,o),j=await r.json();if(!r.ok)throw Object.assign(new Error(j.error||'Error '+r.status),{puente:1});return j;};
  const dice=e=>toast(e.puente?e.message:'El puente no respondió. Mira que su ventana siga abierta.',true);

  /* ---------- tipos y aerolíneas como los pide X-Plane ---------- */
  const TI={};for(const k in PER_OACI)if(!TI[PER_OACI[k]])TI[PER_OACI[k]]=k;Object.assign(TI,{'73F':'B733','75F':'B752','77F':'B77L','74H':'B748','74N':'B748','74U':'B744','74Y':'B744','33X':'A332','73W':'B739','32B':'A321','32A':'A320','ABY':'A306','CN1':'C208','CN2':'C208'});
  const tipo=a=>(a.mod&&(TI[a.mod]||(/^[A-Z]\w{3}$/.test(a.mod)?a.mod:'')))||{A:'C172',B:'AT76',C:'A320',D:'B763',E:'B788',F:'B748'}[a.cat]||'A320';
  const AE={LA:'LAN',JA:'JAT',AV:'AVA'};for(const k in ICAO2IATA)if(!AE[ICAO2IATA[k]])AE[ICAO2IATA[k]]=k;
  const aero=v=>{const s=String(v||'').toUpperCase(),m=/^([A-Z]{3})\d/.exec(s);return m?m[1]:AE[s.split(' ')[0]]||'';};

  /* una hora de aviones, con puntos cada 2 s mientras se mueven y solo dos mientras están quietos */
  async function guion(t0,dur,sin){
    const R=new Map();let c=performance.now();
    for(let s=0;s<=dur;s+=2){
      for(const a of SI.aviones(Math.min(86399,t0+s))){if(a.id===sin)continue;
        let r=R.get(a.id);if(!r)R.set(a.id,r={cs:(a.v||a.psn||'').replace(/\s+/g,' ').trim(),al:aero(a.v),tipo:tipo(a),q:[]});
        const [la,lo]=SI.ll(...corre(a.x,a.y,a.park?{id:a.psn,w:1}:a.o&&a.alt<1?SI.junto(a.o,a.x,a.y):null));let h=SI.rumboV(a.h);const u=r.q[r.q.length-1];
        if(u&&!a.park){const g=((h-u[4]+540)%360)-180,m=26;if(Math.abs(g)>m&&s-u[0]<=2)h=(u[4]+Math.sign(g)*m+360)%360;} /* sin giros de golpe */
        const p=[s,+la.toFixed(6),+lo.toFixed(6),a.alt>.5?Math.round((SI.ELEV+a.alt)*3.28084):null,+h.toFixed(1),+(a.pitch||0).toFixed(1)],w=r.q[r.q.length-2],ig=(x,y)=>x[1]===y[1]&&x[2]===y[2]&&x[4]===y[4]&&x[3]===y[3];
        if(u&&w&&ig(u,p)&&ig(w,p))u[0]=s;else r.q.push(p);}
      if(performance.now()-c>25){await new Promise(r=>setTimeout(r,0));c=performance.now();}}
    return{base:t0,dur,aviones:[...R.values()]};}

  /* X-Plane parquea unos metros más cerca de la terminal que el mapa: junto a la PSN se pasa de un punto al otro */
  const corre=(x,y,c,s=1)=>{const p=c&&PUE.get(c.id);return p?[x+p.dx*c.w*s,y+p.dy*c.w*s]:[x,y];};
  function delEsc(x,y){let m=null;for(const [id,p] of PUE){const g=GEO.pos[id],d=Math.hypot(g.x+p.dx-x,g.y+p.dy-y)/SC;if(d<45&&(!m||d<m.d))m={id,d,w:Math.min(1,(45-d)/30)};}return corre(x,y,m,-1);}

  /* ---------- poner el avión ---------- */
  const FI=8*1852,VF=77; /* m hasta la pista y m/s en final */
  function lugar(q){ /* q: 'psn:45' | 'fin:14L' | 'op' */
    const o=q==='op'?V.sel:null;
    if(o&&o.k!=='L')return{psn:o.psn,o,t:Math.max(0,o.t0-60)};
    const w=o?o.rwy:q.startsWith('fin:')?q.slice(4):'';if(w)return{rwy:w,o,t:o?Math.max(0,o.tp-FI/VF):V.T};
    return q.startsWith('psn:')?{psn:q.slice(4),o:null,t:V.T}:null;}
  function pedido(L){
    let r;
    if(L.psn){const a=SI.parqueo(L.psn),p=PUE.get(L.psn),[lat,lon]=SI.ll(...corre(a.x,a.y,{id:L.psn,w:1}));r={lat,lon,rumbo:p?p.rumbo:SI.rumboV(a.h)%360,motores:AF.mot};}
    else{const A=GEO.rw[L.rwy],B=GEO.rw[{'14L':'32R','32R':'14L','14R':'32L','32L':'14R'}[L.rwy]],l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l],[lat,lon]=SI.ll(A[0]-u[0]*FI*SC,A[1]-u[1]*FI*SC);
      r={lat,lon,rumbo:SI.rumboV(Math.atan2(u[1],u[0]))%360,alt:SI.ELEV+15+FI*Math.tan(3*Math.PI/180),vel:VF,motores:true};}
    const d=new Date((V.real||RG.hoyB())*1000-18e6),dia=Math.floor((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,1))/864e5);
    return{...r,ruta:AF.ruta,clima:AF.clima,dia,hora:Math.min(23.999,L.t/3600)};}
  async function vuela(){
    const L=lugar(DON||(V.sel?'op':''));if(!L){toast('Elige dónde empiezas.',true);return;}
    ocupa('X-Plane está cargando tu vuelo. Puede tardar un minuto…');
    try{const tr=ES&&ES.trafico.on;await va('/vuelo',pedido(L));VUE=L;V.va(L.t);if(tr)await trafico();toast('Listo: tu avión está '+(L.psn?'en la PSN '+L.psn:'en final para la '+L.rwy)+'.');SI.elige({id:'yo'});}
    catch(e){dice(e);}ocupa('');}
  async function trafico(){
    const t0=V.T,dur=Math.min(3600,86399-t0);ocupa('Preparando los vuelos de la próxima hora…');
    try{const g=await guion(t0,dur,VUE&&VUE.o?SI.idDe(VUE.o):null),r=await va('/trafico',g);V.cambia('x',1);toast(`Enviados ${r.n} aviones para la próxima ${dur>3500?'hora':'media hora o menos'}.`);}catch(e){dice(e);}ocupa('');}
  const ocupa=t=>{OCU1=t;pinta();};

  /* ---------- tu avión contra la operación ---------- */
  const seg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;let t=q?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)/SC;};
  function analiza(y){
    const o=[],p=[y.x,y.y],di=(t,m)=>o.push([t,m]),{N,E}=__plat.red,cat=y.cat,L=SI.lista.filter(a=>!a.yo&&a.id!==y.sin),CE=SI.cerradas(L);
    if(y.alt>15){
      let b=null;for(const w in GEO.rw){const A=GEO.rw[w],B=GEO.rw[{'14L':'32R','32R':'14L','14R':'32L','32L':'14R'}[w]],l=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l],s=-((p[0]-A[0])*u[0]+(p[1]-A[1])*u[1])/SC,q=((p[0]-A[0])*-u[1]+(p[1]-A[1])*u[0])/SC;
        if(s>0&&s<30000&&Math.abs(q)<s*.2+200&&Math.cos(y.h-Math.atan2(u[1],u[0]))>.7&&(!b||Math.abs(q)<Math.abs(b.q)))b={w,s,q};}
      if(!b){di('Estás en vuelo.','');return o;}
      const e=y.alt-(15+b.s*Math.tan(3*Math.PI/180)),pi=Math.round(Math.abs(e)*3.28084/10)*10;
      di(`En final para la ${b.w}, a ${(b.s/1852).toFixed(1).replace('.',',')} millas.`,'');
      if(RG.aHora(V.T,()=>RG.pistaNo(b.w)))di(`La pista ${b.w} está cerrada por NOTAM a esta hora.`,'mal');
      di(Math.abs(e)<Math.max(15,b.s*.009)?'Vas en la senda de 3 grados.':`Vas ${pi} pies por ${e>0?'encima':'debajo'} de la senda de 3 grados.`,Math.abs(e)<Math.max(15,b.s*.009)?'ok':'ojo');
      if(Math.abs(b.q)>Math.max(40,b.s*.03))di(`Estás ${Math.round(Math.abs(b.q)/10)*10} m a la ${b.q>0?'derecha':'izquierda'} del eje.`,'ojo');
      return o;}
    let ps=null;for(const id of M.LISTA){const g=GEO.pos[id],d=Math.hypot(g.x-p[0],g.y-p[1])/SC;if(!ps||d<ps.d)ps={id,d};}
    let ca=null;for(let i=0;i<E.length;i+=2){const d=seg(p,N[E[i].f],N[E[i].t]);if(E[i].ref&&(!ca||d<ca.d))ca={u:i>>1,ref:E[i].ref,d};}
    const pi=[['14L','32R'],['14R','32L']].find(([a,b])=>seg(p,GEO.rw[a],GEO.rw[b])<35);
    if(ps&&ps.d<25){di(`Estás en la PSN ${ps.id}.`,'');
      if(!M.cabe(ps.id,cat))di(`La PSN ${ps.id} admite hasta categoría ${P[ps.id].max} y tu avión es ${cat}.`,'mal');
      if(CE.has(ps.id))di(`La PSN ${ps.id} está cerrada porque hay avión en la ${CE.get(ps.id).join(' y la ')}.`,'mal');
      const oc=L.find(a=>a.park&&a.psn===ps.id);if(oc)di(`A esta hora la ocupa ${oc.v||'otro avión'}.`,'mal');
      RG.aHora(V.T,()=>RG.X.psn.filter(x=>x.ref===ps.id&&x.efecto==='cerrada')).forEach(x=>di(`PSN cerrada por NOTAM ${x.num}.`,'mal'));}
    else if(pi)di(`Estás en la pista ${pi.join('/')}.`,'');
    else if(ca&&ca.d<30){di(`Vas por la calle ${ca.ref}.`,'');
      for(const r of RG.aHora(V.T,()=>RG.ctx(cat,false,[]).m.get(ca.u)||[]))di(RG.frase(r),'mal');}
    else di('Estás fuera de las calles de rodaje.','ojo');
    const r=VUE&&VUE.o&&VUE.o.x.r;
    if(r&&!(ps&&ps.d<25)&&!pi){let m=null;for(let i=1;i<r.pts.length;i++){const d=seg(p,r.pts[i-1],r.pts[i]);if(!m||d<m.d-.5)m={d,i:i-1};}
      if(m.d>45){const e=VUE.o.x.emp;if(!e||!e.pts.some((q,i)=>i&&seg(p,e.pts[i-1],q)<45))di(`Estás a ${Math.round(m.d/10)*10} m de tu ruta: ${VUE.o.z.map(z=>z.r).filter((x,i,a)=>x!==a[i-1]).join(' · ')}.`,'mal');}
      else{let d=0;for(let i=m.i+1;i<r.t.length;i++){const x=E[r.t[i]];if(x.ref&&x.ref!==E[r.t[m.i]].ref){di(`Vas en tu ruta. Sigue la calle ${x.ref} en ${Math.max(10,Math.round(Math.hypot(N[x.f][0]-p[0],N[x.f][1]-p[1])/SC/10)*10)} m.`,'ok');d=1;break;}}if(!d)di('Vas en tu ruta, en el último tramo.','ok');}}
    let v=null;for(const a of L)if(!(a.alt>30)){const d=Math.hypot(a.x-p[0],a.y-p[1])/SC;if(!v||d<v.d)v={a,d};}
    if(v&&y.vel>2&&v.d<120)di(`${v.a.v||'Un avión'} está a ${Math.round(v.d)} m.`,v.d<60?'mal':'ojo');
    return o;}
  const VACIO='<p class="pl-vacio">X-Plane está abierto, pero todavía no hay un vuelo cargado.</p>';
  function recibe(){
    const a=ES&&ES.avion;let h='';
    if(a&&isFinite(a.lat)&&isFinite(a.lon)){const [x,y]=delEsc(...SI.deLL(a.lat,a.lon));
      if(Math.hypot(x-7000,y-4300)/SC<60000){const mod=perModelo(a.tipo||'')||null,cat=catOf(mod)||'C';
        const q={id:'yo',yo:1,x,y,alt:a.agl>3?a.agl:0,h:(a.rumbo-90)*Math.PI/180,pitch:a.cab||0,cat,mod:catOf(mod)?mod:null,v:'Tú',vel:(a.vel||0)*1.94384,psn:'',sin:VUE&&VUE.o?SI.idDe(VUE.o):null};
        SI.yo=q;h='<div class="pl-sub">Tu avión</div><ul class="xp-an">'+analiza(q).map(([t,m])=>`<li class="${m}">${m==='mal'?'⛔ ':m==='ojo'?'⚠️ ':m==='ok'?'✓ ':''}${esc(t)}</li>`).join('')+'</ul>';}
      else{SI.yo=null;h='<p class="pl-vacio">Tu avión está en otro aeropuerto. Elige dónde empezar y toca «Ponerme ahí».</p>';}}
    else{SI.yo=null;if(CON&&ES&&ES.xp.ok)h=VACIO;}
    if($('xpAv').__h!==h){$('xpAv').__h=h;$('xpAv').innerHTML=h;}}
  async function late(){
    clearTimeout(rel);if(!CON)return;const yo=ES;
    try{ES=await va('/estado');FAL=0;const T=ES.trafico;
      if(T.on&&T.t!=null&&T.t<86399){if(Math.abs(V.T-T.t)>2)V.va(T.t);if(!V.juega&&!document.hidden)V.anda();}}
    catch(e){if(++FAL>3){ES=null;}}
    if(!yo!==!ES||(ES&&yo&&(yo.xp.ok!==ES.xp.ok||yo.trafico.on!==ES.trafico.on)))pinta();
    if(ES&&ES.xp.ok&&!AVS){AVS=[];va('/aviones').then(l=>{AVS=l;if(l.length&&!l.some(a=>a.ruta===AF.ruta)){const b=l.find(a=>/737|A3[23]/i.test(a.nombre))||l[0];AF.ruta=b.ruta;}pinta();}).catch(()=>{});}
    recibe();rel=setTimeout(late,ES?500:2000);}

  /* ---------- escenario de X-Plane contra nuestras posiciones ---------- */
  function apt(txt){
    const L=txt.split(/\r?\n/);let i=L.findIndex(l=>/^1\s+\S+\s+\S+\s+\S+\s+SKBO\b/.test(l));if(i<0)return null;
    const o={nombre:L[i].trim().split(/\s+/).slice(5).join(' '),ram:[],calles:new Set(),pis:[]};
    for(i++;i<L.length;i++){const p=L[i].trim().split(/\s+/);if(/^(1|16|17|99)$/.test(p[0]))break;
      if(p[0]==='1300')o.ram.push({lat:+p[1],lon:+p[2],rumbo:+p[3],tipo:p[4],n:p.slice(6).join(' ')});
      else if(p[0]==='1301'&&o.ram.length)o.ram[o.ram.length-1].cat=p[1];
      else if(p[0]==='1202'){if(p[4]!=='runway'&&/^[A-Z]\d{0,2}$/.test(p[5]||''))o.calles.add(p[5]);}else if(p[0]==='100')o.pis.push(p[8]+'/'+p[17]);}
    o.ram=o.ram.filter(r=>isFinite(r.lat)&&isFinite(r.lon));return o;}
  /* mismo nombre de PSN (sin «Gate» ni ceros). Que el punto quede más adelante o más atrás sobre la línea de parqueo es normal; de lado, no */
  function compara(o){
    const nom=n=>String(n||'').trim().split(/\s+/).pop().toUpperCase().replace(/^0+/,''),R=o.ram.map(r=>{const [x,y]=SI.deLL(r.lat,r.lon);return{...r,x,y,id:nom(r.n)};});
    return M.LISTA.map(id=>{const g=GEO.pos[id],h=SI.parqueo(id).h;let m=null;for(const r of R)if(r.id===id){const d=Math.hypot(r.x-g.x,r.y-g.y)/SC;if(!m||d<m.d)m={r,d};}
      if(!m)return{id,d:Infinity,r:null,e:'no'};
      const dx=m.r.x-g.x,dy=m.r.y-g.y,ade=(dx*Math.cos(h)+dy*Math.sin(h))/SC,lado=Math.abs(dy*Math.cos(h)-dx*Math.sin(h))/SC,giro=Math.abs((m.r.rumbo-SI.rumboV(h)+900)%360-180);
      return{id,d:m.d,r:m.r,dx,dy,ade,lado,giro,e:lado<=10&&ade>-10&&ade<45&&giro<=25?'ok':'cor'};});}
  function usaEsc(o,de,of){const c=compara(o);ESC={o,de,c,of};PUE=new Map(c.filter(x=>x.e==='ok').map(x=>[x.id,{dx:x.dx,dy:x.dy,rumbo:+((x.r.rumbo+360)%360).toFixed(1)}]));pintaEsc();}
  function ponEsc(txt,de){const o=apt(txt);if(!o){toast('En ese archivo no está SKBO.',true);return;}usaEsc(o,esc(de));}
  function pintaEsc(){
    const {o,c,de}=ESC,n=e=>c.filter(x=>x.e===e),l=e=>n(e).map(x=>x.id).join(', '),mias=new Set(__plat.red.E.map(e=>e.ref).filter(r=>/^[A-Z]\d{0,2}$/.test(r||''))),
      or=(a,b)=>a[0].localeCompare(b[0])||(+a.slice(1)||0)-(+b.slice(1)||0),fA=[...mias].filter(x=>!o.calles.has(x)).sort(or),fM=[...o.calles].filter(x=>!mias.has(x)).sort(or);
    $('xpEsc').innerHTML=`<div class="pl-sub">El Dorado de X-Plane contra el mapa</div><p class="xp-p">${de}: ${o.ram.length} puestos y pistas ${esc(o.pis.join(' y '))}.</p>
        <ul class="xp-an"><li class="ok">✓ <b>${n('ok').length}</b> de ${c.length} PSN coinciden en número, línea y rumbo.</li>${n('cor').length?`<li class="ojo">⚠️ <b>${n('cor').length}</b> tienen el número, pero están corridas o giradas: ${l('cor')}.</li>`:''}${n('no').length?`<li class="mal">⛔ <b>${n('no').length}</b> no existen allá: ${l('no')}.</li>`:''}${fA.length?`<li class="ojo">⚠️ Calles que allá no aparecen con su nombre: ${fA.join(', ')}.</li>`:''}${fM.length?`<li class="ojo">⚠️ Calles que solo están allá: ${esc(fM.join(', '))}.</li>`:''}</ul>
        <button class="pl-b" data-x="csv">⬇ Descargar la comparación (CSV)</button><small class="lp-note">Donde coincide, tu avión y los demás se parquean en el puesto de X-Plane. En las otras se usan nuestras coordenadas, y el piso o el puente pueden verse distintos.</small>`;}
  function csv(){const f=[['PSN','Categoría máxima','Puesto en X-Plane','Categoría en X-Plane','Adelante o atrás (m)','De lado (m)','Diferencia de rumbo (°)','Resultado'],...ESC.c.map(x=>[x.id,P[x.id].max,x.r?x.r.n:'',x.r&&x.r.cat||'',...(x.r?[x.ade,x.lado,x.giro].map(Math.round):['','','']),{ok:'Coincide',cor:'Corrida o girada',no:'No existe'}[x.e]])];
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+f.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""').replace(/^(?!-?\d+$)[=+@-]/,"'$&")+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='skbo_xplane_contra_mapa.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}

  /* ---------- panel ---------- */
  const PASOS=`<ol class="xp-l"><li>Instala Python desde <a href="https://www.python.org/downloads/" target="_blank" rel="noopener">python.org ↗</a>, si no lo tienes.</li>
    <li><a href="puente_xplane.py" download="puente_xplane.py"><b>⬇ Descarga el puente</b></a>, guárdalo y ábrelo con doble clic. Deja esa ventana abierta.</li>
    <li>Abre X-Plane 12.4 o más nuevo y carga cualquier vuelo.</li>
    <li>Para ver los demás aviones dentro de X-Plane, instala también <a href="https://github.com/TwinFan/XPPlanes/releases" target="_blank" rel="noopener">XPPlanes ↗</a> con sus modelos de avión (<a href="https://twinfan.gitbook.io/livetraffic/setup/installation" target="_blank" rel="noopener">cómo se ponen ↗</a>).</li></ol>`;
  function pinta(){
    const f=document.activeElement;if(f&&f.tagName==='SELECT'&&sec.contains(f)&&!OCU1)return;
    let h='';const arch='<label class="pl-b xp-f">📂 Comparar un apt.dat<input type="file" id="xpFile" accept=".dat,.txt" hidden></label>';
    if(movil)h='<p class="pl-vacio">Esto se usa desde el computador donde está X-Plane, en Chrome o Edge.</p>';
    else if(!/^http/.test(location.protocol))h='<p class="pl-vacio">Para conectarte, abre esta sección desde la <a href="https://bikut4.github.io/mapa-psn-el-dorado-ocupacion/simulacion/">página publicada</a>, no desde el archivo suelto.</p>'+arch;
    else if(!CON||!ES)h=(CON?'<div class="pl-aviso">Buscando el puente… Revisa que su ventana esté abierta y, si el navegador pregunta por acceso a tu red local, toca <b>Permitir</b>.</div>':'')+PASOS+`<button class="pl-b xp-pri" data-x="${CON?'suelta':'conecta'}">${CON?'Dejar de buscar':'🔌 Conectar con X-Plane'}</button>`+arch;
    else{
      const x=ES.xp,s=V.sel,v3=!x.api.length||x.api.includes('v3');
      h=`<p class="xp-est ${x.ok?'ok':''}">${x.ok?'🟢 Conectado a X-Plane '+esc(x.version):'🟠 El puente está abierto, pero X-Plane no responde. Ábrelo.'}</p>`;
      if(x.ok){
        const D=DON||(s?'op':''),op=(v,t)=>`<option value="${v}"${v===D?' selected':''}>${t}</option>`;
        h+=(v3?'':'<div class="pl-aviso">Tu versión de X-Plane muestra tu avión aquí, pero para ponerlo desde la página hace falta la 12.4.</div>')
          +`<label class="pl-sel">Avión<select id="xpAcf">${(AVS&&AVS.length?AVS:[{ruta:AF.ruta,nombre:'Boeing 737-800'}]).map(a=>`<option value="${esc(a.ruta)}"${a.ruta===AF.ruta?' selected':''}>${esc(a.nombre)}</option>`).join('')}</select></label>
          <label class="pl-sel">Dónde empiezas<select id="xpDon"><option value="">Elige…</option>${s?op('op','El vuelo elegido: '+esc(s.v||V.deA(s))+(s.k==='L'?', en final':', en la PSN '+s.psn)):''}<optgroup label="En final, a 8 millas">${Object.keys(GEO.rw).map(w=>op('fin:'+w,'Pista '+w)).join('')}</optgroup><optgroup label="En una PSN">${M.LISTA.map(i=>op('psn:'+i,'PSN '+i)).join('')}</optgroup></select></label>
          <label class="nt-chk"><input type="checkbox" data-op="mot"${AF.mot?' checked':''}> Con los motores encendidos</label><label class="nt-chk"><input type="checkbox" data-op="clima"${AF.clima?' checked':''}> Con el clima real</label>
          <button class="pl-b xp-pri" data-x="vuela"${v3&&!OCU1?'':' disabled'}>✈️ Ponerme ahí</button><small class="lp-note">Reemplaza el vuelo que tengas abierto en X-Plane.</small>
          <button class="pl-b" data-x="${ES.trafico.on?'para':'trafico'}"${OCU1?' disabled':''}>${ES.trafico.on?'⏹ Quitar los demás aviones':'📡 Enviar los demás aviones'}</button>
          <small class="lp-note">${ES.xpplanes===false?'⚠️ No veo XPPlanes en tu X-Plane: sin él, los demás aviones no se dibujan. ':''}Va la próxima hora de esta simulación, a velocidad real. Dentro de X-Plane salen unos 5 segundos después.</small>
          <button class="pl-b" data-x="esc">🧭 Comparar el escenario que tengo instalado</button>`;}
      h+='<button class="pl-b" data-x="suelta">Desconectar</button>';}
    if(OCU1)h=`<div class="pl-aviso" role="status">⏳ ${OCU1}</div>`+h;
    if($('xpC').__h!==h){$('xpC').__h=h;$('xpC').innerHTML=h;}}
  sec.addEventListener('click',async e=>{const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;
    if(x==='conecta'){CON=true;FAL=0;pinta();late();}
    else if(x==='suelta'){if(ES&&ES.trafico.on)va('/parar',{}).catch(()=>{});CON=false;ES=null;VUE=null;AVS=null;clearTimeout(rel);recibe();pinta();}
    else if(x==='vuela')vuela();else if(x==='trafico')trafico();
    else if(x==='para'){try{await va('/parar',{});V.para();}catch(q){dice(q);}}
    else if(x==='esc'){ocupa('Leyendo el escenario de X-Plane…');try{const r=await va('/escenario');ponEsc(r.texto,r.paquete);}catch(q){dice(q);}ocupa('');}
    else if(x==='csv')csv();});
  sec.addEventListener('change',e=>{const t=e.target;
    if(t.id==='xpAcf'){AF.ruta=t.value;guarda();}else if(t.id==='xpDon')DON=t.value;else if(t.dataset.op){AF[t.dataset.op]=t.checked;guarda();}
    else if(t.id==='xpFile'&&t.files[0]){const f=t.files[0];f.text().then(x=>ponEsc(x,f.name)).catch(()=>toast('Ese archivo es muy grande para el navegador. Usa «Comparar el escenario» con el puente.',true));t.value='';}
    if(t.tagName==='SELECT')t.blur();});
  sec.addEventListener('toggle',()=>{if(sec.open)pinta();});
  let ul=null;setInterval(()=>{if(sec.open&&V.sel!==ul){ul=V.sel;if(DON==='op')DON='';pinta();}},700); /* el vuelo elegido cambia la lista */
  /* el escenario recomendado de la galería viene incluido (tools/xplane_skbo.py); el que lea el puente o abras tú lo reemplaza */
  const XPO=/*@xplane_skbo@*/;
  usaEsc({ram:XPO.ram.map(r=>({n:r[0],lat:r[1],lon:r[2],rumbo:r[3],cat:r[4]})),calles:new Set(XPO.calles),pis:XPO.pis},`<a href="https://gateway.x-plane.com/airports/SKBO/show" target="_blank" rel="noopener">Escenario oficial ${XPO.pack} ↗</a>, hecho por ${esc(XPO.autor)}, del ${XPO.fecha.split('-').reverse().join('/')}`);
  pinta();
  return{puestos:()=>PUE,get esc(){return ESC;},guion,lugar,pedido,apt,compara,analiza,ponEsc,get estado(){return ES;},set vuelo(x){VUE=x;}};
})();
