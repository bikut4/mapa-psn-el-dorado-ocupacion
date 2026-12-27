#!/usr/bin/env python3
"""v156: el entorno real de la simulación 3D -> data/entorno.json (se incrusta solo en simulacion/).

Uso:  entorno.py --baja CARPETA      trae los datos abiertos (necesita red, pyarrow, shapely, requests y rasterio)
      entorno.py --arma CARPETA      los vuelve metros de la simulación y escribe data/entorno.json (sin red)

De dónde sale cada cosa:
- Edificios, vías, puertas de embarque, plataformas, parqueaderos y zonas verdes: Overture Maps (REL). Las vías, puertas y
  zonas verdes vienen de OpenStreetMap (ODbL); los edificios, de OpenStreetMap, Esri Community Maps (CC BY 4.0), Google
  Open Buildings (CC BY 4.0) y Microsoft (ODbL).
- Imagen del suelo alrededor: Sentinel-2 del programa Copernicus (escena FOTO, 10 m por punto).
- Relieve: teselas «terrarium» de Mapzen en AWS (SRTM y otras, dominio público).
Casi ningún edificio trae altura: `alto()` la supone por tipo y tamaño. Todo va en metros del mundo 3D: x = oriente, z = sur,
con el origen en el punto (7000,4300) del mapa. Los enteros van en pasos de U metros."""
import base64,io,json,math,os,random,re,sys,time
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
REL='2026-12-16.0';CAJA=[-74.178,4.668,-74.100,4.738];FOTO=('2026','8','S2B_18N%s_20260810_0_L2A');U=.15
G=json.load(open(R+'data/geo_mapa.json'))
def xz(lon,lat):return ((lon-G['lon0'])*G['KX']-G['EMIN'])-7000/G['S'],(G['NMAX']-(lat-G['lat0'])*G['KY'])-4300/G['S']
def lonlat(x,z):return G['lon0']+(x+7000/G['S']+G['EMIN'])/G['KX'],G['lat0']+(G['NMAX']-z-4300/G['S'])/G['KY']

# ---------- traer ----------
def baja(D):
    import threading,requests,pyarrow.parquet as pq,shapely.wkb,shapely.geometry
    from concurrent.futures import ThreadPoolExecutor
    os.makedirs(D,exist_ok=True);L=threading.local();B='https://overturemaps-us-west-2.s3.amazonaws.com/'
    def ses():
        if not hasattr(L,'s'):L.s=requests.Session()
        return L.s
    class Remoto(io.RawIOBase): # un archivo de S3 leído por pedazos
        def __init__(s,k,n):s.k,s.n,s.p,s.c=k,n,0,{}
        def seekable(s):return True
        readable=seekable
        def tell(s):return s.p
        def seek(s,o,w=0):s.p=[0,s.p,s.n][w]+o;return s.p
        def read(s,n=-1):
            n=s.n-s.p if n<0 else n;a,b=s.p,min(s.n,s.p+n)
            if a==b:return b''
            for (x,y),d in s.c.items():
                if x<=a and b<=y:s.p=b;return d[a-x:b-x]
            for i in range(5):
                try:
                    r=ses().get(B+s.k,headers={'Range':'bytes=%d-%d'%(a,b-1)},timeout=90)
                    if r.status_code==206 and len(r.content)==b-a:break
                except requests.RequestException:pass
                if i==4:raise SystemExit('no se pudo leer '+s.k)
                time.sleep(1+i)
            s.c[(a,b)]=r.content;s.p=b;return r.content
    def lista(p):
        o,t=[],None
        while 1:
            r=requests.get(B,params={'list-type':'2','prefix':p,**({'continuation-token':t} if t else {})},timeout=60).text
            o+=[(k,int(n)) for k,n in re.findall(r'<Key>([^<]*parquet)</Key>.*?<Size>(\d+)</Size>',r)];m=re.search('<NextContinuationToken>([^<]*)<',r)
            if not m:return o
            t=m[1]
    toca=lambda b:b[0]<=CAJA[2] and b[2]>=CAJA[0] and b[1]<=CAJA[3] and b[3]>=CAJA[1]
    def uno(kn):
        f=Remoto(*kn);f.seek(-8,2);n=int.from_bytes(f.read(4),'little');f.seek(-8-n,2);f.read(n+8);m=pq.read_metadata(f)
        col={m.schema.column(j).path:j for j in range(m.num_columns)};o=[]
        def caja(i):
            q=lambda c:m.row_group(i).column(col['bbox.'+c]).statistics
            return q('xmin').min,q('ymin').min,q('xmax').max,q('ymax').max
        g=[i for i in range(m.num_row_groups) if toca(caja(i))]
        if g:
            f.c={};P=pq.ParquetFile(f,metadata=m)
            for i in g:
                for r in P.read_row_group(i).to_pylist():
                    b=r.pop('bbox')
                    if toca((b['xmin'],b['ymin'],b['xmax'],b['ymax'])):r['geometry']=shapely.geometry.mapping(shapely.wkb.loads(r['geometry']));o.append(r)
        return o
    for t in ('buildings/building','transportation/segment','base/infrastructure','base/land_use'):
        n=t.split('/')[1]
        with ThreadPoolExecutor(24) as e:o=[r for p in e.map(uno,lista('release/%s/theme=%s/type=%s/'%(REL,*t.split('/')))) for r in p]
        json.dump(o,open(D+'/'+n+'.json','w'),default=str);print(n,len(o))
    fotos(D);relieve(D)
