// The running back's path after a handoff, on the mod's own plays: followPath in src/field/20-plays.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, load } = require('./load.js');

const HANDOFF = 19, CARRIED = 5, WITH_QB = 2;
const BALL = 1, MATCH = 2, QB = 10, BACK = 11;
const TICK = 1000 / 60, SPEED = 3;                              // px he runs in a tick at full force
const ROUTE = [[0, 0], [40, 40], [140, 40], [240, -20]];       // from where he lines up: right, down
const STRAIGHT = 0, GAME = 1;                                  // the game's own way: straight upfield, at full force

// A play up to the handoff. Then tick() runs him, one step at a time, wherever the game and the mod steer him.
function play(route = ROUTE, { startY = 250, drivedir = 1, drawn = true } = {}) {
  const x0 = 600, routes = new Map([[7, route]]);
  const things = {
    [BALL]: { id: BALL, state: WITH_QB, holder: QB, dragdist: 0 },
    [MATCH]: { id: MATCH, x_scrim: x0, y_scrim: 300, drivedir, kicking: 0 },
    [QB]: { id: QB, position: 1, inum: 1, anim: 0, x: x0 - 60 * drivedir, y: 300, my_throw_power: 0.1, offense: true },
  };
  const back = things[BACK] = {
    id: BACK, position: 2, inum: 2, anim: 0, offense: true, x: x0 - 80 * drivedir, y: startY, tackling: -4, tacklecount: 0, hspeed: 0, vspeed: 0,
    my_route: 7, my_route_point: 0, my_route_startx: x0 - 80 * drivedir, my_route_starty: startY, my_route_name: 'drawn', collsize: 10, jdir: 0, jforce: 0,
  };
  const find = (self, other, id) => things[id];
  const point = (i) => (id, at) => { const p = routes.get(id)[at]; if (!p) throw new Error('past the end of the route'); return i ? p[1] : p[0] * drivedir; };
  const game = load(['00-config.js', '05-readable-builds.js', '10-discovery.js', '20-plays.js', '21-game-functions.js'], ['install'], {
    global: { master_ball: BALL },
    inst: find,
    routeX: point(0),
    routeY: point(1),
    aim(self, other) {},
    rush(self, other) {},
    // The mod finds these two by what is in them. The first is never run, it only shows which functions read a route.
    readers(self) { return [add(self.my_route_startx, routeX(self.my_route, self.my_route_point)), add(self.my_route_starty, routeY(self.my_route, self.my_route_point))]; },
    carry(self, other) {
      if (!self.position && self.my_route === 0.001) self.jforce = 0.1;
      self.jdir = drivedir > 0 ? STRAIGHT : 180;
      self.jforce = GAME;
    },
    __stubs: {
      findTeam: () => ({}),
      installBadges: () => ({ has: () => false, helped() {}, tick() {} }),
      installLegend: () => ({ active: () => false, cover() {}, receiver() {}, chase() {}, coverKick() {} }),
      installWeather: () => ({ long: () => false, arm: () => 1, wind: () => null }),
    },
  });
  if (drawn) game.window.__brb.playbook = { play: { name: 'one of the mod\'s plays' } };
  game.install({ N, aimKey: 'aim', rushKey: 'rush', lookupKey: 'inst', controllerId: MATCH });

  const wait = (ms) => { game.clock.now += ms; };
  const lineUp = () => {
    Object.assign(things[BALL], { state: WITH_QB, holder: QB });
    Object.assign(back, { my_route: 7, x: back.my_route_startx, y: back.my_route_starty });
    for (let i = 0; i < 5; i++) { wait(TICK); game.window.aim(back, null); }
  };
  const handOff = () => {
    things[BALL].state = HANDOFF;
    wait(TICK);
    game.window.aim(back, null);
    Object.assign(things[BALL], { state: CARRIED, holder: BACK });
    back.my_route = -4;                                        // the game throws his route away
  };
  const tick = () => {
    wait(TICK);
    game.window.carry(back, null);
    back.x += Math.cos(back.jdir * Math.PI / 180) * back.jforce * SPEED;
    back.y -= Math.sin(back.jdir * Math.PI / 180) * back.jforce * SPEED;
    assert.deepEqual(game.errors(), []);
  };
  const run = (ticks) => { for (let i = 0; i < ticks; i++) tick(); };
  const straight = () => Math.abs(back.jdir - (drivedir > 0 ? STRAIGHT : 180)) < 0.001;
  lineUp();
  handOff();
  return { game, back, wait, tick, run, straight, lineUp, handOff, key: (code) => game.fire('keydown', { code }) };
}
// Runs him for so many ticks, and says how close he came to a point of the field.
function closest(p, ticks, x, y) {
  let best = Infinity;
  for (let i = 0; i < ticks; i++) { p.tick(); best = Math.min(best, Math.hypot(p.back.x - x, p.back.y - y)); }
  return best;
}

