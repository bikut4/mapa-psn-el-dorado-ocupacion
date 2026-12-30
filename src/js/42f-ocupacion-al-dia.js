/* ===================== v169: LA SECCIÓN OCUPACIÓN, AL DÍA =====================
   Ocupación abría con la foto fija del 14 dic 2026.  Ahora arranca en vivo (28-envivo.js; se apaga con «Apagar
   en vivo» y se acuerda) y lo demás del panel sale del robot: últimos aterrizajes con su PSN, ocupación por
   hora y conclusiones del último día completo.  Sin internet o sin robot se queda la foto incluida, con su fecha. */
var ALDIA={ll:null,dia:''};
/* lo que se suma a OCU mientras está en vivo: el tablero y las puertas de la foto fija ya no valen */
function ocuAlDia(){return PAGINA!=='ocu'?{}:Object.assign({tablero:[],tablero_hora_local:null,uso_muelle:{}},ALDIA.ll?{aterrizajes:ALDIA.ll}:{aterrizajes:[]});}
if(PAGINA==='ocu')(function(){
  const enP=()=>{const o={};for(const a of (VIVO.cruce&&VIVO.cruce.aeronaves)||[])if(a.psn&&a.icao&&a.estado!=='rodando')o[String(a.icao).toUpperCase()]=a;return o;};
  function aterrizajes(F){
    const t=Date.now()/1000,V=enP();
    return F.filter(f=>f.k==='A'&&!f.esp&&f.ld<=t&&f.ld>t-7200).sort((a,b)=>b.ld-a.ld).map(f=>{const v=V[f.mat]||{},m=f.m||v.modelo||null;
      return{icao:f.mat,cs:f.vin,ts:f.ld,min:Math.round((t-f.ld)/60),psn:f.psn||v.psn||null,tipo:m,modelo:m,cat:m?catOf(m):v.cat||null,matricula:v.matricula||null,operador:v.operador||null,intl:f.z==='int'};});}
  function historico(F){
    const D=RDAT.dias&&RDAT.dias.dias,d=D&&Object.keys(D).filter(x=>D[x].cerrado&&Array.isArray(D[x].tierra)).sort().pop();if(!d)return;
    const X=D[d],t0=perMedianoche(d),suma=v=>v.reduce((a,b)=>a+(b||0),0);if(suma(X.tierra)<24)return;
    const H=X.tierra.map((n,h)=>({dia:d,h,llegadas:X.ll[h]||0,salidas:X.sa[h]||0,neto:(X.ll[h]||0)-(X.sa[h]||0),nivel:n||0,mov:(X.ll[h]||0)+(X.sa[h]||0),parcial:false}));
    const alto=(k,L)=>[...L].sort((a,b)=>b[k]-a[k]);
    HIST={v:1,ventana:{desde:t0,hasta:t0+86400,horas:24,desde_txt:fvDia(t0)+' 00:00',hasta_txt:'24:00'},horas:H,max_nivel:alto('nivel',H)[0].nivel,pico_ocupacion:alto('nivel',H).slice(0,3),pico_movimientos:alto('mov',H).slice(0,3),
      metrica:'Aviones que el robot contó en tierra a cada hora, con llegadas y salidas reales.',limite:'Es un mínimo: los que tienen el transpondedor apagado no se ven.'};
    histSel=null;ALDIA.dia=fvDia(t0);
    /* conclusiones: las capacidades salen de las reglas; el pico, el ciclo y la mezcla, de ese día */
    const p=alto('nivel',H)[0],noche=alto('nivel',H.slice(0,7))[0],baja=[...H.slice(noche.h)].sort((a,b)=>a.nivel-b.nivel)[0],mez={},zon={nacional:0,internacional:0,carga:0};
    for(const f of F)if(f.k==='A'&&!f.esp&&f.ld>=t0&&f.ld<t0+86400){const c=f.m&&catOf(f.m);if(c)mez[c]=(mez[c]||0)+1;const z={nal:'nacional',int:'internacional',carga:'carga'}[f.z];if(z)zon[z]++;}
    Object.assign(AN,{pico:p,pico_mov:alto('mov',H)[0],ciclo:{noche_alta:noche,dia_baja:baja,cierre:H[23]}});
    if(Object.keys(mez).length){AN.mezcla_categorias=mez;AN.zonas_llegada=zon;}
    renderHist();renderAn();
  }
  let veces=0;
  function alDia(forzar){return semrTrae(forzar).then(()=>{
    if(!RDAT.t&&!RDAT.dias)return false;
    const F=semrFilas();ALDIA.ll=aterrizajes(F);if(!veces++||forzar)historico(F);
    if(VIVO.on&&VIVO.cruce)vivoAplica();return true;}).catch(()=>false);}
  setTimeout(alDia,2200);
  setInterval(()=>{if(!document.hidden&&VIVO.on)alDia(true);},6*60000);
  $('ocuRef').onclick=async()=>{const b=$('ocuRef');b.disabled=true;b.textContent='Buscando…';
    if(!VIVO.on)vivoEnciende(true);else await vivoTrae(false);
    const ok=await alDia(true);
    toast(VIVO.err||!ok?'No se pudo traer todo. Se mantiene lo último que había.':'Datos actualizados: foto de las '+(OCU.adsb_epoch?hhmm(OCU.adsb_epoch):'—')+'.',!!VIVO.err||!ok);
    b.disabled=false;b.textContent='↻ Buscar datos más recientes';};
})();
