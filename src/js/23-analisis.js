/* ===================== v79: LÍNEA DEL TIEMPO DENTRO DEL ANÁLISIS, MÁS ANÁLISIS Y MÓDULO DE CARGA =====================
   (1) Un deslizador dentro de «Ocupación del aeropuerto en el periodo» muestra cómo está la plataforma en
   cada momento y va de la mano con la línea del tiempo.  (2) El análisis se puede limitar al nivel de
   ocupación (baja, media, alta, pico o «como este momento»).  (3) Seis análisis a elegir: uso de cada
   posición, duración en posición, ingreso a PSN y tránsitos, traslados internos, aeronaves por PSN y
   categorías por hora.  (4) Un módulo aparte para cargar y revisar los archivos de tiempos y PSN. */
var PERI=-1;              /* momento elegido en el deslizador del análisis (paso del periodo) */
var __perIdD=null;        /* para saber cuándo cambió el periodo armado */
if(!PER.nivel)PER.nivel='todo';
if(!PER.opc)PER.opc='uso';

/* ---------- nivel de ocupación ---------- */
function perNivelFiltro(D,M){
  const k=PER.nivel||'todo';if(k==='todo')return null;
  let mx=0;for(let i=0;i<D.n;i++)if(M[i]&&D.niv[i]>mx)mx=D.niv[i];
  if(k==='momento'){
    const i=Math.max(0,Math.min(D.n-1,PERI<0?0:PERI)),c=D.niv[i],tol=Math.max(2,Math.round(c*0.1));
    return{ok:v=>Math.abs(v-c)<=tol,txt:'ocupación parecida a la del '+perHora(D,i)+' ('+Math.max(0,c-tol)+' a '+(c+tol)+' aviones)'};
  }
  const a=Math.round(mx/3),b=Math.round(mx*2/3),p=Math.round(mx*0.9);
  return({bajo:{ok:v=>v<a,txt:'ocupación baja (menos de '+a+' aviones)'},
    medio:{ok:v=>v>=a&&v<b,txt:'ocupación media ('+a+' a '+Math.max(a,b-1)+' aviones)'},
    alto:{ok:v=>v>=b,txt:'ocupación alta ('+b+' aviones o más)'},
    pico:{ok:v=>v>=p,txt:'pico ('+p+' aviones o más)'}})[k]||null;
}

/* ---------- utilidades ---------- */
const perMin=m=>{m=Math.round(m);if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h+' h'+(r?' '+('0'+r).slice(-2):'');};
function perEst(arr){
  if(!arr.length)return null;
  const o=arr.slice().sort((a,b)=>a-b),q=p=>o[Math.min(o.length-1,Math.floor(p*(o.length-1)+0.5))];
  return{n:o.length,prom:o.reduce((a,b)=>a+b,0)/o.length,med:q(0.5),p90:q(0.9),min:o[0],max:o[o.length-1]};
}
const perHoraDe=ts=>{const loc=ts-18000;return Math.floor(((loc%86400)+86400)%86400/3600);};
/* estancias que tocan la franja (y el nivel) del análisis */
function perEnMascara(A){
  const D=A.D,M=A.M,n=D.n,pre=new Int32Array(n+1);
  for(let i=0;i<n;i++)pre[i+1]=pre[i]+M[i];
  const toca=s=>{const a=Math.max(0,s.i0),b=Math.min(n,s.i1);return b>a&&pre[b]-pre[a]>0;};
  const pasos=s=>{const a=Math.max(0,s.i0),b=Math.min(n,s.i1);return b>a?pre[b]-pre[a]:0;};
  return{st:D.stays.filter(toca),pasos,pre};
}
const perTipoNom=m=>m?m+(catOf(m)?' ('+catOf(m)+')':''):'—';
const perPsnBtn=id=>`<button class="per-pb" data-psn="${esc(id)}">${esc(id)}</button>`;
function perPsnClic(el){
  el.querySelectorAll('[data-psn]').forEach(b=>b.onclick=()=>{openOcuPanel(false);addSelected(b.dataset.psn);goTo(camBox(boxOf([b.dataset.psn]),160),420);});
}

