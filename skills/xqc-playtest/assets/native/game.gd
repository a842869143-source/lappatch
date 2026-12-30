extends RefCounted

# Call the project's own simulation here. Do not duplicate mechanics just for a test.
const GAME_ID := "dash"

static func reset(params: Dictionary, seed_value: int) -> Dictionary:
	return {"x": 0, "energy": 8 + seed_value % 3, "ready": 1,
			"cost": params.cost, "cooldown": params.cooldown}

static func step(state: Dictionary, actions: Array, tick: int) -> void:
	state.energy = min(10, state.energy + int(tick % 2 == 0))
	for action in actions:
		if action.size() != 3 or action[1] != "dash" or (action[2] != -1 and action[2] != 1):
			state.invalid = true
			return
		if tick >= state.ready and state.energy >= state.cost:
			state.x += action[2] * 4
			state.energy -= state.cost
			state.ready = tick + state.cooldown

static func observe(state: Dictionary) -> Dictionary:
	if state.has("invalid"):
		return {}
	return {"x": state.x, "energy": state.energy}
