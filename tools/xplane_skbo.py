# -*- coding: utf-8 -*-
"""Arma data/xplane_skbo.json: puestos, calles y pistas de El Dorado (SKBO) en X-Plane, para compararlos con
nuestras PSN sin tener X-Plane abierto.
Uso: python3 -I tools/xplane_skbo.py            baja la versión recomendada de la galería oficial de escenarios
     python3 -I tools/xplane_skbo.py respuesta.json   usa una respuesta de la galería ya descargada
Solo se guardan nombres, coordenadas y rumbos (filas 1300, 1301, 1202 y 100 del apt.dat); nada del escenario 3D."""
import base64,io,json,os,re,sys,urllib.request,zipfile
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
API='https://gateway.x-plane.com/apiv1/'
def baja(ruta):
    with urllib.request.urlopen(API+ruta,timeout=90) as r:return json.loads(r.read(40_000_000))
if len(sys.argv)>1:s=json.load(open(sys.argv[1],encoding='utf-8'))
else:s=baja('scenery/%d'%int(baja('airport/SKBO')['airport']['recommendedSceneryId']))
s=s.get('scenery',s)
assert s['icao']=='SKBO',s['icao']
with zipfile.ZipFile(io.BytesIO(base64.b64decode(s['masterZipBlob']))) as z:
    i=z.getinfo('SKBO.dat');assert i.file_size<20_000_000,'archivo demasiado grande'
    txt=z.read(i).decode('utf-8','replace')
ram,calles,pis=[],set(),[]
for l in txt.splitlines():
    p=l.split()
    if not p:continue
    if p[0]=='1300':ram.append([' '.join(p[6:])[:20],round(float(p[1]),7),round(float(p[2]),7),round(float(p[3])%360,1),''])
    elif p[0]=='1301' and ram:ram[-1][4]=p[1][:1]
    elif p[0]=='1202' and p[4]!='runway' and len(p)>5 and re.fullmatch(r'[A-Z]\d{0,2}',p[5]):calles.add(p[5])
    elif p[0]=='100':pis.append(p[8]+'/'+p[17])
assert len(ram)>50 and len(pis)==2 and calles,(len(ram),pis)
d={'pack':int(s['sceneryId']),'autor':str(s['userName'])[:40],'fecha':s['dateUploaded'][:10],'pis':pis,
   'calles':sorted(calles,key=lambda c:(c[0],int(c[1:] or 0))),'ram':ram}
io.open(R+'data/xplane_skbo.json','w',encoding='utf-8',newline='\n').write(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
print('data/xplane_skbo.json: escenario %d, %d puestos, %d calles, pistas %s'%(d['pack'],len(ram),len(calles),' y '.join(pis)))