/* ---------- el momento elegido ---------- */
let __perMomRaf=0,__perMomI=-1;
function perMomPinta(i){
  __perMomI=i;if(__perMomRaf)return;
  __perMomRaf=requestAnimationFrame(()=>{__perMomRaf=0;perMomPintaYa(__perMomI);});
}
function perMomPintaYa(i){
  const D=PERD,box=$('perMom');if(!D||!box)return;
  i=Math.max(0,Math.min(D.n-1,i|0));
  $('perMomT').textContent=perHora(D,i);
  const ocu=D.stays.filter(s=>s.i0<=i&&i<s.i1);
  const porCat={},porZona={};let cont=0,rem=0;
  const occ=new Map();
  for(const s of ocu){porCat[s.cat]=(porCat[s.cat]||0)+1;const z=perZonaDe(s.psn);porZona[z]=(porZona[z]||0)+1;
    if(isRemotePos(s.psn))rem++;else cont++;occ.set(s.psn,s);}
  const blk=new Set();
  for(const [id,s] of occ)for(const [tg,ef] of computeAffectedFor(id,null,s.cat))if(ef.kind==='blocked'&&!occ.has(tg))blk.add(tg);
  const tot=IDS.length,libres=Math.max(0,tot-occ.size-blk.size);
  const A=PERA;let comp='';
  if(A&&A.prom){const d=Math.round((ocu.length/A.prom-1)*100);comp=d===0?'igual al promedio':(d>0?d+' % más':(-d)+' % menos')+' que el promedio del análisis ('+A.prom.toFixed(1)+')';}
  const lleg=D.stays.filter(s=>s.i0===i&&i>0&&s.tramo!==2).length,sal=D.stays.filter(s=>s.i1===i&&!s.sinSal).length;
  const dem=D.dem?D.dem[i]:ocu.length;
  const zn=Object.entries(porZona).sort((a,b)=>b[1]-a[1]).map(([k,v])=>{const z=PER_ZONAS.find(x=>x[0]===k);return esc(z?z[1].replace(/\s*\(.*\)/,''):k)+' <b>'+v+'</b>';}).join(' · ');
  box.innerHTML=
    '<div class="per-mom-k"><div><b>'+ocu.length+'</b><small>ocupadas</small></div><div><b>'+cont+' / '+rem+'</b><small>contacto / remotas</small></div>'+
    '<div><b class="rj">'+blk.size+'</b><small>cerradas por restricción</small></div><div><b class="vd">'+libres+'</b><small>libres</small></div></div>'+
    '<div class="ocu-stamp">'+(comp?esc(comp)+' · ':'')+(dem>ocu.length?'<b>'+(dem-ocu.length)+' aviones sin posición</b> · ':'')+'en este paso llegan '+lleg+' y salen '+sal+'</div>'+
    '<div class="per-mom-c">'+['B','C','D','E','F'].map(c=>`<span><i>${c}</i>${porCat[c]||0}</span>`).join('')+'</div>'+
    (zn?'<div class="ocu-stamp">'+zn+'</div>':'')+
    (ocu.length?'<div class="per-mom-l">'+ocu.sort((a,b)=>(''+a.psn).localeCompare(''+b.psn,undefined,{numeric:true})).slice(0,24)
      .map(s=>`<button data-psn="${esc(s.psn)}" title="${esc(s.motivo||'')}"><b>${esc(s.psn)}</b> ${esc(s.vuelo||'')} <small>${esc(s.modelo||'')}</small></button>`).join('')+
      (ocu.length>24?'<small> y '+(ocu.length-24)+' más</small>':'')+'</div>':'');
  perPsnClic(box);
  /* raya en la curva */
  const sv=document.querySelector('#perCurva svg');
  if(sv){let ln=sv.querySelector('#pcNow');
    if(!ln){ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.id='pcNow';ln.setAttribute('class','pc-now');ln.setAttribute('y1','0');ln.setAttribute('y2','120');sv.append(ln);}
    const x=(i*600/Math.max(1,D.n-1)).toFixed(1);ln.setAttribute('x1',x);ln.setAttribute('x2',x);}
}
let __perNivT=0;
function perMomIr(i,desdeLinea){
  if(!PERD)return;
  PERI=Math.max(0,Math.min(PERD.n-1,i|0));
  const r=$('perMomR');if(r&&+r.value!==PERI)r.value=PERI;
  perMomPinta(PERI);
  /* con «como este momento», el análisis sigue al deslizador */
  if(PER.nivel==='momento'){clearTimeout(__perNivT);__perNivT=setTimeout(()=>renderPeriodo(),desdeLinea?400:180);}
}

