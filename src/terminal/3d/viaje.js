/* El viaje de quien camina por toda la terminal: elegir vuelo y puerta, los pasos hasta el avión (o hasta la calle, si llega), los
   controles que hay que pasar, a dónde pedir ruta y con quién se puede hablar. Lo usa andar.js. Dentro del swing gate mandan las reglas
   de siempre (turno.js, flujo.js y la página). */
import {X,Z,U,V,P1,E1,P2,P3,NODOS,NODOS2,PUERTAS,PUERTAS2,SITIOS,NIVEL,SITIO} from './planta.js';
import {puertasDe,puenteDe,puertaT2} from './vuelos.js';
import {islaDe,ISLAS,ISLAS2} from './terminal.js';
const MUE={AB:'muelles A y B',C:'muelle C',D:'muelle D',T2:'Terminal 2'},NC={AB:'salas A y B (azul)',C:'salas C (naranja)',D:'salas D (verde)',T2:'puertas G y H'};
const uno=L=>L[Math.floor(Math.random()*L.length)];
/* salas del swing gate: dónde queda su acceso, en metros del modelo */
const SG_SALA={'C5':[70,7,8.7],'C6 / B8':[33,7,8.7],'C7 / B7':[20,-2.3,4.7],'C8 / B6':[20,-3.4,8.7],'C9 / B5':[60,-7.1,8.7],'B3':[110,-8,8.7]};
export function creaViaje(c,E,VU,api){
  const TR=E.TR;let v=null,i=0,P=[],hecho={},dest=null,cinta=null,mano=false,ab=null,puertaIni=null;
  const h=t=>api.hhmm(Math.ceil(t-1e-6)),al=v=>v.nom,sala=v=>v.sala||(v.nodo?v.nodo.k:'—'),pt=(u,vv,y)=>[X(u),y,Z(vv)];
  const libre=()=>!v;
  /* ---- vuelos que se pueden hacer: de aquí en adelante, por hora ---- */
  function opciones(rol,t){const L=[];for(const q of VU.V){if(q.a.tipo!==rol)continue;if(q.llega?q.ini<t-3:q.fin<t+20)continue;L.push(q)}
    return L.slice(0,220).map(q=>({v:'T'+q.i,t2:q.t2,llega:q.llega,x:`${h(q.llega?q.ini:q.fin)} · ${q.llega?'🛬 llega':'🛫 sale'} ${al(q)}${q.otro?(q.llega?' de ':' a ')+q.otro:''} · ${q.llega?'PSN '+q.a.psn:'sala '+sala(q)+(q.sala?'':' (por confirmar)')}`}))}
  const dame=id=>VU.V.find(q=>'T'+q.i===id);
  function entradas(q){if(!q||q.llega)return [];const L=q.t2?PUERTAS2:PUERTAS,m=puertasDe(q.cd,q.t2)[0];return [...L].sort((a,b)=>(b.n===m)-(a.n===m)||a.n-b.n).map(d=>[(q.t2?'T2:':'T1:')+d.n+':2',`Puerta ${d.n}${q.t2?' de la Terminal 2':', piso 2'} · ${d.c}${d.n===m?' (la más cerca)':''}`]).concat(q.t2?[]:L.map(d=>['T1:'+d.n+':1',`Puerta ${d.n}, piso 1 (llegadas)`]))}
  /* sitios para empezar sin vuelo */
  const libres=()=>[...PUERTAS.map(d=>['T1:'+d.n+':2',`Puerta ${d.n} de la calle, piso 2 (salidas) · ${d.c}`]),...PUERTAS.map(d=>['T1:'+d.n+':1',`Puerta ${d.n} de la calle, piso 1 (llegadas)`]),...PUERTAS2.map(d=>['T2:'+d.n+':1',`Terminal 2, puerta ${d.n} · ${d.c}`]),['P:-82:0:13.7','Plazoleta de comidas, piso 3'],['P:-120:184:8.7','Muelle D, después del filtro'],['P:-130:-111:8.7','Muelle C, después del filtro'],['P:140:-128:8.7','Muelles A y B, después de emigración'],['P:400:-128:8.7','Muelle A, salas A10 a A14'],['P:80:-116:0','Reclamo de equipaje internacional']];
  function lugarIni(k){const q=k.split(':');if(q[0]==='P')return ['',X(+q[1]),+q[3],Z(+q[2]),Math.PI/2];const d=(q[0]==='T2'?PUERTAS2:PUERTAS).find(d=>d.n===+q[1]),y=q[0]==='T2'||q[2]==='1'?P1:P2;return [`Puerta ${d.n}`,X(d.u+d.nu*4.2),y,Z(d.v+d.nv*4.2),Math.atan2(-d.nu,-d.nv)]}
  /* arranca un viaje. Devuelve dónde aparece la persona y a qué hora */
  function empieza(id,k,t){hecho={};cinta=null;ab=null;i=0;P=[];v=id?dame(id):null;puertaIni=k;if(!v){return {I:lugarIni(k||'T1:7:2'),h:t}}
    const n=v.nodo;
    if(v.llega){if(v.t2)hecho.ab=n.k;const pre=[];if(v.t2){const b=puertaT2(v.a.psn);P=[{k:'fin',n:'Salir por el hall de la Terminal 2',P:[pt(905,-66,P1)]}];return {I:['',X(b[0]),P1,Z(b[1]),n.lado>0?-Math.PI/2:Math.PI/2],h:ult(t,v.ini+1,v.ini+30)}}
      const int=v.a.tipo==='int';if(v.sg)P.push({k:'swing',n:int?'Seguir a inmigración':'Seguir a llegadas nacionales'});
      if(int)P.push({k:'IN',n:'Pasar inmigración',P:[pt(100,-126.4,P1)],g:'IN'},{k:'maleta',n:`Recoger la maleta en la banda ${v.banda+1}`,P:[pt(36+v.banda*22+3.1,-97,P1)]},{k:'ad',n:'Pasar la aduana y salir',P:[pt(50,-60,P1)]},{k:'fin',n:'Salir a la calle por la puerta 4 o 5',P:[pt(43.6,-46,P1),pt(4,-44.6,P1)]});
      else{const c=[-42,-26,-10,6,22,38][v.banda];P.push({k:'maleta',n:`Recoger la maleta en la banda ${v.banda+6}`,P:[pt(-76,c+3.1,P1)]},{k:'ad',n:'Salir a la sala de llegadas',P:[pt(-40,0,P1),pt(-40,17,P1)]},{k:'fin',n:'Salir a la calle por la puerta 7 u 8',P:[pt(-16.5,9.7,P1),pt(-16.5,20,P1)]})}
      if(v.sg)return {swing:1,h:ult(t,v.ini+1,v.ini+20)};const a=puenteDe(n,v.a.psn,1),q=a[a.length-1],w=a[a.length-2];return {I:['',X(q[0]),q[2],Z(q[1]),Math.atan2(X(w[0])-X(q[0]),Z(w[1])-Z(q[1]))],h:ult(t,v.ini+1,v.ini+20)}}
    const I=islaDe(v.cd,v.t2);P=[{k:'check',n:`Check-in de ${I.n.join(', ')}`,P:I.pu.filter((_,j)=>j%3===1).map(q=>pt(q[0],q[1],v.t2?P1:P2)),isla:I.k}];
    if(v.cab==='T2')P.push(...ctl('T2',[965,-82.4],[965,-90.4],P1));if(v.cab==='AB')P.push(...ctl('AB',[84,-89],[84,-99.6],P2),{k:'EM',n:'Pasar migración (emigración)',P:[pt(140,-114.6,P2)],g:'EM'});if(v.cab==='C')P.push(...ctl('C',[-77.6,-84.8],[-88.9,-84.8],P2));if(v.cab==='D')P.push(...ctl('D',[-90.3,43.8],[-90.3,54.6],P2));
    if(v.sg)P.push({k:'swing',n:'Sala '+sala(v)});else{P.push({k:'sala',n:'Ir a la sala '+sala(v),P:[pt(...n.es,v.t2?P1:P2)]},{k:'abordo',n:'Abordar por la PSN '+v.a.psn,P:[pt(...n.pe,v.t2?P1:P2)]});}
    const a0=v.fin-(v.sg?80:v.a.tipo==='int'?170:v.t2?80:110),a1=v.fin-(v.sg?55:v.a.tipo==='int'?95:v.t2?45:60);return {I:lugarIni(k||(v.t2?'T2:2:1':'T1:7:2')),h:ult(t,a0,a1)}}
  const ult=(t,a,b)=>t>=a&&t<=b?t:Math.max(0,a),ctl=(g,a,b,y)=>[{k:'lector',n:`Leer el pasabordo, ${NC[g]}`,P:[pt(...a,y)],g},{k:'filtro',n:'Pasar el control de seguridad',P:[pt(...b,y)],g}];
  const paso=()=>v&&P[i];
  function sigue(){i++;c.toca()}
  /* ---- controles: ¿se puede cruzar? ---- */
  const lado=(q,o)=>{const e=(q.e==='z'?o.z-q.z:o.x-q.x)*q.s;return e>.35};/* ya está del otro lado */
  function pasa(id){const q=TR.PID[id],rol=c.rol(),o=c.yo();if(!q)return true;if(rol==='ins')return q.t!=='emb'||true;if(q.t==='salida')return !o||!lado(q,o)&&Math.abs(o.y-q.y)<1.5&&enSalida(q,o);if(q.g==='IN')return !!hecho.IN||false;if(q.g==='EM'&&rol==='nal')return false;if(q.t==='emb')return !!(hecho.ab===q.g);if(q.t==='mig')return !!hecho[q.g];return !!hecho[q.t+q.g]||!!(o&&lado(q,o)&&dentro(q,o))}
  /* las puertas de salida solo se cruzan hacia afuera */
  const enSalida=(q,o)=>q.g==='S2'?V(o.z)<q.v+.5&&U(o.x)>800:q.g==='AD'?V(o.z)<q.v+.5&&U(o.x)>20&&U(o.x)<172:U(o.x)<q.u+.5&&V(o.z)>-66;
  const dentro=(q,o)=>Math.hypot(o.x-q.x,o.z-q.z)<14;
  /* para trazar la ruta: los controles que todavía se pueden hacer cuentan como paso */
  function costo(id){const q=TR.PID[id],rol=c.rol(),o=c.yo();if(!q)return 0;if(rol==='ins')return q.t==='salida'&&o&&!enSalida(q,o)&&!lado(q,o)?60:2;
    if(q.t==='salida')return o&&enSalida(q,o)||llego()?2:Infinity;if(q.t==='emb')return hecho.ab===q.g&&!(llego()&&!v.t2)?0:Infinity;if(q.g==='IN')return hecho.IN?0:llego()||!v&&o&&o.y<6.7&&V(o.z)<-121.5?2:Infinity;if(llego())return Infinity;
    if(q.g==='EM')return rol==='nal'?Infinity:2;if(v&&q.g!==v.cab)return pasa(id)?0:Infinity;return 2}
  const llego=()=>v&&v.llega;
  const porque=id=>{const q=TR.PID[id],r=c.rol();if(!q)return '';if(q.t==='lector')return v&&q.g!==v.cab?`Este acceso es de los ${MUE[q.g]}; tu sala, ${sala(v)}, va por ${MUE[v.cab]}.`.replace('los muelle C','el muelle C').replace('los muelle D','el muelle D').replace('los Terminal','la Terminal'):'Acerca tu pasabordo al lector para que abra.';if(q.t==='filtro')return 'Primero deja tus cosas en la banda del equipo de rayos X.';if(q.g==='EM')return r==='nal'?'Por emigración solo pasan los pasajeros internacionales.':'Muestra tu pasaporte para que abra.';if(q.g==='IN')return 'Muestra tu documento para que abra.';if(q.t==='salida')return 'Por aquí solo se sale: no se puede entrar.';if(q.t==='emb')return v&&!v.llega&&v.nodo&&v.nodo.k===q.g?`La puerta abre cuando empiece el embarque, a las ${h(v.iniAb)}.`:'Esta puerta solo abre para su vuelo.';return ''};
  /* ---- qué se puede hacer en el punto donde está ---- */
  function cerca(o){let m=null;const u=U(o.x),w=V(o.z);for(const q of TR.puntos){if(Math.abs(q.y-o.y)>1.2)continue;const du=Math.max(0,Math.abs(u-q.u)-(q.larga==='u'?q.l:0)),dv=Math.max(0,Math.abs(w-q.v)-(q.larga==='v'?q.l:0)),d=Math.hypot(du,dv);if(d<q.r&&(!m||d/q.r<m.d))m={q,d:d/q.r}}return m&&m.q}
  function accion(o,t){const q=cerca(o),r=c.rol(),p=paso();if(!q)return null;const di=(x,mal)=>()=>c.dice(x,mal,2500);
    if(q.t==='asc')return {x:`🛗 ${q.ys.filter(y=>Math.abs(y-o.y)>1).map(y=>'Ir al '+NIVEL(y)).join('')}`,f(){const y=q.ys.find(y=>Math.abs(y-o.y)>1),s=TR.puntos.find(s=>s.t==='asc'&&s.id===q.id&&s.y===y);c.lleva(X(s.u),y,Z(s.v));c.dice(`Llegaste al ${NIVEL(y)}.`)}};
    if(q.t==='bus')return {x:q.a==='T2'?'🚌 Tomar el bus a la Terminal 2':'🚌 Tomar el bus a la Terminal 1',f(){const s=TR.puntos.find(s=>s.t==='bus'&&s!==q);c.salta(t+8);c.lleva(X(s.u),s.y,Z(s.v-(s.a==='T2'?3:3)));c.dice(`Llegaste a la Terminal ${q.a==='T2'?2:1}. El recorrido se contó como 8 minutos (supuesto).`,0,3000)}};
    if(q.t==='info')return {x:'ⓘ Preguntar en información',f(){c.charla('Punto de información',v?ayuda(t):'Buenas, ¿a dónde quiere ir?',[['¿Dónde hay un baño?',()=>c.bano()],['Plazoleta de comidas',()=>ve('Comida|0')],['Taxis',()=>ve('Salir|0')],...(p&&p.P?[['¿Cómo llego a mi vuelo?',()=>c.charla('Punto de información',ayuda(t),[['Gracias',null]])]]:[]),['Gracias',null]])}};
    if(q.t==='tienda')return {x:`💬 Hablar en ${q.n}`,f(){c.charla(q.n,q.tipo==='cafe'?uno(['Buenas, ¿qué le sirvo?','Hola, bienvenido. ¿Qué le provoca?','Buenas, siga. ¿Para comer aquí o para llevar?']):q.tipo==='banco'?'Buenas, ¿en qué le puedo ayudar?':'Buenas, bien pueda, mire sin compromiso.',[...(v&&!v.llega?[['¿Alcanzo a comprar algo?',()=>{const f=Math.round(v.iniAb-t);c.charla(q.n,f>15?`Sí, tranquilo: su vuelo embarca en ${f} minutos.`:'Mejor siga a su sala, que ya casi embarcan.',[['Gracias',null]])}]]:[]),['¿Dónde hay un baño?',()=>c.bano()],['Solo miro, gracias',null]])}};
    if(q.t==='check'){const I=ISLAS.concat(ISLAS2).find(I=>I.k===q.isla),mia=p&&p.k==='check'&&(q.isla.slice(0,2)===p.isla.slice(0,2)&&(p.isla.length<3||q.isla.length<4));if(mia)return {x:'🧾 Hacer check-in',f(){hecho.check=1;c.charla('Mostrador de '+I.n.join(', '),`Listo. Su vuelo ${al(v)}${v.otro?' a '+v.otro:''} sale a las ${h(v.fin)} por la sala ${sala(v)}. La maleta va directo al avión. Siga al ${v.cab==='T2'?'filtro de seguridad, al fondo del hall':v.cab==='AB'?'acceso azul de salidas internacionales':'acceso del '+MUE[v.cab]}.`,[['Muchas gracias',null]]);sigue()}};
      if(r==='ins')return null;return {x:`💬 Mostrador de ${q.n}`,f(){c.charla('Mostrador de '+q.n,p&&p.k==='check'?`Su vuelo es de ${islaDe(v.cd,v.t2).n.join(', ')}. Ese mostrador lo ve siguiendo la línea.`:v?'Usted ya tiene su pasabordo. Que tenga buen viaje.':'Buenas. Para hacer check-in elija un vuelo con «Cambiar».',[['Gracias',null]])}}}
    if(r==='ins')return null;
    if(q.t==='lector'||q.t==='filtro'||q.t==='mig'){const k=q.t==='mig'?q.g:q.t+q.g;if(hecho[k]||lado({e:q.eje==='v'?'z':'x',z:Z(q.en),x:X(q.en),s:q.s},o))return null;
      if(q.g==='EM'&&r==='nal'||v&&v.llega&&q.g!=='IN'||v&&!v.llega&&q.g!=='IN'&&q.g!==v.cab&&q.g!=='EM')return null;
      if(q.t==='lector')return {x:'🎫 Leer el pasabordo',f(){if(p&&p.k==='check'){c.dice('Todavía no tienes pasabordo: primero haz el check-in. También puedes tocar «Ya hice check-in».',1,2500);return}hecho[k]=1;c.dice('✓ Pasabordo leído. Sigue al control de seguridad.');av('lector')}};
      if(q.t==='filtro')return {x:cinta?'🛄 Revisando tus cosas…':'🛄 Dejar tus cosas en la banda',off:!!cinta,f(){if(cinta)return;const w=(q.l*2)/(q.g==='AB'?10:q.g==='C'?6:q.g==='D'?7:9),a=q.eje==='v'?U(o.x):V(o.z),a0=(q.eje==='v'?q.u:q.v)-q.l,j=Math.max(0,Math.min(Math.round(q.l*2/w)-1,Math.floor((a-a0)/w)));cinta={k,q,a:a0+j*w+.85,T:0};c.dice('Pon la maleta, el celular y la chaqueta en la bandeja. Pasa por el arco cuando abra.',0,2500)}};
      return {x:q.g==='EM'?'🛂 Mostrar el pasaporte':'🛂 Mostrar tu documento',f(){hecho[k]=1;c.dice(q.g==='EM'?'✓ Salida de Colombia registrada. Buen viaje.':'✓ Bienvenido a Colombia. Sigue a reclamar tu equipaje.');av(q.g)}}}
    if(q.t==='maleta'&&p&&p.k==='maleta'){const mia=q.k.n===(v.a.tipo==='int'?v.banda+1:v.banda+6);return mia?{x:'🧳 Recoger tu maleta',f(){c.dice('✓ Esa es tu maleta. Sigue a la salida.');av('maleta')}}:{x:`Esta es la banda ${q.k.n}`,off:1}}
    if(q.t==='emb'&&v&&!v.llega&&v.nodo&&v.nodo.k===q.nodo&&p&&(p.k==='abordo'||p.k==='sala')){if(hecho.ab)return null;return t<v.iniAb?{x:`Embarcan a las ${h(v.iniAb)}`,off:1}:{x:'🎫 Mostrar el pasabordo y abordar',f(){hecho.ab=q.nodo;while(P[i]&&P[i].k!=='abordo')i++;c.dice('✓ Adelante, buen viaje. Sigue por el puente hasta la puerta del avión.');const b=v.t2?puertaT2(v.a.psn):SITIO[v.a.psn]&&[SITIO[v.a.psn][3],SITIO[v.a.psn][4]];P[i]={k:'avion',n:'Entrar al avión',P:[pt(b[0],b[1],v.t2?P1:3.55)]};c.toca()}}}
    return null}
  function av(k){const p=paso();if(p&&(p.k===k||p.g===k))sigue();else c.toca()}
  const ayuda=t=>{const p=paso();if(!v||!p)return 'Siga los letreros de colores: azul para A y B, naranja para C y verde para D.';return p.k==='check'?`Primero haga check-in en ${islaDe(v.cd,v.t2).n.join(', ')}. Después siga al ${v.cab==='AB'?'acceso azul':v.cab==='C'?'acceso naranja':v.cab==='D'?'acceso verde':'filtro del fondo'}. Le marqué la línea en el piso.`:`Le sigue: ${p.n.toLowerCase()}. Siga la línea del piso.`};
  /* ---- destinos a pedido ---- */
  const G=[];{const pon=(g,L)=>G.push([g,L]);const s=[];for(const n of NODOS)for(const [k,q] of salas(n))s.push([k,pt(...(n.es),P2)]);for(const k in SG_SALA){const q=SG_SALA[k];s.push([k,[q[0],q[2],q[1]]])}s.sort((a,b)=>a[0][0]<b[0][0]?-1:a[0][0]>b[0][0]?1:parseInt(a[0].slice(1))-parseInt(b[0].slice(1)));pon('Salas de la Terminal 1',s.map(q=>['Sala '+q[0],q[1]]));pon('Puertas de la Terminal 2',NODOS2.map(n=>['Puerta '+n.k+' (PSN '+n.f+')',pt(...n.es,P1)]));
    pon('Entradas',[...PUERTAS.map(d=>[`Puerta ${d.n}, piso 2`,pt(d.u-d.nu*2.4,d.v-d.nv*2.4,P2)]),...PUERTAS.map(d=>[`Puerta ${d.n}, piso 1`,pt(d.u-d.nu*2.4,d.v-d.nv*2.4,P1)]),...PUERTAS2.map(d=>[`Terminal 2, puerta ${d.n}`,pt(d.u-d.nu*2.4,d.v-d.nv*2.4,P1)])]);
    pon('Check-in',[...ISLAS.filter(I=>!/2|3$/.test(I.k)||/^I/.test(I.k)).map(I=>[I.n.join(', '),pt(I.pu[1][0],I.pu[1][1],P2)]),...ISLAS2.map(I=>[I.n[0]+' (Terminal 2)',pt(I.pu[1][0],I.pu[1][1],P1)])]);
    pon('Controles',[['Acceso a salas A y B',pt(84,-87.6,P2)],['Acceso al muelle C',pt(-76,-84.8,P2)],['Acceso al muelle D',pt(-90.3,42.8,P2)],['Emigración',pt(140,-113.8,P2)],['Filtro de la Terminal 2',pt(965,-81.5,P1)]]);
    for(const g of ['Servicios','Comida','Salas VIP','Salir'])pon(g,SITIOS.filter(s=>s[0]===g).map(s=>[s[1],pt(s[2],s[3],s[4])]))}
  function salas(n){const M={B2:['B2'],B1:['B1'],A1:['A1'],A2:['A2','A3'],A4:['A4'],A5:['A5'],A6:['A6'],A8:['A8'],A10:['A10'],A11:['A11','A12'],A13:['A13','A14'],D14:['D14','D15A']}[n.k]||[n.k];return M.map(k=>[k,n])}
  const menu=()=>`<option value="">🧭 Ir a…</option>${v||dest?`<option value="-">${v?'Volver a la ruta de mi vuelo':'Quitar la ruta'}</option>`:''}`+G.map(([g,L])=>`<optgroup label="${g}">${L.map((q,j)=>`<option value="${g}|${j}">${q[0]}</option>`).join('')}</optgroup>`).join('');
  function ve(k){if(!k||k==='-'){dest=null;c.toca();return}const [g,j]=k.split('|'),q=(G.find(x=>x[0]===g)||[0,[]])[1][+j];if(!q)return;dest={n:q[0],P:[q[1]],cl:'d'+k};c.toca()}
  /* entre las dos terminales no se camina: si el destino queda en la otra, la línea lleva al paradero del bus */
  const enT2=x=>U(x)>650;
  function otra(m,o){if(!m.P.length||m.P.some(p=>enT2(p[0])===enT2(o.x)))return m;const s=TR.puntos.find(s=>s.t==='bus'&&enT2(X(s.u))===enT2(o.x));return s?{P:[pt(s.u,s.v,s.y)],n:'Bus a la Terminal '+(s.a==='T2'?2:1),cl:m.cl+'b',g:null}:m}
  const meta=()=>{if(dest)return dest;const p=paso();return p&&p.P?{P:p.P,n:p.k==='sala'?'Sala '+sala(v):p.n.length>34?p.n.slice(0,33)+'…':p.n,cl:'t'+i,g:null}:null};
  /* lo que avanza solo al llegar */
  function cuadro(dt,o,t){if(cinta){cinta.T+=dt;if(cinta.T>5&&!hecho[cinta.k]){hecho[cinta.k]=1;c.dice('✓ Puedes pasar. Recoge tus cosas al otro lado.');av('filtro')}if(cinta.T>16)cinta=null}
    if(dest&&Math.hypot(o.x-dest.P[0][0],o.z-dest.P[0][2])<2.4&&Math.abs(o.y-dest.P[0][1])<1){c.dice(`Llegaste: ${dest.n}.`,0,2500);dest=null;c.toca()}
    const p=paso();if(p&&p.P&&(p.k==='sala'||p.k==='fin'||p.k==='ad'||p.k==='avion')&&p.P.some(q=>Math.hypot(o.x-q[0],o.z-q[2])<(p.k==='avion'?1.3:3.2)&&Math.abs(o.y-q[1])<1.1)){if(p.k==='sala')c.dice(t<v.iniAb?`Estás en tu sala. Embarcan a las ${h(v.iniAb)}.`:'Estás en tu sala y ya están embarcando.',0,2500);if(p.k==='avion')c.dice('¡Listo, abordaste! Buen viaje.',0,4000);if(p.k==='fin')c.dice('Recorrido terminado: llegaste a la calle.',0,4000);sigue()}}
  function hud(t,falta,cerr){if(dest)return {h:`<div class="ya">🧭 ${api.esc(dest.n)}${falta?` · a ${falta} m, unos ${Math.max(1,Math.round(falta/75))} min`:''}</div>`};if(!v)return null;const p=paso(),q=v.llega?'🛬':'🛫',cab=`<div>${q} <b>${api.esc(al(v))}</b>${v.otro?(v.llega?' de ':' a ')+api.esc(v.otro):''} · ${v.llega?'PSN '+v.a.psn:`sala ${api.esc(sala(v))} · embarca ${h(v.iniAb)} · sale ${h(v.fin)}`}</div>`;
    if(!p)return {h:cab+`<div class="ya">Recorrido terminado. Toca «Cambiar» para elegir otro.</div>`};if(!v.llega&&t>v.fin)return {h:cab+'<div class="tar">Tu vuelo ya salió. Toca «Cambiar» para elegir otro.</div>'};
    let sal=null;if((p.k==='abordo'||p.k==='sala'&&falta<4)&&t<v.iniAb-1)sal=[v.iniAb+.1,`⏩ Ir al embarque, ${h(v.iniAb)}`];
    const Lp=P.map((x,j)=>j<i?`✓ ${corto(x)}`:j===i?null:corto(x)).filter(Boolean),fal=v.fin-t;
    return {h:cab+`<div class="ya"><b>${i+1} de ${P.length}</b> ${api.esc(p.n)}${falta>2?` · a ${falta} m, unos ${Math.max(1,Math.round(falta/75))} min`:''}</div>${!v.llega&&t>v.iniAb&&p.k!=='avion'?`<div class="tar">Ya están embarcando: quedan ${Math.max(0,Math.round(fal))} min.</div>`:''}<div class="v3pa">${P.map((x,j)=>`<i class="${j<i?'ok':j===i?'on':''}">${corto(x)}</i>`).join('')}</div>`,sal,salta:p.k==='check'}}
  const corto=x=>({check:'Check-in',lector:'Pasabordo',filtro:'Seguridad',EM:'Migración',IN:'Migración',sala:'Sala',abordo:'Abordar',avion:'Avión',swing:v.llega?'Pasillo':'Sala',maleta:'Maleta',ad:'Salida',fin:'Calle'})[x.k];
  /* respuesta de un pasajero de estos vuelos */
  function dondeVa(q,k,t,o){const n=al(q);if(q.llega)return uno([`Acabo de llegar en el ${n}${q.otro?' de '+q.otro:''}. Voy por mi maleta.`,`Vengo del ${n}. ¿Por aquí se sale?`]);if(o.sent)return `Espero el ${n}${q.otro?' a '+q.otro:''}. Sale a las ${h(q.fin)}.`;return t>q.iniAb?`Voy de afán: el ${n} ya está embarcando en la ${sala(q)}.`:`Voy para la sala ${sala(q)}, a tomar el ${n}${q.otro?' a '+q.otro:''}.`}
  return {opciones,dame,entradas,libres,empieza,paso,sigue,pasa,costo,porque,accion,meta,otra,menu,ve,hud,cuadro,dondeVa,sala,lugarIni,quita(){v=null;P=[];dest=null;cinta=null;hecho={}},yaCheck(){if(paso()&&paso().k==='check'){hecho.check=1;sigue();c.dice('Listo: ya tienes tu pasabordo en el celular.')}},get v(){return v},get cinta(){return cinta},get dest(){return dest},get hecho(){return hecho},get P(){return P},get i(){return i},set i(x){i=x}}
}
