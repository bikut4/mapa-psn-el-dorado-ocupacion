/* Lógica de Restricciones */
const condTokens=c=>c.toUpperCase().replace(/REMOTO/g,'').replace(/\s+/g,'').split(',').filter(Boolean);
function appliesRule(cond,cat,mg,grp){
  const u=cond.toUpperCase().replace(/\s+/g,'');
  if(u==='ANY')return{on:true,maybe:false};
  if(u.startsWith('MAX')||u.startsWith('NO'))return{on:false};
  let on=false,maybe=false;
  for(const x of condTokens(cond)){
    if(/^[BCDEF]$/.test(x)){if(x===cat)on=true;}
    else if(mg){if(mg.includes(x))on=true;}
    else if(x[0]===cat){on=true;maybe=true;}
  }
  /* v186: sin modelo elegido, si la regla nombra todos los grupos de esa categoría que admite la PSN, no hay duda: aplica */
  if(maybe&&grp){const T=condTokens(cond),G=grp.filter(g=>g[0]===cat);if(G.length&&G.every(g=>T.includes(g)))maybe=false;}
  return{on,maybe:on&&maybe};
}
function effectOf(rule,model,mg,maybe){
  const e=rule.effect.trim(),U=e.toUpperCase();
  if(U.startsWith('MOVE:')){
    const detail=e.slice(5).trim();
    return{kind:'limited',isMove:true,source:rule.source,head:'Restricción de movimiento',text:detail};
  }
  const toks=condTokens(rule.condition);
  if(U==='X'){
    if(maybe){
      return{kind:'limited',source:rule.source,head:'Bloqueo condicional',text:`Se cierra solo si en la ${rule.source} hay un avión del grupo ${toks.join(', ')}. Elige tu avión en «Mi avión» para confirmarlo.`};
    }
    const isAny=rule.condition.toUpperCase().replace(/\s/g,'')==='ANY';
    return{kind:'blocked',source:rule.source,head:'NO USAR · Bloqueada',text:isAny?`Queda cerrada mientras la ${rule.source} esté ocupada, con cualquier avión.`:`Queda cerrada por el tamaño del avión que hay en la ${rule.source}.`};
  }
  let m=U.match(/^MAX\s*([B-F])/);
  if(m){
    return{kind:'limited',source:rule.source,head:`Máximo Cat. ${m[1]}`,text:`Se puede usar, pero solo con aviones hasta tamaño ${m[1]} mientras la ${rule.source} esté ocupada.`};
  }
  m=U.match(/^NO\s*(.+)$/);
  if(m){
    const list=m[1].replace(/\s+/g,'').split(',').filter(Boolean);
    if(model){
      return(list.includes(model)||mg.some(g=>list.includes(g)))?{kind:'blocked',source:rule.source,head:`Prohibido ${model}`,text:`No admite el ${model} mientras la ${rule.source} esté ocupada.`}:null;
    }
    return{kind:'limited',source:rule.source,head:`Restringida (${list.join(', ')})`,text:`Se puede usar, pero sin estos modelos o grupos: ${list.join(', ')} (mientras la ${rule.source} esté ocupada).`};
  }
  return{kind:'limited',source:rule.source,head:'Condicionada',text:rule.effect};
}

function computeAffectedFor(psn,model,cat){
  if(!psn)return new Map();
  const mg=model?modelGroups[model]:null,c=model?catOf(model):(cat||P[psn].max),map=new Map();
  for(const r of RULES){
    if(r.source!==psn)continue;
    const a=appliesRule(r.condition,c,mg,P[psn].groups);
    if(!a.on)continue;
    const ef=effectOf(r,model,mg,a.maybe);
    if(!ef)continue;
    const prev=map.get(r.target);
    if(!prev||(prev.kind!=='blocked'&&ef.kind==='blocked'))map.set(r.target,ef);
  }
  return map;
}

