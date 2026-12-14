# Lokaler Server für den Rechner: wie "python3 -m http.server", aber ohne Browser-Cache,
# damit nach Änderungen immer die neuen Dateien geladen werden.
# Start: python3 server.py [Port]   (Standard: 8090)
import functools
import http.server
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8090


class OhneCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


ordner = os.path.dirname(os.path.abspath(__file__))
handler = functools.partial(OhneCache, directory=ordner)
print(f"Rechner läuft auf http://localhost:{PORT}", flush=True)
http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler).serve_forever()
