/* ===== v176: 🏪 Locales, en Edición =====
   Lista de todos los locales de la terminal (tools/locales.py la saca de src/terminal/3d/) para cambiarles el nombre.  Los nombres los guarda
   LOCN (src/locales.js) y los leen el interior 3D, la simulación y la guía de pasajeros. */
if(PAGINA==='edit')(function(){
  const L=/*@@LOCALES@@*/[],TIPO={cafe:'☕ Comida o café',grande:'🛍️ Tienda',joyas:'💎 Joyas y accesorios',farma:'💊 Farmacia y bienestar',banco:'🪙 Servicios',arte:'🎨 Artesanías',duty:'🛍️ Duty free',vip:'🛋️ Sala VIP'};
  const Z=[...new Set(L.map(x=>x[3]))],llano=s=>s.normalize('NFD').replace(/[\u0300-\u036f’']/g,'').toLowerCase(),nom=x=>LOCN.de(x[0])||x[1];
  const d=document.createElement('dialog');d.id='locDlg';d.setAttribute('aria-labelledby','locTit');
  d.innerHTML=`<div class="loc-h"><b id="locTit">🏪 Locales de la terminal</b><button type="button" class="loc-x" data-a="x" aria-label="Cerrar">✕</button></div>
    <p class="loc-p">Escribe el nombre nuevo encima del actual. Se guarda solo, en este equipo. Se ve en el interior de la terminal, la simulación 3D y la guía para pasajeros la próxima vez que las abras.</p>
    <div class="loc-f"><input type="search" id="locQ" placeholder="Buscar un local…" aria-label="Buscar un local"><select id="locZ" aria-label="Zona"><option value="">Toda la terminal</option>${Z.map((z,i)=>`<option value="${i}">${z}</option>`).join('')}</select><button type="button" id="locC" aria-pressed="false" data-a="cam"></button></div>
    <div class="loc-l" id="locL"></div>
    <details class="loc-pub"><summary>📢 Publicar para todos y copias</summary>
      <p><b>Publicar:</b> 1) copia la lista, 2) abre el archivo en GitHub con tu cuenta, borra lo que tiene y pega, 3) toca «Commit changes». En unos minutos lo ve todo el que abra la aplicación.</p>
      <div class="loc-b"><button type="button" data-a="copia">1. 📋 Copiar la lista</button><a target="_blank" rel="noopener" href="https://github.com/bikut4/mapa-psn-el-dorado-ocupacion/edit/main/locales.json">2. Abrir en GitHub ↗</a></div>
      <p><b>Pasar a otro equipo:</b> guarda el archivo aquí y cárgalo allá.</p>
      <div class="loc-b"><button type="button" data-a="baja">⬇ Guardar archivo</button><button type="button" data-a="sube">⬆ Cargar archivo</button><button type="button" data-a="borra">↺ Quitar mis cambios</button><input type="file" accept=".json,application/json" hidden></div></details>
    <div class="loc-m" id="locM" role="status"></div>`;
  document.body.append(d);
  let solo=false,seguro=0,mt=0;const lista=$('locL'),arch=d.querySelector('input[type=file]');
  const msg=t=>{const m=$('locM');m.textContent=t;clearTimeout(mt);mt=setTimeout(()=>{m.textContent='';},6000);};
  const iguales=x=>L.filter(y=>y!==x&&y[1]===x[1]&&nom(y)!==nom(x));
  const F=L.map((x,i)=>{const f=document.createElement('div'),id='loc'+i;f.className='loc-i';
    const lb=document.createElement('label'),inp=document.createElement('input'),pie=document.createElement('small'),b=document.createElement('button'),t=document.createElement('button');
    lb.htmlFor=id;inp.id=id;inp.type='text';inp.maxLength=60;inp.autocomplete='off';inp.spellcheck=false;b.type=t.type='button';b.textContent='↺ Original';b.className='loc-o';t.className='loc-t';
    b.setAttribute('aria-label','Volver a «'+x[1]+'»');
    inp.onchange=()=>{guarda(x,inp.value);};inp.onkeydown=e=>{if(e.key==='Enter')inp.blur();};
    b.onclick=()=>{guarda(x,x[1]);inp.focus();};
    t.onclick=()=>{const v=nom(x),Q=iguales(x);let ok=true;for(const y of Q)ok=LOCN.pon(y[0],v)&&ok;pinta();msg(ok?`Listo: ${Q.length+1} locales se llaman ahora «${v}».`:NOG);};
    f.append(lb,inp,b,pie,t);return {x,f,lb,inp,pie,b,t};});
  const NOG='Este navegador no dejó guardar el cambio.';
  function guarda(x,v){const a=nom(x),ok=LOCN.pon(x[0],v),n=nom(x);pinta();if(!ok)msg(NOG);else if(a!==n)msg(n===x[1]?`Volvió a llamarse «${n}».`:`Guardado: «${x[1]}» ahora es «${n}».`);}
  /* actualiza lo que ya está en la lista, sin volver a armarla: así no se pierde el foco */
  function pinta(){let c=0;for(const q of F){const n=nom(q.x),cam=n!==q.x[1];if(cam)c++;
      if(q.inp.value!==n)q.inp.value=n;q.f.classList.toggle('cam',cam);q.b.hidden=!cam;q.pie.hidden=!cam;if(cam)q.pie.textContent='Original: '+q.x[1]+(LOCN.propios()[q.x[0]]?'':' · publicado para todos');
      const v=q.x[4]>=0?L[q.x[4]]:null;q.lb.textContent=TIPO[q.x[2]]+(v?' · junto a '+nom(v):'');
      const ig=cam?iguales(q.x).length:0;q.t.hidden=!ig;if(ig)q.t.textContent=ig===1?`Cambiar también el otro «${q.x[1]}»`:`Cambiar también los otros ${ig} «${q.x[1]}»`;}
    $('locC').textContent=`Cambiados (${c})`;$('locC').classList.toggle('on',solo);$('locC').setAttribute('aria-pressed',solo);}
  function filtra(){const q=llano($('locQ').value.trim()),z=$('locZ').value;lista.textContent='';let n=0;
    Z.forEach((zn,i)=>{if(z!==''&&+z!==i)return;const V=F.filter(o=>o.x[3]===zn&&(!solo||nom(o.x)!==o.x[1])&&(!q||llano(nom(o.x)+' '+o.x[1]+' '+zn).includes(q)));if(!V.length)return;
      const h=document.createElement('h4');h.textContent=`${zn} (${V.length})`;lista.append(h,...V.map(o=>o.f));n+=V.length;});
    if(!n){const p=document.createElement('p');p.className='loc-p';p.textContent=solo&&!q&&z===''?'Todavía no has cambiado ningún nombre.':'No hay locales con esa búsqueda.';lista.append(p);}}
  $('locQ').oninput=filtra;$('locZ').onchange=()=>{filtra();lista.scrollTop=0;};
  const texto=()=>JSON.stringify(LOCN.todo(),null,1)+'\n';
  const AC={x:()=>d.close(),cam(){solo=!solo;pinta();filtra();},
    copia(){const s=texto(),n=Object.keys(LOCN.todo().l).length,ok=()=>msg(`Copiada la lista con ${n} ${n===1?'cambio':'cambios'}. Ahora abre GitHub y pégala.`);
      const mano=()=>{const t=document.createElement('textarea');t.value=s;d.append(t);t.select();let b=false;try{b=document.execCommand('copy');}catch(e){}t.remove();b?ok():msg('No se pudo copiar. Usa «Guardar archivo» y copia su contenido.');};
      navigator.clipboard?navigator.clipboard.writeText(s).then(ok,mano):mano();},
    baja(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([texto()],{type:'application/json'}));a.download='locales-el-dorado.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);},
    sube(){arch.click();},
    borra(b){if(Date.now()-seguro>5000){seguro=Date.now();b.textContent='¿Seguro? Toca otra vez';setTimeout(()=>{b.textContent='↺ Quitar mis cambios';},5000);return;}seguro=0;b.textContent='↺ Quitar mis cambios';LOCN.borra();pinta();filtra();msg('Se quitaron los cambios de este equipo.');}};
  d.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)AC[b.dataset.a](b);});
  arch.onchange=()=>{const f=arch.files[0];arch.value='';if(!f)return;f.text().then(t=>{const n=LOCN.importa(JSON.parse(t));pinta();filtra();msg(`Se cargaron ${n} nombres.`);}).catch(e=>msg('No se pudo cargar: '+(e instanceof SyntaxError?'el archivo no es válido':e.message)+'.'));};
  function abre(){pinta();filtra();if(!d.open)d.showModal();}
  addEventListener('storage',()=>{if(d.open)pinta();});
  LOCN.listo.then(()=>{if(d.open)pinta();});
  const b=document.createElement('button');b.type='button';b.id='ed-locales';b.dataset.label='Locales';b.textContent='🏪';b.title='Cambiar los nombres de los locales de la terminal';b.setAttribute('aria-label',b.title);b.onclick=abre;
  $('toolsMenu').insertBefore(b,$('ed-openLayers'));
  window.__locales={L,abre,dlg:d};
})();
