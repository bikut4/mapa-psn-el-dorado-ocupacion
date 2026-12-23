/* ===================== v90: ANÁLISIS TÉCNICO DE LA OCUPACIÓN =====================
   Un panel grande (#anlPanel) que analiza la ocupación de un periodo que elige el usuario: un día,
   una semana, un mes o hasta tres meses, con franja de horas y días de la semana, y agrupado por
   hora del día, día, semana o mes.  Muestra horarios de máxima ocupación, mapa de calor día × hora,
   tendencia, PSN más ocupadas, PSN cerradas por restricciones entre posiciones (y quién las cierra),
   mantenimientos y su efecto (comparado contra el mismo periodo sin mantenimientos), tamaños,
   sectores y aerolíneas.  Usa el mismo armador del periodo (periodoDatos) y la misma fuente
   (banco de pruebas o archivos propios). */
var ANLK='psn_v88_anl';
var ANL={rap:'7d',ini:null,fin:null,h0:'00:00',h1:'24:00',ds:'1111111',agr:'dia'};
try{Object.assign(ANL,JSON.parse(localStorage.getItem(ANLK)||'{}'));}catch(e){}
var ANLD=null,ANLR=null,__anlViejo=false;
const anlGuarda=()=>{try{localStorage.setItem(ANLK,JSON.stringify(ANL));}catch(e){}};
function anlMarcaViejo(){__anlViejo=true;const p=$('anlPanel');if(p&&p.classList.contains('open'))anlCorre();}

/* ---------- periodos rápidos ---------- */
const ANL_RAP=[['hoy','Hoy'],['man','Mañana'],['ayer','Ayer'],['7d','Últimos 7 días'],['sem','Esta semana'],['30d','Últimos 30 días'],['mes','Este mes'],['mesant','Mes anterior'],['90d','Últimos 3 meses']];
function anlRapido(k){
  const hoy=operMedianoche(),iso=perISO;
  const loc=new Date((hoy-18000+43200)*1000),Y=loc.getUTCFullYear(),Mo=loc.getUTCMonth(),dw=(loc.getUTCDay()+6)%7;
  const md=(y,m,d)=>Date.UTC(y,m,d,5)/1000;
  let a=hoy,b=hoy;
  if(k==='ayer'){a=b=hoy-86400;}
  else if(k==='man')a=b=hoy+86400;
  else if(k==='7d')a=hoy-6*86400;
  else if(k==='sem'){a=hoy-dw*86400;b=a+6*86400;}
  else if(k==='30d')a=hoy-29*86400;
  else if(k==='mes'){a=md(Y,Mo,1);b=md(Y,Mo+1,0);}
  else if(k==='mesant'){a=md(Y,Mo-1,1);b=md(Y,Mo,0);}
  else if(k==='90d')a=hoy-89*86400;
  ANL.ini=iso(a);ANL.fin=iso(b);
}
if(!ANL.ini||!ANL.fin)anlRapido(ANL.rap||'7d');
function anlDias(){
  const a=perMedianoche(ANL.ini),b=perMedianoche(ANL.fin);if(a==null||b==null)return null;
  const d=Math.round((b-a)/86400)+1;if(d<1)return null;
  return{t0:a,dias:Math.min(PER_MAX_DIAS,d),pedidos:d};
}

/* ---------- mantenimientos dentro de un periodo armado ---------- */
function mantResumen(D,M){
  const n=D.n,cnt=new Int16Array(n),porPsn=new Map(),porR=new Map(),avisos=new Map();
  if(!mantHay())return{cnt,porPsn,porR,total:0,avisos};
  let total=0;
  for(const [id,a] of mantIdx()){
    const w=new Uint8Array(n);
    for(const x of a){
      const i0=Math.max(0,Math.floor((x.a-D.t0)/D.paso)),i1=Math.min(n,Math.ceil((x.b-D.t0)/D.paso));
      let k=0;
      for(let i=i0;i<i1;i++){const p=MANT_PESO[x.ef];if(p>w[i])w[i]=p;if(!M||M[i])k++;}
      if(k){const o=porR.get(x.r)||{pasos:0,psn:new Set()};o.pasos+=k;o.psn.add(id);porR.set(x.r,o);}
    }
    let s=0,av=0;
    for(let i=0;i<n;i++){if(M&&!M[i])continue;if(w[i]>1){cnt[i]++;s++;}else if(w[i]===1)av++;}
    if(s)porPsn.set(id,s);if(av)avisos.set(id,av);total+=s;
  }
  return{cnt,porPsn,porR,total,avisos};
}
function mantSolapa(t0,t1){for(const a of mantIdx().values())for(const x of a)if(x.a<t1&&x.b>t0)return true;return false;}

