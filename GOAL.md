# LapPatch · Sunset Coast & Moonrise Bay

## 先开一局

用示例操作找出 C 为什么早松手 12 帧就丢了两道门。在保留起转 165 ms 和反打 220 ms 的条件下，找一个通过这两组操作的松手值。保留原始按键、车速、门的位置和判定范围。

1. 运行 `node check.cjs` 复现回放。用 `node check.cjs --map` 寻找边界，试试边界外 1 ms 的值。
2. 运行 `node check.cjs --suite --tune 165-69-220 --search`。对比每道门，指出即使总分上涨也丢掉的那道门。
3. 如果必须放宽起转响应，保留原方案并说明代价。比较最小改动和最宽区间的滑行量，亲自开一次再决定。
4. 如果另附了回放库，用 `node check.cjs --suite LapPatch-laps.json --strict` 检查保存时通过的门，报告退步及原值。

## Drive first

Reproduce the demo and the 12-frame early release with `node check.cjs`. Keep inputs, speed, gate locations and hit radius fixed. Search Coast with `node check.cjs --map` at Turn 165 and Reverse 220. Test one millisecond outside the passing interval.

Run `node check.cjs --suite --tune 165-69-220 --search` and find a previously cleared gate that the higher total hides. If Turn has to change, keep the original option, compare glide for both alternatives and drive before choosing. Run `node check.cjs --suite LapPatch-laps.json --strict` if a separate lap library is available.
