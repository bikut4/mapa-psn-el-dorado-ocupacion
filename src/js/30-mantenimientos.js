/* ===================== v90: MANTENIMIENTOS Y RESTRICCIONES TEMPORALES =====================
   El usuario anota cierres o limitaciones de posiciones con fecha y hora: mantenimiento preventivo o
   correctivo de la PSN o del puente, obras, salas o puertas cerradas, etc.  Cada una tiene:
     alcance  → PSN sueltas («71, 72, 80-83»), salas o puertas («C5, A1, G2») o un sector entero;
                v185: también calle de rodaje, spot y parte interna de la terminal (30b-restricciones-operador.js)
     efecto   → 'cerrada'  no se puede usar
                'remota'   sin puente: se usa solo si no hay otra (abordaje remoto)
                'maxcat'   solo admite hasta cierto tamaño de avión
                'aviso'    se puede usar, solo queda anotado
     tiempo   → desde/hasta (v185: sin «hasta» = hasta nuevo aviso), o «cada día» entre dos horas dentro de esas fechas
   Las simulaciones (operación del día, semana, periodo, medido) las respetan al asignar
   (mantPsn / mantVista) y el mapa las pinta en el momento de la línea del tiempo. */
var MANTK='psn_v88_mant';
var MANT=[];
try{const v=JSON.parse(localStorage.getItem(MANTK)||'[]');if(Array.isArray(v))MANT=v;}catch(e){}
var MANT_VER=0,__mantIdx=null,__mantNo=null;
/* motivo sugerido → [clave, texto, alcance por defecto, efecto por defecto, grupo] */
var MANT_MOT=[
  ['prev','Mantenimiento preventivo de la PSN','psn','cerrada','PSN'],
  ['corr','Mantenimiento correctivo de la PSN','psn','cerrada','PSN'],
  ['pav','Reparación de pavimento o losas','psn','cerrada','PSN'],
  ['dem','Demarcación y señalización','psn','cerrada','PSN'],
  ['lim','Limpieza: derrame de combustible o FOD','psn','cerrada','PSN'],
  ['hid','Trabajos en hidrantes de combustible','psn','cerrada','PSN'],
  ['ilu','Falla de iluminación de plataforma','psn','aviso','PSN'],
  ['vdgs','Falla de la guía de atraque (VDGS): con señalero','psn','aviso','PSN'],
  ['env','Restricción temporal de tamaño de avión','psn','maxcat','PSN'],
  ['aog','Aeronave inmovilizada (AOG) o parqueo largo','psn','cerrada','PSN'],
  ['pbp','Mantenimiento preventivo del puente de abordaje','psn','remota','Puente'],
  ['pbc','Mantenimiento correctivo o falla del puente','psn','remota','Puente'],
  ['pca','Falla de 400 Hz o aire acondicionado (PCA)','psn','aviso','Puente'],
  ['sala','Sala cerrada por obra o remodelación','sala','remota','Sala o puerta'],
  ['puerta','Puerta de abordaje fuera de servicio','sala','remota','Sala o puerta'],
  ['seg','Sala restringida por seguridad o evento','sala','remota','Sala o puerta'],
  ['twy','Trabajos en calle de rodaje o vía vecina','psn','cerrada','Obras'],
  ['obra','Obras de ampliación','zona','cerrada','Obras'],
  ['twyc','Calle de rodaje cerrada o limitada','calle','cerrada','Rodaje'],
  ['sptc','Spot cerrado o limitado','spot','cerrada','Rodaje'],
  ['modt','Módulo o filtro fuera de servicio','term','cerrada','Terminal'],
  ['pers','Módulo o filtro sin personal','term','cerrada','Terminal'],
  ['zint','Parte de la terminal cerrada por obra o evento','term','cerrada','Terminal'],
  ['esp','Operación especial (Estado, chárter, VIP)','psn','cerrada','Operación'],
  ['otro','Otro motivo','psn','cerrada','Otro']
];
var MANT_EF={cerrada:'Cerrada (no se puede usar)',remota:'Sin puente: solo abordaje remoto, se usa si no hay otra',maxcat:'Solo hasta un tamaño de avión',aviso:'Se puede usar (solo aviso)'};
var MANT_EF_CORTO={cerrada:'cerrada',remota:'sin puente',maxcat:'tamaño limitado',aviso:'aviso'};
const mantMot=k=>MANT_MOT.find(m=>m[0]===k)||MANT_MOT[MANT_MOT.length-1];
const mantNom=r=>r.motivo==='otro'&&r.otro?r.otro:mantMot(r.motivo)[1];
const mantGuarda=()=>{try{localStorage.setItem(MANTK,JSON.stringify(MANT));if(typeof __touch==='function')__touch();}catch(e){}};

