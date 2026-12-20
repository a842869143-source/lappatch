# 清空搜索框后，旧提示又回来了

输入「青」，再输入「青海」。如果第二次请求先完成，第一次的结果会把新提示覆盖掉。下面是原问题的最小复现。

```js
module.exports = function makeSuggestions(api, show) {
  return async text => {
    if (!text.trim()) { show([]); return; }
    const rows = await api(text);
    show(rows.slice(0, 5));
  };
};
```

[修复版](search.js) 给每次输入分配递增编号，清空时也更新。结果返回时，只有最新编号可以刷新提示。只核对关键词会漏掉「青 → 青海 → 青」这种情况。

在仓库根目录用 Node.js 运行[测试](search.test.cjs)，无需联网或安装依赖。

```sh
node examples/search/search.test.cjs
```

测试手动控制返回顺序，验证三件事。

- 旧请求最后完成时，仍显示新关键词的前五条结果。
- 清空输入框后，旧请求无法让提示重新出现。
- 删回相同关键词时，等待最新结果期间不会闪回旧提示。

修复版应通过全部三项。要对比改前效果，可在副本中用上面的代码替换 `search.js`，再运行同一条命令。
