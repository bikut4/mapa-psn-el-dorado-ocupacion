import cv2,numpy as np,json,math,os
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))+'/'
D=json.load(open(R+'data/foto_piso.json'))['b']
MA=json.load(open(R+'data/martillos.json'))
xs=[a for a,_ in D];ys=[b for _,b in D];I0,J0=min(xs),min(ys);NI,NJ=max(xs)-I0+1,max(ys)-J0+1
OX,OY=I0*64,J0*64
def arma(out='b.npy',src=R+'simulacion/piso/'):
    """une los cuadros b en un solo arreglo (12 puntos por metro)"""
    M=np.lib.format.open_memmap(out,'w+',np.uint8,(NJ*768,NI*768,3))
    for a,b in D:
        im=cv2.imread(f'{src}b{a}_{b}.webp');M[(b-J0)*768:(b-J0+1)*768,(a-I0)*768:(a-I0+1)*768]=im
    M.flush();return M
def rec(M,x0,y0,x1,y1,e):
    a=[int((x0-OX)*12),int((y0-OY)*12),int((x1-OX)*12),int((y1-OY)*12)]
    im=np.zeros((a[3]-a[1],a[2]-a[0],3),np.uint8);X,Y=max(0,a[0]),max(0,a[1]);s=M[Y:a[3],X:a[2]];im[Y-a[1]:Y-a[1]+s.shape[0],X-a[0]:X-a[0]+s.shape[1]]=s
    return cv2.resize(im,None,fx=e/12,fy=e/12,interpolation=cv2.INTER_AREA)
