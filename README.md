# BREAKWATER

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/MyoungHaSong/breakwater-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/MyoungHaSong/breakwater-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

Ternwick, 1986. Ferry crews, foundry workers, crane drivers and glasshouse growers
play their derby before the last ferry home. An original five-a-side soccer game
with four named clubs and rosters, two 45-second halves, a penalty shootout,
or the three-round Workers' Ferry Cup: face each rival, earn three points for a win and one for a draw,
and reach seven points to lift the cup. Every result comes from the matches played.

Serve `game/` with any static HTTP server and open it in desktop Chrome. No build,
downloads, external fonts or runtime network requests. All artwork is drawn by
the game; all sounds are synthesized locally.

The harbour arena has a perspective pitch, articulated footballers, two-light
shadows, reacting terraces and deforming goal nets. Numbered arrows retain the
last three completed passes of a move; a closing-pressure arc shows an opponent
actually approaching the carrier, and every player has live stamina pips.
Live passing lanes highlight the recommended receiver.
Flight trails follow the simulated ball, including its height above the turf.
Mouse aim is mapped back through the same perspective used to draw the pitch.
At most five large name/state tags follow the carrier, pass receiver, closing presser
and both keepers, separated from every body and the ball. All ten live players
wear numbered, shaded kits; booked players also carry a yellow sleeve marker.
Sky-white, orange, violet and pink distinguish the four crews under the floodlights.
Alternating mowed turf and soft light pools keep the pitch markings readable.
The full-pitch scouting screen previews your chosen tactical shape; R opens the
named lineup and rival scouting report. A goal camera shows the actual ball inside
the net with raised scarves and camera flashes. Full time keeps the pitch visible
with the earned Player of the Match; R opens the detailed report.
The match report rates each of your players from actual goals, assists, completed
passes, tackles and saves; Player of the Match and the grade are earned, not scripted.

## Play

Choose Breakers, Cinders, Kestrels or Orchids; attack right in the first half,
then left after the half-time statistics card. Most goals at full time wins.
The ball travels through space: pass to spread the defence, move into the gap,
then release a charged shot toward the far post. The ball can leave the pitch:
last touch decides throw-ins, corners and goal kicks. Players take set-piece
positions before the referee allows the restart. Behind and late challenges
award a free kick and a visible yellow booking.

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
- **J / right-click at your restart:** take a throw, corner, goal kick or free kick.
  Corners and free kicks also allow an aimed K/left-click shot. The other team
  takes its restarts automatically. The clock stops while play is out.
- **L:** switch to the player nearest the ball and hold to press.
- **P / Escape:** pause; **M:** sound toggle; **Enter:** kickoff, second half, next cup round or rematch.
- **H at full time, scouting or pause:** return to the clubhouse.
- **R during a goal:** skip its recorded replay. Playback uses the actual last
  3.5 seconds of simulation; it never reruns or invents a goal.
- **R at scouting or full time:** toggle the detailed lineup or ratings report.

In **penalties**, arrows or mouse position aim within the goal. Hold K or left-click
to build power, then release; overcharging reduces accuracy. When defending, A/D
or left/right choose a dive, W/up stays central, and clicking either side also dives.
Each side has five kicks, with early clinches and paired sudden death after a tie.

The match stops when the window loses focus. Goal celebrations and replay stop
the match clock. The live HUD keeps the clock, objective, possession, passes,
shots, stamina and commentary visible together.

Source is separated by real responsibility under `sim/`, `players/`, `ai/`,
`rules/`, `modes/`, `clubs/`, `stadium/`, `fx/`, `ui/`, `view/` and `audio/`. There are no
external assets or engine dependencies. Run `node tools/match-test.mjs` for
simulation regressions and `node tools/rules-test.mjs` for restarts, halves and fouls.
Browser checks are `tools/playtest.mjs` (add `--cup`), `tools/restart-playtest.mjs`
and `tools/shootout-test.mjs`, with an artifact directory argument.

`main.ts` is the deterministic Node 22 hand-in program. `vendor/makefun-game.ts`
is the unmodified kit library. MIT license.
