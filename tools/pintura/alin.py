import json,numpy as np,cv2,math,sys
D=json.load(open('du.json'));T=[tuple(c) for c in json.load(open('tes.json'))]
Q=[(i,j) for a,b in T for i in range(int(a*200//128),int((a*200+199)//128)+1) for j in range(int(b*200//128),int((b*200+199)//128)+1)]
I0=min(i for i,j in Q);J0=min(j for i,j in Q);M=np.load('n2.npy',mmap_mode='r')
def alinea(P,R=6,seg=None):
    P=np.array(P,float);x0,z0=P.min(0)-R-2;x1,z1=P.max(0)+R+2
    a=[int((x0+3500-I0*128)*12),int((z0+2150-J0*128)*12)];w,h=int((x1-x0)*12),int((z1-z0)*12)
    g=cv2.cvtColor(np.array(M[a[1]:a[1]+h,a[0]:a[0]+w]),cv2.COLOR_BGR2GRAY);g=cv2.GaussianBlur(cv2.resize(g,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA).astype(np.float32),(0,0),1.5)
    gx=cv2.Sobel(g,cv2.CV_32F,1,0);gy=cv2.Sobel(g,cv2.CV_32F,0,1);pts=[]
    n=len(P)
    for i in range(n):
        p,q=P[i],P[(i+1)%n];l=np.hypot(*(q-p))
        if l<7 or (seg and i not in seg):continue
        t=np.arange(.5,l-.5,.33)/l;nn=np.array([-(q-p)[1],(q-p)[0]])/l
        for u in t:pts.append((*(p+(q-p)*u),*nn))
    pts=np.array(pts);b=None
    for dx in np.arange(-R,R+.1,.25):
        for dz in np.arange(-R,R+.1,.25):
            i=((pts[:,0]+dx-x0)*6).astype(int);j=((pts[:,1]+dz-z0)*6).astype(int)
            v=np.minimum(np.abs(gx[j,i]*pts[:,2]+gy[j,i]*pts[:,3]),60).mean()-.25*math.hypot(dx,dz)
            if b is None or v>b[0]:b=(v,dx,dz)
    return b
if __name__=='__main__':
    for k,(P,t) in enumerate(D['br']):
        if t==1:
            b=alinea(P);c=np.mean(P,0);print(k,[round(x) for x in c],[round(float(x),2) for x in b],len(P))
