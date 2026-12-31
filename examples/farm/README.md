# 霜前六日

[打开农场](https://a842869143-source.github.io/lappatch/examples/farm/?lang=zh) · [下载游戏与测试](https://github.com/a842869143-source/lappatch/releases/latest/download/Frost.zip) · [复测面板接入指南](https://github.com/a842869143-source/lappatch/blob/main/skills/xqc-playtest/references/panel.md)

解压 `Frost.zip` 后直接打开 `index.html`。在白原依次按 `1 2 5 3 1 2 5 3 4`，选「买下第二块田」后点「加入复测」。新记录的第 9 步就是这次买田。改动面板里的地价只影响复测。点「用试值重开」才开始新游戏。脚本场景的第 7 回合包含多个动作，和你手动录入的步号不同。

浏览器的控制与显示在 `farm.js` 和 `landscape.js`。命令行与网页共用 `game.js`。接入面板需要 `replay.js` 和 `panel.js`，本例还加载 `report.js`，用于导出交互报告和单局测试集。仓库源码通过本地 HTTP 服务读取 `suite.json`，离线包把同一份数据嵌入了 `index.html`。

## 在终端试玩

在本目录用 Node.js 20 或更新版本运行。无需安装依赖。

~~~powershell
node .\farm.cjs
~~~

每次输入一个键位后回车。先按 1 播种，2 浇水，5 过夜，3 收获。再按一次 3，粮仓数字应当不变。重复一轮后在第 3 天按 4 买田。两块田一起播种、浇水和收获，每天只结算一次。第 6 天过夜前凑足两块田和 10 份余粮就赢。连续过夜六次会失败。R 重来，X 从头换开局，Q 退出。指定青溪开局可用 `node .\farm.cjs 43`。

## 复测

~~~powershell
node .\check.cjs
~~~

此命令复核各步结果、检查实际游戏默认价格、向中文命令行菜单发送按键并遍历所有可达状态。脚本测试不代表真人反馈。

| 开局 | 原价 6 粮最早扩田 | 现价 4 粮最早扩田 | 同一套操作第 6 天余粮 | 结局 |
| --- | --- | --- | --- | --- |
| 白原 42，空仓天晴 | 第 4 天 | 第 3 天 | 8 → 12 | 败 → 胜 |
| 青溪 43，带 1 粮，首日下雨 | 第 4 天 | 第 3 天 | 9 → 13 | 败 → 胜 |

最初原型自定 6 天期限、每块田产 2 粮和 10 粮获胜门槛。原价下即使操作最优也无法获胜。只改购田价后，白原买田当日余粮为 0，青溪为 1。仍然需要按时灌溉，干旱对照按预期失败。

白原用于选择价格，青溪和干旱用于独立验证。按 2 到 6 粮的整数档搜索得出 4 粮。原型 37/45，改后 45/45，新增 8 项通过，丢失 0 项。两开局两档价格共遍历 3,318 个可达状态和 19,908 次动作，其中 756 次在已收获且仍可操作的当天再次收获，状态均不变。

`suite.json` 保留选价时的原始规则。先跑价格搜索，再按实机默认值复测。以下命令从这个目录运行。

~~~sh
node ../../skills/xqc-playtest/scripts/playtest.cjs run suite.json ./farm.cjs --search
node ../../skills/xqc-playtest/scripts/playtest.cjs run suite.json ./farm.cjs --set price=4 --check-defaults --require-all
~~~

用 `--save wheat.json` 保存两次回放，在[工作台](https://a842869143-source.github.io/lappatch/?lang=zh)点「我的游戏」打开文件。代码和测试共用 `command`，没有复写一套容易通过的规则。

## Six days before frost

[Play the farm](https://a842869143-source.github.io/lappatch/examples/farm/?lang=en) or open `index.html` in the release ZIP. The browser and terminal share the original non-template game logic. In the browser press `1 2 5 3 1 2 5 3 4` and choose **Add replay** to compare your own purchase at different prices. The following instructions cover the terminal version. Sow, water, end a day, harvest and expand. Use keys 1, 2, 5, 3 and 4 respectively. Press Enter after each. R restarts and X changes weather. Two starting scenarios originally had no winning path before frost. Reducing the second field's price from 6 to 4 moved the earliest purchase from day four to day three. The test covers the menu, replay suite and reachable states. A scripted command sequence is not a human player study.
