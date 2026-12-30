// A single set of gameplay rules for the browser, terminal and automated checks.
(function(game) {
"use strict";

const PRICE = 4; // 第二块地的一次性费用
const LAST = 6, GOAL = 10;
const fieldNames = ["待播", "缺水", "已浇", "成熟"];

function reset(params = {}, seed = 42) {
  if (Object.keys(params).some(k => k !== "price")) throw Error("不支持此参数");
  if (![42,43].includes(seed)) throw Error("请选择开局 42 或 43");
  const price = params.price ?? PRICE;
  if (!Number.isSafeInteger(price) || price <= 0) throw Error("价格须为正整数");
  return {seed, price, day: 1, grain: seed % 2, fields: [0], lastHarvest: 0,
          bought: 0, earned: 0, result: "playing"};
}

function rainy(s) { return s.seed === 43 && s.day === 1; }

function command(s, action) {
  if (action === "retry") {
    Object.assign(s, reset({price:s.price}, s.seed));
    return "新一轮开始。";
  }
  if (s.result !== "playing") return "本局已结束。输入 R 重来。";
  let message;
  switch (action) {
    case "sow": {
      if (!s.fields.includes(0)) return "没有空地。";
      s.fields = s.fields.map(x => x || (rainy(s) ? 2 : 1));
      message = rainy(s) ? "春雨浇透了新苗。" : "播种完成，记得浇水。";
      break;
    }
    case "water": {
      if (!s.fields.includes(1)) return "没有缺水的苗。";
      s.fields = s.fields.map(x => x === 1 ? 2 : x);
      message = "浇好了，过夜就能成熟。";
      break;
    }
    case "harvest": {
      if (s.lastHarvest === s.day) return "今天已收过粮。";
      const count = s.fields.filter(x => x === 3).length;
      if (!count) return "还没有成熟的麦子。";
      s.fields = s.fields.map(x => x === 3 ? 0 : x);
      s.lastHarvest = s.day;
      s.grain += count * 2;
      s.earned += count * 2;
      message = "收完 " + count + " 块田，入仓 " + count * 2 + " 份粮。";
      break;
    }
    case "buy": {
      if (s.bought) return "两块田都归你了。";
      if (s.grain < s.price) return "扩田还差 " + (s.price - s.grain) + " 份粮。";
      s.grain -= s.price;
      s.bought = s.day;
      s.fields.push(0);
      message = "拿下第二块田！今天就能播种。";
      break;
    }
    case "night": {
      if (s.day === LAST) {
        s.result = "lost";
        return "霜降封田，没赶上交粮。按 R 重来。";
      }
      s.day++;
      s.fields = s.fields.map(x => x === 2 ? 3 : x);
      message = s.fields.includes(3) ? "麦穗金黄，可以收了。" : "天亮了。";
      break;
    }
    default: throw Error("未知操作 " + action);
  }
  if (s.bought && s.grain >= GOAL) {
    s.result = "won";
    message += " 两块麦田，满仓过冬！按 R 再玩。";
  }
  return message;
}

function observe(s) {
  return {day:s.day, grain:s.grain, plots:s.fields.length, bought:s.bought,
          wet:s.fields.filter(x => x === 2).length,
          ripe:s.fields.filter(x => x === 3).length,
          lastHarvest:s.lastHarvest, earned:s.earned, result:s.result};
}

function step(s, actions) {
  for (const [, verb] of actions) command(s, verb);
}

Object.assign(game,{id:"wheat", reset, step, observe, command, rainy, fieldNames, LAST, GOAL});
})(typeof module==="object"?module.exports:(globalThis.Frost={}));
