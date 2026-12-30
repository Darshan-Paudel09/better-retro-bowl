// The SWITCH page's lineup: src/field/45-out-of-position.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, load } = require('./load.js');

const RB = 2, TE = 3, WR = 4, QB = 1;
const RB1 = 0, TE1 = 1, TE2 = 2, WR1 = 3, WR2 = 4;               // the five cards, left to right

// A team of [name, position, stars, more]. Of two men with the same stars, the one with the higher randnum starts, as in the game.
function season(roster) {
  const records = new Map(), ids = {};
  roster.forEach(([name, position, stars, more], i) => {
    ids[name] = 100 + i;
    records.set(100 + i, { fname: name, lname: name, position, stars, skin: i, randnum: 500 - i, condition: 100, attitude: 50, ...more });
  });
  const lineups = {};
  const get = (map, key) => records.get(map)[key];
  const best = (job) => [...records.keys()].filter((map) => get(map, 'position') === job && !get(map, 'resting') && !(get(map, 'condition') < 0))
    .sort((a, b) => get(b, 'stars') - get(a, 'stars') || get(b, 'randnum') - get(a, 'randnum'));
  const game = load(['00-config.js', '05-readable-builds.js', '32-badges.js', '38-season-stats.js', '45-out-of-position.js'], ['installOutOfPosition'], {
    read: get,
    write: (map, key, value) => { records.get(map)[key] = value; },
    stars: (self, other, map) => get(map, 'stars'),
    starter: (self, other, job, nth) => best(Number(job))[nth - 1] ?? -4,
    count: (self, other, job) => best(Number(job)).length,
    tag: () => { for (const map of records.keys()) records.get(map).backup = 'by the game'; },
    // A player walks on: the game looks up who he is, and works with the position he has by then.
    setUp: (self) => {
      self.askedFor = game.window.count(self, null, self.position);
      self.pmap = game.window.starter(self, null, self.position, self.nth);
      self.ratedAs = self.position;
    },
  });
  game.options.add('positions');
  Object.assign(game.window.__brb, {
    lineups: () => lineups,
    keepLineup: (career, move) => { if (move) lineups[career] = move; else delete lineups[career]; },
    careerNow: () => 'career',
  });
  game.installOutOfPosition(N, {
    team: () => [...records.keys()], game: () => ({}), safe: (fn) => fn(),
    set: 'write', setUpPlayer: 'setUp', tagBackups: 'tag', teCount: 'count',
  }, { read: 'read', stars: 'stars', starter: 'starter' });
  const page = game.window.__brb.positions;
  return {
    page, ids, game, lineups,
    of: (name) => records.get(ids[name]),
    put: (name, at) => page.put(ids[name], at),
    start: (name, at) => page.start(ids[name], at),
    cards: () => [...page.now().spots].map((spot) => (spot.id === null ? null : get(spot.id, 'fname'))),
    man: (name) => page.now().men.find((one) => one.id === ids[name]),
    walkOn: (position, nth, more) => { const self = { position, nth, offense: true, pos_name: '', ...more }; game.window.setUp(self); return self; },
  };
}
const ROSTER = [
  ['Back', RB, 8], ['Back2', RB, 4],
  ['EndA', TE, 7], ['EndB', TE, 5], ['EndC', TE, 3],
  ['WideA', WR, 9], ['WideB', WR, 6], ['WideC', WR, 4],
];
const changed = (name, more) => ROSTER.map((row) => (row[0] === name ? [...row.slice(0, 3), more] : row));
const tied = (...names) => ROSTER.map(([name, job, stars]) => [name, job, names.includes(name) ? 6 : stars]);

test('with no switch, the best at each position start', () => {
  const s = season(ROSTER);
  for (const name of ['Back', 'EndA', 'WideA']) s.of(name).randnum = 1;          // a low number only matters in a tie
  assert.deepEqual(s.cards(), ['Back', 'EndA', 'EndB', 'WideA', 'WideB']);
  assert.equal(s.page.now().moved, null);
});

test('hurt, benched and suspended players do not start', () => {
  assert.deepEqual(season(changed('EndA', { condition: -1 })).cards(), ['Back', 'EndB', 'EndC', 'WideA', 'WideB']);
  assert.deepEqual(season(changed('WideA', { resting: 1 })).cards(), ['Back', 'EndA', 'EndB', 'WideB', 'WideC']);
  assert.deepEqual(season(changed('Back', { suspended: 1 })).cards(), ['Back2', 'EndA', 'EndB', 'WideA', 'WideB']);
});

test('a tie on stars goes to the higher number', () => {
  const s = season(tied('EndA', 'EndB'));
  s.of('EndB').randnum = 900;
  assert.deepEqual(s.cards().slice(TE1, WR1), ['EndB', 'EndA']);
});

test('the starter you drop a player on is the one who sits', () => {
  for (const [at, cards] of [
    [TE1, ['Back', 'WideC', 'EndB', 'WideA', 'WideB']],
    [TE2, ['Back', 'EndA', 'WideC', 'WideA', 'WideB']],
  ]) {
    const s = season(ROSTER);
    assert.equal(s.put('WideC', at), true);
    assert.deepEqual(s.cards(), cards);
  }
});

