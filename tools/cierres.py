# -*- coding: utf-8 -*-
"""Busca en el interior de la terminal las paredes que no llegan al techo y deja en src/terminal/3d/cierres.js las franjas que las
completan. Mide el modelo ya armado, sin las franjas anteriores.
Uso, cada vez que cambien paredes o techos:  bash tools/terminal3d.sh && python3 -I tools/build.py && python3 -I tools/cierres.py
(y volver a armar).  Necesita Playwright; PW_CHROME = ruta de Chromium.  Tarda un minuto."""
import json,os,sys
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
JS=r"""()=>{const Q=__v3.prueba,U=x=>x*1.099-396.6,V=z=>z*1.099-123.3,X=u=>(u+396.6)/1.099,Z=v=>(v+123.3)/1.099,G=new Map();window.requestAnimationFrame=()=>0;Q.E.S.updateMatrixWorld(true);
  /* triángulos del modelo, por cuadros de 4 m */
  Q.E.S.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry||!o.geometry.attributes.position)return;const p=o.geometry.attributes.position,ix=o.geometry.index,e=o.matrixWorld.elements,N=ix?ix.count:p.count,P=i=>{const k=ix?ix.getX(i):i,x=p.getX(k),y=p.getY(k),z=p.getZ(k);return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]};
    for(let i=0;i<N;i+=3){const a=P(i),b=P(i+1),c=P(i+2),x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0]),z0=Math.min(a[2],b[2],c[2]),z1=Math.max(a[2],b[2],c[2]);if(x1>1400||x0<-300||Math.max(a[1],b[1],c[1])<-.5||(x1-x0)*(z1-z0)>4e5)continue;const t=[a,b,c];
      for(let u=Math.floor(x0/4);u<=Math.floor(x1/4);u++)for(let v=Math.floor(z0/4);v<=Math.floor(z1/4);v++){const k=u*1e4+v;(G.get(k)||G.set(k,[]).get(k)).push(t)}}});
  const sube=(x,z,y)=>{let m=99;for(const [a,b,c] of G.get(Math.floor(x/4)*1e4+Math.floor(z/4))||[]){const ar=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);if(Math.abs(ar)<.004)continue;const w0=((b[0]-x)*(c[2]-z)-(b[2]-z)*(c[0]-x))/ar,w1=((c[0]-x)*(a[2]-z)-(c[2]-z)*(a[0]-x))/ar,w2=1-w0-w1;if(w0<0||w1<0||w2<0)continue;const h=w0*a[1]+w1*b[1]+w2*c[1]-y;if(h>.005&&h<m)m=h}return m};
  const tapa=(p,q)=>{const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],ya=new Set();for(let s=0;s<=1;s+=.5){const k=Math.floor((p[0]+d[0]*s)/4)*1e4+Math.floor((p[2]+d[2]*s)/4);if(ya.has(k))continue;ya.add(k);for(const [a,b,c] of G.get(k)||[]){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],h=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]],A=e1[0]*h[0]+e1[1]*h[1]+e1[2]*h[2];if(Math.abs(A)<1e-9)continue;const f=1/A,S=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],u=f*(S[0]*h[0]+S[1]*h[1]+S[2]*h[2]);if(u<0||u>1)continue;const w=[S[1]*e1[2]-S[2]*e1[1],S[2]*e1[0]-S[0]*e1[2],S[0]*e1[1]-S[1]*e1[0]],v=f*(d[0]*w[0]+d[1]*w[1]+d[2]*w[2]);if(v<0||u+v>1)continue;const t=f*(e2[0]*w[0]+e2[1]*w[1]+e2[2]*w[2]);if(t>=0&&t<=1)return true}}return false};
  /* paredes: [x, z, dirección, largo, grueso, piso, alto, es borde de local] */
  const L=[];for(const m of Q.E.muros){if(m[5]-m[4]<2.6)continue;const q=m[6],w=m[1]-m[0],k=m[3]-m[2],lx=q?q.hl*2:Math.max(w,k),g=q?q.hg*2:Math.min(w,k);if(lx<.25||g>.6)continue;L.push([(m[0]+m[1])/2,(m[2]+m[3])/2,q?q.c:w>k?1:0,q?q.s:w>k?0:1,lx,g,m[4],m[5],0])}
  for(const [y,h,A,B,t] of Q.E.altos){const x0=X(A[0]),z0=Z(A[1]),x1=X(B[0]),z1=Z(B[1]),l=Math.hypot(x1-x0,z1-z0);if(l>.2)L.push([(x0+x1)/2,(z0+z1)/2,(x1-x0)/l,(z1-z0)/l,l,.12,y,y+h,t])}
  const O=[],r2=x=>Math.round(x*100)/100;
  for(const [cx,cz,dx,dz,lx,g,y0,y1,t] of L){const n=Math.max(1,Math.round(lx/.8)),F=[],xu=U(cx);
    for(let i=0;i<n;i++){const s=(i+.5)/n*lx-lx/2,x=cx+dx*s,z=cz+dz*s,e=g/2+.12,la=[1,-1].map(k=>[x-dz*e*k,z+dx*e*k]);let y=y1,f=null;
      for(let k=0;k<6;k++){let d=sube(x,z,y);if(d>30){d=Math.max(...la.map(p=>sube(p[0],p[1],y)).filter(d=>d<30),0);if(!d)break}
        if(d>.05&&[.5,.86].every(w=>!tapa([la[0][0],y+d*w,la[0][1]],[la[1][0],y+d*w,la[1][1]]))){f=[y,y+d];break}y+=d+.002;/* si hay techo a los dos lados, la pared ya llegó */if(la.every(p=>sube(p[0],p[1],y-.1)<.2)||y>y1+3)break}
      if(f){const d=f[1]-f[0],alto=f[0]-y0;/* en el salón alto y en la Terminal 2 los locales y muebles sueltos no llegan al techo: solo las paredes */
        if(d>2.05&&!(alto>5.9&&!t)&&!(xu>700&&alto>4.15&&!t))f=null}F.push(f)}
    let a=-1;const pon=(i,j)=>{const s0=i/n*lx-lx/2,s1=(j+1)/n*lx-lx/2,A=F[i],B=F[j];O.push([r2(A[0]),r2(A[1]),r2(B[1]),r2(U(cx+dx*s0)),r2(V(cz+dz*s0)),r2(U(cx+dx*s1)),r2(V(cz+dz*s1)),r2(Math.min(g,.3))])};
    for(let i=0;i<=n;i++){const f=F[i];if(a>=0&&(!f||Math.abs(f[0]-F[a][0])>.03||i-a>1&&Math.abs(f[1]-(F[i-1][1]+(F[i-1][1]-F[a][1])/(i-1-a)))>.03||i-a===1&&Math.abs(f[1]-F[a][1])>.12)){pon(a,i-1);a=-1}if(f&&a<0)a=i}}
  /* las que quedan una sobre otra se cuentan una vez */
  const ya=new Set();return O.filter(o=>{const k=[o[0],...[Math.min(o[3],o[5]),Math.max(o[3],o[5]),Math.min(o[4],o[6]),Math.max(o[4],o[6])].map(x=>Math.round(x*5))].join();return !ya.has(k)&&ya.add(k)})}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],**({'executable_path':os.environ['PW_CHROME']} if os.environ.get('PW_CHROME') else {}))
    pg=b.new_page(viewport={'width':600,'height':400});pg.add_init_script("window.__sinCierres=1;try{localStorage.setItem('psn_v89_guia_term','1')}catch(e){}")
    pg.route('**/raw.githubusercontent.com/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
    pg.goto('file://'+R+'terminal/index.html');f=None
    for _ in range(100):
        f=next((f for f in pg.frames if 'interior.html' in f.url),None)
        try:
            if f and f.evaluate('()=>!!window.__v3'):break
        except Exception:pass
        pg.wait_for_timeout(400)
    o=f.evaluate(JS);b.close()
t='/* Generado por tools/cierres.py: franjas que llevan las paredes hasta el techo. No se edita a mano.\n   [desde, hasta al comienzo, hasta al final, u0, v0, u1, v1, grueso], en metros de altura y coordenadas del plano. */\nexport const CIERRES='+json.dumps(o,separators=(',',':'))+';\n'
open(R+'src/terminal/3d/cierres.js','w',encoding='utf-8').write(t)
import math
print('cierres.js',len(t)//1024,'KB ·',len(o),'franjas ·',round(sum(math.hypot(q[5]-q[3],q[6]-q[4]) for q in o)),'m')
