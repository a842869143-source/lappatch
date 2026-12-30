using System;
using Newtonsoft.Json.Linq;

namespace LapPatch {
    public sealed class DashGame : IReplayModel {
        int x, energy, cost, cooldown, ready;
        public string GameId { get { return "dash"; } }
        public void Reset(JObject settings, int seed) {
            cost = (int)settings["cost"];
            cooldown = (int)settings["cooldown"];
            x = 0;
            ready = 1;
            energy = 8 + seed % 3;
        }
        public void Step(JArray events, int tick) {
            if (tick % 2 == 0) energy = Math.Min(10,energy + 1);
            foreach (JArray e in events) {
                if (e.Count != 3 || (string)e[1] != "dash" || Math.Abs((int)e[2]) != 1)
                    throw new ArgumentException("Invalid dash");
                if (tick < ready || energy < cost) continue;
                energy -= cost;
                x += (int)e[2] * 4;
                ready = tick + cooldown;
            }
        }
        public JObject Observe() { return new JObject { ["x"]=x, ["energy"]=energy }; }

        public static void Capture(string plan, string output) {
            LapPatchRunner.Capture(plan, output, () => new DashGame());
        }
#if UNITY_EDITOR
        public static void RunEditor() {
            Capture(Environment.GetEnvironmentVariable("LAPPATCH_PLAN"),
                    Environment.GetEnvironmentVariable("LAPPATCH_RUNS"));
        }
#endif
    }
}
