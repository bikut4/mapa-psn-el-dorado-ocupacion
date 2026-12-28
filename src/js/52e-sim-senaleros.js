/* ===================== v157: SEÑALEROS Y GUÍAS DE PUNTA DE ALA DE LA SIMULACIÓN 3D =====================
   Quién va a cada movimiento, con el estándar de plataforma de OPAIN (GSO-ET-0003, 5.5): el señalero al frente y una persona en
   cada punta de ala, en su sitio al menos 2 minutos antes de que llegue el avión, y calzos solo con motores y baliza apagados.
   - Llegada (y remolque que llega): señalero adelante a la izquierda, con bastones, y dos guías; después ponen calzos y conos.
   - Salida (y remolque que sale): uno de audífonos junto a la nariz y dos guías que caminan con el avión durante el empuje; al
     soltar la barra, el de audífonos da la señal de «listo» y los tres se van en el tractor: nadie se queda en la calle.
   - Prueba de motores en la G1: señalero al frente y vigía con extintor, los dos fuera del chorro y de la toma de aire.
   La gente sale de una puerta del edificio más cercano o de una caseta y vuelve a ella (`base`); los trayectos son supuestos.
   Todo sale de la hora (`plan` arma los pasos una vez por movimiento): se puede ir hacia atrás y da lo mismo. */
