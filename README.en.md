# LapPatch

[中文](README.md) · [Play in English](https://a842869143-source.github.io/lappatch/?lang=en) · [72-second demo in Mandarin (original UI)](https://www.bilibili.com/video/BV1x3UszQE9f/) · [Method and sources](METHOD.md)

![LapPatch at sunset](docs/hero.jpg)

**I let go. Why is the car still sliding?** Three steering patches clear every gate on the same eight-second drive. Let go a little earlier and one of them misses twice.

## Try the same turn twice

1. Open [the game](https://a842869143-source.github.io/lappatch/?lang=en) or download [LapPatch.html](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.html) and open it offline.
2. In **Compare**, choose **C · Firm**. Select **Release 0.2 s early**, then click **01** above the chart to pause at frame 116. Switch to **B · Balanced** without resuming. Watch the car’s center move across the gate boundary.
3. Choose **Drive**. Steer with **← / →**, **A / D**, or the touch controls. When the lap ends, switch patches to replay your own inputs. The link icon copies a replay URL with your inputs and settings. Your feedback stays out of the link.

[![Sunset Coast with the stock and tuned steering lines and three individual gate results](docs/workbench.en.jpg)](https://a842869143-source.github.io/lappatch/?lang=en)

The solid orange line is your setup. The dashed blue line is stock. Select a gate to see the green scoring window. Press `K` to play or pause, comma and period to step by one frame, `F` for focus mode and `Esc` to leave it.

<details>
<summary>Watch the eight-second comparison</summary>

![Steering replay on the coastal road](docs/race.gif)

</details>

## What changed?

Three independent Codex sessions used **the same model**. Each received the same complaint and could inspect only [physics.js](physics.js). All three kept the speed, turn response and countersteering response intact. Each shortened the time it takes sideways speed to decay after release.

| Setting | Coast | Demo glide | Demo gates | Early gates |
| --- | ---: | ---: | ---: | ---: |
| Stock | 475 ms | 23.5% | 1/3 | 3/3 |
| A · Soft | 100 ms | 10.4% | 3/3 | 3/3 |
| B · Balanced | 83 ms | 8.8% | 3/3 | 3/3 |
| C · Firm | 65 ms | 6.9% | 3/3 | 1/3 |

Glide measures sideways travel for up to 250 ms after each release, stopping at the next input. The table gives the average as a percentage of half the road width.

We searched for a counterexample **after** seeing the patches. Ending each steering input 12 frames earlier at 60 Hz exposed the tradeoff. Firm stops sliding soonest but falls short of gates one and three. These two recordings can't tell you which setting you'll prefer.

## Make your own patch

In **Tune**, adjust **Coast** or type “still sliding” and choose **Try local rule**. This runs a keyword match in your browser. **Handoff** prepares a brief for a coding assistant.

Use **Export** on the live site or in the standalone HTML to save your recording and settings in `garage.js` and your brief in `GOAL.md`. For a fresh start, download [LapPatch.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.zip). Extract the ZIP, open `index.html`, and run `node check.cjs` in that folder to compare the demo, early release and saved inputs. Edit one value in `garage.js` and run it again.

For another round, [read the playtest workflow](skills/xqc-playtest/SKILL.md) or [download the skill](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip). In a compatible assistant with the skill installed, open the exported folder and try this prompt.

> $xqc-playtest Read GOAL.md. Keep the speed and gates fixed. Show me what changes on my recording when you adjust coast, then try one timing change.

The same approach works for [search suggestions that arrive out of order](examples/search/README.md).

## Inspiration

xQc’s [same-brief challenge](https://www.youtube.com/watch?v=WExBE9BEEzc&t=10s) and [driving feedback](https://www.youtube.com/watch?v=TX7pBc03TPs&t=503s) inspired the exercise. LapPatch is an independent, unofficial educational project built with AI assistance. It has no affiliation with xQc.

The embedded Latin subset of [Barlow Semi Condensed Bold Italic](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed) is licensed under SIL OFL 1.1. The full font license is included in [style.css](style.css).
