import cv2,numpy as np,json,math,os,sys
from multiprocessing import Pool
from limpia import *
from n1 import T as T1
MZ=[1.62086,1.20975,-1.20975,1.62086,5271.970,4448.164]
pt=lambda x,y:((MZ[0]*x-MZ[2]*y+MZ[4])/2,(MZ[1]*x-MZ[3]*y+MZ[5])/2)
PISO=[pt(*p) for p in [[1326,860.5],[1395,860.5],[1395,878.5],[1503,881.5],[1524,881.5],[1524,861.5],[1514,861.5],[1514,812],[1511.3,812],[1511.3,727],[1504.7,727],[1504.7,664],[1391,664],[1391,625],[1343,625],[1326,641]]]
K=[(x/2+3350,y/2+1850) for x,y in [(1712,1070),(1795,985),(1890,1030),(1905,1020),(2000,1080)]]+[(x/5+4248,y/5+2332) for x,y in [(560,480),(720,520),(610,690),(520,785),(130,1310)]]
def alfa(im,x0,y0,s):
    h,w=im.shape[:2];a=np.full((h,w),255,np.uint8)
    for q in(PISO,K):cv2.fillPoly(a,[np.array([((x-x0)*s,(y-y0)*s) for x,y in q],np.int32)],0)
    b=(im.min(2)>=252).astype(np.uint8);b=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((max(3,int(16*s)),)*2,np.uint8)) if b.mean()>.01 else b*0
    a[cv2.dilate(b,np.ones((5,5),np.uint8))>0]=0
    if a.min()==0:a=cv2.GaussianBlur(a,(0,0),max(.8,.5*s))
    return a
D='../../simulacion/piso'
def guarda(im,a,f,q):
    if a.max()==0:return 0
    cv2.imwrite(f,np.dstack([im,a]) if a.min()<255 else im,[cv2.IMWRITE_WEBP_QUALITY,q]);return os.path.getsize(f)
def n2t(t):
    M=np.load('n2l.npy',mmap_mode='r');i,j=t;q=[]
    im=np.array(M[(j-J0)*P:(j-J0+1)*P,(i-I0)*P:(i-I0+1)*P])
    for a in(0,1):
        for b in(0,1):
            w=im[b*768:b*768+768,a*768:a*768+768];x,y=i*2+a,j*2+b
            z=guarda(w,alfa(w,x*64,y*64,12),f'{D}/b{x}_{y}.webp',56)
            if z:q.append((x,y,z))
    return q
def n1t(t):
    i,j=t;im=N1[j*1024:j*1024+1024,i*1024:i*1024+1024];return (i,j,guarda(im,alfa(im,i*256,j*256,4),f'{D}/a{i}_{j}.webp',58))
def lee1(t):return t,cv2.resize(cv2.imread(f'n1/{t[0]}_{t[1]}.jpg'),(1024,1024),interpolation=cv2.INTER_AREA)
TX=[(850,287),(995,396),(686,563),(800,649)]
if __name__=='__main__':
    os.makedirs(D,exist_ok=True)
    N1=np.zeros((15*1024,23*1024,3),np.uint8)
    with Pool(4) as p:
        for t,im in p.imap(lee1,T1):N1[t[1]*1024:(t[1]+1)*1024,t[0]*1024:(t[0]+1)*1024]=im
    # aviones que iban rodando
    o0=np.zeros(2);TP=[((180,182),(325,285)),((628,155),(800,268)),((1140,177),(1280,270)),((1573,137),(1780,290))]
    for k,((n,q),(cx,cy)) in enumerate(zip(TP,TX)):
        f=lambda p:((p[0]-480*k-240)/4.8+cx*2.944,(p[1]-240)/4.8+cy*2.944);n,q=f(n),f(q);u=(np.array(q)-n);u/=np.hypot(*u)
        if k==1:
            v=np.array([-u[1],u[0]])
        print(zona(N1,4.,o0,110,[(n,q)],lambda sh,o:silueta(sh,4.,n,q,o,1.6),lambda sh,o:silueta(sh,4.,n,q,o,1.6),dirs_eje(u)))
    M=np.load('n2l.npy',mmap_mode='r')
    for i,j in T:N1[j*512:j*512+512,i*512:i*512+512]=cv2.resize(M[(j-J0)*P:(j-J0+1)*P,(i-I0)*P:(i-I0+1)*P],(512,512),interpolation=cv2.INTER_AREA)
    cv2.setNumThreads(1)
    with Pool(4) as p:a=[x for x in p.map(n1t,T1) if x[2]];b=[x for r in p.map(n2t,T) for x in r]
    print(len(a),sum(x[2] for x in a)/1e6,len(b),sum(x[2] for x in b)/1e6)
    w=N1[:,1024:];g=cv2.resize(w,(2816,1920),interpolation=cv2.INTER_AREA);al=alfa(g,256,0,.5);z=np.zeros((15*4,22*4),np.uint8)
    for i,j in T1:z[j*4:j*4+4,i*4-4:i*4]=255
    al=np.minimum(al,cv2.resize(z,(2816,1920),interpolation=cv2.INTER_NEAREST));g[al==0]=(60,70,70)
    print(guarda(g,al,'n0.webp',62)/1e6)
    json.dump({'a':[[x,y] for x,y,_ in a],'b':[[x,y] for x,y,_ in b]},open('ind.json','w'))
