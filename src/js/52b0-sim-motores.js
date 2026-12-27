/* ===================== v157: LA ZONA DE MOTORES DE LA SIMULACIÓN 3D =====================
   - `hangar(m)`: el hangar de la G2. Contorno real (`__ent.HAN`); por dentro, cerchas, pórticos, luminarias, andamios y bancos.
   - `recinto(m)`: el recinto de prueba de motores (GRE) de la G1: tres paredes acústicas con soportes por fuera, rejillas de
     aire, borde redondeado, deflector curvo al fondo, reflectores, cuarto de control y puertas. Lo hizo Blast Deflectors para
     OPAIN (tres lados, hasta B747); el eje del muro es el del mapa. No hay medida pública de la altura: 12,5 m es supuesta.
   Todo se arma en el sitio `en(d,l)`: d = metros hacia adentro desde la entrada, l = metros a la derecha de quien entra. */
if(PAGINA==='sim')window.__motores=(function(){
  const E=window.__ent,sen=Math.sin,cos=Math.cos;
  const MA={mate:0,vidrio:6,muro:7,techo:8,luz:9,lamina:10,acero:11,pinta:15};
  /* herramientas para dibujar en las medidas de cada recinto */
  const local=(m,Z)=>{const C=cos(Z.h),S=sen(Z.h),p=(d,y,l)=>{const q=Z.en(d,l);return[q[0],y,q[1]];},n=(d,y,l)=>[C*d-S*l,y,S*d+C*l];
    const cara=(a,b,c,e,k,N)=>m.cara(p(...a),p(...b),p(...c),p(...e),k,n(...N));
    const caja=(d0,d1,y0,y1,l0,l1,k,kt)=>{cara([d0,y0,l0],[d0,y0,l1],[d0,y1,l1],[d0,y1,l0],k,[-1,0,0]);cara([d1,y0,l0],[d1,y0,l1],[d1,y1,l1],[d1,y1,l0],k,[1,0,0]);cara([d0,y0,l0],[d1,y0,l0],[d1,y1,l0],[d0,y1,l0],k,[0,0,-1]);cara([d0,y0,l1],[d1,y0,l1],[d1,y1,l1],[d0,y1,l1],k,[0,0,1]);cara([d0,y1,l0],[d1,y1,l0],[d1,y1,l1],[d0,y1,l1],kt||k,[0,1,0]);cara([d0,y0,l0],[d1,y0,l0],[d1,y0,l1],[d0,y0,l1],k,[0,-1,0]);};
    return{p,n,cara,caja,barra:(a,b,r,k,s=5)=>m.barra(p(...a),p(...b),r,r,k,s)};};
  function hangar(m){
    const Z=E.HAN,{cara,caja,barra}=local(m,Z),W=Z.w/2,F=Z.f,A=Z.alto,y=l=>A+4.2*(1-(l/W)**2),LA=[.80,.82,.84,MA.lamina],IN=[.88,.89,.90,MA.lamina],AZ=[.13,.24,.40,MA.mate],AC=[.70,.72,.74,MA.mate],AM=[.86,.60,.05,MA.mate],VI=[.42,.52,.58,MA.vidrio],MU=[.62,.62,.60,MA.muro];
    /* paredes: zócalo de concreto, lámina, franja de luz natural; dos caras, porque se ven por dentro */
    const pared=(a,b,N,c=[0,0])=>{const q=(P,yy,o)=>[P[0]+N[0]*o,yy,P[1]+N[2]*o];for(const [o,s] of [[0,1],[-.45,-1]]){const k=s>0?LA:IN,M=N.map(x=>x*s);for(const [y0,y1,K] of [[0,3,MU],[3,14.6,k],[14.6,17.2,VI],[17.2,A,k]])cara(q(a,y0,o),q(b,y0,o),q(b,y1,o),q(a,y1,o),K,M);}};
    pared([0,-W],[F,-W],[0,0,-1]);pared([0,W],[F,W],[0,0,1]);pared([F,-W],[F,W],[1,0,0]);
    const N=16,ls=Array.from({length:N+1},(_,i)=>-W+i*2*W/N);
    for(let i=0;i<N;i++){const a=ls[i],b=ls[i+1],t=[...[.70,.72,.74],MA.techo],cl=i%4===2;
      cara([-1.2,y(a),a],[F+.6,y(a),a],[F+.6,y(b),b],[-1.2,y(b),b],t,[0,1,0]);cara([-1.2,y(a)-.35,a],[F,y(a)-.35,a],[F,y(b)-.35,b],[-1.2,y(b)-.35,b],[.80,.81,.82,MA.mate],[0,-1,0]);
      if(cl)for(let d=6;d<F-8;d+=12)cara([d,y(a)+.06,a+.8],[d+8,y(a)+.06,a+.8],[d+8,y(b)+.06,b-.8],[d,y(b)+.06,b-.8],VI,[0,1,0]);
      /* frente y fondo entre el borde de la puerta y el techo */
      for(const [d,s] of [[-.05,-1],[.4,1]])cara([d,A-1.6,a],[d,A-1.6,b],[d,y(b),b],[d,y(a),a],s<0?AZ:IN,[s,0,0]);
      for(const [d,s] of [[F,1],[F-.45,-1]])cara([d,A,a],[d,A,b],[d,y(b),b],[d,y(a),a],LA,[s,0,0]);}
    cara([-.05,A-1.6,-W],[-.05,A-1.6,W],[.4,A-1.6,W],[.4,A-1.6,-W],AC,[0,-1,0]);
    /* puertas corredizas recogidas a los lados y sus rieles */
    for(const s of [-1,1]){for(let j=0;j<4;j++)caja(-.9-j*.42,-.62-j*.42,.12,A-1.5,s*(W-3.9)-(s<0?0:0),s*(W-.1),j%2?[.74,.76,.78,MA.lamina]:LA);}
    for(let j=0;j<4;j++)cara([-.84-j*.42,.03,-W],[-.70-j*.42,.03,-W],[-.70-j*.42,.03,W],[-.84-j*.42,.03,W],[.30,.31,.33,MA.acero],[0,1,0]);
    /* pórticos y cerchas */
    for(let d=.6;d<F;d+=8.95){for(const s of [-1,1])caja(d-.25,d+.25,0,A,s<0?-W+.5:W-1.2,s<0?-W+1.2:W-.5,AC);
      for(let i=0;i<N;i++){const a=ls[i],b=ls[i+1],u=l=>y(l)-.55,q=l=>A-.9+(y(l)-A)*.45;barra([d,u(a),a],[d,u(b),b],.13,AC);if(i&&i<N)barra([d,q(a),a],[d,i===N-1?u(b):q(b),b],.12,AC);if(i){barra([d,u(a),a],[d,q(a),a],.07,AC,4);barra([d,q(a),a],[d,u(b),b],.07,AC,4);}}}
    for(let d=5;d<F-3;d+=9)for(let i=2;i<N-1;i+=2){const l=ls[i],h=A-.9+(y(l)-A)*.45-.7;caja(d-.5,d+.5,h,h+.14,l-.5,l+.5,[1,.97,.90,MA.luz]);}
    /* piso pintado, franjas y zona de trabajo */
    cara([-.3,.022,-W+.4],[F-.4,.022,-W+.4],[F-.4,.022,W-.4],[-.3,.022,W-.4],[.63,.65,.66,MA.pinta],[0,1,0]);
    for(const s of [-1,1])cara([2,.034,s*(W-3.2)],[F-4,.034,s*(W-3.2)],[F-4,.034,s*(W-3.36)],[2,.034,s*(W-3.36)],[.85,.62,.05,MA.pinta],[0,1,0]);cara([F-4.16,.034,-W+3.2],[F-4,.034,-W+3.2],[F-4,.034,W-3.2],[F-4.16,.034,W-3.2],[.85,.62,.05,MA.pinta],[0,1,0]);
    cara([-1,.036,-.16],[F-14,.036,-.16],[F-14,.036,.16],[-1,.036,.16],[.85,.62,.05,MA.pinta],[0,1,0]);
    /* estantes y bancos contra las paredes, andamios y equipos: todo por fuera de la franja amarilla */
    for(let l=-W+4;l<W-5;l+=6.2){caja(F-1.7,F-.7,0,2.3,l,l+4.6,[.16,.28,.45,MA.lamina]);for(const h of [.9,1.7])caja(F-1.75,F-1.7,h,h+.5,l+.4,l+4.2,[.72,.50,.22,MA.mate]);}
    for(const s of [-1,1])for(let d=7;d<F-10;d+=13){const L=(a,b)=>s<0?[-W+1.3+a,-W+1.3+b]:[W-1.3-b,W-1.3-a];caja(d,d+3.6,.85,.95,...L(0,1.2),[.55,.42,.28,MA.mate]);for(const e of [d+.1,d+3.4])caja(e,e+.1,0,.85,...L(.1,1.1),AC);caja(d+4.6,d+5.6,0,1.15,...L(.1,.9),[.70,.09,.07,MA.mate]);
      for(let h=0;h<3;h++){caja(d+7,d+9.6,1.9*(h+1),1.9*(h+1)+.08,...L(0,1.5),[.62,.64,.66,MA.acero]);}for(const e of [d+7,d+9.6])for(const f of [0,1.5])barra([e,0,L(f,f)[0]],[e,6.8,L(f,f)[0]],.045,AM,4);for(let h=0;h<3;h++)barra([d+7,1.9*h,L(1.5,1.5)[0]],[d+9.6,1.9*(h+1),L(1.5,1.5)[0]],.035,AM,4);}
    /* un motor en su soporte */
    {const d=F-7.5,l=W-7,q=[0,1,2].map(i=>[d-1.9+i*1.5,1.65,l]);m.barra(local(m,Z).p(d-2,1.65,l),local(m,Z).p(d+.6,1.65,l),1.02,.98,[.80,.81,.83,MA.lamina],18);m.barra(local(m,Z).p(d+.6,1.65,l),local(m,Z).p(d+2,1.65,l),.72,.34,[.45,.42,.38,MA.acero],16);m.barra(local(m,Z).p(d-2.02,1.65,l),local(m,Z).p(d-1.7,1.65,l),.94,.94,[.08,.08,.09,MA.mate],18);for(const e of [-.9,.9])caja(d-2.2,d+2,.35,.55,l+e-.1,l+e+.1,AM);for(const e of [-1.6,.9])for(const f of [-.9,.9])barra([d+e,.4,l+f],[d+e,1.5,l+f*.8],.06,AM);}
    /* oficinas pegadas a la pared del fondo, por fuera */
    caja(F+.02,F+5.4,0,4.2,-W+6,W-6,[.80,.79,.76,MA.muro],[.60,.60,.59,MA.techo]);
  }
  function recinto(m){
    const Z=E.GRE,{p,cara,caja,barra}=local(m,Z),H=Z.alto,Q=Z.p.map(q=>Z.de(...q)),PA=[.70,.72,.73,MA.lamina],PE=[.79,.80,.80,MA.lamina],AC=[.50,.53,.56,MA.mate],RE=[.10,.11,.12,MA.mate],n=Q.length;
    const c=[50,0]; /* centro: para saber qué lado es adentro */
    for(let i=1;i<n;i++){const a=Q[i-1],b=Q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];let v=[-u[1],u[0]];if((c[0]-a[0])*v[0]+(c[1]-a[1])*v[1]<0)v=[-v[0],-v[1]];
      const at=(s,y,o)=>[a[0]+u[0]*s+v[0]*o,y,a[1]+u[1]*s+v[1]*o],N=[v[0],0,v[1]],M=[-v[0],0,-v[1]],tras=i===5,pun=i===1||i===n-1; /* las puntas bajan hacia la entrada */
      const h=s=>pun?6.2+(H-6.2)*Math.min(1,(i===1?s:l-s)/(l*.8)):H,K=Math.max(1,Math.round(l/6.1)),w=l/K;
      for(let j=0;j<K;j++){const s0=j*w,s1=s0+w,h0=h(s0),h1=h(s1);
        /* adentro, panel acústico perforado con marcos; afuera, lámina */
        cara(at(s0,0,.35),at(s1,0,.35),at(s1,h1,.35),at(s0,h0,.35),PE,N);cara(at(s0,0,-.35),at(s1,0,-.35),at(s1,h1,-.35),at(s0,h0,-.35),PA,M);
        for(let y=2.4;y<Math.min(h0,h1);y+=2.4)cara(at(s0,y-.05,.37),at(s1,y-.05,.37),at(s1,y+.05,.37),at(s0,y+.05,.37),AC,N);cara(at(s0-.06,0,.38),at(s0+.06,0,.38),at(s0+.06,h0,.38),at(s0-.06,h0,.38),AC,N);
        if(!tras&&!pun&&j%2===0)for(const [o,g] of [[.39,N],[-.39,M]]){cara(at(s0+.5,.6,o),at(s1-.5,.6,o),at(s1-.5,4.2,o),at(s0+.5,4.2,o),RE,g);for(let y=.9;y<4.1;y+=.42)cara(at(s0+.5,y,o*1.02),at(s1-.5,y,o*1.02),at(s1-.5,y+.17,o*1.35),at(s0+.5,y+.17,o*1.35),AC,g);}
        /* soportes de acero por fuera, cada 6 m */
        const P=(o,y)=>at(s0,y,o);barra(P(-.6,0),P(-.6,h0),.17,AC,6);barra(P(-4.2,0),P(-.6,h0*.72),.14,AC,6);barra(P(-2.4,h0*.36),P(-.6,h0*.30),.08,AC,4);const z=at(s0,0,-4.2);caja(z[0]-.5,z[0]+.5,0,.35,z[2]-.5,z[2]+.5,[.6,.6,.58,MA.muro]);
        /* borde redondeado arriba */
        m.barra(p(...at(s0,h0,-.05)),p(...at(s1,h1,-.05)),.62,.62,[.82,.83,.83,MA.lamina],10);
        if(!pun&&!tras&&j%2){const q=at((s0+s1)/2,H+.55,.7);caja(q[0]-.35,q[0]+.35,q[1],q[1]+.5,q[2]-.35,q[2]+.35,AC);const r=at((s0+s1)/2,H+.6,1.12);caja(r[0]-.06,r[0]+.06,r[1],r[1]+.36,r[2]-.28,r[2]+.28,[1,.97,.88,MA.luz]);LUC.push(p(...at((s0+s1)/2,H+.8,1.2)));}}
      /* deflector curvo del fondo: sube el chorro */
      if(tras){const J=9,cu=k=>{const t=k/J*Math.PI/2;return[5.2-4.6*sen(t)+0,.05+6.4*(1-cos(t))];};for(let j=0;j<K;j++)for(let k=0;k<J;k++){const [o0,y0]=cu(k),[o1,y1]=cu(k+1);cara(at(j*w+.12,y0,o0),at((j+1)*w-.12,y0,o0),at((j+1)*w-.12,y1,o1),at(j*w+.12,y1,o1),k%2?[.56,.58,.60,MA.acero]:[.48,.50,.52,MA.acero],[v[0]*.7,.7,v[1]*.7]);}}}
    /* cuarto de control y puerta de personal en el muro de la izquierda, por fuera */
    const s=E.GRE.base,B=[.84,.84,.82,MA.muro];caja(s[0]-3,s[0]+3,0,3,s[1]-2,s[1]+2,B,[.5,.5,.5,MA.techo]);caja(s[0]-3.03,s[0]-3,1.1,2.2,s[1]-1.4,s[1]+1.4,[.2,.3,.36,MA.vidrio]);
    const e=E.GRE.puerta;caja(e[0]-.6,e[0]+.6,0,2.3,e[1]-.55,e[1]+.55,[.12,.36,.20,MA.mate]);caja(e[0]-.5,e[0]+.5,2.5,2.8,e[1]-.6,e[1]+.6,[.10,.9,.35,MA.luz]);
    /* manga de viento, línea de parqueo y marca donde para el tren principal */
    barra([-3,0,-46],[-3,7,-46],.06,AC);m.barra(p(-3,6.8,-46),p(-.6,6.5,-45),.42,.18,[.95,.40,.04,MA.mate],8);
    const Y=[.86,.62,.04,MA.pinta];for(const d of [44,50,58])cara([d,.031,-4],[d+.3,.031,-4],[d+.3,.031,4],[d,.031,4],Y,[0,1,0]);
  }
  const LUC=[];
  /* la puerta y el cuarto quedan sobre el muro izquierdo, hacia la mitad */
  {const g=E.GRE,q=g.p.map(x=>g.de(...x)),L=q.filter(x=>x[1]<0);const a=L.reduce((m,x)=>!m||Math.abs(x[0]-20)<Math.abs(m[0]-20)?x:m,null),b=L.reduce((m,x)=>!m||Math.abs(x[0]-62)<Math.abs(m[0]-62)?x:m,null),f=(38-a[0])/(b[0]-a[0]);g.puerta=[38,a[1]+(b[1]-a[1])*f];g.base=[38,g.puerta[1]-7.5];}
  return{hangar,recinto,LUC};
})();
