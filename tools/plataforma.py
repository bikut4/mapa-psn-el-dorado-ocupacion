# -*- coding: utf-8 -*-
"""Arma data/plataforma.json: sentido de cada SPOT y PSN asociadas.  Uso: python3 -I tools/plataforma.py [--ver]
Las coordenadas de los SPOT salen de data/geo_mapa.json y el sentido (flecha) de la imagen que entregó
el usuario (dic. 2026).  La asociación PSN -> SPOT NO es oficial: se deduce de la calle a la que da cada
posición y de cuánto hay que mover el avión a lo largo de esa calle.  El usuario la corrige en pantalla.

Regla: al retroceder, el avión queda unos 30 m más allá de su posición por el lado de la cola, así que para
cada sentido el mejor SPOT es el más cercano a ese punto."""
import json,os,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
g=json.load(open(R+'data/geo_mapa.json',encoding='utf-8'))
S={s['id']:(s['x'],s['y']) for s in g['spots']}
POS={i:(p['x'],p['y']) for i,p in g['pos'].items()}
# izq/der: a lo largo de las pistas (hacia 14L / hacia 32R); arr/aba: hacia la pista norte / sur
U={'izq':(-.8,-.6),'der':(.8,.6),'arr':(.6,-.8),'aba':(-.6,.8)}
# spot: (calle, sentidos, sale en la imagen)
SP={}
def sp(calle,dirs,ids,img=1):
    for i in ids.split():SP[i]={'c':calle,'d':dirs,'img':img}
sp('B',['der'],'1 3');sp('B',['izq'],'1A 2 4');sp('B11',['arr'],'2B 2C')
sp('C',['izq'],'17 16 14 12 10');sp('C',['der'],'15 13 11 9')
sp('P',['aba'],'23 25 32');sp('P',['arr'],'24 31 36')
sp('D',['izq'],'26 27');sp('E',['izq'],'28');sp('F',['izq'],'29 30');sp('G',['izq'],'33 34 35')
sp('K',['izq','der'],'37 38');sp('J',['izq'],'39 40 41')
sp('B',['izq'],'5',0);sp('C',['izq'],'7',0)      # con coordenada, pero no están en la imagen
n=lambda i:int(i) if i.isdigit() else -1
ORD=list(POS)
def grupo(i):
    k=n(i)
    if i in('20','22') or 77<=k<=81:return 'P','23 24 25 31 32 36'.split(),'arr'
    if 11<=k<=19:return 'D',['26','27'],'izq'
    if 24<=k<=61:return 'C','17 16 15 14 13 12 11 10 9 7'.split(),'izq'
    if 62<=k<=68:return 'C',['7'],'izq' # la AIP entra a toda la plataforma 62-68 por la C
    if i[0]=='F':return 'B11',['2B','2C'],'arr'
    if 71<=k<=76:return 'F',['29','30'],'izq'
    if 82<=k<=89 or 101<=k<=107:return 'G',['33','34','35'],'izq'
    if i[0]=='E':
        num=int(''.join(c for c in i if c.isdigit()))
        if num<=5:return 'K',['37','38'],'izq'
        return 'J',(['38'] if num==7 else [])+['39','40','41'],'izq'
    return None,[],None
AS={}
for i in ORD:
    calle,cand,eje=grupo(i)
    if not cand:AS[i]={'c':'','s':[],'d':'No hay un spot publicado cerca: la ruta empieza en la calle de rodaje.'};continue
    c=[]
    for s in cand:
        for d in SP[s]['d']:
            u=U[d];t=lambda p:p[0]*u[0]+p[1]*u[1]
            # lo que hay que correr el avión sobre la calle, contra el punto donde queda al retroceder
            c.append((abs(t(S[s])-(t(POS[i])-60))/2,s,d))
    c.sort();otros=[]
    sent=[]
    for m,s,d in c:           # el mejor en cada sentido; el segundo del mismo sentido queda de alterno
        k=[x for x in sent if x[2]==d]
        if not k and (m<=190 or not sent):sent.append((m,s,d))
        elif k and m-k[0][0]<=70:otros.append((m,s,d))
    pr=[];[pr.append(x[1]) for x in sent if x[1] not in pr]
    al=[];[al.append(x[1]) for x in otros if x[1] not in pr+al]
    dud=''
    m0=sent[0][0];r=[x for x in otros if x[2]==sent[0][2]]
    if m0>150:dud='El spot más cercano queda a unos %d m a lo largo de la calle.'%round(m0,-1)
    elif r and r[0][0]-m0<=30:dud='Queda casi a la misma distancia del spot %s y del %s.'%(sent[0][1],r[0][1])
    if calle in('D','F'):al.append('28')
    if 62<=n(i)<=68:al+=['2B'] if n(i)<=64 else [];dud='Plataforma que en la imagen de 2018 aún estaba en obra, y el spot 7 no sale en la imagen.'+(' Según la AIP se entra por la calle C, no por la B11.' if n(i)>=65 else '')
    if i[0]=='F':dud=dud or 'Se supone que sale rodando de frente hacia la calle B11, sin remolque.'
    AS[i]={'c':calle,'s':pr,'a':al};
    if dud:AS[i]['d']=dud
out={'spots':SP,'psn':AS}
json.dump(out,open(R+'data/plataforma.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
if '--ver' in sys.argv:
    for i,a in AS.items():print(i,a['c'],a['s'],a.get('a',''),a.get('d',''))
print('psn',len(AS),'con duda',sum('d' in a for a in AS.values()))
