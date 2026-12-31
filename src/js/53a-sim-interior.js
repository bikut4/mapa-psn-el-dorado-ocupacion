/* ===================== v164: LA TERMINAL POR DENTRO, EN LA MISMA SIMULACIÓN 3D =====================
   El edificio, los pasajeros, los filtros, las salas y la calle son los de src/terminal/3d/ (three.js), dibujados en el mismo lienzo que la
   plataforma, con su cámara, su hora y su luz. Sus reglas (puertas, inspector) son las de la app de Swing gate, que corre en un marco
   transparente encima (`terminal/interior.js`, lo hace tools/build.py) y solo se ve al caminar.
   - Los vuelos salen de lo que está pasando afuera: `vuelos()` toma cada avión parqueado y la hora en que llega y sale de su PSN.
   - Se carga aparte (6 MB): sola en computador, con «🏢 Interior» o «🚶 Caminar» en teléfono y tablet.
   - `corte`: hasta qué altura se ve el edificio, para mirar un piso mientras afuera se mueven los aviones.
   53-simulador.js llama `prepara` y `dibuja` en cada cuadro. */
if(PAGINA==='sim')window.__interior3d=(function(){
  const S=()=>window.__sim,V=__platVarias,TACT=matchMedia('(pointer:coarse)').matches;
  const PISOS=[['todo','Edificio cerrado',0],['p4','Piso 4: oficinas',19.9],['p3','Piso 3: comidas, VIP y oficinas',16.4],['p2','Piso 2: salas y salidas',11.4],['e1','Entrepiso: llegadas',7.3],['p1','Piso 1: equipaje y calle',4]];
  let gl=null,cv=null,marco=null,A=null,est='no',corte=0,LKO=null,DIA=null,ult=0,yo=null,xAntes=null,jAntes=false,quiere=null,mal='';
  const HO=window.__anfHO={get gl(){return gl;},get cv(){return cv;},hdr:window.__post&&__post.hdr,
    vel(v){if(caja.hidden)return;/* v172: solo manda en la velocidad quien está caminando */V.C.x=v;botones();},anda(a){a?V.anda():V.para();botones();},salta(m){V.va(m*60);},entra(){entra();},sale(){sale();}};
  /* ---------- vuelos ---------- */
  function vuelos(){const O=V.ops,ent=new Set(),sal=new Map();for(const o of O){if(o.k==='L'&&o.est)ent.add(o.est);if(o.k==='S'&&o.est)sal.set(o.est,o);}
    const L=V.parq.map(z=>({s:z.e,psn:z.psn,ll:ent.has(z.e)?z.a/60:null,sa:sal.has(z.e)&&z.b<86400?z.b/60:null}));
    return vuelosTerminal(L,lugaresVuelo(!!V.real));}
  function manda(){if(!A||!V.listo||LKO===V.ops)return;LKO=V.ops;const D=vuelos(),w=marco.contentWindow;w.__termPon({vuelos:D.vuelos,acc:D.acc,t:V.T/60});}
  /* ---------- carga ---------- */
  const trae=u=>new Promise((si,no)=>{const s=document.createElement('script');s.src=u;s.onload=si;s.onerror=()=>{s.remove();no(new Error(u));};document.head.append(s);});
  let PR=null;
  function carga(){if(PR)return PR;est='carga';aviso();
    return PR=(async()=>{if(!gl)throw new Error('sin 3D');if(!window.__INTERIOR)await trae('../terminal/interior.js');await LOCN.listo;
      marco=document.createElement('iframe');marco.id='simDentro';marco.title='Controles para caminar por la terminal';marco.setAttribute('aria-hidden','true');marco.srcdoc=window.__INTERIOR;$('sim3d').append(marco);
      const t0=performance.now();await new Promise((si,no)=>{const h=setInterval(()=>{const w=marco.contentWindow;let v=null;try{v=w&&w.__v3;}catch(e){clearInterval(h);no(e);return;}if(v&&v.anf){clearInterval(h);si();}else if(performance.now()-t0>90000||/no (pudo|se pudo)/i.test((marco.contentDocument.querySelector('#v3 .v3c')||{}).textContent||'')){clearInterval(h);no(new Error('no abrió'));}},60);});
      A=marco.contentWindow.__v3.anf;est='si';__ciudad.anillo(true);aviso();S().pide();})().catch(e=>{est='mal';PR=null;console.warn('Interior de la terminal: '+e.message);if(marco)marco.remove();marco=null;aviso();toast('No se pudo abrir el interior de la terminal. Revisa la conexión y vuelve a intentar.',true);throw e;});}
  /* ---------- cada cuadro ---------- */
  function prepara(o){if(!A)return null;manda();/* v184: el día que se simula, para las restricciones con fecha */{const d=V.real||null;if(d!==DIA){DIA=d;CTRL.dia=d;marco.contentWindow.CTRL.dia=d;}}const n=performance.now(),dt=Math.min(.1,(n-ult)/1000);ult=n;
    const c=PISOS.find(p=>p[2]===corte);const viva=A.prepara(dt,{...o,t:o.t/60,anda:V.juega,vel:V.C.x,corte:A.AN.on?0:corte});yo=A.puesto;if(viva&&!V.juega)S().pide();return yo;}
  const dibuja=(...a)=>{if(A)A.dibuja(...a);};
  /* ---------- caminar ---------- */
  const caja=document.createElement('div');caja.id='simPie';caja.hidden=true;caja.innerHTML='<b></b><button data-p="play" aria-label="Pausar o seguir"></button><button data-p="x">×1</button>';
  function ver(on){if(!marco)return;marco.classList.toggle('on',on);marco.setAttribute('aria-hidden',!on);if(on)marco.contentWindow.focus();}
  const hayMenu=()=>!!marco&&!marco.contentDocument.querySelector('.v3que').hidden;
  let vig=0;
  function camina(){quiere='pie';return carga().then(()=>{manda();quiere=null;ver(true);A.AN.pide();clearInterval(vig);vig=setInterval(()=>{if(A.AN.on||hayMenu())return;clearInterval(vig);ver(false);},150);}).catch(()=>{quiere=null;});}
  function entra(){clearInterval(vig);xAntes=V.C.x;jAntes=V.juega;V.C.x=1;V.anda();document.body.classList.add('sim-pie');caja.hidden=false;ver(true);botones();S().cam('pie');lazo();}
  function sale(){document.body.classList.remove('sim-pie');caja.hidden=true;ver(false);if(xAntes!=null)V.C.x=xAntes;if(!jAntes)V.para();xAntes=null;const p=yo;yo=null;botones();S().cam('libre');if(p)Object.assign(S().C3,{tx:p.e[0],tz:p.e[2],d:Math.max(150,S().C3.d>900?500:S().C3.d),p:.6});S().pide();}
  /* aunque la hora esté detenida, quien camina se sigue moviendo */
  function lazo(){if(!A||caja.hidden)return;if(!V.juega)S().pide();const h=caja.firstChild,x=Math.floor(V.T),s=('0'+Math.floor(x/3600)).slice(-2)+':'+('0'+Math.floor(x/60)%60).slice(-2)+':'+('0'+x%60).slice(-2);if(h.textContent!==s)h.textContent=s;requestAnimationFrame(lazo);}
  function botones(){caja.querySelector('[data-p=play]').textContent=V.juega?'⏸':'▶';caja.querySelector('[data-p=x]').textContent='×'+V.C.x;document.querySelectorAll('#plsVel button').forEach(b=>b.classList.toggle('on',+b.dataset.x===V.C.x));}
  caja.onclick=e=>{const p=e.target.closest('button')?.dataset.p;if(p==='play')V.juega?V.para():V.anda();if(p==='x'){const L=[1,5,15];V.C.x=L[(L.indexOf(V.C.x)+1)%3];}botones();if(marco)marco.contentWindow.focus();};
  /* ---------- botones de la vista ---------- */
  const sel=document.createElement('div');sel.id='simPisos';sel.hidden=true;sel.setAttribute('role','group');sel.setAttribute('aria-label','Qué parte del edificio se ve');
  sel.innerHTML=PISOS.map(([k,t])=>`<button data-piso="${k}">${t}</button>`).join('');
  sel.onclick=e=>{const b=e.target.closest('[data-piso]');if(b)piso(b.dataset.piso);};
  function piso(k){corte=PISOS.find(p=>p[0]===k)[2];sel.querySelectorAll('button').forEach(b=>{const on=b.dataset.piso===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});S().pide();}
  /* acerca la cámara a la terminal */
  function mira(t2){const s=S();s.elige(null);s.cam('libre');Object.assign(s.C3,t2?{tx:840,tz:545,d:240,yaw:-2.4,p:.72}:{tx:0,tz:-10,d:360,yaw:-1.0,p:.72});s.pide();}
  function interior(){quiere='dentro';return carga().then(()=>{quiere=null;const ab=sel.hidden;sel.hidden=!ab;aviso();if(ab){if(!corte)piso('p2');const c=S().C3;if(c.m!=='libre'||c.d>700||Math.hypot(c.tx,c.tz)>900)mira();}else piso('todo');}).catch(()=>{quiere=null;});}
  function aviso(){const b=$('simInt'),c=$('simCamina');if(!b)return;b.textContent=est==='carga'&&quiere==='dentro'?'🏢 Abriendo…':'🏢 Interior';c.textContent=est==='carga'&&quiere==='pie'?'🚶 Abriendo…':'🚶 Caminar';b.classList.toggle('on',!sel.hidden);b.setAttribute('aria-pressed',!sel.hidden);}
  function monta(g,c){gl=g;cv=c;const b=(id,t,f)=>{const x=document.createElement('button');x.id=id;x.textContent=t;x.onclick=()=>{f();aviso();};$('simCam').querySelector('[data-cam=torre]').before(x);};b('simInt','🏢 Interior',interior);b('simCamina','🚶 Caminar',camina);$('sim3d').append(sel,caja);new ResizeObserver(()=>$('sim3d').style.setProperty('--cam-h',$('simCam').offsetHeight+'px')).observe($('simCam'));piso0();}
  const piso0=()=>sel.querySelector('button').classList.add('on');
  /* en computador se abre sola, cuando el día ya está armado y la página queda libre */
  if(!TACT){const h=setInterval(()=>{if(!V.listo||!window.__sim||!S().webgl||document.hidden)return;clearInterval(h);setTimeout(()=>{if(est==='no')carga().catch(()=>{});},1200);},400);}
  if(window.__sim&&__sim.webgl)monta(__sim.gl,__sim.cv);
  return{prepara,dibuja,carga,camina,interior,piso,mira,vuelos,PISOS,get listo(){return!!A;},get corte(){return corte;},get A(){return A;},get marco(){return marco;},get est(){return est;}};
})();
