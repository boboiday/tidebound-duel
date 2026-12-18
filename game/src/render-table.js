// render-table.js — DOM rendering for hands, boards, HUD, log and banners.
// Rendering is a pure function of (state, ui); input lives elsewhere.

import { ABILITY_LABELS, SUITS, abilityText, cardById, motifSvg, suitGlyphSvg } from "./card-catalogue.js";
import { creatureCanAttack, wouldResonate } from "./combat-rules.js";
import { MAX_MANA } from "./duel-state.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Build one card face. `view` carries display stats (creatures may be
// damaged/buffed), `options` carries interaction classes and data hooks.
export function buildCardElement(view, options = {}) {
  const card = el("div", `card suit-${view.suit} ${options.className || ""}`);
  if (options.instanceId !== undefined) card.dataset.instanceId = String(options.instanceId);
  if (options.handIndex !== undefined) card.dataset.handIndex = String(options.handIndex);
  card.title = `${view.name} — ${SUITS[view.suit].name}, cost ${view.cost}, ${view.attack}/${view.health}. ${abilityText(view)} ${view.flavour || ""}`;

  const cost = el("div", "cost-gem", String(view.cost));
  card.appendChild(cost);

  const suitTag = el("div", "suit-tag");
  suitTag.innerHTML = suitGlyphSvg(view.suit);
  suitTag.appendChild(el("span", "", SUITS[view.suit].name));
  card.appendChild(suitTag);

  const art = el("div", "art-window");
  art.innerHTML = motifSvg(view.motif);
  card.appendChild(art);

  card.appendChild(el("div", "card-name", view.name));
  card.appendChild(el("div", "ability-line", view.ability ? ABILITY_LABELS[view.ability] + (view.amount ? ` ${view.amount}` : "") : ""));
  card.appendChild(el("div", "rules-text", abilityText(view) || view.flavour || ""));

  const badges = el("div", "stat-badges");
  const attackBadge = el("div", `stat-badge attack ${view.buffed ? "buffed" : ""}`, String(view.attack));
  const hurt = view.maxHealth !== undefined && view.health < view.maxHealth;
  const healthBadge = el("div", `stat-badge health ${hurt ? "hurt" : ""} ${view.buffed ? "buffed" : ""}`, String(view.health));
  badges.appendChild(attackBadge);
  badges.appendChild(healthBadge);
  card.appendChild(badges);
  return card;
}

function fanTransform(index, count, spreadDegrees, liftPixels) {
  if (count <= 1) return "";
  const middle = (count - 1) / 2;
  const offset = index - middle;
  const rotate = offset * spreadDegrees;
  const lift = Math.abs(offset) * liftPixels;
  return `rotate(${rotate}deg) translateY(${lift}px)`;
}

function renderPlayerHand(state, ui) {
  const holder = document.getElementById("player-hand");
  holder.innerHTML = "";
  const player = state.player;
  player.hand.forEach((cardId, handIndex) => {
    const card = cardById(cardId);
    if (!card) return;
    const playable =
      state.phase === "playing" && state.activeSide === "player" && !ui.busy &&
      card.cost <= player.mana && player.board.length < 5;
    const classes = ["hand-card"];
    if (ui.animateHand) classes.push("deal-in");
    if (playable) classes.push("playable");
    if (card.cost > player.mana) classes.push("unaffordable");
    if (ui.selectedHandIndex === handIndex) classes.push("selected");
    if (playable && wouldResonate(state, "player", card)) classes.push("resonance-ready");
    const node = buildCardElement(card, { className: classes.join(" "), handIndex });
    node.style.transform = fanTransform(handIndex, player.hand.length, 3.6, 4);
    node.style.animationDelay = `${handIndex * 0.05}s`;
    node.appendChild(el("div", "key-hint", String(handIndex + 1)));
    holder.appendChild(node);
  });
  if (player.hand.length === 0) {
    holder.appendChild(el("div", "board-empty", "Your hand is empty — the tide will bring more."));
  }
}

