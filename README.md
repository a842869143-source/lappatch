<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh"><img src="docs/arcade.webp" width="100%" alt="LapPatch · 云端邮差、月环哨站、荆棘要塞与潮汐棱镜"></a>
</p>

<h2 align="center">用 xQc Playtest 做游戏</h2>
<p align="center">跟 Codex 说你想玩什么。改完游戏，用同一局操作再玩一次。</p>
<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh"><img src="docs/showcase/play-zh.svg" width="114" alt="在线试玩"></a>&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip"><img src="docs/showcase/skill-zh.svg" width="114" alt="下载 Skill"></a>
</p>
<p align="center">
  <a href="README.en.md">English</a> &nbsp;·&nbsp;
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh&amp;connect=1">接入我的游戏</a> &nbsp;·&nbsp;
  <a href="https://a842869143-source.github.io/lappatch/examples/farm/?lang=zh">试玩种田</a> &nbsp;·&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/Playtest.html">单文件离线版</a>
</p>

> $xqc-playtest 帮我做个种田游戏。能播种、浇水、过夜、收获。让新手更早买第二块田，但同一天不能重复领粮。留一个不同的开局最后验证。

我们用这份需求做出了[《霜前六日》](examples/farm/README.md)。第一版无论怎么玩，都来不及在霜降前存够粮。把地价从 6 粮调到 4 粮，两种开局都能提前一天扩田。已经收过粮的当天再按收获，粮仓纹丝不动。

