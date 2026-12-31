/* v184: salas C4 y B4, en el piso 1, debajo del bloque central del Swing gate. Es una sola sala de buses para los dos tipos de vuelo: del lado sur
   salen las C4 (nacionales) y del norte las B4 (internacionales), según el mapa público. Se baja por las escaleras eléctricas que los planos del
   usuario ponen en el hall de la A2, y ese hall tiene una esclusa a cada circulación. Regla: las dos esclusas nunca abren a la vez, y la del otro
   tipo de vuelo solo abre cuando la sala quedó vacía. Supuesto: cuántos caben por vuelo, los horarios y qué vuelos remotos la usan cuando el
   tablero no trae la sala (se toman los de LATAM). */
import {X,Z,P1,P2} from './planta.js';
export const N4={C:{alto:3.3,k:'C4',y:P1,s:1,es:[-292,-116.1],pe:[-283.6,-112.2],esc:'C4N',tipo:'nal'},B:{alto:3.3,k:'B4',y:P1,s:-1,es:[-292,-126.4],pe:[-283.6,-134.4],esc:'C4I',tipo:'int'}};
/* puertas al bus: letras de cada una y dónde quedan */
const PU=[[-292.8,'A','B'],[-284.2,'C','D'],[-275.8,'E','F']];
export const HUECO4=[105.4,117.5,2.95,5.78];/* x0, x1, z0, z1 en metros del Swing gate: el hueco del piso 2 y del entrepiso */
const R=[-303,-264.9,-137,-109.6],V4=-118.57;
export function creaC4({M,N,zona,piso,lugar,nom,senal,electrica,bancas,sillas,muros,pasos,puntos,ascs,ascensor,persona,COL,plano,std2}){
  const z=zona(P1),[u0,u1,v0,v1]=R;
  piso('Salas C4 y B4, piso 1',P1,u0,u1,v0,v1);lugar(P1,u0,u1,v0,v1,'Salas C4 y B4, piso 1');z.p(M.piso,u0,u1,v0,v1,.034);z.mu(u0+.1,v0,v1,[],4.02);z.mu(u1-.1,v0,v1,[],4.02);for(const v of [v0,v1])muros.push([X(u0),X(u1),Z(v)-.2,Z(v)+.2,0,3.9]);
  electrica(z,[-284.5,V4,P1],[-267.8,V4,P2],'Escalera a las salas C4 y B4',.77);
  /* caja de la escalera entre el piso 2 y el techo de la sala */
  {const a=105.4*1.099-396.6,b=117.5*1.099-396.6,c=2.9*1.099-123.3,d=5.84*1.099-123.3;for(const v of [c,d])z.s(M.muro,a,b,4.05,8.2,v-.05,v+.05);z.s(M.muro,a-.06,a+.06,4.05,8.2,c,d);
    z.s(M.vsala,a-.05,a+.05,P2+.05,P2+1.05,c,d);z.s(M.lampara,a+3,b-3,7.6,7.66,c+.06,c+.16)}
  for(let u=u0+5;u<u1-2;u+=5.6)for(const v of [-134,-129,-124.5,-114.6])z.p(M.lampara,u-.8,u+.8,v-.15,v+.15,4.02,1,true);
  for(const k in N4){const n=N4[k],s=n.s,f=s>0?v1:v0,q=(a,b)=>[Math.min(f-s*a,f-s*b),Math.max(f-s*a,f-s*b)],col=k==='C'?COL.C:COL.AB,dir=s>0?'v-':'v+';sillas(n);n.z=z;n.rot=[-286.6,f-s*3.6,dir];z.s(M.aluminio,-286.65,-286.55,3.9,4.05,f-s*3.6-.05,f-s*3.6+.05);
    const filas=s>0?[-115.2,-112.6]:[-134,-127.6];for(const [a,b] of [[-301.4,-295.2],[-290.6,-286.4],[-282,-277.8],[-273.6,-267]])if(s<0||b<-286)bancas(z,a+.6,b-.4,...filas);
    if(s>0)bancas(z,-273,-267,-115.2,-112.6),bancas(z,-281.4,-278.4,-115.2,-112.6);
    for(const [u,a,b] of PU){nom(z,`${n.k}${a} · ${n.k}${b}`,u,f-s*.35,3.05,dir,2.6,col,4);for(const l of [-1.75,1.75])z.c(N.azul,u+l-.4,u+l+.4,0,1.05,...q(1,1.5));z.s(M.aluminio,u-1.3,u+1.3,2.45,2.6,...q(-.1,.25));persona(P1,u+1.75,f-s*.55,s>0?Math.PI:0,'f1','#24344f')}
    pasos.push({id:'emb:'+n.k,g:n.k,t:'emb',u:PU[1][0],v:f,x:X(PU[1][0]),z:Z(f),y:P1,e:'z',a:2.3,s,nx:0,nz:s});for(const [u] of PU)puntos.push({t:'emb',nodo:n.k,u,v:f-s*2.6,y:P1,r:3,s})}
  /* tablero de cada esclusa, sobre su puerta, y el de la sala */
  const h=zona(P2),eu=119.85*1.099-396.6;for(const [k,vv,d,t,c] of [['esclusa N',9.62*1.099-123.3,'v+','Esclusa nacional · Salas C4',COL.C],['esclusa I',.18*1.099-123.3,'v-','Esclusa internacional A2 · Salas B4',COL.AB]]){N4[k]={k,z:h,rot:[eu,vv+(d==='v+'?.06:-.06),d],alto:3.3,w:2.3,h:.96};nom(h,t,eu,vv+(d==='v+'?.05:-.05),3.98,d,2.9,c,6)}
  senal(z,-287.4,-118.6,'u-',[{t:'↑ Salas B y C, piso 2'}],3.1,3.4);
  /* ascensor del hall de al lado: en el piso 2 tiene una puerta a cada circulación */
  const ea=90.5*1.099-396.6,ev=-.6*1.099-123.3;ascensor(z,ea,ev,'v+','C4',[P1,P2]);
  for(const [s,tipo,d] of [[1,'nal',2],[-1,'int',2]]){const v=ev+s*(1.4+d);ascs.push({id:'C4',ys:[P1,P2],y:P2,sin:1,tipo,u:ea,v,x:X(ea),z:Z(v),x0:0,x1:0,z0:0,z1:0,nx:0,nz:0,hojas:[],ab:0,quiere:0});puntos.push({t:'asc',id:'C4',u:ea,v,y:P2,r:1.5,ys:[P1,P2],tipo})}
  return z}
/* quién ocupa la sala a una hora. V = vuelos (vuelos.js) que la usan */
export const vent4=v=>[v.fin-(v.a.tipo==='int'?112:88),v.fin-14];
export function ocupa4(VU,t){const L=VU.V.filter(v=>v.c4&&!v.llega),en=L.filter(v=>{const [a,b]=vent4(v);return t>=a&&t<b}).sort((a,b)=>vent4(a)[0]-vent4(b)[0]),tipo=en.length?en[0].a.tipo:null,F=[];let n=0;
  for(const v of en){let k=0;for(let i=0;i<v.N;i++){const p=VU.pax(v,i);if(t>=p.fin&&t<p.tb)k++}const c=Math.round(k*v.cupo/v.N);if(v.a.tipo===tipo)n+=c;F.push({v,n:c,choca:v.a.tipo!==tipo})}
  const sig=L.filter(v=>vent4(v)[0]>t).sort((a,b)=>vent4(a)[0]-vent4(b)[0])[0]||null;
  return {tipo,n,F,sig,sigT:sig?vent4(sig)[0]:null,choca:F.some(f=>f.choca)}}
