"use strict";

const game = require("./game.js");
const {reset, command, rainy, fieldNames, LAST, GOAL} = game;
module.exports = {...game};

function playCLI(seed, input, output) {
  const rl = require("node:readline").createInterface({input,output});
  const keys = {"1":"sow","2":"water","3":"harvest","4":"buy","5":"night",r:"retry"};
  let s = reset({}, seed);
  const say = line => output.write(line + "\n");
  const draw = msg => {
    say("\n" + msg);
    say((s.seed === 42 ? "白原" : "青溪") + " · 第 " + s.day + "/" + LAST + " 天 " +
        (rainy(s) ? "雨" : "晴") + "  |  粮仓 " + s.grain + "/" + GOAL +
        "  |  " + s.fields.map((x,i) => "田" + (i+1) + "[" + fieldNames[x] + "]").join("  "));
    say("1 播种  2 浇水  3 收获  4 扩田(" + s.price + "粮)  5 过夜  R 重来  X 换开局  Q 退出");
    if (input.isTTY) rl.prompt();
  };
  say("《霜前六日》  第六天过夜前，拥有两块麦田和 " + GOAL + " 份余粮。");
  say("输入键位后回车。播种免费。浇水过夜后，每块田产 2 粮，每天统一收一次。");
  draw("先按 1 播种。白原空仓起步，青溪有 1 粮和首日春雨。");
  rl.on("line", line => {
    const k = line.trim().toLowerCase();
    if (k === "q") { rl.close(); return; }
    if (k === "x") { s = reset({}, s.seed === 42 ? 43 : 42); draw("已换开局，从第一天开始。"); return; }
    draw(Object.hasOwn(keys,k) ? command(s, keys[k]) : "请输入一个菜单键位。");
  });
}
module.exports.playCLI = playCLI;
if (require.main === module) playCLI(Number(process.argv[2] ?? 42), process.stdin, process.stdout);
