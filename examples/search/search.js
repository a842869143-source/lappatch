// Public query suggestion toy. Called by the UI on every input event, including clear.
module.exports = function makeSuggestions(api, show) {
  let latestInput = 0;
  return async text => {
    const inputId = ++latestInput;
    if (!text.trim()) { show([]); return; }
    const rows = await api(text);
    if (inputId !== latestInput) return;
    show(rows.slice(0,5));
  };
};
