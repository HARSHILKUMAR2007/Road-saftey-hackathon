# Run: python -m unittest discover -s tests
import json
import random
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import server
import trial

DANGERS = ["ball", "leadbrake", "uturn", "cow", "busfront", "wrongside"]


def test_rows(spare):
    return [{"type": t, "seed": 1, "taps": [5.0], "spare": spare, "kmh": 0 if spare > 0 else 20, "avoided": spare > 0} for t in DANGERS] + \
           [{"type": t, "seed": 2, "taps": [], "falseAlarm": False} for t in ("calm_elder", "calm_car")]


class Stats(unittest.TestCase):
    def test_exact_permutation(self):
        r = trial.compare([1.0, 1.1, 1.2, 1.3], [0.0, 0.1, 0.2, 0.3])
        self.assertAlmostEqual(r["diff"], 1.0)
        self.assertAlmostEqual(r["p"], 2 / 70)  # the most extreme split of 8 people, both ways
        self.assertTrue(r["lo"] <= 1.0 <= r["hi"])

    def test_no_effect_is_not_called_an_effect(self):
        rnd, hits = random.Random(5), 0
        for _ in range(200):
            x = [rnd.gauss(0, 1) for _ in range(8)]
            hits += trial.permutation(x[:4], x[4:]) < 0.05
        self.assertLess(hits / 200, 0.09)

    def test_summary(self):
        rows = [{"group": g, "tests": [test_rows(0.1), test_rows(0.1 + d + i / 100)]} for g, d in (("train", 0.8), ("quiz", 0.1)) for i in range(4)]
        s = trial.summary(rows)
        self.assertEqual(s["n"], 8)
        self.assertAlmostEqual(s["effect"]["diff"], 0.7)
        self.assertAlmostEqual(s["groups"]["train"]["before"], 0.1)
        self.assertEqual(trial.summary([])["effect"], None)

    def test_bad_data_is_refused(self):
        good = [test_rows(0.5), test_rows(0.5)]
        self.assertEqual(len(trial.clean(good)), 2)
        for change in ({"spare": float("nan")}, {"spare": 99}, {"type": "<script>"}, {"taps": ["x"]}, {"seed": True}):
            bad = json.loads(json.dumps(good))
            bad[0][0].update(change)
            with self.assertRaises((ValueError, TypeError)):
                trial.clean(bad)
        with self.assertRaises(ValueError):
            trial.about({"age": "18-24", "rides": "no", "agree": True, "adult": False})


class Web(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.s = server.start("127.0.0.1", 0, cls.tmp.name)
        cls.url = f"http://127.0.0.1:{cls.s.server_port}"
        threading.Thread(target=cls.s.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.s.shutdown()
        cls.s.server_close()
        cls.tmp.cleanup()

    def call(self, path, data=None, kind="application/json"):
        body = None if data is None else json.dumps(data).encode()
        try:
            with urllib.request.urlopen(urllib.request.Request(self.url + path, body, {"Content-Type": kind}), timeout=10) as r:
                return r.status, r.headers.get("Content-Type"), r.read()
        except urllib.error.HTTPError as e:
            return e.code, "", e.read()

    def test_whole_study(self):
        me = {"age": "18-24", "rides": "1-5", "adult": True, "agree": True}
        joined = [json.loads(self.call("/api/join", me)[2]) for _ in range(8)]
        self.assertEqual(sorted((j["group"], j["order"]) for j in joined), sorted(server.ARMS * 2))  # equal groups
        for j in joined:
            self.assertEqual(self.call("/api/save", {"id": j["id"], "tests": [test_rows(0.1), test_rows(0.9)]})[0], 200)
        self.assertEqual(self.call("/api/save", {"id": joined[0]["id"], "tests": [test_rows(1), test_rows(1)]})[0], 400)  # once each
        s = json.loads(self.call("/api/results")[2])
        self.assertEqual((s["n"], s["started"]), (8, 8))

    def test_refuses_what_it_should(self):
        self.assertEqual(self.call("/api/save", {"id": "nobody", "tests": []})[0], 400)
        self.assertEqual(self.call("/api/join", {"age": "18-24"})[0], 400)
        self.assertEqual(self.call("/api/join", {"x": 1}, "text/plain")[0], 415)
        self.assertEqual(self.call("/api/join", {"x": "a" * 70000})[0], 413)
        for path in ("/../server.py", "/%2e%2e/server.py", "/..%5cserver.py", "/vendor/", "/data/results.jsonl"):
            self.assertEqual(self.call(path)[0], 404, path)

    def test_scripts_are_served_as_scripts(self):
        status, kind, body = self.call("/physics.js")
        self.assertEqual((status, kind), (200, "text/javascript; charset=utf-8"))
        self.assertIn(b"simulate", body)

    def test_many_phones_at_once(self):
        got = []
        T = [threading.Thread(target=lambda: got.append(self.call("/models.js")[0])) for _ in range(60)]
        [t.start() for t in T]
        [t.join() for t in T]
        self.assertEqual(got, [200] * 60)

    def test_address_for_phones(self):
        address = lambda: json.loads(self.call("/api/info")[2])["address"]
        self.assertEqual(address(), "")  # not shared, so no code to scan
        with mock.patch.object(server.Handler, "shared", True), mock.patch.object(server, "lan_ip") as ip:
            for now, want in (("10.0.0.5", "http://10.0.0.5"), ("192.168.1.7", "http://192.168.1.7"), ("", "")):  # follows a change of Wi-Fi
                ip.return_value = now
                self.assertEqual(address(), want and f"{want}:{self.s.server_port}")

    def test_own_hotspot_comes_first(self):
        with mock.patch.object(server, "HOTSPOT", "127.0.0.1"):  # an address this computer has
            self.assertEqual(server.lan_ip(), "127.0.0.1")
        with mock.patch.object(server, "HOTSPOT", "203.0.113.7"):  # one it does not have
            self.assertNotEqual(server.lan_ip(), "203.0.113.7")

    def test_two_copies_never_share_a_port(self):
        second = server.start("127.0.0.1", self.s.server_port, self.tmp.name)  # the port is taken, so it must pick another
        try:
            self.assertNotEqual(second.server_port, self.s.server_port)
        finally:
            second.server_close()


if __name__ == "__main__":
    unittest.main()
