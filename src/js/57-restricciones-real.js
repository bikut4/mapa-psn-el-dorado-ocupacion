/* ===================== v186: RESTRICCIONES SOBRE EL MAPA REAL =====================
   Lo que se hizo para la Simulación 3D, puesto a explicar las restricciones:
   - el piso es la foto aérea limpia (10c) y la página arranca ahí (se recuerda en psn_v186_restr; «Mapa real / Esquema» cambia);
   - cada PSN elegida lleva su avión 3D (52b3) en su tamaño y con la rueda de nariz en el martillo pintado (48b9);
   - en cada vecina afectada va la silueta del avión que NO puede entrar (rojo) o del mayor que sí puede (naranja), también en su sitio
     y en su tamaño, para que se vea por qué;
   - `mide(a,ma,b,mb)` da los metros que quedarían entre los dos.  Es una medida sobre la foto, no la norma: la regla que manda es la
     de la tabla.
   En el esquema todo sigue con los iconos de siempre; la distancia se muestra igual en la hoja y en la tarjeta. */
if(PAGINA==='restr')window.__rst=(function(){
  const MT=window.__mart,AV=window.__avv,NSV='http://www.w3.org/2000/svg',rad=Math.PI/180,n1=x=>x.toFixed(1).replace('.',',');
  /* avión de muestra de cada tamaño cuando no se eligió modelo: el primero de la lista que esa PSN admite */
  const MUE={B:['ER4','EM2','BE1','C90'],C:['321','7M8','320','733','E90','AT7'],D:['763','752','762'],E:['77W','359','744','789','333','788','332'],F:['388','74H','74N']};
  /* `veta`: grupos o modelos que no pueden entrar por otra ocupada */
  function muestra(id,cat,veta){const G=P[id].groups||[],no=new Set(veta||[]);
    const ok=m=>{const g=modelGroups[m];return g&&g.some(x=>G.includes(x)&&x[0]===cat&&!no.has(x))&&!no.has(m)&&!physBanned(id,m);};
    return(MUE[cat]||[]).find(ok)||(DATA.models[G.find(g=>g[0]===cat&&!no.has(g))]||[]).find(ok)||null;}
  function deSel(id){const c=catAsumida(id);return state.model&&!state.scenarioAssign[id]&&fits(id)?state.model:muestra(id,c);}
  /* avión con el que se explica la restricción de una vecina: el que no puede entrar o el mayor que sí */
  function deVec(id,info){
    const bl=info.kind==='blocked';let cat=P[id].max,veta=[];
    if(!bl)for(const r of info.reasons){let m=/M[aá]ximo Cat\. ([B-F])/.exec(r.head);if(m&&m[1]<cat)cat=m[1];
      if(r.no)veta.push(...r.no);m=/^(?:Restringida|Prohibido)\s*\(?([^)]+)/.exec(r.head);if(m)veta.push(...m[1].split(/,\s*/));}
    if(bl&&state.model&&fits(id))return state.model;
    for(const c of CATS.slice().reverse()){if(c>cat)continue;const m=muestra(id,c,veta);if(m)return m;}
    return null;}
  /* dónde queda en metros, aunque se esté viendo el esquema */
  function lugar(id,mod){const q=MT.dim(mod,null),g=window.__geoOn;let s;
    if(g)s=AV.sitio(id,mod);
    else{const p=GEO.pos[id];if(!p)return null;const M=MT.MART[id];
      if(OBRA.NUE[id]||M){window.__geoOn=true;try{s=AV.sitio(id,mod);}finally{window.__geoOn=g;}}else s={x:p.x,y:p.y,g:p.rot||0};}
    return{x:s.x/SC,y:s.y/SC,h:(s.g-90)*rad,q};}
  const MEM=new Map();
  function mide(a,ma,b,mb){const k=[a,ma,b,mb].join('|');if(MEM.has(k))return MEM.get(k);let r=null;
    if(ma&&mb&&!/^G/.test(a)&&!/^G/.test(b)&&!avDe(ma,null).apr&&!avDe(mb,null).apr){const A=lugar(a,ma),B=lugar(b,mb);if(A&&B)r=MT.sepa(MT.cuerpo(A.q,A.x,A.y,A.h),MT.cuerpo(B.q,B.x,B.y,B.h));}
    MEM.set(k,r);return r;}
  /* de todas las que la afectan, la que queda más cerca */
  function cerca(id,info){const mb=deVec(id,info);let r=null;if(!mb)return null;
    for(const s of new Set(info.reasons.filter(x=>!x.isMove).map(x=>x.source))){if(!P[s])continue;const ma=deSel(s),d=mide(s,ma,id,mb);if(d!=null&&(!r||d<r.d))r={d,s,ma,mb};}
    return r;}
  function frase(id,info){const r=cerca(id,info);if(!r)return'';const a=nomAvion(r.ma),b=nomAvion(r.mb);
    if(info.kind==='blocked')return r.d<=.3?`Un ${b} aquí se tocaría con el ${a} de la ${r.s}.`:
      r.d<7.5?`Un ${b} aquí quedaría a solo ${n1(r.d)} m del ${a} de la ${r.s}.`:`Parqueados no se tocan (quedarían a ${Math.round(r.d)} m), pero la tabla la cierra.`;
    return`Con un ${b} aquí quedarían ${r.d<=.3?'tocándose':n1(r.d)+' m'} hasta el ${a} de la ${r.s}.`;}

  /* ---------- dibujo ---------- */
  /* silueta teñida, sacada de la misma imagen del avión 3D: así coincide punto por punto */
  const TIN=new Map(),COL={sel:['#16a34a',1,5],ojo:['#eab308',1,5],mal:['#dc2626',.45,2],lim:['#ea580c',.42,2],mno:['#dc2626',.4,2.4],mov:['#7c3aed',.42,2.4]};
  function tinte(I,k){const n=I.u+k;let t=TIN.get(n);if(t)return t.u?t:null;TIN.set(n,t={});
    const im=new Image();im.onload=()=>{const [col,op,bor]=COL[k],T=Math.min(im.width,k==='sel'||k==='ojo'?700:460),mk=()=>{const c=document.createElement('canvas');c.width=c.height=T;return[c,c.getContext('2d')];};
      const [a,x]=mk();x.drawImage(im,0,0,T,T);const d=x.getImageData(0,0,T,T),q=d.data,v=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)); /* sin la sombra */
      for(let i=0;i<q.length;i+=4){q[i]=v[0];q[i+1]=v[1];q[i+2]=v[2];q[i+3]=q[i+3]>165?255:0;}x.putImageData(d,0,0);
      const [b,y]=mk(),w=Math.max(1,bor*T/700);for(let g=0;g<16;g++)y.drawImage(a,Math.cos(g*Math.PI/8)*w,Math.sin(g*Math.PI/8)*w);
      if(op<1){y.globalCompositeOperation='destination-out';y.globalAlpha=1-op;y.drawImage(a,0,0);}
      b.toBlob(z=>{if(z){t.u=URL.createObjectURL(z);fir='';pinta();}},'image/png');};im.onerror=()=>{TIN.delete(n);};im.src=I.u;return null;}
  const el=(t,a,p)=>{const e=document.createElementNS(NSV,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.append(e);return e;};
  const via=el('g',{id:'g-rsm'}),capa=el('g',{id:'g-rst'}),rot=el('g',{id:'g-rsr'});nodesG.before(via,capa);nodesG.after(rot);
  let ROT=[],fir='';
  function pinta(){
    const on=!!window.__geoOn;document.body.classList.toggle('rst',on);document.body.classList.toggle('conav',on);
    via.style.display=capa.style.display=rot.style.display=on?'':'none';if(!on){fir='';return;}
    for(const id in nodes){const h=nodes[id].g.querySelector('.hit');if(h)h.setAttribute('r',19*SC);const t=nodes[id].lb;t.setAttribute('y',6);}
    const af=computeAllAffected(),D=[];
    /* las cinco E15 comparten el sitio y en el mapa hay una sola: con una elegida, esa es la que se dibuja;
       si la vecina cierra solo algunas, un único aviso dice cuáles */
    const e15=E15V.some(v=>state.selected.includes(v)),fuera=id=>{const n=nodes[/^E15/.test(id)?'E15':id];return!L[id]||!n||n.g.style.display==='none';},e15n=[];
    const MG=MOVG.estado(af);
    for(const [id,i] of af){if(fuera(id))continue;
      if(/^E15/.test(id)){if(e15)continue;if(id!=='E15'){if(!af.has('E15')&&!i.reasons.every(r=>r.isMove))e15n.push([id,i]);continue;}}
      const mov=i.reasons.every(r=>r.isMove),mg=mov&&MG.get(id),m=mov?(mg?muestra(id,P[id].max):null):deVec(id,i),r=mov?null:cerca(id,i),k=mov?(mg&&mg.no?'mno':'mov'):i.kind==='blocked'?'mal':'lim';
      D.push({id,k,m,txt:id+(k==='mal'||k==='mno'?' ✕':k==='lim'?' ⚠':' ⇄'),det:mov?(mg?MOVG.frase(mg,id):i.kind==='blocked'?'no se puede mover':'movimiento con límite'):k==='lim'?(m?'hasta '+nomAvion(m):''):r?(r.d<=.3?'se tocan':'a '+(r.d<10?n1(r.d):Math.round(r.d))+' m'):''});}
    if(e15n.length){const c=e15n.filter(x=>x[1].kind==='blocked').map(x=>x[0]),l=e15n.filter(x=>x[1].kind!=='blocked').map(x=>x[0]),m=deVec(...e15n[0]);
      D.push({id:e15n[0][0],k:'lim',m,txt:'E15 ⚠',det:[c.length&&'sin usar '+c.map(v=>v.slice(3)).join(', '),l.length&&'con límite '+l.map(v=>v.slice(3)).join(', ')].filter(Boolean).join(' · ')});}
    const W=getSelectedRestrictionMap();
    for(const id of state.selected){if(fuera(id))continue;const m=deSel(id);D.push({id,k:state.selected.length>1&&W.has(id)?'ojo':'sel',m,txt:id,det:(m?nomAvion(m):'')+(state.model||state.cat||state.scenarioAssign[id]?'':' (el mayor)')});}
    const L0=D.map(o=>{const I=o.m?AV.imagen('',o.m,false):null;o.I=I;o.T=I&&tinte(I,o.k);return[o.id,o.k,o.m,o.txt,o.det,I&&I.u,o.T&&o.T.u].join();}).join('|');
    if(L0===fir)return rotula();fir=L0;const VI=MOVG.dibuja(via,af);capa.replaceChildren();rot.replaceChildren();ROT=[];
    for(const o of D){const s=o.m?AV.sitio(o.id,o.m):{x:L[o.id].x,y:L[o.id].y,g:L[o.id].rot||0},g=el('g',{class:'rs rs-'+o.k,transform:`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.g.toFixed(1)})`},capa);
      let la=20*SC;
      if(o.m){const v=avDe(o.m,null),d=v.d;la=d.l*SC/2;
        if(o.T){const w=o.I.lado*SC,p={x:-w/2,y:-w/2,width:w,height:w};el('image',{href:o.T.u,...p},g);if(o.k==='sel'||o.k==='ojo')el('image',{href:o.I.u,...p},g);}
        else el('path',{class:'rs-f',d:trazo(v)},g).setAttribute('transform','scale('+SC+')');} /* mientras carga, o sin WebGL 2 */
      const r=el('g',{class:'rsr rsr-'+o.k},rot),c=el('rect',{rx:6},r),t=el('text',{y:4},r);ROT.push({o,s,la,r,c,t});}
    for(const v of VI){const r=el('g',{class:'rsr rsr-'+v.k},rot),c=el('rect',{rx:6},r),t=el('text',{y:4},r);ROT.push({o:{k:v.k,txt:v.txt,det:vw()<700?'':v.det,via:1},s:{x:v.x,y:v.y,g:180},la:26*SC*.5,r,c,t});}
    rotula();}
  /* contorno del avión visto desde arriba, en metros */
  const TRZ=new Map();function trazo(v){let t=TRZ.get(v.k);if(!t){const d=v.d;t=avAla(d)+avEstab(d)+avFus(d)+avParts(d).map(([x,y,w,h])=>'M'+(x-w/2)+' '+y+'h'+w+'v'+h+'h'+-w+'Z').join('');TRZ.set(v.k,t);}return t;}
  /* rótulos de tamaño fijo en pantalla; si dos se montan, el segundo se corre por el eje de su avión */
  function rotula(){const k=cam.k,s=1/k,puestos=[];
    for(const e of ROT.slice().sort((a,b)=>(b.o.k==='sel')-(a.o.k==='sel'))){const o=e.o,tx=k>(o.k==='mov'||o.k==='mno'?.75:.3)&&o.det?o.txt+' · '+o.det:o.txt;if(e.tx!==tx){e.tx=tx;e.t.textContent=tx;e.an=tx.length*6.7+14;e.c.setAttribute('width',e.an);e.c.setAttribute('height',20);e.c.setAttribute('x',-e.an/2);e.c.setAttribute('y',-10);}
      const a=e.s.g*rad,sg=!o.via&&(o.k==='sel'||o.k==='ojo')?-1:1,vx=Math.sin(a)*sg,vy=-Math.cos(a)*sg; /* la elegida lo lleva detrás de la cola; las vecinas, delante de la nariz */
      let x,y;for(let i=0;i<9;i++){const q=(e.la+(Math.abs(vx)*e.an/2+Math.abs(vy)*10+4+i*13)*s);x=e.s.x+vx*q;y=e.s.y+vy*q;if(o.via&&Math.abs(e.s.x-cam.cx)*k<vw()/2+30){const h=(vw()/2-e.an/2-6)*s;x=Math.max(cam.cx-h,Math.min(cam.cx+h,x));}
        if(!puestos.some(p=>Math.abs(p.x-x)*k<(p.an+e.an)/2+3&&Math.abs(p.y-y)*k<23))break;}
      puestos.push({x,y,an:e.an});e.r.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(4)})`);}}
  let kv=0;const _gc=window.__geoCam;window.__geoCam=function(){_gc();if(window.__gesto&&window.__gesto())return;if(Math.abs(cam.k-kv)>1e-4){kv=cam.k;if(window.__geoOn)rotula();}};
  AV.alListo(()=>{if(window.__geoOn)pinta();});
  const _rm=renderMap;renderMap=function(){_rm();try{pinta();}catch(e){console.warn('restricciones:',e);}};
  /* al elegir una PSN desde lejos, el mapa se acerca hasta que se vean ella y sus vecinas */
  let antes='';const _r=render;render=function(){_r();const s=state.selected.join();if(s!==antes){antes=s;if(window.__geoOn&&state.selected.length===1)setTimeout(()=>{if(state.selected.length===1&&(cam.k*35*SC<44||!seVe(state.selected[0])))goTo(vista(),420);},30);}};
  /* ¿el avión elegido queda a la vista, fuera de la tarjeta y de la hoja? */
  function seVe(id){const p=L[id];if(!p)return true;const x=(p.x-cam.cx)*cam.k+vw()/2,y=(p.y-cam.cy)*cam.k+vh()/2,m=40;if(x<m||y<m||x>vw()-m||y>vh()-m)return false;
    return !['psnPop','sheet'].some(i=>{const e=$(i);if(!e||(i==='psnPop'&&!e.classList.contains('pp-hoja')))return false;const r=e.getBoundingClientRect();return r.height>0&&x>r.left-m&&x<r.right+m&&y>r.top-m&&y<r.bottom+m;});}
  /* teléfono de lado: al cerrar la tarjeta vuelven los botones de la derecha y el mapa se corre para no quedar debajo */
  const _hp=hidePop;hidePop=function(m){const l=m&&$('psnPop').classList.contains('pp-hoja')&&innerWidth>innerHeight&&innerHeight<=500;_hp(m);if(l&&window.__geoOn&&state.selected.length===1)goTo(vista(),320);};
  function vista(){const ids=[...state.selected,...computeAllAffected().keys()].filter(i=>L[i]),b=boxOf(state.selected);for(const i of ids){b.x1=Math.min(b.x1,L[i].x-60);b.x2=Math.max(b.x2,L[i].x+60);b.y1=Math.min(b.y1,L[i].y-60);b.y2=Math.max(b.y2,L[i].y+60);}
    if(MOVG.hayG()){b.x1=Math.min(b.x1,1190);b.x2=Math.max(b.x2,1960);b.y2=Math.max(b.y2,1110);} /* las G: que se vean las dos salidas */
    const p=$('psnPop');
    if(p&&!p.hidden&&p.offsetHeight&&p.classList.contains('pp-hoja')){ /* teléfono y tablet: se acomoda en lo que la tarjeta deja libre */
      const W=vw(),H=vh(),r=p.getBoundingClientRect(),ley=$('leyBar'),lado=W>H,top=(ley&&!ley.hidden?ley.getBoundingClientRect().bottom:60)+26,x0=lado?r.right+8:8,x1=W-8,y1=lado?H-70:r.top-(MOVG.hayG()?96:34);
      if(x1-x0>120&&y1-top>90){const k=Math.max(.12,Math.min(1.6,(x1-x0)/(b.x2-b.x1+140),(y1-top)/(b.y2-b.y1+140)));return{cx:(b.x1+b.x2)/2+(W/2-(x0+x1)/2)/k,cy:(b.y1+b.y2)/2+(H/2-(top+y1)/2)/k,k};}}
    const t=camBox(b,70);t.k=Math.min(t.k,1.6);return t;}

  /* ---------- la distancia en la hoja ---------- */
  const _rr=renderRes;renderRes=function(){_rr();if(!state.psn)return;const af=computeAllAffected();
    document.querySelectorAll('#p-res .aff-card[data-t]').forEach(c=>{const i=af.get(c.dataset.t),t=i&&frase(c.dataset.t,i),q=c.querySelector('.aff-txt');if(t&&q&&!q.querySelector('.rs-m')){const e=document.createElement('small');e.className='rs-m';e.textContent='📏 '+t;q.append(e);}});
    const box=$('p-res');if(af.size&&!box.querySelector('.rs-nota'))box.insertAdjacentHTML('beforeend','<p class="rs-nota">📏 Medido sobre la foto aérea de 2025, con cada avión en el punto de parada pintado y su tamaño real. Sirve para entender la regla; la que manda es la tabla de restricciones.</p>');};
  /* v188: los aviones de muestra se preparan apenas abre, para que el primero que se elija ya salga completo */
  setTimeout(()=>{if(window.__geoOn)for(const m of ['321','77W','763','ER4','388'])AV.imagen('',m,false);},1800);
  function inicio(){pinta();if(window.__geoOn)AV.encuadra();renderRes();}
  return{inicio,pinta,mide,cerca,frase,deSel,deVec,vista};
})();
