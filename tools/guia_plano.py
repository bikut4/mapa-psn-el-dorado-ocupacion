# -*- coding: utf-8 -*-
"""Saca del interior de la terminal (terminal/interior.html, src/terminal/3d/) el plano y la red de caminos que usa la
guía de pasajeros (guia/), y los deja en data/guia_plano.json.
Uso, cada vez que cambie el modelo:  bash tools/terminal3d.sh && python3 -I tools/build.py && python3 -I tools/guia_plano.py && python3 -I tools/build.py
Necesita Playwright (como tools/test.py; PW_CHROME = ruta de Chromium).  Tarda unos 20 segundos."""
import base64,json,os,struct,sys,time,zlib
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
JS=r"""()=>{const Q=__v3.prueba,A=Q.AN,R=A.R,M=A.M,E=Q.E,TR=Q.TR,VJ=A.VJ,o={},d=x=>Math.round(x*10);
  /* puertas del Swing gate que puede cruzar un pasajero que sale; las de desembarque y de servicio no */
  const SG=/^(A1|A3|A4|A5|A10|A12|A13|A16|A17|A20|A22|A23|A24|A27|A28|A29)$/;
  if(!R.at)R.ejes();const S=new Map(),L=[],sirve=n=>!n.d||(TR.PID[n.d]?!/salida|emb|eme/.test(TR.PID[n.d].t)&&TR.PID[n.d].g!=='IN':SG.test(n.d)),pon=n=>{if(n&&!S.has(n)&&sirve(n)){S.set(n,L.length);L.push(n)}};
  for(const g of VJ.G)for(const [n,p] of g[1])if(!/reclamo/i.test(n))pon(R.cerca(...p));
  for(const [k] of VJ.libres('nal')){const q=VJ.lugarIni(k);pon(R.cerca(q[1],q[2],q[3]))}
  for(let i=0;i<L.length;i++){const V=R.vec(L[i]);for(let q=0;q<V.length;q+=2)pon(V[q])}
  /* nodos: [i, j, medio metro de altura]; los de los pasos en diagonal traen además su sitio exacto y sus vecinos */
  const raro=L.filter(n=>n.k[0]==='e'),N=L.filter(n=>n.k[0]!=='e');
  o.nodos=N.map(n=>[n.i,n.j,Math.round(n.y*2)]);
  const id=new Map();N.forEach((n,i)=>id.set(n,i));raro.forEach((n,i)=>id.set(n,N.length+i));
  o.raro=raro.map(n=>({x:+n.x.toFixed(2),z:+n.z.toFixed(2),y:Math.round(n.y*2),d:n.d,v:R.vec(n).filter((m,q)=>q%2===0&&id.has(m)).map(m=>id.get(m))}));
  o.puertas={};N.forEach((n,i)=>{if(n.d)(o.puertas[n.d]=o.puertas[n.d]||[]).push(i)});
  /* parejas de puntos vecinos que no se comunican (hueco entre los dos) */
  const K=new Map();N.forEach((n,i)=>{const k=n.i+','+n.j;(K.get(k)||K.set(k,[]).get(k)).push(i)});o.no=[];
  N.forEach((n,a)=>{const V=new Set(R.vec(n));for(const [x,y] of [[1,0],[0,1],[1,1],[1,-1]])for(const b of K.get((n.i+x)+','+(n.j+y))||[]){const m=N[b];if(Math.abs(Math.round(n.y*2)-Math.round(m.y*2))>1)continue;if(!V.has(m)&&!(x&&y))o.no.push(a,b)}});
  o.pasos=TR.pasos.filter(q=>/lector|filtro|mig/.test(q.t)&&q.g!=='IN').map(q=>[q.id,q.t,q.g,d(q.x),d(q.z),Math.round(q.y*2),q.bio?1:0]);
  o.asc=TR.puntos.filter(q=>q.t==='asc').map(q=>[q.id,...X(q.u,q.v),Math.round(q.y*2)]);o.bus=TR.puntos.filter(q=>q.t==='bus').map(q=>[q.a,...X(q.u,q.v),Math.round(q.y*2)]);
  function X(u,v){const K=1/1.099;return [d((u+396.6)*K),d((v+123.3)*K)]}
  const ex=/ \/ /;
  o.sitios=VJ.G.map(([g,L])=>[g,L.map(([n,p])=>[n,d(p[0]),d(p[2]),Math.round(p[1]*2),VJ.zona(n,p)||''])]);
  o.tiendas=TR.puntos.filter(q=>q.t==='tienda').map(q=>[q.n,q.tipo,...X(q.u,q.v),Math.round(q.y*2),q.cl]);
  o.check=[];for(const q of TR.puntos)if(q.t==='check')o.check.push([q.n||'',q.isla||'',q.auto?1:0,...X(q.u,q.v),Math.round(q.y*2)]);
  o.muros=E.muros.filter(m=>m[5]-m[4]>.7).map(m=>[m.slice(0,4).map(d),+m[4].toFixed(1),+m[5].toFixed(1),m[6]?[d(m[6].x),d(m[6].z),+m[6].c.toFixed(4),+m[6].s.toFixed(4),d(m[6].hl),Math.max(1,d(m[6].hg))]:0]);
  o.pisos=E.pisosM.filter(s=>!s.eme).map(s=>({y:s.y,r:s.r?[s.a,s.b]:0,P:s.P.map(p=>p.map(d)),H:(s.H||[]).map(h=>h.map(d))}));
  o.banos=TR.banos.map(b=>[...X(b[0],b[1]),Math.round(b[2]*2),b[3]||'']);
  o.entradas=VJ.libres('nal').filter(q=>q[0][0]==='T').map(([k,n])=>{const q=VJ.lugarIni(k);return [k,n,d(q[1]),d(q[3]),Math.round(q[2]*2)]});
  return o}"""
