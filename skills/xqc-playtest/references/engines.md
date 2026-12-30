# Engines and headless runs

Keep gameplay in the original engine. The Node tool produces an explicit plan, the local runner collects observations, and the same scorer handles all languages. No model service is involved. Adapters are trusted project code. Never load an adapter path from an imported replay. Use a fresh directory and fresh result names.

## Start one bridge

From the full skill directory choose one of these. The generated directory contains a small dash model, runner, settings and CLI. These are executable examples of a logic test. For a new game also build the actual playable project.

~~~sh
node scripts/playtest.cjs init DashPy --engine python
node scripts/playtest.cjs init DashGodot --engine godot
node scripts/playtest.cjs init DashCS --engine csharp
~~~

In the chosen folder run `node playtest.cjs plan suite.json --search --out plan.json`. Use the runner for that language. Then run the shared checks below.

### Python

~~~sh
python -B runner.py plan.json runs.json
~~~

Python 3.10+ with the standard library. In `game.py` delegate to the Python game simulation. Return a new state or mutate in place. Keep the action collection layer separate from rendering. For a Pygame project keep window creation outside module import.

### Godot 4

~~~sh
godot --headless --path . --script runner.gd -- plan.json runs.json
~~~

Use a Godot 4 executable available on your system. The example uses `SceneTree` and a statically loaded script. Use `game.gd` to delegate to the original model. Reset a fresh world and mutate it in `step`. Godot JSON numbers arrive as floats. Compare by numeric value and validate before converting an index. If the scene needs asynchronous signals or physics frames, adapt the runner to await the real boundary or use your scene test framework. Calling a synchronous helper alone cannot verify a renderer or Godot physics scheduling.

### C# and Unity

Include `LapPatchRunner.cs` and `DashGame.cs` in a project with Newtonsoft.Json. The C# code has a standalone entry method and an optional editor entry. In a .NET project call `LapPatch.DashGame.Capture("plan.json", "runs.json")`. For your own rules implement `IReplayModel` and pass a fresh model factory to `LapPatchRunner.Capture`. Prefer a test-only assembly.

In a Unity editor project that already has [Newtonsoft Json](https://docs.unity3d.com/Packages/com.unity.nuget.newtonsoft-json@3.2/manual/index.html), put the two scripts in an editor test assembly. Set `LAPPATCH_PLAN` and `LAPPATCH_RUNS` to absolute paths for the editor process. From a closed test project use the batch entry below.

~~~sh
Unity -batchmode -nographics -projectPath /path/to/test-project -executeMethod LapPatch.DashGame.RunEditor -quit
~~~

The Unity entry is provided for integration. The C# model is tested independently on .NET. For scene input, animations or real physics, use a Play Mode test in the project and collect observations on the authoritative tick. An editor call to the sample cannot validate a Unity build.

## Score and reproduce

Search is planned **before** engine execution. Use the original plan to score the results.

~~~sh
node playtest.cjs score plan.json runs.json --out report.json
node playtest.cjs score plan.json runs.json --strict
~~~

Expect one gain in reach, one lost reserve and a gain on the verification case. The strict run correctly exits 1. Search proposes cooldown 3, cost 3. Verify it by making `node playtest.cjs plan suite.json --set cooldown=3 --set cost=3 --out tuned.json`. Rerun the same bridge with `tuned.json` and `tuned-runs.json`, then use `node playtest.cjs score tuned.json tuned-runs.json --before runs.json --require-all`. This should pass all three checks. For an actual code change, save the old runs **before** editing.

## Other engines

Use [the protocol](protocol.md) and the following data flow. Keep the exact plan object, array order and numeric values. The plan includes suite, search flag, locked names and an ordered parameter list starting with base and trial. Do not deduplicate identical settings. For each setting:

1. For each case, create a new world from the declared seed. Process events at steps 1 through `steps`. Export the selected metric object after each step. Reset again and execute the same case a second time independently.
2. Add `{"id":"case-id","frames":[...],"repeat":[...]}` to that setting's traces. Keep every step including empty input. Do not copy the first pass to fill the second.
3. Append `{"params":{...},"traces":[...]}` to the runs list in plan order. Save `{"format":"lappatch-runs/1","plan":{...},"runs":[...]}` as UTF-8. Missing or inconsistent results are rejected. A matching file shows agreement of reported observations only. It cannot prove that an external runner really exercised a game.
4. Score using the original plan. If the game cannot replay identically, investigate the first divergent observation. For randomness beyond your control compare repeated distributions in host tests and describe the uncertainty.

For command syntax see the [Godot CLI](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html) and [Unity editor commands](https://docs.unity3d.com/Manual/EditorCommandLineArguments.html).
