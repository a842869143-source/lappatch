<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh">
    <picture>
      <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="docs/showcase/coast-night.svg#drive">
      <source media="(prefers-color-scheme: dark)" srcset="docs/showcase/coast-night.svg?still=1">
      <source media="(prefers-reduced-motion: no-preference)" srcset="docs/showcase/coast-sun.svg#drive">
      <img src="docs/showcase/coast-sun.svg?still=1" width="100%" alt="LapPatch · 77 号赛车驶过日落海岸，点击在线试驾">
    </picture>
  </a>
</p>

<h3 align="center">跟 xQc 学做游戏</h3>
<p align="center">开 8 秒，试出 AI 改车的得失。</p>

<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh"><img src="docs/showcase/drive-zh.svg" alt="在线试驾" width="114"></a>&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip"><img src="docs/showcase/skill-zh.svg" alt="下载 xqc-playtest 编程 Skill" width="114"></a>
</p>

<p align="center">
  <a href="README.en.md">English</a> &nbsp;·&nbsp; <a href="https://a842869143-source.github.io/lappatch/?lang=zh&amp;lab=coast">调校地图</a> &nbsp;·&nbsp; <a href="https://www.bilibili.com/video/BV1x3UszQE9f/">72 秒演示</a>
</p>

## 早一帧，漏两道门

> 我都松手了，这车怎么还在飘？……别改车速，也别把转向手感改坏了。

三个 Codex 会话各改一版。每次松手都[提前 11 帧](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=11&vs=B&f=116&night=1)，三版都得满分。再早一帧，C 只过第二门。

[![点击查看第 116 帧。B 偏离门心 26.55%，通过。C 偏离 28.31%，漏门。](docs/showcase/frame-116.webp)](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=12&vs=B&f=116&night=1)

[看第 116 帧](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=12&vs=B&f=116&night=1)。两辆车使用同一串按键，白线是过门上限，等于半幅路宽的 **28%**。C 差了 **0.31 个百分点**。点「提前松手」旁的 **−**，就能看见这道门从红变绿。

<details>
<summary><strong>四种调校跑出了什么成绩？</strong></summary>

| 方案 | 衰减 | 示例 | 早 12 帧 |
| --- | ---: | :---: | :---: |
| 原车 | 475 ms | 1/3 | 3/3 |
| A | 100 ms | 3/3 | 3/3 |
| B | 83 ms | 3/3 | 3/3 |
| C | 65 ms | 3/3 | 1/3 |

三个独立会话使用同一个模型。拿到答案后，我们逐帧提前松手，第一次出现差距是在第 12 帧，按 60 Hz 算正好是 0.2 秒。这是事后选出的反例，不能用来预测玩家胜率。

[复现完整实验](METHOD.md) · [查看模拟器](physics.js) · [查看绘图代码](coast.js)

</details>

## 只改 4 毫秒，能救回来吗？

[把 C 从 65 调到 69 ms](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L27.N84.R53.N79.L53.N149&p=165-69-220&cut=12&vs=C&f=116)，同样提前 12 帧，成绩从 **1/3 变成 3/3**。代价是松手后的滑行量从 6.4% 增到 6.9%。再早一帧，69 ms 又漏了两道门。

