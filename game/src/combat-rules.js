// combat-rules.js — legal targets, playing cards, attacks, abilities,
// Resonance, fatigue follow-through and win/loss checks.
// Rules functions mutate state and return event lists for animation/logging.

import { cardById, SUITS } from "./card-catalogue.js";
import {
  MAX_BOARD,
  drawCard,
  makeCreature,
  opponentOf,
  pushLog,
  sideOf,
} from "./duel-state.js";

export function creatureCanAttack(creature) {
  if (creature.hasAttacked) return false;
  if (creature.justPlayed && creature.ability !== "swift") return false;
  return creature.attack > 0;
}

export function guardsOnBoard(state, sideId) {
  return sideOf(state, sideId).board.filter((creature) => creature.ability === "guard");
}

// Legal attack targets for a creature owned by attackerSideId. Guard walls
// must be attacked first; otherwise any enemy creature or the face is legal.
// Target shape: { kind: "creature", instanceId } | { kind: "face", sideId }
export function legalAttackTargets(state, attackerSideId) {
  const defenderId = opponentOf(attackerSideId);
  const guards = guardsOnBoard(state, defenderId);
  if (guards.length > 0) {
    return guards.map((creature) => ({ kind: "creature", instanceId: creature.instanceId }));
  }
  const targets = sideOf(state, defenderId).board.map((creature) => ({
    kind: "creature",
    instanceId: creature.instanceId,
  }));
  targets.push({ kind: "face", sideId: defenderId });
  return targets;
}

export function findCreature(state, instanceId) {
  for (const sideId of ["player", "dealer"]) {
    const creature = sideOf(state, sideId).board.find((c) => c.instanceId === instanceId);
    if (creature) return { creature, ownerId: sideId };
  }
  return null;
}

// Burn/Mend need a chosen target. Burn may hit any creature or either face;
// Mend may heal any creature or either face (healing the Dealer is legal,
// just rarely wise — the choice is the player's).
export function legalAbilityTargets(state, card) {
  if (card.ability !== "burn" && card.ability !== "mend") return [];
  const targets = [];
  for (const sideId of ["dealer", "player"]) {
    for (const creature of sideOf(state, sideId).board) {
      targets.push({ kind: "creature", instanceId: creature.instanceId });
    }
    targets.push({ kind: "face", sideId });
  }
  return targets;
}

export function wouldResonate(state, sideId, card) {
  return sideOf(state, sideId).suitsPlayedThisTurn.includes(card.suit);
}

function applyDamageToFace(state, sideId, amount, events, sourceName) {
  const side = sideOf(state, sideId);
  side.life -= amount;
  events.push({ kind: "face-damage", sideId, amount, sourceName });
  if (sideId === "dealer" && amount > 0) state.stats.damageDealt += amount;
}

function applyDamageToCreature(state, creature, amount, events) {
  creature.health -= amount;
  events.push({ kind: "creature-damage", instanceId: creature.instanceId, amount });
}

function sweepDeadCreatures(state, events) {
  for (const sideId of ["player", "dealer"]) {
    const side = sideOf(state, sideId);
    const dead = side.board.filter((creature) => creature.health <= 0);
    for (const creature of dead) {
      events.push({ kind: "creature-died", instanceId: creature.instanceId, name: creature.name, ownerId: sideId });
      pushLog(state, `${creature.name} sinks into the dark.`, sideId === "player" ? "log-dealer" : "log-you");
    }
    side.board = side.board.filter((creature) => creature.health > 0);
  }
}

export function checkGameOver(state) {
  if (state.phase === "won" || state.phase === "lost") return state.phase;
  if (state.dealer.life <= 0 && state.player.life > 0) {
    state.phase = "won";
    state.score.player += 1;
  } else if (state.player.life <= 0) {
    state.phase = "lost";
    state.score.dealer += 1;
  }
  return state.phase;
}

