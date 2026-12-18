// card-catalogue.js — suit definitions and the full Tidebound Duel card pool.
// Every card is original: name, flavour, stats and a simple SVG motif drawn
// from the shared motif library below (no images, no external assets).

export const SUITS = {
  ember: { id: "ember", name: "Ember", colour: "#ff9a3c", shape: "flame triangle" },
  tide: { id: "tide", name: "Tide", colour: "#57c8f2", shape: "droplet" },
  thorn: { id: "thorn", name: "Thorn", colour: "#7dd87d", shape: "leaf diamond" },
  star: { id: "star", name: "Star", colour: "#c9a7ff", shape: "star" },
};

// Small original suit glyphs: colour AND silhouette differ, so suits stay
// readable for colour-blind players and at thumbnail size.
export function suitGlyphSvg(suitId) {
  const colour = SUITS[suitId].colour;
  if (suitId === "ember") {
    return `<svg viewBox="0 0 24 24"><path d="M12 2 L21 20 L3 20 Z" fill="${colour}"/><path d="M12 9 L16.5 18 L7.5 18 Z" fill="#7a2408"/></svg>`;
  }
  if (suitId === "tide") {
    return `<svg viewBox="0 0 24 24"><path d="M12 2 C12 2 4.5 11 4.5 15.5 A7.5 7.5 0 0 0 19.5 15.5 C19.5 11 12 2 12 2 Z" fill="${colour}"/><ellipse cx="9.2" cy="15" rx="2" ry="3" fill="#eaffff" opacity=".75"/></svg>`;
  }
  if (suitId === "thorn") {
    return `<svg viewBox="0 0 24 24"><path d="M12 2 L20 12 L12 22 L4 12 Z" fill="${colour}"/><path d="M12 5 L12 19 M12 10 L16 7 M12 14 L8 11" stroke="#0c3a20" stroke-width="1.7" fill="none"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24"><path d="M12 2 L14.7 9.3 L22.4 9.6 L16.3 14.3 L18.4 21.8 L12 17.4 L5.6 21.8 L7.7 14.3 L1.6 9.6 L9.3 9.3 Z" fill="${colour}"/></svg>`;
}

// Motif library: each creature gets a bold, simple silhouette scene.
const MOTIFS = {
  imp: `<circle cx="50" cy="30" r="15" fill="#ffb35c"/><path d="M38 20 L30 6 L44 14 Z M62 20 L70 6 L56 14 Z" fill="#7a2408"/><circle cx="44" cy="29" r="3" fill="#331c02"/><circle cx="56" cy="29" r="3" fill="#331c02"/><path d="M42 39 Q50 45 58 39" stroke="#331c02" stroke-width="2.6" fill="none"/><path d="M50 46 C38 54 40 66 50 74 C60 66 62 54 50 46Z" fill="#ff7a2e"/>`,
  hound: `<ellipse cx="50" cy="48" rx="27" ry="15" fill="#8a3a10"/><circle cx="76" cy="38" r="12" fill="#a84a16"/><path d="M70 28 L64 14 L76 22 Z" fill="#5c1a06"/><circle cx="79" cy="36" r="2.6" fill="#ffe9a8"/><path d="M84 44 L94 48 L84 52 Z" fill="#fdf6e3"/><path d="M24 42 Q10 30 14 16 Q26 26 30 38Z" fill="#ff7a2e"/><rect x="34" y="58" width="7" height="15" fill="#5c1a06"/><rect x="60" y="58" width="7" height="15" fill="#5c1a06"/>`,
  golem: `<rect x="30" y="26" width="40" height="38" rx="9" fill="#6e2a10"/><rect x="16" y="34" width="15" height="30" rx="7" fill="#8a3a10"/><rect x="69" y="34" width="15" height="30" rx="7" fill="#8a3a10"/><circle cx="42" cy="42" r="4" fill="#ffd76a"/><circle cx="58" cy="42" r="4" fill="#ffd76a"/><path d="M40 56 L60 56" stroke="#ffd76a" stroke-width="3.4"/><path d="M50 8 C42 18 44 24 50 28 C56 24 58 18 50 8Z" fill="#ff9a3c"/>`,
  phoenix: `<path d="M50 70 C34 54 34 34 50 14 C66 34 66 54 50 70Z" fill="#ff9a3c"/><path d="M50 62 C41 50 42 38 50 27 C58 38 59 50 50 62Z" fill="#ffd76a"/><path d="M34 46 Q12 40 8 20 Q28 26 38 38Z M66 46 Q88 40 92 20 Q72 26 62 38Z" fill="#e05e14"/><circle cx="50" cy="34" r="3.4" fill="#331c02"/>`,
  spark: `<path d="M54 4 L26 46 L44 46 L38 76 L74 32 L54 32 Z" fill="#ffd76a" stroke="#b05e08" stroke-width="2.4"/>`,
  sprite: `<circle cx="50" cy="34" r="14" fill="#aee9ff"/><path d="M38 26 Q18 10 12 26 Q26 34 38 34Z M62 26 Q82 10 88 26 Q74 34 62 34Z" fill="#57c8f2" opacity=".8"/><circle cx="45" cy="33" r="2.6" fill="#052a44"/><circle cx="55" cy="33" r="2.6" fill="#052a44"/><path d="M50 48 C42 58 42 68 50 76 C58 68 58 58 50 48Z" fill="#0f6f9e"/>`,
  serpent: `<path d="M18 66 Q34 30 52 44 Q70 58 84 26" stroke="#1283b8" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="86" cy="22" r="10" fill="#57c8f2"/><circle cx="89" cy="20" r="2.4" fill="#052a44"/><path d="M94 26 L104 30 L94 33Z" fill="#fdf6e3"/><path d="M30 44 L24 30 L40 38Z M56 52 L54 36 L66 46Z" fill="#aee9ff"/>`,
  turtle: `<ellipse cx="50" cy="50" rx="30" ry="20" fill="#0f6f9e"/><path d="M28 44 Q50 28 72 44 M36 62 Q50 50 64 62 M50 32 L50 68" stroke="#aee9ff" stroke-width="2.6" fill="none"/><circle cx="84" cy="46" r="8" fill="#57c8f2"/><circle cx="86" cy="44" r="2" fill="#052a44"/><ellipse cx="26" cy="66" rx="9" ry="5" fill="#57c8f2"/><ellipse cx="70" cy="68" rx="9" ry="5" fill="#57c8f2"/>`,
  leviathan: `<path d="M8 54 Q30 26 58 34 Q84 42 94 24 L92 52 Q96 66 84 72 Q50 86 20 70 Q6 64 8 54Z" fill="#073a5e"/><path d="M22 62 Q50 74 82 62" stroke="#aee9ff" stroke-width="3" fill="none"/><circle cx="78" cy="44" r="4" fill="#ffd76a"/><path d="M34 34 L28 16 L46 28Z M56 36 L56 18 L68 30Z" fill="#57c8f2"/><path d="M86 58 L92 66 L80 64Z M72 64 L76 72 L66 68Z" fill="#fdf6e3"/>`,
  jelly: `<path d="M26 40 A24 22 0 0 1 74 40 Q62 48 50 40 Q38 48 26 40Z" fill="#aee9ff"/><circle cx="42" cy="30" r="3" fill="#052a44"/><circle cx="58" cy="30" r="3" fill="#052a44"/><path d="M34 44 Q30 60 36 74 M50 46 Q46 62 52 76 M66 44 Q70 60 64 74" stroke="#57c8f2" stroke-width="4.4" fill="none" stroke-linecap="round"/>`,
  sprout: `<path d="M50 76 L50 44" stroke="#2e7d46" stroke-width="6" stroke-linecap="round"/><path d="M50 48 Q28 46 22 24 Q46 26 50 48Z" fill="#7dd87d"/><path d="M50 42 Q72 40 78 18 Q54 20 50 42Z" fill="#4caf6d"/><circle cx="50" cy="62" r="9" fill="#a8e6a1"/><circle cx="47" cy="61" r="1.8" fill="#0c3a20"/><circle cx="53" cy="61" r="1.8" fill="#0c3a20"/>`,
  stag: `<ellipse cx="48" cy="54" rx="26" ry="15" fill="#2e7d46"/><circle cx="76" cy="40" r="10" fill="#4caf6d"/><path d="M72 32 Q60 12 46 12 M72 32 Q78 10 92 8 M60 18 L54 6 M84 16 L84 4" stroke="#d9c8a8" stroke-width="3.6" fill="none" stroke-linecap="round"/><circle cx="79" cy="38" r="2.4" fill="#0c3a20"/><rect x="32" y="64" width="6" height="14" fill="#14532d"/><rect x="58" y="64" width="6" height="14" fill="#14532d"/><circle cx="42" cy="50" r="4" fill="#ffd76a"/><circle cx="56" cy="58" r="3.4" fill="#ffd76a"/>`,
  treant: `<rect x="42" y="38" width="16" height="38" rx="6" fill="#5c3a16"/><circle cx="50" cy="28" r="21" fill="#2e7d46"/><circle cx="32" cy="38" r="13" fill="#4caf6d"/><circle cx="68" cy="38" r="13" fill="#14532d"/><circle cx="45" cy="52" r="2.8" fill="#ffd76a"/><circle cx="56" cy="52" r="2.8" fill="#ffd76a"/><path d="M43 64 Q50 59 57 64" stroke="#ffd76a" stroke-width="2.6" fill="none"/><path d="M42 48 L22 36 M58 48 L78 34" stroke="#5c3a16" stroke-width="7" stroke-linecap="round"/>`,
  fox: `<path d="M28 30 L22 8 L42 20 Q50 16 58 20 L78 8 L72 30 Q76 52 50 68 Q24 52 28 30Z" fill="#4caf6d"/><path d="M36 46 Q50 60 64 46 Q58 66 50 68 Q42 66 36 46Z" fill="#eaf7e4"/><circle cx="40" cy="38" r="3" fill="#0c3a20"/><circle cx="60" cy="38" r="3" fill="#0c3a20"/><circle cx="50" cy="56" r="3.4" fill="#0c3a20"/><path d="M50 12 L54 22 L46 22Z" fill="#ffd76a"/>`,
  moth: `<ellipse cx="30" cy="40" rx="20" ry="13" fill="#2e7d46" transform="rotate(-24 30 40)"/><ellipse cx="70" cy="40" rx="20" ry="13" fill="#2e7d46" transform="rotate(24 70 40)"/><ellipse cx="34" cy="60" rx="15" ry="10" fill="#4caf6d" transform="rotate(20 34 60)"/><ellipse cx="66" cy="60" rx="15" ry="10" fill="#4caf6d" transform="rotate(-20 66 60)"/><ellipse cx="50" cy="48" rx="7" ry="19" fill="#14532d"/><circle cx="50" cy="27" r="7" fill="#7dd87d"/><path d="M46 22 Q36 8 28 8 M54 22 Q64 8 72 8" stroke="#d9c8a8" stroke-width="2.6" fill="none"/>`,
  owl: `<ellipse cx="50" cy="46" rx="23" ry="27" fill="#6d3fc0"/><circle cx="41" cy="38" r="8.5" fill="#fdf6e3"/><circle cx="59" cy="38" r="8.5" fill="#fdf6e3"/><circle cx="41" cy="38" r="3.6" fill="#28124e"/><circle cx="59" cy="38" r="3.6" fill="#28124e"/><path d="M45 50 L55 50 L50 57Z" fill="#ffd76a"/><path d="M30 26 L24 12 L40 20Z M70 26 L76 12 L60 20Z" fill="#3b1d6e"/><path d="M38 66 Q50 72 62 66" stroke="#c9a7ff" stroke-width="3" fill="none"/>`,
  knight: `<path d="M50 8 L72 18 L72 44 Q72 64 50 76 Q28 64 28 44 L28 18Z" fill="#3b1d6e" stroke="#c9a7ff" stroke-width="2.6"/><path d="M50 18 L54 32 L68 32 L57 41 L61 55 L50 46 L39 55 L43 41 L32 32 L46 32Z" fill="#ffd76a"/>`,
  dragon: `<path d="M30 68 Q26 40 48 32 Q72 24 84 10 L86 30 Q96 40 86 50 Q64 66 44 62 Q34 74 30 68Z" fill="#6d3fc0"/><path d="M44 36 Q22 22 10 30 Q26 46 42 46Z" fill="#c9a7ff"/><circle cx="80" cy="26" r="3" fill="#ffd76a"/><path d="M86 38 L98 42 L86 46Z" fill="#fdf6e3"/><path d="M52 44 L58 56 L46 54Z M66 40 L72 52 L60 50Z" fill="#ffd76a"/>`,
  witch: `<path d="M50 4 L66 36 L34 36Z" fill="#28124e"/><ellipse cx="50" cy="38" rx="27" ry="6" fill="#3b1d6e"/><circle cx="50" cy="50" r="13" fill="#e8d5ff"/><circle cx="45" cy="49" r="2.4" fill="#28124e"/><circle cx="55" cy="49" r="2.4" fill="#28124e"/><path d="M44 58 Q50 62 56 58" stroke="#28124e" stroke-width="2.4" fill="none"/><path d="M50 18 L52 24 L58 24 L53 28 L55 34 L50 30 L45 34 L47 28 L42 24 L48 24Z" fill="#ffd76a"/>`,
  comet: `<circle cx="68" cy="26" r="13" fill="#ffd76a"/><path d="M58 34 L14 72 M64 40 L30 76 M50 28 L8 52" stroke="#c9a7ff" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="18" r="3" fill="#fdf6e3"/><circle cx="88" cy="52" r="3.4" fill="#fdf6e3"/><circle cx="40" cy="60" r="2.6" fill="#fdf6e3"/>`,
  crab: `<ellipse cx="50" cy="52" rx="24" ry="16" fill="#c9453c"/><circle cx="26" cy="34" r="12" fill="#e05e4a"/><circle cx="74" cy="34" r="12" fill="#e05e4a"/><path d="M26 26 L32 34 L20 36Z M74 26 L80 36 L68 34Z" fill="#7a1d12"/><circle cx="43" cy="46" r="3" fill="#331c02"/><circle cx="57" cy="46" r="3" fill="#331c02"/><path d="M28 64 L14 74 M72 64 L86 74 M30 58 L16 60 M70 58 L84 60" stroke="#c9453c" stroke-width="5" stroke-linecap="round"/>`,
  angler: `<ellipse cx="48" cy="50" rx="30" ry="21" fill="#123c47"/><path d="M48 32 Q54 12 72 12" stroke="#7fe7dc" stroke-width="3.4" fill="none"/><circle cx="74" cy="13" r="7" fill="#ffd76a"/><circle cx="62" cy="44" r="4" fill="#7fe7dc"/><path d="M70 56 Q58 66 44 60 L52 52 L58 62 L64 52Z" fill="#fdf6e3"/><path d="M20 50 L6 38 L8 62Z" fill="#0b2a33"/>`,
};

export function motifSvg(motifId) {
  const body = MOTIFS[motifId] || MOTIFS.sprite;
  return `<svg viewBox="0 0 100 80" aria-hidden="true">${body}</svg>`;
}

// ability: null | guard | swift | pierce | drain | burn | mend | echo
// burn/mend carry an amount; everything else is a keyword.
export const CARD_POOL = [
  { id: "cinder-imp", name: "Cinder Imp", suit: "ember", cost: 1, attack: 2, health: 1, ability: "swift", motif: "imp", flavour: "It signs the guest book in scorch marks." },
  { id: "ember-hound", name: "Ember Hound", suit: "ember", cost: 3, attack: 4, health: 3, ability: "pierce", motif: "hound", flavour: "Fetches sticks. The sticks are on fire." },
  { id: "furnace-golem", name: "Furnace Golem", suit: "ember", cost: 5, attack: 4, health: 7, ability: "guard", motif: "golem", flavour: "The casino heats the whole sea with him." },
  { id: "ash-phoenix", name: "Ash Phoenix", suit: "ember", cost: 7, attack: 7, health: 6, ability: "burn", amount: 3, motif: "phoenix", flavour: "Every ending is just a warmer beginning." },
  { id: "spark-duellist", name: "Spark Duellist", suit: "ember", cost: 2, attack: 3, health: 2, ability: "burn", amount: 1, motif: "spark", flavour: "Bows, then sets your sleeve alight." },
  { id: "magma-crab", name: "Magma Crab", suit: "ember", cost: 4, attack: 3, health: 6, ability: "guard", motif: "crab", flavour: "Sideways is the only honest direction." },

  { id: "tide-sprite", name: "Tide Sprite", suit: "tide", cost: 1, attack: 1, health: 2, ability: "echo", motif: "sprite", flavour: "She hums the tide tables from memory." },
  { id: "brine-serpent", name: "Brine Serpent", suit: "tide", cost: 4, attack: 5, health: 4, ability: "swift", motif: "serpent", flavour: "The current arrives before the serpent does." },
  { id: "lantern-turtle", name: "Lantern Turtle", suit: "tide", cost: 3, attack: 2, health: 6, ability: "guard", motif: "turtle", flavour: "A slow light is still a light." },
  { id: "abyss-leviathan", name: "Abyss Leviathan", suit: "tide", cost: 8, attack: 9, health: 9, ability: "pierce", motif: "leviathan", flavour: "The Dealer keeps it under the table. Mostly." },
  { id: "moon-jelly", name: "Moon Jelly", suit: "tide", cost: 2, attack: 2, health: 3, ability: "mend", amount: 3, motif: "jelly", flavour: "Its sting soothes. Nobody knows why." },
  { id: "deep-angler", name: "Deep Angler", suit: "tide", cost: 5, attack: 5, health: 5, ability: "drain", motif: "angler", flavour: "Follow the light, it says. Do not." },

  { id: "kelp-sprout", name: "Kelp Sprout", suit: "thorn", cost: 1, attack: 1, health: 3, ability: "mend", amount: 2, motif: "sprout", flavour: "Grows toward the lantern, always." },
  { id: "briar-stag", name: "Briar Stag", suit: "thorn", cost: 4, attack: 4, health: 5, ability: "drain", motif: "stag", flavour: "Antlers full of fireflies and old debts." },
  { id: "wreck-treant", name: "Wreck Treant", suit: "thorn", cost: 6, attack: 5, health: 9, ability: "guard", motif: "treant", flavour: "It was a mast once. It remembers storms." },
  { id: "moss-fox", name: "Moss Fox", suit: "thorn", cost: 2, attack: 3, health: 2, ability: "swift", motif: "fox", flavour: "Nine-tenths shadow, one-tenth teeth." },
  { id: "dusk-moth", name: "Dusk Moth", suit: "thorn", cost: 3, attack: 3, health: 4, ability: "echo", motif: "moth", flavour: "Reads the cards by lantern-light." },
  { id: "thornback-boar", name: "Thornback Boar", suit: "thorn", cost: 5, attack: 6, health: 5, ability: "pierce", motif: "stag", flavour: "Charges first, apologises never." },

  { id: "star-owl", name: "Star Owl", suit: "star", cost: 2, attack: 2, health: 3, ability: "echo", motif: "owl", flavour: "It has seen your hand. It is being polite." },
  { id: "comet-knight", name: "Comet Knight", suit: "star", cost: 5, attack: 6, health: 5, ability: "swift", motif: "knight", flavour: "Sworn to a constellation that moved." },
  { id: "void-dragon", name: "Void Dragon", suit: "star", cost: 8, attack: 8, health: 8, ability: "burn", amount: 4, motif: "dragon", flavour: "It collects wagers and small moons." },
  { id: "tide-witch", name: "Tide Witch", suit: "star", cost: 4, attack: 3, health: 5, ability: "mend", amount: 4, motif: "witch", flavour: "She deals in futures and slightly used luck." },
  { id: "falling-comet", name: "Falling Comet", suit: "star", cost: 3, attack: 4, health: 2, ability: "pierce", motif: "comet", flavour: "Make a wish. Duck first." },
  { id: "eclipse-sentinel", name: "Eclipse Sentinel", suit: "star", cost: 6, attack: 4, health: 8, ability: "guard", motif: "knight", flavour: "It stands where the light used to be." },
];

export const ABILITY_LABELS = {
  guard: "Guard",
  swift: "Swift",
  pierce: "Pierce",
  drain: "Drain",
  burn: "Burn",
  mend: "Mend",
  echo: "Echo",
};

export function abilityText(card) {
  if (!card.ability) return "";
  if (card.ability === "burn") return `Burn ${card.amount} — deal ${card.amount} when played`;
  if (card.ability === "mend") return `Mend ${card.amount} — heal ${card.amount} when played`;
  if (card.ability === "guard") return "Guard — enemies must attack this first";
  if (card.ability === "swift") return "Swift — can attack at once";
  if (card.ability === "pierce") return "Pierce — excess damage hits the face";
  if (card.ability === "drain") return "Drain — heal for damage dealt";
  if (card.ability === "echo") return "Echo — draw a card when played";
  return "";
}

export function cardById(id) {
  return CARD_POOL.find((card) => card.id === id) || null;
}

// Hero cards fanned on the title screen: one signature card per suit plus
// the Leviathan in the middle.
export const HERO_CARD_IDS = ["ember-hound", "briar-stag", "abyss-leviathan", "star-owl", "comet-knight"];
