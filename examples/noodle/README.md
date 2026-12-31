# 四分钟面馆 · Midnight Noodles

[中文试玩](https://a842869143-source.github.io/lappatch/examples/noodle/?lang=zh) · [Play in English](https://a842869143-source.github.io/lappatch/examples/noodle/?lang=en) · [Noodle.zip](https://github.com/a842869143-source/lappatch/releases/latest/download/Noodle.zip)

三位赶末班车的客人在等面。每次出餐或擦桌用 1 分钟，客人最多比票上的时间多等 1 分钟。午夜整点仍能上车。收齐 36 元即胜。

第一夜依次按 **1、2、W、3**。午夜刚好结清。看下方结账表，同样的操作在没有宽限的情况下只能收 21 元。按 **R** 重来，试试 **3、2、1、W**。如果顾客多等 2 分钟，完全逆序也能赢。按 **N** 切换夜晚。触屏直接点面碗、票据或对应按钮。

## 从玩家操作到对比报告

- 结账时自动对比本局，按「导出这局」可保存一个独立的 JSON 测试集。文件包含开局编号和实际操作。错过取餐仍能「试做」一次，消耗 1 分钟，顾客已离开就不收钱。复盘时能看到那一碗能否在其他等待规则下成交。每张单只可做一次，重试会清空本局。分享前请检查文件。
- 展开「六夜复测」并点「打开报告」或「下载 HTML」。这份离线报告包含固定的 42 局操作和逐步观测，和玩家记录分开。筛选「验证」可看到另外四种开局的 100 项检查。选择宽限 2 分钟的组合，再筛选「退步」，看哪几局失去了排单约束。
- 每夜都有准时、首单前等待、中途等待、末单前等待、逆序、连续重复订单、结账后再点七种情况。前两夜调参，后四夜验证。下表只统计测试检查项。

| 多等分钟 · Extra minutes | 全部 · Total | 验证 · Held out | 退步 · Lost |
| ---: | ---: | ---: | ---: |
| 0 | 114/150 | 76/100 | 0 |
| 1 | 150/150 | 100/100 | 0 |
| 2 | 144/150 | 96/100 | 6 |

## 本地复测 · Run locally

发行包解压后直接打开 `index.html`。仓库源码需要在仓库根目录启动静态 HTTP 服务。以下命令从游戏目录运行，需要 Node.js 20+。保存数据请使用新的文件名。

Open `index.html` from the extracted ZIP or serve the repository root over HTTP. Run these commands from the game directory with Node.js 20+. Choose fresh output names.

~~~sh
node check.cjs
node ../../skills/xqc-playtest/scripts/playtest.cjs run suite.json ./game.js --check-defaults --search --require-all --save runs.json
node ../../skills/xqc-playtest/scripts/report.js runs.json --out review.html --lang zh
node ../../skills/xqc-playtest/scripts/playtest.cjs run suite.json ./game.js --set grace=2 --strict
~~~

最后一条故意返回 1，展示 6 项退步。把第一夜实际导出的文件放在本目录，可单独重放这局。若需英文报告，将 `--lang zh` 换为 `--lang en`。

The last command deliberately exits 1 on the six regressions. For an English report use `--lang en`. Place your exported night one route here to replay just your shift.

~~~sh
node ../../skills/xqc-playtest/scripts/playtest.cjs run noodle-night-1.json ./game.js --check-defaults
~~~

## Midnight Noodles

Three passengers, three bowls, four minutes. Choose the order. Serving or waiting costs one minute. Each passenger stays one minute past the time on the ticket. Collect ¥36 by midnight to catch the train.

Press **1, 2, W, 3** on the first night. You make ¥36 at midnight. With no extra minute, the same shift earns ¥21. Press **R** to retry with **3, 2, 1, W**. A two-minute allowance lets even that reverse order win. **N** changes nights. Tap bowls, tickets or controls on touchscreens.

The receipt compares your actual actions with three waiting limits. You can make a **Late** bowl once. It costs a minute and the guest has gone, but you can see if that sale would have gone through with more time. **Save route** exports one suite with your seed and recorded actions. Restart clears that shift. Open **Six nights** to view or download a separate offline report with all 42 test routes. Filter by verification to inspect four nights withheld from selection. Choose the two-minute setting and filter by losses to see why it was rejected. Review recorded inputs before sharing files.

## 接入方式 · Integration

`game.js` 是唯一的规则实现。票号按从左到右的 0、1、2 存入 `serve`，键盘对应 1、2、3。玩家擦桌记录为 `wait`，脚本空回合也会推进一分钟。同时收到多条操作时只处理第一条。提前结束后，状态保持到第 4 回合。每一步按已结清的票号集合重新核对金额。

`noodle.js` sends the same action to `G.step` and `R.recorder`. Each UI key 1–3 maps to a zero-based ticket in `serve`. An explicit `wait` and an empty scripted minute both advance time. Only the first action in each minute counts. Early wins freeze through turn four. `R.trace` replays each limit and checks the actual closing receipt. The full suite uses `R.simulate`, `R.score`, and `PlaytestReport.html` locally.

`check.cjs` 穷举六种开局下每分钟空过、三种单次出餐及九种有序双击的 171,366 条四回合输入。保留关门后的无效操作以核对终局不变。原值成功 4,992 条，默认值成功 29,184 条，无旧胜局丢失或重复收费。不能据此推断真人胜率。

The standalone check covers 6 × 13⁴ sequences, including empty minutes, three single serves and nine ordered pairs. Post-close inputs test that the final state stays fixed. Wins increase from 4,992 to 29,184 with no lost wins or double charges. These counts do not estimate player win rates.
