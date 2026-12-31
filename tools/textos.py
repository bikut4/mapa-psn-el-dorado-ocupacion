# -*- coding: utf-8 -*-
"""v128: saca de src/ la lista de textos que se ven en pantalla, para el editor de textos (textos/).
Lo usa tools/build.py en cada armado, así los textos nuevos salen solos en el editor.
Ver la lista:  python3 -I tools/textos.py
Traer los del estudio de restricciones (otro repositorio, ya armado):
  python3 -I tools/textos.py --estudio ../restricciones-psn-el-dorado"""
import re,html,os,glob,io,json,sys
M='\ue000'                      # hueco: un dato que pone el código
ATR=re.compile(r'''\b(title|placeholder|aria-label|data-label|alt)\s*=\s*("([^"]*)"|'([^']*)')''')
# ---------- lector mínimo de JavaScript: solo interesan las cadenas y cómo se unen ----------
PAL=re.compile(r'[A-Za-z_$][\w$]*|\d[\w.]*')
ANTES_RX={'return','typeof','case','in','of','delete','void','throw','new','else','do'}
ESC={'n':'\n','t':'\t','r':'','b':'','f':'','v':'','0':''}
def escape(s,i):
    c=s[i]
    if c=='u':
        if s[i+1]=='{':
            j=s.index('}',i);return chr(int(s[i+2:j],16)),j+1
        a=int(s[i+1:i+5],16)
        if 0xD800<=a<0xDC00 and s[i+5:i+7]=='\\u':return chr(0x10000+((a-0xD800)<<10)+int(s[i+7:i+11],16)-0xDC00),i+11
        return chr(a),i+5
    if c=='x':return chr(int(s[i+1:i+3],16)),i+3
    if c=='\n':return '',i+1
    return ESC.get(c,c),i+1
def lista(s,i,fin):
    """Lee hasta el cierre `fin`; devuelve (elementos, posición siguiente)."""
    r=[];n=len(s)
    while i<n:
        c=s[i]
        if c.isspace():i+=1;continue
        if s.startswith('//',i):
            j=s.find('\n',i);i=n if j<0 else j;continue
        if s.startswith('/*',i):i=s.index('*/',i)+2;continue
        if c==fin:return r,i+1
        if c in '"\'':
            i+=1;b=[]
            while s[i]!=c:
                if s[i]=='\\':x,i=escape(s,i+1);b.append(x)
                else:b.append(s[i]);i+=1
            i+=1;r.append(('s',''.join(b)));continue
        if c=='`':
            i+=1;p=[];b=[]
            while s[i]!='`':
                if s[i]=='\\':x,i=escape(s,i+1);b.append(x)
                elif s.startswith('${',i):
                    p.append(''.join(b));b=[];e,i=lista(s,i+2,'}');p.append(e)
                else:b.append(s[i]);i+=1
            i+=1;p.append(''.join(b));r.append(('t',p));continue
        if c in '([{':
            e,i=lista(s,i+1,{'(':')','[':']','{':'}'}[c]);r.append(('g',c,e));continue
        if c=='/':
            a=r[-1] if r else None
            rx=a is None or (a[0]=='p' and a[1] not in ('++','--')) or (a[0]=='w' and a[1] in ANTES_RX) or (a[0]=='g' and a[1]=='{')
            if rx:
                i+=1;cl=False
                while s[i]!='/' or cl:
                    if s[i]=='\\':i+=1
                    elif s[i]=='[':cl=True
                    elif s[i]==']':cl=False
                    i+=1
                i+=1
                while i<n and s[i].isalpha():i+=1
                r.append(('w','/rx/'));continue
        m=PAL.match(s,i)
        if m or ord(c)>127:
            w=m.group() if m else c;r.append(('w',w));i+=len(w);continue
        for op in ('===','!==','...','=>','==','!=','<=','>=','&&','||','??','?.','++','--','+=','-='):
            if s.startswith(op,i):r.append(('p',op));i+=len(op);break
        else:r.append(('p',c));i+=1
    return r,i
def cadenas(el,sale):
    """Une 'a '+x+' b' y `a ${x} b` en un solo texto con huecos."""
    tr=[];act=[];ant=None
    for e in el:
        if e[0]=='p' and e[1] not in ('+','.','?.') or (e[0]=='w' and e[1] in ANTES_RX):
            tr.append((act,ant,e[1]));act=[];ant=e[1]
        else:act.append(e)
    tr.append((act,ant,None))
    for ch,a,d in tr:
        ops=[[]]
        for e in ch:
            if e==('p','+'):ops.append([])
            else:ops[-1].append(e)
        txt='';hay=False
        for o in ops:
            if len(o)==1 and o[0][0]=='s':txt+=o[0][1];hay=True
            elif len(o)==1 and o[0][0]=='t':
                hay=True
                for x in o[0][1]:
                    if isinstance(x,str):txt+=x
                    else:txt+=M;cadenas(x,sale)
            else:
                if o:txt+=M
                for e in o:
                    if e[0]=='s':sale(e[1],False)
                    elif e[0]=='t':cadenas([e],sale)
                    elif e[0]=='g':cadenas(e[2],sale)
        CMP=('===','!==','==','!=','case')
        if hay:sale(txt,a in CMP or d in CMP)
