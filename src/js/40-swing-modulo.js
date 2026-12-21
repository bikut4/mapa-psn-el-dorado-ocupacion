/* ===================== v104: MÓDULO DEL SWING GATE (tiempo real, abajo, solo en el esquema) =====================
   Cómo está trabajando ahora cada PSN de puente flexible (17, 19, 20, 22, 24): las dos salas que
   puede atender (C nacional / B internacional), cuál está activa según el vuelo que hay en la
   posición y, si hay tablero de salidas, el próximo vuelo y hacia qué sala debe quedar el puente.
   Se prende y apaga con «🚪 Swing» (clave psn_v104_sgmod); en el mapa real no se muestra. */
if(PAGINA==='vivo')(function(){
  const SW=['17','19','20','22','24'],K='psn_v104_sgmod';
  const mod=$('tvSgMod'),tog=$('tvSgTog');
  /* de entrada prendido en computador y tablet; en teléfono apagado (se prende con el botón) */
  let on=innerWidth>=900;try{const v=localStorage.getItem(K);if(v)on=v==='1';}catch(e){}
  const hm=ts=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ts*1000));
  const esquema=()=>!document.body.classList.contains('geo-mode');
  function pinta(){
    const ver=on&&esquema();
    mod.hidden=!ver;tog.classList.toggle('on',on);
    tog.title=esquema()?'Módulo del Swing gate abajo':'El módulo del Swing gate solo se ve en el esquema';
    altos();
    if(!ver)return;
    const c=VIVO.cruce,m=new Map();
    if(c)for(const a of c.aeronaves)if(a.psn&&a.estado!=='rodando')m.set(a.psn,a);
    const F=window.__tvf,L=F?F.salidas():[];
    let h='';
    for(const id of SW){
      const s=PSN_SALA[id]||{},a=m.get(id);
      let t=a?a.tipoOp:null,porque=a?(a.opSeguro?'por la ruta del vuelo':'por la aerolínea (probable)'):'';
      let ps=null;try{ps=F&&F.proxSalida(id,a,null,L);}catch(e){}
      /* el tablero dice qué sala usa el próximo vuelo: manda sobre lo probable */
      if(ps&&ps.s&&ps.s.s){const ts=ps.s.s===s.int?'int':ps.s.s===s.nal?'nal':null;if(ts&&(!a||!a.opSeguro)){t=ts;porque='por el tablero de salidas';}}
      const cls=t==='int'?'int':t==='nal'?'nal':a?'dud':'libre';
      h+=`<button class="sgm ${cls}" data-p="${id}">
        <span class="sgm-p">${id}</span>
        <span class="sgm-salas"><i class="sgm-c${t==='nal'?' act':''}">${esc(s.nal||'C')}<small>nacional</small></i><i class="sgm-b${t==='int'?' act':''}">${esc(s.int||'B')}<small>internacional</small></i></span>
        <span class="sgm-av">${a?`<b>${esc(a.cs||a.matricula||'avión')}</b> ${esc(a.tipo||'')} · Cat. ${esc(a.cat||'?')}`:'<b>Libre</b>'}</span>
        <small class="sgm-q">${t==='int'?'Puente a sala '+esc(s.int||'B'):t==='nal'?'Puente a sala '+esc(s.nal||'C'):a?'Sala por confirmar':'Sin avión'}${porque?' · '+porque:''}</small>
        ${ps&&ps.s?`<small class="sgm-sal">🛫 ${esc(ps.s.v[0])} ${hm(ps.s.t)} → ${esc(ps.s.d||'?')} (sala ${esc(ps.s.s||'?')})</small>`:''}
      </button>`;
    }
    mod.innerHTML=`<div class="sgm-h"><b>🚪 Swing gate: cómo está trabajando</b><small>Cada posición atiende una sala nacional (C) o una internacional (B) según el vuelo.</small><button class="lp-x" id="sgmX" aria-label="Ocultar el módulo">✕</button></div><div class="sgm-row">${h}</div>`;
    $('sgmX').onclick=()=>pon(false);
  }
  function pon(v){on=v;try{localStorage.setItem(K,v?'1':'0');}catch(e){}pinta();setTimeout(()=>{try{window.__menuSube&&window.__menuSube();}catch(e){}},30);}
  /* alto de lo que hay abajo (línea + módulo) para que el panel y la ventana no queden debajo */
  function altos(){
    let a=0;const lin=$('tvLin');
    if(lin&&!lin.hidden)a+=lin.getBoundingClientRect().height+8;
    document.documentElement.style.setProperty('--tvlin-alto',Math.round(a)+'px');
    if(!mod.hidden)a+=mod.getBoundingClientRect().height+8;
    document.documentElement.style.setProperty('--tv-abajo',Math.round(a)+'px');
  }
  window.__tvAltos=altos;
  tog.onclick=()=>{if(!esquema()){toast('El módulo del Swing gate solo se ve en el esquema (Ajustes → vista).');if(!on)pon(true);return;}pon(!on);};
  mod.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&window.__tvPop)window.__tvPop.abre(b.dataset.p);});
  const _vp=vivoPinta;vivoPinta=function(){_vp();try{pinta();}catch(e){}};
  const _sg=setGeo;setGeo=function(){const r=_sg.apply(this,arguments);try{pinta();}catch(e){}return r;};
  addEventListener('resize',()=>setTimeout(altos,80));
  setInterval(altos,1500);
  pinta();
})();
