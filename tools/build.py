# -*- coding: utf-8 -*-
"""Arma el menú (index.html) y las tres páginas desde src/ y data/.  Uso:  python3 -I tools/build.py [--check]"""
import io,os,sys,glob,re,json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
def leer(p):return io.open(R+p,encoding='utf-8').read()
def cadena(s):
    """El JSON va como texto y se abre con JSON.parse: el navegador lo lee bastante
    más rápido que si fuera un objeto escrito dentro del código."""
    s=(s.replace('\\','\\\\').replace("'","\\'").replace('\r','')
        .replace('\n','\\n').replace('\u2028','\\u2028').replace('\u2029','\\u2029')
        .replace('</','<\\/'))
    return "JSON.parse('"+s+"')"
def datos(txt):
    def sub(m):
        n=m.group(1);f=R+'data/'+n+'.json'
        if not os.path.exists(f):raise SystemExit('falta '+f)
        crudo=io.open(f,encoding='utf-8').read().strip()
        # emb se reescribe al descargar la versión editada: tiene que quedar como literal
        return crudo if n=='emb' else cadena(crudo)
    return re.sub(r'/\*@([a-z0-9_]+)@\*/',sub,txt)
js=''.join(leer('src/js/'+os.path.basename(f)) for f in sorted(glob.glob(R+'src/js/*.js')))
# v156: el entorno real pesa 1,9 MB y solo lo usa la simulación: en las demás páginas queda vacío
assert js.count('/*@@ENTORNO@@*/null')==1 and js.count('/*@@FOTOPISO@@*/null')==1
# v171: el piso limpio de la simulación, también como fondo del mapa: qué cuadros hay y una versión que cambia con la foto
import base64,hashlib
FP=json.loads(leer('data/foto_piso.json'));assert js.count("/*@@PISOIND@@*/{a:[],b:[],v:''}")==1
def firma():
    h=hashlib.sha1(leer('data/foto_piso.json').encode())
    for f in sorted(glob.glob(R+'simulacion/piso/[ab]*.webp')):h.update((os.path.basename(f)+str(os.path.getsize(f))).encode())
    return h.hexdigest()[:8]
js=js.replace("/*@@PISOIND@@*/{a:[],b:[],v:''}",json.dumps({'a':FP['a'],'b':FP['b'],'v':firma()},separators=(',',':')))
N0=base64.b64decode(FP['n0']);N0F=R+'simulacion/piso/n0.webp'
if '--check' not in sys.argv and (not os.path.exists(N0F) or open(N0F,'rb').read()!=N0):open(N0F,'wb').write(N0)
# v188: los puentes, ya recogidos (rotonda y punta), en metros del mapa
assert js.count('/*@puentes_recogidos@*/')==1
js=js.replace('/*@puentes_recogidos@*/',json.dumps([[round(p['r'][0]+3500,1),round(p['r'][1]+2150,1),round(p['c'][0]+3500,1),round(p['c'][1]+2150,1)] for p in json.loads(leer('data/puentes.json'))['puentes']],separators=(',',':')))
# los brazos cortos de la Terminal 2, que en la foto quedaron debajo de los puentes extendidos
assert js.count('/*@brazos_t2@*/')==1
js=js.replace('/*@brazos_t2@*/',json.dumps([[[round(x+3500,1),round(z+2150,1)] for x,z in q] for q,t,*_ in json.loads(leer('data/puentes.json'))['brazos'] if t==2 and len(q)==4 and max(a[0] for a in q)-min(a[0] for a in q)<16],separators=(',',':')))
js=datos(js)
# v82: una página por sección, cada una en su carpeta, y el menú inicial en la raíz
PAGINAS=[('restr','restricciones','Restricciones'),('ocu','ocupacion','Ocupación'),('linea','linea-del-tiempo','Línea del tiempo'),('edit','edicion','Edición'),('vivo','tiempo-real','Operación en tiempo real'),('plat','plataforma','Plataforma y spots'),('sim','simulacion','Simulación 3D y X-Plane'),('term','terminal','Interior de la terminal'),('notam','notam','NOTAM del aeropuerto')]
TIT='<title>El Dorado · Mapa real de posiciones (PSN)</title>'
# v96: el manual de estilo (src/estilo.js) va dentro del menú y de cada página
EST=leer('src/estilo.js')
# v128: textos editables: src/textos.js va en todas las páginas; el editor (textos/) lleva la lista
# de textos sacada del código (tools/textos.py) y los pasos de las guías
TXJ=leer('src/textos.js')
# v140: la clave de los módulos de edición va siempre después de los textos (mismo lugar en todas las páginas)
CLV=leer('src/clave.js');TXJ+=CLV
# v150: la foto de fondo (src/foto.js) va en el menú y en las páginas del mapa: la zona del aeropuerto
# (data/zona_foto.json, en unidades del mapa) y los puntos de más detalle pasan a longitud y latitud
G=json.loads(leer('data/geo_mapa.json'))
def ll(p):return [round(G['lon0']+(p[0]/G['S']+G['EMIN'])/G['KX'],6),round(G['lat0']+(G['NMAX']-p[1]/G['S'])/G['KY'],6)]
FOT=leer('src/foto.js')
for a,b in (('/*@@ZONA@@*/[]',[ll(p) for p in json.loads(leer('data/zona_foto.json'))]),('/*@@PUNTOS@@*/[]',[ll((p['x'],p['y'])) for p in list(G['pos'].values())+G['spots']])):
    assert FOT.count(a)==1,a;FOT=FOT.replace(a,json.dumps(b,separators=(',',':')))
