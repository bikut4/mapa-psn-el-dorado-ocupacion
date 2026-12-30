/* ===================== v172: FUENTES ABIERTAS QUE COMPLETAN LA OPERACIÓN (FUE) =====================
   Las baja el robot (tools/fuentes.py) y las trae `rdTrae` (42b):
   - clima.json: METAR de SKBO (Aviation Weather Center, dominio público). `clima(ts)` = el que regía a esa hora.
   - rutas_vrs.json: de dónde viene y a dónde va cada vuelo de Bogotá (Virtual Radar Server, CC0). `ruta(cs,i)`, `aeroNom(oaci)`.
   - la pista de cada aterrizaje y despegue (`rw` en turno.json y medidas/): `pista(avión,ts,'L'|'S')`, `sentido(ts)`.
   Si falta un archivo, cada función devuelve nulo y todo queda como antes. */
var FUE=(function(){
  let C=null,R=null,IX=null,de=null,md=0;
  const norm=cs=>{cs=String(cs||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return cs.slice(0,3)+cs.slice(3).replace(/^0+/,'');};
  function pon(c,r){if(c&&Array.isArray(c.m)&&c.m.length)C=c;if(r&&r.r)R=r;}
  /* i: 0 = de dónde viene; 1 = a dónde va; sin i, lo que se conozca */
  function ruta(cs,i){const x=R&&R.r[norm(cs)];if(!x)return'';const a=i===undefined?x[0]||x[1]:x[i];return a&&a!=='SKBO'?a:'';}
  function indice(){const n=Object.keys(RDAT.med).reduce((s,d)=>s+RDAT.med[d].ev.length,0);if(IX&&de===RDAT.t&&md===n)return IX;de=RDAT.t;md=n;const m=new Map(),L=[];
    const mete=(ic,k,t,w)=>{if(!w||!ic||!t)return;ic=String(ic).toUpperCase();const a=m.get(ic)||[];if(a.some(x=>x.k===k&&Math.abs(x.t-t)<900))return;const x={k,t,w};a.push(x);m.set(ic,a);L.push(x);};
    for(const y of rdL(RDAT.t&&RDAT.t.ater))mete(y.icao,'L',y.t,y.rw);for(const y of rdL(RDAT.t&&RDAT.t.desp))mete(y.icao,'S',y.t,y.rw);
    for(const d in RDAT.med)for(const e of RDAT.med[d].ev)if(e.k==='in')mete(e.icao,'L',e.t0,e.rw);else if(e.k==='out')mete(e.icao,'S',e.t1,e.rw);
    return IX={m,L:L.sort((a,b)=>a.t-b.t)};}
  function pista(mat,t,k){const L=mat&&indice().m.get(String(mat).toUpperCase());if(!L)return'';const x=L.find(x=>x.k===k&&Math.abs(x.t-t)<1200);return x?x.w:'';}
  function clima(ts){if(!C||!ts)return null;const M=C.m;let a=0,b=M.length-1;if(ts<M[0].t)return M[0].t-ts<3600?M[0]:null;while(a<b){const m=(a+b+1)>>1;if(M[m].t<=ts)a=m;else b=m-1;}return ts-M[a].t<3*3600?M[a]:null;}
  /* hacia dónde operaba el aeropuerto: lo que hicieron los demás en hora y media; si no se vio a nadie, el viento */
  function sentido(ts){let n14=0,n32=0;for(const x of indice().L){if(x.t<ts-5400)continue;if(x.t>ts+5400)break;if(x.w[0]==='1')n14++;else n32++;}
    if(n14!==n32)return{d:n14>n32?'14':'32',de:'según los aviones que se vieron'};
    const c=clima(ts);if(!c||c.dir==null||c.kt<4)return null;const f=c.kt*Math.cos((c.dir-127)*Math.PI/180);if(Math.abs(f)<3)return null;return{d:f>0?'14':'32',de:'según el viento'};}
  const NUB={SKC:0,CLR:0,NSC:.1,CAVOK:.1,FEW:.22,SCT:.45,BKN:.75,OVC:1,VV:1,OVX:1},NOM={FEW:'pocas nubes',SCT:'nubes dispersas',BKN:'muy nublado',OVC:'cielo cubierto',VV:'cielo tapado por la niebla',OVX:'cielo tapado por la niebla'};
  const nubes=c=>rdL(c.nub).reduce((m,x)=>Math.max(m,NUB[x[0]]||0),0);
  /* 0 = no llueve; 1 = aguacero */
  const lluvia=c=>{const w=c.wx||'';return/RA|DZ|SH|TS|GR/.test(w)&&!/VC(SH|TS)\s*$/.test(w)?/\+/.test(w)?1:/-|DZ/.test(w)?.35:/RA|SH|GR/.test(w)?.65:0:0;};
  function frase(c){const w=c.wx||'',top=rdL(c.nub).slice().sort((a,b)=>(NUB[b[0]]||0)-(NUB[a[0]]||0))[0],l=lluvia(c);
    return[c.temp!=null?Math.round(c.temp)+' °C':'',c.kt?(c.dir==null?'viento variable':'viento de los '+c.dir+'°')+' a '+c.kt+' nudos'+(c.raf?', ráfagas de '+c.raf:''):'viento en calma',
      c.vis==null?'':'visibilidad '+(c.vis>=10000?'de 10 km o más':c.vis>=1000?'de '+String(Math.round(c.vis/100)/10).replace('.',',')+' km':'de '+c.vis+' m'),
      top?NOM[top[0]]||'cielo despejado':'cielo despejado',/TS/.test(w)?'tormenta':'',l?l<.5?'lluvia ligera':l<1?'lluvia':'aguacero':'',/FG/.test(w)?'niebla':/BR/.test(w)?'neblina':''].filter(Boolean).join(', ')+'. Reporte de las '+rdHM(c.t).replace(/\.$/,'')+'.';}
  const nom=a=>{const x=R&&R.c[a];return x&&x[0]||a;};
  return{pon,ruta,pista,sentido,clima,nubes,lluvia,frase,nom,get hay(){return{clima:C?C.m.length:0,rutas:R?Object.keys(R.r).length:0};}};
})();
/* la ciudad de un aeropuerto; si no se conoce, su código */
function aeroNom(a){return FUE.nom(a);}
/* Tiempo real: el mismo momento, en 3D */
if(PAGINA==='vivo'){const t=document.querySelector('.tv-tools');if(t){const b=document.createElement('button');b.className='tv-ref';b.id='tvIr3d';b.title='Ver la operación de ahora en la Simulación 3D';b.textContent='🎮 Ver en 3D';b.onclick=()=>irPagina('sim','ahora');t.append(b);}}
