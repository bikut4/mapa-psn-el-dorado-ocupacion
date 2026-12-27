# -*- coding: utf-8 -*-
"""Puente entre la Simulación 3D de El Dorado y X-Plane 12.

Cómo se usa: con X-Plane abierto, doble clic a este archivo (hace falta Python 3.8 o más nuevo, de python.org).
Deja abierta la ventana que sale y, en la página, toca «Conectar con X-Plane». Para terminar, cierra la ventana.

Qué hace, todo dentro de este mismo computador:
  1. Le pide a X-Plane (su interfaz web local, puerto 8086) que ponga tu avión en una PSN o en final.
  2. Lee dónde va tu avión y se lo pasa a la página.
  3. Le entrega los demás vuelos al complemento XPPlanes, que los dibuja dentro de X-Plane.
  4. Lee, sin cambiar nada, qué aviones y qué escenario de SKBO tienes instalados.
Solo responde a la página publicada y no guarda ni envía nada por internet. No necesita instalar nada más.
"""
import base64
import bisect
import json
import os
import re
import socket
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VERSION = '1'
PUERTO = 8087
ORIGENES = {'https://bikut4.github.io'}
XP = 'http://127.0.0.1:8086/api'
XPPLANES = ('239.255.1.1', 49900)
TOPE = 24 * 1024 * 1024
SIN_PROXY = urllib.request.build_opener(urllib.request.ProxyHandler({}))


class Falla(Exception):
    """Algo que hay que contarle a la persona, en palabras sencillas."""


# ---------------------------------------------------------------- X-Plane: interfaz web local
def pide(ruta, metodo='GET', cuerpo=None, espera=3):
    datos = None if cuerpo is None else json.dumps(cuerpo).encode('utf-8')
    cab = {'Accept': 'application/json'}
    if datos is not None:
        cab['Content-Type'] = 'application/json'
    r = urllib.request.Request(XP + ruta, data=datos, method=metodo, headers=cab)
    with SIN_PROXY.open(r, timeout=espera) as s:
        t = s.read()
    return json.loads(t.decode('utf-8')) if t.strip() else None


DATOS = {
    'lat': 'sim/flightmodel/position/latitude', 'lon': 'sim/flightmodel/position/longitude',
    'alt': 'sim/flightmodel/position/elevation', 'agl': 'sim/flightmodel/position/y_agl',
    'rumbo': 'sim/flightmodel/position/true_psi', 'cab': 'sim/flightmodel/position/true_theta',
    'vel': 'sim/flightmodel/position/groundspeed', 'tipo': 'sim/aircraft/view/acf_ICAO',
}


class XPlane:
    """Revisa X-Plane cuatro veces por segundo y deja aquí lo último que supo."""

    def __init__(self):
        self.ok = False
        self.version = ''
        self.api = []
        self.avion = None
        self.ids = {}
        self.hilos = ThreadPoolExecutor(8)

    def conecta(self):
        c = pide('/capabilities')
        self.api = (c.get('api') or {}).get('versions') or []
        self.version = str((c.get('x-plane') or {}).get('version') or '')
        self.ids = {}
        self.ok = True

    def busca_ids(self):
        q = '&'.join('filter[name]=' + urllib.parse.quote(n, safe='') for n in DATOS.values())
        hay = {d['name']: d['id'] for d in (pide('/v2/datarefs?' + q) or {}).get('data') or []}
        self.ids = {k: hay[n] for k, n in DATOS.items() if n in hay}

    def lee(self):
        if not all(k in self.ids for k in ('lat', 'lon')):
            self.busca_ids()
            if not all(k in self.ids for k in ('lat', 'lon')):
                self.avion = None  # todavía no hay un vuelo cargado
                return
        claves = list(self.ids)
        vals = self.hilos.map(lambda k: pide('/v2/datarefs/%s/value' % self.ids[k]).get('data'), claves)
        a = dict(zip(claves, vals))
        if isinstance(a.get('tipo'), str):
            try:
                a['tipo'] = base64.b64decode(a['tipo']).split(b'\0')[0].decode('ascii', 'ignore').strip()
            except ValueError:
                a['tipo'] = ''
        self.avion = a

    def vive(self):
        while True:
            try:
                if not self.ok:
                    self.conecta()
                self.lee()
                time.sleep(.25)
            except urllib.error.HTTPError as e:
                self.ids, self.avion = {}, None
                if e.code == 403:
                    self.ok = False
                time.sleep(1)
            except Exception:  # X-Plane cerrado o cargando: se vuelve a intentar
                self.ok, self.avion, self.ids = False, None, {}
                time.sleep(2)


