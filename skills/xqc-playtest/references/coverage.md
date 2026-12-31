# Test the edges of a successful replay

## 为什么一局全过还会不好玩

在《月环哨站》里，冷却 8 帧、每发消耗 20 的设置能通过原有 4 项检查。把连射的**第二次开火**提前或推迟 1–2 帧，五个时机里只有原时刻能过。将四种新操作加入原测试集，锁住每发消耗再搜索，冷却 6 帧可以通过全部 12 项检查。单独保留的 `convoy` 验证场景也依然通过。

| 冷却 Cooldown | 五个开火时机 Timing samples | 完整检查 Full checks | 备用电量 Reserve |
| ---: | ---: | ---: | ---: |
| 8 | 1/5 | 4/12 | 78 |
| 7 | 3/5 | 8/12 | 78 |
| 6 | 5/5 | 12/12 | 78 |

这是固定模拟步上的脚本测试。五档时机只改变一个动作，不测触屏延迟、画面帧率或玩家偏好。冷却 4 和 5 也能过，但从 8 改到 6 改动更小。

## 换成自己的游戏

1. 用 `--case` 选择一条已有操作。`--event 2 --radius 2` 让第二个动作前后各移动两步，省略 `--event` 会一起平移整段操作。检查目标和截止时刻保持不变。
2. 卡牌、棋盘等按回合执行的游戏可先只用 `--seeds 3,7,11` 换种子。工具不会自动改选目标，遇到非法操作应检查适配器。
3. 看 `First miss` 找到首个未达标的检查，`First regression` 会单独标出原先通过、现在失败的检查。越界、打乱操作顺序或占用保留样本的组合会列入跳过项，不计为通过。
4. 用 `variants … --extend` 把新操作纳入原测试集。试出可行参数后，对完整测试集再跑一次。修改启动默认值后用 `--check-defaults` 核实新值确实生效。

## Reproduce it in a new project

From the **full skill directory**, run `node scripts/playtest.cjs init Orbit --game orbit` and enter `Orbit`. The generated game starts at cooldown 8 and drain 20. Use a fresh name for each output file.

~~~sh
node playtest.cjs run suite.json ./game.js --case burst --event 2 --radius 2
node playtest.cjs variants suite.json --case burst --event 2 --radius 2 --extend --out robust.json
node playtest.cjs run robust.json ./game.js --lock drain --search --save before.json
node playtest.cjs run robust.json ./game.js --before before.json --lock drain --set cooldown=6 --require-all --save tuned.json
node report.js tuned.json --before before.json --out timing.html --lang en
~~~

The first command tests five different timings, with two checks per timing. The third starts with four original checks and eight extra checks. It ranks candidates on the tuning cases and checks the winner on the reserved scenario. The last two commands verify the selected setting against the saved build and create a local [interactive report](report.md).

`--set` only affects the test. To ship a change, update your real startup defaults, run the accepted setting again with `--check-defaults` and try the controls. Never move a check or change its goal just to make a timing pass.

## Choose the input

- `--case ID` selects exactly one source case. Use it with `run`, `demo`, `variants` or `plan`. Existing checks, step count, seed and clock stay fixed unless you explicitly supply a seed list.
- `--event 2` moves the second action in the ordered list, counting from 1. `--event all` shifts the entire sequence and preserves spacing. This is the default. Consecutive actions may land on one step without reordering.
- `--radius 2` tests every offset from −2 to +2 including zero. For a sparse list use `--offsets -4,-1,0,3` instead. Each offset uses the suite clock. A gap in the tested sequence always starts a separate window.
- `--seeds 5,6,7` uses those seeds exactly, including the original only if listed. With no timing options, the offset is zero. For turn-based games with one required action per turn, try seeds alone. Use seeds the underlying game supports. Changing a seed does not remap actions to new enemies.
- To test a particular seed and timing, combine both options. The runner tests all requested pairs in ascending seed and offset order. Each run replays the same actions twice. A mismatch invalidates the result.
- `variants` writes a normal [suite](protocol.md). Without `--extend` the file contains only the requested samples. With `--extend` it preserves all original cases and appends unique variants. Matching seed, step count, role, actions and checks count once even if a stored replay has a different name.

