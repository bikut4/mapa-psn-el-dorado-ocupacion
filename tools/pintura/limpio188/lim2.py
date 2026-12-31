from det import *
import re
src=open(R+'tools/pintura/limpia.py').read();ns={'np':np,'cv2':cv2,'math':math,'json':json}
src=src[src.index('def a(L)'):src.index('def relleno')];exec(src,ns);AV,BRT,silueta,tunel=ns['AV'],ns['BR'],ns['silueta'],ns['tunel']
Z_=12
rad=math.pi/180
def cir(x,y,r_):return [(x+r_*math.cos(i*.4),y+r_*math.sin(i*.4)) for i in range(16)]
import geo
EX=geo.EX
def eje(m):h=m[2]*rad;return np.array(m[:2]),np.array([math.cos(h),math.sin(h)]),np.array([-math.sin(h),math.cos(h)])
def linea(m,sh,o,p,q,w,s=E_):cv2.line(m,tuple(int(v) for v in (p-o)*s),tuple(int(v) for v in (q-o)*s),255,max(1,int(w*s)))
def marcas(sh,o):
    m=np.zeros(sh,np.uint8);r=m.copy() # m: martillos viejos; r: numeros de entrada, se quedan
    for k,v in MA.items():
        p,u,n=eje(v)
        for t,_ in v[5]:linea(m,sh,o,p+u*t-n*6.2,p+u*t+n*6.2,1.5)
        if v[5]:linea(m,sh,o,p+u*(v[5][0][0]-1),p+u*(max(v[5][-1][0],v[3] or -99)+1.3),1.7)
        if v[4]:c=p+u*v[4];linea(r,sh,o,c-u*2.9,c+u*2.9,5.6)
    r[cv2.dilate(m,el(1))>0]=0
    return m,r
def restos(im,o,zo,sh,dt,k,m12):
    """pedazos sueltos de pintura que quedaron junto a lo borrado"""
    c=cv2.resize(im,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA);md=np.dstack([cv2.medianBlur(c[...,i],35) for i in range(3)]);md=cv2.resize(cv2.GaussianBlur(md,(0,0),3),(sh[1],sh[0])).astype(np.float32);d=im.astype(np.float32)-md;gr=d.mean(2);cr=np.abs(d-gr[...,None]).max(2)*1.7
    p=((gr>17)|(cr>12)).astype(np.uint8)*255;p[(zo==0)|(dt<9)]=0;p=cv2.morphologyEx(p,cv2.MORPH_OPEN,np.ones((2,2),np.uint8));j=cv2.morphologyEx(p,cv2.MORPH_CLOSE,el(1.3));n,l,st,ce=cv2.connectedComponentsWithStats(j)
    b=cv2.dilate(cv2.resize((m12>60).astype(np.uint8),(sh[1],sh[0]),interpolation=cv2.INTER_NEAREST),el(1.6));out=np.zeros(sh,np.uint8)
    q=np.bincount(l[b>0].ravel(),minlength=n)
    for i in range(1,n):
        w,h=st[i,2:4]/np.float32(E_);L=math.hypot(w,h)
        if q[i] and (L<13 or st[i,4]/36<11) and L<24:x,y,a,e=st[i,:4];g=l[y:y+e,x:x+a]==i;out[y:y+e,x:x+a][g]=255
    return cv2.dilate(out,el(.5))
