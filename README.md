# Better Retro Bowl

[![Install the mod](.github/install.svg)](https://github.com/Darshan-Paudel09/better-retro-bowl/releases/latest/download/better-retro-bowl.user.js)

**First time?** The button only works after you add Tampermonkey, so follow the [2 minute guide](#install).

Unofficial mod for Retro Bowl on the web. Not made or endorsed by the game's developers, and it includes none of the game's files.

New plays, badges, weather, a harder level (LEGEND), longer throws, replays, highlights, practice mode, season stats and more. Every option is off until you turn it on in the game's options screen (the red button).

## Install

It is free and takes about 2 minutes. You don't need a GitHub account, Git, or any coding. You need a computer with Chrome, Edge or Firefox, or an [Android phone or tablet](#android) with Firefox.

**1. Add Tampermonkey.** This is a free browser extension that runs mods like this one. Go to [tampermonkey.net](https://www.tampermonkey.net/), pick your browser and add it.

**2. Chrome and Edge only: let it run mods.**
   - Right-click the Tampermonkey icon at the top right of the browser (it may be under the puzzle piece) and press **Manage extension**.
   - Turn on **Allow user scripts**. If you don't see that switch, turn on **Developer mode** on the extensions page instead.

**3. Install the mod.** Click this link: **[Install Better Retro Bowl](https://github.com/Darshan-Paudel09/better-retro-bowl/releases/latest/download/better-retro-bowl.user.js)**. A Tampermonkey page opens. Press **Install**.

**4. Open the game** on one of the [sites below](#sites). If it was already open, refresh the page.

**5. Turn things on.** Everything starts off. In the game, open the options screen, press the red **MENU** button next to **BETTER RB**, and switch on what you want.

You can ignore the green **Code** button and the list of files on this page. They are only for people who want to change the mod.

### Android

Use **Firefox**. Chrome on Android can't run extensions, so the mod can't work there.

1. Get [Firefox](https://play.google.com/store/apps/details?id=org.mozilla.firefox) from Google Play and open this page in it.
2. In Firefox, open [Tampermonkey's page](https://addons.mozilla.org/firefox/addon/tampermonkey/) and add it.
3. Do steps 3, 4 and 5 above in Firefox. Hold the phone sideways to play.

To move your quarterback, turn on **MOVE QB** in the mod's menu. A joystick appears at the bottom left during plays:

- **Quarterback:** push the way he should go. Your other thumb aims and throws as usual, at the same time.
- **Runner:** push up or down to sidestep, back for a stutter step. To dive, swipe forward on the field as usual.

The joystick is new and was only tested with simulated touch, not on a real phone, so [tell us](https://github.com/Darshan-Paudel09/better-retro-bowl/issues) how it goes.

### It's not working?

- **The button or link shows a page of code, or downloads a file:** Tampermonkey is not installed or is turned off. Do step 1 (on Android, the [Android](#android) steps), then click the link again.
- **It says installed, but there is no BETTER RB button in the options screen:** do step 2, then refresh the game. Also check that the site is in the list below.
- **Still stuck:** [open an issue](https://github.com/Darshan-Paudel09/better-retro-bowl/issues) with your browser and the site you play on.

### Good to know

- Tampermonkey updates the mod by itself.
- To remove it, click the Tampermonkey icon, open **Dashboard**, and press the trash can next to Better Retro Bowl.

Each site keeps its own save. TEAM FILE in the mod's menu moves a team from one site to another.

## Sites

| Game version | Play at |
| --- | --- |
| 1.6.8, the newest | poki.com, retrobowl.me, retrobowl.gg, retrobowl.app, retro-bowl.org, retrobowl3d.com, ubg4all.com |
| 1.5.9 | retrobowlunbanned.github.io |
| 1.5.8 | kongregate.com, miniplay.com, gameflare.com, retrobowl25.com, retrobowl.pro, retrobowlonline.io, drift-hunters.co, classrooms6xunblocked.github.io |
| 1.5.5 | retrobowl.org, retrobowl.game, retrobowl26.com, retrobowlonline.com, ozgames.io, falorant.pro, player.work, unblockedgames.ee |

Every version was tried in a match. Some sites with the same game file were not tried one by one, so tell us if one doesn't work.

These sites are not run by this project, and they can change or go away. Retro Bowl College is not supported yet.

Found a bug? Open an issue with the site, what you did and a screenshot.

## Editing

1. Change a file in `src/`.
2. Run `python build.py`.
3. Refresh the game.

Don't edit `better-retro-bowl.user.js`, `menu.js`, `qb.js` or `field.js`: the build overwrites them.

| Where | What |
| --- | --- |
| `src/field/05-readable-builds.js` | Lets the same code work on newer versions of the game, which keep their real names |
| `sites.txt` | Which sites the mod runs on |
| `src/menu/` | Settings, the mod's screens, starting practice, pause menu |
| `src/menu/40-site-fixes.js` | Anything that is only for one site |
| `src/qb/` | Moving the quarterback, with the keyboard or the joystick |
| `src/menu/81-joystick.js` | The joystick on phones and tablets |
| `src/field/20-plays.js` | Blocking, routes, throw power, 7 on 7 |
| `src/field/22-one-tight-end.js` | Fix for a game bug: the same tight end lined up twice |
| `src/field/25-playbook.js` | New plays: formations, routes and the play list |
| `src/field/26-my-plays.js` | My plays: unlock rules, which routes each player can run, calling a play |
| `src/menu/73-my-plays.js` | My plays: the create screens and the PLAY 1, 2, 3 buttons |
| `src/field/21-game-functions.js` | Finds the game's functions the files below use |
| `src/field/27-catching.js` | Contested catches and wet balls: one roll per throw |
| `src/field/28-legend.js` | LEGEND, the level above Extreme, and its stars before a match (drawn in `16-legend-star.js`) |
| `src/field/29-weather.js` | Weather: how often, and what rain, snow and wind do |
| `src/field/33-cheats.js` | Cheats: credits, attributes and injuries. Also TEAM FILE: export and import, which needs no cheats |
| `src/menu/85-crash-note.js` | A box with the error if the game itself stops |
| `src/menu/71-cheats.js` | The cheat screens and TEAM FILE |
| `src/field/31-six-stars.js` | The 6th star: limits 2 higher with a talent spotter, saving them, and losing them after 30 |
| `src/field/32-badges.js` | Badges: the list and what each one does |
| `src/menu/55-badge-art.js` | A picture for each badge, one letter per pixel |
| `src/field/34-poses.js` | Player animations: one-handed catch, MOSS, breakups, TRUCK, big blocks, the ESCAPE ARTIST spin, and the bolt and fire trails |
| `src/field/35-weather-looks.js` | What weather looks like on a play: curling wind, a wet or frosted ball, snow at the feet |
| `src/field/37-clutch.js` | CLUTCH: late in close games the other team's drives leave the result up to you |
| `src/field/41-exit-game.js` | EXIT GAME saves and goes back to the saves instead of wiping the career |
| `src/field/42-switch-kick.js` | The button to switch between a kick and a play |
| `src/field/39-overtime.js` | NFL OT: both teams get the ball in overtime |
| `src/menu/77-coin-toss.js` | The coin toss before NFL overtime |
| `38-receiver-rushing.js` | The RUSHING page for tight ends and receivers |
| `src/field/43-button-rows.js` | Room for BADGES and BY SEASON in the bottom row of a player's pages |
| `src/field/44-route-colors.js` | A color for each receiver's route and initials |
| `src/field/47-better-awards.js` | AWARDS: OPOY, DPOY and ROTY without a division title, PRO BOWL, ALL PRO and MOST IMPROVED |
| `src/field/38-season-stats.js` | BY SEASON: writes down every player's season after each game, and the tables |
| `src/menu/78-season-stats.js` | The BY SEASON page, on a player's stats and in the hall of fame |
| `src/field/36-bonus-credits.js` | BONUS CC and BONUS XP: what you earn counts 2x on Extreme, 3x on LEGEND; the Retro Bowl credits go by the easiest game of the season |
| `src/field/45-out-of-position.js` | POSITIONS: the one player who starts at another position |
| `src/field/46-quick-levels.js` | The XP counter on a player's or coach's page, without the wait |
| `src/menu/80-positions.js` | The SWITCH page on the roster |
| `src/menu/74-badges.js` | The badge screen and the weather sign |
| `src/menu/76-popups.js` | Signs over players: badges and BROKEN UP |
| `src/field/30-` to `40-` | Practice mode and the scout team |
| `src/field/50-camera.js` | Long throw camera |
| `src/field/51-stands.js` | More rows of crowd, fading to dark, when the camera pulls back past the stands |
| `src/field/60-replays.js` | Instant replays |
| `src/menu/79-highlights.js` | Highlights: filming a replay, the list for a season or for one player, and watching one or all of them |
| `src/field/61-highlights.js` | What a highlight says: the play, week, opponent and score |
| `src/field/62-story.js` | Who made a play, game winners and ties, and the scoreboard during replays |
| `src/field/70-cleanup.js` | Fix for the game slowing down over time |
| `better-retro-bowl.user.js` | The whole mod in one file: the one to install or publish |
| `tests/` | Tests that run without the game, see [Tests](#tests) |
| `tools/test-harness.js` | Console helpers for testing on the game page |

Files in one `src/` folder are joined in name order into one script and share variables. The numbers set the order.

## Tests

With [Node.js](https://nodejs.org/) 22 or newer, from this folder:

```
node --test "tests/*.test.js"
```

They need no browser, no copy of the game and nothing to install. They read the files in `src/` directly, so you don't have to build first.

| File | What it checks |
| --- | --- |
| `tests/lineup.test.js` | The SWITCH page's lineup: who starts, who sits, and that only one player is out of position |
| `tests/route.test.js` | A running back stays on the path of the mod's plays until you steer him |
| `tests/wind.test.js` | What wind does to passes, kicks and the aiming dots, and how a windy day is made |
| `tests/load.js` | Loads `src/field/` with small fakes for the browser and the game |

The fakes only do what these tests need, so passing tests don't replace playing a match.

## Adding a site

1. Add the address of the game's own page to `sites.txt` (often a frame from another host) and build.
2. Open the site and check the console for `[brb]` messages. The mod finds the game's functions by what they do, not by name, so most builds need nothing else. It says what it could not find.
3. Put ad or layout fixes for that site in `src/menu/40-site-fixes.js`.

## Releasing

A release updates the mod for everyone who has it, because Tampermonkey installs the newest one by itself.

1. Change `VERSION` in `build.py`, run `python build.py`, and commit and push everything to `main`.
2. Wait for the **Check** run on that commit to pass in the [Actions tab](https://github.com/Darshan-Paudel09/better-retro-bowl/actions).
3. Tag that commit with the same version and push the tag:

   ```
   git tag v1.0.4
   git push origin v1.0.4
   ```

4. The **Release** run checks everything again and publishes the release with `better-retro-bowl.user.js` attached. If the tag doesn't match `VERSION`, or a check fails, nothing is published.
5. Open the new release and edit its text to say what changed. GitHub only fills in a basic list.

Don't make the release by hand on GitHub's Releases page: the run would then fail because the release already exists.

If the run failed because of a mistake in the code, delete the tag with `git push origin --delete v1.0.4` and `git tag -d v1.0.4`, fix it, and tag again.

## License

[MIT](LICENSE). It covers the code of this mod only, not Retro Bowl itself, which belongs to its developers.
