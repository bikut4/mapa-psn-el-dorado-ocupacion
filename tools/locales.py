# -*- coding: utf-8 -*-
"""v176: lista de los locales de la terminal para Edición → 🏪 Locales, sacada de src/terminal/3d/ en cada armado.
Cada uno: [clave, nombre, tipo, zona, índice del vecino más cercano].  La clave es la misma de src/terminal/3d/nombres.js.
Ver la lista:  python3 -I tools/locales.py"""
import json,os,re,sys
# lista del código -> terminal, piso y sitio.  Una lista nueva sin renglón aquí detiene el armado
ZONA=[('L_INT','Terminal 1 · Piso 2 · Hall internacional'),('L_NAL','Terminal 1 · Piso 2 · Hall nacional'),('L_AB','Terminal 1 · Piso 2 · Salas A1 a A5'),('L_DUTY','Terminal 1 · Piso 2 · Salas A1 a A5'),
 ('L_A1','Terminal 1 · Piso 2 · Muelle A, salas A6 a A10'),('L_A2','Terminal 1 · Piso 2 · Muelle A, salas A10 a A14'),('L_B','Terminal 1 · Piso 2 · Muelle B'),('TIENDAS','Terminal 1 · Piso 2 · Muelles B y C, junto a las salas B3 a B8'),
 ('L_CD','Terminal 1 · Piso 2 · Salida del filtro C'),('L_C','Terminal 1 · Piso 2 · Muelle C'),('L_D1','Terminal 1 · Piso 2 · Entrada y comidas del muelle D'),('L_D2','Terminal 1 · Piso 2 · Muelle D'),
 ('LOCALES3','Terminal 1 · Piso 3 · Plazoleta de comidas'),('L3_C','Terminal 1 · Piso 3 · Hall central'),('L3_BC','Terminal 1 · Piso 3 · Comidas de los muelles A y B'),('L3_D','Terminal 1 · Piso 3 · Comidas del muelle D'),
 ('LOCALES_1','Terminal 1 · Piso 1 · Llegadas'),('L1_N','Terminal 1 · Piso 1 · Llegadas'),('L1_I','Terminal 1 · Piso 1 · Reclamo de equipaje internacional'),('L1_BUS','Terminal 1 · Piso 1 · Sala de buses D6'),
 ('L2_OF','Terminal 1 · Piso 2 · Oficinas de aerolíneas'),('L3_OF','Terminal 1 · Piso 3 · Oficinas de aerolíneas'),('L4_OF','Terminal 1 · Piso 4 · Oficinas de aerolíneas'),
 ('L2_1','Terminal 2 · Piso 1'),('L2_2','Terminal 2 · Piso 2'),('VIP','Salas VIP')]
def lista(R):
    leer=lambda f:open(R+'src/terminal/3d/'+f,encoding='utf-8').read()
    n=r'(-?[\d.]+)';P=leer('planta.js');o=[]
    for m in re.finditer(r"\b([A-Z][A-Z0-9_]*)=\[|\["+','.join([n]*4)+r",'[uv][+-]','(\w+)','([^']*)'\]",P):
        if m[1]:z=m[1]
        else:o.append((z,m[7],m[6],[float(m[k]) for k in (2,3,4,5)]))
    S=leer('interior.js');a=S.index('export const TIENDAS=[');S=S[a:S.index(';',a)]
    for m in re.finditer(r"\["+','.join([n]*4)+r",'(\w+)','([^']*)'\]",S):o.append(('TIENDAS',m[6],m[5],[float(m[k]) for k in (1,2,3,4)]))
    for m in re.finditer(r"\['Salas VIP','([^']*)',"+n+','+n+',',P):o.append(('VIP',m[1],'vip',[float(m[2])]*2+[float(m[3])]*2))
    Z=dict(ZONA);malo={x[0] for x in o}^set(Z)
    if malo:raise SystemExit('tools/locales.py: revisa ZONA, listas que faltan o sobran: '+', '.join(sorted(malo)))
    orden=[z for z,_ in ZONA];o.sort(key=lambda x:orden.index(x[0]));ve={};r=[]
    for i,(z,nom,t,q) in enumerate(o):
        ve[z,nom]=c=ve.get((z,nom),0)+1
        d=[(abs(q[0]+q[1]-p[0]-p[1])+abs(q[2]+q[3]-p[2]-p[3]),j) for j,(y,_,_,p) in enumerate(o) if y==z and j!=i and z!='VIP']
        r.append(['%s|%s|%d'%(z,nom,c),nom,t,Z[z],min(d)[1] if d else -1])
    return r
if __name__=='__main__':
    L=lista(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/')
    for x in L:print(*x,sep=' · ')
    print(len(L))