def pinta(im,m12,o):
    """eje, martillos y numero de cada PSN; el eje solo donde se borro"""
    h,w=im.shape[:2];S=2
    for k,v in MA.items():
        p,u,n=eje(v);R_=62;a=((p-R_-o)*12).astype(int)
        if a[0]>w or a[1]>h or a[0]+R_*24<0 or a[1]+R_*24<0 or not v[5]:continue
        x0,y0,x1,y1=max(0,a[0]),max(0,a[1]),min(w,a[0]+R_*24),min(h,a[1]+R_*24);oo=o+np.array([x0,y0])/12;sh=((y1-y0)*S,(x1-x0)*S)
        P=lambda q:tuple(int(z) for z in (q-oo)*12*S)
        def ca(segs,ww):
            m=np.zeros(sh,np.uint8)
            for q,r in segs:cv2.line(m,P(q),P(r),255,max(1,int(round(ww*12*S))),cv2.LINE_AA)
            return cv2.resize(m,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA).astype(np.float32)/255
        st=[t for t,_ in v[5]];fin=max(st[-1]+.4,(v[3]-1) if v[3] else -99);ini=v[4]+2.3 if v[4] else -58
        l1=[(p+u*ini,p+u*fin)];l2=[(p+u*(st[0]-1),p+u*fin)];ba=[(p+u*t-n*2.3,p+u*t+n*2.3) for t in st]
        W=im[y0:y1,x0:x1].astype(np.float32);bor=(m12[y0:y1,x0:x1]>90).astype(np.float32);bor=cv2.GaussianBlur(bor,(0,0),1.5)
        def pon(m,c):
            nonlocal W;ms=(m*.9)[...,None];W=W*(1-ms)+np.array(c,np.float32)*ms
        N=(30,34,36);A=(38,150,208)
        pon(np.maximum(ca(l1,.52)*bor,ca(l2,.52)),N);pon(np.maximum(ca(l1,.2)*bor,ca(l2,.2)),A);pon(ca(ba,.62),N);pon(ca(ba,.3),A)
        if v[3]: # numero al final del eje
            c=p+u*v[3];T=40;t=np.zeros((T*2,T*3),np.uint8);x=k;(tw,th),_=cv2.getTextSize(x,cv2.FONT_HERSHEY_DUPLEX,1.6,3);cv2.putText(t,x,((T*3-tw)//2,(T*2+th)//2),cv2.FONT_HERSHEY_DUPLEX,1.6,255,4,cv2.LINE_AA)
            an,al=2.4,1.6;d=n;src=np.float32([[0,0],[T*3,0],[0,T*2]]);dst=np.float32([(c-d*an/2+u*al/2-oo)*12,(c+d*an/2+u*al/2-oo)*12,(c-d*an/2-u*al/2-oo)*12]);Q=cv2.getAffineTransform(src,dst)
            f=lambda z:cv2.warpAffine(z,Q,(x1-x0,y1-y0),flags=cv2.INTER_AREA).astype(np.float32)/255
            pon(f(np.full((T*2,T*3),255,np.uint8)),N);pon(f(t),A)
        if v[4]: # recuadro de entrada: se repinta solo si quedo danado
            c=p+u*v[4];g=4.7;T=56;q=[P(c+u*a_*g/2+n*b_*g/2) for a_,b_ in((1,1),(1,-1),(-1,-1),(-1,1))];mk=np.zeros(sh,np.uint8);cv2.fillPoly(mk,[np.array(q)],255);mk=cv2.resize(mk,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)
            if mk.any() and (m12[y0:y1,x0:x1][mk>128]>60).mean()>.03:
                x=k;t=np.zeros((T*2,T*2),np.uint8);es=2.3 if len(x)<3 else 1.45;(tw,th),_=cv2.getTextSize(x,cv2.FONT_HERSHEY_SIMPLEX,es,9);cv2.putText(t,x,((T*2-tw)//2,(T*2+th)//2),cv2.FONT_HERSHEY_SIMPLEX,es,255,9,cv2.LINE_AA)
                src=np.float32([[0,0],[T*2,0],[0,T*2]]);dst=np.float32([(c-n*g/2+u*g/2-oo)*12,(c+n*g/2+u*g/2-oo)*12,(c-n*g/2-u*g/2-oo)*12]);Q=cv2.getAffineTransform(src,dst)
                bo=np.full((T*2,T*2),255,np.uint8);bi=np.zeros((T*2,T*2),np.uint8);bi[10:-10,10:-10]=255;print('recuadro',k)
                pon(f(bo),N);pon(f(bi),(70,176,224));pon(f(t),N)
        im[y0:y1,x0:x1]=np.clip(W,0,255).astype(np.uint8)
    return im
def llena(k,extra=[],guarda=True,fuera=[],previo=None,asf=False):
    """k zona. Quita lo detectado y rehace los huecos de aviones y puentes con pedazos de piso limpio."""
    im,o,zo=carga(k);zo=cv2.max(zo,pol(im.shape[:2],o,geo.ZON.get(k,[])))
    if previo is not None:im=cv2.resize(previo[0],(im.shape[1],im.shape[0]),interpolation=cv2.INTER_AREA)
    AS=asfalto(rec(M,o[0],o[1],o[0]+im.shape[1]/E_,o[1]+im.shape[0]/E_,E_)[:im.shape[0],:im.shape[1]]);AS=AS.astype(np.uint8);AS[pol(AS.shape,o,geo.ASF.get(k,[]))>0]=1;AS[pol(AS.shape,o,geo.CON.get(k,[]))>0]=0;AS=AS>0;cla=(AS if asf else ~AS)&(zo>0)&(cv2.dilate(pol(im.shape[:2],o,TE),el(1.2))==0)
    ob,pi,L,te,br=detecta(im,o,zo,cla,asf);sh=im.shape[:2]
    osc=~cla
    dt=cv2.distanceTransform((pol(sh,o,TE)==0).astype(np.uint8),cv2.DIST_L2,5)/E_
    n,l,st,_=cv2.connectedComponentsWithStats(ob)
    for i in range(1,n):
        x,y,w,h=st[i,:4];q=l[y:y+h,x:x+w]==i;p=im[y:y+h,x:x+w][q].mean(0);lejos=dt[y:y+h,x:x+w][q].mean()>{'A':58,'F':24}.get(k,48)
        amar=p[2]>p[1]+8 and p[1]>p[0]+16
        if osc[y:y+h,x:x+w][q].mean()>.4 or (lejos and (amar or st[i,4]/36<7)) or (max(w,h)/E_>22 and st[i,4]/36/(max(w,h)/E_)<2) or (asf and (st[i,4]/36>70 or max(w,h)/E_>16)):ob[y:y+h,x:x+w][q]=0
    ob=cv2.dilate(ob,el(1.7))
    gr=np.zeros(sh,np.uint8)
    if k=='A' or k=='F' or k in 'BCD':
        for a_,b_ in AV:gr=cv2.max(gr,silueta(sh,E_,a_,b_,o,1.4))
        for q in BRT:gr=cv2.max(gr,tunel(sh,E_,q,o,8))
    if previo is not None:gr[:]=0
    if previo is None:
        for q in PU['puentes']:
            if q.get('t2'):gr=cv2.max(gr,tunel(sh,E_,[(q['r'][0]+3500,q['r'][1]+2150),(q['c'][0]+3500+(q['c'][0]-q['r'][0])*.5,q['c'][1]+2150+(q['c'][1]-q['r'][1])*.5)],o,7))
    MR,rot=marcas(sh,o);gr=cv2.max(gr,MR) if previo is None else gr
    if previo is not None and not asf:ob=cv2.max(ob,restos(im,o,zo,sh,dt,k,previo[1]))
    for q in extra:gr=cv2.max(gr,pol(sh,o,[q]))
    for q in fuera:z=pol(sh,o,[q])>0;gr[z]=0;ob[z]=0
    tb=cv2.dilate(pol(sh,o,BR),el(1));lim=cv2.max(cv2.dilate(pol(sh,o,TE),el(1.2)),tb)
    # escalera y plataforma del brazo fijo: se quedan
    ob[rot>0]=0;gr[rot>0]=0;gr[(zo==0)|(lim>0)|osc]=0;ob[(zo==0)|(lim>0)|osc]=0;ob[gr>0]=255 
    todo=cv2.max(ob,gr)
    # base de tono sin pintura ni cosas
    s=3;W,H=sh[1]//2,sh[0]//2;I3=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)
    mal=cv2.resize(cv2.max(cv2.max(cv2.max(todo,lim),cv2.dilate(pi,el(.4))),(255-zo)|(osc*255).astype(np.uint8)),(W,H),interpolation=cv2.INTER_AREA)>25
    mo=cv2.resize(cv2.max(cv2.max(todo,lim),(255-zo)|(osc*255).astype(np.uint8)),(W,H),interpolation=cv2.INTER_AREA)>25
    ok=(~mal).astype(np.float32)
    def dif(sg):
        e=max(1,int(sg*s/4));a=cv2.resize(I3*ok[...,None],(W//e,H//e),interpolation=cv2.INTER_AREA);b=cv2.resize(ok,(W//e,H//e),interpolation=cv2.INTER_AREA);g=sg*s/e
        a=cv2.GaussianBlur(a,(0,0),g);b=cv2.GaussianBlur(b,(0,0),g);return cv2.resize(a/np.maximum(b,1e-4)[...,None],(W,H)),cv2.resize(b,(W,H))
    B1,k1=dif(2);B2,k2=dif(6);B3,_=dif(22);a=np.clip(k1*2.2,0,1)[...,None];b=np.clip(k2*3,0,1)[...,None];B=B1*a+(B2*b+B3*(1-b))*(1-a)
    R3=np.clip(I3-B,-60,60)
    im12=rec(M,o[0],o[1],o[0]+sh[1]/E_,o[1]+sh[0]/E_,12) if previo is None else previo[0];h12,w12=im12.shape[:2]
    N,l,st,_=cv2.connectedComponentsWithStats(cv2.resize(todo,(W,H),interpolation=cv2.INTER_NEAREST));trozos=[]
    for i in range(1,N):
        x,y,w,h=st[i,:4]
        if st[i,4]<4:continue
        c_=24 # 8 m
        if max(w,h)<=33:trozos.append((x,y,w,h,i))
        else:
            for yy in range(y,y+h,c_):
                for xx in range(x,x+w,c_):trozos.append((xx,yy,min(c_,x+w-xx),min(c_,y+h-yy),i))
    print(k,'trozos',len(trozos),flush=True)
    G3=cv2.resize(gr,(W,H),interpolation=cv2.INTER_AREA)>40;hecho=0;malo=0
    m12=np.zeros((h12,w12),np.uint8)
    for x,y,w,h,i in trozos:
        p=6;x0,y0,x1,y1=max(0,x-p),max(0,y-p),min(W,x+w+p),min(H,y+h+p);t=np.zeros((y1-y0,x1-x0),np.uint8);t[y-y0:y-y0+h,x-x0:x-x0+w]=(l[y:y+h,x:x+w]==i)
        if not t.any():continue
        t=cv2.dilate(t,np.ones((3,3),np.uint8));gde=G3[y0:y1,x0:x1][t>0].mean()>.3;M_=mal if gde else mo
        an=(cv2.dilate(t,np.ones((9,9),np.uint8))>0)&(t==0)&~(M_[y0:y1,x0:x1])
        for rad in (75,150,320):
            X0,Y0,X1,Y1=max(0,x0-rad),max(0,y0-rad),min(W,x1+rad),min(H,y1+rad);ma=M_[Y0:Y1,X0:X1].astype(np.float32)
            f=cv2.matchTemplate(ma,t.astype(np.float32),cv2.TM_CCORR)/t.sum()
            S_=np.clip(R3[Y0:Y1,X0:X1],-45,45)
            if an.sum()>6:c=cv2.matchTemplate(S_,np.clip(R3[y0:y1,x0:x1],-45,45),cv2.TM_SQDIFF,mask=np.repeat(an[...,None].astype(np.float32),3,2))/an.sum()
            else:c=np.zeros_like(f)
            va=cv2.matchTemplate((S_**2).mean(2).astype(np.float32),t.astype(np.float32),cv2.TM_CCORR)/t.sum()
            yy,xx=np.mgrid[0:f.shape[0],0:f.shape[1]];d=np.hypot(xx+X0-x0,yy+Y0-y0)
            C=c+np.clip(f-.01,0,1)*9000+va*(1.2 if gde else .5)+d*.25
            _,_,(bx,by),_=cv2.minMaxLoc(C)[0:4] if False else (0,0,np.unravel_index(np.argmin(C),C.shape)[::-1],0)
            if f[by,bx]<.03:break
        if f[by,bx]>.25:malo+=1;continue
        dx,dy=(bx+X0-x0),(by+Y0-y0)
        a,b,c2,d2=x0*4,y0*4,min(w12,x1*4),min(h12,y1*4);sx,sy=dx*4,dy*4
        if a+sx<0 or b+sy<0 or c2+sx>w12 or d2+sy>h12:malo+=1;continue
        z=lambda A:cv2.resize(A,(c2-a,d2-b),interpolation=cv2.INTER_LINEAR)
        sr=orig[b+sy:d2+sy,a+sx:c2+sx].astype(np.float32) if False else im12[b+sy:d2+sy,a+sx:c2+sx].astype(np.float32)
        nu=z(B[y0:y1,x0:x1])+sr-z(B[y0+dy:y1+dy,x0+dx:x1+dx])
        al=cv2.GaussianBlur(z(cv2.dilate(t,np.ones((3,3),np.uint8)).astype(np.float32)),(0,0),2.5)[...,None];al[z(lim[::2,::2][:H,:W][y0:y1,x0:x1].astype(np.float32))>60]=0
        im12[b:d2,a:c2]=np.clip(im12[b:d2,a:c2]*(1-al)+nu*al,0,255).astype(np.uint8);hecho+=1
        m12[b:d2,a:c2]=np.maximum(m12[b:d2,a:c2],(al[...,0]*255).astype(np.uint8))
    print(k,hecho,malo,flush=True)
    return im12,m12,o

if __name__=='__main__':
    for k in sys.argv[1:]:
        im,m,o=llena(k,extra=EX.get(k,[]));a=(im,m)
        for v in range(2):im,m2,o=llena(k,previo=a);m=np.maximum(m,m2);a=(im,m)
        im,m2,o=llena(k,previo=a,asf=True,extra=EX.get(k,[]));m=np.maximum(m,m2)
        im=pinta(im,m,o);np.save(f'./r_{k}.npy',im);np.save(f'./m_{k}.npy',m);json.dump(list(o),open(f'./o_{k}.json','w'))
