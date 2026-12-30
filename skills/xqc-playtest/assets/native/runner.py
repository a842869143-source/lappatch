"""Local Python bridge. Pass a plan made with playtest.cjs and a new output file."""
from copy import deepcopy
import json
from pathlib import Path
import sys
import game


def replay(settings, case):
    state = game.reset(dict(settings), case["seed"])
    queue = iter(deepcopy(case["events"]))
    event = next(queue, None)
    frames = []
    for tick in range(1, case["steps"] + 1):
        actions = []
        while event is not None and event[0] == tick:
            actions.append(event)
            event = next(queue, None)
        result = game.step(state, actions, tick)
        if result is not None:
            state = result
        frames.append(dict(game.observe(state)))
    return frames


def capture(plan):
    suite = plan["suite"]
    if plan["format"] != "lappatch-plan/1" or suite["game"] != game.GAME_ID:
        raise ValueError("Wrong plan or adapter")
    cases = suite["cases"]
    if not (1 <= len(cases) <= 64 and 2 <= len(plan["params"]) <= 514
            and all(1 <= case["steps"] <= 12000 for case in cases)
            and sum(c["steps"] for c in cases) * len(plan["params"]) <= 120000):
        raise ValueError("Plan exceeds step budget")
    runs = []
    for params in plan["params"]:
        traces = [{"id": c["id"], "frames": replay(params, c), "repeat": replay(params, c)}
                  for c in cases]
        runs.append({"params": params, "traces": traces})
    return {"format": "lappatch-runs/1", "plan": plan, "runs": runs}


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("python runner.py plan.json runs.json")
    src, dest = map(Path, sys.argv[1:])
    if src.stat().st_size > 32 * 1024 * 1024:
        sys.exit("Oversized plan")
    output = json.dumps(capture(json.loads(src.read_text(encoding="utf-8-sig"))),
                        separators=(",", ":"), allow_nan=False)
    with dest.open("x", encoding="utf-8") as target:
        target.write(output)
