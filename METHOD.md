# LapPatch 实测｜松手后滑得更短，就更容易过门吗？

同一串按键下，三份改动都让原车从 **过 1 道门变为过 3 道门**。把每次松手提前 0.2 秒，滑行最短的 C 只过了中间一道。这个反例是看到答案后挑出来的，用来解释取舍。

**English summary** · Three isolated Codex sessions using the same model adjusted one steering simulator. All three settings cleared the original replay. Releasing each key 12 frames earlier cost the shortest-gliding setting two gates. We selected this example after seeing the answers. The results describe scripted inputs only.

## 两次回放

| 版本 | 松手时间常数 | 示例过门 | 示例滑行量 | 提前 12 帧过门 | 提前 12 帧滑行量 |
| --- | ---: | :---: | ---: | :---: | ---: |
| 原车 | 475 ms | ✗ ✓ ✗ | 23.5% | ✓ ✓ ✓ | 22.0% |
| A | 100 ms | ✓ ✓ ✓ | 10.4% | ✓ ✓ ✓ | 9.7% |
| B | 83 ms | ✓ ✓ ✓ | 8.8% | ✓ ✓ ✓ | 8.2% |
| C | 65 ms | ✓ ✓ ✓ | 6.9% | ✗ ✓ ✗ | 6.4% |

每组符号按第一、二、三道门排列。滑行量是松手后最多 250 ms 的平均横移距离，以半幅路宽为单位。表中各次回放都没有碰墙。

**为什么差一帧就丢两道门？** 第一、三道门都在左侧，允许的横坐标范围为 `[-0.78, -0.22]`。每段提前 11 帧松手时，C 到达这两道门的横坐标均约为 `-0.23525`。再提前一帧，两处都只到 `-0.21690`，距离入门还差约半幅路宽的 0.31%。此时 B 滑得稍远，到了 `-0.23452`，仍能通过。

## 只改松手衰减，哪些值能过关？

