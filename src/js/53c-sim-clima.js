/* ===================== v172: EL CLIMA REAL EN LA SIMULACIÓN 3D =====================
   Con vuelos reales, el cielo, la bruma y la lluvia salen del METAR de esa hora (FUE, 42g). `en(t)` lo da ya medido para 53:
   {nub: 0 a 1 de cielo cubierto, nie: distancia de bruma en metros o 0, gris: cuánto apaga el sol, niebla, llu}. Nulo = el cielo de siempre.
   La lluvia son rayas en el lienzo de los rótulos: no cuesta nada a la tarjeta gráfica. */
if(PAGINA==='sim')window.__clima3d=(function(){
  const V=__platVarias,lim=(x,a,b)=>Math.max(a,Math.min(b,x)),TACT=matchMedia('(pointer:coarse)').matches;let ON=true,U=null,UK=null;
  try{ON=localStorage.getItem('psn_v172_clima')!=='0';}catch(e){}
  const dato=t=>V.real?FUE.clima(V.real+t):null;
  function en(t){const c=ON?dato(t):null;if(c===UK)return U;UK=c;if(!c)return U=null;
    const n=FUE.nubes(c),v=c.vis==null?10000:c.vis,l=FUE.lluvia(c);
    return U={nub:n,nie:v<10000?v/2.26:0,gris:lim((n-.5)/.5,0,1)*(l?1:.85),niebla:lim(1-v/5000,0,1),llu:l};}
  const G=Array.from({length:TACT?70:150},(_,i)=>{const r=k=>{const x=Math.sin((i+1)*k)*43758.5453;return x-Math.floor(x);};return[r(12.98),r(78.23),.6+.8*r(37.7)];});
  /* de afuera y a menos de 900 m de altura */
  function lluvia(x,w,h,r,t,ojo,noche){const c=U;if(!c||!c.llu||ojo>900)return;const s=performance.now()/1000,n=Math.round(G.length*(.35+.65*c.llu)),q=V.juega?s:0;
    x.save();x.setTransform(r,0,0,r,0,0);x.strokeStyle=noche>.5?'rgba(170,185,205,.20)':'rgba(215,226,238,.34)';x.lineWidth=1;x.beginPath();
    for(let i=0;i<n;i++){const [a,b,k]=G[i],y=((b+q*1.9*k)%1)*(h+60)-40,z=a*(w+40)-(y*.06);x.moveTo(z,y);x.lineTo(z-1.4*k,y+22*k);}x.stroke();x.restore();}
  function pinta(){const b=$('simClima'),m=$('simMet');if(!b)return;b.classList.toggle('on',ON);b.setAttribute('aria-pressed',ON);
    const c=dato(V.T),s=c?'🌦 '+FUE.frase(c):V.real?'No hay reporte del clima para esta hora.':'El clima real aparece con los vuelos reales.';if(m.textContent!==s)m.textContent=s;}
  function monta(sec,pide){const b=document.createElement('button');b.className='pl-b';b.id='simClima';b.textContent='🌦 Clima real';b.title='Nubes, bruma y lluvia según el reporte del aeropuerto';
    b.onclick=()=>{ON=!ON;try{localStorage.setItem('psn_v172_clima',ON?1:0);}catch(e){}pinta();pide();};
    const n=document.createElement('small');n.className='lp-note';n.id='simMet';sec.querySelector('#simFoto').after(b);sec.append(n);pinta();setInterval(()=>{if(!document.hidden)pinta();},1500);}
  return{en,lluvia,monta,get on(){return ON;},get u(){return U;}};
})();
