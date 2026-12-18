// duel-state.js — creating a duel, building decks, drawing, mana and turns.
// Pure state helpers: nothing here touches the DOM.

import { CARD_POOL } from "./card-catalogue.js";

export const MAX_HAND = 7;
export const MAX_BOARD = 5;
export const MAX_MANA = 10;
export const OPENING_HAND = 4;

export const DIFFICULTIES = {
  calm: { id: "calm", label: "Calm", dealerLife: 26, aiSkill: 0.55 },
  brine: { id: "brine", label: "Brine", dealerLife: 30, aiSkill: 0.85 },
  abyss: { id: "abyss", label: "Abyss", dealerLife: 34, aiSkill: 1.0 },
};

let nextInstanceId = 1;

// Deterministic PRNG so screenshot seeds and tests are reproducible.
export function makeSeededRandom(seed) {
  let value = seed >>> 0;
  return function nextRandom() {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function shuffleDeck(cards, random) {
  const deck = cards.slice();
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = deck[i];
    deck[i] = deck[j];
    deck[j] = swap;
  }
  return deck;
}

// A 24-card deck: every pool card once, shuffled. Both sides draw from the
// same pool so suit/Resonance planning matters for the Dealer too.
export function buildDeck(random) {
  return shuffleDeck(CARD_POOL.map((card) => card.id), random);
}

export function makeSide(name, life) {
  return {
    name,
    life,
    maxLife: Math.max(life, 30),
    mana: 0,
    maxMana: 0,
    deck: [],
    hand: [],
    board: [],
    fatigue: 0,
    suitsPlayedThisTurn: [],
  };
}

export function createDuel(difficultyId, random) {
  const difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES.brine;
  const rng = random || Math.random;
  const state = {
    difficulty,
    player: makeSide("You", 30),
    dealer: makeSide("The Hollow Dealer", difficulty.dealerLife),
    activeSide: "player",
    turnNumber: 1,
    phase: "playing", // playing | dealer | won | lost
    score: { player: 0, dealer: 0 },
    stats: { turns: 1, damageDealt: 0, cardsPlayed: 0, resonances: 0 },
    log: [],
    intent: "The Dealer shuffles in the dark…",
    random: rng,
  };
  state.player.deck = buildDeck(rng);
  state.dealer.deck = buildDeck(rng);
  for (let i = 0; i < OPENING_HAND; i += 1) {
    drawCard(state, "player", { silent: true });
    drawCard(state, "dealer", { silent: true });
  }
  beginTurn(state, "player", { opening: true });
  return state;
}

export function opponentOf(sideId) {
  return sideId === "player" ? "dealer" : "player";
}

export function sideOf(state, sideId) {
  return sideId === "player" ? state.player : state.dealer;
}

// Draw one card. Returns an event describing what happened so the caller can
// animate/log it: { kind: "drew" | "burned" | "fatigue", cardId?, damage? }
export function drawCard(state, sideId, options = {}) {
  const side = sideOf(state, sideId);
  if (side.deck.length === 0) {
    side.fatigue += 1;
    side.life -= side.fatigue;
    return { kind: "fatigue", damage: side.fatigue };
  }
  const cardId = side.deck.pop();
  if (side.hand.length >= MAX_HAND) {
    return { kind: "burned", cardId };
  }
  side.hand.push(cardId);
  return { kind: "drew", cardId, silent: Boolean(options.silent) };
}

// Start-of-turn bookkeeping: grow + refill mana, wake creatures, reset the
// Resonance tracker, then draw (except the very first turn of the game).
export function beginTurn(state, sideId, options = {}) {
  const side = sideOf(state, sideId);
  state.activeSide = sideId;
  side.maxMana = Math.min(MAX_MANA, side.maxMana + 1);
  side.mana = side.maxMana;
  side.suitsPlayedThisTurn = [];
  for (const creature of side.board) {
    creature.hasAttacked = false;
    creature.justPlayed = false;
  }
  if (sideId === "player" && !options.opening) state.stats.turns += 1;
  if (options.opening) return null;
  return drawCard(state, sideId);
}

export function makeCreature(card, ownerId) {
  nextInstanceId += 1;
  return {
    instanceId: nextInstanceId,
    cardId: card.id,
    name: card.name,
    suit: card.suit,
    cost: card.cost,
    attack: card.attack,
    health: card.health,
    maxHealth: card.health,
    ability: card.ability,
    amount: card.amount || 0,
    motif: card.motif,
    flavour: card.flavour,
    ownerId,
    hasAttacked: false,
    justPlayed: true,
    buffed: false,
  };
}

export function pushLog(state, text, tone = "") {
  state.log.unshift({ text, tone });
  state.log = state.log.slice(0, 7);
}

export function handIsPlayable(state, sideId, card) {
  const side = sideOf(state, sideId);
  return (
    state.phase === "playing" &&
    state.activeSide === sideId &&
    card.cost <= side.mana &&
    side.board.length < MAX_BOARD
  );
}
