"""v83: foto en vivo de El Dorado con OpenSky (v96: y airplanes.live).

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


def opensky(hdr):
    j = get('https://opensky-network.org/api/states/all?' + urllib.parse.urlencode(BOX), hdr)
    ahora = int(j.get('time') or time.time())
    vistos = {}
    for s in j.get('states') or []:
        icao, cs, lon, lat, suelo, vel = s[0], (s[1] or '').strip(), s[5], s[6], s[8], s[9]
        if lat is None or lon is None:
            continue
        vistos[icao] = {'icao': icao, 'cs': cs, 'lat': round(lat, 5), 'lon': round(lon, 5),
                        'vel': round((vel or 0) * 1.943844, 1), 'suelo': bool(suelo),
                        'visto': int(s[4] or ahora), 'alt': s[13] if s[13] is not None else s[7]}
    return ahora, vistos


def airplanes_live():
    """v96: segunda red pública (airplanes.live, uso no comercial, máx. 1 consulta/s)."""
    j = get('https://api.airplanes.live/v2/point/4.7016/-74.1469/5')
    ahora = int((j.get('now') or time.time() * 1000) / 1000)
    vistos = {}
    for a in j.get('ac') or []:
        lat, lon = a.get('lat'), a.get('lon')
        if lat is None or lon is None or not (BOX['lamin'] <= lat <= BOX['lamax'] and BOX['lomin'] <= lon <= BOX['lomax']):
            continue
        alt = a.get('alt_baro')
        icao = (a.get('hex') or '').lower().lstrip('~')
        if not icao:
            continue
        d = {'icao': icao, 'cs': (a.get('flight') or '').strip(), 'lat': round(lat, 5), 'lon': round(lon, 5),
             'vel': round(a.get('gs') or 0, 1), 'suelo': alt == 'ground',
             'visto': ahora - int(a.get('seen_pos') or a.get('seen') or 0), 'alt': None if alt == 'ground' else alt}
        if a.get('t'): d['tipo'] = a['t']
        if a.get('r'): d['matricula'] = a['r']
        vistos[icao] = d
    return ahora, vistos


def recuerda(prev, vistos, ahora):
    """El avión que estaba quieto en tierra y ya no aparece sigue ahí (muchos apagan el
    transpondedor al parquearse) hasta que se vea moverse o pasen MEMORIA_H horas."""
    memoria = []
    for a in (prev.get('aeronaves') or []) + (prev.get('memoria') or []):
        if a['icao'] in vistos or not a.get('suelo') or a.get('vel', 0) >= QUIETO_KT:
            continue
        if ahora - a.get('visto', 0) > MEMORIA_H * 3600 or any(m['icao'] == a['icao'] for m in memoria):
            continue
        memoria.append(a)
    return memoria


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
    memoria = recuerda(prev, vistos, ahora) if not fallas else prev.get('memoria') or []
    p2 = prev.get('red2') or {}
    try:
        a2, v2 = airplanes_live()
        m2 = recuerda(p2, v2, a2)
        red2 = {'fuente': 'airplanes.live (ADS-B)', 'epoch': a2,
                'hora_local': datetime.datetime.fromtimestamp(a2, TZ).strftime('%Y-%m-%d %H:%M'),
                'aeronaves': sorted(v2.values(), key=lambda a: a['icao']), 'memoria': sorted(m2, key=lambda a: a['icao'])}
    except Exception as e:
        fallas.append('airplanes.live: ' + str(e)[:120])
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
    hora = datetime.datetime.fromtimestamp(ahora, TZ).strftime('%Y-%m-%d %H:%M')
    out = {'v': 2, 'fuente': 'OpenSky Network (ADS-B)' + (' con cuenta' if tk else ' anónimo'),
           'epoch': ahora, 'hora_local': hora,
           'aeronaves': sorted(vistos.values(), key=lambda a: a['icao']),
           'memoria': sorted(memoria, key=lambda a: a['icao']),
           'red2': red2, 'fallas': fallas}
    json.dump(out, open(os.path.join(OUT, 'envivo.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    json.dump(tipos, open(os.path.join(OUT, 'tipos.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    n2 = len((red2 or {}).get('aeronaves') or [])
    print(f'{hora}: OpenSky {len(vistos)} vistos, {len(memoria)} en memoria | airplanes.live {n2} | fallas {fallas}')


if __name__ == '__main__':
    main()