test('the starter you drop a player on is the one who sits, also when two are tied on stars', () => {
  for (const [at, cards] of [
    [TE1, ['Back', 'WideC', 'EndB', 'WideA', 'WideB']],
    [TE2, ['Back', 'EndA', 'WideC', 'WideA', 'WideB']],
  ]) {
    const s = season(tied('EndA', 'EndB'));
    assert.equal(s.put('WideC', at), true);
    assert.deepEqual(s.cards(), cards);
  }
});

test('a tie of players without a number yet still sits the one you dropped on', () => {
  const s = season(tied('EndA', 'EndB'));
  let n = 0;
  s.game.random.next = () => (n += 0.1);
  for (const name of ['EndA', 'EndB']) { s.of(name).randnum = undefined; s.of(name).skin = 1; }      // nothing tells the two apart
  const sits = s.cards()[TE1], stays = s.cards()[TE2];
  assert.equal(s.put('WideC', TE1), true);
  assert.deepEqual(s.cards().slice(TE1, WR1), ['WideC', stays]);
  assert.equal(s.man(sits).now, '');
});

test('the man who sits comes back in when nobody else is left', () => {
  const s = season(ROSTER);
  s.put('WideC', TE1);
  s.of('EndB').condition = -1;
  assert.deepEqual(s.cards().slice(TE1, WR1), ['WideC', 'EndC']);
  s.of('EndC').condition = -1;
  assert.deepEqual(s.cards().slice(TE1, WR1), ['WideC', 'EndA']);
});

test('when a starter moves, the next man at his position starts for him', () => {
  const s = season(ROSTER);
  assert.equal(s.put('WideA', RB1), true);
  assert.deepEqual(s.cards(), ['WideA', 'EndA', 'EndB', 'WideB', 'WideC']);
  assert.deepEqual([s.man('WideA').now, s.man('WideA').switched, s.man('Back').now], ['RB', true, '']);
});

test('a starter nobody can start for only fills an open spot', () => {
  const thin = ROSTER.filter(([name]) => name !== 'WideC');
  const s = season(thin);
  assert.equal(s.man('WideA').spare, false);
  assert.equal(s.put('WideA', TE1), false);
  assert.deepEqual(s.cards(), ['Back', 'EndA', 'EndB', 'WideA', 'WideB']);
  const open = season(thin.filter(([, job]) => job !== RB));
  assert.equal(open.cards()[RB1], null);
  assert.equal(open.put('WideA', RB1), true);
  assert.deepEqual(open.cards(), ['WideA', 'EndA', 'EndB', 'WideB', null]);
});

test('only one player can be out of position', () => {
  const s = season(ROSTER);
  s.put('WideC', TE1);
  s.put('EndC', RB1);
  assert.deepEqual(s.cards(), ['EndC', 'EndA', 'EndB', 'WideA', 'WideB']);
  assert.deepEqual([...s.page.now().men].filter((one) => one.switched).map((one) => one.id), [s.ids.EndC]);
  assert.equal(s.page.now().moved, s.ids.EndC);
});

test('put refuses his own position, a spot that is not there, and men who cannot play or move', () => {
  const s = season([...changed('WideC', { condition: -1 }), ['Passer', QB, 9]]);
  assert.equal(s.put('EndC', TE1), false);
  assert.equal(s.put('EndC', 5), false);
  assert.equal(s.put('WideC', TE1), false);
  assert.equal(s.put('Passer', TE1), false);
  assert.deepEqual(s.lineups, {});
});

test('putting a benched man at a spot takes him off the bench', () => {
  const s = season(changed('WideC', { resting: 1 }));
  assert.equal(s.put('WideC', TE2), true);
  assert.equal(!!s.of('WideC').resting, false);
  assert.equal(s.cards()[TE2], 'WideC');
});

test('everyone is home while the switched man is hurt, and after undo', () => {
  const s = season(ROSTER), home = s.cards();
  s.put('WideC', TE1);
  s.of('WideC').condition = -1;
  assert.deepEqual(s.cards(), home);
  s.of('WideC').condition = 100;
  assert.equal(s.cards()[TE1], 'WideC');
  s.page.reset();
  assert.deepEqual(s.cards(), home);
});

test('benching the switched man ends the switch', () => {
  const s = season(ROSTER);
  s.put('WideC', TE1);
  assert.equal(s.page.bench(s.ids.WideC, true), true);
  assert.deepEqual(s.lineups, {});
  assert.deepEqual(s.cards(), ['Back', 'EndA', 'EndB', 'WideA', 'WideB']);
});

test('starting a man at his own position benches the man on that card and nobody else', () => {
  for (const [at, sits, stays] of [[WR1, 'WideA', 'WideB'], [WR2, 'WideB', 'WideA']]) {
    const s = season(tied('WideA', 'WideB'));
    assert.equal(s.start('WideC', at), true);
    assert.equal(!!s.of(sits).resting, true);
    assert.equal(!!s.of(stays).resting, false);
    assert.deepEqual(s.cards().slice(WR1).sort(), [stays, 'WideC'].sort());
  }
});

