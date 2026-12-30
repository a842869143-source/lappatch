# 复现与贡献 / Contributing

先[打开赛道](https://a842869143-source.github.io/lappatch/?lang=zh)，或在本机打开 `index.html`。改动前留下一条可重复的操作，记下哪一项结果要保留。遇到问题可以[提交反馈](https://github.com/a842869143-source/lappatch/issues/new?template=replay.yml)。不方便公开操作时，提供步骤、浏览器和帧号即可。

Open `index.html` directly to play. A useful [report](https://github.com/a842869143-source/lappatch/issues/new?template=replay.yml) gives the steps, expected behavior and a frame or gate. A recording is optional. Retest cards and tables show settings and results. Review any replay URL before posting. Keep personal notes, full libraries and ZIPs private.

## 在本地检查 / Local checks

用 Node.js 24 运行 `node verify.cjs`。它检查模拟器、链接、导入导出、示例、文档和命令行，再重建 `dist/` 下的当前发布文件并核对校验和。默认流程不需要第三方包。

Run `node verify.cjs` from the source repository with Node.js 24. This runs the unit and CLI tests, verifies the map diagram, builds the current release in `dist/` and checks its SHA-256 manifest. The default path has no package dependencies.

```sh
node verify.cjs
```

想跑界面测试，需要已安装的 Chrome 和可从仓库解析的 Playwright。已有环境下直接运行 `node verify.cjs --browser`。如果需要临时安装开发依赖，可在自己的工作副本中运行以下命令。浏览器测试使用独立上下文。

For optional UI tests, install Chrome and make Playwright available to Node. If your checkout needs a local development copy of Playwright, use the first command below. The second rebuilds the offline page and runs the browser suites in isolated contexts.

```sh
npm install --no-save --package-lock=false playwright
node verify.cjs --browser
```

要测试多文件网页再次导出，在项目目录启动本地服务，访问 [http://127.0.0.1:8000](http://127.0.0.1:8000)。单文件 `dist/LapPatch.html` 直接打开就能离线导出。

To test re-export from the source tree, serve the project on loopback and open the link above. The standalone HTML can export offline.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

## 复测 / Replay checks

| Command | 用途 / Purpose |
| --- | --- |
| `node check.cjs` | 复现示例与当前项目的操作，含选中帧 / Demo, selected run and inspection frame |
| `node check.cjs --map` | 原始按键的 19 种提前量 / Test one take across 19 release timings |
| `node check.cjs --suite --tune 165-69-220 --search` | 找出退步与候选参数 / Locate losses and search for alternatives |
| `node check.cjs --suite --tune 170-72-220 --strict` | 对照每一门 / Fail on any newly missed gate |
| `node check.cjs --suite LapPatch-laps.json --json` | 复测导出的回放库 / Evaluate an exported library |
| `node check.cjs --suite --tune 165-69-220 --markdown zh` | 输出中文成绩表，省略 zh 得到英文 / Markdown table, English by default |

`--suite` 使用三组构造按键，提供文件后改用其中的记录。省略 `--tune` 时使用 `garage.js`。参数顺序是起转、松手、反打，单位毫秒。`--strict` 发现任意新增漏门就返回 1，原有漏门没有变化时返回 0，输入错误返回 2。`--search` 只列建议，不修改文件。`--markdown` 与 `--json`、`--search` 分开使用。

`--suite` uses three synthetic fixtures unless you provide a file. The default candidate comes from `garage.js`. Supply Turn, Coast and Reverse in milliseconds. A new miss under `--strict` returns 1 even if total passes increased. Unchanged misses return 0. Invalid input returns 2. Search leaves files alone. Use `--markdown` separately from `--json` and `--search`. JSON gate offsets are fractions of half the road width. Multiply by 100 for the displayed percentage. JSON glide values are already percentages.

## 回放库 / Lap library

```json
{
  "format": "lappatch",
  "version": 1,
  "laps": [
    {
      "base": "N35.L27.N84.R53.N96.L69.N116",
      "cut": 0,
      "params": { "turn": 165, "coast": 65, "reverse": 220 },
      "frame": 374,
      "night": true
    }
  ]
}
```

- `base` 编码 480 帧原始操作。`L` 左转，`N` 松手，`R` 右转。`cut` 为 0–18 帧的提前量。`frame` 为 0–480 的查看位置，`night` 只影响画面。
- The base expands to 480 ticks of left, neutral or right input. Cut shortens applicable holds by 0–18 ticks. The selected frame (0–480) and night setting affect presentation only. The per-record setup is the baseline.
- 所有时间常数均为整数。Turn 30–350 ms，Coast 30–650 ms，Reverse 30–400 ms。最多 8 局，文件不超过 32 KiB。多余字段会被拒绝。页面合并时按原始按键、提前量和调校去重，整批超出容量时保留原库。
- Maximum 8 laps, 32 KiB of UTF-8. Extra fields are rejected. Browser imports merge after confirmation, skip duplicates and leave the existing list intact on overflow. Empty libraries are valid storage but cannot be scored.

## 模块 / Modules

| Files | Responsibility |
| --- | --- |
| [physics.js](physics.js) · [pit.js](pit.js) | 固定步长、提前松手、预判、回放链接 / Fixed ticks, cuts, forecast, links |
| [lapset.js](lapset.js) · [lab.js](lab.js) | 记录格式、逐门复测、浏览器存储、搜索与成绩表 / Schema, scoring, storage, search and reports |
| [tuning.js](tuning.js) · [retest.js](retest.js) | 本地反馈试算与复测界面 / Local suggestions and retest UI |
| [app.js](app.js) · [coast-map.js](coast-map.js) | 试驾、时间线、交接与地图 / Controls, timeline, handoff and map |
| [coast.js](coast.js) · [broadcast.js](broadcast.js) | 原创赛道、车辆、分屏和战报 / Original artwork, split view and cards |
| [kit.js](kit.js) · [build.cjs](build.cjs) | 离线 HTML、项目 ZIP、Skill 和校验和 / Packaging and checksums |

修改玩法时，保留失败案例并记录改变的行为。修改界面时，核对中英文、触屏和键盘。引用实测数字时，写明输入、基准、搜索范围和代价。请勿提交 `dist/`、个人回放或浏览器配置。

For behavior changes, include a failing input and a regression test. For UI changes, check both languages, touch and keyboard. State the input, baseline, search limits and tradeoffs behind any measured result. Keep `dist/`, personal recordings and browser profiles out of commits.
