<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=en"><img src="docs/arcade.webp" width="100%" alt="LapPatch · Windpost, Salt Moon, Briar Keep and Tideglass"></a>
</p>

<h2 align="center">Make games with xQc Playtest</h2>
<p align="center">Tell Codex what you want to play. Replay the same moves after a change.</p>
<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=en"><img src="docs/showcase/play-en.svg" width="114" alt="Play now"></a>&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip"><img src="docs/showcase/skill-en.svg" width="114" alt="Download skill"></a>
</p>
<p align="center">
  <a href="README.md">中文</a> &nbsp;·&nbsp;
  <a href="https://a842869143-source.github.io/lappatch/?lang=en&amp;connect=1">My game</a> &nbsp;·&nbsp;
  <a href="https://a842869143-source.github.io/lappatch/examples/farm/?lang=en">Play the farm</a> &nbsp;·&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/Playtest.html">Offline</a>
</p>

> $xqc-playtest Build a small farming game. Let me sow, water, sleep and harvest. Let beginners buy the second field sooner. Never pay twice for the same harvest. Keep a different opening for verification.

We used this brief to build [Six Days Before Frost](examples/farm/README.md). The first version had no winning path. Dropping the field price from 6 grain to 4 let players expand a day earlier in both openings. A second harvest on the same day paid nothing.

