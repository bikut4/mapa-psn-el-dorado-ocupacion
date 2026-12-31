/* «Caminar»: la persona que maneja el usuario. Controles (dedo, teclado y ratón), cámara, línea en el piso, tareas del inspector y
   conversación con los pasajeros. Por dónde se puede pisar lo dice caminar.js; la línea, ruta.js; las tareas del inspector, turno.js.
   Lo que se haga caminando es práctica: no toca el plan del día y se olvida al salir. */
import {Caminar,INICIOS,TODAS,ALTA,nomPuerta} from './caminar.js';
import {ocupa4,vent4} from './c4.js';
import {Y47,DY,EMER8,ESC4,LIBRES,PPU,PUENTE,SALA} from './geo.js';
import {SERV,BANOS} from './interior.js';
import {permitidas,cordon,dueno,salaEn} from './separa.js';
import {EQUIPO} from './revision.js';
import {Red,Linea,largo,recorta,porAscensor} from './ruta.js';
import {Turno} from './turno.js';
import {creaViaje} from './viaje.js';
import {creaMapa} from './mapa.js';
import {Guiado} from './guiado.js';
import {datosMapa} from './mapa_datos.js';
import {NIVEL,K,X,Z} from './planta.js';
const ROL={nal:['🧳','Pasajero nacional'],int:['🌎','Pasajero internacional'],ins:['🦺','Inspector']};
const VA=1.9,CORRE=4.6,Y8=Y47+DY,AMA='#ffd21f';
const uno=L=>L[Math.floor(Math.random()*L.length)];

