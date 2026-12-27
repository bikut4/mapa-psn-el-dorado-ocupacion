import cv2,numpy as np,math,json,time
from n2 import *
S=12.;OX,OY=I0*128,J0*128
def a(L):return [tuple(((x/2.4+2830,y/2.4+1680)) for x,y in q) for q in L]
def b(L):return [tuple(((x/2+3350,y/2+1850)) for x,y in q) for q in L]
def c(L):return [tuple(((x/1.8+3350,y/1.8+2550)) for x,y in q) for q in L]
def f(L):return [tuple(((x/5+4248,(y)/5+2428-96)) for x,y in q) for q in L]
AV=a([((977,208),(905,153)),((1207,322),(1262,243)),((1053,513),(1008,580)),((1170,622),(1124,690)),((1277,688),(1229,755)),((1360,737),(1311,804)),((1430,807),(1382,877)),((1002,724),(1074,783)),((618,805),(628,727)),((727,880),(773,803)),((822,960),(890,887)),((914,1003),(983,937)),((987,1070),(1052,1003)),((478,872),(403,825)),((430,970),(362,922)),((528,1072),(458,1107)),((600,1117),(541,1180)),((675,1167),(620,1232)),((752,1233),(703,1290)),((907,1345),(855,1413)),((228,1283),(290,1210)),((385,1395),(437,1325)),((625,1567),(678,1498)),((733,1450),(812,1497))])\
+b([((555,318),(597,258)),((622,418),(700,330)),((940,622),(988,555)),((1128,815),(1178,752)),((1255,915),(1303,853)),((1482,1010),(1528,958)),((1530,1085),(1574,1030))])\
+c([((808,443),(787,530)),((1058,575),(1003,655)),((1725,1112),(1680,1175)),((1765,1200),(1820,1245)),((1730,1268),(1785,1300)),((1960,1345),(1905,1308)),((1870,1462),(1820,1423)),((1762,1525),(1762,1462)),((1607,1465),(1660,1405)),((1407,1330),(1450,1280)),((1465,1365),(1507,1313))])+f([((1045,1405),(895,1300))])
BR=a([((1050,205),(978,195)),((967,283),(915,300)),((955,365),(915,405)),((1046,437),(1038,508)),((1137,275),(1168,322)),((1362,368),(1355,455)),((1186,542),(1157,617)),((1292,618),(1264,685)),((1368,678),(1346,735)),((1442,748),(1405,795)),((1473,492),(1475,545)),((1608,598),(1609,650)),((1737,702),(1728,740)),((1870,815),(1885,860)),((1928,785),(1908,855)),((535,812),(470,855)),((470,925),(425,950)),((648,835),(650,882)),((748,905),(744,948)),((843,955),(828,1013)),((917,1030),(907,1072)),((1003,1070),(985,1133)),((1074,1150),(1073,1192)),((518,995),(515,1065)),((577,1035),(583,1112)),((658,1098),(660,1165)),((738,1160),(737,1228)),((818,1218),(806,1265)),((905,1288),(893,1340)),((973,1345),(968,1388))])\
+b([((648,432),(655,470)),((757,475),(748,535)),((845,575),(838,605)),((948,625),(938,682)),((1043,718),(1033,750)),((1140,805),(1190,865)),((1238,828),(1212,862)),((1265,915),(1305,955)),((1372,935),(1325,958))])\
+b([((662,322),(682,352)),((620,322),(632,372))])+c([((1722,1255),(1738,1272))])+f([((530,845),(605,875),(615,845)),((430,995),(480,1025),(490,1000)),((310,1150),(365,1190)),((200,1270),(215,1330),(250,1350)),((1335,1022),(1380,1050)),((1270,1190),(1215,1165),(1205,1195)),((1150,1365),(1095,1335),(1085,1355)),((1025,1530),(980,1495),(965,1510)),((905,1690),(865,1660))])
def silueta(shape,s,n,t,o,g):
    """mascara: silueta con holgura g (m) ; n,t = nariz y cola en metros; o = origen de la ventana"""
    m=np.zeros(shape,np.uint8);n=np.array(n);t=np.array(t);L=np.hypot(*(t-n));u=(t-n)/L;v=np.array([-u[1],u[0]])
    w=L*(.98 if L>50 else .97);
    def P(fr,la):return ((n+u*L*fr+v*w/2*la-o)*s)
    def po(q):cv2.fillPoly(m,[np.array([P(*k) for k in q],np.int32)],255)
    po([(-.02,-.05),(.02,-.11),(.9,-.11),(1.03,-.05),(1.03,.05),(.9,.11),(.02,.11),(-.02,.05)])
    for z in(1,-1):
        po([(.30,.08*z),(.55,1.04*z),(.80,1.1*z),(.68,.08*z)]);po([(.82,.05*z),(.95,.42*z),(1.05,.42*z),(1.0,.05*z)]);po([(.27,.22*z),(.27,.44*z),(.5,.44*z),(.5,.22*z)])
    k=int(g*s)*2+1;return cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k))) if g>0 else m
def tunel(shape,s,q,o,w):
    m=np.zeros(shape,np.uint8);p=[((np.array(k)-o)*s).astype(int) for k in q]
    for i in range(len(p)-1):cv2.line(m,tuple(map(int,p[i])),tuple(map(int,p[i+1])),255,int(w*s))
    for k in(p[0],p[-1]):cv2.circle(m,tuple(map(int,k)),int(4.8*s),255,-1)
    return m
