// input-controls.js — mouse and keyboard wiring. This module only translates
// raw input into named intents; main.js decides what they mean in game terms.

export function bindTableInput(handlers) {
  const table = document.getElementById("table-screen");

  table.addEventListener("click", (event) => {
    const handCard = event.target.closest("[data-hand-index]");
    if (handCard && handCard.closest("#player-hand")) {
      handlers.onHandCardClicked(Number(handCard.dataset.handIndex));
      return;
    }
    const boardCard = event.target.closest("[data-instance-id]");
    if (boardCard) {
      handlers.onBoardCardClicked(Number(boardCard.dataset.instanceId));
      return;
    }
    if (event.target.closest("#dealer-face")) {
      handlers.onDealerFaceClicked();
      return;
    }
    if (event.target.closest("#player-bar")) {
      handlers.onPlayerFaceClicked();
    }
  });

  document.getElementById("end-turn-btn").addEventListener("click", () => handlers.onEndTurn());
  document.getElementById("help-btn").addEventListener("click", () => handlers.onToggleHelp());
  document.getElementById("mute-btn").addEventListener("click", () => handlers.onToggleMute());
  document.getElementById("help-close").addEventListener("click", () => handlers.onToggleHelp(false));
  document.getElementById("help-overlay").addEventListener("click", (event) => {
    if (event.target.id === "help-overlay") handlers.onToggleHelp(false);
  });
}

export function bindTitleInput(handlers) {
  document.querySelectorAll(".difficulty-btn").forEach((button) => {
    button.addEventListener("click", () => handlers.onDifficultyChosen(button.dataset.difficulty));
  });
  document.getElementById("play-btn").addEventListener("click", () => handlers.onPlayPressed());
  document.getElementById("again-btn").addEventListener("click", () => handlers.onPlayAgain());
}

// Keyboard: 1-7 select hand cards, arrows/Tab cycle targets, Enter confirms,
// E ends the turn, H help, M mute, R restart on end screens, T title,
// Esc cancels the current selection.
export function bindKeyboard(handlers) {
  document.addEventListener("keydown", (event) => {
    const key = event.key;
    if (key >= "1" && key <= "7") {
      handlers.onHandKeyPressed(Number(key) - 1);
      return;
    }
    switch (key) {
      case "Enter":
        event.preventDefault();
        handlers.onConfirmPressed();
        break;
      case "ArrowRight":
      case "ArrowDown":
      case "Tab":
        event.preventDefault();
        handlers.onCycleTarget(1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        handlers.onCycleTarget(-1);
        break;
      case "e":
      case "E":
        handlers.onEndTurn();
        break;
      case "h":
      case "H":
        handlers.onToggleHelp();
        break;
      case "m":
      case "M":
        handlers.onToggleMute();
        break;
      case "r":
      case "R":
        handlers.onRestartPressed();
        break;
      case "t":
      case "T":
        handlers.onTitlePressed();
        break;
      case "Escape":
        handlers.onCancelPressed();
        break;
      default:
        break;
    }
  });
}

export function describeControls() {
  return [
    "Click a glowing hand card to play it; click your creature, then a highlighted target, to attack.",
    "Keys 1-7 select a hand card, Enter plays/confirms, arrow keys cycle targets.",
    "E ends the turn, H opens help, M mutes, Esc cancels, R restarts after the duel.",
  ];
}
