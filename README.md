# BREAKWATER

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/MyoungHaSong/breakwater-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/MyoungHaSong/breakwater-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

An original five-a-side soccer game on a floodlit harbour pitch. Ninety seconds,
two teams, two keepers, one last match before the tide turns.

Serve `game/` with any static HTTP server and open it in desktop Chrome. No build,
downloads, external fonts or runtime network requests. All artwork is drawn by
the game; all sounds are synthesized locally.

The harbour arena has a perspective pitch, articulated footballers, two-light
shadows, reacting terraces and deforming goal nets. Live passing lanes highlight
the recommended receiver; pressing and shot-charge rings reflect your controls.
Flight trails follow the simulated ball, including its height above the turf.
Mouse aim is mapped back through the same perspective used to draw the pitch.

## Play

You control the turquoise Breakers and attack right. Most goals at full time wins.
The ball travels through space: pass to spread the defence, move into the gap,
then release a charged shot toward the far post. Boarded touchlines keep play moving.

- **WASD / arrows:** move; **Space:** sprint (uses stamina, recovers when released).
- **J:** pass to an open teammate; control follows the receiving player.
- **Hold K, release:** charge and shoot. Up/down selects a corner; otherwise aim
  away from the goalkeeper. Mouse aim and held left-click also shoot.
- **Right-click:** pass toward the teammate nearest the pointer.
- **L:** switch to the player nearest the ball and hold to press.
- **P / Escape:** pause; **M:** sound toggle; **Enter:** kickoff or rematch.

The match stops when the window loses focus. Full time reports win, loss or draw,
completed passes, shots and possession. Goal celebrations stop the match clock.

`main.ts` is the deterministic Node 22 hand-in program. `vendor/makefun-game.ts`
is the unmodified kit library. MIT license.