XPL = XPlane()


# ---------------------------------------------------------------- carpeta de X-Plane (solo lectura)
def carpetas():
    casa = os.path.expanduser('~')
    dirs = [os.environ.get('LOCALAPPDATA') or os.path.join(casa, 'AppData', 'Local'),
            os.path.join(casa, 'Library', 'Preferences'), os.path.join(casa, '.x-plane')]
    out = [os.environ['XPLANE']] if os.environ.get('XPLANE') else []
    for d in dirs:
        try:
            with open(os.path.join(d, 'x-plane_install_12.txt'), encoding='utf-8', errors='replace') as f:
                out += [x.strip() for x in f if x.strip()]
        except OSError:
            pass
    return [c for c in dict.fromkeys(out) if os.path.isdir(os.path.join(c, 'Resources'))]


def aviones():
    out = []
    for c in carpetas()[:1]:
        base = os.path.join(c, 'Aircraft')
        for d, subs, fs in os.walk(base):
            subs[:] = [] if d[len(base):].count(os.sep) >= 5 else sorted(subs)
            for f in sorted(fs):
                if f.lower().endswith('.acf'):
                    r = os.path.relpath(os.path.join(d, f), c).replace(os.sep, '/')
                    out.append({'ruta': r, 'nombre': os.path.basename(d) + ' · ' + f[:-4]})
    return out[:500]


def hay_xpplanes():
    cs = carpetas()
    if not cs:
        return None
    p = os.path.join(cs[0], 'Resources', 'plugins')
    try:
        return any('xpplanes' in x.lower() for x in os.listdir(p))
    except OSError:
        return None


def escenario():
    """El bloque de SKBO del apt.dat que usa X-Plane: primero lo que haya en Custom Scenery."""
    cs = carpetas()
    if not cs:
        raise Falla('No encuentro la carpeta de X-Plane 12 en este computador.')
    lista = []
    cust = os.path.join(cs[0], 'Custom Scenery')
    try:
        paquetes = sorted(os.listdir(cust))
    except OSError:
        paquetes = []
    paquetes.sort(key=lambda x: 'global airports' in x.lower())
    lista += [(x, os.path.join(cust, x, 'Earth nav data', 'apt.dat')) for x in paquetes]
    lista.append(('Global Airports', os.path.join(cs[0], 'Global Scenery', 'Global Airports', 'Earth nav data', 'apt.dat')))
    cab = re.compile(rb'^(1|16|17)\s')
    for nombre, ruta in lista:
        if not os.path.isfile(ruta):
            continue
        bloque = []
        with open(ruta, 'rb') as f:
            for linea in f:
                if cab.match(linea):
                    if bloque:
                        break
                    p = linea.split()
                    if len(p) > 4 and p[4] == b'SKBO':
                        bloque.append(linea)
                elif bloque:
                    if linea.strip() == b'99':
                        break
                    bloque.append(linea)
        if bloque:
            return {'paquete': nombre, 'texto': b''.join(bloque).decode('utf-8', 'replace')}
    raise Falla('El escenario instalado no trae SKBO.')


# ---------------------------------------------------------------- poner tu avión
def numero(d, k, a, b):
    try:
        v = float(d[k])
    except (KeyError, TypeError, ValueError):
        raise Falla('Falta un dato: ' + k)
    if not a <= v <= b:
        raise Falla('Dato fuera de rango: ' + k)
    return v


