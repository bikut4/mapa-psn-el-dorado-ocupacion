"""v109: operación real hacia atrás (llegadas y salidas de El Dorado) para las líneas del tiempo.

La corre el robot (.github/workflows/envivo.yml) después de la foto en vivo. Pide a OpenSky
(/flights/arrival y /flights/departure, aeropuerto SKBO) un día de Bogotá por consulta y deja
semana.json en la rama `envivo`. La aplicación lo lee para el periodo de Ocupación, la semana y el
periodo de la Línea del tiempo, el análisis técnico y las horas sin foto de Operación en tiempo real.

- Un día ya cerrado (y procesado por OpenSky, que lo hace en la noche) no se vuelve a pedir.
- Hoy y ayer se piden otra vez cada RENUEVA_H horas.
- Se guardan hasta GUARDA_DIAS días: con el tiempo el periodo real crece más allá de la semana.
- Si el robot ya vio parquear el avión (historia/AAAA-MM-DD.json), se guarda dónde paró
  (lat, lon) y la aplicación lo convierte en PSN.

Uso:  python3 -I tools/semana.py CARPETA (la misma de envivo.py)
"""
import json, os, sys, time, datetime, urllib.request, urllib.parse, urllib.error

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import envivo as EV  # noqa: E402  (get, token, leer, no_avion)

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
TZ = datetime.timezone(datetime.timedelta(hours=-5))
DIAS = 8               # la semana completa más hoy
GUARDA_DIAS = 60
RENUEVA_H = 3
LISTO_H = 8            # horas después de terminar el día para darlo por cerrado
PRESUPUESTO_S = 110    # tiempo máximo de consultas por corrida (el trabajo tiene 4 min)


def dia0(d):
    return int(datetime.datetime(d.year, d.month, d.day, tzinfo=TZ).timestamp())


def vuelos(tipo, a, b, hdr):
    url = 'https://opensky-network.org/api/flights/%s?%s' % (tipo, urllib.parse.urlencode({'airport': 'SKBO', 'begin': a, 'end': b}))
    try:
        return EV.get(url, hdr, timeout=40) or []
    except urllib.error.HTTPError as e:
        if e.code == 404:          # OpenSky responde 404 cuando no hay vuelos en la ventana
            return []
        raise


def parqueo(hist, icao, t, hasta):
    """Primera foto quieta del avión entre t y hasta: dónde parqueó (o desde dónde salió)."""
    for e, lat, lon, vel in hist.get(icao, ()):
        if t <= e <= hasta and vel <= 3:
            return [lat, lon]
    return None


def main():
    ahora = int(time.time())
    hoy = datetime.datetime.now(TZ).date()
    S = EV.leer('semana.json', {})
    dias = S.get('dias') or {}
    tipos = EV.leer('tipos.json', {})
    # fotos del robot por avión, para saber dónde parqueó
    hist = {}
    for k in range(DIAS + 1):
        d = (hoy - datetime.timedelta(days=k)).isoformat()
        for f in (EV.leer(os.path.join('historia', d + '.json'), {}) or {}).get('fotos') or []:
            for r in f.get('a') or []:
                hist.setdefault(r[0], []).append((f['e'], r[2], r[3], r[4] or 0))
    for v in hist.values():
        v.sort()
    tk = None
    try:
        tk = EV.token()
    except Exception as e:
        print('sin token de OpenSky:', e)
    hdr = {'Authorization': 'Bearer ' + tk} if tk else {}
    t0 = time.time()
    fallas = []
    for k in range(DIAS):
        d = hoy - datetime.timedelta(days=k)
        clave = d.isoformat()
        a = dia0(d)
        b = min(a + 86400, ahora)
        prev = dias.get(clave) or {}
        if prev.get('cerrado'):
            continue
        if prev.get('t') and ahora - prev['t'] < RENUEVA_H * 3600:
            continue
        if time.time() - t0 > PRESUPUESTO_S:
            break
        try:
            ll = vuelos('arrival', a, b, hdr)
            sa = vuelos('departure', a, b, hdr)
        except Exception as e:
            fallas.append('%s: %s' % (clave, e))
            print('falló', clave, e)
            if '429' in str(e):
                break            # sin consultas por hoy: se intenta en la próxima corrida
            continue
        L, D = [], []
        for f in ll:
            cs = (f.get('callsign') or '').strip()
            t = f.get('lastSeen')
            if not t or EV.no_avion(cs):
                continue
            ic = f.get('icao24') or ''
            ti = tipos.get(ic) or {}
            L.append([ic, cs, t, f.get('estDepartureAirport') or '', ti.get('tipo') or '', ti.get('matricula') or '',
                      parqueo(hist, ic, t, t + 50 * 60)])
        for f in sa:
            cs = (f.get('callsign') or '').strip()
            t = f.get('firstSeen')
            if not t or EV.no_avion(cs):
                continue
            ic = f.get('icao24') or ''
            ti = tipos.get(ic) or {}
            D.append([ic, cs, t, f.get('estArrivalAirport') or '', ti.get('tipo') or '', ti.get('matricula') or '',
                      parqueo(hist, ic, t - 90 * 60, t)])
        dias[clave] = {'t': ahora, 'cerrado': ahora >= a + 86400 + LISTO_H * 3600 and len(L) + len(D) > 0,
                       'll': sorted(L, key=lambda x: x[2]), 'sa': sorted(D, key=lambda x: x[2])}
        print(clave, len(L), 'llegadas', len(D), 'salidas')
    # se borra lo más viejo
    for clave in list(dias):
        try:
            if (hoy - datetime.date.fromisoformat(clave)).days > GUARDA_DIAS:
                del dias[clave]
        except ValueError:
            del dias[clave]
    out = {'v': 1, 'epoch': ahora, 'hora_local': datetime.datetime.now(TZ).strftime('%Y-%m-%d %H:%M'),
           'fuente': 'OpenSky Network (vuelos por aeropuerto)',
           'formato': '[icao24, indicativo, hora (lastSeen/firstSeen), aeropuerto origen/destino, tipo, matrícula, [lat, lon] donde parqueó o null]',
           'fallas': fallas[-10:], 'dias': dict(sorted(dias.items()))}
    json.dump(out, open(os.path.join(OUT, 'semana.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # aviso en historia/indice.json (envivo.py lo reescribe en cada corrida; aquí se vuelve a poner):
    # la aplicación solo pide semana.json si lo ve aquí, así no hay error cuando aún no existe.
    fi = os.path.join(OUT, 'historia', 'indice.json')
    try:
        idx = json.load(open(fi, encoding='utf-8'))
    except Exception:
        idx = {'v': 1, 'dias': []}
    hay = [k for k, v in dias.items() if v.get('ll') or v.get('sa')]
    idx['semana'] = {'epoch': ahora, 'dias': len(hay), 'desde': min(hay) if hay else None, 'hasta': max(hay) if hay else None}
    os.makedirs(os.path.dirname(fi), exist_ok=True)
    json.dump(idx, open(fi, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main()
