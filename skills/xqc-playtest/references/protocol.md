# Replay a game you already have

The portable part is a small plan and its observations. Use Node.js 20+ for the command line. No npm packages or network access are needed. Examples here assume `playtest.cjs` and `replay.js` from `scripts/` sit next to your trusted game adapter. They also work by absolute path. Commands never load a script named by a data file.

## Connect the real rules

Write a local CommonJS adapter. The example below delegates to an existing game module. Replace the imports with the real implementation. A state may be mutated in place or returned from `step`. Use synchronous ES code in `.cjs` if your package defaults to ESM.

~~~js
const world = require('./my-game.cjs')
module.exports = {
  id: 'keep',
  reset(params, seed) { return world.start({seed, ...params}) },
  step(state, actions, turn) {
    for (const [, verb, value] of actions) world.command(state, verb, value)
    world.resolve(state, turn)
  },
  observe(state) { return {hp: state.player.hp, won: state.result === 'win'} }
}
~~~

Return a fresh world every time. Map tested parameters to real knobs and reject unknown ones. Preserve the actual time scale, including the original tick duration. Use a deterministic update method rather than browser time. `observe` returns a flat object of 1–48 finite numbers, booleans or short single-line strings. Avoid timestamps, frame deltas from a renderer, personal data and unstable object IDs. Use fixed units and round derived physics quantities at a justified precision. Observations are checked after actions and simulation on every step. Keep finished states stable through the remaining steps.

## Specify an outcome

~~~json
{
  "format": "lappatch-suite/1",
  "game": "keep",
  "clock": {"unit": "turn"},
  "base": {"block": 2},
  "trial": {"block": 3},
  "grid": {"block": [1,2,3,4]},
  "cases": [{
    "id": "brace", "seed": 42, "steps": 2, "source": "scripted",
    "events": [[1,"guard"],[2,"play",{"card":"flame","target":2}]],
    "checks": [
      {"id":"survive","at":1,"metric":"hp","op":"gte","value":1},
      {"id":"clear","at":2,"metric":"won","op":"eq","value":true}
    ]
  }]
}
~~~

- Use `frame` or `tick` with an integer `hz` between 1 and 1,000, or `turn` or `move` without a rate. The bridge calls one logical step per index. It does not change the engine clock.
- Each case has a unique ID, integer seed 0–2147483647 and positive length. `source` is `scripted`, `recorded` or `generated`. `role` defaults to `tune`. Use `verify` for cases withheld from ranking.
- Events are ordered `[oneBasedStep, action, optionalValue]`. Same-step order is preserved. A value may be one scalar, up to 16 scalars in a flat object or a nonempty array of up to 16 scalars. For held actions record down and up. Steps with no action still advance the game.
- Rule IDs are unique per case. `eq` uses exact types. `gte` and `lte` compare numbers. `near` takes a numeric `value` and a nonnegative absolute `tolerance`. Both endpoints count using the shortest round-trip decimals of the parsed JS numbers. For example, 0.8 is within 0.7 ± 0.1, while 0.8000000000000002 is outside. Zero tolerance requires equality. An absent metric, type mismatch or replay drift invalidates the run. Include costs or safety bounds as checks. Changes inside a passing bound do not count as a regression.
- IDs are 1–64 ASCII letters, digits, dot, dash or underscore, first character alphanumeric. Avoid `prototype` and `constructor`. Strings are single-line up to 100 characters. Numeric knobs are finite, with identical names in base and trial. For pure code comparisons use empty objects for all three of base, trial and grid. Grid entries enumerate allowed values, not a continuous interval.
- Limits per suite are 64 cases, 12,000 steps per case, 24,000 steps total, 4,096 events and 128 checks per case, 1,024 checks overall. Plans allow 512 grid points and 120,000 total steps per pass including base and trial. Files are capped at 32 MiB. Narrow large plans or split long scenarios into independent fixtures. Larger metric maps can hit the file limit first.

