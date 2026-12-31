#!/usr/bin/env python3
"""Arma un HTML suelto de NOTAM: el informe diario (Excel con dos hojas) o, con --analisis, la página de análisis.

Toma notam/index.html ya armado.  Para el informe le pone encima src/informe-local.html; para el análisis quita el menú de
las otras secciones y lo que necesita internet.  Funciona con doble clic y sin internet.
Uso: python3 -I tools/informe_local.py salida.html [--analisis]      (después de tools/build.py)
"""
import pathlib, re, sys
AN='--analisis' in sys.argv
R=pathlib.Path(__file__).resolve().parent.parent
h=(R/'notam/index.html').read_text(encoding='utf-8')
# sin servidor no sirven el manifiesto, los iconos ni el trabajador de la app
h,n=re.subn(r'<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>\n?','',h);assert n==3
ini='''<!-- lo único que pide a internet es la lista de NOTAM publicada, al abrir y al presionar Verificar -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src https://raw.githubusercontent.com/bikut4/mapa-psn-el-dorado-ocupacion/main/data/notam.json https://raw.githubusercontent.com/bikut4/mapa-psn-el-dorado-ocupacion/notam/notam.json">
<script>window.SOLO_INFORME=1;
/* algunos celulares no dejan guardar nada al abrir un archivo: se guarda solo mientras está abierto */
try{localStorage.setItem('psn_prueba','1');localStorage.removeItem('psn_prueba');}catch(e){(function(){var m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:function(k){return k in m?m[k]:null;},setItem:function(k,v){m[k]=String(v);},removeItem:function(k){delete m[k];},clear:function(){m={};},key:function(i){return Object.keys(m)[i]||null;},get length(){return Object.keys(m).length;}}});})();}
</script>
'''
if AN:
    ini=ini.replace('window.SOLO_INFORME=1','window.SOLO_NOTAM=1')
    fin='''<style>/* solo NOTAM: sin las otras secciones ni la foto de fondo, que necesita internet */
#modoRow,#bgFab,#openLayers,#openCfg{display:none!important}</style>
<script>document.title='Análisis de NOTAM · El Dorado';</script>
'''
else:fin=(R/'src/informe-local.html').read_text(encoding='utf-8')
h=h.replace('<title>',ini+'<title>',1)
i=h.rindex('</body>');h=h[:i]+fin+h[i:]
o=pathlib.Path(sys.argv[1]);o.write_text(h,encoding='utf-8');print(o,len(h.encode()),'bytes')
