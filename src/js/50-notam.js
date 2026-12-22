/* ===================== v133: NOTAM DEL AEROPUERTO (página notam/) =====================
   Mapa real con lo que cierran o limitan los NOTAM (calles, spots, PSN, pistas, ayudas y puntos con
   coordenadas), el análisis del día elegido y la lista para escoger cuáles se ven.  Los datos y la
   lectura del texto están en 49-notam-datos.js (NOTAM).  Todo el día va en hora de Bogotá. */
if(PAGINA==='notam')(function(){
  const PLT=/*@plataforma@*/;
  const AIP=/*@plataforma_reglas@*/; /* límites base publicados: primero manda el NOTAM y debajo la AIP; el Plan Operativo va de último */
  const USO=/*@uso_calles@*/; /* v137: calles y spots por donde ruedan los vuelos de T1, T2 y carga (tools/uso_calles.py) */
  const COL={cerrada:'#dc2626',limitada:'#f59e0b',fuera:'#a855f7',obra:'#0ea5e9',aviso:'#0ea5e9',ok:'#22c55e'};
  const NEF={cerrada:'Cerrado',limitada:'Con límite',fuera:'Fuera de servicio',obra:'Obra',aviso:'Aviso'};
  const NT={calle:['calle','Calles'],spot:['spot','Spots'],psn:['PSN','PSN'],pista:['pista','Pistas'],ayuda:['ayuda','Ayudas'],punto:['punto','Otros'],otro:['otro','Otros']};
  const RW={'14L/32R':['14L','32R'],'14R/32L':['14R','32L']};
  /* las mismas calles de entrada a cabecera que usa Plataforma y spots */
  const CAB={A1:'14L',A2:'14L',A3:'14L',A9:'32R',A10:'32R',K1:'14R',K2:'14R',K7:'32L',K8:'32L'};
  const MODS={B:'ATR 42',C:'A320, B737, ATR 72',D:'B767, A300',E:'A330, B787, B777',F:'B747-8, A380'};
  const BOG=-5*3600,DIA=86400;
  const hoy0=()=>Math.floor((Date.now()/1000+BOG)/DIA)*DIA-BOG; /* medianoche de Bogotá, en segundos */
  const ST={dia:hoy0(),min:null,oculto:new Set(),fil:'',fo:'',abierto:null,con:null}; /* con: consulta del historial escogida a mano */
  const diaIso=d=>new Date((d+BOG)*1000).toISOString().slice(0,10);
  const dos=n=>String(n).padStart(2,'0');
  const hb=t=>{const m=Math.round((t+BOG)/60);return dos(Math.floor(m/60)%24)+':'+dos(m%60);};
  const hbF=(t,d0)=>t>=d0+DIA?'24:00':hb(t);
  const utc=t=>{const d=new Date(t*1000);return dos(d.getUTCDate())+'/'+dos(d.getUTCMonth()+1)+' '+dos(d.getUTCHours())+':'+dos(d.getUTCMinutes())+' UTC';};
  const dur=s=>{const m=Math.round(s/60),d=Math.floor(m/1440),h=Math.floor(m%1440/60),x=m%60;
    return d?d+(d===1?' día':' días')+(h&&d<10?' '+h+' h':''):h?h+' h'+(x?' '+x+' min':''):x+' min';};
  const junta=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];

  /* extremos del tramo: «P y PSN 11» */
  const tr=e=>e.tramo.map(x=>/^\d\d[LR]/.test(x)?'pista '+x:IDS.includes(x)&&!calle(x).length?'PSN '+x:x).join(' y ');

  /* ---------- geometría ---------- */
  const refDe=tw=>tw.ref||((/^Rodaje (\S+)$/.exec(tw.name||'')||[])[1])||'';
  const calle=r=>TAXI.filter(t=>refDe(t)===r&&t.pts&&t.pts.length>1).map(t=>t.pts);
  const lineas=id=>/^\d\d[LR]/.test(id)?(p=>p?[p.map(c=>GEO.rw[c])]:[])(Object.entries(RW).filter(([k])=>k.includes(id.split('/')[0])).map(x=>x[1])[0]):IDS.includes(id)&&!calle(id).length&&GEO.pos[id]?[[[GEO.pos[id].x,GEO.pos[id].y],[GEO.pos[id].x+1,GEO.pos[id].y]]]:calle(id);
  const cerca=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q)):0;const x=a[0]+dx*t,y=a[1]+dy*t;return[Math.hypot(p[0]-x,p[1]-y),x,y];};
  /* punto donde se encuentran (o más se acercan) dos calles */
  function cruce(A,B){let m=null;for(const [X,Y] of [[A,B],[B,A]])for(const l of X)for(const p of l)for(const k of Y)for(let i=1;i<k.length;i++){const c=cerca(p,k[i-1],k[i]);if(!m||c[0]<m[0])m=c;}
    for(const l of A)for(let i=1;i<l.length;i++)for(const k of B)for(let j=1;j<k.length;j++){
      const p=l[i-1],r=[l[i][0]-p[0],l[i][1]-p[1]],q=k[j-1],s=[k[j][0]-q[0],k[j][1]-q[1]],d=r[0]*s[1]-r[1]*s[0];if(!d)continue;
      const t=((q[0]-p[0])*s[1]-(q[1]-p[1])*s[0])/d,u=((q[0]-p[0])*r[1]-(q[1]-p[1])*r[0])/d;if(t>=0&&t<=1&&u>=0&&u<=1)return[0,p[0]+r[0]*t,p[1]+r[1]*t];}
    return m;}
  /* deja solo la parte de la calle entre las otras dos */
  function tramo(L,a,b){
    const A=lineas(a),B=lineas(b);if(!A.length||!B.length)return null;
    const p=cruce(L,A),q=cruce(L,B);const mx=x=>IDS.includes(x)&&!calle(x).length?320:120;if(!p||!q||p[0]>mx(a)||q[0]>mx(b))return null; /* una PSN queda a un lado de la calle */
    const u=[q[1]-p[1],q[2]-p[2]],l2=u[0]*u[0]+u[1]*u[1];if(l2<400)return null;
    const pr=c=>((c[0]-p[1])*u[0]+(c[1]-p[2])*u[1])/l2,o=[];
    for(const l of L)for(let i=1;i<l.length;i++){let a0=l[i-1],b0=l[i],s=pr(a0),e=pr(b0);if(Math.max(s,e)<=0||Math.min(s,e)>=1)continue;
      const en=t=>[a0[0]+(b0[0]-a0[0])*t,a0[1]+(b0[1]-a0[1])*t],f=v=>s===e?0:Math.max(0,Math.min(1,(v-s)/(e-s)));
      const t0=s===e?0:Math.min(f(0),f(1)),t1=s===e?1:Math.max(f(0),f(1));o.push([en(t0),en(t1)]);}
    return o.length?o:null;
  }
  const VEC={};
  function vecinas(r){if(VEC[r])return VEC[r];const L=calle(r),o=[];
    for(const x of new Set(TAXI.map(refDe)))if(x&&x!==r&&x!=='CATAM'){const c=cruce(L,calle(x));if(c&&c[0]<=14)o.push(x);}
    return VEC[r]=o.sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));}
  /* geometría de un elemento: líneas, círculos y punto del rótulo */
  function geo(e){
    if(!e.ok)return null;
    if(e.t==='calle'){let L=calle(e.id);if(!L.length)return null;let parcial=true;if(e.tramo){const t=tramo(L,...e.tramo);if(t)L=t;else parcial=false;}
      const g=[...L].sort((a,b)=>largo(b)-largo(a))[0];return{l:L,p:medio(g),parcial};}
    if(e.t==='pista'){const [a,b]=RW[e.id].map(k=>GEO.rw[k]);return{l:[[a,b]],p:[(a[0]+b[0])/2,(a[1]+b[1])/2],cls:'pis'};}
    if(e.t==='spot'){const s=GEO.spots.find(x=>x.id===e.id);return s&&{c:[s.x,s.y,34],p:[s.x,s.y]};}
    if(e.t==='psn'){const s=GEO.pos[e.id];return s&&{c:[s.x,s.y,62],p:[s.x,s.y]};}
    if(e.t==='ayuda'){const c=GEO.rw[e.id];return c&&{c:[c[0],c[1],70],p:c};}
    if(e.t==='punto'){const w=ll2w(e.ll[0],e.ll[1]);if(w.x<-1500||w.y<-1500||w.x>W+1500||w.y>H+1500)return null;return{c:[w.x,w.y,Math.max(50,e.ll[2]*SC)],p:[w.x,w.y]};}
    return null;
  }
  const largo=l=>{let s=0;for(let i=1;i<l.length;i++)s+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);return s;};
  function medio(l){let m=largo(l)/2;for(let i=1;i<l.length;i++){const d=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);if(d>=m&&d)return[l[i-1][0]+(l[i][0]-l[i-1][0])*m/d,l[i-1][1]+(l[i][1]-l[i-1][1])*m/d];m-=d;}return l[0];}
  /* lejos del plano: a qué distancia y hacia dónde queda */
  function lejos(e){const c=GEO.rw,cx=(c['14L'][0]+c['32L'][0])/2,cy=(c['14L'][1]+c['32L'][1])/2,w=ll2w(e.ll[0],e.ll[1]),dx=w.x-cx,dy=w.y-cy;
    const km=Math.hypot(dx,dy)/SC/1000,n=['oriente','suroriente','sur','suroccidente','occidente','noroccidente','norte','nororiente'][(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
    return'a unos '+km.toFixed(1).replace('.',',')+' km al '+n+' del centro del aeropuerto';}

  /* ---------- afectación en palabras ---------- */
  const afecta=n=>n.el.filter(e=>e.rol!=='permitido');
  function titulo(n){
    if(n.tit)return n.tit;
    const E=afecta(n),g={};E.forEach(e=>{(g[e.t]=g[e.t]||[]).push(e);});
    const pl={calle:['Calle','Calles'],spot:['Spot','Spots'],psn:['PSN','PSN'],pista:['Pista','Pistas'],ayuda:['Ayuda de la pista','Ayudas de las pistas']};
    const p=Object.keys(pl).filter(t=>g[t]).map(t=>pl[t][g[t].length>1?1:0]+' '+junta(g[t].map(e=>e.id)));
    if(!p.length)return n.texto.length>70?n.texto.slice(0,68)+'…':n.texto;
    const q={cerrada:'cierre',limitada:'uso con límite',fuera:'fuera de servicio',obra:'obra en curso',aviso:'aviso'}[n.ef];
    const t=E.find(e=>e.tramo);
    return p.join(' y ')+': '+q+(t?' entre '+tr(t):'')+(n.cat?', hasta categoría '+n.cat:n.env?', hasta '+String(n.env).replace('.',',')+' m de envergadura':'');
  }
  const psnDeSpot=s=>Object.keys(PLT.psn).filter(i=>PLT.psn[i].s.includes(s));
  const ordN=a=>[...new Set(a)].sort((x,y)=>x.localeCompare(y,'es',{numeric:true}));
  /* PSN que dan a esa calle; si es un tramo, las que quedan frente a él según el mapa */
  function psnCalle(e){
    const l=Object.keys(PLT.psn).filter(i=>PLT.psn[i].c===e.id&&GEO.pos[i]);if(!e.tramo)return l;
    const T=tramo(calle(e.id),...e.tramo);if(!T)return[];
    const d=(i,L)=>{let m=Infinity;const p=[GEO.pos[i].x,GEO.pos[i].y];for(const k of L)for(let j=1;j<k.length;j++)m=Math.min(m,cerca(p,k[j-1],k[j])[0]);return m;},C=calle(e.id);
    return l.filter(i=>d(i,T)<=d(i,C)+6);
  }
  /* PSN cuya salida pasa por lo afectado (asociación propuesta en Plataforma y spots) */
  function psnDe(n){const o=[];for(const e of afecta(n)){
    if(e.t==='psn')o.push(e.id);
    if(e.t==='spot')o.push(...psnDeSpot(e.id));
    if(e.t==='calle')o.push(...psnCalle(e));}
    return ordN(o);}
  /* lo que la AIP (y el Plan Operativo) dice de cada calle, spot o PSN del NOTAM, sin contar el NOTAM */
  function base(n){
    const o=[],ya=new Set();
    for(const f of ['aip','plan'])for(const e of afecta(n)){const c={calle:'c',spot:'s',psn:'p'}[e.t];if(!c)continue;
      const nom=NT[e.t][0]+' '+e.id;let hay=false;
      for(const r of AIP.reglas){if(r.f!==f||!(r[c]||[]).includes(e.id)||ya.has(r.id+e.id))continue;ya.add(r.id+e.id);hay=true;
        const en=r.e?' entre '+r.e.join(' y '):'';let t='';
        if(r.k==='calle'||r.k==='spot'){t=r.max?`admite hasta categoría <b>${r.max}</b>`:r.k==='spot'?'está cerrado':'no admite rodaje autónomo';
          if(!r.e&&!e.tramo&&r.max&&n.cat){const d=CATS.indexOf(n.cat)-CATS.indexOf(r.max);t+=r.max==='A'||d>0?'; el NOTAM permite más, confírmalo':d<0?`: el NOTAM lo baja a <b>${n.cat}</b>`:': el NOTAM repite el mismo límite';}}
        else if(r.k==='uso'||r.k==='ocupa')t=`mientras se usa, se suspenden ${[(r.vs||[]).length?'los spots '+junta(r.vs):'',(r.vp||[]).length?'las PSN '+junta(r.vp):'',r.vc?'la calle '+r.vc+(r.ve?' entre '+r.ve.join(' y '):''):''].filter(Boolean).join(', ')}`;
        else if(r.k==='par')t='no puede empujar a la vez que la '+junta(r.p.filter(x=>x!==e.id));
        else if(r.k==='rem')t={e:'entra',s:'sale',es:'entra y sale'}[r.mov]+' con remolque';
        o.push(`<b>${nom[0].toUpperCase()+nom.slice(1)}</b>${en}: ${t}${t&&r.n?'. ':''}${esc(r.n||'').replace(/\.$/,'')}. <small>${AIP.fuentes[f].c}, ${esc(r.ap)}</small>`);}
      if(!hay&&f==='aip'&&e.t==='calle')o.push(`<b>Calle ${esc(e.id)}</b>: no tengo un límite de la AIP para esta calle.`);
    }
    return o;
  }
  const salas=i=>{const s=PSN_SALA&&PSN_SALA[i];if(!s)return'';const l=typeof s==='object'?Object.values(s).flat().filter(x=>x&&typeof x!=='object'):[s];return l.length?', sala '+esc(l.join(' / ')):'';};
  function efectos(n){
    const o=[];
    if(n.cat){const m=CATS.filter(c=>CATS.indexOf(c)>CATS.indexOf(n.cat));
      o.push(`Pueden usarla aviones de categoría <b>${n.cat} o menor</b> (${MODS[n.cat]||''}). Los de categoría ${junta(m)} (${m.map(c=>MODS[c]).join(', ')}) necesitan otra ruta.`);}
    if(n.env)o.push(`Solo pasan aviones de hasta <b>${n.env} m</b> de envergadura.`);
    const per=n.el.filter(e=>e.rol==='permitido');
    if(per.length)o.push(`${n.motor?'El encendido de motores':'La operación'} solo está autorizado en ${per.length>1?'los spots':'el spot'} <b>${junta(per.map(e=>e.id))}</b> (en verde en el mapa).`);
    for(const e of afecta(n)){
      if(e.t==='calle'&&e.ok){
        const v=vecinas(e.id).slice();for(const k in RW){const c=cruce(calle(e.id),lineas(k));if(c&&c[0]<=50)v.push('la pista '+k);}
        if(v.length||CAB[e.id]||e.tramo)o.push(`<b>Calle ${e.id}</b>${e.tramo?' (entre '+tr(e)+')':''}: ${v.length?'se conecta con '+junta(v):'afectada'}.`+(CAB[e.id]?` Es una de las entradas a la cabecera <b>${CAB[e.id]}</b>.`:''));
        const s=Object.keys(PLT.spots).filter(k=>PLT.spots[k].c===e.id);if(s.length)o.push(`En la ${e.id} están ${s.length>1?'los spots':'el spot'} <b>${junta(ordN(s))}</b>${e.tramo?'; revisa cuáles caen en el tramo':''}.`);
      }else if(e.t==='pista')o.push(n.ef==='cerrada'?`Mientras esté cerrada la <b>${e.id}</b>, la operación queda en la <b>${Object.keys(RW).find(k=>k!==e.id)}</b>, si no tiene otro NOTAM.`:`Afecta la pista <b>${e.id}</b>.`);
      else if(e.t==='psn'&&e.ok)o.push(`<b>PSN ${e.id}</b>: ${esc((P[e.id]&&P[e.id].max)?'admite hasta categoría '+P[e.id].max:'')}${salas(e.id)}.`);
      else if(e.t==='ayuda')o.push(`Equipo o luces de la cabecera <b>${e.id}</b>.`);
      else if(e.t==='punto')o.push(geo(e)?'Punto marcado en el mapa según sus coordenadas.':`Queda fuera de este mapa, ${lejos(e)}.`);
      if(!e.ok)o.push(`⚠️ ${NT[e.t][0]} <b>${esc(e.id)}</b> no está en el mapa.`);
    }
    const ps=psnDe(n).filter(i=>!afecta(n).some(e=>e.t==='psn'&&e.id===i));
    if(ps.length)o.push(`PSN que salen por ahí: <b>${ps.join(', ')}</b> <small>(según el mapa y la asociación propuesta en Plataforma y spots)</small>.`);
    if(n.exc.length)o.push(`Excepción que trae el texto: «${esc(n.exc.join(' · '))}».`);
    if(!n.el.length)o.push('El texto no nombra una calle, spot, posición o pista afectada. No se dibuja en el mapa.');
    return o;
  }
  const tipoDe=n=>{const t=new Set(afecta(n).map(e=>e.t));return['pista','calle','spot','psn','ayuda'].filter(x=>t.has(x)).concat([...t].some(x=>x==='punto')||!t.size?['otro']:[]);};
  const PESO={cerrada:0,limitada:1,fuera:2,obra:3,aviso:4};

  /* ---------- v137: a quién afecta en la operación ----------
     si   = toca vuelos públicos de T1, T2 o carga, en su plataforma o por donde ruedan (USO, rutas deducidas)
     proc = procedimiento de vuelo o espacio aéreo: lo aplica la tripulación, no cierra nada en tierra
     no   = solo otras zonas (hangares, CATAM, mantenimiento);  rev = no se puede asegurar con el texto */
  const ZN={T1:'T1',T2:'T2 (Puente Aéreo)',carga:'Carga'},ZT=['T1','T2','carga'];
  const COP={si:'Operación pública',proc:'Procedimiento de vuelo',no:'Otras zonas',rev:'Por revisar'};
  const NIV={alta:['🔴','Alta','#dc2626'],media:['🟠','Media','#f59e0b'],baja:['🔵','Informativa','#0ea5e9'],sin:['⚪','Sin efecto en T1, T2 ni carga','#64748b'],rev:['❓','Por revisar','#a855f7']};
  /* calles de los hangares del norte (la AIP las deja hasta categoría A o B) y de la base militar */
  const OTRAS={B1:'hangares',B2:'hangares',B3:'hangares',B4:'hangares',B12:'hangares',B14:'hangares',B15:'hangares',B16:'hangares',CATAM:'base militar de CATAM'};
  /* el NOTAM repite el límite que la AIP ya tenía en todas sus calles */
  const yaAip=n=>{const c=afecta(n).filter(e=>e.t==='calle');return!!n.cat&&c.length>0&&c.length===afecta(n).length&&c.every(e=>AIP.reglas.some(r=>r.k==='calle'&&r.f==='aip'&&!r.e&&r.c.includes(e.id)&&r.max===n.cat));};
  function oper(n){
    const z=new Set(),pq=[],otra=new Set(),dud=[];
    const fin=c=>({c,z:ZT.filter(x=>z.has(x)),pq,otra:[...otra],niv:c==='si'?(n.op?'media':yaAip(n)||n.ef==='aviso'?'baja':n.ef==='cerrada'?'alta':'media'):c==='proc'?'baja':c==='no'?'sin':'rev'});
    if(n.op){n.op.z.forEach(x=>z.add(x));pq.push(n.op.cond);return fin('si');}
    if(n.proc)return fin('proc');
    const usa=(u,q)=>{for(const k in u)z.add(k);pq.push(q+' la usan vuelos de '+junta(ZT.filter(k=>u[k]).map(k=>ZN[k])));};
    for(const e of afecta(n)){
      if(!e.ok){dud.push(NT[e.t][0]+' '+e.id+' no está en el mapa');continue;}
      if(e.t==='pista'||e.t==='ayuda'){ZT.forEach(x=>z.add(x));pq.push('la pista la comparten T1, T2 y carga');}
      else if(e.t==='calle'){if(USO.calles[e.id])usa(USO.calles[e.id],'la calle '+e.id);else if(OTRAS[e.id])otra.add(OTRAS[e.id]);else dud.push('la calle '+e.id+' no sale en las rutas habituales');}
      else if(e.t==='spot'){if(USO.spots[e.id]){for(const k in USO.spots[e.id])z.add(k);pq.push('del spot '+e.id+' salen vuelos de '+junta(ZT.filter(k=>USO.spots[e.id][k]).map(k=>ZN[k])));}else dud.push('el spot '+e.id+' no sale en las rutas habituales');}
      else if(e.t==='psn'){const g=P[e.id].gate;if(g==='Manto'||g==='Recinto')otra.add('mantenimiento');else{z.add(/^E/.test(e.id)?'carga':/^F/.test(e.id)?'T2':'T1');pq.push('la PSN '+e.id+' es de esa zona');}}
      else dud.push('es un punto por coordenadas');
    }
    if(!afecta(n).length)dud.push('el texto no dice en qué parte del aeropuerto');
    if(z.size)return fin('si');
    if(dud.length){pq.push(...dud);return fin('rev');}
    pq.push('solo toca '+junta([...otra]));return fin('no');
  }
  /* con qué aviones */
  function quien(n){
    if(n.op&&n.op.q)return n.op.q;
    if(n.proc)return'Los vuelos que usen ese procedimiento o pasen por ahí';
    if(yaAip(n))return'Ninguno nuevo: la AIP ya tenía ese límite (hasta categoría '+n.cat+')';
    if(n.cat){const m=CATS.filter(c=>CATS.indexOf(c)>CATS.indexOf(n.cat));return m.length?'Aviones de categoría '+junta(m)+' ('+m.map(c=>MODS[c]).join(', ')+')':'Ninguno: admite todas las categorías';}
    if(n.env)return'Aviones de más de '+String(n.env).replace('.',',')+' m de envergadura';
    if(n.motor)return'Los que enciendan motores ahí';
    const a=afecta(n).filter(e=>e.t==='ayuda');if(a.length)return'Los que aterrizan por la '+junta(a.map(e=>e.id));
    return n.ef==='aviso'?'Sin restricción directa':'Todos los aviones';
  }
  const opTxt=n=>{const o=oper(n);return`<li>${chipOp(o)}${o.pq.length?' '+esc(o.pq.join('; '))+'.':''}</li><li><b>Aviones:</b> ${esc(quien(n))}.</li>`;};
  const donde=o=>o.c==='si'?junta(o.z.map(k=>ZN[k])):COP[o.c];
  const chipOp=o=>`<span class="nt-op ${o.c}">${o.c==='si'?'✈️ '+donde(o):COP[o.c]}</span>`;
  function alertas(botones){
    const R0={alta:0,media:1},A=D.filter(enHora).map(x=>({x,o:oper(x.n)})),si=A.filter(a=>a.o.niv in R0).sort((a,b)=>R0[a.o.niv]-R0[b.o.niv]||a.x.r[0][0]-b.x.r[0][0]);
    const fila=({x,o})=>{const q=`<b>${NIV[o.niv][0]} ${esc(titulo(x.n))}</b><span><b>Cuándo:</b> ${ratosT(x)}${o.c==='si'&&x.n.op?'. '+esc(x.n.op.cond):''}</span><span><b>A quién:</b> ${esc(quien(x.n))}</span><span><b>Vuelos de:</b> ${donde(o)}</span>`;
      return botones?`<button class="nt-al" style="--c:${NIV[o.niv][2]}" data-abre="${x.n.num}">${q}</button>`:`<div class="nt-al" style="--c:${NIV[o.niv][2]}">${q}</div>`;};
    let h=si.length?si.map(fila).join(''):'<div class="nt-ok">✔ Ningún NOTAM de este día cierra o limita la operación pública de T1, T2 o carga.</div>';
    const rv=A.filter(a=>a.o.c==='rev');if(rv.length)h+=`<div class="nt-al" style="--c:${NIV.rev[2]}"><b>❓ Por revisar</b>${rv.map(a=>`<span>${esc(titulo(a.x.n))}: ${esc(a.o.pq[0])}.</span>`).join('')}</div>`;
    /* quien está de noche mira «hoy» y el cierre empieza a las 00:00 del día siguiente */
    const m0=ST.dia+DIA,mad=NOTAM.todos().map(n=>({n,r:NOTAM.ratos(n,m0,m0+6*3600)})).filter(y=>y.r.length&&total(y)<6*3600-60&&oper(y.n).niv==='alta');
    if(mad.length)h+=`<div class="nt-al" style="--c:${NIV.alta[2]}"><b>🌙 En la madrugada siguiente (${fvDia(m0)})</b>${mad.map(y=>`<span>${esc(titulo(y.n))}: ${y.r.map(([a,b])=>hb(a)+' a '+hb(b)).join(' · ')}.</span>`).join('')}</div>`;
    return h;
  }
  /* qué es cada categoría */
  const QEF={cerrada:'No se puede usar mientras el NOTAM esté activo.',limitada:'Se puede usar, pero con una condición: cierto tamaño de avión, un punto para encender motores o pedirlo antes.',fuera:'Un equipo o unas luces no funcionan. La calle o la pista puede seguir abierta.',obra:'Hay personal, equipos o trabajos cerca. Se pide precaución.',aviso:'Informa un cambio de procedimiento, carta o espacio aéreo. No cierra nada en plataforma.'};
  const QOP={si:'Toca vuelos de pasajeros o carga que trabajan en T1, T2 (Puente Aéreo) o la zona de carga: su posición, la pista o una calle por donde ruedan.',proc:'Lo aplican las tripulaciones y el despacho al planear el vuelo.',no:'Solo toca hangares, aviación general, militar o mantenimiento.',rev:'El texto no alcanza para asegurar a quién afecta. Confírmalo.'};
  const QAV=[['A','menos de 15 m','avionetas'],['B','15 a menos de 24 m','ATR 42, aviones regionales pequeños'],['C','24 a menos de 36 m',MODS.C],['D','36 a menos de 52 m',MODS.D],['E','52 a menos de 65 m',MODS.E],['F','65 a menos de 80 m',MODS.F]];
  const ayudaCat=()=>`<b>Tipo de NOTAM</b><dl class="nt-qc">${Object.keys(QEF).map(k=>`<dt><span class="nt-et${k==='limitada'?' osc':''}" style="--c:${COL[k]}">${NEF[k]}</span></dt><dd>${QEF[k]}</dd>`).join('')}</dl>
    <b>A quién afecta</b><dl class="nt-qc">${Object.keys(QOP).map(k=>`<dt><span class="nt-op ${k}">${COP[k]}</span></dt><dd>${QOP[k]}</dd>`).join('')}</dl>
    <b>Categoría del avión, por envergadura (de punta a punta del ala)</b><dl class="nt-qc">${QAV.map(([c,m,x])=>`<dt><b>${c}</b></dt><dd>${m}. ${x}.</dd>`).join('')}</dl>
    <small class="lp-note">«Hasta categoría C» quiere decir que pasan A, B y C, y que D, E y F no pueden. La clasificación por zona sale de las rutas más cortas del mapa, no de una estadística de la operación.</small>`;

  /* ---------- lo del día ---------- */
  let D=[];
  const momento=()=>ST.min===null?null:ST.dia+ST.min*60;
  const enHora=x=>{const t=momento();return t===null||x.r.some(([a,b])=>t>=a&&t<b);};
  function delDia(){
    /* un día pasado se ve con la lista que había ese día, si se consultó */
    NOTAM.vista(ST.con||(ST.dia<hoy0()?NOTAM.deDia(ST.dia+DIA):null));
    D=NOTAM.todos().map(n=>({n,r:NOTAM.ratos(n,ST.dia,ST.dia+DIA)})).filter(x=>x.r.length);
    D.sort((a,b)=>PESO[a.n.ef]-PESO[b.n.ef]||(b.n.ubicado-a.n.ubicado)||a.r[0][0]-b.r[0][0]||a.n.num.localeCompare(b.n.num));
  }
  const total=x=>x.r.reduce((s,[a,b])=>s+b-a,0);
  const ratosT=x=>total(x)>=DIA-60?'todo el día':x.r.map(([a,b])=>hb(a)+' a '+hbF(b,ST.dia)).join(' · ');

  /* ---------- mapa ---------- */
  const g=S('g',{id:'g-notam'},svg);svg.insertBefore(g,nodesG);
  const gc=S('g',{'pointer-events':'none'},g),gl=S('g',{'pointer-events':'none'},g),gn=S('g',{class:'nt-pin','pointer-events':'none'},svg),gp=S('g',{id:'g-notam-pin'},svg);
  function nombresCalles(){for(const r of new Set(TAXI.map(refDe))){if(!r||r==='CATAM')continue;const L=calle(r).sort((a,b)=>largo(b)-largo(a))[0];if(!L)continue;const p=medio(L),t=S('text',{x:p[0],y:p[1]+11,class:'nt-cal'},gc);t.textContent=r;}}
  let PIN=[],CAJA=null,Z=0;
  function dibuja(){
    gl.replaceChildren();gp.replaceChildren();gn.replaceChildren();PIN=[];const conR=new Set();
    const caja=[];for(const id in nodes)nodes[id].g.classList.remove('nt-psn');
    for(const x of [...D].reverse()){ /* lo más grave encima */
      if(ST.oculto.has(x.n.num))continue;
      const no=!enHora(x),sel=ST.abierto===x.n.num;
      for(const e of x.n.el){const q=geo(e);if(!q)continue;
        const per=e.rol==='permitido',c=per?COL.ok:COL[x.n.ef],k=S('g',{class:'nt-g '+(q.cls||'')+(no?' no':'')+(sel?' sel':''),style:'--c:'+c},gl);
        for(const l of q.l||[]){const d=l.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join('');if(largo(l)<1)continue;S('path',{d,class:'nt-l0'},k);S('path',{d,class:'nt-l'},k);caja.push(...(sel||!ST.abierto?l:[]));}
        if(q.c){S('circle',{cx:q.c[0],cy:q.c[1],r:q.c[2],class:'nt-ci'},k);if(sel||!ST.abierto)caja.push([q.c[0]-q.c[2],q.c[1]-q.c[2]],[q.c[0]+q.c[2],q.c[1]+q.c[2]]);}
        if(e.t==='psn'&&nodes[e.id])nodes[e.id].g.classList.add('nt-psn');
        const nom={calle:'',spot:'Spot ',psn:'PSN ',pista:'Pista ',ayuda:'Ayuda ',punto:''}[e.t]+(e.id||'Punto');
        const que=per?'autorizado':x.n.ef==='limitada'&&x.n.cat?'hasta cat. '+x.n.cat:{cerrada:'cerrado',limitada:'con límite',fuera:'fuera de servicio',obra:'obra',aviso:'aviso'}[x.n.ef];
        const hr=x.n.perm||x.n.fin===Infinity?'permanente':total(x)<DIA-60?ratosT(x).split(' · ')[0].replace(' a ','–')+(x.r.length>1?' +':''):'hasta '+fvDia(x.n.fin).replace(/^\S+ /,'');
        const a=nom+' · '+que,w=Math.max(a.length*14.6,hr.length*12)+26;
        const pin=S('g',{class:'nt-pin'+(no?' no':'')+(sel?' sel':'')+(!per&&x.n.ef==='limitada'||per?' osc':''),'data-n':x.n.num,style:'--c:'+c},gp);
        const ln=S('line',{x1:0,y1:0,x2:0,y2:-40},gn);if(e.t==='calle')conR.add(e.id);S('rect',{x:-w/2,y:-104,width:w,height:66,rx:14},pin);
        const t1=S('text',{x:0,y:-76,'font-size':25},pin);t1.textContent=a;const t2=S('text',{x:0,y:-49,'font-size':20},pin);t2.textContent=no?'no activo a esa hora':hr;
        PIN.push({g:pin,ln,p:q.p,w,sel});
      }
    }
    gc.querySelectorAll('text').forEach(t=>{t.style.display=conR.has(t.textContent)?'none':'';});
    CAJA=caja.length?{x1:Math.min(...caja.map(p=>p[0])),y1:Math.min(...caja.map(p=>p[1])),x2:Math.max(...caja.map(p=>p[0])),y2:Math.max(...caja.map(p=>p[1]))}:null;
    Z=0;escala();
  }
  /* los rótulos conservan su tamaño en pantalla y se apartan entre sí hacia arriba */
  function escala(){
    const z=Math.max(.35,Math.min(12,.5/cam.k));if(Math.abs(z-Z)/z<.02)return;Z=z;
    svg.style.setProperty('--ntz',Math.max(1,z).toFixed(2));
    const pu=[];
    for(const q of [...PIN].sort((a,b)=>b.sel-a.sel||b.p[1]-a.p[1])){let up=0;const cj=()=>[q.p[0]-q.w*z/2,q.p[1]-104*z-up,q.p[0]+q.w*z/2,q.p[1]-38*z-up];
      for(let k=0;k<14;k++){const c=cj(),h=pu.find(o=>c[0]<o[2]&&c[2]>o[0]&&c[1]<o[3]&&c[3]>o[1]);if(!h)break;up+=c[3]-h[1]+5*z;}
      /* demasiados juntos (teléfono): se ve la afectación sin rótulo; al acercar o abrirla aparece */
      const sob=up>104*z*3&&!q.sel;q.g.style.display=q.ln.style.display=sob?'none':'';if(sob)continue;
      pu.push(cj());q.g.setAttribute('transform',`translate(${q.p[0]} ${q.p[1]}) scale(${z.toFixed(3)})`);
      const u=up/z,[re,a,b]=q.g.children;q.ln.setAttribute('y2',-40-u);q.ln.setAttribute('transform',q.g.getAttribute('transform'));re.setAttribute('y',-104-u);a.setAttribute('y',-76-u);b.setAttribute('y',-49-u);}
  }
  const _gc=window.__geoCam;window.__geoCam=function(){_gc();if(!window.__gesto())escala();};
  const chico=()=>matchMedia('(max-width:899px)').matches,panel=$('ntPanel');
  const AERO={x1:4300,y1:700,x2:10900,y2:6700};
  function encuadra(b,ms){
    if(!b)b=AERO;const cw=vw(),ch=vh(),r=panel.getBoundingClientRect(),aba=chico()&&r.width>cw*.6;
    const x1=14,x2=aba?cw-14:r.left-14,y1=Math.max(60,$('fechaVis')?$('fechaVis').getBoundingClientRect().bottom:0)+(aba?80:100), /* deja sitio a los rótulos */y2=aba?r.top-14:ch-30,aw=Math.max(120,x2-x1),ah=Math.max(80,y2-y1),p=160;
    const k=Math.min(.55,clampK(Math.min(aw/(b.x2-b.x1+2*p),ah/(b.y2-b.y1+2*p))));
    goTo({k,cx:(b.x1+b.x2)/2+(cw/2-(x1+aw/2))/k,cy:(b.y1+b.y2)/2+(ch/2-(y1+ah/2))/k},ms===undefined?(chico()?0:260):ms);
  }

  /* ---------- panel ---------- */
  function analisis(){
    const A=D.filter(enHora),cu=t=>new Set(A.flatMap(x=>afecta(x.n).filter(e=>e.t===t).map(e=>e.id)));
    const ca=cu('calle'),sp=cu('spot'),pi=cu('pista'),ps=cu('psn');
    let h=`<div class="nt-kpi"><div><b>${A.length}</b>${A.length===1?'NOTAM activo':'NOTAM activos'}</div><div><b>${ca.size}</b>calles</div><div><b>${pi.size}</b>pistas</div><div><b>${sp.size+ps.size}</b>spots y PSN</div></div>`;
    const c=[],nom=x=>titulo(x.n).replace(/: .*/,'');
    const op=A.filter(x=>x.n.ef!=='aviso');
    const ce=op.filter(x=>x.n.ef==='cerrada'),li=op.filter(x=>x.n.ef==='limitada'),ot=op.filter(x=>x.n.ef==='fuera'||x.n.ef==='obra');
    if(!A.length)c.push(ST.min===null?'No hay NOTAM de El Dorado para este día en la lista cargada.':'A esa hora no hay ninguno activo.');
    else{
      c.push(ce.length?`<b>Cerrado:</b> ${ce.map(x=>esc(nom(x))+' ('+ratosT(x)+')').join('; ')}.`:'Ninguno cierra del todo una pista, calle, spot o PSN.');
      for(const x of li)c.push(`<b>Con límite:</b> ${esc(titulo(x.n).replace(': uso con límite',''))} (${ratosT(x)}).`+(x.n.cat||x.n.env||x.n.el.some(e=>e.rol==='permitido')?' '+efectos(x.n)[0]:''));
      if(ot.length)c.push(`<b>Obras y equipos fuera de servicio:</b> ${ot.map(x=>esc(nom(x))).join('; ')}.`);
      const rep=ordN(A.flatMap(x=>psnDe(x.n)));if(rep.length)c.push(`<b>${rep.length} PSN</b> salen por lo afectado: ${rep.join(', ')}.`);
      const em=D.filter(x=>x.n.ini>=ST.dia&&x.n.ini<ST.dia+DIA),ac=D.filter(x=>x.n.fin>=ST.dia&&x.n.fin<=ST.dia+DIA);
      if(em.length)c.push('Empieza ese día: '+em.map(x=>x.n.num+' a las '+hb(x.n.ini)).join(', ')+'.');
      if(ac.length)c.push('Termina ese día: '+ac.map(x=>x.n.num+' a las '+hbF(x.n.fin,ST.dia)).join(', ')+'.');
      const sm=A.filter(x=>!x.n.ubicado&&x.n.ef!=='aviso');if(sm.length)c.push(`⚠️ Sin ubicar en el mapa: ${sm.map(x=>x.n.num).join(', ')}. Ábrelos y elige dónde van.`);
      const av=A.length-op.length;if(av)c.push(`${av} ${av===1?'es un aviso':'son avisos'} de procedimientos, sin cierre en plataforma.`);
    }
    return h+`<ul class="nt-con">${c.map(x=>'<li>'+x+'</li>').join('')}</ul>`;
  }
  function ficha(x,otro){
    const n=x.n,ab=ST.abierto===n.num,ef=otro?null:!enHora(x);
    const b=otro?'':`<div class="nt-dia24" title="Horas activas del día">${x.r.map(([a,f])=>`<i style="left:${(a-ST.dia)/DIA*100}%;width:${Math.max(.6,(f-a)/DIA*100)}%"></i>`).join('')}${ST.min!==null?`<u style="left:${ST.min/14.4}%"></u>`:''}</div>`;
    const per=n.ini?fvLarga(n.ini).replace(/^\S+ /,'')+' → '+(n.fin===Infinity?(n.sinFecha?'sin fecha de fin legible':n.ufn?'hasta nuevo aviso':'permanente'):fvLarga(n.fin).replace(/^\S+ /,'')):'Permanente';
    let h=`<div class="nt-c${ab?' sel':''}${ef?' off':''}" style="--c:${COL[n.ef]}"><div class="nt-cab">${otro?'':`<input type="checkbox" data-ver="${n.num}" ${ST.oculto.has(n.num)?'':'checked'} aria-label="Ver ${n.num} en el mapa">`}<button data-abre="${n.num}" aria-expanded="${ab}"><span class="nt-et${n.ef==='limitada'?' osc':''}">${NEF[n.ef]}</span>${n.ubicado||n.ef==='aviso'?'':'<small style="display:inline">sin ubicar</small>'}<b>${esc(titulo(n))}</b><small>${n.nums.join(' / ')} · ${otro?per:ratosT(x)}</small>${chipOp(oper(n))}</button></div>${b}`;
    if(ab){
      const ah=Date.now()/1000,falta=n.fin===Infinity?'':ah<n.ini?'Empieza en '+dur(n.ini-ah):ah<n.fin?'Le quedan '+dur(n.fin-ah):'Ya terminó';
      h+=`<div class="nt-det"><dl><dt>Vigencia</dt><dd>${per}${n.est?' <b>(fin estimado)</b>':''}${n.ini?`<br><small>${utc(n.ini)}${n.fin<Infinity?' → '+utc(n.fin):''}</small>`:''}</dd>
        <dt>Duración</dt><dd>${n.fin===Infinity||!n.ini?'Sin fecha de fin':dur(n.fin-n.ini)+' en total. '+falta+'.'}</dd>
        ${otro?'':`<dt>Este día</dt><dd>${ratosT(x)}${total(x)>=DIA-60?'':' ('+dur(total(x))+')'}</dd>`}
        ${n.d?`<dt>Horario</dt><dd>${esc(n.d)} <small>(UTC)</small>${n.horNo?' ⚠️ No pude interpretar este horario: se muestra activo todo el día.':''}</dd>`:''}</dl>
        ${n.exp?`<p>${esc(n.exp)}</p>`:''}<b>A quién afecta</b><ul class="nt-con">${opTxt(n)}</ul>
        <b>Afectación</b><ul class="nt-con">${efectos(n).map(t=>'<li>'+t+'</li>').join('')}</ul>
        ${(x=>x.length?`<b>Límite base, sin el NOTAM</b><ul class="nt-con">${x.map(t=>'<li>'+t+'</li>').join('')}</ul><small class="lp-note">El NOTAM manda sobre la AIP mientras esté vigente. <a href="${AIP.fuentes.aip.u}" target="_blank" rel="noopener">AIP</a> ${AIP.fuentes.aip.f}, leída en una copia de aerocartas.com.</small>`:'')(base(n))}
        <b>${n.res?'Resumen del texto':'Texto original'}</b><div class="nt-raw">${esc(n.nums[0]+'  '+n.texto)}${n.otro?'\n\n'+esc(n.nums[1]+'  '+n.otro):''}</div>
        ${n.res?'<small class="lp-note">Este está resumido. Para el texto completo carga la lista oficial.</small>':''}${n.nota?`<small class="lp-note">${esc(n.nota)}</small>`:''}
        <div class="nt-ubi"><select data-ubi="${n.num}" aria-label="Ubicar en el mapa"><option value="">📍 ${n.ubicado?'Agregar otro lugar':'Ubicar en el mapa'}…</option>${opsUbi()}</select></div>${n.manual?`<button class="pl-b" data-ubq="${n.num}">↺ Volver a lo que dice el texto</button>`:''}</div>`;
    }
    return h+'</div>';
  }
  /* historial: cada consulta con lo que apareció y lo que salió frente a la anterior */
  function historial(){
    const c=NOTAM.hist().c;$('ntHistT').textContent='🗂️ Historial de consultas ('+c.length+')';
    pon('ntHistL',c.length?c.map((x,i)=>{const p=i?new Set(c[i-1].l):null,y=new Set(x.l),nu=p?x.l.filter(n=>!p.has(n)):[],sa=p?[...p].filter(n=>!y.has(n)):[];
      return`<div class="nt-h${NOTAM.viendo===x.ts?' on':''}"><b>${fvLarga(x.ts)}</b> · ${x.l.length} NOTAM<small>${esc(x.f)}</small>${p?`<small>${nu.length?'Nuevos: '+nu.join(', ')+'. ':''}${sa.length?'Ya no están: '+sa.join(', ')+'.':''}${nu.length||sa.length?'':'Sin cambios frente a la anterior.'}</small>`:''}<button class="pl-b" data-con="${x.ts}">👁 Ver ese día</button><button class="pl-b" data-conq="${x.ts}" aria-label="Borrar la consulta del ${fvLarga(x.ts)}">🗑 Borrar</button></div>`;}).reverse().join('')
      :'<p class="pl-vacio">Todavía no hay consultas. Cada vez que cargues la lista queda guardada aquí con su fecha, y podrás ver cómo estaba ese día.</p>');
  }
  let OPU='';
  const opsUbi=()=>OPU||(OPU=[['calle','Calle ',ordN(TAXI.map(refDe).filter(r=>r&&r!=='CATAM'))],['spot','Spot ',ordN(GEO.spots.map(s=>s.id))],['psn','PSN ',ordN(IDS.filter(i=>GEO.pos[i]))],['pista','Pista ',Object.keys(RW)]].map(([t,p,l])=>`<optgroup label="${NT[t][1]}">${l.map(i=>`<option value="${t}|${i}">${p}${i}</option>`).join('')}</optgroup>`).join(''));
  const pon=(id,h)=>{const e=$(id);if(e.__h!==h){e.__h=h;e.innerHTML=h;}};
  const largaF=s=>{const t=Date.parse(s)/1000;return isFinite(t)?fvLarga(t):'';};
  function aviso(){
    const s=NOTAM.estado(),u=s.mio;let a='',nota='',ok=false;
    const horas=t=>(Date.now()/1000-t)/3600;
    if(u&&u.modo==='solo'){const h=horas(u.ts);a=`<b>Falta la verificación de hoy.</b> La última fue hace ${dur(h*3600)}, el ${fvLarga(u.ts)}. Puede haber NOTAM nuevos o cancelados.`;}
    else if(s.emb.robot){const c=Date.parse(s.emb.consulta)/1000;a=c>=hoy0()&&!s.emb.fallo?'':`<b>La actualización automática ${s.emb.fallo?'falló el '+fvLarga(Date.parse(s.emb.fallo.ts)/1000):'de hoy no ha llegado'}.</b> Se usa la última lista buena, del ${fvLarga(c)}. Pueden faltar NOTAM nuevos.`;}
    else a=`<b>Lista por confirmar.</b> La que trae la aplicación es del ${largaF(s.emb.act)}. Pueden faltar NOTAM nuevos y sobrar cancelados. Compárala con la oficial.`;
    const vb=' <button class="pl-b" data-verif>🔄 Verificar los NOTAM de hoy</button>',ver=NOTAM.viendo;
    if(ver)a=`<b>Estás viendo la consulta del ${fvLarga(ver)}.</b> Así estaba la lista en ese momento. <button class="pl-b" data-actual>Volver a la lista de hoy</button>`;
    else{const hc=NOTAM.hist().c;if(ST.dia<hoy0()&&hc.length)a='<b>No hay consultas guardadas de ese día.</b> Se usa la lista actual: pueden faltar NOTAM que ya vencieron.';
      else if(u&&u.modo==='solo'&&u.ts>=hoy0()){pon('ntAviso',`<div class="nt-ok">✔ <b>Verificado hoy a las ${hb(u.ts)}</b> (${u.lista.length} NOTAM de SKBO).${vb.replace('los NOTAM de hoy','otra vez')}</div>`);a='';ok=true;}
      else if(!a){pon('ntAviso',`<div class="nt-ok">✔ <b>Actualizada sola hoy a las ${hb(Date.parse(s.emb.consulta)/1000)}</b> con los PDF de la Aerocivil (${NOTAM.todos().length} NOTAM de SKBO).${vb.replace('los NOTAM de hoy','otra vez')}</div>`+(s.emb.sigue&&s.emb.sigue.length?`<div class="pl-aviso">${esc(s.emb.sigue.join(', '))}: su serie no viene en esos PDF. Se conserva hasta que venza; confírmalo.</div>`:'')+(s.emb.malos&&s.emb.malos.length?`<div class="pl-aviso">No se pudieron leer: ${esc(s.emb.malos.join(', '))}. Revísalos en la lista oficial.</div>`:''));ok=true;}
      else a+=vb;}
    nota=(u?`Cargado por ti: ${esc(u.fuente)}, ${fvLarga(u.ts)} (${u.lista.length} NOTAM). `:'')+(u&&u.modo==='solo'?'':`Lista incluida: ${esc(s.emb.fuente[0].toLowerCase()+s.emb.fuente.slice(1))} del ${largaF(s.emb.act)}. `)+'Horas en hora de Bogotá; el NOTAM las trae en UTC. La afectación la deduce la aplicación del texto: es una ayuda para planear y no reemplaza el NOTAM oficial.';
    if(!ok)pon('ntAviso',a?`<div class="pl-aviso">${a}</div>`:'');pon('ntNota',nota);$('ntQuita').hidden=!u;
  }
  function pinta(enc){
    delDia();
    $('ntFecha').textContent=fvDia(ST.dia);$('ntCal').value=diaIso(ST.dia);
    $('ntHoy').disabled=ST.dia===hoy0();$('ntTodoDia').classList.toggle('on',ST.min===null);$('ntHoraT').textContent=ST.min===null?'--:--':dos(Math.floor(ST.min/60))+':'+dos(ST.min%60);
    aviso();historial();pon('ntRes',analisis());
    const cu={};D.forEach(x=>tipoDe(x.n).forEach(t=>{cu[t]=(cu[t]||0)+1;}));if(ST.fil&&!cu[ST.fil])ST.fil='';
    pon('ntFil',Object.keys(cu).length<2?'':`<button data-fil="" class="${ST.fil?'':'on'}">Todos ${D.length}</button>`+['pista','calle','spot','psn','ayuda','otro'].filter(t=>cu[t]).map(t=>`<button data-fil="${t}" class="${ST.fil===t?'on':''}">${NT[t][1]} ${cu[t]}</button>`).join(''));
    const deO={};D.forEach(x=>{const o=oper(x.n);x.o=[o.c,...o.z];x.o.forEach(k=>{deO[k]=(deO[k]||0)+1;});});if(ST.fo&&!deO[ST.fo])ST.fo='';
    pon('ntFilO',`<button data-fo="" class="${ST.fo?'':'on'}">Todos</button>`+[['si','✈️ '+COP.si],['T1','T1'],['T2','T2'],['carga','Carga'],['proc',COP.proc],['no',COP.no],['rev',COP.rev]].filter(([k])=>deO[k]).map(([k,t])=>`<button data-fo="${k}" class="${ST.fo===k?'on':''}">${t} ${deO[k]}</button>`).join(''));
    pon('ntAl',alertas(true));
    const v=D.filter(x=>(!ST.fil||tipoDe(x.n).includes(ST.fil))&&(!ST.fo||x.o.includes(ST.fo)));
    $('ntListaT').textContent='NOTAM del día ('+v.length+')';
    pon('ntLista',v.map(x=>ficha(x)).join('')||'<p class="pl-vacio">Nada para este día.</p>');
    const ids=new Set(D.map(x=>x.n.num)),ot=NOTAM.todos().filter(n=>!ids.has(n.num)).sort((a,b)=>a.ini-b.ini);
    $('ntOtros').hidden=!ot.length;$('ntOtrosT').textContent='🗓️ De otros días ('+ot.length+')';pon('ntOtrosL',ot.map(n=>ficha({n,r:[]},true)).join(''));
    dibuja();try{leyPinta();}catch(e){}fechaVista(ST.min===null?fvDia(ST.dia)+' · todo el día':ST.dia+ST.min*60);
    if(enc)encuadra(CAJA);
  }
  function abre(num,mover){
    ST.abierto=ST.abierto===num&&!mover?null:num;if(ST.abierto)ST.oculto.delete(num);
    if(ST.abierto&&!D.some(x=>x.n.num===num)){const n=NOTAM.todos().find(z=>z.num===num);if(n&&n.ini){ST.dia=Math.floor((n.ini+BOG)/DIA)*DIA-BOG;ST.min=null;}}
    if(ST.fil&&ST.abierto){const x=NOTAM.todos().find(z=>z.num===num);if(x&&!tipoDe(x).includes(ST.fil))ST.fil='';}
    if(ST.abierto)ST.fo='';
    pinta(true);
    if(ST.abierto){const b=document.querySelector(`#ntLista [data-abre="${num}"]`);if(b)b.closest('.nt-c').scrollIntoView({block:'nearest'});}
  }

  /* ---------- PDF a texto, sin bibliotecas: abre los bloques comprimidos y usa la tabla de letras de cada fuente ---------- */
  async function infla(b){const r=new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')));return new Uint8Array(await r.arrayBuffer());}
  const lat=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return s;};
  function a85(b){const o=[];let g=[];const mete=(g,n)=>{let v=0;for(const x of g)v=v*85+x;for(let k=0;k<n;k++)o.push(Math.floor(v/256**(3-k))&255);};
    for(const c of b){if(c===126)break;if(c<=32)continue;if(c===122&&!g.length){o.push(0,0,0,0);continue;}g.push(c-33);if(g.length===5){mete(g,4);g=[];}}
    if(g.length>1){const n=g.length-1;while(g.length<5)g.push(84);mete(g,n);}return new Uint8Array(o);}
  async function pdfTexto(buf){
    const B=new Uint8Array(buf),s=lat(B),O={},F={};if(!s.slice(0,1024).includes('%PDF'))throw Error('no es un PDF');
    if(/\/Encrypt\s+\d+ \d+ R/.test(s))throw Error('el PDF está protegido');
    const re=/(?:^|[\s>])(\d+)\s+\d+\s+obj\b/g;let m;const ap=[];
    while((m=re.exec(s))){
      const i=re.lastIndex,fin=s.indexOf('endobj',i),st=s.indexOf('stream',i);
      if(st>0&&(fin<0||st<fin)&&/>>\s*$/.test(s.slice(i,st))){
        const dic=s.slice(i,st);let a=st+6;if(s[a]==='\r')a++;if(s[a]==='\n')a++;
        const ln=/\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dic);let z=ln?a+ +ln[1]:-1;if(z<0||!/^\s*endstream/.test(s.slice(z,z+14)))z=s.indexOf('endstream',a);
        O[m[1]]=dic;ap.push([m[1],dic,a,z]);re.lastIndex=z>0?z:i;
      }else{O[m[1]]=s.slice(i,fin<0?s.length:fin);if(fin>0)re.lastIndex=fin;}
    }
    const abre1=async(dic,a,z)=>{let d=B.subarray(a,z);if(/\/ASCII85Decode|\/A85\b/.test(dic))d=a85(d);if(/\/FlateDecode|\/Fl\b/.test(dic)){try{d=await infla(d);}catch(e){let f=d.length;while(f&&(d[f-1]===10||d[f-1]===13))f--;try{d=await infla(d.subarray(0,f));}catch(e2){return'';}}}else if(/\/(LZW|RunLength|ASCIIHex|DCT|Crypt)/.test(dic))return'';return lat(d);};
    for(const [id,dic,a,z] of ap){if(/\/Subtype\s*\/Image|\/FontFile|\/Length1\b/.test(dic))continue;
      if(/\/Type\s*\/ObjStm/.test(dic)){const t=await abre1(dic,a,z),n=+(/\/N\s+(\d+)/.exec(dic)||[])[1],f=+(/\/First\s+(\d+)/.exec(dic)||[])[1],c=t.slice(0,f).trim().split(/\s+/).map(Number);
        for(let k=0;k<n;k++)O[c[2*k]]=t.slice(f+c[2*k+1],k+1<n?f+c[2*k+3]:t.length);}
      else F[id]=()=>abre1(dic,a,z);}
    const ref=(d,k)=>{const x=new RegExp('/'+k+'\\s+(\\d+)\\s+\\d+\\s+R').exec(d||'');return x?x[1]:null;};
    /* contenido de «/k << … >>» o de lo que apunta */
    const sub=(d,k)=>{const r=ref(d,k);if(r)return O[r]||'';const i=(d||'').search(new RegExp('/'+k+'\\s*<<'));if(i<0)return'';let j=d.indexOf('<<',i),n=0,p=j;for(;p<d.length;p++){if(d[p]==='<'&&d[p+1]==='<'){n++;p++;}else if(d[p]==='>'&&d[p+1]==='>'){n--;p++;if(!n)break;}}return d.slice(j,p+1);};
    const hx=h=>{let o='';for(let i=0;i+3<h.length;i+=4)o+=String.fromCharCode(parseInt(h.slice(i,i+4),16));return o;};
    const CM={};
    async function fuente(id){if(CM[id])return CM[id];const d=O[id]||'',o={dos:/\/Type0/.test(d),m:null,w:null,dw:null};
      /* anchos de letra: sin ellos no se sabe si un salto en el renglón es un espacio */
      const arr=(q,k)=>{const r=ref(q,k),t=r?O[r]||'':q.slice(Math.max(0,q.search(new RegExp('/'+k+'\\s*\\['))));let i=t.indexOf('['),n=0,p=i;if(i<0)return'';for(;p<t.length;p++){if(t[p]==='[')n++;else if(t[p]===']'&&!--n)break;}return t.slice(i+1,p);};
      if(o.dos){const h=/\/DescendantFonts\s*(?:\[\s*)?(\d+)\s+\d+\s+R/.exec(d);let q=h?O[h[1]]||'':'';if(/^\s*\[/.test(q)){const z=/(\d+)\s+\d+\s+R/.exec(q);q=z?O[z[1]]||'':'';}
        o.w={};o.dw=+((/\/DW\s+([\d.]+)/.exec(q)||[])[1]||1000);
        for(const x of (/\/W\s*(\[|\d+\s+\d+\s+R)/.test(q)?arr(q,'W'):'').matchAll(/(\d+)\s*(?:\[([^\]]*)\]|(\d+)\s+([\d.]+))/g)){if(x[2]!==undefined)x[2].trim().split(/\s+/).forEach((v,k)=>{o.w[+x[1]+k]=+v;});else for(let k=+x[1];k<=Math.min(+x[3],+x[1]+65535);k++)o.w[k]=+x[4];}
      }else{const f=+((/\/FirstChar\s+(\d+)/.exec(d)||[])[1]||0),l=/\/Widths/.test(d)?arr(d,'Widths').trim().split(/\s+/):[];if(l.length>1){o.w={};l.forEach((v,k)=>{o.w[f+k]=+v;});o.dw=500;}}const tu=ref(d,'ToUnicode');
      if(tu&&F[tu]){const t=await F[tu]();o.m={};
        const cs=/begincodespacerange\s*<([0-9a-f]+)>/i.exec(t);if(cs)o.dos=cs[1].length>2;
        for(const b of t.match(/beginbfchar[\s\S]*?endbfchar/g)||[])for(const x of b.matchAll(/<([0-9a-f]+)>\s*<([0-9a-f\s]+)>/gi))o.m[parseInt(x[1],16)]=hx(x[2].replace(/\s/g,''));
        for(const b of t.match(/beginbfrange[\s\S]*?endbfrange/g)||[])for(const x of b.matchAll(/<([0-9a-f]+)>\s*<([0-9a-f]+)>\s*(?:<([0-9a-f]+)>|\[([^\]]*)\])/gi)){const a=parseInt(x[1],16),z=Math.min(parseInt(x[2],16),a+65535);
          if(x[3]){const u=hx(x[3]),c=u.charCodeAt(u.length-1);for(let k=a;k<=z;k++)o.m[k]=u.slice(0,-1)+String.fromCharCode(c+k-a);}else (x[4].match(/<[^>]*>/g)||[]).forEach((q,k)=>{o.m[a+k]=hx(q.slice(1,-1));});}}
      return CM[id]=o;}
    const pag=[],vis=new Set(),baja=(id,her)=>{if(vis.has(id))return;vis.add(id);const d=O[id]||'';const rs=/\/Resources/.test(d)?sub(d,'Resources'):her;
      if(/\/Kids\s*\[/.test(d))for(const x of /\/Kids\s*\[([^\]]*)\]/.exec(d)[1].matchAll(/(\d+)\s+\d+\s+R/g))baja(x[1],rs);else if(/\/Type\s*\/Page\b/.test(d))pag.push([d,rs]);};
    for(const k in O)if(/\/Type\s*\/Catalog/.test(O[k])){const p=ref(O[k],'Pages');if(p)baja(p,'');}
    if(!pag.length)for(const k in O)if(/\/Type\s*\/Page\b(?!s)/.test(O[k]))pag.push([O[k],sub(O[k],'Resources')]);
    const ES={n:'\n',r:'\r',t:'\t',b:'\b',f:'\f'};let out='';
    for(const [d,rs] of pag){
      const fs={};for(const x of sub(rs,'Font').matchAll(/\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g))fs[x[1]]=x[2];
      const cn=/\/Contents\s*\[([^\]]*)\]/.exec(d),ids=cn?[...cn[1].matchAll(/(\d+)\s+\d+\s+R/g)].map(x=>x[1]):[ref(d,'Contents')];
      let c='';for(const i of ids)if(F[i])c+=await F[i]()+'\n';
      const tk=/\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()])*\))*\)|<[0-9a-fA-F\s]*>|\/[^\s\/<>\[\]()]+|\[|\]|[-+]?\d*\.?\d+|[A-Za-z'"*]+/g;
      let pila=[],fu={dos:false,m:null,w:null},x=0,y=0,yl=0,pen=0,esc1=1,tam=1,q,arr=null;
      const dec=t=>{let b=[];if(t[0]==='<'){const h=t.slice(1,-1).replace(/\s/g,'');for(let i=0;i<h.length;i+=2)b.push(parseInt(h.slice(i,i+2).padEnd(2,'0'),16));}
        else{const u=t.slice(1,-1);for(let i=0;i<u.length;i++){if(u[i]!=='\\'){b.push(u.charCodeAt(i)&255);continue;}const o=/^[0-7]{1,3}/.exec(u.slice(i+1,i+4));if(o){b.push(parseInt(o[0],8)&255);i+=o[0].length;}else{i++;if(u[i]==='\n')continue;if(u[i]==='\r'){if(u[i+1]==='\n')i++;continue;}b.push((ES[u[i]]||u[i]||'').charCodeAt(0));}}}
        const av=k=>{pen+=(fu.w?fu.w[k]!==undefined?fu.w[k]:fu.dw:500)/1000*tam*esc1;};
        let r='';if(fu.dos)for(let i=0;i+1<b.length;i+=2){const k=b[i]*256+b[i+1];av(k);r+=fu.m?(fu.m[k]||''):String.fromCharCode(k);}else for(const k of b){av(k);r+=fu.m&&fu.m[k]!==undefined?fu.m[k]:String.fromCharCode(k);}return r;};
      const sal=()=>{const s1=tam*esc1,sig=Math.abs(y-yl)>s1*.3;if(out&&!/\s$/.test(out)){if(sig)out+='\n';else if(!fu.w||x-pen>s1*.16||x-pen<-s1*2)out+=' ';}yl=y;pen=x;};
      while((q=tk.exec(c))){const t=q[0],a=t[0];
        if(t==='['){arr=[];continue;}if(t===']'){pila.push(arr||[]);arr=null;continue;}
        if(a==='('||a==='<'||a==='/'||/[-+\d.]/.test(a)){(arr||pila).push(t);continue;}
        const N=k=>+pila[pila.length-k]||0;
        if(t==='Tf'){const k=fs[String(pila[pila.length-2]||'').slice(1)];if(k)fu=await fuente(k);tam=Math.abs(N(1))||1;}
        else if(t==='Td'||t==='TD'){x+=N(2)*esc1;y+=N(1)*esc1;sal();}
        else if(t==='Tm'){esc1=Math.hypot(N(6),N(5))||1;x=N(2);y=N(1);sal();}
        else if(t==='T*'){y-=tam*esc1*1.2;sal();}
        else if(t==='BT'){x=0;y=0;esc1=1;}
        else if(t==='Tj')out+=dec(String(pila.pop()||'()'));
        else if(t==="'"||t==='"'){y-=tam*esc1*1.2;sal();out+=dec(String(pila.pop()||'()'));}
        else if(t==='TJ')for(const e of pila.pop()||[])out+=e[0]==='('||e[0]==='<'?dec(e):(pen-=+e/1000*tam*esc1,+e<-180?' ':'');
        pila=[];}
      out+='\n';
    }
    return out;
  }

  /* ---------- cargar ---------- */
  const limpiaHtml=t=>/<\w+[^>]*>/.test(t)?new DOMParser().parseFromString(t.replace(/<(br|\/p|\/div|\/tr|\/li)[^>]*>/gi,'\n'),'text/html').body.textContent:t;
  function usa(txt,fuente,pdf){
    const r=NOTAM.lista(limpiaHtml(txt)),R=$('ntCargaR');let h='';
    if(!r.lista.length&&!r.baja.length){h=`<div class="pl-aviso"><b>No encontré NOTAM de SKBO</b> en ${esc(fuente)}. ${r.fuera.length?r.fuera.length+' son de otros aeropuertos. ':''}La lista que tenías no cambió. Cada uno debe traer su número (C1234/26) y los campos A), B), C) y E).</div>`;R.innerHTML=h;return false;}
    const sg=pdf&&$('ntSolo').checked?NOTAM.sigue(NOTAM.crudos(),r,Date.now()/1000):[];
    let hi=true;try{hi=NOTAM.guarda(r.lista.concat(sg),$('ntSolo').checked?'solo':'suma',fuente,r.baja);}catch(e){R.innerHTML='<div class="pl-aviso">No se pudo guardar en este navegador.</div>';return false;}
    R.innerHTML=`<p class="pl-ok">✔ ${r.lista.length} NOTAM de SKBO cargados.${r.fuera.length?' '+r.fuera.length+' de otros aeropuertos no se tomaron.':''}${hi?' La consulta quedó en el historial.':' El navegador no tiene espacio para el historial.'}</p>`+(sg.length?`<div class="pl-aviso">Conservé ${esc(sg.map(x=>x.n).join(', '))}: su serie no viene en esos PDF y sigue vigente. Confírmalo con la lista oficial.</div>`:'')+(r.malos.length?`<div class="pl-aviso">No pude leer ${r.malos.length}: ${esc(r.malos.slice(0,12).join(', '))}${r.malos.length>12?'…':''}. Revísalos en la lista oficial.</div>`:'');
    ST.abierto=null;ST.con=null;ST.oculto.clear();pinta(true);return true;
  }
  $('ntLee').onclick=()=>{const t=$('ntTxt').value.trim();if(!t){toast('Pega primero el texto de los NOTAM.',true);return;}if(usa(t,'texto pegado'))$('ntTxt').value='';};
  $('ntArch').onclick=()=>$('ntFile').click();
  $('ntFile').onchange=async e=>{
    const fs=[...e.target.files];e.target.value='';if(!fs.length)return;let t='',mal=[];$('ntCargaR').textContent='Leyendo…';
    for(const f of fs){try{const b=await f.arrayBuffer();const x=/\.pdf$/i.test(f.name)||lat(new Uint8Array(b.slice(0,5)))==='%PDF-'?await pdfTexto(b):new TextDecoder().decode(b);if(!/[A-Z]{3}/i.test(x))throw Error('no tiene texto que se pueda leer');t+=x+'\n\n';}catch(er){mal.push(f.name+' ('+er.message+')');}}
    /* si falló alguno, la lista no está completa: no se reemplaza nada */
    if(mal.length){$('ntCargaR').innerHTML=`<div class="pl-aviso"><b>No pude leer ${esc(mal.join(', '))}</b>. No cambié la lista. Abre el PDF, selecciona todo, cópialo y pégalo aquí.</div>`;return;}
    usa(t,fs.map(f=>f.name).join(', '),true);
  };
  $('ntQuita').onclick=()=>{NOTAM.quita();$('ntCargaR').textContent='';ST.abierto=null;ST.oculto.clear();pinta(true);};

  /* ---------- v136: consulta y análisis del día elegido (#ntInf) ----------
     Al elegir la fecha se busca en el sitio si hay una lista más nueva, se toma la que corresponde a ese día
     (la consulta guardada, si es un día pasado) y se arma el informe.  A la Aerocivil no la consulta la página:
     lo hace el robot diario (tools/notam_robot.mjs), solo con su permiso. */
  const INF=$('ntInf');let QC={ts:0,red:''},turno=0;
  const MIN0=Date.UTC(2020,0,1)/1000;
  async function trae(){
    return NOTAM.trae();
  }
  async function consulta(d){
    const yo=++turno;ST.min=null;if(d!==ST.dia){ST.dia=d;ST.con=null;}ST.abierto=null;ST.oculto.clear();
    INF.classList.add('open');document.body.classList.add('nt-inf');$('ntInfCal').value=diaIso(d);
    $('ntInfB').setAttribute('aria-busy','true');$('ntInfE').textContent='🔄 Consultando los NOTAM del '+fvDia(d)+'…';
    const red=await trae();if(yo!==turno)return; /* eligieron otra fecha mientras tanto */
    QC={ts:Date.now()/1000,red};pinta(true);informe();$('ntInfB').scrollTop=0;
  }
  function cierraInf(){turno++;INF.classList.remove('open');document.body.classList.remove('nt-inf');pinta(true);}
  /* de qué lista salió y cuánto confiar en ella: [frase, si hay que advertir] */
  function origen(){
    const s=NOTAM.estado(),u=s.mio,v=NOTAM.viendo,o=[];let mal=false;
    if(v)o.push(`Se usó la consulta guardada del <b>${fvLarga(v)}</b>, como estaba la lista ese día.`);
    else{
      if(u&&u.modo==='solo'){const viejo=u.ts<hoy0();mal=viejo;o.push(`Lista oficial que cargaste el <b>${fvLarga(u.ts)}</b> (${esc(u.fuente)}).`+(viejo?' Falta la verificación de hoy.':''));}
      else if(s.emb.robot){const c=Date.parse(s.emb.consulta)/1000;mal=c<hoy0()||!!s.emb.fallo;o.push(`Lista oficial bajada sola el <b>${fvLarga(c)}</b>.`+(mal?' La actualización automática más reciente no llegó o falló.':''));}
      else{mal=true;o.push(`Lista del ${esc(s.emb.fuente[0].toLowerCase()+s.emb.fuente.slice(1))} del <b>${largaF(s.emb.act)}</b>${u?', más lo que cargaste el '+fvLarga(u.ts):''}. Está por confirmar con la lista oficial.`);}
      if(ST.dia<hoy0()){mal=true;o.push('No hay una consulta guardada de ese día: pueden faltar NOTAM que ya vencieron.');}
      else if(ST.dia>hoy0())o.push('Es un día futuro: pueden publicarse NOTAM nuevos antes de esa fecha.');
      if(QC.red==='nueva')o.push('Se encontró una lista más nueva y ya está aplicada.');
      if(QC.red==='sin')o.push('Sin conexión con el sitio: se usó la lista guardada en este equipo.');
    }
    return[o.join(' '),mal];
  }
  /* qué pasa, en una o dos frases sencillas */
  function describe(n){
    const E=afecta(n).filter(e=>e.t!=='punto'),art={calle:['la calle ','las calles '],spot:['el spot ','los spots '],psn:['la PSN ','las PSN '],pista:['la pista ','las pistas '],ayuda:['la ayuda de la cabecera ','las ayudas de las cabeceras ']};
    if(n.exp)return n.exp;if(n.res||!E.length)return n.texto;
    const q=junta(Object.keys(art).map(t=>{const l=E.filter(e=>e.t===t);return l.length?art[t][l.length>1?1:0]+junta(l.map(e=>e.id+(e.tramo?' (entre '+tr(e)+')':''))):'';}).filter(Boolean));
    const v=E.length>1,per=n.el.filter(e=>e.rol==='permitido').map(e=>e.id);
    let t=q[0].toUpperCase()+q.slice(1)+' '+{cerrada:v?'no se pueden usar':'no se puede usar',limitada:v?'se pueden usar, pero con límite':'se puede usar, pero con límite',fuera:v?'están fuera de servicio':'está fuera de servicio',obra:v?'tienen una obra en curso':'tiene una obra en curso',aviso:v?'tienen un aviso':'tiene un aviso'}[n.ef];
    if(n.cat)t+=': solo aviones de categoría '+n.cat+' o menor';else if(n.env)t+=': solo aviones de hasta '+String(n.env).replace('.',',')+' m de envergadura';
    if(per.length)t+=(n.cat||n.env?'. ':': ')+(n.cat||n.env?(n.motor?'El':'La'):(n.motor?'el':'la'))+(n.motor?' encendido de motores':' operación')+' solo se permite en '+(per.length>1?'los spots ':'el spot ')+junta(per);
    return t+'.';
  }
  const vig=n=>n.ini?fvLarga(n.ini)+' → '+(n.fin===Infinity?(n.sinFecha?'sin fecha de fin legible':n.ufn?'hasta nuevo aviso':'permanente'):fvLarga(n.fin)+(n.est?' (fin estimado)':'')):'Permanente';
  const queda=n=>{const f=ST.dia+DIA;return n.fin===Infinity?'Sin fecha de fin.':(n.ini?dur(n.fin-n.ini)+' en total. ':'')+(n.fin<=f?'Termina ese día.':'Después de ese día le quedan '+dur(n.fin-f)+'.');};
  const GR=[['cerrada','Cerrado'],['limitada','Con límite'],['fuera','Fuera de servicio'],['obra','Obras'],['aviso','Avisos de procedimientos']];
  function informe(){
    const [o,mal]=origen(),op=D.filter(x=>x.n.ef!=='aviso');
    $('ntInfE').textContent=`Consulta hecha el ${fvLarga(QC.ts)} · ${D.length} ${D.length===1?'NOTAM vigente':'NOTAM vigentes'}`;
    let h=`<h2 class="ni-t">Análisis de los NOTAM del ${fvDia(ST.dia)}</h2><div class="${mal?'pl-aviso':'nt-ok'}">${o}${mal?' <button class="pl-b ni-no" data-ni="verif">🔄 Verificar con la lista oficial</button>':''}</div>`;
    h+=`<section class="ni-s"><h3>🚨 Alertas de operación en T1, T2 y carga</h3>${alertas(false)}</section><section class="ni-s"><h3>Resumen del día</h3>${analisis()}</section>`;
    if(op.length)h+=`<section class="ni-s"><h3>Horas de cada afectación</h3><div class="ni-h"><span></span><span class="ni-e">${[0,6,12,18,24].map(k=>'<i style="left:'+k/24*100+'%">'+dos(k)+'</i>').join('')}</span></div>${op.map(x=>`<div class="ni-h"><span>${esc(titulo(x.n).replace(/: .*/,''))}</span><span class="ni-b" style="--c:${COL[x.n.ef]}" title="${ratosT(x)}">${x.r.map(([a,f])=>`<i style="left:${(a-ST.dia)/DIA*100}%;width:${Math.max(.6,(f-a)/DIA*100)}%"></i>`).join('')}</span></div>`).join('')}</section>`;
    for(const [ef,nom] of GR){const l=D.filter(x=>x.n.ef===ef);if(!l.length)continue;
      h+=`<section class="ni-s"><h3>${nom} (${l.length})</h3>${l.map(x=>{const n=x.n,b=base(n);return`<article class="ni-c" style="--c:${COL[ef]}"><h4><span class="nt-et${ef==='limitada'?' osc':''}">${NEF[ef]}</span> ${esc(titulo(n))}</h4><small>NOTAM ${n.nums.join(' / ')}</small>
        <p>${esc(describe(n))}</p><dl><dt>Ese día</dt><dd>${ratosT(x)}${total(x)>=DIA-60?'':' ('+dur(total(x))+')'}${n.horNo?' ⚠️ No pude interpretar su horario, confírmalo: '+esc(n.d):''}</dd><dt>Vigencia</dt><dd>${vig(n)}</dd><dt>Duración</dt><dd>${queda(n)}</dd><dt>A quién</dt><dd>${chipOp(oper(n))} ${esc(quien(n))}.</dd></dl>
        ${ef==='aviso'&&!n.ubicado||!efectos(n).length?'':`<b>Qué afecta</b><ul class="nt-con">${efectos(n).map(t=>'<li>'+t+'</li>').join('')}</ul>`}${b.length?`<b>Límite de la AIP, sin el NOTAM</b><ul class="nt-con">${b.map(t=>'<li>'+t+'</li>').join('')}</ul>`:''}
        ${n.res?'<small>Texto resumido: el completo está en la lista oficial.</small>':`<b>Texto original</b><div class="nt-raw">${esc(n.nums[0]+'  '+n.texto)}</div>`}
        ${n.ubicado?`<button class="pl-b ni-no" data-ni="mapa" data-n="${n.num}">🗺️ Ver en el mapa</button>`:''}</article>`;}).join('')}</section>`;}
    h+=`<section class="ni-s"><h3>Qué significa cada categoría</h3>${ayudaCat()}</section>`;
    h+='<small class="lp-note">Horas en hora de Bogotá. La afectación se deduce del texto: es una ayuda para planear y no reemplaza el NOTAM oficial.</small>';
    $('ntInfC').innerHTML=h;$('ntInfB').removeAttribute('aria-busy');
  }
  /* el informe en texto, para pegarlo en un correo o en WhatsApp */
  function informeTxt(){
    const pl=h=>new DOMParser().parseFromString(h,'text/html').body.textContent.replace(/\s+/g,' ').trim(),o=[`NOTAM DE EL DORADO · ${fvDia(ST.dia)}`,`Consulta: ${fvLarga(QC.ts)}`,pl(origen()[0]),''];
    if(!D.length)o.push('No hay NOTAM vigentes para ese día en la lista usada.');
    for(const [ef,nom] of GR){const l=D.filter(x=>x.n.ef===ef);if(!l.length)continue;o.push(nom.toUpperCase());
      for(const x of l)o.push(`• ${titulo(x.n)} (${x.n.nums.join(' / ')})`,`  ${describe(x.n)}`,`  Ese día: ${ratosT(x)}. Vigencia: ${vig(x.n)}.`,`  Afecta: ${donde(oper(x.n))}. ${quien(x.n)}.`);o.push('');}
    return o.join('\n').trim();
  }
  $('ntInfX').onclick=cierraInf;$('ntInfo').onclick=()=>consulta(ST.dia);
  $('ntInfAnt').onclick=()=>consulta(ST.dia-DIA);$('ntInfSig').onclick=()=>consulta(ST.dia+DIA);$('ntInfHoy').onclick=()=>consulta(hoy0());
  $('ntInfImp').onclick=()=>window.print();
  $('ntInfCop').onclick=async()=>{try{await navigator.clipboard.writeText(informeTxt());toast('Análisis copiado.');}catch(e){toast('El navegador no dejó copiar.',true);}};
  addEventListener('keydown',e=>{if(e.key==='Escape'&&INF.classList.contains('open'))cierraInf();});
  INF.addEventListener('click',e=>{const b=e.target.closest('[data-ni]');if(!b)return;
    if(b.dataset.ni==='mapa'){cierraInf();panel.classList.remove('min');abre(b.dataset.n,true);}
    else{cierraInf();const x=$('ntCarga');panel.classList.remove('min');x.open=true;x.scrollIntoView({block:'start'});}});

  /* ---------- botones ---------- */
  const irDia=d=>{ST.dia=d;ST.con=null;ST.abierto=null;pinta(true);};
  $('ntAnt').onclick=()=>irDia(ST.dia-DIA);$('ntSig').onclick=()=>irDia(ST.dia+DIA);$('ntHoy').onclick=()=>irDia(hoy0());
  /* elegir la fecha hace la consulta; al escribirla con el teclado se espera a que el año esté completo */
  $('ntCal').onchange=$('ntInfCal').onchange=e=>{const t=Date.parse(e.target.value+'T00:00:00Z')/1000;if(isFinite(t)&&t>=MIN0)consulta(t-BOG);};
  $('ntTodoDia').onclick=()=>{ST.min=null;pinta(false);};
  let cuadro=0;$('ntHora').oninput=e=>{ST.min=+e.target.value;cancelAnimationFrame(cuadro);cuadro=requestAnimationFrame(()=>pinta(false));};
  $('ntTodos').onclick=()=>{ST.oculto.clear();pinta(true);};
  $('ntNinguno').onclick=()=>{D.forEach(x=>ST.oculto.add(x.n.num));ST.abierto=null;pinta(false);};
  $('ntMin').onclick=()=>panel.classList.toggle('min');
  $('ntTodo').onclick=()=>{ST.abierto=null;ST.oculto.clear();pinta(true);};
  panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if('verif' in d){const x=$('ntCarga');x.open=true;x.scrollIntoView({block:'start'});}
    else if('actual' in d)irDia(hoy0());
    else if(d.con){const t=+d.con;irDia(Math.floor((t+BOG)/DIA)*DIA-BOG);ST.con=t;pinta(true);$('ntBody').scrollTop=0;}
    else if(d.conq){NOTAM.olvidaCon(+d.conq);ST.con=null;pinta(false);}
    else if(d.abre)abre(d.abre);else if('fil' in d){ST.fil=d.fil;pinta(false);}else if('fo' in d){ST.fo=d.fo;pinta(false);}
    else if(d.ubq){NOTAM.ubica(d.ubq,null);pinta(true);}});
  panel.addEventListener('change',e=>{const d=e.target.dataset;
    if(d.ver){if(e.target.checked)ST.oculto.delete(d.ver);else{ST.oculto.add(d.ver);if(ST.abierto===d.ver)ST.abierto=null;}pinta(false);}
    else if(d.ubi&&e.target.value){const n=NOTAM.todos().find(x=>x.num===d.ubi),v=e.target.value.split('|');
      NOTAM.ubica(d.ubi,[...n.el.filter(x=>x.ok&&x.t!=='punto').map(x=>[x.t,x.id]),v]);pinta(true);}});
  /* tocar un rótulo del mapa abre su NOTAM (el mapa captura el puntero) */
  let toque=null;
  svg.addEventListener('pointerdown',e=>{const t=e.target.closest&&e.target.closest('.nt-pin');toque=t&&!toque?{n:t.dataset.n,x:e.clientX,y:e.clientY,p:e.pointerId}:null;});
  svg.addEventListener('pointerup',e=>{const t=toque;toque=null;if(t&&t.p===e.pointerId&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<8){panel.classList.remove('min');abre(t.n,true);}});
  svg.addEventListener('pointercancel',()=>{toque=null;});
  /* tocar una PSN dice si algún NOTAM del día la toca */
  handleNodeTap=function(id){const x=D.filter(z=>enHora(z)&&psnDe(z.n).includes(id));if(x.length)abre(x[0].n.num,true);else toast('PSN '+id+': ningún NOTAM de este día la nombra ni toca su salida.');};

  panel.hidden=false;LAY.ocu=false;try{applyLayers();render();}catch(e){}
  window.__notam={ST,colores:()=>{const v=D.filter(x=>!ST.oculto.has(x.n.num)&&x.n.ubicado),o=new Set(v.filter(enHora).map(x=>x.n.ef));if(v.some(x=>!enHora(x)))o.add('no');if(v.some(x=>x.n.el.some(e=>e.rol==='permitido')))o.add('ok');return o;},pinta,abre,irDia,consulta,informeTxt,describe,oper,quien,donde,ratosT,NEF,tr,alertas,psnDe,diaIso,usa,pdfTexto,geo,titulo,efectos,base,get D(){return D;}};
  $('ntCatC').innerHTML=ayudaCat();
  nombresCalles();pinta(false);setTimeout(()=>encuadra(CAJA,0),500);
  trae().then(r=>{if(r==='nueva')pinta(false);}); /* v144: al abrir se busca sola la lista publicada */
})();
