<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/drive.html?lang=en">
    <picture>
      <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="showcase/coast-night.svg#drive">
      <source media="(prefers-color-scheme: dark)" srcset="showcase/coast-night.svg?still=1">
      <source media="(prefers-reduced-motion: no-preference)" srcset="showcase/coast-sun.svg#drive">
      <img src="showcase/coast-sun.svg?still=1" width="100%" alt="LapPatch · Drive the number 77 coupe on Sunset Coast">
    </picture>
  </a>
</p>

<h3 align="center">Sunset Coast · Racing lab</h3>
<p align="center">Drive for eight seconds. Replay the same inputs after every AI edit.</p>

<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/drive.html?lang=en"><img src="showcase/drive-en.svg" alt="Test drive" width="114"></a>&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip"><img src="showcase/skill-en.svg" alt="Get the xqc-playtest coding skill" width="114"></a>
</p>

<p align="center">
  <a href="../README.en.md">Game workshop</a> &nbsp;·&nbsp; <a href="RACING.md">中文</a> &nbsp;·&nbsp; <a href="https://a842869143-source.github.io/lappatch/?lang=en&amp;lab=suite">Retest</a> &nbsp;·&nbsp; <a href="https://a842869143-source.github.io/lappatch/?lang=en&amp;lab=coast">Map</a> &nbsp;·&nbsp; <a href="https://www.bilibili.com/video/BV1x3UszQE9f/">Demo</a>
</p>

## A higher score, a new miss

> I let go and the car keeps sliding. Keep the speed and steering feel.

Three Codex sessions each tried a fix. Setup C glides the shortest distance and clears the demo. Let go 0.2 seconds earlier on every turn and it clears only the middle gate.

