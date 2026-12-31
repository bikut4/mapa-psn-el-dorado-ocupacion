/* ===================== v132: RESTRICCIONES DE CALLES DE RODAJE Y SPOTS (Plataforma, pestaña «🚧 Límites») =====================
   Las publicadas están en data/plataforma_reglas.json, cada una con su fuente (f), fecha y apartado (ap).
   Tipos (k):
   - calle: hasta qué categoría (max) admite la calle c, o su tramo e = [desde, hasta]. max '' = para nadie.
            duro = no se puede pasar; sin duro se evita y, si no hay otro camino, pasa remolcado.
   - spot:  hasta qué categoría admite el spot; max '' = cerrado.
   - uso:   mientras se usa el spot s quedan suspendidos los spots vs, las PSN vp y la calle vc (tramo ve).
   - ocupa: lo mismo mientras la PSN p está ocupada; dm = desde qué categoría pesa; rem = solo obliga a remolcar.
   - par:   las PSN de p no pueden empujar a la vez.   - rem: entra (e) o sale (s) con remolque.   - nota: solo avisa.
   Los cambios del usuario van en psn_v132_plreg {off:[id], ed:{id:regla}, mias:[regla]} y viajan con la copia (CKEYS). */
if(EN_PLAT)window.__plReg=(function(){
  const DAT=INGR.DAT; /* v135: los datos los incrusta 19b-ingreso-remolcado.js */
  const K='psn_v132_plreg',FU=DAT.fuentes,CT=['A','B','C','D','E','F'];
  let U={off:[],ed:{},mias:[]},VER=1,RED=null,LISTA=[],TR=new Map();
  try{const s=JSON.parse(localStorage.getItem(K)||'{}');if(Array.isArray(s.off))U.off=s.off;if(s.ed&&typeof s.ed==='object')U.ed=s.ed;if(Array.isArray(s.mias))U.mias=s.mias;}catch(e){}
  const olvidaAct=()=>{NADA.act=null;for(const x of CJ.values())x.act=null;};
  const guarda=()=>{VER++;olvidaAct();TR=new Map();try{localStorage.setItem(K,JSON.stringify(U));__touch();}catch(e){toast('No se pudo guardar en este navegador.',true);}};
  /* v134: orden de las fuentes: 0 NOTAM vigente, 1 AIP, 2 Plan Operativo de 2019. Lo que agrega el usuario se aplica siempre, marcado como supuesto */
  /* v142: el día y la hora que se miran (sin elegir = ahora) y si los NOTAM cuentan. No se guarda: al abrir siempre van activos.
     Un día se parte en franjas (cambia un NOTAM = otra franja) y cada una tiene su conjunto `X`:
     {id, not: reglas, pis: pistas cerradas, psn: PSN con NOTAM, act, ced}. CUR es el que se está usando. */
  const BOG=18000,VN={on:true,dia:null,min:null},NADA={id:0,not:[],pis:[],psn:[]},CJ=new Map();
  let CUR=NADA,FR=[],FRK=null;
  const hoyB=()=>Math.floor((Date.now()/1000-BOG)/86400)*86400+BOG;
  const mom=()=>{const n=Math.floor(Date.now()/1000);return VN.dia==null&&VN.min==null?n:(VN.dia==null?hoyB():VN.dia)+60*(VN.min==null?Math.floor((n-hoyB())/60):VN.min);};
  const diaDe=t=>Math.floor((t-BOG)/86400)*86400+BOG;
  const pideN=(q,t,z)=>{try{return NOTAM[q]?NOTAM[q](t,z):[];}catch(e){return [];}};
  /* v185: a los NOTAM se suman los cierres del operador (30b), que cuentan aunque los NOTAM estén desactivados */
  const pideO=(q,t,z)=>{try{return ROPER[q]?ROPER[q](t,z):[];}catch(e){return [];}};
  function conjunto(t,sinN){ /* lo vigente en el momento t */
    const z=t+366*86400,de=(k,q)=>[...(sinN?[]:pideN(k,t,z)),...pideO(k,t,z)].filter(x=>!(x.ini>t)).map(x=>({...x,q,fin:x.fin>=z?0:x.fin})); /* se mira a un año solo para saber hasta cuándo va */
    const l=[...de('calles','c'),...de('spots','s'),...de('pistas','r'),...de('psns','p')];
    const s=JSON.stringify(l.map(x=>[x.num,x.oper,x.texto,x.q,x.ref,x.max,x.tramo,x.fin]));if(CJ.has(s))return CJ.get(s);
    const J=[];for(const x of l.filter(x=>x.q==='c'||x.q==='s')){const y=J.find(w=>w.num===x.num&&w.oper===x.oper&&w.q===x.q&&w.max===x.max&&String(w.tramo)===String(x.tramo));if(y){if(!y.refs.includes(x.ref))y.refs.push(x.ref);}else J.push({...x,refs:[x.ref]});}
    const X={id:CJ.size+1,pis:l.filter(x=>x.q==='r'&&x.efecto==='cerrada'),psn:l.filter(x=>x.q==='p'),not:J.map(x=>{const b=x.oper?{id:`o:${x.oper}:${x.q}`,f:'oper',fn:'Restricciones del operador',n:x.texto,fin:x.fin}:{id:`n:${x.num}:${x.q}${x.refs.join()}`,f:'notam',num:x.num,n:x.texto,fin:x.fin};
      if(x.max==null)return{...b,k:'nota',[x.q]:x.refs};
      const r=x.q==='c'?{...b,k:'calle',c:x.refs,max:x.max}:{...b,k:'spot',s:x.refs,max:x.max};
      if(x.q==='c'&&x.max==='')r.duro=1;if(Array.isArray(x.tramo)&&x.tramo.length===2)r.e=x.tramo.map(z=>/^\d/.test(z)?'PSN '+z:z);return r;})};
    CJ.set(s,X);return X;}
  function leeNotam(){
    const t=mom(),d=diaDe(t),N=window.NOTAM;
    /* un día pasado usa la lista que había ese día, si se guardó */
    if(N&&N.vista&&N.deDia){const v=d<hoyB()?N.deDia(d+86400):null;if(v!==N.viendo)N.vista(v);}
    let T=null;try{T=N&&N.todos?N.todos():null;}catch(e){}
    if(!FRK||FRK[0]!==N||FRK[1]!==T||FRK[2]!==d||FRK[3]!==VN.on||FRK[4]!==MANT_VER){
      const c=new Set([d,d+86400]);for(const q of ['calles','spots','pistas','psns'])for(const x of [...(VN.on?pideN(q,d,d+86400):[]),...pideO(q,d,d+86400)])for(const v of [x.ini,x.fin])if(v>d&&v<d+86400)c.add(v);
      const o=[...c].sort((a,b)=>a-b);FR=[];
      for(let i=1;i<o.length;i++){const X=conjunto(o[i-1],!VN.on),u=FR[FR.length-1];if(u&&u.X===X)u.b=o[i];else FR.push({a:o[i-1],b:o[i],X});}
      FRK=[N,T,d,VN.on,MANT_VER];}
    CUR=franja(t).X;}
  const franja=t=>FR.find(f=>f.a<=t&&t<f.b)||{X:NADA};
  /* hace `fn` con lo vigente en otra franja (X; null = sin NOTAM, solo lo del operador) y vuelve a lo que se está mirando */
  function con(X,fn){const a=CUR;CUR=X||conjunto(mom(),true);try{return fn();}finally{CUR=a;}}
  const aHora=(s,fn)=>con(FR.length?franja(FR[0].a+Math.max(0,Math.min(86399,s))).X:CUR,fn);
  const fDia=t=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',weekday:'short',day:'numeric',month:'short'}).format(new Date(t*1000)).replace(/[.,]/g,'');
  const fHora=t=>new Date((t-BOG)*1000).toISOString().slice(11,16);
  const viva=()=>VN.dia==null&&VN.min==null,cuando=()=>viva()?'ahora':`el ${fDia(mom())} a las ${fHora(mom())}`;
  INGR.momento(()=>VN.on?mom():null);
  /* v138: lo cerrado por NOTAM: la pista elegida, y las calles o spots que pueden dejar una PSN sin ruta */
  const ntA=n=>`<a href="../notam/">NOTAM ${esc(n)}</a>`;
  const hastaH=(t,f)=>!f||f>=t+7*86400?'':diaDe(f)===diaDe(t)?`, hasta las ${fHora(f)}`:`, hasta el ${fDia(f)} a las ${fHora(f)}`;
  function pistaCerrada(rw){
    if(!VN.on)return '';const t=mom(),x=pideN('pistas',t,t+7*86400).find(x=>x.efecto==='cerrada'&&!(x.ini>t)&&x.ref.split('/').includes(rw));
    return x?`<div class="pl-aviso">⛔ La pista ${esc(x.ref)} está cerrada ${cuando()}${hastaH(t,x.fin)}, hora de Bogotá (${ntA(x.num)}). Elige la otra.</div>`:'';}
  const pistaNo=rw=>CUR.pis.some(x=>x.ref.split('/').includes(rw));
  const psnAviso=ids=>CUR.psn.filter(x=>ids.includes(x.ref)).map(x=>`<div class="pl-aviso">${x.efecto==='cerrada'?'⛔':'⚠️'} La PSN ${esc(x.ref)} ${x.efecto==='cerrada'?'está cerrada':'tiene un límite'} ${cuando()}${hastaH(mom(),x.fin)} (${x.oper?'restricción del operador: '+esc(x.texto):ntA(x.num)}).${x.efecto==='cerrada'||x.oper?'':' '+esc(x.texto)}</div>`).join('');
  const cierres=()=>{const l=act().filter(r=>(r.f==='notam'||r.f==='oper')&&r.max==='');return l.length?` Cerrado ${cuando()}: `+l.map(r=>`${esc(frase(r).replace(/: cerrad[ao]s?\.$/,''))} (${r.num?ntA(r.num):'del operador'})`).join('; ')+'.':'';};
  const nivel=r=>r.f==='notam'?0:r.edit||!r.f||!FU[r.f]?3:FU[r.f].r;
  const todas=()=>[...CUR.not,...U.mias,...DAT.reglas.map(r=>U.ed[r.id]?{...U.ed[r.id],id:r.id,edit:1}:r)];
  const activa=r=>!U.off.includes(r.id);
  /* deja las que se aplican. Si dos fuentes publicadas dicen distinto de la misma calle (o tramo) o del mismo spot, manda la de más peso */
  function resuelve(){
    const CED=CUR.ced=new Map(),L=todas().filter(activa),mio=r=>nivel(r)===3,o=[];
    for(const r of L){
      const q=r.cede&&!mio(r)&&L.find(x=>x.id===r.cede);
      if(q){CED.set(r.id,{por:q,todo:1,n:r.cedeN});continue;}
      const h=r.k==='calle'?'c':r.k==='spot'?'s':'';if(!h||mio(r)){o.push(r);continue;}
      const queda=[],pierde=[];let por=null;
      for(const x of r[h]){const m=L.find(y=>y.k===r.k&&nivel(y)<nivel(r)&&tiene(y[h],x)&&y.max!==r.max&&(!y.e||(r.e&&r.e.join()===y.e.join())));
        if(m){pierde.push(x);por=m;}else queda.push(x);}
      if(pierde.length)CED.set(r.id,{por,todo:!queda.length,x:pierde});
      if(queda.length)o.push(pierde.length?{...r,[h]:queda}:r);
    }
    return o;}
  const act=()=>CUR.act||(CUR.act=resuelve());
  const de=k=>act().filter(r=>r.k===k);
  const tiene=(l,x)=>Array.isArray(l)&&l.includes(x);
  const pasa=(cat,max)=>CT.indexOf(cat)<=CT.indexOf(max); /* max '' -> -1: no pasa nadie */

  /* ---------- tramos de calle ---------- */
  function prepara(red,lista){RED=red;LISTA=lista;TR=new Map();olvidaAct();}
  const nodosDe=c=>{const s=new Set();for(const e of RED.E)if(e.ref===c){s.add(e.f);s.add(e.t);}return[...s];};
  function cruce(c,x){ /* punto de la calle c más cercano a la calle, PSN o spot x */
    const m=/^(PSN|spot) (\S+)$/i.exec(x);let Q;
    if(m){if(m[1].toUpperCase()==='PSN'){const p=GEO.pos[m[2]];Q=p?[[p.x,p.y]]:[];}else Q=RED.spot[m[2]]===undefined?[]:[RED.N[RED.spot[m[2]]]];}
    else Q=nodosDe(x).map(n=>RED.N[n]);
    let b=null;for(const n of nodosDe(c)){const p=RED.N[n];for(const q of Q){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(!b||d<b.d)b={p,d};}}
    return b&&b.p;}
  function tramo(c,e){ /* tramos de la red (sin sentido) que cubre la calle c, entre e[0] y e[1] si los hay */
    const k=c+'|'+(e||[]).join('|');if(TR.has(k))return TR.get(k);
    const s=new Set();let a=null,b=null;
    if(e&&e.length===2){a=cruce(c,e[0]);b=cruce(c,e[1]);}
    if(!e||e.length!==2||(a&&b)){const dx=a?b[0]-a[0]:0,dy=a?b[1]-a[1]:0,q=dx*dx+dy*dy;
      for(let i=0;i<RED.E.length;i+=2){const x=RED.E[i];if(x.ref!==c)continue;
        if(q){const f=RED.N[x.f],t=RED.N[x.t],p=(((f[0]+t[0])/2-a[0])*dx+((f[1]+t[1])/2-a[1])*dy)/q;if(p<0||p>1)continue;}
        else if(a)continue;
        s.add(i>>1);}}
    TR.set(k,s);return s;}
  const tramosDe=r=>r.k==='calle'||(r.k==='rem'&&r.c)?r.c.map(c=>tramo(c,r.e)):r.vc?[tramo(r.vc,r.ve)]:[];

  /* ---------- lo que pesa para un avión ----------
     ctx: {cat, rem = va remolcado, oc = PSN ocupadas}. Se arma una vez por combinación. */
  const CTX=new Map();
  function ctx(cat,rem,oc){
    const os=(oc||[]).filter(p=>de('ocupa').some(r=>r.vc&&tiene(r.p,p))).sort(),k=VER+'.'+CUR.id+'|'+cat+'|'+(rem?1:0)+'|'+os.join();
    if(CTX.has(k))return CTX.get(k);
    if(CTX.size>200)CTX.clear();
    const m=new Map(),pon=(r,s)=>{for(const u of s){const l=m.get(u);if(l)l.push(r);else m.set(u,[r]);}};
    for(const r of de('calle'))if(!pasa(cat,r.max)&&!(rem&&!r.max&&!r.duro))tramosDe(r).forEach(s=>pon(r,s));
    for(const r of de('ocupa'))if(r.vc&&os.some(p=>tiene(r.p,p))&&pesa(r,cat))tramosDe(r).forEach(s=>pon(r,s));
    const x={k,cat,rem:!!rem,m,peso:u=>{const l=m.get(u);return !l?1:l.some(r=>r.duro)?Infinity:25;}};
    CTX.set(k,x);return x;}
  const enRuta=(r,x)=>{const o=new Map();if(r&&x)for(const i of r.t){const l=x.m.get(i>>1);if(l)for(const q of l)o.set(q,(o.get(q)||0)+RED.E[i].l/SC);}
    return[...o].filter(([,m])=>m>=15).map(([q,m])=>({r:q,m}));};
  /* desde qué categoría pesa la restricción (dm) */
  const pesa=(r,cat)=>!r.dm||!pasa(cat,CT[CT.indexOf(r.dm)-1]);
  const deSpot=(s,cat)=>de('spot').filter(r=>tiene(r.s,s)&&!pasa(cat,r.max));
  const remol=(id,mov)=>de('rem').find(r=>!r.si&&INGR.toca(r,id)&&(r.mov||'es').includes(mov));
  /* lo que hay que saber de un movimiento: PSN, spot, tramos por donde pasa */
  function avisos({psn,dest,llega,spot,r,cat}){
    const o=[],us=r?new Set(r.t.map(i=>i>>1)):new Set(),cs=new Set(r?r.t.map(i=>RED.E[i].ref):[]),ent=llega?psn:dest,sal=llega?null:psn;
    const toca=q=>q.vc&&[...tramo(q.vc,q.ve)].some(u=>us.has(u));
    for(const q of act()){
      if(cat&&!pesa(q,cat))continue;
      if(q.k==='rem'&&sal&&INGR.toca(q,sal)&&(q.mov||'es').includes('s'))o.push(q);
      else if(q.k==='par'&&sal&&tiene(q.p,sal))o.push(q);
      else if(q.k==='uso'&&((spot&&(tiene(q.s,spot)||tiene(q.vs,spot)))||[sal,ent].some(p=>p&&tiene(q.vp,p))||toca(q)))o.push(q);
      else if(q.k==='ocupa'&&!q.rem&&([sal,ent].some(p=>p&&(tiene(q.p,p)||tiene(q.vp,p)))||toca(q)))o.push(q);
      else if(q.k==='nota'&&((spot&&tiene(q.s,spot))||[sal,ent].some(p=>p&&tiene(q.p,p))||(q.c&&(q.f==='notam'||q.f==='oper')&&q.c.some(c=>cs.has(c)))))o.push(q);
    }
    return o.sort((a,b)=>nivel(a)-nivel(b));}

  /* ---------- en palabras ---------- */
  const y=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1];
  const entre=e=>e&&e.length===2?` entre ${e.map(x=>/^PSN/.test(x)?'la '+x:/^spot/i.test(x)?'el '+x:'la '+x).join(' y ')}`:'';
  const psn=l=>(l.length>1?'las PSN ':'la PSN ')+y(l),spt=l=>(l.length>1?'los spots ':'el spot ')+y(l);
  const May=t=>t[0].toUpperCase()+t.slice(1);
  function vict(r){const v=[];if(r.vs&&r.vs.length)v.push(spt(r.vs));if(r.vp&&r.vp.length)v.push(psn(r.vp));if(r.vc)v.push(`la calle ${r.vc}${entre(r.ve)}`);return y(v);}
  function frase(r){
    if(r.k==='calle'){const t=(r.c.length>1?'Calles ':'Calle ')+y(r.c)+entre(r.e);
      return r.max?`${t}: hasta categoría ${r.max}.`:r.duro?`${t}: ${r.c.length>1?'cerradas':'cerrada'}.`:`${t}: solo con remolque.`;}
    if(r.k==='spot')return May(spt(r.s).replace(/^(los|el) /,''))+(r.max?`: hasta categoría ${r.max}.`:r.s.length>1?': cerrados.':': cerrado.');
    if(r.k==='uso')return `Mientras se usa ${spt(r.s)}, no se usa${(r.vs||[]).length+(r.vp||[]).length+(r.vc?1:0)>1?'n':''} ${vict(r)}${r.dm?' desde categoría '+r.dm:''}.`;
    if(r.k==='ocupa')return `Con la PSN ${r.p.join(' o la ')} ocupada, `+(r.rem?`${psn(r.vp)} se usa con remolque.`:`no se usa${(r.vs||[]).length+(r.vp||[]).length+(r.vc?1:0)>1?'n':''} ${vict(r)}${r.dm?' desde categoría '+r.dm:''}.`);
    if(r.k==='par')return `${May(psn(r.p))} no pueden empujar a la vez.`;
    if(r.k==='rem')return `${[r.p&&psn(r.p),r.c&&(r.c.length>1?'las PSN de las calles ':'las PSN de la calle ')+y(r.c)].filter(Boolean).map(May).join(' y ')}: ${r.si?'si el avión se detiene al entrar, sigue con remolque.':''}`+(r.si?'':`${(r.mov||'es')==='es'?'entrada y salida':r.mov==='e'?'entrada':'salida'} con remolque${r.dm?' desde categoría '+r.dm:''}.`);
    return r.n||'';}
  const publicada=r=>r.f&&FU[r.f]&&!r.edit;
  /* qué tanto pesa la fuente, a la vista */
  const PES=[['NOTAM','1'],['AIP','2'],['Plan 2019','3'],['Supuesto','4']];
  const sello=r=>{const i=nivel(r),t=i===3&&r.fn&&!r.edit?'Tuya':i===0&&vieja()?'NOTAM por confirmar':PES[i][0];return `<span class="plr-f f${i}" title="${['Manda sobre todo lo demás mientras esté vigente','Manda sobre el Plan Operativo y los supuestos','Menor confianza: es de 2019 y la AIP no lo menciona','Lo pusiste tú'][i]}">${t}</span> `;};
  /* de cuándo es la lista de NOTAM; con más de 2 días, sus avisos salen «por confirmar» */
  const deNot=()=>{try{if(NOTAM.viendo)return NOTAM.viendo;const e=NOTAM.estado();return(e.mio&&e.mio.ts?e.mio.ts:Date.parse(e.emb.act)/1000)||0;}catch(x){return 0;}};
  const vieja=()=>mom()-deNot()>2*86400;
  const listaDe=()=>{try{const t=deNot(),v=vieja();if(!t)return '';
    return `${v?'⚠️ ':''}${NOTAM.viendo?'Lista guardada':'Lista'} del ${new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',day:'numeric',month:'short',year:'numeric'}).format(new Date(t*1000))}${v?': confírmala, puede haber cambiado':''}. `;}catch(e){return '';}};
  const hasta=f=>f&&isFinite(f)?' · hasta el '+new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',day:'numeric',month:'short',year:'numeric'}).format(new Date(f*1000)):'';
  const fuente=r=>sello(r)+origen(r);
  function origen(r){
    if(r.f==='notam')return `<a href="../notam/">${esc(r.num)}</a>${hasta(r.fin)}`;
    if(r.f==='oper')return `Restricciones del operador${hasta(r.fin)}`;
    if(publicada(r)){const f=FU[r.f];return `<a href="${f.u}" target="_blank" rel="noopener" title="${esc(f.n)}. ${esc(f.f)}. ${esc(f.nota)}">${esc(f.c)}</a>${r.ap?' · '+esc(r.ap):''}`;}
    return `<b class="plr-sup">${r.edit?'Cambiada por ti':'Agregada por ti'}</b> · ${r.fn?esc(r.fn):'supuesto, sin fuente'}`;}

  /* ---------- pestaña Límites ---------- */
  const box=$('plReg');let VE=null,FIL='',FO=null,CAB='';
  const usa=(r,t,x)=>t==='c'?tiene(r.c,x)||r.vc===x:t==='s'?tiene(r.s,x)||tiene(r.vs,x):tiene(r.p,x)||tiene(r.vp,x)||(r.k==='rem'&&INGR.toca(r,x));
  const GR=[['calle','Calles de rodaje'],['spot','Spots'],['uso','Cuando un spot está en uso'],['ocupa','Cuando una PSN está ocupada'],['par','Empujes que no van a la vez'],['rem','Con remolque'],['nota','Otros avisos']];
  const cedida=r=>{const x=CUR.ced.get(r.id);if(!x)return '';const p=x.por,q=p.f==='notam'?'el NOTAM '+p.num:'la '+FU[p.f].c.replace(/,.*/,'');
    return `<small class="plr-ced">${x.todo?'No se aplica: manda '+esc(q):`En ${r.k==='calle'?(x.x.length>1?'las calles ':'la ')+y(x.x):spt(x.x)} manda `+esc(q)}${x.n?'. '+esc(May(x.n)):''}.</small>`;};
  const tarj=r=>{const on=activa(r),not=r.f==='notam'||r.f==='oper',mia=U.mias.some(x=>x.id===r.id);
    return `<div class="plr-it${on?'':' off'}${VE===r.id?' ve':''}"><button class="plr-tx" data-ver="${r.id}"><b>${esc(frase(r))}</b>${r.n&&r.k!=='nota'?`<small>${esc(r.n)}</small>`:''}${r.k==='calle'&&r.max&&r.duro?'<small>Por ahí no se traza la ruta.</small>':''}${on?cedida(r):''}</button>
      <div class="plr-pie"><small>${fuente(r)}</small><span>${r.f==='oper'?'<button data-oper>Cambiar</button>':`<button data-on="${r.id}" aria-pressed="${on}">${on?'✓ Activa':'Apagada'}</button>`}${not?'':`<button data-ed="${r.id}">Editar</button>`}${mia?`<button data-del="${r.id}">Quitar</button>`:r.edit?`<button data-res="${r.id}">Restaurar</button>`:''}</span></div></div>`;};
  function pinta(){
    act();
    const L=todas(),[t,x]=FIL?FIL.split(':'):[],V=L.filter(r=>!t||usa(r,t,x)),off=L.filter(r=>!activa(r)).length;
    const h=`<div class="plr-top"><button class="pl-b" data-nueva>➕ Agregar restricción</button>${off||U.mias.length||Object.keys(U.ed).length?'<button class="pl-b" data-todas>Restaurar las publicadas</button>':''}</div>
      ${FO?form():''}
      <p class="plr-nota plr-ord">Si dos fuentes se contradicen, manda la primera: ${[0,1,2].map(i=>`<span class="plr-f f${i}">${PES[i][0]}</span>`).join(' › ')}. Las tuyas se aplican siempre.${window.NOTAM?` ${!VN.on?'Los NOTAM están desactivados':CUR.not.some(r=>r.num)?(q=>q+(q>1?' vienen':' viene'))(CUR.not.filter(r=>r.num).length)+' de NOTAM vigentes '+cuando():'No hay NOTAM vigentes '+cuando()+' sobre calles o spots'}. ${listaDe()}<a href="../notam/">Ver los NOTAM</a>`:' Los NOTAM todavía no están conectados a esta página.'}</p>
      <p class="plr-nota">${L.length-off} activas de ${L.length}. Se aplican a las rutas y a la simulación. ${t?`Filtradas por <b>${{c:'calle',s:'spot',p:'PSN'}[t]} ${esc(x)}</b> <button class="pl-b" data-quitaf>✕ Ver todas</button>`:'Toca una PSN o un spot en el mapa para ver solo las suyas.'}</p>
      ${GR.map(([k,n])=>{const l=V.filter(r=>r.k===k).sort((a,b)=>nivel(a)-nivel(b));return l.length?`<div class="pl-sub">${n}</div>${l.map(tarj).join('')}`:'';}).join('')||'<p class="pl-vacio">No hay restricciones para esto.</p>'}
      <small class="lp-note tv-nota">Fuentes: ${Object.values(FU).map(f=>`<a href="${f.u}" target="_blank" rel="noopener">${esc(f.n)}</a> (${esc(f.f)}). ${esc(f.nota)}`).join(' ')} Pueden faltar restricciones temporales: revisa los NOTAM. Lo que agregues o cambies queda en este equipo, viaja con la copia que descargas y se marca como supuesto si no le pones fuente.</small>`;
    if(h!==CAB){CAB=h;box.innerHTML=h;}
  }
  /* ---------- formulario ---------- */
  const KN={calle:'Límite de una calle',spot:'Límite de un spot',uso:'Cuando un spot está en uso',ocupa:'Cuando una PSN está ocupada',par:'PSN que no empujan a la vez',rem:'PSN con remolque',nota:'Solo un aviso'};
  function form(){
    const f=FO,opt=(l,v)=>l.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${b}</option>`).join('');
    const tx=(id,t,ph)=>`<label class="pl-sel">${t}<input type="text" data-r="${id}" value="${esc(f[id]||'')}" placeholder="${ph||''}" autocapitalize="characters"></label>`;
    const mx=opt([['','Ninguna'],...CT.map(c=>[c,'Hasta '+c])],f.max||'');
    const tr=(a,b)=>`<div class="pl-dos">${tx(a,'Desde (opcional)','P o PSN 59')}${tx(b,'Hasta (opcional)','B6')}</div>`;
    const vic=tx('vs','Spots que se suspenden','26, 27')+tx('vp','PSN que se suspenden','24, 26')+tx('vc','Calle que se cierra','C')+(f.vc?tr('ve0','ve1'):'');
    const C={calle:()=>tx('c','Calles','G, F')+tr('e0','e1')+`<div class="pl-dos"><label class="pl-sel">Categoría<select data-r="max">${mx}</select></label><label class="pl-sel">Si no cumple<select data-r="duro">${opt([['','Pasa remolcado'],['1','No pasa']],f.duro?'1':'')}</select></label></div>`,
      spot:()=>tx('s','Spots','33, 34')+`<label class="pl-sel">Categoría<select data-r="max">${mx}</select></label>`,
      uso:()=>tx('s','Spot en uso','28')+vic,
      ocupa:()=>tx('p','PSN ocupada','25')+vic+`<label class="pl-sel">Pesa desde la categoría<select data-r="dm">${opt([['','Todas'],...CT.slice(1).map(c=>[c,c])],f.dm||'')}</select></label>`,
      par:()=>tx('p','PSN','11, 71'),
      rem:()=>tx('p','PSN','24')+tx('c','O todas las que entran por la calle (opcional)','G')+`<label class="pl-sel">Movimiento<select data-r="mov">${opt([['es','Entrada y salida'],['e','Solo entrada'],['s','Solo salida']],f.mov||'es')}</select></label><div class="pl-dos"><label class="pl-sel">Cuándo<select data-r="si">${opt([['','Siempre'],['1','Si se detiene al entrar']],f.si?'1':'')}</select></label><label class="pl-sel">Desde la categoría<select data-r="dm">${opt([['','Todas'],...CT.slice(1).map(c=>[c,c])],f.dm||'')}</select></label></div>`,
      nota:()=>tx('p','PSN (opcional)','')+tx('s','Spots (opcional)','')+tx('c','Calles (opcional)','')};
    return `<div class="pl-res plr-form"><div class="pl-tit">${f.id?'Editar restricción':'Nueva restricción'}</div>
      <label class="pl-sel">Tipo<select data-r="k">${opt(Object.entries(KN),f.k)}</select></label>${C[f.k]()}
      ${tx('n',f.k==='nota'?'Qué dice':'Nota (opcional)','')}${tx('fn','Fuente y fecha','Si la dejas vacía queda como supuesto')}
      <div class="plr-top"><button class="pl-b plr-ok" data-guarda>Guardar</button><button class="pl-b" data-cancela>Cancelar</button></div></div>`;
  }
  const abre=r=>{FO={...r};for(const k of ['c','s','p','vs','vp'])FO[k]=(r[k]||[]).join(', ');FO.e0=(r.e||[])[0]||'';FO.e1=(r.e||[])[1]||'';FO.ve0=(r.ve||[])[0]||'';FO.ve1=(r.ve||[])[1]||'';
    if(!r.fn&&r.f&&FU[r.f])FO.fn='A partir de: '+FU[r.f].c+(r.ap?', '+r.ap:'');pinta();box.parentNode.scrollTop=0;};
  function lee(){ /* formulario -> regla, o el mensaje de lo que está mal */
    const f=FO,r={k:f.k},CAL=new Set(RED.E.map(e=>e.ref).filter(Boolean)),mal=[];
    const lis=(k,ok,q)=>{const l=[...new Set(String(f[k]||'').toUpperCase().split(/[\s,;]+/).filter(Boolean))];for(const x of l)if(!ok(x))mal.push(`${q} ${x}`);if(l.length)r[k]=l;return l.length;};
    const cal=x=>CAL.has(x)||DAT.reglas.some(q=>tiene(q.c,x)),sp=x=>RED.spot[x]!==undefined,ps=x=>!!GEO.pos[x];
    const tr=(a,b,k)=>{const e=[f[a],f[b]].map(x=>String(x||'').trim()).filter(Boolean).map(x=>/^psn\s/i.test(x)?'PSN '+x.slice(4).trim().toUpperCase():/^spot\s/i.test(x)?'spot '+x.slice(5).trim().toUpperCase():x.toUpperCase());
      if(e.length===1)mal.push('el otro extremo del tramo');for(const x of e){const p=/^(PSN|spot) (.+)$/.exec(x);if(p?!(p[1]==='PSN'?ps(p[2]):sp(p[2])):!CAL.has(x))mal.push(x);}if(e.length===2)r[k]=e;};
    let hay=1;
    if(f.k==='calle'){hay=lis('c',cal,'calle');tr('e0','e1','e');r.max=f.max||'';if(f.duro)r.duro=1;}
    else if(f.k==='spot'){hay=lis('s',sp,'spot');r.max=f.max||'';}
    else if(f.k==='uso'||f.k==='ocupa'){hay=f.k==='uso'?lis('s',sp,'spot'):lis('p',ps,'PSN');const v=lis('vs',sp,'spot')+lis('vp',ps,'PSN');
      if(f.vc){const c=String(f.vc).trim().toUpperCase();if(CAL.has(c))r.vc=c;else mal.push('calle '+c);tr('ve0','ve1','ve');}
      if(!v&&!f.vc)hay=0;if(f.k==='ocupa'){if(f.dm)r.dm=f.dm;if(f.rem&&r.vp&&!r.vc)r.rem=1;}}
    else if(f.k==='par')hay=lis('p',ps,'PSN')>1;
    else if(f.k==='rem'){hay=lis('p',ps,'PSN')+lis('c',x=>!!DAT.acceso[x],'PSN en la calle');r.mov=f.mov||'es';if(f.si){r.si=1;r.mov='e';}if(f.dm)r.dm=f.dm;}
    else{lis('p',ps,'PSN');lis('s',sp,'spot');lis('c',cal,'calle');hay=!!String(f.n||'').trim();}
    if(String(f.n||'').trim())r.n=f.n.trim();if(String(f.fn||'').trim())r.fn=f.fn.trim();
    if(mal.length)return{err:'No encuentro '+y(mal)+'.'};
    return hay?{r}:{err:'Falta completar la restricción.'};
  }
  const cambia=()=>{guarda();pinta();if(window.__plat)__plat.pinta(false);};
  box.addEventListener('input',e=>{const k=e.target.dataset.r;if(!k||!FO)return;FO[k]=e.target.value;});
  box.addEventListener('change',e=>{const k=e.target.dataset.r;if(k==='k'||k==='vc')pinta();});
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;e.stopPropagation();const d=b.dataset;
    if('oper' in d){window.__oper&&__oper.abre();}
    else if('nueva' in d){FO={k:'calle',max:'C'};pinta();}
    else if('cancela' in d){FO=null;pinta();}
    else if('guarda' in d){const q=lee();if(q.err){toast(q.err,true);return;}
      const id=FO.id;if(!id){q.r.id='m'+Date.now().toString(36);U.mias.unshift(q.r);VE=q.r.id;}
      else{const i=U.mias.findIndex(x=>x.id===id);if(i>=0)U.mias[i]={...q.r,id};else U.ed[id]=q.r;VE=id;}
      FO=null;cambia();toast('Restricción guardada.');}
    else if('todas' in d){if(b.dataset.seguro){U.off=[];U.ed={};U.mias=[];VE=null;cambia();}else{b.dataset.seguro=1;b.textContent='¿Borrar tus cambios? Toca otra vez';}}
    else if('quitaf' in d){FIL='';pinta();}
    else if(d.on){const i=U.off.indexOf(d.on);if(i<0)U.off.push(d.on);else U.off.splice(i,1);cambia();}
    else if(d.ed)abre(todas().find(r=>r.id===d.ed));
    else if(d.res){delete U.ed[d.res];cambia();}
    else if(d.del){U.mias=U.mias.filter(r=>r.id!==d.del);U.off=U.off.filter(x=>x!==d.del);cambia();}
    else if(d.ver){VE=VE===d.ver?null:d.ver;pinta();if(window.__plat)__plat.pinta(true);}
  });
  /* lo que toca la restricción elegida, para marcarla en el mapa */
  function vista(){const r=VE&&todas().find(x=>x.id===VE);if(!r)return null;
    return{e:tramosDe(r).flatMap(s=>[...s]),s:[...(r.s||[]),...(r.vs||[])],p:[...(r.p||[]),...(r.vp||[])]};}
  const filtra=(t,x)=>{FIL=t+':'+x;VE=null;pinta();};
  return{VN,mom,hoyB,diaDe,fDia,fHora,viva,cuando,con,aHora,listaDe,pistaNo,psnAviso,get franjas(){return FR;},get X(){return CUR;},pistaCerrada,cierres,prepara,ctx,enRuta,deSpot,remol,avisos,frase,fuente,pinta,vista,filtra,act,de,tramo,publicada,get ver(){return VER+'.'+FR.map(f=>f.a%86400+':'+f.X.id).join();},todas,FU,leeNotam,pesa,nivel,get cedidas(){act();return CUR.ced;}};
})();
