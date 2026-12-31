/* ===================== v160, v164: LOS VUELOS QUE USA EL INTERIOR DE LA TERMINAL =====================
   De las estancias del día a los vuelos que mueve el modelo de src/terminal/3d/. Lo usan la página terminal/ (55) y la simulación (53a).
   L: [{s: estancia, ll: minuto en que llega a la PSN o null, sa: minuto en que sale o null}]; lugar: origen y destino por vuelo.
   - `vuelos`: todo lo que va a una sala: {p: PSN, s: sala, z: nal/int, cd: aerolínea, an: nombre, m: modelo, c: categoría,
     ll/sa: minuto en que llega a la PSN y en que sale, vl/vs: vuelo que llega y que sale, o/d: origen y destino}.
   - `acc`: los de las PSN del Swing gate en el formato de esa app; `tk` los une con los de arriba. */
function vuelosTerminal(L,lugar){
  const SGP={'15':{nal:'C5'},'17':{nal:'C6',int:'B8'},'19':{nal:'C7A',int:'B7A'},'20':{nal:'C7B',int:'B7B'},'22':{nal:'C8',int:'B6'},'24':{nal:'C9',int:'B5'},'27':{int:'B3'}};
  /* v177: los nacionales de JetSMART, Clic y SATENA salen y llegan por la Terminal 2 aunque el avión esté en otra PSN (62 a 68, o la que usó para el Santiago):
     sus pasajeros no van a una sala de la Terminal 1. El 5870 y el 5871 de JetSMART son los de Santiago */
  const deT2=(v,s)=>v?/^(JA|VE|9R|JEC|EFY|NSE) ?(?!587\d)\d/.test(String(v).toUpperCase()):s.z!=='int'&&/^(JA|VE|9R)$/.test(s.cd||'');
  /* v187: la sala que se anuncia es la de esa PSN; si el avión quedó en otra, vale la sala de donde está (antes decía «sala A3» y el camino iba a la B1) */
  const deEsta=(p,z)=>PSN_SALA[p]&&PSN_SALA[p][z]||'';
  const V=[],A=[];let fuera=0;
  /* v184: salas C4 y B4 (piso 1, en bus): los vuelos que el tablero manda ahí y, si no trae la sala, los de LATAM en una PSN remota (supuesto) */
  const vaC4=(s,p)=>/^[BC]4/.test(s.sala||'')||s.cd==='LA'&&p[0]!=='F'&&!SGP[p]&&!PSN_SALA[p]&&!/^(A7|A9|D6)/.test(s.sala||'');
  for(let {s,psn,ll,sa} of L){if(s.carga||s.ga||!(psn||s.psn)||/^carga$/.test(s.z||''))continue;const p=String(psn||s.psn),sg=SGP[p];
    if(p[0]!=='F'&&!sg&&vaC4(s,p)&&!deT2(s.vuelo,s)){if(sa!=null&&sa>15)V.push({p,c4:1,s:/^[BC]4/.test(s.sala||'')?s.sala:'',z:s.z==='int'?'int':'nal',cd:s.cd||'',an:(s.nom||'').replace(/ *\(.*/,''),m:s.modelo||'',c:s.cat||'C',ll:null,sa,vl:'',vs:s.vuelo||'',o:'',d:lugar['s'+s.vuelo]||''});continue;}
    if(!sg&&p[0]!=='F'&&!PSN_SALA[p])continue;
    let z=s.z==='int'?'int':'nal';if(sg&&!sg[z])z=sg.nal?'nal':'int';
    if(PSN_SALA[p]&&!PSN_SALA[p][z]){fuera++;continue;} /* la PSN no tiene sala para ese tipo de vuelo */
    if(p[0]!=='F'){if(deT2(s.vin,s))ll=null;if(deT2(s.vuelo,s))sa=null;}
    if((ll==null||ll>=1440)&&sa==null)continue;
    const v={p,s:sg?sg[z]:deEsta(p,z),
     z,cd:s.cd||'',an:(s.nom||'').replace(/ *\(.*/,''),m:s.modelo||'',c:s.cat||'C',ll:ll!=null&&ll<1440?ll:null,sa,vl:s.vin||'',vs:sa!=null?s.vuelo||'':'',o:lugar['l'+s.vin]||'',d:lugar['s'+s.vuelo]||''};
    if(v.sa!=null&&v.ll!=null&&v.sa-v.ll<25)v.sa=v.ll+25;V.push(v);
    if(sg){const r='t'+V.length,n=v.an?'Vuelo de '+v.an:'Sin número';
      if(v.ll!=null)A.push({psn:p,acc:'des',tipo:z,ini:v.ll,dur:20,r,tk:p+'|d|'+v.ll,v:(v.vl||n)+(v.o?' · de '+v.o:'')});
      if(v.sa!=null&&v.sa>15){const an=Math.min(z==='int'?60:40,v.ll!=null?v.sa-v.ll-22:99,v.sa);if(an>=10)A.push({psn:p,acc:'emb',tipo:z,ini:v.sa-an,dur:an,r,tk:p+'|e|'+v.sa,v:(v.vs||n)+(v.d?' · '+v.d:'')});}}
  }
  return{vuelos:V,acc:A,fuera};}
/* origen y destino por vuelo: los del día de ejemplo y, con `hoy`, los del itinerario del robot */
function lugaresVuelo(hoy){const M={};for(const s of (OPER&&OPER.salidas)||[])M['s'+s.v]=s.d||'';
  if(hoy&&typeof RDAT!=='undefined')try{for(const d of RDAT.it?Object.values(RDAT.it.dias):[])for(const k of ['ll','sa'])for(const r of rdL(d[k])){const c=r[4]&&(typeof aeroNom==='function'?aeroNom(r[4]):r[4]);if(c)M[(k==='ll'?'l':'s')+perVueloStd(r[0])]=c;}
    /* v172: la tabla abierta de rutas trae más nombres que el robot, y no confunde aeropuertos vecinos */
    for(const f of SEMR.filas||[])if(f.k==='A'||f.k==='D'){const l=f.k==='A',cs=l?f.vin:f.v,a=FUE.ruta(cs,l?0:1);if(a)M[(l?'l':'s')+perVueloStd(cs)]=aeroNom(a);}}catch(e){}
  return M;}
