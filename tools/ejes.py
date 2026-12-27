#!/usr/bin/env python3
"""v158. Pone cada PSN del mapa real sobre su eje pintado y con la nariz en su martillo.

Lee data/martillos.json (medido sobre la foto aérea de 2025) y corrige la posición y el rumbo en data/geo_mapa.json, en la
copia de data/emb.json (que es la que manda al abrir) y en tools/psn_coord.json (la que usa el robot para ubicar aviones).
El centro es el del avión de la categoría más grande que admite la PSN. No toca 62 a 68, G1 a G9 ni F10: no se ven en la foto.
Uso: python3 -I tools/ejes.py"""
import json,math,pathlib,time
R=pathlib.Path(__file__).resolve().parent.parent
MA=json.loads((R/'data/martillos.json').read_text());G=json.loads((R/'data/geo_mapa.json').read_text());E=json.loads((R/'data/emb.json').read_text())
POS=json.loads(E['keys']['psn_v30_pos']);CAT=json.loads(E['keys']['psn_v29_rules'])['pos'];PC=json.loads((R/'tools/psn_coord.json').read_text())
# largo, y metros del centro a la rueda de nariz, por categoría (los mismos de la simulación)
LAR={'B':(24.1,8.8),'C':(37.6,13.7),'D':(44.9,17.3),'E':(56.7,23.2),'F':(87.6,38.6)}
TIP={'A318':31.4,'A319':33.8,'A320':37.6,'A321':44.5,'B733':33.4,'B737':33.6,'B738':39.5,'B739':42.1,'B752':47.3,'B757':47.3,'B763':54.9,'B767':54.9,'B772':63.7,'B777':68,'B773':73.9,'B77W':73.9,'B787':60,'B788':56.7,'B789':62.8,
     'A330':61,'A332':58.8,'A333':63.7,'A300':54,'A340':63.7,'A342':59.4,'A343':63.7,'A346':75.3,'A359':66.8,'A35K':73.8,'A380':72.7,'B747':70.7,'MD11':61.6,'DC10':55,'MD83':45.1,'E170':29.9,'E190':36.2,'F100':35.5,'E145':29.9,'AT45':22.7,'AT46':22.7,'AT72':27.2,'AT76':27.2,'ATX':27.2,'JS41':19.3}
n=0;mov=[]
for i,(x,y,r,_,_,L) in MA.items():
    if i=='F10' or i not in G['pos']:continue
    l,na=LAR[CAT.get(i,{}).get('max','C')];b=[(abs(TIP[t]-l),f) for f,s in L for t in s.replace('|','/').split('/') if t in TIP]
    f=(min(b)[1] if b else L[len(L)//2][0] if L else 0)-na;h=math.radians(r);X,Y=x+math.cos(h)*f,y+math.sin(h)*f
    q={'x':round(X*G['S']),'y':round(Y*G['S']),'rot':round(r+90)%360}
    a=POS['geo'].get(i) or G['pos'][i];mov.append((round(math.hypot(a['x']-q['x'],a['y']-q['y'])/G['S'],1),i))
    G['pos'][i].update(q);POS['geo'][i]=q
    if i in PC:PC[i]=[round(G['lat0']+(G['NMAX']-q['y']/G['S'])/G['KY'],6),round(G['lon0']+(q['x']/G['S']+G['EMIN'])/G['KX'],6)]
    n+=1
E['keys']['psn_v30_pos']=json.dumps(POS,separators=(',',':'));E['ts']=int(time.time()*1000);E['date']=time.strftime('%Y-%m-%dT%H:%M:%S.000Z',time.gmtime())
W=lambda p,o,**k:(R/p).write_text(json.dumps(o,ensure_ascii=False,**k))
print(n,'PSN; más corridas (m):',sorted(mov,reverse=True)[:12])
W('data/geo_mapa.json',G,separators=(',',':'));W('data/emb.json',E,separators=(',',':'));W('tools/psn_coord.json',PC,separators=(',',':'))