def vuelo(d):
    if not XPL.ok:
        raise Falla('X-Plane no responde. Ábrelo y espera a que cargue.')
    if XPL.api and 'v3' not in XPL.api:
        raise Falla('Para poner el avión desde la página hace falta X-Plane 12.4 o más nuevo. Actualízalo y vuelve a intentar.')
    ruta = str(d.get('ruta') or '')
    if not re.match(r'^Aircraft/[^\\:*?"<>|]+\.acf$', ruta) or '..' in ruta:
        raise Falla('Elige un avión de la lista.')
    # solo cerca de El Dorado
    lat, lon = numero(d, 'lat', 4, 5.5), numero(d, 'lon', -75, -73.3)
    lugar = {'latitude': lat, 'longitude': lon, 'heading_true': numero(d, 'rumbo', 0, 360)}
    v = {'aircraft': {'path': ruta}, 'engine_status': {'all_engines': {'running': bool(d.get('motores', True))}},
         'local_time': {'day_of_year': int(numero(d, 'dia', 0, 365)), 'time_in_24_hours': numero(d, 'hora', 0, 23.9999)}}
    if d.get('alt') is not None:
        lugar['elevation_in_meters'] = numero(d, 'alt', 2500, 12000)
        lugar['speed_in_meters_per_second'] = numero(d, 'vel', 30, 200)
        v['lle_air_start'] = lugar
    else:
        v['lle_ground_start'] = lugar
    if d.get('clima'):
        v['weather'] = 'use_real_weather'
    try:
        pide('/v3/flight', 'POST', {'data': v}, 120)
    except urllib.error.HTTPError as e:
        try:
            m = json.loads(e.read().decode('utf-8', 'replace'))
            m = m.get('error_message') or m.get('error_code')
        except ValueError:
            m = None
        raise Falla('X-Plane no aceptó el vuelo: ' + str(m or e.code))
    except (OSError, ValueError):
        raise Falla('X-Plane no contestó a tiempo. Mira si el vuelo alcanzó a cargar.')
    return {'ok': 1}


# ---------------------------------------------------------------- los demás aviones (XPPlanes)
class Trafico:
    """Guion = por cada avión, puntos [segundo, lat, lon, altura en pies o null si está en tierra, rumbo, cabeceo].
    Se reproduce con el reloj de este programa, así la página puede quedar tapada por X-Plane."""

    def __init__(self):
        self.g, self.on, self.t0, self.dur, self.base, self.n = None, False, 0, 0, 0, 0
        self.c = threading.Lock()
        self.s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.s.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 0)  # no sale de este computador
        self.s.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_LOOP, 1)

    def empieza(self, d):
        lista = []
        try:
            for i, a in enumerate(d['aviones'][:600]):
                q = [[float(p[0]), float(p[1]), float(p[2]), None if p[3] is None else float(p[3]), float(p[4]), float(p[5])]
                     for p in a['q']]
                if q:
                    lista.append({'id': 7340032 + i, 'cs': str(a.get('cs') or '')[:10], 'al': str(a.get('al') or '')[:4],
                                  'tipo': str(a.get('tipo') or 'A320')[:4], 'q': q, 't': [p[0] for p in q], 'u': -99.0})
            base, dur = float(d['base']), float(d['dur'])
        except (KeyError, TypeError, ValueError, IndexError):
            raise Falla('El tráfico llegó incompleto. Vuelve a enviarlo.')
        with self.c:
            self.g, self.base, self.dur, self.t0, self.on = lista, base, dur, time.monotonic(), True
        return {'ok': 1, 'n': len(lista)}

    def para(self):
        with self.c:
            self.on = False
        return {'ok': 1}

    @staticmethod
    def en(a, t):
        q, T = a['q'], a['t']
        if t < T[0] or t > T[-1]:
            return None
        i = bisect.bisect_right(T, t) - 1
        p = q[i]
        if i + 1 >= len(q):
            return p[1], p[2], p[3], p[4], p[5], 0.0
        s = q[i + 1]
        f = (t - p[0]) / (s[0] - p[0]) if s[0] > p[0] else 0
        g = (s[4] - p[4] + 540) % 360 - 180
        alt = None if p[3] is None and s[3] is None else (p[3] or s[3]) + ((s[3] or p[3]) - (p[3] or s[3])) * f
        mov = abs(s[1] - p[1]) + abs(s[2] - p[2]) > 1e-6
        return p[1] + (s[1] - p[1]) * f, p[2] + (s[2] - p[2]) * f, alt, (p[4] + g * f) % 360, p[5] + (s[5] - p[5]) * f, mov

    def paso(self):
        """Arma lo que toca enviar ahora: los que se mueven siempre, los quietos cada 5 segundos."""
        t = time.monotonic() - self.t0
        if t > self.dur:
            self.on = False
            return []
        out, n = [], 0
        for a in self.g:
            e = self.en(a, t)
            if not e:
                continue
            n += 1
            lat, lon, alt, rumbo, cab, mov = e
            if not mov and t - a['u'] < 5:
                continue
            a['u'] = t
            aire = alt is not None
            pos = {'lat': round(lat, 6), 'lon': round(lon, 6), 'gnd': not aire, 'timestamp': 0.0}
            if aire:
                pos['alt_geo'] = int(round(alt))
            out.append({'id': a['id'], 'ident': {'airline': a['al'], 'call': a['cs'], 'label': a['cs']}, 'type': {'icao': a['tipo']},
                        'position': pos, 'attitude': {'roll': 0.0, 'heading': int(round(rumbo)) % 360, 'pitch': round(cab, 1)},
                        'config': {'gear': 1, 'flaps': .5 if aire else 0, 'visible': True},
                        'light': {'nav': True, 'beacon': bool(mov), 'strobe': aire, 'landing': aire, 'taxi': bool(mov)}})
        self.n = n
        return out

    def manda(self, lista):
        tanda, largo = [], 2
        for x in lista:  # XPPlanes lee mensajes de hasta 8 KB; se dejan por debajo de 6
            b = json.dumps(x, separators=(',', ':'))
            if tanda and largo + len(b) + 1 > 6000:
                self.s.sendto(('[' + ','.join(tanda) + ']').encode(), XPPLANES)
                tanda, largo = [], 2
            tanda.append(b)
            largo += len(b) + 1
        if tanda:
            self.s.sendto(('[' + ','.join(tanda) + ']').encode(), XPPLANES)

    def vive(self):
        while True:
            with self.c:
                lista = self.paso() if self.on else []
            try:
                self.manda(lista)
            except OSError:
                pass
            time.sleep(.5)

    def estado(self):
        t = time.monotonic() - self.t0
        return {'on': self.on, 't': self.base + t if self.on else None, 'n': self.n if self.on else 0, 'queda': max(0, self.dur - t) if self.on else 0}


