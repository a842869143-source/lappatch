# From player language to a game test

Ask what the player does and what they can see. When a small reversible assumption is sufficient, build and try it. Use the original genre. Art direction, enemy behavior and interactions belong to that game. Extract a few logical actions for tests.

| Player request | First playable loop | Replay and measure | Protect |
| --- | --- | --- | --- |
| “I hit jump, why did I fall?” | Run, jump a gap, land, restart | Inject jump on the last supported frame, then 1–6 ticks later. Record landing and head clearance | No second air jump, still clear low ceilings |
| “Holding fire feels sticky” | Aim at moving targets, fire, reload | Replay trigger edges and aim vectors. Inspect shot frames and hits before reload | Ammo conservation, cancel and line of sight |
| “The dodge doesn't work at the last second” | One enemy telegraph, dodge, counter | One tick before, on, after impact. Track damage, recovery and stamina | No invulnerability while stunned |
| “Make a survival arena” | Seed a wave, move, collect one upgrade, survive | Replay a route across fixed spawn seeds, inspect damage and enemies at deadlines | No unreachable reward or infinite healing loop |
| “A card that rewards aggression” | Draw, choose, resolve opponent, win or lose | Replay legal turns by card ID, check energy and opponent HP after resolution | A defensive line stays viable. No duplicate reward on retry |
| “I keep slipping past the switch” | A room with a switch, exit and undo | Logical moves, assert occupancy and progress after each. Include a dead end | Undo restores the exact inventory and board |
| “My tower is useless” | Place, upgrade, defend one wave | Fix path and spawns. Measure leaks, coins and kills on a slow lane and a swarm | Cheap towers should not dominate both |
| “Make dialogue choices matter” | Talk, choose, save, revisit an NPC | Branch IDs and flags after each choice, then resume a saved game | No impossible flag combinations or repeated items |
| “Make farming less grindy” | Plant, advance a day, harvest, reinvest | Same weather seeds, days to first purchase, end-of-day balance | No free repeated harvest or negative budget |
| “In 3D the camera hides the boss” | Orbit, move behind a pillar, reacquire | Capture yaw, pitch and stick vectors at fixed physics ticks. Compare visible target area or ray visibility | Verify clipping, comfort and UI separately in-engine |
| “Co-op doors get stuck” | Two players trigger one door and reconnect | Group simultaneous commands by actor with stable order. Replay authoritative ticks and a fixed packet schedule | One reward, consistent state after reconnect. Run real clients separately |

## A useful sequence

1. Keep input device details at the edge. Record actions after remapping, including press and release separately when held state matters. If device latency is the complaint, also measure the original device path. For simultaneous players record e.g. `[12,"move",{"actor":2,"x":-0.6,"y":0.1}]`. For a turn-based game one step can be a resolved move and opponent reply. Use multiple events at the same step when required.
2. Choose what you can fairly compare. Pin a spawn seed and encounter layout. If a change alters the number of random calls, use per-system random streams or a saved encounter tape. Do not infer multiplayer correctness from a simulated schedule or user preference from a win count.
3. Include a useful negative control. In a card game with two cheap actions followed by a retreat, verify remaining energy even when the battle was won. For a puzzle use a second solution with a different turn order. Keep at least one verification case outside ranking.
4. Review a visible, playable result after the checks. Confirm reset clears the camera, effects and held actions. If gameplay cannot be run deterministically, compare distributions or render captures in the host tools and label the uncertainty instead of forcing a pass here.

## Prompts to try

> $xqc-playtest 做一款俯视角守塔游戏。让我摆两种塔，挡住一波敌人，输赢都能重来。记录我的布阵，把同样的资源和刷怪顺序交给两个方案，别改敌人血量。

> $xqc-playtest 我的卡牌战斗太拖沓。保留原来的存档格式，用原卡组重放进攻和防守开局。减少空过回合，别让开局无限连击。留一组种子最后验证。

> $xqc-playtest I already have a platformer. Save the pre-edit inputs, fix jumps just after the ledge and check the low ceiling. Keep the jump height. Give me a playable build and a command that catches the old failure.
