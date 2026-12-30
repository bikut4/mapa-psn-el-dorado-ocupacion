/* v177: la ruta en 3D. Una persona la camina dentro del modelo de la terminal (terminal/interior.html, el mismo de «Interior de la terminal»)
   y aquí se dice qué hacer en cada punto. El modelo solo se baja cuando lo piden. A él va la ruta, nunca de dónde salió el punto de partida. */
const REAL=1.099; /* metros de verdad por metro del plano */
/* de los puntos de la ruta a indicaciones: [{s, k, tx, su, pa}]. s = metros del plano desde el comienzo */
function indica(R){
  if(R.ind)return R.ind;const Q=R.pts,C=[0];for(let i=1;i<Q.length;i++)C.push(C[i-1]+(Q[i-1].salto?0:Math.hypot(Q[i].x-Q[i-1].x,Q[i].z-Q[i-1].z)/10));
  const T=C[C.length-1],F=R.F,en=s=>{let i=1;while(i<Q.length-1&&C[i]<s)i++;const l=C[i]-C[i-1],k=l>0?Math.max(0,Math.min(1,(s-C[i-1])/l)):1;return {x:Q[i-1].x+(Q[i].x-Q[i-1].x)*k,z:Q[i-1].z+(Q[i].z-Q[i-1].z)*k,y:Q[i-1].y+(Q[i].y-Q[i-1].y)*k};};
  /* el sitio con nombre más cercano, para decir «junto a…» */
  const LU=[...PL.tiendas.map(t=>[t[0],t[2],t[3],t[4]]),...PL.banos.map(b=>['los baños',b[0],b[1],b[2]]),...PL.sitios.filter(g=>g[0]==='Servicios').flatMap(g=>g[1].filter(q=>/información|oratorio|capilla|cajeros/i.test(q[0])).map(q=>[/inform/i.test(q[0])?'el punto de información':/cajeros/i.test(q[0])?'los cajeros':/orat/i.test(q[0])?'el oratorio':'la capilla',q[1],q[2],q[3]]))];
  const junto=(p,r=95)=>{let m=null;for(const t of LU)if(Math.abs(t[3]-p.y)<2){const d=Math.hypot(t[1]-p.x,t[2]-p.z);if(d<r&&(!m||d<m.d))m={d,n:t[0]};}return m?m.n:'';};
  const M=[],fijo=[];/* tramos donde no se buscan giros: escaleras y saltos */
  const pon=(s,k,tx,su='',pa=0,co='')=>M.push({s,k,tx,su,pa,co:co||tx});
  for(const p of R.P){const a=C[p.a],b=C[p.b],c=p.ic;
    if(c==='↗️'){const sube=/^Sube/.test(p.tx);pon(a,sube?'sube':'baja',p.tx,'La escalera está justo adelante');fijo.push([a-1.5,b+1]);}
    else if(c==='🛗'){pon(b,'asc',p.tx,'Al salir, sigue la línea',3);fijo.push([b-1,b+1]);}
    else if(c==='🚌'){pon(b,'bus',p.tx,'Pasa cada 15 minutos, de 5:00 a. m. a 11:00 p. m.',4);fijo.push([b-1,b+1]);}
    else if(c==='🎫')pon(b,'pase',p.tx,p.su||'Ten el código a la vista',2.5);
    else if(c==='🛄')pon(b,'rayos',p.tx,'Pon tus cosas en la banda. Saca líquidos y computador si te lo piden',3.5);
    else if(c==='🛂')pon(b,'migra',p.tx,S.bio?'Mira a la cámara del módulo':'Muestra el pasaporte o la cédula y el pasabordo',3.5);
    else if(c==='🧳')pon(b,'maleta',p.tx,'Pide que te confirmen la sala',3.5);
    else if(c==='☕'||c==='🚻')pon(b,c==='☕'?'come':'bano',(c==='☕'?'Parada a comer: ':'Parada: ')+p.tx,'Después sigue la línea',3);
  }
  /* giros: hacia dónde se venía contra hacia dónde se sigue */
  const V=4,G=[];const libre=s=>!fijo.some(f=>s>f[0]-1&&s<f[1]+1);
  for(let s=2.5;s<T-3;s+=.5){if(!libre(s))continue;const a=en(Math.max(0,s-V)),b=en(s),c=en(Math.min(T,s+V));if(fijo.some(f=>f[1]>s-V&&f[0]<s||f[0]<s+V&&f[1]>s)&&Math.abs(a.y-c.y)>1)continue;if(Math.hypot(b.x-a.x,b.z-a.z)>V*12||Math.hypot(c.x-b.x,c.z-b.z)>V*12)continue;
    const g=Math.atan2((b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x),(b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z))*180/Math.PI;if(Math.abs(g)>=38)G.push({s,g,p:b});}
  let L=[];for(const q of G.sort((a,b)=>Math.abs(b.g)-Math.abs(a.g)))if(!L.some(r=>Math.abs(r.s-q.s)<6))L.push(q);L.sort((a,b)=>a.s-b.s);
  /* un quiebre y su contrario, seguidos, no son un giro: es esquivar algo */
  for(let i=0;i<L.length-1;i++)if(L[i+1].s-L[i].s<9&&L[i].g*L[i+1].g<0&&Math.abs(L[i].g+L[i+1].g)<30){L.splice(i,2);i--;}
  for(const q of L){if(M.some(m=>Math.abs(m.s-q.s)<2.5))continue;const de=q.g>0?'derecha':'izquierda',n=junto(q.p),f=Math.abs(q.g);pon(q.s,f>135?'vuelta':f<58?(q.g>0?'medDer':'medIzq'):q.g>0?'der':'izq',f>135?'Devuélvete':f<58?`Sigue hacia la ${de}`:`Gira a la ${de}`,n?(n.startsWith('l')||n.startsWith('el ')?'Junto a ':'Junto a ')+n:'');}
  M.sort((a,b)=>a.s-b.s);
  /* un giro sin nada cerca con nombre se explica por lo que viene */
  M.forEach((m,i)=>{if(m.su||!/der|izq|vuelta/i.test(m.k))return;const n=M.slice(i+1).find(q=>!/der|izq|vuelta/i.test(q.k)),d=(n?n.s:T)-m.s;if(d<90)m.su='Hacia '+(n?{sube:'la escalera',baja:'la escalera',asc:'el ascensor',bus:'el paradero del bus',pase:'el lector de pasabordos',rayos:'el control de seguridad',migra:'migración',maleta:'el mostrador',come:'tu parada',bano:'los baños'}[n.k]:F.s?'la sala '+F.s.k:'la zona de '+ZT[F.ctl]);});
  const pl=S.ini==='puerta'&&PL.entradas.find(e=>e[0]===S.pta),p0=junto(en(Math.min(T,14)));
  let t0='Empieza a caminar',k0='recto';if(pl){const n='Puerta '+pl[0].split(':')[1];if(R.entra)t0='Entra por la '+n;
    else{/* ya está en el andén del bus: el lado se dice de espaldas a la puerta */const e=iniDe().e,b=en(Math.min(T,9)),ux=pl[2]-e.x,uz=pl[3]-e.z,g=ux*(b.z-pl[3])-uz*(b.x-pl[2]);t0=`No entres por la ${n}: ve por el andén, con la puerta a tu espalda, hacia la ${g>0?'derecha':'izquierda'}`;k0=g>0?'der':'izq';}}
  M.unshift({s:0,k:k0,tx:t0,su:p0&&R.entra?`Ve hacia ${p0}`:'Sigue la línea del piso',pa:2});
  M.push({s:T,k:'fin',tx:F.s?`Llegaste a la sala ${F.s.k}`:`Llegaste a la zona de ${ZT[F.ctl]}`,su:F.s?'Confirma en la pantalla de la sala que sea tu vuelo':'Busca tu sala en las pantallas y sigue los letreros',pa:0});
  return R.ind={M,C,T,en};}
