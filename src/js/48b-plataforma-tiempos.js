/* ===================== v132: CUÁNTO DURA CADA MOVIMIENTO (Plataforma: Salida, Traslado y Llegada) =====================
   - Calles libres: enganche + empuje + rodaje + entrada, con las velocidades de `__platVarias.C`.
   - Normal y hora pico: se arma el día de «Varias» y se mete un avión de prueba cada 5 minutos por la misma ruta
     (`sondea`): lo que espera por otros aviones, por restricciones o por la pista es la demora de esa hora.
     Pico = las 3 horas con más movimientos; normal = las demás con al menos el 40 % de esa cantidad.
   - Los supuestos están a la vista y se cambian ahí mismo; son los mismos ajustes de «Varias». */
if(PAGINA==='plat')window.__platTiempos=(function(){
  const V=__platVarias,C=V.C,M=__plat.motor,ST=__plat.ST,KT=.5144;
  let TURNO=0,ABRE=false,ULT=null;const MEMO=new Map();
  const min=s=>Math.max(1,Math.round(s/60)),espera=ms=>new Promise(r=>setTimeout(r,ms));
  const pct=(l,p)=>l[Math.min(l.length-1,Math.floor(l.length*p))];
  /* el movimiento que está en pantalla, como operación de la simulación */
  function mov(act,lle){
    if(ST.modo==='lleg')return lle&&lle.r?{o:{k:'L',psn:ST.psn,rwy:ST.rwyL,cat:M.catDe()},x:{r:lle.r,x:lle.x,mal:lle.pas},fin:ST.psn}:null;
    if(!act||!act.r||!['sal','tras'].includes(ST.modo))return null;
    const T=ST.modo==='tras';
    return{o:{k:T?'T':'S',psn:ST.psn,dest:T?ST.dest:undefined,rwy:T?'':ST.rwy,cat:M.catDe()},x:V.deOp(ST.psn,act),fin:T?ST.dest:null};
  }
  function base(q){
    const rem=q.o.k==='T'&&C.tr==='rem',m=V.mide(q.o,q.x),v=C.v*KT,vt=C.vt*KT;
    const lim=rem?0:q.x.mal.reduce((a,x)=>a+x.m,0); /* metros que no cumplen el límite: pasan remolcados */
    const b={con:rem?C.con*60:0,emp:m.emp,rod:m.rod,lim:lim*(1/vt-1/v),limM:lim,ent:q.fin?M.entrada(q.fin).m/(rem?1.5:2.5):0};
    b.fijo=b.con+Math.max(0,b.lim)+b.ent;b.t=b.fijo+b.emp+b.rod;return b;}
  async function calcula(q,b,yo){
    await V.asegura();while(!V.listo){await espera(120);if(yo!==TURNO)return null;}
    if(yo!==TURNO)return null;
    const n=new Array(24).fill(0);for(const o of V.ops)n[Math.min(23,Math.floor(o.t0/3600))]++;
    const ord=n.map((x,h)=>[x,h]).filter(x=>x[0]).sort((a,c)=>c[0]-a[0]),top=ord.length?ord[0][0]:0;
    const pico=ord.slice(0,3).map(x=>x[1]).sort((a,c)=>a-c),normal=ord.slice(3).filter(x=>x[0]>=top*.4).map(x=>x[1]);
    const H=[];let t=performance.now();
    for(let h=0;h<24;h++){const l=[];const lento=1+(pico.includes(h)?C.len:normal.includes(h)?C.len/2:0)/100;
      for(let i=0;i<12;i++){const r=V.sondea({...q.o,t:h*3600+i*300,lento},q.x,h*3600+i*300);
        l.push(r?{t:b.fijo+r.m+r.d+r.q,e:r.d+r.q}:{t:b.t+1800,e:1800});
        if(performance.now()-t>20){await espera(0);t=performance.now();if(yo!==TURNO||!V.listo)return null;}}
      H.push(l);}
    const res=hs=>{const l=hs.flatMap(h=>H[h]);if(!l.length)return null;const a=l.map(x=>x.t).sort((x,y)=>x-y),e=l.reduce((s,x)=>s+x.e,0)/l.length;
      return{hs,m:pct(a,.5),a:pct(a,.1),b:pct(a,.9),e,n:Math.round(hs.reduce((s,h)=>s+n[h],0)/hs.length)};};
    return{pico:res(pico),normal:res(normal),h:H.map(l=>l.map(x=>x.t).sort((x,y)=>x-y)[6]),hp:pico,tot:V.ops.length};
  }
  /* v153: lo que midió el robot en tierra, para comparar con el cálculo */
  const medido=()=>{const M=RDAT.t&&RDAT.t.med||{},f=[['in','Del aterrizaje a la PSN'],['out','De la PSN al despegue'],['rem','Remolque entre PSN']].filter(([k])=>M[k]&&M[k][0]);
    return f.length?`<small class="lp-note"><b>Medido por el robot, todas las PSN:</b> ${f.map(([k,t])=>`${t}, ${Math.round(M[k][1])} min (la mayoría de ${Math.round(M[k][2])} a ${Math.round(M[k][3])}; ${M[k][0]} casos)`).join('. ')}.</small>`:'';};
  if(window.rdTrae)setTimeout(()=>rdTrae(),1500);
  const horas=hs=>{const o=[];for(const h of [...hs].sort((a,b)=>a-b)){const u=o[o.length-1];if(u&&u[1]===h)u[1]=h+1;else o.push([h,h+1]);}return o.map(([a,b])=>`${a} a ${b} h`).join(', ');};
  const bot=(k,v,t)=>`<button data-t="${k}" data-v="${v}" class="${String(C[k])===String(v)?'on':''}">${t}</button>`;
  const grupo=(t,l)=>`<div class="pl-lab">${t}</div><div class="pl-seg plm-seg" role="group" aria-label="${t}">${l.join('')}</div>`;
  function pon(q,b,r){
    const e=$('plDur');if(!e)return;
    const T=q.o.k==='T',rem=T&&C.tr==='rem';
    const fila=(n,s,x)=>`<tr><td><b>${n}</b><small>${s}</small></td><td>${x?`<b>≈ ${min(x.m)} min</b>${min(x.a)!==min(x.b)?`<small>de ${min(x.a)} a ${min(x.b)}</small>`:''}`:'<small>Calculando…</small>'}</td><td>${x&&x.e!=null?(x.e<30?'Sin espera':min(x.e)+' min'):x?'—':''}</td></tr>`;
    const par=[b.con&&`${min(b.con)} de enganche`,b.emp>=30&&`${min(b.emp)} de empuje`+(rem?'':' y encendido'),`${min(b.rod)} de rodaje`,b.lim>=30&&`${min(b.lim)} más por ${Math.round(b.limM/10)*10} m remolcado`].filter(Boolean).join(', ');
    let g='';
    if(r){const mx=Math.max(...r.h);g=`<svg class="pl-dh" viewBox="0 0 240 46" role="img" aria-label="Duración estimada según la hora del día">${r.h.map((t,h)=>{const a=30*t/mx;return `<rect x="${h*10+1}" y="${(33-a).toFixed(1)}" width="8" height="${a.toFixed(1)}" rx="1.5" class="${r.hp.includes(h)?'p':''}"><title>${h}:00 · ${min(t)} min</title></rect>`;}).join('')}${[0,6,12,18].map(h=>`<text x="${h*10+1}" y="44">${h} h</text>`).join('')}</svg>`;}
    const h=`<div class="pl-sub">⏱️ Cuánto dura (estimado)</div>
      <table class="pl-dt"><thead><tr><th>Condición</th><th>Duración</th><th>Espera</th></tr></thead><tbody>
      ${fila('Calles libres',par,{m:b.t,a:b.t,b:b.t})}
      ${r&&!r.normal?'':fila('Normal',r&&r.normal?r.normal.n+' movimientos por hora':'',r&&r.normal)}
      ${r&&!r.pico?'':fila('Hora pico',r&&r.pico?`${horas(r.pico.hs)} · ${r.pico.n} por hora`:'',r&&r.pico)}</tbody></table>${g}
      ${r&&r.tot<100?`<div class="pl-aviso">La simulación solo tiene ${r.tot} movimientos: el tráfico queda por debajo de lo normal. Cámbialo en «Varias», en «Qué se simula».</div>`:''}
      <details class="pl-sup"${ABRE?' open':''}><summary>Supuestos: toca para cambiarlos</summary>
      ${rem?'':grupo('Velocidad de rodaje',[10,15,20].map(v=>bot('v',v,v+' nudos')))}
      ${rem||b.limM>=15?grupo('Velocidad con remolque',[5,8,10].map(v=>bot('vt',v,v+' nudos'))):''}
      ${rem?grupo('Enganchar y soltar el tractor',[0,5,10].map(v=>bot('con',v,v+' min'))):q.o.k==='L'?'':grupo('Empuje y encendido',[3,5,7].map(v=>bot('emp',v,v+' min')))}
      ${grupo('Rodaje más lento en hora pico',[0,10,20].map(v=>bot('len',v,v+' %')))}
      ${medido()}
      <small class="lp-note">Son supuestos, no datos medidos. La espera sale de meter este movimiento cada 5 minutos en ${C.src==='real'?'los vuelos reales':C.src==='mias'?'tus operaciones':'el día de ejemplo'} de «Varias», ${C.dir==='14'?'con operación por las 14':'con operación por las 32'}. En hora normal se usa la mitad de la demora de la hora pico. ${q.o.k==='S'?'Va desde que empieza el empuje hasta que puede entrar a la pista.':q.o.k==='L'?'Va desde que deja la pista hasta la PSN.':'Va desde que se engancha el tractor, o empieza el empuje, hasta la PSN de destino.'} El rango deja por fuera el 10 % más corto y el 10 % más largo.</small></details>`;
    e.className='pl-dur';if(e.__h!==h){e.__h=h;e.innerHTML=h;}
  }
  function pinta(act,lle){
    const yo=++TURNO,q=$('plDur')?mov(act,lle):null;ULT=[act,lle];if(!q)return;
    const b=base(q),k=JSON.stringify([q.o,act&&act.s,lle&&lle.x,C,V.firma()]);
    if(MEMO.has(k)&&V.listo){pon(q,b,MEMO.get(k));return;}
    pon(q,b,null);
    setTimeout(()=>{if(yo!==TURNO)return;
      calcula(q,b,yo).then(r=>{if(!r||yo!==TURNO)return;if(MEMO.size>60)MEMO.clear();MEMO.set(k,r);pon(q,b,r);});},350);
  }
  $('plRes').addEventListener('click',e=>{const t=e.target.closest('[data-t]');if(!t)return;const k=t.dataset.t,v=typeof C[k]==='number'?+t.dataset.v:t.dataset.v;
    if(C[k]===v)return;V.cambia(k,v);__plat.pinta(false);});
  $('plRes').addEventListener('toggle',e=>{if(e.target.classList.contains('pl-sup'))ABRE=e.target.open;},true);
  if(ST.modo!=='multi')__plat.pinta(false);
  return{pinta,mov,base,get memo(){return MEMO;}};
})();
