# 离线复测报告 · Offline replay reports

用任意游戏的原始实测文件生成一份可交互的 HTML。收件人直接在浏览器打开，无需安装游戏、引擎、Node 或插件。报告只展示已经运行过的数据，不能执行适配器或生成新的测试结果。

**分享前检查隐私。** 报告包含原始操作、载荷、种子、规则、参数和逐步观测，包括筛选后未显示的内容。筛选不会删除数据。若只需公开检查结果，可用命令行的 `--markdown` 导出并检查表格。只打开可信来源的 HTML。

## 只交出出错的那一局

选中一项检查或点「跳到首个退步」，再选「单局复现」。复制摘要前，可以先看清它包含的标识、种子、参数、目标和这项检查的实测结果。摘要不含原始操作。下载的 `case.json` 是一份单场景测试集，保留这局全部操作和载荷、时钟、原有检查、用途及两组参数。它不带其他场景、逐步观测、游戏代码或搜索范围。分享前仍须检查。

- 在对应 JS 游戏目录运行 `node playtest.cjs run case.json ./game.js --strict`。原生引擎以 `case.json` 代替 `suite.json` 生成计划。匹配的网页模板可直接导入，用本地模板提供参数范围。
- 若报告的基准来自旧代码，单个文件无法重现旧版行为。先在旧版用上面的测试集和 `--save old-case.json` 记录基准，再在新版用同一测试集和 `--before old-case.json --strict`。旧的整套观测不能用作单局基准。
- 抽出的验证场景仍只用于验证。需要搜索参数时，另加独立调校场景，保留原有的验证用途。

## 生成报告

以下命令从包含 `report.js` 与 `replay.js` 的目录执行。首次解压 Skill 后，脚本在 `scripts/` 中。使用 Node.js 20 或更高版本，无需安装依赖。

~~~sh
node playtest.cjs demo duel --search --save runs.json
node report.js runs.json --out review.html --lang zh
~~~

打开 `review.html`。示例的总分维持在 2/4，第二回合的连招却退步了。点「首次变化」回到第一回合，切换曲线指标为 `energy` 查看剩余能量，再点「检查点」返回第二回合。点「查看优选」比较调校场景选出的参数。若提示「查看验证退步」，说明这个方案破坏了保留场景的原有结果。

已有项目使用 `playtest.cjs run … --save runs.json` 保存的文件。原生引擎直接使用执行计划后得到的 `runs.json`。如果修改前已保留旧版数据，可以用以下命令固定比较基准。

~~~sh
node report.js runs.json --before old.json --out comparison.html --lang zh --index 0
~~~