/* c: marco, E, G, F, cam, api, estado de la página 3D (hora, vuelos) y qué hacer al entrar y salir */
export function creaAndar(c){const {marco,E,G,F,cam,api,VU}=c,PID=E.TR.PID,M=new Caminar(E),R=new Red(M),li=new Linea(E.S),caja=document.createElement('div');
  let on=false,rol='nal',sel='nal',ini=0,ojos=false,corre=false,mias={},puerta=null,hudT=0,avT=0,yo=null,tur=null,via=null,bano=false,linea=null,meta=null,firma='',cerr=null,lado=null,charla=null,dem=new Map(),tU=0,auto=false,trT=0;
  caja.innerHTML=`<div class="v3que" hidden role="dialog" aria-label="Caminar por la terminal"><b>¿Quién quieres ser?</b><div class="v3rol">${Object.entries(ROL).map(([k,[i,n]])=>`<button type="button" data-rol="${k}"><i>${i}</i>${n}</button>`).join('')}</div>
     <label class="v3vu">Tu vuelo<select></select></label>
     <label class="v3in"><span>Empezar en</span><select></select></label>
     <p></p><div class="v3dos"><button type="button" class="v3b" data-a="no">Cancelar</button><button type="button" class="v3b v3si" data-a="si">Empezar a caminar</button></div></div>
   <div class="v3yo" hidden><span></span><button type="button" class="v3b" data-a="ojos"></button><button type="button" class="v3b" data-a="bano" aria-pressed="false" title="Ruta al baño más cercano">🚻 Baño</button><select class="v3b v3dest" aria-label="Pedir la ruta a un lugar"></select><button type="button" class="v3b" data-a="cambia">Cambiar</button><button type="button" class="v3b" data-a="sale">✕ Salir</button>
     <div class="v3tar" hidden><div></div><button type="button" class="v3b" data-a="salta" hidden></button><button type="button" class="v3b v3yc" data-a="yacheck" hidden>Ya hice check-in</button></div><div class="v3avi" hidden role="status"></div></div>
   <div class="v3joy" hidden aria-label="Palanca para caminar"><i></i></div>
   <div class="v3man" hidden><button type="button" class="v3b v3ac" data-a="accion" hidden></button><button type="button" class="v3b v3ha" data-a="habla" hidden>💬 Hablar</button><button type="button" class="v3b v3pu" data-a="puerta" hidden></button><button type="button" class="v3b" data-a="corre" aria-pressed="false">🏃 Correr</button><button type="button" class="v3b" data-a="auto" aria-pressed="false" title="Camina solo por la línea del piso">👣 Seguir la línea</button></div>
   <div class="v3char" hidden role="dialog" aria-label="Conversación"><b></b><p aria-live="polite"></p><div></div></div>`;
  const $=q=>caja.querySelector(q),que=$('.v3que'),barra=$('.v3yo'),avi=$('.v3avi'),tar=$('.v3tar'),joy=$('.v3joy'),man=$('.v3man'),bPu=$('.v3pu'),bHa=$('.v3ha'),cha=$('.v3char'),$t=q=>tar.querySelector(q),$m=q=>man.querySelector(q);while(caja.firstChild)c.antes.before(caja.firstChild);
  const MP=creaMapa({marco,antes:que,barra},datosMapa(E));let don=['',''];
  const sVu=que.querySelector('.v3vu select'),sIn=que.querySelector('.v3in select'),bSal=tar.querySelector('button'),bYa=$t('.v3yc'),bAc=$m('.v3ac'),bAu=$m('[data-a=auto]'),sDe=barra.querySelector('.v3dest');let acc=null;
  const tactil=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
  const hh=t=>api.hhmm(Math.ceil(t-1e-6)),nomP=id=>PID[id]?'este control':id==='PA'||id==='PB'?(api.puntaSala(c.t()).tipo==='nal'?'C7':'B7')+id[1]:nomPuerta(id),nomV=v=>v.nom==='sin número'?'vuelo sin número':v.nom;

  /* el viaje por toda la terminal (viaje.js) */
  const VJ=creaViaje({t:c.t,rol:()=>rol,yo:()=>yo,dice:(...a)=>dice(...a),salta(x){c.salta(x);tU=c.t();dem.clear()},toca(){firma='';sDe._k='';if(on)hudT=0},bano(){bano=true;firma='';boton()},
    lleva(x,y,z){let p=[x,y,z];for(let r=0;r<4;r+=.4){let q=null;for(let a=0;a<6.28&&!q;a+=r?.5:7){const X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r,h=M.suelo(X,Z,y);if(h!==null&&!M.choca(X,Z,h))q=[X,h,Z]}if(q){p=q;break}}yo.x=p[0];yo.y=yo.cy=p[1];yo.z=p[2];yo.huella=[];firma='';linea=null;c.ensucia()},
    sube:(id,y)=>sube(id,y),
    charla(tit,tx,B){finCharla();cha.hidden=false;cha.querySelector('b').textContent=tit;cha.querySelector('p').textContent='«'+tx+'»';cha._b=B;cha._p=[yo.x,yo.z];cha.querySelector('div').innerHTML=B.map((q,i)=>`<button type="button" class="v3b" data-g="${i}">${api.esc(q[0])}</button>`).join('');c.ensucia()}},E,VU,api);
  /* ---- ascensores (v184): las puertas se abren solas; adentro se elige el piso, se cierran, sube y se abren arriba ---- */
  let asV=null,asD='';
  const cabina=(id,y)=>E.TR.ascs.find(a=>a.id===id&&Math.abs(a.y-y)<1&&(!a.tipo||a.tipo===(rol==='ins'?ocupa4(VU,c.t()).tipo||'nal':rol))),enCab=a=>Math.abs(a.y-yo.y)<1&&yo.x>a.x0&&yo.x<a.x1&&yo.z>a.z0&&yo.z<a.z1;
  const ponEn=(a,g)=>{if(a.sin)g=a.tipo==='int'?Math.PI:0;yo.x=a.x-a.nx*.15;yo.z=a.z-a.nz*.15;yo.y=yo.cy=a.y+.03;yo.mira=yo.g=g;yo.huella=[];yo.m=false;firma='';linea=null};
  function sube(id,y){const de=cabina(id,yo.y),a=cabina(id,y);if(asV||!de||!a)return;if(VJ.eva){dice('En una evacuación no se usan los ascensores: siga la línea hasta la escalera.',1,3000);return}if(!enCab(de)){tapa();ponEn(de,Math.atan2(de.nx,de.nz))}asD=id;asV={de,a,t:0,f:0,b:y>de.y};dice(`${asV.b?'Subiendo':'Bajando'} al ${NIVEL(y)}…`,0,2600);c.ensucia()}
  function pasoA(dt){const q=asV,V=E.TR.ascs;for(const a of V)a.quiere=!q&&Math.abs(a.y-yo.y)<1&&Math.hypot(a.x+a.nx*1.2-yo.x,a.z+a.nz*1.2-yo.z)<2.5?1:0;
    if(!q){const d=V.find(enCab);if(!d)asD='';else if(asD!==d.id&&cha.hidden&&!auto){asD=d.id;const w=VJ.accion(yo,c.t());if(w&&w.asc&&d.ys.length>2)w.f()}return}
    q.t+=dt;c.ensucia();if(q.f===0&&q.t>.9){q.f=1;tapa();ponEn(q.a,Math.atan2(q.a.nx,q.a.nz))}
    if(q.f===1&&q.t>1.7){asV=null;dice(`Llegaste al ${NIVEL(q.a.y)}. Ya puedes salir.`)}}
  E.pasaT=id=>on&&!gu?VJ.pasa(id):true;
  sDe.onchange=()=>{const k=sDe.value;sDe._k='';VJ.ve(k);sDe.value='';if(VJ.dest)bano=false;boton();marco.focus({preventScroll:true})};
  /* ---- recorrido guiado (guiado.js): la guía para pasajeros manda la ruta y la persona la camina sola ---- */
  let gu=null,guT=0,vira=0;const velo=document.createElement('div');velo.style.cssText='position:absolute;inset:0;background:#0b1220;opacity:0;pointer-events:none;z-index:3';marco.append(velo);
  const tapa=()=>{velo.style.transition='none';velo.style.opacity=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{velo.style.transition='opacity .7s';velo.style.opacity=0}))};
  function ubicaG(ya){const p=gu.en(gu.s),q=gu.en(gu.s+2.4,true),h=M.suelo(p[0],p[2],p[1]);yo.x=p[0];yo.z=p[2];yo.y=h!==null&&Math.abs(h-p[1])<.7?h:p[1];const dx=q[0]-p[0],dz=q[2]-p[2];if(Math.hypot(dx,dz)>.3)yo.ga=Math.atan2(dx,dz);if(ya){yo.cy=yo.y;yo.g=yo.gm=yo.ga||0;yo.mira=yo.g;yo.d=4.7;yo.inc=-.36;vira=0}}
  function guia(o){if(!o){if(gu){gu=null;marco.classList.remove('guiado');sale()}return}
    if(!o.L){if(gu){if(gu.pon(o)){ubicaG(true);tapa()}ojos=gu.ojos;guT=0;c.ensucia()}return}
    const antes=on;if(!antes)c.guiado();on=true;via=null;tur=null;VJ.quita();F.arma();finCharla();
    /* la ruta trae la altura redondeada: se pone sobre el piso del modelo para que la línea no quede debajo */
    o.L=o.L.map(p=>{const h=M.suelo(p[0],p[2],p[1]);return h!==null&&Math.abs(h-p[1])<.7?[p[0],h,p[2]]:p});gu=new Guiado(o,M);rol=sel=gu.rol;ojos=gu.ojos;linea=null;meta=null;bano=auto=false;mias={};dem.clear();
    yo={x:0,y:0,z:0,cy:0,g:0,mira:0,inc:-.14,s:0,m:false,d:3.1,huella:[]};ubicaG(true);yo.n=M.n;tU=c.t();marco.classList.add('pie','guiado');barra.hidden=man.hidden=joy.hidden=que.hidden=tar.hidden=avi.hidden=true;tapa();guT=0;c.ensucia()}
  function pasoG(dt){const s0=gu.s,salto=gu.paso(dt);ubicaG(salto);if(salto)tapa();yo.m=gu.mueve;yo.s+=gu.s-s0;
    const gira=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(1-Math.exp(-dt*k)),r=Math.max(1,gu.vel/2.4);
    if(!salto){yo.g=gira(yo.g,yo.ga||0,9*r);yo.gm=gira(yo.gm,yo.ga||0,2.6*r)}
    /* si arrastra el dedo mira alrededor; al soltar vuelve de a poco hacia adelante */
    if(mir)vira=yo.mira-yo.gm;else{vira=Math.atan2(Math.sin(vira),Math.cos(vira));if(gu.mueve)vira*=Math.exp(-dt*1.3);yo.mira=yo.gm+vira;if(gu.mueve)yo.inc+=(-.36-yo.inc)*(1-Math.exp(-dt*1.3))}
    yo.cy+=(yo.y-yo.cy)*(1-Math.exp(-dt*12*r));camara(dt);li.pinta(gu.resto(),c.color(rol+'E'));const q=gu.R.find(q=>q[0]>=gu.s-.5);li.rotulos(q&&Math.hypot(q[2]-yo.x,q[4]-yo.z)<90&&Math.abs(q[3]-yo.y)<4?[[q[1],q[2],q[3]+2.3,q[4],q[5]||'#1457b8']]:[]);c.ensucia();
    const n=performance.now();if(n-guT>110){guT=n;c.avisa({n:gu.n,s:gu.s,T:gu.T,quieto:gu.quieto>0,fin:gu.fin,lugar:M.lugar(yo).n})}}

  /* ---- quién quieres ser ---- */
  /* vuelos de ese tipo que se pueden hacer desde ahora: el momento en que empieza el recorrido */
  function vuelos(rol=sel){const t=c.t(),L=[];for(const v of F.V){if(!v||v.remoto||v.a.tipo!==rol||v.sinCam||v.roto)continue;const h=v.llega?v.a.ini+1:v.pax[0].ta;if(h>1e5)continue;if(v.llega?v.fin-5<t:v.fin-7<t)continue;L.push({v,h:Math.max(t,h)})}
    return L.sort((a,b)=>a.h-b.h).slice(0,14)}
  const pinta=()=>{for(const b of que.querySelectorAll('[data-rol]')){const s=b.dataset.rol===sel;b.classList.toggle('on',s);b.setAttribute('aria-pressed',s)}
    que.querySelector('.v3vu').hidden=sel==='ins';if(sel!=='ins'){if(tur){tur=null;F.k='';F.arma()}const L=VJ.opciones(sel,c.t()),g=(n,f)=>{const q=L.filter(f);return q.length?`<optgroup label="${n}">${q.map(q=>`<option value="${q.v}">${api.esc(q.x)}</option>`).join('')}</optgroup>`:''};sVu.innerHTML=g('Salidas, Terminal 1',q=>!q.llega&&!q.t2)+g('Salidas, Terminal 2',q=>!q.llega&&q.t2)+g('Llegadas',q=>q.llega)+`<option value="">Sin vuelo: caminar libre</option>`}ajusta()};
  const deRol=k=>sel==='ins'||!k||dueno(F,k,c.t())===sel;
  const ajusta=()=>{const libre=sel==='ins'||!sVu.value;{const v=libre?null:VJ.dame(sVu.value),L=v?VJ.entradas(v):[...VJ.libres(sel),...INICIOS.map((l,i)=>['S:'+i,'Swing gate · '+l[0],l[5]]).filter(q=>deRol(q[2]))],k=(v?v.i:'libre'+sel+L.length+L.map(q=>q[0]).join());que.querySelector('.v3in').hidden=!L.length;que.querySelector('.v3in span').textContent=v?'Entrar por':'Empezar en';if(sIn._k!==k){sIn._k=k;sIn.innerHTML=L.map(q=>`<option value="${q[0]}">${api.esc(q[1])}</option>`).join('')}}que.querySelector('p').textContent=(sel==='ins'?'En el piso verás la ruta a la puerta que sigue, y arriba el orden de los cambios. Las puertas esperan a que tú las muevas, y los pasajeros también. Es una práctica: no cambia el plan del día. ':libre?'Camina por donde quieras y usa «Ir a…» para pedir una ruta. ':'Sigue la línea del piso: te lleva por cada control hasta tu sala y el avión. ')+(tactil?'Camina con la palanca y desliza el dedo para mirar.':'Camina con W, A, S y D o las flechas, mira arrastrando con el ratón, corre con Mayús, E para puertas y controles, y H para hablar.')};
  sVu.onchange=ajusta;
  const pideRol=()=>{finCharla();F.arma();sel=rol;pinta();que.hidden=false};
  que.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.rol){sel=b.dataset.rol;pinta()}else{que.hidden=true;if(b.dataset.a==='si'){ini=sIn.value;rol=sel;entra(rol!=='ins'&&sVu.value!==''?sVu.value:null)}}};
  const dice=(x,mal,mas=0)=>{avi.textContent=x;avi.hidden=!x;avi.classList.toggle('mal',!!mal);avT=performance.now()+mas};

  /* el mismo vuelo dentro del swing gate */
  const deSwing=()=>{const v=VJ.v;return v&&v.sg?F.V.find(q=>q&&!q.remoto&&q.a.tk===v.tk)||null:null};
  /* de dónde sale la persona según su vuelo */
  function partida(v){if(v.llega){const q=E.tele[v.a.psn],f=q.E,b=PUENTE[v.a.psn],a=b.s?[b.x,b.s*16.5]:[1.6,0];return [0,f[0],f[1],f[2],Math.atan2(a[0]-f[0],a[1]-f[2])]}
    const p=v.ing.P[0];return [0,148.5,Y8,p[1],-Math.PI/2]}
  function entra(vu=null){const antes=on;if(tur){F.k='';F.arma();tur=null}c.entra(antes);on=true;via=null;F.arma();let I;if(typeof ini==='string'&&ini[0]==='S'&&!vu){VJ.quita();I=INICIOS[+ini.slice(2)]}else{const q=VJ.empieza(vu,ini||null,c.t());if(Math.abs(q.h-c.t())>.05)c.salta(q.h);I=q.I;if(q.swing){const w=deSwing();I=w?partida(w):VJ.lugarIni('P:140:-128:8.7');if(w)via={i:w.i}}}const [n,x,y,z,g]=I;
    /* el punto libre más cercano: puede haber una silla o un mostrador */
    let p=null;for(let r=0;r<4&&!p;r+=.3)for(let a=0;a<6.28&&!p;a+=r?.5:7){const X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r,h=M.suelo(X,Z,y);if(h!==null&&!M.choca(X,Z,h))p=[X,h,Z]}
    p=p||[x,y,z];M.suelo(p[0],p[2],p[1]);yo={x:p[0],y:p[1],z:p[2],n:M.n,cy:p[1],g,mira:g,inc:-.1,s:0,m:false,d:3.1,huella:[]};mias={};puerta=null;corre=false;auto=false;bano=false;linea=null;firma='';sDe._k='';dem.clear();finCharla();tU=c.t();
    if(rol==='ins')tur=new Turno(F,c.t());
    marco.classList.add('pie');barra.hidden=man.hidden=false;joy.hidden=!tactil;mPal.x=mPal.y=0;boton();dice('');hud(true);c.ensucia();marco.focus({preventScroll:true})}
  function sale(){que.hidden=true;if(!on)return false;on=false;marco.classList.remove('pie');barra.hidden=man.hidden=joy.hidden=avi.hidden=tar.hidden=true;finCharla();for(const id in mias)if(EMER8[id]||SERV[id])E.puertas[id].quiere=0;mias={};if(tur){tur=null;F.k=''}via=null;MP.quita();VJ.quita();auto=false;linea=null;li.pinta(null);li.rotulos([]);dem.clear();tec.clear();yo=null;c.sale();return true}
  const boton=()=>{barra.querySelector('[data-a=ojos]').textContent=ojos?'🧍 Desde atrás':'👁 Mis ojos';for(const [q,s] of [[man.querySelector('[data-a=corre]'),corre],[barra.querySelector('[data-a=bano]'),bano],[man.querySelector('[data-a=auto]'),auto]]){q.classList.toggle('on',s);q.setAttribute('aria-pressed',s)}};

  /* ---- puertas ---- */
  /* abierta de verdad según el plan o lo que movió el inspector, sin contar que se abra un momento al pasar */
  /* lo nacional y lo internacional no se juntan: cada pasajero solo cruza las puertas de su lado o las de su vuelo (separa.js) */
  let pm=null,pmK='';const permiso=()=>{const v=viaV()||deSwing(),t=c.t(),k=rol+(v?v.i:'')+'|'+Math.floor(t)+F.k;if(k!==pmK){pmK=k;pm=permitidas(F,TODAS,ALTA,rol,v,t)}return pm};
  const veda=id=>rol!=='ins'&&!permiso().has(id);M.veda=id=>on&&veda(id);M.cordon=(x,z,y)=>on&&rol!=='ins'&&cordon(rol,permiso().bajar,x,z,y);
  const esta=id=>tur&&tur.maneja(id)?tur.esta(id,c.t()):ESC4[id]?!veda(id)&&abre4(id):id in mias?mias[id]:EMER8[id]||SERV[id]||veda(id)?false:LIBRES[id]?true:PPU[id]?c.puente(id):c.plan(id);
  /* esclusas de la C4 / B4: abre la del tipo de vuelo que tiene la sala; vacía, la del pasajero que camina */
  const otra4=id=>id==='C4N'?'C4I':'C4N',abre4=id=>{const e=ocupa4(VU,c.t()),q=id==='C4N'?'nal':'int';if(e.tipo)return e.tipo===q&&mias[id]!==false;return id in mias?mias[id]:!mias[otra4(id)]&&on&&rol===q};
  function mueveP(){if(!puerta||rol!=='ins')return;const id=puerta,dn=(api.st().danos||{})[id];if(dn){dice(`${mayus(nomP(id))} está dañada: no se puede mover.`,1);return}const ab=!esta(id),v=ab?'Abriste':'Cerraste';
    if(ESC4[id]&&ab){const e=ocupa4(VU,c.t()),q=id==='C4N'?'nal':'int',ot=otra4(id);if(e.tipo&&e.tipo!==q){dice(`No se puede abrir: la sala tiene ${e.n} pasajeros ${e.tipo==='nal'?'nacionales':'internacionales'}. Primero debe quedar vacía.`,1,3500);return}if(esta(ot)){dice('No se puede: la otra esclusa está abierta. Ciérrala primero.',1,3000);return}}
    if(!tur.maneja(id)){mias[id]=ab;c.puertas();dice(`${v} ${nomP(id)}.`)}
    else{const pasan=!ab&&c.pasan(id),r=tur.mueve(id,ab,c.t());c.puertas();
      if(r.hecha)hecha(r.hecha);else if(r.pronto)dice(`${v} ${nomP(id)} antes de tiempo: el plan la pide desde las ${hh(r.pronto.lo)}.`,1);else dice(`${v} ${nomP(id)}, pero el plan no pide ese cambio ahora.`,1);if(pasan)dice(avi.textContent+' Todavía hay pasajeros pasando.',1)}
    firma='';hud(true);c.ensucia()}
  const mayus=x=>x[0].toUpperCase()+x.slice(1);
  function hecha(q){const tarde=q.h-q.hi,s=tur.pend()[0];dice(`✓ ${q.rev?`${q.rev.bloque?'Bloque central revisado':q.rev.nodos?'Pasillo revisado':'Sala '+q.rev.pasa+' revisada'}`:`${q.ab?'Abriste':'Cerraste'} ${nomP(q.id)}`}${tarde>1?`, ${Math.ceil(tarde)} min tarde`:' a tiempo'}.${s?' Sigue: '+tarea(s)+'.':''}`,tarde>1,1500);firma=''}
  const tarea=q=>q.rev?(q.rev.bloque?`revisar el ${q.rev.que}`:q.rev.nodos?'revisar el pasillo':'revisar la sala '+q.rev.pasa):`${q.ab?'abrir':'cerrar'} ${nomP(q.id)}`;
  const accion=a=>{if(a==='sale')c.fuera();if(a==='cambia')pideRol();if(a==='ojos'){ojos=!ojos;boton()}if(a==='corre'){corre=!corre;boton()}if(a==='auto'){auto=!auto;boton()}if(a==='accion'&&acc&&!acc.off){const f=acc.f;acc=null;f();hud(true)}if(a==='yacheck'){VJ.yaCheck();hud(true)}if(a==='puerta')mueveP();if(a==='habla')habla();if(a==='bano'){bano=!bano;firma='';boton();hud(true)}if(a==='salta'&&bSal.t){c.salta(bSal.t);if(tur)tur.t=bSal.t;firma='';hud(true)}c.ensucia()};
  barra.onclick=man.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a)accion(a)};

  /* ---- palanca, mirar y teclado ---- */
  const mPal={x:0,y:0,id:null},perilla=joy.firstChild;
  const pal=e=>{const r=joy.getBoundingClientRect(),R=r.width*.36;let x=(e.clientX-r.left-r.width/2)/R,y=(e.clientY-r.top-r.height/2)/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}mPal.x=x;mPal.y=y;perilla.style.transform=`translate(${x*R}px,${y*R}px)`};
  const suelta=e=>{if(e.pointerId!==mPal.id)return;mPal.x=mPal.y=0;mPal.id=null;perilla.style.transform=''};
  joy.addEventListener('pointerdown',e=>{e.preventDefault();mPal.id=e.pointerId;joy.setPointerCapture(e.pointerId);pal(e)});joy.addEventListener('pointermove',e=>{if(e.pointerId===mPal.id)pal(e)});joy.addEventListener('pointerup',suelta);joy.addEventListener('pointercancel',suelta);joy.addEventListener('contextmenu',e=>e.preventDefault());
  let mir=null;const cv=c.cv;
  cv.addEventListener('pointerdown',e=>{if(on&&!mir){mir={id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)}});
  cv.addEventListener('pointermove',e=>{if(!on||!mir||e.pointerId!==mir.id)return;const k=e.pointerType==='mouse'?.0042:.0062;yo.mira-=(e.clientX-mir.x)*k;yo.inc=Math.max(-1,Math.min(.75,yo.inc-(e.clientY-mir.y)*k*.7));mir.x=e.clientX;mir.y=e.clientY;c.ensucia()});
  for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(mir&&e.pointerId===mir.id)mir=null});
  const tec=new Set(),VALE={KeyW:1,KeyA:1,KeyS:1,KeyD:1,ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1,ShiftLeft:1,ShiftRight:1};
  addEventListener('keydown',e=>{if(!on||!que.hidden||/^(TEXTAREA)$/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(!e.repeat){if(e.code==='KeyE'){if(acc&&!acc.off)accion('accion');else mueveP();e.preventDefault()}if(e.code==='KeyH'){habla();e.preventDefault()}if(e.code==='KeyM'){MP.b.onclick();e.preventDefault()}}if(!VALE[e.code])return;tec.add(e.code);e.preventDefault();e.stopPropagation()},true);
  addEventListener('keyup',e=>tec.delete(e.code));addEventListener('blur',()=>tec.clear());

  /* punto de la línea que queda d metros adelante: seguirlo mantiene a la persona sobre ella, aunque la línea doble en una puerta */
  function adel(d){for(let i=1;i<linea.length;i++){const a=linea[i-1],b=linea[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l>=d){const k=d/l;return [a[0]+(b[0]-a[0])*k,0,a[2]+(b[2]-a[2])*k]}d-=l}return linea[linea.length-1]}
  /* ---- un cuadro ---- */
  /* dentro de la sala C4 / B4, de su escalera o del hall entre las dos esclusas */
  const en4=()=>yo.y<Y8-.4?yo.x>85&&yo.x<119.8&&yo.z>-12.4&&yo.z<12.4&&(yo.y<3||yo.x>101&&yo.z>2.9&&yo.z<5.8):yo.y<Y8+1&&yo.x>105.4&&yo.x<121.5&&yo.z>.5&&yo.z<9.3&&(yo.x>118.2||yo.z>2.9&&yo.z<5.8);
  function paso(dt){if(!on||!yo)return;if(gu){pasoG(dt);return}if(rol!=='ins'&&!asV&&en4()){const e=ocupa4(VU,c.t());if(e.tipo&&e.tipo!==rol){yo.x=119.85;yo.z=rol==='int'?-2:11.6;yo.y=yo.cy=Y8+.03;yo.huella=[];yo.m=false;linea=null;firma='';tapa();dice(`La sala C4 y B4 pasó a vuelos ${e.tipo==='int'?'internacionales':'nacionales'}: el personal te acompañó a tu zona.`,1,4500)}}const T=k=>tec.has(k)?1:0;let ad=T('KeyW')+T('ArrowUp')-T('KeyS')-T('ArrowDown')-mPal.y,la=T('KeyD')-T('KeyA')+mPal.x;
    const giro=T('ArrowRight')-T('ArrowLeft');if(giro){yo.mira-=giro*2*dt;c.ensucia()}
    pasoA(dt);if(asV)ad=la=0;let l=Math.hypot(ad,la);yo.m=false;let tope=9;const deAuto=auto&&!asV&&l<.12&&cha.hidden&&linea&&linea.length>1;
    if(auto&&!asV&&cha.hidden){const s=porAscensor(linea,yo);if(s){const b=s[1]>yo.y;VJ.lleva(...s);dice(`${b?'Subiste':'Bajaste'} en ascensor al ${NIVEL(s[1])}.`);traza();return}}
    if(deAuto){const D=adel(yo.q>4?.15:.75),X=D[0]-yo.x,Zz=D[2]-yo.z,g=Math.atan2(X,Zz),d=Math.atan2(Math.sin(g-yo.mira),Math.cos(g-yo.mira));if(largo(linea)>.7){yo.mira+=d*(1-Math.exp(-dt*3.2));const g2=g-yo.mira;ad=Math.cos(g2);la=-Math.sin(g2);l=1;tope=Math.max(.02,Math.hypot(X,Zz))}}else if(auto&&l>.5){auto=false;boton()}
    for(const q of E.TR.cintasP)if(yo.x>q[0]&&yo.x<q[1]&&yo.z>q[2]&&yo.z<q[3]&&Math.abs(yo.y-q[4])<.5){M.anda(yo,q[5]*.75*dt,0);c.ensucia()}
    if(l>.12){if(l>1){ad/=l;la/=l;l=1}yo.mira-=mPal.x*Math.abs(mPal.x)*1.25*dt; /* con un solo dedo también se voltea */
      const s=Math.sin(yo.mira),k=Math.cos(yo.mira),v0=(corre||T('ShiftLeft')||T('ShiftRight')?CORRE:VA)*(deAuto?1.25:1)*dt,v=Math.min(tope,v0),dx=(s*ad-k*la)*v,dz=(k*ad+s*la)*v,h=M.anda(yo,dx,dz);if(deAuto)yo.q=h<v*.2?(yo.q||0)+1:0;
      const g=Math.atan2(dx,dz),d=Math.atan2(Math.sin(g-yo.g),Math.cos(g-yo.g));yo.g+=d*(1-Math.exp(-dt*11));yo.s+=h;yo.m=h>v*.12;
      if(yo.m){const H=yo.huella;if(!H.length||yo.s-H[H.length-1].s>.15)H.push({x:yo.x,y:yo.y,z:yo.z,s:yo.s});if(H.length>20)H.shift()}
      if(yo.tope&&PID[yo.tope]){if(!deAuto||!acc)dice(VJ.porque(yo.tope),1)}else if(yo.tope&&!abre(yo.tope))dice(rol==='ins'?`${mayus(nomP(yo.tope))} está dañada y no abre.`:`${mayus(nomP(yo.tope))} ${M.veda(yo.tope)?`no es para tu vuelo o es de pasajeros ${rol==='nal'?'internacionales':'nacionales'}`:'está cerrada'}: por aquí no puedes pasar.`,1);if(charla&&Math.hypot(charla.o.x-yo.x,charla.o.z-yo.z)>3.6)finCharla();c.ensucia()}
    if(Math.abs(yo.cy-yo.y)>.002){yo.cy+=(yo.y-yo.cy)*(1-Math.exp(-dt*12));c.ensucia()}
    /* los que se quedaron hablando o esperando aprietan el paso hasta alcanzar a su grupo */
    const t=c.t(),dT=t-tU;tU=t;if(Math.abs(dT)>2)dem.clear();else if(dT>0)for(const [k,d] of dem){if(d.q)d.d+=dT;else if((d.d-=dT*.35)<=0)dem.delete(k)}
    if(rol==='ins'&&(!tur||tur.eq!==F.eq))tur=new Turno(F,t);
    if(tur){const r=tur.revisa(t,yo);if(r){if(r.hecha)hecha(r.hecha);if(r.punto)firma='';c.puertas()}}
    VJ.cuadro(dt,yo,t);if(cha._b&&!cha.hidden&&Math.hypot(cha._p[0]-yo.x,cha._p[1]-yo.z)>4){cha.hidden=true;cha._b=null}
    camara(dt);if(performance.now()-avT>4200&&!avi.hidden)dice('');hud();if(linea)recorta(linea,yo);li.pinta(linea,color());
    MP.pinta({x:yo.x,y:yo.y,z:yo.z,mira:yo.mira,linea,meta:linea&&linea.length?linea[linea.length-1]:null,color:color(),lugar:don[0],piso:don[1]})}
  /* desde atrás, la cámara se acerca si hay una pared; con «Mis ojos» va a la altura de los ojos */
  function camara(dt){const s=Math.sin(yo.mira),k=Math.cos(yo.mira),ci=Math.cos(yo.inc),si=Math.sin(yo.inc),y=yo.cy+1.6;let d=0;
    if(!ojos){const tope=3.3;for(d=.3;d<tope;d+=.15){const x=yo.x-s*d*ci,z=yo.z-k*d*ci,yy=Math.max(yo.cy+.35,y+.25-si*d);if(M.choca(x,z,yy-.9,.13)||yy>yo.cy+3.1)break}d=Math.max(0,d-.2);d=d>yo.d?Math.min(d,yo.d+dt*4):d}yo.d=d;
    if(Math.abs((yo.du??-1)-d)>.004){yo.du=d;c.ensucia()}
    cam.position.set(yo.x-s*d*ci+(d?0:s*.12),d?Math.max(yo.cy+.35,y+Math.min(.25,d*.2)-si*d):y,yo.z-k*d*ci+(d?0:k*.12));cam.lookAt(cam.position.x+s*ci,cam.position.y+si,cam.position.z+k*ci)}
  function dibuja(){lado=null;if(!on||!yo)return;const o={x:yo.x,z:yo.z,f:0,h:yo.y-Y47,g:yo.g,m:yo.m,s:yo.s,pose:24};
    if(!ojos&&yo.d>.65){if(rol==='ins')G.ponE('ins',o,EQUIPO[0][1]);else{G.ponE(rol==='nal'?'m1':'f1',o,{ar:rol==='nal'?'#f2b632':'#d9486e',ab:'#26364f',col:AMA});const p=G.L[G.L.length-1];p.mal=true;p.mv=yo.m;p.cm='#20466e';if(yo.m){p.a+=12;p.b+=12}}}
    /* el inspector nunca va solo: seguridad lo sigue un paso atrás y a un lado, para no tapar la vista */
    if(rol==='ins'){let q=null;for(const h of yo.huella)if(yo.s-h.s>=1)q=h;if(q){const i=yo.huella.indexOf(q),r=yo.huella[i+1]||q,f=r.s>q.s?Math.min(1,(yo.s-1-q.s)/(r.s-q.s)):0,h=q.y+(r.y-q.y)*f;let x=q.x+(r.x-q.x)*f,z=q.z+(r.z-q.z)*f;const a=Math.atan2(yo.x-x,yo.z-z);
      let w=0;for(const l of [1.15,.9,.65,-1.15,-.9]){const X=x+Math.cos(a)*l,Z=z-Math.sin(a)*l;if(M.suelo(X,Z,h)!==null&&!M.choca(X,Z,h)){w=l;break}}yo.lado=(yo.lado??w)+(w-(yo.lado??w))*.12;x+=Math.cos(a)*yo.lado;z-=Math.sin(a)*yo.lado;G.ponE('seg',{x,z,f:0,h:h-Y47,g:a,m:yo.m,s:yo.s+.5,pose:24},EQUIPO[1][1])}}}

  /* ---- los demás pasajeros: hora propia si se demoraron, y se apartan si uno se les acerca ---- */
  const cl=(v,k)=>v.i*1000+k,hora=(v,k,t)=>{const d=on&&dem.size&&dem.get(cl(v,k));return d?t-d.d:t};
  function trata(v,k,o){if(!on||!yo)return;const y=Y47+o.h+o.f*DY,dx=o.x-yo.x,dz=o.z-yo.z,d=Math.hypot(dx,dz);if(d>2.6||Math.abs(y-yo.y)>.9)return;const D=dem.get(cl(v,k));
    if(D&&D.q){o.m=0;if(!o.sent){o.g=Math.atan2(-dx,-dz);if(!o.pose)o.pose=24}}
    else if(!o.sent&&d<.85&&d>.01){const e=(.85-d)/d,X=o.x+dx*e,Z=o.z+dz*e;if(!M.muro(X,Z,y,.2)){o.x=X;o.z=Z}}
    if(!lado||d<lado.d)lado={d,v,k,o:{...o},y}}

  /* ---- conversación ---- */
  const az=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
  /* algunos se acercan con una pregunta: a quién le toca es siempre lo mismo para la misma persona */
  const duda=(v,k)=>az(v.semilla+61,k)<.22?['bano','sala','hora','maleta'][Math.floor(az(v.semilla+62,k)*4)]:null;
  const PREG={bano:'Disculpe, ¿dónde queda el baño?',sala:'Disculpe, ¿voy bien por aquí?',hora:'Disculpe, ¿a qué hora es mi vuelo?',maleta:'Disculpe, ¿tengo que recoger mi maleta aquí?'};
  function dondeVa(v,k,o){if(v.T)return VJ.dondeVa(v,k,c.t(),o);const n=nomV(v);if(v.llega){const a=v.a.tipo==='int'?'migración':'llegadas nacionales';return !dem.get(cl(v,k))?.m?`Llegué en el ${n}. Estoy esperando a que abran la puerta para ir a ${a}.`:uno([`Acabo de llegar en el ${n}. Voy para ${a}.`,`Vengo del ${n} y sigo la fila hacia ${a}.`])}
    const s=api.sala(v.a);if(c.t()>=v.iniAb&&!o.sent)return `Estoy abordando el ${n}, por la ${v.a.psn}.`;if(o.sent||c.t()>v.pax[k].ta+v.ing.L/62)return `Espero el ${n} en la sala ${s}. Sale a las ${hh(v.fin)}.`;return `Voy para la sala ${s}, a tomar el ${n}.`}
  function habla(){if(charla){finCharla();return}if(!lado||lado.d>2.5)return;const {v,k,o}=lado,id=cl(v,k),d=dem.get(id)||{d:0};d.m=o.m;d.q=1;dem.set(id,d);charla={v,k,o,id,p:rol==='ins'?duda(v,k):null};yo.mira=Math.atan2(o.x-yo.x,o.z-yo.z);yo.g=yo.mira;yo.ult=id;
    dilo(charla.p?PREG[charla.p]:uno(rol==='ins'?['Buenas, inspector. ¿Pasa algo?','Buenos días. ¿Todo en orden?','Dígame.']:['Hola.','Hola, ¿qué tal?','¿Sí?']))}
  function finCharla(espera){if(charla){const d=dem.get(charla.id);if(d&&!espera)d.q=0}charla=null;cha.hidden=true;cha._b=null}
  function cercaBano(){const t=yo;let m=null;const LB=[...BANOS.map(b=>[b[0],b[1],b[2]?Y8:Y47,b[3]]),...E.TR.banos.map(b=>[X(b[0]),Z(b[1]),b[2],b[3]])].map(b=>[Math.hypot(b[0]-t.x,b[1]-t.z)+Math.abs(b[2]-t.y)*6,b]).sort((a,b)=>a[0]-b[0]).slice(0,5);for(const [d0,b] of LB){if(m&&m.d<d0)break;const y=b[2],L=R.busca([t.x,t.y,t.z],[[b[0],y,b[1]]],pasa);if(!L)continue;const d=largo(L);if(!m||d<m.d)m={d,L,b}}return m}
  function dilo(txt){const {v,k,o,p}=charla;cha.hidden=false;cha.querySelector('b').textContent=`${v.a.tipo==='int'?'Pasajero internacional':'Pasajero nacional'} · ${nomV(v)}`;cha.querySelector('p').textContent='«'+txt+'»';
    const B=[];if(rol==='ins'){if(p==='bano')B.push(['Indicarle el baño','rb']);if(p==='sala')B.push(['Indicarle el camino','rs']);if(p==='hora')B.push(['Decirle la hora','rh']);if(p==='maleta')B.push(['Explicarle','rm']);if(!p)B.push(['¿Para dónde va?','va']);B.push(['Espere aquí, por favor','es'],['Siga, por favor','si'])}
      else B.push(['¿Para dónde va?','va'],['¿Voy bien por aquí?','yb'],['¿Dónde hay un baño?','yw'],['Gracias','si']);
    cha.querySelector('div').innerHTML=B.map(([t,a])=>`<button type="button" class="v3b" data-c="${a}">${t}</button>`).join('');c.ensucia()}
  cha.onclick=e=>{const bg=e.target.closest('[data-g]');if(bg&&cha._b){const f=cha._b[+bg.dataset.g][1];cha.hidden=true;cha._b=null;if(f)f();c.ensucia();return}const a=e.target.closest('button')?.dataset.c;if(!a||!charla)return;const {v,k,o}=charla;
    if(a==='si'){finCharla();return}if(a==='es'){dice('Se queda esperando. Háblale otra vez y dile que siga.');finCharla(true);return}
    if(a==='va'){dilo(dondeVa(v,k,o));return}
    if(a[0]==='r'){charla.p=null;if(a==='rb'){const b=cercaBano();dilo(b?uno(['¡Ah, ya lo vi! Muchas gracias.','Gracias, muy amable.']):'Uy, entonces espero un poco. Gracias.');if(!b)dice('Con las puertas como están, no hay un baño al que se llegue desde aquí.',1)}
      if(a==='rs')dilo(v.llega?`Entonces sigo derecho a ${v.a.tipo==='int'?'migración':'llegadas nacionales'}. Gracias.`:`Listo, la sala ${v.T?VJ.sala(v):api.sala(v.a)}. Gracias.`);if(a==='rh')dilo(v.llega?'Ah, cierto, ya llegué. ¡Gracias!':`A las ${hh(v.fin)}. Alcanzo sin problema, gracias.`);if(a==='rm')dilo(v.a.tipo==='int'&&v.llega?'Ah, primero migración y después las maletas. Gracias.':v.llega?'Listo, la recojo en llegadas. Gracias.':'Ah, la maleta ya va en el avión. Gracias.');return}
    if(a==='yb'){const g=meta&&linea?largo(linea):null;dilo(!via&&!bano&&!meta?'¿Y para dónde va? Mire los letreros de las salas.':cerr?`Creo que sí, pero ${nomP(cerr)} está cerrada. Toca esperar.`:g===null?'No sabría decirle. Pregúntele al inspector.':g<6?'Sí, ya casi llega.':`Sí, siga derecho por la línea. Le faltan unos ${Math.round(g/5)*5} metros.`)}
    if(a==='yw'){const b=cercaBano();if(b){bano=true;firma='';boton();dilo(`Sí, los ${b.b[3].replace(/^B/,'b').replace('c7/b7','C7/B7')}, a unos ${Math.max(5,Math.round(b.d/5)*5)} metros. Siga la línea.`)}else dilo('Por aquí no hay ninguno abierto. Toca esperar a que abran la puerta.')}};

  /* ---- la línea del piso ---- */
  const color=()=>bano?'#38a3ff':rol==='ins'?AMA:c.color(rol+(viaV()?.llega?'D':'E'));
  const viaV=()=>via&&F.V[via.i];
  /* el inspector pasa libremente por todas las puertas (decisión del usuario): se abren a su paso y vuelven a cerrar; solo lo detiene una dañada */
  const abre=id=>on&&!PID[id]&&(gu||rol==='ins')&&(api.st().danos||{})[id]!=='c'&&!(ESC4[id]&&esta(otra4(id)))&&yo&&(()=>{const d=TODAS[id],e=d.e==='x',u=Math.max(0,Math.abs(e?yo.z-d.z:yo.x-d.x)-d.a/2+.4),v=Math.abs(e?yo.x-d.x:yo.z-d.z);return Math.abs(yo.y-(ALTA(id)?Y8:Y47))<1&&u<.5&&v<(yo.m?corre||tec.has('ShiftLeft')||tec.has('ShiftRight')?3.4:2.2:1.2)})();
  M.libre=abre;
  const pasa=id=>PID[id]?VJ.costo(id):rol==='ins'?(api.st().danos||{})[id]==='c'?Infinity:esta(id)?0:ESC4[id]&&esta(otra4(id))?Infinity:EMER8[id]||SERV[id]?60:3:esta(id)?0:Infinity;
  function adonde(){const t=c.t();if(VJ.v&&!via&&VJ.paso()?.k==='swing'){const w=deSwing();if(w)via={i:w.i}}
    if(via&&via.fin&&VJ.v&&VJ.paso()?.k==='swing'){via=null;VJ.sigue()}
    const v=viaV(),mt=VJ.dest||(!tur&&!(via&&VJ.paso()?.k==='swing')?VJ.meta():null);if(mt)return VJ.otra(mt,yo);
    if(tur){const q=tur.pend()[0];if(!q)return null;if(q.rev){const i=q.v.findIndex(x=>!x),p=q.P[i<0?0:i];return {P:[[p[0],p[2]?Y8:Y47,p[1]]],n:p[3]?'Revisa: '+p[3]:'Revisa aquí',cl:'r'+q.rev.id+i}}return {P:[[q.m.x,q.m.f?Y8:Y47,q.m.z]],n:'',cl:'p'+q.id+q.h}}
    if(!v)return null;if(v.llega){const x=[...v.tr].reverse().find(x=>x.ok&&x.t<=t+.01)||v.tr.find(x=>x.ok);return {P:[[147.5,Y47,v.a.tipo==='int'?-11:11.4]],n:v.a.tipo==='int'?'Migración':'Llegadas nacionales',g:x?x.c.c.P:v.base.c.P,cl:'l'}}
    const S=v.S;if(t<v.iniAb){const b=S.bl[S.bl.length-1];return {P:[[(b.x0+b.x1)/2,S.f?Y8:Y47,b.a]],n:'Sala '+api.sala(v.a),g:v.ing.P,cl:'s',sala:1}}
    const f=E.tele[v.a.psn],q=f.k>=.9&&f.B&&!v.a.bus;return {P:[[f.E[0],f.E[1],f.E[2]]],mas:q?[f.B[0],f.B[1],f.B[2]]:null,n:v.a.bus?'Bus de la '+v.a.psn:'Avión de la '+v.a.psn,g:Object.values(v.ab)[0].P,cl:'a'}}
  /* solo se busca otra vez si cambió el destino, si se movió una puerta o si uno se salió de la línea */
  function traza(){let a=adonde();if(bano){if(firma!=='b'||!linea||recorta(linea,yo)>1.6){const b=cercaBano();if(!b){bano=false;boton();dice('Con las puertas como están, no hay un baño al que se llegue desde aquí.',1)}else{linea=b.L;meta={P:[b.L[b.L.length-1]],n:'Baños',cl:'b'};firma='b';cerr=null}}if(bano&&linea&&largo(linea)<1.5){bano=false;firma='';boton();dice('Llegaste al baño.')}if(bano)return}
    meta=a;if(!a){linea=null;cerr=null;firma='';return}
    let f=a.cl;for(const id in TODAS)f+=esta(id)?1:0;const lejos=yo.x<-2||yo.x>151||Math.abs(yo.z)>17;if(f===firma&&linea&&(recorta(linea,yo)<(lejos?3.5:1.6)||performance.now()-trT<1200))return;trT=performance.now();firma=f;cerr=null;const de=[yo.x,yo.y,yo.z],t0=c.t();
    /* si el destino es de la otra zona, se dice de una vez, sin buscar por todo el edificio */
    if(rol!=='ins'&&VJ.dest&&/C4/.test(VJ.dest.n)){const e=ocupa4(VU,t0);if(e.tipo&&e.tipo!==rol){linea=null;dice(`La sala C4 y B4 tiene ahora vuelos ${rol==='nal'?'internacionales':'nacionales'}, con ${e.n} pasajeros. Queda vacía a las ${hh(Math.max(...e.F.map(f=>vent4(f.v)[1])))}.`,1,4000);VJ.ve('-');return}}
    if(rol!=='ins'&&VJ.dest){const k=/ \/ /.test(VJ.dest.n)&&salaEn(a.P[0][0],a.P[0][2],a.P[0][1]>8),q=k?dueno(F,k,t0):VJ.zona(VJ.dest.n,a.P[0]);if(q!==rol&&(k||q)){linea=null;dice(k?`A esta hora «${VJ.dest.n}» es de vuelos ${rol==='nal'?'internacionales':'nacionales'}.`:`«${VJ.dest.n}» queda en la zona ${q==='int'?'internacional':'nacional'}: para ir allá elige un pasajero ${q==='int'?'internacional':'nacional'}.`,1,3500);VJ.ve('-');return}}
    linea=R.busca(de,a.P,pasa,a.g);
    if(!linea&&rol!=='ins'){linea=R.busca(de,a.P,id=>PID[id]?VJ.costo(id):EMER8[id]||SERV[id]||veda(id)?Infinity:esta(id)?0:viaV()?40:Infinity,a.g);if(linea)cerr=linea.pu.find(id=>!PID[id]&&!esta(id))||null}
    if(!linea&&VJ.dest&&on){dice(/ \/ /.test(VJ.dest.n)?`«${VJ.dest.n}» está cerrada a esta hora: abre para su próximo vuelo.`:Object.keys(VJ.ya).length&&rol!=='ins'?`Ya pasaste ${VJ.ya.IN?'migración':Object.keys(VJ.ya).some(k=>/filtro/.test(k))?'el control de seguridad':VJ.ya.EM?'migración':'el lector de pasabordo'}: de aquí no te puedes devolver a «${VJ.dest.n}».`:`No hay camino a «${VJ.dest.n}» desde aquí con este recorrido${rol==='nal'?': puede ser zona internacional o la otra terminal':': puede ser zona nacional o la otra terminal'}.`,1,3000);VJ.ve('-')}
    if(linea&&a.mas)linea.push(a.mas)}

  /* ---- textos ---- */
  function hud(ya){const n=performance.now();if(!ya&&n-hudT<180)return;hudT=n;traza();const L=M.lugar(yo),fuera=yo.x<-2||yo.x>151||Math.abs(yo.z)>45||yo.y<3,niv=fuera?NIVEL(yo.y):yo.y>Y47+3.8?'nivel 8.70':yo.y>Y47+.3?'entre niveles':'nivel 4.70',id=M.cerca(yo),t=c.t();
    don=[L.n,niv];const tx=`${ROL[rol][0]} ${L.n} · ${niv}`,s=barra.firstChild;if(s.textContent!==tx)s.textContent=tx;
    /* tareas o recorrido */
    let h='',sal=null,Q=[];const falta=linea?Math.max(0,Math.round(largo(linea)*(fuera?1/K:1))):0;const jh=!tur||VJ.dest?VJ.hud(t,falta,cerr):null;let ya1=false;
    bAu.classList.toggle('sin',!linea&&!auto);
    acc=VJ.accion(yo,t);
    if(tur){const P=tur.pend().slice(0,4);h=P.length?P.map((q,i)=>{const tarde=t>q.hi+.5;return `<div class="${i?'':'ya'}${tarde?' tar':''}"><b>${i+1}</b> ${mayus(tarea(q))} · ${tarde?`${Math.ceil(t-q.hi)} min tarde`:q.lo>t+1&&!i?`desde las ${hh(q.lo)}`:`antes de las ${hh(q.hi)}`}${!i&&falta>2?` · a ${falta} m`:''}</div>`}).join(''):'<div class="ya">No quedan cambios hoy.</div>';const j=tur.sig(t);if(j)sal=[j,`⏩ Ir a las ${hh(j)}`];
      const vis=new Set();P.forEach((q,i)=>{if(q.rev){if(!i&&meta)Q.push(['1 · Revisar',meta.P[0][0],meta.P[0][1]+1.9,meta.P[0][2],'#b45309']);return}if(vis.has(q.id))return;vis.add(q.id);const d=TODAS[q.id];Q.push([`${i+1} · ${q.ab?'Abrir':'Cerrar'} ${nomP(q.id)}`,d.x,(ALTA(q.id)?Y8:Y47)+(i?2.9:3),d.z,i?'#374151':q.ab?'#0b7a4b':'#b3261e'])})}
    else if(jh&&!(via&&VJ.paso()?.k==='swing'&&!VJ.dest)){h=jh.h+(cerr?`<div class="tar">Espera: ${nomP(cerr)} está cerrada.</div>`:'');sal=jh.sal||null;ya1=!!jh.salta}
    else if(via){const v=viaV();if(!v||t>v.fin+(v.llega?30:.2))h=`<div class="ya">${v&&v.llega?'Tu recorrido terminó.':'Tu vuelo ya salió. Toca «Cambiar» para elegir otro.'}</div>`;
      else{const lleg=meta&&!bano&&falta<3&&!cerr;if(lleg&&!meta.sala&&!via.fin){via.fin=1;dice(v.llega?`Llegaste a ${v.a.tipo==='int'?'migración':'llegadas nacionales'}.`:'¡Listo, abordaste!',0,4000)}
        h=`<div class="ya">${v.llega?'🛬':'🛫'} ${api.esc(nomV(v))} · ${via.fin?'recorrido terminado':meta.sala?(lleg?`estás en tu sala; embarcan a las ${hh(v.iniAb)}`:`ve a la sala ${api.esc(api.sala(v.a))}, a ${falta} m`):v.llega?`sigue a ${v.a.tipo==='int'?'migración':'llegadas nacionales'}, a ${falta} m`:`ya embarcan: ve a la ${v.a.psn}, a ${falta} m · sale a las ${hh(v.fin)}`}</div>${cerr&&!via.fin?`<div class="tar">Espera: ${nomP(cerr)} está cerrada.</div>`:''}`;if(meta.sala&&lleg&&v.iniAb>t+1&&v.iniAb<1e5)sal=[v.iniAb+.1,`⏩ Ir al embarque, ${hh(v.iniAb)}`]}}
    if(meta&&(!tur||VJ.dest||bano)&&linea&&!(via&&via.fin&&!bano&&!VJ.dest&&!VJ.v)){const p=linea[linea.length-1];Q.push([meta.n,p[0],p[1]+2.1,p[2],'#1457b8'])}li.rotulos(Q);if(via&&via.fin&&!bano&&!VJ.v&&!VJ.dest)linea=null;
    bYa.hidden=!ya1;bAc.hidden=!acc;if(acc){if(bAc.textContent!==acc.x)bAc.textContent=acc.x;bAc.disabled=!!acc.off}const km=(VJ.v?1:0)+'|'+(VJ.dest?1:0);if(sDe._k!==km&&document.activeElement!==sDe){sDe._k=km;sDe.innerHTML=VJ.menu()}
    const dv=tar.firstChild;tar.hidden=!h;if(dv._h!==h){dv._h=h;dv.innerHTML=h}bSal.hidden=!sal;if(sal){bSal.t=sal[0];if(bSal.textContent!==sal[1])bSal.textContent=sal[1]}
    puerta=id;const ab=id&&esta(id);bPu.hidden=!id;if(id){const q=rol==='ins'?`${ab?'Cerrar':'Abrir'} ${nomP(id)}`:`${mayus(nomP(id))}: ${ab?'abierta':'cerrada'}`;if(bPu.textContent!==q)bPu.textContent=q;bPu.disabled=rol!=='ins';bPu.classList.toggle('mal',rol!=='ins'&&!ab);bPu.classList.toggle('toca',!!tur&&tur.pend()[0]?.id===id&&t>=tur.pend()[0].lo-.5)}
    const hab=lado&&lado.d<2.5&&!charla;bHa.hidden=!hab;if(hab){const w=rol==='ins'&&duda(lado.v,lado.k)&&yo.ult!==cl(lado.v,lado.k)?'💬 Quiere preguntarte':'💬 Hablar';if(bHa.textContent!==w)bHa.textContent=w}
    if(rol!=='ins'){const u=c.uso(L);if(u&&u!==rol){if(yo.av!==L.n){yo.av=L.n;dice(`A esta hora aquí van pasajeros ${u==='nal'?'nacionales':'internacionales'}. Un pasajero ${rol==='nal'?'nacional':'internacional'} no debería estar en este lugar.`,1,2500)}}else yo.av=null}}
  return {guia,get gu(){return gu},tactil,get on(){return on&&!!yo},get rol(){return rol},get mias(){return mias},pide:pideRol,sale,paso,dibuja,hora,trata,abre,
    /* para las pruebas */ M,R,TODAS,INICIOS,SALA,esta,vuelos,get tur(){return tur},get yo(){return yo},get linea(){return linea},get cerr(){return cerr},VJ,get acc(){return acc},set auto(x){auto=x},get auto(){return auto},set corre(x){corre=x},get lado(){return lado},get charla(){return charla},pon(r,i,o,v=null){rol=sel=r;ini=i;ojos=!!o;entra(v)},accion,mPal,cha}}