if(PAGINA==='sim')window.__gente=(function(){
  const TY=__tray,V=__platVarias,W=window.__mundo,E=window.__ent,S=window.__serv,hip=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c),OX=7000/SC,OZ=4300/SC,F=TY.IF,VA=1.45;
  const lim=(x,a,b)=>Math.max(a,Math.min(b,x)),gira=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  let BAS=[],LKO=null,PL=new Map(),BS=new Map();
  const CAS=[]; /* casetas de personal: x, z, rumbo */
  /* de dónde sale la gente de una PSN: la pared más cercana a la nariz, o una caseta junto a la vía de servicio */
  function base(psn,q,s){let b=BS.get(psn);if(b)return b;const n=[s.x-OX+Math.cos(s.h)*(q.nariz+5),s.y-OZ+Math.sin(s.h)*(q.nariz+5)];
    if(psn==='G1')b=E.GRE.en(E.GRE.puerta[0],E.GRE.puerta[1]+.9);
    else if(psn==='G2')b=E.HAN.en(E.HAN.f-1.6,-22);
    else{let m=null;for(const P of [...W.EDI.map(e=>e.p),...E.brazos.map(e=>e[0])])for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length],x=c[0]-a[0],z=c[1]-a[1],l=x*x+z*z;if(l<4)continue;const f=lim(((n[0]-a[0])*x+(n[1]-a[1])*z)/l,.05,.95),p=[a[0]+x*f,a[1]+z*f],d=hip(p[0]-n[0],p[1]-n[1]);if(d<85&&(!m||d<m.d))m={d,p};}
      if(m)b=m.p;
      else{ /* caseta en el borde de adelante de la PSN, sin tapar vías, calles ni otras PSN; se comparte con la vecina */
        for(const c of CAS)if(hip(c[0]-n[0],c[1]-n[1])<110&&(!m||hip(c[0]-n[0],c[1]-n[1])<m.d))m={d:hip(c[0]-n[0],c[1]-n[1]),p:c};
        if(!m)for(let r=8;r<100&&!m;r+=6)for(let i=0;i<20;i++){const a=s.h+(i%2?1:-1)*Math.ceil(i/2)*.31,x=n[0]+Math.cos(a)*r,z=n[1]+Math.sin(a)*r;
            if(S.calle(x,z)||W.enEdi(x,z,3)||E.serv.some(v=>v.p.some((p,j)=>j&&W.dseg(x,z,v.p[j-1],p)<6.5))||S.PUES.some(p=>hip(p.x-x,p.z-z)<8)||W.SITIOS.some(o=>hip(o.x-x,o.z-z)<120&&TY.sepa([[x,z,x+.1,z,2.4]],TY.cuerpo(o.q,o.x,o.z,o.h))<4))continue;const h=Math.atan2(n[1]-z,n[0]-x);CAS.push([x,z,h]);m={p:[x,z,h]};break;}
        const p=m?m.p:[n[0],n[1],s.h];b=[p[0]+Math.cos(p[2]||0)*1.2,p[1]+Math.sin(p[2]||0)*1.2];}}
    BS.set(psn,b);return b;}
  /* camino a pie con hora de salida; da la vuelta por delante de la nariz para no pasar por debajo del avión */
  const andar=(P,t0,v=VA)=>{const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+hip(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return{a:t0,b:t0+c[c.length-1]/v,P,c,v};};
  const dura=(P,v=VA)=>andar(P,0,v).b;
  /* pasos de una persona: {a,b,P} camina; {a,b,p,h,g} espera en p mirando a h con el gesto g; {a,b,f} posición calculada */
  /* si el sitio cae dentro de un edificio, el más cercano hacia la cola que esté afuera */
  const fuera=(pe,i,ad,la)=>{for(const d of [0,-3,-6,-10,-15]){const p=pe(i,ad+d,la);if(!W.enEdi(p[0],p[1],.5))return p;}return null;};
  function plan(o){let r=PL.get(o);if(r)return r;r=[];PL.set(o,r);const v=o.tr,T=v.T,q=T.q;if(q.L<18)return r;const fin=TY.fin(v),n=T.n;
    const pe=(i,ad,la)=>{const j=lim(Math.round(i),0,n),c=Math.cos(T.h[j]),s=Math.sin(T.h[j]);return[T.x[j]-OX+c*ad-s*la,T.y[j]-OZ+s*ad+c*la];};
    if(o.k!=='S'){ /* llega */
      const psn=o.k==='T'?o.dest:o.psn,B=base(psn,q,TY.SITIO(psn,q)),h=T.h[n],nz=q.nariz,g1=psn==='G1',fr=q.L/2+4,w=q.B/2+4;let S0=null;for(const [a,l] of [[8,-6],[6,-7],[4,-8.5],[3,8.5],[1,-11],[-3,-12],[-3,12],[-9,-13],[-9,13]]){S0=pe(n,q.L/2+a,l);if(!W.enEdi(S0[0],S0[1],.6))break;}
      if(g1){const Z=E.GRE,p=Z.puerta;S0=Z.en(p[0]-5,p[1]+3.4);}
      const t1=fin-150,ce=h+Math.PI,cz=pe(n,nz,q.w+.5),sale=g1?V.ops.find(x=>x.desde===o.est):null,fg=sale?sale.tr.t0-40:0;
      {const P=[B,S0],p=[andar(P,t1-dura(P))];p.push({a:p[0].b,b:fin+4,p:S0,h:ce,g:'guia',o});p.push({a:fin+4,b:fin+34,p:S0,h:ce,g:'nada'});
        const Q=andar([S0,cz],fin+34);p.push(Q,{a:Q.b,b:Q.b+18,p:cz,h:h+Math.PI*1.2,g:'agacha'});
        if(g1&&sale){const L=pe(n,q.L/2+13,-9),R=andar([cz,L],Q.b+18);p.push(R,{a:R.b,b:fg,p:L,h:ce+.25,g:'motor',f0:fin+420,f1:fg-380},andar([L,B],fg));}
        else p.push(andar([cz,pe(n,fr,4),B],Q.b+18));r.push({p,bas:1});}
      for(const s of [1,-1]){const g=E.GRE.puerta,A=g1?E.GRE.en(g[0]+4*s+1,g[1]+2.6):fuera(pe,n,-1,s*w),D=fuera(pe,n,fr,s*Math.min(w,16))||A;if(!A)continue;const P=g1?[B,A]:[B,D,A],p=[andar(P,t1-dura(P))];p.push({a:p[0].b,b:fin+4,p:A,h:ce,g:'ala',o});p.push({a:fin+4,b:fin+78,p:A,h:h-s*Math.PI/2,g:'nada'});
        if(g1&&s>0&&sale){const L=pe(n,nz+5,11),R=andar([A,L],fin+78);p.push(R,{a:R.b,b:fg,p:L,h:ce-.5,g:'nada',ext:1},andar([L,B],fg));}
        else p.push(andar(g1?[A,B]:[A,D,B],fin+78));r.push({p,bas:1});}
    }
    if(o.k!=='L'&&o.psn!=='G1'){ /* sale: lo empujan o lo sacan remolcado */
      let f=T.emp||0;if(o.k==='S')for(let i=0;i<=n&&i<(T.sale||n);i++)if([F.empuje,F.hala,F.remolque].includes(T.f[i]))f=i;
      const B=base(o.psn,q,TY.SITIO(o.psn,q)),t0=v.t0,tf=t0+f,w=q.B/2+4,h=T.h[f],nz=q.nariz,tr=pe(f,nz+8.5,-1.9),signo=o.k==='S';
      const col=i=>lim(i,0,f);
      {const A=pe(0,nz+1.5,4.2),P=[B,pe(0,q.L/2+3,5),A],p=[andar(P,t0-200-dura(P))];p.push({a:p[0].b,b:t0,p:A,h:T.h[0]+Math.PI,g:'oido'},{a:t0,b:tf,f:t=>[...pe(col(t-t0),nz+1.5,4.2),T.h[Math.round(col(t-t0))]],g:'oido'});
        const L=pe(f,nz+9,4.6),R=andar([pe(f,nz+1.5,4.2),L],tf);p.push(R,{a:R.b,b:tf+18,p:L,h:h+Math.PI,g:signo?'listo':'nada'},{...andar([L,pe(f,nz+8.5,1.9)],tf+18)});r.push({p});}
      for(const s of [1,-1]){const A=fuera(pe,0,-1,s*w),D=fuera(pe,0,q.L/2+4,s*Math.min(w,16))||A;if(!A)continue;const P=[B,D,A],p=[andar(P,t0-345-dura(P))];p.push({a:p[0].b,b:t0,p:A,h:T.h[0]+Math.PI,g:'ala0'},{a:t0,b:tf,f:t=>[...pe(col(t-t0),-1,s*w),T.h[Math.round(col(t-t0))]],g:'ala'});
        const X=[pe(f,-1,s*w),pe(f,nz+4,s*Math.min(w*.7,14)),s>0?pe(f,nz+8.5,1.9):tr];p.push(andar(X,tf,Math.max(1.5,dura(X,1)/23)));r.push({p});}
    }
    for(const x of r){x.a=x.p[0].a;x.b=x.p[x.p.length-1].b;}return r;}
  function copias(t,pon,cerca){
    BAS=[];if(V.ops!==LKO){LKO=V.ops;PL=new Map();BS=new Map();CAS.length=0;}
    for(const o of V.ops){const v=o.tr;if(!v||v.t0-560>t||TY.fin(v)+4200<t)continue;const fi=TY.fin(v);if(o.dest!=='G1'&&t>fi+420)continue;
      const k=o.k==='S'?0:v.T.n;if(!cerca(v.T.x[k]-OX,v.T.y[k]-OZ))if(o.k==='L'||!cerca(v.T.x[0]-OX,v.T.y[0]-OZ))continue;
      for(const g of plan(o)){if(t<g.a||t>=g.b)continue;let s=null;for(const q of g.p)if(t>=q.a)s=q;if(!s)continue;let x,z,h,m=0,ge=s.g||'nada';
        if(s.P){const d=Math.min(s.c[s.c.length-1],(t-s.a)*s.v);let i=1;while(i<s.c.length-1&&s.c[i]<d)i++;const l=s.c[i]-s.c[i-1]||1,f=(d-s.c[i-1])/l,A=s.P[i-1],B=s.P[i];x=A[0]+(B[0]-A[0])*f;z=A[1]+(B[1]-A[1])*f;h=Math.atan2(B[1]-A[1],B[0]-A[0]);m=s.v;}
        else if(s.f){const a=s.f(t),b=s.f(t+1);x=a[0];z=a[1];m=hip(b[0]-a[0],b[1]-a[1]);h=m>.1?Math.atan2(b[1]-a[1],b[0]-a[0]):a[2]+Math.PI;}
        else{x=s.p[0];z=s.p[1];h=s.h;}
        dibuja(pon,t,x,z,h,m,ge,s);if(s.ext)pon('extintor',x+Math.cos(h+1.2)*.7,0,z+Math.sin(h+1.2)*.7,h);}
      /* calzos mientras está parqueado */
    }
    for(const c of CAS)if(cerca(c[0],c[1]))pon('caseta',c[0],0,c[1],c[2]);}
  /* una persona: cuerpo, piernas que caminan y brazos según el gesto. el = ángulo del brazo sobre la horizontal; ab = qué tan abierto */
  function dibuja(pon,t,x,z,h,m,g,s){const c=Math.cos(h),d=Math.sin(h),L=(a,b)=>[x+c*a-d*b,z+d*a+c*b],y0=g==='agacha'?-.35:0;
    pon('persona',x,y0,z,h);const w=m>.2?Math.sin(t*2*Math.PI*lim(m,.8,2)*.62)*.42:0;for(const s of [1,-1]){const p=L(-w*s*.42,s*.1);pon('pierna',...[p[0],0,p[1]],h,0,[1,1+(y0?-.35:0),1,0]);}
    let A=[[-1.25,.15],[-1.25,.15]],ba=false;const o=Math.sin(t*2.6);
    if(g==='guia'){ba=true;const v=s.o.tr,T=v.T,i=Math.round(TY.idx(v,t)),n=T.n,d1=hip(T.x[n]-T.x[i],T.y[n]-T.y[i]),de=gira(T.h[i],T.h[n]);
      if(d1<1.2)A=[[1.25,-.6],[1.25,-.6]]; /* alto: bastones cruzados arriba */
      else if(d1<260&&Math.abs(de)>.35)A=de>0?[[.05,1.5],[.75+o*.5,1.2]]:[[.75+o*.5,1.2],[.05,1.5]]; /* vire: un brazo quieto y el otro llama */
      else if(d1<260)A=[[.75+o*.45,1.05],[.75+o*.45,1.05]]; /* siga derecho */
      else A=[[-1.2,.3],[-1.2,.3]];}
    else if(g==='ala'){ba=true;A=[[1.2,.2],[-1.1,.3]];} /* punta libre: un bastón arriba */
    else if(g==='ala0'){ba=true;A=[[-1.1,.3],[-1.1,.3]];}
    else if(g==='listo')A=[[-1.2,.2],[1.05,.5]];
    else if(g==='oido')A=[[-1.2,.2],[.95,-.9]];
    else if(g==='agacha')A=[[-.9,0],[-.9,0]];
    else if(g==='motor'){ba=true;if(t>s.f0-40&&t<s.f0)A=[[.2,1.4],[1.25+o*.1,.3+Math.cos(t*2.6)*.4]];else if(t>s.f1&&t<s.f1+20)A=[[1.25,-.6],[1.25,-.6]];}
    if(m>.2&&!ba){A=[[-1.2+w*.5,.1],[-1.2-w*.5,.1]];}
    [1,-1].forEach((l,i)=>{const [el,ab]=A[i],p=L(0,l*.24),ha=h+l*ab,e=[1,1,Math.max(.08,Math.cos(el)),Math.tan(lim(el,-1.4,1.4))];pon('brazo',p[0],1.40+y0,p[1],ha,0,e);if(ba){pon('baston',p[0],1.40+y0,p[1],ha,0,e);const k=.95*Math.cos(el);BAS.push([p[0]+Math.cos(ha)*k,1.40+y0+Math.sin(el)*.95,p[1]+Math.sin(ha)*k]);}});}
  return{copias,plan,CAS,get BAS(){return BAS;}};
})();
