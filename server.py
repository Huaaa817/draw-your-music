import json
import math
from pathlib import Path
from aiohttp import web, WSMsgType
from pythonosc.udp_client import SimpleUDPClient

ROOT = Path(__file__).resolve().parent / 'web'
osc = SimpleUDPClient('127.0.0.1', 9000)
PHASES = {'down', 'move', 'up', 'cancel', 'finish', 'resume', 'clear'}

async def index(request):
    return web.FileResponse(ROOT / 'index.html')

async def websocket(request):
    ws = web.WebSocketResponse(heartbeat=5, max_msg_size=4096)
    await ws.prepare(request)
    print('Drawing client connected:', request.remote, flush=True)
    try:
        async for msg in ws:
            if msg.type != WSMsgType.TEXT:
                continue
            try:
                d = json.loads(msg.data)
                phase = d['phase']
                if phase not in PHASES:
                    continue
                values = [float(d[k]) for k in ('x', 'y', 'pressure', 'speed')]
                if not all(math.isfinite(v) for v in values):
                    continue
                values = [max(0., min(1., v)) for v in values[:3]] + [max(0., values[3])]
                brush = d.get('brush', 'galaxy')
                if brush not in ('galaxy', 'watercolor'):
                    continue
                if phase in ('finish', 'resume', 'clear', 'cancel'):
                    for address in ('/draw', '/wash'):
                        osc.send_message(address, [phase, *values])
                else:
                    osc.send_message('/wash' if brush == 'watercolor' else '/draw', [phase, *values])
            except (ValueError, TypeError, KeyError):
                continue
    finally:
        osc.send_message('/draw', ['cancel', 0., 0., 0., 0.])
        osc.send_message('/wash', ['cancel', 0., 0., 0., 0.])
        print('Drawing client disconnected:', request.remote, flush=True)
    return ws

app = web.Application()
app.router.add_get('/', index)
app.router.add_get('/ws', websocket)
app.router.add_static('/', ROOT)
if __name__ == '__main__':
    print('Open http://localhost:8080 or http://<computer LAN IP>:8080 on iPad')
    web.run_app(app, host='0.0.0.0', port=8080)