/* ---------- análisis a elegir ---------- */
function perOpcRender(A){
  const out=$('perOpcOut');if(!out)return;
  document.querySelectorAll('#perOpc button').forEach(b=>b.classList.toggle('on',b.dataset.o===PER.opc));
  if(!A){out.innerHTML='';return;}
  const D=A.D,{st,pasos}=perEnMascara(A),k=PER.opc,horasM=A.nM*D.paso/3600;
  const sinReal=D.fuente!=='propios';
  let h='';
  if(k==='uso'){
    const u={};
    for(const s of st){const p=pasos(s);const x=u[s.psn]=u[s.psn]||{p:0,v:0,dur:[],tipos:{}};x.p+=p;x.v++;x.dur.push(s.dur);if(s.modelo)x.tipos[s.modelo]=(x.tipos[s.modelo]||0)+1;}
    const ids=IDS.filter(id=>P[id]).sort((a,b)=>((u[b]||{}).p||0)-((u[a]||{}).p||0)||a.localeCompare(b,undefined,{numeric:true}));
    const usadas=ids.filter(id=>u[id]).length;
    h+=`<div class="ocu-stamp"><b>${usadas}</b> de ${ids.length} posiciones tuvieron avión en ${perMin(horasM*60)} analizadas. El uso es el tiempo con avión encima dentro de la franja.</div>`;
    h+='<div class="per-t per-t6"><div class="h">PSN</div><div class="h">Uso</div><div class="h">Horas</div><div class="h">Vuelos</div><div class="h">Estancia prom.</div><div class="h">Tipo más común</div>';
    for(const id of ids){const x=u[id];
      const pct=x?Math.round(x.p/A.nM*100):0,tp=x?Object.entries(x.tipos).sort((a,b)=>b[1]-a[1])[0]:null;
      h+=`<div>${perPsnBtn(id)}</div><div><div class="an-bar" style="width:${pct}%"></div><small>${pct}%</small></div><div>${x?(x.p*D.paso/3600).toFixed(1):'0'}</div><div>${x?x.v:0}</div><div>${x?perMin(x.dur.reduce((a,b)=>a+b,0)/x.dur.length):'—'}</div><div>${tp?esc(perTipoNom(tp[0])):'—'}</div>`;}
    h+='</div>';
  }else if(k==='dur'){
    const ds=st.map(s=>s.dur).filter(x=>x>0);
    const cortes=[[0,45,'menos de 45 min'],[45,90,'45 a 90 min'],[90,180,'1 h 30 a 3 h'],[180,360,'3 a 6 h'],[360,720,'6 a 12 h'],[720,1e9,'más de 12 h']];
    const cu=cortes.map(([a,b])=>ds.filter(x=>x>=a&&x<b).length),mx=Math.max(1,...cu);
    const e=perEst(ds);
    h+=e?`<div class="ocu-stamp">${e.n} estancias en posición: promedio <b>${perMin(e.prom)}</b>, la mitad dura menos de <b>${perMin(e.med)}</b> y 9 de cada 10 menos de <b>${perMin(e.p90)}</b>.${sinReal?' (Banco de pruebas: tiempos simulados.)':''}</div>`:'<div class="ocu-stamp">No hay estancias en la franja.</div>';
    h+='<div class="per-hist">'+cortes.map(([,,t],j)=>`<div><span>${t}</span><div class="an-bar" style="width:${Math.round(cu[j]/mx*100)}%"></div><small>${cu[j]}${ds.length?' · '+Math.round(cu[j]/ds.length*100)+'%':''}</small></div>`).join('')+'</div>';
    h+='<div class="an-t">Por tamaño de avión</div><div class="per-t per-t5"><div class="h">Tamaño</div><div class="h">Estancias</div><div class="h">Promedio</div><div class="h">Mediana</div><div class="h">9 de 10 bajo</div>';
    for(const c of ['B','C','D','E','F']){const ec=perEst(st.filter(s=>s.cat===c).map(s=>s.dur));
      h+=`<div class="c">${c}</div><div>${ec?ec.n:0}</div><div>${ec?perMin(ec.prom):'—'}</div><div>${ec?perMin(ec.med):'—'}</div><div>${ec?perMin(ec.p90):'—'}</div>`;}
    h+='</div><div class="an-t">Por sector</div><div class="per-t per-t5"><div class="h">Sector</div><div class="h">Estancias</div><div class="h">Promedio</div><div class="h">Mediana</div><div class="h">Más larga</div>';
    for(const [z,nom] of PER_ZONAS){const ez=perEst(st.filter(s=>perZonaDe(s.psn)===z).map(s=>s.dur));if(!ez)continue;
      h+=`<div class="c">${esc(nom)}</div><div>${ez.n}</div><div>${perMin(ez.prom)}</div><div>${perMin(ez.med)}</div><div>${perMin(ez.max)}</div>`;}
    h+='</div>';
  }else if(k==='ing'){
    /* ingreso: aterrizaje → calzos dentro · salida: calzos fuera → despegue · tránsito: calzos → calzos */
    const tin=[],tout=[],zin={},zout={},hin={};
    for(const s of st){
      if(s.ld&&s.tIn&&s.tramo!==2){const m=(s.tIn-s.ld)/60;if(m>0&&m<90){tin.push(m);const z=perZonaDe(s.psn);(zin[z]=zin[z]||[]).push(m);const hh=perHoraDe(s.ld);(hin[hh]=hin[hh]||[]).push(m);}}
      if(s.tk&&s.tOut&&s.tramo!==1){const m=(s.tk-s.tOut)/60;if(m>0&&m<90){tout.push(m);const z=perZonaDe(s.psn);(zout[z]=zout[z]||[]).push(m);}}
    }
    const ei=perEst(tin),eo=perEst(tout);
    const fila=(t,e)=>e?`<div class="c">${t}</div><div>${e.n}</div><div><b>${perMin(e.prom)}</b></div><div>${perMin(e.med)}</div><div>${perMin(e.p90)}</div>`:`<div class="c">${t}</div><div>0</div><div>—</div><div>—</div><div>—</div>`;
    h+='<div class="per-t per-t5"><div class="h">Tiempo</div><div class="h">Vuelos</div><div class="h">Promedio</div><div class="h">Mediana</div><div class="h">9 de 10 bajo</div>'+
      fila('Ingreso a PSN (aterrizaje → calzos)',ei)+fila('Salida de PSN (calzos fuera → despegue)',eo)+'</div>';
    if(!ei&&!eo)h+='<div class="ocu-stamp">Para el tiempo de ingreso y de salida hacen falta las columnas <b>aterrizaje</b> y <b>calzos dentro</b> (y <b>calzos fuera</b> y <b>despegue</b>). '+(sinReal?'El banco de pruebas no las trae: carga un archivo en «📂 Cargar tiempos y PSN asignadas».':'Los archivos cargados no las traen.')+'</div>';
    if(ei||eo){
      h+='<div class="an-t">Por sector</div><div class="per-t per-t3"><div class="h">Sector</div><div class="h">Ingreso prom.</div><div class="h">Salida prom.</div>';
      for(const [z,nom] of PER_ZONAS){const a=perEst(zin[z]||[]),b=perEst(zout[z]||[]);if(!a&&!b)continue;
        h+=`<div class="c">${esc(nom)}</div><div>${a?perMin(a.prom)+' <small>('+a.n+')</small>':'—'}</div><div>${b?perMin(b.prom)+' <small>('+b.n+')</small>':'—'}</div>`;}
      h+='</div>';
      const hs=Object.keys(hin).map(Number).sort((a,b)=>a-b);
      if(hs.length){const mxh=Math.max(...hs.map(x=>perEst(hin[x]).prom));
        h+='<div class="an-t">Ingreso a PSN por hora de aterrizaje</div><div class="per-hist">'+hs.map(x=>{const e=perEst(hin[x]);
          return`<div><span>${('0'+x).slice(-2)}:00</span><div class="an-bar" style="width:${Math.round(e.prom/mxh*100)}%"></div><small>${perMin(e.prom)} · ${e.n}</small></div>`;}).join('')+'</div>';}
    }
    /* tránsito: el tiempo completo en tierra de cada rotación con llegada y salida */
    const rots=st.filter(s=>s.tramo!==2&&!s.sinSal||s.tramo===1).filter(s=>sinReal||['mat','vuelo','fila'].includes(s.cruce));
    const et=perEst(rots.map(s=>s.durTot).filter(x=>x>0));
    h+='<div class="an-t">Duración de los tránsitos (de calzos dentro a calzos fuera)</div>';
    if(et){
      h+=`<div class="ocu-stamp">${et.n} tránsitos: promedio <b>${perMin(et.prom)}</b>, mediana <b>${perMin(et.med)}</b>, 9 de cada 10 en menos de <b>${perMin(et.p90)}</b>.${sinReal?' (Banco de pruebas: tiempos simulados.)':' Solo cuentan las rotaciones que tienen llegada y salida.'}</div>`;
      h+='<div class="per-t per-t5"><div class="h">Tamaño</div><div class="h">Tránsitos</div><div class="h">Promedio</div><div class="h">Mediana</div><div class="h">Más corto</div>';
      for(const c of ['B','C','D','E','F']){const e=perEst(rots.filter(s=>s.cat===c).map(s=>s.durTot));
        h+=`<div class="c">${c}</div><div>${e?e.n:0}</div><div>${e?perMin(e.prom):'—'}</div><div>${e?perMin(e.med):'—'}</div><div>${e?perMin(e.min):'—'}</div>`;}
      h+='</div><div class="an-t">Por aerolínea (las 10 con más tránsitos)</div><div class="per-t per-t4"><div class="h">Aerolínea</div><div class="h">Tránsitos</div><div class="h">Promedio</div><div class="h">Mediana</div>';
      const pa={};for(const s of rots)(pa[s.cd||'?']=pa[s.cd||'?']||[]).push(s.durTot);
      Object.entries(pa).sort((a,b)=>b[1].length-a[1].length).slice(0,10).forEach(([cd,arr])=>{const e=perEst(arr);
        h+=`<div class="c" title="${esc((AL[cd]||{}).name||'')}">${esc(cd)}</div><div>${e.n}</div><div>${perMin(e.prom)}</div><div>${perMin(e.med)}</div>`;});
      h+='</div>';
    }else h+='<div class="ocu-stamp">No hay rotaciones con llegada y salida en la franja.</div>';
  }else if(k==='tras'){
    const tr=st.filter(s=>s.tramo===2&&A.M[Math.max(0,Math.min(D.n-1,s.i0))]);
    if(!tr.length){
      h+='<div class="ocu-stamp">No hay traslados internos en la franja. '+(sinReal?'El banco de pruebas no los simula: ':'')+'Se reconocen cuando el archivo trae una fila de <b>traslado</b> (matrícula, hora y PSN destino) o cuando la <b>PSN de llegada</b> y la <b>PSN de salida</b> de un mismo avión son distintas.</div>';
    }else{
      const pares={},porH=new Array(24).fill(0),antes=[];
      for(const s of tr){const k2=s.desde+' → '+s.psn;pares[k2]=(pares[k2]||0)+1;porH[perHoraDe(D.t0+s.i0*D.paso)]++;}
      for(const s of st)if(s.tramo===1)antes.push(s.dur);
      const ea=perEst(antes),mats=new Set(tr.map(s=>s.mat).filter(Boolean));
      h+=`<div class="ocu-stamp"><b>${tr.length} traslados internos</b> de ${mats.size||tr.length} aviones${ea?'; antes de moverlos estuvieron en la primera PSN un promedio de <b>'+perMin(ea.prom)+'</b>':''}. De contacto a remota: <b>${tr.filter(s=>!isRemotePos(s.desde)&&isRemotePos(s.psn)).length}</b>; de remota a contacto: <b>${tr.filter(s=>isRemotePos(s.desde)&&!isRemotePos(s.psn)).length}</b>.</div>`;
      h+='<div class="an-t">Movimientos más repetidos</div><div class="per-t per-t2"><div class="h">De → a</div><div class="h">Veces</div>';
      Object.entries(pares).sort((a,b)=>b[1]-a[1]).slice(0,12).forEach(([k2,v])=>{h+=`<div class="c">${esc(k2)}</div><div>${v}</div>`;});
      const mx=Math.max(1,...porH);
      h+='</div><div class="an-t">A qué hora se hacen</div><div class="per-hist">'+porH.map((v,x)=>v?`<div><span>${('0'+x).slice(-2)}:00</span><div class="an-bar" style="width:${Math.round(v/mx*100)}%"></div><small>${v}</small></div>`:'').join('')+'</div>';
    }
  }else if(k==='tipos'){
    const tot={},porP={};
    for(const s of st){const m=s.modelo||'?';tot[m]=(tot[m]||0)+1;const x=porP[s.psn]=porP[s.psn]||{};x[m]=(x[m]||0)+1;}
    const n=st.length||1,mx=Math.max(1,...Object.values(tot));
    h+='<div class="an-t">Aeronaves más comunes en la franja</div><div class="per-hist">'+Object.entries(tot).sort((a,b)=>b[1]-a[1]).slice(0,12)
      .map(([m,v])=>`<div><span>${esc(perTipoNom(m))}</span><div class="an-bar" style="width:${Math.round(v/mx*100)}%"></div><small>${v} · ${Math.round(v/n*100)}%</small></div>`).join('')+'</div>';
    h+='<div class="an-t">Por posición</div><div class="per-t per-t5"><div class="h">PSN</div><div class="h">Más común</div><div class="h">Segundo</div><div class="h">Tercero</div><div class="h">Vuelos</div>';
    Object.keys(porP).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).forEach(id=>{
      const l=Object.entries(porP[id]).sort((a,b)=>b[1]-a[1]),sum=l.reduce((a,b)=>a+b[1],0);
      const c=j=>l[j]?esc(perTipoNom(l[j][0]))+' <small>'+Math.round(l[j][1]/sum*100)+'%</small>':'—';
      h+=`<div>${perPsnBtn(id)}</div><div>${c(0)}</div><div>${c(1)}</div><div>${c(2)}</div><div>${sum}</div>`;});
    h+='</div>';
  }else if(k==='hora'){
    const cats=['B','C','D','E','F'],suma={},cuenta=new Array(24).fill(0),mxs={};
    for(const c of cats){suma[c]=new Array(24).fill(0);mxs[c]=new Array(24).fill(0);}
    for(let i=0;i<D.n;i++){if(!A.M[i])continue;const hh=perHoraDe(D.t0+i*D.paso);cuenta[hh]++;
      for(const c of cats){const v=A.cat[c]?A.cat[c][i]:0;suma[c][hh]+=v;if(v>mxs[c][hh])mxs[c][hh]=v;}}
    let top=1;for(let x=0;x<24;x++)for(const c of cats)if(cuenta[x])top=Math.max(top,suma[c][x]/cuenta[x]);
    h+='<div class="ocu-stamp">Aviones en tierra de cada tamaño, en promedio a esa hora (y el máximo, en pequeño). Solo cuentan las horas dentro del análisis.</div>';
    h+='<div class="per-t per-t7"><div class="h">Hora</div>'+cats.map(c=>`<div class="h">${c}</div>`).join('')+'<div class="h">Total</div>';
    for(let x=0;x<24;x++){if(!cuenta[x])continue;let t=0;
      h+=`<div class="c">${('0'+x).slice(-2)}:00</div>`;
      for(const c of cats){const v=suma[c][x]/cuenta[x];t+=v;
        h+=`<div class="per-heat" style="--a:${(v/top).toFixed(2)}">${v?v.toFixed(1):'·'}<small>${mxs[c][x]||''}</small></div>`;}
      h+=`<div><b>${t.toFixed(1)}</b></div>`;}
    h+='</div>';
  }
  out.innerHTML=h;
  perPsnClic(out);
}