LOC=leer('src/locales.js')+leer('src/controles.js') # v184: módulos y filtros (CTRL), en los mismos sitios; v176: nombres de los locales; va en todas las páginas y en el interior 3D
sys.path.insert(0,R+'tools');sys.dont_write_bytecode=True;import textos,locales
def incr(o):return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('</','<\\/').replace('\u2028','').replace('\u2029','')
menu=leer('src/menu.html');assert '/*@@ESTILO@@*/' in menu and '/*@@TEXTOS@@*/' in menu
menu=menu.replace('/*@@TEXTOS@@*/',TXJ)
salida={'index.html':menu.replace('/*@@ESTILO@@*/',EST+FOT),'manifest.webmanifest':leer('src/pwa/manifest.webmanifest')}
for m,d,nom in PAGINAS:
    head=leer('src/head.html');assert TIT in head
    head=head.replace(TIT,'<title>El Dorado · '+nom+' (PSN)</title>')
    j=js.replace("'/*%PAGINA%*/'","'"+m+"'",1)
    if m=='edit':assert j.count('/*@@LOCALES@@*/[]')==1;j=j.replace('/*@@LOCALES@@*/[]',incr(locales.lista(R)))
    if m=='sim':j=j.replace('/*@@ENTORNO@@*/null',cadena(leer('data/entorno.json')),1).replace('/*@@FOTOPISO@@*/null',cadena(leer('data/foto_piso.json')),1) # v158: la foto del piso
    # cada parte ya termina en salto de línea; se pegan tal cual
    salida[d+'/index.html']=(head+'<style>\n'+leer('src/styles.css')+'</style>\n'+
        leer('src/body.html')+'<script>\n'+EST+FOT+TXJ+LOC+j+'</script>\n'+leer('src/tail.html'))
salida['simulacion/puente_xplane.py']=leer('src/xplane/puente_xplane.py') # v154: se descarga desde la página
ed=leer('src/textos.html')
for a,b in (('/*@@ESTILO@@*/',EST),('/*@@TEXTOS@@*/',TXJ),('/*@@CATALOGO@@*/[]',incr(textos.catalogo(R))),('/*@@PASOS@@*/null',textos.pasos_js(leer('src/js/29-guia.js'))),('/*@@PASOSW@@*/null',textos.pasos_swing(leer('src/vendor/swing-gate.html')))):
    assert ed.count(a)==1,a;ed=ed.replace(a,b)
