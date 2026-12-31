# Adding a pose or session

## Add a pose

1. **Describe it** in `POSES` in `coach.js`:

```js
camel: {
  name: 'Camel', sk: 'Ustrasana', kind: 'hold', def: 15, pos: 'floor', focus: ['Back & belly'],
  how: 'Kneel with your hips over your knees and your hands on your lower back. Lift your chest and lean back gently.'
}
```

   - `kind`: `hold` (seconds) or `reps` (count). `def` is the default target.
   - `pos`: `floor` or `stand`. It decides the phone placement advice.
   - `focus`: one or more of the focus areas used by the library filters.
   - `sided: true` runs the pose once per side; add `how2` for the switch cue.

2. **Draw it** in `FIGS` in `figures.js`, with the same id. A figure is two sets of joints in a 200 x 140 box: `a` (start) and `b` (the pose).

3. **Track it (optional).** Without a `ready` test the pose is timed. To track it, add:
   - `ready(f)` and `setupCue`: when to begin, and what to say until then
   - for holds: `inPose(f)` and `fix(f)`
   - for reps: `signal(f)`, `minRange`, `pace`, `cueA`, `cueB`

   Keep rules forgiving. A beginner in roughly the right shape should pass.

## Add a session

Add an entry to `TEMPLATES` in `coach.js`:

```js
{ id: 'mysession', name: 'My session', focus: 'Full body', level: 'Beginner', cover: 'reach',
  desc: 'One line on who it is for.',
  items: [['reach', 20], ['fold', 20], ['breath', 30]] }
```

## Before you open a pull request

- Run `node --test test/*.test.mjs` (Node 22 or newer). It plays every template to the end.
- Check a phone-sized window in portrait and landscape.
- Say in the pull request how you tested, and on what device.
