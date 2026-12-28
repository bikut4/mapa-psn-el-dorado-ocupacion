/* Mostradores que cambian con la hora. En el ala internacional cada vuelo recibe unos mostradores seguidos y los deja libres cuando
   cierra; Avianca, LATAM y las aerolíneas de la Terminal 2 usan siempre los suyos, y abren más o menos según los vuelos de esa hora.
   Horario de atención y número de puestos: supuestos (3 h 20 a 1 h antes en internacional; 2 h 25 a 45 min antes en nacional). */
import {ISLAS,ISLAS2,islaDe} from './terminal.js';
export const AERO={AV:['Avianca','#c21f2c'],LA:['LATAM','#2a0f87'],'4C':['LATAM','#2a0f87'],G3:['Gol','#f26722'],PU:['Plus Ultra','#0f4c81'],DM:['Arajet','#5a2d91'],JA:['JetSMART','#0e2a5c'],AR:['Aerolíneas Argentinas','#0093d0'],VE:['CLIC','#0c8f6e'],'9R':['SATENA','#1a4f8b'],TK:['Turkish Airlines','#c70a0c'],UA:['United','#0b2f6b'],IB:['Iberia','#d7192d'],AA:['American','#0f3b6e'],AF:['Air France','#0a2463'],KL:['KLM','#0091c8'],UX:['Air Europa','#0a3a82'],B6:['JetBlue','#00308f'],CM:['Copa Airlines','#0b3a75'],P5:['Wingo','#5b2a86'],DL:['Delta','#a6192e'],QL:['Laser','#c8102e'],NK:['Spirit','#3a3a3a'],'9V':['Avior','#1b4f9c'],AM:['Aeroméxico','#0b2343'],AC:['Air Canada','#d22630'],LH:['Lufthansa','#05164d'],EK:['Emirates','#c8102e']};
export const aero=cd=>AERO[cd]||[cd||'Aerolínea','#374151'];
const GRUPO={AV:['AV','AV2','AV3'],LA:['LA','LA2'],VE:['VE'],'9R':['9R'],JA:['JA']},TODAS=[...ISLAS,...ISLAS2];
export const ventana=v=>v.a.tipo==='int'?[v.fin-200,v.fin-60]:[v.fin-145,v.fin-45];
export class Mostradores{
  constructor(V){this.F={};this.G={};for(const I of TODAS)this.F[I.k]=[];
    for(const g in GRUPO){const L=GRUPO[g].map(k=>TODAS.find(I=>I.k===k)),n=L[0].pu.length,o=[];for(let i=0;i<n;i++)for(const I of L)o.push([I,(i*5)%n]);const u=new Set(),O=o.filter(([I,i])=>{const k=I.k+i;return !u.has(k)&&u.add(k)});for(const I of L)for(let i=0;i<n;i++)if(!u.has(I.k+i))O.push([I,i]);this.G[g]={O,V:[]}}
    for(const v of V){if(v.llega)continue;const I=islaDe(v.cd,v.t2);v.gr=I.s1&&!I.t2?null:v.t2?I.k:I.k.slice(0,2);if(v.gr)this.G[v.gr].V.push(v)}
    /* cuántos puestos atienden a cada hora, cada 10 minutos */
    for(const g in this.G){const q=this.G[g];q.n=[];const n=q.O.length;for(let i=0;i<=144;i++){let d=0,pr=0;for(const v of q.V){const [a,b]=ventana(v);if(i*10>=a-5&&i*10<=b+10)d+=v.ancho?2:1;if(i*10>=a-60&&i*10<=v.fin)pr=1}q.n.push(d?Math.min(n,3+Math.ceil(d*(n>20?1.5:1))):pr?2:0)}}
    for(const v of V){if(v.llega)continue;if(v.gr){const q=this.G[v.gr],[a,b]=ventana(v);let m=q.O.length;for(let i=Math.max(0,Math.floor(a/10));i<=Math.min(144,Math.ceil(b/10));i++)m=Math.min(m,q.n[i]);v.mo=q.O.slice(0,Math.max(2,m));continue}
      const I=islaDe(v.cd,v.t2),n=I.pu.length,[a,b]=ventana(v),L=this.F[I.k],lib=(i,k)=>!L.some(q=>q.a<b&&q.b>a&&q.i<i+k&&q.i+q.k>i);let k=v.ancho?5:3,s=-1;
      for(;k>1&&s<0;k--)for(let i=0;i+k<=n;i++)if(lib(i,k)){s=i;break}if(s>=0)k++;else{/* todo ocupado: comparte con el vuelo de la misma aerolínea, o con el que cierra primero */const q=L.filter(q=>q.a<b&&q.b>a).sort((x,y)=>(y.v.cd===v.cd)-(x.v.cd===v.cd)||x.b-y.b)[0];s=q.i;k=q.k}
      const q={v,i:s,k,a,b};L.push(q);v.mo=Array.from({length:k},(_,i)=>[I,s+i])}}
  /* qué hay en cada puesto de una isla a la hora t: null = cerrado */
  estado(I,t){const g=Object.keys(GRUPO).find(g=>GRUPO[g].includes(I.k)),n=I.pu.length,R=Array(n).fill(null);if(g){const q=this.G[g],m=q.n[Math.max(0,Math.min(144,Math.floor(t/10)))]||0;for(let j=0;j<m;j++)if(q.O[j][0]===I)R[q.O[j][1]]={cd:g,t:j%4===3?'Solo equipaje':j===0?'Prioritario':'Check-in'};return R}
    for(const q of this.F[I.k])if(t>=q.a&&t<=q.b)for(let i=q.i;i<q.i+q.k;i++)if(!R[i])R[i]={cd:q.v.cd,t:q.v.nom+(q.v.otro?' · '+q.v.otro:''),v:q.v};return R}
  puestos(v){const L=v.mo.filter(([I])=>I===v.mo[0][0]).map(([I,i])=>I.n0+i).sort((a,b)=>a-b);return v.gr?null:L[0]===L[L.length-1]?`mostrador ${L[0]}`:`mostradores ${L[0]} a ${L[L.length-1]}`}}
