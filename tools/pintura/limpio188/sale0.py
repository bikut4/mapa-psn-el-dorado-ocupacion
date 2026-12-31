"""pasa lo limpiado a los cuadros b (8 cm), a (25 cm) y n0"""
import sys;from m import *
import base64
from concurrent.futures import ProcessPoolExecutor as PX
P=R+'simulacion/piso/';S='./sale/';os.makedirs(S,exist_ok=True)
Mo=np.load('b.npy',mmap_mode='r')
def une():
    N=np.lib.format.open_memmap('n.npy','w+',np.uint8,Mo.shape);K=np.lib.format.open_memmap('k.npy','w+',np.uint8,Mo.shape[:2]);N[:]=Mo;K[:]=0
    for k in ('A2','F','B','D','C'):
        im=np.load(f'r_{k}.npy',mmap_mode='r');m=np.load(f'm_{k}.npy',mmap_mode='r');o=json.load(open(f'o_{k}.json'));x=int((o[0]-OX)*12);y=int((o[1]-OY)*12);X=max(0,-x);Y=max(0,-y);h=min(im.shape[0],K.shape[0]-y);w=min(im.shape[1],K.shape[1]-x)
        for yy in range(Y,h,1024):
            s=slice(yy,min(h,yy+1024));d=slice(y+yy,y+min(h,yy+1024));xs_=slice(x+X,x+w);a=np.array(im[s,X:w]);b=np.array(N[d,xs_]);c=(np.abs(a.astype(np.int16)-Mo[d,xs_]).max(2)>0)&((K[d,xs_]==0)|(k=='C'))
            b[c]=a[c];N[d,xs_]=b;kk=K[d,xs_];kk[c]=255;K[d,xs_]=kk
def uno(q):
    a,b=q;K=np.load('k.npy',mmap_mode='r');N=np.load('n.npy',mmap_mode='r');s=np.s_[(b-J0)*768:(b-J0+1)*768,(a-I0)*768:(a-I0+1)*768]
    if not K[s].any():return 0
    from PIL import Image
    o=Image.open(f'{P}b{a}_{b}.webp');im=Image.fromarray(np.array(N[s])[...,::-1])
    if o.mode=='RGBA':im.putalpha(o.getchannel('A'))
    im.save(f'{S}b{a}_{b}.webp',quality=56,method=6);return 1
def dos(q):
    from PIL import Image
    a,b=q;K=np.load('k.npy',mmap_mode='r');N=np.load('n.npy',mmap_mode='r');o=Image.open(f'{P}a{a}_{b}.webp');A=np.array(o);c=0;e=A.shape[0]//256
    for j in range(4):
        for i in range(4):
            x,y=a*4+i-I0,b*4+j-J0
            if not(0<=x<NI and 0<=y<NJ):continue
            s=np.s_[y*768:(y+1)*768,x*768:(x+1)*768];k=np.array(K[s])
            if not k.any():continue
            t=64*e;n=cv2.resize(np.array(N[s]),(t,t),interpolation=cv2.INTER_AREA)[...,::-1];m=cv2.resize(k,(t,t),interpolation=cv2.INTER_AREA).astype(np.float32)[...,None]/255;m=np.clip(m*3,0,1)
            v=A[j*t:(j+1)*t,i*t:(i+1)*t,:3];v[:]=(v*(1-m)+n*m).astype(np.uint8);c=1
    if c:Image.fromarray(A).save(f'{S}a{a}_{b}.webp',quality=58,method=6)
    return c
if __name__=='__main__':
    from PIL import Image;import io
    J=json.load(open(R+'data/foto_piso.json'))
    if 0:
     with PX(4) as p:print('b',sum(p.map(uno,[tuple(x) for x in J['b']],chunksize=8)),'a',sum(p.map(dos,[tuple(x) for x in J['a']])))
    s=J['n0'];pre,s2=(s.split(',',1)+[''])[:2] if s.startswith('data:') else ('',s);o=Image.open(io.BytesIO(base64.b64decode(s2 or s)));A=np.array(o.convert('RGBA'))[...,:3].copy();AL=o.convert('RGBA').getchannel('A');print(o.size,o.mode,len(s))
    K=cv2.resize(np.load('k.npy',mmap_mode='r')[:],(NI*32,NJ*32),interpolation=cv2.INTER_AREA).astype(np.float32)[...,None]/255;N=cv2.resize(np.load('n.npy',mmap_mode='r')[:],(NI*32,NJ*32),interpolation=cv2.INTER_AREA)[...,::-1]
    x,y=int((OX-256)/2),int(OY/2);v=A[y:y+NJ*32,x:x+NI*32];K=np.clip(K*3,0,1)[:v.shape[0],:v.shape[1]];v[:]=(v*(1-K)+N[:v.shape[0],:v.shape[1]]*K).astype(np.uint8)
    b=io.BytesIO();i2=Image.fromarray(A);i2.putalpha(AL);i2.save(b,'WEBP',quality=60,method=6);J['n0']=(pre+',' if pre else '')+base64.b64encode(b.getvalue()).decode();print(len(J['n0']));json.dump(J,open(S+'foto_piso.json','w'),separators=(',',':'));Image.fromarray(A[500:3000,900:4200]).save('n0v.jpg')
