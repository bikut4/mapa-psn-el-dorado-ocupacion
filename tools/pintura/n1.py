import sys,json,os,cv2,numpy as np,concurrent.futures as cf
from baja import caja
z=json.load(open('../../data/zona_foto.json'));z=z.get('zona',z) if isinstance(z,dict) else z
P=np.array([[a/2,b/2] for a,b in z],np.float32).reshape(-1,1,2)
T=[]
for i in range(1,23):
    for j in range(0,15):
        c=(i*256+128.,j*256+128.)
        if cv2.pointPolygonTest(P,c,True)>-182:T.append((i,j))
json.dump(T,open('n1.json','w'))
if __name__=='__main__':
    print(len(T))
    def u(t):
        f=f'n1/{t[0]}_{t[1]}.jpg'
        return 1 if os.path.exists(f) else caja(t[0]*256,t[1]*256,t[0]*256+256,t[1]*256+256,2048,2048,f)
    with cf.ThreadPoolExecutor(10) as e:print(sum(e.map(u,T)))
    M=np.zeros((15*512,23*512,3),np.uint8)
    for i,j in T:
        im=cv2.imread(f'n1/{i}_{j}.jpg')
        if im is not None:M[j*512:j*512+512,i*512:i*512+512]=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA)
    cv2.imwrite('todo.jpg',M,[1,92]);cv2.imwrite('mini.jpg',cv2.resize(M,(2208,1440),interpolation=cv2.INTER_AREA))