def saca():
    with sync_playwright() as p:
        x=os.environ.get('PW_CHROME') or ('/opt/pw-browsers/chromium' if os.path.exists('/opt/pw-browsers/chromium') else None)
        b=p.chromium.launch(**({'executable_path':x} if x else {}));pg=b.new_page(viewport={'width':300,'height':200})
        pg.route('**/raw.githubusercontent.com/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
        pg.goto('file://'+R+'terminal/index.html')
        for _ in range(60):
            time.sleep(1);f=next((f for f in pg.frames if 'interior.html' in f.url),None)
            try:
                if f and f.evaluate("!!(window.__v3&&__v3.prueba&&__v3.prueba.VU.V.length)"):break
            except Exception:pass
        else:raise SystemExit('el interior no abrió')
        o=f.evaluate(JS);b.close();return o
def matriz():
    """De los metros del modelo a longitud y latitud: MATRIZ de anfitrion.js, y de ahí al mapa (data/geo_mapa.json)."""
    import re
    s=open(R+'src/terminal/3d/anfitrion.js',encoding='utf-8').read();n=lambda k:[float(v) for v in re.search(k+r'=\[([-\d.,]+)\]',s).group(1).split(',')]
    (a,b),(cx,cz)=n('GIRO'),n('CORRE');E=1.099;G=json.load(open(R+'data/geo_mapa.json'))
    ox,oz=-396.6*a+123.3*b+cx,-396.6*b-123.3*a+cz
    # metros X (oriente) = a·E·x − b·E·z + ox;  Z (sur) = b·E·x + a·E·z + oz;  origen en (7000, 4300) del mapa
    return {'a':a*E,'b':b*E,'ox':ox,'oz':oz,'lon0':G['lon0']+(7000/G['S']+G['EMIN'])/G['KX'],'lat0':G['lat0']+(G['NMAX']-4300/G['S'])/G['KY'],'KX':G['KX'],'KY':G['KY']}
def arma(o):
    # el piso 4 (oficinas de aerolíneas) no va en la guía: ahí no hay salas ni servicios para quien va a viajar
    A4=30;fuera={i for i,n in enumerate(o['nodos']) if n[2]>A4}
    if fuera:
        q,k={},0
        for i in range(len(o['nodos'])+len(o['raro'])):
            if i not in fuera:q[i]=k;k+=1
        o['nodos']=[n for i,n in enumerate(o['nodos']) if i not in fuera]
        for r in o['raro']:r['v']=[q[v] for v in r['v'] if v in q]
        o['puertas']={d:[q[v] for v in L if v in q] for d,L in o['puertas'].items()}
        o['no']=[q[v] for a,b in zip(o['no'][::2],o['no'][1::2]) if a in q and b in q for v in (a,b)]
    o['asc']=[a for a in o['asc'] if a[3]<=A4];o['tiendas']=[t for t in o['tiendas'] if t[4]<=A4];o['banos']=[b for b in o['banos'] if b[2]<=A4]
    o['sitios']=[[g,[s for s in L if s[3]<=A4]] for g,L in o['sitios']]
    N=o['nodos'];orden=sorted(range(len(N)),key=lambda k:(N[k][2],N[k][1],N[k][0]));nuevo=[0]*len(N)
    for q,k in enumerate(orden):nuevo[k]=q
    n0=len(N);mv=lambda k:nuevo[k] if k<n0 else k
    # tramos seguidos: altura, fila, columna inicial y largo
    T=[];ult=None
    for k in orden:
        i,j,y=N[k]
        if ult and ult[0]==y and ult[1]==j and ult[2]+ult[3]==i:ult[3]+=1
        else:ult=[y,j,i,1];T.append(ult)
    red=base64.b64encode(zlib.compress(b''.join(struct.pack('<hhhh',*t) for t in T),9)).decode()
    # muros por piso: lo que corta a la altura del pecho
    niv=[(0,-1,2.5),(1,3,6.9),(2,7,11.5),(3,12,15.5)];Y=[0,4.7,8.7,13.7];mu={k:[] for k,_,_ in niv}
    for r,a,b,f in o['muros']:
        for k,_,_ in niv:
            if a<Y[k]+1.1 and b>Y[k]+1:
                if f:mu[k].append([1]+f)
                elif max(r[1]-r[0],r[3]-r[2])>=4:mu[k].append([0]+r)
    for k in mu:mu[k]=[list(t) for t in sorted({tuple(m) for m in mu[k]})]
    pi={k:[] for k,_,_ in niv}
    for s in o['pisos']:
        for k,a,b in niv:
            if s['r']:
                if s['r'][0]<Y[k]+2 and s['r'][1]>Y[k]-2:pi[k].append([1,s['P'],s['H']])
            elif a<=s['y']<=b:pi[k].append([0,s['P'],s['H']])
    raro=[{**r,'v':[mv(v) for v in r['v']]} for r in o['raro']]
    pu={d:sorted(mv(v) for v in L) for d,L in o['puertas'].items()}
    no=[mv(v) for v in o['no']]
    return {'v':1,'ll':matriz(),'n':n0,'red':red,'raro':raro,'puertas':pu,'no':no,'muros':mu,'pisos':pi,**{k:o[k] for k in ('pasos','asc','bus','sitios','tiendas','check','banos','entradas')}}
if __name__=='__main__':
    o=saca();D=arma(o)
    t=json.dumps(D,ensure_ascii=False,separators=(',',':'));open(R+'data/guia_plano.json','w',encoding='utf-8').write(t+'\n')
    print('guia_plano.json',len(t)//1024,'KB ·',D['n'],'puntos ·',{k:len(json.dumps(v))//1024 for k,v in D.items()})
    if '-v' in sys.argv:
        for k in ('asc','bus','check','banos','entradas'):print(k,D[k][:14])
        print('no',len(D['no'])//2,'raro',len(D['raro']),'puertas',len(D['puertas']),{k:len(v) for k,v in D['muros'].items()})
        for g,L in D['sitios']:print(g,L)
        print(D['tiendas'][:8],len(D['tiendas']))
