  // EXIT GAME on the options screen. In a browser the game asks to start a new game there, and CONFIRM wipes the career. In
  // the app the same button saves and goes back to the list of saves. Make it do that here too.
  // The button keeps its own copy of what it runs, so the question is what gets caught: instead of asking, run the button's
  // code once more as the app would.
  function installExit(hooks) {
    const key = Object.keys(window).find((k) => { const fn = read(window, k); return typeof fn === 'function' && source(fn).includes('"msg_NewGame"'); });
    const s = key ? source(window[key]) : '', flag = /global\.(\w+)/.exec(s), asks = /(\w+)\(\s*\w+,\s*\w+,\s*"",\s*\w+\(\w+,\s*\w+,\s*"msg_NewGame"\)/.exec(s);
    const ask = asks && read(window, asks[1]), words = hooks.words && read(window, hooks.words);
    if (!flag || typeof ask !== 'function' || typeof words !== 'function') { console.warn('[brb] EXIT GAME button not found: it still starts a new game'); return; }
    const exit = window[key], name = flag[1];
    window[asks[1]] = function (self, other, title, question) {
      const wipes = hooks.safe(() => window.global[name] && question === words(self, other, 'msg_NewGame'), false);
      if (!wipes) return ask.apply(this, arguments);
      window.global[name] = false;
      try { return exit.call(this, self, other); } finally { window.global[name] = true; }
    };
  }
