from lim2 import *
k='A';im=np.load('r_A.npy');m=np.load('m_A.npy')
for asf in (False,True):
    im,m2,o=llena(k,previo=(im,m),asf=asf,extra=geo.EX2[k]);m=np.maximum(m,m2)
def P(q):return tuple(int(v*4) for v in (np.array(q)-o)*12)
for a,b in geo.LIN:
    for wd,c in ((6,(30,34,36)),(2,(38,150,208))):
        t=im.copy() if 0 else None;cv2.line(im,tuple(v//4 for v in P(a)),tuple(v//4 for v in P(b)),c,wd,cv2.LINE_AA);cv2.line(m,tuple(v//4 for v in P(a)),tuple(v//4 for v in P(b)),255,wd+3)
a=math.radians(37);X=np.array([math.cos(a),math.sin(a)]);Y=np.array([-math.sin(a),math.cos(a)])
for n,c,_ in geo.CAJ:
    g=4.7;T=112;t=np.full((T,T,3),(30,34,36),np.uint8);t[10:-10,10:-10]=(70,176,224);(tw,th),_=cv2.getTextSize(n,0,2.1,8);cv2.putText(t,n,((T-tw)//2,(T+th)//2),0,2.1,(30,34,36),8,cv2.LINE_AA)
    c=np.array(c);d=np.float32([(c-X*g/2-Y*g/2-o)*12,(c+X*g/2-Y*g/2-o)*12,(c-X*g/2+Y*g/2-o)*12]);z=np.floor(d.min(0)).astype(int)-40;Q=cv2.getAffineTransform(np.float32([[0,0],[T,0],[0,T]]),d-np.float32(z));
    S=cv2.warpAffine(t,Q,(140,140),flags=cv2.INTER_AREA);K=cv2.warpAffine(np.full((T,T),255,np.uint8),Q,(140,140))[...,None]/255
    v=im[z[1]:z[1]+140,z[0]:z[0]+140];v[:]=(v*(1-K)+S*K).astype(np.uint8);mv=m[z[1]:z[1]+140,z[0]:z[0]+140];mv[K[...,0]>0]=255
im=pinta(im,m,o);np.save('r_A2.npy',im);np.save('m_A2.npy',m);json.dump(list(o),open('o_A2.json','w'))