- `--before` 使用旧版记录中的第一组基准观测。游戏、时钟、原值和场景必须一致。切换到「本版原值」，可以检查相同参数在新旧代码中的差异。省略此项时，基准来自本次运行。
- `--index` 只决定打开报告时展示哪组实测数据。`0` 为本版原值，`1` 为试值（默认），`2` 起为已测参数组合。更换初始位置不会改变推荐或过滤其他结果。
- 数据必须是 `lappatch-runs/1`。通过 `playtest.cjs run --out` 或 `score --out` 保存的总结缺少逐步记录，不能用来生成这个报告。
- 输出文件必须是新路径。每份输入 JSON 至多 32 MiB。旧版场景不符、复测不一致或数据无效时，命令返回 2。生成报告成功时返回 0，即使游戏存在退步。需要阻止退步时，在测试命令中使用 `--strict`。
- 切换参数会尽量保留当前检查项、指标和步骤，方便对照。若有退步，点总分旁的「跳到首个退步」，会按报告顺序定位第一条从通过变为失败的检查项，恢复它的检查步骤和指标，同时清除挡住该项的筛选。
- 先选场景或检查项，再拖动曲线比较同一步的输入和数值。橙色实线代表当前方案，青色虚线代表基准。底部短线标记有输入的步骤。高位含义见曲线下方，缺少指标的位置留空。「首次变化」针对整个场景中任一指标，检查点的判定不会随浏览位置改变。
- 情境示例可在 [LapPatch 工作台](https://a842869143-source.github.io/lappatch/?lang=zh) 体验。

## Hand off a single case

Choose a check or **First loss**, then **Reproduce case**. Preview or copy the summary with IDs, seed, settings, goal and observed result. It omits the action stream. **Save case.json** exports a single-case suite with its raw inputs and payloads, clock, checks, role and two settings. It omits other cases, observations, adapters and search ranges. Review both before sharing.

Run `node playtest.cjs run case.json ./game.js --strict` in the matching JS project or use it as a native engine's suite. Matching workshop starters supply their own grid on import. Held-out inputs remain reserved for verification. A frozen comparison needs both original builds. Save new baseline runs using this single case on the old build with `--save old-case.json` and compare on the new build using `--before old-case.json --strict`. The full suite's runs no longer match this one-case plan.

## Export a report

From the folder containing `report.js` and `replay.js`, use Node.js 20+ with no extra packages. The first two commands below work in the full skill's `scripts/` folder. The last command assumes a previous build was measured against the same cases.

~~~sh
node playtest.cjs demo duel --search --save card-runs.json
node report.js card-runs.json --out cards.html
node report.js runs.json --before old.json --out review.html --lang en --index 0
~~~

Open the HTML file in a browser with JavaScript enabled. It contains the entire measured comparison and works offline. No game code is executed. **Review all actions and observations before sharing**, including inputs that are currently filtered out. The file itself contains executable viewer code. Only open HTML from sources you trust.

Use `lappatch-runs/1` from a JS `run --save` or any native runner. A summary from `run --out` or `score --out` lacks the required observations. The tool validates both passes before exporting, keeps one trace per measured setting and omits unrelated metadata and the earlier build's unused trial runs. Each JSON input has a 32 MiB limit. Existing files are never overwritten. Exit 0 means export succeeded. Errors return 2. Use `--strict` on the test command to fail a build on a regression.

The baseline is the first run in the earlier file if supplied. Game, clock, base settings, cases, actions and goals must match. Select **Current base** to compare those exact settings across builds. Without `--before`, the current build supplies both sides.

- Set `--index N` to open a measured setting directly. Use `0` for the current base, `1` for the trial (default), or `2` and above for measured grid points. The selected tuning candidate and other measurements stay unchanged.
- Filter by role, result, case, check or metric. Use **Find checks** to open the list on a phone.
- The initial focus favors regressions, then gains, unresolved misses and retained passes. Select a measured point to compare the same moment. A star identifies the candidate selected on tuning checks. **Inspect rejected** takes you to a held-out loss. Its parameters were never applied.
- When a setting loses a previous pass, **First loss** appears next to the score. It jumps to the first lost check in report order, restores its metric and step, and clears only filters that hide that check.
- The solid orange trace is the compared result. The dashed teal trace is the baseline. The input strip marks steps with actions. The chart plots one observation per step and leaves gaps for absent metrics. For discrete values, the caption identifies the high state. The white marker follows your cursor. The orange marker stays at the rule's checkpoint.
- **First change** uses any metric in the case, including metrics outside the current rule. Select a different metric above the graph or switch the table to **Changes only**. **Check** restores the rule's metric and original step.
- The header count and pass/fail status stay anchored to the declared checks. Scrubbing the trace cannot change them.

| Keyboard | Action |
| --- | --- |
| `/` · `Esc` | Focus search or clear the query |
| `↑` · `↓` | Previous or next visible check |
| `←` · `→` | Step back or forward |
| `A` · `D` | Previous or next step with input |
| `Home` · `End` | First or last step of the current case |

## Embed in a browser tool

Load `replay.js` before `report.js`. Pass the raw runs object, optionally an older runs object and `lang: 'en'` or `lang: 'zh'`. English is the default. The optional numeric `index` follows the same numbering as `--index`. Call the export from a deliberate user action after displaying the privacy warning. The function returns an HTML string. It never sends a file anywhere.

~~~js
const text = PlaytestReport.html(runs, {frozen: oldRuns, lang: 'en', index: 0})
const url = URL.createObjectURL(new Blob([text], {type: 'text/html;charset=utf-8'}))
const link = document.createElement('a')
link.href = url
link.download = 'review.html'
link.click()
setTimeout(() => URL.revokeObjectURL(url), 15000)
~~~

In CommonJS, `require('./report.js').html(runs, {lang: 'en'})` provides the same exporter. Every HTML file receives a fresh content policy nonce. Compare the underlying measurements when checking repeatability.
