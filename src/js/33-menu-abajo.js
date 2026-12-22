/* ===== v93: el botón ☰ Menú, igual en todas las apps: abajo a la derecha =====
   #modoRow sale de la barra de arriba y queda flotando en la esquina de abajo a la derecha; la
   lista se despliega hacia arriba.  Si algo ocupa esa esquina (la hoja de resultados, su botón,
   la línea del tiempo abajo), el botón se sube por encima: --menu-bajo. */
{
  const row=$('modoRow');
  document.body.append(row);row.classList.add('menu-abajo');
  const QUIEN=['#sheet','#showDockBtn','#linBar','#tvLin','#tvSgMod','.sug-strip','.legend-strip','#psnPop','#hint'];
  let ult=-1;
  const sube=()=>{
    if(document.body.classList.contains('gesto')||document.body.classList.contains('moviendo'))return;
    const tr=$('modoTog').getBoundingClientRect(),izq=innerWidth-Math.max(tr.width,150)-24;
    let alto=0;
    for(const s of QUIEN)for(const e of document.querySelectorAll(s)){
      if(e===row||row.contains(e)||e.offsetParent===null&&getComputedStyle(e).position!=='fixed')continue;
      if(e.hidden||getComputedStyle(e).display==='none'||getComputedStyle(e).visibility==='hidden')continue;
      const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue;
      if(r.right<izq||r.top>innerHeight-1||r.bottom<innerHeight-160)continue; /* no toca la esquina */
      if(r.height>innerHeight*(s==='#psnPop'?.75:.45))continue; /* algo alto (un menú entero): mejor quedarse abajo */
      alto=Math.max(alto,innerHeight-r.top+6);
    }
    alto=Math.round(alto);
    if(alto!==ult){ult=alto;document.documentElement.style.setProperty('--menu-bajo',alto+'px');}
  };
  setInterval(sube,450);addEventListener('resize',()=>setTimeout(sube,60));setTimeout(sube,300);
  window.__menuSube=sube;
}
