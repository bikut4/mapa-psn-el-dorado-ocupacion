import cv2,numpy as np
from limpia import *
M=np.load('n2l.npy',mmap_mode='r+');o0=np.array([I0*128.,J0*128.])
P1=[(4343,3268),(4349.8,3270),(4350,3273),(4346.8,3276),(4343.5,3281),(4340.3,3280.6),(4340,3274)]
P2=[(4330.5,3269),(4335.8,3271),(4334.5,3274),(4331,3273)]
def masc(sh,o):
    m=np.zeros(sh,np.uint8)
    for q in(P1,P2):cv2.fillPoly(m,[((np.array(q)-o)*12).astype(np.int32)],255)
    return m
c=lambda sh,o:cv2.dilate(masc(sh,o),np.ones((9,9),np.uint8))
u=np.array([.8,.6]);v=np.array([-.6,.8])
print(zona(M,12.,o0,30,[P1],c,c,[tuple(v*k) for k in(-14,-12,12,14,16)]))
M.flush()
