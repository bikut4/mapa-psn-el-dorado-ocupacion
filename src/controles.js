/* ===== v184: módulos de migración y filtros de seguridad abiertos o cerrados (CTRL) =====
   Va antes del código en todas las páginas y en el interior 3D.
   - Identificador: grupo-tipo-número, desde 1 (EM-mod-7, AB-fil-4). Sin número es todo el conjunto (AB-fil).
   - Lo que se abre y se cierra a mano: clave psn_ctl_modelo, lista de los cerrados.
   - Restricciones del operador (solo se leen): psn_oper_controles [{id,d,h,m}], d y h en segundos UTC o null; también trae sala-C5.
   - Está cerrado si lo dice cualquiera de las dos.
   Cantidades: migración, ANI y Migración Colombia (mayo de 2026); equipos de seguridad, contados en el mapa público de El Dorado. */
(function(){
  if(window.CTRL)return;
  var KEY='psn_ctl_modelo',OPE='psn_oper_controles',G=[
    {id:'EM-mod',n:37,nom:'Migración de salida, módulos',uno:'Módulo',z:'Salidas internacionales',fila:'EM:mig'},
    {id:'EM-bio',n:20,nom:'Migración de salida, Biomig',uno:'Biomig',z:'Salidas internacionales',fila:'EM:mig'},
    {id:'AB-fil',n:12,nom:'Seguridad, salas A y B',uno:'Filtro',z:'Salidas internacionales',fila:'AB:filtro'},
    {id:'C-fil',n:6,nom:'Seguridad, salas C',uno:'Filtro',z:'Salidas nacionales',fila:'C:filtro'},
    {id:'D-fil',n:12,nom:'Seguridad, salas D',uno:'Filtro',z:'Salidas nacionales',fila:'D:filtro'},
    {id:'G-fil',n:4,nom:'Seguridad, puertas G',uno:'Filtro',z:'Terminal 2',fila:'G:filtro'},
    {id:'H-fil',n:2,nom:'Seguridad, puertas H',uno:'Filtro',z:'Terminal 2',fila:'H:filtro'},
    {id:'IN-mod',n:33,nom:'Migración de llegada, módulos',uno:'Módulo',z:'Llegadas internacionales',fila:'IN:mig'},
    {id:'IN-bio',n:28,nom:'Migración de llegada, Biomig',uno:'Biomig',z:'Llegadas internacionales',fila:'IN:mig'}],P={};
  G.forEach(function(g){P[g.id]=g;});
  var RX=/^([A-Z]{1,2}-(?:mod|bio|fil))(?:-(\d{1,2}))?$/,man={},ope=[],dia=null,ver=1,ult='',oye=[];
  /* un identificador, o el conjunto, como lista de unidades */
  function abre(id){var m=RX.exec(id),g=m&&P[m[1]],r=[],i;if(!g)return r;if(m[2])return +m[2]>=1&&+m[2]<=g.n?[g.id+'-'+ +m[2]]:r;for(i=1;i<=g.n;i++)r.push(g.id+'-'+i);return r;}
  function limpiaM(L){var r={};if(Array.isArray(L))L.forEach(function(x){abre(String(x)).forEach(function(u){r[u]=1;});});return r;}
  function num(x){return x===null||x===undefined||x===''?null:isFinite(+x)?+x:NaN;}
  function limpiaO(L){return Array.isArray(L)?L.slice(0,2000).filter(function(q){return q&&typeof q.id==='string';}).map(function(q){return {id:q.id.slice(0,80),d:num(q.d),h:num(q.h),m:String(q.m||'').slice(0,200)};}).filter(function(q){return q.d===q.d&&q.h===q.h;}):[];}
  function lee(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
  function relee(){man=limpiaM(lee(KEY));ope=limpiaO(lee(OPE));avisa();}
  function lista(){return Object.keys(man);}
  function estado(){return {man:lista(),ope:ope};}
  function avisa(){var s=JSON.stringify(estado());if(s===ult)return false;ult=s;ver++;oye.forEach(function(f){try{f();}catch(e){console.warn(e);}});return true;}
  function manda(w){try{w.postMessage({ctrl:estado()},'*');}catch(e){}}
  function riega(menos){if(parent!==window&&parent!==menos)manda(parent);document.querySelectorAll('iframe').forEach(function(f){if(f.contentWindow&&f.contentWindow!==menos)manda(f.contentWindow);});}
  function pon(ids,cerrar){(Array.isArray(ids)?ids:[ids]).forEach(function(id){abre(id).forEach(function(u){if(cerrar)man[u]=1;else delete man[u];});});try{lista().length?localStorage.setItem(KEY,JSON.stringify(lista())):localStorage.removeItem(KEY);}catch(e){}if(avisa())riega();}
  function vale(q,t){return (q.d===null||t>=q.d)&&(q.h===null||t<q.h);}
  /* inicio del día que se muestra, en segundos UTC: el que diga la página, o hoy en Bogotá */
  function dia0(){return dia!==null?dia:Math.floor((Date.now()/1000-18000)/86400)*86400+18000;}
  /* cerrados en ese momento: {unidad: motivo}. Sin motivo = cerrado a mano */
  function cerrados(t){var r={},u;ope.forEach(function(q){if(!vale(q,t))return;if(/^sala-/.test(q.id))r[q.id]=q.m||'restricción del operador';else abre(q.id).forEach(function(x){r[x]=q.m||'restricción del operador';});});for(u in man)if(!(u in r))r[u]='';return r;}
  function nom(id){var m=RX.exec(id),g=m&&P[m[1]];return g?m[2]?g.nom+': '+g.uno.toLowerCase()+' '+ +m[2]:g.nom:/^sala-/.test(id)?'Sala '+id.slice(5):id;}
  window.CTRL={G:G,nom:nom,unidades:abre,pon:pon,relee:relee,ope:function(){return ope;},manual:function(id){return !!man[id];},cerrados:cerrados,get ver(){return ver;},dia0:dia0,set dia(x){if(x!==dia){dia=x;ver++;}},cambia:function(f){oye.push(f);}};
  relee();
  addEventListener('storage',function(e){if(e.key===KEY||e.key===OPE||e.key===null)relee();});
  /* la página y el modelo que lleva dentro se cuentan los cambios (con doble clic no comparten lo guardado) */
  addEventListener('message',function(e){var d=e.data,mio=e.source&&(e.source===parent||[].some.call(document.querySelectorAll('iframe'),function(f){return f.contentWindow===e.source;}));if(!d||!mio||e.source===window)return;
    if(d.ctrlPide){manda(e.source);return;}if(!d.ctrl)return;man=limpiaM(d.ctrl.man);if(e.source===parent)ope=limpiaO(d.ctrl.ope);
    if(avisa()){if(e.source!==parent)try{lista().length?localStorage.setItem(KEY,JSON.stringify(lista())):localStorage.removeItem(KEY);}catch(x){}riega(e.source);}});
  if(parent!==window)try{parent.postMessage({ctrlPide:1},'*');}catch(e){}
})();
