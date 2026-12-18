// main.js — boot, screen flow (title / table / end), player actions,
// the Dealer's animated turn, and deterministic screenshot seed states.

import { HERO_CARD_IDS, cardById } from "./card-catalogue.js";
import {
  creatureCanAttack,
  describeFatigue,
  findCreature,
  legalAbilityTargets,
  legalAttackTargets,
  playCard,
  resolveAttack,
} from "./combat-rules.js";
import { computeDealerIntent, dealerAttackPhase, dealerPlayPhase } from "./dealer-ai.js";
import { DIFFICULTIES, beginTurn, createDuel, makeCreature, makeSeededRandom, pushLog } from "./duel-state.js";
import {
  burstParticles,
  celebrateWin,
  elementCentre,
  floatNumberOver,
  isMuted,
  seedMotes,
  shakeElement,
  showToast,
  sounds,
  toggleMute,
  wait,
} from "./effects-audio.js";
import { bindKeyboard, bindTableInput, bindTitleInput } from "./input-controls.js";
import { findCardElement, lifeChipElement, renderEndScreen, renderHeroFan, renderTable } from "./render-table.js";

let state = null;
let chosenDifficulty = "brine";
let carriedScore = { player: 0, dealer: 0 };

const ui = {
  busy: false,
  selectedHandIndex: null,
  selectedAttackerId: null,
  pendingAbility: null, // { handIndex, card }
  legalTargets: [],
  focusedTarget: null,
  justPlayedId: null,
  animateHand: false,
  lungingId: null,
  resonanceId: null,
  revealDealerHand: false,
};

function resetSelection() {
  ui.selectedHandIndex = null;
  ui.selectedAttackerId = null;
  ui.pendingAbility = null;
  ui.legalTargets = [];
  ui.focusedTarget = null;
}

function refreshIntent() {
  if (state) state.intent = computeDealerIntent(state);
}

function render() {
  if (!state) return;
  renderTable(state, {
    ...ui,
    pendingAbilityCard: ui.pendingAbility ? ui.pendingAbility.card : null,
  });
}

function showScreen(name) {
  document.getElementById("title-screen").classList.toggle("hidden", name !== "title");
  document.getElementById("table-screen").classList.toggle("hidden", name !== "table");
  document.getElementById("end-screen").classList.toggle("hidden", name !== "end");
}

function startDuel(difficultyId) {
  state = createDuel(difficultyId);
  state.score = { ...carriedScore };
  ui.revealDealerHand = false;
  ui.busy = false;
  resetSelection();
  refreshIntent();
  pushLog(state, "The Dealer deals. Your move, diver.", "log-you");
  showScreen("table");
  ui.animateHand = true;
  render();
  window.setTimeout(() => { ui.animateHand = false; }, 800);
  sounds.deal();
}

async function finishDuelIfOver() {
  if (!state || (state.phase !== "won" && state.phase !== "lost")) return false;
  carriedScore = { ...state.score };
  const won = state.phase === "won";
  render();
  await wait(1100);
  renderEndScreen(state, won);
  showScreen("end");
  if (won) {
    sounds.win();
    celebrateWin();
  } else {
    sounds.loss();
  }
  return true;
}

// Translate a rules-event batch into floats, particles and sounds. The board
// has already been re-rendered when this runs, so elements exist to anchor to.
function presentEvents(events) {
  for (const event of events) {
    if (event.kind === "face-damage" && event.amount > 0) {
      const chip = lifeChipElement(event.sideId);
      floatNumberOver(chip, `-${event.amount}`, "damage");
      shakeElement(chip);
      sounds.faceHit();
    } else if (event.kind === "face-heal" && event.amount > 0) {
      floatNumberOver(lifeChipElement(event.sideId), `+${event.amount}`, "heal");
      sounds.heal();
    } else if (event.kind === "creature-damage" && event.amount > 0) {
      floatNumberOver(findCardElement(event.instanceId), `-${event.amount}`, "damage");
      sounds.hit();
    } else if (event.kind === "creature-heal" && event.amount > 0) {
      floatNumberOver(findCardElement(event.instanceId), `+${event.amount}`, "heal");
      sounds.heal();
    } else if (event.kind === "resonance") {
      const node = findCardElement(event.instanceId);
      if (node) {
        const centre = elementCentre(node);
        burstParticles(centre.x, centre.y, "#c9a7ff", 26, 120);
        floatNumberOver(node, "RESONANCE +1/+1", "buff");
      }
      sounds.resonance();
    } else if (event.kind === "creature-died") {
      sounds.death();
    } else if (event.kind === "played") {
      sounds.play();
    }
  }
}

