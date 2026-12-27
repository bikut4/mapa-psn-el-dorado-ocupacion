#!/usr/bin/env python3
"""v158. Recorta los edificios de data/entorno.json donde se montaban sobre las vías internas.

Las vías (data/vias_internas.json) están trazadas a mano sobre la foto aérea de 2025, siguiendo la pintura, así que mandan:
el contorno de algunos edificios, que viene de mapas abiertos, estaba corrido unos 3 m y tapaba la vía. Se quita de cada
edificio la franja de la vía (4,4 m a cada lado del eje). Uso: python3 -I tools/vias_internas.py (necesita shapely)."""
import json,pathlib
from shapely.geometry import LineString,Polygon
from shapely.ops import unary_union
R=pathlib.Path(__file__).resolve().parent.parent/'data'
V=json.loads((R/'vias_internas.json').read_text());E=json.loads((R/'entorno.json').read_text());U=E['U']
VIA=unary_union([LineString(p).buffer(4.4,cap_style=2,join_style=2) for p in V if len(p)>1]).buffer(.05)
def recorta(p):
    a=Polygon(p).buffer(0)
    if not a.intersects(VIA):return None
    d=a.difference(VIA);g=[q for q in getattr(d,'geoms',[d]) if q.area>=max(6,.02*a.area)]
    if not g:return p
    q=max(g,key=lambda x:x.area)
    if q.area<.8*a.area:print('ojo: pierde',round(100-100*q.area/a.area),'%',[round(c) for c in a.centroid.coords[0]]);return None
    o=[[round(x,1),round(y,1)] for x,y in q.simplify(.3).exterior.coords][:-1];a0=Polygon(p).exterior.is_ccw
    return o if Polygon(o).exterior.is_ccw==a0 else o[::-1]
# caseta y oficinas que en 2025 ya no estaban (obra de la plataforma 62-68), en metros de este mundo
OBRA=Polygon([(620,345),(680,350),(752,395),(747,414),(715,432),(700,450),(618,412)]).union(Polygon([(622,326),(642,326),(642,346),(622,346)]))
def va(b):
    p=Polygon([(b[6][i]*U,b[6][i+1]*U) for i in range(0,len(b[6]),2)]).buffer(0);return not(p.area<700 and OBRA.contains(p.centroid))
a,z=E['edi'][:E['nz']],E['edi'][E['nz']:];a2=[b for b in a if va(b)];print('ya no existen',len(a)-len(a2))
# bodega al lado de la E1, que no estaba en los mapas abiertos (techo claro, 10 m de ancho por 72 de largo)
if len(a2)<len(a):a2.append(['h',7,14,14,14,0,[round(c/U) for w in [(-84.5,385),(-74.5,392),(-117,450),(-127,443)] for c in w]])
E['edi'],E['nz']=a2+z,len(a2)
n=0
for k in ('t1','t2'):
    q=recorta(E[k])
    if q:E[k]=q;n+=1
for b in E['edi']:
    p=b[6];q=recorta([[p[i]*U,p[i+1]*U] for i in range(0,len(p),2)])
    if q:b[6]=[round(c/U) for w in q for c in w];n+=1
(R/'entorno.json').write_text(json.dumps(E,ensure_ascii=False,separators=(',',':')));print('recortados',n)