/* Estado global */
const state={
  selected:[],     /* Array de PSNs seleccionadas */
  psn:null,        /* PSN activa en el panel inferior */
  cat:null,
  model:null,
  tab:'res',
  dockVisible:false, /* Barra inferior oculta por defecto */
  open:false,        /* Detalle expandido dentro de la barra inferior */
  dark:false,
  edit:false,
  editMode:'single',
  editGroup:'t2',
  q:'',
  fa:'',
  fz:'todas',
  ft:'',
  fc:'',
  fm:'',
  activeScenario:null, /* ID de escenario de máxima ocupación activo */
  scenarioAssign:{}    /* Mapa psn -> cat del escenario activo */
};

/* Calcula restricciones combinadas de TODAS las posiciones seleccionadas */
/* v49: si no se eligio avion, se asume la aeronave de mayor categoria que admite la PSN */
function catAsumida(id){
  if(state.scenarioAssign[id])return state.scenarioAssign[id];
  if(state.model&&fits(id))return catOf(state.model);
  if(state.cat&&fits(id))return state.cat;
  return P[id]?P[id].max:null;
}
/* v186: la misma regla leída al revés.  Si un avión E en la 35 cierra la 36, con la 36 ocupada no puede entrar un E a la 35;
   la tabla solo lo dice en un sentido y antes la 35 salía libre.  Solo en Restricciones; las asignaciones ya lo cuidan. */