# ---------- de una cadena a los textos que se ven ----------
NOTXT=re.compile(r'^\s*[a-z-]+="|^(https?:|\.\.?/|#|\.[a-z]|\[|--|M-?[\d'+M+r']|rgba?\(|translate|scale|rotate|matrix|data:|text/|application/|image/|\$|var\(|calc\()|[{};]|=>|!important|:not\(|\w\[|__|(^|\s)[#.][a-z][\w-]*(\s|,|>|$)|^\d*(px|ms|%)|linear-gradient|\d(px|em|rem|vw|vh)\b|^(Escape|Enter|Arrow\w+|Home|End|Page\w+|Delete|Backspace|Tab|Shift|Bearer.*|Accept.*|Authorization|Content-Type|SVG\w+|Set|Map|America/\w+|DM Sans.*)$')
def pon(t,plano,sale):
    t=re.sub(r'\s+',' ',html.unescape(t)).strip()
    t=re.sub('(?:'+M+r'\s*)+(?='+M+')','',t)
    fijo=t.replace(M,'');L=re.findall(r'[^\W\d_]',fijo)
    if len(L)<(4 if M in t else 2):return
    if plano:
        if NOTXT.search(t):return
        pal=fijo.split()
        if ' ' not in t.strip():
            if not re.match(r'^[^a-z\d_/.,|()=&?-]',fijo) or (fijo.isupper() and len(fijo)<5) or re.search(r'[a-z][A-Z]|[=&/_]',fijo):return
        elif all(re.match(r'^[a-z\d_.:,>#*%()/-]+$',p) for p in pal) and (len(pal)<3 or re.search(r'[a-z]-[a-z]|[a-z]\d|:|>',fijo)):return
        elif not re.search(r'[^\W\d_]{3}',fijo):return
        elif re.fullmatch(r'[A-Z\d, .-]+',fijo) and len(fijo)<40:return
    i=[0]
    def num(m):i[0]+=1;return '{%d}'%i[0]
    sale(re.sub(M,num,t))
def de_html(t,sale):
    for tag in re.findall(r'<[^<>]*>?',t):
        for m in ATR.finditer(tag):pon(m.group(3) or m.group(4) or '',False,sale)
    a,b=t.find('<'),t.find('>')
    if b>=0 and (a<0 or b<a):                 # empieza a mitad de una etiqueta
        for m in ATR.finditer(t[:b]):pon(m.group(3) or m.group(4) or '',False,sale)
        t=t[b+1:]
    for x in re.split(r'<[A-Za-z/!][^<>]*>?',t):pon(x,False,sale)
def de_js(src,sale):
    def una(t,cmp):
        if cmp or not t.strip(M+' \n'):return
        if re.search(r'</?[a-zA-Z][^<]*|&[a-z]+;',t) or (re.search(r'"\s*[^<>]*>',t)):de_html(t,sale)
        else:pon(t,True,sale)
    cadenas(lista(src,0,None)[0],una)
# ---------- secciones con nombre para el usuario ----------
SEC={'57c':'Interior de la terminal','02':'Mapa y PSN','03':'Mapa y PSN','04':'Restricciones','05':'Mapa y PSN','06':'Mapa y PSN','07':'Restricciones','08':'Buscador y filtros','09':'Buscador y filtros',
 '10':'Capas y ajustes','11':'Editor de restricciones','12':'Edición del mapa','13':'Posiciones sugeridas','14':'Edición del mapa','15':'Lista de PSN','16':'Ocupación','17':'Ocupación',
 '18':'Ocupación','19':'Tarjeta de cada PSN','20':'Línea del tiempo','22':'Análisis de un periodo','23':'Análisis de un periodo','25':'Títulos y menú','00':'Títulos y menú','26':'Línea del tiempo',
 '27':'Línea del tiempo','28':'Operación en tiempo real','29':'Guía: botones','30':'Mantenimientos','31':'Análisis técnico','32':'Restricciones','35':'Leyenda de colores','36':'Operación en tiempo real',
 '37':'Operación en tiempo real','38':'Operación en tiempo real','39':'Operación en tiempo real','40':'Operación en tiempo real','41':'Operación en tiempo real','42':'Operación en tiempo real',
 '43':'Operación en tiempo real','44':'Línea del tiempo','45':'Plataforma y spots','46':'Fecha a la vista','47':'Títulos y menú','48':'Plataforma y spots','49':'NOTAM','50':'NOTAM','51':'NOTAM','52':'Clave de edición','53':'Simulación 3D y X-Plane','54':'Cargar archivos','55':'Interior de la terminal','56':'Edición: locales','57':'Restricciones','90':'Aviación general'}
