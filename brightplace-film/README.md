# brightplace v2 film build

Real cinematic footage (Mixkit, free licence) + brightplace's own app screen recordings (from their YouTube Shorts) in 3D phone/window mockups, glass fee tiles, a realistic cursor, per-letter text, flares and a full Mixkit sound design.

On the laptop (PowerShell, from this folder):

    node build.mjs "C:\Users\adity\OneDrive\Desktop\claude video editing\brightplace_caps"

Steps can be run one at a time: fetch, footage, ui, render, mix, encode.
uiclips.json holds which seconds of each Short are used (in, dur, crop) and where the cursor taps (seconds into the beat, x, y as 0-1 of the screen). Adjust it after looking at ui/<n>/ frames, then rerun `ui`, `render`, `mix`, `encode`.
Output: out/brightplace v2 16x9.mp4, out/brightplace v2 9x16.mp4, out/brightplace v2 storyboard.png
