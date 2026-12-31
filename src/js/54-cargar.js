/* ===================== v165: «📂 CARGAR ARCHIVOS» =====================
   Un solo botón (Menú de cada sección, menú de inicio y Ocupación) para cualquier archivo con información:
   Excel, CSV, PDF, texto o JSON.  Lee (ARCH, 42d-leer-archivos.js), dice qué encontró y, al confirmar, lo guarda:
   - vuelos (itinerario, PSN asignadas, traslados) -> PERVUE y CG (42e-mezcla-archivos.js); sus salas, a 36-salas-hist.js;
   - restricciones del operador -> ROPER.suma (30b), con la clave de edición;   - NOTAM -> NOTAM.guarda;   - tablero de salidas -> psn_v103_tablero;   - aviones parqueados (ADS-B) -> VIVO.op.
   Nada se guarda hasta tocar «Cargar».  Todo queda en este navegador.  Se abre con window.__cargar.abre() o con #cargar. */
(function(){
  const KCOL='psn_v165_cols',TK='psn_v103_tablero',hoy=()=>perISO(Date.now()/1000);
  const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')||d;}catch(e){return d;}};
  const pl=(n,a,b)=>n.toLocaleString('es-CO')+' '+(n===1?a:b);
  const fd=d=>{const x=perMedianoche(d);return x?fvDia(x):d;};
  const rg=(a,b)=>a===b||!b?fd(a):fd(a)+' a '+fd(b);
  const PIDE=location.hash==='#cargar';
  let IT=[],dl=null,modoV='cambia',solo=null,ocupado=false;
  const Q=s=>dl.querySelector(s);

  /* ---------- entender lo que llegó ---------- */
  function deHoja(nombre,h){
    const T=ARCH.tabla(h.f,{nombre,hoja:h.n,guardado:lee(KCOL,{})});if(!T)return null;
    const c=ARCH.clase(T);if(!c)return null;
    const it={k:c,nombre,hoja:h.n,T,utc:T.utc,fecha:T.fecha||hoy(),pideF:c==='vuelos'&&!ARCH.tieneF(T)&&!T.fecha};
    calcula(it);return it;}
  function calcula(it){
    if(it.k==='vuelos'){
      const r=ARCH.vuelos(it.T,{fecha:it.fecha,utc:it.utc});Object.assign(it,r);
      const c={A:0,D:0,T:0};let psn=0,sala=0;const raro=[],d=new Set();
      for(const y of r.filas){if(y.k==='R'){c.A+=y.ti?1:0;c.D++;}else c[y.k]++;d.add(y.f);if(y.psn||y.pi)psn++;if(y.p)sala++;
        const p=y.psn||y.pi,m=y.m&&catOf(y.m)?y.m:null;if(p&&y.k!=='T'&&(m||y.z==='carga')&&!psnVa(p,m?catOf(m):'E',m,y.z==='carga'))raro.push((y.v||y.vin||y.mat)+' en la '+p);}
      it.c=c;it.psn=psn;it.sala=sala;it.raro=raro;it.d=[...d].sort();
      if(!r.filas.length)it.mal='Reconocí los títulos, pero ninguna fila trae vuelo y hora. Revisa las columnas aquí abajo.';else delete it.mal;
    }else if(it.k==='aviones'){
      const T=it.T,v=(r,c)=>{const i=T.cam.indexOf(c);return i<0?'':r[i];};
      it.L=T.datos.map(r=>vivoFila({psn:v(r,'psn')||v(r,'psnIn'),lat:v(r,'lat'),lon:v(r,'lon'),matricula:v(r,'mat'),vuelo:v(r,'vuelo')||v(r,'vin'),tipo:v(r,'tipo')})).filter(Boolean);
      if(!it.L.length)it.mal='No encontré aviones con PSN o con coordenadas.';else delete it.mal;}
  }
  const RNOT=/\b[A-Z]\s?-?\s?\d{4}\b/;
  async function entiende(f){ /* f: File o {name, texto} */
    const nombre=f.name||'archivo',o=[];
    try{
      const a=f.texto!==undefined?ARCH.deTexto(f.texto,nombre):await ARCH.abre(f);
      if(a.pdf){const t=await PDFTXT.pdfTexto(a.pdf);
        if(!t.trim())throw Error('el PDF es una imagen, sin texto que se pueda leer');
        if(RNOT.test(t)&&NOTAM.lista(t).lista.length)return[{k:'notam',nombre,txt:t,pdf:1,hecho:NOTAM.hechoPdf(a.pdf)}];
        const tb=TBL.leeTablero(t);if(tb.length>4)return[{k:'tablero',nombre,L:tb}];
        throw Error('este PDF no trae NOTAM de El Dorado. Si son vuelos, pide el archivo en Excel o CSV');}
      if(a.json){const j=a.json;
        if(j.centroDeTurno)throw Error('es una copia del Centro de turno: cárgala allá, en Informe');
        if(j.rules&&j.pos)throw Error('es una copia de las reglas: cárgala en el editor de Restricciones');
        if(Array.isArray(j.lista)&&j.lista[0]&&j.lista[0].e)throw Error('ya es una lista de NOTAM de la aplicación: carga el PDF de la Aerocivil');
        const t=ARCH.deJson(j);a.hojas=t?[{n:'',f:t}]:[];}
      if(a.txt&&!/^\s*</.test(a.txt)&&RNOT.test(a.txt)&&NOTAM.lista(a.txt).lista.length)return[{k:'notam',nombre,txt:a.txt}];
      for(const h of a.hojas||[]){
        const op=ROPER.deTabla(h.f,nombre+(h.n?' · '+h.n:''));if(op){o.push({k:'oper',nombre,hoja:h.n,L:op.L,av:op.mal,...(op.L.length?{}:{mal:'No quedó ninguna restricción para cargar.'})});continue;}
        const t=NOTAM.deHoja(h.f);
        if(RNOT.test(t)){const r=NOTAM.lista(t);if(r.lista.length){o.push({k:'notam',nombre,hoja:h.n,txt:t});continue;}}
        const it=deHoja(nombre,h);if(it)o.push(it);}
      if(!o.length&&a.txt){
        if(RNOT.test(a.txt)&&NOTAM.lista(a.txt).lista.length)o.push({k:'notam',nombre,txt:a.txt});
        else{const tb=TBL.leeTablero(a.txt);if(tb.length)o.push({k:'tablero',nombre,L:tb});}}
      if(!o.length)throw Error('no reconocí los datos. Para vuelos hace falta una fila de títulos con el vuelo, la fecha y una hora (mira la plantilla)');
    }catch(e){return o.concat({k:'no',nombre,mal:e.message||'no se pudo leer'});}
    return o;}
  async function recibe(L){
    L=[...L];if(!L.length||ocupado)return;ocupado=true;Q('#cgOk').hidden=true;Q('#cgOk').innerHTML='';
    Q('#cgPie').innerHTML='<p class="cg-lee" role="status">Leyendo '+(L.length===1?'el archivo':L.length+' archivos')+'…</p>';
    await new Promise(r=>setTimeout(r,30));
    for(const f of L)IT.push(...await entiende(f));
    ocupado=false;pinta();const c=Q('#cgLista').firstElementChild;if(c)c.scrollIntoView({block:'nearest'});}

  /* ---------- pantalla ---------- */
  const TIT={vuelos:'✈️ Vuelos',oper:'🚧 Restricciones del operador',notam:'📢 NOTAM',tablero:'🛫 Tablero de salidas',aviones:'📡 Aviones parqueados',no:'⚠️ No se pudo leer'};
  function ejemplo(y){const dd=y.k==='R'&&perISO(y.ti)!==perISO(y.to),hh=t=>perHMde(t)+(dd?' del '+perFecha(t):'');
    const p=x=>x?' en la PSN '+x:'',s=y.p?', sala '+y.p:'';
    if(y.k==='T')return y.mat+' pasa'+(y.po?' de la '+y.po:'')+' a la '+y.psn+' a las '+hh(y.tt);
    if(y.k==='A')return(y.vin||y.mat)+' llega '+hh(y.ti)+p(y.psn);
    if(y.k==='D')return(y.v||y.mat)+' sale '+hh(y.to)+p(y.psn)+s;
    return(y.vin&&y.vin!==y.v?y.vin+' llega ':(y.v||y.vin)+' llega ')+hh(y.ti)+(y.pi&&y.pi!==y.psn?p(y.pi)+' y sale desde la '+y.psn+' a las ':' y sale ')+hh(y.to)+(y.v&&y.vin&&y.vin!==y.v?' como '+y.v:'')+(y.pi?'':p(y.psn))+s;}
  const lst=(L,n)=>L.slice(0,n).map(esc).join(', ')+(L.length>n?' y '+(L.length-n)+' más':'');
  function tarjeta(it,i){
    let h='';
    if(it.k==='vuelos'){
      const c=it.c;
      if(!it.mal)h+='<p><b>'+[c.A&&pl(c.A,'llegada','llegadas'),c.D&&pl(c.D,'salida','salidas'),c.T&&pl(c.T,'traslado','traslados')].filter(Boolean).join(', ')+'</b> · '+rg(it.d[0],it.d[it.d.length-1])+'<br><small>'+(it.psn?pl(it.psn,'fila trae','filas traen')+' PSN':'Sin PSN: se asignan con tus criterios')+(it.sala?' · '+it.sala+' con sala':'')+'</small></p>'+
        '<ul class="cg-ej">'+it.filas.slice(0,3).map(y=>'<li>'+esc(ejemplo(y))+'</li>').join('')+'</ul>';
      if(it.pideF)h+='<label class="cg-f">El archivo no dice la fecha. ¿De qué día son?<input type="date" data-fe="'+i+'" value="'+it.fecha+'"></label>';
      h+='<label class="cg-c"><input type="checkbox" data-utc="'+i+'"'+(it.utc?' checked':'')+'> Las horas están en UTC (se pasan a hora de Bogotá)</label>';
      if(it.malas.length)h+='<p class="cg-av">'+pl(it.malas.length,'fila no se tomó','filas no se tomaron')+' por falta de vuelo u hora: '+lst(it.malas,8)+'.</p>';
      if(it.sinPsn.length)h+='<p class="cg-av">Estas PSN no existen en el mapa y se dejaron vacías: '+lst(it.sinPsn,10)+'.</p>';
      if(it.raro.length)h+='<p class="cg-av">'+pl(it.raro.length,'vuelo trae','vuelos traen')+' una PSN que no va con tus reglas de asignación: '+lst(it.raro,5)+'. Se respeta la del archivo.</p>';
    }else if(it.k==='oper'){
      if(!it.mal)h+='<p><b>'+pl(it.L.length,'restricción','restricciones')+'</b></p><ul class="cg-ej">'+it.L.slice(0,5).map(r=>'<li>'+esc((ROPER.lugar(r)||(r.alc==='zona'?'Sector '+r.lista:(r.alc==='sala'?'Sala ':'PSN ')+r.lista))+': '+MANT_EF_CORTO[r.ef]+(r.ef==='maxcat'?' hasta '+r.max:'')+', '+mantCuando(r))+'</li>').join('')+(it.L.length>5?'<li>y '+(it.L.length-5)+' más</li>':'')+'</ul>';
      if(it.av.length)h+='<p class="cg-av">'+it.av.slice(0,8).map(esc).join('<br>')+(it.av.length>8?'<br>y '+(it.av.length-8)+' avisos más':'')+'</p>';
    }else if(it.k==='aviones'){if(!it.mal)h+='<p><b>'+pl(it.L.length,'avión','aviones')+'</b><br><small>Se cruzan con los datos en vivo, como los de OPAIN.</small></p>';}
    else if(it.k==='tablero')h+='<p><b>'+pl(TBL.tvfAgrupa(it.L).length,'salida','salidas')+'</b> de hoy<br><small>'+it.L.filter(x=>x.s).length+' con sala.</small></p>';
    if(it.mal)h+='<p class="cg-av">'+esc(it.mal[0].toUpperCase()+it.mal.slice(1))+(/[.:)]$/.test(it.mal)?'':'.')+'</p>';
    if(it.T){const T=it.T,us=T.cam.filter(Boolean).length;
      h+='<details class="cg-col" data-det="'+i+'"'+(it.ab||it.mal?' open':'')+'><summary>Columnas: '+us+' usadas'+(T.cab.filter((x,j)=>x&&!T.cam[j]).length?', '+T.cab.filter((x,j)=>x&&!T.cam[j]).length+' sin usar':'')+'</summary><small>Si alguna quedó mal, cámbiala. La próxima vez que cargues un archivo con estos títulos se recuerda.</small><div>'+
        T.cab.map((x,j)=>x?'<label><span title="'+esc((T.datos.find(r=>r[j])||[])[j]||'')+'">'+esc(x)+'<small>'+esc(((T.datos.find(r=>r[j])||[])[j]||'vacía').slice(0,24))+'</small></span><select data-col="'+i+'|'+j+'">'+ARCH.CAMPOS.map(([k,t])=>'<option value="'+k+'"'+(k===T.cam[j]?' selected':'')+'>'+t+'</option>').join('')+'</select></label>':'').join('')+'</div></details>';}
    return'<li class="cg-it'+(it.mal?' mal':'')+'"><button type="button" class="cg-q" data-quita="'+i+'" aria-label="No cargar '+esc(it.nombre)+'">✕</button><h3>'+TIT[it.k]+'</h3><small class="cg-n">'+esc(it.nombre)+(it.hoja?' · hoja «'+esc(it.hoja)+'»':'')+'</small>'+h+'</li>';}
  /* los PDF de NOTAM vienen en varias partes: se muestran y se cargan juntos */
  function tarjetaNotam(L){const r=NOTAM.lista(L.map(x=>x.txt).join('\n\n'));L.r=r;
    if(solo===null)solo=r.rep||L.some(x=>x.pdf);
    return'<li class="cg-it"><button type="button" class="cg-q" data-quitan aria-label="No cargar los NOTAM">✕</button><h3>'+TIT.notam+'</h3><small class="cg-n">'+esc([...new Set(L.map(x=>x.nombre))].join(', '))+'</small><p><b>'+pl(r.lista.length,'NOTAM','NOTAM')+' de El Dorado</b>'+(r.fuera.length?'<br><small>'+r.fuera.length+' de otros aeropuertos no se toman.</small>':'')+'</p>'+
      (r.malos.length?'<p class="cg-av">No pude leer '+r.malos.length+': '+lst(r.malos,8)+'. Revísalos en la lista oficial.</p>':'')+
      '<label class="cg-c"><input type="checkbox" id="cgSolo"'+(solo?' checked':'')+'> Es la lista completa: reemplaza la que está</label></li>';}
  const buenos=()=>IT.filter(x=>!x.mal&&x.k!=='no');
  const diasDe=L=>{const o={};for(const it of L)for(const y of it.filas){const p=(k,t)=>{const d=perISO(t);o[d]=o[d]||{A:0,D:0,T:0};o[d][k]++;};if(y.k!=='D'&&y.ti)p('A',y.ti);if((y.k==='D'||y.k==='R')&&y.to)p('D',y.to);if(y.k==='T')p('T',y.tt);}return o;};
  function pinta(){
    const nt=IT.filter(x=>x.k==='notam');let h='',ya=false;
    IT.forEach((it,i)=>{if(it.k!=='notam')h+=tarjeta(it,i);else if(!ya){ya=true;h+=tarjetaNotam(nt);}});
    Q('#cgLista').innerHTML=h;
    const B=buenos(),v=B.filter(x=>x.k==='vuelos'),D=diasDe(v),cho=cgUsa()?Object.keys(D).filter(d=>CG.dias[d]):[];
    Q('#cgPie').innerHTML=(cho.length?'<fieldset><legend>Ya tenías vuelos cargados de '+(cho.length===1?fd(cho[0]):cho.length+' de estos días')+'</legend><label><input type="radio" name="cgM" value="cambia"'+(modoV==='cambia'?' checked':'')+'> Reemplazarlos</label><label><input type="radio" name="cgM" value="suma"'+(modoV==='suma'?' checked':'')+'> Sumar estos a los que hay</label></fieldset>':'')+
      (B.length?'<button type="button" class="pri" id="cgVa">Cargar '+(IT.length>B.length||B.length>1?'lo que se entendió':'estos datos')+'</button><button type="button" id="cgNo">Descartar</button>':IT.length?'<button type="button" id="cgNo">Quitar de la lista</button>':'');
    guardado();}
  /* lo que ya está cargado en este equipo, con cómo quitarlo */
  function guardado(){
    const L=[],ds=Object.keys(CG.dias).sort(),tb=lee(TK,null),nm=NOTAM.estado().mio,ar=(PERFILES||[]).filter(f=>f.cg).map(f=>f.n);
    if(cgUsa())L.push(['vuelos','✈️ '+pl(PERVUE.length,'fila de vuelos','filas de vuelos')+', '+rg(ds[0],ds[ds.length-1]),[...new Set(ar)].join(', ').slice(0,160)]);
    else if(PERVUE&&PERVUE.length)L.push(['vuelos','✈️ '+pl(PERVUE.length,'fila de vuelos','filas de vuelos'),'Solo se usan en el análisis de un periodo, en Ocupación. Vuelve a cargarlas aquí para verlas en todas las secciones.']);
    const op=MANT.filter(r=>r.arch).length;if(op)L.push(['oper','🚧 '+pl(op,'restricción','restricciones')+' del operador',[...new Set(MANT.filter(r=>r.arch).map(r=>r.arch))].join(', ')]);
    if(nm)L.push(['notam','📢 '+pl(nm.lista.length,'NOTAM cargado por ti','NOTAM cargados por ti'),nm.fuente]);
    if(tb&&tb.filas)L.push(['tablero','🛫 '+pl(TBL.tvfAgrupa(tb.filas).length,'salida','salidas')+' del tablero','Del '+fvLarga(tb.t)]);
    if(VIVO.op&&VIVO.op.length)L.push(['aviones','📡 '+pl(VIVO.op.length,'avión parqueado','aviones parqueados'),VIVO.opNom]);
    Q('#cgYa').innerHTML=L.length?'<h3>Cargado en este equipo</h3><ul>'+L.map(([k,t,s])=>'<li><span><b>'+esc(t)+'</b>'+(s?'<small>'+esc(s)+'</small>':'')+'</span><button type="button" data-borra="'+k+'">Quitar</button></li>').join('')+'</ul>':'';}

  /* ---------- guardar ---------- */
  function ponVuelos(L){
    const nuevas=L.flatMap(x=>x.filas),D=diasDe(L),antes=PERVUE,antF=PERFILES;
    let base=cgUsa()?(PERVUE||[]).map(perFilaVieja).filter(Boolean):[]; /* lo de versiones anteriores (banco, internet) no se mezcla */
    if(modoV==='cambia')base=base.filter(r=>!((r.k!=='D'&&r.ti&&(D[perISO(r.ti)]||{}).A)||((r.k==='D'||r.k==='R')&&r.to&&(D[perISO(r.to)]||{}).D)||(r.k==='T'&&(D[perISO(r.tt)]||{}).T)));
    const vis=new Set(base.map(perClave));let rep=0;for(const r of nuevas){const k=perClave(r)+(r.k==='T'?r.tt+r.psn:'');if(vis.has(k)){rep++;continue;}vis.add(k);base.push(r);}
    const met=L.map(x=>({n:x.nombre+(x.hoja?' ('+x.hoja+')':''),cg:1,leidas:x.T.datos.length,filas:x.filas.length,ini:x.d[0],fin:x.d[x.d.length-1],
      cols:Object.fromEntries(x.T.cam.map((c,i)=>[c,x.T.cab[i]]).filter(y=>y[0])),sin:x.T.cab.filter((h,i)=>h&&!x.T.cam[i]).slice(0,20),tipos:x.filas.reduce((o,y)=>(o[y.k]=(o[y.k]||0)+1,o),{}),t:Date.now()}));
    /* o cabe todo o no cambia nada: el navegador guarda unos 5 MB por sitio */
    const v0=localStorage.getItem(PERK+'_v');
    try{localStorage.setItem(PERK+'_v',JSON.stringify(base));}catch(e){try{if(v0!==null)localStorage.setItem(PERK+'_v',v0);}catch(x){}
      throw Error('No cupieron '+pl(base.length,'fila','filas')+' en la memoria de este navegador. No cambié nada: carga menos días a la vez o quita lo que ya no uses.');}
    const nom=new Set(met.map(m=>m.n));PERFILES=(cgUsa()&&antF||[]).filter(f=>f.cg&&!nom.has(f.n)).concat(met);
    PERVUE=base;PERROT=null;PERCRUCE=null;perGuardaFil();
    CG={on:1,ts:Math.floor(Date.now()/1000),dia:'',dias:diasDe([{filas:base}])};
    const ds=Object.keys(D).sort(),h=hoy();CG.dia=D[h]?h:ds.slice().sort((a,b)=>(D[b].A+D[b].D)-(D[a].A+D[a].D)||(a<b?-1:1))[0]; /* hoy si viene; si no, el día con más vuelos */
    guardaCG();
    /* el análisis del periodo toma los días de estos archivos */
    PER.ini=ds[0];PER.fin=ds[ds.length-1];if((perMedianoche(PER.fin)-perMedianoche(PER.ini))/86400>=PER_MAX_DIAS)PER.ini=perISO(perMedianoche(PER.fin)-(PER_MAX_DIAS-1)*86400);
    PER.fuente='archivo';PER.auto=false;perGuarda();
    /* las simulaciones y la terminal pasan a los vuelos reales, que ya llevan estos */
    for(const k of ['psn_v154_sim','psn_v125_sim'])try{localStorage.setItem(k,JSON.stringify(Object.assign(lee(k,{}),{src:'real'})));}catch(e){}
    if(D[h])try{localStorage.setItem('psn_v160_term','hoy');}catch(e){}
    /* salas: para los días pasados y, si son de hoy, como tablero */
    const S=nuevas.filter(y=>y.to&&y.p&&y.v);
    if(S.length)salhGuarda(S.map(y=>({t:y.tk||y.to,v:y.v,s:y.p,d:y.ds||''})),'archivo');
    const t=Date.now()/1000,P2=S.filter(y=>y.to>t-3600&&y.to<t+14*3600);
    if(P2.length&&TBL.vuelo(P2[0].v))ponTablero(P2.map(y=>({min:operMin(perHMde(y.to)),v:[y.v.replace(/\s/g,'')],d:y.ds||'',s:y.p})),1);
    return{n:nuevas.length-rep,rep,ds};}
  const guardaCG=()=>{try{localStorage.setItem(CGK,JSON.stringify(CG));}catch(e){}try{__touch();}catch(e){}};
  const ponTablero=(f,arch)=>localStorage.setItem(TK,JSON.stringify({t:Math.round(Date.now()/1000),filas:f,...(arch?{arch:1}:{})}));
  function rehace(){
    SEMR.rot=null;SEMR.filas=null;RD_HOY=null;SEMR.ver++;if(!SEMR.j)SEMR.prom=null;
    try{perSyncUI();}catch(e){}
    const v=()=>{try{semrRefresca();}catch(e){}};if(SEMR.j)v();else semrTrae(true).then(v);}
  function guarda(){
    const B=buenos(),h=[],ir=[],mal=[];
    const v=B.filter(x=>x.k==='vuelos'),n=B.filter(x=>x.k==='notam'),t=B.filter(x=>x.k==='tablero'),a=B.filter(x=>x.k==='aviones'),op=B.filter(x=>x.k==='oper');let hecho=new Set();
    /* se recuerdan las columnas corregidas a mano */
    const K=lee(KCOL,{});let ck=0;for(const x of B)if(x.T&&x.mano){K[ARCH.firma(x.T.cab)]=x.T.cam;ck=1;}
    if(ck)try{localStorage.setItem(KCOL,JSON.stringify(Object.fromEntries(Object.entries(K).slice(-30))));}catch(e){}
    if(v.length)try{const r=ponVuelos(v);h.push('<b>'+pl(r.n,'fila de vuelos','filas de vuelos')+'</b> del '+rg(r.ds[0],r.ds[r.ds.length-1])+(r.rep?' ('+r.rep+' ya estaban)':'')+'.');v.forEach(x=>hecho.add(x));
      ir.push(['sim','','🎮 Simulación 3D'],r.ds.includes(hoy())?['linea','hoy','⏱️ Línea del tiempo']:['linea','per=0','⏱️ Línea del tiempo'],['ocu','periodo','🛩️ Análisis de ocupación'],['plat','','🛞 Plataforma']);if(r.ds.some(d=>Math.abs(perMedianoche(d)-perMedianoche(hoy()))<=86400))ir.push(['turno','','🧭 Centro de turno']);}catch(e){mal.push(e.message);}
    if(op.length)try{const r=ROPER.suma(op.flatMap(x=>x.L));h.push('<b>'+pl(r.n,'restricción','restricciones')+'</b> del operador'+(r.rep?' ('+r.rep+' ya estaban)':'')+(r.q?', en lugar de '+(r.q===1?'la que venía':'las '+r.q+' que venían')+' del mismo archivo':'')+'.');
      ir.push(PAGINA==='restr'?['oper','','🚧 Ver la lista']:['restr','propias','🚧 Ver la lista']);op.forEach(x=>hecho.add(x));if(EN_PLAT)RECARGA=true;}catch(e){mal.push('Las restricciones no se pudieron guardar en este navegador.');}
    if(n.length)try{const r=NOTAM.lista(n.map(x=>x.txt).join('\n\n')),he=n.reduce((a,x)=>x.hecho&&(!a||x.hecho<a)?x.hecho:a,0),sg=solo&&!r.rep?NOTAM.sigue(NOTAM.crudos(),r,Date.now()/1000):[];
      NOTAM.guarda(r.lista.concat(sg),solo?'solo':'suma',[...new Set(n.map(x=>x.nombre))].join(', '),r.baja,r.act||he,r.act?'':'pdf');
      h.push('<b>'+pl(r.lista.length,'NOTAM','NOTAM')+'</b> de El Dorado.'+(sg.length?' Conservé '+lst(sg.map(x=>x.n),6)+', de una serie que no viene en estos archivos y que sigue vigente.':''));ir.push(['notam','','📢 NOTAM']);n.forEach(x=>hecho.add(x));}catch(e){mal.push('Los NOTAM no se pudieron guardar en este navegador.');}
    if(t.length)try{const f=t.flatMap(x=>x.L),t0=Date.now()/1000;ponTablero(f);salhGuarda(TBL.tvfAgrupa(f).map(x=>({t:TBL.epochDe(x.min,t0),v:x.v,s:x.s,d:x.d})),'tablero');h.push('<b>'+pl(TBL.tvfAgrupa(f).length,'salida','salidas')+'</b> del tablero.');ir.push(['vivo','','🔴 Tiempo real']);t.forEach(x=>hecho.add(x));}catch(e){mal.push('El tablero no se pudo guardar en este navegador.');}
    if(a.length){VIVO.op=a.flatMap(x=>x.L);VIVO.opNom=a.map(x=>x.nombre).join(', ');vivoGuarda();h.push('<b>'+pl(VIVO.op.length,'avión parqueado','aviones parqueados')+'</b>.');ir.push(['vivo','','🔴 Tiempo real']);a.forEach(x=>hecho.add(x));}
    IT=IT.filter(x=>!hecho.has(x));modoV='cambia';solo=null;
    const vis=new Set(),R=Q('#cgOk');R.hidden=false;
    R.innerHTML=(h.length?'<p>✔ Cargado: '+h.join(' ')+'</p>':'')+mal.map(m=>'<p class="cg-av">'+esc(m)+'</p>').join('')+(ir.length?'<p>Míralo en:</p><div class="cg-ir">'+ir.filter(x=>!vis.has(x[0])&&vis.add(x[0])).map(([m,q,s])=>'<button type="button" data-ir="'+m+'|'+q+'">'+s+'</button>').join('')+'</div>':'');
    pinta();if(h.length)rehace();
    if(t.length||a.length)RECARGA=PAGINA==='vivo';if(PAGINA==='notam'&&n.length||v.length&&(EN_PLAT||PAGINA==='vivo'))RECARGA=true;
    R.scrollIntoView({block:'nearest'});}
  let RECARGA=false; /* la sección abierta leyó sus datos al entrar: al cerrar la ventana se vuelve a abrir con los nuevos */
  function borra(k){
    if(k==='vuelos'){PERVUE=null;PERROT=null;PERCRUCE=null;PERFILES=null;perGuardaFil();perGuardaVue();CG={on:0,ts:0,dia:'',dias:{}};guardaCG();PER.fuente='banco';PER.auto=false;perGuarda();const t=lee(TK,null);if(t&&t.arch)localStorage.removeItem(TK);rehace();if(EN_PLAT||PAGINA==='vivo')RECARGA=true;}
    else if(k==='oper'){MANT=MANT.filter(r=>!r.arch);mantCambio();if(EN_PLAT)RECARGA=true;}
    else if(k==='notam'){NOTAM.quita();if(PAGINA==='notam')RECARGA=true;}
    else if(k==='tablero'){localStorage.removeItem(TK);if(PAGINA==='vivo')RECARGA=true;}
    else{VIVO.op=null;VIVO.opNom='';vivoGuarda();if(PAGINA==='vivo')RECARGA=true;}
    Q('#cgOk').hidden=true;pinta();toast('Listo, se quitó.');}
  function va(m,q){if(m==='oper'){dl.close();__oper.abre();return;}if(m===PAGINA||m==='turno'&&PAGINA==='turno'){history.replaceState(null,'',location.pathname+(q?'#'+q:''));location.reload();return;}irPagina(m,q);}

  function arma(){
    dl=document.createElement('dialog');dl.className='cg';dl.setAttribute('aria-labelledby','cgT');
    dl.innerHTML='<div class="cg-cab"><h2 id="cgT">📂 Cargar archivos</h2><button type="button" id="cgX" aria-label="Cerrar">✕</button></div><div class="cg-cu">'+
      '<label class="cg-z" id="cgZ"><b>Elige los archivos o arrástralos aquí</b><span>Vuelos, PSN asignadas, salas, traslados, NOTAM, restricciones del operador o tablero de salidas. En Excel, CSV, PDF o texto; puedes elegir varios.</span><input type="file" id="cgF" multiple accept=".xlsx,.xlsm,.xls,.csv,.tsv,.txt,.json,.pdf,.html,.htm,application/pdf,text/*"></label>'+
      '<details class="cg-pg"><summary>Pegar en vez de cargar</summary><textarea id="cgTx" rows="4" aria-label="Datos pegados" placeholder="Pega celdas de Excel con sus títulos, el tablero de salidas o el texto de los NOTAM"></textarea><button type="button" id="cgLee">Leer lo pegado</button></details>'+
      '<div id="cgOk" role="status" hidden></div><ul id="cgLista"></ul><div id="cgPie"></div><div id="cgYa"></div>'+
      '<p class="cg-no">Los datos quedan solo en este equipo: no se suben a internet. <a href="../ocupacion/plantilla-vuelos.xlsx" download>Plantilla de vuelos</a> · <a href="../restricciones/plantilla-restricciones.xlsx" download>Plantilla de restricciones</a></p></div>';
    document.body.append(dl);
    const Z=Q('#cgZ');
    Q('#cgF').onchange=e=>{const f=[...e.target.files];e.target.value='';recibe(f);};
    for(const ev of ['dragenter','dragover'])dl.addEventListener(ev,e=>{e.preventDefault();Z.classList.add('en');});
    dl.addEventListener('dragleave',e=>{if(!dl.contains(e.relatedTarget))Z.classList.remove('en');});
    dl.addEventListener('drop',e=>{e.preventDefault();Z.classList.remove('en');recibe(e.dataTransfer.files);});
    Q('#cgLee').onclick=()=>{const t=Q('#cgTx').value;if(!t.trim())return toast('Pega primero los datos.',true);Q('#cgTx').value='';recibe([{name:'texto pegado',texto:t}]);};
    Q('#cgX').onclick=()=>dl.close();
    dl.addEventListener('close',()=>{if(RECARGA){history.replaceState(null,'',location.pathname);location.reload();}});
    dl.addEventListener('keydown',e=>e.stopPropagation());
    dl.addEventListener('toggle',e=>{const i=e.target.dataset&&e.target.dataset.det;if(i!==undefined&&IT[i])IT[i].ab=e.target.open;},true);
    dl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.quita!==undefined){IT.splice(+d.quita,1);pinta();}else if('quitan' in d){IT=IT.filter(x=>x.k!=='notam');pinta();}
      else if(b.id==='cgVa'){if(buenos().some(x=>x.k==='oper'))CLAVE.pide('Estas restricciones cierran o limitan partes del aeropuerto.').then(ok=>{if(ok)guarda();});else guarda();}else if(b.id==='cgNo'){IT=[];pinta();}else if(d.borra==='oper')CLAVE.pide('Esto quita restricciones del operador.').then(ok=>{if(ok)borra('oper');});else if(d.borra)borra(d.borra);else if(d.ir){const [m,q]=d.ir.split('|');RECARGA=false;va(m,q);}});
    dl.addEventListener('change',e=>{const x=e.target,d=x.dataset;
      if(d.fe!==undefined){if(x.value){IT[d.fe].fecha=x.value;calcula(IT[d.fe]);pinta();}}
      else if(d.utc!==undefined){IT[d.utc].utc=x.checked;calcula(IT[d.utc]);pinta();}
      else if(x.name==='cgM')modoV=x.value;else if(x.id==='cgSolo')solo=x.checked;
      else if(d.col){const [i,j]=d.col.split('|'),it=IT[i];it.T.cam[j]=x.value;it.mano=1;it.ab=true;
        /* una sola columna por dato, menos las horas */
        if(x.value&&!/^(llegada|salida|ldt|ibt|obt|tot|hora)$/.test(x.value))it.T.cam.forEach((c,q)=>{if(q!=j&&c===x.value)it.T.cam[q]='';});
        it.k=ARCH.clase(it.T)||'vuelos';it.pideF=it.k==='vuelos'&&!ARCH.tieneF(it.T)&&!it.T.fecha;delete it.mal;calcula(it);pinta();}});
  }
  function abre(L){if(!dl)arma();pinta();if(!dl.open)dl.showModal();if(L&&L.length)recibe(L);}
  window.__cargar={abre,recibe,entiende,guarda,get IT(){return IT;}};
  if(window.SOLO_INFORME)return;

  /* ---------- dónde está el botón ---------- */
  const l=$('modoLista'),ini=l&&l.querySelector('[data-m="inicio"]');
  if(ini){const b=document.createElement('button');b.type='button';b.id='cgAbre';b.title='Cargar vuelos, PSN, salas, NOTAM, restricciones o el tablero desde un archivo';b.setAttribute('role','menuitem');
    b.innerHTML='📂<span class="mlbl"> Cargar archivos</span>';b.onclick=()=>{$('modoRow').classList.remove('abierto');$('modoTog').setAttribute('aria-expanded','false');abre();};
    l.insertBefore(b,l.firstChild);}
  setTimeout(()=>{ /* los botones viejos de Ocupación abren esta misma ventana */
    for(const id of ['cargaNuevo','cargaAdd'])if($(id))$(id).onclick=()=>abre();
    const b0=$('cargaBorra');if(b0)b0.onclick=()=>{if(!dl)arma();borra('vuelos');};
    const pb=$('perBorra');if(pb&&b0)pb.onclick=b0.onclick;
    const pa=document.querySelector('#perFuente [data-f="archivo"]');if(pa)pa.addEventListener('click',e=>{if(PERVUE&&PERVUE.length)return;e.stopImmediatePropagation();abre();},true);
    if(PIDE){try{window.__guia&&__guia.cierra();}catch(e){}history.replaceState(null,'',location.pathname);abre();}
  },0);
})();
