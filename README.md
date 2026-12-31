# Sthira

Sthira (Sanskrit for "steady") is a beginner yoga coach that runs in the browser. It watches your pose through the camera, counts reps and holds, and corrects you by voice.

**Try it:** https://sush0408.github.io/Sthira/

**Title sponsor:** [Moveboard](https://moveboard.in) · **Built by** [Wityliti](https://wityliti.io)

- No server and no account. Pose tracking runs on your device, and video never leaves it.
- Works in Chrome and Safari on phone, iPad and laptop.
- A session library of 10 templates, filtered by focus: full body, back and belly, core and strength, hips and legs, balance, shoulders and neck, calm. Each can run short, normal or long.
- A builder for your own sessions: pick from 22 poses, set reps or seconds, reorder, save.
- Voice settings: choose the most natural voice on your device, the speed, and how often poses are explained.
- Before each pose, a full-screen explanation with a moving figure shows how to do it. "Start now" skips it.
- A small moving reference figure on the camera screen shows each pose. Tap it to enlarge.
- A camera check at the start tells you aloud how to move the phone or mat until it sees you head to feet.
- Steady Sound: in tree, warrior two, chair and plank, a soft hum drifts out of tune when you wobble and settles as you become still, so you can hear your balance without looking. Turn it off in settings.
- If it can't see a pose clearly, it times that step instead of getting stuck. A voice-only mode works with no camera.

## Install as an app

Sthira is a PWA. Open the link above on your phone, then:

- Android (Chrome): tap **Install** on the home page, or menu > Add to Home screen.
- iPhone and iPad (Safari): Share > Add to Home Screen.

It then opens full screen and works offline after the first load.

## Status

Early. The pose rules were tested with simulated poses, not yet with many real people, so the angle thresholds are first guesses. Expect miscounts, and please open an issue with what you saw.

This is a practice guide, not a teacher and not medical advice. Move gently and stop if anything hurts.

## Setup

1. Lay the mat with its long side facing the phone, 2 to 3 metres away.
2. Floor routine: phone low and turned sideways. Standing routine: phone upright at waist height.
3. Keep the light in front of you, not behind.

## Run locally

It is plain static files with no build step. The camera needs `https` or `localhost`:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

Run the tests with `node --test test/*.test.mjs` (Node 22 or newer).

## How it works

- `index.html`: the page, camera, skeleton drawing and voice (the browser's speech synthesis).
- `figures.js`: the reference stick figure for each step, shown on the camera screen.
- `manifest.webmanifest`, `sw.js`, `icons/`: the installable app shell and offline cache.
- `coach.js`: joint-angle maths, the routines and the session engine. It has no DOM code, so it can be tested under Node.
- `steady.js`: the steadiness measure (sway of the shoulders and hips) and the Steady Sound drone. Add `steady: true` to a hold pose to use it.
- `vendor/` and `model/`: MediaPipe Pose Landmarker (see `NOTICE.md`).

`POSES` in `coach.js` holds every pose: `reps` poses give a signal that swings (such as hip angle in bridge), `hold` poses give an `inPose` test and a spoken `fix`. A pose without a `ready` test is timed instead of tracked. `TEMPLATES` lists the sessions as `[pose, target]` items. To add a pose, add an entry to `POSES` and a figure with the same id to `figures.js`.

## Native apps

Planned. `coach.js` has no browser code in it, so the same pose rules and session engine can drive a native shell. The likely first step is wrapping this web app with Capacitor for the Play Store and App Store, then moving the camera and pose tracking to the native MediaPipe SDKs if performance needs it.

## Contributing

Useful help: testing with real bodies and reporting where it miscounts, tuning thresholds, adding poses (surya namaskar is the obvious next one), and voices in Indian languages.

## Built by and sponsored by

<table>
  <tr>
    <td align="center" width="50%">
      <sub>TITLE SPONSOR</sub><br>
      <a href="https://moveboard.in"><b>Moveboard</b></a><br>
      Home wall bars for training at home. Moveboard backs Sthira so that anyone can practise for free.
    </td>
    <td align="center" width="50%">
      <sub>BUILT BY</sub><br>
      <a href="https://wityliti.io"><b>Wityliti</b></a><br>
      Sthira is designed, built and maintained by the team at Wityliti.
    </td>
  </tr>
</table>

Want to support Sthira too? Open an issue or get in touch through [Wityliti](https://wityliti.io).

## Licence

MIT for this project's code. MediaPipe files are Apache 2.0, see `NOTICE.md`.
