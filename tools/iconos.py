# -*- coding: utf-8 -*-
"""Dibuja los iconos de la app instalable (icons/*.png).  Uso:  python3 -I tools/iconos.py
Solo hace falta volver a correrlo si se quiere cambiar el dibujo."""
import os
from PIL import Image,ImageDraw
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/icons/'
os.makedirs(R,exist_ok=True)
def avion(d,cx,cy,s,col):
    # avión visto desde arriba, nariz hacia arriba (coordenadas en unidades de s)
    pts=[(0,-.48),(.06,-.40),(.065,-.12),(.46,.08),(.46,.15),(.065,.05),(.05,.30),(.17,.40),(.17,.46),
         (0,.41),(-.17,.46),(-.17,.40),(-.05,.30),(-.065,.05),(-.46,.15),(-.46,.08),(-.065,-.12),(-.06,-.40)]
    d.polygon([(cx+x*s,cy+y*s) for x,y in pts],fill=col)
def icono(n,marg,redondo):
    S=n*4
    im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im)
    fondo=(15,23,42,255)
    if redondo:d.rounded_rectangle([0,0,S-1,S-1],radius=int(S*.22),fill=fondo)
    else:d.rectangle([0,0,S,S],fill=fondo)
    a=S*(1-2*marg)
    # plataforma: anillo de posiciones
    c=S/2
    for k in range(12):
        import math
        t=k/12*2*math.pi
        x,y=c+math.cos(t)*a*.42,c+math.sin(t)*a*.42
        r=a*.035
        d.ellipse([x-r,y-r,x+r,y+r],fill=(96,165,250,255) if k%3 else (34,197,94,255))
    avion(d,c,c,a*.62,(255,255,255,255))
    return im.resize((n,n),Image.LANCZOS)
icono(192,.08,True).save(R+'icon-192.png')
icono(512,.08,True).save(R+'icon-512.png')
icono(512,.2,False).save(R+'maskable-512.png')   # zona segura del 80 % para Android
icono(180,.1,False).convert('RGB').save(R+'apple-touch-icon.png')
print('iconos en',R)