// Play a card from hand. `target` is required for Burn/Mend when any legal
// target exists. Returns { ok, events, reason? }.
export function playCard(state, sideId, handIndex, target) {
  const side = sideOf(state, sideId);
  const cardId = side.hand[handIndex];
  const card = cardById(cardId);
  if (!card) return { ok: false, reason: "That card is gone.", events: [] };
  if (card.cost > side.mana) return { ok: false, reason: `Needs ${card.cost} mana — you have ${side.mana}.`, events: [] };
  if (side.board.length >= MAX_BOARD) return { ok: false, reason: "Your board is full (5 creatures).", events: [] };
  if ((card.ability === "burn" || card.ability === "mend") && !target) {
    return { ok: false, reason: "needs-target", events: [] };
  }

  const events = [];
  side.hand.splice(handIndex, 1);
  side.mana -= card.cost;
  if (sideId === "player") state.stats.cardsPlayed += 1;

  const creature = makeCreature(card, sideId);
  const resonated = wouldResonate(state, sideId, card);
  if (resonated) {
    creature.attack += 1;
    creature.health += 1;
    creature.maxHealth += 1;
    creature.buffed = true;
    if (sideId === "player") state.stats.resonances += 1;
    events.push({ kind: "resonance", instanceId: creature.instanceId, suit: card.suit });
    pushLog(state, `Resonance! ${card.name} gains +1/+1 (${SUITS[card.suit].name}).`, "log-resonance");
  }
  side.suitsPlayedThisTurn.push(card.suit);
  side.board.push(creature);
  events.push({ kind: "played", instanceId: creature.instanceId, sideId, cardId: card.id, resonated });
  pushLog(
    state,
    `${sideId === "player" ? "You play" : "Dealer plays"} ${card.name} (${card.cost} mana, ${creature.attack}/${creature.health}).`,
    sideId === "player" ? "log-you" : "log-dealer",
  );

  if (card.ability === "burn" && target) {
    if (target.kind === "face") {
      applyDamageToFace(state, target.sideId, card.amount, events, card.name);
      pushLog(state, `${card.name} burns ${target.sideId === "dealer" ? "the Dealer" : "you"} for ${card.amount}.`, sideId === "player" ? "log-you" : "log-dealer");
    } else {
      const found = findCreature(state, target.instanceId);
      if (found) {
        applyDamageToCreature(state, found.creature, card.amount, events);
        pushLog(state, `${card.name} burns ${found.creature.name} for ${card.amount}.`, sideId === "player" ? "log-you" : "log-dealer");
      }
    }
  }
  if (card.ability === "mend" && target) {
    if (target.kind === "face") {
      const healedSide = sideOf(state, target.sideId);
      const healed = Math.min(card.amount, healedSide.maxLife - healedSide.life);
      healedSide.life += healed;
      events.push({ kind: "face-heal", sideId: target.sideId, amount: healed });
      pushLog(state, `${card.name} mends ${target.sideId === "dealer" ? "the Dealer" : "you"} for ${healed}.`, sideId === "player" ? "log-you" : "log-dealer");
    } else {
      const found = findCreature(state, target.instanceId);
      if (found) {
        const healed = Math.min(card.amount, found.creature.maxHealth - found.creature.health);
        found.creature.health += healed;
        events.push({ kind: "creature-heal", instanceId: found.creature.instanceId, amount: healed });
        pushLog(state, `${card.name} mends ${found.creature.name} for ${healed}.`, sideId === "player" ? "log-you" : "log-dealer");
      }
    }
  }
  if (card.ability === "echo") {
    const drawn = drawCard(state, sideId);
    events.push({ kind: "echo-draw", sideId, drawn });
    pushLog(state, `${card.name} echoes — ${sideId === "player" ? "you draw" : "Dealer draws"} a card.`, sideId === "player" ? "log-you" : "log-dealer");
    if (drawn.kind === "fatigue") {
      events.push({ kind: "face-damage", sideId, amount: drawn.damage, sourceName: "Fatigue" });
    }
  }

  sweepDeadCreatures(state, events);
  checkGameOver(state);
  return { ok: true, events, creature };
}

