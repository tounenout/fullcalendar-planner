"""Tests HTTP reels sur serveur local et SQLite temporaire, sans reseau externe."""
import http.client
import importlib.util
import json
import os
from pathlib import Path
import sys
import tempfile
from threading import Thread
from http.server import ThreadingHTTPServer
import unittest

BACKEND = Path(__file__).resolve().parents[1] / 'backend'
sys.path.insert(0, str(BACKEND))

class ApiHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        root = Path(cls.tmp.name)
        (root / 'backups').mkdir()
        cls.previous = {k: os.environ.get(k) for k in ('DATA_DIR', 'PLANNER_DB', 'BACKUP_DIR', 'STATIC_DIR')}
        os.environ.update(DATA_DIR=str(root), PLANNER_DB=str(root / 'planner.db'), BACKUP_DIR=str(root / 'backups'), STATIC_DIR=str(root))
        spec = importlib.util.spec_from_file_location('planner_http_test_server', BACKEND / 'server.py')
        cls.app = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.app)
        cls.app.init()
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), cls.app.Handler)
        cls.thread = Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=5)
        cls.tmp.cleanup()
        for key, value in cls.previous.items():
            if value is None: os.environ.pop(key, None)
            else: os.environ[key] = value

    def call(self, method, path, payload=None):
        conn = http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=5)
        data = None if payload is None else json.dumps(payload).encode('utf-8')
        conn.request(method, path, body=data, headers={'Content-Type': 'application/json'})
        response = conn.getresponse()
        status, body = response.status, json.loads(response.read())
        conn.close()
        return status, body

    def test_01_health(self):
        code, result = self.call('GET', '/api/health')
        self.assertEqual(code, 200)
        self.assertTrue(result['ok'])

    def test_02_create_and_read_event(self):
        data = {'title':'Congé test','start':'2027-01-05','end':'2027-01-07','category':'conges'}
        code, event = self.call('POST','/api/events',data)
        self.assertEqual(code,201)
        self.assertEqual(event['title'],data['title'])
        self.__class__.event_id = event['id']
        self.assertIn(event['id'],[x['id'] for x in self.call('GET','/api/events')[1]])

    def test_03_modify_event(self):
        code, result = self.call('PUT',f'/api/events/{self.event_id}',{'title':'RTT test','start':'2027-01-05','end':'2027-01-06','category':'rtt'})
        self.assertEqual(code,200)
        self.assertTrue(result['ok'])
        self.assertEqual(next(x for x in self.call('GET','/api/events')[1] if x['id']==self.event_id)['title'],'RTT test')

    def test_04_reject_invalid_event(self):
        code, _ = self.call('POST','/api/events',{'title':'Bad','start':'2027-01-07','end':'2027-01-05','category':'conges'})
        self.assertEqual(code,400)

    def test_05_category_crud(self):
        code, category = self.call('POST','/api/categories',{'name':'Test API','color':'#abcdef'})
        self.assertEqual(code,201)
        cid = category['id']
        self.assertEqual(self.call('PUT',f'/api/categories/{cid}',{'name':'Test API modifié','color':'#123456'})[0],200)
        self.assertEqual(self.call('DELETE',f'/api/categories/{cid}')[0],200)

    def test_06_delete_event(self):
        self.assertEqual(self.call('DELETE',f'/api/events/{self.event_id}')[0],200)
        self.assertEqual(self.call('DELETE',f'/api/events/{self.event_id}')[0],404)

    def test_07_unknown_route(self):
        self.assertEqual(self.call('GET','/api/unknown')[0],404)
