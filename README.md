# Draw Your Music — checkpoint 1

A freehand drawing canvas that captures Pointer Events and retains strokes until Clear is pressed. No audio or OSC yet. No third-party dependencies.

## Run on Windows

1. Install Python 3 if necessary. In this directory run `python server.py` (or `py server.py`).
2. Test on the computer at http://localhost:8080.
3. Run `ipconfig` and locate the IPv4 address of the Wi-Fi adapter. Connect iPad to the same network, then open `http://<IPv4 address>:8080` in Safari.
4. If Windows Firewall prompts, allow access on a trusted private network only. Campus Wi-Fi may isolate clients; use a trusted hotspot if needed. Stop server with Ctrl+C. Do not expose it to the public internet.
5. Draw several strokes, vary pencil pressure, lift and draw again, then press Finish. Check that the debug readout changes and the drawing remains. A mouse can test drawing but not real pressure. Apple Pencil USB-C lacks pressure sensing. Real iPad behavior must be tested locally.

Coordinates are normalized to 0–1 (y increases downward); speed is CSS pixels/second. Strokes are retained in memory, not after page reload. Finish freezes the canvas; Resume permits further drawing. The next checkpoint adds WebSocket/OSC transport at the `report()` function and sound generation in Pure Data.