salida['textos/index.html']=ed
# v151: Centro de turno, aplicación aparte (src/turno/) que toma de src/js/ las reglas y los criterios
import turno
salida['turno/index.html']=turno.arma(leer,datos,cadena,EST,TXJ)
# v174: guía para pasajeros, aplicación aparte (src/guia/)
import guia
salida['guia/index.html']=guia.arma(leer,cadena,EST,TXJ)
# v106: copia de la app de Swing gate (bikut4/mapa-psn-el-dorado, swing-gate/index.html) para verla
# dentro de Operación en tiempo real. Se le agrega un puente: no guarda nada y recibe los vuelos.
sg=leer('src/vendor/swing-gate.html');assert '</head>' in sg and '</body>' in sg
sg=sg.replace('<head>','<head>\n'+leer('src/vendor/swing-puente-head.html'),1) if '<head>' in sg else sg.replace('</head>',leer('src/vendor/swing-puente-head.html')+'</head>',1)
ANC="const pop={psn:null,acc:'des',tipo:'nal'};";assert sg.count(ANC)==1
sg=sg.replace(ANC,ANC+"\nwindow.__sgSet=function(acc,t){if(acc){st.acc=acc;st.ej=false;st.hoy=true;}if(t!=null)st.t=t;};/* v106: puente con tiempo real */",1)
k=sg.rfind('</body>');sg=sg[:k]+leer('src/vendor/swing-puente-tail.html')+sg[k:]
salida['tiempo-real/swing.html']=sg
# v160: el interior de la terminal es esa misma app con el modelo de src/terminal/3d/ (terminal/terminal3d.js, tools/terminal3d.sh)
tm=leer('src/vendor/swing-gate.html').replace('<head>','<head>\n<script>\n'+LOC+'</script>\n'+leer('src/vendor/terminal-puente-head.html'),1)
for a,b in ((ANC,ANC+"\nwindow.__sgSet=function(acc,t){st.acc=acc;st.ej=false;st.hoy=true;if(t!=null)st.t=t;};"),
    ("rango(){if(!st.acc.length)return [0,1440];","vuelosT:()=>window.__vuelosT||[],rango(){return [0,1440];"),
    ("const mira=()=>{","const mira=()=>{carga();if(V3){V3.modo('todo');V3.ver(true)}return;"),
    ("const L=['','https://bikut4.github.io/mapa-psn-el-dorado/swing-gate/'],","const L=[''],"),("trae('sg3d-gente.js')","trae('gente.js')"),("trae('sg3d.js')","trae('terminal3d.js')")):
    assert tm.count(a)==1,a;tm=tm.replace(a,b)
k=tm.rfind('</body>');tm=tm[:k]+leer('src/vendor/terminal-puente-tail.html')+tm[k:]
salida['terminal/interior.html']=tm
# v164: el mismo interior para la simulación, como texto en un archivo aparte: se abre dentro de simulacion/ (53a-sim-interior.js) y también sirve con doble clic
import json as _js
ti=tm.replace('<head>','<head>\n<script>window.__anfitrion=parent.__anfHO</script>\n'+leer('src/vendor/terminal-puente-sim.html'),1)
for a in ("trae('gente.js')","trae('terminal3d.js')"):assert ti.count(a)==1;ti=ti.replace(a,a.replace("('","('../terminal/"))
salida['terminal/interior.js']='window.__INTERIOR='+_js.dumps(ti,ensure_ascii=False).replace('\u2028','\\u2028').replace('\u2029','\\u2029')+';\n'
# v83: el trabajador de la app instalable lleva una versión que cambia si cambia cualquier página
import hashlib
ver=hashlib.sha1(''.join(salida[k] for k in sorted(salida)).encode('utf-8')).hexdigest()[:10]
salida['sw.js']=leer('src/pwa/sw.js').replace('/*%VER%*/',ver,1)
if '--check' in sys.argv:
    malos=[f for f,t in salida.items() if not os.path.exists(R+f) or leer(f)!=t]
    print('IGUAL' if not malos else 'DISTINTO: '+', '.join(malos))
    sys.exit(1 if malos else 0)
for f,t in salida.items():
    os.makedirs(os.path.dirname(R+f),exist_ok=True)
    io.open(R+f,'w',encoding='utf-8').write(t)
    print(f+' armado:',len(t),'bytes')
