# -*- coding: utf-8 -*-
"""Prueba de humo del menú y las tres páginas.  Uso: python3 -I tools/test.py [--shot]
Abre el menú y cada página en teléfono, horizontal y computador y revisa que no haya errores
de JavaScript y que lo esencial responda."""
import hashlib,os,sys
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
    # se puede probar un solo tamaño: python3 -I tools/test.py telefono
    for nombre,vp,tactil in [v for v in VPS if v[0] in sys.argv] or VPS:
        c=b.new_context(viewport=vp,has_touch=tactil);pg=c.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:m.type=='error' and 'net::' not in m.text and errs.append(m.text[:200]))
        pg.route('**/*arcgisonline.com/**',lambda r:r.abort())
        pg.route('**/*catastrobogota.gov.co/**',lambda r:r.abort())
        pg.route('**/*tile.openstreetmap.org/**',lambda r:r.abort())
        # v119: la prueba no depende de lo que el robot tenga hoy en la rama envivo (semana real, fotos)
        pg.route('**/raw.githubusercontent.com/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
        pg.goto(U+'index.html');pg.wait_for_timeout(300)
        menu=pg.evaluate("document.querySelectorAll('a.card:not(.ext)').length")
        pg.click('a.c-restr');pg.wait_for_timeout(1600)
        menu=menu==13 and pg.evaluate("PAGINA")=='restr'
        guia=pg.evaluate("!!(window.__guia&&__guia.abierta())")   # v89: la guía se abre sola la primera vez
        pg.evaluate("__guia.cierra();document.getElementById('closeHelp').click()");pg.wait_for_timeout(300)
        guia=guia and pg.is_visible('#openRules')
        esq=pg.evaluate("__geoOn&&PR.bg==='pl'&&document.body.classList.contains('rst')")   # v186: Restricciones arranca en el mapa real, sobre el piso limpio
        # v140: sin clave no se abre el editor, una clave mala no sirve y la huella propia da igual que la del navegador
        # (la clave de verdad NO se escribe aquí; para probarla: PSN_CLAVE=... python3 -I tools/test.py)
        pg.click('#openRules');cl=pg.is_visible('dialog.clave') and not pg.is_visible('#rulesEd')
        pg.fill('#claveTxt','no-es-esta');pg.keyboard.press('Enter');pg.wait_for_function("document.querySelector('.cl-e').textContent",timeout=20000)
        cl=cl and not pg.evaluate("CLAVE.abierta()") and pg.evaluate("CLAVE._l('prueba','00ff10aa',1000)")==hashlib.pbkdf2_hmac('sha256',b'prueba',bytes.fromhex('00ff10aa'),1000).hex()
        if os.environ.get('PSN_CLAVE'):
            pg.fill('#claveTxt',os.environ['PSN_CLAVE']);pg.keyboard.press('Enter');pg.wait_for_selector('#rulesEd',timeout=20000)
            cl=cl and pg.evaluate("CLAVE.abierta()");pg.evaluate("sessionStorage.removeItem('psn_v140_clave')")
        else:pg.keyboard.press('Escape');cl=cl and not pg.query_selector('dialog.clave')
        guiaEd=abre(pg,'edicion');cl=cl and pg.is_visible('dialog.clave.toda');pg.keyboard.press('Escape');cl=cl and pg.is_visible('dialog.clave.toda')
        pg.goto(U+'textos/index.html');cl=cl and pg.is_visible('dialog.clave.toda')
        abre(pg,'plataforma');pg.click('#plModo [data-m=reg]');pg.click('#plReg [data-nueva]');cl=cl and pg.is_visible('dialog.clave');pg.click('dialog.clave button:text("Cancelar")')
        # v141: mantenimientos y calles cerradas también; cancelar no cambia nada
        def pide(sel):
            r=pg.evaluate("s=>{document.querySelector(s).click();return !!document.querySelector('dialog.clave')}",sel);pg.click('dialog.clave button:text("Cancelar")',timeout=3000);return r
        pg.evaluate("document.querySelector('#plModo [data-m=sal]').click();document.getElementById('plCerrSec').open=true");pg.wait_for_timeout(300)
        cl=cl and pide('#plCerr [data-cerr=A]') and not pg.evaluate("document.querySelector('#plCerr [data-cerr=A]').classList.contains('on')")
        for d,i in (('ocupacion','#mantO'),('linea-del-tiempo','#mantL')):abre(pg,d);cl=cl and pide(i+' [data-a=nueva]') and pg.evaluate("MANT_FORM===null")
        if not cl:errs.append('clave de edición')
        pg.evaluate("sessionStorage.setItem('psn_v140_clave',String(Date.now()))") # el resto de la prueba va desbloqueado
        abre(pg,'restricciones')
        sinZoom=not pg.is_visible('#toolsDock')
        n=pg.evaluate("Object.keys(nodes).length")
        pg.evaluate("handleNodeTap('38');state.cat='E';render()");pg.wait_for_timeout(300)
        afecta=pg.evaluate("computeAllAffected().size")
        # v92: una sola PSN de entrada; «Varias PSN» suma; la tarjeta sale también con el dedo
        # v186: reglas en los dos sentidos, límites de tamaño, medidas entre aviones y configuraciones sin conflictos
        rst=pg.evaluate("""(async()=>{const f=[],si=(n,v)=>{if(!v)f.push(n);},af=(s,c,m)=>{state.selected=s;state.psn=s[0]||null;state.cat=c||null;state.model=m||null;RULES_VER++;return computeAllAffected();};
          const k=(m,i)=>{const x=m.get(i);return x?x.kind[0]:'';};
          let m=af(['36']);si('36 y 35',k(m,'35')==='b'&&m.get('35').reasons.every(r=>r.inv));
          m=af(['37']);si('37',['35','36','38','39'].every(i=>k(m,i)==='b')&&!m.get('36').reasons.some(r=>/Puede/.test(r.head)));
          m=af(['45'],'E');si('45 E',k(m,'47')==='l'&&k(m,'43')==='l');si('45 C',!af(['45'],'C').size);
          m=af(['26']);si('26',/Máximo Cat. C/.test(m.get('27').reasons[0].head));
          si('largo',!!physPasa('F1','722')&&!physPasa('F1','72W').pint&&!physPasa('F1','73H'));si('nombres',nomAvion('388')==='A380-800'&&avDe('CS2',null).d.b<21);
          si('distancia',__rst.mide('37','388','36','320')<.3&&__rst.mide('45','77W','47','321')>5&&__rst.mide('G1','77W','37','388')===null);
          for(const sc of SCENARIOS)for(const a in sc.assign){const c=sc.assign[a];si(sc.id+' '+a,P[a].groups.some(g=>g[0]===c));for(const [t,e] of computeAffectedFor(a,null,c)){const o=sc.assign[t],x=/Máximo Cat\\. (.)/.exec(e.head);if(o&&(e.kind==='blocked'||(x&&o>x[1])))f.push(sc.id+' '+a+'-'+t);}}
          state.selected=[];state.psn=state.cat=state.model=null;handleNodeTap('E16');for(let i=0;i<60&&!document.querySelector('#g-rst image');i++)await new Promise(r=>setTimeout(r,100));
          si('dibujo',document.querySelectorAll('#g-rst .rs').length===2&&/sin usar A, B, D/.test(document.getElementById('g-rsr').textContent)&&!document.body.classList.contains('atenua'));
          const mg=(...s)=>{const E=MOVG.estado(af(s));return ['G2','G3','G9'].filter(i=>!s.includes(i)).map(i=>E.get(i)?+E.get(i).der+''+ +E.get(i).izq:'-').join()};
          si('salidas G6',mg('G6')==='00,01,01'&&mg('G4')==='10,10,10');si('salidas G4+G6',mg('G4','G6')==='00,00,00');   /* v188: por dónde sale cada G */
          state.selected=['G6'];state.psn='G6';RULES_VER++;renderMap();await new Promise(r=>setTimeout(r,300));si('G en el mapa',document.querySelectorAll('#g-rsm path').length>6&&/Salida por G6 ✕/.test(document.getElementById('g-rsr').textContent)&&/Salida por G4 ✓/.test(document.getElementById('g-rsr').textContent));
          si('puentes y martillos',document.querySelectorAll('#g-marcas path').length>2&&document.querySelector('#g-marcas').compareDocumentPosition(document.querySelector('#g-rst'))===4);
          state.selected=[];state.psn=null;setGeo(false);si('esquema',!document.body.classList.contains('rst')&&document.getElementById('g-rst').style.display==='none');setGeo(true);return f.join(', ');})()""")
        if rst:errs.append('restricciones: '+rst)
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
        abre(pg,'edicion');guia=guiaEd and guia and not pg.query_selector('dialog.clave')
        # v176: la lista de locales cambia un nombre, lo guarda y lo devuelve al original
        loc=pg.evaluate('''()=>{const W=__locales;W.abre();const f=document.querySelector('#locL .loc-i input'),o=f.value,k=W.L[0][0],pon=v=>{f.value=v;f.dispatchEvent(new Event('change'));};
          pon('Prueba <b>');const a=LOCN.de(k)==='Prueba b'&&JSON.parse(localStorage.getItem(LOCN.KEY))[k]==='Prueba b';pon('');const b=f.value===o&&!localStorage.getItem(LOCN.KEY);W.dlg.close();
          return a&&b&&W.L.length>280&&new Set(W.L.map(x=>x[0])).size===W.L.length;}''')
        if not loc:errs.append('lista de locales')
        # v184: abrir y cerrar módulos y filtros, y las restricciones del operador por hora
        ctl=pg.evaluate('''()=>{const n=k=>Object.keys(CTRL.cerrados(k)).length;CTRL.pon('C-fil',true);const a=n(0)===6;CTRL.pon('C-fil-2',false);const b=n(0)===5;CTRL.pon(CTRL.G.map(g=>g.id),true);const c=n(0)===154;CTRL.pon(CTRL.G.map(g=>g.id),false);
          localStorage.setItem('psn_oper_controles',JSON.stringify([{id:'AB-fil-4',d:100,h:200,m:'x'},{id:'nada',d:null,h:null}]));CTRL.relee();const d=n(150)===1&&n(200)===0&&n(0)===0;localStorage.removeItem('psn_oper_controles');CTRL.relee();return a&&b&&c&&d&&!localStorage.getItem('psn_ctl_modelo');}''')
        if not ctl:errs.append('módulos y filtros')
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
        # v152: sin los NOTAM de esta hora: entre las 0 y las 4 suele haber calles cerradas y la prueba dependía del reloj
        pg.evaluate("window.__c0=NOTAM.calles;window.__s0=NOTAM.spots;NOTAM.calles=()=>[];NOTAM.spots=()=>[];NOTAM.olvida()")
        plat=pg.evaluate("""(()=>{let mal=0;for(const r of ['14L','32R','14R','32L'])for(const id in __plat.PLT.psn){const o=__plat.opciones(id,r);if(!o.length||!(o[0].m>0)||!o.every(x=>x.m>0||(id==='81'&&x.s==='36')))mal++;}
          // v132: la P entre K y G está prohibida para categoría E: desde la 81 no se sale por el spot 36
          const a=__plat.opciones('31','32R')[0].s==='15'&&__plat.opciones('31','14L')[0].s==='16'&&__plat.opciones('107','14L')[0].s==='33';
          document.querySelector('#plModo [data-m=tras]').click();handleNodeTap('45');handleNodeTap('104');const t=__plat.ruta().m>500;
          document.querySelector('#plModo [data-m=lleg]').click();const l=__plat.ruta().m>100;return mal===0&&a&&t&&l&&!!window.__geoOn;})()""")
        # v129: varias a la vez: arma el día, reproduce, y con esperas casi nadie queda coincidiendo
        pg.click('#plModo [data-m=multi]');pg.wait_for_function('__platVarias.listo',timeout=60000)
        varias=pg.evaluate("""(async()=>{const V=__platVarias,O=V.ops;V.va(7*3600);const viva=O.some(o=>o.t0<=V.T&&V.T<o.t1);
          const orden=O.every(o=>o.t1>o.t0&&o.V.c>=o.V.a&&(o.k!=='S'||o.tp>=o.V.c)&&(o.k!=='L'||o.V.a>=o.tp));
          const pistas={};let sep=true;for(const o of O)if(o.rwy)(pistas[o.rwy]=pistas[o.rwy]||[]).push(o.tp);
          for(const r in pistas){const l=pistas[r].sort((a,b)=>a-b);for(let i=1;i<l.length;i++)if(l[i]-l[i-1]<V.C.sep-1e-6)sep=false;}
          V.anda();const t=V.T;await new Promise(r=>setTimeout(r,500));const anda=V.T>t+3;V.para();
          const ok=O.length>800&&V.sinRuta===0&&viva&&orden&&sep&&anda&&O.filter(o=>o.hit.length).length<O.length*.01&&!document.getElementById('plLienzo').hidden;
          document.querySelector('#plModo [data-m=sal]').click();return ok&&document.getElementById('plLienzo').hidden;})()""")
        # v132: restricciones: una calle cerrada por el usuario cambia la ruta, y el estimado sale con hora pico
        lim=pg.evaluate("""(async()=>{const G=__plReg,b=G.todas(),on=q=>document.querySelector('#plReg '+q),tab=m=>document.querySelector('#plModo [data-m='+m+']').click();
          const frases=b.length>=40&&b.filter(r=>r.f!=='notam').every(r=>G.frase(r).length>8&&G.publicada(r)&&G.fuente(r).includes('https://'));
          const antes=__plat.opciones('81','32L')[0].c.includes('N');tab('reg');on('[data-nueva]').click();
          const pon=(k,v)=>{const e=on('[data-r='+k+']');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));};
          pon('c','N');pon('max','');pon('duro','1');on('[data-guarda]').click();const cerrada=!__plat.opciones('81','32L')[0].c.includes('N');
          tab('reg');on('[data-del]').click();const vuelve=__plat.opciones('81','32L')[0].c.includes('N')===antes;
          tab('tras');handleNodeTap('47');handleNodeTap('101');for(let i=0;i<200&&!__platTiempos.memo.size;i++)await new Promise(r=>setTimeout(r,100));
          const r=[...__platTiempos.memo.values()][0],d=!!r&&r.pico.m>300&&r.pico.m<7200&&r.h.length===24;
          // v134: el NOTAM manda sobre la AIP, y la AIP sobre el Plan de 2019
          const v0=window.NOTAM;window.NOTAM={calles:()=>[{ref:'E',efecto:'limitada',max:'C',tramo:null,num:'X1/26',texto:'x',fin:4e9}],spots:()=>[{ref:'16',efecto:'cerrada',max:'',tramo:null,num:'X2/26',texto:'x',fin:4e9}]};
          tab('reg');const orden=G.act().some(r=>r.f==='notam'&&r.c&&r.c[0]==='E')&&!G.act().some(r=>r.id==='c-e'&&r.c.includes('E'))&&G.act().some(r=>r.id==='c-e'&&r.c.includes('P'))&&G.deSpot('16','C').length===1&&!G.act().some(r=>r.id==='s-41');
          window.NOTAM=v0;tab('sal');const limpio=!G.todas().some(r=>/^X[12].26/.test(r.num||''));
          return [frases,antes,cerrada,vuelve,d,orden,limpio].every(Boolean)||[frases,antes,cerrada,vuelve,d,orden,limpio].join();})()""")
        if lim is not True:errs.append('restricciones: '+str(lim))
        plat=plat and varias
        menu=menu and plat and pg.is_visible('#plPanel')
        # v138: la pista cerrada por NOTAM se avisa solo en sus dos cabeceras
        pis=pg.evaluate("""(()=>{const v=NOTAM.pistas,t=Math.floor(Date.now()/1000);NOTAM.pistas=()=>[{ref:'14R/32L',efecto:'cerrada',num:'X3/26',ini:t-60,fin:t+3600}];
          const a=['14R','32L','14L','32R'].map(r=>+__plReg.pistaCerrada(r).includes('X3/26')).join('');NOTAM.pistas=v;return a;})()""")
        if pis!='1100':errs.append('pista cerrada: '+pis)
        # v142: los NOTAM del día elegido: dos calles cerradas de 0 a 4 dejan sin ruta solo en esa franja, y el botón la devuelve
        dn=pg.evaluate("""(()=>{const N=NOTAM,v=N.calles,V=__plReg.VN,q=x=>document.getElementById(x),d=Date.UTC(2027,0,5,5)/1000;
          document.querySelector('#plModo [data-m=sal]').click();const m=()=>__plat.opciones('17','14L')[0].m;const libre=m();
          N.olvida();N.calles=(a,b)=>{const i=Math.max(a,d),f=Math.min(b,d+4*3600);return f>i?['D','E'].map(ref=>({ref,efecto:'cerrada',max:'',tramo:null,num:'X4/27',texto:'x',ini:i,fin:f})):[];};
          const pon=(id,x)=>{q(id).value=x;q(id).dispatchEvent(new Event('change'));};
          pon('plnDia','2027-01-05');pon('plnHora','02:00');const c=m(),fr=document.querySelectorAll('#plnFr [data-fr]').length,av=q('plRes').textContent.includes('X4/27');
          q('plnOn').click();const off=m(),adv=q('plRes').textContent.includes('Sin NOTAM');q('plnOn').click();pon('plnHora','10:00');const dia=m();
          N.calles=v;N.olvida();q('plnYa').click();return [libre>0,c===null,fr===2,av,off===libre,adv,dia===libre,V.on,V.dia===null].map(Number).join('');})()""")
        if dn!='111111111':errs.append('NOTAM del día: '+dn)
        pg.evaluate("NOTAM.calles=__c0;NOTAM.spots=__s0;NOTAM.olvida()")
        # v147: con categoría elegida, las listas solo traen las PSN que la admiten y se suelta la que no
        cat=pg.evaluate("""(()=>{const q=x=>document.getElementById(x),ids=x=>[...q(x).options].map(o=>o.value).filter(Boolean),pon=v=>{q('plCat').value=v;q('plCat').dispatchEvent(new Event('change',{bubbles:true}));};
          __plat.ST.psn=__plat.ST.dest=null;document.querySelector('#plModo [data-m=tras]').click();pon('');const todas=ids('plPsn').length,chica=ids('plPsn').find(i=>P[i].max==='C');handleNodeTap(chica);
          pon('E');const ok=l=>l.length>0&&l.length<todas&&l.every(i=>'EF'.includes(P[i].max)),r=[ok(ids('plPsn')),ok(ids('plDest')),!__plat.ST.psn,q('plForm').textContent.includes('no admite')];
          handleNodeTap(chica);r.push(!__plat.ST.psn);pon('');r.push(ids('plPsn').length===todas);__plat.ST.psn=__plat.ST.dest=null;return r.map(Number).join('');})()""")
        if cat!='111111':errs.append('lista por categoría: '+cat)
        # v148: traslado remolcado o por propios medios: cambia los pasos y avisa donde solo se permite con remolque
        tr=pg.evaluate("""(()=>{const q=s=>document.querySelector(s),R=()=>q('#plRes').textContent;q('#plModo [data-m=tras]').click();
          const va=(a,b,t)=>{__plat.ST.psn=a;__plat.ST.dest=b;__plat.pinta(false);q('#plForm [data-tr='+t+']').click();};
          va('47','24','rod');const r=[R().includes('no se puede hacer completo'),R().includes('enciende motores')];q('#plRes [data-tr=rem]').click();
          r.push(R().includes('Va remolcado'),!R().includes('no se puede hacer completo'),__platVarias.C.tr==='rem');va('47','101','rod');r.push(!R().includes('no se puede hacer completo'),R().includes('Rueda por'));
          va('47','101','rem');__plat.ST.psn=__plat.ST.dest=null;return r.map(Number).join('');})()""")
        if tr!='1111111':errs.append('traslado: '+tr)
        # v135: ingreso remolcado: aviso en Plataforma y en la tarjeta de la PSN (se revisan sin repetir la de salida)
        rem=pg.evaluate("""(()=>{const n=(id,c,o)=>INGR.de(id,c,o).map(x=>x.n+(x.ya?'!':'')).join();document.querySelector('#plModo [data-m=lleg]').click();handleNodeTap('E20');
          return [n('24'),n('26'),n('E18'),n('36'),n('36','C',new Set(['34'])),n('32','F'),n('47'),n('F1'),n('E1'),document.querySelectorAll('#plRes .ingr').length].join(' ');})()""")
        abre(pg,'restricciones');pg.evaluate("handleNodeTap('24')");pg.wait_for_timeout(400)
        if rem!='0 0 0 1,2 1!,2 1!,2 2 2  1' or 'Ingreso remolcado' not in pg.inner_text('#psnPop'):errs.append('remolque: '+rem)
        # v133: NOTAM: lee el texto, calcula las horas del día en Bogotá, dibuja y comparte los cierres
        abre(pg,'notam')
        notam=pg.evaluate("""(()=>{const N=__notam;const v=N.D.length>0||NOTAM.todos().length>5;
          const t=`C9001/26 NOTAMN A) SKBO B) 2612200000 C) 2612302359 D) DLY 0500-1000 E) TWY P CLSD ENTRE TWY D Y TWY B
C9002/26 NOTAMN A) SKBO B) 2612200000 C) 2612302359 E) TWY B10 LTD, AVLB ACFT CAT C E INFERIOR
C9003/26 NOTAMN A) SKRG B) 2612200000 C) 2612302359 E) RWY 01/19 CLSD`;
          const l=NOTAM.lista(t);N.usa(t,'prueba');N.irDia(Date.UTC(2026,11,22,5)/1000);
          const p=N.D.find(x=>x.n.num==='C9001/26'),a=N.D.length===2&&l.fuera.length===1&&p.r.length===1&&p.r[0][0]===Date.UTC(2026,11,22,5)/1000&&p.r[0][1]===Date.UTC(2026,11,22,10)/1000&&p.n.el[0].tramo.join()==='D,B';
          const c=NOTAM.calles(Date.UTC(2026,11,22,6)/1000,Date.UTC(2026,11,22,7)/1000),d=c.length===2&&c.some(x=>x.ref==='B10'&&x.max==='C');
          const m=document.querySelectorAll('#g-notam-pin .nt-pin').length===2;
          N.irDia(Math.floor((Date.now()/1000-18000)/86400)*86400+18000);N.usa(t.replace('C9002','C9004'),'prueba 2');const H=NOTAM.hist(),h=H.c.length>=1&&H.c[H.c.length-1].l.includes('C9004/26');
          localStorage.setItem('psn_v133_notam_hist',JSON.stringify({t:H.t,c:[{ts:Date.UTC(2026,11,20,12)/1000,f:'x',m:'solo',l:['C9001/26']},{ts:Date.UTC(2026,11,21,12)/1000,f:'x',m:'solo',l:['C9001/26','C9004/26']}]}));
          const h2=NOTAM.deDia(Date.UTC(2026,11,21,5)/1000)===Date.UTC(2026,11,20,12)/1000&&NOTAM.deDia(1)===null;NOTAM.vista(Date.UTC(2026,11,20,12)/1000);const h3=NOTAM.todos().length===1;NOTAM.vista(null);
          localStorage.removeItem('psn_v133_notam_hist');NOTAM.quita();return v&&a&&d&&m&&h&&h2&&h3&&!!window.__geoOn;})()""")
        # v136: elegir la fecha hace la consulta y abre el análisis de ese día
        pg.evaluate("NOTAM.guarda(NOTAM.lista('C9001/26 NOTAMN A) SKBO B) 2612200000 C) 2612302359 D) DLY 0500-1000 E) TWY P CLSD ENTRE TWY D Y TWY B').lista,'solo','prueba')")
        pg.evaluate("(()=>{const c=document.getElementById('ntCal');c.value='2026-12-25';c.dispatchEvent(new Event('change'));})()")
        pg.wait_for_function("document.querySelectorAll('#ntInfC .ni-c').length===1",timeout=9000)
        inf=pg.evaluate("""(()=>{const t=document.getElementById('ntInfC').textContent,x=__notam.informeTxt();
          const r=document.getElementById('ntInf').classList.contains('open')&&t.includes('25 dic 2026')&&t.includes('00:00 a 05:00')&&t.includes('no se puede usar')&&x.includes('C9001/26')&&__notam.D.length===1;
          document.querySelector('[data-ni="mapa"]').click();const m=!document.getElementById('ntInf').classList.contains('open')&&__notam.ST.abierto==='C9001/26';localStorage.removeItem('psn_v133_notam_hist');NOTAM.quita();return r&&m;})()""")
        # v137: clasificación, alertas y reporte diario
        rep=pg.evaluate("""(async()=>{const N=__notam;N.irDia(Date.UTC(2026,11,23,5)/1000);const o=k=>N.oper(NOTAM.todos().find(n=>n.num===k));
          const a=o('D1064/26').niv==='alta'&&o('C5416/26').z.join()==='T1'&&o('C4440/26').c==='no'&&o('C5110/26').c==='proc'&&o('C4924/26').c==='rev'&&o('C4397/26').niv==='baja';
          const b=N.alertas(false).includes('00:00 a 04:00')&&N.rep.sello()==='21-12-2026 03:43 HL.'&&N.rep.filas().length===14;
          const h=async(x,n)=>[...new Uint8Array(await (await x).slice(0,n).arrayBuffer())].map(c=>String.fromCharCode(c)).join('');
          return a&&b&&(await h(N.rep.excel(),2))==='PK'&&(await h(N.rep.pdf(),5))==='%PDF-'&&(await h(N.rep.imagen(),4)).endsWith('PNG')&&(await h(N.rep.excel2(),2))==='PK'&&(await h(N.rep.excelAmbos(),2))==='PK'&&(await h(N.rep.pdf2(),5))==='%PDF-'&&(await h(N.rep.imagen2(),4)).endsWith('PNG')&&N.rep.detalle().g.reduce((a,g)=>a+g[1].length,0)===14;})()""")
        # v182: el archivo cargado a mano (formato del reporte diario, sin campos A) B) C)) queda como la lista vigente aunque la publicada sea más nueva
        pg.set_input_files('#ntFile',{'name':'r.txt','mimeType':'text/plain','buffer':b'C 9001\n2612230500 2612230900 TWY K, CLSD\nD 9002\nPERM\n0500-1000 RWY 14R/32L CLSD\nULTIMA ACTUALIZACION 22-12-2026 21:10 HL.\n'})
        pg.wait_for_timeout(500)
        man=pg.evaluate("""(()=>{const k='psn_v144_notam_rob',v=localStorage.getItem(k),L=()=>NOTAM.todos().map(n=>n.num).sort().join()==='C9001/26,D9002/26',a=L(),t=NOTAM.todos().find(n=>n.num==='D9002/26');
          localStorage.setItem(k,JSON.stringify({act:Date.now()/1000+9e4,robot:1,lista:[{n:'C9009/26',b:'2612230500',c:'2612230900',e:'TWY A CLSD'}]}));const b=L();v===null?localStorage.removeItem(k):localStorage.setItem(k,v);
          const q=document.getElementById('ntCmp').textContent,m=NOTAM.estado().mio.cmp;const c=q.includes('22 dic 2026 · 21:10')&&q.includes('Comparado con')&&q.includes('Cargado')&&m.nu.length===2&&m.no.length>5&&t&&t.perm&&t.d==='0500-1000'&&t.texto==='RWY 14R/32L CLSD';NOTAM.quita();return a&&b&&!!c&&NOTAM.todos().length>5;})()""")
        if not man:errs.append('NOTAM cargado a mano')
        notam=notam and inf and rep
        menu=menu and notam and pg.is_visible('#ntPanel')
        # v154: simulación 3D: el mismo día en 3D, continuo entre el aire y la pista, y lo que se le manda a X-Plane
        abre(pg,'simulacion');pg.wait_for_function('__platVarias.listo',timeout=60000)
        s3=pg.evaluate("""(async()=>{const S=__sim,V=__platVarias,X=__simXp,r=[],d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/SC;V.va(36000);
          const L=S.aviones(36000),ids=new Set(L.map(a=>a.id));r.push(L.length>30&&ids.size===L.length&&L.some(a=>a.park)&&L.some(a=>a.o));
          let ok=true;for(const o of V.ops.filter((o,i)=>i%25===0)){const t=o.k==='L'?[o.tp,o.tp+60]:o.k==='S'?[o.tp,o.t1]:[];
            for(const x of t){V.prepara(x-.2);const a=S.est3(o,x-.2);V.prepara(x+.2);const b=S.est3(o,x+.2);if(d(a,b)>60||Math.abs(a.alt-b.alt)>6)ok=false;}}r.push(ok);
          const G=GEO.pos['45'],[la,lo]=S.ll(G.x,G.y),p=S.deLL(la,lo);r.push(Math.abs(p[0]-G.x)<.01&&Math.abs(p[1]-G.y)<.01&&Math.abs(la-4.698)<.01&&Math.abs(lo+74.14)<.02);
          const o=V.ops.find(o=>o.k==='S'&&o.t0>36300),g=await X.guion(o.t0-30,120,S.idDe(o));r.push(g.aviones.length>20&&g.aviones.every(a=>a.q.length&&a.q.every((q,i)=>q.length===6&&(!i||q[0]>a.q[i-1][0])))&&!g.aviones.some(a=>a.cs===o.v&&a.q.length>9));
          const f=X.pedido(X.lugar('fin:14L')),n=X.pedido(X.lugar('psn:45'));r.push(f.alt>3200&&Math.abs(f.rumbo-127)<2&&f.lon<-74.2&&n.alt===undefined&&n.lat>4.69&&n.hora>=0&&n.dia<366);
          const e=X.apt('1 8361 1 0 SKBO Bogota\\n1300 '+la+' '+lo+' 217 gate jets Gate 45\\n1301 C airline ava\\n1202 1 2 twoway taxiway A\\n1 1 0 0 KXXX Otro\\n1300 1 1 1 gate jets Z'),c=X.compara(e).find(x=>x.id==='45');r.push(e.ram.length===1&&e.calles.has('A')&&c.e==='ok'&&X.esc.c.filter(x=>x.e==='ok').length>90&&X.puestos().size>90);
          r.push(X.analiza({x:o.x.r.pts[3][0],y:o.x.r.pts[3][1],alt:0,h:0,cat:'C',vel:5}).length>0);
          /* v155: en todo el día, cada media hora, ningún avión encima de otro ni nadie remolcado por el aire */
          let en=0;for(let t=0;t<86400;t+=1800){const Q=S.aviones(t).filter(a=>a.alt<1).map(a=>({x:a.x/SC,y:a.y/SC,c:__tray.cuerpo(__tray.dim(a.mod,a.cat),a.x/SC,a.y/SC,a.h)}));for(let i=0;i<Q.length;i++)for(let j=0;j<i;j++)if(Math.hypot(Q[i].x-Q[j].x,Q[i].y-Q[j].y)<90&&__tray.sepa(Q[i].c,Q[j].c)<-.3)en++;}
          r.push(en===0&&__serv.PUE.size>55&&__serv.RED.N.length>300&&__ciudad.MAS.length>40&&V.ops.length>900&&V.ops.filter(o=>o.pm&&o.tr).length===4&&__gente.plan(V.ops.find(o=>o.k==='L'&&o.tr.T.q.L>30)).length===3&&!V.ops.some(o=>o.k==='T'&&o.tr.T.z.some(z=>z>1)));S.cam('plano');r.push(!document.getElementById('plLienzo').hidden);return r.map(Number).join('');})()""")
        # v167: hangares: todos con forma, la lista completa, y ninguno pisa una PSN ni el recorrido de un avión
        hg=pg.evaluate("""(()=>{const H=__hangares,L=H.L,D=__mundo.dentro,r=[];r.push(L.length>70&&L.every(b=>b.w>8&&b.f>8&&b.h>4&&['letrero','directorio','sin'].includes(b.c)));
          r.push(document.querySelectorAll('#simHang option').length===L.length+1);
          r.push(!__mundo.SITIOS.some(s=>L.some(b=>D(b.p,s.x,s.z))));
          let m=0;for(let t=0;t<86400;t+=600)for(const a of __sim.aviones(t))if(a.alt<1&&L.some(b=>D(b.p,a.x/SC-3500,a.y/SC-2150)))m++;r.push(m===0);
          if(__sim.webgl){__sim.aHangar('latam');r.push(__sim.hangar.i==='latam'&&__sim.C3.m==='libre');__sim.cam('plano');}else r.push(true);return r.map(Number).join('')})()""")
        if hg!='11111':errs.append('hangares: '+hg)
        if s3!='111111111' or not pg.is_visible('#simCam' if pg.evaluate('__sim.webgl') else '#plPanel'):errs.append('simulación 3D: '+s3)
        # v164: la terminal por dentro en la misma simulación: mismos vuelos y hora, pisos, caminar y minimapa
        if pg.evaluate('__sim.webgl'):
            pg.evaluate("__sim.cam('libre');window.__li=0;__interior3d.carga().then(()=>{__li=1},e=>{__li='no abrió: '+e})")
            pg.wait_for_function('window.__li',timeout=120000);li=pg.evaluate('__li')
            if li==1:
                li=pg.evaluate("""(async()=>{const I=__interior3d,V=__platVarias,es=ms=>new Promise(z=>setTimeout(z,ms)),r=[];V.va(36000);I.piso('p2');await es(3000);
                  const w=I.marco.contentWindow,d=w.document,Q=w.__v3.prueba,A=Q.AN;r.push(Q.VU.V.length>150&&I.corte>0);I.piso('todo');I.camina();await es(1500);
                  A.pon('nal','T1:7:2',false,null);for(let i=0;i<60&&!document.body.classList.contains('sim-pie');i++)await es(200);await es(2500);const m=d.querySelector('.v3map');
                  r.push(A.on&&document.body.classList.contains('sim-pie')&&!!m&&m.getBoundingClientRect().width>60);r.push(Math.abs(Q.t*60-V.T)<30);r.push(__sim.gl.getError()===0);A.sale();await es(800);r.push(!document.body.classList.contains('sim-pie'));return r.map(Number).join('')})()""")
            if li!='11111':errs.append('terminal en la simulación: '+str(li))
        # v172: la operación de ahora en 3D, con datos del robot inventados: reloj, pista vista, clima, rutas y salir al mover la hora
        pg.evaluate("""()=>{const e=Math.floor(Date.now()/1000),d=perISO(e),f=(h,m)=>new Response(JSON.stringify(m),{status:200}),
          F={'indice.json':{semana:1},'semana.json':{v:1,dias:{[d]:{ll:[['aaa001','AVA8001',e-1500,'SKMD','A320','N1',null]],sa:[['aaa002','LAN4002',e-900,'','A320','N2',null]]}}},
            'turno.json':{epoch:e-300,ater:[{icao:'aaa001',cs:'AVA8001',t:e-1500,psn:'45',rw:'32R'}],desp:[{icao:'aaa002',cs:'LAN4002',t:e-900,psn:'60',rw:'32L'}]},'envivo.json':{epoch:e-300,aeronaves:[],memoria:[]},
            'clima.json':{v:1,epoch:e,m:[{t:e-1800,raw:'',dir:300,kt:12,raf:0,vis:3000,wx:'-RA',nub:[['OVC',1200]],temp:13}]},'rutas_vrs.json':{v:1,r:{LAN4002:['SKRG','SKRG']},c:{SKRG:['Rionegro','CO']}}};
          window.__f0=window.fetch;window.fetch=(u,o)=>{const n=String(u).split('?')[0].split('/').pop();return /\\/envivo\\//.test(u)&&F[n]?Promise.resolve(f(0,F[n])):window.__f0(u,o);};}""")
        pg.evaluate("SEMR.prom=null;RDAT.hora=0;document.getElementById('plsAhora').click()")
        try:
            pg.wait_for_function("__platVarias.vivo&&__platVarias.juega&&!__platVarias.ocupado",timeout=40000)
            av=pg.evaluate("""(async()=>{const V=__platVarias,r=[],L=V.ops.find(o=>o.k==='L'&&o.est.mat==='AAA001'),S=V.ops.find(o=>o.k==='S'&&o.est.mat==='AAA002');r.push(Math.abs(V.T-(Date.now()/1000-V.real))<3);
              r.push((!L||L.rwy==='32R')&&(!S||S.rwy==='32L')&&!!(L||S)&&FUE.sentido(Date.now()/1000).d==='32');r.push(__clima3d.en(V.T).llu>0&&/3 km/.test(document.getElementById('simMet').textContent+FUE.frase(FUE.clima(Date.now()/1000))));
              r.push(aeroNom(FUE.ruta('LAN4002',1))==='Rionegro');await V.refresca(true);r.push(V.vivo&&V.listo);V.va(3600);r.push(!V.vivo&&V.T===3600);V.para();return r.map(Number).join('')})()""")
        except Exception as e:av='no abrió: '+str(e)[:120]
        if av!='111111':errs.append('operación de ahora en 3D: '+av)
        # v171: tiempo real abre en el mapa real, con el piso limpio y cada avión con su modelo y aerolínea
        abre(pg,'tiempo-real')
        tr=pg.evaluate("""(async()=>{const r=[!!window.__geoOn&&PR.bg==='pl'&&!!document.querySelector('.piso-limpio')&&PISO.D.a.length>100],A=__avv,col={nal:'#0a0',int:'#d0a','?':'#f80'};
          const im=i=>{const e=A.AV.get(i),g=e&&e.g.querySelector('image');return g&&g.getAttribute('href');};for(let n=0;n<30&&!A.mal&&!['45','30','31'].every(im);n++){A.dibuja(new Map([['45',{cs:'LAN123',tipo:'B789',cat:'E'}],['30',{cs:'AVA45',tipo:'A320',cat:'C'}],['31',{cs:'AVA46',cat:'C'}]]),new Map(),col,new Map());await new Promise(f=>setTimeout(f,400));}
          r.push(A.mal||['45','30','31'].every(im)&&im('45')!==im('30'));
          document.getElementById('tvReal').click();r.push(!window.__geoOn);document.getElementById('tvReal').click();r.push(!!window.__geoOn);return r.map(Number).join('')})()""")
        if tr!='1111':errs.append('tiempo real '+tr)
        # v160: interior de la terminal: abre, liga los vuelos con su sala, traza la ruta de la calle al primer control y a las dos terminales, y se camina
        abre(pg,'terminal');fr=None
        for _ in range(100):
            fr=next((f for f in pg.frames if 'interior.html' in f.url),None)
            try:
                if fr and fr.evaluate("!!(window.__v3&&__v3.prueba&&__v3.prueba.VU.V.length)"):break
            except Exception:pass
            pg.wait_for_timeout(300)
        it=fr.evaluate("""(async()=>{const Q=__v3.prueba,A=Q.AN,r=[],es=ms=>new Promise(z=>setTimeout(z,ms));Q.ponT(600);
          const S=Q.VU.V.filter(v=>!v.llega&&!v.sg);r.push(S.length>150&&S.every(v=>v.nodo)&&Q.VU.V.some(v=>v.t2)&&Q.VU.V.some(v=>v.sg));
          const v=S.find(v=>!v.t2&&v.a.tipo==='int'&&v.fin>690);A.pon('int','T1:1:2',false,'T'+v.i);await es(900);
          r.push(A.on&&A.VJ.P.length===6&&A.VJ.paso().k==='check'&&!!A.linea&&A.linea.length>1);
          const x=A.yo.x,z=A.yo.z;A.auto=true;for(let i=0;i<40&&Math.hypot(A.yo.x-x,A.yo.z-z)<1;i++)await es(150);r.push(Math.hypot(A.yo.x-x,A.yo.z-z)>=1);A.auto=false;
          A.pon('nal','T1:7:2',false,null);A.VJ.ve('Puertas de la Terminal 2|3');await es(1500);r.push(!!A.linea&&/Bus a la Terminal 2/.test(A.VJ.otra(A.VJ.dest,A.yo).n));
          A.pon('ins','P:-150:195:8.7',false,null);await es(900);r.push(!!A.linea);
          /* v161: están los quince controles y la gente no atraviesa paredes */
          let n=0,mal=0;const o={};for(const v of S.filter((_,i)=>i%9===0)){const p=Q.VU.pax(v,3);for(let s=1;s<p.c.L;s+=1.5){Q.en(p.c,s,p.la,o);n++;if(!(o.x>-2&&o.x<151&&Math.abs(o.z)<17)&&A.M.muro(o.x,o.z,o.h+Q.Y47,.1))mal++;}}
          r.push(Object.keys(Q.TR.filas).length===15&&n>2000&&mal<n*.002);
          /* v163: un pasajero no cruza a la otra zona, ni por los controles ni por las puertas del Swing gate, a ninguna hora */
          let sep=true;const D=['A16','A17','A22','A23','A13','A10','A12','A4','A1','A3','A5','A20','A24','A28','B1','B3','B5','B6','B7','B8','B9','B10'],de={};
          for(const rol of ['nal','int']){A.pon(rol,'T1:7:2',false,null);de[rol]=[];for(let t=30;t<1440;t+=45){Q.ponT(t);de[rol].push(D.filter(id=>!A.M.veda(id)));}
            for(const q of Q.TR.pasos)if(/lector|filtro|mig/.test(q.t)){const suyo=(rol==='int')===['AB','EM','IN'].includes(q.g);A.VJ.hecho[q.t+q.g]=1;A.VJ.hecho[q.g]=1;A.yo.x=q.x-q.nx;A.yo.z=q.z-q.nz;A.yo.y=q.y;if(Q.E.pasaT(q.id)!==suyo)sep=false;}}
          if(de.nal.some((L,i)=>!L.length||!de.int[i].length||L.some(id=>de.int[i].includes(id))))sep=false;r.push(sep);
          /* v187: nadie se devuelve por un control ya pasado; y las salidas de emergencia solo abren en el simulacro, que termina afuera */
          let vu=true;for(const rol of ['nal','int']){A.pon(rol,'T1:7:2',false,null);for(const q of Q.TR.pasos)if(/lector|filtro|mig/.test(q.t)&&(rol==='int')===['AB','EM','IN'].includes(q.g)){A.VJ.hecho[q.t+q.g]=1;A.VJ.hecho[q.g]=1;
            const va=(a,s)=>{const o=A.yo;o.x=q.x+q.nx*a;o.z=q.z+q.nz*a;o.y=q.y;const x=o.x,z=o.z;A.M.anda(o,q.nx*2.2*s,q.nz*2.2*s);return ((o.x-x)*q.nx+(o.z-z)*q.nz)*s};if(va(-1.1,1)<1.9||va(1.1,-1)>1)vu=false;}}r.push(vu);
          A.pon('int','P:400:-138:8.7',false,null);const em=Q.TR.pasos.filter(q=>q.t==='eme');let sa=em.length>=14&&em.every(q=>!Q.E.pasaT(q.id));A.VJ.ve('eva');await es(1500);sa=sa&&!!A.VJ.eva&&!!A.linea&&A.linea.length>1;A.VJ.ve('eva');r.push(sa&&!A.VJ.eva);return r.map(Number).join('');})()""") if fr else 'no abrió'
        if it!='111111111':errs.append('interior de la terminal: '+it)
        # v175: guía para pasajeros: ruta de cada puerta a todas las salas (todas en computador, unas pocas en los demás: el cálculo es el mismo), vuelo a mano, hora, bus entre terminales, GPS adentro y lejos, y nada se desborda
        pg.route('https://api.eldorado.aero/**',lambda r:r.abort())   # v180: se prueba con un tablero fijo, no con el de verdad
        pg.goto(U+'guia/index.html');pg.wait_for_timeout(500)
        gu=pg.evaluate("""(async()=>{const todo=innerWidth>1000,q=s=>document.querySelector(s),G=__guiaP,S=G.S,E=n=>{errG.push(n);},errG=[],es=t=>new Promise(r=>setTimeout(r,t));
          q('[data-a=mano]').click();q('#mAl').value='AV';q('#mZo').value='nal';const h=new Date(Date.now()+5*36e5-5*36e5+4*36e5);q('#mHo').value=h.toISOString().slice(11,16);q('[data-a=mOk]').click();await es(50);if(S.en!==1||!q('#sRes').hidden&&q('#sRes').textContent)E('segunda pregunta');G.ir(3);
          if(!G.RU||!G.RU.O||!q('#sRes .hora'))E('vuelo a mano');
          if(S.v.cd!=='AV'||!/salas D/.test(q('#sDest').textContent))E('zona de Avianca');
          /* v177: los nacionales de JetSMART, Clic y SATENA abren en la Terminal 2, sin bus; el internacional de JetSMART, en la 1 */
          for(const [cd,z,t] of [['JA','nal','2'],['VE','nal','2'],['9R','nal','2'],['JA','int','1'],['JA','nal','2'],['AV','nal','1']]){G.elige({id:'p',n:'x',cd,al:'x',ci:'',z,dep:Date.now()/1000+18000});const R=G.RU&&G.RU.O&&G.RU.O.dir;
            if(!R||S.pta[1]!==t||R.P.some(x=>x.ic==='🚌')||R.pts.some(x=>(x.x>1e4)!==(t==='2'))||(G.PLANO.centro()[0]>1e4)!==(t==='2')||/Terminal (\\d)/.exec(q('#sDest .hecho').textContent)[1]!==t)E('terminal de '+cd+' '+z);}
          G.ir(0);q('[data-k=sala]').click();
          const sal=[...q('#fSala').options].map(o=>o.value).filter(Boolean);if(sal.length<40)E('salas '+sal.length);
          for(const s of sal.filter((_,i)=>todo||i%8===0)){S.sala=s;G.todo();const R=G.RU&&G.RU.O&&G.RU.O.dir;if(!R||!(R.pts.length>1))E('sin ruta a '+s);}
          G.ir(1);for(const p of [...q('#fPta').options].map(o=>o.value).filter((_,i)=>todo||i%6===0))for(const s of ['D5','A5','G2']){S.pta=p;S.sala=s;G.todo();const R=G.RU&&G.RU.O&&Object.values(G.RU.O)[0];if(!R)E(p+' a '+s);else{const I=G.indica(R).M;if(!/Puerta/.test(I[0].tx)||I[I.length-1].k!=='fin'||I.some((m,i)=>i&&m.s<I[i-1].s-.01||!m.tx)||I.length>22)E('indicaciones '+p+' '+s);}if(R&&(p[1]==='2')!==(s==='G2')!==R.P.some(x=>x.ic==='🚌'))E('bus '+p+' '+s);}
          S.pta='T1:7:2';S.sala='D5';G.ir(3);
          /* v180: el tablero de El Dorado: salas validadas contra el plano, gemelas de Swing gate, cancelados, salidos, y la guía que sigue los cambios */
          {const b=m=>new Date(Date.now()+m*6e4-18e6).toISOString().slice(0,19),f=(c,n,t,m,g,te,e='Programado')=>({airline:{code:c,name:c},number:n,city:{es:'X'},flighttype:t,scheduleDate:b(m),gate:g,terminal:te,status:{es:e}});
           const J={act:Date.now()/1000,flights:[f('AV','9427','D',150,'D5','1'),f('LA','2391','I',170,'C7','1'),f('JA','5110','D',110,'G2','2'),f('9R','8800','D',190,'H9','2'),f('AV','9000','D',160,'','1'),f('AV','1','D',90,'D1','1','Despego'),f('IB','77','I',220,'AB','1'),f('CM','421','I',210,'D3','1'),f('AV','7','D',60,'D6A','1','Cancelado')]};
           S.modo='vuelo';S.v=null;S.sala='';S.pta='T1:7:2';S.ini='puerta';G.ir(0);G.pon(J);const V=G.TAB.val;if(V.n!==8||V.con!==5||V.sin!==1||V.zona!==1||V.falta.join()!=='9R 8800 H9'||V.raro.join()!=='CM 421 D3')E('validación '+JSON.stringify(V));
           if(G.VUE.find(v=>v.cd==='LA').sa!=='B7'||G.VUE.find(v=>v.n==='AV 7').est.k!=='can'||!/OPAIN/.test(q('#lis').textContent))E('tablero');
           q('[data-v^="AV9427"]').click();q('[data-a=sig1]').click();q('[data-a=sig2]').click();if(S.sala!=='D5'||!q('.irya'))E('preguntas');q('.irya').click();await es(80);const A=G.ACO;if(!A.on||!q('#aco #mapa'))E('acompañante no abre');
           q('[data-c="+"]').click();if(A.i!==1)E('acompañante no avanza');q('[data-c=perdido]').click();const Q=q('#acQ');Q.value='sala d1';Q.dispatchEvent(new Event('input',{bubbles:true}));q('#acL li button').click();if(A.i!==0||A.modo!=='paso'||S.ini!=='mapa'||G.RU.O.dir.P.some(p=>p.ic==='🛄'))E('perdido');
           J.flights[0].gate='D9';G.pon(J);await es(50);if(S.sala!=='D9'||!/ahora es la D9/.test(q('#aco .avs').textContent)||G.RU.F.s.k!=='D9')E('cambio de sala');
           for(let i=0;i<20&&A.modo!=='fin';i++)q('#aco [data-c="+"]').click();const a=q('.act').getBoundingClientRect();if(A.modo!=='fin'||a.right>innerWidth+1||a.bottom>innerHeight+1)E('final');q('#aco [data-c=x]').click();if(A.on||!q('main #mapa'))E('acompañante no cierra');}
          S.v=null;S.modo='sala';S.ini='puerta';S.pta='T1:7:2';S.sala='D5';G.ir(3);
          /* v178: la ruta en 3D abre, la persona avanza sola, se salta a otra indicación y se cierra */
          q('.ir3d').click();for(let i=0;i<240&&!G.TRES.listo;i++)await es(250);if(!G.TRES.listo)E('3D no abrió');else{for(let i=0;i<80&&!(G.TRES.s>0);i++)await es(250);if(!(G.TRES.s>0))E('3D no camina');q('#tres [data-t=p]').click();q('#tres [data-t="+"]').click();await es(300);const s3=G.TRES.s;if(!(s3>5))E('3D no salta');if(!q('#tres .t3t b').textContent)E('3D sin indicación');const c3=q('.t3b').getBoundingClientRect();if(c3.right>innerWidth||c3.bottom>innerHeight)E('3D se desborda');}
          dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));if(!q('#tres').hidden||q('#tres iframe'))E('3D no cierra');
          G.ir(1);q('[data-seg=ini] [data-k=gps]').click();const [la,lo]=G.UBI.aLL(3000,900);G.ubica({latitude:la,longitude:lo,accuracy:15});await es(50);
          if(!S.pto||Math.hypot(S.pto.x-3000,S.pto.z-900)>150||!G.RU.O)E('gps adentro');S.pto=null;G.ubica({latitude:4.6,longitude:-74.08,accuracy:15});if(S.pto||!/km/.test(q('#sIni').textContent))E('gps lejos');
          if(/"(pto|lat|latitude)"/.test(JSON.stringify(localStorage)))E('guardó la ubicación');
          q('[data-seg=ini] [data-k=puerta]').click();await es(50);if(document.documentElement.scrollWidth>innerWidth)E('se desborda');return errG.slice(0,6).join('; ');})()""")
        if gu:errs.append('guía para pasajeros: '+gu)
        # v151: Centro de turno: el ejemplo, mismo cálculo de cierres que el mapa, conflictos, reubicar, novedades y nada se desborda
        pg.goto(U+'turno/index.html');pg.wait_for_timeout(400);tur=pg.is_visible('.guia');pg.click('[data-a=gS]')
        tur=tur and pg.evaluate("""(()=>{for(const s of IDS)for(const c of CATS){if(s==='G8'||c<P[s].min||c>P[s].max)continue;const m=computeAffectedFor(s,null,c);
            for(const t of IDS){const e=m.get(t),r=t!==s&&regla({psn:s,cat:c},{psn:t,cat:P[t].max});if(t!==s&&!!(e&&e.kind==='blocked')!==!!(r&&r.c==='queda cerrada'))return false;}}
          S.cfg.autoV=0;S.plan=[];S.cfg.auto=0;ponTurno('n','2026-12-22');const T='Vuelo llegada;Llegada;Vuelo;Salida;PSN;Tipo\\nAV 1;23:10;AV 2;00:40;74;A320\\nLA 1;00:10;LA 2;01:00;74;A320';
          const a=mete(deArchivo(ARCH.deTexto(T,'texto')).o),b=mete(deArchivo(ARCH.deTexto(T,'texto')).o);guarda('plan');const c=conflictos().filter(x=>x.s==='mal').length===1;
          const r=reubica(['74'],W().a,W().b),d=r.length===2&&r.every(x=>x.q.length&&x.q[0].id!=='74');return a.n===2&&b.n===0&&S.plan.length===2&&c&&d;})()""")
        pg.evaluate("AC.ejemplo()")
        for h in ('ahora','ubicar','plan','nov','cron'):pg.click('[data-tab='+h+']');tur=tur and pg.evaluate("document.documentElement.scrollWidth<=innerWidth&&!!$('pag').textContent")
        # v152: los vuelos entran solos, no se repiten, respetan lo del usuario y los días se comparan
        tur=tur and pg.evaluate("""(()=>{S.cfg.autoV=1;S.plan=[];S.fs=[];VER++;const t=ahora(),h=Array(24).fill(5);LV.epoch=0;
          AU.t={epoch:t,ll_epoch:t,llegan:[{icao:'a1',cs:'AVA9301',eta:t+1800,o:'SKRG',tipo:'A20N',mat:''}],ater:[],desp:[],med:{}};
          AU.it={base:[],rot:{AVA9301:'AVA9302'},dias:{x:{ll:[['AVA9301',t+2000,1,9,'SKRG','A20N'],['ARE4100',t+7200,.8,9,'SKCL','A320']],sa:[['AVA9302',t+9000,1,9,'SKCL','A20N']]}}};
          sinc();const a=S.plan.find(m=>m.kl==='AVA9301'),b=S.plan.find(m=>m.kl==='ARE4100');if(S.plan.length!==2||a.vs!=='AV 9302'||!P[a.psn]||!P[b.psn])return false;
          b.t0+=600;b.fijo=1;const x=b.t0;olvida([a]);S.plan=S.plan.filter(m=>m!==a);sinc();if(S.plan.length!==1||S.plan[0].t0!==x)return false;
          const d={dia:'',cerrado:true,ll:h,sa:h,tierra:h,est:[9,100,80,120],cat:{},al:{},zona:{},largas:0,med:{},pre:null};AU.dias={cat:{C:[50,100,80,120]},dias:{'2026-12-20':d,'2026-12-21':d}};
          pinta();const g=!!$('grSvg')&&durMin('C')===4500;S.cfg.autoV=0;return g;})()""")
        pg.evaluate("AC.ejemplo()")
        menu=menu and tur and pg.evaluate("S.plan.length>100&&S.plan.every(m=>P[m.psn])")
        # v153: los datos del robot en las líneas del tiempo: lo medido manda y lo esperado va de ahora en adelante
        abre(pg,'linea-del-tiempo')
        menu=menu and pg.evaluate("""(()=>{const t=Math.floor(Date.now()/1000),d=perISO(t-7200),fila=(a,b,c,x)=>[a,b,c,x,'A320','',null];
          SEMR.j={dias:{[d]:{ll:[fila('a1','AVA9301',t-7200,'SKRG'),fila('a2','AVA9400',t-3000,'SKCL')],sa:[fila('a1','AVA9302',t-1800,'SKCL')]}}};SEMR.rot=null;SEMR.filas=null;
          RDAT.t={epoch:t,ll_epoch:t,ater:[],desp:[],llegan:[{icao:'a3',cs:'ARE4100',eta:t+900,o:'SKMD',tipo:'A320'}],med:{}};RDAT.med={x:{ev:[{k:'in',icao:'a1',t0:t-7200,t1:t-6600,psn:'45'}]}};
          RDAT.it={rot:{AVA9400:'AVA9401'},dias:{x:{ll:[['ARE4100',t+1000,1,9,'SKMD','A320']],sa:[['AVA9401',t+3600,1,9,'SKRG','A320']]}}};
          const R=semrRot(),a=R.find(r=>r.mat==='A1'),b=R.find(r=>r.mat==='A2'),c=R.filter(r=>/4100/.test(r.vin));
          linFuente('hoy',true);return R.length===3&&a.psn==='45'&&a.tIn===t-6600&&!a.esp&&b.esp==='sal'&&b.v==='AV 9401'&&c.length===1&&c[0].esp==='aire'&&LIN.src==='hoy'&&LIN.n===96&&LIN.stays.length>=2;})()""")
        # v165: cargar archivos: Excel (la plantilla), CSV sin fecha, NOTAM y un archivo que no sirve; lo cargado llega a la operación real y se puede quitar
        abre(pg,'linea-del-tiempo');pg.evaluate("__cargar.abre()")
        def carga(a):
            pg.set_input_files('#cgF',a);pg.wait_for_function("!document.querySelector('.cg-lee')&&__cargar.IT.length");return pg.evaluate("__cargar.IT.map(x=>[x.k,x.c?[x.c.A,x.c.D,x.c.T].join():'',!!x.pideF].join('|')).join(' ')")
        tx=lambda n,t:{'name':n,'mimeType':'text/plain','buffer':t.encode('cp1252')}
        car=carga(tx('foto.csv','nombre,edad\nana,3\n'))=='no||false';pg.click('#cgNo')
        car=car and carga(tx('salidas.csv','Vuelo;Aerolínea;Destino;Hora;Sala\r\n8520;Avianca;Medellín;5:40 p. m.;C5\r\n'))=='vuelos|0,1,0|true' and pg.evaluate("(y=>y.v==='AV 8520'&&perHMde(y.to)==='17:40'&&y.p==='C5')(__cargar.IT[0].filas[0])");pg.click('#cgNo')
        car=car and carga(tx('n.txt','(C9001/26 NOTAMN\nQ) SKED/QMRLC/IV/NBO/A/000/999/\nA) SKBO B) 2612280500 C) 2612301000\nE) TWY K CERRADA POR MANTENIMIENTO)\n'))=='notam||false';pg.click('#cgNo')
        car=car and carga(R+'ocupacion/plantilla-vuelos.xlsx')=='vuelos|3,3,1|false'
        pg.click('#cgVa');pg.wait_for_timeout(700)
        car=car and pg.evaluate("(()=>{const r=(semrRot()||[]),a=r.find(x=>x.vin==='LA 4060'),b=r.find(x=>x.vin==='AV 9311');return cgUsa()&&a&&a.psn==='62'&&a.psn1==='38'&&b&&b.v==='AV 9312'&&b.psn==='76'&&semrDias().some(d=>d.d==='2026-12-28'&&d.n>=6)&&document.querySelector('dialog.cg').scrollWidth<=innerWidth})()")
        pg.click('[data-borra=vuelos]');car=car and pg.evaluate("!cgUsa()&&!localStorage.getItem('psn_v76_per_v')")
        if not car:errs.append('cargar archivos')
        # v185: restricciones del operador: la plantilla de Excel se lee entera, llegan a cada sección y se prenden y apagan; un NOTAM cargado cierra su PSN
        abre(pg,'restricciones');pg.evaluate("__oper.abre()");pg.click('#opSube')
        ope=carga(R+'restricciones/plantilla-restricciones.xlsx')=='oper||false' and pg.evaluate("__cargar.IT[0].L.length===8&&!__cargar.IT[0].av.length")
        pg.click('#cgVa');pg.wait_for_function("MANT.length===8");pg.click('#cgX')
        ope=ope and pg.evaluate("""(()=>{const t=mantTs('2027-01-05T09:00'),K=()=>JSON.parse(localStorage.getItem('psn_oper_controles')).map(x=>x.id),a=mantAhora(t);
          if(!(a.has('71')&&a.has('15')&&ROPER.calles(t,t+1)[0].ref==='K'&&ROPER.spots(t,t+1)[0].ref==='26'&&K().includes('EM-mod-7')&&K().includes('C-fil-2')&&K().includes('sala-C5')))return 1;
          __oper.abre();const b=q=>document.querySelector('#opDlg [data-a='+q+']').click();b('ninguna');if(mantAhora(t).size||K().length)return 2;b('todas');if(!mantAhora(t).has('71'))return 3;
          NOTAM.guarda(NOTAM.lista('(C9001/26 NOTAMN\\nA) SKBO B) 2701051000 C) 2701052300\\nE) PSN PRKG ACFT 45 CLSD)').lista,'solo','x',[]);if((mantAhora(t+3600).get('45')||{}).ef!=='cerrada')return 4;
          NOTAM.quita();if(mantAhora(t+3600).has('45'))return 5;MANT=[];mantCambio();__oper.dl.close();return true;})()""")
        if ope is not True:errs.append('restricciones del operador '+str(ope))
        # v128: editor de textos: un cambio se ve en la aplicación (fijo, con dato y en la guía) y se puede volver al original
        pg.goto(U+'textos/index.html');pg.wait_for_timeout(300)
        txt=pg.evaluate("document.querySelectorAll('.it').length")>=60
        pg.evaluate("TXT.pon('Filtros','Filtrado');TXT.pon('Quedan {1} aviones','Van {1}');TXT.ponPaso('restr|El menú',{t:'Otro',d:'[a]'},{t:'El menú',d:''})")
        abre(pg,'restricciones')
        txt=txt and pg.evaluate("(()=>{toast('Quedan 5 aviones');const a=TXT.paso('restr','El menú','')[0]==='Otro';return new Promise(r=>setTimeout(()=>{const t=document.body.textContent;const b=t.includes('Filtrado')&&t.includes('Van 5')&&!PRISTINE.body.includes('Filtrado');TXT.borra();r(a&&b&&!document.body.textContent.includes('Filtrado'));},60));})()")
        menu=menu and txt
        ok=(guia and menu and esq and n>130 and afecta>0 and ocup and lin>0 and oper>300 and pasos==96 and sem>2000 and semp==336 and capas
            and per>2000 and perp==336 and perc>=5 and permn>10 and permx<=137 and not errs)
        print(('OK  ' if ok else 'FALLA')+'  %-11s turno=%s textos=%s plataforma=%s notam=%s guía=%s manto/análisis=%s menú=%s esquema=%s nodos=%d afecta=%d ocup=%s medido=%d día=%d/%d semana=%d/%d periodo=%d/%d (%d-%d, %d conclusiones) capas=%s %s'%(
              nombre,tur,txt,plat,notam,guia,mant and anl,menu,esq,n,afecta,ocup,lin,oper,pasos,sem,semp,per,perp,permn,permx,perc,capas,('errores:'+str(errs[:2]) if errs else '')))
        if not ok:fallos.append(nombre)
        if '--shot' in sys.argv:pg.screenshot(path=R+'tools/_shot_'+nombre+'.png')
        c.close()
    b.close()
sys.exit(1 if fallos else 0)