## Record an action

To put these checks and controls inside your development build, see [the optional browser panel](panel.md).

Use the game's own action dispatcher. The helper never attaches a global listener. Keep consent, privacy and a reset path in the UI.

~~~js
const R = require('./replay.js')
const tape = R.recorder('my-route', 42)
tape.push(1, 'guard')
tape.push(2, 'play', {card:'flame', target:2})
const captured = tape.finish(2, [
  {id:'survive', at:1, metric:'hp', op:'gte', value:1}
])
// Append captured to a suite with the same game ID, clock and reset logic.
~~~

These are example calls. Label scripted tests as scripted. In a browser load `replay.js` with a normal script tag and use `Playtest.recorder`. The web examples use `Playtest.run(game, suite, {search:true})`. For a real integration, read the named verbs in the engine and expose only the necessary outcomes.

## Reproduce and select

~~~sh
node playtest.cjs run suite.json ./adapter.cjs --save before.json
node playtest.cjs run suite.json ./adapter.cjs --before before.json --search --out report.json
node playtest.cjs run suite.json ./adapter.cjs --before before.json --set block=3 --strict
node playtest.cjs run suite.json ./adapter.cjs --markdown
~~~

- A generated project's `--use-defaults` reads the current numerical settings from `adapter.defaults` or `adapter.suite.trial`. It also checks that `reset({}, seed)` really produces the same observations twice. Use this after editing startup settings. Supply no `--set` or `--lock` with that option. A missing declaration or a mismatch is an error.
- An earlier raw run freezes its **base**, even when its trial passed more checks. Set the new baseline to the accepted trial before capturing a fresh comparison. The workshop's project ZIP includes `baseline.json` for the next edit and `suite.json` for the original comparison. Follow `PLAYTEST.md`.
- `--set` and a suite's trial inject settings for tests. Changing those numbers does not change what players get at launch. For JS adapters where `reset({}, seed)` uses real startup defaults, add `--check-defaults` to `run`. The tool replays those defaults twice and compares observations to the explicit trial. A mismatch exits 2. Check the actual startup UI too.
- `--save` stores raw runs including original actions and two observations per step. `--before` reuses the first run's **base** from earlier code. Set `base` to the accepted settings before recording. The game, clock, base, seeds, actions and checks must still match. Without this file both versions run on the current implementation. `--out` on run or score emits a compact JSON report, `--json` prints it. Existing files are never replaced.
- Repeat `--set name=value` to test a concrete numeric trial. `--lock name` pins the trial and all grid points to the base value. It cannot also be set. Unlisted dimensions keep trial values. The ranker first excludes every point that loses a previously passing tuning check. It maximizes passes, then minimizes the number of changes and the sum of absolute changes divided by each knob's span over base, trial and grid. Further ties retain grid order with sorted axis names. No safe result is a valid outcome. The winner is checked on verification cases without reranking. Reject it if protected behavior regressed. Repeatedly choosing by the verification set makes it unsuitable as fresh evidence.
- `--strict` exits 1 on a new loss even if total passes increased. `--require-all` exits 1 on any miss or skipped sweep point. Both test the **trial**, never the suggestion. Success is 0. Invalid data, drift or a command error exits 2. A search never patches source files. Retest the chosen settings explicitly before applying a change.
- `node playtest.cjs reduce suite.json ./adapter.cjs --out repro.json` tries deleting groups of events while preserving the first newly failing rule, its original tick and its baseline pass. It uses two current-code settings, keeps the seed and returns a derived case. Not for frozen cross-version evidence. This bounded search can leave redundant events. Recheck the original full suite afterwards.
- Extend inputs with [timing and seed tests](coverage.md). Use [HTML reports](report.md) to review traces locally.
- Use `--save runs.json` to inspect a run in the local workshop. A report contains selected metric values and IDs. A raw file also contains inputs. Review both before sharing. Never post or execute an unknown adapter automatically.
