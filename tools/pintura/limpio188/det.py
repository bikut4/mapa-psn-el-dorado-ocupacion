import sys;sys.path.insert(0,'.')
from m import *
E_=6 # puntos por metro
M=np.load('./b.npy',mmap_mode='r')
def zonas():
    t=lambda L:[(x/.9+OX,y/.9+OY) for x,y in L]
    return {'A':t([(478,128),(600,212),(660,225),(1365,722),(1290,795),(1205,738),(1020,600),(900,560),(720,520),(620,600),(590,685),(510,660),(370,745),(145,578)]),
    'F':t([(1535,812),(1690,880),(1545,1075),(1440,960)]),'B':t([(705,918),(640,965),(925,1190),(995,1125)]),'C':t([(1005,1110),(930,1190),(1040,1205),(1455,1520),(1492,1470)]),'D':t([(1310,1525),(1280,1570),(1370,1640),(1490,1720),(1605,1555),(1510,1480)])}
EN=json.load(open(R+'data/entorno.json'));U=EN['U'];PU=json.load(open(R+'data/puentes.json'))
TE=[[(x+3500,z+2150) for x,z in p] for p in [EN['t1'],EN['t2']]]+[[(e[6][k]*U+3500,e[6][k+1]*U+2150) for k in range(0,len(e[6]),2)] for e in EN['edi'][:EN['nz']]]
BR=[[(x+3500,z+2150) for x,z in b[0]] for b in PU['brazos'] if not (b[1]==2 and len(b[0])==4 and max(np.ptp(np.array(b[0]),0))<16)]
def pol(sh,o,L,s=E_):
    m=np.zeros(sh,np.uint8)
    for q in L:cv2.fillPoly(m,[((np.array(q)-o)*s).astype(np.int32)],255)
    return m
el=lambda d,s=E_:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(d*s)|1,)*2)
def islas(sh,o):
    """brazo fijo y su escalera (la reja de al lado): no se tocan"""
    m=cv2.dilate(pol(sh,o,BR),el(2));T1=np.array(TE[0],np.float32).reshape(-1,1,2)
    for q in BR:
        q=np.array(q);e=sorted(range(len(q)),key=lambda i:cv2.pointPolygonTest(T1,(float(q[i][0]),float(q[i][1])),True))[:2];a=q[e].mean(0);b=q.mean(0);u=(b-a)/max(.1,np.hypot(*(b-a)));c=a+u*5.5
        if cv2.pointPolygonTest(T1,(float(a[0]),float(a[1])),True)>-60:cv2.circle(m,tuple(int(v) for v in (c-o)*E_),int(8.7*E_),255,-1)
    return m
def carga(k):
    Z=np.array(zonas()[k]);x0,y0=np.floor(Z.min(0))-6;x1,y1=np.ceil(Z.max(0))+6;o=np.array([x0,y0])
    im=rec(M,x0,y0,x1,y1,E_);return im,o,pol(im.shape[:2],o,[Z])
def tono(im,cl):
    """color del piso alrededor, sin contar lo que no es piso"""
    c=cv2.resize(im,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA).astype(np.float32);k=cv2.resize(cl.astype(np.uint8),(c.shape[1],c.shape[0]),interpolation=cv2.INTER_NEAREST)>0
    z=np.median(c[k],0);q=c-z;ok=k&(np.abs(q.mean(2))<30)&(np.abs(q-q.mean(2,keepdims=True)).max(2)<11)
    u=cv2.blur(c,(5,5));sd=np.sqrt(np.maximum(cv2.blur(c**2,(5,5))-u*u,0)).mean(2);ok=(ok&(sd<13)).astype(np.float32);R_=None
    for g in (40,14,6):
        a=cv2.GaussianBlur(c*ok[...,None],(0,0),g);b=cv2.GaussianBlur(ok,(0,0),g);v=a/np.maximum(b,1e-5)[...,None];w=np.clip(b*(0 if R_ is None else 4),0,1)[...,None];R_=v if R_ is None else v*w+R_*(1-w)
    return cv2.resize(R_,(im.shape[1],im.shape[0]))
