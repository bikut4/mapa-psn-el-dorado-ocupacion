# -*- coding: utf-8 -*-
"""v151: arma turno/index.html (Centro de turno), una aplicación aparte.
No copia el motor: toma de src/js/ los pedazos que necesita (reglas, criterios de asignación,
mantenimientos, NOTAM, lectura de archivos) y les pone al lado src/turno/.  Si un corte deja de
encontrarse, el armado se detiene y dice cuál."""
import json,re
# (archivo, desde, hasta sin incluir)
CORTES=[
 ('02-aeronaves','const isPuenteContactOverride=','function getSalaInfo('),
 ('02-aeronaves','const modelGroups={}','const NS='),
 ('08-buscador','const numId=','const COMMON_BOG_MODELS'),
 ('04-reglas','/* Lógica de Restricciones */','/* Estado global */'),
 ('04-reglas','function catAsumida(','const effCat='),
 ('10-mapa-real','const GZ={','function geoZoneRect('),
 ('10-mapa-real','const ll2w=','\n'),
 ('13-sugeridas','const PREFK=','/* la sugerida de mayor prioridad'),
 ('17-asignacion','const ICAO2IATA=','/* una posición se considera ocupada'),
 ('17-asignacion','const MUELLE_NAL=','function asignar(){'),
 ('18-salidas','const T2_PSN=','\n'),
 ('22-periodo','const perISO=','\n'),
 ('22-periodo','const perMedianoche=','\n'),
 ('22-periodo','const perSinTilde=','\n'),
 ('22-periodo','/* hora o fecha-hora de una celda','const perHMde='),
 ('22-periodo','const PER_OACI=','/* filas guardadas por versiones anteriores'),
 ('22-periodo','const perEstCorta=','\n'),
 ('28-envivo','const VIVO_URL=','\n'),
 ('28-envivo','const VIVO_QUIETO=','const vivoMismo='),
 ('30-mantenimientos',"var MANTK=",'/* una vista de «blk»'),
 ('42c-comparar-dias','function comparaDias(H){','\nreturn{dias:hDias'),
 ('38-vuelos-psn','const IATA={','const hm='),
 ('38-vuelos-psn','/* «AVA9301» ->','const alDe='),
 ('38-vuelos-psn','const ESTADOS=','/* códigos compartidos: misma hora'),
 ('38-vuelos-psn','function tvfAgrupa(','/* minutos del día -> hora real'),
 ('38-vuelos-psn','function epochDe(','\n  }'),
]
def corta(s,a,b,quien):
    assert s.count(a)==1,'turno.py: no encuentro (una sola vez) «'+a+'» en '+quien
    i=s.index(a);j=s.index(b,i+len(a))
    if b=='\n  }':j+=len(b)
    if b.startswith('\nreturn{dias:'):j=s.index('\n',j+1)   # el componente completo, con su cierre
    return s[i:j].rstrip()+'\n'
def reglas(leer):
    """Las reglas que mandan son las de emb.json (ver CLAUDE.md)."""
    d=json.loads(leer('data/reglas.json'));e=json.loads(leer('data/emb.json'));v=json.loads(e['keys']['psn_v29_rules'])
    d['rules']=v['rules']
    for k,p in v['pos'].items():d['positions'].setdefault(k,{}).update(p)
    return d,e['ts']
def geo(leer):
    g=json.loads(leer('data/geo_mapa.json'))
    o={k:g[k] for k in ('S','lat0','lon0','EMIN','NMAX','KX','KY','rw')}
    o['pos']={k:{'x':p['x'],'y':p['y']} for k,p in g['pos'].items()}
    V={'65':[8524,5109],'66':[8586,5035],'67':[8642,4968],'68':[8697,4901]} # v150: mandan las de la AIP (ver 12-editor-posiciones.js)
    for k,p in (json.loads(json.loads(leer('data/emb.json'))['keys'].get('psn_v30_pos') or '{}').get('geo') or {}).items():
        if k in o['pos'] and [p.get('x'),p.get('y')]!=V.get(k):o['pos'][k]={'x':p['x'],'y':p['y']}
    o['taxi']=[{'ref':t.get('ref'),'name':t.get('name')} for t in g['taxi']];o['spots']=[{'id':s['id']} for s in g['spots']]
    return o
def arma(leer,datos,cadena,est,txj):
    js=lambda o:cadena(json.dumps(o,ensure_ascii=False,separators=(',',':')))
    d,ts=reglas(leer);op=json.loads(leer('data/operacion_emb.json'))['salidas']
    pre=('const DATA='+js(d)+',REG_TS='+str(ts)+';\nconst GEO='+js(geo(leer))+';const SC=GEO.S,TAXI=GEO.taxi;\n'
         'const EJEMPLO='+js([[s['h'],s['v'],s.get('in') or '',s['p'],s['z'],s.get('m') or ''] for s in op])+';\n'
         "const P=DATA.positions,RULES=DATA.rules,IDS=Object.keys(P),CATS=['B','C','D','E','F'];\n"
         +leer('src/turno/base.js'))
    m=''.join(corta(leer('src/js/'+f+'.js'),a,b,f) for f,a,b in CORTES)
    cod=pre+datos(m+leer('src/js/49-notam-datos.js'))+leer('src/turno/turno.js').replace('/*@auto@*/',leer('src/turno/auto.js'))
    h=leer('src/turno/turno.html')
    for a,b in (('/*@@ESTILO@@*/',est),('/*@@TEXTOS@@*/',txj),('/*@@CSS@@*/',leer('src/turno/turno.css')),('/*@@APP@@*/',cod)):
        assert h.count(a)==1,a;h=h.replace(a,b)
    return h