PASOS=('  const B=(t','  }[PAGINA];')   # los pasos de la guía van aparte
def sin_pasos(s):
    a,b=s.index(PASOS[0]),s.index(PASOS[1]);return s[:a]+s[b+len(PASOS[1]):]
def pasos_js(s):
    a,b=s.index(PASOS[0]),s.index(PASOS[1]);assert s.count(PASOS[1])==1
    return 'function(){'+s[a:b].replace('  const P={','  return {',1)+'};}'
SWP=("{const B=(t,c='')=>",' let k=0,nivAntes')   # los pasos de la guía de Swing gate
def pasos_swing(s):
    assert s.count(SWP[0])==1 and s.count(SWP[1])==1
    a,b=s.index(SWP[0]),s.index(SWP[1]);return 'function(){'+s[a+1:b]+'return P;}'
def saca_html(s,sale):
    for sc in re.findall(r'<script\b[^>]*>(.*?)</script>',s,re.S):de_js(sc.replace('/*@@ESTILO@@*/','').replace('/*@@TEXTOS@@*/',''),sale)
    s=re.sub(r'<!--.*?-->','',s,flags=re.S);s=re.sub(r'<(script|style|title)\b.*?</\1>','',s,flags=re.S)
    de_html(s,sale)
def catalogo(R):
    """[{s: sección, t: [textos]}], sin repetidos y en el orden del código."""
    leer=lambda p:io.open(R+p,encoding='utf-8').read()
    cat={};vis=set()
    def en(sec):
        def f(t):
            if t not in vis:vis.add(t);cat.setdefault(sec,[]).append(t)
        return f
    saca_html(leer('src/menu.html'),en('Menú de inicio'))
    de_js(leer('src/estilo.js'),en('Menú de inicio'))
    saca_html(leer('src/body.html'),en('Menús, ventanas y botones'))
    for f in sorted(glob.glob(R+'src/js/*.js')):
        b=os.path.basename(f);s=leer('src/js/'+b)
        if b[:2] in ('01','21'):continue
        if b.startswith('29-guia'):s=sin_pasos(s)
        try:de_js(s,en(SEC.get('53' if b.startswith('54-vuelos') or b[:3] in ('53c','52a','52b','52c','52d','52e','52f') and b[:4]!='52b3' else '37' if b[:4]=='52b3' else '57c' if b.startswith('57-controles') else '54' if b[:3]=='42d' else b[:2],'Otros')))
        except (IndexError,ValueError) as e:print('textos.py: no pude leer',b,'(',e,') — sus textos no salen en la lista')
    saca_html(re.sub(r'/\*@@\w+@@\*/','',leer('src/turno/turno.html')),en('Centro de turno'));de_js(leer('src/turno/turno.js')+leer('src/turno/auto.js'),en('Centro de turno'))
    saca_html(re.sub(r'/\*@@\w+@@\*/','',leer('src/guia/guia.html')),en('Guía para pasajeros'));de_js(leer('src/guia/plano.js')+leer('src/guia/camina.js')+leer('src/guia/tablero.js')+leer('src/guia/acompana.js')+leer('src/guia/guia.js'),en('Guía para pasajeros'))
    s=leer('src/vendor/swing-gate.html');a,b=s.index(SWP[0]),s.index(SWP[1])
    saca_html((s[:a]+'{let k=0,nivAntes'+s[b+len(SWP[1]):]).replace(leer('src/textos.js'),''),en('Swing gate'))
    for t in json.loads(leer('src/vendor/estudio-textos.json')):en('Estudio de restricciones')(t)
    return [{'s':k,'t':v} for k,v in cat.items()]
if __name__=='__main__':
    R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
    if '--estudio' in sys.argv:
        E=os.path.abspath(sys.argv[sys.argv.index('--estudio')+1])+'/';r=[]
        leer=lambda p:io.open(E+p,encoding='utf-8').read()
        f=lambda t:t in r or r.append(t)
        saca_html(re.sub(r'/\*@\w+@\*/','',leer('src/pagina.html')),f);de_js(leer('dist/app/app.js'),f)
        io.open(R+'src/vendor/estudio-textos.json','w',encoding='utf-8').write(json.dumps(r,ensure_ascii=False,indent=0)+'\n')
        print(len(r),'textos del estudio');sys.exit()
    c=catalogo(R)
    for x in c:
        print('\n##',x['s'],len(x['t']))
        for t in x['t']:print('  ',t[:170])
    print('\ntotal',sum(len(x['t']) for x in c))
