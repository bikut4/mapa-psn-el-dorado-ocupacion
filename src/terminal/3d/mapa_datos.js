/* Lo que el minimapa (mapa.js) necesita de la terminal completa: pisos, puertas, rótulos y baños. */
import {P1,E1,P2,P3,P4,X,Z,U,NODOS,NODOS2,PUERTAS,PUERTAS1,PUERTAS2,SITIOS} from './planta.js';
import {PTA,PSALA,ESCL,SALA,Y47,DY} from './geo.js';
import {BANOS} from './interior.js';
const ROT=(()=>{const o=[],p=(t,u,v,y,k,c,s)=>o.push([t,X(u),Z(v),y,k,c,s]);
  for(const n of NODOS)p(n.k,n.s?n.u:n.u+7,n.s?n.b-n.s*6:n.v,n.y||P2,0,'#1457b8');for(const n of NODOS2)p(n.k,n.u,n.v+6,n.y,0,'#1457b8');
  for(const k in SALA){const b=SALA[k].bl[0];o.push([{P:'C7 · B7',22:'C8 · B6',24:'C9 · B5',27:'B3',17:'C6 · B8',15:'C5'}[k]||k,(b.x0+b.x1)/2,b.a,SALA[k].f?P2:E1,0,'#1457b8'])}
  for(const [L,y] of [[PUERTAS,P2],[PUERTAS1,P1],[PUERTAS2,P1]])for(const d of L)p('Puerta '+d.n,d.u,d.v,y,2,'#b45309',''+d.n);
  for(const s of SITIOS)if(s[0]!=='Comida'&&(s[0]!=='Oficinas de aerolíneas'||s[4]>P2+1))p(s[1],s[2],s[3],s[4],s[0]==='Salir'?4:3,'#334155');return o})();
export const datosMapa=E=>({niveles:[P1,E1,P2,P3,P4],pisos:E.pisosM,muros:E.muros,puertas:[[PTA,Y47],[PSALA,Y47],[ESCL,Y47+DY]],rot:ROT,
  bano:[...BANOS.map(q=>[q[0],q[1],q[2]?P2:E1]),...E.TR.banos.map(q=>[X(q[0]),Z(q[1]),q[2]])],
  cuadro:o=>U(o.x)>700?[X(822),X(1074),Z(-330),Z(-45)]:[X(-410),X(526),Z(-156),Z(222)]});
