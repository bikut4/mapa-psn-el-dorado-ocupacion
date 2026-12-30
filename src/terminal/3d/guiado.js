/* v177: recorrido guiado. La guía para pasajeros (guia/) manda una ruta ya calculada y la persona la camina sola; aquí solo se sabe en qué
   punto de la ruta va. Las indicaciones y los botones los pone la guía. o: {L:[[x,y,z]…] en metros del modelo, J:[i…] tramos que se saltan
   (ascensor, bus), P:[[metro, segundos]…] dónde se detiene, R:[[metro, texto, x, y, z, color]…] rótulos, s, vel, anda, ojos, rol} */
export class Guiado{
  constructor(o,M){this.M=M;this.L=o.L;this.J=new Set(o.J||[]);this.P=o.P||[];this.R=o.R||[];this.rol=o.rol==='int'?'int':'nal';this.C=[0];
    for(let i=1;i<o.L.length;i++)this.C.push(this.C[i-1]+(this.J.has(i-1)?0:Math.hypot(o.L[i][0]-o.L[i-1][0],o.L[i][2]-o.L[i-1][2])));
    this.T=this.C[this.C.length-1];this.s=0;this.i=1;this.vel=2.4;this.anda=true;this.ojos=false;this.quieto=0;this.va=0;this.pon(o)}
  pon(o){if('n' in o)this.n=o.n;if(o.vel)this.vel=o.vel;if('anda' in o)this.anda=!!o.anda;if('ojos' in o)this.ojos=!!o.ojos;if('s' in o){this.s=Math.max(0,Math.min(this.T,o.s));this.quieto=0;this.hechas=new Set(this.P.map((p,k)=>p[0]<this.s-.05?k:-1));this.i=1;while(this.i<this.L.length-1&&this.C[this.i]<=this.s)this.i++;return true}if(!this.hechas)this.hechas=new Set();return false}
  /* el punto a s metros del comienzo, sin pasar de un salto si tope es verdadero */
  en(s,tope){let i=this.i;const C=this.C,L=this.L;while(i>1&&C[i-1]>s)i--;while(i<L.length-1&&C[i]<=s){if(tope&&this.J.has(i))return L[i];i++}const a=L[i-1],b=L[i],l=C[i]-C[i-1],k=l>0?Math.max(0,Math.min(1,(s-C[i-1])/l)):1;return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}
  /* avanza; devuelve true si cambió de lugar de un salto */
  paso(dt){this.mueve=false;if(this.quieto>0){if(this.anda)this.quieto-=dt;return false}if(!this.anda||this.s>=this.T)return false;
    let n=Math.min(this.T,this.s+this.vel*dt);for(let k=0;k<this.P.length;k++){const p=this.P[k];if(!this.hechas.has(k)&&p[0]<=n+1e-6){this.hechas.add(k);n=Math.max(this.s,Math.min(n,p[0]-.001));this.quieto=p[1];break}}
    this.mueve=n>this.s+1e-5;this.s=n;let salto=false;while(this.i<this.L.length-1&&this.C[this.i]<=this.s){if(this.J.has(this.i))salto=true;this.i++}return salto}
  get fin(){return this.s>=this.T-.01}
  /* lo que falta de la línea, hasta el próximo salto */
  resto(){const Q=[this.en(this.s)];for(let i=this.i;i<this.L.length;i++){Q.push(this.L[i]);if(this.J.has(i))break}return Q}
}
