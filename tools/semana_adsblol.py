#!/usr/bin/env python3
"""v116: operación real de los últimos días desde el archivo histórico abierto de adsb.lol.

OpenSky solo entrega vuelos pasados con cuenta; adsb.lol publica cada día, gratis y sin cuenta, un
archivo con el recorrido de cada avión del mundo (releases de GitHub adsblol/globe_history_AAAA,
partes .tar.aa, .tar.ab…). Este programa lo lee en flujo (sin guardarlo en disco), se queda con
los aviones que estuvieron en tierra en El Dorado y saca, para cada uno, aterrizaje, despegue y
dónde se quedó quieto (la PSN).

Uso: python3 -I tools/semana_adsblol.py <carpeta de la rama envivo> [días]
Deja <carpeta>/semana_adsblol.json con el mismo formato que semana.json:
  dias[AAAA-MM-DD] = {ll:[[icao, cs, hora, '', tipo, matrícula, [lat,lon]|null]], sa:[...]}
y suma 'semana2' en historia/indice.json para que la aplicación lo pida.
"""
import gzip, io, json, os, sys, tarfile, time, urllib.request
from datetime import datetime, timedelta, timezone

BOG = timezone(timedelta(hours=-5))
# El Dorado (pistas y plataformas)
LAT0, LAT1, LON0, LON1 = 4.665, 4.735, -74.19, -74.10
QUIETO_KT = 3          # nudos: por debajo está parqueado
MIN_QUIETO = 10 * 60   # segundos quieto para dar por buena la PSN
GUARDA = 60            # días que se guardan
TOKEN = os.environ.get('GITHUB_TOKEN', '')


def api(url):
    h = {'Accept': 'application/vnd.github+json', 'User-Agent': 'psn-eldorado-robot'}
    if TOKEN:
        h['Authorization'] = 'Bearer ' + TOKEN
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60) as r:
        return json.load(r)


def release_de(dia):
    """Busca la release del día (prod-0 primero, luego las otras) y devuelve las URL de sus partes."""
    tag = 'v' + dia.replace('-', '.')
    for repo in ('globe_history_' + dia[:4], 'globe_history'):
        for suf in ('-planes-readsb-prod-0', '-planes-readsb-prod-1', '-planes-readsb-staging-0', ''):
            try:
                j = api(f'https://api.github.com/repos/adsblol/{repo}/releases/tags/{tag}{suf}')
            except Exception:
                continue
            partes = sorted([a for a in j.get('assets', []) if '.tar' in a['name']], key=lambda a: a['name'])
            # si la release trae varias instancias, se usa una sola
            for inst in ('prod-0', 'prod-1', 'staging-0', ''):
                p = [a for a in partes if inst in a['name']]
                if p:
                    return repo + '@' + j['tag_name'], [a['browser_download_url'] for a in p], sum(a['size'] for a in p)
    return None, [], 0


class Partes(io.RawIOBase):
    """Une las partes .tar.aa, .tar.ab… como un solo flujo de lectura."""
    def __init__(self, urls):
        self.urls, self.r = list(urls), None
    def readable(self):
        return True
    def readinto(self, b):
        while True:
            if self.r is None:
                if not self.urls:
                    return 0
                req = urllib.request.Request(self.urls.pop(0), headers={'User-Agent': 'psn-eldorado-robot'})
                self.r = urllib.request.urlopen(req, timeout=120)
            n = self.r.readinto(b)
            if n:
                return n
            self.r.close()
            self.r = None


def analiza(d, dia):
    """Un recorrido de readsb -> (llegadas, salidas) de ese avión en SKBO."""
    tr = d.get('trace') or []
    if not tr:
        return [], []
    t0 = d.get('timestamp') or 0
    icao = (d.get('icao') or '').lower()
    reg, tipo = d.get('r') or '', d.get('t') or ''
    ll, sa = [], []
    cs = ''
    en_tierra = None      # None = no sabido; True/False
    quieto = None         # [t_inicio, lat, lon]
    mejor = None          # (duración, lat, lon) del tramo quieto más largo en esta estancia
    llegada = None        # índice en ll de la llegada abierta
    for p in tr:
        if len(p) < 6:
            continue
        t, lat, lon, alt, gs = t0 + p[0], p[1], p[2], p[3], p[4]
        if len(p) > 8 and isinstance(p[8], dict) and p[8].get('flight'):
            cs = p[8]['flight'].strip()
        if lat is None or lon is None:
            continue
        dentro = LAT0 <= lat <= LAT1 and LON0 <= lon <= LON1
        suelo = alt == 'ground'
        if not dentro:
            en_tierra = False      # en el aire o en otro aeropuerto
            continue
        if suelo and en_tierra is False:          # aterrizó
            ll.append([icao, cs, int(t), '', tipo, reg, None])
            llegada, mejor, quieto = len(ll) - 1, None, None
        if not suelo and en_tierra:               # despegó
            sa.append([icao, cs, int(t), '', tipo, reg, [mejor[1], mejor[2]] if mejor else None])
            if llegada is not None and mejor:
                ll[llegada][6] = [mejor[1], mejor[2]]
            llegada, mejor, quieto = None, None, None
        if suelo:
            if (gs or 0) < QUIETO_KT:
                if quieto is None:
                    quieto = [t, lat, lon]
                dur = t - quieto[0]
                if dur >= MIN_QUIETO and (mejor is None or dur > mejor[0]):
                    mejor = (dur, round(quieto[1], 5), round(quieto[2], 5))
            else:
                quieto = None
        en_tierra = suelo
    if llegada is not None and mejor:
        ll[llegada][6] = [mejor[1], mejor[2]]
    # el indicativo visto al final sirve para las filas que quedaron sin él
    for f in ll + sa:
        if not f[1]:
            f[1] = cs
    return ll, sa


