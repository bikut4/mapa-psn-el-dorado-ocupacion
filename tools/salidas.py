"""v180: copia el tablero público de salidas de El Dorado (OPAIN) para la guía de pasajeros.

La corre el robot (.github/workflows/envivo.yml) junto con cada foto.  Lee la misma dirección que usa la página
eldorado.aero/vuelos/salidas y deja `salidas.json` en la rama `envivo` con los campos que la guía necesita, sin cambiarlos.
Si el aeropuerto no responde, o contesta con un control contra robots, NO se insiste ni se salta: queda la copia anterior,
que lleva su hora, y la guía avisa que está vieja.

Uso:  python3 -I tools/salidas.py CARPETA
"""
import json, os, sys, time, urllib.request

URL = 'https://api.eldorado.aero/api/v2/flights/departures'
UA = {'User-Agent': 'mapa-psn-el-dorado (guia de pasajeros)', 'Accept': 'application/json'}


def resume(J):
    """Los mismos nombres de campo de la fuente; solo se quitan los que no se usan."""
    L = []
    for f in J.get('flights') or []:
        if not isinstance(f, dict) or not f.get('number'):
            continue
        a, c, s = f.get('airline') or {}, f.get('city') or {}, f.get('status') or {}
        L.append({'number': str(f['number']), 'airline': {'code': a.get('code'), 'name': a.get('name')},
                  'city': {'es': c.get('es') or c.get('en'), 'code': c.get('code')}, 'flighttype': f.get('flighttype'),
                  'scheduleDate': f.get('scheduleDate'), 'estimatedDate': f.get('estimatedDate'), 'actualDate': f.get('actualDate'),
                  'terminal': f.get('terminal'), 'gate': f.get('gate'),
                  'status': {'code': s.get('code'), 'es': s.get('es') or s.get('en')}})
    return L


def main(carpeta):
    try:
        with urllib.request.urlopen(urllib.request.Request(URL, headers=UA), timeout=30) as r:
            J = json.loads(r.read().decode('utf-8'))
        L = resume(J)
        if not L:
            raise ValueError('respondió sin vuelos')
    except Exception as e:
        print('salidas: no se pudo leer el tablero (%s: %s); queda la copia anterior' % (type(e).__name__, str(e)[:120]))
        return 1
    p = os.path.join(carpeta, 'salidas.json')
    with open(p + '.tmp', 'w', encoding='utf-8') as h:
        json.dump({'act': int(time.time()), 'fuente': 'https://eldorado.aero/vuelos/salidas', 'flights': L}, h, ensure_ascii=False, separators=(',', ':'))
    os.replace(p + '.tmp', p)
    print('salidas: %d vuelos, %d con sala' % (len(L), sum(1 for f in L if f['gate'])))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else '.'))