def asfalto(im):
    c=cv2.resize(im,None,fx=1/6,fy=1/6,interpolation=cv2.INTER_AREA);m=(cv2.medianBlur(c,3).astype(np.float32).mean(2)<92).astype(np.uint8);m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    n,l,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,n):
        if st[i,4]<220:m[l==i]=0
    return cv2.resize(m,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_LINEAR)>0
def detecta(im,o,zo,clase=None,asf=False):
    sh=im.shape[:2];te=cv2.dilate(pol(sh,o,TE),el(1.5));br=islas(sh,o)
    f=im.astype(np.float32);md=tono(im,(zo>0)&(cv2.max(te,br)==0) if clase is None else clase)
    d=f-md;gr=d.mean(2);cr=np.abs(d-gr[...,None]).max(2)*1.7
    hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
    obj=((gr>30)|(gr<-42)|(cr>24)).astype(np.uint8)*255
    pint=cv2.bitwise_and(((np.abs(gr)>14)|(cr>13)).astype(np.uint8)*255,zo) # lo que no sirve de muestra de piso
    ob=cv2.morphologyEx(obj,cv2.MORPH_OPEN,el(1.25)) if asf else cv2.morphologyEx(cv2.morphologyEx(obj,cv2.MORPH_CLOSE,el(.5)),cv2.MORPH_OPEN,el(.95))
    veta=cv2.bitwise_and(zo,255-cv2.max(te,br));ob=cv2.bitwise_and(ob,veta)
    n,l,st,ce=cv2.connectedComponentsWithStats(ob);out=np.zeros(sh,np.uint8);L=[]
    for i in range(1,n):
        a=st[i,4]/E_**2
        if a<(3.5 if asf else 1.3):continue
        x,y,w,h=st[i,:4];mk=(l[y:y+h,x:x+w]==i);p=im[y:y+h,x:x+w][mk];b,g,r=p.mean(0)
        bri=gr[y:y+h,x:x+w][mk].mean();cro=cr[y:y+h,x:x+w][mk].mean();sd=p.std(0).mean()
        cn=cv2.findContours(mk.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0];cn=max(cn,key=len);(cx,cy),(ww,hh),an=cv2.minAreaRect(cn);ww/=E_;hh/=E_;rel=a/max(.1,ww*hh)
        amar=r>g+12 and g>b+22;rojo=r>g+45 and r>b+30
        nume=amar and rel>.6 and 2.2<min(ww,hh) and max(ww,hh)<6 and max(ww,hh)/min(ww,hh)<1.45
        cuad=rojo and rel>.75 and 1.3<min(ww,hh) and max(ww,hh)<3.9 and max(ww,hh)/min(ww,hh)<1.25
        man=bri<0 and cro<14 and sd<16 # mancha de aceite
        t='num' if nume else 'cuad' if cuad else 'man' if man else 'obj';L.append((t,cx/E_+o[0],cy/E_+o[1],a,ww,hh))
        if t=='obj':out[l==i]=255
    return out,pint,L,te,br
if __name__=='__main__':
    for k in sys.argv[1:]:
        im,o,zo=carga(k);ob,pi,L,te,br=detecta(im,o,zo);from collections import Counter;print(k,im.shape,Counter(x[0] for x in L))
        v=im.copy();v[ob>0]=v[ob>0]//2+np.array([127,0,127],np.uint8);v[zo==0]//=3
        for t,x,y,a,w,h in L:
            if t!='obj':cv2.circle(v,(int((x-o[0])*E_),int((y-o[1])*E_)),14,(0,255,0) if t=='num' else (255,255,0) if t=='cuad' else (0,128,255),3)
        np.savez('./d_%s.npz'%k,ob=ob,pi=pi,o=o);cv2.imwrite('./d_%s.jpg'%k,v)