/* ---------- cálculo ---------- */
function anlCalcula(D,B){
  const n=D.n,paso=D.paso,ph=paso/3600,niv=D.niv;
  let M=perMaskDe(D,ANL.h0,ANL.h1,ANL.ds),nM=0;for(let i=0;i<n;i++)nM+=M[i];
  let vacia=false;if(!nM){M=new Uint8Array(n).fill(1);nM=n;vacia=true;}
  const pre=new Int32Array(n+1);for(let i=0;i<n;i++)pre[i+1]=pre[i]+M[i];
  const pasosEn=s=>{const a=Math.max(0,s.i0),b=Math.min(n,s.i1);return b>a?pre[b]-pre[a]:0;};
  /* calendario de cada paso */
  const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const hora=new Uint8Array(n),dow=new Uint8Array(n),grp=new Array(n),gNom={},gOrd=[];
  for(let i=0;i<n;i++){
    const loc=D.t0+i*paso-18000,d=new Date(loc*1000);
    hora[i]=d.getUTCHours();dow[i]=(d.getUTCDay()+6)%7;
    let k,nom;
    if(ANL.agr==='hora'){k=('0'+hora[i]).slice(-2);nom=k+':00';}
    else if(ANL.agr==='semana'){const l=new Date((loc-dow[i]*86400)*1000);k='S'+l.toISOString().slice(0,10);nom='Semana del '+l.getUTCDate()+' '+MES[l.getUTCMonth()].slice(0,3);}
    else if(ANL.agr==='mes'){k=d.toISOString().slice(0,7);nom=MES[d.getUTCMonth()]+' '+d.getUTCFullYear();}
    else{k=d.toISOString().slice(0,10);nom=SEM_CORTO[dow[i]]+' '+d.getUTCDate()+' '+MES[d.getUTCMonth()].slice(0,3);}
    grp[i]=k;if(!(k in gNom)){gNom[k]=nom;gOrd.push(k);}
  }
  if(ANL.agr==='hora')gOrd.sort();
  /* barrido: posiciones cerradas por la restricción de una vecina ocupada, y quién las cierra */
  const aff=new Map(),afec=(id,cat)=>{const k=id+'|'+cat;let a=aff.get(k);if(!a){a=[];for(const [tg,ef] of computeAffectedFor(id,null,cat))if(ef.kind==='blocked')a.push(tg);aff.set(k,a);}return a;};
  const ini=new Array(n+1),fin=new Array(n+1);
  for(const s of D.stays){const a=Math.max(0,s.i0),b=Math.min(n,s.i1);if(b<=a)continue;(ini[a]=ini[a]||[]).push(s);(fin[b]=fin[b]||[]).push(s);}
  const occ=new Map(),blkN=new Int16Array(n),blkH={},causa={},par={};
  /* v109: cerradas por espigón a cada paso, y quién las cierra (pasajeros o carga, y desde qué espigón) */
  const ZK=PER_ZONAS.map(z=>z[0]),zDe={},zIdx=k=>ZK.indexOf(k);
  const blkZ=ZK.map(()=>new Int16Array(n)),causaCls={pax:0,carga:0},causaZ={};
  for(let i=0;i<n;i++){
    if(fin[i])for(const s of fin[i])if(occ.get(s.psn)===s)occ.delete(s.psn);
    if(ini[i])for(const s of ini[i])occ.set(s.psn,s);
    if(!M[i])continue;
    const bl=new Set();
    for(const [id,s] of occ){let c=0;for(const tg of afec(id,s.cat))if(!occ.has(tg)){if(!bl.has(tg)){bl.add(tg);par[tg+'|'+id]=(par[tg+'|'+id]||0)+1;
        causaCls[s.carga?'carga':'pax']++;const zo=zDe[id]||(zDe[id]=perZonaDe(id)),zt=zDe[tg]||(zDe[tg]=perZonaDe(tg));
        const ck=zt+'|'+zo;causaZ[ck]=(causaZ[ck]||0)+1;}c++;}if(c)causa[id]=(causa[id]||0)+c;}
    blkN[i]=bl.size;for(const tg of bl){blkH[tg]=(blkH[tg]||0)+1;const zi=zIdx(zDe[tg]||(zDe[tg]=perZonaDe(tg)));if(zi>=0)blkZ[zi][i]++;}
  }
  const MR=mantResumen(D,M);
  /* números generales */
  const dentro=[];let suma=0,pico={v:-1,i:0},valle={v:1e9,i:0},bSum=0,bMax={v:0,i:0},mSum=0,mMax={v:0,i:0};
  for(let i=0;i<n;i++){if(!M[i])continue;const v=niv[i];dentro.push(v);suma+=v;
    if(v>pico.v)pico={v,i};if(v<valle.v)valle={v,i};
    bSum+=blkN[i];if(blkN[i]>bMax.v)bMax={v:blkN[i],i};
    mSum+=MR.cnt[i];if(MR.cnt[i]>mMax.v)mMax={v:MR.cnt[i],i};}
  dentro.sort((a,b)=>a-b);
  const q=p=>dentro[Math.min(dentro.length-1,Math.floor(p*(dentro.length-1)+.5))]||0;
  const aptas=IDS.filter(id=>P[id]&&P[id].gate!=='Manto'&&P[id].gate!=='Recinto');
  const capC=(AN&&AN.capacidad_practica&&AN.capacidad_practica.C_total)||aptas.length;
  let sobre=0,falta=0;for(let i=0;i<n;i++)if(M[i]){if(niv[i]>=capC*.8)sobre++;if((D.dem||niv)[i]>niv[i])falta++;}
  /* vuelos */
  let vuelos=0,llegan=0,salen=0,cont=0,rem=0,contH=0,remH=0;
  const enM=i=>i>=0&&i<n&&M[i];
  const usoP={},vueP={},durP={},alP={},al={};
  for(const s of D.stays){
    const k=pasosEn(s);
    if(s.i0>0&&s.tramo!==2&&enM(s.i0))llegan++;
    if(s.i1<n&&!s.sinSal&&enM(s.i1))salen++;
    if(!k)continue;
    if(s.tramo!==2)vuelos++;
    const c=isContactPos(s.psn);if(c){cont++;contH+=k;}else{rem++;remH+=k;}
    usoP[s.psn]=(usoP[s.psn]||0)+k;vueP[s.psn]=(vueP[s.psn]||0)+1;durP[s.psn]=(durP[s.psn]||0)+(s.dur||(s.i1-s.i0)*paso/60);
    const cd=s.cd||'?';(alP[s.psn]=alP[s.psn]||{})[cd]=((alP[s.psn]||{})[cd]||0)+1;
    const A=al[cd]=al[cd]||{cd,nom:s.nom||'',vuelos:0,pasos:0,psn:new Set(),cont:0};
    if(s.tramo!==2)A.vuelos++;A.pasos+=k;A.psn.add(s.psn);if(c)A.cont+=k;
  }
  const sinPsn=(D.perdidos||[]).filter(p=>enM(Math.max(0,Math.min(n-1,p.i0)))).length;
  /* perfil por hora del día y mapa de calor día × hora */
  const hS=new Float64Array(24),hN=new Int32Array(24),hMx=new Int32Array(24),hB=new Float64Array(24),hMt=new Float64Array(24);
  const cS=new Float64Array(168),cN=new Int32Array(168),cMx=new Int32Array(168);
  const cub={};
  for(let i=0;i<n;i++){if(!M[i])continue;const h=hora[i],v=niv[i],c=dow[i]*24+h;
    hS[h]+=v;hN[h]++;if(v>hMx[h])hMx[h]=v;hB[h]+=blkN[i];hMt[h]+=MR.cnt[i];
    cS[c]+=v;cN[c]++;if(v>cMx[c])cMx[c]=v;
    const kk=Math.floor((D.t0+i*paso-18000)/3600);if(!cub[kk]||v>cub[kk].v)cub[kk]={v,i};}
  const picos=Object.values(cub).sort((a,b)=>b.v-a.v||a.i-b.i).slice(0,10);
  /* grupos */
  const G={};
  for(const k of gOrd)G[k]={k,nom:gNom[k],pasos:0,suma:0,max:-1,mi:0,sobre:0,blk:0,mant:0,llegan:0,salen:0,sin:0};
  for(let i=0;i<n;i++){if(!M[i])continue;const g=G[grp[i]],v=niv[i];g.pasos++;g.suma+=v;if(v>g.max){g.max=v;g.mi=i;}if(v>=capC*.8)g.sobre++;g.blk+=blkN[i];g.mant+=MR.cnt[i];}
  for(const s of D.stays){if(s.i0>0&&s.tramo!==2&&enM(s.i0))G[grp[s.i0]].llegan++;if(s.i1<n&&!s.sinSal&&enM(s.i1))G[grp[s.i1]].salen++;}
  for(const p of (D.perdidos||[])){const i=Math.max(0,Math.min(n-1,p.i0));if(M[i])G[grp[i]].sin++;}
  const grupos=gOrd.map(k=>G[k]).filter(g=>g.pasos);
  /* tablas de PSN */
  const psnTop=Object.keys(usoP).sort((a,b)=>usoP[b]-usoP[a]).slice(0,15).map(id=>{
    const a=alP[id]||{},top=Object.keys(a).sort((x,y)=>a[y]-a[x])[0]||'';
    return{id,h:usoP[id]*ph,pct:usoP[id]/nM*100,v:vueP[id],dur:durP[id]/vueP[id],al:top,blk:(blkH[id]||0)*ph,mant:(MR.porPsn.get(id)||0)*ph};});
  const nunca=aptas.filter(id=>!usoP[id]);
  const blkTop=Object.keys(blkH).sort((a,b)=>blkH[b]-blkH[a]).slice(0,12).map(id=>{
    let quien='',qm=0;for(const k in par){const [t,s]=k.split('|');if(t===id&&par[k]>qm){qm=par[k];quien=s;}}
    return{id,h:blkH[id]*ph,pct:blkH[id]/nM*100,quien,qh:qm*ph};});
  const causaTop=Object.keys(causa).sort((a,b)=>causa[b]-causa[a]).slice(0,10).map(id=>({id,h:causa[id]*ph,occ:(usoP[id]||0)*ph}));
  const alTop=Object.values(al).filter(a=>a.cd!=='?').sort((a,b)=>b.vuelos-a.vuelos).slice(0,12);
  /* tamaños y sectores */
  const cat=perCurvas(D.stays,n,s=>s.cat),zona=perCurvas(D.stays,n,s=>perZonaDe(s.psn));
  const prom=c=>{let t=0;for(let i=0;i<n;i++)if(M[i])t+=c[i];return t/nM;};
  const cats=CATS.map(c=>{const cu=cat[c];const m=cu?perMaxI(cu,M):{max:0,i:0};return{c,max:m.max,i:m.i,prom:cu?prom(cu):0,ap:((AN.capacidad||{})[c]||{}).total||0};});
  const zonas=PER_ZONAS.map(([k,nom])=>{const cu=zona[k],tot=IDS.filter(id=>perZonaDe(id)===k).length;const m=cu?perMaxI(cu,M):{max:0,i:0};
    let mt=0;for(const [id,s] of MR.porPsn)if(perZonaDe(id)===k)mt+=s;
    return{k,nom,tot,max:m.max,i:m.i,prom:cu?prom(cu):0,mant:mt*ph};}).filter(z=>z.tot);
  /* v109: pasajeros y carga por separado */
  const clsDe=s=>s.carga?'carga':'pax';
  const cls=perCurvas(D.stays,n,clsDe);
  const sep=['pax','carga'].map(k=>{
    const cu=cls[k],m=cu?perMaxI(cu,M):{max:0,i:0};
    let vu=0,ll=0,sa=0,pa=0,cn=0;const ps=new Set(),zs={};
    for(const s of D.stays){if(clsDe(s)!==k)continue;const kk=pasosEn(s);
      if(s.i0>0&&s.tramo!==2&&enM(s.i0))ll++;if(s.i1<n&&!s.sinSal&&enM(s.i1))sa++;
      if(!kk)continue;if(s.tramo!==2)vu++;pa+=kk;ps.add(s.psn);if(isContactPos(s.psn))cn+=kk;
      const z=perZonaDe(s.psn);zs[z]=(zs[z]||0)+kk;}
    const sin=(D.perdidos||[]).filter(p=>(p.carga?'carga':'pax')===k&&enM(Math.max(0,Math.min(n-1,p.i0)))).length;
    const zTop=Object.keys(zs).sort((a,b)=>zs[b]-zs[a]).slice(0,3).map(z=>((PER_ZONAS.find(x=>x[0]===z)||[z,z])[1])+' '+Math.round(zs[z]/Math.max(1,pa)*100)+' %');
    return{k,nom:k==='carga'?'Carga':'Pasajeros',vuelos:vu,llegan:ll,salen:sa,max:m.max,i:m.i,prom:cu?prom(cu):0,horas:pa*ph,psn:ps.size,
      cont:pa?cn/pa*100:0,sin,cierra:causaCls[k]*ph,zTop};});
  /* v109: ocupación y restricciones por espigón */
  const espig=PER_ZONAS.map(([k,nom],zi)=>{
    const ids=IDS.filter(id=>perZonaDe(id)===k),tot=ids.length;if(!tot)return null;
    const cu=zona[k],m=cu?perMaxI(cu,M):{max:0,i:0};
    let hp=0,hc=0;for(const st of D.stays){if(perZonaDe(st.psn)!==k)continue;const kk=pasosEn(st);if(st.carga)hc+=kk;else hp+=kk;}
    const bz=blkZ[zi];let bs=0,bm=0,bi=0;for(let i=0;i<n;i++)if(M[i]){bs+=bz[i];if(bz[i]>bm){bm=bz[i];bi=i;}}
    /* pico real disponible: posiciones libres y sin cerrar en el momento de más ocupación */
    const libres=cu?Math.max(0,tot-(cu[m.i]||0)-bz[m.i]):tot;
    let mt=0;for(const [id,s2] of MR.porPsn)if(perZonaDe(id)===k)mt+=s2;
    const masCerr=ids.filter(id=>blkH[id]).sort((a,b)=>blkH[b]-blkH[a])[0]||'';
    const quien={};for(const ck in causaZ){const [zt,zo]=ck.split('|');if(zt===k)quien[zo]=(quien[zo]||0)+causaZ[ck];}
    const qz=Object.keys(quien).sort((a,b)=>quien[b]-quien[a])[0];
    const nomZ=z=>((PER_ZONAS.find(x=>x[0]===z)||[z,z])[1]).replace(/\s*\(.*\)$/,'');
    return{k,nom,tot,max:m.max,i:m.i,prom:cu?prom(cu):0,horasPax:hp*ph,horasCarga:hc*ph,blkProm:bs/nM,blkMax:bm,blkI:bi,blkH:bs*ph,
      libres,mant:mt*ph,masCerr,masCerrH:masCerr?blkH[masCerr]*ph:0,quien:qz?(qz===k?'el mismo espigón':nomZ(qz)):'',uso:cu?prom(cu)/tot*100:0};}).filter(Boolean);
  /* mantenimientos: lista y efecto contra el mismo periodo sin ellos */
  const mantL=[...MR.porR.entries()].map(([r,o])=>({r,h:o.pasos*ph,psn:[...o.psn]})).sort((a,b)=>b.h-a.h);
  const porMot={};for(const x of mantL){const k=mantNom(x.r);porMot[k]=(porMot[k]||0)+x.h;}
  const mantPsnTop=[...MR.porPsn.entries()].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([id,s])=>({id,h:s*ph,pct:s/nM*100,occ:(usoP[id]||0)*ph}));
  let choques=0;for(const s of D.stays){if(!pasosEn(s))continue;const ta=D.t0+s.i0*paso,tb=D.t0+s.i1*paso;if(mantFuera(s.psn,ta,tb,s.cat,false))choques++;}
  let comp=null;
  if(B){
    const key=s=>(s.vuelo||s.cs||'')+'|'+s.i0+'|'+(s.tramo||0)+'|'+(s.mat||'');
    const bm=new Map();for(const s of B.stays)bm.set(key(s),s);
    let mov=0,dir=0,aRem=0;const ej=[];
    for(const s of D.stays){if(!pasosEn(s))continue;const b=bm.get(key(s));if(!b||b.psn===s.psn)continue;mov++;
      const ta=D.t0+s.i0*paso,tb=D.t0+s.i1*paso;
      if(mantEn(b.psn,ta,tb)){dir++;if(ej.length<8)ej.push({v:s.vuelo||s.cs,de:b.psn,a:s.psn,i:s.i0});}
      if(isContactPos(b.psn)&&!isContactPos(s.psn))aRem++;}
    const bSin=(B.perdidos||[]).filter(p=>enM(Math.max(0,Math.min(n-1,p.i0)))).length;
    let bPico=0;for(let i=0;i<n;i++)if(M[i]&&B.niv[i]>bPico)bPico=B.niv[i];
    comp={mov,dir,aRem,sinExtra:sinPsn-bSin,picoB:bPico,ej};
  }
  return{D,M,nM,vacia,ph,pico,valle,prom:suma/nM,med:q(.5),p90:q(.9),capC,aptas:aptas.length,sobre,falta,
    vuelos,llegan,salen,cont,rem,contH:contH*ph,remH:remH*ph,sinPsn,
    blk:{prom:bSum/nM,max:bMax},mant:{prom:mSum/nM,max:mMax,horas:MR.total*ph,lista:mantL,porMot,psn:mantPsnTop,choques,avisos:MR.avisos.size,comp},
    hS,hN,hMx,hB,hMt,cS,cN,cMx,picos,grupos,psnTop,nunca,blkTop,causaTop,alTop,cats,zonas,sep,espig,usadas:Object.keys(usoP).length};
}

