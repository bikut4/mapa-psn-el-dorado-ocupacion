/* Quién puede cruzar cada puerta del Swing gate cuando camina como pasajero. Lo nacional y lo internacional no se juntan nunca:
   cada sala, y cada pasillo que comparten, es del tipo de vuelo que lo está usando a esa hora, y solo entran pasajeros de ese tipo.
   Quien sigue un vuelo puede además pasar por las puertas del camino de su vuelo. El inspector no tiene esta restricción. */
import {PUENTE,SALA} from './geo.js';
/* a qué dos espacios da cada puerta. N e I: circulación nacional e internacional; M: hall de la escalera a la C7/B7;
   Z: pasillo corto entre M, la C8/B6 y la C9/B5; con número, la sala de esa PSN. Sin espacios = solo con el vuelo propio. */
const UNE={A16:['22','Z'],A17:['Z','M'],A22:['M','N'],A23:['N','17'],A24:['N','17'],A13:['Z','24'],A10:['I','24'],A12:['I','Z'],A4:['I'],A1:['I','27'],
  A5:['N'],A20:['N','15'],A28:['N','15'],B6:['I'],B5:['I'],B3:['I'],B1:['I'],B7:['N'],B8:['N'],B9:['N'],B10:['N']};
/* pasillo nacional: por estas pasa también el pasajero internacional que va a la C7/B7, que ya entró por la A3 y la A5 */
const TODOS=new Set(['A27','A29']);
/* qué vuelos ocupan cada espacio compartido */
const USA={P:v=>['19','20'].includes(v.a.psn),M:v=>['19','20'].includes(v.a.psn)||v.cruza.includes('A22')||v.cruza.includes('A17'),Z:v=>['A17','A16','A13','A12'].some(d=>v.cruza.includes(d))};
/* de quién es un espacio a esa hora: 'nal', 'int' o null si hay vuelos de los dos. Vacío, sigue siendo del último que lo usó */
export function dueno(F,k,t){if(k==='N'||k==='15')return 'nal';if(k==='I'||k==='27')return 'int';
  
  const L=F.V.filter(v=>v&&!v.llega&&v.cruza&&(USA[k]?USA[k](v):v.a.psn===k)),A=L.filter(v=>t>=v.a.ini-6&&t<v.fin);
  if(A.length)return A.every(v=>v.a.tipo===A[0].a.tipo)?A[0].a.tipo:null;
  let u=null;for(const v of L)if(v.fin<=t&&(!u||v.fin>u.fin))u=v;if(!u)for(const v of L)if(!u||v.a.ini<u.a.ini)u=v;return u&&u.a.tipo}
/* caminos del vuelo propio */
const rutas=(v,t)=>{if(!v.llega)return [v.ing.P,...Object.values(v.ab).map(c=>c.P)];const x=[...v.tr].reverse().find(x=>x.ok&&x.t<=t+.01)||v.tr.find(x=>x.ok);return [x?x.c.c.P:v.base.c.P]};
const toca=(P,d,alta)=>{for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];if((a[2]>.9)!==alta&&(b[2]>.9)!==alta)continue;const x=b[0]-a[0],z=b[1]-a[1],l=x*x+z*z||1,s=Math.max(0,Math.min(1,((d.x-a[0])*x+(d.z-a[1])*z)/l));if(Math.hypot(a[0]+x*s-d.x,a[1]+z*s-d.z)<Math.min(.9,d.a/2))return true}return false};
/* puertas que ese pasajero puede cruzar; v = su vuelo dentro del Swing gate, o nada si camina libre */
export function permitidas(F,PU,alta,rol,v,t){const S=new Set(TODOS),D={},du=k=>k in D?D[k]:D[k]=dueno(F,k,t);
  for(const id in UNE)if(UNE[id].every(k=>du(k)===rol))S.add(id);
  if(v){const R=rutas(v,t);for(const id in PU)if(!/^[DE]\d/.test(id)&&R.some(P=>toca(P,PU[id],alta(id))))S.add(id);S.add('D'+v.a.psn);if(!v.llega){S.add('E'+v.a.psn);if(v.a.psn==='19')S.add('PA');if(v.a.psn==='20')S.add('PB')}}
  else for(const p in PUENTE){const s=PUENTE[p].s;if(p==='19'||p==='20'||(s<0)===(rol==='int'))S.add('D'+p)}
  S.add(rol==='int'?'C4I':'C4N');
  S.bajar=v&&USA.P(v)||du('P')===rol;return S}
/* donde no hay puerta: por el pasillo nacional un pasajero internacional no sigue hacia el muelle C, y a la escalera de la C7/B7
   solo bajan los de esa sala (bajar = true si puede) */
export const cordon=(rol,bajar,x,z,y)=>rol==='int'&&y>8&&x>99.5&&x<151&&z>2.4&&z<15&&!(z<9.5&&x>118.1&&x<121.6||x>105&&x<118.3&&z>2.9&&z<5.8)||!bajar&&x>22&&x<32.6&&z>-.2&&z<2.2&&y>4.9&&y<9;
/* sala compartida que queda en ese punto */
export const salaEn=(x,z,f)=>Object.keys(SALA).find(k=>{const S=SALA[k],r=S.r;return !!S.f===f&&x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]});
