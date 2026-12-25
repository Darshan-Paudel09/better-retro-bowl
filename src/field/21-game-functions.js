
  // The game's own functions behind LEGEND, WEATHER and BADGES, found by what they do before the mod wraps any of them.
  function findGameFunctions(N) {
    const g = {};
    const from = (name, s, pattern) => { if (!g[name]) { const m = pattern.exec(s); if (m) g[name] = m[1]; } };
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      if (s.includes('"catch radius fail"')) g.catching = k;                        // (player, other): can he catch it now
      if (s.includes('"s_tag_backups"')) g.tagBackups = k;                          // (game, other): marks everyone on your team who sits
      from('teCount', s.includes('"strenth"') ? s : '', /yyfequal\((\w+)\(\w+,\s*\w+,\s*3\),\s*1\)/);      // (self, other, position): how many can play there
      if (s.includes('"strenth"')) g.setUpPlayer = k;                               // (player, other): his ratings for this play
      if (s.includes('"s_update_commentary: "')) g.drive = k;                       // (match, other): one step of a drive you don't play
      if (s.includes('"Verify team data..."')) g.save = k;                         // writes the career
      from('set', s, /(\w+)\(\w+, "skill_points", 0\)/);                              // (record, name, value)
      if (fn.length === 3 && s.includes('"s_get_player_potential = "')) g.spotted = k;                // (self, other, coach): his players' potential goes up
      if (fn.length === 3 && s.includes('"flash_time"') && /"strength", 10\)/.test(s)) g.tidyPlayer = k;   // (self, other, record): checks a loaded player
      if (s.includes('"s_do_player_awards"')) {                                     // at the end of a season: MVP and the others
        g.awards = k;
        from('leader', s, new RegExp(`yyfequal\\(\\s*(\\w+)\\(\\s*\\w+,\\s*\\w+,\\s*\\w+\\.${N.myconference}`));      // (self, other, conference, division): the team on top
        from('rookieAge', s, /"age"\),\s*(\w+)\(/);                                  // (self, other)
        const news = /= (\w+)\(\s*\w+\(\s*\w+,\s*\w+,\s*"news_mvp"\s*\),\s*"\$playername",\s*(\w+)\([\s\S]*?"\$position",\s*(\w+)\([\s\S]*?;\s*(\w+)\(/.exec(s);
        if (news) [, g.swap, g.shortName, g.jobName, g.addNews] = news;            // (words, what, with), (self, other, record, short), (self, other, position), (self, other, words)
      }
      const again = !g.sameRoom && s.length < 3000 && /\b(\w+)\(\s*(\w+)\.(\w+)\(\)\s*\);[\s}]*$/.exec(s);        // opens the page you are on again: (page), and what says which page that is
      if (again && source(read(window, again[1])).includes('is not a valid room index')) g.sameRoom = again.slice(1);
      if (s.includes('"msg_QB_aging"')) g.aging = k;                                // a new season: everyone is a year older
      if (fn.length === 3 && s.includes('"max_stamina"') && /return \w+\(round\(/.test(s)) g.potentialStars = k;   // (self, other, record), in half stars
      if (fn.length === 3 && /return 10\b/.test(s)) for (const side of ['offense', 'defense']) {
        if (new RegExp(`\\(\\w+, "${side}", \\w+\\)`).test(s)) g[`${side}Stars`] = k;                // (self, other, team): its rating
      }
      if (fn.length === 3 && s.includes('"news_PlayerInjured"')) g.injured = k;   // (self, other, record): true if a tired player got hurt, rolled after each game
      if (s.includes('"s_destroy_match_objects"')) from('all', s, /= (\w+)\(\s*\d+\s*\)/);               // (kind of object): every one there is
      if (s.includes('"Skill points = "')) from('showLayer', s, /(\w+)\(\w+\.\w+, true\)/);                 // (layer, show)
      if (s.includes('"s_edit_text"')) from('editorId', s, /\(\s*0,\s*0,\s*"PopUps",\s*(\d+)\s*\)/);      // what the EDITOR of a player's name covers the page with
      if (s.includes('"s_update_stats"')) g.gameOver = k;                           // counts the game for your roster
      if (fn.length === 3 && s.includes(`.${N.velocity}`) && s.includes('0.9995')) g.fly = k;       // (ball, other, preview): one tick in the air
      if (s.length < 3000 && [`.${N.stat_view} = 1`, `.${N.stat_view} = 2`, `.${N.player_profile} = `, `.${N.roster}`].every((part) => s.includes(part))) {     // the arrows on the stats page
        if (/yyfplus\([^;]*, 1\)/.test(s)) g.nextPlayer = k; else if (/yyfminus\([^;]*, 1\)/.test(s)) g.lastPlayer = k;
      }
      if (s.includes('"ui_stat_fga"')) {                                            // writes one column of a player's stats
        from('newList', s, new RegExp(`\\.${N.lines} = (\\w+)\\(\\)`));
        from('shownKey', s, /\)\.(\w+) = false;/);                                       // the switch that hides a button
        from('addRow', s, new RegExp(`(\\w+)\\(\\w+\\.${N.lines}, yyfplus`));
      }
      const label = new RegExp(`(\\d+)\\)\\.${N.text} = \\w+\\(\\w+, \\w+, "ui_Difficulty4"\\)`).exec(s);
      if (label) { g.showOptions = k; g.levelText = Number(label[1]); }             // writes the options screen's buttons
      from('words', s, /(\w+)\(\w+,\s*\w+,\s*"ui_Extreme"\)/);                                             // (self, other, key): a line of the game's text
      const tip = />>> Tipped: low2?"\);\s*(\w+)\(\w+, \w+\);\s*(\w+)\(\w+, \w+, false\)/.exec(s);
      if (tip) { g.tipped = k; [, g.bump, g.drop] = tip; }                          // broken up? and what happens when it is
      const weather = /(\w+)\(0,\s*0,\s*"Weather",\s*(\d+)\)/.exec(s);
      if (weather) { g.create = weather[1]; g.weatherId = Number(weather[2]); }     // (x, y, layer, object)
      if (fn.length === 3 && new RegExp(`^function[^{]*[\\s{]*\\w+\\.${N.anim} = \\w+;`).test(s)) g.setAnim = k;   // (player, other, number)
      from('rating', s, new RegExp(`(\\w+)\\(\\w+,\\s*\\w+,\\s*\\w+\\.${N.pmap},\\s*"strenth"\\)`));             // (self, other, record, name)
      from('arc', s, new RegExp(`\\(\\w+,\\s*\\w+,\\s*(\\d+)\\)\\.${N.bounce_x}\\b`));                          // the object that draws a throw's path
      if (s.includes(`.${N.my_route_end_dir} = 999`)) from('setColour', s, /(\w+)\(0\);\s*\w+\(yyftime/);                         // (color): what is drawn next has it
      if (fn.length === 13 && s.length < 1500 && /yyfdivide\(\s*\w+\(\w+\),\s*4\s*\),\s*yyfdivide\(\s*\w+\(\w+\),\s*4\s*\),/.test(s)) g.initials = k;     // (self, other, x, y, words, wide, high, turn, four corner colors, alpha): the initials over your players
      from('drawSize', s, /\(960, 540\);\s*(\w+)\(480, 270\)/);                                         // (wide, high): the size everything is drawn at
      from('gameId', s, new RegExp(`\\(\\w+,\\s*\\w+,\\s*(\\d+)\\)\\.${N.op_difficulty}\\b`));
      from('text', s, new RegExp(`\\.${N.pos_name};[\\s\\S]{0,600}?"attitude"[\\s\\S]{0,200}?(\\w+)\\(\\s*\\w+,\\s*\\w+,\\s*yyfplus\\([^;]*?, 12\\)`));   // (self, other, x, y, words): how the ball carrier's name is written
      const wide = fn.length === 3 && /return yyfdivide\(\s*\w+\((\w+)\(\w+\)\),\s*4\s*\)/.exec(s);
      if (wide) (g.measures = g.measures || []).push(k);                            // (self, other, words): how wide, and how tall
      const button = () => {                                                         // where the game puts a switch button, and which object it is
        const m = /\((\w+)\(\)\),\s*(\d+)\s*\),\s*\w+\((\w+)\((\d+)\)\)\s*\);\s*var \w+ = (\d+);\s*if[^{]*\{[^}]*\}[\s;]*var \w+ = \w+\([^;]*?"Text",\s*(\d+)\)/.exec(s);
        return m && { width: m[1], edge: Number(m[2]), size: m[3], sprite: Number(m[4]), y: Number(m[5]), object: Number(m[6]) };
      };
      if (s.includes('"s_set_up_fieldgoal"')) { g.setUpKick = k; g.goButton = button(); }          // (match, other, kind)
      if (s.includes('"Create audible button: "')) { g.setUpPlay = k; g.kickButton = button(); }   // (match, other, don't ask)
      if (N.timeouts && s.length < 2500 && s.includes(`.${N.timeouts}`)) {                         // clicks on those buttons, for a timeout
        if (new RegExp(`yyfgreater\\(\\w+\\.${N.scrimmage}, 0\\)`).test(s)) g.kickIt = k;
        else if (/\w+\(\w+, \w+, true\)/.test(s)) g.goForIt = k;
      }
      const pat = fn.length === 2 && /^function \w+\(\w+, \w+\)[\s{]*(\w+)\(\w+, \w+, 2\);\s*\w+\(\w+, \w+\);[\s}]*$/.exec(s);
      if (pat) (g.kicks2 = g.kicks2 || []).push([k, pat[1]]);
      const rookie = N.x_rookie && new RegExp(`(\\w+)\\(\\s*\\w+,\\s*(\\d+),\\s*0,\\s*\\w+\\.${N.x_rookie},`).exec(s);
      if (rookie) { g.drawIcon = rookie[1]; g.rookieIcon = Number(rookie[2]); }        // (self, sprite, frame, x, y), and the rookie label
      const loads = s.includes('"roster size="') && new RegExp(`(\\w+) = (\\w+)\\(\\);\\s*\\w+\\(\\s*\\1,[\\s\\S]{0,120}?"roster_"[\\s\\S]{0,900}?(\\w+)\\(\\s*\\w+\\.${N.roster},\\s*\\1\\s*\\)`).exec(s);
      if (loads) [, , g.newRecord, g.addTo] = loads;                                // (), and (list, record): for one more on the team
      from('at', s, new RegExp(`(\\w+)\\(\\w+\\.${N.roster},\\s*\\w+\\)`));                                // (list, index)
    }
    for (const [name, key] of Object.entries(BY_NAME)) if (named(key)) g[name] = key;
    g.extraPoint = ((g.kicks2 || []).find(([, calls]) => calls === g.setUpKick) || [])[0];
    // Is a layer of the page showing? The runtime's own question, next to the function that sets it.
    const flag = g.showLayer && /\.(\w+) = yyGetBool\(\w+\)/.exec(source(window[g.showLayer]));
    if (flag) g.layerShown = Object.keys(window).find((k) => { const fn = read(window, k); return typeof fn === 'function' && fn.length === 1 && new RegExp(`return \\w+\\.${flag[1]}\\b`).test(source(fn)); });
    return g;
  }

  // The game's own names these features use, on top of the ones everything else needs.
  const RULE_NAMES = [
    'pmap', 'op_difficulty', 'my_accel', 'my_tackle_limit', 'stiff_arm', 'strength', 'skill', 'balldist', 'nearest_opp', 'comm_stage', 'comm_gain',
    'possession', 'human_team', 'team_offense', 'team_defense', 'wind', 'wind_dir', 'type', 'velocity', 'direc', 'stamina', 'my_kick_skill', 'my_kick_power',
    'is_dead', 'bounce_y', 'draw_arc', 'potential', 'percent', 'sprite_width', 'sprite_height', 'stafflist', 'roster', 'player_profile', 'year', 'text', 'pos_name', 'my_replay',
  ];

  // What the three features share: hooks that run after the game's own function, and never break it.
  function gameHooks(N, inst, controllerId, g) {
    const lost = ['catching', 'setUpPlayer', 'drive', 'gameOver', 'fly', 'tipped', 'create', 'setAnim', 'rating', 'gameId', 'at'].filter((name) => !g[name]);
    const unnamed = RULE_NAMES.filter((name) => typeof N[name] !== 'string');
    if (unnamed.length) for (const name of Object.keys(g)) delete g[name];                       // hook nothing
    lost.push(...unnamed);
    if (lost.length) console.warn('[brb] game functions not found, some of LEGEND, WEATHER and BADGES is off:', lost.join(', '));
    let warned = false, sky = null, skyAt = -1000;
    const safe = (fn, fallback) => {
      try { return fn(); } catch (e) { if (!warned) { warned = true; console.warn('[brb] game rules error, using the game\'s own', e); } return fallback; }
    };
    return {
      ...g,
      safe,
      inst,
      after(key, change) {
        const original = key && window[key];
        if (!original) return;
        window[key] = function (self) {
          const result = original.apply(this, arguments);
          safe(() => change(self, arguments));
          return result;
        };
      },
      // Everyone on your team, as the game's own records.
      team: () => {
        const game = inst(Number(g.gameId)), out = [];
        if (!game || !(game[N.roster] >= 0)) return out;
        for (let i = 0; i < 40; i++) {
          let map;
          try { map = window[g.at](game[N.roster], i); } catch (e) { break; }
          if (map === undefined || map === null || map < 0) break;
          out.push(map);
        }
        return out;
      },
      match: () => { try { return inst(controllerId); } catch (e) { return null; } },          // null outside a match
      game: () => { try { return inst(Number(g.gameId)); } catch (e) { return null; } },
      // null on a clear day. Asking for something that isn't there is slow, and aiming asks hundreds of times a frame, so
      // the answer is kept for a moment. now: look again, for the code that has just made it.
      weather: (now) => {
        const time = performance.now();
        if (now || time - skyAt > 250) { skyAt = time; try { sky = inst(g.weatherId) || null; } catch (e) { sky = null; } }
        return sky;
      },
      ball: () => { const id = window.global[N.master_ball]; return ((id > 0 || (id && typeof id === 'object')) && inst(id)) || NO_BALL; },     // the newest builds keep a reference here, not a number
      mine: (p) => p[N.offense] !== false && p[N.pmap] >= 0,                                   // one of your own players, on offense
    };
  }
