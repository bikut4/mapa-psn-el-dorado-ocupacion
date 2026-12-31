/* ===================== v188: PUENTES Y MARTILLOS SOBRE EL PISO LIMPIO =====================
   La foto quedó sin puentes ni equipos (tools/pintura/limpio188.py).  Encima van:
   - los puentes de embarque, siempre recogidos, en su sitio real (data/puentes.json, los mismos de la Simulación 3D);
   - los martillos de cada PSN (data/martillos.json) con un grueso mínimo en pantalla para que se vean desde lejos; de cerca,
     al lado de cada barra, los aviones que paran ahí.
   Va todo en una capa del mapa (#g-marcas) debajo de las posiciones; al mover el mapa no se rehace nada. */
const MARCAS=(function(){
  if(!['restr','vivo','plat'].includes(PAGINA))return null;
  const PU=/*@puentes_recogidos@*/,BR=/*@brazos_t2@*/,NSV='http://www.w3.org/2000/svg',rad=Math.PI/180,f=v=>v.toFixed(1);
  const el=(t,a,p)=>{const e=document.createElementNS(NSV,t);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e;};
  let g=null,gt=null,ult='';
  const M=()=>PINTADO,eje=v=>{const h=v[2]*rad;return[Math.cos(h),Math.sin(h)];};
  function arma(){g=el('g',{id:'g-marcas','pointer-events':'none'},nodesG.parentNode);nodesG.parentNode.insertBefore(g,['g-rsm','g-avv'].map($).find(e=>e&&e.parentNode===nodesG.parentNode)||nodesG); /* debajo de los aviones */
    const c=el('g',{class:'mk-p'},g),q=(x,y,u,l,a)=>{const n=[-u[1],u[0]];return'M'+[[-l,-a],[l,-a],[l,a],[-l,a]].map(([i,j])=>f(x+u[0]*i+n[0]*j)+' '+f(y+u[1]*i+n[1]*j)).join('L')+'Z';};
    let tu='',ca='',ro='';
    for(const [rx,ry,cx,cy] of PU){const x0=rx*SC,y0=ry*SC,x1=cx*SC,y1=cy*SC,l=Math.hypot(x1-x0,y1-y0)||1,u=[(x1-x0)/l,(y1-y0)/l];
      tu+=q((x0+x1)/2,(y0+y1)/2,u,l/2,1.55*SC);ca+=q(x1+u[0]*1.4*SC,y1+u[1]*1.4*SC,u,2*SC,2.1*SC);ro+='M'+f(x0-2.3*SC)+' '+f(y0)+'a'+2.3*SC+' '+2.3*SC+' 0 1 0 '+4.6*SC+' 0a'+2.3*SC+' '+2.3*SC+' 0 1 0 '+-4.6*SC+' 0Z';}
    el('path',{d:BR.map(b=>'M'+b.map(p=>f(p[0]*SC)+' '+f(p[1]*SC)).join('L')+'Z').join(''),class:'mk-tu'},c);el('path',{d:tu,class:'mk-tu'},c);el('path',{d:ca,class:'mk-ca'},c);el('path',{d:ro,class:'mk-ro'},c);
    let ba='';for(const k in M()){const v=M()[k],[a,b]=eje(v);for(const [t] of v[5]){const x=v[0]+a*t,y=v[1]+b*t;ba+='M'+f((x+b*2.3)*SC)+' '+f((y-a*2.3)*SC)+'L'+f((x-b*2.3)*SC)+' '+f((y+a*2.3)*SC);}}
    const m=el('g',{class:'mk-m'},g);el('path',{d:ba,class:'mk-b0'},m);el('path',{d:ba,class:'mk-b1'},m);gt=el('g',{class:'mk-t'},g);}
  const limpio=s=>s.split(/[|/]/).map(x=>x.trim()).filter(Boolean).join(' · ');
  function rotulos(){const k=cam.k;let l=[];
    if(k>2.4){const w=vw()/k/2+30,h=vh()/k/2+30;for(const id in M()){const v=M()[id];if(Math.abs(v[0]*SC-cam.cx)<w+60&&Math.abs(v[1]*SC-cam.cy)<h+60)l.push(id);}if(l.length>14)l=[];}
    const s=l.join()+(l.length?'|'+k.toFixed(2):'');if(s===ult)return;ult=s;gt.replaceChildren();
    for(const id of l){const v=M()[id],[a,b]=eje(v),gi=((v[2]+90)%360+360)%360,vu=gi>90&&gi<270,t0=Math.max(1.1,9/k);let ant=null;
      for(const [t,r] of v[5]){const n=limpio(r);if(!n)continue;if(ant!==null&&Math.abs(t-ant)*SC*k<9)continue;ant=t;
        const x=(v[0]+a*t+(vu?b:-b)*2.8)*SC,y=(v[1]+b*t+(vu?-a:a)*2.8)*SC;el('text',{transform:`translate(${f(x)} ${f(y)}) rotate(${f(vu?gi+180:gi)})`,'font-size':f(Math.min(2.6,10.5/k)*1),dy:'.35em'},gt).textContent=n;}}}
  function pinta(){const on=!!window.__geoOn&&PR.bg==='pl';if(on&&!g)arma();if(!g)return;g.style.display=on?'':'none';if(!on)return;
    g.firstChild.style.display=cam.k>.12?'':'none';g.firstChild.classList.toggle('mk-lejos',cam.k<.6);g.children[1].style.display=cam.k>.55?'':'none';g.children[1].classList.toggle('mk-cerca',cam.k>1.3);rotulos();}
  const _gc=window.__geoCam;window.__geoCam=function(){_gc();if(window.__gesto&&window.__gesto())return;pinta();};
  return{pinta};
})();
