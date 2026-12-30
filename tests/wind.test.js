// Wind: src/field/29-weather.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { N, load } = require('./load.js');

const IN_AIR = 3, WITH_QB = 2;
const BALL = 1, MATCH = 2, GAME = 3, SKY = 4;
const RAIN = 1;
const EAST = 0, NORTH = 2, WEST = 4, SOUTH = 6;               // wind_dir counts eighths of a turn. Up the screen is less y

// A match with this sky, or none. game.fly() is one tick of the ball, game.make() makes the weather before a match.
function match(sky = null, { badges = {}, city = {}, year = 2, makes = () => null } = {}) {
  const things = {
    [BALL]: { id: BALL, state: IN_AIR, x: 500, y: 300, height: 40, velocity: 10, direc: 0 },
    [MATCH]: { id: MATCH, kicking: 0, quarter: 1, down: 1 },
    [GAME]: { id: GAME, year },
    [SKY]: sky && { id: SKY, type: 0, wind: 0, wind_dir: EAST, ...sky },
  };
  const seen = [];                                             // the wind the game's own code sees, each tick
  const world = {
    global: { master_ball: BALL },
    fly: () => { seen.push(things[SKY] ? things[SKY].wind : null); return 'flown'; },
    read: (map, key) => city[key],
    make: () => { things[SKY] = makes({ op_weather: world.window.read(0, 'op_weather'), rainfall: world.window.read(0, 'rainfall'), year: things[GAME].year }); return 'made'; },
    __brb: { practice: { active: false } },
  };
  const game = load(['00-config.js', '05-readable-builds.js', '10-discovery.js', '21-game-functions.js', '29-weather.js'], ['installWeather', 'gameHooks', 'carry', 'windShare', 'windYards'], world);
  world.window = game.window;
  game.window.__brb.on = (name) => game.options.has(name);
  game.options.add('weather');
  const hooks = game.gameHooks(N, (id) => things[id], MATCH, { fly: 'fly', create: 'make', weatherId: SKY, gameId: GAME });
  const weather = game.installWeather(N, hooks, { read: 'read' }, { steady: () => !!badges.steady, icy: () => !!badges.icy });
  const ball = things[BALL];
  return {
    game, things, ball, weather, seen,
    // How far one tick moves the ball. aiming: the dots that show where a throw goes.
    tick(more = {}, aiming = false) {
      Object.assign(ball, { x: 500, y: 300 }, more);
      const result = game.window.fly(ball, null, aiming);
      assert.equal(result, 'flown');
      assert.deepEqual(game.errors(), []);
      return { x: ball.x - 500, y: ball.y - 300 };
    },
  };
}
const near = (a, b, off = 1e-9) => assert.ok(Math.abs(a - b) <= off, `${a} is not ${b}`);

test('wind moves a pass the way it blows', () => {
  for (const [wind_dir, x, y] of [[EAST, 1, 0], [NORTH, 0, -1], [WEST, -1, 0], [SOUTH, 0, 1]]) {
    const moved = match({ wind: 5, wind_dir }).tick(), far = Math.hypot(moved.x, moved.y);
    assert.ok(far > 0.1);
    near(moved.x / far, x);
    near(moved.y / far, y);
  }
});

test('more wind and a higher ball mean more drift', () => {
  const drift = (wind, height) => match({ wind }).tick({ height }).x;
  assert.ok(drift(1, 40) > 0);
  assert.ok(drift(5, 40) > drift(1, 40));
  assert.ok(drift(9, 40) > drift(5, 40));
  assert.ok(drift(5, 120) > drift(5, 40));
});

test('no wind, or a ball on the ground: no drift', () => {
  assert.deepEqual(match({ wind: 0 }).tick(), { x: 0, y: 0 });
  assert.deepEqual(match(null).tick(), { x: 0, y: 0 });
  assert.deepEqual(match({ wind: 9 }).tick({ height: 1 }), { x: 0, y: 0 });
});

test('only a pass in the air drifts, and the aiming dots show it', () => {
  const m = match({ wind: 5 }), flying = m.tick();
  assert.deepEqual(m.tick({ state: WITH_QB }), { x: 0, y: 0 });
  assert.deepEqual(m.tick({ state: WITH_QB }, true), flying);
});

test('no drift with WEATHER off, in practice, or for a quarterback with the DIME badge', () => {
  const off = match({ wind: 9 });
  off.game.options.delete('weather');
  assert.deepEqual(off.tick(), { x: 0, y: 0 });
  const practice = match({ wind: 9 });
  practice.game.window.__brb.practice.active = true;
  assert.deepEqual(practice.tick(), { x: 0, y: 0 });
  assert.deepEqual(match({ wind: 9 }, { badges: { steady: true } }).tick(), { x: 0, y: 0 });
});

test('kicks keep the game\'s own wind, and the ICE badge takes it away for the kick only', () => {
  const kick = match({ wind: 7 });
  kick.things[MATCH].kicking = 1;
  assert.deepEqual(kick.tick(), { x: 0, y: 0 });
  assert.deepEqual(kick.seen, [7]);
  const icy = match({ wind: 7 }, { badges: { icy: true } });
  icy.things[MATCH].kicking = 1;
  icy.tick();
  assert.deepEqual(icy.seen, [0]);
  assert.equal(icy.things[SKY].wind, 7);
  icy.things[MATCH].kicking = 0;
  assert.ok(icy.tick().x > 0);
});

