"""v172: fuentes abiertas que completan la operación en tiempo real (no necesitan cuenta ni clave).

La corre el robot (.github/workflows/envivo.yml) después de cada foto.  Deja en la rama `envivo`:

  clima.json    METAR y TAF de SKBO: viento, visibilidad, nubes, lluvia y temperatura.  Aviation Weather Center (servicio
                meteorológico de Estados Unidos, dominio público).  No deja leerlo desde una página: por eso lo baja el robot.
  rutas_vrs.json  de dónde viene y a dónde va cada vuelo que toca Bogotá.  Tabla abierta de Virtual Radar Server
                (github.com/vradarserver/standing-data, CC0).  Es un itinerario habitual, no lo que se vio volar.

Uso:  python3 -I tools/fuentes.py CARPETA [--rutas]     (--rutas: también revisa la tabla de rutas)
Si una fuente falla se conserva lo último que dejó y las demás siguen.
"""
import csv, io, json, os, re, sys, time, urllib.error, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import envivo as EV  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
METAR = 'https://aviationweather.gov/api/data/metar?ids=SKBO&format=json&hours=%d'
TAF = 'https://aviationweather.gov/api/data/taf?ids=SKBO&format=json'
VRS = 'https://raw.githubusercontent.com/vradarserver/standing-data/main/'
CLIMA_DIAS, CLIMA_CADA = 16, 9 * 60      # días que se guardan; no se pregunta más seguido que esto
RUTAS_DIAS, RUTAS_POR_VEZ = 7, 30        # cada cuánto se vuelve a leer una aerolínea; cuántas por corrida


