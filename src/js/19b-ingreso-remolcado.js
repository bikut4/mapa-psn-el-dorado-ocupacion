/* ===================== v135: AVISO DE INGRESO REMOLCADO (todas las páginas) =====================
   Dice si a una PSN hay que ENTRAR con remolque. Es un aviso: no bloquea ni cambia la asignación. La salida
   con remolque es otra cosa y no se muestra aquí.
   Sale de las mismas restricciones de Plataforma (data/plataforma_reglas.json, con lo que el usuario apagó, cambió o
   agregó en «🚧 Límites», psn_v132_plreg) y de los NOTAM que nombren la PSN y el remolque.
   Nivel n: 0 siempre · 1 con una condición (PSN vecina ocupada o categoría) · 2 solo si el avión se detiene al entrar. */
var INGR=(function(){
  const DAT=/*@plataforma_reglas@*/;
  const CT=['A','B','C','D','E','F'];let CRU=null,REG=[];
  /* `c` en una regla de remolque = todas las PSN a las que se entra por esa calle */
  const toca=(r,id)=>(r.p||[]).includes(id)||(r.c||[]).some(c=>(DAT.acceso[c]||[]).includes(id));
  function reglas(){
    let s='';try{s=localStorage.getItem('psn_v132_plreg')||'';}catch(e){}
    if(s!==CRU){CRU=s;let u={};try{u=JSON.parse(s||'{}')||{};}catch(e){}const off=u.off||[],ed=u.ed||{};
      REG=[...(u.mias||[]),...DAT.reglas.map(r=>ed[r.id]?{...ed[r.id],id:r.id,edit:1}:r)].filter(r=>!off.includes(r.id)&&((r.k==='rem'&&(r.mov||'es').includes('e'))||(r.k==='ocupa'&&r.rem)));}
    return REG;}
  const fuente=r=>{const f=DAT.fuentes[r.f];return f&&!r.edit?`<a href="${f.u}" target="_blank" rel="noopener" title="${esc(f.n)}. ${esc(f.f)}. ${esc(f.nota)}">${esc(f.c)}</a>${r.ap?' · '+esc(r.ap):''}`:r.fn?esc(r.fn):'Supuesto, sin fuente';};
  let MOM=()=>Date.now()/1000; /* v142: Plataforma pone el momento que se mira; null = sin NOTAM */
  function notams(id){
    try{const t=MOM();return t==null?[]: NOTAM.todos().filter(n=>n.el.some(e=>e.t==='psn'&&e.id===id)&&/REMOLC|\bTOW/i.test(n.texto)&&/INGRES|ENTRA|ENTER|ARR|LLEGA/i.test(n.texto)&&NOTAM.ratos(n,t,t+60).length)
      .map(n=>({n:0,t:n.texto,f:`<a href="../notam/">NOTAM ${esc(n.num)}</a>`}));}catch(e){return [];}}
  /* cat y oc (PSN ocupadas) son opcionales: `ya` = la condición se cumple con esos datos */
  function de(id,cat,oc){
    const o=notams(id);
    for(const r of reglas()){
      const f=fuente(r);
      if(r.k==='ocupa'){if((r.vp||[]).includes(id))o.push({n:1,t:`Entra remolcado si la ${r.p.join(' o la ')} está ocupada.`,ya:!!oc&&r.p.some(p=>oc.has(p)),f});}
      else if(toca(r,id)){
        if(r.si)o.push({n:2,t:'Si el avión se detiene al entrar, sigue con remolque.',f});
        else if(r.dm){if(!P[id]||CT.indexOf(P[id].max)>=CT.indexOf(r.dm))o.push({n:1,t:`Entra remolcado desde categoría ${r.dm}.`,ya:!!cat&&CT.indexOf(cat)>=CT.indexOf(r.dm),f});}
        else o.push({n:0,t:'Siempre entra remolcado.'+(r.n?' '+r.n:''),f});}
    }
    o.sort((a,b)=>a.n-b.n);
    return o.length&&o[0].n===0?o.filter(x=>x.n<2):o;}
  const html=(id,cat,oc,rem)=>de(id,cat,oc).filter(x=>!rem||x.n<2).map(x=>`<div class="ingr n${x.n}${x.ya?' ya':''}">${x.n<2?'<b>🚜 Ingreso remolcado</b> ':'🚜 '}<span>${esc(x.t)}${x.ya?' <b>Aplica ahora.</b>':''}</span><small>${x.f}</small></div>`).join('');
  /* para una lista: solo si toca con lo que se sabe */
  const corto=(id,cat,oc)=>de(id,cat,oc).some(x=>x.n===0||x.ya)?'🚜 entra remolcado':'';
  return{DAT,de,html,corto,toca,momento:f=>{MOM=f;}};
})();