/* ---------- módulo de carga ---------- */
function perCargaPinta(){
  const res=$('cargaRes'),li=$('cargaLista');if(!res||!li)return;
  if(PERVUE&&PERVUE.length){perRotaciones();const C=PERCRUCE||{};
    const conT={ld:0,ti:0,to:0,tk:0,psn:0};for(const r of PERVUE){for(const k in conT)if(r[k])conT[k]++;}
    res.innerHTML='<b>'+PERVUE.length+' filas</b> → <b>'+(C.rot||0)+' rotaciones</b>: '+[C.mat?C.mat+' por matrícula':'',C.vuelo?C.vuelo+' por vuelo enlazado':'',C.fila?C.fila+' en la misma fila':'',C.soloOut?C.soloOut+' solo salida':'',C.soloIn?C.soloIn+' solo llegada':''].filter(Boolean).join(', ')+
      (C.tras?' · <b>'+C.tras+' traslados internos</b>':'')+(C.trasSin?' ('+C.trasSin+' filas de traslado sin estancia que coincida)':'')+
      '<br>Con PSN: '+conT.psn+' · con aterrizaje: '+conT.ld+' · con calzos dentro/llegada: '+conT.ti+' · con calzos fuera/salida: '+conT.to+' · con despegue: '+conT.tk+
      (PER.fuente==='banco'?'<br><i>El periodo está usando el banco de pruebas: pulsa «Analizar lo cargado».</i>':'');
  }else res.innerHTML='Todavía no hay archivos cargados. Descarga la plantilla para ver el formato.';
  li.innerHTML=(PERFILES||[]).map(f=>{
    const tipos=Object.entries(f.tipos||{}).map(([k,v])=>v+' '+({A:'llegadas',D:'salidas',R:'rotaciones',T:'traslados'}[k]||k)).join(', ');
    const cols=Object.entries(f.cols||{}).map(([c,hd])=>`<span title="columna «${esc(hd)}»">${esc(PER_COLNOM[c]||c)}</span>`).join('');
    return`<div class="carga-f"><b>📄 ${esc(f.n)}</b><small>${f.filas} de ${f.leidas} filas útiles${f.ini?' · '+esc(f.ini)+(f.fin&&f.fin!==f.ini?' a '+esc(f.fin):''):''}${tipos?' · '+esc(tipos):''}</small>
      <div class="carga-c">${cols||'<i>no se reconoció ninguna columna</i>'}</div>
      ${f.sin&&f.sin.length?'<small class="carga-x">No usadas: '+f.sin.map(esc).join(', ')+'</small>':''}</div>`;}).join('');
}