test('he runs through every point of the path that is drawn, then straight on', () => {
  const p = play();
  for (const [dx, dy] of ROUTE.slice(1)) assert.ok(closest(p, 45, 520 + dx, 250 + dy) < 14, `missed ${dx}, ${dy}`);
  assert.ok(p.straight());
});

test('a path is turned over for a man who lines up in the lower half, and for a team that goes left', () => {
  const low = play(ROUTE, { startY: 350 });
  assert.ok(closest(low, 60, 560, 310) < 14);
  const left = play(ROUTE, { drivedir: -1 });
  assert.ok(closest(left, 60, 640, 290) < 14);
});

test('a man who is part of the way along picks up the path from there', () => {
  const p = play();
  Object.assign(p.back, { x: 600, y: 292 });
  p.tick();
  assert.ok(Math.abs(p.back.jdir) < 5, 'he should run on, not back to the first point');
  assert.ok(closest(p, 80, 760, 230) < 14);
});

test('on the game\'s own plays he runs straight', () => {
  const p = play(ROUTE, { drawn: false });
  p.run(20);
  assert.ok(p.straight());
  assert.equal(p.back.y, 250);
});

test('a path that comes back is not a run, so he goes straight', () => {
  const p = play([[0, 0], [100, 40], [40, 80]]);
  p.run(20);
  assert.equal(p.back.y, 250);
});

test('he does not turn back for a point he is already past', () => {
  const p = play();
  p.run(5);
  Object.assign(p.back, { x: 900, y: 250 });
  p.run(5);
  assert.ok(p.straight());
});

test('he stays off the sideline when the path is drawn out of bounds', () => {
  const p = play([[0, 0], [100, 230], [200, 230]], { startY: 260 });
  p.run(150);
  assert.ok(p.back.y > 400 && p.back.y <= 460.5, `y ${p.back.y}`);
});

test('he does not steer himself while he is locked up or down', () => {
  const p = play();
  p.back.anim = 3;
  p.tick();
  assert.ok(p.straight());
});

for (const [how, steer] of [
  ['a key', (p) => p.key('ArrowUp')],
  ['the mouse', (p) => p.game.fire('pointerdown', { target: p.game.canvas })],
  ['a finger', (p) => p.game.fire('touchstart', { target: p.game.canvas })],
]) test(`once you steer him with ${how} he leaves the path for good`, () => {
  const p = play();
  p.run(5);
  assert.ok(!p.straight());
  p.wait(1);
  steer(p);
  for (let i = 0; i < 60; i++) { p.tick(); assert.ok(p.straight(), `back on the path after ${i} ticks`); }
});

test('a back you steered off his path does not return to it after a pause', () => {
  for (const pause of [200, 1500, 60000]) {
    const p = play();
    p.run(5);
    p.wait(1);
    p.key('ArrowUp');
    p.run(5);
    p.key('Escape');
    p.wait(pause);
    p.key('Escape');
    for (let i = 0; i < 40; i++) { p.tick(); assert.ok(p.straight(), `back on the path ${i} ticks after a pause of ${pause} ms`); }
  }
});

test('pausing is not steering: he stays on the path after it', () => {
  const p = play();
  p.run(5);
  p.key('Escape');
  p.game.fire('pointerdown', { target: {} });                   // a button of the pause menu
  p.wait(5000);
  p.key('Escape');
  p.tick();
  assert.ok(!p.straight());
  assert.ok(closest(p, 60, 560, 290) < 14);
});

test('the next run starts on its path again', () => {
  const p = play();
  p.run(5);
  p.wait(1);
  p.key('ArrowUp');
  p.run(20);
  p.lineUp();
  p.handOff();
  p.tick();
  assert.ok(!p.straight());
  assert.ok(closest(p, 60, 560, 290) < 14);
});
