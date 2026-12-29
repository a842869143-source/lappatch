# LapPatch · Sunset Coast & Moonrise Bay

Try the three steering patches on the standard recording and again with earlier releases. Keep the speed, timing, gate geometry and controls intact. Find a coast setting that clears both recordings, then see if you like it when you drive. Run `node check.cjs` to reproduce both cases. Use `node check.cjs --map` to retest the original inputs at 19 release timings. Pick a boundary and try the value one millisecond outside it. Report the first failed gate and any change in glide.

原车松手后仍然横移。保留速度、按键和判定范围，尝试找到一组让示例和提前松手都能通过的手感。相同操作可以帮助排查问题，再用 `node check.cjs --map` 找出能覆盖不同松手时机的范围。选一个边界值，多改或少改 1 ms，观察最先漏掉哪道门，以及滑行量改变了多少。最后亲手开一次。
