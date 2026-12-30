# Three ways to turn a complaint into a test

## An exported LapPatch folder

Read the user's goal, then inspect `garage.js` and `physics.js`. The compressed trace stores frames of left, neutral and right input. Run `node check.cjs` from the game folder, retain the original output, then tune one time constant. Rerun and check both the provided trace and a second trace with earlier releases. Keep gate positions, speed and hit radius fixed. A change to `coast` can reduce release drift and still miss a gate. Compare the result in `index.html` before recommending a default.

For a LapPatch export with `pit.js`, inspect `garage.run` (effective inputs) and `garage.take.base` (raw inputs, if present). Use `node check.cjs --map` to vary only Coast and compare each gate from 0 through the selected release cut. Try a neighbor just outside the qualifying interval and another release timing. Report the exact frame, gate offset, change in glide and original values. When there is no qualifying setting, keep the failing example. Do not change the gate or input trace to make it pass. Never generalize one recording to all players.

When the export contains `lapset.js`, first run `node check.cjs --suite --tune 165-69-220 --search`. The built-in fixtures were deliberately constructed. The second gains two gates while the third loses gate 3 at frame 374. Compare `170-72-220` with `184-88-220`. Both change Turn. If the user protected Turn, leave those as alternatives and say whether Coast alone worked.

For the user's own laps, run `node check.cjs --suite LapPatch-laps.json --strict --json` only if they supplied that file. A regular project ZIP carries the active lap. Identify which input set you actually tested. Exit 1 flags a previously cleared gate that now fails, even if the total went up. Exit 0 can include unchanged misses. Exit 2 means the check could not run. Use `--markdown` or `--markdown zh` in place of `--json` for a shareable table. Check what it contains before posting.

## “The page jumps when I open a row”

Start in a scrolled list. Capture the focused row, its top coordinate and the disclosure state. Expand by keyboard, then collapse and repeat close to the bottom at narrow width. Preserve keyboard focus and readable content. A fixed pixel height that clips long titles fails even if the coordinates look good.

## “Make a music toy that answers me”

Start with a short rhythm the player taps and an audible reply after release. Keep a visual beat trace for muted devices. Use identical taps to compare two replies. Try an uneven rhythm or an interrupted recording before adding more instruments. Leave the user with one tiny performance they can repeat.

## 可复制的第一句话

> 我想做一个能玩的最小版本。让我按一次就看到结果。先实现这个动作，保留能重来的入口，再告诉我怎么试。

> 刚才我一松手，它还在往左跑。按住时的速度别动。用刚才那段操作看改前改后，再挑一个可能让改法翻车的例子。

> 三局复测总分从 7 升到了 8。先找出原来能过、现在过不了的门。起转和反打别动，看看只改松手能不能解决。无解就给我看证据。

> 我在调校地图上看到 69 ms 刚好能过。保持其他条件不变，测一下 68 ms 和提前 13 帧。告诉我第一道门差了多少，换来的滑行距离又是多少。
