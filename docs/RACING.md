<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/drive.html?lang=zh">
    <picture>
      <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="showcase/coast-night.svg#drive">
      <source media="(prefers-color-scheme: dark)" srcset="showcase/coast-night.svg?still=1">
      <source media="(prefers-reduced-motion: no-preference)" srcset="showcase/coast-sun.svg#drive">
      <img src="showcase/coast-sun.svg?still=1" width="100%" alt="LapPatch · 77 号赛车驶过日落海岸，点击在线试驾">
    </picture>
  </a>
</p>

<h3 align="center">日落海岸 · 赛车复测</h3>
<p align="center">开 8 秒，用你的按键复测 AI 改动。</p>

<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/drive.html?lang=zh"><img src="showcase/drive-zh.svg" alt="在线试驾" width="114"></a>&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip"><img src="showcase/skill-zh.svg" alt="下载 xqc-playtest 编程 Skill" width="114"></a>
</p>

<p align="center">
  <a href="../README.md">游戏工作台</a> &nbsp;·&nbsp; <a href="RACING.en.md">English</a> &nbsp;·&nbsp; <a href="https://a842869143-source.github.io/lappatch/?lang=zh&amp;lab=suite">复测</a> &nbsp;·&nbsp; <a href="https://a842869143-source.github.io/lappatch/?lang=zh&amp;lab=coast">地图</a> &nbsp;·&nbsp; <a href="https://www.bilibili.com/video/BV1x3UszQE9f/">视频</a>
</p>

## 7/9 → 8/9，哪门丢了？

> 我都松手了，这车怎么还在飘？别改车速，也别把转向手感改坏了。

三个 Codex 会话各自改了一版。C 的松手滑行最短，示例能过三道门。把每次松手提前 0.2 秒，它就只过了中间一道。

