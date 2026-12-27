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
<p align="center">用 8 秒回放，测出 AI 改了什么。</p>

<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh"><img src="docs/showcase/drive-zh.svg" alt="在线试驾" width="114"></a>&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip"><img src="docs/showcase/skill-zh.svg" alt="下载 xqc-playtest 编程 Skill" width="114"></a>
</p>

<p align="center">
  <a href="README.en.md">English</a> &nbsp;·&nbsp; <a href="https://www.bilibili.com/video/BV1x3UszQE9f/">72 秒演示</a> &nbsp;·&nbsp; <a href="METHOD.md">实测方法</a>
</p>

## 早一帧，漏两道门

> 我都松手了，这车怎么还在飘？……别改车速，也别把转向手感改坏了。

三个 Codex 会话都改了松手衰减。[提前 11 帧松手](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L16.N95.R42.N90.L42.N160&p=165-65-220)，三版都过了三道门。[提前 12 帧松手](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L15.N96.R41.N91.L41.N161&p=165-65-220)，C 只过了中间那道。

[![提前 12 帧松手，第一道门。B 偏右 26.55%，过门。C 偏右 28.31%，漏门。](docs/showcase/frame-116.webp)](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L15.N96.R41.N91.L41.N161&p=165-65-220)

**第 116 帧**，白线标出过门的偏差上限，等于半幅路宽的 **28%**。B 通过了，C 超出 0.31 个百分点。

[打开这局回放](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L15.N96.R41.N91.L41.N161&p=165-65-220)，点轨迹上的 **01**，再切到 **B**，看橙色指针怎么移。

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

## 试试你的手感

1. [打开赛道](https://a842869143-source.github.io/lappatch/?lang=zh)，点「自己开」。用方向键、<kbd>A</kbd> <kbd>D</kbd> 或触屏转向。跑完换个方案，重放你的按键。
2. 在「自己改」里拖动「松手衰减」。数值越小，松手后收力越快。文字试改使用本地规则，无需模型密钥。
3. 点「导出项目」，把解压后的文件夹交给编程助手。`garage.js` 记录按键和调校，`GOAL.md` 写着你的反馈。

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

<kbd>K</kbd> 播放或暂停，<kbd>,</kbd> / <kbd>.</kbd> 逐帧查看，<kbd>F</kbd> 进入专注模式，<kbd>Esc</kbd> 退出。蓝色虚线是原车，橙色实线是当前调校。

点链接图标可以复制回放，只分享语言、按键和调校。导出的 ZIP 还包含你写的反馈，转发前请检查 `GOAL.md`。

[查看实机界面](docs/workbench.jpg) · [看八秒同步回放](docs/race.gif) · [版本与校验文件](https://github.com/a842869143-source/lappatch/releases/latest)

</details>

<details>
<summary><strong>从空文件夹开始，或在本地复现</strong></summary>

刚开始做游戏，可以把这句话交给编程助手。

> 做一段八秒的海滨公路。车自动向前，我只管左右。放三道门，让我随时能重来。

跑起来以后，描述一个你想改的瞬间，再补一句你想保留的手感。

本仓库用 Node.js 24 验证，以下命令无需安装依赖。导出的小游戏也能单独运行第一条命令。

```sh
node check.cjs
node --test --test-isolation=none
node build.cjs
```

构建结果在 `dist/`。开发环境已有 Playwright 和 Chrome 时，构建后可运行 `node tests/workbench.browser.cjs`，检查 24 组过门结果、逐帧回放、链接恢复与双语布局。

</details>

---

**找到另一种翻车方式？** [贴一条回放到 Issues](https://github.com/a842869143-source/lappatch/issues)，说说哪一秒不对劲，哪一点你想保留。

练习灵感来自 xQc [亲自试车](https://www.youtube.com/watch?v=jNshDparTv8&t=8322s)和[让五组 AI 做同一款游戏](https://www.youtube.com/watch?v=WExBE9BEEzc&t=10s)。[72 秒视频](https://www.bilibili.com/video/BV1x3UszQE9f/)展示初版界面。本项目与 xQc 无隶属或合作关系。

[MIT](LICENSE) · 作者自荐，AI 辅助开发。赛道与赛车为原创。[Barlow Semi Condensed](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed) 字体许可见 [style.css](style.css)。
