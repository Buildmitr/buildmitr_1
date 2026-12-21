#!/usr/bin/env python3
"""Run BuildMitr on this computer.

    python tools/local.py            -> demo data (kept only in this browser) - safe to try anything
    python tools/local.py --live     -> the real company data on the live server (changes are REAL)
    python tools/local.py --port 9000

Then open the address it prints in a browser. Stop with Ctrl+C.
Nothing is published: to put changes on buildmitr.github.io use tools/deploy.py, which asks first."""
import argparse, http.server, os, socketserver, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser(description='Run BuildMitr locally')
ap.add_argument('--live', action='store_true', help='use the real server and real data')
ap.add_argument('--port', type=int, default=0, help='default 8080 (demo) / 8081 (live)')
a = ap.parse_args()
if not a.port:
    a.port = 8081 if a.live else 8080   # demo and live never share an address, so one never loads the other's saved copy

DEMO_CFG = b'''// local copy, demo mode (tools/local.py): data stays in this browser only
window.BM_CONFIG = { googleScriptUrl: "", companyName: "BuildMitr (local)", googleClientId: "" };
window.BM_LOCAL = "demo";
'''

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *x, **k):
        super().__init__(*x, directory=ROOT, **k)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')   # always the newest files while working
        super().end_headers()
    def do_GET(self):
        p = self.path.split('?')[0]
        if p == '/config.js':
            body = DEMO_CFG if not a.live else open(os.path.join(ROOT, 'config.js'), 'rb').read() + b'\nwindow.BM_LOCAL = "live";\n'
            self.send_response(200); self.send_header('Content-Type', 'text/javascript; charset=utf-8')
            self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body); return
        if p == '/sw.js':   # no offline worker for the local copy: it would keep serving old files and the other mode's settings
            body = b"self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!=='bm-files')await caches.delete(k);await self.registration.unregister();})()));"
            self.send_response(200); self.send_header('Content-Type', 'text/javascript'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body); return
        if p in ('', '/'):
            self.path = '/index.html'
        return super().do_GET()
    def log_message(self, f, *x):
        if '404' in (f % x): sys.stderr.write('not found: ' + (f % x) + '\n')

socketserver.TCPServer.allow_reuse_address = os.name != 'nt'   # on Windows this would let two copies share one port
try:
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', a.port), H)
except OSError:
    sys.exit('Port %d is busy - try: python tools/local.py --port %d' % (a.port, a.port + 1))
print('BuildMitr is running on this computer:  http://localhost:%d' % a.port)
print('Mode: ' + ('LIVE - real company data, changes are real!' if a.live else 'DEMO - sample data, kept only in this browser'))
print('Press Ctrl+C to stop.')
try:
    srv.serve_forever()
except KeyboardInterrupt:
    print('\nStopped.')
