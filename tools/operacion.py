"""v152: datos de la operación para el Centro de turno (turno/), sin que nadie tenga que pegarlos.

La corre el robot (.github/workflows/envivo.yml) después de cada foto en vivo. Con la cuenta gratis de
OpenSky y lo que ya dejan envivo.py y semana.py, escribe en la rama `envivo`:

  turno.json        lo que viene en el aire hacia Bogotá con su hora calculada, lo que aterrizó y despegó
                    en las últimas horas y los tiempos medidos. Cambia en cada corrida.
  itinerario.json   lo que se espera hoy y mañana: los vuelos que se repiten en los días guardados.
  medidas/DIA.json  tiempos medidos con el recorrido en tierra, visto cada minuto (OpenSky deja pedir
                    hasta una hora hacia atrás): del aterrizaje a la PSN, de la PSN al despegue y remolques.
  dias.json         un resumen por día, que no se borra, para comparar unos días con otros.

Uso:  python3 -I tools/operacion.py CARPETA [--resumen]     (--resumen: también itinerario y días)
Si una parte falla, las demás siguen: nunca debe tumbar la foto en vivo.
"""
import collections, datetime, json, math, os, statistics, sys, time, urllib.parse, urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
import envivo as EV  # noqa: E402  (token, leer, no_avion, BOX, TZ)

TZ = EV.TZ
PSN = json.load(open(os.path.join(AQUI, 'psn_coord.json'), encoding='utf-8'))
CIELO = dict(lamin=-2.5, lamax=13.0, lomin=-81.0, lomax=-67.0)   # Colombia y alrededores: 3 créditos
SKBO = (4.7016, -74.1469)
QUIETO_KT, EN_PSN_M = 3, 45
GUARDA_DIAS = 60
RESERVA = 500            # créditos de OpenSky que no se tocan (los necesita la foto en vivo)
MIN_P = .5               # se espera un vuelo si apareció al menos en la mitad de los días
CREDITOS = {'quedan': None}


