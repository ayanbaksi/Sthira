# How it works

Sthira is plain static files with no build step and no server.

| File | What it does |
|---|---|
| `index.html` | The page: library, builder, camera, drawing, voice and all UI |
| `coach.js` | Pose maths, the pose library (`POSES`), the session library (`TEMPLATES`) and the session engine (`Session`). No browser code, so it runs under Node. |
| `steady.js` | Steady Sound: measures stillness and plays the hum |
| `test/` | Engine tests with simulated bodies, run on every pull request |
| `figures.js` | The reference stick figure for each pose |
| `sw.js`, `manifest.webmanifest`, `icons/` | The installable app shell and offline cache |
| `vendor/`, `model/` | MediaPipe Pose Landmarker (Apache 2.0) |

## From camera to coaching

1. **Pose tracking.** MediaPipe returns 33 body landmarks per video frame, on the device.
2. **Features.** `features()` turns landmarks into a few numbers: knee, hip and elbow angles, torso tilt, how high the head and wrists are, stance width, and whether the whole body is in frame.
3. **Rules.** Each tracked pose is one of two kinds:
   - `hold`: an `inPose(f)` test and a spoken `fix(f)` for when it fails. The timer runs only while the test passes.
   - `reps`: a `signal(f)` that swings (hip angle in bridge, head height in cat-cow). An oscillation counter learns the low and high from what it sees, so there are no fixed thresholds.
4. **Session engine.** `Session.tick(now, features)` moves through camera check, explanation, setup, the pose and a short rest. It speaks through a `say` callback and exposes a `view` for the page to draw.
5. **Fallbacks.** A pose without a `ready` test is timed. A tracked pose the camera cannot confirm within about 30 seconds switches to timing, so a session never gets stuck.

## Deploys

Every push to `main` runs the tests, stamps the offline cache with the commit and publishes to the `gh-pages` branch, which serves the live site.

## Privacy

Video frames never leave the page. There are no accounts or analytics. Saved sessions, settings and the practice log live in the browser's local storage on that device. Google Drive backup is optional and goes straight from the browser to the person's own Drive.
