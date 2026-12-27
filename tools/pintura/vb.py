import json,sys,numpy as np,cv2
D=json.load(open('du.json'));T=[tuple(c) for c in json.load(open('tes.json'))]
Q=[(i,j) for a,b in T for i in range(int(a*200//128),int((a*200+199)//128)+1) for j in range(int(b*200//128),int((b*200+199)//128)+1)]
I0=min(i for i,j in Q);J0=min(j for i,j in Q);M=np.load('n2.npy',mmap_mode='r')
def rec(cx,cz,an,al,esc,out,over=1):
    k=12;x0=int((cx+3500-an/2-I0*128)*k);y0=int((cz+2150-al/2-J0*128)*k);w=int(an*k);h=int(al*k)
    im=np.zeros((h,w,3),np.uint8);ax,ay=max(0,x0),max(0,y0);s=np.array(M[ay:y0+h,ax:x0+w]);im[ay-y0:ay-y0+s.shape[0],ax-x0:ax-x0+s.shape[1]]=s
    im=cv2.resize(im,None,fx=esc,fy=esc,interpolation=cv2.INTER_AREA);f=k*esc
    P=lambda x,z:(int((x-cx+an/2)*f),int((z-cz+al/2)*f))
    if over:
        for b in D['br']:cv2.polylines(im,[np.array([P(*p) for p in b[0]])],1,(255,255,0),1,16)
        for x,z,r in D['pu']:cv2.circle(im,P(x,z),4,(0,255,0),-1);cv2.putText(im,'p'+str(r),P(x+1,z),0,.5,(0,255,0),1,16)
        for q in D['fis']:
            cv2.circle(im,P(*q['r']),7,(0,0,255),2);cv2.putText(im,','.join(q['g']),P(q['r'][0]+1.5,q['r'][1]+2.5),0,.45,(0,0,255),1,16)
        for i,x,z,h_,L,B,w_ in D['si']:cv2.drawMarker(im,P(x,z),(255,0,255),0,12,2);cv2.putText(im,i,P(x+1,z-1),0,.6,(255,0,255),2,16)
        # rejilla cada 20 m
        import math
        for g in range(int(math.ceil((cx-an/2)/20)*20),int(cx+an/2)+1,20):cv2.putText(im,str(g),(P(g,cz)[0]-14,12),0,.42,(255,255,255),1,16);cv2.line(im,(P(g,cz)[0],15),(P(g,cz)[0],im.shape[0]),(255,255,255),1) if len(sys.argv)>99 else cv2.line(im,(P(g,cz)[0],15),(P(g,cz)[0],24),(255,255,255),1)
        for g in range(int(math.ceil((cz-al/2)/20)*20),int(cz+al/2)+1,20):cv2.putText(im,str(g),(2,P(cx,g)[1]+4),0,.42,(255,255,255),1,16)
    cv2.imwrite(out,im,[1,88]);print(out,im.shape)
if __name__=='__main__':
    a=sys.argv;rec(float(a[1]),float(a[2]),float(a[3]),float(a[4]),float(a[5]),a[6],int(a[7]) if len(a)>7 else 1)
