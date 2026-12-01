[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/illumi-d/sky-lantern-squadron/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/illumi-d/sky-lantern-squadron/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Sky Lantern Squadron

An original vertical scrolling shoot-'em-up. You fly the last lantern ship
of the night squadron: darters dive, weavers shoot, gunboats hold the sky —
and on wave 5 the Sky Admiral waits.

Built for [make.fun's "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

## How to play

- **Fly:** WASD or arrow keys, or glide with the mouse
- **Fire:** automatic — hold Space or click to focus fire (slower, tighter shots)
- **Bomb:** Shift or B — clears every enemy bullet and hurts all foes on screen
- **Pause:** P — **Mute:** M — **Restart:** R

## The loop

Survive 5 waves of formations — darters that dive at you, weavers that
sweep in sine waves and shoot, gunboats that fire aimed spreads — then sink
the Sky Admiral boss airship on wave 5 to win. Chain kills without taking
a hit to raise your combo multiplier (up to x5). Foes drop power-ups:
P weapon upgrade (up to level 3), S shield, B bomb stock. Every 10,000
points earns a 1-up. Lose all 3 lives and the light goes out. Your best
score is kept in `localStorage`.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network request, no assets: every sound is synthesised
with WebAudio and every sprite is drawn in canvas code.

## Shots

Screenshots are deterministic renders of the game's own code:

- `1-start.jpg` — `?shot=start&seed=1`
- `2-play.jpg` — `?shot=play&seed=1`
- `3-boss.jpg` — `?shot=boss&seed=1`
- `4-end.jpg` — `?shot=end&seed=1`

## License

MIT — see `LICENSE`.