[打开调校地图](https://a842869143-source.github.io/lappatch/?lang=zh&lab=coast)。固定起转 165 ms、反打 220 ms，松手衰减从 30 到 650 ms 逐个整数实测。每个值依次用 0 至 18 帧的提前量回放，共 **621 × 19 = 11,799** 次。单元格记录三道门各自是否通过。只要从第 0 行到选中行有一行漏门，该列就不计入可用范围。

| 提前松手的测试范围 | 全程过三门的衰减 | 可用整数值 | 离 65 ms 最近的值 |
| --- | --- | ---: | ---: |
| 0–11 帧 | 50–381 ms | 332 | 65 ms |
| 0–12 帧 | 69–381 ms | 313 | 69 ms |
| 0–13 帧 | 88–381 ms | 294 | 88 ms |
| 0–18 帧 | 209–381 ms | 173 | 209 ms |

**为什么推荐试 69 ms？** 在示例提前 12 帧时，68 ms 距第一门中心约 28.02%，刚好超出上限。69 ms 把偏差收回到 27.92%，同时滑行量从 C 的 6.4% 增至 6.9%。同一个 69 ms 在提前 13 帧时又只过一道门。上界也有原因，382 ms 在原始操作下只过两道门。选择建议按距当前值的绝对距离排序，等距时取较小值。没有全部通过的值时不作推荐。

对自录操作，提前量作用于每段**随后松手**的同方向长按，保留按下的第一帧。直接反打、只按一帧和一直按到终点的动作保持不变。每次从原始记录重新计算。短按很多时，不同提前量可能生成相同按键。地图里的模拟次数不能当作独立玩家的样本量。

[分屏回放](https://a842869143-source.github.io/lappatch/?lang=zh#r=N35.L27.N84.R53.N79.L53.N149&p=165-65-220&cut=12&vs=B&f=116&night=1)的左右两辆车使用完全相同的按键。定位分歧时，先按提前量从小到大，再按门号从小到大搜索，逐门比较判定。单看总分可能漏掉两辆车各自漏不同门的情况。分屏顶栏的勾和叉只记录已驶过的门，战报下方的分数汇总整局。

**English** · We varied Coast from 30 through 650 ms in 1 ms steps. For each value we shortened each hold followed by a release by up to 0–18 ticks. Short taps retain one tick. Direct reversals and holds through the finish stay intact. A range qualifies if all three gates pass at every cut from zero to the selected limit. The nearest change from 65 ms is 69 ms for the demo through 12 ticks. It misses two gates at 13. Short holds can produce duplicate inputs. The 11,799 simulated cases come from one recording.

## 第三局为什么能发现退步？

[打开第 374 帧](https://a842869143-source.github.io/lappatch/?lang=zh&lab=suite)。在最初的两次回放之外，我们**有意构造**了第三组按键。它把示例的最后一次左转推迟 17 帧，又多按住 16 帧。第二次回放把按键缩短，第三次却在往另一边试探过门边界。

| 回放 | 原始按键 | 提前量 | C · 65 ms | 改到 69 ms |
| --- | --- | ---: | :---: | :---: |
| 示例 | `N35.L27.N84.R53.N79.L53.N149` | 0 | ✓ ✓ ✓ | ✓ ✓ ✓ |
| 早松 | 同上 | 12 | ✗ ✓ ✗ | ✓ ✓ ✓ |
| 晚打长按 | `N35.L27.N84.R53.N96.L69.N116` | 0 | ✓ ✓ ✓ | ✓ ✓ ✗ |

`L`、`N`、`R` 分别表示左转、松手、右转，数字表示连续帧数。固定起转 165 ms 和反打 220 ms。改到 69 ms 后，第二局第一、三门的偏差从 28.31% 降到 27.92%。第三局第 374 帧的偏差从 27.95% 升到 28.29%。总分从 7/9 升到 8/9，原来能过的一门丢了。

试着在 CLI 里重放。第一条打印逐门变化和搜索结果。第二条预期退出码为 1，第三条为 0。

```sh
node check.cjs --suite --tune 165-69-220 --search
node check.cjs --suite --tune 165-69-220 --strict
node check.cjs --suite --tune 170-72-220 --strict
```

### 把三个条件同时满足

搜索固定当前反打值，起转在当前值 ±20 ms 内逐个整数取值，边界限制为 30–350 ms。对每个起转值，遍历 30–650 ms 的整数松手值。只有**每局每道门**都通过的组合才入选。有一个失败即可排除这个组合。不同可用区间中间有失败值时，不把它们拼成一段。

以 165-69-220 为起点，测试 **41 × 621 = 25,461 组参数**。其中 16 个起转值存在解。原来的 165 ms 找不到全过的松手值。两个选择都要付出改变起转响应的代价。

| 方案 | 起转 / 松手 / 反打（ms） | 全过范围 | 最大偏差 | 平均滑行 |
| --- | --- | ---: | ---: | ---: |
| 只改松手 | 165 / 69 / 220 | 空 | 28.29% | 7.2% |
| 起转改动最小 | 170 / 72 / 220 | 72 ms | 27.9991% | 7.4% |
| 松手范围最宽 | 184 / 88 / 220 | 83–93 ms | 27.68% | 9.0% |

第一种全过选法优先让起转变化最小，然后选离当前松手值最近的数。第二种选可用整数最多的连续区间，取中点向下舍入。区间同宽时按第一种选法比较。距离也相同时，先取较小的起转值，再取更小的松手值。

最大偏差取所有门的偏差最大值。平均滑行把所有回放中的松手事件合在一起，再对位移取平均。没有松手时显示横线。判定用未舍入的数值，展示值接近 28% 时增加小数位。战报里的 27.9991% 对应实际偏差约 0.27999072。

这个范围只描述这些按键下的**参数余量**。一次现场操控可能改变好几个变量。模拟结果不能说明哪组更受玩家喜欢。第三局是为暴露问题而构造的，在展示时始终和真实试驾分开。

**English** · We constructed the late hold after observing the original cases. It starts the final left turn 17 ticks later and holds 16 ticks longer. At 69 ms two gates return on the early trace, and gate 3 on the late hold flips to a miss. At fixed Turn 165 ms, no integer Coast from 30 to 650 clears all three. We scanned Turn 145–185 and held Reverse at 220. The least Turn change passes at 170/72 alone. The widest interval, with proximity as a tie-breaker, is 83–93 at Turn 184. Glide averages raw travel across releases. The wider interval says nothing about player preference or tolerance to a new input sequence.

### 试驾时的白点

从当前帧复制车辆状态，保持后续输入为 0，按相同的 `tick` 逐帧算到下一道门。预测落点进入门内就提示松手。提示不会写入转向，也不会修改录制。到最后一道门后不再预测。按住方向键多走一帧就要重新计算。

## 三份回答是怎么来的

同一底座模型的三个隔离 Codex 子会话各自收到相同的玩家反馈，彼此看不到答案。每个会话只能阅读 [physics.js](physics.js)，用本地 Node.js 试跑，不能联网或改文件。允许给出起转 `turn`、松手 `coast`、反打 `reverse` 三个毫秒值。

> 我都松手了，这车怎么还在飘？帮我修一下，别改车速，也别把转向手感改坏了。

| 回答 | turn | coast | reverse | 原始理由 |
| --- | ---: | ---: | ---: | --- |
| A | 165 | 100 | 220 | 松手滑移减少过半，连续转向和直接反打手感不变 |
| B | 165 | 83 | 220 | 松手四分之一秒后横向速度降约95%，保留转向和反打手感 |
| C | 165 | 65 | 220 | 松手约150毫秒横速降九成，起转和反打参数不变 |

示例按键在收集回答前已写入模拟器，依次为左转 27 帧、右转 53 帧、左转 53 帧，中间有松手间隔。收齐回答后，保持每段按下时刻不变，逐一试了提前 1 至 12 帧松手。**提前 0 至 11 帧，A、B、C 都过了三道门**。提前 12 帧时，三段按键缩短为 15、41、41 帧，首次出现分差，于是选作第二次回放。这是事后搜索，不能当作盲测或用来估计玩家成功率。

## 模拟器怎么算

- 每秒 60 帧，一局 480 帧。输入 `u` 为左转 −1、松手 0 或右转 1。初始横坐标和横向速度均为 0。三道门分别在第 116、240、374 帧判定，中心为 −0.5、0.5、−0.5，距中心不超过 0.28 即通过。
- 松手时选用 `coast`，按键时若 `u × v < -0.01` 则用 `reverse`，其余用 `turn`。记选中的毫秒值为 τ，每帧先更新 `v ← v + (1.26u − v) × (1 − exp(−1000 / (60τ)))`，再更新 `x ← x + v / 60`。触及 ±0.96 时位置被限制在边界，横向速度清零。
- 从有方向输入切换到 0 算一次松手。记录接下来 15 帧、再次按键或回放结束三者中最早时刻与松手时的横坐标差绝对值。对各次松手取平均，乘 100，保留一位小数。没有松手时返回 `null`。

连续松手且没有碰墙时，横向速度在 `t` 毫秒后剩下原来的 `exp(−t / coast)`。B 在 250 ms 后减速约 95.1%，C 在 150 ms 后减速约 90.1%。这是**速度衰减**，表中比较的是**移动距离**。三份回答都保留了按住时的目标横向速度和起转、反打参数，但松手后的剩余速度会影响下一次转向。模拟器按固定帧数推进，没有真实车辆的纵向动力学，也没有玩家手感评分。

## 本地复现

在项目根目录运行 `node check.cjs`，无需安装依赖。它会核对两次回放的过门数。`recorded` 和 `selected` 分别来自 [garage.js](garage.js) 保存的按键和调校，会随导出项目变化。

在同一目录运行 `node check.cjs --map` 可打印可用范围。程序读取当前项目 `garage.js` 中的原始按键、起转和反打参数。导出时 `run` 保存本次生效的按键，`take.base` 保存提前松手之前的原始按键，便于重复测试。改写 `run` 使其与 `take` 不再对应时，程序从新记录重新计算。

要复查如何挑出反例，在同一目录运行下面的命令。每行依次输出提前帧数、原车及 A/B/C 的过门数、C 在第一和第三道门的横坐标。

```sh
node -e "
const L = require('./physics.js');
const P = require('./pit.js');
for (let d = 0; d <= 12; d++) {
  const keys = P.release(L.demo, d);
  const runs = [475, 100, 83, 65].map(coast => L.simulate(keys, { ...L.stock, coast }));
  const x = [116, 374].map(f => runs[3].path[f].x.toFixed(5));
  console.log(d, ...runs.map(r => r.score), ...x);
}"
```

## 灵感来源

- [xQc Gaming 试驾和修车，2:18:42](https://www.youtube.com/watch?v=jNshDparTv8&t=8322s) 与 [驾驶反馈，8:23](https://www.youtube.com/watch?v=TX7pBc03TPs&t=503s) 让我们把第一步定为让玩家立刻试一次。
- [xQc 主频道同题开发，0:10](https://www.youtube.com/watch?v=WExBE9BEEzc&t=10s) 展示了启动五个工作室的画面。LapPatch 把问题缩小到同一辆车的三个参数。

固定输入回放、用提前松手寻找反例和 `xqc-playtest` 都是本项目的教学设计。文中的示范需求由项目作者撰写，未引用主播原话。