[![点击打开调校地图。示例按键提前 0–12 帧，全过范围为 69–381 ms。提前到 13 帧，下限升至 88 ms。提前到 18 帧，下限为 209 ms。](docs/showcase/map-zh.svg)](https://a842869143-source.github.io/lappatch/?lang=zh&lab=coast)

[打开调校地图](https://a842869143-source.github.io/lappatch/?lang=zh&lab=coast)，把「最多提前」从 **12** 拖到 **18**。每个范围里的数值都能通过从 0 帧到指定上限的所有测试。你也可以自己开一局，再为自己的按键算一张图。

## 现在轮到你开

1. [救回最后一门](https://a842869143-source.github.io/lappatch/?lang=zh&drill=rescue) 从第 5 秒开始。按住 <kbd>←</kbd> 或 <kbd>A</kbd> 开始接管，触屏按左箭头。松开滑行，看看能不能把 2/3 变成 3/3。
2. [只改一个数字](https://a842869143-source.github.io/lappatch/?lang=zh&drill=tune)，让普通回放和提前 12 帧的回放都过三门。也可以[从头开一局](https://a842869143-source.github.io/lappatch/?lang=zh)，切换调校重放自己的按键。
3. 点「生成战报」保存过门图，或复制链接让朋友从同一帧接手。想让编程助手继续改，点「导出项目」，解压后把文件夹交给它。

## 把练习带进 Codex

`xqc-playtest` 让助手先交一版能玩的，再用你的操作复测，最后换个条件，找出改完还会翻车的地方。

[下载 xqc-playtest](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip) 并解压，把整个 `xqc-playtest` 文件夹放进 `$CODEX_HOME/skills/`（默认 `~/.codex/skills/`）。在新会话里试试这句。

```text
$xqc-playtest 松手后滑太远了。
按住时的速度别动。用我的操作对比两版，
再换个松手时机，看哪版会漏门。
```

[查看 Skill 源码](skills/xqc-playtest/SKILL.md) · [三个练习](skills/xqc-playtest/references/rounds.md) · [搜索框案例](examples/search/README.md)

<details>
<summary><strong>离线试玩、快捷键与分享</strong></summary>

下载 [LapPatch.html](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.html)，直接打开就能离线试玩和导出。要从默认参数开始改，下载 [LapPatch.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.zip)，解压后打开 `index.html`。源码版再次导出需要本地 HTTP 服务。

<kbd>K</kbd> 播放或暂停，<kbd>,</kbd> / <kbd>.</kbd> 逐帧查看，<kbd>F</kbd> 进入专注模式，<kbd>Esc</kbd> 退出。蓝色虚线代表对照车，橙色实线代表当前调校。点倍速可切换 1×、0.5× 和 0.25×。在回放途中暂停并点「从这里开」，前半段按键会保留。

回放链接包含语言、按键、调校、提前帧数、对照车、画面和帧号。战报图片在浏览器里生成。文字试改使用本地规则，无需密钥。ZIP 里的 `garage.js` 保存录制和调校，`GOAL.md` 还包含反馈，转发前请检查。

[查看实机界面](docs/workbench.jpg) · [初版同步回放](docs/race.gif) · [版本与校验文件](https://github.com/a842869143-source/lappatch/releases/latest)

</details>

<details>
<summary><strong>从空文件夹开始，或在本地复现</strong></summary>

刚开始做游戏，可以把这句话交给编程助手。

> 做一段八秒的海滨公路。车自动向前，我只管左右。放三道门，让我随时能重来。

跑起来以后，描述一个你想改的瞬间，再补一句你想保留的手感。

本仓库用 Node.js 24 验证，以下命令无需安装依赖。导出的小游戏也能单独运行前两条命令。

```sh
node check.cjs
node check.cjs --map
node --test --test-isolation=none
node build.cjs
```

构建结果在 `dist/`。开发环境已有 Playwright 和 Chrome 时，构建后可运行 `node tests/workbench.browser.cjs` 和 `node tests/pit.browser.cjs`，检查 24 组过门判定、双语布局、分屏、截图、链接、接管与触屏操作。用 `node docs/coast-plot.cjs --check` 核对首页参数图。

</details>

---

**找到另一种翻车方式？** [贴一条回放到 Issues](https://github.com/a842869143-source/lappatch/issues)，说说哪一秒不对劲，哪一点你想保留。

练习灵感来自 xQc [亲自试车](https://www.youtube.com/watch?v=jNshDparTv8&t=8322s)和[让五组 AI 做同一款游戏](https://www.youtube.com/watch?v=WExBE9BEEzc&t=10s)。[72 秒视频](https://www.bilibili.com/video/BV1x3UszQE9f/)展示初版界面。本项目与 xQc 无隶属或合作关系。

[MIT](LICENSE) · 作者自荐，AI 辅助开发。赛道与赛车为原创。[Barlow Semi Condensed](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed) 字体许可见 [style.css](style.css)。