test('a better man who comes off the bench also takes the card he was dropped on', () => {
  const s = season([...ROSTER, ['Star', WR, 10, { resting: 1 }]]);
  assert.equal(s.start('Star', WR1), true);
  assert.deepEqual(s.cards().slice(WR1), ['Star', 'WideB']);
  assert.equal(!!s.of('WideA').resting, true);
});

test('starting a man also benches anyone better who would come in for him', () => {
  const s = season([...ROSTER, ['WideD', WR, 2]]);
  assert.equal(s.start('WideD', WR2), true);
  assert.deepEqual(s.cards().slice(WR1), ['WideA', 'WideD']);
  assert.deepEqual(['WideA', 'WideB', 'WideC'].map((name) => !!s.of(name).resting), [false, true, true]);
});

test('on the field the game gets the switched man, at his own ratings and in his new spot', () => {
  const s = season(ROSTER);
  s.put('WideC', TE1);
  const self = s.walkOn(TE, 1);
  assert.equal(self.pmap, s.ids.WideC);
  assert.equal(self.ratedAs, WR);
  assert.equal(self.position, TE);
  assert.equal(self.askedFor, 2);
  assert.equal(s.walkOn(TE, 2).pmap, s.ids.EndB);
  assert.equal(s.walkOn(TE, 3).pmap, -4);
  assert.equal(s.walkOn(TE, 1, { offense: false }).pmap, s.ids.EndA);              // not for the other team
});

test('with POSITIONS off the game picks its own starters', () => {
  const s = season(ROSTER);
  s.put('WideC', TE1);
  s.game.options.delete('positions');
  assert.equal(s.page.now(), null);
  assert.equal(s.walkOn(TE, 1).pmap, s.ids.EndA);
});

test('the men who really sit are marked as backups', () => {
  const s = season([...ROSTER, ['Passer', QB, 9]]);
  s.put('WideC', TE1);
  const backups = [...ROSTER].map(([name]) => name).filter((name) => s.of(name).backup === true);
  assert.deepEqual(backups, ['Back2', 'EndA', 'EndC']);
  assert.equal(s.of('Passer').backup, 'by the game');
});

const trade = (s, name, at) => s.page.trade(s.ids[name], at);
const sitting = (s) => ROSTER.map(([n]) => n).filter((n) => s.of(n).resting);
test('the switched man swaps with a starter of his own position, whichever of the two you drag', () => {
  for (const from of ['out', 'home']) {
    const s = season(ROSTER);
    s.put('WideC', TE1);                                   // EndA sits
    const at = s.cards().indexOf('WideA');
    assert.equal(from === 'out' ? trade(s, 'WideC', at) : trade(s, 'WideA', TE1), true);
    assert.deepEqual(s.cards(), ['Back', 'WideA', 'EndB', 'WideB', 'WideC']);
    assert.deepEqual(sitting(s), []);
    assert.equal(s.walkOn(TE, 1).pmap, s.ids.WideA);
    assert.equal(trade(s, 'WideC', TE1), true);          // and back
    assert.deepEqual(s.cards(), ['Back', 'WideC', 'EndB', 'WideA', 'WideB']);
  }
});
test('after a swap the switched man starts at home, also when a better man was on the bench', () => {
  const s = season([...ROSTER, ['WideD', WR, 2]]);
  s.put('WideD', TE2);
  assert.equal(trade(s, 'WideA', TE2), true);
  assert.deepEqual(s.cards(), ['Back', 'EndA', 'WideA', 'WideB', 'WideD']);
  assert.deepEqual(sitting(s), ['WideC']);
});
test('the switched man swaps with the starter next to him at the same position', () => {
  const s = season(ROSTER);
  s.put('EndC', WR1);
  assert.deepEqual(s.cards().slice(WR1), ['EndC', 'WideB']);
  assert.equal(trade(s, 'WideB', WR1), true);
  assert.deepEqual(s.cards(), ['Back', 'EndA', 'EndB', 'WideB', 'EndC']);
  assert.equal(trade(s, 'EndC', WR1), true);
  assert.deepEqual(s.cards().slice(WR1), ['EndC', 'WideB']);
});
test('a swap that would leave two men out of position, or without the switched man, is refused', () => {
  const s = season(ROSTER);
  s.put('WideC', TE1);
  const before = s.cards();
  assert.equal(trade(s, 'Back', TE1), false);
  assert.equal(trade(s, 'WideA', WR2), false);
  assert.deepEqual(s.cards(), before);
});
test('a man dropped on the switched man takes over his spot, and the other tight end stays', () => {
  const s = season(ROSTER);
  s.put('WideA', TE1);
  assert.equal(s.put('Back2', TE1), true);
  assert.deepEqual(s.cards(), ['Back', 'Back2', 'EndB', 'WideA', 'WideB']);
});
