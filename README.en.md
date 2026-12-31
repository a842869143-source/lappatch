<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=en"><img src="docs/arcade.webp" width="100%" alt="LapPatch · Windpost, Salt Moon, Briar Keep and Beacon Watch"></a>
</p>

<h2 align="center">Build games with xQc Playtest</h2>
<p align="center">Tell Codex what you want to play. Try a round, make a change and replay the same moves.</p>
<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=en"><img src="docs/showcase/play-en.svg" width="114" alt="Play now"></a>&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip"><img src="docs/showcase/skill-en.svg" width="114" alt="Download skill"></a>
</p>
<p align="center">
  <a href="README.md">中文</a> &nbsp;·&nbsp;
  <a href="https://a842869143-source.github.io/lappatch/?lang=en&amp;learn=1">Guided playtests</a> &nbsp;·&nbsp;
  <a href="https://a842869143-source.github.io/lappatch/?lang=en&amp;connect=1">Connect my game</a> &nbsp;·&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/Playtest.html">Offline edition</a>
</p>

## Four checks pass. Why does the second shot keep missing?

[Try the second shot](https://a842869143-source.github.io/lappatch/?lang=en&challenge=burst). Move the middle shot of a burst one or two frames either way. A setup that passed **4/4** checks now works at just one of five timings. Choose **Find a delay**, then **Apply & retest**.

| Cooldown | Timings passed | Combined checks | Reserve charge |
| --- | ---: | ---: | ---: |
| 8 frames | 1/5 | 4/12 | 78 |
| 7 frames | 3/5 | 8/12 | 78 |
| **6 frames** | **5/5** | **12/12** | **78** |

Each shot still costs 20. With that cost locked, six frames is the closest passing setting to the original. A second wave stays out of the ranking and tests the result. [Reproduce the measurements](skills/xqc-playtest/references/coverage.md)

[![Windpost. The old path falls short. The fox can jump later now, but hits a low arch.](docs/arcade.en.jpg)](https://a842869143-source.github.io/lappatch/?lang=en&game=jump)

In the [workshop](https://a842869143-source.github.io/lappatch/?lang=en), switch to split view, rewind and **Take over** to try another move. Press `Ctrl K` for games and tools, `Ctrl S` to save a setup and `Ctrl Z` to undo. Each of the four starters has 12 local save slots. Imported files stay out of autosave.

## Install the skill

1. [Download xqc-playtest.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip). Extract it into `.agents/skills/` in your project. Look for `.agents/skills/xqc-playtest/SKILL.md`. Check any existing copy first.
2. Open the project in Codex. Describe the game after `$xqc-playtest` or [choose a genre and engine](https://a842869143-source.github.io/lappatch/?lang=en&connect=1&genre=noodle) to draft a prompt. [Codex skill locations](https://developers.openai.com/codex/skills/)
3. Play a round. Point to the awkward moment and a rule to protect. You can also [start from an existing game](https://a842869143-source.github.io/lappatch/?lang=en&connect=1&mode=current).

> $xqc-playtest Build a late-night noodle shop. Three customers, four minutes until the last bus. Give beginners a chance to recover, but keep a fully reversed order a loss. Record the moves and compare zero, one and two extra minutes of patience.

[Play Midnight Noodles](https://a842869143-source.github.io/lappatch/examples/noodle/?lang=en). Press `1 2 W 3` on night one. One extra minute raises revenue from ¥21 to ¥36. Press `R`, then `3 2 1 W`. With two extra minutes even this reverse order wins. Across 42 scripted cases on six nights, the three settings score **114/150, 150/150 and 144/150**.

<table>
<tr>
<td width="50%" valign="top">
<a href="https://a842869143-source.github.io/lappatch/examples/noodle/?lang=en"><img src="docs/noodle.en.jpg" width="100%" alt="Three orders and the last bus at Midnight Noodles"></a>
<br>
<strong>Midnight Noodles · Scheduling</strong><br>
<a href="examples/noodle/README.md">Six-night tests</a> · <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/Noodle.zip">Noodle.zip</a>
</td>
<td width="50%" valign="top">
<a href="https://a842869143-source.github.io/lappatch/examples/beacon/?lang=en&amp;challenge=ice"><img src="docs/beacon.en.jpg" width="100%" alt="Two towers defend the harbor with a running comparison of shots and ships stopped"></a>
<br>
<strong>Beacon Watch · Tower defense</strong><br>
<a href="examples/beacon/README.md">Layouts and budgets</a> · <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/Beacon.zip">Beacon.zip</a>
</td>
</tr>
</table>

[Try the Freeze drill](https://a842869143-source.github.io/lappatch/examples/beacon/?lang=en&challenge=ice). Shift the third Freeze up to 0.4 seconds either way. All nine runs defend the lighthouse. Five pass every check. One alternative scores 59/59 after expanding the suite but fires 100 shots on seed 95, exceeding the budget of 99. The game keeps the eight-tick reload and radius of 120.

## Eight games, eight design questions

| Play | Try changing | Protect |
| --- | --- | --- |
| [Windpost · Platformer](https://a842869143-source.github.io/lappatch/?lang=en&game=jump) | How late can you jump? | Clear the low arch |
| [Salt Moon · Shooter](https://a842869143-source.github.io/lappatch/?lang=en&game=orbit) | Land three shots in a row | Keep reserve charge |
| [Briar Keep · Cards](https://a842869143-source.github.io/lappatch/?lang=en&game=duel) | Win the rush one turn sooner | Keep two slashes playable |
| [Tideglass · Puzzle](https://a842869143-source.github.io/lappatch/?lang=en&game=prism) | Reach the distant beacon | Cap relay heat at 17 |
| [Six Days Before Frost · Farming](https://a842869143-source.github.io/lappatch/examples/farm/?lang=en) | Expand a day sooner | No double harvest |
| [Beacon Watch · Defense](https://a842869143-source.github.io/lappatch/examples/beacon/?lang=en) | Stop the entire first wave | Stay under 100 shots |
| [Midnight Noodles · Scheduling](https://a842869143-source.github.io/lappatch/examples/noodle/?lang=en) | Recover from one delay | Reverse order still loses, no double charge |
| [Sunset Coast · Racing](https://a842869143-source.github.io/lappatch/drive.html?lang=en) | Reduce sliding after release | Hit every gate on three replays |

The first four can export playable projects with your inputs and tests. Noodles, Beacon and Frost have independent source packages. Racing keeps its [own lab](docs/RACING.en.md), [gate comparisons](https://a842869143-source.github.io/lappatch/?lang=en&lab=suite) and [tuning map](https://a842869143-source.github.io/lappatch/?lang=en&lab=coast).

<details>
<summary><strong>Farm study · Why was the first version unwinnable?</strong></summary>

[Play the farm](https://a842869143-source.github.io/lappatch/examples/farm/?lang=en). Press `1 2 5 3 1 2 5 3 4` and choose **Add replay**. Buying land on input nine gets the harvest in before frost. Lowering the price from six grain to four lets both starts expand one day earlier. The scripted version groups actions, buying land on turn seven.

[![Two ripe fields and the replay comparison](docs/frost.en.jpg)](https://a842869143-source.github.io/lappatch/examples/farm/?lang=en)

[Explore five price points](https://a842869143-source.github.io/lappatch/?lang=en&demo=farm) · [Rules and reachable states](examples/farm/README.md) · [Frost.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/Frost.zip)

</details>

## Connect your own game

Your game defines success. Use `reset` to recreate a start, `step` to apply actions and `observe` to read outcomes. Actions can include button presses, tower placements, dialogue choices or simultaneous player inputs.

- **JavaScript** · Run `node scripts/playtest.cjs init Testing --engine javascript`. Use `replay.js` and `panel.js` for the [embeddable panel](skills/xqc-playtest/references/panel.md). Add `report.js` for offline reports.
- **Python / Godot 4 / C#** · [Run a test plan twice inside the original engine](skills/xqc-playtest/references/engines.md). Other engines can use [the same protocol](skills/xqc-playtest/references/protocol.md).
- **More genres** · [Game patterns](skills/xqc-playtest/references/games.md) · [Full skill](skills/xqc-playtest/SKILL.md) · [Timing and seed sweeps](skills/xqc-playtest/references/coverage.md)

### Reproduce the second shot locally

Start in the extracted `xqc-playtest` directory with Node.js 20+. No package install is required. Use fresh output names.

~~~sh
node scripts/playtest.cjs init Orbit --game orbit
cd Orbit
node playtest.cjs variants suite.json --case burst --event 2 --radius 2 --extend --out robust.json
node playtest.cjs run robust.json ./game.js --lock drain --search --save before.json
node playtest.cjs run robust.json ./game.js --before before.json --lock drain --set cooldown=6 --require-all --save tuned.json
node report.js tuned.json --before before.json --out review.html --lang en
~~~

Open `review.html` to inspect each input or play `Orbit/index.html`. The override `--set` applies to that run only. After editing the game, retest the JS launch settings with `--use-defaults` and play it yourself.

<details>
<summary><strong>Hand off one reproducible case from the report</strong></summary>

Choose **First loss**, then **Reproduce case**. Copy the summary or save `case.json` with the inputs, checks and settings for just that case. Run `node playtest.cjs run case.json ./game.js --strict` in the matching project. Frozen comparisons need both original builds. [Offline report guide](skills/xqc-playtest/references/report.md)

[![Jump height with the frame 136 collision check and first difference](docs/report.en.jpg)](skills/xqc-playtest/references/report.md)

</details>

<details>
<summary><strong>When should you keep a change?</strong></summary>

- Review every check. `--strict` exits 1 for a new miss. `--require-all` also flags old misses and skipped samples. Invalid data or inconsistent traces exit 2.
- Search only the explicit grid. Preserve passing tuning checks, then rank by passes and size of change. Holdouts never pick the winner. Investigate any loss on them.
- These are scripted checks. Verify feel, rendering, device latency and netcode separately. The dash example was cross-checked in Python, Godot and .NET. The Unity editor remains untested.
- Files are processed locally. Full HTML contains all inputs and observations, including filtered cases. Review before sharing. Use trusted adapters and back up important setups.

</details>

[Tests and contributions](CONTRIBUTING.md) · [Report a problem](https://github.com/a842869143-source/lappatch/issues/new?template=replay.yml) · [Releases and checksums](https://github.com/a842869143-source/lappatch/releases/latest) · [Original racing video](https://www.bilibili.com/video/BV1x3UszQE9f/)

[MIT](LICENSE) · Independent, AI-assisted project inspired by an xQc [public playtest](https://www.youtube.com/watch?v=jNshDparTv8&t=8322s). No affiliation or endorsement. Original games and artwork. Font license in [room.css](skills/xqc-playtest/assets/room.css).