/* ---------- tiempos: todo en hora de Bogotá (UTC-5 todo el año) ---------- */
const mantTs=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(s||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3],(+(m[4]||0))+5,+(m[5]||0))/1000:null;};
const mantLocal=ts=>{const d=new Date((ts-18000)*1000);const z=x=>('0'+x).slice(-2);return d.getUTCFullYear()+'-'+z(d.getUTCMonth()+1)+'-'+z(d.getUTCDate())+'T'+z(d.getUTCHours())+':'+z(d.getUTCMinutes());};
const mantTxtTs=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(ts*1000));
const MANT_SINFIN=3650*86400,mantHasta=b=>b-Date.now()/1000>5*365*86400?'hasta nuevo aviso':'hasta '+mantTxtTs(b);
/* intervalos [a,b) en segundos de una restricción */
function mantIntervalos(r){
  const a=mantTs(r.ini),b=r.fin?mantTs(r.fin):a==null?null:a+MANT_SINFIN;if(a==null||b==null||b<=a)return [];
  if(!r.diario)return [[a,b]];
  const hm=s=>{const m=/^(\d{1,2}):(\d{2})/.exec(s||'');return m?(+m[1])*3600+(+m[2])*60:0;};
  const h0=hm(r.h0),h1=hm(r.h1)||86400,out=[];
  const d0=mantTs((r.ini||'').slice(0,10)),dz=r.fin?d0:Math.max(d0,Math.floor((Date.now()/1000-18000)/86400)*86400+18000-100*86400); /* sin fin: los días cercanos */
  for(let d=dz-86400;d<b&&out.length<400;d+=86400){
    const x=d+h0,y=d+(h1>h0?h1:h1+86400);
    const p=Math.max(x,a),q=Math.min(y,b);if(q>p)out.push([p,q]);
  }
  return out;
}
/* PSN a las que llega una restricción */
function mantPsns(r){
  const out=new Set();
  if(r.alc==='zona'){if(GZ[r.zona])for(const id of IDS)if(GZ[r.zona](id))out.add(id);return [...out];}
  /* calle, spot o terminal: no son PSN; r.lpsn = las que el usuario dijo que quedan cerradas con la calle */
  const lista=r.alc==='calle'||r.alc==='spot'||r.alc==='term'?r.lpsn:r.lista;
  const tok=String(lista||'').toUpperCase().replace(/PSN/g,'').split(/[\s,;]+/).filter(Boolean);
  for(const t of tok){
    if(r.alc==='sala'){
      if(T2_PSN[t])out.add(T2_PSN[t]);
      for(const id of (SALA_PSN[t]||[]))out.add(id);
      if(P[t])out.add(t);
      continue;
    }
    const m=/^([A-Z]?)(\d+)-([A-Z]?)(\d+)$/.exec(t);
    if(m){const pre=m[1]||m[3];for(let k=+m[2];k<=+m[4]&&k-+m[2]<200;k++){const id=pre+k;if(P[id])out.add(id);}continue;}
    if(P[t])out.add(t);
  }
  return [...out];
}
/* índice por PSN: psn → [{a,b,ef,max,r}] */
function mantIdx(){
  /* v185: fuera del Centro de turno suma las PSN cerradas o limitadas por los NOTAM en uso (mantNotam, en 30b) */
  const no=typeof mantNotam==='function'?mantNotam():null;
  if(__mantIdx&&__mantNo===no)return __mantIdx;
  __mantNo=no;const ix=new Map();
  for(const x of no||[]){let a=ix.get(x.id);if(!a)ix.set(x.id,a=[]);a.push(x);}
  for(const r of MANT){
    if(r.off)continue;
    const iv=mantIntervalos(r);if(!iv.length)continue;
    for(const id of mantPsns(r)){
      let a=ix.get(id);if(!a)ix.set(id,a=[]);
      for(const [p,q] of iv)a.push({a:p,b:q,ef:r.ef||'cerrada',max:r.max||'C',r});
    }
  }
  return __mantIdx=ix;
}
const mantHay=()=>mantIdx().size>0;
/* ¿qué le pasa a esta PSN entre ta y tb? devuelve el efecto más fuerte, o null */
const MANT_PESO={aviso:1,maxcat:2,remota:3,cerrada:4};
function mantEn(id,ta,tb){
  const a=mantIdx().get(id);if(!a)return null;
  let best=null;
  for(const x of a)if(x.a<tb&&x.b>ta&&(!best||MANT_PESO[x.ef]>MANT_PESO[best.ef]))best=x;
  return best;
}
/* ¿la PSN queda fuera para este avión? estricto: también saca las «sin puente» */
function mantFuera(id,ta,tb,cat,estricto){
  const a=mantIdx().get(id);if(!a)return false;
  for(const x of a){
    if(!(x.a<tb&&x.b>ta))continue;
    if(x.ef==='cerrada')return true;
    if(x.ef==='remota'&&estricto)return true;
    if(x.ef==='maxcat'&&CATS.indexOf(cat)>CATS.indexOf(x.max))return true;
  }
  return false;
}
/* una vista de «blk» que además cuenta como bloqueadas las PSN en mantenimiento */
function mantVista(blk,ta,tb,cat,estricto){
  if(!mantHay())return blk;
  return{get:id=>(blk.get(id)||0)||(mantFuera(id,ta,tb,cat,estricto)?1:0),has:id=>blk.has(id)||mantFuera(id,ta,tb,cat,estricto)};
}
/* asigna con los mantenimientos: primero sin las «sin puente»; si no hay otra, se usan */
function mantPsn(blk,ta,tb,cat,fn,sinMant){
  if(sinMant||!mantHay())return fn(blk);
  const r=fn(mantVista(blk,ta,tb,cat,true));
  if(r&&r.psn)return r;
  const r2=fn(mantVista(blk,ta,tb,cat,false));
  if(r2&&r2.psn){const x=mantEn(r2.psn,ta,tb);if(x&&x.ef==='remota')r2.motivo=(r2.motivo?r2.motivo+' · ':'')+'sin puente por '+mantNom(x.r).toLowerCase();}
  return r2;
}
/* PSN afectadas en un instante: Map psn → {ef,max,r} */
function mantAhora(ts){
  const o=new Map();
  for(const [id,a] of mantIdx())for(const x of a)if(x.a<=ts&&ts<x.b){const y=o.get(id);if(!y||MANT_PESO[x.ef]>MANT_PESO[y.ef])o.set(id,x);}
  return o;
}
const mantMomento=()=>(typeof LIN!=='undefined'&&LIN.on&&LIN.n)?LIN.t0+LIN.i*LIN.paso+1:Date.now()/1000;