def relleno(W,m,mal,s,dirs):
    """W ventana; m mascara a llenar; mal = lo que no sirve de muestra"""
    e=6;w=cv2.resize(W,None,fx=1/e,fy=1/e,interpolation=cv2.INTER_AREA);se=s/e
    mm=cv2.resize(m,(w.shape[1],w.shape[0]),interpolation=cv2.INTER_AREA)>8;ml=cv2.resize(mal,(w.shape[1],w.shape[0]),interpolation=cv2.INTER_AREA)>8
    f=w.astype(np.float32);ok=(~ml).astype(np.float32)
    # tono de base sin rayas: mediana fuerte y difusion hacia adentro
    def dif(F,sg):
        k=cv2.GaussianBlur(ok,(0,0),sg);return cv2.GaussianBlur(F*ok[...,None],(0,0),sg)/np.maximum(k,1e-4)[...,None],k
    B,k1=dif(f,2.0*se);B2,k2=dif(f,7*se);B3,_=dif(f,25*se);z=np.clip(k1*3,0,1)[...,None];z2=np.clip(k2*4,0,1)[...,None];B=B*z+(B2*z2+B3*(1-z2))*(1-z)
    R=f-B;hs=cv2.cvtColor(w,cv2.COLOR_BGR2HSV);col=np.abs(R).max(2)
    best=None;H,WW=mm.shape;ys,xs=np.nonzero(mm);
    for dx,dy in dirs:
        X=xs+int(dx*se);Y=ys+int(dy*se)
        if X.min()<0 or Y.min()<0 or X.max()>=WW or Y.max()>=H:continue
        b_=ml[Y,X].mean();c=np.minimum(col[Y,X],60).mean()+b_*220
        if best is None or c<best[0]:best=(c,dx,dy,b_)
    c,dx,dy,b_=best
    BB=cv2.resize(B,(W.shape[1],W.shape[0]),interpolation=cv2.INTER_CUBIC)
    T=np.float32([[1,0,-dx*s],[0,1,-dy*s]]);G=lambda A:cv2.warpAffine(A,T,(W.shape[1],W.shape[0]),borderMode=cv2.BORDER_REFLECT)
    res=G(W.astype(np.float32)-BB);gm=G(mal)>0;res[gm]*=0;res=np.clip(res,-38,38)
    N=BB+res;al=cv2.GaussianBlur(cv2.dilate(m,np.ones((7,7),np.uint8)),(0,0),4).astype(np.float32)[...,None]/255
    return np.clip(W*(1-al)+N*al,0,255).astype(np.uint8),best
def zona(M,s,o0,R,marcos,fn,mal_fn,dirs):
    c=np.mean([p for q in marcos for p in q],0);o=np.round((c-R-o0)*s)/s+o0;i0,j0=[int(round(v)) for v in (o-o0)*s];n=int(2*R*s);H,W_=M.shape[:2]
    px=[max(0,-i0),max(0,-j0),max(0,i0+n-W_),max(0,j0+n-H)]
    W=np.zeros((n,n,3),np.uint8);W[px[1]:n-px[3],px[0]:n-px[2]]=M[max(j0,0):j0+n-px[3],max(i0,0):i0+n-px[2]]
    m=fn((n,n),o);mal=np.maximum(mal_fn((n,n),o),m);mal[(W.max(2)<3)]=255
    r,b=relleno(W,m,mal,s,dirs);M[max(j0,0):j0+n-px[3],max(i0,0):i0+n-px[2]]=r[px[1]:n-px[3],px[0]:n-px[2]];return b
def techos(shape,s,o):
    m=np.zeros(shape,np.uint8)
    for q in TE:cv2.fillPoly(m,[((np.array(q)-o)*s).astype(np.int32)],255)
    return m
EN=json.load(open('../../data/entorno.json'));U=EN['U']
TE=[[(x+3500,z+2150) for x,z in p] for p in [EN['t1'],EN['t2']]+[b_[0] for b_ in EN['brazos']]]+[[(e[6][k]*U+3500,e[6][k+1]*U+2150) for k in range(0,len(e[6]),2)] for e in EN['edi'][:EN['nz']]]
def hol(n,t):return 1.0
DIR=[(r*math.cos(a_),r*math.sin(a_)) for r in range(6,64,3) for a_ in np.linspace(0,2*math.pi,int(r*1.2)+6,endpoint=False)]
def dirs_eje(u):
    return [(u[0]*r,u[1]*r) for r in list(range(-90,-20,2))+list(range(20,90,2))]
if __name__=='__main__':
    import shutil;shutil.copy("n2.npy","n2l.npy");M=np.load("n2l.npy",mmap_mode='r+');o0=np.array([OX,OY],float);t=time.time()
    todos=lambda sh,o,s=S:np.maximum(np.maximum.reduce([silueta(sh,s,n,q,o,1.2) for n,q in AV if np.hypot(*(np.array(n)-o))<400]+[np.zeros(sh,np.uint8)]),np.maximum(techos(sh,s,o),np.maximum.reduce([tunel(sh,s,q,o,6) for q in BR if np.hypot(*(np.array(q[0])-o))<400]+[np.zeros(sh,np.uint8)])))
    for k,(n,q) in enumerate(AV):
        n_,q_=np.array(n),np.array(q);print('av',k,zona(M,S,o0,62,[(n,q)],lambda sh,o:silueta(sh,S,n,q,o,hol(n,q)),todos,DIR),flush=True)
    for k,q in enumerate(BR):print('br',k,zona(M,S,o0,45,[q],lambda sh,o:cv2.bitwise_and(tunel(sh,S,q,o,6.4),255-techos(sh,S,o)),todos,DIR),flush=True)
    print(time.time()-t)
