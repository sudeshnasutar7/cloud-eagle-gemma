"""Local server with a mock-only sandbox. Run python3 app.py."""
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from sandbox import run

WEB = Path(__file__).resolve().parent / "web"
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path in ("/", "/index.html", "/app.js", "/model.js"):
            name = "index.html" if self.path == "/" else self.path[1:]
            data = (WEB / name).read_bytes()
            mime = "text/javascript" if name.endswith(".js") else "text/html"
        elif self.path in ("/sandbox/0/0", "/sandbox/0/1", "/sandbox/1/0", "/sandbox/1/1"):
            data = json.dumps(run(self.path[-3]=="1", self.path[-1]=="1")).encode()
            mime = "application/json"
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", mime+"; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        self.wfile.write(data)

if __name__ == "__main__":
    address = (os.getenv("HOST","127.0.0.1"), int(os.getenv("PORT","8000")))
    print("Serving http://%s:%s/" % address, flush=True)
    ThreadingHTTPServer(address, Handler).serve_forever()