def dia_de(t):
    return datetime.fromtimestamp(t, BOG).strftime('%Y-%m-%d')


def lee_dia(dia, limite_s):
    fuente, urls, tam = release_de(dia)
    if not urls:
        return None, 'adsb.lol aún no publica ese día'
    print(f'{dia}: {fuente}, {len(urls)} partes, {tam/1e9:.1f} GB', flush=True)
    t_ini = time.time()
    ll, sa, n = [], [], 0
    with tarfile.open(fileobj=io.BufferedReader(Partes(urls), 1 << 20), mode='r|') as tf:
        for m in tf:
            if time.time() - t_ini > limite_s:
                return None, 'se acabó el tiempo leyendo el archivo'
            if not m.isfile() or '/traces/' not in '/' + m.name:
                continue
            raw = tf.extractfile(m).read()
            if raw[:2] == b'\x1f\x8b':
                raw = gzip.decompress(raw)
            # filtro rápido: sin un punto en tierra no sirve
            if b'"ground"' not in raw:
                continue
            try:
                d = json.loads(raw)
            except Exception:
                continue
            n += 1
            a, b = analiza(d, dia)
            ll += a
            sa += b
    print(f'{dia}: {n} aviones con tramo en tierra, {len(ll)} llegadas, {len(sa)} salidas en SKBO '
          f'({time.time()-t_ini:.0f} s)', flush=True)
    return {'ll': ll, 'sa': sa, 'fuente': fuente}, ''


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    ndias = int(sys.argv[2]) if len(sys.argv) > 2 else 8
    fa = os.path.join(out, 'semana_adsblol.json')
    try:
        J = json.load(open(fa, encoding='utf-8'))
    except Exception:
        J = {'v': 1, 'dias': {}, 'leidos': {}}
    J.setdefault('leidos', {})
    hoy = datetime.now(BOG).date()
    fallas, t_tot = [], time.time()
    for k in range(ndias, 0, -1):            # de más viejo a ayer (hoy aún no se publica)
        dia = (hoy - timedelta(days=k)).isoformat()
        if dia in J['leidos']:
            continue
        if time.time() - t_tot > 80 * 60:
            break
        try:
            r, err = lee_dia(dia, 40 * 60)
        except Exception as e:
            r, err = None, str(e)[:120]
        if not r:
            fallas.append(f'{dia}: {err}')
            print(f'{dia}: {err}', flush=True)
            continue
        # cada fila va al día de Bogotá en que ocurrió (un archivo UTC toca dos días locales)
        for clave in ('ll', 'sa'):
            for f in r[clave]:
                D = J['dias'].setdefault(dia_de(f[2]), {'ll': [], 'sa': []})
                if not any(x[0] == f[0] and abs(x[2] - f[2]) < 600 for x in D[clave]):
                    D[clave].append(f)
        J['leidos'][dia] = r['fuente']
    lim = (hoy - timedelta(days=GUARDA)).isoformat()
    J['dias'] = {d: v for d, v in sorted(J['dias'].items()) if d >= lim}
    J['leidos'] = {d: v for d, v in J['leidos'].items() if d >= lim}
    ahora = int(time.time())
    J.update({'v': 1, 'epoch': ahora, 'hora_local': datetime.now(BOG).strftime('%Y-%m-%d %H:%M'),
              'fuente': 'adsb.lol (archivo histórico abierto, ODbL)', 'fallas': fallas,
              'formato': '[icao24, indicativo, hora, aeropuerto (vacío), tipo, matrícula, [lat, lon] donde parqueó o null]'})
    json.dump(J, open(fa, 'w', encoding='utf-8'), separators=(',', ':'))
    fi = os.path.join(out, 'historia', 'indice.json')
    try:
        idx = json.load(open(fi, encoding='utf-8'))
    except Exception:
        idx = {'v': 1, 'dias': []}
    ds = sorted(d for d, v in J['dias'].items() if v['ll'] or v['sa'])
    idx['semana2'] = {'epoch': ahora, 'dias': len(ds), 'desde': ds[0] if ds else None, 'hasta': ds[-1] if ds else None}
    os.makedirs(os.path.dirname(fi), exist_ok=True)
    json.dump(idx, open(fi, 'w', encoding='utf-8'), separators=(',', ':'))
    print('listo:', len(ds), 'días;', 'fallas:', fallas)


if __name__ == '__main__':
    main()
