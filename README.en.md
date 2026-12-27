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
  <a href="README.md">中文</a> &nbsp;·&nbsp; <a href="https://www.bilibili.com/video/BV1x3UszQE9f/">72s demo</a> &nbsp;·&nbsp; <a href="METHOD.md">Method</a>
</p>

## One frame earlier

> I let go and the car keeps sliding. Keep the speed and steering feel.

Three Codex sessions changed how quickly the car stops sliding. [Let go 11 frames early](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L16.N95.R42.N90.L42.N160&p=165-65-220) and all three clear every gate. [Let go 12 frames early](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L15.N96.R41.N91.L41.N161&p=165-65-220) and setup C clears only the middle gate.

[![Frame 116. B clears the first gate at 26.55% offset. C misses at 28.31%.](docs/showcase/frame-116.webp)](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L15.N96.R41.N91.L41.N161&p=165-65-220)

**Frame 116.** The white tick marks the limit, **28%** of half the road width. B clears the gate. C misses by 0.31 percentage points.

[Open this replay](https://a842869143-source.github.io/lappatch/?lang=en#r=N35.L15.N96.R41.N91.L41.N161&p=165-65-220), select **01** on the chart and switch to **B** while paused. Watch the orange pointer move back into the green zone.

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

## Tune your own lap

1. **Drive.** [Open the game](https://a842869143-source.github.io/lappatch/?lang=en), choose **Drive** and steer with <kbd>←</kbd> <kbd>→</kbd>, <kbd>A</kbd> <kbd>D</kbd> or touch. Switch setups to replay your input.
2. **Change one number.** In **Tune**, lower **Coast** to shorten the glide after release. The text box matches keywords locally. No API key is needed.
3. **Hand it off.** Choose **Export**. Unzip the project and give the folder to your coding agent. Your inputs and settings are in `garage.js`, your feedback in `GOAL.md`.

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

Use <kbd>K</kbd> to play or pause, <kbd>,</kbd> and <kbd>.</kbd> to step through frames, <kbd>F</kbd> to focus and <kbd>Esc</kbd> to exit. Dashed blue shows stock. Solid orange shows the current setup.

The link icon shares only the language, recording and tuning. Exported ZIPs include your feedback too. Review `GOAL.md` before sharing the folder.

[Workbench](docs/workbench.en.jpg) · [Eight-second comparison](docs/race.gif) · [Releases and checksums](https://github.com/a842869143-source/lappatch/releases/latest)

</details>

<details>
<summary><strong>Start from an empty folder or build locally</strong></summary>

Try this prompt in an empty folder.

> Build eight seconds of coastal road. Move the car forward automatically. Let me steer left or right, clear three gates and restart.

Play once. Describe a moment you want to change and one thing you want to keep.

Run the following commands in the repository with Node.js 24. No package installation is needed. The exported mini-game also supports the first command.

```sh
node check.cjs
node --test --test-isolation=none
node build.cjs
```

Builds land in `dist/`. With Playwright and Chrome installed, run `node tests/workbench.browser.cjs` after building to check 24 gate comparisons, replay controls, links and both languages.

</details>

---

**Found another way to miss?** [Share a replay in Issues](https://github.com/a842869143-source/lappatch/issues). Tell us when it felt wrong and what you would keep.

Inspired by xQc’s [driving feedback](https://www.youtube.com/watch?v=TX7pBc03TPs&t=503s) and [five-team challenge](https://www.youtube.com/watch?v=WExBE9BEEzc&t=10s). The [Mandarin demo](https://www.bilibili.com/video/BV1x3UszQE9f/) shows the original interface. This independent, AI-assisted project has no affiliation with xQc.

[MIT](LICENSE) · Original vehicle and track. The [Barlow Semi Condensed](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed) font subset and SIL OFL 1.1 license are embedded in [style.css](style.css).