/* ---------- enganches ---------- */
const __perRender0=renderPeriodo;
renderPeriodo=function(){
  __perRender0();
  const D=PERD,r=$('perMomR');
  document.querySelectorAll('#perNivel button').forEach(b=>b.classList.toggle('on',b.dataset.n===(PER.nivel||'todo')));
  const mom=document.querySelector('.per-mom');
  if(!D){if(mom)mom.hidden=true;perOpcRender(null);return;}
  if(mom)mom.hidden=false;
  if(__perIdD!==D){__perIdD=D;if(PERI<0||PERI>=D.n||PER.nivel!=='momento')PERI=PERA?PERA.pico.i:0;}
  if(r){r.max=D.n-1;r.value=PERI;}
  perMomPintaYa(PERI);
  perOpcRender(PERA);
};
const __perSync0=perSyncUI;
perSyncUI=function(){__perSync0();perCargaPinta();};
/* la línea del tiempo y el deslizador del análisis van juntos cuando muestran el periodo */
const __linIr0=linIr;
linIr=function(i){
  __linIr0(i);
  if(LIN.src==='rango'&&PERD&&LIN.n===PERD.n&&LIN.i!==PERI)perMomIr(LIN.i,true);
};

setTimeout(()=>{
  if(!$('perBox'))return;
  const r=$('perMomR');
  if(r)r.oninput=e=>perMomIr(+e.target.value);
  $('perMomPrev').onclick=()=>perMomIr(PERI-1);
  $('perMomNext').onclick=()=>perMomIr(PERI+1);
  $('perMomMapa').onclick=()=>{if(PERD)perALinea(PERI<0?0:PERI);};
  document.querySelectorAll('#perNivel button').forEach(b=>b.onclick=()=>{PER.nivel=b.dataset.n;perGuarda();if(PERD)renderPeriodo();});
  document.querySelectorAll('#perOpc button').forEach(b=>b.onclick=()=>{PER.opc=b.dataset.o;perGuarda();perOpcRender(PERA);});
  /* módulo de carga */
  $('cargaNuevo').onclick=()=>$('perNuevo').click();
  $('cargaAdd').onclick=()=>$('perAdd').click();
  $('cargaTpl').onclick=perPlantilla;
  $('cargaBorra').onclick=()=>$('perBorra').click();
  $('cargaVer').onclick=()=>{
    if(!PERVUE||!PERVUE.length){toast('Primero carga un archivo.',true);return;}
    PER.fuente='archivo';perGuarda();perSyncUI();
    $('perBox').open=true;perActualiza(true);
    setTimeout(()=>$('perBox').scrollIntoView({block:'start',behavior:'smooth'}),80);
  };
  const ir=$('perIrCarga');
  if(ir)ir.onclick=()=>{$('cargaBox').open=true;$('cargaBox').scrollIntoView({block:'start',behavior:'smooth'});};
  perCargaPinta();
  document.querySelectorAll('#perOpc button').forEach(b=>b.classList.toggle('on',b.dataset.o===PER.opc));
  document.querySelectorAll('#perNivel button').forEach(b=>b.classList.toggle('on',b.dataset.n===(PER.nivel||'todo')));
},0);
