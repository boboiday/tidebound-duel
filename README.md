# tidebound-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/boboiday/tidebound-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/boboiday/tidebound-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Tidebound Duel** is a complete duelling card game against the Hollow Dealer,
played on a moody deep-sea casino table. It is a fully offline static game:
no network, no external assets or fonts, synthesised WebAudio sound, and
original SVG art on every card.

## The game

- Both duelists start at **30 life** (the Dealer's total depends on
  difficulty). Reduce the Dealer to 0 before he sinks you.
- **Mana** grows by 1 each turn up to 10 and refills. You draw 1 card per
  turn; opening hands are 4 cards, hands hold up to 7, boards up to 5
  creatures. An empty deck means escalating **fatigue** damage.
- **Four suits**, told apart by colour *and* shape: Ember (orange flame
  triangle), Tide (blue droplet), Thorn (green leaf diamond), Star (violet
  star). 24 original cards across costs 1–8.
- **Resonance combo:** play a second card of a suit you already played this
  turn and it gains **+1/+1** in a flare of light. Suits combine — sequence
  your hand around them.
- **Abilities:** Guard (must be attacked first), Swift (attacks the turn it
  is played), Pierce (excess damage spills to the face), Drain (heal for
  damage dealt), Burn (damage on play, aimed by you), Mend (heal on play,
  aimed by you), Echo (draw on play).
- **The Hollow Dealer** plays affordable cards (Guard when behind, Burn and
  Mend situationally, Resonance chains when he can), attacks sensibly —
  clean trades, threat removal, face when ahead — and **telegraphs his
  intent** in a readable banner ("The Dealer eyes your Guard…") so you can
  bait, guard up, or race him.
- **Difficulty:** Calm (Dealer 26 life, gentle), Brine (30, sharp), Abyss
  (34, ruthless). Rounds won are tracked across rematches, with end-screen
  stats for turns, damage dealt, cards played and Resonances.

## Controls

- **Mouse:** click a glowing hand card to play it (Burn/Mend then ask for a
  target); click one of your creatures, then a highlighted enemy or the
  Dealer himself, to attack. End Turn button ends your turn.
- **Keyboard:** `1`–`7` select a hand card, arrow keys / `Tab` cycle
  targets (or ready attackers), `Enter` confirms, `E` ends the turn,
  `H` help overlay, `M` mute, `Esc` cancels, `R` restarts on end screens,
  `T` returns to the title.

Animations include dealt-hand fan-in, card snap/flip, attack lunges,
floating damage numbers, life-total shakes and Resonance/win particles,
with synthesised deal/play/hit/win/loss sounds and a mute toggle.

## Run it

Open `game/index.html` in a browser, or serve the folder statically, e.g.
`python3 -m http.server` inside `game/` and visit the local address.
Deterministic screenshot states are available as `?shot=cover`,
`?shot=table`, `?shot=win` and `?shot=loss`.

To package the make.fun dossier (copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` or `/output` and writes `dossier.json`):

```sh
node main.ts
```

## Layout

- `game/index.html` — markup only
- `game/css/` — table, cards and screens styles
- `game/src/card-catalogue.js` — suits and the 24-card pool
- `game/src/duel-state.js` — state, decks, draw, mana, turns
- `game/src/combat-rules.js` — legal targets, attacks, abilities, Resonance
- `game/src/dealer-ai.js` — Dealer play/attack logic and intent telegraph
- `game/src/render-table.js` — DOM rendering of hands, boards and HUD
- `game/src/effects-audio.js` — particles, floating numbers, synth sounds
- `game/src/input-controls.js` — mouse and keyboard
- `game/src/main.js` — boot, screen flow, screenshot seed states

Built for [make.fun](https://make.fun).