/* ---------- al cambiar algo, se rehace lo que depende ---------- */
function mantCambio(){mantGuarda();mantRehace();}
function mantRehace(){
  MANT_VER++;__mantIdx=null;
  try{ROPER.escribe();}catch(e){}
  try{SEMANA=null;}catch(e){}
  try{if(typeof LIN!=='undefined'){LIN.blkCache=new Map();if(LIN.on){LIN.stays=null;linArma();const q=$('linRange');if(q)q.max=LIN.n-1;linPintaStrip();linTicks();linIr(Math.min(LIN.i,LIN.n-1));}}}catch(e){}
  try{if(PERD){PERD=perConstruye();renderPeriodo();}}catch(e){}
  try{if($('semBox')&&$('semBox').open)renderSemana();}catch(e){}
  try{if(typeof anlMarcaViejo==='function')anlMarcaViejo();}catch(e){}
  mantRender();
  try{render();}catch(e){}
  try{if(window.__plat)__plat.pinta(false);}catch(e){}
}

/* ---------- pintado en el mapa ---------- */
function mantPinta(g){
  if(!g||!mantHay())return;
  const ts=mantMomento();
  for(const [id0,x] of mantAhora(ts)){
    const id=(typeof visOf==='function')?visOf(id0):id0;
    const p=L[id],nn=nodes[id];if(!p||!nn||nn.g.style.display==='none')continue;
    S('circle',{cx:p.x,cy:p.y,r:(nn.s/2+18),class:'mant-ring '+x.ef},g);
    const t=S('text',{x:p.x-nn.s/2-14,y:p.y-nn.s/2-4,class:'mant-mk'},g);t.textContent=x.ef==='aviso'?'⚠':x.ef==='remota'?'🚫':'🔧';
  }
}
{
  const _po=paintOcu;
  paintOcu=function(){_po();try{if(LAY.ocu&&(PAGINA==='ocu'||PAGINA==='linea'||!PAGINA))mantPinta($('g-ocu'));}catch(e){}};
  const _li=linIr;
  linIr=function(i){
    const out=_li(i);
    try{
      if(mantHay()){
        const m=mantAhora(mantMomento());
        const n=[...m.values()].filter(x=>x.ef!=='aviso').length;
        if(m.size){
          const ln=$('linN');if(ln)ln.insertAdjacentHTML('beforeend','<span class="mant-n">🔧 '+n+' cerradas o en mantenimiento'+(m.size>n?' · '+(m.size-n)+' con aviso':'')+'</span>');
          const k=$('linKpi');if(k)k.insertAdjacentHTML('beforeend','<i class="mant-k"><b>'+n+'</b>en manto.</i>');
        }
      }
    }catch(e){}
    return out;
  };
  const _inf=linInfo;
  linInfo=function(id){
    const x=mantHay()?mantAhora(mantMomento()).get(id):null;
    const r=_inf(id);
    if(x){const mv=$('linMov');const t='<span class="mant-n">🔧 <b>'+esc(id)+'</b> · '+esc(mantNom(x.r))+' · '+esc(MANT_EF_CORTO[x.ef]+(x.ef==='maxcat'?' hasta '+x.max:''))+' · '+mantHasta(x.b)+'</span>';
      if(r)mv.insertAdjacentHTML('afterbegin',t);else mv.innerHTML=t;return true;}
    return r;
  };
}

