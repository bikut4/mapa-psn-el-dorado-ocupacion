/* ===== asignación automática de llegadas ===== */
const ICAO2IATA={AVA:'AV',AVR:'AV',ARE:'LA',LAN:'LA',LPE:'LA',TAM:'LA',JEC:'JA',JAT:'JA',JES:'JA',JAP:'JA',JZC:'JA',EFY:'VE',NSE:'9R',RPB:'P5',CMP:'CM',GLG:'G3',AAL:'AA',UAL:'UA',DAL:'DL',ACA:'AC',IBE:'IB',AMX:'AM',VIV:'VB',DWI:'DM',UAE:'EK',ARG:'AR',AEA:'UX',AFR:'AF',DLH:'LH',KLM:'KL',VOI:'Y4',THY:'TK',ROI:'9V',PUE:'PU',EDW:'WK',QTR:'QR',FFT:'F9',
 TPA:'QT',LCO:'UC',KRE:'KRE',ASO:'6N',UPS:'5X',FDX:'FX',BOX:'D0',GTI:'5Y',CLX:'CV',AJT:'M6',CKS:'K4',ETH:'ET',MPH:'MP'};
const AL=Object.fromEntries(BOG_AIRLINES.map(a=>[a.code,a]));
function codeOf(a){
  if(a.vuelo){const c=a.vuelo.split(' ')[0];if(AL[c])return c;}
  const m=(a.cs||'').match(/^([A-Z]{3})/);
  if(m&&ICAO2IATA[m[1]])return ICAO2IATA[m[1]];
  return null;
}
const esCarga=a=>{const c=codeOf(a);return !!(c&&AL[c]&&AL[c].type==='cargo');};
function catDe(a){
  if(a.cat&&CATS.includes(a.cat))return a.cat;
  if(esGA(a))return gaCat(a,'B');      /* v83: aviación general sin categoría: la del modelo */
  const c=codeOf(a),al=c&&AL[c];
  if(al&&al.models&&al.models.length){
    const cs=al.models.map(m=>{for(const g in DATA.models)if(DATA.models[g].includes(m))return g[0];return null}).filter(Boolean);
    if(cs.length){
      const n={};for(const x of cs)n[x]=(n[x]||0)+1;
      return Object.keys(n).sort((x,y)=>n[y]-n[x]||CATS.indexOf(x)-CATS.indexOf(y))[0];
    }
  }
  return 'C';
}
/* v159: qué avión puede ir a qué PSN, además del tamaño y de las restricciones con las vecinas. Lo pidió la operación:
   - los ATR y los demás turbohélices, y todo lo de categoría B o menor, nunca van a una posición con puente;
   - la carga solo va a las posiciones E;
   - manda el grupo de modelos de la tabla de la PSN, no solo la letra: en la 82 y la F10 (28 m de envergadura) no cabe un A320.
     Si no se conoce el modelo, un categoría C se toma como A320 (grupo C3). */
const TURBO=/^(AT[4-7R]|DH[1-8]|F50|A58|C27|DC3|DF7|SF3|J41|BE\d|DH6)$/;
const esChico=(cat,mod)=>cat==='A'||cat==='B'||TURBO.test(mod||'');
const conPuente=id=>!!P[id]&&!/^[EF]/.test(id)&&!['Remote','Cargo','Manto','Recinto'].includes(P[id].gate);
function psnVa(id,cat,mod,carga){
  const p=P[id];if(!p)return false;
  if(cat==='A')cat='B';
  const c=CATS.indexOf(cat);if(c<CATS.indexOf(p.min)||c>CATS.indexOf(p.max))return false;
  if(carga&&!/^E/.test(id))return false;
  if(esChico(cat,mod)&&conPuente(id))return false;
  if(mod&&modelGroups[mod]&&physBanned(id,mod))return false;
  const g=p.groups||[],mg=mod&&modelGroups[mod];
  if(!g.length)return true;
  return mg?mg.some(x=>g.includes(x)):cat==='C'?g.some(x=>/^C[3-6]$/.test(x)):g.some(x=>x[0]===cat);
}
/* v177: 't2rem' = cualquier remota. JetSMART, Clic y SATENA nacionales salen de la Terminal 2: si las F y las 62–68 están llenas, sus pasajeros van en bus
   a una remota; una de contacto de la Terminal 1 queda solo si no hay otra */
