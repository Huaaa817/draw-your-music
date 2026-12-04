from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path

if __name__ == '__main__':
    root = Path(__file__).resolve().parent / 'web'
    server = ThreadingHTTPServer(('0.0.0.0', 8080), partial(SimpleHTTPRequestHandler, directory=str(root)))
    print('Open http://localhost:8080 or http://<computer LAN IP>:8080 on iPad')
    server.serve_forever()
