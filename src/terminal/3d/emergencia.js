/* v187: salidas de emergencia y rutas de evacuación. SUPUESTO: ninguna fuente pública dice dónde quedan las salidas de El Dorado (el plan
   de evacuación publicado no trae planos). Se pusieron donde la escalera cabe junto a la fachada, a unos 100 m una de otra, y cada
   letrero dice «ubicación supuesta». No van en la guía de pasajeros. Una puerta solo abre cuando se simula una evacuación, y nadie se
   devuelve por ella. */
import * as T from 'three';
import {X,Z,K,P1,E1,P2,EMES,EME_V,PUERTAS,PUERTAS1,PUERTAS2} from './planta.js';
const VERDE='#0a7d3c';
export function creaEmergencia(C){
  const {M,N,zona,piso,placa,lugar,lienzo,plano,pasos,puntos,gradas,tapas,TT}=C;
  /* muñeco que corre hacia una puerta, dibujado aquí */
  const corre=(g,x,y,e)=>{g.save();g.translate(x,y);g.scale(e,e);g.strokeStyle=g.fillStyle='#fff';g.lineCap=g.lineJoin='round';g.fillRect(58,-44,34,88);g.fillStyle=VERDE;g.fillRect(64,-38,22,82);g.fillStyle='#fff';g.beginPath();g.arc(14,-34,9,0,7);g.fill();g.lineWidth=12;const l=(...p)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()};l([8,-18],[-4,8]);g.lineWidth=9;l([-4,8],[14,20],[8,42]);l([-4,8],[-14,26],[-34,28]);l([8,-16],[26,-4],[38,-12]);l([6,-16],[-14,-14],[-22,2]);g.restore()};
  const memo={},cara=(a,b,c)=>memo[a+b+c]=memo[a+b+c]||new T.MeshBasicMaterial({toneMapped:false,map:lienzo(640,208,(g,W,H)=>{g.fillStyle=VERDE;g.fillRect(0,0,W,H);g.strokeStyle='#fff';g.lineWidth=6;g.strokeRect(8,8,W-16,H-16);corre(g,74,104,1.35);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';const t=(x,y,h)=>{g.font=`800 ${h}px system-ui,sans-serif`;const w=g.measureText(x).width;if(w>410)g.font=`800 ${h*410/w}px system-ui,sans-serif`;g.fillText(x,416,y)};t(a,c?56:70,58);t(b,c?112:138,58);if(c){g.font='600 28px system-ui,sans-serif';g.fillText(c,416,168)}})});
  const SAL=cara('SALIDA DE','EMERGENCIA','ubicación supuesta'),RUTA=cara('RUTA DE','EVACUACIÓN','supuesta'),CALLE=cara('SALIDA DE','EMERGENCIA','');
  const ROT={'v+':0,'v-':Math.PI,'u+':Math.PI/2,'u-':-Math.PI/2};
  /* letrero de dos caras, atravesado al pasillo para que se vea de lejos */
  const bandera=(z,m,u,v,y,o,w=1.7)=>{const h=w*.325,e=.045/K;z.s(M.oscuro,...(o==='u'?[u-e,u+e]:[u-w/2/K,u+w/2/K]),y-h/2-.03,y+h/2+.03,...(o==='u'?[v-w/2/K,v+w/2/K]:[v-e,v+e]));for(const s of [-1,1])o==='u'?plano(z,m,u+s*(e+.012),v,y,s*Math.PI/2,w,h):plano(z,m,u,v+s*(e+.012),y,s>0?0:Math.PI,w,h)};
  const cerr=new T.Group(),abi=new T.Group();cerr.name='puertas de emergencia';abi.visible=false;TT.add(cerr,abi);const roja=new T.MeshStandardMaterial({color:'#b3261e',roughness:.5}),gris=new T.MeshStandardMaterial({color:'#8d969d',roughness:.45,metalness:.35}),gH=new T.BoxGeometry(1.24,2.14,.06),gB=new T.BoxGeometry(1.0,.09,.1),gF=new T.PlaneGeometry(.9,.3);
  const empuje=new T.MeshBasicMaterial({toneMapped:false,map:lienzo(384,128,(g,W,H)=>{g.fillStyle='#b3261e';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='800 44px system-ui,sans-serif';g.fillText('EMPUJE',W/2,42);g.font='600 27px system-ui,sans-serif';g.fillText('Solo en emergencia',W/2,92)})});
  const DE=[];
  /* puerta en un hueco de 1,7 de una pared a lo largo de u; s = hacia dónde se sale (±v) */
  function puerta(z,id,q,y,v,s,alto=2.7){const c=q.c,g=.1;for(const l of [-1,1])z.c(M.muro,c+l*.85-(l>0?.16:0),c+l*.85+(l<0?.16:0),0,alto,v-g,v+g);z.s(M.muro,c-.7,c+.7,2.2,alto,v-g,v+g);z.s(N.verde,c-.74,c+.74,2.16,2.24,v-g-.03,v+g+.03);for(const l of [-1,1])z.s(N.verde,c+l*.7-.05,c+l*.7+.05,0,2.2,v-g-.03,v+g+.03);
    const x=X(c),w=Z(v),hoja=(G,X0,Z0,giro)=>{const o=new T.Group();o.position.set(X0,y,Z0);o.rotation.y=giro;const h=new T.Mesh(gH,gris),b=new T.Mesh(gB,roja);h.position.y=1.08;b.position.set(0,1.02,-.07);const f=new T.Mesh(gF,empuje);f.position.set(0,1.42,-.045);f.rotation.y=Math.PI;o.add(h,b,f);G.add(o);o.updateMatrixWorld(true)};
    hoja(cerr,x,w,s>0?0:Math.PI);hoja(abi,x-.66,w+s*.62,(s>0?0:Math.PI)+Math.PI/2);
    const p={id:'eme:'+id,g:q.k,t:'eme',q:q.q,u:c,v,x,z:w,y,e:'z',a:1.3,s,nx:0,nz:s};pasos.push(p);DE.push({p,q,y,v,s});return p}
  for(const q of EMES){const s=q.s,out=-s,b0=q.v,b1=q.v1,a1=q.u1,e=a1+EME_V,n='Escalera de emergencia (supuesta)',din=s>0?b1:b0,fue=s>0?b0:b1,z1=zona(P1,undefined,false),zE=zona(E1,undefined,false),z2=zona(P2,undefined,false),mm=(a,b)=>[Math.min(a,b),Math.max(a,b)];
    gradas('E'+q.k,P1,E1,1,{losa:.45,sigue:1});gradas('E'+q.k,E1,P2,1,{losa:.6,bajo:1});
    /* vestíbulos de los tres pisos: la escalera abre hacia ellos */
    for(const [z,y,h] of [[z1,P1,4.06],[zE,E1,3.4],[z2,P2,4.4]]){piso(n,y,a1,e,b0,b1);z.p(M.pisob,a1,e,b0,b1,.02,1.2);lugar(y,q.u-.1,e+.1,b0-.1,b1+.1,n);z.mu(e,b0,b1,[],h);const hd=[[q.c,1.7]];
      z.mv(a1-.05,e+.1,din,y===P2||y===E1&&q.g?hd:[],h);z.mv(a1-.05,e+.1,fue,y===P1?hd:[],h);if(y===P2){z.mv(q.u-.1,a1,b0,[],h);z.mv(q.u-.1,a1,b1,[],h);z.mu(q.u,b0,b1,[],h)}
      if(y===E1){z.p(N.techo,a1,e,b0,b1,3.38,4.8,true)}z.s(M.lampara,q.c-.5,q.c+.5,h-.1,h-.05,(b0+b1)/2-.12,(b0+b1)/2+.12);
      plano(z,SAL,a1+EME_V-.13,(b0+b1)/2,2.35,-Math.PI/2,1.5,.49)}
    puerta(z2,q.k+':2',q,P2,din,out);plano(z2,SAL,q.c,din+s*.14,2.62,s>0?0:Math.PI,1.9,.62);bandera(z2,SAL,q.c-1.6,din+s*1.15,3.45,'u');z2.s(M.aluminio,q.c-1.63,q.c-1.57,3.72,4.6,din+s*1.12,din+s*1.18);
    puntos.push({t:'eme',k:q.k,u:q.c,v:din+s*1.5,y:P2,r:1.7,q:q.q});
    /* del pasillo de llegadas a la escalera */
    if(q.g){const [p,r]=mm(din,q.g);if(r-p>.3){piso(n,E1,q.c-.85,q.c+.85,p,r);zE.p(M.pisob,q.c-.85,q.c+.85,p,r,.02,1.2);zE.p(N.techo,q.c-.85,q.c+.85,p,r,3.03,4.8,true);if(r-p>1.2){for(const l of [-.85,.85])zE.mu(q.c+l,p,r,[],3.05);for(let v=p+2;v<r;v+=5)zE.p(M.lampara,q.c-.12,q.c+.12,v-.6,v+.6,3.01,1,true)}}
      puerta(zE,q.k+':1',q,E1,q.g,out);plano(zE,SAL,q.c,q.g+s*.16,2.62,s>0?0:Math.PI,1.6,.52);puntos.push({t:'eme',k:q.k,u:q.c,v:q.g+s*1.5,y:E1,r:1.6,q:q.q})}
    /* a la plataforma y punto de encuentro */
    const [p,r]=mm(fue,q.f);piso(n,P1,q.c-.85,q.c+.85,p-.5,r+.5);z1.p(M.pisob,q.c-.85,q.c+.85,p,r,.03,1.2);if(r-p>1)for(const l of [-.85,.85])z1.mu(q.c+l,p,r,[],4.06);
    puerta(z1,q.k+':0',q,P1,q.f+s*.12,out,2.4);const f0=q.f+out*.3,f1=q.f+out*4.6,[o0,o1]=mm(f0,f1),u0=q.k==='C-1'?q.c-2:q.c-4,u1=q.k==='C-1'?q.c+1.2:q.c+4;piso('Punto de encuentro (supuesto)',P1,u0,u1,o0,o1);lugar(P1,u0,u1,o0,o1,'Punto de encuentro (supuesto)');
    for(const w of [[u0,u1,o0,o0+.14],[u0,u1,o1-.14,o1],[u0,u0+.14,o0,o1],[u1-.14,u1,o0,o1]])z1.p(N.verdeL,...w,.035);plano(z1,SAL,q.c,q.f+out*.42,2.75,out>0?0:Math.PI,1.7,.55);z1.s(M.lampara,q.c-.4,q.c+.4,3.2,3.26,...mm(q.f+out*.1,q.f+out*.4));
    puntos.push({t:'encuentro',k:q.k,u:q.c,v:q.f+out*3,y:P1,r:2.6})}
  /* escaleras de público y de oficinas: también son ruta de evacuación */
  {const z3={};for(const [k,y,u,v,dir,eje] of tapas){if(k[0]==='E')continue;const z=z3[y]=z3[y]||zona(y,undefined,false);/* pórtico angosto al final de la escalera */const o=eje==='u',w=.86;for(const l of [-1,1])o?z.s(N.verde,u-.05,u+.05,0,2.86,v+l*w-.05,v+l*w+.05):z.s(N.verde,u+l*w-.05,u+l*w+.05,0,2.86,v-.05,v+.05);o?z.s(N.verde,u-.05,u+.05,2.26,2.86,v-w,v+w):z.s(N.verde,u-w,u+w,2.26,2.86,v-.05,v+.05);const s=dir[1]==='+'?1:-1;for(const l of [s,-s])plano(z,RUTA,o?u+l*.075:u,o?v:v+l*.075,2.56,o?l*Math.PI/2:l>0?0:Math.PI,1.5,.49)}}
  /* puertas de la calle */
  {const z1=zona(P1,undefined,false),z2=zona(P2,undefined,false);for(const [L,z] of [[PUERTAS,z2],[PUERTAS1,z1],[PUERTAS2,z1]])for(const d of L)plano(z,CALLE,d.u-d.nu*.75-d.nv*3.1,d.v-d.nv*.75+d.nu*3.1,2.75,Math.atan2(-d.nu,-d.nv),1.7,.55)}
  return {DE,pon(x){cerr.visible=!x;abi.visible=!!x},
    /* a dónde se va: adentro, la puerta; con la evacuación andando, el punto de encuentro o la calle */
    metas:()=>[...EMES.map(q=>[X(q.c),P1,Z(q.f-q.s*3)]),...[...PUERTAS.map(d=>[d,P2]),...PUERTAS1.map(d=>[d,P1]),...PUERTAS2.map(d=>[d,P1])].map(([d,y])=>[X(d.u+d.nu*2.5),y,Z(d.v+d.nv*2.5)])],
    puertas:()=>[...EMES.flatMap(q=>[[X(q.c),P2,Z((q.s>0?q.v1:q.v)+q.s*1.2)],...(q.g?[[X(q.c),E1,Z(q.g+q.s*1.2)]]:[])]),...[...PUERTAS.map(d=>[d,P2]),...PUERTAS1.map(d=>[d,P1]),...PUERTAS2.map(d=>[d,P1])].map(([d,y])=>[X(d.u-d.nu*2.2),y,Z(d.v-d.nv*2.2)])]}}
