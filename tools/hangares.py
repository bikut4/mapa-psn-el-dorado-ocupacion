#!/usr/bin/env python3
"""Hangares del aeropuerto para la simulación 3D -> data/hangares.json   (python3 tools/hangares.py [--ver CARPETA])

Cada hangar se trazó a mano sobre la ortoimagen Bogotá 2025 de IDECA (5 cm, CC BY 4.0). Las lecturas van en puntos de unos
recortes de esa foto; `F` dice dónde empieza cada recorte (metros del mundo 3D: x = oriente, z = sur) y cuánto mide un punto.
De cada hangar: cuatro esquinas (A y B = lado de la puerta, C detrás de B, D detrás de A), quién lo usa y de dónde se sabe:
  letrero    = el nombre está pintado en el techo o en la fachada y se lee en la foto
  directorio = lo ubican ahí directorios públicos (Overture Maps, fichas de las empresas); puede haber cambiado
  sin        = no se encontró de quién es
Alturas, fachadas y qué puertas están abiertas son supuestas. Los aviones son los que había el día de la foto.
`quita` = edificios de data/entorno.json que quedan reemplazados: hay que repetirlo si se rehace entorno.json. Necesita shapely."""
import json,math,os,sys
from shapely.geometry import Polygon
from shapely.ops import unary_union
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
# marcos de lectura: x0,z0,escala x, escala z
F={'a':(-1430,-1420,.23,.23),'b':(-1270,-1290,.2,.2),'c':(-1240,-1140,.24,.24),'e':(990,660,.2,.2),'f':(1230,600,.21,.21),'g':(1390,770,.21,.21),'h':(1540,900,.22,.24),'i':(1650,950,.22,.22),'j':(1720,1020,.16,.16),
 'n1':(-1700,-1450,.375,.375),'n2':(-1150,-1250,.375,.375),'n3':(-1100,-800,.375,.375),'s1':(850,400,.375,.375),'s2':(1300,650,.375,.375),'p':(-1530,-880,.25,.25)}
def W(f,q):
    x0,z0,a,b=F[f];return [[round(x0+x*a,1),round(z0+z*b,1)] for x,z in q]
