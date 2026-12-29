# -*- coding: utf-8 -*-
"""v167: borra de la foto del piso los aviones que tools/hangares.py puso en 3D (`av` de data/hangares.json), para que no se vean dos veces.
Trabaja sobre los cuadros ya publicados de simulacion/piso/. Se corre una vez, después de sale.py:
  python3 tools/pintura/hangares_piso.py [carpeta con los cuadros originales y foto_piso.json]"""
import ast,base64,cv2,json,math,os,sys,numpy as np
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'
src=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R+'simulacion/piso/'
fp=src+'foto_piso.json' if len(sys.argv)>1 else R+'data/foto_piso.json'
# `silueta`, `relleno` y `zona` son los de limpia.py; no se importa entero porque pide la foto a 8 cm (n2.npy)
t=open(R+'tools/pintura/limpia.py',encoding='utf-8').read();g={'np':np,'cv2':cv2,'math':math}
for f in ast.parse(t).body:
    if isinstance(f,ast.FunctionDef) and f.name in('silueta','relleno','zona'):exec(ast.get_source_segment(t,f),g)
D=json.load(open(fp));H=json.load(open(R+'data/hangares.json'))
AV=[(a[0],(a[1]+3500,a[2]+2150),(a[3]+3500,a[4]+2150)) for a in H['av']];HG=[[(x+3500,z+2150) for x,z in h['p']] for h in H['h']]
AV+=[('AT4', (4742.1, 2776.1), (4731.3, 2796.2)), ('BE1', (2187.0, 761.7), (2181.6, 769.6)), ('BE1', (2170.0, 819.5), (2176.6, 810.1))] +[('319',(5021.3,3002.5),(4992.,2983.8))]  # tres iban rodando y uno está dentro de un hangar con la cola afuera: se borran y no van en 3D
RECTA={'BE1':1.0,'C90':1.42,'AT4':1.09,'AT6':1.0,'CN1':1.05}  # ala recta: envergadura / largo
def sil(sh,s,a,o,hol):
    k,n,t=a
    if k not in RECTA:return g['silueta'](sh,s,n,t,o,hol)
    m=np.zeros(sh,np.uint8);n,t=np.array(n),np.array(t);L=np.hypot(*(t-n));u=(t-n)/L;v=np.array([-u[1],u[0]]);w=L*RECTA[k]/2
    for q in ([(-.02,-.06),(1.04,-.06),(1.04,.06),(-.02,.06)],[(.30,-1),(.58,-1),(.58,1),(.30,1)],[(.22,-.42),(.6,-.42),(.6,.42),(.22,.42)],[(.84,-.40),(1.06,-.40),(1.06,.40),(.84,.40)]):
        cv2.fillPoly(m,[np.array([(n+u*L*f+v*(w*l if abs(l)>.1 else L*l)-o)*s for f,l in q],np.int32)],255)
    e=int(hol*s)*2+1;return cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(e,e)))
def todos(sh,s,o):
    m=np.zeros(sh,np.uint8)
    for a in AV:
        if np.hypot(*(np.array(a[1])-o))<300:m|=sil(sh,s,a,o,2.2)
    for q in HG:cv2.fillPoly(m,[((np.array(q)-o)*s).astype(np.int32)],255)
    return m
DIR=[(r*math.cos(a),r*math.sin(a)) for r in range(6,56,3) for a in np.linspace(0,2*math.pi,int(r*1.2)+6,endpoint=False)]
def corre(k,l,n,avs):
    """k = a / b; l = metros por cuadro; n = puntos por cuadro"""
    C={(i,j) for a in avs for i,j in map(tuple,D[k]) if (i+1)*l>min(a[1][0],a[2][0])-70 and i*l<max(a[1][0],a[2][0])+70 and (j+1)*l>min(a[1][1],a[2][1])-70 and j*l<max(a[1][1],a[2][1])+70}
    if not C:return
    I=min(i for i,_ in C);J=min(j for _,j in C);M=np.zeros(((max(j for _,j in C)-J+1)*n,(max(i for i,_ in C)-I+1)*n,3),np.uint8);O={}
    for i,j in C:im=cv2.imread(src+'%s%d_%d.webp'%(k,i,j),-1);O[i,j]=im;M[(j-J)*n:(j-J+1)*n,(i-I)*n:(i-I+1)*n]=im[...,:3]
    M0=M.copy();o0=np.array([I*l,J*l],float);s=n/l
    for a in avs:g['zona'](M,s,o0,min(60,np.hypot(a[1][0]-a[2][0],a[1][1]-a[2][1])/2+24),[a[1:]],lambda sh,o:sil(sh,s,a,o,1.5),lambda sh,o:todos(sh,s,o),DIR)
    c=0
    for (i,j),im in O.items():
        q=np.s_[(j-J)*n:(j-J+1)*n,(i-I)*n:(i-I+1)*n]
        if (M[q]==M0[q]).all():continue
        c+=1;cv2.imwrite(R+'simulacion/piso/%s%d_%d.webp'%(k,i,j),np.dstack([M[q],im[...,3]]) if im.shape[2]==4 else M[q],[cv2.IMWRITE_WEBP_QUALITY,70])
    print(k,len(avs),'aviones,',c,'cuadros')
def grupos(L):
    G=[]
    for a in L:
        c=[q for q in G if any(np.hypot(a[1][0]-b[1][0],a[1][1]-b[1][1])<350 for b in q)];G=[q for q in G if q not in c]+[sum(c,[])+[a]]
    return G
for q in grupos(AV):corre('a',256,1024,q)
B={tuple(x) for x in D['b']}
corre('b',64,768,[a for a in AV if (int((a[1][0]+a[2][0])/2//64),int((a[1][1]+a[2][1])/2//64)) in B])
n0=cv2.imdecode(np.frombuffer(base64.b64decode(D['n0']),np.uint8),-1);W=n0[...,:3].copy()
# a 2 m por punto basta con copiar el cuadro `a` ya limpio
for a in AV:
    c=((np.array(a[1])+a[2])/2);x0,y0=[int(v) for v in ((c-34-[256,0])/2)];h=34;o=np.array([x0*2+256,y0*2]);m=sil((h,h),.5,a,o,2.5)
    for y,x in zip(*np.nonzero(m)):
        X,Y=(x+x0)*2+256,(y+y0)*2;i,j=X//256,Y//256;f=R+'simulacion/piso/a%d_%d.webp'%(i,j);im=CA[f] if f in globals().setdefault('CA',{}) else CA.setdefault(f,cv2.imread(f))
        if im is not None:W[y+y0,x+x0]=im[(Y%256)*4:(Y%256)*4+8,(X%256)*4:(X%256)*4+8].mean((0,1))
n0[...,:3]=W;D['n0']=base64.b64encode(cv2.imencode('.webp',n0,[cv2.IMWRITE_WEBP_QUALITY,66])[1].tobytes()).decode()
json.dump(D,open(R+'data/foto_piso.json','w'),separators=(',',':'))
