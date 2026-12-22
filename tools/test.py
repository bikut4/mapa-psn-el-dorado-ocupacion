# -*- coding: utf-8 -*-
"""Prueba de humo del menú y las tres páginas.  Uso: python3 -I tools/test.py [--shot]
Abre el menú y cada página en teléfono, horizontal y computador y revisa que no haya errores
de JavaScript y que lo esencial responda."""
import os,sys
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
U='file://'+R
def abre(pg,d):
    pg.goto(U+d+'/index.html');pg.wait_for_timeout(1600)
    g=pg.evaluate("!!(window.__guia&&__guia.abierta())")
    pg.evaluate("window.__guia&&__guia.cierra();document.getElementById('closeHelp').click()");pg.wait_for_timeout(300)
    return g
VPS=[('telefono',{'width':390,'height':800},True),
     ('horizontal',{'width':880,'height':420},True),
     ('computador',{'width':1440,'height':900},False)]
fallos=[]
with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':os.environ['PW_CHROME']} if os.environ.get('PW_CHROME') else {}))
    for nombre,vp,tactil in VPS:
        c=b.new_context(viewport=vp,has_touch=tactil);pg=c.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:m.type=='error' and 'net::' not in m.text and errs.append(m.text[:200]))
        pg.route('**/*arcgisonline.com/**',lambda r:r.abort())
        pg.route('**/*tile.openstreetmap.org/**',lambda r:r.abort())
        # v119: la prueba no depende de lo que el robot tenga hoy en la rama envivo (semana real, fotos)
        pg.route('**/raw.githubusercontent.com/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
        pg.goto(U+'index.html');pg.wait_for_timeout(300)
        menu=pg.evaluate("document.querySelectorAll('a.card:not(.ext)').length")
        pg.click('a.c-restr');pg.wait_for_timeout(1600)
        menu=menu==8 and pg.evaluate("PAGINA")=='restr'
        guia=pg.evaluate("!!(window.__guia&&__guia.abierta())")   # v89: la guía se abre sola la primera vez
        pg.evaluate("__guia.cierra();document.getElementById('closeHelp').click()");pg.wait_for_timeout(300)
        guia=guia and pg.is_visible('#openRules')
        esq=pg.evaluate("!window.__geoOn")
        sinZoom=not pg.is_visible('#toolsDock')
        n=pg.evaluate("Object.keys(nodes).length")
        pg.evaluate("handleNodeTap('38');state.cat='E';render()");pg.wait_for_timeout(300)
        afecta=pg.evaluate("computeAllAffected().size")
        # v92: una sola PSN de entrada; «Varias PSN» suma; la tarjeta sale también con el dedo
        una=pg.evaluate("handleNodeTap('45');const a=state.selected.length===1;setMulti(true);handleNodeTap('38');const b=state.selected.length===2;setMulti(false);a&&b&&state.selected.length===1&&!!popId")
        menu=menu and una
        # ajustes propios: lo que se cambia aquí no pasa a las otras páginas
        pg.evaluate("LAY.lbl=false;savePR()")
        abre(pg,'linea-del-tiempo')
        esq=esq and pg.evaluate("!window.__geoOn") and pg.evaluate("LAY.lbl")
        pg.evaluate("document.getElementById('modoRow').querySelector('[data-m=linea]').click()");pg.wait_for_timeout(1400)
        lin=pg.evaluate("LIN.on&&LIN.stays?LIN.stays.length:0")
        pg.evaluate("document.querySelector('#linSrc button[data-s=oper]').click()");pg.wait_for_timeout(1200)
        oper=pg.evaluate("LIN.stays.length"); pasos=pg.evaluate("LIN.n")
        pg.evaluate("document.querySelector('#linSrc button[data-s=semana]').click()");pg.wait_for_timeout(1500)
        sem=pg.evaluate("LIN.stays.length"); semp=pg.evaluate("LIN.n")
        pg.evaluate("document.getElementById('openLayers').click()");pg.wait_for_timeout(400)
        capas=pg.is_visible('#layersPanel')
        pg.evaluate("document.getElementById('openLayers').click()")
        guia=abre(pg,'edicion') and guia
        # v89: Edición solo con la visual: los botones de Zoom y vista arriba, sin buscador ni reglas
        edz=pg.is_visible('#toolsMenu') and pg.evaluate("PAGINA")=='edit' and not pg.is_visible('#go') and not pg.is_visible('#zrules')
        menu=menu and sinZoom and edz
        abre(pg,'ocupacion')
        esq=esq and pg.evaluate("!window.__geoOn")
        pg.evaluate("document.getElementById('modoRow').querySelector('[data-m=ocu]').click()");pg.wait_for_timeout(1000)
        ocup=pg.is_visible('#ocuPanel')
        pg.evaluate("document.getElementById('perBox').open=true;document.getElementById('perBox').dispatchEvent(new Event('toggle'))")
        pg.wait_for_timeout(3000)
        per=pg.evaluate("PERD?PERD.stays.length:0"); perp=pg.evaluate("PERD?PERD.n:0")
        perc=pg.evaluate("document.querySelectorAll('#perConc .an-c').length")
        permx=pg.evaluate("PERD?Math.max(...PERD.niv):0"); permn=pg.evaluate("PERD?Math.min(...PERD.niv):0")
        # v88: un mantenimiento cierra la PSN en la simulación y el análisis técnico corre
        pg.evaluate("MANT=[{id:'t',motivo:'prev',alc:'psn',lista:'71',ef:'cerrada',ini:mantLocal(PERD.t0),fin:mantLocal(PERD.t0+7*86400)}];mantCambio()")
        pg.wait_for_timeout(500)
        mant=pg.evaluate("PERD.stays.filter(s=>s.psn==='71').length")==0
        pg.evaluate("ANL.rap='7d';anlRapido('7d');anlAbrir(true)");pg.wait_for_timeout(4000)
        anl=pg.evaluate("ANLR?ANLR.mant.lista.length:0")==1 and pg.evaluate("document.querySelectorAll('#anlOut .anl-sec').length")>=6
        pg.evaluate("anlAbrir(false);MANT=[];mantCambio()")
        menu=menu and mant and anl
        # v121: Plataforma: todas las PSN tienen ruta a las cuatro pistas, y el traslado y la llegada responden
        abre(pg,'plataforma')
        plat=pg.evaluate("""(()=>{let mal=0;for(const r of ['14L','32R','14R','32L'])for(const id in __plat.PLT.psn){const o=__plat.opciones(id,r);if(!o.length||!o.every(x=>x.m>0))mal++;}
          const a=__plat.opciones('31','32R')[0].s==='15'&&__plat.opciones('31','14L')[0].s==='16'&&__plat.opciones('107','14L')[0].s==='33';
          document.querySelector('#plModo [data-m=tras]').click();handleNodeTap('45');handleNodeTap('104');const t=__plat.ruta().m>500;
          document.querySelector('#plModo [data-m=lleg]').click();const l=__plat.ruta().m>100;return mal===0&&a&&t&&l&&!!window.__geoOn;})()""")
        menu=menu and plat and pg.is_visible('#plPanel')
        # v125: editor de textos: un cambio se ve en la aplicación (fijo, con dato y en la guía) y se puede volver al original
        pg.goto(U+'textos/index.html');pg.wait_for_timeout(300)
        txt=pg.evaluate("document.querySelectorAll('.it').length")>=60
        pg.evaluate("TXT.pon('Filtros','Filtrado');TXT.pon('Quedan {1} aviones','Van {1}');TXT.ponPaso('restr|El menú',{t:'Otro',d:'[a]'},{t:'El menú',d:''})")
        abre(pg,'restricciones')
        txt=txt and pg.evaluate("(()=>{toast('Quedan 5 aviones');const a=TXT.paso('restr','El menú','')[0]==='Otro';return new Promise(r=>setTimeout(()=>{const t=document.body.textContent;const b=t.includes('Filtrado')&&t.includes('Van 5')&&!PRISTINE.body.includes('Filtrado');TXT.borra();r(a&&b&&!document.body.textContent.includes('Filtrado'));},60));})()")
        menu=menu and txt
        ok=(guia and menu and esq and n>130 and afecta>0 and ocup and lin>0 and oper>300 and pasos==96 and sem>2000 and semp==336 and capas
            and per>2000 and perp==336 and perc>=5 and permn>10 and permx<=137 and not errs)
        print(('OK  ' if ok else 'FALLA')+'  %-11s textos=%s plataforma=%s guía=%s manto/análisis=%s menú=%s esquema=%s nodos=%d afecta=%d ocup=%s medido=%d día=%d/%d semana=%d/%d periodo=%d/%d (%d-%d, %d conclusiones) capas=%s %s'%(
              nombre,txt,plat,guia,mant and anl,menu,esq,n,afecta,ocup,lin,oper,pasos,sem,semp,per,perp,permn,permx,perc,capas,('errores:'+str(errs[:2]) if errs else '')))
        if not ok:fallos.append(nombre)
        if '--shot' in sys.argv:pg.screenshot(path=R+'tools/_shot_'+nombre+'.png')
        c.close()
    b.close()
sys.exit(1 if fallos else 0)
