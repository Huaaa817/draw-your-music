# Draw Your Music — checkpoint 2

A freehand iPad drawing canvas that retains strokes and streams gesture data to Pure Data. Audio generation is not implemented yet.

## Run on Windows

1. In the project directory run `python -m pip install -r requirements.txt`.
2. Open `pd/receiver.pd` in PlugData or Pd Vanilla. Open the console. Only one receiver should listen on UDP port 9000.
3. Run `python server.py`.
4. Open http://localhost:8080 on the computer or http://YOUR-PC-IP:8080 on the iPad (same network; use ipconfig to find the Wi-Fi IPv4 address). Refresh the page after updating.
5. Draw, vary pressure, lift the pencil, and press Finish. Verify the receiver's number boxes and console update immediately.
6. Stop the server with Ctrl+C. Use a trusted network only; do not expose this development server to the public internet.

## Protocol

Browser -> WebSocket /ws on port 8080 -> Python -> OSC UDP 127.0.0.1:9000 -> Pd.

OSC address: /draw. Arguments: event (symbol), x, y, pressure, speed (four floats). Events: down, move, up, cancel, finish, resume, clear. x/y/pressure are normalized 0–1; y increases downward. Speed is CSS pixels per second. Clear, Finish, and disconnected clients send termination events. Use one drawing client at a time.

The canvas retains strokes in memory until Clear or page reload. Finish preserves the artwork and pauses drawing. Resume permits further drawing. A mouse can test data flow but not true pencil pressure. Apple Pencil USB-C lacks pressure sensing.

Real iPad-to-Pd testing is required. Future audio patches should handle termination events and include a timeout/fail-safe for lost connections.
