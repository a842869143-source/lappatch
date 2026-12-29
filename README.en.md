<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=en">
    <picture>
      <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="docs/showcase/coast-night.svg#drive">
      <source media="(prefers-color-scheme: dark)" srcset="docs/showcase/coast-night.svg?still=1">
      <source media="(prefers-reduced-motion: no-preference)" srcset="docs/showcase/coast-sun.svg#drive">
      <img src="docs/showcase/coast-sun.svg?still=1" width="100%" alt="LapPatch · Drive the number 77 coupe on Sunset Coast">
    </picture>
  </a>
</p>

<h3 align="center">Playtest like xQc</h3>
<p align="center">Eight seconds. Three AI fixes.</p>

<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=en"><img src="docs/showcase/drive-en.svg" alt="Test drive" width="114"></a>&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip"><img src="docs/showcase/skill-en.svg" alt="Get the xqc-playtest coding skill" width="114"></a>
</p>

<p align="center">
  <a href="README.md">中文</a> &nbsp;·&nbsp; <a href="https://a842869143-source.github.io/lappatch/?lang=en&amp;lab=coast">Coast map</a> &nbsp;·&nbsp; <a href="https://www.bilibili.com/video/BV1x3UszQE9f/">72s demo</a>
</p>

## One frame, two misses

> I let go and the car keeps sliding. Keep the speed and steering feel.

Three Codex sessions tuned the same car. [Release every key 11 frames early](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=11&vs=B&f=116&night=1) and all three clear the course. Go one frame earlier and C only clears the middle gate.

[![Open frame 116. B clears the first gate at 26.55% offset. C misses at 28.31%.](docs/showcase/frame-116.en.webp)](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=12&vs=B&f=116&night=1)

[Inspect frame 116](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=12&vs=B&f=116&night=1). The white tick marks the limit, **28%** of half the road width. C misses by **0.31 percentage points**. Press **−** beside **Let go early** to see that gate turn green.

<details>
<summary><strong>How did all four setups do?</strong></summary>

| Setup | Coast | Demo | 12 early |
| --- | ---: | :---: | :---: |
| Stock | 475 ms | 1/3 | 3/3 |
| A | 100 ms | 3/3 | 3/3 |
| B | 83 ms | 3/3 | 3/3 |
| C | 65 ms | 3/3 | 1/3 |

The three sessions used the same model. After seeing the answers, we moved each release earlier by one frame at a time. The first split came at 12 frames, or 0.2 seconds at 60 Hz. These two scripted runs cannot predict which setup players will prefer.

[Reproduce the experiment](METHOD.md) · [Simulation](physics.js) · [Artwork](coast.js)

</details>

## What do four milliseconds buy you?

[Change C from 65 to 69 ms](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L27.N84.R53.N79.L53.N149&p=165-69-220&cut=12&vs=C&f=116). With the same 12-frame cut, the score goes from **1/3 to 3/3**. The car also glides farther after release, from 6.4% to 6.9% of half the road width. Release one more frame early and 69 ms loses two gates again.

[![Open the coast map. The demo clears every gate at 69–381 ms through 12 frames early, 88–381 ms through 13 and 209–381 ms through 18.](docs/showcase/map-en.svg)](https://a842869143-source.github.io/lappatch/?lang=en&lab=coast)

[Open the coast map](https://a842869143-source.github.io/lappatch/?lang=en&lab=coast) and move **Release up to** from **12** to **18**. Each range clears every gate at every timing from zero up to that limit. Drive a lap to run the same test on your own inputs.

## Your turn

1. [Save the last gate](https://a842869143-source.github.io/lappatch/?lang=en&drill=rescue) starts five seconds in. Hold <kbd>←</kbd>, <kbd>A</kbd> or the left arrow on the track, then release to coast. Can you turn 2/3 into 3/3?
2. [Change one number](https://a842869143-source.github.io/lappatch/?lang=en&drill=tune) to pass both the demo and the 12-frame cut. Or [drive from the start](https://a842869143-source.github.io/lappatch/?lang=en) and switch setups to replay your inputs.
3. Open **Race card** to save the gate comparison or copy a link to the same frame. To keep building, select **Export**, unzip the project and give the folder to your coding agent.

## The Codex skill

`xqc-playtest` asks your coding agent to give you something playable, replay your inputs after each change and find a case where the fix breaks down.

[Download xqc-playtest](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip). Unzip it and put the entire `xqc-playtest` folder in `$CODEX_HOME/skills/`, typically `~/.codex/skills/`. Try this in a fresh Codex session.

```text
$xqc-playtest The car slides too far.
Keep the speed while I hold the key.
Replay my inputs before and after.
Now let go earlier. Who misses a gate?
```

[Read the skill](skills/xqc-playtest/SKILL.md) · [Three exercises](skills/xqc-playtest/references/rounds.md) · [Apply it to a search box](examples/search/README.md)

<details>
<summary><strong>Offline play, controls and sharing</strong></summary>

[Download LapPatch.html](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.html) for offline play and export. To edit the default game, get [LapPatch.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.zip), extract it and open `index.html`. Serve the source folder over HTTP to export again.

Use <kbd>K</kbd> to play or pause, <kbd>,</kbd> and <kbd>.</kbd> to step through frames, <kbd>F</kbd> to focus and <kbd>Esc</kbd> to exit. Dashed blue shows the reference. Solid orange shows the active setup. Cycle between 1×, 0.5× and 0.25×. Pause mid-run and choose **Take over** to keep the inputs so far.

The link contains the language, recording, tune, release timing, reference, scene and frame. The browser renders race cards locally and matches text to local rules without an API key. ZIPs store the replay and tune in `garage.js`. Review your feedback in `GOAL.md` before sharing a ZIP.

[Workbench](docs/workbench.en.jpg) · [Original comparison](docs/race.gif) · [Releases and checksums](https://github.com/a842869143-source/lappatch/releases/latest)

</details>

<details>
<summary><strong>Start from an empty folder or build locally</strong></summary>

Try this prompt in an empty folder.

> Build eight seconds of coastal road. Move the car forward automatically. Let me steer left or right, clear three gates and restart.

Play once. Describe a moment you want to change and one thing you want to keep.

Run the following commands in the repository with Node.js 24. No package installation is needed. The exported mini-game also supports the first two commands.

```sh
node check.cjs
node check.cjs --map
node --test --test-isolation=none
node build.cjs
```

Builds land in `dist/`. With Playwright and Chrome installed, run `node tests/workbench.browser.cjs` and `node tests/pit.browser.cjs` after building to check 24 gate comparisons, bilingual layouts, frame links, race cards, takeover and touch controls. Run `node docs/coast-plot.cjs --check` to verify the chart above.

</details>

---

**Found another way to miss?** [Share a replay in Issues](https://github.com/a842869143-source/lappatch/issues). Tell us when it felt wrong and what you would keep.

Inspired by xQc’s [driving feedback](https://www.youtube.com/watch?v=TX7pBc03TPs&t=503s) and [five-team challenge](https://www.youtube.com/watch?v=WExBE9BEEzc&t=10s). The [Mandarin demo](https://www.bilibili.com/video/BV1x3UszQE9f/) shows the original interface. This independent, AI-assisted project has no affiliation with xQc.

[MIT](LICENSE) · Original vehicle and track. The [Barlow Semi Condensed](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed) font subset and SIL OFL 1.1 license are embedded in [style.css](style.css).
