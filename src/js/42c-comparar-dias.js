/* ===================== v153: COMPARAR DÍAS (componente compartido) =====================
   Lo usan el Centro de turno (src/turno/auto.js, tools/turno.py lo toma de aquí) y el análisis técnico.
   comparaDias(H) devuelve lo que se pinta; H trae los datos y las piezas de cada página:
   dias() = dias.json del robot, med() = tiempos medidos, err(), pie(), btn, campo, seg, dur, dia, esc,
   ts (texto de fecha a segundos), roda, enPsn, corta (supuesto), csv y baja. */
function comparaDias(H){
const {btn,campo,seg,esc,dur,dia,ts:mantTs,roda:RODA,enPsn,corta:perEstCorta}=H,$=id=>document.getElementById(id),medR=k=>{const x=(H.med()||{})[k];return x&&x[0]>=15?x[1]:null;};
let DA='',DB='prom',DM='ll';
const DMT={ll:'Llegadas',sa:'Salidas',tierra:'En tierra'};
const suma=a=>a.reduce((x,y)=>x+y,0);
function diasL(){return H.dias()?Object.keys(H.dias().dias).sort().reverse():[];}
const diaT=d=>dia(mantTs(d+'T12:00'));
function promedio(L){const D=H.dias().dias,h=k=>{const v=L.map(d=>D[d][k]).filter(Boolean);return v.length?Array.from({length:24},(_,i)=>suma(v.map(x=>x[i]))/v.length):null;},
  med=f=>{const v=L.map(d=>f(D[d])).filter(x=>x&&x[0]),n=suma(v.map(x=>x[0]));return n?[n/v.length,suma(v.map(x=>x[0]*x[1]))/n]:null;},c={};
  for(const k of ['B','C','D','E','F'])c[k]=med(x=>x.cat&&x.cat[k]);
  return{ll:h('ll'),sa:h('sa'),tierra:h('tierra'),est:med(x=>x.est),cat:c,zona:{nal:med(x=>x.zona&&x.zona.nal),int:med(x=>x.zona&&x.zona.int)},med:{in:med(x=>x.med&&x.med.in),out:med(x=>x.med&&x.med.out),rem:med(x=>x.med&&x.med.rem)},largas:suma(L.map(d=>D[d].largas||0))/L.length};}
function hDias(){
  const L=diasL();if(!L.length)return '<section class="tarj"><h2>Comparar días</h2><p class="fuente">'+(H.err()?esc(H.err())+'. Revisa la conexión.':'Trayendo los días guardados…')+'</p></section>';
  if(!L.includes(DA))DA=L[0];if(DB!=='prom'&&!L.includes(DB)||DB===DA)DB='prom';
  const D=H.dias().dias,otros=L.filter(d=>d!==DA),a=D[DA],b=DB==='prom'?(otros.length?promedio(otros):null):D[DB],na=diaT(DA),nb=DB==='prom'?'Promedio de los otros '+otros.length:diaT(DB);
  const num=(x,d)=>x==null?'—':String(+x.toFixed(d||0)).replace('.',','),pico=v=>{if(!v)return null;const m=Math.max(...v),i=v.indexOf(m);return[m,i];},hp=p=>p?num(p[0])+' ('+p[1]+':00)':'—';
  const mn=x=>x?dur(x[1]*60):'—',dif=(x,y,m)=>{if(x==null||y==null)return'';const q=Math.round(x-y);return q?(q>0?'+':'−')+(m?dur(Math.abs(q)*60):Math.abs(q)):'igual';};
  const f=[['Llegadas',num(suma(a.ll)),b&&num(suma(b.ll)),b&&dif(suma(a.ll),suma(b.ll))],['Salidas',num(suma(a.sa)),b&&num(suma(b.sa)),b&&dif(suma(a.sa),suma(b.sa))],
    ['Hora con más llegadas',hp(pico(a.ll)),b&&hp(pico(b.ll)),''],['Hora con más salidas',hp(pico(a.sa)),b&&hp(pico(b.sa)),''],['Más aviones en tierra a la vez',hp(pico(a.tierra)),b&&hp(pico(b.tierra)),b&&a.tierra&&b.tierra?dif(pico(a.tierra)[0],pico(b.tierra)[0]):'']];
  const g=(t,x,y)=>{if(x||y)f.push([t,mn(x),b&&mn(y),x&&y?dif(x[1],y[1],1):'']);};
  g('Del aterrizaje al despegue',a.est,b&&b.est);g('… vuelos nacionales',a.zona&&a.zona.nal,b&&b.zona&&b.zona.nal);g('… con tramo internacional',a.zona&&a.zona.int,b&&b.zona&&b.zona.int);
  for(const k of ['B','C','D','E','F'])g('… categoría '+k,a.cat&&a.cat[k],b&&b.cat&&b.cat[k]);
  g('Del aterrizaje a la PSN',a.med&&a.med.in,b&&b.med&&b.med.in);g('De la PSN al despegue',a.med&&a.med.out,b&&b.med&&b.med.out);g('Remolques',a.med&&a.med.rem,b&&b.med&&b.med.rem);
  const op=(v,x)=>L.map(d=>'<option value="'+d+'"'+(d===v?' selected':'')+(d===x?' disabled':'')+'>'+diaT(d)+'</option>').join('');
  return '<section class="tarj"><div class="tit"><h2>Comparar días</h2>'+btn('diCsv','⬇ Descargar todos','chico')+'</div><p class="fuente">Vuelos reales que vio OpenSky, guardados solos cada día. Hay '+L.length+' días. OpenSky no ve todos los vuelos: sirve para comparar, no como conteo oficial.</p><div class="forma dd">'+campo('Día','<select id="dA">'+op(DA,DB)+'</select>')+campo('Contra','<select id="dB"><option value="prom">Promedio de los otros</option>'+op(DB,DA)+'</select>')+'</div>'+seg('dm',DMT,DM)+grafica(a[DM],b&&b[DM],na,nb)+
   '<div class="tabla"><table><thead><tr><th></th><th>'+na+'</th><th>'+(b?nb:'')+'</th><th>Diferencia</th></tr></thead><tbody>'+f.map(r=>'<tr><td>'+r[0]+'</td><td><b>'+r[1]+'</b></td><td>'+(r[2]||'—')+'</td><td>'+(r[3]||'')+'</td></tr>').join('')+'</tbody></table></div></section>';}
/* dos líneas por hora, con lectura al pasar el dedo o el ratón; los mismos números están en la tabla que se abre debajo */
let GR=null;
function grafica(a,b,na,nb){
  if(!a)return '<p class="nota">Del primer día guardado no se sabe cuántos aviones ya estaban en tierra.</p>';
  const mx=Math.max(4,...a,...(b||[])),paso=[1,2,5,10,20,25,50].find(p=>mx/p<=5)||100,top=Math.ceil(mx/paso)*paso,X=i=>34+i*(600/23),Y=v=>178-v/top*160,ln=v=>v.map((y,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(y).toFixed(1)).join('');
  GR={a,b,na,nb,X};let g='';for(let v=0;v<=top;v+=paso)g+='<line class="rj" x1="34" x2="634" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text x="28" y="'+(Y(v)+4)+'" text-anchor="end">'+v+'</text>';for(let i=0;i<24;i+=3)g+='<text x="'+X(i)+'" y="198" text-anchor="middle">'+i+':00</text>';
  return '<figure class="graf"><figcaption><span class="k ka">'+na+'</span>'+(b?'<span class="k kb">'+nb+'</span>':'')+'</figcaption><div class="gbox"><svg id="grSvg" viewBox="0 0 646 206" role="img" tabindex="0" aria-label="'+DMT[DM]+' por hora. Usa las flechas para leer cada hora.">'+g+(b?'<path class="lb" d="'+ln(b)+'"/>':'')+'<path class="la" d="'+ln(a)+'"/><g id="grC" hidden><line class="cz" y1="14" y2="178"/><circle class="ca" r="4.5"/><circle class="cb" r="4.5"/></g></svg><div id="grT" hidden></div></div>'+
   '<details><summary>Ver hora por hora</summary><div class="tabla"><table><thead><tr><th>Hora</th><th>'+na+'</th>'+(b?'<th>'+nb+'</th>':'')+'</tr></thead><tbody>'+a.map((v,i)=>'<tr><td>'+i+':00</td><td>'+v+'</td>'+(b?'<td>'+String(+b[i].toFixed(1)).replace('.',',')+'</td>':'')+'</tr>').join('')+'</tbody></table></div></details></figure>';}
let grI=-1;
function grLee(i){const s=$('grSvg'),c=$('grC'),t=$('grT');if(!s||!GR)return;if(i<0){grI=-1;c.setAttribute('hidden','');t.hidden=true;return;}
  grI=i=Math.max(0,Math.min(23,i));const x=GR.X(i),top=()=>0;c.removeAttribute('hidden');c.querySelector('line').setAttribute('x1',x);c.querySelector('line').setAttribute('x2',x);
  const p=(q,k)=>{const e=c.querySelector(q),v=GR[k];if(!v){e.setAttribute('r',0);return;}const m=s.querySelector('.l'+k).getAttribute('d').slice(1).split('L')[i].split(' ');e.setAttribute('cx',m[0]);e.setAttribute('cy',m[1]);};p('.ca','a');p('.cb','b');
  t.innerHTML='<small>'+i+':00 a '+i+':59</small><div><i class="ka"></i><b>'+GR.a[i]+'</b> '+GR.na+'</div>'+(GR.b?'<div><i class="kb"></i><b>'+String(+GR.b[i].toFixed(1)).replace('.',',')+'</b> '+GR.nb+'</div>':'');t.hidden=false;
  const w=s.clientWidth,l=x/646*w;t.style.left=Math.max(0,Math.min(w-t.offsetWidth,l+(l>w/2?-t.offsetWidth-10:10)))+'px';}
function hMedido(){
  const M=H.med()||{},fila=(t,k,s)=>{const x=M[k];return '<tr><td>'+t+'</td><td>'+s+'</td><td><b>'+(x?dur(x[1]*60):'—')+'</b></td><td>'+(x&&x[0]>4?dur(x[2]*60)+' a '+dur(x[3]*60):'')+'</td><td>'+(x?x[0]:0)+'</td></tr>';};
  return '<section class="tarj"><h2>Lo supuesto y lo medido</h2><p class="fuente">El robot sigue cada avión en tierra minuto a minuto con OpenSky. Los que apagan el transpondedor no se alcanzan a medir.</p><div class="tabla"><table><thead><tr><th>Tiempo</th><th>Supuesto</th><th>Medido, lo típico</th><th>La mayoría</th><th>Medidas</th></tr></thead><tbody>'+fila('Del aterrizaje a la PSN','in',RODA.in+' min')+fila('De la PSN al despegue','out',RODA.out+' min')+fila('Remolque entre PSN','rem','según la ruta')+
   ['B','C','D','E'].map(c=>{const x=H.dias()&&H.dias().cat&&H.dias().cat[c],r=(medR('in')||RODA.in)+(medR('out')||RODA.out);return x?'<tr><td>En la PSN, categoría '+c+'</td><td>'+perEstCorta(c)+' min</td><td><b>'+dur(enPsn(c)*60||0)+'</b></td><td>'+dur(Math.max(0,x[2]-r)*60)+' a '+dur((x[3]-r)*60)+'</td><td>'+x[0]+'</td></tr>':'';}).join('')+'</tbody></table></div><p class="fuente">El tiempo en la PSN sale del aterrizaje y el despegue reales, menos los dos rodajes. Cuenta las estancias de menos de 6 horas.</p>'+H.pie()+'</section>';}
function hAcierto(){const D=H.dias()?H.dias().dias:{},L=diasL().filter(d=>D[d].pre);return '<section class="tarj"><h2>Qué tanto se puede confiar en lo esperado</h2><p class="fuente">Para cada día se previeron los vuelos solo con los días anteriores y se compararon con lo que voló.</p>'+(L.length?'<div class="tabla"><table><thead><tr><th>Día</th><th>Previstos</th><th>Sí volaron</th><th>Vuelos del día que estaban previstos</th><th>Diferencia típica</th><th>8 de cada 10 en menos de</th></tr></thead><tbody>'+L.map(d=>{const p=D[d].pre;return '<tr><td>'+diaT(d)+'</td><td>'+p.pre+'</td><td><b>'+Math.round(p.bien/p.pre*100)+' %</b></td><td>'+Math.round(p.bien/p.real*100)+' %</td><td>'+(p.dif?dur(p.dif[1]*60):'—')+'</td><td>'+(p.dif?dur(p.dif[3]*60):'—')+'</td></tr>';}).join('')+'</tbody></table></div>':'<p class="fuente">Hacen falta al menos 5 días guardados.</p>')+'</section>';}
function diCsv(){const D=H.dias().dias,n=x=>x==null?'':String(x).replace('.',','),c=['B','C','D','E','F'];
  H.baja('dias-el-dorado.csv',H.csv([['Día','Llegadas','Salidas',...Array.from({length:24},(_,i)=>'Llegadas '+i+':00'),...Array.from({length:24},(_,i)=>'Salidas '+i+':00'),...Array.from({length:24},(_,i)=>'En tierra '+i+':30'),'Aterrizaje a despegue (min)',...c.map(k=>'Categoría '+k+' (min)'),'Aterrizaje a PSN (min)','PSN a despegue (min)','Remolque (min)','Vuelos previstos','Previstos que volaron']].concat(diasL().reverse().map(d=>{const x=D[d],m=x.med||{};return[d,suma(x.ll),suma(x.sa),...x.ll,...x.sa,...(x.tierra||Array(24).fill('')),n(x.est&&x.est[1]),...c.map(k=>n(x.cat&&x.cat[k]&&x.cat[k][1])),n(m.in&&m.in[1]),n(m.out&&m.out[1]),n(m.rem&&m.rem[1]),x.pre?x.pre.pre:'',x.pre?x.pre.bien:''];}))));}
/* eventos: devuelven true si hay que volver a pintar */
function cambia(x){if(x.id==='dA'){DA=x.value;return true;}if(x.id==='dB'){DB=x.value;return true;}return false;}
function mueve(e){const s=e.target.closest&&e.target.closest('#grSvg');if(s){const r=s.getBoundingClientRect();grLee(Math.round(((e.clientX-r.left)/r.width*646-34)/(600/23)));}else if(grI>=0)grLee(-1);}
function tecla(e){if(e.target.id!=='grSvg')return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();grLee(grI<0?0:grI+d);}else if(e.key==='Escape')grLee(-1);}
return{dias:hDias,medido:hMedido,acierto:hAcierto,csv:diCsv,lista:diasL,fecha:diaT,cual:v=>{DM=v;},cambia,mueve,tecla};}

