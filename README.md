<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh"><img src="docs/arcade.webp" width="100%" alt="LapPatch · 云端邮差、月环哨站、荆棘要塞和灯港守夜"></a>
</p>

<h2 align="center">用 xQc Playtest 做自己的游戏</h2>
<p align="center">把想法交给 Codex。自己玩一局，改完用同一套操作验收。</p>
<p align="center">
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh"><img src="docs/showcase/play-zh.svg" width="114" alt="在线试玩"></a>&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip"><img src="docs/showcase/skill-zh.svg" width="114" alt="下载 Skill"></a>
</p>
<p align="center">
  <a href="README.en.md">English</a> &nbsp;·&nbsp;
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh&amp;learn=1">上手练习</a> &nbsp;·&nbsp;
  <a href="https://a842869143-source.github.io/lappatch/?lang=zh&amp;connect=1">接入我的游戏</a> &nbsp;·&nbsp;
  <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/Playtest.html">单文件离线版</a>
</p>

## 明明 4 项全过，第二枪为什么总打空？

[打开第二枪练习](https://a842869143-source.github.io/lappatch/?lang=zh&challenge=burst)，把三连射的中间一枪提前或延后 1–2 帧。原本 **4/4** 全过的设置，五种时机只有一种能过。点「找出合适的间隔」，再点「应用并复测」。

| 冷却时间 | 通过的开火时机 | 合并后的检查 | 备用电量 |
| --- | ---: | ---: | ---: |
| 8 帧 | 1/5 | 4/12 | 78 |
| 7 帧 | 3/5 | 8/12 | 78 |
| **6 帧** | **5/5** | **12/12** | **78** |

每发消耗始终为 20。锁定消耗后，6 帧是能全过、又最接近原值的选项。第二波敌机留到最后验证。[查看实测方法](skills/xqc-playtest/references/coverage.md)

[![云端邮差工作台。白影掉下悬崖，改后的狐狸能起跳，低矮石门却出现退步。](docs/arcade.jpg)](https://a842869143-source.github.io/lappatch/?lang=zh&game=jump)

在[工作台](https://a842869143-source.github.io/lappatch/?lang=zh)切到分屏，拖回出错的那一步，点「从这里接手」换一种走法。按 `Ctrl K` 找游戏和工具，`Ctrl S` 存方案，`Ctrl Z` 撤销。四款模板各有 12 个本地方案位，导入文件默认不自动保存。

## 安装 Skill

1. [下载 xqc-playtest.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/xqc-playtest.zip)，解压到游戏项目的 `.agents/skills/`。确认文件路径为 `.agents/skills/xqc-playtest/SKILL.md`。已有同名技能时先核对版本。
2. 在 Codex 打开这个项目。用 `$xqc-playtest` 说明想玩什么，或选[玩法和引擎](https://a842869143-source.github.io/lappatch/?lang=zh&connect=1&genre=noodle)生成需求。[Codex 技能目录](https://developers.openai.com/codex/skills/)
3. 试玩，指出哪一下不舒服，再说清一条不能改坏的规则。已有游戏可以[从现有项目开始](https://a842869143-source.github.io/lappatch/?lang=zh&connect=1&mode=current)。

> $xqc-playtest 做一间深夜面馆。末班车还有四分钟，三位客人等着吃面。让新手多一次补救机会，但完全倒着出餐仍然要输。录下操作，比较客人多等 0、1、2 分钟的结果。

[试玩四分钟面馆](https://a842869143-source.github.io/lappatch/examples/noodle/?lang=zh)。第一夜按 `1 2 W 3`，多等一分钟让收入从 21 元变成 36 元。按 `R` 重来，再按 `3 2 1 W`。多等两分钟，倒着做也能赢。六夜 42 局的检查结果依次是 **114/150、150/150、144/150**。

<table>
<tr>
<td width="50%" valign="top">
<a href="https://a842869143-source.github.io/lappatch/examples/noodle/?lang=zh"><img src="docs/noodle.jpg" width="100%" alt="雨夜面馆的三张订单与末班车倒计时"></a>
<br>
<strong>四分钟面馆 · 排单</strong><br>
<a href="examples/noodle/README.md">六夜复测</a> · <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/Noodle.zip">Noodle.zip</a>
</td>
<td width="50%" valign="top">
<a href="https://a842869143-source.github.io/lappatch/examples/beacon/?lang=zh&amp;challenge=ice"><img src="docs/beacon.jpg" width="100%" alt="灯塔旁布下两座塔，右侧对照两版的拦截与开火次数"></a>
<br>
<strong>灯港守夜 · 塔防</strong><br>
<a href="examples/beacon/README.md">布阵与预算</a> · <a href="https://github.com/a842869143-source/lappatch/releases/latest/download/Beacon.zip">Beacon.zip</a>
</td>
</tr>
</table>

[试试冰潮练习](https://a842869143-source.github.io/lappatch/examples/beacon/?lang=zh&challenge=ice)。第三次冰潮前后各挪 0.4 秒，9 局都守住灯港，只有 5 局通过全部检查。新方案在扩展测试里拿到 59/59，换到第 95 号开局却打出 100 炮，超过 99 炮的预算。游戏保留装填 8 步、连锁半径 120 的设置。

## 八款游戏，八个设计问题

| 直接玩 | 试着改变 | 需要守住 |
| --- | --- | --- |
| [云端邮差 · 跳跃](https://a842869143-source.github.io/lappatch/?lang=zh&game=jump) | 离地后还能起跳多久 | 别撞到悬石 |
| [月环哨站 · 射击](https://a842869143-source.github.io/lappatch/?lang=zh&game=orbit) | 连续命中三架敌机 | 返航还有电 |
| [荆棘要塞 · 卡牌](https://a842869143-source.github.io/lappatch/?lang=zh&game=duel) | 快攻少打一回合 | 还能连出两张斩击 |
| [潮汐棱镜 · 解谜](https://a842869143-source.github.io/lappatch/?lang=zh&game=prism) | 让光照得更远 | 中继峰值不超过 17 |
| [霜前六日 · 种田](https://a842869143-source.github.io/lappatch/examples/farm/?lang=zh) | 提前一天扩田 | 同一天不能重复领粮 |
| [灯港守夜 · 塔防](https://a842869143-source.github.io/lappatch/examples/beacon/?lang=zh) | 首波不漏船 | 开火少于 100 次 |
| [四分钟面馆 · 排单](https://a842869143-source.github.io/lappatch/examples/noodle/?lang=zh) | 错过一次还能补救 | 逆序仍失败，不能重复收款 |
| [日落海岸 · 赛车](https://a842869143-source.github.io/lappatch/drive.html?lang=zh) | 松手后少滑一点 | 三段回放都要过门 |

前四款可以从「导出与分享」带走可玩项目、操作和复测脚本。面馆、塔防、种田各有独立源码。赛车保留[调校实验室](docs/RACING.md)、[逐门复测](https://a842869143-source.github.io/lappatch/?lang=zh&lab=suite)和[调校地图](https://a842869143-source.github.io/lappatch/?lang=zh&lab=coast)。

<details>
<summary><strong>种田实测 · 为什么第一版怎么种都赢不了？</strong></summary>

[试玩](https://a842869143-source.github.io/lappatch/examples/farm/?lang=zh)按 `1 2 5 3 1 2 5 3 4`，再点「加入复测」。第 9 步能否买田，决定了霜降前能不能存够粮。地价从 6 粮调到 4 粮，两种开局都能提前一天扩田。脚本把多个动作合在同一回合，买田在第 7 回合。

[![同一套操作买到第二块田，成熟的麦穗与复测面板](docs/frost.jpg)](https://a842869143-source.github.io/lappatch/examples/farm/?lang=zh)

[五档地价的实测记录](https://a842869143-source.github.io/lappatch/?lang=zh&demo=farm) · [状态遍历与规则](examples/farm/README.md) · [Frost.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/Frost.zip)

</details>

## 接入你的游戏

游戏自己定义成功条件。用 `reset` 复原开局，`step` 执行同一时刻的操作，`observe` 读出结果。动作可以是按键、摆塔、选对话，或多个玩家同时操作。

- **JavaScript** · 用 `node scripts/playtest.cjs init Testing --engine javascript` 生成工具包。`replay.js` 和 `panel.js` 提供[可嵌入面板](skills/xqc-playtest/references/panel.md)，加上 `report.js` 即可生成离线报告。
- **Python / Godot 4 / C#** · [生成测试计划，在原引擎里执行两次](skills/xqc-playtest/references/engines.md)。其他引擎也可使用[同一数据协议](skills/xqc-playtest/references/protocol.md)。
- **其他玩法** · [游戏设计示例](skills/xqc-playtest/references/games.md) · [完整 Skill](skills/xqc-playtest/SKILL.md) · [时机与种子测试](skills/xqc-playtest/references/coverage.md)

### 在终端复现第二枪

从解压后的 `xqc-playtest` 目录运行。需要 Node.js 20+，不用安装 npm 依赖。请使用新的文件名。

~~~sh
node scripts/playtest.cjs init Orbit --game orbit
cd Orbit
node playtest.cjs variants suite.json --case burst --event 2 --radius 2 --extend --out robust.json
node playtest.cjs run robust.json ./game.js --lock drain --search --save before.json
node playtest.cjs run robust.json ./game.js --before before.json --lock drain --set cooldown=6 --require-all --save tuned.json
node report.js tuned.json --before before.json --out review.html --lang zh
~~~

打开 `review.html` 对比每次输入，或打开 `Orbit/index.html` 试玩。`--set` 只影响本次测试。把选定值写入真实游戏后，用 `--use-defaults` 核对 JS 默认启动路径，再亲手试玩。

<details>
<summary><strong>从报告里提取一局，交给下一个人复现</strong></summary>

点「跳到首个退步」，再点「单局复现」。复制摘要，或下载只含这一局的 `case.json`。后者保留原始操作、判定条件和两组参数。在对应游戏目录执行 `node playtest.cjs run case.json ./game.js --strict`。对照旧代码时，需要在两个版本分别跑这局。[离线报告说明](skills/xqc-playtest/references/report.md)

[![高度曲线标出第 136 帧的碰撞检查和首次变化](docs/report.jpg)](skills/xqc-playtest/references/report.md)

</details>

<details>
<summary><strong>怎样判断一次修改是否值得保留？</strong></summary>

- 检查每条规则。`--strict` 遇到新增失败返回 1，`--require-all` 还会拦下旧失败和被跳过的采样。输入无效或两次观测不一致时返回 2。
- 只在指定参数表中搜索。保住原有调校检查，再按通过数和改动量排序。验证场景不参与排名。验证出现退步时，先检查原因。
- 脚本结果不代表真人胜率。手感、渲染、真机延迟和网络同步仍要实测。冲刺样例交叉验证过 Python、Godot 和 .NET，Unity 编辑器尚未验证。
- 文件在本地处理。完整 HTML 包含所有场景的操作和观测，筛选不会删去数据。分享前请检查。只运行可信适配器，重要方案另存文件。

</details>

[测试与贡献](CONTRIBUTING.md) · [反馈问题](https://github.com/a842869143-source/lappatch/issues/new?template=replay.yml) · [下载与校验](https://github.com/a842869143-source/lappatch/releases/latest) · [最初的赛车演示](https://www.bilibili.com/video/BV1x3UszQE9f/)

[MIT](LICENSE) · 独立开源项目，AI 辅助开发。灵感来自 xQc 的[公开试玩](https://www.youtube.com/watch?v=jNshDparTv8&t=8322s)，与其无隶属或合作关系。游戏和场景为原创。字体许可见 [room.css](skills/xqc-playtest/assets/room.css)。
