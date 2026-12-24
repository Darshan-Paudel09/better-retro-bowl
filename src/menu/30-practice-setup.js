  const yardLine = () => (practice.spot === 50 ? '50' : practice.spot < 50 ? `OWN ${practice.spot}` : `OPP ${100 - practice.spot}`);
  // fresh: the next play starts from the chosen spot. Otherwise a dynamic drive carries on.
  const loop = (n, max) => (n - 1 + max) % max + 1;      // 1 to max, wrapping around at both ends
  const MODES = ['static', 'dynamic', 'kicking'];
  const FARTHEST = 15;                                   // the yard line of a 99 yard field goal: about as far as a maxed out leg with BIG LEG gets
  const PLAYS = ['PLAYS', () => practice.mode.toUpperCase(), (d) => {
    practice.mode = MODES[(MODES.indexOf(practice.mode) + d + 3) % 3];
    if (practice.mode === 'kicking') practice.spot = Math.max(practice.spot, 45);   // starts at 69 yards at most: only the best legs get farther
    practice.fresh = true;
  }];
  const DEFENSE = ['DEFENSE', () => ['NORMAL', 'NONE', '7 ON 7'][practice.defense], (d) => { practice.defense = (practice.defense + d + 3) % 3; }];
  const YARDS = ['YARD LINE', yardLine, (d) => {
    practice.spot = loop(practice.spot / 5 + d, 19) * 5;
    practice.togo = Math.min(practice.togo, 100 - practice.spot);
    practice.fresh = true;
  }];
  const READOUT = ['THROW YDS', () => (practice.readout ? 'ON' : 'OFF'), () => { practice.readout = !practice.readout; }];
  const DOWN = ['DOWN', () => String(practice.down), (d) => { practice.down = loop(practice.down + d, 4); practice.fresh = true; }];
  const TOGO = ['TO GO', () => String(practice.togo), (d) => { practice.togo = loop(practice.togo + d, 100 - practice.spot); practice.fresh = true; }];
  // Kicks go from 19 yards out to 99. The game adds the end zone and the hold: 114 minus the yard line.
  const KICK = ['DISTANCE', () => `${114 - practice.spot} YDS`, (d) => { practice.spot = FARTHEST - 5 + loop((practice.spot - FARTHEST) / 5 + 1 - d, (95 - FARTHEST) / 5 + 1) * 5; practice.fresh = true; }];
  const STEPS = { static: [PLAYS, DEFENSE, YARDS, READOUT], dynamic: [PLAYS, DEFENSE, YARDS, READOUT, DOWN, TOGO], kicking: [PLAYS, KICK] };
  const steps = () => STEPS[practice.mode];