async function playHandCard(handIndex, target) {
  const result = playCard(state, "player", handIndex, target);
  if (!result.ok) {
    showToast(result.reason);
    sounds.error();
    return;
  }
  resetSelection();
  ui.justPlayedId = result.creature.instanceId;
  const resonanceEvent = result.events.find((event) => event.kind === "resonance");
  ui.resonanceId = resonanceEvent ? resonanceEvent.instanceId : null;
  refreshIntent();
  render();
  presentEvents(result.events);
  await wait(420);
  ui.justPlayedId = null;
  ui.resonanceId = null;
  render();
  await finishDuelIfOver();
}

function chooseHandCard(handIndex) {
  if (!state || ui.busy || state.phase !== "playing" || state.activeSide !== "player") return;
  const card = cardById(state.player.hand[handIndex]);
  if (!card) return;
  if (card.cost > state.player.mana) {
    showToast(`${card.name} needs ${card.cost} mana — you have ${state.player.mana}.`);
    sounds.error();
    return;
  }
  if (state.player.board.length >= 5) {
    showToast("Your board is full (5 creatures). Attack or end the turn.");
    sounds.error();
    return;
  }
  sounds.select();
  if (card.ability === "burn" || card.ability === "mend") {
    ui.pendingAbility = { handIndex, card };
    ui.selectedHandIndex = handIndex;
    ui.selectedAttackerId = null;
    ui.legalTargets = legalAbilityTargets(state, card);
    ui.focusedTarget = ui.legalTargets[0] || null;
    render();
    return;
  }
  playHandCard(handIndex, null);
}

async function attackWith(attackerId, target) {
  const result = resolveAttack(state, attackerId, target);
  if (!result.ok) {
    showToast(result.reason);
    sounds.error();
    return;
  }
  resetSelection();
  ui.lungingId = attackerId;
  refreshIntent();
  render();
  await wait(240);
  presentEvents(result.events);
  await wait(340);
  ui.lungingId = null;
  render();
  await finishDuelIfOver();
}

function selectAttacker(instanceId) {
  const found = findCreature(state, instanceId);
  if (!found || found.ownerId !== "player") return false;
  if (!creatureCanAttack(found.creature)) {
    showToast(
      found.creature.hasAttacked
        ? `${found.creature.name} has already attacked this turn.`
        : `${found.creature.name} just arrived — it can attack next turn (Swift creatures attack at once).`,
    );
    sounds.error();
    return true;
  }
  ui.selectedAttackerId = instanceId;
  ui.selectedHandIndex = null;
  ui.pendingAbility = null;
  ui.legalTargets = legalAttackTargets(state, "player");
  ui.focusedTarget = ui.legalTargets[0] || null;
  sounds.select();
  render();
  return true;
}

function confirmTarget(target) {
  if (ui.pendingAbility) {
    playHandCard(ui.pendingAbility.handIndex, target);
  } else if (ui.selectedAttackerId) {
    attackWith(ui.selectedAttackerId, target);
  }
}

function targetIsLegal(target) {
  return ui.legalTargets.some(
    (option) =>
      option.kind === target.kind &&
      (option.kind === "face" ? option.sideId === target.sideId : option.instanceId === target.instanceId),
  );
}

async function runDealerTurn() {
  ui.busy = true;
  resetSelection();
  const drawn = beginTurn(state, "dealer");
  if (drawn && drawn.kind === "fatigue") {
    describeFatigue(state, "dealer", drawn.damage);
    render();
    presentEvents([{ kind: "face-damage", sideId: "dealer", amount: drawn.damage }]);
    const { checkGameOver } = await import("./combat-rules.js");
    checkGameOver(state);
    if (await finishDuelIfOver()) return;
  }
  refreshIntent();
  render();
  sounds.endTurn();
  await wait(750);

  for (const batch of dealerPlayPhase(state)) {
    const played = batch.find((event) => event.kind === "played");
    ui.justPlayedId = played ? played.instanceId : null;
    const resonanceEvent = batch.find((event) => event.kind === "resonance");
    ui.resonanceId = resonanceEvent ? resonanceEvent.instanceId : null;
    render();
    presentEvents(batch);
    await wait(820);
    ui.justPlayedId = null;
    ui.resonanceId = null;
    render();
    if (state.phase === "won" || state.phase === "lost") break;
  }

  if (state.phase === "playing") {
    for (const batch of dealerAttackPhase(state)) {
      const attack = batch.find((event) => event.kind === "attack");
      ui.lungingId = attack ? attack.attackerId : null;
      render();
      await wait(260);
      presentEvents(batch);
      await wait(560);
      ui.lungingId = null;
      render();
      if (state.phase === "won" || state.phase === "lost") break;
    }
  }

  ui.busy = false;
  if (await finishDuelIfOver()) return;

  const playerDrawn = beginTurn(state, "player");
  state.turnNumber += 1;
  if (playerDrawn && playerDrawn.kind === "fatigue") {
    describeFatigue(state, "player", playerDrawn.damage);
    const { checkGameOver } = await import("./combat-rules.js");
    checkGameOver(state);
  } else if (playerDrawn && playerDrawn.kind === "burned") {
    pushLog(state, "Your hand is full — the drawn card drifts away.", "log-dealer");
  } else if (playerDrawn && playerDrawn.kind === "drew") {
    sounds.deal();
  }
  refreshIntent();
  ui.animateHand = true;
  render();
  window.setTimeout(() => { ui.animateHand = false; }, 800);
  await finishDuelIfOver();
}

