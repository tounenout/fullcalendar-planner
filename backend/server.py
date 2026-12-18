"""FullCalendar Planner API, SQLite migration for configurable event categories."""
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
CATEGORY_ID = re.compile(r'^[a-z0-9_-]{1,48}$')
DEFAULT_CATEGORIES = (
    ('conges', 'Congés', '#267d55', 0),
    ('rtt', 'RTT', '#2563eb', 1),
    ('vacances', 'Vacances personnelles', '#ba5b16', 2),
    ('autre', 'Autre', '#8256c5', 3),
)
SETTINGS_KEYS = {'weekend', 'holiday', 'school', 'theme', 'todayBorderColor', 'todayBorderWidth'} | {c[0] for c in DEFAULT_CATEGORIES}


def open_db():
    con = sqlite3.connect(DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute('PRAGMA busy_timeout=10000')
    con.execute('PRAGMA foreign_keys=ON')
    return con


def init_db():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open_db() as db:
        db.execute('''CREATE TABLE IF NOT EXISTS events (
            id TEXT PRIMARY KEY, title TEXT NOT NULL, start TEXT NOT NULL,
            end TEXT NOT NULL, category TEXT NOT NULL, color TEXT NOT NULL
        )''')
        db.execute('''CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY, value TEXT NOT NULL
        )''')
        db.execute('''CREATE TABLE IF NOT EXISTS event_categories (
            id TEXT PRIMARY KEY, name TEXT NOT NULL COLLATE NOCASE UNIQUE,
            color TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0
        )''')
        # Migration non destructive. Anciens événements, couleurs et réglages conservés.
        # Si une catégorie historique existe, on ne la remplace pas.
        seed_defaults = db.execute("SELECT COUNT(*) FROM event_categories").fetchone()[0] == 0
        for cid, name, fallback, position in DEFAULT_CATEGORIES if seed_defaults else ():
            color = fallback
            row = db.execute('SELECT value FROM settings WHERE key=?', (cid,)).fetchone()
            if row:
                try:
                    previous = json.loads(row['value'])
                    if isinstance(previous, str) and HEX.fullmatch(previous):
                        color = previous.lower()
                except (ValueError, TypeError):
                    pass
            db.execute('INSERT OR IGNORE INTO event_categories VALUES (?,?,?,?)', (cid, name, color, position))
        # Preserve legacy/custom IDs if the database already has any.
        legacy = db.execute('SELECT DISTINCT category FROM events').fetchall()
        for item in legacy:
            cid = item['category']
            if isinstance(cid, str) and CATEGORY_ID.fullmatch(cid):
                db.execute('INSERT OR IGNORE INTO event_categories VALUES (?,?,?,?)', (cid, cid, '#8256c5', 100))


def parse_date(v):
    if not isinstance(v, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', v):
        raise ValueError('Date attendue au format AAAA-MM-JJ')
    return date.fromisoformat(v)


def validate_event(payload, db):
    if not isinstance(payload, dict):
        raise ValueError('Objet JSON attendu')
    title, start, end = payload.get('title'), payload.get('start'), payload.get('end')
    category, color = payload.get('category'), payload.get('color')
    if not isinstance(title, str) or not 1 <= len(title.strip()) <= 80:
        raise ValueError('Titre requis (1 à 80 caractères)')
    if parse_date(end) <= parse_date(start):
        raise ValueError('La fin exclusive doit suivre le début')
    if not isinstance(category, str) or not db.execute('SELECT 1 FROM event_categories WHERE id=?', (category,)).fetchone():
        raise ValueError('Catégorie inconnue')
    if not isinstance(color, str) or not HEX.fullmatch(color):
        raise ValueError('Couleur hexadécimale invalide')
    return title.strip(), start, end, category, color.lower()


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


def validate_category(data):
    if not isinstance(data, dict):
        raise ValueError('Objet JSON attendu')
    name, color = data.get('name'), data.get('color')
    if not isinstance(name, str) or not 1 <= len(name.strip()) <= 40:
        raise ValueError('Nom requis (1 à 40 caractères)')
    if not isinstance(color, str) or not HEX.fullmatch(color):
        raise ValueError('Couleur hexadécimale invalide')
    return name.strip(), color.lower()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(body)

    def read_payload(self):
        try:
            length = int(self.headers.get('Content-Length', '-1'))
        except ValueError as err:
            raise ValueError('Content-Length invalide') from err
        if not 0 <= length <= 16384:
            raise ValueError('JSON absent ou trop volumineux')
        try:
            return json.loads(self.rfile.read(length))
        except (ValueError, UnicodeDecodeError) as err:
            raise ValueError('JSON invalide') from err

    def route(self, method):
        path = urlsplit(self.path).path
        if path == '/api/health' and method == 'GET':
            return self.send_json(200, {'ok': True, 'db': 'sqlite', 'version': '0.6.0'})
        if path == '/api/categories':
            with open_db() as db:
                if method == 'GET':
                    rows = db.execute('''SELECT c.*, (SELECT COUNT(*) FROM events e WHERE e.category=c.id) AS usage_count
                                         FROM event_categories c ORDER BY position, name''').fetchall()
                    return self.send_json(200, [dict(r) for r in rows])
                if method == 'POST':
                    name, color = validate_category(self.read_payload())
                    if db.execute('SELECT 1 FROM event_categories WHERE name=? COLLATE NOCASE', (name,)).fetchone():
                        return self.send_json(409, {'error': 'Ce nom existe déjà'})
                    cid = 'cat_' + uuid.uuid4().hex[:12]
                    pos = db.execute('SELECT COALESCE(MAX(position),0)+1 FROM event_categories').fetchone()[0]
                    db.execute('INSERT INTO event_categories VALUES (?,?,?,?)', (cid, name, color, pos))
                    return self.send_json(201, {'id': cid, 'name': name, 'color': color, 'position': pos, 'usage_count': 0})
        if path.startswith('/api/categories/') and path.count('/') == 3:
            cid = path.rsplit('/', 1)[1]
            if not CATEGORY_ID.fullmatch(cid):
                return self.send_json(400, {'error': 'ID invalide'})
            with open_db() as db:
                existing = db.execute('SELECT * FROM event_categories WHERE id=?', (cid,)).fetchone()
                if not existing:
                    return self.send_json(404, {'error': 'Type introuvable'})
                if method == 'PUT':
                    name, color = validate_category(self.read_payload())
                    other = db.execute('SELECT 1 FROM event_categories WHERE name=? COLLATE NOCASE AND id<>?', (name, cid)).fetchone()
                    if other:
                        return self.send_json(409, {'error': 'Ce nom existe déjà'})
                    db.execute('UPDATE event_categories SET name=?,color=? WHERE id=?', (name, color, cid))
                    # La couleur des blocs existants reste personnalisée : elle n'est pas écrasée.
                    return self.send_json(200, {'id': cid, 'name': name, 'color': color})
                if method == 'DELETE':
                    used = db.execute('SELECT COUNT(*) FROM events WHERE category=?', (cid,)).fetchone()[0]
                    if used:
                        return self.send_json(409, {'error': f'Type utilisé par {used} bloc(s). Réaffecte-les avant suppression.'})
                    if db.execute('SELECT COUNT(*) FROM event_categories').fetchone()[0] <= 1:
                        return self.send_json(409, {'error': 'Conserve au moins un type'})
                    db.execute('DELETE FROM event_categories WHERE id=?', (cid,))
                    return self.send_json(200, {'ok': True})
        if path == '/api/events':
            with open_db() as db:
                if method == 'GET':
                    return self.send_json(200, [dict(r) for r in db.execute('SELECT * FROM events ORDER BY start,id')])
                if method == 'POST':
                    values = validate_event(self.read_payload(), db)
                    eid = str(uuid.uuid4())
                    db.execute('INSERT INTO events VALUES (?,?,?,?,?,?)', (eid, *values))
                    return self.send_json(201, dict(zip(('id','title','start','end','category','color'), (eid,*values))))
        if path.startswith('/api/events/') and path.count('/') == 3:
            eid = path.rsplit('/', 1)[1]
            try:
                uuid.UUID(eid)
            except ValueError:
                return self.send_json(400, {'error': 'ID invalide'})
            with open_db() as db:
                if method == 'PUT':
                    values = validate_event(self.read_payload(), db)
                    cur = db.execute('UPDATE events SET title=?,start=?,end=?,category=?,color=? WHERE id=?', (*values,eid))
                elif method == 'DELETE':
                    cur = db.execute('DELETE FROM events WHERE id=?', (eid,))
                else:
                    return self.send_json(405, {'error': 'Méthode interdite'})
                if cur.rowcount == 0:
                    return self.send_json(404, {'error': 'Bloc introuvable'})
                return self.send_json(200, {'ok': True})
        if path == '/api/settings':
            with open_db() as db:
                if method == 'GET':
                    return self.send_json(200, {r['key']: json.loads(r['value']) for r in db.execute('SELECT key,value FROM settings')})
                if method == 'PUT':
                    data = validate_settings(self.read_payload())
                    for key, value in data.items():
                        db.execute('INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', (key,json.dumps(value)))
                    return self.send_json(200, data)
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
        except sqlite3.IntegrityError:
            return self.send_json(409, {'error': 'Conflit de données'})
        except sqlite3.Error as err:
            print('Erreur SQLite:', err, flush=True)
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
    print('FullCalendar Planner 0.6.0, SQLite ready', flush=True)
    server.serve_forever()