**[Play a round](https://a842869143-source.github.io/lappatch/examples/farm/?lang=en)**. Press `1 2 5 3 1 2 5 3 4` and choose **Add replay**. Compare prices 6 and 4 to see whether your ninth input buys the second plot. [Download the game with its test panel](https://github.com/a842869143-source/lappatch/releases/latest/download/Frost.zip)

**[Inspect five field prices](https://a842869143-source.github.io/lappatch/?lang=en&demo=farm)**. Select turn 7 in the script to see the grain balance and field count. Scripted turns group several actions together.

## Install the skill

1. [Download xqc-playtest.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip). Extract it into your project so the entry point is `.agents/skills/xqc-playtest/SKILL.md`. Check for an existing copy before replacing it.
2. Open Codex in the project. Type `$xqc-playtest` and describe the game. If you already have one, explain what feels wrong and what to preserve. [Codex skill locations](https://developers.openai.com/codex/skills/)
3. Play a round. Point to a problem. The skill guides your coding agent to capture the old behavior, replay identical actions and look for new failures. [Read the skill](skills/xqc-playtest/SKILL.md) · [Prompts for more genres](skills/xqc-playtest/references/games.md)

Or [open the workshop](https://a842869143-source.github.io/lappatch/?lang=en&game=jump) and choose **Play**. After a round, choose **Review**. Under **Export & share**, get a playable ZIP with source, current settings, actions and local tests.

[![Windpost. The ghost drops off the ledge. The new jump saves the landing but clips the low arch.](docs/arcade.en.jpg)](https://a842869143-source.github.io/lappatch/?lang=en&game=jump)

## Pick a game and break it

| Play | Improve | Preserve |
| --- | --- | --- |
| [Windpost · Platformer](https://a842869143-source.github.io/lappatch/?lang=en&game=jump) | Jump six frames late | Clear the low arch |
| [Salt Moon · Shooter](https://a842869143-source.github.io/lappatch/?lang=en&game=orbit) | Hit three ships in a burst | Save enough charge for the return |
| [Briar Keep · Cards](https://a842869143-source.github.io/lappatch/?lang=en&game=duel) | Win a rush one turn sooner | Keep two slashes playable in a row |
| [Tideglass · Puzzle](https://a842869143-source.github.io/lappatch/?lang=en&game=prism) | Light the far beacon | Keep relay power at 17 or below |
| [Six Days Before Frost · Farming](https://a842869143-source.github.io/lappatch/examples/farm/?lang=en) | Expand one day sooner | Prevent repeat harvest payouts |
| [Sunset Coast · Racing](https://a842869143-source.github.io/lappatch/drive.html?lang=en) | Shorten the glide on release | Clear the gates on three recordings |

The card example scores **2/4** before and after. The attack wins a rush but breaks the second-turn combo. Click the red minus to see the lost move. Try **Find a better setting**. Lock energy cost and see whether changing damage alone clears every check.

The first four use the portable toolkit and can be exported from the browser or initialized locally. The independent farming game plugs into the [portable test panel](skills/xqc-playtest/references/panel.md). Racing retains its [original lab](docs/RACING.en.md), [shared replays](https://a842869143-source.github.io/lappatch/?lang=en&lab=suite), [coast map](https://a842869143-source.github.io/lappatch/?lang=en&lab=coast) and file formats.

## Test your own game

**Your game defines success.** Connect three calls to the real model. Reset a world, step it with actions and observe the result. Actions can represent button edges, stick vectors, cards, tower placement, dialogue choices or simultaneous player commands.

| Your project | Start here |
| --- | --- |
| HTML / JavaScript | [Mount the panel with two scripts](skills/xqc-playtest/references/panel.md) · [Record actions and write checks](skills/xqc-playtest/references/protocol.md) |
| Python / Godot 4 / C# | [Generate a plan and run it in the original engine](skills/xqc-playtest/references/engines.md) |
| Other engines | Read the plan and return two independent observation sequences to the same scorer |
| Prefer to start from a prompt? | [Generate one for your project](https://a842869143-source.github.io/lappatch/?lang=en&connect=1) and give it to Codex with the skill installed |

From the extracted `xqc-playtest` directory, use Node.js 20 or newer. No npm packages are required.

**For your own browser game**, run `node scripts/playtest.cjs init Testing --engine javascript`. Load `replay.js` and `panel.js` on your development page and call `Playtest.mount`. The [farm integration](examples/farm/farm.js) captures input, checks the live outcome and restarts with chosen parameters. Keep your own renderer and controls.

[![The farm and its portable test panel. The second plot takes the grain balance from four to zero.](docs/frost.en.jpg)](https://a842869143-source.github.io/lappatch/examples/farm/?lang=en)

**For a playable starter**, `demo` illustrates a regression. `init` creates a game with all built-in checks passing and protects that setup as your next baseline.

~~~sh
node scripts/playtest.cjs demo duel --search
node scripts/playtest.cjs init MyGame --game duel
cd MyGame
node playtest.cjs run suite.json ./game.js --save before.json --check-defaults --require-all
~~~

Play `MyGame/index.html`. In the same terminal, try increasing damage from 5 to 6 with energy cost held at its original value. Use the same workflow after editing `game.js`.

~~~sh
node playtest.cjs run suite.json ./game.js --before before.json --set damage=6 --lock cost --strict --search --save runs.json
~~~

Use **Open test file** to inspect `runs.json`. Choose **Compare an earlier run** to load `before.json`. Scrub actions and values, or switch between measured settings. `--set` is temporary. After adopting an actual change, use `--check-defaults` to compare ordinary launch settings against the trial.

<details>
<summary><strong>What the results mean</strong></summary>

- Each check stands on its own. `--strict` exits 1 on a newly lost check. `--require-all` exits 1 on any miss. Invalid data or repeat disagreement exits 2.
- Search covers only the specified grid. Eligible settings preserve every previously passing tuning check. More passes rank first, followed by smaller changes. Verification cases stay out of ranking. Reject a recommendation that regresses on verification.
- These examples use scripted actions. Test feel, visuals, actual device latency and networking separately. The dash example has been compared across Godot, Python and .NET. The Unity editor entry is provided but has not been run in Unity.
- Actions, projects and raw results may include game state. Files are processed locally. Review them before sharing and run only trusted adapters.

</details>

[Tests and contributions](CONTRIBUTING.md) · [Report a problem](https://github.com/a842869143-source/lappatch/issues/new?template=replay.yml) · [Releases and checksums](https://github.com/a842869143-source/lappatch/releases/latest) · [Original racing video](https://www.bilibili.com/video/BV1x3UszQE9f/)

[MIT](LICENSE) · Independent, AI-assisted project inspired by an xQc [public playtest](https://www.youtube.com/watch?v=jNshDparTv8&t=8322s). No affiliation or endorsement. Original games and artwork. Font license in [room.css](skills/xqc-playtest/assets/room.css).