function endPlayerTurn() {
  if (!state || ui.busy || state.phase !== "playing" || state.activeSide !== "player") return;
  pushLog(state, "You end your turn.", "log-you");
  runDealerTurn();
}

const handlers = {
  onHandCardClicked(handIndex) {
    chooseHandCard(handIndex);
  },
  onBoardCardClicked(instanceId) {
    if (!state || ui.busy || state.phase !== "playing" || state.activeSide !== "player") return;
    const target = { kind: "creature", instanceId };
    if ((ui.pendingAbility || ui.selectedAttackerId) && targetIsLegal(target)) {
      confirmTarget(target);
      return;
    }
    if (selectAttacker(instanceId)) return;
    if (ui.selectedAttackerId) {
      attackWith(ui.selectedAttackerId, target); // surfaces the Guard reason
    }
  },
  onDealerFaceClicked() {
    if (!state || ui.busy || state.phase !== "playing" || state.activeSide !== "player") return;
    const target = { kind: "face", sideId: "dealer" };
    if ((ui.pendingAbility || ui.selectedAttackerId) && targetIsLegal(target)) {
      confirmTarget(target);
    } else if (ui.selectedAttackerId) {
      attackWith(ui.selectedAttackerId, target);
    } else {
      showToast("Select one of your glowing creatures first, then strike the Dealer.");
    }
  },
  onPlayerFaceClicked() {
    if (!state || ui.busy) return;
    const target = { kind: "face", sideId: "player" };
    if (ui.pendingAbility && targetIsLegal(target)) confirmTarget(target);
  },
  onEndTurn() {
    endPlayerTurn();
  },
  onToggleHelp(force) {
    const overlay = document.getElementById("help-overlay");
    const show = force !== undefined ? force : overlay.classList.contains("hidden");
    overlay.classList.toggle("hidden", !show);
  },
  onToggleMute() {
    const nowMuted = toggleMute();
    document.getElementById("mute-btn").textContent = nowMuted ? "🔇 Muted" : "🔊 Sound";
    if (!nowMuted) sounds.select();
  },
  onDifficultyChosen(difficultyId) {
    chosenDifficulty = difficultyId;
    document.querySelectorAll(".difficulty-btn").forEach((button) => {
      button.classList.toggle("selected", button.dataset.difficulty === difficultyId);
    });
    document.getElementById("title-life-dealer").textContent = String(DIFFICULTIES[difficultyId].dealerLife);
    sounds.select();
  },
  onPlayPressed() {
    startDuel(chosenDifficulty);
  },
  onPlayAgain() {
    startDuel(chosenDifficulty);
  },
  onHandKeyPressed(handIndex) {
    if (!state || document.getElementById("table-screen").classList.contains("hidden")) return;
    if (handIndex >= state.player.hand.length) return;
    ui.selectedHandIndex = handIndex;
    ui.selectedAttackerId = null;
    ui.pendingAbility = null;
    ui.legalTargets = [];
    ui.focusedTarget = null;
    sounds.select();
    render();
  },
  onConfirmPressed() {
    if (!document.getElementById("title-screen").classList.contains("hidden")) {
      startDuel(chosenDifficulty);
      return;
    }
    if (!document.getElementById("end-screen").classList.contains("hidden")) {
      startDuel(chosenDifficulty);
      return;
    }
    if (!state || ui.busy) return;
    if ((ui.pendingAbility || ui.selectedAttackerId) && ui.focusedTarget) {
      confirmTarget(ui.focusedTarget);
    } else if (ui.selectedHandIndex !== null) {
      chooseHandCard(ui.selectedHandIndex);
    }
  },
  onCycleTarget(direction) {
    if (!state || ui.legalTargets.length === 0) {
      // No targets pending: cycle through ready attackers instead.
      if (!state || ui.busy || state.activeSide !== "player") return;
      const ready = state.player.board.filter((creature) => creatureCanAttack(creature));
      if (ready.length === 0) return;
      const current = ready.findIndex((creature) => creature.instanceId === ui.selectedAttackerId);
      const next = ready[(current + direction + ready.length) % ready.length];
      selectAttacker(next.instanceId);
      return;
    }
    const current = ui.legalTargets.findIndex(
      (target) =>
        ui.focusedTarget &&
        target.kind === ui.focusedTarget.kind &&
        (target.kind === "face" ? target.sideId === ui.focusedTarget.sideId : target.instanceId === ui.focusedTarget.instanceId),
    );
    const nextIndex = (current + direction + ui.legalTargets.length) % ui.legalTargets.length;
    ui.focusedTarget = ui.legalTargets[nextIndex];
    sounds.select();
    render();
  },
  onRestartPressed() {
    if (!document.getElementById("end-screen").classList.contains("hidden")) {
      startDuel(chosenDifficulty);
    }
  },
  onTitlePressed() {
    if (!document.getElementById("end-screen").classList.contains("hidden")) {
      showScreen("title");
    }
  },
  onCancelPressed() {
    resetSelection();
    handlers.onToggleHelp(false);
    render();
  },
};

