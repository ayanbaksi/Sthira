# Contributing to Sthira

Thanks for helping. Sthira is a small project with no build step, so getting started takes a minute.

## Run it

```
git clone https://github.com/sush0408/Sthira.git
cd Sthira
python3 -m http.server 8000
```

Open http://localhost:8000. The camera needs `localhost` or `https`.

## Where things are

- `coach.js`: the pose rules (`POSES`), the session library (`TEMPLATES`) and the session engine. It has no browser code, so you can test it under Node.
- `steady.js`: the Steady Sound: how still the body is, and the drone that follows it. Add `steady: true` to a hold pose in `POSES` to use it.
- `test/`: tests with simulated bodies. Run them with `node --test test/*.test.mjs` (Node 22 or newer).
- `hi.js`: Hindi text, keyed by the exact English sentence. If you change or add an English line, add its Hindi too; `test/hi.test.mjs` lists what is missing.
- `voice/`: a recorded clip for every sentence. If you change a spoken line, `test/voice.test.mjs` fails until the packs are rebuilt with `tools/voice/build.py`. If you can't run it, say so in the pull request and a maintainer will.
- `figures.js`: the stick figure for each pose, keyed by the same id as in `POSES`.
- `index.html`: the page, camera, drawing, voice and all UI.
- `sw.js`: the offline cache. The deploy stamps its `CACHE` name with the commit, so installed apps pick up each new version.

## The most useful help

1. **Test on a real body and report what you saw.** The angle thresholds were tuned in simulation. Tell us the pose, your device, where the phone was, and what the coach said or miscounted. Use the "Pose tracking problem" issue form.
2. **Tune a pose.** Each tracked pose has an `inPose` test (holds) or a `signal` (reps) built from joint angles in `features()`. Keep the rule forgiving: a beginner in roughly the right shape should pass.
3. **Add a pose.** Add an entry to `POSES` and a figure with the same id to `FIGS`. A pose without a `ready` test is timed, not tracked, which is fine for a first version.
4. **Add a session.** Add an entry to `TEMPLATES` as `[pose, target]` items.
5. **Voices and languages.** Spoken lines live in `coach.js`. Translations into Indian languages are welcome.

## Ground rules

- Write cues in plain words a beginner understands. One instruction per cue.
- Safety first: never cue a deeper stretch as the default, and keep "stop if it hurts" style guidance. Sthira is a practice guide, not medical advice.
- No tracking, analytics or uploads. Video must stay on the device.
- No frameworks or build tools. Plain HTML, CSS and JavaScript modules.
- Check your change in a phone-sized window, in portrait and landscape, and in voice-only mode.
- Deploys: every push to `main` runs the tests and publishes to the `gh-pages` branch, which serves the live site.

## Pull requests

Keep them small and say how you tested. By contributing you agree that your work is released under the MIT licence in `LICENSE`, and you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
