/* ===== v92: Restricciones arranca eligiendo una sola PSN; «Varias PSN» deja marcar varias a la vez =====
   La lógica está en addSelected/handleNodeTap (05-mapa.js, selUna()).  Este botón solo cambia
   state.multi y no se guarda: cada vez que se abre la página vuelve a «Una PSN». */
state.multi=PAGINA!=='restr';
function multiPinta(){
  const b=$('toggleMulti');if(!b)return;
  b.classList.toggle('on',!!state.multi);
  b.setAttribute('aria-pressed',String(!!state.multi));
  b.querySelector('.mt-ico').textContent=state.multi?'☰':'☝';
  b.querySelector('.plbl').textContent=state.multi?'Varias PSN':'Una PSN';
  b.title=state.multi?'Estás eligiendo varias PSN a la vez. Toca para volver a una sola':'Estás eligiendo una sola PSN. Toca para elegir varias a la vez';
}
function setMulti(on){
  state.multi=!!on;
  if(!state.multi&&state.selected.length>1){
    const queda=state.psn&&state.selected.includes(state.psn)?state.psn:state.selected[state.selected.length-1];
    state.selected=[queda];state.psn=queda;state.scenarioAssign={};state.activeScenario=null;
    render();
  }
  multiPinta();
  toast(state.multi?'☰ Varias PSN: cada posición que toques se suma a las elegidas.':'☝ Una PSN: al tocar otra posición, la anterior se suelta.');
}
if($('toggleMulti'))$('toggleMulti').onclick=()=>setMulti(!state.multi);
multiPinta();