/* el mismo comparador, dentro del análisis técnico (también lo abre ocupacion/#dias) */
{const d=$('anlComp'),o=$('anlCompOut');
  if(d&&o){
    const dur=s=>{s=Math.max(0,Math.round(s/60));return s<60?s+' min':Math.floor(s/60)+' h'+(s%60?' '+s%60+' min':'');},cel=x=>{x=String(x==null?'':x);return/[;"\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;};
    const C=comparaDias({dias:()=>RDAT.dias,med:()=>RDAT.t&&RDAT.t.med,err:()=>RDAT.hora&&!RDAT.dias&&RDAT.listo?'No se pudieron traer los días guardados':'',esc,dur,dia:fvDia,ts:x=>Date.parse(x+':00-05:00')/1000,
      roda:{in:8,out:15},enPsn:c=>MEDIDO.enPsn(c),corta:c=>({B:40,C:50,D:90,E:150,F:150}[c]||60),pie:()=>'',
      btn:(a,t,c)=>`<button type="button" class="cd-btn ${c||''}" data-a="${a}">${t}</button>`,campo:(t,h)=>`<label class="cam"><span>${t}</span>${h}</label>`,
      seg:(a,op,v)=>'<div class="seg" role="group">'+Object.entries(op).map(([k,t])=>`<button type="button" data-a="${a}" data-v="${k}" aria-pressed="${k===v}" class="${k===v?'on':''}">${t}</button>`).join('')+'</div>',
      csv:L=>'\uFEFF'+L.map(f=>f.map(cel).join(';')).join('\r\n')+'\r\n',
      baja:(n,t)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8'}));a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}});
    const pinta=()=>{o.innerHTML=C.dias()+(C.lista().length?C.medido()+C.acierto():'');};
    d.addEventListener('toggle',()=>{if(d.open){pinta();rdTrae().then(()=>{RDAT.listo=true;pinta();});}});
    o.addEventListener('change',e=>{if(C.cambia(e.target))pinta();});
    o.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;if(b.dataset.a==='dm'){C.cual(b.dataset.v);pinta();}else if(b.dataset.a==='diCsv')C.csv();});
    for(const q of ['pointermove','pointerdown'])o.addEventListener(q,C.mueve);
    o.addEventListener('keydown',C.tecla);
  }}
