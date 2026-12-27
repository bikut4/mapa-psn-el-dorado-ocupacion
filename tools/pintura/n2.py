import sys,json,os,cv2,numpy as np,concurrent.futures as cf
from baja import caja
P=1536;C=[tuple(c) for c in json.load(open('tes.json'))]
T=sorted({(i,j) for a,b in C for i in range(int(a*200//128),int((a*200+199)//128)+1) for j in range(int(b*200//128),int((b*200+199)//128)+1)})
I0=min(i for i,j in T);J0=min(j for i,j in T);NI=max(i for i,j in T)-I0+1;NJ=max(j for i,j in T)-J0+1
if __name__=='__main__':
    print(len(T),I0,J0,NI,NJ)
    M=np.lib.format.open_memmap('n2.npy','w+',np.uint8,(NJ*P,NI*P,3))
    def u(t):
        i,j=t;f=f'n2/{i}_{j}.jpg';os.path.exists(f) or caja(i*128,j*128,i*128+128,j*128+128,P,P,f)
        im=cv2.imread(f)
        if im is None:return 0
        M[(j-J0)*P:(j-J0+1)*P,(i-I0)*P:(i-I0+1)*P]=im;return 1
    with cf.ThreadPoolExecutor(12) as e:print(sum(e.map(u,T)))