def guarda(nombre, d):
    p = os.path.join(OUT, nombre)
    os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
    with open(p + '.tmp', 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(p + '.tmp', p)


def metros(a, b, c, d):
    return math.hypot((a - c) * 110574, (b - d) * 110570)


def psn_de(la, lo):
    k = min(PSN, key=lambda i: metros(la, lo, *PSN[i]))
    return k if metros(la, lo, *PSN[k]) <= EN_PSN_M else None


def fecha(t):
    return datetime.datetime.fromtimestamp(t, TZ).strftime('%Y-%m-%d')


def dia0(d):
    return int(datetime.datetime.combine(datetime.date.fromisoformat(d), datetime.time(), TZ).timestamp())


def mas(d, n):
    return (datetime.date.fromisoformat(d) + datetime.timedelta(days=n)).isoformat()


def pct(v, p):
    v = sorted(v)
    i = (len(v) - 1) * p
    k = int(i)
    return v[k] + (v[min(k + 1, len(v) - 1)] - v[k]) * (i - k)


def resume(v):
    """[cuántos, típico, bajo (1 de 5), alto (4 de 5)]"""
    return [len(v), round(statistics.median(v), 1), round(pct(v, .2), 1), round(pct(v, .8), 1)] if v else None


def comercial(cs):
    return len(cs) > 3 and cs[:3].isalpha() and cs[3].isdigit()


CAT = {'B': ('BE', 'E14', 'E13', 'E12', 'C25', 'C56', 'C68', 'LJ', 'JS', 'SF34', 'CRJ', 'D328', 'C208', 'PC12', 'AT4'),
       'C': ('A318', 'A319', 'A320', 'A321', 'A19N', 'A20N', 'A21N', 'B73', 'B37', 'B38', 'B39', 'E17', 'E19', 'E75', 'E29', 'BCS', 'AT7', 'DH8', 'MD8', 'GLF', 'GL5', 'GLEX'),
       'D': ('B75', 'B76', 'A30', 'A31', 'MD11', 'DC10', 'C130', 'C30J'),
       'E': ('A33', 'A34', 'A35', 'B77', 'B78', 'B741', 'B742', 'B743', 'B744'),
       'F': ('A388', 'B748', 'A124')}


def cat(tipo):
    for c, pre in CAT.items():
        if tipo and tipo.startswith(pre):
            return c
    return ''


# ---------------------------------------------------------------- recorrido en tierra, minuto a minuto
def pide_estados(q, hdr):
    r = urllib.request.Request('https://opensky-network.org/api/states/all?' + urllib.parse.urlencode(q),
                               headers=dict(EV.UA, **hdr))
    with urllib.request.urlopen(r, timeout=25) as f:
        try:
            CREDITOS['quedan'] = int(f.headers.get('X-Rate-Limit-Remaining'))
        except (TypeError, ValueError):
            pass
        return json.loads(f.read().decode())


# v172: qué pista usó, por el rumbo y por cuál eje queda más cerca (umbrales del mapa: 14L–32R y 14R–32L)
PISTAS = {'14L': ((4.713392, -74.15206), (4.692704, -74.124727)), '14R': ((4.710493, -74.169158), (4.689801, -74.141834))}
OPUESTA = {'14L': '32R', '14R': '32L'}


def pista_de(la, lo, rumbo):
    if rumbo is None:
        return ''
    d = lambda x: abs((rumbo - x + 180) % 360 - 180)
    sen = '14' if d(127) < 45 else '32' if d(307) < 45 else ''
    if not sen:
        return ''
    dist = {}
    for p, (a, b) in PISTAS.items():
        ax, ay, bx, by = a[1] * 110570, a[0] * 110574, b[1] * 110570, b[0] * 110574
        n = math.hypot(bx - ax, by - ay)
        dist[p] = abs((bx - ax) * (la * 110574 - ay) - (by - ay) * (lo * 110570 - ax)) / n
    p = min(dist, key=dist.get)
    return '' if dist[p] > 350 else p if sen == '14' else OPUESTA[p]


class Tierra:
    """Sigue cada avión de una foto a la siguiente y anota lo que dura cada recorrido."""

    def __init__(self, st):
        self.st, self.ev, self.ater, self.desp = st, [], [], []

    def anota(self, k, a, t0, t1, **x):
        m = (t1 - t0) / 60
        lim = {'in': (1, 60), 'out': (3, 90), 'rem': (2, 90)}[k]
        if lim[0] <= m <= lim[1]:
            self.ev.append(dict(k=k, icao=a['icao'], cs=a.get('cs', ''), t0=int(t0), t1=int(t1), m=round(a.get('dm', 0)), **x))

    def parquea(self, a, t, psn):
        """El avión quedó quieto en una PSN desde t.  q = dónde paró: la aplicación elige con el tipo de avión (psnMed)."""
        q = [round(a['la'], 5), round(a['lo'], 5)]
        if a.get('ater'):
            self.anota('in', a, a['ater'], t, psn=psn, q=q, **({'rw': a['rw']} if a.get('rw') else {}))
        elif a.get('de') and a['de'] != psn and a.get('sal'):
            self.anota('rem', a, a['sal'], t, de=a['de'], psn=psn, q=q)
        for x in self.ater:
            if x['icao'] == a['icao'] and x['t'] == a.get('ater'):
                x['psn'], x['q'] = psn, q
        a['psn'], a['pla'], a['plo'] = psn, a['la'], a['lo']
        for k in ('ater', 'sal', 'de', 'dm', 'dq', 'rw'):
            a.pop(k, None)

    def ve(self, t, ic, cs, la, lo, suelo, kt, rumbo=None):
        a = self.st.get(ic)
        nuevo = a is None or t - a['t'] > 14 * 3600
        if nuevo:
            a = self.st[ic] = {'icao': ic, 'aire': not suelo}
        elif t <= a['t']:
            return
        hueco = 0 if nuevo else t - a['t']
        if not suelo:
            if not nuevo and not a['aire'] and hueco <= 240:            # despegó
                m = (a['t'] + t) // 2
                w = {'rw': pista_de(la, lo, rumbo)} if pista_de(la, lo, rumbo) else {}
                self.desp.append({'icao': ic, 'cs': cs or a.get('cs', ''), 't': m, 'psn': a.get('de') or a.get('psn') or '', **w, **({'q': a['dq']} if a.get('dq') else {})})
                if a.get('de') and a.get('sal'):
                    a['cs'] = cs or a.get('cs', '')
                    self.anota('out', a, a['sal'], m, psn=a['de'], **w, **({'q': a['dq']} if a.get('dq') else {}))
            for k in ('psn', 'pla', 'plo', 'ater', 'sal', 'de', 'dm', 'dq', 'q', 'ql', 'qo', 'rw'):
                a.pop(k, None)
        else:
            if not nuevo and a['aire'] and hueco <= 300:                # aterrizó
                a['ater'], a['dm'] = (a['t'] + t) // 2, 0
                # la última señal en el aire dice la pista; si llegó justo al tocar, la primera en tierra mientras corre
                w = pista_de(a['la'], a['lo'], a.get('ru')) or (pista_de(la, lo, rumbo) if kt > 50 else '')
                self.ater.append(dict({'icao': ic, 'cs': cs or a.get('cs', ''), 't': a['ater'], 'psn': ''}, **({'rw': w} if w else {})))
                a['rw'] = w
            elif not nuevo and not a['aire'] and (a.get('ater') or a.get('de')):
                a['dm'] = a.get('dm', 0) + metros(la, lo, a['la'], a['lo'])
                if hueco > 600:                                         # se dejó de ver: ya no sirve para medir
                    for k in ('ater', 'sal', 'de', 'dm', 'dq'):
                        a.pop(k, None)
            if a.get('psn') and metros(la, lo, a['pla'], a['plo']) > 40:    # salió de su PSN
                if hueco <= 240:
                    a['de'], a['sal'], a['dm'] = a['psn'], a['t'], metros(la, lo, a['pla'], a['plo'])
                    a['dq'] = [round(a['pla'], 5), round(a['plo'], 5)]
                for k in ('psn', 'pla', 'plo', 'q'):
                    a.pop(k, None)
            if kt < QUIETO_KT:
                if a.get('q') is None or metros(la, lo, a['ql'], a['qo']) > 40:
                    a['q'], a['ql'], a['qo'] = t, la, lo
            else:
                a.pop('q', None)
        if cs:
            a['cs'] = cs
        a.update(t=t, la=la, lo=lo, kt=kt, aire=not suelo, ru=rumbo)
        if suelo and a.get('q') is not None and not a.get('psn') and (t - a['q'] >= 240 or nuevo):
            p = psn_de(la, lo)
            if p:
                self.parquea(a, a['q'], p)

    def cierra(self, t):
        """Muchos apagan el transpondedor apenas paran: si la última señal, ya despacio, fue en una PSN, ahí quedó."""
        for ic, a in list(self.st.items()):
            if t - a['t'] > 14 * 3600:
                del self.st[ic]
            elif not a['aire'] and not a.get('psn') and t - a['t'] >= 600 and a.get('kt', 99) < 10:
                p = psn_de(a['la'], a['lo'])
                if p:
                    self.parquea(a, a.get('q') or a['t'], p)


def mide(hdr, ahora):
    E = EV.leer('medidas/estado.json', {})
    T = Tierra(E.get('st') or {})
    ult = max(E.get('ult') or 0, ahora - 57 * 60)
    n, tope, falla = 0, time.time() + 140, ''
    t = ult + 60
    while t <= ahora - 5 and hdr and time.time() < tope:
        if CREDITOS['quedan'] is not None and CREDITOS['quedan'] < RESERVA:
            falla = 'pocos créditos de OpenSky: %s' % CREDITOS['quedan']
            break
        try:
            j = pide_estados(dict(EV.BOX, time=t), hdr)
        except Exception as e:
            falla = str(e)[:120]
            break
        for s in j.get('states') or []:
            if s[5] is None or s[6] is None or EV.no_avion(s[1]) or t - (s[3] or 0) > 60:
                continue
            T.ve(int(s[3]), s[0], (s[1] or '').strip(), s[6], s[5], bool(s[8]), (s[9] or 0) * 1.943844, s[10])
        n, ult, t = n + 1, t, t + 60
    T.cierra(ult)
    for x in T.ev:
        d = EV.leer('medidas/%s.json' % fecha(x['t0']), {'v': 1, 'ev': []})
        if not any(y['icao'] == x['icao'] and y['k'] == x['k'] and abs(y['t0'] - x['t0']) < 120 for y in d['ev']):
            d['ev'].append(x)
            guarda('medidas/%s.json' % fecha(x['t0']), d)
    vivos = lambda L: [x for x in L if ahora - x['t'] < 14 * 3600]
    E = {'v': 1, 'ult': ult, 'st': T.st, 'ater': vivos((E.get('ater') or []) + T.ater), 'desp': vivos((E.get('desp') or []) + T.desp)}
    # el avión que aterrizó en una corrida y paró en otra: se le pone la PSN
    for x in E['ater']:
        a = T.st.get(x['icao']) or {}
        if not x['psn'] and a.get('psn') and not a['aire']:
            x['psn'], x['q'] = a['psn'], [round(a['pla'], 5), round(a['plo'], 5)]
    guarda('medidas/estado.json', E)
    lim = mas(fecha(ahora), -GUARDA_DIAS)
    for f in os.listdir(os.path.join(OUT, 'medidas')):
        if f[:1] == '2' and f[:10] < lim:
            os.remove(os.path.join(OUT, 'medidas', f))
    print('recorridos: %d minutos leídos, %d medidas nuevas, créditos %s %s' % (n, len(T.ev), CREDITOS['quedan'], falla))
    return E


def medidas(desde, hasta):
    r = collections.defaultdict(list)
    d = desde
    while d <= hasta:
        for x in EV.leer('medidas/%s.json' % d, {}).get('ev') or []:
            r[x['k']].append(x)
        d = mas(d, 1)
    return {k: resume([(x['t1'] - x['t0']) / 60 for x in L]) for k, L in r.items()}


# ---------------------------------------------------------------- lo que viene en el aire
def llega_en(km, kt):
    """Minutos para aterrizar: crucero hasta 150 km y luego la aproximación, más lenta."""
    kmh = max(kt, 200) * 1.852
    return max(0, km - 150) / kmh * 60 + min(km, 150) / 420 * 60 + 5


def cielo(hdr, ahora, vuelos_ll, vuelos_sa):
    rutas = EV.leer('rutas.json', {})
    tipos = EV.leer('tipos.json', {})
    j = pide_estados(CIELO, hdr)
    o = []
    for s in j.get('states') or []:
        cs = (s[1] or '').strip().upper()
        if s[5] is None or s[6] is None or s[8] or not comercial(cs) or ahora - (s[4] or 0) > 300:
            continue
        r = rutas.get(cs) or {}
        va = cs in vuelos_ll and cs not in vuelos_sa
        if r.get('o') and r.get('d'):
            if r['d'] != 'SKBO' and not va:
                continue
        elif not va:
            continue
        dy, dx = (SKBO[0] - s[6]) * 110.574, (SKBO[1] - s[5]) * 110.57
        km, kt = math.hypot(dx, dy), (s[9] or 0) * 1.943844
        if km > 40 and s[10] is not None:          # tiene que venir hacia acá
            if abs((math.degrees(math.atan2(dx, dy)) - s[10] + 180) % 360 - 180) > 100:
                continue
        if km < 60 and (s[11] or 0) > 2:           # va subiendo: acaba de salir
            continue
        ti = tipos.get(s[0]) or {}
        o.append({'icao': s[0], 'cs': cs, 'eta': int(ahora + llega_en(km, kt) * 60), 'km': round(km), 'o': r.get('o') or vuelos_ll.get(cs) or '',
                  'tipo': ti.get('tipo') or '', 'mat': ti.get('matricula') or ''})
    return sorted(o, key=lambda x: x['eta'])


# ---------------------------------------------------------------- itinerario: lo que se repite
def historia_vuelos(dias, k):
    """indicativo -> {día: (minuto, fila)}; el vuelo que a veces cruza la medianoche queda en su día."""
    h = collections.defaultdict(dict)
    for d in dias:
        for r in dias[d].get(k) or []:
            if comercial(r[1]):
                h[r[1]].setdefault(d, ((r[2] - dia0(d)) / 60, r))
    for cs, v in h.items():
        m = [x[0] for x in v.values()]
        if max(m) > 1320 and min(m) < 120:
            for d in sorted(v):
                if v[d][0] < 120:
                    x = v.pop(d)
                    v.setdefault(mas(d, -1), (x[0] + 1440, x[1]))
    return h


def espera(dias, para, k):
    """Lo que se espera el día `para` según los días anteriores: [indicativo, hora, probabilidad, ± min, aeropuerto, tipo]"""
    antes = {d: v for d, v in dias.items() if d < para}
    wd = lambda d: datetime.date.fromisoformat(d).weekday()
    peso = {d: 2 if wd(d) == wd(para) else 1 for d in antes}
    tot, base = sum(peso.values()) or 1, dia0(para)
    comun = lambda v: (collections.Counter(x for x in v if x).most_common(1) or [('', 0)])[0][0]
    o = []
    for cs, v in historia_vuelos(antes, k).items():
        p = min(1, sum(peso.get(d, 1) for d in v) / tot)
        iguales = [d for d in antes if wd(d) == wd(para)]
        if len(iguales) >= 2 and all(d in v for d in iguales):       # vuelo de un solo día de la semana
            p = max(p, .7)
        if p < MIN_P or len(v) < 2:
            continue
        m = [x[0] for x in v.values()]
        md = statistics.median(m)
        o.append([cs, int(base + md * 60), round(p, 2), round(max(5, statistics.median(abs(x - md) for x in m) * 1.5)),
                  comun(x[1][3] for x in v.values() if x[1][3] != 'SKBO'), comun(x[1][4] for x in v.values())])
    return sorted(o, key=lambda x: x[1])


def estancias(dias):
    """Cada llegada con la salida siguiente del mismo avión: [icao, cs llega, cs sale, llega, sale, tipo, origen, destino]"""
    ll, sa = collections.defaultdict(list), collections.defaultdict(list)
    for v in dias.values():
        for r in v.get('ll') or []:
            ll[r[0]].append(r)
        for r in v.get('sa') or []:
            sa[r[0]].append(r)
    o = []
    for ic, L in ll.items():
        L.sort(key=lambda r: r[2])
        S = sorted(sa.get(ic, []), key=lambda r: r[2])
        for i, r in enumerate(L):
            sig = L[i + 1][2] if i + 1 < len(L) else 9e18
            s = next((x for x in S if r[2] + 900 < x[2] < sig), None)
            if s and s[2] - r[2] < 30 * 3600:
                o.append([ic, r[1], s[1], r[2], s[2], r[4] or s[4], r[3], s[3]])
    return o


def acierto(dias, d):
    """Qué tan bien se habría previsto ese día con los anteriores."""
    if len([x for x in dias if x < d]) < 4:
        return None
    pre, bien, real, dif = 0, 0, 0, []
    for k in ('ll', 'sa'):
        E = {x[0]: x[1] for x in espera(dias, d, k)}
        R = {}
        for q in (d, mas(d, 1)):
            for r in (dias.get(q) or {}).get(k) or []:
                if comercial(r[1]) and (q == d or r[2] < dia0(q) + 7200 and E.get(r[1], 0) > dia0(q) - 7200):
                    R.setdefault(r[1], r[2])
        pre, real = pre + len(E), real + len(R)
        for cs in E:
            if cs in R:
                bien += 1
                dif.append(abs(E[cs] - R[cs]) / 60)
    return {'pre': pre, 'bien': bien, 'real': real, 'dif': resume(dif)} if pre and real else None


def resumen_dia(dias, d, est):
    v, b = dias[d], dia0(d)
    horas = lambda k: [sum(1 for r in v.get(k) or [] if (r[2] - b) // 3600 == h) for h in range(24)]
    nac = lambda a: a.startswith('SK')
    E = [x for x in est if b <= x[3] < b + 86400]
    corta = [x for x in E if x[4] - x[3] < 6 * 3600]
    mi = lambda L: resume([(x[4] - x[3]) / 60 for x in L])
    por = lambda f, L, n: {k: mi([x for x in L if f(x) == k]) for k in sorted({f(x) for x in L if f(x)}) if sum(1 for x in L if f(x) == k) >= n}
    gente = lambda x: ('nal' if nac(x[6]) and nac(x[7]) else 'int') if x[6] and x[7] else ''
    prim = min(dias)
    return {'dia': d, 'cerrado': bool(v.get('cerrado')), 'll': horas('ll'), 'sa': horas('sa'),
            'tierra': None if d == prim else [sum(1 for x in est if x[3] <= b + h * 3600 + 1800 < x[4]) for h in range(24)],
            'est': mi(corta), 'cat': por(lambda x: cat(x[5]), corta, 5), 'al': por(lambda x: x[1][:3] if comercial(x[1]) else '', corta, 8),
            'zona': por(gente, corta, 5), 'largas': len(E) - len(corta), 'med': medidas(d, d), 'pre': acierto(dias, d)}


def resumen(ahora):
    dias = {d: v for d, v in (EV.leer('semana.json', {}).get('dias') or {}).items() if v.get('ll') or v.get('sa')}
    if not dias:
        return
    hoy = fecha(ahora)
    ok = {d: v for d, v in dias.items() if v.get('cerrado')}
    est = estancias(dias)
    rot = collections.defaultdict(collections.Counter)
    for x in est:
        if comercial(x[1]) and comercial(x[2]):
            rot[x[1]][x[2]] += 1
    R = {k: c.most_common(1)[0][0] for k, c in rot.items() if sum(c.values()) >= 3 and c.most_common(1)[0][1] / sum(c.values()) >= .5}
    guarda('itinerario.json', {'v': 1, 'epoch': ahora, 'base': sorted(ok), 'formato': '[indicativo, hora, probabilidad, ± minutos, aeropuerto, tipo]',
           'dias': {d: {k: espera(ok, d, k) for k in ('ll', 'sa')} for d in (mas(hoy, -1), hoy, mas(hoy, 1))}, 'rot': R})
    D = EV.leer('dias.json', {'v': 1, 'dias': {}})
    for d in sorted(ok):
        ya = D['dias'].get(d)
        # el día se rehace mientras le falte algo: las salidas de la noche entran al cerrar el siguiente
        if ya and ya.get('listo'):
            continue
        D['dias'][d] = dict(resumen_dia(dias, d, est), listo=mas(d, 2) in ok)
    corta = [x for x in est if x[4] - x[3] < 6 * 3600]
    por = collections.defaultdict(list)
    for x in corta:
        c = cat(x[5])
        if c:
            por[c].append((x[4] - x[3]) / 60)
    D.update(epoch=ahora, fuente='OpenSky Network', cat={c: resume(v) for c, v in por.items() if len(v) >= 20})
    guarda('dias.json', D)
    print('itinerario con %d días; resumen de %d días' % (len(ok), len(D['dias'])))


def main():
    ahora = int(time.time())
    hdr = {}
    try:
        tk = EV.token()
        hdr = {'Authorization': 'Bearer ' + tk} if tk else {}
    except Exception as e:
        print('sin token de OpenSky:', str(e)[:120])
    fallas, prev = [], EV.leer('turno.json', {})
    o = {'v': 1, 'epoch': ahora, 'll_epoch': prev.get('ll_epoch'), 'llegan': prev.get('llegan') or []}
    dias = EV.leer('semana.json', {}).get('dias') or {}
    va = {r[1]: r[3] for d in sorted(dias) for r in dias[d].get('ll') or []}
    sale = {r[1] for d in dias for r in dias[d].get('sa') or []}
    if hdr:
        try:
            o['llegan'], o['ll_epoch'] = cielo(hdr, ahora, va, sale), ahora
        except Exception as e:
            fallas.append('en el aire: ' + str(e)[:120])
    try:
        E = mide(hdr, ahora)
        o['ater'], o['desp'], o['visto'] = E['ater'], E['desp'], E['ult']
        o['med'] = medidas(mas(fecha(ahora), -30), fecha(ahora))
    except Exception as e:
        fallas.append('recorridos: ' + repr(e)[:160])
    if '--resumen' in sys.argv:
        try:
            resumen(ahora)
        except Exception as e:
            fallas.append('resumen: ' + repr(e)[:160])
    # días con recorridos medidos: dias.json solo trae los cerrados, y las páginas también usan los de hoy
    try:
        o['md'] = sorted(f[:10] for f in os.listdir(os.path.join(OUT, 'medidas')) if f[:1] == '2')
    except OSError:
        o['md'] = []
    o['fallas'] = fallas
    guarda('turno.json', o)
    print('en el aire hacia Bogotá: %d | aterrizaron %d y despegaron %d en 14 h | fallas %s' % (
        len(o['llegan']), len(o.get('ater') or []), len(o.get('desp') or []), fallas))


if __name__ == '__main__':
    main()