const zonaPsn=(z,id)=>z==='t2rem'?!/^E/.test(id)&&isRemotePos(id):FZONES[z]&&FZONES[z].f(id);
/* una posición se considera ocupada desde 40 min antes de la salida (cat C o menor) o 90 min (cat mayor) */
const ANTIC_C=40, ANTIC_GRANDE=90;
function ventanaSalida(b){
  const m=/^(\d{1,2}):(\d{2})$/.exec((b.hora||'').trim());
  const fake={vuelo:b.vuelo,cs:b.vuelo};
  const cat=catDe(fake);
  const antic=CATS.indexOf(cat)>=CATS.indexOf('D')?ANTIC_GRANDE:ANTIC_C;
  if(!m)return{cat,antic,ocupando:/abord|cerrad|demor|puerta/i.test(b.estado||''),desdeTxt:'—'};
  const now=new Date();
  const std=new Date(now);std.setHours(+m[1],+m[2],0,0);
  let ms=std.getTime();
  if(ms-now.getTime()>12*3600e3)ms-=864e5;
  if(now.getTime()-ms>12*3600e3)ms+=864e5;
  const desde=ms-antic*60000;
  const d=new Date(desde);
  const p2=x=>('0'+x).slice(-2);
  return{cat,antic,desde,std:ms,ocupando:now.getTime()>=desde,
    desdeTxt:p2(d.getHours())+':'+p2(d.getMinutes()),
    faltan:Math.round((ms-now.getTime())/60000)};
}
const MUELLE_NAL={AV:'sur',P5:'sur',VB:'sur',LA:'norte'};
const MUELLE_TXT={sur:'muelle D',norte:'muelle C'};
/* v114: JetSMART (JA), Clic (VE) y SATENA (9R) van siempre primero a las PSN F (Puente Aéreo) */
const PUENTE_AL={JA:1,VE:1,'9R':1};
const esF=id=>/^F\d+$/.test(id);
const prefF=(cod,id)=>cod&&PUENTE_AL[cod]&&esF(id)?0:1;
function zonasDe(a){
  const c=codeOf(a),al=c&&AL[c];
  if(esCarga(a))return ['carga'];
  const z=[];
  const mn=c&&MUELLE_NAL[c];
  if(a.zona==='t2'||(PUENTE_AL[c]&&a.zona!=='internacional'))z.push('puente','t2rem');
  else if(a.zona==='internacional')z.push('inter');
  else if(a.zona==='nacional'){
    if(mn)z.push(mn,mn==='sur'?'norte':'sur');
    else z.push('sur','norte');
  }else if(mn)z.push(mn);
  if(al&&al.zones)for(const q of al.zones)if(!z.includes(q))z.push(q);
  if(!z.length)z.push('sur','norte','inter');
  return z;
}
const PESO_CAT={B:1,C:1,D:3,E:5,F:8};
var _costoM=new Map(),_costoV='';
function costoPsn(id,cat){
  const v=typeof RULES_VER==='undefined'?-1:RULES_VER;if(v!==_costoV){_costoM.clear();_costoV=v;}
  const k=id+'|'+cat;let n=v===-1?undefined:_costoM.get(k);if(n===undefined){n=costoPsnDe(id,cat);_costoM.set(k,n);}return n;}