def guarda(nombre, d):
    p = os.path.join(OUT, nombre)
    with open(p + '.tmp', 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(p + '.tmp', p)


def texto(url, timeout=25):
    with urllib.request.urlopen(urllib.request.Request(url, headers=EV.UA), timeout=timeout) as r:
        return r.read().decode('utf-8-sig')


# ---------------------------------------------------------------- clima
def visibilidad(raw):
    """Metros, del texto del METAR (el campo `visib` viene en millas y recortado)."""
    cuerpo = re.split(r'\b(?:NOSIG|BECMG|TEMPO|RMK)\b', raw)[0]
    if 'CAVOK' in cuerpo:
        return 10000
    m = re.search(r'\d{5}(?:G\d{2})?(?:KT|MPS)(?:\s+\d{3}V\d{3})?\s+(\d{4})\b|VRB\d{2}(?:G\d{2})?KT\s+(\d{4})\b', cuerpo)
    v = int(m.group(1) or m.group(2)) if m else None
    return 10000 if v == 9999 else v


def fila_metar(x):
    d = x.get('wdir')
    return {'t': int(x['obsTime']), 'raw': ' '.join((x.get('rawOb') or '').split()), 'dir': d if isinstance(d, (int, float)) else None,
            'kt': x.get('wspd') or 0, 'raf': x.get('wgst') or 0, 'vis': visibilidad(x.get('rawOb') or ''), 'wx': x.get('wxString') or '',
            'nub': [[c.get('cover'), c.get('base')] for c in x.get('clouds') or [] if c.get('cover')], 'temp': x.get('temp'), 'qnh': x.get('altim')}


def clima(ahora):
    C = EV.leer('clima.json', {})
    if ahora - (C.get('epoch') or 0) < CLIMA_CADA:
        return 'clima: al día'
    viejos = {m['t']: m for m in C.get('m') or [] if ahora - m['t'] < CLIMA_DIAS * 86400}
    ult = max(viejos or [0])
    horas = min(CLIMA_DIAS * 24, max(3, int((ahora - ult) / 3600) + 2)) if ult else CLIMA_DIAS * 24
    for x in json.loads(texto(METAR % horas) or '[]'):
        if x.get('obsTime') and x.get('rawOb'):
            f = fila_metar(x)
            viejos[f['t']] = f
    taf = C.get('taf') or ''
    try:
        t = json.loads(texto(TAF) or '[]')
        taf = ' '.join(t[0]['rawTAF'].split()) if t else taf
    except Exception as e:
        print('TAF:', str(e)[:100])
    if not viejos:
        raise RuntimeError('sin METAR')
    guarda('clima.json', {'v': 1, 'epoch': ahora, 'fuente': 'Aviation Weather Center (NOAA)', 'taf': taf, 'm': [viejos[t] for t in sorted(viejos)]})
    return 'clima: %d METAR, el último %s' % (len(viejos), viejos[max(viejos)]['raw'])


# ---------------------------------------------------------------- rutas
def ruta_de(partes):
    """Aeropuerto anterior y siguiente a Bogotá en una ruta 'SKRG-SKBO-SKCL'."""
    i = partes.index('SKBO')
    return [partes[i - 1] if i else '', partes[i + 1] if i + 1 < len(partes) else '']


def lee_rutas(txt):
    o = {}
    for r in csv.DictReader(io.StringIO(txt)):
        p = (r.get('AirportCodes') or '').split('-')
        if 'SKBO' in p and len(p) > 1:
            o[r['Callsign']] = ruta_de(p)
    return o


def aerolinea(al):
    """Todas las rutas de la aerolínea que tocan SKBO.  Las grandes vienen partidas por el primer número del vuelo."""
    base, o, hubo = VRS + 'routes/schema-01/%s/%s-' % (al[0], al), {}, False
    for suf in ['all'] + list('0123456789'):
        try:
            o.update(lee_rutas(texto(base + suf + '.csv')))
            hubo = True
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
        if suf == 'all' and hubo:
            break
    return o


def rutas(ahora):
    R = EV.leer('rutas_vrs.json', {})
    al, ru, ciu = R.get('al') or {}, R.get('r') or {}, R.get('c') or {}
    cs = set()
    dias = EV.leer('semana.json', {}).get('dias') or {}
    for d in sorted(dias)[-8:]:
        for k in ('ll', 'sa'):
            cs.update(x[1] for x in dias[d].get(k) or [])
    T = EV.leer('turno.json', {})
    for k in ('llegan', 'ater', 'desp'):
        cs.update(x.get('cs') or '' for x in T.get(k) or [])
    quiero = sorted({c[:3] for c in cs if re.match(r'^[A-Z]{3}\d', c)}, key=lambda a: al.get(a, 0))
    leidas, fin = 0, time.time() + 90
    for a in quiero:
        if ahora - al.get(a, 0) < RUTAS_DIAS * 86400 or leidas >= RUTAS_POR_VEZ or time.time() > fin:
            break
        try:
            nuevas = aerolinea(a)
        except Exception as e:
            print('rutas de', a, str(e)[:100])
            continue
        ru = {k: v for k, v in ru.items() if not k.startswith(a)}
        ru.update(nuevas)
        al[a], leidas = ahora, leidas + 1
    faltan = {x for v in ru.values() for x in v if x} - set(ciu)
    if faltan:                                    # nombre de la ciudad: un archivo por las dos primeras letras del código
        for letra in sorted({x[:2] for x in faltan}):
            try:
                for r in csv.DictReader(io.StringIO(texto(VRS + 'airports/schema-01/%s/%s.csv' % (letra[0], letra)))):
                    if r.get('Code') in faltan:
                        ciu[r['Code']] = [r.get('Location') or r.get('Name') or '', r.get('CountryISO2') or '']
            except Exception as e:
                print('aeropuertos', letra, str(e)[:100])
    if leidas or faltan:
        guarda('rutas_vrs.json', {'v': 1, 'epoch': ahora, 'fuente': 'Virtual Radar Server standing-data (CC0)', 'al': al, 'r': ru, 'c': ciu})
    return 'rutas: %d vuelos que tocan Bogotá, %d aerolíneas leídas ahora, %d ciudades' % (len(ru), leidas, len(ciu))


def main():
    ahora = int(time.time())
    for f in [clima] + ([rutas] if '--rutas' in sys.argv else []):
        try:
            print(f(ahora))
        except Exception as e:
            print('%s: no se pudo (%s)' % (f.__name__, repr(e)[:160]))


if __name__ == '__main__':
    main()