/* las indicaciones de un tramo caminando, para la lista de pasos */
function enPalabras(R,p){const I=indica(R),a=I.C[p.a],b=I.C[p.b],L=I.M.filter(m=>/der|izq|vuelta/i.test(m.k)&&m.s>a+.5&&m.s<b-.5);if(!L.length)return p.a===0?`${I.M[0].tx}. Camina ${mts(b-a)}`:`Sigue derecho ${mts(b-a)}`;let s=a,h='';
  if(p.a===0&&/Puerta/.test(I.M[0].tx))h=I.M[0].tx+'. ';
  L.forEach((m,i)=>{h+=(i?', camina ':'Camina ')+mts(m.s-s)+' y '+m.tx[0].toLowerCase()+m.tx.slice(1)+(/^Junto/.test(m.su)?' '+m.su[0].toLowerCase()+m.su.slice(1):'');s=m.s;});return h+(b-s>5?`. Sigue ${mts(b-s)} más`:'');}
const mts=m=>{const r=m*REAL;return (r<15?Math.max(1,Math.round(r)):Math.round(r/5)*5)+' m';};

const TRES=(function(){
  const c=document.createElement('section');c.id='tres';c.hidden=true;c.setAttribute('role','dialog');c.setAttribute('aria-modal','true');c.setAttribute('aria-label','Recorrido de la ruta en 3D');
  const F={recto:'M12 21V5M6 11l6-6 6 6',der:'M6 21v-8a4 4 0 0 1 4-4h9M14 4l5 5-5 5',izq:'M18 21v-8a4 4 0 0 0-4-4H5M10 4L5 9l5 5',medDer:'M8 21v-6l8-8M9 6h8v8',medIzq:'M16 21v-6L8 7M15 6H7v8',vuelta:'M17 21V10a5 5 0 0 0-10 0v8M3 14l4 4 4-4',sube:'M3 20h5v-5h5v-5h5V5M13 5h5v5',baja:'M3 5h5v5h5v5h5v5M18 15v5h-5'},
    E={asc:'🛗',bus:'🚌',pase:'🎫',rayos:'🛄',migra:'🛂',maleta:'🧳',come:'☕',bano:'🚻',fin:'🏁'},ico=k=>F[k]?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${F[k]}"/></svg>`:`<span aria-hidden="true">${E[k]}</span>`;
  c.innerHTML=`<div class="t3m"></div><div class="t3c"><div class="t3i"></div><div class="t3t" aria-live="polite"><b></b><small></small><em></em></div><button type="button" data-t="x" aria-label="Cerrar el recorrido">✕</button></div>
   <div class="t3e" role="status"><p></p><button type="button" class="btn" data-t="x">Volver al mapa</button></div>
   <div class="t3b"><div class="t3n"><span></span><span></span></div><input type="range" min="0" max="1000" value="0" aria-label="Punto de la ruta">
    <div class="t3r"><button type="button" data-t="-" aria-label="Indicación anterior">⏮</button><button type="button" class="pri" data-t="p" aria-label="Pausar">⏸</button><button type="button" data-t="+" aria-label="Indicación siguiente">⏭</button>
     <select aria-label="Velocidad"><option value="1.3">Despacio</option><option value="2.4">Normal</option><option value="4.8">Rápido</option></select>
     <button type="button" data-t="o" aria-pressed="false">👁 <span>Mis ojos</span></button><button type="button" data-t="v" aria-pressed="false">🔊 <span>Voz</span></button></div></div>`;
  document.body.append(c);const $q=q=>c.querySelector(q),cara=$q('.t3c'),ra=$q('input'),bp=$q('[data-t=p]'),ve=$q('select');
  let sal=0,/* número del último salto: lo que el modelo avisó antes de recibirlo no cuenta */marco=null,R=null,I=null,s=0,anda=true,ojos=false,voz=false,cual=-2,listo=false,plazo=0,antes=null,lugar='',vel=2.4;
  const manda=g=>{if(marco&&marco.contentWindow)marco.contentWindow.postMessage({guia:g},'*');};
  const di=t=>{if(!voz||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t),V=speechSynthesis.getVoices(),q=V.find(v=>/^es[-_](CO|419|US|MX)/i.test(v.lang))||V.find(v=>/^es/i.test(v.lang));if(q)u.voice=q;u.lang=q?q.lang:'es-CO';speechSynthesis.speak(u);};
  const palabras=t=>t.replace(/(\d+) m\b/g,'$1 metros');
  const espera=(t,mal)=>{c.classList.toggle('espera',!!t);$q('.t3e p').textContent=t||'';$q('.t3e').classList.toggle('mal',!!mal);};
  function rutaM(){const L=R.pts.map(p=>[p.x/10,p.y/2,p.z/10]),J=[];R.pts.forEach((p,i)=>{if(p.salto)J.push(i);});
    const rot=I.M.filter(m=>m.k==='fin'||!F[m.k]).map(m=>{const p=I.en(m.s);return [m.s,m.k==='fin'?R.F.s?'Sala '+R.F.s.k:'Zona de '+ZT[R.F.ctl]:{asc:'Ascensor',bus:'Bus a la otra terminal',pase:'Lector de pasabordos',rayos:'Control de seguridad',migra:'Migración',maleta:'Mostrador',come:m.tx.replace(/^.*: /,''),bano:'Baños'}[m.k],p.x/10,p.y/2,p.z/10,m.k==='fin'?'#c2185b':'#1457b8'];});
    return {L,J,P:I.M.filter(m=>m.pa).map(m=>[m.s,m.pa]),R:rot,rol:R.F.int?'int':'nal',n:sal,s,vel,anda,ojos};}
  function abre(r,s0=0){R=r;I=indica(R);s=Math.min(s0,I.T);cual=-2;anda=!matchMedia('(prefers-reduced-motion:reduce)').matches;antes=document.activeElement;c.hidden=false;document.documentElement.classList.add('con3d');botones();pinta();$q('.t3c [data-t=x]').focus();
    if(marco&&listo){manda(rutaM());return;}
    if(marco)marco.remove();listo=false;espera('Abriendo la terminal en 3D. La primera vez baja unos 3 MB…');marco=document.createElement('iframe');marco.title='Terminal en 3D';marco.tabIndex=-1;marco.src='../terminal/interior.html';$q('.t3m').append(marco);
    clearTimeout(plazo);plazo=setTimeout(()=>{if(!listo)espera('El recorrido 3D no abrió. Revisa la conexión, o sigue la ruta en el mapa y en la lista de pasos.',1);},45000);}
  function cierra(){if(c.hidden)return;c.hidden=true;if(!ACO.on)document.documentElement.classList.remove('con3d');manda({anda:false});if(window.speechSynthesis)speechSynthesis.cancel();clearTimeout(plazo);
    /* sin verlo no se deja el modelo gastando batería */
    if(marco){marco.remove();marco=null;listo=false;}if(antes&&antes.isConnected)antes.focus({preventScroll:true});}
  addEventListener('message',e=>{if(!marco||e.source!==marco.contentWindow||!e.data)return;const d=e.data;
    if(d.termListo){/* siempre de día: de noche se ve menos por dónde ir */marco.contentWindow.postMessage({term:1,vuelos:[],acc:[],t:600},'*');manda(rutaM());}
    else if(d.guia&&d.guia.cierra)cierra();
    else if(d.guia&&d.guia.n===sal){if(!listo){listo=true;clearTimeout(plazo);espera('');}s=d.guia.s;lugar=/^Andén/.test(d.guia.lugar||'')?'':d.guia.lugar||'';/* el modelo llama andén a todo lo que no tiene zona */if(d.guia.fin&&anda){anda=false;manda({anda:false});botones();}pinta(d.guia.quieto);}});
  /* la indicación que sigue: se dice con los metros que faltan, y al llegar, sin ellos */
  function pinta(quieto){const M=I.M;let i=M.findIndex(m=>m.s>s+(quieto?-.4:.4)&&m.s>0);if(quieto){const j=M.findIndex(m=>m.pa&&Math.abs(m.s-s)<.5);if(j>=0)i=j;}if(s<2.4)i=0;if(i<0)i=M.length-1;const m=M[i],f=m.s-s,sig=M[i+1],aca=i===0||f<(m.k==='fin'?1.5:5);
    const t=aca?m.tx:m.k==='fin'?`Sigue derecho ${mts(f)} hasta ${R.F.s?'la sala '+R.F.s.k:'la zona de '+ZT[R.F.ctl]}`:`En ${mts(f)}, ${m.tx[0].toLowerCase()+m.tx.slice(1)}`,k=!aca&&f>25?'recto':m.k,su=m.k==='fin'&&!aca?'':m.su,em=sig?`Después: ${sig.tx[0].toLowerCase()+sig.tx.slice(1)}`:'';
    if(cual!==i){cual=i;$q('.t3t').setAttribute('aria-live','polite');di(palabras(t)+(su?'. '+su:''));}else $q('.t3t').setAttribute('aria-live','off');
    if(cara._k!==k){cara._k=k;$q('.t3i').innerHTML=ico(k);}const B=$q('.t3t b'),D=$q('.t3t small'),G=$q('.t3t em');if(B.textContent!==t)B.textContent=t;if(D.textContent!==su)D.textContent=su;if(G.textContent!==em)G.textContent=em;cara.classList.toggle('ya',aca);
    const N=c.querySelectorAll('.t3n span'),x=lugar||'',y=s>=I.T-.05?'Fin de la ruta':`Faltan ${mts(I.T-s)}`;if(N[0].textContent!==x)N[0].textContent=x;if(N[1].textContent!==y)N[1].textContent=y;if(document.activeElement!==ra||anda)ra.value=I.T?s/I.T*1000:0;}
  function botones(){const fin=s>=I.T-.05;bp.textContent=anda?'⏸':fin?'↻':'▶';bp.setAttribute('aria-label',anda?'Pausar':fin?'Repetir desde el comienzo':'Seguir caminando');for(const [k,v] of [['o',ojos],['v',voz]])$q(`[data-t="${k}"]`).setAttribute('aria-pressed',v);ve.value=String(vel);}
  const va=x=>{s=Math.max(0,Math.min(I.T,x));cual=-2;manda({s,n:++sal});pinta();botones();};
  c.addEventListener('click',e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;if(t==='x')cierra();
    else if(t==='p'){if(!anda&&s>=I.T-.05){s=0;anda=true;cual=-2;manda({s:0,anda,n:++sal});}else{anda=!anda;manda({anda});}botones();}
    else if(t==='+'){const m=I.M.find(m=>m.s-6>s+1);va(m?m.s-6:I.T);}else if(t==='-'){const L=I.M.filter(m=>m.s-6<s-3);va(L.length?Math.max(0,L[L.length-1].s-6):0);}
    else if(t==='o'){ojos=!ojos;manda({ojos});botones();}else if(t==='v'){voz=!voz;botones();if(voz){cual=-2;pinta();}else if(window.speechSynthesis)speechSynthesis.cancel();}});
  ve.onchange=()=>{vel=+ve.value;manda({vel});};ra.oninput=()=>va(ra.value/1000*I.T);
  addEventListener('keydown',e=>{if(e.key==='Escape')cierra();});
  c.addEventListener('keydown',e=>{if(e.key==='Tab'){const L=[...c.querySelectorAll('button,select,input')].filter(b=>b.offsetParent),a=L[0],z=L[L.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!c.hidden&&anda){anda=false;manda({anda});botones();}});
  return {abre,cierra,va,get s(){return s;},get listo(){return listo;},get I(){return I;},get marco(){return marco;}};
})();
