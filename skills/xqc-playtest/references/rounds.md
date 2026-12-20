# Three ways to turn a complaint into a test

## An exported LapPatch folder

Read the user's goal, then inspect `garage.js` and `physics.js`. The compressed trace stores frames of left, neutral and right input. Run `node check.cjs` from the game folder, retain the original output, then tune one time constant. Rerun and check both the provided trace and a second trace with earlier releases. Keep gate positions, speed and hit radius fixed. A change to `coast` can reduce release drift and still miss a gate. Compare the result in `index.html` before recommending a default.

## “The page jumps when I open a row”

Start in a scrolled list. Capture the focused row, its top coordinate and the disclosure state. Expand by keyboard, then collapse and repeat close to the bottom at narrow width. Preserve keyboard focus and readable content. A fixed pixel height that clips long titles fails even if the coordinates look good.

## “Make a music toy that answers me”

Start with a short rhythm the player taps and an audible reply after release. Keep a visual beat trace for muted devices. Use identical taps to compare two replies. Try an uneven rhythm or an interrupted recording before adding more instruments. Leave the user with one tiny performance they can repeat.

## 可复制的第一句话

> 我想做一个能玩的最小版本。让我按一次就看到结果。先实现这个动作，保留能重来的入口，再告诉我怎么试。

> 刚才我一松手，它还在往左跑。按住时的速度别动。用刚才那段操作看改前改后，再挑一个可能让改法翻车的例子。
