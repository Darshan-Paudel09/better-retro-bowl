  // Room for BADGES and BY SEASON in the row of buttons at the bottom of a player's pages. The game's own buttons move over
  // and get a little narrower. Everything is in the game's half pixels.
  const ROW_Y = 232, ROW_H = 34, BACK_ENDS = 41;               // the row, and where its back arrow ends
  const OWN_ROW = [96, 192, 288, 384];                         // BENCH, STATS, MEETING and TRADE
  const ROW_OF_FIVE = { left: 48, step: 87, wide: 74 };
  const STAT_TABS = [316, 397], STAT_TABS_TO = [[327, 78], [408, 67]];  // the two kinds of stats. RECEIVING needs the wide one
  const MEDALS = [67, 111, 155, 199, 243, 289], MEDALS_TO = [64, 98, 129, 165, 201, 240];     // RINGS to RBMVP, the middle of each
  const MEDALS_Y = [241, 255], COUNT_X = 3;                    // the names, and the numbers under them, a little to the right

  function installButtonRows(N, hooks) {
    const mod = window.__brb, none = () => null;
    mod.editing = () => false;
    const buttonId = listed('ui_selectable'), textIds = ['obj_text', 'obj_text_exp'].map((name) => listed(name)), narrow = listed('spr_button_74');     // the game's own narrower button
    mod.badgeSpot = mod.seasonSpot = none;
    if (!hooks.all || !hooks.shownKey || buttonId < 0 || textIds.includes(-1) || narrow < 0 || typeof N.sprite_index !== 'string' || typeof N.image_xscale !== 'string' || typeof N.layer !== 'string' || !hooks.layerShown) {
      console.warn('[brb] bottom row not found: no BADGES or BY SEASON button');
      return;
    }
    const editorId = Number(hooks.editorId);
    mod.editing = () => { try { return editorId > 0 && Object.keys(window[hooks.all](editorId) || {}).length > 0; } catch (e) { return false; } };
    const every = (id) => Object.values(window[hooks.all](id) || {}).filter((o) => o && typeof o === 'object');
    const layerShown = window[hooks.layerShown];
    // The page holds buttons for every occasion, on layers it shows and hides.
    const row = () => every(buttonId).filter((b) => b.y === ROW_Y && b.x > BACK_ENDS && b[hooks.shownKey] && layerShown(b[N.layer])).sort((a, b) => a.x - b.x);
    const at = (list, xs) => list.length === xs.length && list.every((b, i) => b.x === xs[i]);
    // Where BADGES goes, or null: never while a player is being upgraded, or after it until you leave his page.
    let upgraded = null;
    mod.leftProfile = () => { upgraded = null; };
    mod.badgeSpot = () => {
      const his = mod.badges && mod.badges.profile(), { left, step, wide } = ROW_OF_FIVE;
      if (!his) return null;
      if (his.upgrading) upgraded = his.id;
      if (upgraded === his.id) return null;
      const buttons = row(), moved = OWN_ROW.map((_, i) => left + (i + 1) * step);
      if (at(buttons, OWN_ROW)) buttons.forEach((b, i) => { b[N.sprite_index] = narrow; b.x = moved[i]; });
      else if (buttons.length && buttons[0].x >= left + step) return [buttons[0].x - step, ROW_Y, wide, ROW_H];     // room as it is
      else if (!at(buttons, moved)) return null;
      return [left, ROW_Y, wide, ROW_H];
    };
    // Where BY SEASON goes: after the awards.
    mod.seasonSpot = () => {
      const tabs = row();
      if (!tabs.length) return [385, ROW_Y, 90, ROW_H];
      if (at(tabs, STAT_TABS)) {
        tabs.forEach((b, i) => { const [x, wide] = STAT_TABS_TO[i]; b[N.image_xscale] *= wide / b[N.sprite_width]; b.x = x; });
        for (const words of textIds.flatMap(every)) {
          const line = MEDALS_Y.indexOf(words.y), i = line < 0 ? -1 : MEDALS.indexOf(words.x - line * COUNT_X);
          if (i >= 0) words.x = MEDALS_TO[i] + line * COUNT_X;
        }
      } else if (!at(tabs, STAT_TABS_TO.map(([x]) => x))) return null;
      return [264, ROW_Y, 60, ROW_H];
    };
    // The game builds the whole page again for another player or kind of stats. Every button asks for its layer before the
    // page is drawn, so move them then: any later and they are seen jumping over.
    let movedAt = 0;
    const words = hooks.words && window[hooks.words];
    if (words) window[hooks.words] = function () { movedAt = 0; return words.apply(this, arguments); };       // a new page starts with its words, right after the old one
    window[hooks.layerShown] = function () {
      const now = performance.now();
      if (now - movedAt > 5) {
        movedAt = now;
        hooks.safe(() => {
          const page = mod.roomName ? mod.roomName() : '';
          if (page === 'rm_profile_player') mod.badgeSpot();
          else if (page === 'rm_stats_player') { if (mod.statTabs) mod.statTabs(true); mod.seasonSpot(); }
        });
      }
      return layerShown.apply(this, arguments);
    };
  }