TRA = Trafico()


# ---------------------------------------------------------------- lo que oye la página
def estado(_=None):
    return {'puente': VERSION, 'xp': {'ok': XPL.ok, 'version': XPL.version, 'api': XPL.api}, 'avion': XPL.avion,
            'trafico': TRA.estado(), 'xpplanes': hay_xpplanes()}


RUTAS = {('GET', '/estado'): estado, ('GET', '/aviones'): lambda _: aviones(), ('GET', '/escenario'): lambda _: escenario(),
         ('POST', '/vuelo'): vuelo, ('POST', '/trafico'): TRA.empieza, ('POST', '/parar'): lambda _: TRA.para()}


class Atiende(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def permitido(self):
        """Solo la página publicada, y solo pidiéndolo a este mismo computador."""
        return self.headers.get('Origin') in ORIGENES and self.headers.get('Host') in ('127.0.0.1:%d' % PUERTO, 'localhost:%d' % PUERTO)

    def responde(self, codigo, obj=None):
        b = b'' if obj is None else json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(codigo)
        o = self.headers.get('Origin')
        if o in ORIGENES:
            self.send_header('Access-Control-Allow-Origin', o)
            self.send_header('Vary', 'Origin')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        if codigo in (403, 413):
            self.close_connection = True
            self.send_header('Connection', 'close')
        self.end_headers()
        self.wfile.write(b)

    def do_OPTIONS(self):
        self.responde(204 if self.permitido() else 403)

    def atiende(self, metodo):
        if not self.permitido():
            return self.responde(403, {'error': 'Este puente solo atiende a la página publicada.'})
        f = RUTAS.get((metodo, self.path.split('?')[0]))
        if not f:
            return self.responde(404, {'error': 'No existe.'})
        d = None
        try:
            if metodo == 'POST':
                n = int(self.headers.get('Content-Length') or 0)
                if n > TOPE or n < 0:
                    return self.responde(413, {'error': 'Es demasiado grande.'})
                d = json.loads(self.rfile.read(n).decode('utf-8') or '{}')
                if not isinstance(d, dict):
                    raise ValueError
            self.responde(200, f(d))
        except Falla as e:
            self.responde(409, {'error': str(e)})
        except ValueError:
            self.responde(400, {'error': 'No se entendió lo que llegó.'})

    def do_GET(self):
        self.atiende('GET')

    def do_POST(self):
        self.atiende('POST')


def main():
    if '--origen' in sys.argv:  # para probar la página en este computador
        ORIGENES.add(sys.argv[sys.argv.index('--origen') + 1])
    try:
        s = ThreadingHTTPServer(('127.0.0.1', PUERTO), Atiende)
    except OSError:
        print('El puente ya está abierto en otra ventana (o algo más usa el puerto %d).' % PUERTO)
        if sys.stdin and sys.stdin.isatty():
            input('Enter para cerrar.')
        return
    s.daemon_threads = True
    for f in (XPL.vive, TRA.vive):
        threading.Thread(target=f, daemon=True).start()
    print('Puente con X-Plane listo. Deja esta ventana abierta y toca «Conectar con X-Plane» en la página.')
    print('Para terminar, cierra esta ventana.')
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