[把松手衰减从 65 调到 69 ms](https://a842869143-source.github.io/lappatch/?lang=zh&lab=suite)，再跑三局。第二局救回了两道门，第三局却把最后一道门弄丢了。**点图看第 374 帧。**

<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh&amp;lab=suite">
    <img src="showcase/retest.webp" width="720" alt="复测战报。过门总数从 7 提高到 8，提前松手时多过两门，晚打长按时少过一门。点击复现。">
  </a>
</p>

两辆车都用相同的按键。左车偏离门心 **27.95%**，右车 **28.29%**，刚好跨过 **28%** 的过门上限。点复测表里的 **＋** 看救回的门，点 **−** 回到丢掉的门。记录多时，点「丢掉」旁的箭头就能逐门跳转。

**只调松手，能三局全过吗？** 点「寻找全过调校」试试。保持起转 165 ms 时，621 个松手值没有一个能全过。允许改变起转后，可以试两种取舍。

- [**起转改动最小**](https://a842869143-source.github.io/lappatch/?lang=zh&lab=suite&setup=170-72-220)　起转 170 ms，松手只有 **72 ms** 能全过。最大偏差 27.9991%，平均滑行 7.4%。
- [**松手范围最宽**](https://a842869143-source.github.io/lappatch/?lang=zh&lab=suite&setup=184-88-220)　起转 184 ms，松手 **83–93 ms** 都能过。试 88 ms，最大偏差 27.68%，平均滑行 9.0%。

两种都过了 9/9，也都改了原本想保留的起转响应。结果只覆盖[三组构造按键和本次搜索范围](../METHOD.md)。松手以后多滑一点，换更大的过门余量，值得吗？

## 自己开一局

1. [打开赛道](https://a842869143-source.github.io/lappatch/drive.html?lang=zh)，点「自己开」或按 <kbd>R</kbd>。用 <kbd>←</kbd> <kbd>→</kbd>、<kbd>A</kbd> <kbd>D</kbd> 或触屏箭头转向。白点是现在松手后到达下一道门的车位，进绿区就松手。按 <kbd>H</kbd> 可关掉预判。
2. 漏门后直接重试那一段。也可以[从第 5 秒接管](https://a842869143-source.github.io/lappatch/?lang=zh&drill=rescue)，试着把 2/3 救成 3/3。第一次转向才开始计时，想先直行就点「滑行起步」。
3. 点「保存本局」，再去「调校」写一句「松手后滑太远」。先看预览，再决定是否试用。打开「复测 → 我的」，你能逐门对比改动前后，也能一键导出战报。

[![点击试驾。日落海岸，轨迹下方可逐帧改变松手时机，右侧可切换对比、调校、复测与交给 AI。](workbench.jpg)](https://a842869143-source.github.io/lappatch/drive.html?lang=zh)

<details>
<summary><strong>为什么只早一帧就漏两道门？</strong></summary>

每次松手都[提前 11 帧](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=11&vs=B&f=116&night=1)，三版都得满分。再早一帧，C 只过第二门。

[![点击查看第 116 帧。B 偏离门心 26.55%，通过。C 偏离 28.31%，漏门。](showcase/frame-116.webp)](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=12&vs=B&f=116&night=1)

[看第 116 帧](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=12&vs=B&f=116&night=1)。两辆车使用同一串按键，白线是过门上限，等于半幅路宽的 **28%**。C 差了 **0.31 个百分点**。点「提前松手」旁的 **−**，就能看见这道门从红变绿。

| 方案 · ms | 示例 | 早 12 帧 |
| --- | :---: | :---: |
| 原车 · 475 | 1/3 | 3/3 |
| A · 100 | 3/3 | 3/3 |
| B · 83 | 3/3 | 3/3 |
| C · 65 | 3/3 | 1/3 |

三个独立会话使用同一个模型。拿到答案后，我们逐帧提前松手，第一次出现差距是在第 12 帧，按 60 Hz 算正好是 0.2 秒。这是事后选出的反例，不能用来预测玩家胜率。

[复现完整实验](../METHOD.md) · [查看模拟器](../physics.js) · [查看绘图代码](../coast.js)

</details>

<details>
<summary><strong>只改一个数字，怎么找到 69 ms？</strong></summary>

[把 C 从 65 调到 69 ms](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L27.N84.R53.N79.L53.N149&p=165-69-220&cut=12&vs=C&f=116)，同样提前 12 帧，成绩从 **1/3 变成 3/3**。代价是松手后的滑行量从 6.4% 增到 6.9%。再早一帧，69 ms 又漏了两道门。

[![点击打开调校地图。示例按键提前 0–12 帧，全过范围为 69–381 ms。提前到 13 帧，下限升至 88 ms。提前到 18 帧，下限为 209 ms。](showcase/map-zh.svg)](https://a842869143-source.github.io/lappatch/?lang=zh&lab=coast)

[打开调校地图](https://a842869143-source.github.io/lappatch/?lang=zh&lab=coast)，把「最多提前」从 **12** 拖到 **18**。每个范围里的数值都能通过从 0 帧到指定上限的所有测试。想精确到 1 ms，可以直接输入 **68** 和 **69** 看第一道门的结果。也可以[试试只改一个数字](https://a842869143-source.github.io/lappatch/?lang=zh&drill=tune)。

</details>

## 把这个瞬间交给编程助手

在「交给 AI」里点「导出可运行项目 ZIP」。解压后打开 `index.html` 能看到你选中的那一帧。`garage.js` 记录按键和调校，`GOAL.md` 附上反馈、对照数据和复现步骤。

可选的 [xqc-playtest 编程 Skill](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip) 让助手先做出能玩的版本，再用你的操作复测，最后换一个条件找反例。解压后把整个 `xqc-playtest` 文件夹放进 项目的 `.agents/skills/`。在项目文件夹里新开 Codex 会话，试试这句。

```text
$xqc-playtest 松手后滑太远。按住时的速度别变。
用刚才的按键复测，告诉我救回了哪道门，又丢了哪一道。
如果只能改起转才能过，先把代价说清楚。
```

[查看 Skill 源码](../skills/xqc-playtest/SKILL.md) · [三个练习](../skills/xqc-playtest/references/rounds.md) · [把方法用在搜索框](../examples/search/README.md)

## 在命令行复现

源码仓库和解压后的游戏都能运行下面的命令。用 Node.js 24 验证过，无需安装依赖。

```sh
node check.cjs --suite --tune 165-69-220 --search
node check.cjs --suite --tune 170-72-220 --strict
node check.cjs --suite --tune 165-69-220 --markdown zh
```

第一条找出第 374 帧的退步和两个全过方案。第二条复测新参数。第三条输出可贴到 GitHub 的成绩表。把「回放库」导出的 `LapPatch-laps.json` 放进项目，再运行 `node check.cjs --suite LapPatch-laps.json --strict --json` 就能检查自己的记录。

`--strict` 只要发现原来过了的门这次没过，就返回 1，即使总分更高。没有新增漏门返回 0，输入无效返回 2。[参数、复现与贡献指南](../CONTRIBUTING.md)

<details>
<summary><strong>离线版、快捷键和存档</strong></summary>

下载 [LapPatch.html](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.html)，直接打开就能离线试玩和导出。想编辑默认游戏，下载 [LapPatch.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.zip) 并解压。源码版再次导出需要本地 HTTP 服务，也可以把回放链接粘贴进单文件版本的「复测 → 回放库」。

<kbd>?</kbd> 查看所有按键，<kbd>K</kbd> 播放或暂停，<kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> 跳到指定门，<kbd>,</kbd> 和 <kbd>.</kbd> 逐帧，<kbd>F</kbd> 进入专注模式，<kbd>Esc</kbd> 退出。蓝虚线表示对照车，橙实线表示当前调校。点倍速可切换 1×、0.5× 和 0.25×。暂停后选「从这里开」，前面的按键会保留。

| 你分享的东西 | 包含的内容 |
| --- | --- |
| 回放链接 | 本局按键、提前量、调校、对照车、场景、语言和帧号 |
| 复测战报、成绩表 | 各局参数和结果。内置示例的成绩表另附复现链接 |
| 项目 ZIP | 游戏源码、本局按键与调校、任务书和你写的反馈 |
| 回放库 JSON | 手动保存的所有记录，最多 8 局，不含反馈 |

保存只发生在点击「保存本局」或确认导入后。相同原始按键、提前量和调校只占一个位置。换浏览器或清理数据前，请先导出 JSON。存储不可用时，网页会提示本次内容只留在当前页面。文字预览使用本地规则，无需模型密钥。分享 ZIP 前请检查 `GOAL.md`。

[初版同步回放](race.gif) · [版本和校验文件](https://github.com/a842869143-source/lappatch/releases/latest)

</details>

---

**找到了另一种翻车方式？** [提交一条可复现的反馈](https://github.com/a842869143-source/lappatch/issues/new?template=replay.yml)，写明哪一秒不对劲，以及你想保留的手感。

练习灵感来自 xQc [亲自试车](https://www.youtube.com/watch?v=jNshDparTv8&t=8322s)和[让五组 AI 做同一款游戏](https://www.youtube.com/watch?v=WExBE9BEEzc&t=10s)。[72 秒视频](https://www.bilibili.com/video/BV1x3UszQE9f/)展示初版界面。本项目与 xQc 无隶属或合作关系。

[MIT](../LICENSE) · 作者自荐，AI 辅助开发。赛道与赛车为原创。[Barlow Semi Condensed](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed) 字体许可见 [style.css](../style.css)。
