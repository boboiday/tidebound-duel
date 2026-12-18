// dealer-ai.js — the Hollow Dealer's brain: which cards to play, who to
// attack, and the readable intent banner that telegraphs his plan.

import { cardById } from "./card-catalogue.js";
import {
  creatureCanAttack,
  guardsOnBoard,
  legalAttackTargets,
  playCard,
  resolveAttack,
  totalBoardAttack,
  wouldResonate,
} from "./combat-rules.js";
import { MAX_BOARD } from "./duel-state.js";

// Score a hand card for the Dealer right now. Higher is played sooner.
// Skill scales how much situational judgement he applies.
export function scoreCardForDealer(state, card) {
  const dealer = state.dealer;
  const player = state.player;
  const skill = state.difficulty.aiSkill;
  let score = card.cost * 2 + card.attack + card.health * 0.7;

  if (wouldResonate(state, "dealer", card)) score += 4 * skill; // chase Resonance
  const behind = dealer.life < player.life - 4 || totalBoardAttack(state, "player") > totalBoardAttack(state, "dealer") + 3;
  if (card.ability === "guard" && behind) score += 7 * skill;
  if (card.ability === "guard" && player.board.some((c) => creatureCanAttack(c) && c.attack >= 4)) score += 4 * skill;
  if (card.ability === "mend" && dealer.life <= 16) score += 6 * skill;
  if (card.ability === "mend" && dealer.life >= 28) score -= 5 * skill;
  if (card.ability === "burn") {
    const killable = player.board.some((c) => c.health <= card.amount && c.attack >= 3);
    if (killable) score += 6 * skill;
    if (player.life <= card.amount) score += 30; // lethal burn
  }
  if (card.ability === "swift" && player.life <= card.attack && guardsOnBoard(state, "player").length === 0) score += 25;
  if (card.ability === "echo") score += 2.5;
  if (card.ability === "drain" && dealer.life <= 20) score += 3 * skill;
  // Small random wobble so Calm feels human; Abyss barely wobbles.
  score += (state.random() - 0.5) * (1.6 - skill) * 4;
  return score;
}

function bestBurnTarget(state, card) {
  const player = state.player;
  if (player.life <= card.amount) return { kind: "face", sideId: "player" };
  const threats = player.board
    .filter((creature) => creature.health <= card.amount)
    .sort((a, b) => b.attack - a.attack);
  if (threats.length > 0) return { kind: "creature", instanceId: threats[0].instanceId };
  const biggest = player.board.slice().sort((a, b) => b.attack - a.attack)[0];
  if (biggest && biggest.attack >= 5) return { kind: "creature", instanceId: biggest.instanceId };
  return { kind: "face", sideId: "player" };
}

function bestMendTarget(state, card) {
  const dealer = state.dealer;
  const hurtGuard = dealer.board
    .filter((creature) => creature.ability === "guard" && creature.health < creature.maxHealth)
    .sort((a, b) => (b.maxHealth - b.health) - (a.maxHealth - a.health))[0];
  if (hurtGuard && dealer.life > 14) return { kind: "creature", instanceId: hurtGuard.instanceId };
  return { kind: "face", sideId: "dealer" };
}

// Play every affordable card worth playing, best first, re-scoring after
// each play so Resonance chains form naturally. Returns event batches.
export function dealerPlayPhase(state) {
  const batches = [];
  let guard = 0;
  while (guard < 8 && state.phase === "playing") {
    guard += 1;
    const dealer = state.dealer;
    if (dealer.board.length >= MAX_BOARD) break;
    const affordable = dealer.hand
      .map((cardId, handIndex) => ({ card: cardById(cardId), handIndex }))
      .filter((entry) => entry.card && entry.card.cost <= dealer.mana);
    if (affordable.length === 0) break;
    affordable.sort((a, b) => scoreCardForDealer(state, b.card) - scoreCardForDealer(state, a.card));
    const pick = affordable[0];
    // Hold a lone Mend at full life for later unless it is his only play
    // and mana would otherwise be wasted at 8+.
    if (
      pick.card.ability === "mend" &&
      dealer.life >= dealer.maxLife - 1 &&
      dealer.mana < 8 &&
      affordable.length === 1
    ) {
      break;
    }
    let target = null;
    if (pick.card.ability === "burn") target = bestBurnTarget(state, pick.card);
    if (pick.card.ability === "mend") target = bestMendTarget(state, pick.card);
    const result = playCard(state, "dealer", pick.handIndex, target);
    if (!result.ok) break;
    batches.push(result.events);
  }
  return batches;
}

