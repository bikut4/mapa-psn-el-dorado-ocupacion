"""Arma la Simulación 3D en un solo archivo, con la terminal por dentro, para mandarla suelta y abrirla con doble clic.
Uso (después de tools/terminal3d.sh y tools/build.py):  python3 -I tools/suelto.py <salida.html>
No se publica. La foto del piso se baja de internet; lo demás va dentro."""
import json,os,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
leer=lambda f:open(R+f,encoding='utf-8').read()
interior=json.loads(leer('terminal/interior.js')[len('window.__INTERIOR='):].rstrip().rstrip(';'))
guion=lambda t:'<script>'+t.replace('</script','<\\/script')+'</script>\n'
a="window.SG3DG||trae('../terminal/gente.js'),trae('../terminal/terminal3d.js')"
assert interior.count(a)==1
interior=interior.replace(a,'0')
k=interior.index('</head>')
interior=interior[:k]+guion(leer('terminal/gente.js'))+guion(leer('terminal/terminal3d.js'))+interior[k:]
s=leer('simulacion/index.html')
t=json.dumps(interior,ensure_ascii=False).replace('</','<\\/').replace('<!--','<\\!--').replace('\u2028','\\u2028').replace('\u2029','\\u2029')
s=s.replace('<head>','<head>\n<script>window.__INTERIOR='+t+';</script>',1)
open(sys.argv[1],'w',encoding='utf-8').write(s)
print(sys.argv[1],round(len(s.encode())/1e6,1),'MB')
