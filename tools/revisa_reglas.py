# -*- coding: utf-8 -*-
"""Busca reglas dudosas en data/reglas.json (repetidas, que se contradicen, que no limitan nada,
en un solo sentido, con posiciones que no existen).  Uso:  python3 -I tools/revisa_reglas.py [archivo]"""
import json,collections,re,sys
import os
f=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','reglas.json')
d=json.load(open(f,encoding='utf-8'));P=d['positions'];R=d['rules']
C='BCDEF'
out=collections.defaultdict(list)
def toks(c):return [x for x in re.split(r'[,\s]+',c.upper()) if x and x not in('REMOTO',)]
pairs=collections.defaultdict(list)
for i,r in enumerate(R):
    s,t,c,e=r['source'],r['target'],r['condition'],r['effect']
    pairs[(s,t)].append(r)
    if s not in P:out['origen no existe'].append(f"{s}→{t}")
    if t not in P:out['destino no existe'].append(f"{s}→{t}")
    if s==t:out['regla sobre sí misma'].append(s)
    if s in P and c.upper()!='ANY':
        tk=toks(c);mx,mn=P[s]['max'],P[s]['min']
        for x in tk:
            if x[0] in C and not (C.index(mn)<=C.index(x[0])<=C.index(mx)):
                out['condición con tamaño que el origen no admite'].append(f"{s}→{t}: «{c}» pero {s} admite {mn}–{mx}")
    m=re.match(r'max\s*([B-F])',e,re.I)
    if m and t in P:
        if C.index(m.group(1))>=C.index(P[t]['max']):
            out['«max» que no limita nada (igual o mayor a lo que admite el destino)'].append(f"{s}→{t}: {e}, {t} ya admite hasta {P[t]['max']}")
for k,v in pairs.items():
    if len(v)>1:
        es=[(r['condition'],r['effect']) for r in v]
        if len(set(es))<len(es):out['reglas repetidas'].append(f"{k[0]}→{k[1]} {es}")
        else:out['varias reglas para el mismo par (revisar si se contradicen)'].append(f"{k[0]}→{k[1]}: "+' | '.join(f"{c}: {e}" for c,e in es))
# asimetría: A cierra B siempre (Any X) pero B no tiene nada sobre A
for (s,t),v in pairs.items():
    if any(r['condition'].upper()=='ANY' and r['effect']=='X' for r in v) and (t,s) not in pairs and t in P and s in P:
        out['cierre en un solo sentido (A cierra a B con cualquier avión, B no dice nada de A)'].append(f"{s}→{t}")
for k in out:print(f"## {k} ({len(out[k])})");[print(' -',x) for x in out[k]]
print('total reglas',len(R))
