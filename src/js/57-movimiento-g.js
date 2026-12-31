/* ===================== v188: POR DÓNDE SE MUEVEN LAS G, EN EL MAPA REAL =====================
   Lo mismo que muestra el esquema, sobre el mapa real: la calle de remolque entre las dos filas de la G2 a la G9, sus dos salidas
   (por la G6, hacia la derecha; por la G4, hacia abajo), cuál queda cerrada y por dónde puede salir cada una.
   No decide nada: lee las mismas reglas (`computeAllAffected`, textos «MOVE») que la hoja de detalle.
   La foto de 2025 no cubre esa esquina y no hay plano público con los ejes: el trazado es un dibujo guía, y así se dice.
   Lo usa 57-restricciones-real.js: `MOVG.estado(af)` = qué le pasa a cada una; `MOVG.dibuja(capa,af)` = rótulos de las dos salidas. */
const MOVG=(function(){
  const NSV='http://www.w3.org/2000/svg',G=['G2','G3','G4','G5','G6','G7','G8','G9'];
  /* unidades del mapa: eje de la calle de la G7 (izquierda) a la G6 (derecha), y las dos salidas */
  const EJE=[[1394,886],[1470,872],[1550,897],[1640,930],[1728,920]],DER=[[1728,920],[1775,926],[1812,892],[1850,862],[1905,894],[2040,998]],IZQ=[[1394,886],[1372,930],[1354,1004],[1308,996],[1249,1012],[1200,1062],[1150,1110]];
  const curva=P=>{let d='M'+P[0];for(let i=1;i<P.length-1;i++)d+='Q'+P[i]+' '+(i===P.length-2?P[i+1]:[(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2]);return P.length<3?'M'+P.join('L'):d;};
  const cerca=(x,y)=>{let b=null;for(let i=1;i<EJE.length;i++){const [a,c]=[EJE[i-1],EJE[i]],u=c[0]-a[0],v=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v)/(u*u+v*v))),p=[a[0]+u*t,a[1]+v*t],d=Math.hypot(p[0]-x,p[1]-y);if(!b||d<b.d)b={d,p,i};}return b;};
  const el=(t,a,p)=>{const e=document.createElementNS(NSV,t);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e;};
  const hayG=()=>state.selected.some(s=>/^G[2-9]$/.test(s));
  /* {der, izq}: si esa salida sigue libre para cada G afectada; `no` = no se puede mover */
  function estado(af){const R=new Map();
    for(const id of G){const i=af.get(id);if(!i)continue;const m=i.reasons.filter(r=>r.isMove||r.noTow);if(!m.length)continue;
      const t=m.map(r=>(r.head||'')+' '+(r.text||'')).join(' · '),q={no:m.some(r=>r.noTow),der:!/(ocupa|cierra|condiciona|restringida)[^·;.]*(derecha|por G6)/i.test(t),izq:!/(bloquea|cierra|condiciona)[^·;.]*(abajo|por G4)/i.test(t)};
      if(q.no)q.der=q.izq=false;R.set(id,q);}
    return R;}
  const frase=(q,id)=>q.no?'no se puede mover':q.der&&q.izq?'movimiento con límite':q.der?'solo sale por G6 →':q.izq?id==='G4'?'solo sale hacia abajo ↙':'solo sale por G4 ↙':'sin salida libre';
  /* pinta en `capa` y devuelve los rótulos de las salidas: [{x,y,k,txt}] */
  function dibuja(capa,af){capa.replaceChildren();if(!window.__geoOn||!G.some(i=>L[i]))return[];
    el('path',{class:'mg-v',d:curva(EJE)},capa);el('path',{class:'mg-v',d:curva(DER)},capa);el('path',{class:'mg-v',d:curva(IZQ)},capa);
    if(!hayG())return[];
    const S=state.selected,E=estado(af),g6=S.includes('G6'),g4=S.includes('G4');
    /* lo que ocupa cada elegida en medio de la calle también la corta */
    for(const [id,q] of E){const p=L[id],c=cerca(p.x,p.y);el('path',{class:'mg-r '+(q.no?'mg-no':'mg-lim'),d:'M'+[p.x,p.y]+'L'+c.p},capa);}
    /* una salida se da por cerrada si está ocupada, o si ninguna de las afectadas la puede usar */
    const V=[...E.values()].filter(q=>!q.no),usa={der:'',izq:''};
    for(const id of S)if(/^G[235789]$/.test(id)){const k=id==='G7'||g6?'izq':'der';if(!(k==='der'?g6:g4))usa[k]=id;} /* la que sí puede salir por ahí */
    const ce={der:g6||!usa.der&&V.length>0&&V.every(q=>!q.der),izq:g4||!usa.izq&&V.length>0&&V.every(q=>!q.izq)};
    for(const id of S){if(!/^G[2-9]$/.test(id)||!L[id])continue;
      if(id==='G6'||id==='G4')continue; /* están parqueadas en la propia salida */
      const a=id==='G7'?0:g6?0:1; /* igual que en el esquema */
      if(a?g6:g4)continue;
      const p=L[id],c=cerca(p.x,p.y),tr=[[p.x,p.y],c.p,...(a?[...EJE.slice(c.i),...DER.slice(1)]:[...EJE.slice(0,c.i).reverse(),...IZQ.slice(1)])];
      el('path',{class:'mg-r mg-si',d:curva(tr)},capa);}
    const R=[];
    for(const [P,k,n] of [[DER,'der','Salida por G6'],[IZQ,'izq','Salida por G4']]){
      const no=ce[k];el('path',{class:'mg-s '+(no?'mg-no':'mg-ok'),d:curva(P.slice(k==='der'?2:3))},capa);
      const a=P[P.length-2],b=P[P.length-1],h=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
      if(!no)el('path',{class:'mg-p',d:'M26 0L-10 -17L-10 17Z',transform:'translate('+b+') rotate('+h.toFixed(1)+')'},capa);
      else el('path',{class:'mg-x',d:'M-15 -15L15 15M15 -15L-15 15',transform:'translate('+b+')'},capa);
      const o=k==='der'?'G6':'G4';R.push({x:b[0],y:b[1],k:no?'mal':'sel',txt:n+(no?' ✕':' ✓'),det:no?(S.includes(o)?'ocupada por '+o:'cerrada'):usa[k]?'para la '+usa[k]:'libre'});}
    return R;}
  /* lo mismo en palabras, para la tarjeta de la PSN elegida */
  function resumen(){if(!hayG())return'';const E=estado(computeAllAffected()),J=new Map();for(const [id,q] of E){const t=frase(q);J.set(t,[...(J.get(t)||[]),id]);}
    return[...J].map(([t,l])=>'<div class="'+(t==='no se puede mover'?'mg-t-no':'')+'"><b>'+l.sort().join(', ')+'</b> '+(l.length>1?t.replace('puede','pueden').replace('solo sale','solo salen'):t)+'</div>').join('');}
  return{resumen,G,estado,frase,dibuja,hayG,curva,EJE,DER,IZQ};
})();
