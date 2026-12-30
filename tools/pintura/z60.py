# v173: piso de la plataforma 62-68 terminada.  Las losas son las de la ortoimagen Bogotá 2025 de IDECA (CC BY 4.0), que ya
# estaban fundidas; aquí se borran la maquinaria, las barreras y las manchas, y se completa con la misma textura lo que era
# tierra.  La pintura sale del plano de la AIP (OBRA.pintura en src/js/10b).  NO se usa ninguna imagen de Google.
#   python3 z60.py baja   -> trae la foto (z60_w.npy, no se sube)
#   python3 z60.py piso   -> z60_pl.png, piso limpio en el marco del plano, y simulacion/piso/z60*.webp (mapa)
#   python3 z60.py sale   -> pega piso y pintura (z60_pin.png, de z60_pin.py) en los cuadros a / b y en n0 (data/foto_piso.json)
import sys,cv2,json,base64,numpy as np,concurrent.futures as cf
X0,Y0,S=4032,2240,12;PX,PY,E=1290,910,12;W,H=260*E,320*E
MZ=[1.62086,1.20975,-1.20975,1.62086,5271.970,4448.164]
M=np.array([[MZ[0]/2,-MZ[2]/2,MZ[4]/2],[MZ[1]/2,-MZ[3]/2,MZ[5]/2],[0,0,1.]])@np.array([[1/E,0,PX],[0,-1/E,PY],[0,0,1.]]) # punto del plano (px) -> metros
mund=lambda s,x,y:np.array([[s,0,-x*s],[0,s,-y*s],[0,0,1.]])
CON=[[1339,860.7],[1400,860.7],[1400,878.8],[1503,878.8],[1508,882.3],[1521,882.3],[1521,832],[1519.6,831],[1519.6,719],[1513.6,719],[1513.6,676],[1505,676],[1505,668],[1459,668],[1459,626],[1398,626],[1398,668],[1332,668],[1332,706],[1339,711]]
ASF=[[1330,668.5],[1398,668.5],[1398,626],[1352,626],[1344,637],[1343,648],[1331,656]]
QUEDA=[[1339,722],[1349,722],[1349,797],[1339,797]]   # vía junto a la 61: ya tenía su pintura
def poli(P):
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array([((x-PX)*E,(PY-y)*E) for x,y in P],np.int32)],255);return m
def retazos(don,h,w,az,b=132,r=36):
    """textura de h x w cosida con pedazos al azar de `don` (solo el detalle, sin el tono)"""
    o=np.zeros((h+b,w+b,3),np.float32);k=np.zeros((h+b,w+b,1),np.float32);f=np.minimum(1,np.minimum(np.arange(1,b+r+1),np.arange(b+r,0,-1))/r)
    f=(np.outer(f,f)**.5)[...,None].astype(np.float32);n=b+r
    for y in range(0,h,b):
        for x in range(0,w,b):
            a,c=az.integers(0,don.shape[0]-n),az.integers(0,don.shape[1]-n);q=don[a:a+n,c:c+n]
            if az.random()<.5:q=q[:,::-1]
            y1,x1=min(h+b,y+n),min(w+b,x+n);o[y:y1,x:x1]+=q[:y1-y,:x1-x]*f[:y1-y,:x1-x];k[y:y1,x:x1]+=f[:y1-y,:x1-x]**2
    return (o/np.sqrt(np.maximum(k,1e-6)))[:h,:w]
def baja():
    import baja as B
    with cf.ThreadPoolExecutor(6) as e:list(e.map(lambda t:B.caja(X0+t[0]*128,Y0+t[1]*128,X0+t[0]*128+128,Y0+t[1]*128+128,1536,1536,f'/tmp/z60/q{t[0]}_{t[1]}.jpg'),[(i,j) for i in range(4) for j in range(4)]))
    np.save('z60_w.npy',np.vstack([np.hstack([cv2.imread(f'/tmp/z60/q{i}_{j}.jpg') for i in range(4)]) for j in range(4)]))
