"""Puente de afluencia; no captura imágenes ni ejecuta detección."""
import json
import math
import mimetypes
import os
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / 'config.json').read_text(encoding='utf-8'))
LOCK = threading.Lock()
STATE = {'count': None, 'observed_at': None, 'received_at': None}


def accept(payload):
    count = payload.get('count')
    if isinstance(count, bool) or not isinstance(count, int) or not 0 <= count <= 100000:
        raise ValueError('count debe ser un entero entre 0 y 100000')
    if payload.get('event_id', CONFIG['event_id']) != CONFIG['event_id']:
        raise ValueError('Evento desconocido')
    observed = payload.get('observed_at', time.time())
    if isinstance(observed, bool) or not isinstance(observed, (int, float)) or not math.isfinite(observed):
        raise ValueError('observed_at debe ser Unix UTC en segundos')
    now = time.time()
    if observed > now + 5 or now - observed > CONFIG['stale_seconds']:
        raise ValueError('Medición fuera de vigencia')
    with LOCK:
        if STATE['observed_at'] is not None and observed < STATE['observed_at']:
            raise ValueError('Medición anterior a la actual')
        STATE.update(count=count, observed_at=observed, received_at=now)


def snapshot():
    with LOCK:
        state = STATE.copy()
    fresh = state['observed_at'] is not None and time.time() - state['observed_at'] <= CONFIG['stale_seconds']
    source = 'detector' if fresh else ('simulation' if CONFIG['simulation_enabled'] else 'unavailable')
    count = state['count'] if fresh else (CONFIG['simulation_count'] if CONFIG['simulation_enabled'] else None)
    level = None if count is None else ('baja' if count <= CONFIG['low_max'] else 'media' if count <= CONFIG['medium_max'] else 'alta')
    return dict(event_id=CONFIG['event_id'], count=count, level=level, source=source,
                stale=not fresh, observed_at=state['observed_at'], received_at=state['received_at'])


def poll():
    while True:
        try:
            with urlopen(CONFIG['upstream_url'], timeout=3) as response:
                data = json.load(response)
            accept({'count': data[CONFIG['upstream_count_field']],
                    'observed_at': data.get('observed_at', time.time())})
        except Exception as error:
            print('API del detector no disponible:', type(error).__name__, flush=True)
        time.sleep(CONFIG['poll_seconds'])


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/api/crowd':
            return self.reply(200, snapshot())
        files = {'/': 'index.html', '/mapa': 'index.html', '/app.js': 'app.js', '/style.css': 'style.css'}
        from urllib.parse import unquote
        public = (ROOT / 'public').resolve()
        target = (public / files.get(path, unquote(path).lstrip('/'))).resolve()
        if not target.is_relative_to(public) or not target.is_file():
            return self.reply(404, {'error': 'No encontrado'})
        body = target.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', mimetypes.guess_type(target)[0] or 'application/octet-stream')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != '/api/crowd':
            return self.reply(404, {'error': 'No encontrado'})
        token = os.environ.get('CROWD_WRITE_TOKEN')
        if not token or self.headers.get('Authorization') != 'Bearer ' + token:
            return self.reply(401, {'error': 'Token requerido'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 4096:
                raise ValueError('Tamaño inválido')
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload, dict):
                raise ValueError('Se requiere un objeto JSON')
            accept(payload)
            self.reply(200, snapshot())
        except (ValueError, TypeError):
            self.reply(400, {'error': 'Medición inválida, antigua o fuera de rango'})


if __name__ == '__main__':
    if CONFIG['upstream_url']:
        threading.Thread(target=poll, daemon=True).start()
    print(f"Aplicación y API: http://localhost:{CONFIG['port']}", flush=True)
    ThreadingHTTPServer((CONFIG['host'], CONFIG['port']), Handler).serve_forever()
