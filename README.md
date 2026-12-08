# BREAKWATER

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/MyoungHaSong/breakwater-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/MyoungHaSong/breakwater-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

An original five-a-side soccer game on a floodlit harbour pitch. Four clubs with
distinct kits and tactical identities, a 90-second quick match, or a three-round
Harbour Cup: face each rival, earn three points for a win and one for a draw,
and reach seven points to lift the cup. Every result comes from the matches played.

Serve `game/` with any static HTTP server and open it in desktop Chrome. No build,
downloads, external fonts or runtime network requests. All artwork is drawn by
the game; all sounds are synthesized locally.

The harbour arena has a perspective pitch, articulated footballers, two-light
shadows, reacting terraces and deforming goal nets. Live passing lanes highlight
the recommended receiver; pressing and shot-charge rings reflect your controls.
Flight trails follow the simulated ball, including its height above the turf.
Mouse aim is mapped back through the same perspective used to draw the pitch.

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
- **H at full time:** return to the clubhouse to change club or mode.

The match stops when the window loses focus. Full time reports win, loss or draw,
completed passes, shots and possession. Goal celebrations stop the match clock.

`main.ts` is the deterministic Node 22 hand-in program. `vendor/makefun-game.ts`
is the unmodified kit library. MIT license.