/* ---------- el módulo (va en Ocupación y en la Línea del tiempo) ---------- */
var MANT_FORM=null;   /* la restricción que se está editando (copia) */
function mantNueva(){
  const ts=mantMomento(),d=Math.floor((ts-18000)/86400)*86400+18000;
  return{id:'m'+Date.now().toString(36),motivo:'prev',alc:'psn',lista:(state.selected||[]).join(', '),zona:'norte',ef:'cerrada',max:'C',
    ini:mantLocal(d+8*3600),fin:mantLocal(d+18*3600),diario:false,h0:'23:00',h1:'05:00',nota:'',otro:''};
}
function mantCuando(r){
  const a=mantTs(r.ini),b=mantTs(r.fin);if(a==null||(r.fin&&b==null))return 'sin fechas';
  if(r.diario)return 'cada día '+(r.h0||'00:00')+'–'+(r.h1||'24:00')+' · del '+mantTxtTs(a).replace(/,.*$/,'')+(b==null?', hasta nuevo aviso':' al '+mantTxtTs(b).replace(/,.*$/,''));
  if(b==null)return 'desde '+mantTxtTs(a)+', hasta nuevo aviso';
  return mantTxtTs(a)+' → '+mantTxtTs(b);
}
function mantEstado(r){
  if(r.off)return['off','apagada'];
  const now=Date.now()/1000,iv=mantIntervalos(r);
  if(!iv.length)return['off','fechas sin sentido'];
  if(iv.some(([a,b])=>a<=now&&now<b))return['on','activa ahora'];
  if(iv[iv.length-1][1]<=now)return['past','ya terminó'];
  return['fut','programada'];
}
function mantFormHTML(f){
  const grupos=[...new Set(MANT_MOT.map(m=>m[4]))];
  const opt=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${esc(t)}</option>`).join('');
  const nps=mantPsns(f);
  return `<div class="mant-form">
    <label class="mf-w">Motivo<select data-k="motivo">${grupos.map(g=>`<optgroup label="${esc(g)}">${MANT_MOT.filter(m=>m[4]===g).map(m=>`<option value="${m[0]}"${m[0]===f.motivo?' selected':''}>${esc(m[1])}</option>`).join('')}</optgroup>`).join('')}</select></label>
    ${f.motivo==='otro'?`<label class="mf-w">¿Cuál?<input data-k="otro" value="${esc(f.otro||'')}" placeholder="Escribe el motivo"></label>`:''}
    <div class="mf-w"><span class="mf-l">A qué afecta</span><div class="psn-chips per-chips mf-alc">${[['psn','PSN o puente'],['sala','Sala o puerta'],['calle','Calle de rodaje'],['spot','Spot'],['term','Dentro de la terminal'],['zona','Sector entero']].map(([k,t])=>`<button data-alc="${k}" class="${f.alc===k?'on':''}">${t}</button>`).join('')}</div></div>
    ${f.alc==='zona'?`<label class="mf-w">Sector<select data-k="zona">${PER_ZONAS.map(([k,t])=>`<option value="${k}"${k===f.zona?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`
      :f.alc==='calle'||f.alc==='spot'||f.alc==='term'?ROPER.campos(f)
      :`<label class="mf-w">${f.alc==='sala'?'Salas o puertas (ej. C5, A1, G2)':'PSN (ej. 71, 72, 80-83)'}<input data-k="lista" value="${esc(f.lista||'')}" placeholder="${f.alc==='sala'?'C5, A1':'71, 72'}" autocomplete="off"></label>
      ${f.alc==='psn'?'<button class="mf-sel" data-a="sel">📍 Usar las PSN elegidas en el mapa</button>':''}`}
    <div class="mf-w mf-psn">${f.alc==='calle'||f.alc==='spot'||f.alc==='term'?ROPER.dice(f):f.alc==='sala'&&!nps.length&&f.lista?'Esa sala no tiene PSN en la tabla: solo se cierra dentro de la terminal.':nps.length?'Afecta a <b>'+nps.length+'</b> PSN: '+nps.slice(0,30).map(esc).join(', ')+(nps.length>30?'…':''):'<i>Todavía no afecta a ninguna PSN.</i>'}</div>
    <label class="mf-w">Efecto<select data-k="ef">${opt(ROPER.efectos(f),f.ef)}</select></label>
    ${f.ef==='maxcat'?`<label>Tamaño máximo<select data-k="max">${CATS.map(c=>`<option${c===f.max?' selected':''}>${c}</option>`).join('')}</select></label>`:''}
    <label>Desde<input type="datetime-local" data-k="ini" value="${esc(f.ini||'')}"></label>
    <label>Hasta (vacío: hasta nuevo aviso)<input type="datetime-local" data-k="fin" value="${esc(f.fin||'')}"></label>
    <label class="mf-w mf-chk"><input type="checkbox" data-k="diario"${f.diario?' checked':''}> Solo en un horario, cada día entre esas fechas (por ejemplo, trabajos nocturnos)</label>
    ${f.diario?`<label>De la hora<input type="time" data-k="h0" value="${esc(f.h0||'23:00')}"></label><label>A la hora<input type="time" data-k="h1" value="${esc(f.h1||'05:00')}"></label>`:''}
    <label class="mf-w">Nota (opcional)<input data-k="nota" value="${esc(f.nota||'')}" placeholder="Orden de trabajo, contratista, contacto…"></label>
    <div class="lp-actions ocu-act mf-w"><button data-a="ok">✓ Guardar</button><button data-a="no">Cancelar</button></div>
  </div>`;
}
function mantRender(){
  const hosts=document.querySelectorAll('.mant-in');if(!hosts.length)return;
  const ord=MANT.slice().sort((a,b)=>(mantTs(a.ini)||0)-(mantTs(b.ini)||0));
  const act=MANT.filter(r=>mantEstado(r)[0]==='on').length,fut=MANT.filter(r=>mantEstado(r)[0]==='fut').length;
  const m=mantHay()?mantAhora(mantMomento()):new Map();
  let h=`<div class="ocu-stamp">${MANT.length?`<b>${MANT.length}</b> anotadas · <b>${act}</b> activas ahora · <b>${fut}</b> programadas`:'Todavía no hay cierres ni restricciones tuyas.'}${m.size&&typeof LIN!=='undefined'&&LIN.on?' · en el momento de la línea: <b>'+m.size+' PSN</b>':''}</div>`;
  if(MANT_FORM)h+=mantFormHTML(MANT_FORM);
  else h+='<div class="lp-actions ocu-act"><button data-a="nueva">＋ Nueva restricción o mantenimiento</button>'+(MANT.some(r=>mantEstado(r)[0]==='past')?'<button data-a="limpia">🗑 Quitar las terminadas</button>':'')+'</div>'+(MANT.length>1?'<div class="lp-actions ocu-act mant-todas"><button data-a="todas"'+(MANT.some(r=>r.off)?'':' disabled')+'>▶ Activar todas</button><button data-a="ninguna"'+(MANT.some(r=>!r.off)?'':' disabled')+'>⏸ Apagar todas</button></div>':'')+ROPER.notam();
  h+='<div class="mant-list">';
  for(const r of ord){
    const [e,et]=mantEstado(r),ps=mantPsns(r);
    h+=`<div class="mant-it ${e}" data-id="${esc(r.id)}">
      <div class="mi-h"><b>${esc(mantNom(r))}</b><span class="mi-e ${e}">${et}</span></div>
      <div class="mi-d">${esc(MANT_EF_CORTO[r.ef]||r.ef)}${r.ef==='maxcat'?' hasta '+esc(r.max):''} · ${ROPER.lugar(r)?esc(ROPER.lugar(r)):r.alc==='zona'?esc((PER_ZONAS.find(z=>z[0]===r.zona)||[0,r.zona])[1]):(r.alc==='sala'?'sala '+esc(r.lista):'PSN '+esc(ps.join(', ')||r.lista||'—'))}</div>
      <div class="mi-d">${esc(mantCuando(r))}${r.nota?' · '+esc(r.nota):''}</div>
      <div class="mi-b"><button data-a="ver">🗺 Ver</button><button data-a="ed">✎ Editar</button><button data-a="dup">⧉ Copiar</button><button data-a="onoff">${r.off?'▶ Activar':'⏸ Apagar'}</button><button data-a="del">🗑</button></div>
    </div>`;
  }
  h+='</div><small class="lp-note">Lo que anotes aquí se tiene en cuenta en la <b>operación del día</b>, la <b>semana</b>, el <b>periodo</b> y el <b>análisis técnico</b>; las calles y los spots, en <b>Plataforma</b> y la <b>Simulación</b>; las salas, módulos y filtros, en el <b>interior de la terminal</b>. Una PSN <b>cerrada</b> no se asigna, una <b>sin puente</b> se usa solo si no queda otra, y con <b>tamaño limitado</b> solo entran aviones hasta ese tamaño. En el mapa se marcan con 🔧 en el momento de la línea del tiempo (o ahora, si la línea está cerrada). Se guardan solo en este equipo y viajan en la versión descargada.</small>';
  hosts.forEach(box=>{box.innerHTML=h;mantEventos(box);});
  document.querySelectorAll('.mant-cnt').forEach(s=>s.textContent=MANT.length?(act?act+' activas':MANT.length+''):'');
}
function mantLeeForm(box){
  const f=MANT_FORM;if(!f)return;
  box.querySelectorAll('[data-k]').forEach(el=>{f[el.dataset.k]=el.type==='checkbox'?el.checked:el.value;});
}
function mantEventos(box){
  box.querySelectorAll('[data-k]').forEach(el=>{
    el.onchange=()=>{
      const k=el.dataset.k,antes=MANT_FORM.motivo;mantLeeForm(box);
      if(k==='motivo'&&antes!==MANT_FORM.motivo){const m=mantMot(MANT_FORM.motivo);MANT_FORM.ef=m[3];if((m[2]!=='psn'||MANT_FORM.alc!=='psn')&&m[2]!==MANT_FORM.alc&&!(m[0]==='otro'&&MANT_FORM.alc!=='psn'))ROPER.alcance(MANT_FORM,m[2]);}
      if(['motivo','ef','diario','lista','zona','e0','e1','conpsn','otra'].includes(k))mantRender();
    };
  });
  box.querySelectorAll('[data-alc]').forEach(b=>b.onclick=()=>{mantLeeForm(box);if(MANT_FORM.alc!==b.dataset.alc)ROPER.alcance(MANT_FORM,b.dataset.alc);mantRender();});
  ROPER.eventos(box);
  box.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{
    const a=b.dataset.a,it=b.closest('.mant-it'),r=it?MANT.find(x=>x.id===it.dataset.id):null;
    if(a==='nueva'){MANT_FORM=mantNueva();mantRender();return;}
    if(a==='todas'||a==='ninguna'){for(const x of MANT){if(a==='todas')delete x.off;else x.off=true;}mantCambio();toast(a==='todas'?'Todas las restricciones quedaron activas.':'Todas quedaron apagadas. Siguen en la lista.');return;}
    if(a==='sel'){mantLeeForm(box);MANT_FORM.lista=(state.selected||[]).join(', ');if(!MANT_FORM.lista)toast('Primero toca en el mapa las PSN que quieres cerrar.',true);mantRender();return;}
    if(a==='no'){MANT_FORM=null;mantRender();return;}
    if(a==='ok'){
      mantLeeForm(box);const f=MANT_FORM;
      const mal=ROPER.revisa(f);if(mal){toast(mal,true);return;}
      const ta=mantTs(f.ini),tb=mantTs(f.fin);
      if(ta==null||(f.fin&&(tb==null||tb<=ta))){toast('Revisa las fechas: «hasta» tiene que ser después de «desde».',true);return;}
      const k=MANT.findIndex(x=>x.id===f.id);if(k>=0)MANT[k]=f;else MANT.push(f);
      MANT_FORM=null;mantCambio();toast('Guardado: '+mantNom(f)+' · '+(ROPER.lugar(f)||mantPsns(f).length+' PSN')+'.');return;
    }
    if(a==='limpia'){MANT=MANT.filter(x=>mantEstado(x)[0]!=='past');mantCambio();return;}
    if(!r)return;
    if(a==='ed'){MANT_FORM=Object.assign({},r);mantRender();return;}
    if(a==='dup'){MANT_FORM=Object.assign({},r,{id:'m'+Date.now().toString(36)});mantRender();return;}
    if(a==='onoff'){r.off=!r.off;mantCambio();return;}
    if(a==='del'){MANT=MANT.filter(x=>x!==r);mantCambio();toast('Quitada.');return;}
    if(a==='ver'){
      if(ROPER.ver(r))return;
      const ids=mantPsns(r).filter(id=>L[id]);if(!ids.length)return;
      /* en la línea del tiempo, salta al comienzo del cierre si cae dentro de lo que se ve */
      try{if(LIN.on){const iv=mantIntervalos(r),now=LIN.t0+LIN.i*LIN.paso;const x=iv.find(([p,q])=>q>LIN.t0&&p<LIN.t0+LIN.n*LIN.paso);
        if(x&&!(x[0]<=now&&now<x[1]))linIr(Math.max(0,Math.ceil((Math.max(x[0],LIN.t0)-LIN.t0)/LIN.paso)));}}catch(e){}
      state.selected=ids.slice();state.psn=ids[0];render();
      goTo(camBox(boxOf(ids),140),420);
    }
  });
}
/* las dos secciones se agregan en Ocupación y en la Línea del tiempo */
{
  const sec=id=>{const d=document.createElement('details');d.className='an-box ocu-sec mant-box';d.id=id;
    d.innerHTML='<summary>🔧 Mantenimientos y restricciones del operador <span class="mant-cnt"></span></summary><small class="lp-note">Cierra o limita posiciones por un tiempo: mantenimiento preventivo o correctivo de la PSN o del puente, obras, salas, calles de rodaje, spots, módulos de migración y filtros.</small><div class="mant-in"></div>';
    d.addEventListener('toggle',()=>{if(d.open)mantRender();});return d;};
  const o=$('ocuPanel')&&$('ocuPanel').querySelector('.ocu-stamp#ocuStamp');
  if(o)o.after(sec('mantO'));
  const lb=$('linPanel')&&$('linPanel').querySelector('.lp-body');
  if(lb){const first=lb.querySelector('details');lb.insertBefore(sec('mantL'),first?first.nextSibling:null);}
  setTimeout(mantRender,0);
}
