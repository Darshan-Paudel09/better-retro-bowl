  // If the game itself stops on an error, say what it was on the screen, for a screenshot. The page has no easy console.
  let crashNote = null;
  window.addEventListener('error', (e) => {
    const from = String(e.filename || ''), said = String((e.error && (e.error.stack || e.error.message)) || e.message || '');
    if (crashNote || !(/RetroBowl/i.test(from) || /stacktrace|\b_?brb/.test(said + e.message))) return;     // ads throw errors too
    const calls = [...`${e.message} ${said}`.matchAll(/function ?(\w+)\(/g)].map((m) => m[1]).slice(0, 8).join(' < ');
    let sky = null;
    try { sky = window.__brb.sky && window.__brb.sky(); } catch (err) { /* no match */ }
    crashNote = document.createElement('div');
    crashNote.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483647;background:#8a0000;color:#fff;font:14px monospace;padding:10px;border:2px solid #fff;cursor:pointer;white-space:pre-wrap;word-break:break-word';
    crashNote.textContent = `GAME ERROR. Screenshot this, then refresh. Click to hide.\n${String(e.message || said).slice(0, 260)}\nat ${from.split('/').pop()}:${e.lineno}  ${calls}\nscreen ${room ? room() : '?'}  weather ${JSON.stringify(sky)}  on: ${Object.keys(settings).filter((k) => settings[k] === true).join(' ')}`;
    crashNote.addEventListener('click', () => crashNote.remove());
    document.body.append(crashNote);
  });
