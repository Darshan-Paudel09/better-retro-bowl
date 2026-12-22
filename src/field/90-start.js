  if (window.__brbField) return;
  window.__brbField = true;
  const started = Date.now();
  (function attempt() {
    const found = document.querySelector('canvas') ? discover() : 'canvas';
    // Nearly everything shown on players needs the game's drawing, so give it a little time to be there.
    const drawing = window.__brb && window.__brb.sprites && window.__brb.sprites();
    if (typeof found === 'object' && !drawing && Date.now() - started < 10000) setTimeout(attempt, 500);
    else if (typeof found === 'object') { install(found); installCamera(found); installTidy(); }
    else if (Date.now() - started < 60000) setTimeout(attempt, 500);
    else if (found !== 'canvas') console.warn('[brb] could not find:', found);
  })();