// ---------- deterministic screenshot states ----------
// ?shot=cover | table | win | loss seeds a rich, representative render of
// the real game so screenshots show actual gameplay, not mock art.

function seedCreature(stateRef, sideId, cardId, overrides = {}) {
  const creature = makeCreature(cardById(cardId), sideId);
  creature.justPlayed = false;
  Object.assign(creature, overrides);
  stateRef[sideId].board.push(creature);
  return creature;
}

function seedTableShot() {
  state = createDuel("brine", makeSeededRandom(20261218));
  state.score = { player: 1, dealer: 0 };
  state.player.life = 23;
  state.dealer.life = 17;
  state.player.maxMana = 8;
  state.player.mana = 7;
  state.dealer.maxMana = 8;
  state.dealer.mana = 2;
  state.stats = { turns: 7, damageDealt: 13, cardsPlayed: 9, resonances: 2 };
  state.player.hand = ["ash-phoenix", "tide-sprite", "moss-fox", "eclipse-sentinel", "moon-jelly"];
  state.dealer.hand = ["void-dragon", "lantern-turtle", "spark-duellist", "dusk-moth"];
  state.player.deck = state.player.deck.slice(0, 11);
  state.dealer.deck = state.dealer.deck.slice(0, 12);
  state.player.board = [];
  state.dealer.board = [];
  seedCreature(state, "dealer", "brine-serpent", { health: 2 });
  seedCreature(state, "dealer", "deep-angler", { health: 4 });
  seedCreature(state, "dealer", "comet-knight", { health: 3 });
  seedCreature(state, "player", "furnace-golem", { health: 5 });
  const hound = seedCreature(state, "player", "ember-hound", { attack: 5, health: 4, maxHealth: 4, buffed: true });
  seedCreature(state, "player", "briar-stag", { health: 3 });
  seedCreature(state, "player", "star-owl", {});
  state.player.suitsPlayedThisTurn = ["ember"];
  state.log = [];
  pushLog(state, "Resonance! Ember Hound gains +1/+1 (Ember).", "log-resonance");
  pushLog(state, "Dealer plays Comet Knight (5 mana, 6/5).", "log-dealer");
  pushLog(state, "Briar Stag trades with Brine Serpent (5/2).", "log-you");
  pushLog(state, "You play Furnace Golem (5 mana, 4/7).", "log-you");
  refreshIntent();
  ui.revealDealerHand = true;
  ui.selectedAttackerId = hound.instanceId;
  ui.legalTargets = legalAttackTargets(state, "player");
  ui.focusedTarget = ui.legalTargets[ui.legalTargets.length - 1];
  showScreen("table");
  render();
}

function seedEndShot(won) {
  state = createDuel("brine", makeSeededRandom(4242));
  state.phase = won ? "won" : "lost";
  state.score = won ? { player: 2, dealer: 1 } : { player: 1, dealer: 2 };
  state.stats = { turns: 11, damageDealt: won ? 34 : 19, cardsPlayed: 16, resonances: 4 };
  state.dealer.life = won ? 0 : 9;
  state.player.life = won ? 14 : 0;
  renderEndScreen(state, won);
  showScreen("end");
}

function boot() {
  seedMotes();
  renderHeroFan(HERO_CARD_IDS);
  bindTableInput(handlers);
  bindTitleInput(handlers);
  bindKeyboard(handlers);
  const shot = new URLSearchParams(window.location.search).get("shot");
  if (shot === "table") seedTableShot();
  else if (shot === "win") seedEndShot(true);
  else if (shot === "loss") seedEndShot(false);
  else showScreen("title");
  if (isMuted()) document.getElementById("mute-btn").textContent = "🔇 Muted";
}

boot();
