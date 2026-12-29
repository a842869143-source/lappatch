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
