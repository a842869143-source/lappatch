extends SceneTree

# godot --headless --path . --script runner.gd -- plan.json runs.json
const Game := preload("game.gd")

func run_case(settings: Dictionary, scenario: Dictionary) -> Array:
	var state = Game.reset(settings.duplicate(true), int(scenario.seed))
	var events: Array = scenario.events.duplicate(true)
	var index := 0
	var frames := []
	for tick in range(1, int(scenario.steps) + 1):
		var actions := []
		while index < events.size() and events[index][0] == tick:
			actions.append(events[index])
			index += 1
		Game.step(state, actions, tick)
		frames.append(Game.observe(state).duplicate(true))
	return frames

func _initialize() -> void:
	# Fail closed even on a script error in an adapter.
	quit(2)
	var args := OS.get_cmdline_user_args()
	if args.size() != 2 or FileAccess.file_exists(args[1]):
		printerr("Pass a plan and a new output path after --")
		return
	var src := FileAccess.open(args[0], FileAccess.READ)
	if src == null or src.get_length() > 33554432:
		printerr("Cannot read plan")
		return
	var plan = JSON.parse_string(src.get_as_text())
	if not plan is Dictionary or plan.get("format") != "lappatch-plan/1" or plan.suite.game != Game.GAME_ID:
		printerr("Wrong plan or game ID")
		return
	var count := 0
	for scenario in plan.suite.cases:
		if scenario.steps < 1 or scenario.steps > 12000:
			return
		count += int(scenario.steps)
	if plan.params.size() > 514 or plan.suite.cases.size() > 64 or count * plan.params.size() > 120000:
		printerr("Plan exceeds step budget")
		return
	var runs := []
	for settings in plan.params:
		var traces := []
		for scenario in plan.suite.cases:
			var frames := run_case(settings, scenario)
			var again := run_case(settings, scenario)
			if frames.size() != scenario.steps or again.size() != scenario.steps or {} in frames or {} in again:
				printerr("Adapter failed on ", scenario.id)
				return
			traces.append({"id": scenario.id, "frames": frames, "repeat": again})
		runs.append({"params": settings, "traces": traces})
	var body := JSON.stringify({"format":"lappatch-runs/1", "plan":plan, "runs":runs}, "", true, true)
	var dest := FileAccess.open(args[1], FileAccess.WRITE)
	if dest == null:
		printerr("Cannot create results")
		return
	dest.store_string(body)
	dest.flush()
	if dest.get_error() == OK:
		dest.close()
		quit(0)
