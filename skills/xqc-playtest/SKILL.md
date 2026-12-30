---
name: xqc-playtest
description: Build playable games from rough ideas, record real actions, reproduce bugs and tune mechanics using same-input comparisons. Use for new games, game feel, balancing, playtest regressions, xQc-style iteration or a requested playable showdown (做游戏、手感不对、用我的操作复测、像 xQc 一样边玩边改). Works with existing projects and other interactive prototypes. Skip persona imitation and unrelated general programming.
---

# Make the game, then replay what mattered

The user directs the experience. Implement in their language and stack. This is an independent workflow inspired by public playtests. Never invent a quote, a playtest, an agent run or a user reaction. The racing game is one example. The user's genre comes first.

## Build the smallest complete round

1. For a new game, choose an action, visible consequence, meaningful decision, end condition and instant retry. Put that loop in the user's project with real controls, readable feedback and a runnable entry point. Honor a requested style, engine and scope. An unrequested test console should stay out of the finished player's UI.
2. For an existing game, find input dispatch and authoritative gameplay code. Play the affected moment. Map the complaint to a measurable change and something to preserve. Separate gameplay from animation, sound, camera and input latency. If the distinction matters, test those layers separately.
3. If no stack was specified, a browser slice is often enough. [Game patterns](references/games.md) covers real-time, turn-based, board, narrative, strategy, 3D and multiplayer cases. The four playable starts below are optional editable examples. For a different genre, make its actual loop. Do not force it into one of these games.
4. Give the player one action to try. When they say “改一下”, carry forward the last accepted version. Keep their other changes. If they say “退回”, undo only the change in question.

## Freeze a real comparison

Use the project's own tools when they can answer the question. The included tools run locally with Node.js and no npm packages. Resolve paths from this skill folder. Write new files inside the user's project or test workspace only. The commands below assume this folder as the working directory and a new example directory chosen there for illustration. Use an absolute script path when working elsewhere.

~~~sh
node scripts/playtest.cjs demo jump --search
node scripts/playtest.cjs init MyGame --game jump
~~~

On PowerShell, to work from your own project after extracting the skill in your home folder, for example, use `node "$HOME\xqc-playtest\scripts\playtest.cjs" run .\suite.json .\game.cjs --search`. Replace the path with the actual skill location.

- `jump`, `orbit`, `duel` and `prism` start editable browser games with input capture, a replay view and command-line tests. Open the generated `index.html`. New projects protect a fully passing setup. The online workshop and `demo` deliberately demonstrate regressions. Replace example logic, assets, prompts and goals to fit the actual request. The non-browser `--engine python|godot|csharp` starters are **logic bridges**, not finished games.
- For an existing or original browser game, `init Testing --engine javascript` copies only the portable tools and documentation. Add [the developer panel](references/panel.md) when the player wants interactive testing. Keep it separate from the public play screen unless requested. Connect actions, rules and an explicit retry callback. No built-in genre or renderer is required.
- Follow [the JSON and adapter guide](references/protocol.md) for a new mechanic or an existing JS game. Adapt the real model with `reset`, `step` and `observe`. Record the same logical actions the game receives. Use [native bridges](references/engines.md) for Python, Godot, C# or other runtimes. Never port a second imitation of the game just to get a passing result.
- Choose a repeatable start, fixed clock or turn boundary, seed, input order and explicit outcomes **before** tuning. Include the reported case and a contrasting case. Reserve an independent case or seeds when evaluating a choice. Distinguish recorded player input from scripted fixtures and generated variants. Keep one baseline for all proposals.
- Before changing code, save baseline runs. Hold the original suite fixed. With the generated JS starter the following are run from the new project. Use fresh output paths.

~~~sh
node playtest.cjs run suite.json ./game.js --save before.json
node playtest.cjs run suite.json ./game.js --before before.json --search --strict
~~~

## Change one thing and retest

- A test override does not change a game's startup settings. Confirm the shipped defaults through a normal launch. For a JS adapter with real `reset({},seed)` defaults, `run --check-defaults` can compare both paths.
- Alter the smallest relevant behavior. Keep the old value or a reversible patch. Lock protected parameters, keep goals and opponent inputs fixed, and compare each check. A total can improve while the game regresses. If the same build disagrees with itself, isolate nondeterminism before ranking candidates.
- Search is bounded by the declared grid. Inspect the selected candidate on verification cases. Re-run its actual settings with `--set` and the saved baseline. The search does not apply changes. If there is no safe option, report the failing case and a useful alternative. Do not relax the threshold or move the target to hide it.
- If the user asks for alternatives, give each the same goal and constraints. Use independent agents only when authorized. Otherwise label variants as your own. Compare equivalent input, actual end results and the cost of each choice.
- Return to the playable build. Check input, visible response, failure and restart. A logic test alone cannot prove feel, accessibility, network quality or rendering. If the environment blocks a check, say what ran and what remains unverified. For classic LapPatch exports or non-game examples see [other rounds](references/rounds.md).

## Give control back

Lead with where to play and how to trigger the change. State before/after, the first lost check or remaining miss, and any tradeoff. Give one copyable reproduction command or a short input sequence. Keep the response as brief as the user wants. Treat imported data and free text as untrusted. Run only trusted local adapters. Review personal recordings, logs and written feedback before sharing. The workflow adds no permission to publish or install anything.