function inversas(combined){
  for(const src of IDS){
    if(state.selected.includes(src)||!P[src])continue;
    const ya=combined.get(src);if(ya&&ya.kind==='blocked')continue;
    /* grupos que todavía pueden entrar a src con los límites que ya tiene */
    let libres=(P[src].groups||[]).slice();
    if(ya)for(const r of ya.reasons){let m=/M[aá]ximo Cat\. ([B-F])/.exec(r.head);if(m)libres=libres.filter(g=>g[0]<=m[1]);
      m=/^Restringida \((.+)\)$/.exec(r.head);if(m){const n=m[1].split(', ');libres=libres.filter(g=>!n.includes(g));}}
    const quedan0=libres.length;if(!quedan0)continue;
    for(const tg of state.selected){
      const c=catAsumida(tg),mod=state.scenarioAssign[tg]||!fits(tg)?null:state.model,mg=mod?modelGroups[mod]:null,mal=new Set();
      if(!c)continue;
      for(const r of RULES){if(r.source!==src||r.target!==tg)continue;
        const U=r.effect.trim().toUpperCase();let quita=U==='X';
        const mx=/^MAX\s*([B-F])/.exec(U),no=/^NO\s*(.+)$/.exec(U);
        if(mx)quita=c>mx[1];
        else if(no&&mod){const l=no[1].replace(/\s+/g,'').split(',');quita=l.includes(mod)||mg.some(g=>l.includes(g));}
        if(!quita)continue;
        const any=/^\s*any\s*$/i.test(r.condition),T=condTokens(r.condition);
        for(const g of libres)if(any||T.includes(g)||T.includes(g[0]))mal.add(g);}
      if(!mal.size)continue;
      const todo=libres.every(g=>mal.has(g)),cats=[...new Set([...mal].map(g=>g[0]))],ent=cats.filter(k=>libres.filter(g=>g[0]===k).every(g=>mal.has(g))),
        par=[...mal].filter(g=>!ent.includes(g[0])),y=l=>l.length>1?l.slice(0,-1).join(', ')+' y '+l[l.length-1]:l[0],
        que=[ent.length?'tamaño '+y(ent):'',par.length?'del grupo '+y(par):''].filter(Boolean).join(' ni ');
      const ef=todo?{kind:'blocked',inv:true,source:tg,head:'NO USAR · Cerraría la '+tg,text:`Cualquier avión que entre aquí deja sin espacio al que ya está en la ${tg}.`}
        :{kind:'limited',inv:true,source:tg,no:[...mal],head:'Sin aviones '+que,text:`Un avión ${que} aquí dejaría sin espacio al que ya está en la ${tg}.`};
      libres=libres.filter(g=>!mal.has(g));
      const e=combined.get(src);if(e){e.reasons.push(ef);if(todo)e.kind='blocked';}else combined.set(src,{kind:ef.kind,reasons:[ef]});
      if(!libres.length)break;
    }
  }
}
function computeAllAffected(){
  const combined=new Map();
  for(const src of state.selected){
    const srcCat=catAsumida(src);
    const srcModel=state.scenarioAssign[src]?null:state.model;
    if(!state.scenarioAssign[src]&&(state.model||state.cat)&&!fits(src))continue;
    const m=computeAffectedFor(src,srcModel,srcCat);
    for(const [tgt,ef] of m){
      if(state.selected.includes(tgt))continue;
      const isGNoMove=/^G[2-9]$/.test(tgt) && ((src==='G6'&&tgt==='G6')||(src==='G4'&&tgt==='G4')||(state.selected.includes('G4')&&state.selected.includes('G6')));
      const effItem=isGNoMove ? {...ef, kind:'blocked', noTow:true, head:'NO SE PUEDE MOVER / REMOLCAR', text:`No se puede remolcar/mover PSN ${tgt} por ocupación activa en plataforma.`} : ef;
      if(!combined.has(tgt)){
        combined.set(tgt,{kind:effItem.kind,reasons:[effItem]});
      }else{
        const entry=combined.get(tgt);
        entry.reasons.push(effItem);
        if(effItem.kind==='blocked')entry.kind='blocked';
      }
    }
  }
  // G8 nunca genera restricciones sobre otras PSN
  for(const [tgt, entry] of combined.entries()){
    entry.reasons = entry.reasons.filter(r => r.source !== 'G8');
    if(!entry.reasons.length){
      combined.delete(tgt);
    }else if(entry.reasons.every(r => r.kind !== 'blocked')){
      entry.kind = 'limited';
    }
  }

  const addMoveBlock = (tgt, reason) => {
    if(state.selected.includes(tgt)) return;
    if(!combined.has(tgt)){
      combined.set(tgt, {kind:'blocked', reasons:[reason]});
    }else{
      const entry = combined.get(tgt);
      entry.kind = 'blocked';
      entry.reasons.unshift(reason);
    }
  };

  // Cuando G6 está ocupada:
  // - G2 mantiene restricción roja de movimiento/remolque.
  // - Las demás G (G3, G4, G5, G7, G8, G9) reciben restricción de movimiento en morado (kind:'limited', isMove:true),
  //   mostrando la ruta de salida en dirección de G4 si se selecciona otra G adicional.
  if(state.selected.includes('G6')){
    const extraG = state.selected.filter(x => /^G[1-9]$/.test(x) && x !== 'G6');
    const routeNote = extraG.length
      ? ` Ruta de salida en dirección de G4 (hacia abajo por G4) para ${extraG.join(', ')}.`
      : ' Ruta de salida alternativa hacia abajo en dirección de G4.';
    if(!state.selected.includes('G2')){
      addMoveBlock('G2', {
        kind:'blocked',
        isMove:true,
        noTow:true,
        source:'G6',
        head:'NO SE PUEDE MOVER / REMOLCAR',
        text:`Con G6 ocupada, G2 no se puede remolcar ni mover hacia la derecha por G6.${routeNote}`
      });
    }
    for(const gid of ['G3','G4','G5','G7','G8','G9']){
      if(state.selected.includes(gid)) continue;
      const moveReason = {
        kind:'limited',
        isMove:true,
        source:'G6',
        head:'Restricción de movimiento (G6)',
        text:`Con G6 ocupada, salida restringida por G6 para ${gid}.${routeNote}`
      };
      if(!combined.has(gid)){
        combined.set(gid, {kind:'limited', reasons:[moveReason]});
      }else{
        const entry = combined.get(gid);
        entry.reasons.unshift(moveReason);
      }
    }
  }

  // Restricción de no remolcar/mover en rojo para G3 cuando G5 está ocupada
  if(state.selected.includes('G5') && !state.selected.includes('G3')){
    addMoveBlock('G3', {
      kind:'blocked',
      isMove:true,
      noTow:true,
      source:'G5',
      head:'NO SE PUEDE MOVER / REMOLCAR',
      text:'Con G5 ocupada, G3 no se puede remolcar ni mover.'
    });
  }

  // Restricción de no remolcar/mover en rojo para G8 cuando G7 y G9 están ocupadas simultáneamente
  if(state.selected.includes('G7') && state.selected.includes('G9') && !state.selected.includes('G8')){
    addMoveBlock('G8', {
      kind:'blocked',
      isMove:true,
      noTow:true,
      source:'G7 + G9',
      head:'NO SE PUEDE MOVER / REMOLCAR',
      text:'Con G7 y G9 ocupadas, G8 no se puede remolcar ni mover.'
    });
  }

  // Cuando G4 y G6 están ocupadas simultáneamente, las demás posiciones G (G2, G3, G5, G7, G8, G9)
  // quedan en rojo con alerta de que no se pueden mover ni remolcar (G1 permanece libre).
  if(state.selected.includes('G4') && state.selected.includes('G6')){
    for(const gid of ['G2','G3','G5','G7','G8','G9']){
      if(state.selected.includes(gid)) continue;
      addMoveBlock(gid, {
        kind:'blocked',
        isMove:true,
        noTow:true,
        source:'G4 + G6',
        head:'NO SE PUEDE MOVER / REMOLCAR',
        text:`Con G4 y G6 ocupadas, ${gid} no se puede remolcar ni mover hacia la derecha por G6 ni hacia abajo por G4.`
      });
      if(combined.has(gid)){
        combined.get(gid).kind = 'blocked';
      }
    }
  }

  // Si están seleccionadas G6 y G7: restringen G3, G5, G9 y G8 en rojo.
  if(state.selected.includes('G6') && state.selected.includes('G7')){
    for(const gid of ['G3','G5','G9','G8']){
      if(state.selected.includes(gid)) continue;
      addMoveBlock(gid, {
        kind:'blocked',
        isMove:true,
        noTow:true,
        source:'G6 + G7',
        head:'NO SE PUEDE MOVER / REMOLCAR',
        text:`Con G6 y G7 ocupadas, ${gid} no se puede mover ni remolcar.`
      });
      if(combined.has(gid)){
        combined.get(gid).kind = 'blocked';
      }
    }
  }

  // Si están seleccionadas G6 y G9: restringen G5 y G3 en rojo.
  if(state.selected.includes('G6') && state.selected.includes('G9')){
    for(const gid of ['G5','G3']){
      if(state.selected.includes(gid)) continue;
      addMoveBlock(gid, {
        kind:'blocked',
        isMove:true,
        noTow:true,
        source:'G6 + G9',
        head:'NO SE PUEDE MOVER / REMOLCAR',
        text:`Con G6 y G9 ocupadas, ${gid} no se puede mover ni remolcar.`
      });
      if(combined.has(gid)){
        combined.get(gid).kind = 'blocked';
      }
    }
  }

  if(PAGINA==='restr')inversas(combined);

  // Priorizar siempre los bloqueos de traslados (noTow / isMove) al inicio cuando hay múltiples opciones en G seleccionadas
  const selectedGCount = state.selected.filter(x => /^G[1-9]$/.test(x)).length;
  if(selectedGCount >= 2){
    for(const [, entry] of combined.entries()){
      entry.reasons.sort((a, b) => {
        const aMove = (a.noTow || a.isMove) ? 0 : 1;
        const bMove = (b.noTow || b.isMove) ? 0 : 1;
        if(aMove !== bMove) return aMove - bMove;
        const aBlk = a.kind === 'blocked' ? 0 : 1;
        const bBlk = b.kind === 'blocked' ? 0 : 1;
        return aBlk - bBlk;
      });
    }
  }
  return combined;
}