def piso():
    az=np.random.default_rng(60);im=np.load('z60_w.npy');P=cv2.warpPerspective(im,mund(S,X0,Y0)@M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP).astype(np.float32)
    con,asf,que=poli(CON)>0,poli(ASF)>0,poli(QUEDA)>0
    # limpio = gris, claro y parecido a lo que lo rodea
    p=cv2.GaussianBlur(P,(0,0),2);g=p.mean(2);sat=p.max(2)-p.min(2);cal=p[...,2]-p[...,0]
    ok=con&(g>140)&(g<205)&(sat<26)&(cal<6)
    def campo(m,s):
        q=8;a=cv2.resize(P*m[...,None],(W//q,H//q),interpolation=cv2.INTER_AREA);b=cv2.resize(m.astype(np.float32),(W//q,H//q),interpolation=cv2.INTER_AREA)
        A=B=0
        for k,pe in((s,1),(s*4,1e-2),(s*14,1e-4)):A=A+pe*cv2.GaussianBlur(a,(0,0),k*E/q);B=B+pe*cv2.GaussianBlur(b,(0,0),k*E/q)
        return cv2.resize(A/B[...,None],(W,H),interpolation=cv2.INTER_CUBIC)
    L=campo(ok,3);ok&=np.abs(g-L.mean(2))<17
    ok=cv2.erode(cv2.morphologyEx(ok.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8)),np.ones((7,7),np.uint8))>0
    # tierra y retazos sueltos dentro de ella: todo se rehace
    fr=cv2.GaussianBlur(ok.astype(np.float32),(0,0),1.6*E);ok&=fr>.3
    L=campo(ok,1.6)
    d=lambda x0,x1,y0,y1:P[int((PY-y1)*E):int((PY-y0)*E),int((x0-PX)*E):int((x1-PX)*E)]
    q=d(1426,1454,692,768);q=q-cv2.GaussianBlur(q,(0,0),1.2*E);q=np.clip(q,-9,9);T=retazos(q,H,W,az)
    j=np.ones((H,W),np.float32) # juntas de las losas donde se rehizo
    for x in np.arange(1339,1522,5.):j[:,int((x-PX)*E):int((x-PX)*E)+1]=.8
    for y in np.arange(626,884,5.):j[int((PY-y)*E):int((PY-y)*E)+1]=.8
    j=cv2.GaussianBlur(j,(0,0),.8);lo=az.normal(0,1.6,(80,60)).astype(np.float32);lo=np.kron(lo,np.ones((5*E,5*E),np.float32))[:H,:W];lo=np.pad(lo,((0,H-lo.shape[0]),(0,W-lo.shape[1])),'edge')
    F=(L+T+lo[...,None])*j[...,None];a=cv2.GaussianBlur(ok.astype(np.float32),(0,0),4)[...,None];R=P*a+F*(1-a)
    u=cv2.GaussianBlur(que.astype(np.float32),(0,0),4)[...,None];R=P*u+R*(1-u)
    q=d(1316,1335,832,846);t0=q.reshape(-1,3).mean(0);q=az.normal(0,3.2,q.shape[:2]+(1,)).astype(np.float32)+np.clip(q-cv2.GaussianBlur(q,(0,0),.25*E),-7,7)
    v=cv2.resize(az.normal(0,1,(20,16)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*2.4
    A=t0+retazos(q,H,W,az,110,30)+v[...,None];m=cv2.GaussianBlur(asf.astype(np.float32),(0,0),1.5)[...,None];R=A*m+R*(1-m)
    al=np.where(con|asf,255,0).astype(np.uint8);al=cv2.GaussianBlur(cv2.erode(al,np.ones((7,7),np.uint8)),(0,0),2.5)
    cv2.imwrite('z60_pl.png',np.dstack([np.clip(R,0,255).astype(np.uint8),al]));print('limpio',ok.sum()/con.sum(),'asfalto',t0)
    # para el mapa: los tres tonos de src/foto.js (TONO), 6 puntos por metro
    B=np.dstack([R,al.astype(np.float32)]);B=cv2.resize(B,(W//2,H//2),interpolation=cv2.INTER_AREA)
    for n,t in(('',None),('c',(1.6,8,190)),('m',(1,45,175))):
        q=B[...,:3] if not t else 255*np.clip((B[...,:3]-t[1])/(t[2]-t[1]),0,1)**(1/t[0])
        cv2.imwrite(PS+f'z60{n}.webp',np.dstack([q,B[...,3]]).clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,60])
PS='../../simulacion/piso/'
def sale():
    pl=cv2.imread('z60_pl.png',-1).astype(np.float32);pi=cv2.imread('z60_pin.png',-1).astype(np.float32);az=np.random.default_rng(7);im=np.load('z60_w.npy').astype(np.float32)
    gas=cv2.resize(az.normal(0,1,(H//10,W//10)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*.05+cv2.GaussianBlur(az.normal(0,1,(H,W)).astype(np.float32),(0,0),1.1)*.16
    a=(pi[...,3]/255*np.clip(.86+gas,.5,1))[...,None];pl[...,:3]=pl[...,:3]*(1-a)+pi[...,:3]*a
    pl[...,:3]*=pl[...,3:]/255 # premultiplicado: para reducir sin borde oscuro
    def pega(base,s,x,y):
        h,w=base.shape[:2];f=max(1,int(round(12/s)));q=cv2.resize(pl,(W//f,H//f),interpolation=cv2.INTER_AREA) if f>1 else pl
        C=np.array([[f,0,(f-1)/2],[0,f,(f-1)/2],[0,0,1.]]);n=cv2.warpPerspective(q,mund(s,x,y)@M@C,(w,h),flags=cv2.INTER_LINEAR)
        al=n[...,3:]/255
        if base.shape[2]==3:base=np.dstack([base,np.full((h,w),255,np.uint8)])
        base=base.astype(np.float32)
        # lo que quedaba vacío alrededor se completa con la foto
        g=cv2.resize(im,None,fx=1/f,fy=1/f,interpolation=cv2.INTER_AREA) if f>1 else im
        fo=cv2.warpPerspective(np.dstack([g,np.full(g.shape[:2],255,np.float32)]),mund(s,x,y)@np.array([[f/S,0,X0+(f-1)/2/S],[0,f/S,Y0+(f-1)/2/S],[0,0,1.]]),(w,h),flags=cv2.INTER_LINEAR)
        ba=base[...,3:]/255;fa=fo[...,3:]/255*((cv2.warpPerspective(ZO,mund(s,x,y)@M,(w,h))>0)[...,None])
        c=base[...,:3]*ba+fo[...,:3]*(1-ba)*fa;k=ba+(1-ba)*fa
        c=c*(1-al)+n[...,:3];k=k*(1-al)+al
        c=np.where(k>0,c/np.maximum(k,1e-3),base[...,:3]);r=np.dstack([c,k*255]).clip(0,255).astype(np.uint8)
        return r[...,:3] if r[...,3].min()>=254 else r
    ZO=cv2.dilate(poli([[1326,860.5],[1395,860.5],[1395,878.5],[1503,881.5],[1524,881.5],[1524,861.5],[1514,861.5],[1514,668],[1391,664],[1391,625],[1343,625],[1326,641]]),np.ones((361,361),np.uint8))
    J=json.load(open('../../data/foto_piso.json'));C=np.array([[0,W,W,0],[0,0,H,H],[1,1,1,1.]]);w=M@C
    for k,l,s,q in(('b',64,12,56),('a',256,4,58)):
        for i in range(int(w[0].min()//l),int(w[0].max()//l)+1):
            for j in range(int(w[1].min()//l),int(w[1].max()//l)+1):
                sc=mund(s,i*l,j*l)@M;t=cv2.warpPerspective(ZO,sc,(l*s,l*s))
                if t.max()<1:continue
                f=PS+f'{k}{i}_{j}.webp';b=cv2.imread(f,-1)
                if b is None:b=np.zeros((l*s,l*s,4),np.uint8);J[k].append([i,j])
                assert b.shape[0]==l*s;cv2.imwrite(f,pega(b,s,i*l,j*l),[cv2.IMWRITE_WEBP_QUALITY,q])
    b=cv2.imdecode(np.frombuffer(base64.b64decode(J['n0']),np.uint8),-1);r=pega(b,.5,256,0)
    J['n0']=base64.b64encode(cv2.imencode('.webp',r,[cv2.IMWRITE_WEBP_QUALITY,70])[1]).decode();json.dump(J,open('../../data/foto_piso.json','w'),separators=(',',':'))
if __name__=='__main__':{'baja':baja,'piso':piso,'sale':sale}[sys.argv[1]]()