# f, quad (A,B = puerta; C detras de B; D detras de A), id
H=[
('sarpa','a',[(505,950),(780,580),(640,478),(385,805)]),
('ej40','a',[(368,560),(500,372),(640,470),(500,655)]),
('ej35','a',[(300,640),(368,560),(500,655),(432,745)]),
('n41','a',[(560,290),(705,378),(645,468),(510,372)]),
('searca','a',[(720,370),(838,440),(755,555),(645,468)]),
('tac','n1',[(768,370),(826,288),(740,225),(678,305)]),
('n20','n1',[(826,288),(866,236),(777,170),(740,225)]),
('n48','b',[(425,100),(582,222),(200,712),(50,600)]),
('n48b','b',[(560,95),(625,150),(585,205),(505,140)]),
('n44','n1',[(1402,795),(1580,562),(1498,500),(1320,735)]),
('n97','n1',[(1185,872),(1290,945),(1235,1020),(1142,928)]),
('v1','c',[(405,105),(540,205),(487,290),(345,190)]),
('v2','c',[(660,50),(795,150),(690,300),(548,200)]),
('v3','c',[(610,388),(690,300),(548,200),(487,290)]),
('v4','c',[(535,485),(605,385),(345,190),(270,290)]),
('vert','c',[(430,635),(535,485),(270,290),(165,440)]),
('v6','c',[(325,765),(430,635),(270,535),(175,680)]),
('n72','n2',[(60,883),(138,782),(187,815),(110,920)]),
('n60','n2',[(475,452),(390,387),(505,238),(590,302)]),
('las1','s1',[(523,296),(580,220),(696,302),(640,380)]),
('las2','s1',[(452,385),(523,296),(672,408),(602,500)]),
('ca1','s1',[(417,550),(445,508),(547,580),(515,628)]),
('ca2','s1',[(408,663),(465,585),(518,628),(462,702)]),
('pa471','s1',[(240,655),(225,548),(165,555),(128,612)]),
('sv1','s1',[(755,385),(858,462),(790,575),(675,488)]),
('sv2','s1',[(868,462),(968,530),(905,662),(790,575)]),
('ciac','s1',[(695,862),(607,977),(422,838),(510,722)]),
('ciac2','e',[(875,560),(940,470),(1225,675),(1165,752)]),
('heli','e',[(1040,330),(1285,515),(1195,640),(955,465)]),
('heli2','e',[(1325,380),(1130,228),(1170,172),(1365,325)]),
('amb','e',[(1395,230),(1500,300),(1450,385),(1350,300)]),
('satena','s1',[(1233,648),(1330,725),(1263,805),(1168,728)]),
('h539','f',[(712,462),(925,632),(775,800),(570,650)]),
('h540','s2',[(313,262),(422,342),(350,435),(242,358)]),
('h541','s2',[(232,520),(315,418),(240,363),(158,465)]),
('latam','g',[(120,655),(380,335),(560,485),(325,810)]),
('aerc','g',[(415,700),(490,745),(635,560),(560,500)]),
('g1','g',[(480,395),(575,260),(680,335),(570,480)]),
('g2','g',[(565,480),(680,335),(770,410),(680,540)]),
('g3','g',[(630,755),(725,630),(650,560),(540,690)]),
('av590','g',[(715,150),(870,262),(775,390),(625,280)]),
('h600','s2',[(637,720),(712,772),(640,880),(565,828)]),
('asup','h',[(425,275),(505,175),(410,115),(340,205)]),
('h610','s2',[(770,985),(885,840),(820,800),(700,940)]),
('r1','s2',[(1093,700),(1130,650),(1195,697),(1155,748)]),
('r2','s2',[(1042,773),(1093,700),(1155,748),(1098,815)]),
('r3','s2',[(985,840),(1042,773),(1098,815),(1048,885)]),
('r4','s2',[(905,942),(985,842),(1018,868),(942,972)]),
('r5','s2',[(975,985),(1048,888),(1018,868),(942,972)]),
('copa','j',[(320,775),(540,503),(700,640),(480,905)]),
('wingo','j',[(765,342),(865,420),(700,618),(598,548)]),
('tsb','j',[(175,680),(460,920),(335,1085),(20,835)]),
('jn','j',[(590,1000),(1145,318),(1020,225),(482,905)]),
('arm','n1',[(547,1478),(372,1348),(437,1262),(607,1383)]),
('fa259','n3',[(988,607),(1097,462),(990,382),(882,527)]),
('fa255','n3',[(920,323),(975,363),(918,432),(877,402)]),
('fa281','n3',[(855,795),(975,635),(888,570),(768,735)]),
('fa283','n3',[(652,968),(741,849),(655,787),(570,908)]),
('fa311','n3',[(580,1073),(652,968),(570,908),(490,1008)]),
('ft1','n3',[(893,118),(937,148),(845,280),(803,250)]),
('ft2','n3',[(947,155),(993,188),(915,297),(872,268)]),
('ft3','n3',[(842,1205),(873,1163),(832,1133),(800,1175)]),
('ft4','n3',[(740,1095),(798,1135),(755,1182),(708,1150)]),
]
L=lambda a,b,t:(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
c=[0,.215,.41,.625,.83,1]
for i in range(5):
    a,b,e,d=(1250,832),(950,1225),(1038,1290),(1337,897)
    H.append(('col%d'%(i+1),'s2',[L(a,b,c[i+1]),L(a,b,c[i]),L(d,e,c[i]),L(d,e,c[i+1])]))
for i in range(7):
    a,b,e,d=(1150,965),(917,1277),(957,1307),(1190,995)
    H.append(('fs%d'%(i+1),'n3',[L(a,b,(i+1)/7),L(a,b,i/7),L(d,e,i/7),L(d,e,(i+1)/7)]))
H+=[
('pol1','p',[(755,378),(540,210),(655,72),(860,235)]),
('pol2','p',[(685,728),(780,798),(712,890),(620,820)]),
('pol3','p',[(782,800),(875,865),(805,965),(715,892)]),
]
# colores de techo leídos en la foto
AZ,AZC,AZO,BL,GR,GO,VE,VD,RJ,TA,AN=[.10,.27,.55],[.22,.44,.70],[.07,.18,.48],[.74,.76,.77],[.46,.47,.47],[.25,.25,.25],[.20,.50,.42],[.36,.52,.34],[.36,.16,.14],[.62,.53,.43],[.05,.09,.20]
SN='Hangar sin identificar'
ZN,ZS,ZF,ZP='Aviación general, zona norte','Hangares de la Entrada 1 y 2','CATAM (Fuerza Aérea)','Policía Nacional'
# id: nombre, tipo (ga = aviación general, aero = aerolínea o taller, est = Estado, bod = bodega), de dónde se sabe, zona,
#     alto, techo (arco, dos, plano, sierra), rumbo de la cumbrera (s = paralela a la puerta, t = hacia el fondo), color, franjas (cuántas, sentido), puertas, abiertas, letrero
D={
'sarpa':('SARPA','ga','directorio',ZN,13,'dos','t',BL,(0,'s'),4,[2],0),
'ej40':('Aviación del Ejército','est','directorio',ZN,12.5,'arco','t',BL,(6,'t'),2,[],0),
'ej35':('Aviación del Ejército','est','directorio',ZN,10,'dos','t',GR,(3,'t'),1,[],0),
'n41':(SN,'ga','sin',ZN,10,'dos','s',GO,(0,'s'),2,[0,1],0),
'searca':('Searca','ga','directorio',ZN,10.5,'dos','t',GO,(3,'t'),2,[1],0),
'tac':('TAC Colombia','ga','directorio',ZN,11,'dos','t',BL,(2,'t'),2,[0],0),
'n20':(SN,'ga','sin',ZN,9,'dos','t',AZ,(3,'t'),1,[],0),
'n48':('Talleres sin identificar','ga','sin',ZN,10,'plano','t',BL,(4,'s'),1,[],0),
'n48b':(SN,'ga','sin',ZN,8,'dos','t',GR,(0,'s'),1,[],0),
'n44':('Aviación de Estado, por confirmar','est','sin',ZN,12,'dos','s',GR,(9,'t'),3,[1],0),
'n97':(SN,'ga','sin',ZN,9.5,'dos','t',GO,(2,'t'),2,[],0),
'v1':(SN,'ga','sin',ZN,11,'plano','t',BL,(1,'t'),1,[],0),
'v2':(SN,'ga','sin',ZN,12,'dos','t',GO,(4,'t'),2,[1],0),
'v3':(SN,'ga','sin',ZN,11,'plano','t',[.10,.10,.10],(0,'s'),1,[],0),
'v4':('Helicol','ga','directorio',ZN,12,'dos','t',GR,(3,'t'),1,[0],0),
'vert':('Vertical de Aviación','ga','directorio',ZN,13,'arco','t',BL,(5,'s'),1,[0],0),
'v6':(SN,'ga','sin',ZN,10,'dos','t',GR,(2,'t'),2,[],0),
'n72':(SN,'ga','sin',ZN,9.5,'dos','s',GO,(4,'t'),2,[0],0),
'n60':(SN,'ga','sin',ZN,11,'dos','t',GO,(5,'t'),1,[0],0),
'las1':('Líneas Aéreas Suramericanas','aero','letrero',ZS,15,'dos','t',BL,(0,'s'),1,[0],[['LINEAS AEREAS SURAMERICANAS',.14,.5,3.6,'t',[.14,.15,.17]]]),
'las2':('Líneas Aéreas Suramericanas','aero','letrero',ZS,14,'dos','t',BL,(0,'s'),1,[],0),
'ca1':('Central Aerospace (Central Charter)','ga','directorio',ZS,8.5,'dos','t',GR,(2,'s'),1,[],0),
'ca2':('Central Aerospace (Central Charter)','ga','directorio',ZS,10,'dos','t',BL,(4,'t'),1,[0],0),
'pa471':(SN,'ga','sin',ZS,9,'plano','t',AZO,(0,'s'),1,[],0),
'sv1':('Servientrega','bod','directorio',ZS,9,'dos','s',VE,(6,'t'),3,[],0),
'sv2':('Servientrega','bod','directorio',ZS,9.5,'dos','s',VE,(8,'t'),3,[],0),
'ciac':('CIAC','aero','letrero',ZS,14,'dos','t',AZC,(6,'s'),2,[0],[['CIAC',.82,.42,9,'-t',[.85,.88,.90]],['CIAC',.18,.42,9,'t',[.85,.88,.90]]]),
'ciac2':('CIAC','aero','letrero',ZS,10,'dos','t',AZC,(0,'s'),1,[],0),
'heli':('Helistar','ga','letrero',ZS,11.5,'dos','s',AZ,(5,'t'),3,[1],0),
'heli2':('Helistar','ga','letrero',ZS,8,'plano','s',AZ,(0,'s'),0,[],[['Helistar',.5,.45,8,'s',[.42,.62,.85]]]),
'amb':('Ambulancias Aéreas de Colombia','ga','directorio',ZS,8.5,'dos','t',AZC,(4,'s'),1,[],0),
'satena':('SATENA','aero','directorio',ZS,13,'dos','t',GO,(0,'s'),2,[0,1],0),
'h539':(SN,'aero','sin',ZS,15,'arco','s',AZ,(6,'s'),1,[],0),
'h540':(SN,'aero','sin',ZS,14,'arco','s',AZC,(6,'s'),1,[],0),
'h541':(SN,'aero','sin',ZS,12,'dos','s',BL,(5,'s'),2,[],0),
'latam':('LATAM Airlines Colombia','aero','directorio',ZS,17,'dos','s',AZO,(9,'s'),2,[1],0),
'aerc':('AerCaribe','aero','letrero',ZS,12,'plano','t',AZ,(0,'s'),1,[],[['AER CARIBE',.45,.55,5.5,'-t',[.80,.83,.86]]]),
'g1':(SN,'aero','sin',ZS,12.5,'arco','t',GR,(0,'s'),1,[0],0),
'g2':(SN,'aero','sin',ZS,11,'dos','t',GO,(4,'t'),0,[],0),
'g3':(SN,'aero','sin',ZS,10,'dos','t',BL,(4,'t'),0,[],0),
'av590':(SN,'aero','sin',ZS,16,'dos','t',BL,(0,'s'),2,[0,1],0),
'h600':(SN,'aero','sin',ZS,16,'dos','s',AZ,(3,'s'),1,[0],0),
'asup':('Aerosupport FBO','ga','directorio',ZS,10,'dos','t',AZ,(3,'t'),1,[0],0),
'h610':(SN,'ga','sin',ZS,9,'sierra','t',GO,(0,'s'),4,[1,2],0),
'r1':(SN,'ga','sin',ZS,10,'dos','t',AZC,(2,'s'),1,[0],0),
'r2':(SN,'ga','sin',ZS,10,'dos','t',AZ,(2,'s'),1,[],0),
'r3':(SN,'ga','sin',ZS,10,'dos','t',AZC,(2,'s'),1,[0],0),
'r4':(SN,'ga','sin',ZS,9,'dos','s',BL,(4,'t'),2,[1],0),
'r5':(SN,'ga','sin',ZS,9,'dos','s',AZ,(0,'s'),2,[0],0),
'copa':('Copa Airlines y Wingo','aero','letrero',ZS,17,'dos','t',BL,(1,'t'),1,[0],0),
'wingo':('Copa Airlines y Wingo','aero','letrero',ZS,13,'plano','t',BL,(0,'s'),1,[],[['wingo',.5,0,2.2,'f',[.30,.05,.42]]]),
'tsb':('Terminal Simón Bolívar','est','directorio',ZS,9,'dos','s',BL,(1,'t'),4,[],0),
'jn':('Bodega sin identificar','bod','sin',ZS,9,'dos','s',GO,(0,'s'),6,[],0),
'arm':('Aviación de Estado, por confirmar','est','sin',ZP,13,'dos','s',AZ,(0,'s'),2,[],0),
'pol1':('Policía Nacional, Antinarcóticos','est','directorio',ZP,14,'dos','s',BL,(0,'s'),2,[0],0),
'pol2':('Policía Nacional, Antinarcóticos','est','directorio',ZP,10,'arco','s',GR,(0,'s'),1,[],0),
'pol3':('Policía Nacional, Antinarcóticos','est','directorio',ZP,10,'arco','s',GR,(0,'s'),1,[0],0),
'col1':(SN,'ga','sin',ZS,10,'dos','t',GO,(3,'s'),2,[0,1],0),
'col2':(SN,'ga','sin',ZS,9.5,'dos','t',RJ,(4,'t'),2,[],0),
'col3':('Colcharter IPS','ga','directorio',ZS,10,'dos','t',GO,(3,'s'),2,[1],0),
'col4':(SN,'ga','sin',ZS,10,'dos','t',VD,(3,'s'),2,[0],0),
'col5':(SN,'ga','sin',ZS,10,'dos','t',GO,(2,'s'),2,[],0),
}
for i,h in (('fa259',16),('fa281',13),('fa283',13),('fa311',13),('fa255',10)):D[i]=('CATAM, Fuerza Aeroespacial','est','directorio',ZF,h,'dos','t',RJ if i in('fa283','fa311') else BL,(2,'s'),{'fa259':1,'fa255':1}.get(i,2),[],0)
for i in ('ft1','ft2'):D[i]=('CATAM, Fuerza Aeroespacial','est','directorio',ZF,6,'arco','t',TA,(1,'t'),1,[0],0)
D['ft4']=('CATAM, Fuerza Aeroespacial','est','directorio',ZF,8,'arco','t',TA,(0,'s'),1,[],0)
D['ft3']=('CATAM, Fuerza Aeroespacial','est','directorio',ZF,6.5,'arco','t',AN,(0,'s'),1,[0],0)
for i in range(1,8):D['fs%d'%i]=('CATAM, Fuerza Aeroespacial','est','directorio',ZF,6.5,'arco','t',AN,(0,'s'),1,[0],0)
# aviones de la foto: recorte, tipo, punta de la nariz, punta de la cola, aerolínea ('' = blanco, sin nombre)
F.update({'v1':(-1320,-1405,.1242,.1242),'v2':(-1110,-1225,.1242,.1242),'v3':(1225,575,.13455,.13455),'v4':(1040,410,.1242,.1242),'m':(0,0,1,1)})
AV=[
*[('v1','BE1',a,b,'') for a,b in [((348,147),(490,138)),((425,246),(566,215)),((493,338),(627,297)),((668,447),(750,335)),((638,525),(650,385)),((585,607),(570,475)),((783,532),(867,420)),((903,623),(980,520))]],
('v1','BE1',(693,619),(552,623),''),('v1','C90',(187,298),(140,372),''),('v1','LJ4',(230,447),(285,365),''),('v1','LJ4',(355,455),(283,553),''),
('v2','733',(288,268),(520,432),''),('v2','733',(123,464),(332,625),''),('v2','733',(724,618),(542,480),''),('v2','733',(587,820),(355,665),''),('v2','H25',(889,398),(780,315),''),
('m','AT4',(-1096.8,-1128.1),(-1115.1,-1143.9),''),
*[('v3',t,a,b,'9R') for t,a,b in [('AT4',(772,290),(880,165)),('AT6',(885,445),(700,395)),('AT4',(510,522),(458,380)),('ER4',(395,670),(362,470)),('AT4',(343,663),(178,690)),('AT4',(423,735),(262,790)),('ER4',(568,816),(385,818)),('ER4',(660,908),(445,925))]],
('m','AT4',(1346,630),(1361,612),'9R'),('m','AT4',(1334,665),(1332.2,642.9),'9R'),
('v4','788',(455,532),(310,125),'AV'),('v4','332',(875,622),(501,363),'AV'),
('a','ER4',(765,772),(650,820),''),
('s2','319',(630,345),(578,408),'AV'),('m','319',(1545.2,828.1),(1565.5,801.1),''),('m','320',(1548,944.5),(1570.8,914.4),''),('m','CN1',(1754.5,980),(1744.2,974.6),''),
('j','73H',(365,705),(395,470),'P5'),
]
Q={i:W(f,q) for i,f,q in H};assert set(Q)==set(D),set(Q)^set(D)
# VACIO = edificios del mapa abierto que en la foto son plataforma vacía, pasto, equipos o un avión
E=json.load(open(R+'data/entorno.json'));U=E['U'];VACIO={382,383,42,43,73,261,262,263,301,446,503,504,505,506,507,577,587,630};T=unary_union([Polygon(q).buffer(0) for q in Q.values()]);quita=[]
for i,e in enumerate(E['edi']):
    p=Polygon([(e[6][j]*U,e[6][j+1]*U) for j in range(0,len(e[6]),2)]).buffer(0)
    if i in VACIO or p.intersects(T) and p.intersection(T).area>.35*p.area:quita.append(i)
K=['n','t','c','z','h','te','cu','k','fr','np','ab','l']
o={'edi':len(E['edi']),'quita':quita,'h':[{'i':i,'p':Q[i],**dict(zip(K,D[i]))} for i in Q],
   'av':[[t,*W(f,[a])[0],*W(f,[b])[0],v] for f,t,a,b,v in AV]}
json.dump(o,open(R+'data/hangares.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(o['h']),'hangares,',len(o['av']),'aviones,',len(quita),'edificios reemplazados,',round(sum(Polygon(q).buffer(0).area for q in Q.values())),'m2')
if '--ver' in sys.argv:json.dump(Q,open(sys.argv[-1],'w'))
