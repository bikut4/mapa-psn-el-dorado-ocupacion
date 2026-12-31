/* ===================== v159: LOS AVIONES DE LA SIMULACIÓN 3D =====================
   `__mundo.avion3d(d,k,q)` arma cada tipo (d = medidas de `ACFT`, k = modelo, q = 1 de cerca, 0 de lejos). Miran hacia -Z.
   Las medidas de FORMA van en metros. Salen de dos partes: los aviones reales parqueados en El Dorado en la ortoimagen de
   2025 (A320 en la 17 y la 72, 787-8 en la 41, 767-300F en la E10: dónde empieza el ala, sus cuerdas, el quiebre, los
   motores y el estabilizador) y las medidas publicadas por Airbus, Boeing, Embraer y ATR para planear aeropuertos. Lo que
   no se pudo medir ni leer (gruesos, carenados, alto del tren) es aproximado.
   El ala, la cola y el estabilizador llevan en el color del vértice en qué parte van (cuerda, distancia a la raíz):
   con eso el sombreador dibuja borde de ataque metálico, slats, flaps, alerones y timones. */
if(PAGINA==='sim'||PAGINA==='vivo'||PAGINA==='restr')(function(){
  const W=window.__mundo,{G,MA}=W,rad=Math.PI/180,lim=(x,a,b)=>Math.max(a,Math.min(b,x));
  /* r = medio ancho, a = alto/ancho, yc = altura del eje, n y c = largo de nariz y de cola,
     ala: z = borde de ataque en el eje (desde la nariz), c0 c1 c2 = cuerdas en raíz, quiebre y punta, k = quiebre, s = flecha,
     p = punta: 'w' doblada, 'r' en flecha, 'c' curva, '' recta
     mot: [x, frente desde la nariz, radio, largo, altura]; est = estabilizador [media envergadura, raíz, punta, flecha, desde la cola]
     der = deriva [altura de la punta, raíz, punta, flecha, desde la cola]; tr = tren [nariz, principal, medio ancho, ejes] */
  const FORMA={
    A32:{l:37.6,r:1.98,a:1.05,yc:3.86,n:6.0,c:12.6,ala:{z:12.15,c0:7.0,c1:3.8,c2:1.55,k:.357,s:27,p:'w'},mot:[[5.75,11.1,1.17,4.6,1.78]],est:[6.22,4.0,1.35,31,5.7],der:[11.76,5.9,1.95,38,8.0],tr:[5.07,17.7,3.8,1]},
    B73:{l:39.5,r:1.88,a:1.06,yc:3.32,n:5.4,c:13.4,ala:{z:12.9,c0:7.4,c1:4.2,c2:1.5,k:.31,s:27.5,p:'w'},mot:[[4.83,11.4,1.06,4.7,1.55]],est:[7.15,4.0,1.3,34,5.5],der:[12.5,6.2,2.0,38,8.4],tr:[4.0,19.6,2.86,1]},
    B75:{l:47.3,r:1.88,a:1.06,yc:4.35,n:6.2,c:14.5,ala:{z:15.6,c0:8.6,c1:5.2,c2:1.75,k:.34,s:28,p:'w'},mot:[[6.5,13.9,1.28,5.4,2.1]],est:[7.6,4.8,1.7,34,6.6],der:[13.6,7.0,2.4,40,9.4],tr:[5.2,23.5,3.65,2]},
    B76:{l:54.9,r:2.52,a:1.07,yc:4.72,n:7.4,c:17.5,ala:{z:18.0,c0:11.6,c1:6.4,c2:2.3,k:.33,s:34,p:''},mot:[[7.93,18.0,1.46,5.9,2.35]],est:[9.3,6.1,2.0,37,8.0],der:[15.8,8.8,2.9,42,11.2],tr:[6.0,28.8,4.65,2]},
    B78:{l:56.7,r:2.885,a:1.03,yc:4.95,n:8.0,c:18.0,ala:{z:18.4,c0:13.3,c1:6.6,c2:2.7,k:.366,s:32.2,p:'r'},mot:[[9.85,18.7,1.86,6.6,2.62]],est:[9.9,6.7,2.0,37,8.4],der:[16.9,8.9,2.9,43,11.6],tr:[6.2,29.0,4.9,2]},
    A33:{l:58.8,r:2.82,a:1,yc:5.05,n:7.6,c:18.5,ala:{z:18.6,c0:12.4,c1:7.2,c2:2.6,k:.32,s:32,p:'w'},mot:[[9.37,17.3,1.62,6.6,2.4]],est:[9.7,6.6,2.3,34,8.6],der:[17.4,9.4,3.4,43,12.2],tr:[6.7,28.9,5.34,2]},
    A35:{l:66.8,r:2.98,a:1.02,yc:5.15,n:7.8,c:19.5,ala:{z:22.0,c0:13.8,c1:7.6,c2:2.7,k:.36,s:33.5,p:'c'},mot:[[10.5,21.3,1.92,7.0,2.65]],est:[9.4,6.9,2.2,36,8.9],der:[17.05,9.4,3.1,42,12.2],tr:[4.9,33.6,5.3,2]},
    B77:{l:63.7,r:3.1,a:1,yc:5.35,n:8.2,c:20,ala:{z:20.6,c0:14.6,c1:8.2,c2:2.6,k:.35,s:33,p:'r'},mot:[[9.6,19.6,1.95,7.2,2.75]],est:[10.75,7.6,2.4,37,9.8],der:[18.6,9.8,3.2,42,12.8],tr:[5.9,31.8,5.5,3]},
    B74:{l:70.7,r:3.25,a:1.14,yc:5.3,n:8.6,c:21,ala:{z:18.4,c0:16.8,c1:9.2,c2:3.9,k:.39,s:40,p:'w'},mot:[[11.7,22.0,1.36,6.0,2.1],[20.8,30.4,1.36,6.0,2.7]],est:[11.1,8.2,2.7,40,11.4],der:[19.4,11.6,4.0,45,14.8],tr:[7.7,33.0,5.5,4]},
    E19:{l:36.2,r:1.5,a:1.11,yc:2.95,n:5.2,c:11.5,ala:{z:12.2,c0:6.0,c1:3.4,c2:1.25,k:.34,s:26,p:'w'},mot:[[4.65,10.9,.92,3.9,1.45]],est:[6.04,3.4,1.4,30,5.0],der:[10.57,5.6,1.9,38,7.4],tr:[4.1,17.9,2.97,1]},
    A22:{l:38.7,r:1.75,a:1.05,yc:3.4,n:5.4,c:12.6,ala:{z:13.2,c0:6.6,c1:3.7,c2:1.35,k:.34,s:27,p:'c'},mot:[[5.6,11.8,1.12,4.3,1.7]],est:[6.1,3.6,1.4,32,5.2],der:[11.5,5.9,2.1,38,8.0],tr:[4.6,18.9,3.36,1]},
    ATR:{l:27.17,r:1.4325,a:1,yc:2.12,n:4.4,c:8.8,ala:{z:11.05,c0:2.57,c1:2.57,c2:1.62,k:.36,s:0,s2:3.5,p:'',y:3.78},est:[3.655,1.75,1.15,8,1.75],der:[7.45,4.3,2.0,31,5.0],tr:[1.95,12.72,2.05,1],hel:{x:4.05,z:8.75,R:1.965,n:6,cu:.62,l:5.6}}};
  /* cada modelo: molde y metros que se alarga adelante del ala */
  const TIPO=[[/^(320|32[NA])/,'A32',0],[/^(319|31N|32D)/,'A32',-1.6],[/^(318|32C)/,'A32',-2.4],[/^(321|32[QB])/,'A32',4.27],[/^(73H|7M8)/,'B73',0],[/^73[GW]/,'B73',-3],[/^7M9/,'B73',1.6],[/^73[3FCY]/,'B73',-3.1],[/^732/,'B73',-4.4],[/^75/,'B75',0],
    [/^763/,'B76',0],[/^762/,'B76',-3.1],[/^764/,'B76',3.4],[/^788/,'B78',0],[/^789/,'B78',3.05],[/^781/,'B78',6.1],[/^(332|33X)/,'A33',0],[/^333/,'A33',3.2],[/^351/,'A35',3.9],[/^35/,'A35',0],[/^(772|77[FX])/,'B77',0],[/^77W/,'B77',5.33],[/^74[4UY]/,'B74',0],[/^74[HN]/,'B74',4.1],
    [/^E90/,'E19',0],[/^E70/,'E19',-3],[/^(AT[67]|ATR)/,'ATR',0],[/^AT[45]/,'ATR',-2.5]];
  const NEO=/^(32N|32Q|31N|7M)/,SINP=/^(73[23F]|75|76)/;
  /* medio ancho de los que no tienen molde */
  const ANCHO=[[/^74/,3.25],[/^388/,3.6],[/^M1F/,3.0],[/^3[34]/,2.82],[/^M8|^100|^70M|^72/,1.67],[/^CR/,1.35],[/^ER|^EM2/,1.14],[/^DH[47T]/,1.35]];
  function forma(d,k){const t=TIPO.find(x=>x[0].test(k));let F;
    if(t){const M=FORMA[t[1]],df=t[2],e=d.l/(M.l+(d.l-M.l));F={...M,ala:{...M.ala,z:M.ala.z+df},mot:M.mot&&M.mot.map(m=>[m[0],m[1]+df,...m.slice(2)]),tr:[M.hel?M.tr[0]:Math.min(5.2,d.l*.135)/* la rueda de nariz, sobre el martillo */,M.tr[1]+df,...M.tr.slice(2)],hel:M.hel&&{...M.hel,z:M.hel.z+df}};
      if(NEO.test(k))F.mot=F.mot.map(m=>[m[0],m[1]-.45,m[2]*(/^7M/.test(k)?1.12:1.13),m[3]+.35,m[4]+.13]);if(/^732/.test(k))F.mot=[[4.83,F.ala.z+1.6,.62,6.6,1.45]];
      if(SINP.test(k)&&F.ala.p==='w')F.ala.p='';if(/^33X|^76.*F/.test(k))F.ala.p='w';if(/^77F|^77[WX]|^74[HN]|^764/.test(k))F.ala.p='r';if(/^772/.test(k))F.ala.p='';if(/^763/.test(k))F.ala.p='w';
      return F;}
    const L=d.l,B=d.b,a=ANCHO.find(x=>x[0].test(k)),r=d.w||(a?a[1]:Math.max(.75,L*.05)),chico=L<18,yc=d.high?r+(chico?.8:1.05):r*1.62+(chico?.25:.5),te=d.rear||d.rear3||d.high,za=d.high?L*.40:d.rear?L*.42:L*.335,s=d.sw||27,tan=Math.tan(s*rad);
    F={l:L,r,a:1,yc,n:Math.min(3.2*r,L*.2),c:Math.min(6.4*r,L*.36),ala:{z:za,c0:d.high?B*.095:B*.19,c1:d.high?B*.092:B*.112,c2:d.high?B*.055:B*.042,k:d.high?.45:.36,s:d.high?0:s,s2:d.high?3:0,p:!d.high&&!d.nose&&L>17&&!/^(72[2F]|M8|100|70M|ER|CR)/.test(k)?'w':'',y:d.high?yc+r*.95:0},
      est:[d.high?B*.15:d.rear?B*.17:B*.178,L*.098,L*.042,d.high?8:30,L*.145],der:[yc+r*.9+(L>60?L*.142:L*.158),L*.155,L*.052,d.high?31:38,L*.205],tr:[Math.min(5.2,L*.135),L*.495,d.high?r*1.35:Math.max(r*1.25,B*.105),B>45?2:1]};
    if(d.rear)F.der[4]=L*.215;
    if(!d.rear&&!d.nose&&!d.prop)F.mot=(d.epos||[.33]).map(f=>{const x=f*B/2,R=B*.0325*((d.epos||[]).length>1?.72:1);return[x,za+x*tan-R*2.9,R,R*3.9,Math.max(R+.5,yc-r*.5-R*1.1)];});
    if(d.prop&&!d.nose)F.hel={x:(d.epos||[.33])[0]*B/2,z:za-B*.085,R:B*.072,n:4,cu:Math.max(.42,B*.021),l:B*.2,baja:!d.high};
    return F;}

  function avion3d(d,k0,q){const mi=q<0;if(mi)q=0; /* v170: -1 = muy de lejos, unos 700 triángulos */
    const F=forma(d,k0),m=G(),L=d.l,B=d.b,r=F.r,ra=r*F.a,yc=F.yc,alto=d.high,chico=L<18,N=q?36:mi?8:14,H=-L/2,BL=[.86,.87,.88,MA.fus],GR=[.60,.62,.65,MA.ala],MO=[.86,.87,.88,MA.motor],AC=[.55,.57,.60,MA.acero],OS=[.04,.045,.05,MA.mate],PZ=[.30,.31,.33,MA.mate],BB=[.80,.81,.82,MA.mate];
    /* ---- fuselaje ---- */
    const nz=F.n,co=F.c,Z=[],fr=q?[0,.004,.016,.04,.075,.12,.175,.24,.32,.41,.52,.65,.8,1]:[0,.02,.09,.22,.45,1],tr=q?[.08,.17,.27,.38,.5,.62,.73,.83,.91,.965,1]:[.3,.6,.85,1];
    for(const f of fr)Z.push([H+f*nz,f,0]);for(const f of [.33,.66])Z.push([H+nz+(L-nz-co)*f,1,0]);Z.push([L/2-co,1,0]);for(const f of tr)Z.push([L/2-co+f*co,1,f]);
    const joro=/^74/.test(k0)?z=>{const u=z-H;return u<21?ra*.20*lim((u-1.2)/5,0,1)*(1-lim((u-15)/9,0,1)**1.5):0;}:()=>0;
    const sec=([z,f,t])=>{if(f<1){const w=Math.sqrt(1-(1-f)**2),c=-.26*ra,s=Math.min(1,f*1.02),tp=c+(ra-c)*(.60*Math.pow(w,1.05)+.40*s*s*(3-2*s)),bo=c-(ra+c)*Math.pow(w,.92);return[z,r*Math.pow(w,1.06),tp+joro(z)*w,bo];}
      const u=Math.pow(t,1.75);return[z,r*(1-.93*u),ra*(1-.12*t*t)+joro(z),-ra+Math.pow(t,1.5)*ra*1.72];};
    const S=Z.map(sec),en=z=>{let i=0;while(i<S.length-2&&S[i+1][0]<z)i++;const a=S[i],b=S[i+1],f=lim((z-a[0])/(b[0]-a[0]||1),0,1);return[1,2,3].map(j=>a[j]+(b[j]-a[j])*f);};
    m.reja((i,j)=>{const [z,w,tp,bo]=S[i],a=j/N*2*Math.PI,c=(tp+bo)/2,h=(tp-bo)/2;return[Math.cos(a)*w,yc+c+Math.sin(a)*h,z];},S.length-1,N,BL,(p,i,j)=>{const a=j/N*2*Math.PI;return[Math.cos(a),Math.sin(a),i<2?-3+i*2:0];},0,1);
    const arr=z=>yc+en(z)[1],aba=z=>yc+en(z)[2];
    /* escape de la turbina auxiliar, antenas, tubos de aire y válvula */
    if(q){const z=L/2-.02,w=en(L/2);const y=yc+(w[1]+w[2])/2;m.barra([0,y,z-.3],[0,y,z+.22],r*.105,r*.085,AC,10);m.barra([0,y,z+.19],[0,y,z+.23],r*.075,r*.075,OS,8);
      const aleta=(z,s,h,c)=>{const y=s>0?arr(z):aba(z);m.reja((i,j)=>{const a=j/8*2*Math.PI,f=i;return[Math.sin(a)*.035*(1-f*.4),y+s*(f*h-.05),z+f*h*.55+Math.cos(a)*c*(1-f*.45)];},1,8,BB,p=>[p[0],0,(p[2]-z)*.1],0,1);};
      if(!chico){aleta(H+L*.24,1,.42,.22);aleta(H+L*.62,1,.42,.22);aleta(H+L*.22,-1,.36,.2);aleta(H+L*.60,-1,.36,.2);}
      for(const s of [1,-1]){const zz=H+nz*.40,w=en(zz);m.barra([s*w[0]*.93,yc-ra*.30,zz],[s*(w[0]*.93+.13),yc-ra*.32,zz-.05],.02,.02,AC,5);m.barra([s*(w[0]*.93+.13),yc-ra*.32,zz-.02],[s*(w[0]*.93+.13),yc-ra*.32,zz-.26],.022,.012,AC,5);}
      /* cúpula de internet a bordo */if(/^(32|31|73H|7M|78|33|35|77W)/.test(k0)){const z0=H+(/^78/.test(k0)?L*.27:L*.53),w=.42,l=1.5;m.reja((i,j)=>{const a=i/18*2*Math.PI,b=j/5*Math.PI/2;return[Math.cos(a)*w*Math.cos(b),arr(z0)-.06+Math.sin(b)*.26,z0+Math.sin(a)*l*Math.cos(b)];},18,5,[.90,.91,.92,MA.mate],p=>[p[0],.4,(p[2]-z0)*.3],1);}}
    /* ---- ala ---- */
    const A=F.ala,b2=B/2,tn=Math.tan(A.s*rad),tn2=Math.tan((A.s2||0)*rad),z0=H+A.z,yw=A.y||yc-ra*.60,dih=alto?.01:.088,k1=A.k;
    const zl=f=>z0+f*b2*tn+(f>k1?(f-k1)*b2*tn2:0),cu=f=>f<k1?A.c0+(A.c1-A.c0)*f/k1:A.c1+(A.c2-A.c1)*(f-k1)/(1-k1),ya=f=>yw+f*b2*dih+(alto?0:f*f*b2*(A.p==='r'||A.p==='c'?.055:.030));
    const NP=q?20:mi?4:8;
    /* superficie con perfil de ala: E = [distancia, altura, borde de ataque, cuerda, grueso, parte de la envergadura] */
    const perfil=(E,mat,vert,s)=>m.reja((i,j)=>{const [x,y,z,c,g]=E[i],a=j/NP*2*Math.PI,t=.5*(1+Math.cos(a)),e=5*g*c*(.2969*Math.sqrt(t)-.126*t-.3516*t*t+.2843*t*t*t-.1036*t**4)*(Math.sin(a)>=0?1:-1)+(vert?0:c*.02*4*t*(1-t));return vert?[e,x,z+t*c]:[s*x-(y.n||0)*e*s,(y.y??y)+e*(1-(y.n||0)*.6),z+t*c];},E.length-1,NP,(i,j)=>[.5*(1+Math.cos(j/NP*2*Math.PI)),E[i][5]||0,0,typeof mat==='function'?mat(i):mat],(p,i,j)=>{const a=j/NP*2*Math.PI,f=Math.sin(a)>=0?1:-1,t=Math.cos(a);return vert?[f,0,t*.1]:[0,f,t*.1];},0,1);
    const FS=q?[0,.10,.20,k1,.48,.62,.76,.88,.95]:[0,k1,.95],al=FS.map(f=>[f*b2,ya(f),zl(f),cu(f),alto?.155:.14-.04*f,f]),fin=al.length,y1=ya(.95),zw=zl(.95),cw=cu(.95);
    if(A.p==='w'){const hw=Math.min(2.55,B*.066);al.push([b2*.975,{y:y1+hw*.05,n:.22},zw+hw*.18,cw*.93,.09,.97],[b2*.989,{y:y1+hw*.24,n:.75},zw+hw*.38,cw*.78,.08,.98],[b2*.996,{y:y1+hw*.60,n:.96},zw+hw*.70,cw*.55,.08,.99],[b2,{y:y1+hw,n:1},zw+hw*1.02,cw*.30,.07,1]);}
    else if(A.p==='c')al.push([b2*.972,{y:y1+.30,n:.2},zw+.75,cw*.86,.09,.97],[b2*.990,{y:y1+1.0,n:.55},zw+1.7,cw*.62,.08,.98],[b2*.998,{y:y1+1.85,n:.85},zw+2.8,cw*.36,.07,.99],[b2,{y:y1+2.4,n:.95},zw+3.6,cw*.14,.06,1]);
    else if(A.p==='r')al.push([b2*.970,y1+b2*.004,zw+b2*.022,cw*.80,.09,.97],[b2*.988,y1+b2*.009,zw+b2*.052,cw*.52,.08,.985],[b2,y1+b2*.013,zw+b2*.088,cw*.16,.06,1]);
    else al.push([b2*.985,ya(.985),zl(.985)+cw*.08,cw*.82,.08,.985],[b2,ya(1),zl(1)+cw*.30,cw*.35,.05,1]);
    for(const s of [1,-1])perfil(al,i=>(A.p==='w'||A.p==='c')&&i>=fin+1?MA.cola:MA.alar,0,s);
    /* carenado entre ala y fuselaje */
    if(!alto){const a=z0+A.c0*.04-r*.9,b=z0+A.c0+r*1.5,n=q?14:6,mm=q?14:8;m.reja((i,j)=>{const f=i/n,t=Math.PI*(1+j/mm),s=Math.pow(Math.sin(f*Math.PI),.45);return[Math.cos(t)*r*(.90+.16*s),yc-ra*.28+Math.sin(t)*ra*(.60+.20*s),a+f*(b-a)];},n,mm,GR,p=>[p[0],p[1]-yc,0]);}
    else if(A.y){const a=z0-.7,b=z0+A.c0+1.0,h=A.y+A.c0*.075-(yc+ra);m.reja((i,j)=>{const f=i/8,t=j/10*Math.PI,s=Math.pow(Math.sin(f*Math.PI),.5);return[Math.cos(t)*r*.80*(.55+.45*s),yc+ra*.70+Math.sin(t)*(ra*.30+h*s),a+f*(b-a)];},8,10,BL,p=>[p[0],p[1]-yc,0]);}
    /* carenados de los flaps, como se ven asomados en el borde de salida */
    if(q&&!alto&&!d.nose&&L>25)for(const s of [1,-1])for(const f of [.24,.44,.60,...(B>45?[.76]:[])]){const x=s*f*b2,c=cu(f),y=ya(f)-c*.055,z=zl(f)+c*.55,l=c*.60;m.reja((i,j)=>{const t=i/8,a=j/10*2*Math.PI,w=Math.pow(Math.sin(t*Math.PI),.65)*B*.0052;return[x+Math.cos(a)*w,y-w*.8+Math.sin(a)*w*1.9,z+t*l];},8,10,GR,p=>[p[0]-x,p[1]-y+B*.004,0],0,1);}
    /* ---- cola ---- */
    const D=F.der,zd=L/2-D[4],yd=yc+ra*.78,hd=D[0]-yd,sd=Math.tan(D[3]*rad),R1=[[-.06,1.03],[0,1]],dv=(q?[0,.12,.28,.48,.68,.86,.96]:[0,.5,.96]).map(f=>[yd+hd*f,0,zd+hd*f*sd,D[1]+(D[2]-D[1])*f,.105-.02*f,f]);
    dv.unshift([yd-ra*.35,0,zd-hd*.04*sd,D[1]*1.03,.105,0]);dv.push([yd+hd,0,zd+hd*sd+D[2]*.10,D[2]*.82,.05,1]);perfil(dv,MA.cola,1);
    {const n=q?10:3,l=D[1]*(alto?.95:.62);/* aleta que une el lomo con la deriva */m.reja((i,j)=>{const f=i/n,a=j/6*Math.PI,g=.03+.10*f,z=zd-l*(1-f)+(f*hd*.17*sd),yy=arr(Math.min(L/2,z))-.05,al=Math.max(.02,(yd+hd*.17-yy)*Math.pow(f,1.7));return[Math.cos(a)*g,yy+Math.sin(a)*al,z];},n,6,[.05,.02,0,MA.cola],p=>[p[0],.05,0]);}
    const E=F.est,te=d.rear||alto,se=Math.tan(E[3]*rad),ye=te?D[0]-hd*.03:yc+ra*(d.rear3?.5:.40),ze=te?zd+hd*sd-E[1]*(alto?.15:.05):L/2-E[4],de=te?.01:.10,es=(q?[0,.25,.5,.75,.95]:[0,.5,.95]).map(f=>[E[0]*f,ye+E[0]*f*de,ze+E[0]*f*se,E[1]+(E[2]-E[1])*f,.10,f]);
    es.push([E[0],ye+E[0]*de,ze+E[0]*se+E[2]*.25,E[2]*.5,.05,1]);for(const s of [1,-1])perfil(es,te&&!alto?MA.cola:MA.plano,0,s);
    if(te&&q)m.reja((i,j)=>{const f=i/8,a=j/10*2*Math.PI,w=Math.pow(Math.sin(f*Math.PI),.6)*r*.20;return[Math.cos(a)*w,ye+Math.sin(a)*w*.9,ze-r*.55+f*(E[1]+r*1.1)];},8,10,[.05,.9,0,MA.cola],p=>[p[0],p[1]-ye,0],0,1);
    /* ---- motores ---- */
    const vuelta=(x,y,z,Q,k,n=q?28:mi?5:10,ap=0)=>m.reja((i,j)=>{const a=j/n*2*Math.PI,s=Math.sin(a);return[x+Math.cos(a)*Q[i][1],y+s*Q[i][1]*(ap&&s<0?1-ap:1),z+Q[i][0]];},Q.length-1,n,k,(p,i)=>{const a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],dz=b[0]-a[0],dr=b[1]-a[1],l=Math.hypot(p[0]-x,p[1]-y)||1,g=dz<0?-1:1;return[(p[0]-x)/l*Math.abs(dz)*g,(p[1]-y)/l*Math.abs(dz)*g,-dr*g];},0,1);
    const mot=(x,y,z,R,l)=>{const ap=/^73[3GHW]|^7M/.test(k0)?.07:0;/* el 737 lleva la capota achatada por debajo */
      vuelta(x,y,z,[[l*.26,R*.82],[l*.05,R*.80],[l*.012,R*.835],[0,R*.875]],PZ,undefined,ap);vuelta(x,y,z,[[0,R*.875],[-l*.010,R*.905],[-l*.002,R*.94],[l*.030,R*.972]],[.84,.85,.87,MA.acero],undefined,ap);
      vuelta(x,y,z,[[l*.030,R*.972],[l*.10,R*.995],[l*.22,R],[l*.38,R*.985],[l*.52,R*.94],[l*.64,R*.86],[l*.70,R*.815]],MO,undefined,ap);vuelta(x,y,z,[[l*.70,R*.815],[l*.695,R*.78],[l*.58,R*.76]],AC);
      vuelta(x,y,z,[[l*.56,R*.60],[l*.70,R*.57],[l*.82,R*.49],[l*.92,R*.40]],AC);vuelta(x,y,z,[[l*.92,R*.40],[l*.915,R*.375],[l*.85,R*.36]],PZ);vuelta(x,y,z,[[l*.84,R*.27],[l*.94,R*.19],[l*1.05,R*.03]],[.34,.32,.31,MA.acero]);
      const n=q?28:10,f=m.v([x,y,z+l*.21],[0,0,-1],OS);for(let j=0;j<=n;j++){const a=j/n*2*Math.PI;m.v([x+Math.cos(a)*R*.82,y+Math.sin(a)*R*.82,z+l*.21],[0,0,-1],OS);if(j)m.I.push(f,f+j,f+j+1);}
      if(q){const na=R>1.7?18:R>1.25?20:24,g=2*Math.PI/na;for(let j=0;j<na;j++){const a=j*g,P=(rr,t,dz)=>[x+Math.cos(a+t)*R*rr,y+Math.sin(a+t)*R*rr,z+l*dz];/* álabes torcidos */m.cara(P(.26,0,.135),P(.55,.06,.140),P(.55,.06+g*.85,.185),P(.26,g*.9,.19),[.20,.21,.23,MA.acero],[0,0,-1]);m.cara(P(.55,.06,.140),P(.80,.20,.150),P(.80,.20+g*.75,.185),P(.55,.06+g*.85,.185),[.26,.27,.29,MA.acero],[0,0,-1]);}
        vuelta(x,y,z,[[l*.055,.01],[l*.085,R*.10],[l*.125,R*.19],[l*.16,R*.265]],[.09,.09,.10,MA.mate],16);
        /* espiral blanca del cono */for(let i=0;i<9;i++){const t=i/9,rr=R*(.05+.17*t),a=t*4.2,b=a+.5,z1=z+l*(.060+.070*t)-.02;m.cara([x+Math.cos(a)*rr,y+Math.sin(a)*rr,z1],[x+Math.cos(b)*rr*1.08,y+Math.sin(b)*rr*1.08,z1],[x+Math.cos(b)*rr*1.45,y+Math.sin(b)*rr*1.45,z1+.025],[x+Math.cos(a)*rr*1.4,y+Math.sin(a)*rr*1.4,z1+.02],[.85,.85,.85,MA.mate],[0,0,-1]);}
        /* aleta lateral de la capota */const s=x>0?-1:1,c=Math.cos(.62),e=Math.sin(.62);m.cara([x+s*c*R*.98,y+e*R*.98,z+l*.20],[x+s*c*R*.96,y+e*R*.96,z+l*.42],[x+s*c*R*1.24,y+e*R*1.24,z+l*.42],[x+s*c*R*1.16,y+e*R*1.16,z+l*.33],MO,[-e*s,c,0]);}};
    /* hélice: palas en cimitarra. En marcha se ven como un disco, eso lo hace el sombreador */
    const aspas=(x,y,z,R,n)=>{for(let j=0;j<n;j++){const a=j*2*Math.PI/n,P=(rr,o,dz)=>{const t=a+o/rr/R;return[x+Math.cos(t)*rr*R,y+Math.sin(t)*rr*R,z+dz];};for(const [r0,r1,w0,w1,c0,c1] of [[.12,.35,.10,.16,0,0],[.35,.65,.16,.17,0,.02],[.65,.90,.17,.15,.02,.08],[.90,1,.15,.07,.08,.15]])m.cara(P(r0,-w0+c0,-.07),P(r0,w0+c0,.07),P(r1,w1+c1,.05*(1-r1)+.01),P(r1,-w1+c1,-.05*(1-r1)-.01),r0>.8?[.75,.75,.74,MA.aspa]:[.10,.10,.11,MA.aspa],[0,0,-1]);}
      vuelta(x,y,z,[[-R*.24,.01],[-R*.18,R*.07],[-R*.06,R*.125],[R*.07,R*.14]],[.72,.73,.75,MA.acero],14);};
    const pilon=(x,y,z,R,l,f)=>{const w=.13+R*.05,yT=ya(f)-cu(f)*.03,zA=zl(f),P=[[z+l*.10,y+R*.95,y+R*1.02],[z+l*.34,y+R*.90,Math.max(y+R*1.18,Math.min(yT+.10,y+R*1.5))],[zA+cu(f)*.02,y+R*.72,yT+cu(f)*.05],[zA+cu(f)*.42,yT-cu(f)*.08,yT]];
      for(let i=0;i<3;i++){const a=P[i],b=P[i+1],wa=i?w:w*.35,wb=i<2?w:w*.4;for(const g of [1,-1])m.cara([x+g*wa,a[1],a[0]],[x+g*wb,b[1],b[0]],[x+g*wb,b[2],b[0]],[x+g*wa,a[2],a[0]],BL2,[g,0,0]);m.cara([x+wa,a[2],a[0]],[x-wa,a[2],a[0]],[x-wb,b[2],b[0]],[x+wb,b[2],b[0]],BL2,[0,1,-.2]);}};
    const BL2=[.80,.81,.83,MA.ala];
    if(d.rear){const R=Math.max(.45,L*.021),l=L*.125,y=yc+ra*.42,x=r+R*1.22,z=L*.5-co*.86;for(const s of [1,-1]){mot(s*x,y,z,R,l);m.caja(Math.min(s*r*.6,s*(x-R*.8)),Math.max(s*r*.6,s*(x-R*.8)),y-.1,y+.1,z+l*.25,z+l*.75,GR);}}
    for(const [x,zf,R,l,y] of F.mot||[])for(const s of [1,-1]){mot(s*x,y,H+zf,R,l);pilon(s*x,y,H+zf,R,l,x/b2);}
    if(d.nose)aspas(0,yc,H-.1,B*.085,3);
    if(F.hel){const h=F.hel,f=h.x/b2,R=h.cu,y=h.baja?ya(f)+.05:ya(f)-R*.42,z=H+h.z;for(const s of [1,-1]){/* góndola: redonda adelante, aplanada bajo el ala y afinada atrás */
        m.reja((i,j)=>{const t=[0,.05,.14,.28,.45,.62,.8,.93,1][i],w=[.34,.62,.86,1,1.02,.96,.72,.36,.06][i]*R,a=j/14*2*Math.PI;return[s*h.x+Math.cos(a)*w*.92,y+Math.sin(a)*w*1.12+t*t*R*.25,z+R*.15+t*h.l];},8,14,MO,p=>[p[0]-s*h.x,p[1]-y,0],0,1);
        /* toma de aire bajo el cono */m.caja(s*h.x-R*.42,s*h.x+R*.42,y-R*1.02,y-R*.66,z+h.l*.035,z+h.l*.05,OS);aspas(s*h.x,y,z,h.R,h.n);}}
    if(d.rear3)mot(0,yd+hd*.30,L*.27,L*.026,L*.15);
    const ala_=m.I.length;
    /* ---- tren de aterrizaje: no se dibuja en vuelo alto ---- */
    const [tn0,tm0,xm,ej]=F.tr,gr=ej>1,rw=chico?.28:alto?.42:gr?.64:.57,rn=chico?.22:alto?.22:gr?.50:.38,zn=H+tn0,zm=H+tm0,yb=aba(zn);
    m.barra([0,yb+.3,zn+.12],[0,rn,zn],gr?.15:.10,gr?.11:.075,AC,10);for(const s of [1,-1])m.rueda(s*(gr?.36:.25),rn,zn,rn,gr?.33:.22,q?16:mi?4:8);
    if(q){m.barra([0,yb+.1,zn+(gr?1.5:1.0)],[0,rn+.55,zn+.05],.05,.05,AC,6);m.barra([0,rn+.75,zn+.12],[0,rn+.38,zn+.32],.035,.035,AC,5);m.barra([0,rn+.38,zn+.32],[0,rn+.08,zn+.10],.035,.035,AC,5);
      /* compuertas del pozo y faros de rodaje en la pata */for(const s of [1,-1]){const w=r*(gr?.20:.23),h=gr?.85:alto?.35:.55;m.caja(s*w-.02,s*w+.02,yb-h,yb+.08,zn-.15,zn+(gr?1.9:1.25),[.82,.83,.84,MA.mate]);m.barra([s*.17,Math.max(rn*2+.18,yb-.42),zn-.13],[s*.17,Math.max(rn*2+.18,yb-.42),zn-.07],.085,.085,[.92,.93,.95,MA.acero],10);}}
    if(alto&&!chico&&F.hel){/* barquillas del ATR a los lados de la panza: ahí se guarda el tren */for(const s of [1,-1])m.reja((i,j)=>{const f=i/8,a=j/10*2*Math.PI,w=Math.pow(Math.sin(f*Math.PI),.55);return[s*(r*.86)+Math.cos(a)*.52*w,yc-ra*.62+Math.sin(a)*.44*w,zm-2.3+f*4.6];},8,10,BL,p=>[p[0]-s*r*.86,p[1]-yc+ra*.62,0],0,1);}
    for(const s of [1,-1]){const x=s*xm,yt=alto?yc-ra*.55:ya(Math.min(.9,xm/b2))-.12;m.barra([s*(alto?r*.95:xm*.97),yt,zm-.08],[x,rw,zm],gr?.22:.14,gr?.17:.11,AC,10);if(q){m.barra([s*(alto?r*.7:Math.max(r*.35,xm-1.5)),yt-.05,zm],[x,rw+(yt-rw)*.42,zm],.07,.07,AC,6);if(!alto)m.caja(x+s*.20-.02,x+s*.20+.02,rw+.35,yt+.05,zm-.45,zm+.45,[.80,.81,.82,MA.mate]);}
      const EJ=ej===4?[-.75,.75]:ej===3?[-1.46,0,1.46]:ej===2?[-.74,.74]:[0];if(EJ.length>1)m.barra([x,rw,zm+EJ[0]],[x,rw,zm+EJ[EJ.length-1]],.14,.14,AC,8);for(const e of EJ)for(const g of [1,-1])m.rueda(x+g*rw*.80,rw,zm+e,rw,rw*.70,q?18:mi?4:8);
      if(ej===4){const X=s*1.95,z=zm+3.1;m.barra([X,yc-ra*.8,z],[X,rw,z],.2,.16,AC,8);for(const e of [-.74,.74])for(const g of [1,-1])m.rueda(X+g*rw*.8,rw,z+e,rw,rw*.7,q?16:8);}}
    /* ---- puertas de pasajeros de la izquierda (ahí llegan los puentes) y sitio de cada luz ---- */
    const p1=chico?r*2.6:Math.min(r*2.5,6.6),zf=A.z+r*tn,p2=r>2.4&&!alto?zf-r*1.55:0,pun=al[al.length-1],yp=pun[1].y??pun[1],zp=pun[2]+pun[3]*.3,yo=al[fin-1][1];
    return{g:m,n0:ala_,ojo:[yc+ra*.40,L/2-r*1.15],yc,r,ra,L,B,p1,p2,pta:[-r*.98,yc-ra*.42,H+p1],ptb:p2?[-r*.98,yc-ra*.42,H+p2]:null,nz:nz/r,co,
      luz:{ti:[b2-.05,A.p==='w'||A.p==='c'?yo+.1:yp,A.p==='w'||A.p==='c'?zw+.2:zp],col:[yc+ra*.75,L/2+.15],arr:[arr(H+L*.42)+.12,H+L*.42],aba:[aba(H+L*.46)-.14,H+L*.46],nar:[Math.max(rn*2+.18,yb-.42),zn-.15],raiz:[r+.35,alto?yw:ya(.12)-.05,z0+r*tn+.25],est:[E[0]*.55,ye+E[0]*.55*de+.12,ze+E[0]*.55*se+E[1]*.3],der:[yd+hd*.55,zd+hd*.55*sd+D[1]*.3]}};}
  /* metros de la nariz a la segunda puerta izquierda (L2) de los aviones de dos pasillos; 0 si no la usa un puente */
  const puerta2=(d,k)=>{const F=forma(d,k);return F.r>2.4&&!d.high?F.ala.z+F.r*Math.tan(F.ala.s*rad)-F.r*1.55:0;};
  W.avion3d=avion3d;W.puerta2=puerta2;
})();
