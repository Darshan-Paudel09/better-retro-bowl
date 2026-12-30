// Who made a play, what it meant, and the scoreboard in replays: src/field/62-story.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, load } = require('./load.js');

const story = load(['00-config.js', '62-story.js'], ['bigPlay', 'followLead', 'scoredAt', 'madeBy']);
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);

// Plays as [quarter, before, after], then the lead at the end of the game. Returns what each play is called at the end.
function game(plays, final) {
  const said = {}, lead = story.followLead((marked, what) => marked.forEach((play) => { said[play] = what; }));
  plays.forEach(([quarter, before, after], play) => { said[play] = lead.play({ play, quarter, before, after }); });
  lead.over(final);
  return Object.values(said);
}

test('late scores that tie the game or take the lead are big, early ones are not', () => {
  assert.equal(story.bigPlay(4, [17, 20], [20, 20]), 'tying');
  assert.equal(story.bigPlay(4, [20, 20], [23, 20]), 'ahead');
  assert.equal(story.bigPlay(5, [20, 20], [26, 20]), 'ahead');
  assert.equal(story.bigPlay(4, [10, 20], [16, 20]), '');
  assert.equal(story.bigPlay(4, [27, 20], [30, 20]), '');
  assert.equal(story.bigPlay(3, [17, 20], [20, 20]), '');
  assert.equal(story.bigPlay(4, [20, 20], [20, 26]), '');
});

test('the last play that took the lead for good wins the game', () => {
  same(game([[4, [14, 17], [20, 17]], [4, [20, 17], [21, 17]]], 4), ['winner', '']);
  same(game([[4, [17, 17], [20, 17]], [4, [20, 24], [26, 24]]], 2), ['ahead', 'winner']);
});

test('no winner in a game you lose or tie, or one decided early', () => {
  same(game([[4, [14, 17], [20, 17]]], -4), ['ahead']);
  same(game([[4, [14, 17], [17, 17]]], 0), ['tying']);
  same(game([[2, [0, 0], [6, 0]], [4, [6, 0], [12, 0]]], 12), ['', '']);
});

test('the point after makes its touchdown the big play too', () => {
  same(game([[4, [14, 21], [20, 21]], [4, [20, 21], [21, 21]]], 0), ['tying', 'tying']);
  same(game([[4, [14, 20], [20, 20]], [4, [20, 20], [21, 20]]], 1), ['winner', 'winner']);
  same(game([[4, [14, 20], [20, 20]]], 1), ['winner']);            // a point after without a play of its own
  same(game([[4, [14, 21], [20, 21]], [4, [20, 21], [20, 21]]], -1), ['', '']);
});

test('a new game starts over', () => {
  same(game([[4, [14, 17], [20, 17]], [1, [7, 0], [10, 0]]], 10), ['ahead', '']);
});

const by = (id, mine = true) => ({ id, mine, air: false }), AIR = { id: null, mine: false, air: true }, LOOSE = { id: null, mine: false, air: false };
test('a pass is made by the passer and the catcher', () => {
  same(story.madeBy([LOOSE, by(1), AIR, AIR, by(2)]), [1, 2]);
  same(story.madeBy([by(1), AIR]), [1]);
  same(story.madeBy([by(1), AIR, by(9, false)]), [1]);
});

test('a run is made by the runner, also after a handoff', () => {
  same(story.madeBy([by(1), LOOSE, by(3), by(3), LOOSE]), [3]);
  same(story.madeBy([by(1), by(1)]), [1]);
  same(story.madeBy([LOOSE]), []);
});

// A match with a scoreboard. in(false) is any other page, where asking for the match throws, like in the game.
function replay({ frames, points = 6 }) {
  const BALL = 1, MATCH = 2, drawn = [];
  const things = { [BALL]: { holder: 0 }, [MATCH]: { quarter: 4, minutes: 0, seconds: 0, team_score: [14, 17], human_team: 0, drivedir: 1, kicking: 0 } };
  let there = true;
  const world = {
    global: { master_ball: BALL, replay_frame: 0 },
    write: () => 'written',
    board: function (match, other) { /* "quarter_" "tla" .pos_name */ drawn.push([match.quarter, match.minutes, match.seconds, [...match.team_score], things[BALL].holder]); },
    __brb: { practice: { active: false }, replaying: () => ({}) },
  };
  const game = load(['00-config.js', '05-readable-builds.js', '62-story.js'], ['installStory'], { ...world, NOBODY: -4 });
  const inst = (id) => { if (!there) throw new Error('Unable to find any instance'); return things[id]; };
  let broken = null;
  const hooks = { text: 'write', safe: (fn) => { try { return fn(); } catch (e) { broken = e; return undefined; } }, match: () => null, mine: () => true };
  const story = game.installStory(N, inst, MATCH, hooks, { read: 'read' }, { at: (i) => frames[Math.trunc(i)].note, all: () => frames });
  return { game, story, drawn, match: things[MATCH], ball: things[BALL], broken: () => broken, leave: () => { there = false; } };
}
const FRAMES = [{ x: 2200, note: [4, 0, 14, 7, false] }, { x: 2310, note: [4, 0, 12, 7, false] }];
const TOLD = { quarter: 4, before: [14, 17], after: [20, 17], points: 6, side: 0 };

test('a replay has the scoreboard of its moment, and the match keeps its own', () => {
  const r = replay({ frames: FRAMES });
  r.story.over(TOLD);
  for (const at of [0, 1]) { r.game.window.global.replay_frame = at; r.story.shown(); r.game.window.write(r.match, r.match, 470, 250, 'HARD'); }
  assert.equal(r.broken(), null);
  same(r.drawn, [[4, 0, 14, [14, 17], 7], [4, 0, 12, [20, 17], 7]]);
  same([r.match.seconds, r.match.team_score, r.ball.holder], [0, [14, 17], 0]);
});

test('words on other pages are left alone', () => {
  const r = replay({ frames: FRAMES });
  r.leave();
  assert.equal(r.game.window.write({}, {}, 100, 200, 'PLAY'), 'written');
  assert.equal(r.broken(), null);
  same(r.drawn, []);
});

test('the score changes as the ball crosses the line', () => {
  const run = (...xs) => xs.map((x) => ({ x, held: true }));
  assert.equal(story.scoredAt(run(2200, 2290, 2305, 2350), 1, 6), 2);
  assert.equal(story.scoredAt(run(400, 310, 295), -1, 6), 2);
  assert.equal(story.scoredAt([{ x: 2310, held: false }, { x: 2320, held: true }], 1, 6), 1);
  assert.equal(story.scoredAt([{ x: 2310, held: false }, { x: 2520, held: false }], 1, 3), 1);
  assert.equal(story.scoredAt(run(...Array(40).fill(1000)), 1, 6), 28);
});
