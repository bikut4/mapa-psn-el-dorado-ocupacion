# -*- coding: utf-8 -*-
"""v171: borra de la foto del piso los aviones que quedaban impresos fuera de las plataformas de la operación (policía, zona militar y hangares).
Trabaja sobre los cuadros ya publicados de simulacion/piso/ y sobre la vista general (`n0` de data/foto_piso.json). Ya se corrió; repetirla no daña nada, pero
baja un poco la calidad de esos cuadros. Va después de hangares_piso.py:  python3 tools/pintura/resto_piso.py [carpeta con los cuadros originales y foto_piso.json]
Cada avión = nariz, cola y las dos puntas de las alas, leídas a mano sobre la foto (puntos de una ventana con origen `o` y `s` puntos por metro)."""
import base64,cv2,json,math,os,sys,numpy as np
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'
src=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R+'simulacion/piso/'
D=json.load(open(src+'foto_piso.json' if len(sys.argv)>1 else R+'data/foto_piso.json'))
def tapa(M,s,o0,a,dirs):
    """Copia sobre el avión un pedazo real de la misma plataforma: el que mejor empata con el borde. El tono solo se corrige un poco, así no se riega el verde del pasto."""
    R_=a[2]/2+75;x0,y0=[max(0,int(v)) for v in (a[0]-R_-o0)*s];x1,y1=[int(v) for v in (a[0]+R_-o0)*s];W=M[y0:y1,x0:x1];o=o0+np.array([x0,y0])/s;sh=W.shape[:2]
    m=sil(sh,s,a,o,.9);mal=np.maximum(todos(sh,s,o),m);mal[W.max(2)<3]=255
    e=max(1,int(s/2));z=lambda A:cv2.resize(A,(sh[1]//e,sh[0]//e),interpolation=cv2.INTER_AREA);se=s/e
    w=z(W).astype(np.float32);ve=(w[...,1]>w[...,2]+3)&(w[...,1]>w[...,0]+14);mm=z(m)>8;ml=z(mal)>8;an=(cv2.dilate(mm.astype(np.uint8),np.ones((int(5*se)|1,)*2,np.uint8))>0)&~ml
    ys,xs=np.nonzero(mm);ya,xa=np.nonzero(an);H,L=mm.shape;best=None;wb=cv2.GaussianBlur(w,(0,0),1.2);pv=0 if ve[ya,xa].mean()>.3 else 80
    for dx,dy in dirs:
        ix,iy=int(round(dx*se)),int(round(dy*se));X,Y=xs+ix,ys+iy
        if X.min()<0 or Y.min()<0 or X.max()>=L or Y.max()>=H:continue
        f=ml[Y,X].mean()
        if f>.08:continue
        Xa,Ya=np.clip(xa+ix,0,L-1),np.clip(ya+iy,0,H-1);c=np.minimum(np.abs(wb[ya,xa]-wb[Ya,Xa]).max(1),45).mean()+f*150+ve[Y,X].mean()*pv+np.hypot(dx,dy)*.02+w[Y,X].reshape(-1,3).std(0).mean()*.25
        if best is None or c<best[0]:best=(c,dx,dy)
    if best is None:print('sin muestra',a[0]);return
    c,dx,dy=best;T=np.float32([[1,0,-round(dx*s)],[0,1,-round(dy*s)]]);G=lambda A:cv2.warpAffine(A,T,(sh[1],sh[0]),borderMode=cv2.BORDER_REFLECT)
    def tono(A,q):
        k=(q==0).astype(np.float32);d=lambda B,g:cv2.resize(cv2.GaussianBlur(cv2.resize(B,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA),(0,0),g*s/8),(sh[1],sh[0]))
        return d(A*k[...,None],5)/np.maximum(d(k,5),1e-3)[...,None]
    N=G(W).astype(np.float32);qn=np.maximum(G(mal),0);dif=np.clip(tono(W.astype(np.float32),mal)-tono(N,qn),-16,16);dif=dif.mean(2,keepdims=True)*.8+dif*.2
    al=cv2.GaussianBlur(cv2.dilate(m,np.ones((5,5),np.uint8)),(0,0),2.5).astype(np.float32)[...,None]/255
    M[y0:y1,x0:x1]=np.clip(W*(1-al)+(N+dif)*al,0,255).astype(np.uint8)
V=[((1960,1300),7,[ # policía
 ((940,270),(820,165),(940,158),(838,288)),((830,298),(740,225),(825,222),(760,310)),((997,325),(963,235),(1045,258),(920,312)),((1130,382),(1205,305),(1105,265),(1240,405)),
 ((858,285),(910,368),(922,283),(825,335)),((822,415),(700,310),(818,305),(716,438)),((908,440),(828,358),(912,365),(835,443)),((742,577),(600,475),(737,455),(625,605)),
 ((580,605),(505,550),(585,540),(518,628)),((520,717),(422,645),(513,642),(448,730)),((430,832),(333,762),(427,757),(358,848)),((1435,908),(1508,815),(1415,835),(1510,910)),
 ((1560,1002),(1614,930),(1533,938),(1622,1012)),((1795,880),(1722,812),(1805,805),(1733,903)),((1017,1012),(945,1100),(940,1013),(1030,1085)),((1080,1075),(1003,1165),(1000,1075),(1085,1150)),
 ((1172,1065),(1095,1150),(1093,1065),(1180,1142)),((1138,1160),(1075,1232),(1063,1150),(1150,1222)),((660,1080),(648,1195),(590,1130),(715,1140)),((740,1118),(712,1225),(672,1150),(787,1180))]),
 ((2580,1090),5,[((343,850),(212,755),(305,718),(203,862)),((555,958),(650,1035),(645,967),(588,1045)),((768,1122),(878,1205),(862,1115),(788,1215)),((1540,1165),(1360,1030),(1490,982),(1352,1170)),
 ((1735,1222),(1772,1380),(1840,1300),(1675,1340)),((1700,1246),(1730,1250)),((322,608),(376,655)),((357,602),(357,665)),((335,650),(388,630)),((530,362),(588,396)),((575,360),(560,400))]),
 ((2720,1380),5.2,[((482,252),(405,195),(466,190),(405,262)),((575,290),(508,385),(488,290),(590,375)),((722,430),(668,385),(715,383),(674,428)),((697,1025),(560,930),(665,890),(558,1033)),
 ((540,1158),(447,1072),(547,1070),(455,1163)),((990,1115),(1105,1205),(1108,1072),(970,1230)),((840,1293),(955,1385),(957,1255),(822,1415)),((430,1340),(312,1250),(443,1217),(315,1383)),((278,1535),(165,1440),(295,1415),(162,1577))]),
 ((2570,1540),5,[((1325,725),(1445,830),(1452,727),(1340,860)),((1300,762),(1325,745)),((580,772),(632,690),(550,702),(648,778)),((292,965),(338,1003)),((268,1020),(325,942)),((770,1000),(690,1095),(662,970),(808,1105)),((805,1070),(852,1003),(803,1022),(855,1038)),
 ((838,1105),(770,1200),(755,1120),(848,1188)),((825,1140),(866,1130)),((850,655),(850,720)),((828,670),(875,705)),((828,705),(875,665))]),
 ((2350,840),4.8,[((380,288),(346,337),(340,285),(398,330)),((245,285),(160,208),(248,203),(165,310)),((92,268),(150,243)),((70,205),(97,262)),((138,228),(152,262))]),
 ((5250,3060),4.8,[((292,318),(284,246),(265,285),(320,272)),((315,338),(368,242)),((350,235),(388,262)),((272,368),(294,342)),((315,235),(335,265)),((46,320),(64,280))]),
 ((5060,3170),4.8,[((277,200),(318,214),(297,190),(290,235)),((305,200),(312,226))]),
 ((2900,1130),4.8,[((176,198),(192,258))]),((4650,2580),4.8,[((30,190),(55,168)),((34,170),(50,192))])]
def capsulas(q):
    if len(q)==2:return [(q[0],q[1],2.2)]
    n,c,a,b=q;L=np.hypot(*(n-c));E=np.hypot(*(a-b));u=(n-c)/L;m=(a+b)/2;v=(a-b)/E
    r=c+u*max(0,np.dot(m-c,u))+u*(.13*L if L>28 and E<1.1*L else 0)      # donde nacen las alas (en flecha, más adelante)
    w=max(2.4,L*.13);k=E*.19;A=L*.24 if L>28 and E>1.1*L else max(2.,L*(.17 if L>40 else .13))
    return [(n,c,w),(a,r,A),(b,r,A),(c+v*k+u*.02*L,c-v*k+u*.02*L,max(2.,L*.13)),(r+v*E*.17+u*L*.06,r+v*E*.17-u*L*.06,2.4),(r-v*E*.17+u*L*.06,r-v*E*.17-u*L*.06,2.4)]
AV=[]
for o,s,L in V:
    for q in L:
        q=[np.array(o,float)+np.array(p,float)/s for p in q];AV.append((np.mean(q,0),capsulas(q),max(np.hypot(*(a-b)) for a in q for b in q)))
def sil(sh,s,a,o,hol):
    m=np.zeros(sh,np.uint8)
    for p,q,w in a[1]:cv2.line(m,[int(round(v)) for v in (p-o)*s],[int(round(v)) for v in (q-o)*s],255,max(1,int((w+2*hol)*s)))
    return m
def todos(sh,s,o):
    m=np.zeros(sh,np.uint8)
    for a in AV:
        if np.hypot(*(a[0]-o))<350:m|=sil(sh,s,a,o,1.2)
    return m
DIR=[(r*math.cos(a),r*math.sin(a)) for r in range(5,72,2) for a in np.linspace(0,2*math.pi,int(r*1.2)+6,endpoint=False)]
def corre(k,l,n,avs):
    C={(i,j) for a in avs for i,j in map(tuple,D[k]) if (i+1)*l>a[0][0]-150 and i*l<a[0][0]+150 and (j+1)*l>a[0][1]-150 and j*l<a[0][1]+150}
    if not C:return
    I=min(i for i,_ in C);J=min(j for _,j in C);M=np.zeros(((max(j for _,j in C)-J+1)*n,(max(i for i,_ in C)-I+1)*n,3),np.uint8);O={}
    for i,j in C:im=cv2.imread(src+'%s%d_%d.webp'%(k,i,j),-1);O[i,j]=im;M[(j-J)*n:(j-J+1)*n,(i-I)*n:(i-I+1)*n]=im[...,:3]
    M0=M.copy();o0=np.array([I*l,J*l],float);s=n/l
    for a in avs:tapa(M,s,o0,a,DIR)
    c=0
    for (i,j),im in O.items():
        q=np.s_[(j-J)*n:(j-J+1)*n,(i-I)*n:(i-I+1)*n]
        if (M[q]==M0[q]).all():continue
        c+=1;cv2.imwrite(R+'simulacion/piso/%s%d_%d.webp'%(k,i,j),np.dstack([M[q],im[...,3]]) if im.shape[2]==4 else M[q],[cv2.IMWRITE_WEBP_QUALITY,74])
    print(k,len(avs),'aviones,',c,'cuadros')
G=[]
for a in AV:
    c=[q for q in G if any(np.hypot(*(a[0]-b[0]))<350 for b in q)];ids={id(q) for q in c};G=[q for q in G if id(q) not in ids]+[sum(c,[])+[a]]
for q in G:corre('a',256,1024,q)
B={tuple(x) for x in D['b']};L=[a for a in AV if (int(a[0][0]//64),int(a[0][1]//64)) in B]
if L:corre('b',64,768,L)
n0=cv2.imdecode(np.frombuffer(base64.b64decode(D['n0']),np.uint8),-1);W=n0[...,:3].copy();CA={}
for a in AV:  # la vista general (2 m por punto) copia el cuadro `a` ya limpio
    h=60;x0,y0=[int(v) for v in ((a[0]-h-[256,0])/2)];o=np.array([x0*2+256,y0*2]);m=sil((h,h),.5,a,o,2)
    for y,x in zip(*np.nonzero(m)):
        X,Y=(x+x0)*2+256,(y+y0)*2;f=R+'simulacion/piso/a%d_%d.webp'%(X//256,Y//256)
        if f not in CA:CA[f]=cv2.imread(f)
        if CA[f] is not None:W[y+y0,x+x0]=CA[f][(Y%256)*4:(Y%256)*4+8,(X%256)*4:(X%256)*4+8].mean((0,1))
n0[...,:3]=W;D['n0']=base64.b64encode(cv2.imencode('.webp',n0,[cv2.IMWRITE_WEBP_QUALITY,68])[1].tobytes()).decode()
json.dump(D,open(R+'data/foto_piso.json','w'),separators=(',',':'))
