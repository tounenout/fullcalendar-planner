"""Autonomous SQLite API + static Vite assets, one origin, no extra pip dependencies."""
import json
import os
import re
import sqlite3
import uuid
from datetime import date
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

DATA_DIR = Path(os.getenv('DATA_DIR', '/data'))
STATIC_DIR = Path(os.getenv('STATIC_DIR', '/app/dist'))
DB_PATH = DATA_DIR / 'planner.db'
HEX = re.compile(r'^#[0-9a-fA-F]{6}$')
CATEGORIES = {'conges', 'rtt', 'vacances', 'autre'}
COLOR_KEYS = CATEGORIES | {'weekend', 'holiday', 'school'}
SETTINGS_KEYS = COLOR_KEYS | {'theme', 'todayBorderColor', 'todayBorderWidth'}


def open_db():
    con = sqlite3.connect(DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute('PRAGMA busy_timeout=10000')
    return con


def init_db():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open_db() as db:
        db.execute('''CREATE TABLE IF NOT EXISTS events (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            start TEXT NOT NULL,
            end TEXT NOT NULL,
            category TEXT NOT NULL,
            color TEXT NOT NULL
        )''')
        db.execute('''CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )''')


def parse_date(v):
    if not isinstance(v, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', v):
        raise ValueError('Date attendue au format AAAA-MM-JJ')
    return date.fromisoformat(v)


def validate_event(payload):
    if not isinstance(payload, dict):
        raise ValueError('Objet JSON attendu')
    title, start, end = payload.get('title'), payload.get('start'), payload.get('end')
    category, color = payload.get('category'), payload.get('color')
    if not isinstance(title, str) or not (1 <= len(title.strip()) <= 80):
        raise ValueError('Titre requis (1 à 80 caractères)')
    sd, ed = parse_date(start), parse_date(end)
    if ed <= sd:
        raise ValueError('Fin exclusive après le début obligatoire')
    if category not in CATEGORIES:
        raise ValueError('Catégorie inconnue')
    if not isinstance(color, str) or not HEX.fullmatch(color):
        raise ValueError('Couleur hexadécimale invalide')
    return (title.strip(), start, end, category, color.lower())


def validate_settings(data):
    if not isinstance(data, dict):
        raise ValueError('Objet JSON attendu')
    clean = {}
    for k, v in data.items():
        if k not in SETTINGS_KEYS:
            raise ValueError('Option inconnue')
        if k == 'theme':
            if v not in ('dark', 'light', 'auto'):
                raise ValueError('Thème inconnu')
        elif k == 'todayBorderWidth':
            if type(v) is not int or v not in (1, 2, 3):
                raise ValueError('Épaisseur invalide')
        elif not isinstance(v, str) or not HEX.fullmatch(v):
            raise ValueError('Couleur invalide')
        clean[k] = v
    return clean


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def log_message(self, fmt, *args):
        print('%s - %s' % (self.address_string(), fmt % args), flush=True)

    def send_json(self, status, data):
        raw = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(raw)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(raw)

    def read_payload(self):
        try:
            size = int(self.headers.get('Content-Length', '-1'))
        except ValueError as err:
            raise ValueError('Content-Length invalide') from err
        if not 0 <= size <= 16_384:
            raise ValueError('Corps JSON trop volumineux ou absent')
        try:
            return json.loads(self.rfile.read(size))
        except (ValueError, UnicodeDecodeError) as err:
            raise ValueError('JSON invalide') from err

    def route(self, method):
        path = urlsplit(self.path).path
        if path == '/api/health' and method == 'GET':
            return self.send_json(200, {'ok': True, 'db': 'sqlite'})
        if path == '/api/events':
            if method == 'GET':
                with open_db() as db:
                    rows = db.execute('SELECT * FROM events ORDER BY start, id').fetchall()
                return self.send_json(200, [dict(r) for r in rows])
            if method == 'POST':
                values = validate_event(self.read_payload())
                item_id = str(uuid.uuid4())
                with open_db() as db:
                    db.execute('INSERT INTO events VALUES (?, ?, ?, ?, ?, ?)', (item_id, *values))
                return self.send_json(201, dict(zip(('id', 'title', 'start', 'end', 'category', 'color'), (item_id, *values))))
        if path == '/api/settings':
            if method == 'GET':
                with open_db() as db:
                    rows = db.execute('SELECT key, value FROM settings').fetchall()
                return self.send_json(200, {r['key']: json.loads(r['value']) for r in rows})
            if method == 'PUT':
                data = validate_settings(self.read_payload())
                with open_db() as db:
                    for key, value in data.items():
                        db.execute('INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', (key, json.dumps(value)))
                return self.send_json(200, data)
        if path.startswith('/api/events/') and path.count('/') == 3:
            item_id = path.rsplit('/', 1)[1]
            try:
                uuid.UUID(item_id)
            except ValueError:
                return self.send_json(400, {'error': 'ID invalide'})
            if method in ('PUT', 'DELETE'):
                values = validate_event(self.read_payload()) if method == 'PUT' else None
                with open_db() as db:
                    if method == 'PUT':
                        cur = db.execute('UPDATE events SET title=?, start=?, end=?, category=?, color=? WHERE id=?', (*values, item_id))
                    else:
                        cur = db.execute('DELETE FROM events WHERE id=?', (item_id,))
                if cur.rowcount == 0:
                    return self.send_json(404, {'error': 'Bloc introuvable'})
                return self.send_json(200, {'ok': True})
        return self.send_json(404, {'error': 'Route API inconnue'})

    def do_GET(self):
        if urlsplit(self.path).path.startswith('/api/'):
            return self.safe_route('GET')
        if urlsplit(self.path).path == '/':
            self.path = '/index.html'
        return super().do_GET()

    def safe_route(self, method):
        try:
            return self.route(method)
        except (ValueError, OverflowError) as err:
            return self.send_json(400, {'error': str(err)})
        except sqlite3.Error as err:
            print('Database error:', err, flush=True)
            return self.send_json(500, {'error': 'Erreur SQLite'})

    def do_POST(self):
        return self.safe_route('POST')

    def do_PUT(self):
        return self.safe_route('PUT')

    def do_DELETE(self):
        return self.safe_route('DELETE')


if __name__ == '__main__':
    init_db()
    server = ThreadingHTTPServer(('0.0.0.0', int(os.getenv('PORT', '80'))), Handler)
    print('FullCalendar Planner SQLite ready on port', server.server_port, flush=True)
    server.serve_forever()
