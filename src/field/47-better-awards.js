  // BETTER AWARDS. The game only gives awards to a team that won its division, and never in a career's first year. With this
  // on, OPOY, DPOY and ROTY only take the numbers, and an MVP without a division title takes ridiculous ones. It also adds
  // PRO BOWL and ALL PRO. The game gives its own awards first, and this only fills in what is missing.
  // PRO BOWL is the easiest, then the second ALL PRO team, then the first. 75 is where the game starts to call a season great, 90 incredible.
  const PRO_BOWL = 70, ALL_PRO_SECOND = 80, ALL_PRO = 90;
  const MVP_NEEDS = 90, OPOY_NEEDS = 90, ROOKIE_NEEDS = 85, DPOY_NEEDS = 85, FULL_SEASON = 12;       // the game's own: more than 12 games
  const MVP_ALONE = { 1: 180, 2: 170, 3: 130, 4: 120 };            // by position. About 5000 yards and 40 touchdowns for a QB, 2000 and 20 for a back or receiver, 1500 and 15 for a tight end
  const FULL_YARDS = { 1: 3300, 2: 1750, 3: 1350, 4: 2100 };       // the game's own: worth 100 points

  function installBetterAwards(N, hooks, team) {
    const practice = (window.__brb && window.__brb.practice) || {};
    const give = hooks.awards && window[hooks.awards];
    const missing = ['awards', 'set', 'words', 'addNews', 'swap', 'shortName', 'jobName', 'leader', 'rookieAge'].filter((name) => !hooks[name]);
    if (missing.length || !team.read || typeof N.myconference !== 'string' || typeof N.mydivision !== 'string') { console.warn('[brb] BETTER AWARDS not available, not found:', missing.join(', ')); return; }
    const number = (map, key) => Number(window[team.read](map, key)) || 0;
    // How good his season was, by the game's own sums.
    const rate = (map) => {
      const s = (key) => number(map, `season_${key}`), job = number(map, 'position');
      const yards = s('yards') + 1.35 * s('rush_yards'), share = (full, most) => clamp(yards / full * 100, 1, most);
      if (job === 1) return Math.round(share(FULL_YARDS[1], 150) + s('touchdowns') - s('int') - s('sacks') / 2);
      if (FULL_YARDS[job]) return Math.round(share(FULL_YARDS[job], 150) - 5 * s('fumbles') + 1.25 * s('touchdowns'));
      if (job === 5) return Math.round(1.25 * s('tackles'));
      if (job === 10) return Math.round((share(4000, 100) + (s('attempts') ? s('complete') / s('attempts') * 100 : 0)) / 2);
      return Math.round(s('tackles') / 2 + 3 * (s('int') + s('sacks') + s('fumbles')));
    };
    const AWARD_KEYS = ['mvp', 'opoy', 'dpoy', 'roty'];
    window[hooks.awards] = function (self, other) {
      const men = on('awards') && !practice.active ? hooks.safe(() => hooks.team().map((map) => ({ map, job: number(map, 'position'), had: AWARD_KEYS.map((key) => number(map, key)) })), null) : null;
      const result = give.apply(this, arguments);
      if (men) hooks.safe(() => fillIn(self, other, men));
      return result;
    };
    function fillIn(self, other, men) {
      const game = hooks.game(), call = (name, ...args) => window[hooks[name]](self, other, ...args);
      const add = (man, key) => window[hooks.set](man.map, key, number(man.map, key) + 1);
      const winner = {};
      for (const man of men) AWARD_KEYS.forEach((key, i) => { if (number(man.map, key) > man.had[i]) winner[key] = man; });
      const full = men.filter((man) => number(man.map, 'season_games') > FULL_SEASON);
      for (const man of full) man.rating = rate(man.map);
      const best = (list, needs) => list.filter((man) => man.rating >= needs(man)).sort((a, b) => b.rating - a.rating)[0];
      const hand = (key, list, needs) => {
        const man = winner[key] ? null : best(list, needs);
        if (!man) return;
        winner[key] = man;
        add(man, key);
        const line = window[hooks.swap](call('words', `news_${key}`), '$playername', call('shortName', man.map, false));
        call('addNews', window[hooks.swap](line, '$position', call('jobName', man.job)));
      };
      const titled = window[hooks.leader](self, other, game[N.myconference], game[N.mydivision]) === game[N.myteam], young = call('rookieAge');
      const offense = full.filter((man) => FULL_YARDS[man.job]);
      hand('roty', full.filter((man) => number(man.map, 'age') === young && (FULL_YARDS[man.job] || man.job === 10)), () => ROOKIE_NEEDS);
      const others = offense.filter((man) => man !== winner.roty);
      hand('mvp', others, (man) => (titled ? MVP_NEEDS : MVP_ALONE[man.job]));
      hand('opoy', others.filter((man) => man.job !== 1 && man !== winner.mvp), () => OPOY_NEEDS);
      hand('dpoy', full.filter((man) => man.job >= 6 && man.job <= 9), () => DPOY_NEEDS);
      // An ALL PRO is always in the PRO BOWL too, but only on one of the two teams.
      for (const [key, title, needs, under] of [['pro_bowl', 'PRO BOWL', PRO_BOWL, Infinity], ['all_pro', 'ALL PRO FIRST TEAM', ALL_PRO, Infinity], ['all_pro2', 'ALL PRO SECOND TEAM', ALL_PRO_SECOND, ALL_PRO]]) {
        const named = full.filter((man) => man.rating >= needs && man.rating < under).sort((a, b) => b.rating - a.rating);
        for (const man of named) add(man, key);
        if (named.length) call('addNews', `${title}: ${named.map((man) => call('shortName', man.map, true)).join(', ')}`);
      }
    }
  }
