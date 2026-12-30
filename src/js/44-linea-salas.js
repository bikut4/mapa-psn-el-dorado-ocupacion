/* ===================== v118: SALAS Y SWING GATE EN LA LÍNEA DEL TIEMPO =====================
   En la Línea del tiempo, una sección «🚪 Salas y Swing gate» dentro del panel que sigue el momento
   elegido: qué sala usa cada avión parqueado en contacto (nacional o internacional), cómo trabaja
   cada PSN del Swing gate y, si se abre, el plano 4.70 / 8.70 de la app de Swing gate con los
   embarques y desembarques del día hasta ese momento (marco a ../tiempo-real/swing.html). */
if(PAGINA==='linea')(function(){
  const SGP={'22':{nal:'C8',int:'B6'},'24':{nal:'C9',int:'B5'},'27':{int:'B3'},'20':{nal:'C7B',int:'B7B'},'19':{nal:'C7A',int:'B7A'},'17':{nal:'C6',int:'B8'},'15':{nal:'C5'}};
  const SW=['17','19','20','22','24'];
  const K='psn_v118_linsg';
  let plano='';try{plano=localStorage.getItem(K)||'';}catch(e){}
  const lb=$('linPanel')&&$('linPanel').querySelector('.lp-body');if(!lb)return;
  const sec=document.createElement('details');sec.className='ocu-sec lin-sg';sec.id='linSg';sec.open=true;
  sec.innerHTML=`<summary>🚪 Salas y Swing gate</summary>
    <small class="lp-note">Sigue el momento de la línea: sala que usa cada avión en contacto y cómo trabaja cada puente flexible del Swing gate (C nacional / B internacional).</small>
    <div class="lsg-sum" id="lsgSum"></div>
    <div class="lsg-sw" id="lsgSw"></div>
    <div class="lp-actions"><button data-pl="470">Plano 4.70</button><button data-pl="870">Plano 8.70</button><button data-pl="">Sin plano</button></div>
    <div class="lsg-plano" id="lsgPlano" hidden><iframe id="lsgIf" title="Plano del Swing gate"></iframe><small class="lp-note" id="lsgPn"></small></div>
    <details class="lsg-salas"><summary>Salas en uso en este momento</summary><div id="lsgSalas"></div></details>`;
  const first=lb.querySelector('details');lb.insertBefore(sec,first?first.nextSibling:null);
  sec.querySelector('.lp-actions').addEventListener('click',e=>{const b=e.target.closest('[data-pl]');if(!b)return;
    plano=b.dataset.pl;try{localStorage.setItem(K,plano);}catch(x){}ult='';pinta();});

  /* nacional / internacional de una estancia: zona del vuelo; la sala del vuelo manda si es del Swing gate */
  function tipo(s){
    if(s.sala){const ps=PSN_SALA[s.psn]||{};if(ps.int===s.sala)return'int';if(ps.nal===s.sala)return'nal';}
    if(s.z==='int')return'int';if(s.z==='nal'||s.z==='t2')return'nal';
    /* línea medida (ADS-B): por el indicativo, como en Operación en tiempo real (probable) */
    const cs=String(s.cs||s.vuelo||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(/^JEC587/.test(cs)||/^AVA0?\d{1,3}$/.test(cs))return'int';
    if(/^HK/.test(cs)||['NSE','EFY','JEC','SRC','KRE','ARP','ADA','SAR','LCO'].includes(cs.slice(0,3)))return'nal';
    if(['AVA','AVR','ARE','RPB','LAE','TPA','AVH'].includes(cs.slice(0,3)))return'?';
    if(/^[A-Z]{3}\d/.test(cs))return'int';
    return'?';
  }
  const hm=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ts*1000));
  const tsDe=i=>LIN.t0+i*LIN.paso;
  const salaDe=(s,t)=>{const ps=PSN_SALA[s.psn]||{};return t==='int'?ps.int:t==='nal'?ps.nal:(s.sala||ps.nal||ps.int||'');};

  /* vuelos del día del momento elegido en el formato de la app de Swing gate */
  function ops(){
    const T=tsDe(LIN.i),m0=minBog(T),d0=T-m0*60,mm=ts=>Math.round((ts-d0)/60),L=[];
    for(const s of LIN.stays||[]){
      if(!SGP[s.psn])continue;
      let t=tipo(s);if(!SGP[s.psn][t])t=SGP[s.psn].nal?'nal':'int';
      const a=tsDe(s.i0),b=tsDe(s.i1),v=s.vuelo||s.cs||'';
      if(s.i0>0&&!s.desde){const ini=mm(a);if(ini>=0&&ini<1440)L.push({psn:s.psn,acc:'des',tipo:t,ini,dur:20,v:v+' · desembarque'});}
      if(!s.sinSal){const fin=mm(b),ant=['D','E','F'].includes(s.cat)?60:40,ini=Math.max(0,fin-ant);
        if(fin>0&&ini<1440)L.push({psn:s.psn,acc:'emb',tipo:t,ini,dur:Math.max(5,fin-ini),v:v+' · embarque'});}
    }
    return{ops:L.sort((x,y)=>x.ini-y.ini),t:m0};
  }
  function etiquetas(oc){
    const out={};
    for(const p in SGP){const s=oc.get(p);if(!s)continue;const t=tipo(s);
      out[p]={k:t==='?'?'dud':t,a:`${s.vuelo||s.cs||'avión'}${s.modelo?' · '+s.modelo:''}`,b:(s.sinSal?'':'sale '+hm(tsDe(s.i1)))+(s.cat?' · Cat. '+s.cat:'')};}
    return out;
  }
  let listo=false,cargado=false,ult='';
  function manda(oc){
    if(!listo)return;
    const {ops:o,t}=ops(),lab=etiquetas(oc),k=JSON.stringify(o)+'|'+t+'|'+plano+'|'+JSON.stringify(lab);
    if(k===ult)return;ult=k;
    try{$('lsgIf').contentWindow.postMessage({sgEmb:1,acc:o,lab,t,nivel:plano==='870'?'870':'470'},'*');}catch(e){}
    $('lsgPn').textContent=`${o.length} embarques y desembarques del día en el Swing gate; las puertas abiertas y cerradas a las ${hm(tsDe(LIN.i))} las calcula la app de Swing gate.`;
  }
  addEventListener('message',e=>{const d=e.data;if(!d||e.source!==($('lsgIf')||{}).contentWindow)return;
    if(d.sgEmbListo){listo=true;ult='';pinta();}
    if(d.sgEmbErr)$('lsgPn').textContent='El plano no pudo pintar estos vuelos: '+d.sgEmbErr;});

  function pinta(){
    sec.querySelectorAll('[data-pl]').forEach(b=>b.classList.toggle('on',b.dataset.pl===plano));
    if(!LIN.stays||!LIN.n){$('lsgSum').innerHTML='<small class="lp-note">Abre la línea del tiempo para ver las salas.</small>';$('lsgSw').innerHTML='';$('lsgSalas').innerHTML='';$('lsgPlano').hidden=true;return;}
    const oc=linEn(LIN.i);
    /* salas en uso: aviones en PSN con sala (contacto) */
    const filas=[];let nN=0,nI=0,nD=0;
    for(const [p,s] of oc){const ps=PSN_SALA[p];if(!ps||!(ps.nal||ps.int))continue;
      const t=tipo(s),sala=salaDe(s,t);if(t==='int')nI++;else if(t==='nal')nN++;else nD++;
      filas.push({p,s,t,sala});}
    filas.sort((a,b)=>String(a.sala).localeCompare(String(b.sala),undefined,{numeric:true}));
    $('lsgSum').innerHTML=`<i class="nal"><b>${nN}</b>salas nacionales</i><i class="int"><b>${nI}</b>internacionales</i>${nD?`<i class="dud"><b>${nD}</b>por confirmar</i>`:''}<i><b>${hm(tsDe(LIN.i))}</b>momento</i>`;
    $('lsgSw').innerHTML=SW.map(id=>{const s=oc.get(id),ps=PSN_SALA[id]||{};
      if(!s)return `<div class="lsg-p libre"><b>${id}</b><span>Libre · sala ${esc(ps.nal||'?')} o ${esc(ps.int||'?')}</span></div>`;
      const t=tipo(s),sala=salaDe(s,t);
      return `<div class="lsg-p ${t==='?'?'dud':t}"><b>${id}</b><span><b>${esc(s.vuelo||s.cs||'avión')}</b> ${esc(s.modelo||'')}${s.cat?' · Cat. '+esc(s.cat):''}</span><small>${t==='int'?'Internacional · puente a sala '+esc(sala):t==='nal'?'Nacional · puente a sala '+esc(sala):'Por confirmar'}${s.sinSal?'':' · sale '+hm(tsDe(s.i1))}</small></div>`;}).join('');
    $('lsgSalas').innerHTML=filas.length?filas.map(f=>`<div class="lsg-f ${f.t==='?'?'dud':f.t}"><b>${esc(f.sala||'?')}</b><span>PSN ${esc(f.p)} · ${esc(f.s.vuelo||f.s.cs||'')}</span><small>${f.t==='int'?'internacional':f.t==='nal'?'nacional':'por confirmar'}</small></div>`).join(''):'<small class="lp-note">Ningún avión en posición con sala.</small>';
    $('lsgPlano').hidden=!plano;
    if(plano){if(!cargado){cargado=true;$('lsgIf').src='../tiempo-real/swing.html#embebido';}manda(oc);}
  }
  let pend=0;const pide=()=>{if(pend)return;pend=requestAnimationFrame(()=>{pend=0;try{pinta();}catch(e){}});};
  const _li=linIr;linIr=function(i){_li(i);if(sec.open)pide();};
  sec.addEventListener('toggle',pide);
  const _lb=linBuild;linBuild=function(){const r=_lb.apply(this,arguments);ult='';pide();return r;};
  window.__linSg={pinta,ops};
  setTimeout(pide,800);
})();
