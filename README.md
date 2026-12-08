# BREAKWATER

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/MyoungHaSong/breakwater-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/MyoungHaSong/breakwater-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

Ternwick, 1986. Ferry crews, foundry workers, crane drivers and glasshouse growers
play their derby before the last ferry home. An original five-a-side soccer game
with four named clubs and rosters, a 90-second quick match, a penalty shootout,
or the three-round Workers' Ferry Cup: face each rival, earn three points for a win and one for a draw,
and reach seven points to lift the cup. Every result comes from the matches played.

Serve `game/` with any static HTTP server and open it in desktop Chrome. No build,
downloads, external fonts or runtime network requests. All artwork is drawn by
the game; all sounds are synthesized locally.

The harbour arena has a perspective pitch, articulated footballers, two-light
shadows, reacting terraces and deforming goal nets. Live passing lanes highlight
the recommended receiver; pressing and shot-charge rings reflect your controls.
Flight trails follow the simulated ball, including its height above the turf.
Mouse aim is mapped back through the same perspective used to draw the pitch.
All ten players keep readable name and number tags, separated from bodies and the ball.
Live movement/marking/stamina detail follows the controlled player and nearby action;
quieter players keep compact identity tags with leader lines.
The scouting screen reports the next rival's style and lets you choose a shape.
The match report rates each of your players from actual goals, assists, completed
passes, tackles and saves; Player of the Match and the grade are earned, not scripted.

## Play

Choose Breakers, Cinders, Kestrels or Orchids; your club attacks right. Most goals at full time wins.
The ball travels through space: pass to spread the defence, move into the gap,
then release a charged shot toward the far post. Boarded touchlines keep play moving.

- **WASD / arrows:** move; **Space:** sprint (uses stamina, recovers when released).
- **J:** pass to an open teammate; control follows the receiving player.
- **E:** through ball into space. The selected receiver makes a sprinting run
  unless you steer them yourself. Completed passing moves restore some stamina
  and leave a short-lived trace of the actual passes on the turf.
- **1 / 2 / 3:** hold shape, spread wide or commit the anchor to the press.
- **Q:** cycle lift, chip and curling shots. Chip trades pace for height;
  curl bends in flight, so leave room for the bend when aiming.
- **Hold K, release:** charge and shoot. Up/down selects a corner; otherwise aim
  away from the goalkeeper. Mouse aim and held left-click also shoot.
- **Right-click:** pass toward the teammate nearest the pointer.
- **L:** switch to the player nearest the ball and hold to press.
- **P / Escape:** pause; **M:** sound toggle; **Enter:** kickoff, next cup round or rematch.
- **H at full time, scouting or pause:** return to the clubhouse.
- **R during a goal:** skip its recorded replay. Playback uses the actual last
  3.5 seconds of simulation; it never reruns or invents a goal.

In **penalties**, arrows or mouse position aim within the goal. Hold K or left-click
to build power, then release; overcharging reduces accuracy. When defending, A/D
or left/right choose a dive, W/up stays central, and clicking either side also dives.
Each side has five kicks, with early clinches and paired sudden death after a tie.

The match stops when the window loses focus. Goal celebrations and replay stop
the match clock. The live HUD keeps the clock, objective, possession, passes,
shots, stamina and commentary visible together.

Source is separated by real responsibility under `sim/`, `players/`, `ai/`,
`modes/`, `clubs/`, `stadium/`, `fx/`, `ui/`, `view/` and `audio/`. There are no
external assets or engine dependencies. Run `node tools/match-test.mjs` for
simulation regressions; browser checks are `tools/playtest.mjs` (add `--cup`)
and `tools/shootout-test.mjs`, with an artifact directory argument.

`main.ts` is the deterministic Node 22 hand-in program. `vendor/makefun-game.ts`
is the unmodified kit library. MIT license.