function physBanned(id,m){
  const lim=physPasa(id,m);if(lim&&!lim.pint)return true;
  const mm=(P[id].physical||'').match(/\bno\s+([A-Z0-9][A-Z0-9,\s]*)/i);
  if(!mm)return false;
  const toks=mm[1].toUpperCase().replace(/\s+/g,'').split(',').filter(Boolean);
  return toks.some(t=>t===m||(t==='B737'&&/^73/.test(m)));
}
/* v186: el largo y la envergadura que dice la tabla también cuentan (antes solo se leía «no B737»).
   Devuelve null si cabe, o {q:'largo'|'envergadura',mide,tope,min,pint}: `pint` = en el piso hay martillo pintado para ese
   avión, así que la tabla y la pintura no dicen lo mismo y se avisa en vez de prohibir. */
const PINTADO=/*@martillos@*/;
const physLim=id=>{const t=P[id].physical||'',n=re=>{const m=re.exec(t);return m?+m[1].replace(',','.'):null;};
  return{l:n(/max\s*len\w*\s*:?\s*([\d.,]+)/i),b:n(/max\s*span\s*:?\s*([\d.,]+)/i),mn:n(/min\s*span\s*:?\s*([\d.,]+)/i)};};
function physPasa(id,m){
  if(!P[id]||!m)return null;
  const a=avDe(m,null);if(a.apr)return null; /* sin medida confirmada no se prohíbe nada */
  const q=physLim(id),d=a.d,TOL=.15;let r=null;
  if(q.l&&d.l>q.l+TOL)r={q:'largo',mide:d.l,tope:q.l};
  else if(q.b&&d.b>q.b+TOL)r={q:'envergadura',mide:d.b,tope:q.b};
  else if(q.mn&&d.b<q.mn-TOL)r={q:'envergadura',mide:d.b,tope:q.mn,min:true};
  if(r){const R=PINTADO[id]?PINTADO[id][5].flatMap(x=>x[1].split(/[|/]/)):[],T={'321':'A321','32Q':'A321','32B':'A321','7M9':'B739','M82':'MD83','M83':'MD83','722':'B727','72F':'B727','72W':'B727','73H':'B738','7M8':'B738'}[m];r.pint=!!T&&R.includes(T);}
  return r;
}

