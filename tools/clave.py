# -*- coding: utf-8 -*-
"""v140: cambia la clave de los módulos de edición.  Uso:  python3 -I tools/clave.py [otros archivos]
La pide sin mostrarla y guarda SOLO su huella (PBKDF2-SHA256 con sal nueva).  Nunca la escribas en un
archivo, un commit ni una prueba: el repositorio es público.
Escribe en src/clave.js y src/vendor/swing-gate.html; suma como argumentos las copias de los otros
repositorios (mapa-psn-el-dorado: src/clave.js y swing-gate/index.html; restricciones-psn-el-dorado:
src/clave.js), para que las tres aplicaciones queden con la misma clave.  Después, arma cada uno."""
import getpass,hashlib,io,os,re,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
N=300000
RX=re.compile(r"var H=\{s:'[0-9a-f]*',n:\d+,h:'[0-9a-f]*'\};")
a=(getpass.getpass('Clave nueva: ') if sys.stdin.isatty() else sys.stdin.readline()).strip()
if sys.stdin.isatty() and a!=getpass.getpass('Otra vez: ').strip():raise SystemExit('No coinciden: no se cambió nada.')
if not 8<=len(a.encode('utf-8'))<=64:raise SystemExit('Usa entre 8 y 64 caracteres.')
s=os.urandom(16)
nueva="var H={s:'%s',n:%d,h:'%s'};"%(s.hex(),N,hashlib.pbkdf2_hmac('sha256',a.encode('utf-8'),s,N).hex())
L=[R+'src/clave.js',R+'src/vendor/swing-gate.html']+sys.argv[1:]
T=[(f,io.open(f,encoding='utf-8').read()) for f in L]
for f,t in T:
    if len(RX.findall(t))!=1:raise SystemExit('No encuentro la huella en '+f+': no se cambió nada.')
for f,t in T:
    io.open(f,'w',encoding='utf-8').write(RX.sub(nueva,t));print('huella nueva en',f)