// Choose an attack target for one Dealer creature.
export function chooseDealerAttackTarget(state, attacker) {
  const targets = legalAttackTargets(state, "dealer");
  const player = state.player;
  const skill = state.difficulty.aiSkill;
  const faceTarget = targets.find((target) => target.kind === "face");
  const creatureTargets = targets
    .filter((target) => target.kind === "creature")
    .map((target) => player.board.find((c) => c.instanceId === target.instanceId))
    .filter(Boolean);

  if (creatureTargets.length === 0) return faceTarget || null;

  // Lethal: always take it.
  if (faceTarget && attacker.attack >= player.life) return faceTarget;

  // Favourable trades: kill something that cannot kill us back, biggest first.
  const cleanKills = creatureTargets
    .filter((defender) => defender.health <= attacker.attack && defender.attack < attacker.health)
    .sort((a, b) => b.attack - a.attack);
  if (cleanKills.length > 0 && state.random() < skill + 0.15) {
    return { kind: "creature", instanceId: cleanKills[0].instanceId };
  }

  // Remove a Guard that blocks lethal next turn, or a huge threat.
  const mustRemove = creatureTargets
    .filter((defender) => defender.attack >= 6 || (defender.ability === "guard" && totalBoardAttack(state, "dealer") >= player.life))
    .sort((a, b) => b.attack - a.attack);
  if (mustRemove.length > 0 && state.random() < skill) {
    return { kind: "creature", instanceId: mustRemove[0].instanceId };
  }

  // Ahead on board or racing: go face. Behind: trade into the scariest thing.
  const ahead = totalBoardAttack(state, "dealer") >= totalBoardAttack(state, "player");
  if (faceTarget && (ahead || player.life <= 12) && state.random() < 0.35 + skill * 0.6) {
    return faceTarget;
  }
  if (!faceTarget) {
    // Guard wall: hit the guard we can kill, else the weakest guard.
    const killable = creatureTargets.filter((d) => d.health <= attacker.attack).sort((a, b) => b.attack - a.attack);
    const pick = killable[0] || creatureTargets.slice().sort((a, b) => a.health - b.health)[0];
    return { kind: "creature", instanceId: pick.instanceId };
  }
  const scariest = creatureTargets.slice().sort((a, b) => b.attack - a.attack)[0];
  if (scariest.attack >= 4 && state.random() < skill) {
    return { kind: "creature", instanceId: scariest.instanceId };
  }
  return faceTarget;
}

// Attack with every ready Dealer creature, biggest first. Returns batches.
export function dealerAttackPhase(state) {
  const batches = [];
  let guard = 0;
  while (guard < 8 && state.phase === "playing") {
    guard += 1;
    const ready = state.dealer.board
      .filter((creature) => creatureCanAttack(creature))
      .sort((a, b) => b.attack - a.attack);
    if (ready.length === 0) break;
    const attacker = ready[0];
    const target = chooseDealerAttackTarget(state, attacker);
    if (!target) break;
    const result = resolveAttack(state, attacker.instanceId, target);
    if (!result.ok) break;
    batches.push(result.events);
  }
  return batches;
}

// The intent banner: an honest, readable summary of the Dealer's next turn,
// computed from the current board so the player can counter it.
export function computeDealerIntent(state) {
  const dealer = state.dealer;
  const player = state.player;
  if (state.phase === "won") return "The Dealer's lantern gutters out…";
  if (state.phase === "lost") return "The Dealer collects his winnings.";
  const nextMana = Math.min(10, dealer.maxMana + 1);
  const affordable = dealer.hand.map((id) => cardById(id)).filter((card) => card && card.cost <= nextMana);
  const readyAttack = dealer.board
    .filter((creature) => creature.ability !== "swift" || !creature.justPlayed)
    .reduce((sum, creature) => sum + creature.attack, 0);
  const guards = guardsOnBoard(state, "player");

  if (readyAttack >= player.life && guards.length === 0) {
    return "The Dealer sees lethal — his creatures will come for your face!";
  }
  if (affordable.some((card) => card.ability === "burn" && player.life <= card.amount)) {
    return "Ember light gathers in the Dealer's hand — a Burn could finish you.";
  }
  if (guards.length > 0 && readyAttack > 0) {
    return `The Dealer eyes your Guard (${guards[0].name}) — he must break it first.`;
  }
  if (dealer.life <= 14 && affordable.some((card) => card.ability === "mend")) {
    return "The Dealer clutches a Mend — expect him to heal.";
  }
  const suitCounts = {};
  for (const card of affordable) suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
  const pairSuit = Object.keys(suitCounts).find((suit) => suitCounts[suit] >= 2);
  if (pairSuit) {
    return `Two ${pairSuit} cards glow in his hand — Resonance is coming.`;
  }
  if (affordable.some((card) => card.ability === "guard") && dealer.life < player.life) {
    return "The Dealer is hurt and holding a Guard — expect a wall.";
  }
  if (readyAttack >= 7) {
    return `His board threatens ${readyAttack} damage — race him or trade.`;
  }
  if (affordable.length >= 2) {
    return "The Dealer will flood the table next turn.";
  }
  if (dealer.deck.length <= 3) {
    return "His deck runs thin — fatigue is circling him.";
  }
  return "The Dealer watches, patient as the tide.";
}