const effCat=()=>state.model?catOf(state.model):(state.cat||(state.psn&&state.scenarioAssign[state.psn])||(state.psn?P[state.psn].max:null));
function fits(id){
  if(!state.model&&!state.cat)return null;
  const p=P[id];
  if(state.model)return modelGroups[state.model].some(g=>p.groups.includes(g))&&!physBanned(id,state.model);
  const c=state.cat;
  return c>=p.min&&c<=p.max&&p.groups.some(g=>g[0]===c);
}

function verdictLines(targetId=state.psn){
  const p=P[targetId],lines=[],scCat=state.scenarioAssign[targetId],cat=effCat(),mg=state.model?modelGroups[state.model]:null;
  if(scCat){
    lines.push(['ok',`Escenario activo: en la PSN ${targetId} se asignó un avión tamaño ${scCat}.`]);
  }else if(!state.model&&!state.cat){
    lines.push(['warn',`Aún no elegiste tu avión: se muestra el caso del avión más grande que cabe aquí (tamaño ${p.max}). Elige el tuyo en «Mi avión».`]);
  }else if(state.model){
    if(mg.some(g=>p.groups.includes(g)))lines.push(['ok',`El ${nomAvion(state.model)} (tamaño ${catOf(state.model)}) sí cabe por categoría en la PSN ${targetId}.`]);
    else lines.push(['bad',`El ${nomAvion(state.model)} NO cabe en la PSN ${targetId}.`]);
  }else if(!(cat>=p.min&&cat<=p.max)){
    lines.push(['bad',`Un avión tamaño ${cat} no cabe: esta posición recibe tamaños ${p.min} a ${p.max}.`]);
  }else if(p.groups.some(g=>g[0]===cat)){
    lines.push(['ok',`Un avión tamaño ${cat} sí cabe en la PSN ${targetId}.`]);
  }else{
    lines.push(['bad',`Esta posición no admite aviones tamaño ${cat}.`]);
  }
  if(['G4','G5','G6','G7','G8','G9'].includes(targetId)){
    lines.push(['warn',`Restricción operativa (${targetId}): En las posiciones G4 a G9 NO se pueden realizar trabajos de mantenimiento (solo estacionamiento). Salida únicamente hacia la derecha pasando por G6 o hacia abajo pasando por G4.`]);
  }
  if(targetId==='G1'){
    lines.push(['ok',`Horario Recinto de Prueba de Motores (G1): Operación 24 horas (00:00–23:59 LT) para pruebas en mínima y alta potencia dentro del GRE, previa autorización de OPAIN.`]);
  }
  // Verificar si otras posiciones ocupadas imponen un límite máximo de categoría sobre targetId (ej. PSN 26 -> PSN 27 max C)
  if(state.selected.length){
    for(const src of state.selected){
      if(src===targetId)continue;
      const srcCat=catAsumida(src);
      const srcModel=state.scenarioAssign[src]?null:state.model;
      const m=computeAffectedFor(src,srcModel,srcCat);
      if(m.has(targetId)){
        const ef=m.get(targetId);
        const mx=ef.head.match(/M[aá]ximo Cat\.\s*([B-F])/i);
        if(mx){
          const maxAllowed=mx[1].toUpperCase();
          if(cat>maxAllowed){
            lines.push(['bad',`Por la PSN ${src} ocupada, aquí solo caben aviones hasta tamaño ${maxAllowed} (el tuyo es tamaño ${cat}).`]);
          }else{
            lines.push(['warn',`Por la PSN ${src} ocupada, aquí solo caben aviones hasta tamaño ${maxAllowed}.`]);
          }
        }
      }
    }
  }
  /* v186: cabe, pero las reglas de asignación de Victor (psnVa, 17) no la usarían */
  if((state.model||state.cat)&&fits(targetId)&&!lines.some(l=>l[0]==='bad')){
    if(esChico(cat,state.model)&&conPuente(targetId))lines.push(['warn','Cabe, pero por regla de asignación los ATR y los aviones pequeños no van a posiciones con puente.']);
    else if(targetId==='82'&&cat==='C'&&!TURBO.test(state.model||''))lines.push(['warn','En la 82 la única categoría C que entra es el ATR.']);
  }
  const ph=humanPhysical(p.physical);
  if(ph){
    const pl=state.model&&physPasa(targetId,state.model),n1=x=>x.toFixed(1).replace('.',',');
    if(pl&&pl.pint)lines.push(['warn',`El ${nomAvion(state.model)} mide ${n1(pl.mide)} m y la tabla dice máximo ${n1(pl.tope)} m, pero en el piso está pintado su punto de parada. Confírmalo antes de asignarlo.`]);
    else if(pl)lines.push(['bad',`El ${nomAvion(state.model)} no cabe por ${pl.q}: mide ${n1(pl.mide)} m y aquí el ${pl.min?'mínimo':'máximo'} es ${n1(pl.tope)} m.`]);
    else if(state.model&&physBanned(targetId,state.model))lines.push(['bad',`Por el espacio físico del lugar no cabe: ${ph}.`]);
    else lines.push(['warn',`Límite físico del lugar: ${ph}.`]);
  }
  return lines;
}
function worstOf(lines){
  return lines.some(l=>l[0]==='bad')?'bad':(state.model||state.cat||state.scenarioAssign[state.psn])&&!lines.some(l=>l[0]==='warn'&&/Límite físico/.test(l[1]))?'ok':lines.some(l=>l[0]==='warn')?'warn':'ok';
}


/* ===== v73: no recalcular lo mismo varias veces por dibujo ===== */
var RULES_VER=0;   /* sube cuando se editan las reglas, para olvidar lo guardado */
(function(){
  const crudo=computeAllAffected;
  let clave=null,valor=null;
  const firma=()=>state.selected.join(',')+'|'+(state.model||'')+'|'+(state.cat||'')+'|'+
    Object.keys(state.scenarioAssign||{}).map(k=>k+':'+state.scenarioAssign[k]).join(',')+'|'+RULES_VER;
  computeAllAffected=function(){
    const f=firma();
    if(f===clave&&valor)return valor;
    clave=f;valor=crudo();
    return valor;
  };
})();
