"""v83: foto en vivo de El Dorado con OpenSky (v97: y una segunda red, adsb.fi y adsb.lol).

La corre el robot de GitHub (.github/workflows/envivo.yml) cada 5 minutos y deja
envivo.json en la rama `envivo`. La aplicación lo lee y decide en qué PSN está
cada avión con las posiciones que tenga el usuario.

Uso:  python3 -I tools/envivo.py CARPETA_DE_SALIDA
Variables opcionales: OPENSKY_CLIENT_ID, OPENSKY_CLIENT_SECRET (cuenta gratis de
OpenSky; sin ellas va como anónimo, con menos consultas al día).
"""
import json, os, sys, time, datetime, urllib.request, urllib.parse, urllib.error

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
# Caja alrededor de SKBO: pistas, plataformas, carga y mantenimiento.
BOX = dict(lamin=4.665, lamax=4.735, lomin=-74.19, lomax=-74.10)
MEMORIA_H = 10          # cuánto se recuerda un avión quieto que dejó de emitir
QUIETO_KT = 3           # por debajo de esto, quieto
TZ = datetime.timezone(datetime.timedelta(hours=-5))
UA = {'User-Agent': 'mapa-psn-el-dorado/1.0'}


def get(url, headers=None, data=None, timeout=25):
    h = dict(UA); h.update(headers or {})
    req = urllib.request.Request(url, data=data, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


def token():
    cid, sec = os.environ.get('OPENSKY_CLIENT_ID'), os.environ.get('OPENSKY_CLIENT_SECRET')
    if not cid or not sec:
        return None
    body = urllib.parse.urlencode({'grant_type': 'client_credentials', 'client_id': cid,
                                   'client_secret': sec}).encode()
    j = get('https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token',
            {'Content-Type': 'application/x-www-form-urlencoded'}, body)
    return j.get('access_token')


def leer(nombre, defecto):
    try:
        return json.load(open(os.path.join(OUT, nombre), encoding='utf-8'))
    except Exception:
        return defecto


def no_avion(cs):
    """Indicativos que no son aviones: IP… es el inspector de plataforma de OPAIN
    (un vehículo con transpondedor que recorre la plataforma, no ocupa posición)."""
    return (cs or '').strip().upper().startswith('IP')


def opensky(hdr):
    j = get('https://opensky-network.org/api/states/all?' + urllib.parse.urlencode(BOX), hdr)
    ahora = int(j.get('time') or time.time())
    vistos = {}
    for s in j.get('states') or []:
        icao, cs, lon, lat, suelo, vel = s[0], (s[1] or '').strip(), s[5], s[6], s[8], s[9]
        if lat is None or lon is None or no_avion(cs):
            continue
        vistos[icao] = {'icao': icao, 'cs': cs, 'lat': round(lat, 5), 'lon': round(lon, 5),
                        'vel': round((vel or 0) * 1.943844, 1), 'suelo': bool(suelo),
                        'visto': int(s[4] or ahora), 'alt': s[13] if s[13] is not None else s[7]}
        if s[10] is not None:                              # v172: hacia dónde apunta, para dibujarlo mientras rueda
            vistos[icao]['rumbo'] = round(s[10])
    return ahora, vistos


RED2 = [  # v97: otras redes públicas; v172: se juntan todas. airplanes.live salió: desde agosto de 2026 su API es de pago
    ('adsb.fi', 'https://opendata.adsb.fi/api/v2/lat/4.7016/lon/-74.1469/dist/5'),
    ('adsb.lol', 'https://api.adsb.lol/v2/point/4.7016/-74.1469/5'),
]


def red2_consulta():
    """v172: junta lo que ven todas las redes (antes, solo la primera que respondiera con aviones). Del avión que está en dos, la señal más nueva."""
    fallas, hay, junta, ahora = [], [], {}, 0
    for nombre, url in RED2:
        try:
            r = airplanes_live(url)
        except Exception as e:
            fallas.append(nombre + ': ' + str(e)[:80])
            continue
        print(f'{nombre}: {len(r[1])} aviones en el aeropuerto ({r[2]} en la respuesta)')
        hay.append((nombre, len(r[1])))
        ahora = max(ahora, r[0])
        for ic, a in r[1].items():
            if ic not in junta or a['visto'] > junta[ic]['visto']:
                junta[ic] = a
    if hay:
        return (' + '.join([n for n, k in hay if k] or [hay[0][0]]), ahora, junta)
    raise RuntimeError(' / '.join(fallas))


def airplanes_live(url):
    j = get(url)
    ahora = j.get('now') or time.time()
    ahora = int(ahora / 1000 if ahora > 1e11 else ahora)      # adsb.fi da segundos; las otras, milisegundos
    vistos = {}
    for a in j.get('ac') or j.get('aircraft') or []:
        lat, lon = a.get('lat'), a.get('lon')
        if lat is None or lon is None or not (BOX['lamin'] <= lat <= BOX['lamax'] and BOX['lomin'] <= lon <= BOX['lomax']):
            continue
        alt = a.get('alt_baro')
        icao = (a.get('hex') or '').lower().lstrip('~')
        if not icao or no_avion(a.get('flight')):
            continue
        d = {'icao': icao, 'cs': (a.get('flight') or '').strip(), 'lat': round(lat, 5), 'lon': round(lon, 5),
             'vel': round(a.get('gs') or 0, 1), 'suelo': alt == 'ground',
             'visto': ahora - int(a.get('seen_pos') or a.get('seen') or 0), 'alt': None if alt == 'ground' else alt}
        r = a.get('true_heading') if a.get('true_heading') is not None else a.get('track')
        if isinstance(r, (int, float)): d['rumbo'] = round(r)
        if a.get('t'): d['tipo'] = a['t']
        if a.get('r'): d['matricula'] = a['r']
        vistos[icao] = d
    return ahora, vistos, len(j.get('ac') or j.get('aircraft') or [])


def ultimas_salidas():
    """v172: último despegue conocido de cada avión (recorridos minuto a minuto y vuelos del día), para no recordar parqueado al que ya se fue."""
    s = {}
    for x in leer('medidas/estado.json', {}).get('desp') or []:
        s[x['icao']] = max(s.get(x['icao'], 0), x['t'])
    dias = leer('semana.json', {}).get('dias') or {}
    for d in sorted(dias)[-2:]:
        for r in dias[d].get('sa') or []:
            s[r[0]] = max(s.get(r[0], 0), r[2] or 0)
    return s


def recuerda(prev, vistos, ahora, salidas={}):
    """El avión que estaba quieto en tierra y ya no aparece sigue ahí (muchos apagan el
    transpondedor al parquearse) hasta que se vea moverse o pasen MEMORIA_H horas."""
    memoria = []
    for a in (prev.get('aeronaves') or []) + (prev.get('memoria') or []):
        if a['icao'] in vistos or no_avion(a.get('cs')) or not a.get('suelo') or a.get('vel', 0) >= QUIETO_KT:
            continue
        if salidas.get(a['icao'], 0) > a.get('visto', 0) + 300:      # despegó después de la última señal quieta
            continue
        if ahora - a.get('visto', 0) > MEMORIA_H * 3600 or any(m['icao'] == a['icao'] for m in memoria):
            continue
        # Si otro avión quieto ocupa ahora ese mismo sitio, el recordado ya se fue.
        if any(v.get('suelo') and v.get('vel', 0) < QUIETO_KT and cerca(v, a) for v in vistos.values()):
            continue
        memoria.append(a)
    return memoria


def cerca(a, b, m=40):
    dy = (a['lat'] - b['lat']) * 110574
    dx = (a['lon'] - b['lon']) * 110945 * 0.9966
    return dx * dx + dy * dy < m * m


HIST_H = 24            # horas de fotos guardadas en historia.json
HIST_DIAS = 60         # días que se guardan en historia/AAAA-MM-DD.json
BITA_H = 20            # horas de bitácora que se guardan


def bitacora(prev, todos, memoria, ahora):
    """v103: bitácora de cada avión en tierra: cuándo aterrizó, cuándo quedó quieto en su sitio
    (llegada a la PSN), cuándo salió de él y cuándo despegó, con el indicativo con que llegó y
    el con que salió (las aerolíneas lo cambian al vuelo de salida antes del remolque).
    Cada foto es cada 5 min, así que las horas son aproximadas (± 3 min)."""
    t0 = prev.get('epoch') or ahora
    medio = (t0 + ahora) // 2 if ahora - t0 < 900 else ahora
    antes = {a['icao']: a for a in (prev.get('aeronaves') or [])}
    bita = [e for e in prev.get('bitacora') or [] if ahora - (e.get('salio') or e.get('llego') or 0) < BITA_H * 3600]
    abiertas = {e['icao']: e for e in bita if not e.get('salio')}
    recordados = {a['icao'] for a in memoria}
    for ic, a in todos.items():
        cs = (a.get('cs') or '').strip().upper()
        p = antes.get(ic)
        # aterrizaje: en la foto anterior iba en el aire y ahora está en tierra
        if a.get('suelo'):
            if p and not p.get('suelo'):
                a['aterrizo'] = medio
            elif p and p.get('aterrizo'):
                a['aterrizo'] = p['aterrizo']
        quieto = a.get('suelo') and (a.get('vel') or 0) < QUIETO_KT
        e = abiertas.get(ic)
        if quieto:
            if e and not cerca(e, a, 150):            # lo remolcaron a otro sitio
                e['salio'] = medio; e['como'] = 'remolque'; e = None
            if not e:
                e = {'icao': ic, 'llego': medio if p else ahora, 'llego_ok': bool(p),
                     'lat': a['lat'], 'lon': a['lon'], 'cs_in': cs}
                if a.get('aterrizo'):
                    e['aterrizo'] = a['aterrizo']
                bita.append(e); abiertas[ic] = e
            if cs and cs != e.get('cs_in'):
                e['cs_out'] = cs
            for k in ('tipo', 'matricula'):
                if a.get(k):
                    e[k] = a[k]
        elif e:
            if cs and cs != e.get('cs_in'):
                e['cs_out'] = cs
            if not a.get('suelo') or not cerca(e, a, 60):  # rodando lejos de su sitio o ya en el aire
                e['salio'] = medio; e['como'] = 'despegue' if not a.get('suelo') else 'rodaje'
                if not a.get('suelo'):
                    e['despego'] = medio
                abiertas.pop(ic, None)
    for ic, e in list(abiertas.items()):
        if ic not in todos and ic not in recordados:
            e['salio'] = medio; e['como'] = 'sin señal'
    # despegue de los que salieron rodando en una foto anterior
    for e in bita:
        a = todos.get(e['icao'])
        if e.get('salio') and not e.get('despego') and a and not a.get('suelo') and ahora - e['salio'] < 3600:
            e['despego'] = medio
            if (a.get('cs') or '').strip().upper() not in ('', e.get('cs_in')):
                e['cs_out'] = (a.get('cs') or '').strip().upper()
    return bita


def siguen_volando(memoria, hdr):
    """Pregunta a OpenSky por los recordados (1 consulta por lista). Los que aparecen en el aire,
    o en tierra lejos de donde se les recordaba, ya no están en esa PSN."""
    if not memoria:
        return memoria
    q = '&'.join('icao24=' + a['icao'] for a in memoria[:100])
    j = get('https://opensky-network.org/api/states/all?' + q, hdr)
    vivos = {s[0]: s for s in j.get('states') or []}
    quedan = []
    for a in memoria:
        s = vivos.get(a['icao'])
        if s and (not s[8] or (s[6] is not None and not cerca({'lat': s[6], 'lon': s[5]}, a, 300))):
            continue
        quedan.append(a)
    return quedan


def main():
    os.makedirs(OUT, exist_ok=True)
    prev = leer('envivo.json', {})
    tipos = leer('tipos.json', {})
    tk = token()
    hdr = {'Authorization': 'Bearer ' + tk} if tk else {}
    fallas = []
    try:
        ahora, vistos = opensky(hdr)
    except Exception as e:                       # sin OpenSky se conserva lo último
        fallas.append('OpenSky: ' + str(e)[:120])
        ahora, vistos = prev.get('epoch') or int(time.time()), {a['icao']: a for a in prev.get('aeronaves') or []}
    salidas = ultimas_salidas()
    memoria = recuerda(prev, vistos, ahora, salidas) if not fallas else prev.get('memoria') or []
    # Cada 20 min (para no gastar las consultas gratis del día) se revisa si los recordados despegaron.
    if not fallas and memoria and (ahora // 300) % 4 == 0:
        try:
            antes = len(memoria)
            memoria = siguen_volando(memoria, hdr)
            print(f'recordados: {antes} -> {len(memoria)} tras revisar si despegaron')
        except Exception as e:
            fallas.append('revisión de recordados: ' + str(e)[:80])
    p2 = prev.get('red2') or {}
    try:
        n2, a2, v2 = red2_consulta()
        m2 = recuerda(p2, v2, a2, salidas)
        red2 = {'fuente': n2 + ' (ADS-B)', 'epoch': a2,
                'hora_local': datetime.datetime.fromtimestamp(a2, TZ).strftime('%Y-%m-%d %H:%M'),
                'aeronaves': sorted(v2.values(), key=lambda a: a['icao']), 'memoria': sorted(m2, key=lambda a: a['icao'])}
    except Exception as e:
        fallas.append('red2: ' + str(e)[:240])
        red2 = p2 or None
    if len(fallas) == 2:
        raise SystemExit('Ninguna red respondió: ' + ' | '.join(fallas))
    # Tipo y matrícula (ADSBdb), con caché para no repetir consultas.
    nuevos = 0
    for a in list(vistos.values()) + memoria + ((red2 or {}).get('aeronaves') or []) + ((red2 or {}).get('memoria') or []):
        ic = a['icao']
        if ic not in tipos and nuevos < 25:
            nuevos += 1
            try:
                r = get('https://api.adsbdb.com/v0/aircraft/' + ic, timeout=10)['response']['aircraft']
                tipos[ic] = {'tipo': r.get('icao_type'), 'matricula': r.get('registration'),
                             'operador': r.get('registered_owner'), 'fab': r.get('manufacturer')}
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    tipos[ic] = {}      # ADSBdb no lo conoce: no volver a preguntar
            except Exception:
                pass                    # sin red: se intenta en la próxima foto
        for k, v in (tipos.get(ic) or {}).items():
            if v and not a.get(k):
                a[k] = v
    # v99: ruta del vuelo (origen y destino) por indicativo, para saber si es nacional o
    # internacional (Swing gate). Se guarda 3 días por indicativo.
    rutas = leer('rutas.json', {})
    rutas = {k: v for k, v in rutas.items() if ahora - v.get('t', 0) < 3 * 86400}
    nuevas = 0
    for a in list(vistos.values()) + memoria + ((red2 or {}).get('aeronaves') or []) + ((red2 or {}).get('memoria') or []):
        cs = (a.get('cs') or '').strip().upper()
        if not cs or not cs[:3].isalpha() or len(cs) < 4:
            continue
        if cs not in rutas and nuevas < 25:
            nuevas += 1
            try:
                fr = get('https://api.adsbdb.com/v0/callsign/' + cs, timeout=10)['response']['flightroute']
                o, d = fr.get('origin') or {}, fr.get('destination') or {}
                rutas[cs] = {'t': ahora, 'o': o.get('icao_code'), 'd': d.get('icao_code'),
                             'on': o.get('municipality'), 'dn': d.get('municipality')}
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    rutas[cs] = {'t': ahora}
            except Exception:
                pass
        r = rutas.get(cs) or {}
        if r.get('o') and r.get('d'):
            a['origen'], a['destino'] = r['o'], r['d']
            a['ruta'] = (r.get('on') or r['o']) + ' – ' + (r.get('dn') or r['d'])
            a['intl'] = not (r['o'].startswith('SK') and r['d'].startswith('SK'))
    # v103: bitácora (llegadas y salidas de cada sitio), con OpenSky y la segunda red juntas
    todos = {a['icao']: a for a in ((red2 or {}).get('aeronaves') or [])}
    todos.update(vistos)
    bita = bitacora(prev, todos, memoria + ((red2 or {}).get('memoria') or []), ahora)
    for e in bita:
        for k, cs in (('in', e.get('cs_in')), ('out', e.get('cs_out'))):
            r = rutas.get(cs or '') or {}
            if r.get('o') and r.get('d'):
                e['ruta_' + k] = [r['o'], r['d'], r.get('on') or r['o'], r.get('dn') or r['d']]
    for e in bita:                                # rutas de los indicativos de salida aún sin consultar
        cs = e.get('cs_out')
        if cs and cs not in rutas and nuevas < 25 and cs[:3].isalpha():
            nuevas += 1
            try:
                fr = get('https://api.adsbdb.com/v0/callsign/' + cs, timeout=10)['response']['flightroute']
                o, d = fr.get('origin') or {}, fr.get('destination') or {}
                rutas[cs] = {'t': ahora, 'o': o.get('icao_code'), 'd': d.get('icao_code'),
                             'on': o.get('municipality'), 'dn': d.get('municipality')}
            except urllib.error.HTTPError as ex:
                if ex.code == 404:
                    rutas[cs] = {'t': ahora}
            except Exception:
                pass
    json.dump(rutas, open(os.path.join(OUT, 'rutas.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    hora = datetime.datetime.fromtimestamp(ahora, TZ).strftime('%Y-%m-%d %H:%M')
    out = {'v': 2, 'fuente': 'OpenSky Network (ADS-B)' + (' con cuenta' if tk else ' anónimo'),
           'epoch': ahora, 'hora_local': hora,
           'aeronaves': sorted(vistos.values(), key=lambda a: a['icao']),
           'memoria': sorted(memoria, key=lambda a: a['icao']),
           'red2': red2, 'bitacora': bita, 'fallas': fallas}
    json.dump(out, open(os.path.join(OUT, 'envivo.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    # v104: historia de las fotos (24 h) para la línea del tiempo de Operación en tiempo real.
    # Solo aviones en tierra, compactos: [icao, cs, lat, lon, vel, tipo, memoria, red2, intl]
    hist = leer('historia.json', {})
    fotos = [f for f in hist.get('fotos') or [] if ahora - f['e'] < HIST_H * 3600 and f['e'] != ahora]
    fila = lambda a, m, r: [a['icao'], a.get('cs') or '', a['lat'], a['lon'], a.get('vel') or 0, a.get('tipo') or '',
                            1 if m else 0, 1 if r else 0, None if a.get('intl') is None else (1 if a['intl'] else 0)]
    filas = [fila(a, 0, 0) for a in vistos.values() if a.get('suelo')] + [fila(a, 1, 0) for a in memoria]
    filas += [fila(a, 0, 1) for a in ((red2 or {}).get('aeronaves') or []) if a.get('suelo')]
    filas += [fila(a, 1, 1) for a in ((red2 or {}).get('memoria') or [])]
    foto = {'e': ahora, 'h': hora, 'a': filas}
    fotos.append(foto)
    json.dump({'v': 1, 'fotos': sorted(fotos, key=lambda f: f['e'])}, open(os.path.join(OUT, 'historia.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    # v106: además, un archivo por día (hora de Bogotá) que se guarda HIST_DIAS días, e índice
    carpeta = os.path.join(OUT, 'historia')
    os.makedirs(carpeta, exist_ok=True)
    dia = datetime.datetime.fromtimestamp(ahora, TZ).strftime('%Y-%m-%d')
    fd = os.path.join(carpeta, dia + '.json')
    try:
        d = json.load(open(fd, encoding='utf-8'))
    except Exception:
        d = {'v': 1, 'dia': dia, 'fotos': []}
    d['fotos'] = sorted([f for f in d['fotos'] if f['e'] != ahora] + [foto], key=lambda f: f['e'])
    json.dump(d, open(fd, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    hoy = datetime.datetime.fromtimestamp(ahora, TZ).date()
    indice = []
    for n in sorted(os.listdir(carpeta)):
        if not n.endswith('.json') or n == 'indice.json':
            continue
        try:
            viejo = (hoy - datetime.date.fromisoformat(n[:10])).days > HIST_DIAS
        except ValueError:
            continue
        if viejo:
            os.remove(os.path.join(carpeta, n)); continue
        try:
            nf = len(json.load(open(os.path.join(carpeta, n), encoding='utf-8')).get('fotos') or [])
        except Exception:
            nf = 0
        indice.append({'dia': n[:10], 'n': nf})
    # v116: se conservan las demás claves (semana, semana2) que dejan otros programas
    try:
        ix = json.load(open(os.path.join(carpeta, 'indice.json'), encoding='utf-8'))
        if not isinstance(ix, dict):
            ix = {}
    except Exception:
        ix = {}
    ix.update({'v': 1, 'dias': indice})
    json.dump(ix, open(os.path.join(carpeta, 'indice.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    json.dump(tipos, open(os.path.join(OUT, 'tipos.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    n2 = len((red2 or {}).get('aeronaves') or [])
    print(f'{hora}: OpenSky {len(vistos)} vistos, {len(memoria)} en memoria | {(red2 or {}).get("fuente", "segunda red")} {n2} | bitácora {len(bita)} ({sum(1 for e in bita if not e.get('salio'))} en su sitio) | fallas {fallas}')


if __name__ == '__main__':
    main()
