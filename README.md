<div align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh"><img src="https://raw.githubusercontent.com/a842869143-source/lappatch/main/docs/hero.jpg" width="100%" alt="LapPatch · 同一串按键，三份改法。开着红色跑车穿过日落海岸。" /></a>
  <p><strong><a href="https://a842869143-source.github.io/lappatch/?lang=zh">开始试玩</a>　·　<a href="https://www.bilibili.com/video/BV1x3UszQE9f/">72 秒演示（初版界面）</a>　·　<a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip">下载编程 Skill</a>　·　<a href="METHOD.md">复现实验</a>　·　<a href="README.en.md">English</a></strong></p>
</div>

# 跟 xQc 学开发，先把车开起来

**“我都松手了，这车怎么还在飘？”**

把这句话发给三个独立的 Codex 会话。三个回答都只改了一个数字，三辆车都拿到了满分。

然后我把每次松手提前了 **0.2 秒**。

[打开 LapPatch](https://a842869143-source.github.io/lappatch/?lang=zh)，选 **C**，点 **「提前 0.2 秒松手」**，再点轨迹上的 **01**。画面会停在第 116 帧。保持暂停，切到 **B**，看看车身中心落在门的哪一边。

[![LapPatch 实机界面，左侧是日落海岸和两条同步轨迹，右侧是三份调校与原车的逐门对照](https://raw.githubusercontent.com/a842869143-source/lappatch/main/docs/workbench.jpg)](https://a842869143-source.github.io/lappatch/?lang=zh)

橙色实线是当前调校，蓝色虚线是原车。点门号后，判定尺的绿色区间就是允许通过的位置。桌面端用 `K` 播放或暂停，用逗号和句号逐帧查看，`F` 进入专注模式，`Esc` 退出。支持手机触屏，无需账号或模型密钥。

<details>
<summary>看八秒同步回放</summary>

[![同一串按键在原车和 C 版上的同步回放，原车过一道门，C 版过三道门](https://raw.githubusercontent.com/a842869143-source/lappatch/main/docs/race.gif)](https://a842869143-source.github.io/lappatch/?lang=zh)

</details>

## 你也能这样开工

看 xQc [亲自试车、修驾驶](https://www.youtube.com/watch?v=jNshDparTv8&t=8322s)，再看他[让五组 AI 做同一款游戏](https://www.youtube.com/watch?v=WExBE9BEEzc&t=10s)。这两个片段让我想试一件事。给几个助手同一句玩家反馈，再让它们的答案过同一套操作。

下面三句话是我们写的练习。打开编程助手和一个空文件夹，第一句就能开工。有现成项目可以从第二步开始。

**01　先让一个动作能玩**

> 做一段八秒的海滨公路。车自动向前，我只管左右，路上有三道门。让我能开、能看成绩、能马上重来。

试一次。记录你最想吐槽的那一秒。哪怕只记下“我松开左键，车又滑出去半个车身”，也足够开始下一轮。

**02　把不喜欢的动作和想保留的手感一起说**

> 我都松手了，这车怎么还在飘？帮我修一下，别改车速，也别把转向手感改坏了。

在「自己改」里试着拖动 **松手衰减**。数值越小，横向速度降得越快。「用本地规则试改」只做关键词匹配，完整反馈可在「交给 AI」里查看。网页本身不调用模型。

**03　把新版本放回刚才的场景**

> 别替我重新开。让几个版本跑刚才那串按键。再试一遍提前松手，把丢分的那一刻给我看。

打开「原车影子」，蓝色是原车，红色是你调的车。点「自己开」，用 **← →**、**A / D** 或触屏驾驶。跑完后切换方案，就能重复你自己的操作。点播放器右侧的链接图标，朋友会拿到相同的按键和参数。链接不带你的反馈文字。

## 给编程助手装上 xqc-playtest

**[下载独立技能包](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip)**　·　[先读 SKILL.md](skills/xqc-playtest/SKILL.md)　·　[三个练习](skills/xqc-playtest/references/rounds.md)

解压，把包含 `SKILL.md` 的整个 `xqc-playtest` 文件夹放入 Codex 的 `$CODEX_HOME/skills/`。使用默认目录时，文件路径应为 `~/.codex/skills/xqc-playtest/SKILL.md`。在新会话中打开你的项目并试试这句。

```text
$xqc-playtest 松手之后滑太远了。按住时的速度别动。
先让我试一次，再用同一段操作对比。找一个能让新版本翻车的例子。
```

你说「先整出来」，助手会先做一个能上手的动作。你说「换个做法」，它应保留已经满意的部分，换一个假设重测。要求「多开几组」时，技能会区分独立会话和同一助手写出的多个版本。它不附带模型或算力，也不需要模仿主播说话。

**做普通软件也能用。** [搜索框案例](examples/search/README.md)把“打完字又跳回去了”变成三项测试。输入「青」，再输入「青海」，让旧请求最后返回。接着试清空、删回同一个字。后两个操作会暴露只检查关键词的修复遗漏了什么。

## 拿走这一局

| 你想做什么 | 从这里开始 |
| --- | --- |
| 飞行模式下也能玩、能导出 | 下载 [LapPatch.html](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.html)，用浏览器打开 |
| 从默认赛车开始改 | 下载 [LapPatch.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/LapPatch.zip)，解压后打开 `index.html` |
| 让助手接着自己的操作改 | 在试玩页点「导出项目」。把解压后的文件夹交给助手，先看 `GOAL.md`，按键和参数在 `garage.js` |
| 想知道成绩怎么来的 | 看 [实测记录](METHOD.md)、[模拟器](physics.js) 和 [绘图代码](coast.js) |

直接双击解压后的 `index.html` 可以玩。要再次导出，请用单文件版或通过本地 HTTP 服务打开项目。导出包中包含你写的反馈，转发前可以先看一眼 `GOAL.md`。

<details>
<summary><strong>揭晓答案，以及为什么要再试一次</strong></summary>

三次独立会话用的是同一个模型。原始按键由我们编写，三次松手均提前 12 帧是看完回答后搜索得到的反例。每秒 60 帧，判定用车身中心。

| 松手衰减 | 示范按键 | 提前 0.2 秒松手 | 示范按键下的滑行量 |
| --- | :---: | :---: | ---: |
| 原车 · 475 ms | 1 / 3 | 3 / 3 | 23.5% |
| A · 100 ms | 3 / 3 | 3 / 3 | 10.4% |
| B · 83 ms | 3 / 3 | 3 / 3 | 8.8% |
| C · 65 ms | 3 / 3 | 1 / 3 | 6.9% |

C 停得最干脆。提前松手后，第一、三道门却各差半幅路宽的约 0.31%。滑行量取每次松手后最多 250 毫秒的平均横向位移，占半幅路宽的比例。两组固定按键不能代替玩家的偏好。

</details>

## 本地验证与贡献

完整仓库在 Node.js 24 下验证，无需 `npm install`。导出的小游戏也能单独运行第一条命令。

```sh
node check.cjs
node --test --test-isolation=none
node build.cjs
```

构建结果在 `dist/`，包含单文件游戏、可编辑源码、技能包和 SHA-256 校验文件。

如开发环境已有 Playwright 和 Chrome，构建后可另跑 `node tests/workbench.browser.cjs`，在断网模式检查 24 种过门对照、逐帧回放、链接恢复和中英文布局。

最有意思的贡献是一条**让现有建议失效的回放**。欢迎在 [Issues](https://github.com/a842869143-source/lappatch/issues) 贴回放链接，写下哪一秒感觉不对、你想保留什么。请先确认链接和附件适合公开。

[MIT](LICENSE) · 作者自荐，AI 辅助开发。独立教学项目，与 xQc 无隶属或合作关系。赛道、赛车和回放系统均为本项目原创。

界面使用 [Barlow Semi Condensed Bold Italic](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed) 的拉丁字符子集。字体采用 SIL OFL 1.1，许可全文随字体嵌入 [style.css](style.css)。