/* pantalla larga sobre los puestos de cada cara: aerolínea y vuelo en los abiertos, apagada en los cerrados */
export function pintaMostradores(VU,t){if(!VU.MO)return;for(const I of TODAS){const E=VU.MO.estado(I,t),k=E.map(e=>e?e.cd+e.t:'').join('|');I.est=E;if(I.kk===k)continue;I.kk=k;
  for(const q of I.tv){const c=q.c,g=c.getContext('2d'),w=c.width/q.L.length;g.fillStyle='#0a0f16';g.fillRect(0,0,c.width,c.height);g.textAlign='center';g.textBaseline='middle';const pon=(s,x,y,h,m)=>{g.font=`${h>24?800:600} ${h}px system-ui,sans-serif`;const a=g.measureText(s).width;if(a>m)g.font=`${h>24?800:600} ${h*m/a}px system-ui,sans-serif`;g.fillText(s,x,y)};
    q.L.forEach((i,j)=>{const e=E[i],x=j*w,[n,col]=e?aero(e.cd):['Cerrado','#151c26'];g.fillStyle=col;g.fillRect(x+3,3,w-6,c.height-6);g.fillStyle=e?'#fff':'#56616f';if(e){pon(n,x+w/2+12,20,27,w-50);pon(e.t,x+w/2+12,45,18,w-50)}else pon('Cerrado',x+w/2+12,32,20,w-50);g.fillStyle=e?'#f2b705':'#2b3542';g.fillRect(x+3,3,30,c.height-6);g.fillStyle=e?'#111827':'#56616f';pon(String(I.n0+i),x+18,33,19,26)});q.t.needsUpdate=true}}}
