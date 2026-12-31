/* ===== v184: 🛂 Controles: abrir y cerrar módulos de migración y filtros de seguridad =====
   En el interior de la terminal y en la simulación 3D.  Lo guarda CTRL (src/controles.js); el modelo lo toma solo.
   Las restricciones del operador se ven aquí con su motivo, pero se cambian en su apartado. */
if(PAGINA==='term'||PAGINA==='sim')(function(){
  const d=document.createElement('dialog');d.id='ctlDlg';d.setAttribute('aria-labelledby','ctlTit');
  const Z=[...new Set(CTRL.G.map(g=>g.z))],nb=(a,t,x='')=>`<button type="button" data-a="${a}"${x}>${t}</button>`;
  d.innerHTML=`<div class="ctl-h"><b id="ctlTit">🛂 Migración y seguridad</b><button type="button" class="ctl-x" data-a="x" aria-label="Cerrar la ventana">✕</button></div>
    <p class="ctl-p" id="ctlR" role="status"></p><div class="ctl-b">${nb('todo-1','✓ Abrir todos')}${nb('todo-0','✕ Cerrar todos')}</div>
    <div class="ctl-l">${Z.map(z=>`<h4>${z}</h4>`+CTRL.G.filter(g=>g.z===z).map(g=>`<section data-g="${g.id}"><header><b>${g.nom}</b><span></span><div>${nb('g-1','Abrir todos')}${nb('g-0','Cerrar todos')}</div></header><div class="ctl-u" role="group" aria-label="${g.nom}">${CTRL.unidades(g.id).map((u,i)=>`<button type="button" data-u="${u}">${i+1}</button>`).join('')}</div><p class="ctl-m" hidden></p></section>`).join('')).join('')}</div>
    <p class="ctl-n">Toca un número para abrirlo o cerrarlo. Los pasajeros se reparten entre los que queden abiertos; si cierras todos los de un control, esperan en la fila. Es una simulación en este equipo: no cambia nada en el aeropuerto. <b>Cantidades:</b> migración, ANI y Migración Colombia (mayo de 2026; la ANI cuenta 29 Biomig de llegada, no 28); filtros, contados en el mapa público de El Dorado. La numeración es de este modelo, no la oficial.</p>`;
  document.body.append(d);
  /* la hora que se está mirando, para saber qué restricción está vigente */
  const V=()=>PAGINA==='sim'?window.__platVarias:null;let min=null;
  addEventListener('message',e=>{if(e.data&&e.data.termT!=null&&e.source!==window)min=+e.data.termT;});
  const ahora=()=>{const v=V();return CTRL.dia0()+(v&&v.listo?v.T:min!=null?min*60:(Date.now()/1000-18000)%86400);};
  function pinta(){const c=CTRL.cerrados(ahora());let n=0,t=0;
    d.querySelectorAll('section').forEach(s=>{const U=CTRL.unidades(s.dataset.g);let k=0;const M=new Map();
      s.querySelectorAll('[data-u]').forEach((b,i)=>{const u=b.dataset.u,x=u in c,op=x&&c[u]!=='';if(x)k++;if(op)M.set(c[u],[...(M.get(c[u])||[]),i+1]);b.className=x?op?'op':'no':'';b.setAttribute('aria-pressed',!x);b.setAttribute('aria-label',`${CTRL.nom(u)}: ${x?op?'cerrado por el operador':'cerrado':'abierto'}`);});
      n+=U.length-k;t+=U.length;const h=s.querySelector('header span');h.textContent=k===U.length?'Todos cerrados':`${U.length-k} de ${U.length} abiertos`;h.classList.toggle('mal',k===U.length);
      const m=s.querySelector('.ctl-m');m.hidden=!M.size;m.textContent=[...M].map(([a,b])=>`🔒 ${b.length===U.length?'Todos':b.join(', ')}: ${a}`).join(' · ');});
    d.querySelector('#ctlR').textContent=`${n} de ${t} abiertos.`;
    const b=$('ctlAbre');if(b){const f=t-n;b.innerHTML='🛂<span> Controles</span>'+(f?` <i>${f}</i>`:'');b.setAttribute('aria-label','Módulos de migración y filtros de seguridad'+(f?`: ${f} cerrados`:''));}}
  d.onclick=e=>{const b=e.target.closest('button');if(!b){if(e.target===d)d.close();return;}const a=b.dataset.a,u=b.dataset.u;
    if(a==='x'){d.close();return;}
    if(u){const c=CTRL.cerrados(ahora());if(u in c&&c[u]!==''&&!CTRL.manual(u)){toast('Está cerrado por una restricción del operador. Se cambia en ese apartado.',true);return;}CTRL.pon(u,!CTRL.manual(u));}
    else if(a)CTRL.pon(a[0]==='t'?CTRL.G.map(g=>g.id):b.closest('section').dataset.g,a.endsWith('0'));
    pinta();};
  CTRL.cambia(pinta);
  function abre(){pinta();d.showModal();}
  const x=document.createElement('button');x.id='ctlAbre';x.type='button';x.onclick=abre;
  /* sitio del botón: la barra de la terminal, o los botones de la vista en la simulación */
  (function va(){const s=PAGINA==='term'?document.querySelector('.term-bar'):$('simCam');if(!s){setTimeout(va,300);return;}
    if(PAGINA==='term'){x.className='term-i';s.querySelector('.term-i').before(x);}else s.append(x);pinta();})();
  setInterval(()=>{if(!document.hidden&&CTRL.ope().length)pinta();},5000);
  window.__ctl={abre,pinta,d};
})();