function costoPsnDe(id,cat){
  let n=0;
  for(const r of RULES){
    if(r.source!==id)continue;
    const ap=appliesRule(r.condition,cat,null);if(!ap||!ap.on)continue;
    const e=r.effect.trim().toUpperCase();
    const tg=P[r.target];if(!tg)continue;
    const peso=PESO_CAT[tg.max]||1;
    if(e==='X')n+=peso;
    else if(e.startsWith('MAX')){
      const m=e.match(/MAX\s*([B-F])/);
      if(m&&CATS.indexOf(m[1])<CATS.indexOf(tg.max))n+=Math.round(peso*0.6);
    }
  }
  return n;
}
const CARGA_CHICA=id=>/^E(1[89]|2[0-8])$/.test(id);
function asignar(){
  /* v83: la aviación general menor no entra (opera en hangares privados) */
  const l=ocuLanded().filter(a=>gaDecide(a,catDe(a))!=='fuera');
  const pref=(OCU.preferencias)||{};
  const taken=new Map(), blocked=new Set(), res=[];
  // 1) los que ya tienen posición por ADS-B quedan fijos
  for(const a of l)if(a.psn&&P[a.psn]&&!taken.has(a.psn)){
    taken.set(a.psn,a);
    res.push({a,psn:a.psn,fijo:true,origen:'adsb',cat:catDe(a),motivo:'posición confirmada por ADS-B'});
    for(const [tg,ef] of computeAffectedFor(a.psn,null,catDe(a)))if(ef.kind==='blocked')blocked.add(tg);
  }
  // 2) el resto, por hora de llegada
  // 1.5) los que traen sala/puerta conocida: la PSN se asume de la sala
  const gmap=Object.assign({},OCU.puertas_psn||{});
  const salaCand=g=>{
    const ofi=SALA_PSN[(g||'').toUpperCase()]||[];
    const ap=gmap[g]?[gmap[g]]:[];
    return [...new Set(ofi.concat(ap))];
  };
  for(const a of l){
    if(a.psn)continue;
    const vu=(a.vuelo||'').replace(/\s+/g,'');
    const b=(OCU.tablero||[]).find(x=>x.puerta&&x.vuelo&&x.vuelo.replace(/\s+/g,'')===vu);
    if(!b)continue;
    const cat=catDe(a);
    const cands=salaCand(b.puerta).filter(x=>!taken.has(x)&&!blocked.has(x)&&psnVa(x,cat,a.modelo,esCarga(a)));
    if(!cands.length)continue;
    cands.sort((x,y)=>costoPsn(x,cat)-costoPsn(y,cat)||x.localeCompare(y,undefined,{numeric:true}));
    const id=cands[0];
    taken.set(id,a);
    for(const [tg,ef] of computeAffectedFor(id,null,cat))if(ef.kind==='blocked')blocked.add(tg);
    const otras=salaCand(b.puerta).filter(x=>x!==id);
    res.push({a,psn:id,cat,origen:'sala',motivo:'sala '+b.puerta+' · posición asumida de la sala'+(otras.length?' (comparte sala con '+otras.join(', ')+')':'')});
  }
  // salidas que ya ocupan posición: 40 min antes del despegue en categoría C o menor, 90 min en categoría mayor
  for(const b of (OCU.tablero||[])){
    if(!b.puerta)continue;
    if(/despeg|cancel/i.test(b.estado||''))continue;
    const vw=ventanaSalida(b);
    if(!vw||!vw.ocupando)continue;
    const fake={vuelo:b.vuelo,cs:b.vuelo,tipo:null,cat:null,operador:null,salida:true,destino:b.destino};
    const cat=vw.cat;
    if(gaDecide(fake,cat)==='fuera')continue;
    const cands=salaCand(b.puerta).filter(x=>!taken.has(x)&&!blocked.has(x)&&psnVa(x,cat,null,esCarga(fake)));
    if(!cands.length)continue;
    cands.sort((x,y)=>costoPsn(x,cat)-costoPsn(y,cat)||x.localeCompare(y,undefined,{numeric:true}));
    const id=cands[0];
    taken.set(id,fake);
    for(const [tg,ef] of computeAffectedFor(id,null,cat))if(ef.kind==='blocked')blocked.add(tg);
    res.push({a:fake,psn:id,cat,origen:'sala',
      motivo:'sale '+b.hora+' a '+(b.destino||'')+' · sala '+b.puerta+' · ocupa desde '+vw.desdeTxt+' ('+vw.antic+' min antes)'});
  }
  const yaAsig=new Set(res.map(r=>r.a));
  const resto=l.filter(a=>!a.psn&&!yaAsig.has(a)).sort((x,y)=>x.ts-y.ts);
  for(const a of resto){
    const cat=catDe(a),cod=codeOf(a),carga=esCarga(a);
    let zs=zonasDe(a);
    const chica=carga&&CATS.indexOf(cat)<=CATS.indexOf('C');
    if(chica)zs=['cargaCD'].concat(zs);
    const pf=(cod&&pref[cod])||{};
    const blkMap={has:x=>blocked.has(x),get:x=>blocked.has(x)?1:0};
    const ga=esGA(a),minA=a.ts?minBog(a.ts):undefined;
    const sugU=psnSugerida({cd:cod,cat,modelo:a.modelo||null,zona:ga?'ga':carga?'carga':(a.zona||'nacional'),min:minA},cat,taken,blkMap);
    let best=sugU?{id:sugU,z:'sugerida',pref:true,chica:false}:null;
    for(let zi=0;zi<zs.length&&!best;zi++){
      const z=zs[zi];
      const cand=IDS.filter(id=>{
        if(taken.has(id)||blocked.has(id)||!P[id])return false;
        if(z==='cargaCD'){if(!CARGA_CHICA(id))return false;}
        else if(!zonaPsn(z,id))return false;
        if(!psnVa(id,cat,a.modelo,carga))return false;
        if(P[id].gate==='Manto'||P[id].gate==='Recinto')return false;
        return true;
      });
      if(!cand.length)continue;
      const info={cd:cod,cat,modelo:a.modelo||null,zona:ga?'ga':carga?'carga':(a.zona||'nacional'),min:minA};
      cand.sort((x,y)=>{
        const ux=prefUsuario(x,info),uy=prefUsuario(y,info);if(ux!==uy)return uy-ux;
        const px=(pf[x]||0),py=(pf[y]||0);if(px!==py)return py-px;
        const fx0=prefF(cod,x),fy0=prefF(cod,y);if(fx0!==fy0)return fx0-fy0;
        const cx=isContactPos(x)?0:1,cy=isContactPos(y)?0:1;if(cx!==cy)return cx-cy;
        const kx=costoPsn(x,cat),ky=costoPsn(y,cat);if(kx!==ky)return kx-ky;
        const fx=CATS.indexOf(P[x].max)-CATS.indexOf(cat),fy=CATS.indexOf(P[y].max)-CATS.indexOf(cat);
        if(fx!==fy)return fx-fy;
        return x.localeCompare(y,undefined,{numeric:true});
      });
      const id=cand[0];
      best={id,z,pref:!!pf[id],chica:z==='cargaCD'};
    }
    if(!best){res.push({a,psn:null,cat,origen:null,motivo:'no quedan posiciones libres que le sirvan'});continue;}
    taken.set(best.id,a);
    for(const [tg,ef] of computeAffectedFor(best.id,null,cat))if(ef.kind==='blocked')blocked.add(tg);
    const cont=isContactPos(best.id);
    const mnz=cod&&MUELLE_NAL[cod];
    const zTxt=best.chica?'carga pequeña (E18–E28)':
      ((mnz&&mnz===best.z&&MUELLE_TXT[best.z])?(cod+' opera en '+MUELLE_TXT[best.z]):(best.z==='t2rem'?'Terminal 2, con bus':FZONES[best.z]?FZONES[best.z].t:best.z));
    res.push({a,psn:best.id,cat,carga,origen:'criterio',
      motivo:(best.pref?'ya vista con esta aerolínea · ':'')+(carga?'carga · ':'')+zTxt+' · '+(cont?'contacto':'remota')});
  }
  /* v83: la aviación general que sí quedó en una posición se marca */
  for(const r of res)if(r.psn&&gaDecide(r.a,r.cat)==='terminal'){r.ga=true;r.motivo=GA_MOTIVO+r.motivo;}
  res.gaFuera=ocuLanded().length-l.length;
  return res;
}
