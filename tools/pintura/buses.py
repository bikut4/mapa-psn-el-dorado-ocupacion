import cv2,numpy as np,json,math,os,sys
R='../../';T=[tuple(c) for c in json.load(open(R+'tools/pintura/tes.json'))]
Q=[(i,j) for a,b in T for i in range(int(a*200//128),int((a*200+199)//128)+1) for j in range(int(b*200//128),int((b*200+199)//128)+1)]
I0=min(i for i,j in Q);J0=min(j for i,j in Q);P=1536
M=np.load('n2l.npy',mmap_mode='r+' if len(sys.argv)>1 else 'r')
x0,z0,w,h=-300,80,150,120;X=int((x0+3500-I0*128)*12);Z=int((z0+2150-J0*128)*12);im=np.array(M[Z:Z+h*12,X:X+w*12])
f=lambda p:np.array([(-285+p[0]/9.6-x0)*12,(85+p[1]/9.6-z0)*12])
an=math.radians(-97.8);u=np.array([math.cos(an),math.sin(an)]);v=np.array([-u[1],u[0]])
def cambia(d,s,hl=6.9,hw=1.75,dl=0):
    global im
    d=f(d)+u*dl*12;s=f(s)+u*dl*12;t=(s-d).round().astype(int);m=np.zeros(im.shape[:2],np.uint8)
    q=np.array([d+u*a*hl*12+v*b*hw*12 for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]);cv2.fillPoly(m,[q.astype(np.int32)],255)
    o=np.roll(im,(-t[1],-t[0]),(0,1))
    # igualar tono con el borde
    a=cv2.dilate(m,np.ones((15,15),np.uint8))-cv2.dilate(m,np.ones((5,5),np.uint8));g=cv2.GaussianBlur(m,(0,0),2.5)[...,None]/255.
    k=np.median(im[a>0],0)-np.median(o[a>0],0);k=np.clip(k,-22,22);o=np.clip(o.astype(np.float32)+k,0,255);im=(im*(1-g)+o*g).astype(np.uint8)
va=[(676,405),(750,462),(790,492),(828,520),(940,604),(978,632)];vb=[(638,592),(676,618),(710,650),(825,745)]
con=[(150,440),(130,520),(200,560)]
for i,d in enumerate([(450,242),(489,260),(524,293),(553,280)]):cambia(d,con[i%3],7.1,1.85)
for i,d in enumerate([(635,375),(713,430),(865,546),(903,577)]):cambia(d,va[i+1],7.1,1.85)
for i,d in enumerate([(481,478),(522,512),(559,535),(599,567),(748,682),(787,716)]):cambia(d,vb[i%4],7.1,1.85)
for i,d in enumerate([(440,683),(480,704),(517,737),(558,768),(592,790)]):cambia(d,vb[i%4],7.1,1.85)
cambia((407,807),vb[1],7.1,1.95)
cv2.imwrite('zbus.jpg',cv2.resize(im,None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA))
if len(sys.argv)>1:
    M[Z:Z+h*12,X:X+w*12]=im;M.flush();D=R+'simulacion/piso/'
    X0,Z0=x0+3500,z0+2150
    for i in range(X0//64,(X0+w)//64+1):
        for j in range(Z0//64,(Z0+h)//64+1):
            g=f'{D}b{i}_{j}.webp'
            if os.path.exists(g):
                a=cv2.imread(g,-1);y=(j*64-J0*128)*12;xx=(i*64-I0*128)*12;n=np.array(M[y:y+768,xx:xx+768]);print(g[-12:],a.shape)
                if a.shape[2]==4:n=np.dstack([n,a[...,3]])
                cv2.imwrite(g,n,[cv2.IMWRITE_WEBP_QUALITY,56])
    b4=cv2.resize(im,(w*4,h*4),interpolation=cv2.INTER_AREA)
    for i in range(X0//256,(X0+w)//256+1):
        for j in range(Z0//256,(Z0+h)//256+1):
            g=f'{D}a{i}_{j}.webp';a=cv2.imread(g,-1);H=np.zeros((1024,1024),bool);x1,y1=(X0-i*256)*4,(Z0-j*256)*4
            ax,ay=max(0,x1),max(0,y1);bx,by=min(1024,x1+w*4),min(1024,y1+h*4)
            if bx<=ax or by<=ay:continue
            a[ay:by,ax:bx,:3]=b4[ay-y1:by-y1,ax-x1:bx-x1];cv2.imwrite(g,a,[cv2.IMWRITE_WEBP_QUALITY,62]);print(g[-12:])
