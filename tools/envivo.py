"""v80: foto en vivo de El Dorado con OpenSky.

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


def main():
    os.makedirs(OUT, exist_ok=True)
    prev = leer('envivo.json', {})
    tipos = leer('tipos.json', {})
    tk = token()
    hdr = {'Authorization': 'Bearer ' + tk} if tk else {}
    j = get('https://opensky-network.org/api/states/all?' + urllib.parse.urlencode(BOX), hdr)
    ahora = int(j.get('time') or time.time())
    vistos = {}
    for s in j.get('states') or []:
        icao, cs, lon, lat, suelo, vel = s[0], (s[1] or '').strip(), s[5], s[6], s[8], s[9]
        if lat is None or lon is None:
            continue
        kt = round((vel or 0) * 1.943844, 1)
        vistos[icao] = {'icao': icao, 'cs': cs, 'lat': round(lat, 5), 'lon': round(lon, 5),
                        'vel': kt, 'suelo': bool(suelo), 'visto': int(s[4] or ahora),
                        'alt': s[13] if s[13] is not None else s[7]}
    # Memoria: el avión que estaba quieto en tierra y ya no aparece sigue ahí
    # (muchos apagan el transpondedor al parquearse) hasta que se vea moverse o pase MEMORIA_H.
    memoria = []
    for a in (prev.get('aeronaves') or []) + (prev.get('memoria') or []):
        if a['icao'] in vistos or not a.get('suelo') or a.get('vel', 0) >= QUIETO_KT:
            continue
        if ahora - a.get('visto', 0) > MEMORIA_H * 3600:
            continue
        if any(m['icao'] == a['icao'] for m in memoria):
            continue
        memoria.append(a)
    # Tipo y matrícula (ADSBdb), con caché para no repetir consultas.
    nuevos = 0
    for a in list(vistos.values()) + memoria:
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
        a.update({k: v for k, v in (tipos.get(ic) or {}).items() if v})
    hora = datetime.datetime.fromtimestamp(ahora, TZ).strftime('%Y-%m-%d %H:%M')
    out = {'v': 1, 'fuente': 'OpenSky Network (ADS-B)' + (' con cuenta' if tk else ' anónimo'),
           'epoch': ahora, 'hora_local': hora,
           'aeronaves': sorted(vistos.values(), key=lambda a: a['icao']),
           'memoria': sorted(memoria, key=lambda a: a['icao'])}
    json.dump(out, open(os.path.join(OUT, 'envivo.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    json.dump(tipos, open(os.path.join(OUT, 'tipos.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    en_tierra = sum(1 for a in vistos.values() if a['suelo'])
    print(f'{hora}: {len(vistos)} vistos, {en_tierra} en tierra, {len(memoria)} en memoria')


if __name__ == '__main__':
    main()