function renderDealerHand(state, ui) {
  const holder = document.getElementById("dealer-hand");
  holder.innerHTML = "";
  const dealer = state.dealer;
  dealer.hand.forEach((cardId, handIndex) => {
    if (ui.revealDealerHand) {
      const card = cardById(cardId);
      if (!card) return;
      const node = buildCardElement(card, { className: "hand-card" });
      node.style.transform = `${fanTransform(handIndex, dealer.hand.length, 3.4, 4)} translateY(3px)`;
      holder.appendChild(node);
    } else {
      const back = el("div", "card-back", "✦");
      back.title = "One of the Dealer's cards";
      holder.appendChild(back);
    }
  });
  if (dealer.hand.length === 0) {
    holder.appendChild(el("div", "board-empty", "The Dealer's hand is empty."));
  }
}

function targetKey(target) {
  return target.kind === "face" ? `face:${target.sideId}` : `creature:${target.instanceId}`;
}

function renderBoard(state, ui, sideId, holderId) {
  const holder = document.getElementById(holderId);
  holder.innerHTML = "";
  const side = sideId === "player" ? state.player : state.dealer;
  const legalKeys = new Set((ui.legalTargets || []).map(targetKey));
  const focusedKey = ui.focusedTarget ? targetKey(ui.focusedTarget) : null;

  if (side.board.length === 0) {
    holder.appendChild(
      el("div", "board-empty", sideId === "player" ? "Your side of the table is empty — play a creature." : "The Dealer's side is empty. Strike while you can!"),
    );
    return;
  }
  for (const creature of side.board) {
    const classes = ["board-card"];
    const ready = sideId === "player" && state.phase === "playing" && state.activeSide === "player" && !ui.busy && creatureCanAttack(creature);
    if (ready && ui.selectedAttackerId !== creature.instanceId) classes.push("can-attack");
    if (ui.selectedAttackerId === creature.instanceId) classes.push("selected-attacker");
    if (legalKeys.has(`creature:${creature.instanceId}`)) classes.push("targetable");
    if (focusedKey === `creature:${creature.instanceId}`) classes.push("focused-target");
    if (creature.ability === "guard") classes.push("guard-wall");
    if (creature.hasAttacked || (creature.justPlayed && creature.ability !== "swift")) classes.push("exhausted");
    if (ui.justPlayedId === creature.instanceId) classes.push("just-played");
    if (ui.lungingId === creature.instanceId) classes.push(sideId === "player" ? "lunging" : "lunging-down");
    const node = buildCardElement(creature, { className: classes.join(" "), instanceId: creature.instanceId });
    if (creature.justPlayed && creature.ability !== "swift") {
      node.appendChild(el("div", "sleep-zzz", "z z"));
    }
    if (ui.resonanceId === creature.instanceId) {
      node.appendChild(el("div", "resonance-flare"));
    }
    holder.appendChild(node);
  }
}

function renderHud(state, ui) {
  document.getElementById("dealer-life").textContent = String(Math.max(state.dealer.life, 0));
  document.getElementById("player-life").textContent = String(Math.max(state.player.life, 0));
  document.getElementById("dealer-mana").textContent = `${state.dealer.mana}/${state.dealer.maxMana}`;
  document.getElementById("dealer-deck").textContent = String(state.dealer.deck.length);
  document.getElementById("player-deck").textContent = String(state.player.deck.length);
  document.getElementById("score-line").textContent = `${state.score.player} – ${state.score.dealer}`;
  document.getElementById("intent-banner").textContent = state.intent;

  const manaRow = document.getElementById("mana-row");
  manaRow.innerHTML = "";
  for (let i = 0; i < MAX_MANA; i += 1) {
    if (i >= state.player.maxMana && i >= 1 && state.player.maxMana < MAX_MANA && i > state.player.maxMana) break;
    const crystal = el("div", `mana-crystal ${i < state.player.mana ? "" : "spent"}`);
    manaRow.appendChild(crystal);
    if (i + 1 >= Math.max(state.player.maxMana, 1)) break;
  }
  manaRow.appendChild(el("span", "mana-text", `${state.player.mana} / ${state.player.maxMana} mana`));

  const banner = document.getElementById("turn-banner");
  if (state.phase === "won") banner.textContent = "The Dealer is sunk!";
  else if (state.phase === "lost") banner.textContent = "Your lantern goes out…";
  else if (ui.busy || state.activeSide === "dealer") banner.textContent = "The Dealer is playing…";
  else if (ui.pendingAbilityCard) banner.textContent = `Choose a target for ${ui.pendingAbilityCard.name}`;
  else if (ui.selectedAttackerId) banner.textContent = "Choose who to attack";
  else banner.textContent = `Your turn ${state.stats.turns} — play, attack, then end`;
  banner.classList.toggle("dealer-turn", state.activeSide === "dealer" && state.phase === "playing");

  const hint = document.getElementById("resonance-hint");
  const suitsPlayed = state.player.suitsPlayedThisTurn;
  if (state.activeSide === "player" && suitsPlayed.length > 0) {
    const names = [...new Set(suitsPlayed)].map((suit) => SUITS[suit].name).join(" / ");
    hint.textContent = `Resonance armed: ${names} +1/+1`;
  } else {
    hint.textContent = "Two cards, one suit = Resonance +1/+1";
  }

  const endTurn = document.getElementById("end-turn-btn");
  endTurn.disabled = !(state.phase === "playing" && state.activeSide === "player" && !ui.busy);

  const dealerFace = document.getElementById("dealer-face");
  const faceLegal = (ui.legalTargets || []).some((target) => target.kind === "face" && target.sideId === "dealer");
  dealerFace.classList.toggle("targetable", faceLegal);
  dealerFace.title = faceLegal ? "Attack the Hollow Dealer!" : "The Hollow Dealer";
}

