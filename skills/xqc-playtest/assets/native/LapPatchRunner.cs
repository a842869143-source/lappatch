// Requires Newtonsoft.Json. No dependency on the Unity editor or a particular scene tree.
using System;
using System.IO;
using System.Text;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace LapPatch {
    public interface IReplayModel {
        string GameId { get; }
        void Reset(JObject settings, int seed);
        void Step(JArray events, int tick);
        JObject Observe();
    }

    public static class LapPatchRunner {
        static JArray Play(Func<IReplayModel> create, JObject settings, JObject item) {
            var game = create();
            game.Reset((JObject)settings.DeepClone(), (int)item["seed"]);
            var queue = (JArray)item["events"].DeepClone();
            int i = 0;
            var frames = new JArray();
            for (int t = 1; t <= (int)item["steps"]; ++t) {
                var actions = new JArray();
                while (i < queue.Count && (int)queue[i][0] == t) actions.Add(queue[i++]);
                game.Step(actions, t);
                frames.Add(game.Observe().DeepClone());
            }
            return frames;
        }
        public static void Capture(string source, string target, Func<IReplayModel> create) {
            if (new FileInfo(source).Length > 33554432) throw new InvalidDataException("Plan too large");
            JObject plan;
            using (var file = File.OpenText(source))
            using (var reader = new JsonTextReader(file) { DateParseHandling = DateParseHandling.None })
                plan = JObject.Load(reader);
            var suite = (JObject)plan["suite"];
            if ((string)plan["format"] != "lappatch-plan/1" || (string)suite["game"] != create().GameId)
                throw new InvalidDataException("Wrong plan or game ID");
            var cases = (JArray)suite["cases"];
            var settings = (JArray)plan["params"];
            if (cases.Count > 64 || settings.Count > 514) throw new InvalidDataException("Invalid plan");
            int count = 0;
            foreach (var item in cases) {
                int steps = (int)item["steps"];
                if (steps < 1 || steps > 12000) throw new InvalidDataException("Invalid length");
                count += steps;
            }
            if (count * settings.Count > 120000) throw new InvalidDataException("Narrow the grid");
            var runs = new JArray();
            foreach (JObject p in settings) {
                var traces = new JArray();
                foreach (JObject item in cases) {
                    traces.Add(new JObject {
                        ["id"] = item["id"], ["frames"] = Play(create,p,item),
                        ["repeat"] = Play(create,p,item)
                    });
                }
                runs.Add(new JObject { ["params"] = p, ["traces"] = traces });
            }
            var result = new JObject { ["format"] = "lappatch-runs/1", ["plan"] = plan, ["runs"] = runs };
            using (var stream = File.Open(target, FileMode.CreateNew, FileAccess.Write))
            using (var writer = new StreamWriter(stream, new UTF8Encoding(false)))
                writer.Write(result.ToString(Formatting.None));
        }
    }
}
