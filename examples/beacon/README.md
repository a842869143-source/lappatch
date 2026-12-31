# 灯港守夜 · Beacon Watch

[中文试玩](https://a842869143-source.github.io/lappatch/examples/beacon/?lang=zh) · [Play in English](https://a842869143-source.github.io/lappatch/examples/beacon/?lang=en) · [下载 Beacon.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/Beacon.zip) · [给自己的游戏接入面板](https://github.com/a842869143-source/lappatch/blob/main/skills/xqc-playtest/references/panel.md)

**同一套布阵能不能守住三波船？** 直接点「示例回放」预览，也可以点「推荐布阵」再开战。第一波结束后选「战术回放」，拖动时间轴，切换原值和试值。半透明船影标出原值下还在航行的敌船。「加入复测」先核对本局终点，再把你的操作交给面板。未打完三波时，它只检查已经玩过的部分。面板里的设置在点「用试值重开」后才会进入实机。

## 守住灯港

- 赤焰炮 5 金，单发伤害 6。弧光塔 4 金，单发伤害 2，能同时击中射程内靠近主目标的另外两艘船。重甲和旗舰每次抵消 1 点伤害。
- 每次休整有 4 金补给，可以花 3 金升一级或全额拆除重布。交战时点「冰潮」，敌船停下 1.2 秒，塔继续开火。每波限一次。旗舰突破会扣 3 点灯火。
- 复现「岬角设防」时先在 2 号岛放弧光塔，4 号岛放赤焰炮。第一波结束升级 4 号。第二波结束在 1 号再放一座赤焰炮。全程不用冰潮。
- 按 `Q` 或 `W` 选炮或弧光塔，`1–5` 建造或查看，`U` 升级，`X` 拆除，空格开战或暂停，`F` 释放冰潮，`R` 重来。触屏可直接点按钮和岛上的数字。

## 一个值得保留的失败

同一条航线、相同出航时刻和操作，炮台每次装填时间缩短 0.2 秒就能救下灯港。再快一点又会超出测试约定的射击预算。预算是复测目标，实机不会在第 100 发停火。

| 岬角设防 · 种子 31 | 原值 10 步 | 试值 8 步 |
| --- | ---: | ---: |
| 第 182 步 · 首波漏船 | 1 | 0 |
| 第 363 步 · 累计拦截 | 12 | 15 |
| 第 544 步 · 剩余灯火 | 0 | 5 |
| 第 544 步 · 累计开火 | 92 | 98 |

「岬角设防」和「冰潮协防」用于调参。「东岸守军」交换了两个塔位，「迟潮」换了出航时刻，两者只做验证。12 组候选中有 7 组通过调参阶段的筛选。采用装填 8 步、连锁半径 120 后，调参通过 11/11，验证通过 8/8，合计从 8/19 提升到 19/19。改成 7 步会失去两项射击预算检查。

## [冰潮时机练习](https://a842869143-source.github.io/lappatch/examples/beacon/?lang=zh&challenge=ice)

链接只展开「冰潮协防」的预览。第 431 步的第 10 条指令是第三波冰潮。其余条件固定，前后各挪 4 步，也就是 0.4 秒。默认参数下 9 局都能守住灯港，只有 5 局通过全部检查。提前 1–4 步时只能拦截 23 艘，低于 24 艘的目标。

点图上的任一列可直接回放该时机。对照双方固定为装填 8、半径 120，只改变第三波冰潮时刻。图与面板单独计算，改动面板不会重写这张图。

1. 点「加入复测 +8」，把新时机并入原套件。面板显示 33/59 → 55/59。左侧一直是原值，装填 10、半径 120。
2. 点「寻找方案」，再点「填入建议值」。装填 7、半径 160 的实验组合通过 59/59，包括 8 项保留验证。只有点击「用试值重开」才会改变这局游戏。
3. 换到「岬角设防」，选「只换种子」，输入 95 后预览。用「还原试值」切回默认参数、重新选择这个场景并输入 95，可再看一次结果。

种子 95 在原有四个场景之外。对比**游戏默认值 8 / 120**，实验组合把剩余灯火从 4 提至 6，拦截从 23 提至 25，但开火从 99 增至 100，刚好超出预算。练习保留两种取舍与原判定，页面不会自动采纳搜索结果。

## 运行与复测 · Run and verify

解压发行包后直接打开 `index.html`。仓库源码需要从仓库根目录提供静态 HTTP 服务，供网页读取 `suite.json` 和共用脚本。以下命令从游戏目录运行，使用 Node.js 20 或更新版本，无需安装依赖。

~~~sh
node check.cjs
node ../../skills/xqc-playtest/scripts/playtest.cjs run suite.json ./game.js --search --check-defaults --require-all
node ../../skills/xqc-playtest/scripts/playtest.cjs run suite.json ./game.js --case crossfire --event 10 --radius 4
~~~

`check.cjs` 还在种子 0–99 上固定「岬角设防」操作，只改变船只出发时间。旧设置获胜 1 局，试值获胜 100 局。该范围包含已有的种子，用于观察时间扰动的影响。这是脚本实测，不能推断玩家胜率。

`game.js` 保存唯一一套规则，`beacon.js` 记录操作并调用同一个 `step`，`harbor.js` 绘制海港。交战每秒推进 10 步，备战只有有效操作消耗步数。暂停和变速都不写入记录。可以把面板导出的实测文件带回 [LapPatch 工作台](https://a842869143-source.github.io/lappatch/?lang=zh)。

## Beacon Watch

Open `index.html` from the extracted release ZIP. Serve the repository root over HTTP when running from source. The commands above use Node.js 20+ and no third-party packages.

Select **Demo replay** to see the difference immediately. **Quick build** sets a coil on pier 2 and a cannon on pier 4. Start the first wave, upgrade pier 4 between waves, then add a cannon on pier 1 before wave three. Skip Freeze to reproduce Headland. Cannons do six damage to one target. Coils do two damage to up to three nearby ships. Armor absorbs one damage per hit. Intermissions pay four gold. Keep the light on for three waves.

Use **Q/W** to choose Cannon or Coil, **1–5** to build or inspect, **U** to upgrade, **X** for a full refund, **Space** to start or pause, **F** for a 1.2-second freeze once per wave and **R** to restart. Touch users can tap the same controls.

**Review** compares the same orders under both panel settings. Ghosts show ships still sailing under the base rules. **Add replay** checks your recorded endpoint against the live game before adding the played portion to the suite. Only **Play trial** starts a game with changed settings.

### [Try the Freeze timing challenge](https://a842869143-source.github.io/lappatch/examples/beacon/?lang=en&challenge=ice)

The link previews the tenth order in Frost signal, the third Freeze at tick 431. Shift it up to four ticks either way. All nine timings win, but only five pass every check. Freezing 0.1–0.4 seconds early stops 23 ships instead of the required 24.

Select a chart column to replay that timing against tick 431. The chart always uses reload 8 and radius 120 on both sides. The panel keeps its own trial settings.

Choose **Add to suite +8** to include the eight new timings. The original base of 10 ticks / 120 radius passes 33/59. Shipped defaults of 8 / 120 pass 55/59. Choose **Find setting** then **Use suggestion** to test 7 / 160. This experimental setting passes 59/59, including eight verification checks. It needs an explicit **Play trial** to start a game.

On an additional Headland seed of 95, the experiment stops 25 ships instead of 23 and keeps all 6 light instead of 4, but fires 100 shots instead of 99. That breaks a budget the shipped defaults met. Run `node check.cjs` to verify both results.

The model advances at 10 ticks per second in battle and one tick per accepted build order between waves. The two tuning cases select a reload of 8 ticks instead of 10, keeping the chain radius at 120. Two separate verification cases bring the total to 19/19 checks, up from 8/19. A reload of 7 breaks two shot budgets. The extra timing sweep in `check.cjs` reuses one build across seeds 0–99. The base wins once and the trial wins all 100 scripted runs. Actual player win rates remain unknown.
