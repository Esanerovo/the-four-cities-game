# Tega eight-direction walking reference

Created 2026-10-15 from the existing original Tega directional atlas. No original artwork was altered and no new poses are implied.

- tega-walk-eight-directions.gif — offline looping animation, 12 frames × 40ms = 480ms, all eight directions simultaneously.
- tega-walk-eight-directions.png — static first frame.
- Interactive controls: public/tega-walk-360.html, served at /tega-walk-360.html.

Capture: `node scripts/capture-tega-walk.mjs` against local preview 4174. Encode unchanged browser frames with `scripts/encode-motion-gif.py` using the bundled Python/Pillow runtime. The browser renders current two-contact character frames at the game's walking cadence; ground guides move beneath the stationary reference figures. Directions cover front, front-right, right, back-right, back, back-left, left and front-left. This is discrete 2D directional animation, not a continuous 3D character orbit or newly authored full gait cycle.
