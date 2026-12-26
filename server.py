"""Ek Second server. Needs only Python 3.8 or newer, nothing to install.

    python server.py            open it on this computer
    python server.py --share    also let phones on the same Wi-Fi join
"""
import argparse
import json
import random
import secrets
import socket
import threading
import time
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote

import trial

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
LOCK = threading.Lock()
LIMIT = 64 * 1024  # largest message accepted, in bytes
ARMS = [("train", "AB"), ("train", "BA"), ("quiz", "AB"), ("quiz", "BA")]
HOTSPOT = "192.168.137.1"  # Windows uses this address when the laptop itself is the hotspot


class Store:
    """Two plain text files, one line per entry, so the raw data is easy to check."""

    def __init__(self, folder):
        self.folder = Path(folder)
        self.folder.mkdir(parents=True, exist_ok=True)
        self.joins, self.results = self.folder / "joins.jsonl", self.folder / "results.jsonl"
        seed = self.folder / "seed.txt"
        if not seed.exists():
            seed.write_text(secrets.token_hex(8), encoding="utf8")
        self.seed = seed.read_text(encoding="utf8").strip()

    @staticmethod
    def read(path):
        return [json.loads(x) for x in path.read_text(encoding="utf8").splitlines() if x.strip()] if path.exists() else []

    @staticmethod
    def append(path, row):
        with path.open("a", encoding="utf8", newline="\n") as f:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

    def join(self, about):
        """Random groups in blocks of four, so both groups stay the same size."""
        with LOCK:
            n = len(self.read(self.joins))
            block = ARMS[:]
            random.Random(f"{self.seed}-{n // 4}").shuffle(block)
            group, order = block[n % 4]
            row = {"id": secrets.token_hex(4), "group": group, "order": order, **about, "at": int(time.time())}
            self.append(self.joins, row)
        return {k: row[k] for k in ("id", "group", "order")}

    def save(self, data):
        with LOCK:
            who = next((j for j in self.read(self.joins) if j["id"] == data.get("id")), None)
            if who is None:
                raise ValueError("unknown id")
            if any(r["id"] == who["id"] for r in self.read(self.results)):
                raise ValueError("already saved")
            tests = trial.clean(data.get("tests"))
            self.append(self.results, {**who, "tests": tests, "saved": int(time.time())})


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 40
    store = None
    shared = False
    # Set here because Windows can report the wrong type for .js files.
    extensions_map = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
                      ".json": "application/json", ".ttf": "font/ttf", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
                      ".txt": "text/plain; charset=utf-8", "": "application/octet-stream"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(WEB), **k)

    def log_message(self, *a):
        pass

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header("Cache-Control", "max-age=86400" if self.path.startswith(("/vendor/", "/fonts/")) else "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def reply(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = unquote(self.path.split("?")[0])
        if "\\" in path or ".." in path:
            return self.send_error(404)
        if path == "/api/info":
            ip = lan_ip() if self.shared else ""  # looked up each time, because the laptop may have changed Wi-Fi
            return self.reply({"address": f"http://{ip}:{self.server.server_port}" if ip else ""})
        if path == "/api/results":
            with LOCK:
                rows, started = Store.read(self.store.results), len(Store.read(self.store.joins))
            # A file called EXAMPLE in the data folder marks made-up data, and the page then says so.
            return self.reply({**trial.summary(rows), "started": started, "example": (self.store.folder / "EXAMPLE").exists()})
        return super().do_GET()

    def do_POST(self):
        size = int(self.headers.get("Content-Length") or 0)
        if size > LIMIT:
            self.close_connection = True
            return self.reply({"error": "too large"}, 413)
        body = self.rfile.read(size)
        if self.headers.get("Content-Type", "").split(";")[0] != "application/json":
            return self.reply({"error": "send JSON"}, 415)
        try:
            data = json.loads(body)
            if not isinstance(data, dict):
                raise ValueError("send an object")
            if self.path == "/api/join":
                return self.reply(self.store.join(trial.about(data)))
            if self.path == "/api/save":
                self.store.save(data)
                return self.reply({"ok": True})
            return self.reply({"error": "not found"}, 404)
        except (ValueError, TypeError, KeyError) as e:
            return self.reply({"error": str(e)}, 400)


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 128  # several phones may connect at the same moment
    allow_reuse_address = not hasattr(socket, "SO_EXCLUSIVEADDRUSE")

    def server_bind(self):
        # Windows lets two programs share a port. Then answers could go to an old copy of the app, so we ask for the port alone.
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def lan_ip():
    """The address phones can open, or "" when this computer is on no network. No data is sent."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.bind((HOTSPOT, 0))  # works only if the address is ours
            return HOTSPOT
        except OSError:
            pass
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
        except OSError:
            return ""


def start(host, port, folder):
    """Try the next port when one is taken or blocked by Windows."""
    Handler.store = Store(folder)
    for p in [port, 8000, 8080, 5500, 8765, 9000, 0]:
        try:
            return Server((host, p), Handler)
        except OSError:
            continue
    raise SystemExit("No free port found")


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("--share", action="store_true", help="let phones on the same Wi-Fi join")
    a.add_argument("--port", type=int, default=8000)
    a.add_argument("--data", default=str(ROOT / "data"), help="folder for study results")
    a.add_argument("--no-browser", action="store_true")
    o = a.parse_args()
    s = start("0.0.0.0" if o.share else "127.0.0.1", o.port, o.data)
    here = f"http://127.0.0.1:{s.server_port}"
    print(f"\n  Ek Second is running.\n  On this computer:  {here}")
    if o.share:
        Handler.shared, ip = True, lan_ip()
        print(f"  On phones (same Wi-Fi):  http://{ip}:{s.server_port}\n  If Windows asks, choose 'Allow access'." if ip
              else "  This computer is on no Wi-Fi yet. Connect it, then reload the Study page to see the code for phones.")
    print("  Press Ctrl+C to stop.\n", flush=True)
    if not o.no_browser:
        webbrowser.open(here)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