test('wind(dx, dy) is the part that helps or holds back a pass that way, and matches the drift', () => {
  const m = match({ wind: 6, wind_dir: EAST }), drift = m.tick({ height: 40 }).x;
  near(m.weather.wind(100, 0)(40), drift);
  near(m.weather.wind(-100, 0)(40), -drift);
  near(m.weather.wind(0, 100)(40), 0);
  near(m.weather.wind(100, 100)(40), drift * Math.SQRT1_2);
  near(match({ wind: 6, wind_dir: SOUTH }).weather.wind(0, 100)(40), drift);
  assert.equal(match({ wind: 0 }).weather.wind(100, 0), null);
  assert.equal(match(null).weather.wind(100, 0), null);
});

test('a throw goes further with the wind and less far against it', () => {
  const m = match({ wind: 5, wind_dir: EAST }), { carry } = m.game;
  assert.ok(carry(14, m.weather.wind(1, 0)) > carry(14) + 10);
  assert.ok(carry(14, m.weather.wind(-1, 0)) < carry(14) - 10);
  near(carry(14, m.weather.wind(0, 1)), carry(14));
});

test('a cross wind moves a long throw further than a short one, and more so the stronger it is', () => {
  const sideways = (speed, wind) => {
    const m = match({ wind, wind_dir: SOUTH });
    let z = 8, vz = speed * 0.35, y = 0;                        // the flight carry() works with
    while (z > 1) { vz -= 0.08; z += vz; y += m.tick({ height: z }).y; }
    return y;
  };
  assert.ok(sideways(8, 5) > 0);
  assert.ok(sideways(14, 5) > sideways(8, 5) * 1.5);
  assert.ok(sideways(14, 5) > sideways(14, 1) * 1.5);
});

test('the wind is drawn as strong as it pushes', () => {
  const push = (wind) => match({ wind }).tick().x, { windShare } = match().game;
  for (const wind of [1, 3, 5, 9]) near(windShare(wind), push(wind) / push(9));
  assert.equal(windShare(0), 0);
});

test('the yards on the sign are how far a 40 yard pass really moves', () => {
  for (const wind of [1, 5, 9]) {
    const m = match({ wind, wind_dir: SOUTH }), { carry, windYards } = m.game;
    let speed = 1;
    while (carry(speed) < 800) speed += 0.001;
    let z = 8, vz = speed * 0.35, y = 0;
    for (let v = speed; z > 1; v *= 0.986) { vz -= 0.08; z += vz; y += m.tick({ height: z }).y; }
    assert.equal(windYards(wind), Math.round(y / 20));
    m.ball.state = WITH_QB;
    assert.equal(m.game.window.__brb.sky().yards, windYards(wind));
  }
  const dime = match({ wind: 9 }, { badges: { steady: true } });
  dime.ball.state = WITH_QB;
  assert.equal(dime.game.window.__brb.sky().yards, 0);
});

test('a clear day can become a windy one: no rain or snow, and a wind of 6 to 9', () => {
  for (const [roll, wind] of [[0, 6], [0.1199, 6]]) {
    const m = match(null, { makes: ({ rainfall }) => (rainfall === 1000 ? { type: RAIN, wind: 2, wind_dir: EAST } : null) });
    m.game.random.next = () => roll;
    assert.equal(m.game.window.make(0, 0, 'Weather', SKY), 'made');
    assert.deepEqual([m.things[SKY].type, m.things[SKY].wind], [0, wind]);
  }
  const strongest = match(null, { makes: ({ rainfall }) => (rainfall === 1000 ? { type: RAIN, wind: 2, wind_dir: EAST } : null) });
  const rolls = [0, 0.999];
  strongest.game.random.next = () => rolls.shift();
  strongest.game.window.make(0, 0, 'Weather', SKY);
  assert.equal(strongest.things[SKY].wind, 9);
  const calm = match(null, { makes: ({ rainfall }) => (rainfall === 1000 ? { type: RAIN, wind: 2, wind_dir: EAST } : null) });
  calm.game.random.next = () => 0.13;
  calm.game.window.make(0, 0, 'Weather', SKY);
  assert.equal(calm.things[SKY], null);
});

test('weather the game makes itself is left alone, and the city and the year are put back after', () => {
  const asked = [];
  const m = match(null, { year: 1, city: { op_weather: 0, rainfall: 30 }, makes: (now) => { asked.push(now); return { type: RAIN, wind: 2, wind_dir: EAST }; } });
  m.game.random.next = () => 0;
  m.game.window.make(0, 0, 'Weather', SKY);
  assert.deepEqual(asked, [{ op_weather: 1, rainfall: 30, year: 2 }]);
  assert.deepEqual([m.things[SKY].type, m.things[SKY].wind], [RAIN, 2]);
  assert.equal(m.things[GAME].year, 1);
  assert.deepEqual([m.game.window.read(0, 'op_weather'), m.game.window.read(0, 'rainfall')], [0, 30]);
});