function renderLog(state) {
  const holder = document.getElementById("action-log");
  holder.innerHTML = "";
  holder.appendChild(el("h3", "", "LAST ACTIONS"));
  if (state.log.length === 0) {
    holder.appendChild(el("div", "", "The duel begins. Good luck, diver."));
  }
  for (const entry of state.log) {
    holder.appendChild(el("div", entry.tone || "", entry.text));
  }
}

export function renderTable(state, ui) {
  renderDealerHand(state, ui);
  renderBoard(state, ui, "dealer", "dealer-board");
  renderBoard(state, ui, "player", "player-board");
  renderPlayerHand(state, ui);
  renderHud(state, ui);
  renderLog(state);
}

export function findCardElement(instanceId) {
  return document.querySelector(`[data-instance-id="${instanceId}"]`);
}

export function lifeChipElement(sideId) {
  return document.getElementById(sideId === "dealer" ? "dealer-life-chip" : "player-life-chip");
}

export function renderHeroFan(cardIds) {
  const holder = document.getElementById("hero-fan");
  holder.innerHTML = "";
  for (const cardId of cardIds) {
    const card = cardById(cardId);
    if (card) holder.appendChild(buildCardElement(card, { className: "hero-card" }));
  }
}

export function renderEndScreen(state, won) {
  const screen = document.getElementById("end-screen");
  screen.className = `screen ${won ? "victory" : "defeat"}`;
  document.getElementById("end-flourish").textContent = won ? "✦ ⚓ ✦" : "☾";
  document.getElementById("end-title").textContent = won ? "VICTORY" : "DEFEAT";
  document.getElementById("end-subtitle").textContent = won
    ? "The Hollow Dealer folds his empty hands and sinks, lantern first, into the kind dark. The table — and the tide — are yours."
    : "Your lantern gutters and goes out. Somewhere below, the Dealer is already shuffling for the next diver. Shuffle back.";
  const stats = [
    { value: state.stats.turns, label: "TURNS TAKEN" },
    { value: state.stats.damageDealt, label: "DAMAGE DEALT" },
    { value: state.stats.cardsPlayed, label: "CARDS PLAYED" },
    { value: state.stats.resonances, label: "RESONANCES" },
    { value: `${state.score.player} – ${state.score.dealer}`, label: "ROUNDS WON" },
  ];
  const holder = document.getElementById("end-stats");
  holder.innerHTML = "";
  for (const stat of stats) {
    const box = el("div", "end-stat");
    box.appendChild(el("div", "stat-value", String(stat.value)));
    box.appendChild(el("div", "stat-label", stat.label));
    holder.appendChild(box);
  }
  document.getElementById("again-btn").textContent = won ? "Play again" : "Try again";
}
