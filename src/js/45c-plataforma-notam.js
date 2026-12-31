/* ===================== v142: DÍA Y HORA DE LOS NOTAM EN PLATAFORMA (#plNot) =====================
   Elige el momento que se mira y si los NOTAM cuentan (RG.VN, en 45-plataforma-reglas.js). Solo cambia lo que se ve: no edita
   ni guarda restricciones, por eso va sin clave. Cada franja del día dice qué se cierra y cómo queda el movimiento elegido. */
if(EN_PLAT)window.__platNot=(function(){
  const RG=window.__plReg,VN=RG.VN,ST=__plat.ST,box=$('plNot'),dos=n=>('0'+n).slice(-2);
  box.innerHTML=`<div class="pln-top"><b>📋 NOTAM</b><button class="pl-b" id="plnYa">Volver a ahora</button><button id="plnOn" role="switch"></button></div>
    <p class="pln-viejo" id="plnViejo" hidden></p><div id="plnSi"><div class="pl-dos"><label class="pl-sel">Día<input type="date" id="plnDia"></label><label class="pl-sel" id="plnHL">Hora de Bogotá<input type="time" id="plnHora"></label></div>
    <details id="plnDet"><summary id="plnAh"></summary><div id="plnFr"></div><small class="lp-note" id="plnLis"></small></details></div>
    <p class="plr-nota" id="plnNo">Las rutas, los avisos y los tiempos de abajo no tienen en cuenta los NOTAM. Los cierres del operador sí.</p>`;
  $('plnDet').open=!matchMedia('(max-width:700px),(max-height:500px)').matches; /* en pantallas pequeñas, solo el resumen */
  const iso=t=>new Date((t-18000)*1000).toISOString().slice(0,10);
  const y=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1];
  const val=(id,v)=>{const e=$(id);if(e.value!==v&&document.activeElement!==e)e.value=v;};
  function que(X){ /* lo cerrado en esa franja, en pocas palabras */
    const u=(k,q)=>[...new Set(X.not.filter(r=>r.k===k&&r.max==='').flatMap(r=>r[q]))],c=u('calle','c'),s=u('spot','s'),p=[...new Set(X.psn.filter(x=>x.efecto==='cerrada').map(x=>x.ref))],r=[...new Set(X.pis.map(x=>x.ref))];
    const o=[];if(r.length)o.push('pista '+y(r));if(c.length)o.push((c.length>1?'calles ':'calle ')+y(c));if(s.length)o.push((s.length>1?'spots ':'spot ')+y(s));if(p.length)o.push('PSN '+y(p));
    return o.length?'Cierra '+o.join(', '):'Sin cierres';}
  function efecto(X,b){
    const a=__plat.mide(X);if(!a||!b)return '';
    if(a.pis)return '⛔ pista cerrada';if(a.psn)return '⛔ PSN cerrada';if(a.m===null)return b.m===null?'':'⛔ sin ruta';if(a.mal)return '⛔ spot cerrado';
    if(a.c===b.c&&a.s===b.s)return '✓ ruta igual';return `↪ cambia a ${__plat.metros(a.m)}`;}
  function pinta(){
    const multi=ST.modo==='multi',on=VN.on,t=RG.mom(),L=RG.franjas;
    box.classList.toggle('no',!on);$('plnOn').textContent=on?'✓ Activados':'Desactivados';$('plnOn').setAttribute('aria-checked',on);
    $('plnSi').hidden=!on;$('plnNo').hidden=on;if(!on){$('plnYa').hidden=true;return;}
    val('plnDia',iso(t));val('plnHora',RG.fHora(t));$('plnHL').hidden=multi;$('plnYa').hidden=RG.viva();
    let ed=null;try{ed=NOTAM.edad();}catch(e){} /* 49-notam-datos.js carga después: en la primera pintada aún no está */
    const vj=ed>=1.5?`⚠️ La lista de NOTAM tiene ${Math.floor(ed)} días. Puede faltar un cierre nuevo. <a href="../notam/">Cargar la de hoy</a>`:'',ev=$('plnViejo');
    if(ev.__h!==vj){ev.__h=vj;ev.innerHTML=vj;ev.hidden=!vj;}
    const b=multi||ST.modo==='reg'?null:__plat.mide(null);
    const qa=que(RG.X),ah=multi?'Cierres de ese día':`${RG.viva()?'Ahora':'A esa hora'}: ${qa[0].toLowerCase()+qa.slice(1)}`+(L.length>1?`. Ver las ${L.length} franjas del día`:'');
    $('plnAh').textContent=ah;
    const h=L.length<2?`<p class="plr-nota">${que(L[0]?L[0].X:{not:[],psn:[],pis:[]})} en todo el día${L[0]&&efecto(L[0].X,b)?'. '+efecto(L[0].X,b):''}.</p>`
      :`<div class="pln-fr">${L.map(f=>{const e=b?efecto(f.X,b):'',s=!multi&&f.a<=t&&t<f.b;return `<button data-fr="${(f.a-L[0].a)/60}" class="${s?'on':''}" aria-pressed="${s}"${multi?' disabled':''}><b>${RG.fHora(f.a)} a ${f.b===L[L.length-1].b?'24:00':RG.fHora(f.b)}</b><span>${esc(que(f.X))}${e?` <i>${e}</i>`:''}</span></button>`;}).join('')}</div>`;
    if($('plnFr').__h!==h){$('plnFr').__h=h;$('plnFr').innerHTML=h;}
    const n=(multi?'La simulación usa en cada hora los NOTAM de ese día. ':'')+RG.listaDe()+'<a href="../notam/">Ver los NOTAM</a>';
    if($('plnLis').__h!==n){$('plnLis').__h=n;$('plnLis').innerHTML=n;}
  }
  const va=()=>__plat.pinta(false);
  const fija=()=>{const t=RG.mom();if(VN.dia==null)VN.dia=RG.diaDe(t);if(VN.min==null)VN.min=Math.floor((t-VN.dia)/60);};
  $('plnOn').onclick=()=>{VN.on=!VN.on;va();};
  $('plnDia').onchange=e=>{const d=Date.parse(e.target.value+'T00:00:00Z')/1000;if(!isFinite(d)||d<1577836800)return;fija();VN.dia=d+18000;va();};
  $('plnHora').onchange=e=>{const m=/^(\d\d):(\d\d)/.exec(e.target.value);if(!m)return;fija();VN.min=+m[1]*60+ +m[2];va();};
  $('plnYa').onclick=()=>{VN.dia=VN.min=null;va();};
  $('plnFr').onclick=e=>{const b=e.target.closest('[data-fr]');if(!b)return;fija();VN.min=+b.dataset.fr;va();};
  va();
  return{pinta};
})();
