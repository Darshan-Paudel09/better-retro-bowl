// Whose badge is whose: src/field/32-badges.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, load } = require('./load.js');

const WR = 4;

// old: the list from before badges were kept by career. books: the one since.
function game({ old = {}, books = {} } = {}) {
  const records = new Map([[100, { randnum: 7, position: WR, skin: 1, stars: 8 }], [101, { randnum: 8, position: WR, skin: 1, stars: 10 }]]);
  const now = { career: 'one', player_profile: 100, coach_credit: 100 };
  const joined = load(['00-config.js', '05-readable-builds.js', '32-badges.js'], ['installBadges'], {
    read: (map, key) => records.get(map)[key],
    write: (map, key, value) => { records.get(map)[key] = value; },
    save: () => {},
    __stubs: { installSixStars: () => ({ stars: (map) => records.get(map).stars, limit: () => 10, grow() {} }) },
  });
  joined.options.add('badges');
  Object.assign(joined.window.__brb, {
    practice: { active: false },
    careerNow: () => now.career,
    oldBadges: () => old,
    badgeBook: (career) => books[career] || null,
    keepBadgeBook: (career, book) => { books[career] = book; },
  });
  joined.installBadges(N, () => null, {
    team: () => [...records.keys()], game: () => now, safe: (fn, or) => { try { return fn(); } catch (e) { return or; } }, after() {}, set: 'write', save: 'save',
  }, { read: 'read' });
  return {
    records, books, now, joined,
    save: () => joined.window.save(),
    pick: (map, id) => { now.player_profile = map; return joined.window.__brb.badges.pick(id); },
    worn: (map) => { joined.clock.now += 1000; now.player_profile = map; return [...joined.window.__brb.badges.profile().picked]; },
  };
}

test('a picked badge stays', () => {
  const g = game();
  assert.equal(g.pick(101, 'moss'), true);
  g.save();
  assert.deepEqual(g.worn(101), ['moss']);
});

test('reaching 5 stars never brings a badge from the old list', () => {
  const g = game({ old: { '7|4|1': { badges: ['moss'] }, '8|4|1': { badges: ['deep'] } } });
  assert.deepEqual(g.worn(101), ['deep']);                         // he had 5 stars: his pick moves over
  g.records.get(100).stars = 10;
  assert.deepEqual(g.worn(100), []);
});

test('a badge from another career stays there', () => {
  const g = game();
  g.pick(101, 'moss');
  g.now.career = 'two';
  assert.deepEqual(g.worn(101), []);
  g.now.career = 'one';
  assert.deepEqual(g.worn(101), ['moss']);
});

test('a new player with the number of one who left starts without a badge', () => {
  const g = game();
  g.pick(101, 'moss');
  g.records.set(101, { randnum: 8, position: WR, skin: 1, stars: 6 });
  g.save();
  g.records.get(101).stars = 10;
  assert.deepEqual(g.worn(101), []);
});

test('taking a badge off costs credits', () => {
  const g = game();
  g.pick(101, 'moss');
  g.pick(101, 'moss');
  assert.deepEqual(g.worn(101), []);
  assert.equal(g.now.coach_credit, 75);
});