**[亲手试一局](https://a842869143-source.github.io/lappatch/examples/farm/?lang=zh)**。按 `1 2 5 3 1 2 5 3 4`，点「加入复测」。在面板里选 6，再选 4，就能看到自己的第 9 步能否买田。[下载整款游戏和测试面板](https://github.com/a842869143-source/lappatch/releases/latest/download/Frost.zip)

**[查看 5 档地价的实测记录](https://a842869143-source.github.io/lappatch/?lang=zh&demo=farm)**，点开脚本的第 7 回合，查看余粮和田地的变化。脚本按回合分组，每回合可以有多个动作。

## 安装 Skill

1. [下载 xqc-playtest.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip)。解压到你的游戏项目，确认路径为 `.agents/skills/xqc-playtest/SKILL.md`。已有同名技能时先核对版本。
2. 从该项目打开 Codex，输入 `$xqc-playtest` 和你想做的游戏。已有项目可以直接说哪一下不舒服、哪些规则必须保留。[Codex 技能目录说明](https://developers.openai.com/codex/skills/)
3. 玩一局，指出具体问题。Skill 会让助手保留修改前的结果、重放相同操作，并检查有没有把别的玩法改坏。[查看 Skill](skills/xqc-playtest/SKILL.md) · [更多类型的需求示例](skills/xqc-playtest/references/games.md)

只想体验可以[直接打开工作台](https://a842869143-source.github.io/lappatch/?lang=zh&game=jump)。点「自己玩」，结束后点「看复测」。选择「导出与分享 → 导出可玩项目 ZIP」，能带走这个游戏、当前参数、操作和复测脚本。

[![云端邮差。白影掉下悬崖，改后的邮差成功起跳。右侧记录同时显示低矮石门退步。](docs/arcade.jpg)](https://a842869143-source.github.io/lappatch/?lang=zh&game=jump)

## 选一局，试着改坏它

| 游戏 | 想改善什么 | 还得守住什么 |
| --- | --- | --- |
| [云端邮差 · 跳跃](https://a842869143-source.github.io/lappatch/?lang=zh&game=jump) | 晚按 6 帧也能跳 | 别撞到悬石 |
| [月环哨站 · 射击](https://a842869143-source.github.io/lappatch/?lang=zh&game=orbit) | 连续命中三架敌机 | 返航得留够电 |
| [荆棘要塞 · 卡牌](https://a842869143-source.github.io/lappatch/?lang=zh&game=duel) | 快攻少打一回合 | 斩击还能连出两张 |
| [潮汐棱镜 · 解谜](https://a842869143-source.github.io/lappatch/?lang=zh&game=prism) | 点亮远处的灯塔 | 中继峰值不超过 17 |
| [霜前六日 · 经营](https://a842869143-source.github.io/lappatch/examples/farm/?lang=zh) | 提前一天扩田 | 同一天不能重复领粮 |
| [日落海岸 · 赛车](https://a842869143-source.github.io/lappatch/drive.html?lang=zh) | 松手后少滑一点 | 三段录像都要过门 |

卡牌示例的总分一直是 **2/4**。改动救回了快攻，却让第二回合的连招失效。点红色减号回到出错的那一手，再点「寻找更好的参数」。锁住能量消耗，试试单改伤害能否全过。

前四款可从网页导出或在本地生成。种田游戏独立开发，直接接入同一套[通用复测面板](skills/xqc-playtest/references/panel.md)。赛车保留[独立实验室](docs/RACING.md)、[旧版回放](https://a842869143-source.github.io/lappatch/?lang=zh&lab=suite)、[调校地图](https://a842869143-source.github.io/lappatch/?lang=zh&lab=coast)和原有文件格式。

## 用自己的游戏做测试

**游戏决定什么算成功。** 你提供重置、执行动作、读取结果三个接口，直接调用现有游戏逻辑。动作可以是按键、手柄向量、出牌、摆塔、选择对话或多个玩家的同时操作。

| 你的项目 | 从哪里开始 |
| --- | --- |
| HTML / JavaScript | [用两个脚本装上复测面板](skills/xqc-playtest/references/panel.md) · [记录操作和写检查条件](skills/xqc-playtest/references/protocol.md) |
| Python / Godot 4 / C# | [生成测试计划并在原引擎中执行](skills/xqc-playtest/references/engines.md) |
| 其他引擎 | 读取相同的计划，输出两次独立运行的观测，交给同一个评分器 |
| 不想写适配代码 | 把 [这段需求](https://a842869143-source.github.io/lappatch/?lang=zh&connect=1) 交给装好 Skill 的 Codex，让它接入你项目的真实规则 |

在解压后的 `xqc-playtest` 目录运行。需要 Node.js 20 或更新版本，无需 npm 安装。

**接入自己的网页游戏**。运行 `node scripts/playtest.cjs init Testing --engine javascript`。把 `replay.js` 与 `panel.js` 接进开发页面，用 `Playtest.mount` 挂载面板。[农场接入代码](examples/farm/farm.js)演示了如何记录输入、对照实际结局、用选定参数重开。原来的画面和控制方式都能保留。

[![独立种田游戏。两块麦田成熟，同一局复测中购田让粮仓由 4 变为 0。](docs/frost.jpg)](https://a842869143-source.github.io/lappatch/examples/farm/?lang=zh)

**想先从模板练手**。`demo` 演示一次出错的修改。`init` 创建能通过全部内置检查的新项目，并把当前设置作为下一轮基准。

~~~sh
node scripts/playtest.cjs demo duel --search
node scripts/playtest.cjs init MyGame --game duel
cd MyGame
node playtest.cjs run suite.json ./game.js --save before.json --check-defaults --require-all
~~~

打开 `MyGame/index.html` 试玩。在同一终端试着把伤害从 5 调到 6，锁定能量消耗，再对照保存下来的结果。以后改了 `game.js` 也能用相同方式复测。

~~~sh
node playtest.cjs run suite.json ./game.js --before before.json --set damage=6 --lock cost --strict --search --save runs.json
~~~

在工作台点「打开测试文件」，选择 `runs.json`，再点「对比改动前的实测文件」载入 `before.json`。可以逐步看输入、数值和选中的参数。`--set` 是试值。把决定采用的改动写进游戏之后，用 `--check-defaults` 核对默认启动路径。

<details>
<summary><strong>结果可以说明什么？</strong></summary>

- 比较每项检查。`--strict` 发现新增失败就返回 1，`--require-all` 有任何失败就返回 1。数据错误或两次观测不一致时返回 2。
- 只在指定参数表内搜索。候选必须保住原有调校检查，先比较通过数，再比较改动量。留出的验证场景不参与排名。验证退步时不要直接采用。
- 这些示例是脚本测试。手感、画面、真机延迟和联网同步还要实际验证。Godot、Python 和 .NET 的冲刺示例经过交叉核对。Unity 提供接入代码，尚未在编辑器中验证。
- 操作记录、导出项目和原始实测文件可能包括游戏状态。文件在本地处理，分享前请先检查。只运行你信任的适配器。

</details>

[测试与贡献](CONTRIBUTING.md) · [反馈问题](https://github.com/a842869143-source/lappatch/issues/new?template=replay.yml) · [下载与校验](https://github.com/a842869143-source/lappatch/releases/latest) · [最初的赛车演示](https://www.bilibili.com/video/BV1x3UszQE9f/)

[MIT](LICENSE) · 独立开源项目，AI 辅助开发。灵感来自 xQc 的[公开试玩](https://www.youtube.com/watch?v=jNshDparTv8&t=8322s)，与其无隶属或合作关系。游戏和场景为原创。字体许可见 [room.css](skills/xqc-playtest/assets/room.css)。
