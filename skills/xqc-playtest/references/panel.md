# Add tests to the game you already have

[Play the independent example](https://a842869143-source.github.io/lappatch/examples/farm/?lang=en) · [Download the working game and tests](https://github.com/a842869143-source/lappatch/releases/latest/download/Frost.zip) · [游戏演示](https://a842869143-source.github.io/lappatch/examples/farm/?lang=zh)

A browser game can keep its renderer, camera, controls and art direction. Attach the local panel only to a development page or an explicit playtest mode. It uses the same [adapter and suite](protocol.md) as the CLI. It does not interpret another game's source, read the keyboard, upload files or alter production settings.

From the skill directory, run `node scripts/playtest.cjs init Testing --engine javascript`. This copies the tools to a fresh folder without a demo project. In an existing site, use local paths to the two scripts. The example assumes you already have a synchronous `game` object and a valid `suite` with the same game ID. Keep the actual model deterministic and independent of the renderer. Each reset must make a fresh world. Do not reset a shared live scene inside the adapter.

~~~html
<aside id="tools"></aside>
<script src="./Testing/replay.js"></script>
<script src="./Testing/panel.js"></script>
~~~

~~~js
const panel = Playtest.mount(document.querySelector('#tools'), {
  game, suite, lang: 'en',
  labels: {block: 'Shield', brace: 'First strike', hp: 'Health'},
  onTry(params) { restartGame(params) }
})
~~~

The panel accepts a DOM element, the adapter and a suite object. Use the actual initialization and retry path for `onTry`. Omit this optional callback for a read-only game. Values and pinning affect independent test runs immediately. **Find setting** ranks the existing grid, **Use suggestion** fills trial values and **Play trial** invokes your handler with a copy. The panel changes no files. A verification loss blocks the suggested shortcut.

## Capture a route

When starting a recorded run, allocate a fresh recorder with a unique ID and the real seed. Write logical actions at their actual simulation steps. Call your own command handler exactly once as usual.

~~~js
const tape = Playtest.recorder('attempt-17', world.seed)
// In your existing dispatcher, after mapping a button or a network command
tape.push(1, 'guard')
tape.push(2, 'play', {card:'flame',target:2})
// Once the second turn has resolved
const recording = tape.finish(2, [
  {id:'alive',metric:'hp',at:2,op:'gte',value:1}
])
panel.addCase(recording, game.observe(world), liveParams)
~~~

Here `world` is the actual game state and `liveParams` contains the full numerical settings that produced it. Adapt the verbs and checks before recording. Include held-key releases, simultaneous inputs and empty ticks in their correct order. The code above illustrates where to hook in. Never label a simulated fixture as a player recording.

- `panel.addCase(recording, observed, liveParams)` checks the supplied final observation against replay before accepting a case. If `liveParams` is omitted, the trial must match the live settings. With only `recording` there is no live comparison. The case is then replayed under base and trial separately. Preserve a new attempt if validation fails. An error leaves the previous panel session intact.
- `panel.suite()` and `panel.runs()` return independent snapshots. The panel can save them as JSON. A search includes its measured grid until the trial or inputs change. Open the raw file in the [workshop](https://a842869143-source.github.io/lappatch/?lang=en) to inspect another build. Review local files before sharing.
- Pass a previously saved runs object as `frozen` to mount a fixed comparison against the earlier base. Both builds must use the same original cases, goals, clock and base settings. Adding recordings would invalidate this comparison. Collect extra inputs in a separate session and measure both builds again.
- `panel.destroy()` detaches the controls. No page-wide key listener or persistent state is created. Use `lang: 'zh'` for Chinese. A map of IDs to readable strings can be supplied as `labels`. The panel uses a shadow root. Optional inherited CSS variables are `--lp-bg`, `--lp-text`, `--lp-action`, `--lp-on-action` and `--lp-loss`.
- Search and replay run synchronously. Keep interactive suites small. For heavy scenes, use the [out-of-process approach](engines.md) and inspect the resulting JSON instead. The panel is a development aid, not a performance or feel benchmark.

## 中文速用

从解压的 Skill 目录执行 `node scripts/playtest.cjs init Testing --engine javascript`，把两个脚本接入你的开发页面。在 `Playtest.mount` 里给出游戏的真实规则和测试集。每次复测都要从独立状态开始，避免覆盖玩家当前进度。按键和手柄操作先转换为游戏动作，再交给 `recorder`。结束后用 `addCase` 对照实际结果。参数可以先在面板试算，只有点「用试值重开」才调用游戏提供的重开函数。

想看一个完整项目，可以打开《霜前六日》，按 `1 2 5 3 1 2 5 3 4`，目标选「买下第二块田」，点「加入复测」。同一次买田，在地价 6 时不够钱，地价 4 时能买下第二块田。脚本场景按回合组织，一回合可以有多个动作。玩家录制每按一次走一步，所以相同事件在两种记录里的步号可以不同。