[Change Coast from 65 to 69 ms](https://a842869143-source.github.io/lappatch/?lang=en&lab=suite) and replay three laps. You gain two gates on the second lap and lose the last gate on the third. **Click the card to inspect frame 374.**

<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=en&amp;lab=suite">
    <img src="showcase/retest.en.webp" width="720" alt="Retest card. Two gains and one loss take the total from 7 to 8. Click to replay the late hold.">
  </a>
</p>

Both cars receive identical inputs. The car on the left passes at **27.95%** from the center. The car on the right misses at **28.29%**. The limit is **28%** of half the road width. In the retest table, tap a **+** to see a gain. Tap **−** to revisit the loss. With a longer list, select the loss count to cycle through regressions.

**Can Coast alone clear all nine?** Try **Find a clean setup**. At 165 ms of Turn, all 621 Coast values miss at least one gate. Allow Turn to change and you have a choice.

- [**Least Turn change**](https://a842869143-source.github.io/lappatch/?lang=en&lab=suite&setup=170-72-220) · At 170 ms of Turn, only **72 ms** of Coast passes. Maximum offset is 27.9991%. Mean glide is 7.4%.
- [**Widest Coast range**](https://a842869143-source.github.io/lappatch/?lang=en&lab=suite&setup=184-88-220) · At 184 ms of Turn, **83–93 ms** of Coast passes. Try 88 ms for a maximum offset of 27.68% and mean glide of 9.0%.

Both clear 9/9 on [these scripted inputs](../METHOD.md). Both change the steering response the driver wanted to keep. Try driving them to decide if the trade is worth it.

## Your turn

1. [Open the track](https://a842869143-source.github.io/lappatch/drive.html?lang=en) and press **Drive** or <kbd>R</kbd>. Steer with <kbd>←</kbd> <kbd>→</kbd>, <kbd>A</kbd> <kbd>D</kbd> or the on-screen arrows. The white marker predicts your position at the next gate if you let go now. Release in the green zone. Press <kbd>H</kbd> to hide the guide.
2. Retry a miss or [take over at five seconds](https://a842869143-source.github.io/lappatch/?lang=en&drill=rescue) to rescue the last gate. The timer starts when you steer. Choose **Coast** to roll straight first.
3. Choose **Save lap**, then **Tune**. Try “I keep sliding.” Preview the measured change before applying it. In **Retest → Mine**, inspect a gate or save a scorecard.

[![Drive Sunset Coast. The timeline shows steering and release timing. Switch between Compare, Tune, Retest and Handoff.](workbench.en.jpg)](https://a842869143-source.github.io/lappatch/drive.html?lang=en)

<details>
<summary><strong>How does a single frame cost two gates?</strong></summary>

[Release every key 11 frames early](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=11&vs=B&f=116&night=1) and all three clear the course. Go one frame earlier and C only clears the middle gate.

[![Open frame 116. B clears the first gate at 26.55% offset. C misses at 28.31%.](showcase/frame-116.en.webp)](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=12&vs=B&f=116&night=1)

[Inspect frame 116](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=12&vs=B&f=116&night=1). The white tick marks the limit, **28%** of half the road width. C misses by **0.31 percentage points**. Press **−** beside **Let go early** to see that gate turn green.

| Setup · ms | Demo | 12 early |
| --- | :---: | :---: |
| Stock · 475 | 1/3 | 3/3 |
| A · 100 | 3/3 | 3/3 |
| B · 83 | 3/3 | 3/3 |
| C · 65 | 3/3 | 1/3 |

The three sessions used the same model. After seeing the answers, we moved each release earlier by one frame at a time. The first split came at 12 frames, or 0.2 seconds at 60 Hz. These two scripted runs cannot predict which setup players will prefer.

[Reproduce the experiment](../METHOD.md) · [Simulation](../physics.js) · [Artwork](../coast.js)

</details>

<details>
<summary><strong>Why 69 ms?</strong></summary>

[Change C from 65 to 69 ms](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L27.N84.R53.N79.L53.N149&p=165-69-220&cut=12&vs=C&f=116). With the same 12-frame cut, the score goes from **1/3 to 3/3**. The car also glides farther after release, from 6.4% to 6.9% of half the road width. Release one more frame early and 69 ms loses two gates again.

[![Open the coast map. The demo clears every gate at 69–381 ms through 12 frames early, 88–381 ms through 13 and 209–381 ms through 18.](showcase/map-en.svg)](https://a842869143-source.github.io/lappatch/?lang=en&lab=coast)

[Open the coast map](https://a842869143-source.github.io/lappatch/?lang=en&lab=coast) and move **Release up to** from **12** to **18**. Each range clears every gate at every timing from zero up to that limit. Enter **68** and **69** to see the difference at the first gate. Try the [one-number challenge](https://a842869143-source.github.io/lappatch/?lang=en&drill=tune).

</details>

## Hand this moment to a coding agent

Choose **Handoff → Export playable ZIP**. Extract it and open `index.html` at the selected frame. The replay and setup live in `garage.js`. The feedback, comparison and test steps are in `GOAL.md`.

The optional [xqc-playtest skill](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip) asks an agent to build a playable slice, replay your inputs and change one condition to see where the fix breaks. Put the extracted `xqc-playtest` folder in the project's `.agents/skills/` directory. Try this in a new Codex session in the project folder.

```text
$xqc-playtest The car glides too far after release.
Keep the speed when I hold the key.
Replay my lap. Which gates did we gain or lose?
If Turn has to change, explain the cost first.
```

[Read the skill](../skills/xqc-playtest/SKILL.md) · [Three exercises](../skills/xqc-playtest/references/rounds.md) · [Try it on a search box](../examples/search/README.md)

## Run it in a terminal

Use Node.js 24 in the repository or the exported game. These commands need no packages.

```sh
node check.cjs --suite --tune 165-69-220 --search
node check.cjs --suite --tune 170-72-220 --strict
node check.cjs --suite --tune 165-69-220 --markdown
```

The first command shows the regression at frame 374 and two possible fixes. The second checks one of them. The last prints a score table for GitHub. To check your own laps, export `LapPatch-laps.json` from **Library**, place it in the project and run `node check.cjs --suite LapPatch-laps.json --strict --json`.

With `--strict`, losing a previously cleared gate returns 1 even if the total went up. No new misses returns 0. Invalid input returns 2. [CLI details and contributing](../CONTRIBUTING.md)

<details>
<summary><strong>Offline play, controls and sharing</strong></summary>

[Download LapPatch.html](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.html) for offline play and export. To edit the default game, unpack [LapPatch.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.zip). Serve the source folder over HTTP to export again, or paste the replay link into **Retest → Library** in the standalone HTML.

Use <kbd>?</kbd> for help, <kbd>K</kbd> to play or pause, <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> to jump to a gate, <kbd>,</kbd> and <kbd>.</kbd> to step through frames, <kbd>F</kbd> to focus and <kbd>Esc</kbd> to exit. Dashed blue shows the reference. Solid orange shows the current setup. Cycle between 1×, 0.5× and 0.25×. Pause and choose **Take over** to keep earlier inputs.

| What you share | What travels with it |
| --- | --- |
| Replay link | This lap’s inputs, cut, setup, reference, scene, language and frame |
| Retest card or table | Settings and scores. Built-in tables include a link to rerun the fixtures |
| Project ZIP | Game source, current replay, tune, task and written feedback |
| Library JSON | Up to eight saved laps, excluding feedback |

The browser stores a lap when you choose **Save lap** or confirm an import. Matching raw inputs, cut and setup use one slot. Export JSON before clearing browser data or changing devices. If storage fails, a warning tells you to export before leaving. Preview uses local rules and needs no API key. Check `GOAL.md` before sharing a ZIP.

[Original comparison](race.gif) · [Releases and checksums](https://github.com/a842869143-source/lappatch/releases/latest)

</details>

---

**Found another way to miss?** [File a replay report](https://github.com/a842869143-source/lappatch/issues/new?template=replay.yml). Tell us when it felt wrong and what you would keep.

Inspired by xQc’s [driving feedback](https://www.youtube.com/watch?v=TX7pBc03TPs&t=503s) and [five-team challenge](https://www.youtube.com/watch?v=WExBE9BEEzc&t=10s). The [Mandarin demo](https://www.bilibili.com/video/BV1x3UszQE9f/) shows the original interface. This independent, AI-assisted project has no affiliation with xQc.

[MIT](../LICENSE) · Original vehicle and track. The [Barlow Semi Condensed](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed) font subset and SIL OFL 1.1 license are embedded in [style.css](../style.css).