/* ---------- dibujo ---------- */
const anlN=(x,d)=>(+x).toLocaleString('es-CO',{maximumFractionDigits:d==null?0:d,minimumFractionDigits:0});
const anlH=x=>x>=100?anlN(x)+' h':anlN(x,1)+' h';
function anlPerfilSVG(R){
  const w=720,h=150,mx=Math.max(1,...R.hMx),bw=w/24;
  let s='';
  for(let k=0;k<24;k++){
    const av=R.hN[k]?R.hS[k]/R.hN[k]:0,m=R.hMx[k],x=k*bw;
    const ya=h-18-(av/mx)*(h-30),ym=h-18-(m/mx)*(h-30);
    s+=`<g class="ap-g"><title>${('0'+k).slice(-2)}:00 · promedio ${anlN(av,1)} · máximo ${m} aeronaves${R.hN[k]?'':' (fuera de la franja)'}</title>`+
      `<rect x="${x}" y="0" width="${bw}" height="${h}" class="ap-hit"/>`+
      (R.hN[k]?`<rect x="${(x+3).toFixed(1)}" y="${ya.toFixed(1)}" width="${(bw-6).toFixed(1)}" height="${Math.max(0,h-18-ya).toFixed(1)}" rx="3" class="ap-bar"/>`+
      `<line x1="${(x+3).toFixed(1)}" x2="${(x+bw-3).toFixed(1)}" y1="${ym.toFixed(1)}" y2="${ym.toFixed(1)}" class="ap-max"/>`:'')+
      (k%3===0?`<text x="${(x+bw/2).toFixed(1)}" y="${h-4}" class="ap-tx">${('0'+k).slice(-2)}</text>`:'')+'</g>';
  }
  const yl=h-18-(R.capC*.8/mx)*(h-30);
  if(yl>4)s+=`<line x1="0" x2="${w}" y1="${yl.toFixed(1)}" y2="${yl.toFixed(1)}" class="ap-lim"/><text x="${w-4}" y="${(yl-4).toFixed(1)}" class="ap-tx" text-anchor="end">80 % de la capacidad práctica</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" class="anl-sv" role="img" aria-label="Ocupación por hora del día">${s}</svg>`;
}
function anlCalor(R){
  let mx=1;for(let c=0;c<168;c++)if(R.cN[c]){const v=R.cS[c]/R.cN[c];if(v>mx)mx=v;}
  let h='<div class="anl-heat"><span></span>';
  for(let k=0;k<24;k++)h+=`<span class="hh">${k%3===0?('0'+k).slice(-2):''}</span>`;
  for(let d=0;d<7;d++){
    h+=`<span class="hd">${SEM_CORTO[d]}</span>`;
    for(let k=0;k<24;k++){const c=d*24+k;
      if(!R.cN[c]){h+='<i class="vac" title="Sin datos en la franja"></i>';continue;}
      const v=R.cS[c]/R.cN[c],t=v/mx;
      h+=`<i style="--t:${t.toFixed(3)}" title="${SEM_DIAS[d]} ${('0'+k).slice(-2)}:00 · promedio ${anlN(v,1)} · máximo ${R.cMx[c]}"></i>`;}
  }
  return h+'</div><div class="anl-heat-l"><span>menos</span><i></i><span>más aeronaves en tierra</span></div>';
}
function anlTabla(cab,filas,cls){
  return `<div class="anl-tw"><table class="anl-t ${cls||''}"><thead><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f=>`<tr>${f.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const anlBar=(v,mx)=>`<span class="anl-bar"><i style="width:${Math.max(2,Math.round(v/Math.max(1e-9,mx)*100))}%"></i></span>`;
const anlPsn=id=>`<button class="per-pb" data-psn="${esc(id)}">${esc(id)}</button>`;
const anlIr=(i,txt)=>`<button class="anl-ir" data-i="${i}" title="Verlo en la línea del tiempo">${txt}</button>`;
function anlPinta(){
  const out=$('anlOut');if(!out)return;
  const R=ANLR;if(!R){out.innerHTML='';return;}
  const D=R.D,r=anlDias(),ph=R.ph;
  const pct=x=>Math.round(x)+' %';
  const hp=i=>perHora(D,i);
  const kpi=(v,t,cls,sub)=>`<div class="anl-k ${cls||''}"><b>${v}</b><span>${t}</span>${sub?`<small>${sub}</small>`:''}</div>`;
  let h=`<div class="ocu-stamp">${D.dias.length} ${D.dias.length===1?'día':'días'} (${perFecha(D.t0)} a ${perFecha(D.t0+(D.nDias-1)*86400)})${r&&r.pedidos>r.dias?' · <b>se recortó a '+PER_MAX_DIAS+' días</b>':''} · franja <b>${esc(anlFranjaTxt())}</b> · ${anlN(R.nM*ph)} h analizadas · fuente: <b>${rdFuente(D)}</b>${R.vacia?' · <b>ninguna hora cae en la franja; se muestra todo</b>':''}</div>`;
  h+='<div class="anl-kpis">'+
    kpi(R.pico.v,'pico de aeronaves en tierra a la vez','az',anlIr(R.pico.i,hp(R.pico.i)))+
    kpi(anlN(R.prom,1),'promedio en tierra','',pct(R.prom/R.capC*100)+' de la capacidad práctica ('+R.capC+')')+
    kpi(anlN(R.p90),'percentil 90','','el 10 % del tiempo hubo más')+
    kpi(R.vuelos,'vuelos atendidos','',R.llegan+' llegadas · '+R.salen+' salidas')+
    kpi(anlH(R.sobre*ph),'por encima del 80 %',R.sobre?'w':'',pct(R.sobre/R.nM*100)+' del tiempo')+
    kpi(R.sinPsn,'vuelos sin posición',R.sinPsn?'ro':'ve',R.sinPsn?'faltaron puestos '+anlH(R.falta*ph):'todos encontraron puesto')+
    kpi(anlN(R.blk.prom,1),'PSN cerradas por restricción (prom.)','ro','máximo '+R.blk.max.v+' · '+hp(R.blk.max.i))+
    kpi(anlH(R.mant.horas),'horas-PSN en mantenimiento','mt',R.mant.lista.length?R.mant.lista.length+' restricciones · máx. '+R.mant.max.v+' PSN a la vez':'ninguna en el periodo')+
    kpi(R.usadas+' / '+R.aptas,'PSN usadas','',R.nunca.length+' sin usar')+
    kpi(pct(R.contH/Math.max(1e-9,R.contH+R.remH)*100),'del tiempo en contacto','',anlH(R.remH)+' en remotas')+
  '</div>';
  /* conclusiones */
  const cs=[];
  const hMax=[...Array(24).keys()].filter(k=>R.hN[k]).sort((a,b)=>R.hS[b]/R.hN[b]-R.hS[a]/R.hN[a]);
  if(hMax.length){const top=hMax.slice(0,3).map(k=>('0'+k).slice(-2)+':00');const lo=hMax[hMax.length-1];
    cs.push(['ok',`Las horas más cargadas, en promedio, son <b>${top.join(', ')}</b>; la más tranquila, <b>${('0'+lo).slice(-2)}:00</b>. El pico absoluto fue de <b>${R.pico.v} aeronaves</b> el ${hp(R.pico.i)} (${pct(R.pico.v/R.capC*100)} de la capacidad práctica).`]);}
  const dSem=[0,1,2,3,4,5,6].map(d=>{let s=0,c=0;for(let k=0;k<24;k++){s+=R.cS[d*24+k];c+=R.cN[d*24+k];}return{d,v:c?s/c:-1};}).filter(x=>x.v>=0).sort((a,b)=>b.v-a.v);
  if(dSem.length>1)cs.push(['ok',`El día de la semana con más ocupación es el <b>${SEM_DIAS[dSem[0].d]}</b> (${anlN(dSem[0].v,1)} en promedio) y el de menos, el <b>${SEM_DIAS[dSem[dSem.length-1].d]}</b> (${anlN(dSem[dSem.length-1].v,1)}).`]);
  if(R.blkTop.length)cs.push(['w',`Las restricciones entre posiciones dejan fuera de uso <b>${anlN(R.blk.prom,1)} PSN en promedio</b>. La más afectada es la <b>${esc(R.blkTop[0].id)}</b>: cerrada ${anlH(R.blkTop[0].h)} (${pct(R.blkTop[0].pct)} del tiempo)${R.blkTop[0].quien?', sobre todo por la '+esc(R.blkTop[0].quien):''}. La que más cierra a sus vecinas es la <b>${esc((R.causaTop[0]||{}).id||'—')}</b>.`]);
  if(R.mant.lista.length){
    const mt=R.mant,c=mt.comp;
    let t=`Los mantenimientos y restricciones temporales quitaron <b>${anlH(mt.horas)} de posición</b> (${anlN(mt.prom,1)} PSN cerradas en promedio, hasta ${mt.max.v} a la vez). `;
    if(c)t+=`Comparado con el mismo periodo sin ellos: <b>${c.mov} vuelos cambiaron de posición</b> (${c.dir} porque su PSN estaba en mantenimiento), <b>${c.aRem} pasaron de contacto a remota</b> y ${c.sinExtra>0?'<b>'+c.sinExtra+' vuelos más se quedaron sin posición</b>':'ningún vuelo más se quedó sin posición'}.`;
    else t+='(La comparación contra el periodo sin mantenimientos se hace hasta 35 días.)';
    if(mt.choques)t+=` <b>${mt.choques} estancias</b> quedaron sobre una PSN cerrada (vienen así en los datos).`;
    cs.push([c&&c.sinExtra>0?'w':'g',t]);
  }else cs.push(['g','No hay mantenimientos ni restricciones temporales en este periodo. Agrégalos en <b>🔧 Mantenimientos y restricciones temporales</b> para ver cómo afectan.']);
  if(R.sinPsn)cs.push(['w',`<b>${R.sinPsn} vuelos no encontraron posición</b> y la demanda superó la oferta durante ${anlH(R.falta*ph)}: con esta programación la plataforma no alcanza en esas horas.`]);
  h+='<div class="anl-sec"><div class="an-t">Conclusiones</div>'+cs.map(([k,t],j)=>`<div class="an-c ${k==='ok'?'':k}"><i>${j+1}</i><span>${t}</span></div>`).join('')+'</div>';
  /* horarios de máxima ocupación */
  h+=`<div class="anl-sec"><div class="an-t">Horarios de máxima ocupación</div>${anlPerfilSVG(R)}
    <div class="per-leg"><span class="l1">promedio por hora</span><span class="lmx">máximo de esa hora</span></div>
    <div class="anl-2"><div><div class="an-t">Los 10 momentos de mayor ocupación</div>${anlTabla(['#','Cuándo','Aeronaves','% cap.'],R.picos.map((p,j)=>[j+1,anlIr(p.i,hp(p.i)),'<b>'+p.v+'</b>',pct(p.v/R.capC*100)]))}</div>
    <div><div class="an-t">Promedio por día de la semana y hora</div>${anlCalor(R)}</div></div></div>`;
  /* tendencia */
  const gm=Math.max(1,...R.grupos.map(g=>g.max));
  const agrNom={hora:'Hora del día',dia:'Día',semana:'Semana',mes:'Mes'}[ANL.agr];
  h+=`<div class="anl-sec"><div class="an-t">Por ${agrNom.toLowerCase()}</div>${anlTabla([agrNom,'Pico','','Cuándo','Prom.','Llegadas','Salidas','≥80 %','Sin PSN','Cerradas por restr.','Manto. (PSN prom.)'],
    R.grupos.map(g=>[esc(g.nom),'<b>'+g.max+'</b>',anlBar(g.max,gm),anlIr(g.mi,hp(g.mi).replace(/^\S+\s/,'')),anlN(g.suma/g.pasos,1),g.llegan,g.salen,pct(g.sobre/g.pasos*100),g.sin||'—',anlN(g.blk/g.pasos,1),g.mant?anlN(g.mant/g.pasos,1):'—']),'anl-gr')}</div>`;
  /* PSN más ocupadas */
  const pm=Math.max(1,...R.psnTop.map(x=>x.h));
  h+=`<div class="anl-sec"><div class="an-t">Principales PSN ocupadas</div>${anlTabla(['PSN','Horas ocupada','','% del tiempo','Vuelos','Estancia prom.','Aerolínea principal','Cerrada por restr.','En manto.'],
    R.psnTop.map(x=>[anlPsn(x.id),anlH(x.h),anlBar(x.h,pm),pct(x.pct),x.v,perMin(x.dur),esc(x.al),x.blk?anlH(x.blk):'—',x.mant?anlH(x.mant):'—']))}
    ${R.nunca.length?`<small class="lp-note">Sin usar en el periodo (${R.nunca.length}): ${R.nunca.slice(0,50).map(esc).join(', ')}${R.nunca.length>50?'…':''}</small>`:''}</div>`;
  /* afectadas por restricciones */
  const bm=Math.max(1,...R.blkTop.map(x=>x.h));
  h+=`<div class="anl-sec"><div class="anl-2"><div><div class="an-t">PSN más afectadas por restricciones entre posiciones</div>${anlTabla(['PSN','Cerrada','','% del tiempo','La cierra sobre todo'],
    R.blkTop.map(x=>[anlPsn(x.id),anlH(x.h),anlBar(x.h,bm),pct(x.pct),x.quien?anlPsn(x.quien)+' '+anlH(x.qh):'—']))}</div>
    <div><div class="an-t">PSN que más cierran a sus vecinas</div>${anlTabla(['PSN','Horas-PSN que cierra','Horas ocupada'],R.causaTop.map(x=>[anlPsn(x.id),anlH(x.h),anlH(x.occ)]))}</div></div></div>`;
  /* mantenimientos */
  const mt=R.mant;
  h+=`<div class="anl-sec"><div class="an-t">Mantenimientos y restricciones temporales</div>`;
  if(mt.lista.length){
    h+=anlTabla(['Motivo','Efecto','PSN','Cuándo','Horas en la franja'],mt.lista.map(x=>[esc(mantNom(x.r))+(x.r.nota?'<br><small>'+esc(x.r.nota)+'</small>':''),esc(MANT_EF_CORTO[x.r.ef]+(x.r.ef==='maxcat'?' hasta '+x.r.max:'')),x.psn.slice(0,8).map(anlPsn).join(' ')+(x.psn.length>8?' …':''),esc(mantCuando(x.r)),anlH(x.h)]));
    const mm=Math.max(1,...Object.values(mt.porMot));
    h+=`<div class="anl-2"><div><div class="an-t">Horas-PSN por motivo</div>${anlTabla(['Motivo','Horas-PSN',''],Object.entries(mt.porMot).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[esc(k),anlH(v),anlBar(v,mm)]))}</div>
      <div><div class="an-t">PSN más tiempo en mantenimiento</div>${anlTabla(['PSN','Horas','% del tiempo','Horas ocupada'],mt.psn.map(x=>[anlPsn(x.id),anlH(x.h),pct(x.pct),anlH(x.occ)]))}</div></div>`;
    if(mt.comp){const c=mt.comp;
      h+=`<div class="anl-kpis">${kpi(c.mov,'vuelos que cambiaron de PSN','mt',c.dir+' porque su PSN estaba en manto.')}${kpi(c.aRem,'pasaron de contacto a remota',c.aRem?'w':'')}${kpi((c.sinExtra>0?'+':'')+c.sinExtra,'vuelos sin posición de más',c.sinExtra>0?'ro':'ve')}${kpi(c.picoB+' → '+R.pico.v,'pico sin y con mantenimientos')}</div>`;
      if(c.ej.length)h+='<small class="lp-note">Ejemplos: '+c.ej.map(e=>esc(e.v)+' de '+esc(e.de)+' a '+esc(e.a)).join(' · ')+'</small>';}
  }else h+='<small class="lp-note">No hay mantenimientos ni restricciones temporales que toquen este periodo.</small>';
  h+='</div>';
  /* v109: pasajeros y carga por separado */
  {const [P1,C1]=R.sep;const f=(t,a,b)=>[t,a(P1),a(C1)];
   h+=`<div class="anl-sec"><div class="an-t">✈️ Pasajeros y 📦 carga, por separado</div>${anlTabla(['','✈️ Pasajeros','📦 Carga'],[
     f('Vuelos atendidos',x=>'<b>'+x.vuelos+'</b>'),
     f('Llegadas · salidas',x=>x.llegan+' · '+x.salen),
     f('Pico en tierra a la vez',x=>'<b>'+x.max+'</b>'+(x.max?' · '+anlIr(x.i,hp(x.i)):'')),
     f('Promedio en tierra',x=>anlN(x.prom,1)),
     f('Horas en tierra',x=>anlH(x.horas)),
     f('PSN distintas usadas',x=>x.psn),
     f('% del tiempo en contacto',x=>pct(x.cont)),
     f('Vuelos sin posición',x=>x.sin?'<b>'+x.sin+'</b>':'0'),
     f('Horas-PSN que cierra a sus vecinas',x=>anlH(x.cierra)),
     f('Dónde se parquea más',x=>x.zTop.map(esc).join('<br>')||'—')],'anl-sep')}
     <small class="lp-note">Carga son los vuelos marcados como carga (en el banco de pruebas, o la zona «carga» de tus archivos); todo lo demás cuenta como pasajeros.</small></div>`;}
  /* v109: ocupación y restricciones por espigón */
  h+=`<div class="anl-sec"><div class="an-t">Ocupación y restricciones por espigón</div>${anlTabla(['Espigón','PSN','Pico','Cuándo','Prom.','Uso prom.','Horas pasajeros','Horas carga','Cerradas a la vez (máx.)','Cerradas prom.','Horas-PSN cerradas','Libres en el pico','La más cerrada','La cierra sobre todo','Manto.'],
    R.espig.map(z=>['<b>'+esc(z.nom)+'</b>',z.tot,'<b>'+z.max+'</b>',z.max?anlIr(z.i,hp(z.i)):'—',anlN(z.prom,1),pct(z.uso),anlH(z.horasPax),z.horasCarga?anlH(z.horasCarga):'—',
      z.blkMax?'<b>'+z.blkMax+'</b> · '+anlIr(z.blkI,hp(z.blkI)):'0',anlN(z.blkProm,1),anlH(z.blkH),z.libres,
      z.masCerr?anlPsn(z.masCerr)+' '+anlH(z.masCerrH):'—',esc(z.quien||'—'),z.mant?anlH(z.mant):'—']))}
    <small class="lp-note">«Cerradas» son posiciones libres del espigón que no se pueden usar porque una vecina está ocupada. «Libres en el pico» son las que quedaban de verdad disponibles (ni ocupadas ni cerradas) en el momento de más ocupación del espigón. «La cierra sobre todo» dice desde qué espigón vienen los aviones que más le cierran posiciones.</small></div>`;
  h+=gaHangSeccion(D,hp);
  /* tamaños, sectores, aerolíneas */
  h+=`<div class="anl-sec"><div class="anl-2"><div><div class="an-t">Por tamaño de avión</div>${anlTabla(['Tamaño','Pico','Prom.','Aptas','Uso del pico'],
      R.cats.map(c=>['<b>'+c.c+'</b>',c.max,anlN(c.prom,1),c.ap||'—',c.ap?pct(c.max/c.ap*100):'—']))}</div>
    <div><div class="an-t">Por sector</div>${anlTabla(['Sector','PSN','Pico','Prom.','Uso del pico','Manto.'],
      R.zonas.map(z=>[esc(z.nom),z.tot,z.max,anlN(z.prom,1),pct(z.max/z.tot*100),z.mant?anlH(z.mant):'—']))}</div></div>
    <div class="an-t">Aerolíneas</div>${anlTabla(['Aerolínea','Vuelos','Horas en tierra','PSN distintas','% en contacto'],
      R.alTop.map(a=>['<b>'+esc(a.cd)+'</b> '+esc(a.nom||((AL[a.cd]||{}).name||'')),a.vuelos,anlH(a.pasos*ph),a.psn.size,pct(a.cont/Math.max(1,a.pasos)*100)]))}</div>`;
  h+=`<small class="lp-note">Cómo leerlo: «pico» es el máximo de aeronaves en tierra al mismo tiempo dentro de la franja; la capacidad práctica (${R.capC}) son las posiciones que se pueden usar a la vez con aviones tamaño C. «Cerradas por restricción» son PSN libres que no se pueden usar porque una vecina está ocupada. «Horas-PSN» suma las horas de cada posición (2 PSN cerradas 3 h = 6 horas-PSN). ${D.fuente==='propios'?'Los vuelos son los de tus archivos; donde no traen la PSN, se simula con los criterios de asignación.':'Los vuelos salen del banco de pruebas con horarios públicos: sirve para dimensionar y comparar, no para operar.'}</small>`;
  out.innerHTML=h;
  out.querySelectorAll('[data-psn]').forEach(b=>b.onclick=()=>{anlAbrir(false);addSelected(b.dataset.psn);goTo(camBox(boxOf([b.dataset.psn]),160),420);});
  out.querySelectorAll('.anl-ir').forEach(b=>b.onclick=()=>anlALinea(+b.dataset.i));
}
function anlFranjaTxt(){
  const a=ANL.h0||'00:00',b=ANL.h1||'24:00',ds=ANL.ds||'1111111',todo=(perHM(a)%1440)===(perHM(b)%1440);
  return (todo?'todo el día':a+'–'+b)+(ds==='1111111'?'':ds==='1111100'?' · lunes a viernes':ds==='0000011'?' · fines de semana':' · '+PER_DSEM.filter((x,i)=>ds[i]==='1').join(' '));
}
/* ---------- correr ---------- */
function anlCorre(rearma){
  const r=anlDias(),est=$('anlEstado');
  if(!r){toast('Elige las fechas: desde y hasta.',true);return;}
  const firma=[ANL.ini,ANL.fin,PER.fuente,MANT_VER,PERVUE?PERVUE.length:0,GA_CFG.modo,JSON.stringify(gaHangCfg()),PER.fuente==='robot'?SEMR.ver:0].join('|');
  if(rearma||__anlViejo||!ANLD||ANLD.__f!==firma){
    est.textContent='Armando la ocupación de '+r.dias+(r.dias===1?' día':' días')+'…'+(r.dias>31?' (con tres meses puede tardar unos segundos)':'');
    setTimeout(()=>{
      const t=performance.now();
      const rot=PER.fuente!=='banco'?perRotaciones():null,op=rot&&rot.length?{vuelos:rot}:{};
      const D=periodoDatos(r.t0,r.dias,op);
      if(!D){est.textContent='No hay datos para armar el periodo.';return;}
      const B=(mantHay()&&r.dias<=35&&mantSolapa(D.t0,D.t0+D.n*D.paso))?periodoDatos(r.t0,r.dias,Object.assign({},op,{sinMant:true})):null;
      D.__f=firma;D.__B=B;ANLD=D;__anlViejo=false;
      ANLR=anlCalcula(D,B);anlPinta();
      est.textContent='Listo en '+(Math.round(performance.now()-t)/1000).toFixed(1)+' s.';
    },40);
    return;
  }
  ANLR=anlCalcula(ANLD,ANLD.__B);anlPinta();
}
function anlALinea(i){
  /* la línea del tiempo arma el periodo con PER: se le pasan las fechas y la franja del análisis */
  Object.assign(PER,{ini:ANL.ini,fin:ANL.fin,h0:ANL.h0,h1:ANL.h1,ds:ANL.ds});perGuarda();
  try{perSyncUI();}catch(e){}
  PERD=ANLD;anlAbrir(false);perALinea(i);
}
function anlDescarga(){
  const R=ANLR;if(!R)return;
  const q=v=>'"'+String(v).replace(/"/g,'""')+'"',L=[];
  const f=x=>String(Math.round(x*10)/10).replace('.',',');
  L.push(['Análisis técnico de ocupación',ANL.ini+' a '+ANL.fin,anlFranjaTxt()].map(q).join(';'));
  L.push('');L.push(['Grupo','Pico','Cuándo','Promedio','Llegadas','Salidas','% sobre 80','Sin PSN','Cerradas por restricción (prom)','Mantenimiento (PSN prom)'].map(q).join(';'));
  for(const g of R.grupos)L.push([g.nom,g.max,perHora(R.D,g.mi),f(g.suma/g.pasos),g.llegan,g.salen,f(g.sobre/g.pasos*100),g.sin,f(g.blk/g.pasos),f(g.mant/g.pasos)].map(q).join(';'));
  L.push('');L.push(['Hora','Promedio','Máximo'].map(q).join(';'));
  for(let k=0;k<24;k++)if(R.hN[k])L.push([('0'+k).slice(-2)+':00',f(R.hS[k]/R.hN[k]),R.hMx[k]].map(q).join(';'));
  L.push('');L.push(['PSN','Horas ocupada','% del tiempo','Vuelos','Estancia prom (min)','Aerolínea','Horas cerrada por restricción','Horas en mantenimiento'].map(q).join(';'));
  for(const x of R.psnTop)L.push([x.id,f(x.h),f(x.pct),x.v,Math.round(x.dur),x.al,f(x.blk),f(x.mant)].map(q).join(';'));
  L.push('');L.push(['PSN afectada','Horas cerrada','% del tiempo','La cierra'].map(q).join(';'));
  for(const x of R.blkTop)L.push([x.id,f(x.h),f(x.pct),x.quien].map(q).join(';'));
  L.push('');L.push(['Mantenimiento','Efecto','PSN','Cuándo','Horas en la franja','Nota'].map(q).join(';'));
  for(const x of R.mant.lista)L.push([mantNom(x.r),MANT_EF_CORTO[x.r.ef],x.psn.join(' '),mantCuando(x.r),f(x.h),x.r.nota||''].map(q).join(';'));
  const b=new Blob(['\ufeff'+L.join('\r\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='analisis-ocupacion-'+ANL.ini+'-a-'+ANL.fin+'.csv';
  document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
/* ---------- panel ---------- */
function anlSync(){
  const set=(id,v)=>{const e=$(id);if(e)e.value=v;};
  set('anlIni',ANL.ini||'');set('anlFin',ANL.fin||'');set('anlH0',ANL.h0||'00:00');set('anlH1',(ANL.h1==='24:00'||!ANL.h1)?'23:59':ANL.h1);
  document.querySelectorAll('#anlRap button').forEach(b=>b.classList.toggle('on',b.dataset.r===ANL.rap));
  document.querySelectorAll('#anlFranja button').forEach(b=>b.classList.toggle('on',b.dataset.a===(ANL.h0||'00:00')&&b.dataset.b===(ANL.h1||'24:00')));
  const ds=ANL.ds||'1111111';document.querySelectorAll('#anlDsem button').forEach((b,i)=>b.classList.toggle('on',ds[i]==='1'));
  document.querySelectorAll('#anlAgr button').forEach(b=>b.classList.toggle('on',b.dataset.g===ANL.agr));
  document.querySelectorAll('#anlFuente button').forEach(b=>b.classList.toggle('on',b.dataset.f===(PER.fuente==='banco'?'banco':'archivo')));
  try{gaModosPinta();}catch(e){}
  const fa=document.querySelector('#anlFuente [data-f="archivo"]');if(fa)fa.disabled=!(PERVUE&&PERVUE.length);
}
function anlAbrir(on){
  const p=$('anlPanel');if(!p)return;
  if(on&&PAGINA&&PAGINA!=='ocu'&&PAGINA!=='linea'){irPagina('ocu','analisis');return;}
  p.classList.toggle('open',on);document.body.classList.toggle('anl-on',on);
  if(on){anlSync();if(!ANLR||__anlViejo)anlCorre();}
}
{
  const p=$('anlPanel');
  if(p){
    $('anlX').onclick=()=>anlAbrir(false);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&p.classList.contains('open'))anlAbrir(false);});
    $('anlRap').innerHTML=ANL_RAP.map(([k,t])=>`<button data-r="${k}">${t}</button>`).join('');
    $('anlFranja').innerHTML=PER_FRANJAS.map(([a,b,t])=>`<button data-a="${a}" data-b="${b}">${t}</button>`).join('');
    $('anlDsem').innerHTML=PER_DSEM.map((d,i)=>`<button title="${SEM_DIAS[i]}">${d}</button>`).join('');
    const re=()=>{anlGuarda();anlSync();if(ANLD)anlCorre();};
    document.querySelectorAll('#anlRap button').forEach(b=>b.onclick=()=>{ANL.rap=b.dataset.r;anlRapido(ANL.rap);anlGuarda();anlSync();anlCorre();});
    $('anlIni').onchange=()=>{ANL.ini=$('anlIni').value;ANL.rap='';anlGuarda();anlSync();};
    $('anlFin').onchange=()=>{ANL.fin=$('anlFin').value;ANL.rap='';anlGuarda();anlSync();};
    $('anlH0').onchange=()=>{ANL.h0=$('anlH0').value||'00:00';re();};
    $('anlH1').onchange=()=>{const v=$('anlH1').value;ANL.h1=(!v||v==='23:59'||v==='00:00')?'24:00':v;re();};
    document.querySelectorAll('#anlFranja button').forEach(b=>b.onclick=()=>{ANL.h0=b.dataset.a;ANL.h1=b.dataset.b;re();});
    document.querySelectorAll('#anlDsem button').forEach((b,i)=>b.onclick=()=>{const d=(ANL.ds||'1111111').split('');d[i]=d[i]==='1'?'0':'1';if(!d.includes('1')){toast('Deja al menos un día.',true);return;}ANL.ds=d.join('');re();});
    document.querySelectorAll('#anlAgr button').forEach(b=>b.onclick=()=>{ANL.agr=b.dataset.g;re();});
    document.querySelectorAll('#anlFuente button').forEach(b=>b.onclick=()=>{PER.fuente=b.dataset.f==='banco'?'banco':'archivo';perGuarda();try{perSyncUI();}catch(e){}anlSync();anlCorre(true);});
    $('anlRun').onclick=()=>anlCorre(true);
    $('anlCsv').onclick=anlDescarga;
    $('anlMant').onclick=()=>{anlAbrir(false);const id=PAGINA==='linea'?'mantL':'mantO';if(PAGINA==='linea')openLinPanel(true);else openOcuPanel(true);const d=$(id);if(d){d.open=true;mantRender();d.scrollIntoView({block:'start'});}};
  }
  /* botones para abrirlo: en Ocupación, en la Línea del tiempo y en el menú de secciones */
  const btn=(host,ref)=>{if(!host)return;const d=document.createElement('div');d.className='lp-actions ocu-act anl-abre';d.innerHTML='<button>📊 Abrir el análisis técnico completo</button>';d.firstChild.onclick=()=>anlAbrir(true);ref?host.insertBefore(d,ref):host.append(d);};
  btn($('ocuPanel')&&$('ocuPanel').querySelector('.lp-body'),$('mantO'));
  const lb=$('linPanel')&&$('linPanel').querySelector('.lp-body');btn(lb,$('mantL'));
  const ml=$('modoLista');
  if(ml){const b=document.createElement('button');b.dataset.m='anl';b.title='Análisis técnico de la ocupación';b.setAttribute('role','menuitem');b.innerHTML='📊<span class="mlbl"> Análisis técnico</span>';
    b.onclick=e=>{e.stopPropagation();$('modoRow').classList.remove('abierto');anlAbrir(true);};
    const ref=ml.querySelector('[data-m="edit"]');ml.insertBefore(b,ref);}
  /* el menú principal y las otras secciones llegan con #analisis */
  if(PAGINA==='ocu'&&/dias/.test(location.hash))setTimeout(()=>{anlAbrir(true);$('anlComp').open=true;try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}},900);
  if(PAGINA==='ocu'&&/analisis/.test(location.hash))setTimeout(()=>{anlAbrir(true);try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}},500);
}
/* el análisis del periodo (Ocupación) también cuenta los mantenimientos */
{
  const _rp=renderPeriodo;
  renderPeriodo=function(){
    _rp();
    try{
      if(!PERD||!PERA||!mantHay())return;
      const MR=mantResumen(PERD,PERA.M);if(!MR.total)return;
      const ph=PERD.paso/3600,top=[...MR.porPsn.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6);
      let mx=0;for(let i=0;i<PERD.n;i++)if(PERA.M[i]&&MR.cnt[i]>mx)mx=MR.cnt[i];
      const t=`Mantenimientos y restricciones temporales: <b>${anlH(MR.total*ph)} de posición fuera de servicio</b> en la franja, hasta <b>${mx} PSN a la vez</b>. Las más afectadas: ${top.map(([id,s])=>'<b>'+esc(id)+'</b> '+anlH(s*ph)).join(', ')}. Ya están descontadas al asignar, así que el pico y los vuelos sin posición de arriba las tienen en cuenta.`;
      $('perConc').insertAdjacentHTML('beforeend',`<div class="an-c w"><i>🔧</i><span>${t}</span></div>`);
    }catch(e){}
  };
}
