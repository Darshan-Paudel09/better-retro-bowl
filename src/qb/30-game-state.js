  // ===== game state ================================================================
  let H = null;                   // discovered hooks
  let N = null;                   // resolved field names
  let runSprite = null;           // found in the game's code, or learned from a ball carrier in the run anim

  const inst = (self, id) => H.lookup(self, self, id);
  const ballOf = (self) => {
    const id = H.gml[N.master_ball];
    return id > 0 || (id && typeof id === 'object') ? inst(self, id) : null;
  };
  const isActive = (ball) => ball && (ball[N.state] === STATE_AIMING || ball[N.state] === STATE_CARRIED);
  // The holder is an instance id: a number, or a reference object in newer runtimes.
  const holds = (ball, player) => {
    const holder = ball && ball[N.holder];
    if (holder && typeof holder === 'object') return inst(player, holder) === player;
    return holder > 0 && holder === player.id;
  };

  function isPastLine(qb) {
    const ctl = inst(qb, H.controllerId);
    const dir = ctl[N.drivedir];
    return dir === 1 ? qb.x > ctl[N.x_scrim] : dir === -1 ? qb.x < ctl[N.x_scrim] : false;
  }

  // Past the line the QB is an ordinary runner: the game steers him and its own keys work.
  const isRunner = (qb, ball) => ball[N.state] === STATE_CARRIED && isPastLine(qb);

