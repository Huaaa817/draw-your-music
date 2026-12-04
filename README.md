# Draw Your Music — checkpoint 3 prototype

A freehand iPad drawing canvas that retains strokes and streams gesture data to Pure Data. An experimental ambient melodic instrument is included.

## Run on Windows

1. In the project directory run `python -m pip install -r requirements.txt`.
2. Open `pd/ambient.pd` in PlugData or Pd Vanilla and enable DSP. Start with low system volume. For communication-only debugging, use `pd/receiver.pd` instead, never both at once (UDP port 9000).
3. Run `python server.py`.
4. Open http://localhost:8080 on the computer or http://YOUR-PC-IP:8080 on the iPad (same network; use ipconfig to find the Wi-Fi IPv4 address). Refresh the page after updating.
5. Draw, vary pressure, lift the pencil, and press Finish. Listen for the melody, pressure-dependent amplitude, stereo position and natural release. In the receiver-only patch, check the number boxes and console.
6. Stop the server with Ctrl+C. Use a trusted network only; do not expose this development server to the public internet.

## Protocol

Browser -> WebSocket /ws on port 8080 -> Python -> OSC UDP 127.0.0.1:9000 -> Pd.

OSC address: /draw. Arguments: event (symbol), x, y, pressure, speed (four floats). Events: down, move, up, cancel, finish, resume, clear. x/y/pressure are normalized 0–1; y increases downward. Speed is CSS pixels per second. Clear, Finish, and disconnected clients send termination events. Use one drawing client at a time.

The canvas retains strokes in memory until Clear or page reload. Finish preserves the artwork and pauses drawing. Resume permits further drawing. A mouse can test data flow but not true pencil pressure. Apple Pencil USB-C lacks pressure sensing.

The transport was confirmed on the user's iPad. The new audio patch still requires local Pd runtime and listening tests. A cancel message is sent on WebSocket disconnection, but UDP delivery is not guaranteed; use the STOP bang if necessary. A held stationary pencil intentionally continues playing.

## Ambient prototype

The vertical position selects an anchor in C major pentatonic, and an eight-step motif generates notes around it. Speed controls the native metro interval (90–650 ms). Significant vertical direction changes can restart the metro, subject to an 80 ms refractory window following a note; pressure controls gain; horizontal position controls dry stereo panning. A quiet C/G drone, 5 Hz vibrato, pitch glide, and two short stereo delay taps add atmosphere. Lifting the pencil, Clear, Finish, or STOP halts new notes and fades the dry signal over 350 ms, with a short remaining echo. Every new stroke restarts the motif. No new Python packages or DAW are needed.

The active rhythm logic is now inline in ambient.pd; gesture-rhythm.pd is retained for reference only. Vertical direction changes ignore individual changes below 0.0015 of canvas height. Use TEST_AUDIO with DSP enabled to test sound without the browser, NOTE to observe note triggers, and STOP to end the test before drawing. The fix has been checked structurally but still requires local audio testing.
