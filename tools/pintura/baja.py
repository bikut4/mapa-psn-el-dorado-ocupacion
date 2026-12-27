import json,sys,urllib.request,math,concurrent.futures as cf,os,time
G=json.load(open('../../data/geo_mapa.json'));URL='https://serviciosgis.catastrobogota.gov.co/image/rest/services/imagenesfunciones/orthourbana2025funcion/ImageServer/exportImage'
def ll(x,y):return ((x*2/2+G['EMIN'])/G['KX']+G['lon0'], G['lat0']+(G['NMAX']-y)/G['KY'])
def caja(x0,y0,x1,y1,w,h,f):
    a=ll(x0,y1);b=ll(x1,y0);u=URL+'?bbox=%.8f,%.8f,%.8f,%.8f&bboxSR=4326&imageSR=4326&size=%d,%d&format=jpg&compressionQuality=92&f=image'%(*a,*b,w,h)
    for i in range(5):
        try:
            r=urllib.request.urlopen(u,timeout=60).read()
            if r[:2]!=b'\xff\xd8':raise Exception(r[:200])
            open(f,'wb').write(r);return 1
        except Exception as e:er=e;time.sleep(1+i)
    print('mal',f,er);return 0
