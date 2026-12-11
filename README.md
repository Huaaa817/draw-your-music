# Draw Your Music

An interactive drawing-based musical instrument for iPad and Apple Pencil. Galaxy Ink generates a pentatonic melody and a sustained C/G drone; Watercolor produces a soft three-note harmonic background. All audio is synthesized in Pure Data in real time.

## Setup (Windows)

1. Install Python 3 and Pure Data or PlugData. Download or clone the complete repository.
2. Open PowerShell in the repository root (where `server.py` is located).
3. Install dependencies once:

   ```powershell
   python -m pip install -r requirements.txt
   ```

4. Start the server and leave the terminal open:

   ```powershell
   python server.py
   ```

5. Connect the computer and iPad to the same trusted Wi-Fi network. In a second PowerShell window run `ipconfig`. Find the IPv4 Address under the active Wireless LAN adapter Wi-Fi.
6. On the iPad open Safari and go to `http://YOUR-PC-IP:8080`, replacing the IP with the actual IPv4 address. For example, `http://192.168.1.105:8080`. On the computer, use `http://localhost:8080` to test with a mouse.
7. Open **`pd/ambient.pd`** in Pure Data or PlugData and enable DSP. Start with low system volume. Keep all `dym-*.pd` files together in the `pd` folder; the main patch loads them automatically.
8. Select a brush on the web page and draw. Lift the pencil to release the sound. Finish pauses drawing without clearing the artwork; Resume allows drawing again. Clear clears the canvas. Use the STOP bang on the main Pd patch if sound remains unexpectedly.
9. Stop the Python server with Ctrl+C when finished.

## Patch organization

Open only `pd/ambient.pd`. Double-click a module to inspect it. The independent Pd abstractions are grouped by responsibility:

| File | Responsibility |
|---|---|
| `ambient.pd` | Main patch, setup instructions, STOP and stereo audio output |
| `dym-osc-input.pd` | Receive and decode OSC; route /draw and /wash |
| `dym-galaxy.pd` | Galaxy Ink module; coordinates all seven functions below |
| `dym-stroke-events.pd` | Stroke lifecycle, default gesture values, reset and start/stop |
| `dym-gesture-mapping.pd` | X/Y/pressure/speed mappings and smoothing |
| `dym-melody-clock.pd` | Adaptive metro and eight-step C major pentatonic motif |
| `dym-direction-trigger.pd` | Vertical direction detection and 80 ms retrigger guard |
| `dym-melody-synth.pd` | Sine oscillators, second harmonic, 5 Hz vibrato, pitch glide and note envelope |
| `dym-harmonic-drone.pd` | C3/G3 drone with independent 3.5 s release |
| `dym-galaxy-mix.pd` | Melody gate, panning and 280/430 ms stereo delay |
| `dym-watercolor.pd` | Watercolor module; coordinates four functions below |
| `dym-wash-events.pd` | Watercolor stroke events |
| `dym-wash-harmony.pd` | Three-note chord selection and filtering |
| `dym-wash-shaping.pd` | Pressure, stereo pan, 850 ms attack and 6.5 s release |
| `dym-wash-reverb.pd` | Stereo reverb and master mute |
| `dym-stereo-output.pd` | Mix both brushes and apply final gain |

The browser sends gesture data through WebSocket on port 8080 to Python, which sends OSC over UDP to 127.0.0.1:9000. OSC addresses: `/draw` (Galaxy Ink) and `/wash` (Watercolor). Arguments: event symbol, x, y, pressure, speed. X/Y and pressure are normalized to 0–1; Y increases downward. Speed is calculated in CSS pixels per second.

## Playing the instrument

- X changes stereo position; Y selects melody range or the watercolor chord at pen-down.
- Pressure affects sound amplitude and stroke width. A pressure-capable Apple Pencil is required for true pressure input; a mouse can test the interface.
- Galaxy speed controls note intervals (90–650 ms); vertical reversals can retrigger the clock after the 80 ms guard. A stationary held pencil continues the clock at its last interval.
- Galaxy drone and Watercolor harmony can overlap with later strokes as they release. The brushes are not permanent audio loops.
- Headphones are recommended for hearing stereo movement. Artwork is kept in browser memory until Clear or page reload.

## Record a stereo WAV

Enable DSP in the main patch. Click START_REC, choose a destination and enter a new filename ending in .wav. Recording begins after the save dialog is confirmed. Perform normally, wait for the final sound to fade, and click STOP_REC to finalize the file before closing Pd or starting another recording. Both brushes and their stereo effects are captured directly after the final mixer with the built-in writesf~ 2 object; no microphone or additional software is required. For a video demo, record the iPad screen separately and align the WAV to the first visible stroke in a video editor.

## Troubleshooting

If the iPad cannot open the page, check the computer's active Wi-Fi IPv4 address, confirm both devices are on the same trusted network, and check that Windows Firewall allows Python on that private network. Some campus/guest networks block device-to-device connections. Do not expose the development server to the public internet.

If there is no audio, confirm DSP, the stereo output device, and system volume. Use only one drawing client at a time. For communication-only debugging, open `pd/receiver.pd` **instead of** ambient.pd, never both simultaneously because they bind the same UDP port 9000. `gesture-rhythm.pd` is retained as an earlier reference and is not required by the main patch.

After updating the repository, reopen the main patch and refresh the browser. The modular refactor preserves the original DSP objects and parameter settings; local Pd runtime and listening verification are still recommended.