// Resolve an attack. Creatures trade damage simultaneously; Pierce spills
// excess into the defending face; Drain heals the attacker's owner.
export function resolveAttack(state, attackerInstanceId, target) {
  const found = findCreature(state, attackerInstanceId);
  if (!found) return { ok: false, reason: "That creature is gone.", events: [] };
  const attacker = found.creature;
  const attackerSideId = found.ownerId;
  const defenderSideId = opponentOf(attackerSideId);
  if (!creatureCanAttack(attacker)) return { ok: false, reason: "That creature cannot attack yet.", events: [] };

  const legal = legalAttackTargets(state, attackerSideId);
  const isLegal = legal.some(
    (option) =>
      option.kind === target.kind &&
      (option.kind === "face" ? option.sideId === target.sideId : option.instanceId === target.instanceId),
  );
  if (!isLegal) {
    const guardWall = guardsOnBoard(state, defenderSideId).length > 0;
    return {
      ok: false,
      reason: guardWall ? "A Guard creature blocks the way — attack it first." : "That is not a legal target.",
      events: [],
    };
  }

  const events = [{ kind: "attack", attackerId: attacker.instanceId, target, attackerSideId }];
  attacker.hasAttacked = true;
  let damageDealt = 0;

  if (target.kind === "face") {
    damageDealt = attacker.attack;
    applyDamageToFace(state, defenderSideId, attacker.attack, events, attacker.name);
    pushLog(
      state,
      `${attacker.name} strikes ${defenderSideId === "dealer" ? "the Dealer" : "you"} for ${attacker.attack}!`,
      attackerSideId === "player" ? "log-you" : "log-dealer",
    );
  } else {
    const defenderFound = findCreature(state, target.instanceId);
    const defender = defenderFound.creature;
    const defenderHealthBefore = defender.health;
    applyDamageToCreature(state, defender, attacker.attack, events);
    applyDamageToCreature(state, attacker, defender.attack, events);
    damageDealt = attacker.attack;
    pushLog(
      state,
      `${attacker.name} (${attacker.attack}/${Math.max(attacker.health, 0)}) trades with ${defender.name} (${defender.attack}/${Math.max(defender.health, 0)}).`,
      attackerSideId === "player" ? "log-you" : "log-dealer",
    );
    if (attacker.ability === "pierce" && attacker.attack > defenderHealthBefore) {
      const excess = attacker.attack - defenderHealthBefore;
      applyDamageToFace(state, defenderSideId, excess, events, attacker.name);
      pushLog(state, `Pierce! ${excess} spills through to ${defenderSideId === "dealer" ? "the Dealer" : "you"}.`, attackerSideId === "player" ? "log-you" : "log-dealer");
    }
  }

  if (attacker.ability === "drain" && damageDealt > 0) {
    const owner = sideOf(state, attackerSideId);
    const healed = Math.min(damageDealt, owner.maxLife - owner.life);
    if (healed > 0) {
      owner.life += healed;
      events.push({ kind: "face-heal", sideId: attackerSideId, amount: healed });
      pushLog(state, `${attacker.name} drains — ${attackerSideId === "player" ? "you heal" : "Dealer heals"} ${healed}.`, attackerSideId === "player" ? "log-you" : "log-dealer");
    }
  }

  sweepDeadCreatures(state, events);
  checkGameOver(state);
  return { ok: true, events };
}

export function totalBoardAttack(state, sideId) {
  return sideOf(state, sideId).board.reduce((sum, creature) => sum + creature.attack, 0);
}

export function describeFatigue(state, sideId, damage) {
  pushLog(
    state,
    `Fatigue! ${sideId === "player" ? "Your" : "The Dealer's"} empty deck bites for ${damage}.`,
    sideId === "player" ? "log-dealer" : "log-you",
  );
}