def fotos(D):
    import numpy as np,rasterio
    from rasterio.warp import transform
    from scipy.ndimage import map_coordinates,binary_opening,binary_dilation,distance_transform_edt
    from PIL import Image
    S=[rasterio.open('https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/18/N/%s/%s/%s/%s/TCI.tif'%(t,FOTO[0],FOTO[1],FOTO[2]%t)) for t in ('WL','XL')]
    for n,(x0,z0,w,h,m) in CUADROS.items():
        nx,ny=int(w/m),int(h/m);xx,zz=np.meshgrid(x0+(np.arange(nx)+.5)*m,z0+(np.arange(ny)+.5)*m);lo,la=lonlat(xx,zz)
        E,N=[np.array(v).reshape(ny,nx) for v in transform('EPSG:4326','EPSG:32618',lo.ravel(),la.ravel())];o=np.zeros((ny,nx,3),np.float32)
        for d in S:
            b=d.bounds;k=max(1,int(m//10));a=[max(b.left,E.min()-50),max(b.bottom,N.min()-50),min(b.right,E.max()+50),min(b.top,N.max()+50)]
            if a[0]>=a[2] or a[1]>=a[3]:continue
            W=rasterio.windows.from_bounds(*a,d.transform);H=(int(W.height/k),int(W.width/k));I=d.read(window=W,out_shape=(3,*H),resampling=rasterio.enums.Resampling.average)
            c,r=(E-a[0])/(a[2]-a[0])*H[1]-.5,(a[3]-N)/(a[3]-a[1])*H[0]-.5;v=np.stack([map_coordinates(I[i].astype(np.float32),[r,c],order=1,cval=0) for i in range(3)],-1);q=(v.sum(-1)>0)&(o.sum(-1)==0);o[q]=v[q]
        # nubes y sus sombras: se rellenan con lo que hay alrededor (solo manchas grandes y completamente blancas)
        nu=binary_opening(o.min(-1)>225,iterations=max(2,int(90/m)))
        nu=binary_dilation(nu,iterations=max(3,int(260/m)))
        if nu.any():
            _,ix=distance_transform_edt(nu,return_indices=True);rr=np.random.default_rng(1).normal(0,max(3,int(200/m)),(2,ny,nx)).astype(int);o=np.where(nu[...,None],o[np.clip(ix[0]+rr[0]*0,0,ny-1),np.clip(ix[1],0,nx-1)],o)
            for i in range(3):
                from scipy.ndimage import gaussian_filter
                o[...,i]=np.where(nu,gaussian_filter(o[...,i],max(3,120/m)),o[...,i])
        Image.fromarray(o.clip(0,255).astype(np.uint8)).save(D+'/'+n+'.png')
def relieve(D):
    import numpy as np,requests
    from PIL import Image
    z=11;n=2**z;x0,z0,w,h,_=CUADROS['lejos'];nx,ny=RELI
    tx=lambda l:(l+180)/360*n*256;ty=lambda l:(1-math.log(math.tan(math.radians(l))+1/math.cos(math.radians(l)))/math.pi)/2*n*256
    T={};a=np.zeros((ny,nx))
    for j in range(ny):
        for i in range(nx):
            lo,la=lonlat(x0+w*i/(nx-1),z0+h*j/(ny-1));X,Y=int(tx(lo)),int(ty(la));k=(X//256,Y//256)
            if k not in T:T[k]=np.asarray(Image.open(io.BytesIO(requests.get('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'%(z,*k),timeout=60).content)).convert('RGB')).astype(float)
            p=T[k][Y%256,X%256];a[j,i]=p[0]*256+p[1]+p[2]/256-32768
    Image.fromarray(np.clip((a-2548)/6,0,255).astype(np.uint8)).save(D+'/relieve.png');print('relieve',a.min(),a.max())
CUADROS={'cerca':(-5200,-4600,10400,9200,8),'lejos':(-22000,-20000,44000,40000,32)};RELI=(276,251)

# ---------- armar ----------
def arma(D):
    import numpy as np
    from PIL import Image
    from shapely.geometry import shape,Polygon,LineString,Point,box
    from shapely import transform as tr
    from shapely.ops import unary_union
    def lee(n):
        o=[]
        for r in json.load(open(D+'/'+n+'.json')):
            r['g']=tr(shape(r['geometry']),lambda c:np.column_stack(xz(c[:,0],c[:,1])));r['n']=(r.get('names') or {}).get('primary') or '';r['c']=r.get('class');r['s']=r.get('subtype');o.append(r)
        return o
    EB,SG,IN,LU=[lee(n) for n in ('building','segment','infrastructure','land_use')]
    q=lambda v:int(round(v/U));b64=lambda a:base64.b64encode(a.tobytes()).decode()
    Z=Polygon([((x-7000)/G['S'],(y-4300)/G['S']) for x,y in json.load(open(R+'data/zona_foto.json'))])
    im=np.asarray(Image.open(D+'/cerca.png').convert('RGB'));cx0,cz0,_,_,cm=CUADROS['cerca']
    def color(x,z):
        i,j=int((x-cx0)/cm),int((z-cz0)/cm)
        return im[j,i] if 0<=i<im.shape[1] and 0<=j<im.shape[0] else (128,120,115)
    pistas=[LineString([((p['x'] if isinstance(p,dict) else p[0])-7000,(p['y'] if isinstance(p,dict) else p[1])-4300) for p in (G['rw'][a],G['rw'][b])]) for a,b in (('14L','32R'),('14R','32L'))]
    pistas=[tr(l,lambda c:c/G['S']) for l in pistas]
    plata=unary_union([r['g'].buffer(0) for r in IN if r['c']=='apron']);calles=unary_union([r['g'].buffer(14) for r in IN if r['c']=='taxiway' and r['g'].geom_type=='LineString']+[l.buffer(60) for l in pistas]);duro=unary_union([plata,calles]);duroI=duro.buffer(2)
    rnd=random.Random(26)

    # --- edificios ---
    T1=next(r for r in EB if r['n']=='Terminal T1')['g'].buffer(0);T2=next(r for r in EB if 'Puente A' in r['n'])['g'].buffer(0)
    def parte(T,d): # separa el cuerpo de los puentes fijos, que son angostos
        c=T.buffer(-d,join_style=2).buffer(d,join_style=2);c=max(getattr(c,'geoms',[c]),key=lambda g:g.area)
        return c,[g for g in getattr(T.difference(c.buffer(.5,join_style=2)),'geoms',[]) if g.area>40]
    C1,A1=parte(T1,5.5);C2,A2=parte(T2,8)
    puertas=[(r['g'].x,r['g'].y,(r.get('source_tags') and dict(r['source_tags']).get('ref')) or '') for r in IN if r['c']=='airport_gate']
    pol=lambda g,t=.25:[[round(x,1),round(y,1)] for x,y in g.simplify(t).exterior.coords[:-1]]
    ED=[];CA=[]
    Ti=[C1,C2]
    def alto(r,a):
        n=r['n'].lower();c=r['c'] or '';f=r.get('num_floors')
        if r.get('height'):return r['height']
        if f:return f*3.1+.8
        if c=='hangar':return 14 if a>1500 else 9
        if c in('roof','carport','storage_tank'):return {'roof':5,'carport':3,'storage_tank':9}[c]
        if c=='apartments':return 5*2.7+1 if a<900 else 15.2
        if c in('warehouse','industrial') or a>1800:return 9.5
        if c in('house','residential','detached','terrace'):return rnd.choice([2,2,3,3,3,4])*2.75+.4
        if a>500:return rnd.choice([6.5,8,9,11])
        return rnd.choice([1,2,2,2,3,3,3,3,4,4,5] if a>45 else [1,1,2])*2.75+.4
    cont={}
    for r in EB:
        g=r['g'].buffer(0);a=g.area;esri='Esri' in r['sources'][0]['dataset'];osm=r['sources'][0]['dataset']=='OpenStreetMap'
        if g.is_empty or a<25 or r['g'] is None:continue
        if g.geom_type!='Polygon':g=max(g.geoms,key=lambda x:x.area)
        c=g.representative_point();en=Z.contains(c);d=0 if en else Z.distance(c)
        if r['n']=='Terminal T1' or 'Puente A' in r['n']:continue
        if any(t.intersects(c) for t in Ti):continue
        if esri and a>15000 and d<400:continue
        if en and not osm and (g.intersection(duroI).area>.15*a or (esri and a>6000)):continue # aviones que la máquina tomó por edificios, y lotes
        if d>1650 and not(d<3000 and a>260):continue
        rgb=color(c.x,c.y);rr=g.minimum_rotated_rectangle;ra=rr.area or 1;h=alto(r,a)
        if en or a>900 or (a>250 and a/ra<.72):
            k='t' if 'Torre de Control' in r['n'] else 'c' if ('Carga' in r['n'] or 'Cargo' in r['n']) and a>1500 else 'h' if r['c']=='hangar' or (en and a>2600 and r['c'] is None and not r['n']) else 'd' if r['c']=='storage_tank' else 'r' if r['c'] in('roof','carport') else 'g'
            p=g.simplify(.4 if en else .8);ED.append([k,round(h,1),int(rgb[0])>>4,int(rgb[1])>>4,int(rgb[2])>>4,r['n'] if en and r['n'] else 0,[q(v) for xy in p.exterior.coords[:-1] for v in xy],d])
        else:
            P=list(rr.exterior.coords);e=[math.dist(P[0],P[1]),math.dist(P[1],P[2])];s=math.sqrt(a/ra) if a/ra>.8 else math.sqrt(a/ra)*.99
            w,l=e;an=math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0]);o=rr.centroid
            v=int(np.clip(round((int(rgb[0])+int(rgb[1])+int(rgb[2]))/3/255*7.99-.5),0,7));wr=1 if int(rgb[0])-int(rgb[2])>22 else 0
            CA.append((d,q(o.x),q(o.y),min(255,round(w*s*4)),min(255,round(l*s*4)),int(round((an%math.pi)/math.pi*256))%256,min(15,max(1,round(h/2.75)))<<4|v<<1|wr))
        cont[r['sources'][0]['dataset']]=cont.get(r['sources'][0]['dataset'],0)+1
    CA=[c for c in CA if c[0]<900];ED=[e for e in ED if e[-1]<1100];CA.sort();ED.sort(key=lambda e:e[-1]);nz=sum(e[-1]==0 for e in ED);[e.pop() for e in ED]
    ca=np.zeros(len(CA),dtype=[('x','<i2'),('z','<i2'),('w','u1'),('l','u1'),('a','u1'),('h','u1')])
    for i,c in enumerate(CA):ca[i]=c[1:]

    # --- vías ---
    CL={'trunk':0,'primary':1,'secondary':2,'tertiary':3,'residential':4,'living_street':4,'unclassified':5,'service':6,'busway':1}
    ANC=[10.5,9.6,8.4,7.2,6,7.4,5]
    lotes=[r for r in IN if r['c'] in('parking','parking_space') and r['g'].geom_type in('Polygon','MultiPolygon')];LOT=unary_union([r['g'].buffer(0) for r in lotes])
    cuenta={}
    seg=[r for r in SG if r['c'] in CL and r['g'].geom_type=='LineString' and r['s']=='road']
    for r in seg:
        for p in {(round(x,2),round(y,2)) for x,y in r['g'].coords}:cuenta[p]=cuenta.get(p,0)+1
    cerca=unary_union([plata.buffer(16),C1.buffer(26),C2.buffer(20)]);VI=[];SV=[]
    for r in seg:
        g=r['g'];d=Z.distance(g);k=CL[r['c']]
        if d>(1650 if k in(4,6) else 3000):continue
        lr=[l for l in r.get('level_rules') or [] if l['value']];niv=0
        aire=k==6 and Z.intersects(g) and g.intersection(LOT.buffer(4)).length<.3*g.length and (g.intersection(cerca).length>.45*g.length)
        fl=[f for f in r.get('road_flags') or []];w=ANC[k]
        wr=r.get('width_rules')
        if wr and 3<=wr[0]['value']<=30:w=wr[0]['value']
        ow=1 if any(a['access_type']=='denied' and (a.get('when') or {}).get('heading')=='backward' for a in r.get('access_restrictions') or []) else 0
        if r['subclass'] in('parking_aisle','driveway','alley'):k=7;w=5
        if ow and k in(1,2,3):w=min(w,8.4)
        if k==5 and r['n'] in('Llegadas','Salidas'):w=5.4
        # se simplifica sin perder los cruces
        P=[(round(x,2),round(y,2)) for x,y in g.coords];dn=[abs(x)<4880 and abs(y)<4880 for x,y in P]
        if not all(dn):
            i=dn.index(True) if any(dn) else 0;j=i
            while j<len(P) and dn[j]:j+=1
            P=P[i:j]
            if len(P)<2:continue
        co=[0]
        for a,b in zip(P,P[1:]):co.append(co[-1]+math.dist(a,b))
        T=co[-1] or 1;lim=[0]+[i for i in range(1,len(P)-1) if cuenta[P[i]]>1]+[len(P)-1];ix=[0]
        for a,b in zip(lim,lim[1:]):
            s=list(LineString(P[a:b+1]).simplify(.3).coords) if b-a>1 and P[a]!=P[b] else P[a:b+1];j=a
            for p in s[1:]:
                while j<b and P[j+1]!=tuple(p):j+=1
                j=min(b,j+1);ix.append(j)
        ix=sorted(set(ix))
        # altura: el viaducto de Salidas y los puentes que de verdad pasan por encima de otra vía
        def y(s):
            f=s/T
            for l in lr:
                a,b=l.get('between') or (0,1)
                if l['value']!=1:continue
                if r['n']=='Salidas':
                    if a==0 and b==1:return 6.2
                    t=(f if a>0 else 1-f);return 6.2*min(1,max(0,t*1.02))
                if a<=f<=b and T*(b-a)>30:e=min(f-a,b-f)*T;return 5.6*min(1,e/ min(45,T*(b-a)*.4))
            return 0
        o=[]
        if lr:
            n=max(2,int(T/14));cs=sorted({*[co[i] for i in ix],*[T*i/n for i in range(n+1)]})
            ln=LineString(P);o=[(ln.interpolate(s).x,ln.interpolate(s).y,y(s)) for s in cs]
        else:o=[(*P[i],0) for i in ix]
        tun=any(l['value']==-1 for l in lr)
        (SV if aire else VI).append((d,k|ow<<4|(1 if any(v[2]>0 for v in o) else 0)<<5|(1 if tun else 0)<<6,round(w*10),[(q(a),q(b),round(c*10)) for a,b,c in o],r['n']))
    def vias(L,alt):
        f=[]
        for _,k,w,P,_n in L:
            f+=[k,w,len(P)]
            for a,b,c in P:f+=[a,b]+([c] if k&32 else [])
        return np.array(f,dtype='<i2')
    VI.sort(key=lambda v:v[0])
    # solo la cercanía: vías menores hasta 900 m del aeropuerto y las grandes hasta 2,2 km
    VI=[v for v in VI if Z.distance(LineString([(p[0]*U,p[1]*U) for p in v[3]]))<(2200 if (v[1]&15)<=2 else 900)]

    # --- suelo: plataformas, parqueaderos, zonas verdes, muros ---
    def anillos(L,t,amin,dm):
        o=[]
        for g in L:
            for p in getattr(g,'geoms',[g]):
                if p.geom_type!='Polygon' or p.area<amin or Z.distance(p)>dm:continue
                p=p.simplify(t)
                if p.is_empty or p.geom_type!='Polygon':continue
                c=[q(v) for xy in p.exterior.coords[:-1] for v in xy];o+=[len(c)//2,*c]
        return np.array(o,dtype='<i2')
    verde=[r['g'].buffer(0) for r in LU if r['c'] in('grass','park','pitch','garden','recreation_ground','playground','dog_park','golf_course','flowerbed','meadow')]
    muros=[]
    for r in IN:
        if r['c'] in('fence','wall','barrier') and r['g'].geom_type=='LineString' and Z.distance(r['g'])<500 and r['g'].length>12:
            p=[q(v) for xy in r['g'].simplify(.6).coords for v in xy];muros+=[len(p)//2,*p]
    brazos=[[pol(g,.4),i] for i,L in ((1,A1),(2,A2)) for g in L]
    # parqueadero techado o en edificio no; los carros van a lado y lado de cada pasillo
    fo={}
    for n,cal in (('cerca',58),('lejos',55)):
        b=io.BytesIO();Image.open(D+'/'+n+'.png').convert('RGB').save(b,'WEBP',quality=cal,method=6);fo[n]=base64.b64encode(b.getvalue()).decode()
    b=io.BytesIO();Image.open(D+'/relieve.png').save(b,'PNG');fo['relieve']=base64.b64encode(b.getvalue()).decode()
    O={'v':REL,'U':U,'cuadros':{k:list(v[:4]) for k,v in CUADROS.items()},'reli':RELI,'t1':pol(C1,.3),'t2':pol(C2,.3),'brazos':brazos,'puertas':[[round(a,1),round(b,1),c] for a,b,c in puertas],
       't1alto':pol(max(getattr(C1.buffer(-31).buffer(31),'geoms',[C1.buffer(-31).buffer(31)]),key=lambda g:g.area),1.2),'nz':nz,'edi':ED,'casas':b64(ca),'vias':b64(vias(VI,1)),'serv':b64(vias(SV,1)),'plata':b64(anillos([plata],.5,200,0)),'lotes':b64(anillos([r['g'].buffer(0) for r in lotes],.6,150,900)),'verde':b64(anillos(verde,.8,120,1650)),'muros':b64(np.array(muros,dtype='<i2')),'fotos':fo}
    t=json.dumps(O,ensure_ascii=False,separators=(',',':'));open(R+'data/entorno.json','w',encoding='utf-8').write(t)
    print('entorno.json',len(t)//1024,'KB',{k:len(json.dumps(v))//1024 for k,v in O.items()},'edificios',len(ED),'casas',len(CA),cont,'vías',len(VI),'servicio',len(SV),'brazos',len(A1),len(A2))
if __name__=='__main__':
    if len(sys.argv)!=3 or sys.argv[1] not in('--baja','--fotos','--arma'):raise SystemExit(__doc__)
    {'--baja':baja,'--fotos':lambda d:(fotos(d),relieve(d)),'--arma':arma}[sys.argv[1]](sys.argv[2])
