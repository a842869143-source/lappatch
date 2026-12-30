"""Replace these three functions with calls to your game's fixed-step logic."""
GAME_ID = "dash"


def reset(params, seed):
    return dict(params, x=0, energy=8 + seed % 3, ready=1)


def step(state, events, tick):
    state["energy"] = min(10, state["energy"] + int(tick % 2 == 0))
    for _, verb, direction in events:
        if verb != "dash" or direction not in (-1, 1):
            raise ValueError("Expected dash and a direction")
        if tick >= state["ready"] and state["energy"] >= state["cost"]:
            state["x"] += direction * 4
            state["energy"] -= state["cost"]
            state["ready"] = tick + state["cooldown"]


def observe(state):
    return {"x": state["x"], "energy": state["energy"]}