Quick examples from the **full skill directory** use the intentionally regressed demos.

~~~sh
node scripts/playtest.cjs demo jump --case late --radius 4
node scripts/playtest.cjs demo jump --case ceiling --event 2 --offsets -2,-1,0,1,2 --markdown
node scripts/playtest.cjs demo duel --case counter --seeds 5,6,7 --json
~~~

## Read the evidence

A timing passes only if all its checks pass. The first miss is the first failed trial check in sweep order. The first regression is the first previously passing check that now fails. A miss can be shared by both builds. Pin the same goal and validate the complete suite before keeping an improvement.

The unchanged original retains its ID and provenance. Changed actions or seeds are marked `generated` and inherit the source role. Verification cases cannot select a tuning candidate. A sweep of only verification cases cannot run `--search`. Keep a fresh verification set if you repeatedly inspect the old one.

Skipped points are listed separately and never counted as passes.

| Reason | Interpretation |
| --- | --- |
| `range` | An event would fall before step 1 or after the final step. |
| `order` | A shifted action would overtake another action. |
| `holdout` | A tuning variant would use a verification-only seed, or a generated variant would reproduce the other role’s seed and action sequence. |

The adapter remains responsible for game-specific legality. Rejected inputs and invalid data exit 2. The tool never silently drops an adapter error. `--strict` exits 1 for a regression. `--require-all` exits 1 for any missed check or explicitly skipped point in a direct sweep. If every point is invalid, the sweep exits 2. An exported suite can only represent actual cases, so check skip notices when generating files.

Use at most 64 requested seed × offset pairs. Every [suite and plan limit](protocol.md) still applies. Narrow the range when the expanded set or parameter grid is too large. An isolated sweep can fit a simulation budget even if the complete grid does not. Reduce the grid before discarding a regression case.

## Existing browser games

Load `replay.js` after connecting the [real game adapter](protocol.md). Keep the sweep and combined suite separate so that the two denominators remain meaningful.

~~~js
const batch = Playtest.variants(suite, {
  caseId: 'burst', event: 2, offsets: [-2,-1,0,1,2]
})
const trial = Playtest.run(game, batch.suite)
const coverage = Playtest.coverage(batch, trial)
console.table(coverage.windows)
console.log(coverage.firstMiss, coverage.firstLoss, coverage.skipped)
const combined = Playtest.extend(suite, batch)
const checked = Playtest.run(game, combined, {search:true, lock:['drain']})
console.log(checked.search.best)
~~~

Pass the report from the same batch to `coverage`. Summary files alone cannot prove which inputs ran. Save the raw runs for independent inspection. `extend` returns a fresh combined suite. The original cases and settings are not mutated.

When adding your own discrete alternatives, compare validated cases with `Playtest.sameRoute(a,b)` to detect the same seed and actions. `Playtest.equivalent(a,b)` additionally compares duration, role and ordered checks. Both ignore the case ID, source label and object key order. The order of simultaneous actions still matters.

## Python, Godot and C#

A [native runner](engines.md) reads an ordinary plan. In the generated Python dash project, move just the second dash and score the resulting runs.

~~~sh
node playtest.cjs plan suite.json --case gap --event 2 --radius 2 --out dash-plan.json
python -B runner.py dash-plan.json dash-runs.json
node playtest.cjs score dash-plan.json dash-runs.json --source suite.json --case gap --event 2 --radius 2
~~~

For other engines replace the middle command with the appropriate runner. Passing `--source` and the same sweep options to `score` lets it reconstruct the sample labels and check the measured plan against the source cases. Without them it reports the normal per-check results.
