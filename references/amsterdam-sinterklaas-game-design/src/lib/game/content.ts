import type { Kind, PowerId, Quip, Spice } from "./types";

export const AVATARS = ["🎅", "🚲", "🧀", "🌷", "🐟", "⛵", "🍪", "🧇", "🦆", "🧦", "🎩", "🥿", "🐓", "🎁", "🕯️", "🦢"];

export const KIND_INFO: Record<Kind, { name: string; nl: string; emoji: string; rules: string }> = {
  poem: {
    name: "Roast the Rijm",
    nl: "Rijm of Roast",
    emoji: "📜",
    rules: "Sinterklaas surprise poems! Finish a line that teases your target. Then everyone votes for the funniest. No votes = punishment.",
  },
  tap: {
    name: "Pepernoten Razernij",
    nl: "Pepernoten Razernij",
    emoji: "🍪",
    rules: "Tap the pepernoot as fast as you can for 10 seconds. Slowest tapper gets the dare.",
  },
  stop: {
    name: "Stoomboot Stop",
    nl: "Stop de Stoomboot",
    emoji: "⛵",
    rules: "The steamboat sails into Amsterdam. Stop it at EXACTLY the target time. The clock vanishes halfway. Trust your gut!",
  },
  quiz: {
    name: "Wat zeg je nou?!",
    nl: "Wat zeg je nou?!",
    emoji: "🗣️",
    rules: "3 Dutch phrases. Pick the real meaning. Fast answers earn bonus points. Wrong answers earn pity.",
  },
  likely: {
    name: "Wie valt in de gracht?",
    nl: "Wie valt in de gracht?",
    emoji: "🌊",
    rules: "Vote who fits the question best. The most-voted victim gets the dare. Voting with the majority earns points.",
  },
};

export const POWERS: Record<PowerId, { name: string; emoji: string; desc: string; target: boolean; nl: string }> = {
  steal: { name: "Pietenstreek", emoji: "🕵️", desc: "Steal up to 200 points from a player.", target: true, nl: "Hap hap, die is van mij!" },
  shield: { name: "Klompenschild", emoji: "🥿", desc: "Blocks the next dare or power aimed at you.", target: false, nl: "Mijn klomp, mijn kasteel." },
  double: { name: "Dubbele Pepernoot", emoji: "🍪", desc: "Your next round points count double.", target: false, nl: "Dubbel zoveel, dubbel zo gezellig." },
  curse: { name: "Roetveeg", emoji: "🌫️", desc: "A player's next round points are halved.", target: true, nl: "Een veegje roet, een wereld van verschil." },
  swap: { name: "Wissel met de Sint", emoji: "🔄", desc: "Swap scores with the leader (cannot be the leader).", target: false, nl: "Ruilen, ouwe!" },
  pass: { name: "Doorgeefluik", emoji: "📦", desc: "Pass a dare aimed at you to someone else.", target: true, nl: "Niet van mij, wel van jou." },
  zap: { name: "Sint's Oordeel", emoji: "📜", desc: "Hand a player a fresh random dare.", target: true, nl: "Het boek heeft gesproken." },
};

export const POWER_IDS = Object.keys(POWERS) as PowerId[];

// ---------- quips: Dutch phrase + English translation, by spice ----------
export const WIN_QUIPS: Quip[][] = [
  [
    { nl: "Lekker bezig, hoor!", en: "Nicely done!" },
    { nl: "Appeltje eitje!", en: "Piece of cake!" },
    { nl: "Je zult maar zo goed zijn.", en: "Imagine being this good." },
    { nl: "Gezellig, een winnaar!", en: "Cozy, a winner!" },
  ],
  [
    { nl: "Tering, wat een held!", en: "Damn, what a hero!" },
    { nl: "Kijk 'm gaan, die pepernoot!", en: "Look at him go, that pepernoot!" },
    { nl: "Verdorie, die kan wat!", en: "Dang, that one has skills!" },
  ],
  [
    { nl: "Godverdomme, wat een bak!", en: "Goddamn, what a legend!" },
    { nl: "Kijk die klootzak shinen!", en: "Look at that bastard shine!" },
    { nl: "Kut, wat ben jij goed!", en: "Damn, you're good!" },
  ],
];

export const LOSE_QUIPS: Quip[][] = [
  [
    { nl: "Nou breekt mijn klomp!", en: "Well I'll be darned!" },
    { nl: "Jij bent de pineut!", en: "You're the sucker!" },
    { nl: "Lekker puh!", en: "Nyah nyah, serves you right!" },
    { nl: "De Sint heeft je op de lijst gezet.", en: "Sinterklaas put you on the list." },
  ],
  [
    { nl: "Sukkel! Maar wel onze sukkel.", en: "Dummy! But our dummy." },
    { nl: "Wat een eikel, zeg!", en: "What an acorn (jerk), man!" },
    { nl: "Tering, dat deed pijn om te zien.", en: "Damn, that hurt to watch." },
  ],
  [
    { nl: "Flikker op met je pakjes, loser!", en: "Piss off with your presents, loser!" },
    { nl: "Kut met peren, dit wordt een ramp.", en: "A right mess (lit. c*nt with pears)." },
    { nl: "Oetlul! Dare time.", en: "Utter muppet! Dare time." },
    { nl: "Krijg de kolere, het is gebeurd.", en: "Get the cholera, it's over." },
  ],
];

export const BLOCK_QUIPS: Quip[][] = [
  [{ nl: "Klompenschild geactiveerd!", en: "Clog shield activated!" }],
  [{ nl: "Verdorie, geblokkeerd!", en: "Dang, blocked!" }],
  [{ nl: "Rot op, jij komt er niet doorheen!", en: "Get lost, you're not getting through!" }],
];

export const POWER_QUIPS: Quip[][] = [
  [{ nl: "Slim gespeeld!", en: "Smartly played!" }, { nl: "Wat een Pietenstreek!", en: "What a Piet-prank!" }],
  [{ nl: "Haha, sukkel!", en: "Haha, dummy!" }, { nl: "Tering, wat gemeen!", en: "Damn, how mean!" }],
  [{ nl: "Klootzak! (met liefde)", en: "Bastard! (with love)" }, { nl: "Kut, dat voelde je!", en: "Damn, you felt that!" }],
];

export const WAITING_QUIPS = [
  "Wachten op de trage Piet…",
  "Nog even, de stoomboot heeft vertraging.",
  "Iemand zit zeker nog in de kroeg.",
  "Er zijn mensen die liever fietsen dan typen.",
];

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function pickQuip(table: Quip[][], spice: Spice): Quip {
  return pick(table[spice]);
}

// ---------- dares (punishments) ----------
export interface DareDef {
  text: string;
  nl: string;
  pen: number;
  title?: string;
  spice: Spice; // minimum spice level
}

export const DARES: DareDef[] = [
  { text: "Sing 'Zie ginds komt de stoomboot' like an opera singer. Full vibrato.", nl: "Zing als een diva!", pen: -50, spice: 0 },
  { text: "Speak in an over-the-top Amsterdam accent until the next round starts.", nl: "Hoe is 't, mokkel?", pen: -50, spice: 0 },
  { text: "Ring an imaginary bike bell ('kring kring!') every time someone says your name, until the next round.", nl: "Kring kring, fietser!", pen: -50, spice: 0 },
  { text: "Give a 20-second tour-guide speech about the nearest object as if it were in the Rijksmuseum.", nl: "Dames en heren, een meesterwerk.", pen: -75, spice: 0 },
  { text: "Put a sock on your head (your 'klomp-hat') and wear it until the next round. Title earned!", nl: "Klomp op je kop.", pen: -50, title: "Klompenkop", spice: 0 },
  { text: "Whisper everything for the next round. Sinterklaas is sleeping.", nl: "Sssst, de Sint slaapt.", pen: -50, spice: 0 },
  { text: "Tell your most embarrassing gift-giving fail. The group scores it out of 10.", nl: "Biecht maar op!", pen: -75, spice: 0 },
  { text: "Hold a dramatic funeral speech for the last pepernoot you ate.", nl: "Rust zacht, kruidnoot.", pen: -50, spice: 0 },
  { text: "Be the herring: lie down on the floor and wiggle for 10 seconds, no laughing allowed.", nl: "Haring in 't zuur.", pen: -75, title: "Rauwe Haring", spice: 0 },
  { text: "Let the group give you a Sinterklaas poem nickname. You answer to it all game.", nl: "Jij heet nu Pietje Puk.", pen: -50, title: "Pietje Puk", spice: 0 },
  { text: "Call yourself 'sufferd' (dummy) before every sentence until the next round.", nl: "Ik ben een sufferd, maar…", pen: -50, title: "Sufferd", spice: 1 },
  { text: "Shout 'TERING, wat een weer!' out of the nearest window. Bonus: wave at a neighbour.", nl: "Tering, wat een weer!", pen: -75, spice: 1 },
  { text: "Insult the person on your right with a Dutch compliment-insult: 'Je bent een eikel, maar wel een schattige.'", nl: "Eikel, maar schattig.", pen: -75, spice: 1 },
  { text: "Say 'Verdorie, wat ben ik slecht' with deep sincerity, hand on heart, to everyone in the room.", nl: "Verdorie, wat ben ik slecht.", pen: -50, title: "Sukkel", spice: 1 },
  { text: "Defend yourself in court for being a sukkel. 30-second closing argument.", nl: "Edelachtbare, ik ben onschuldig.", pen: -75, spice: 1 },
  { text: "Scream 'KUT MET PEREN!' like a football commentator whose team just lost.", nl: "Kut met peren!", pen: -75, spice: 2 },
  { text: "Tell the group to 'flikker op' in your sweetest, kindest voice. Then hug them.", nl: "Flikker op, schat.", pen: -75, spice: 2 },
  { text: "Announce 'Ik ben een oetlul' to the room like a royal decree. Everybody bows.", nl: "Ik ben een oetlul. Gezellig.", pen: -100, title: "Oetlul", spice: 2 },
  { text: "Ouwehoer (talk nonsense) for 20 seconds about why Sinterklaas is better than Santa. No pauses.", nl: "Ouwehoeren voor gevorderden.", pen: -75, spice: 2 },
  { text: "Say 'Godverdomme, ik ben een klootzak' with the tone of a Dutch news anchor.", nl: "Het journaal meldt: klootzak.", pen: -100, title: "Klootzak", spice: 2 },
];

export const FINAL_DARES: DareDef[] = [
  { text: "THE GROTE STRAF: the group writes a 4-line Sinterklaas poem roasting you. You read it out loud, with feeling.", nl: "Het gedicht der schande.", pen: 0, spice: 0 },
  { text: "THE GROTE STRAF: bake-off apology. Offer an official apology to every player, in Dutch-accented English.", nl: "Sorry, sorry, sorry!", pen: 0, spice: 0 },
  { text: "THE GROTE STRAF: carry the winner around the room like the Sint, singing 'Zie ginds komt de stoomboot'.", nl: "Draag de Sint!", pen: 0, spice: 0 },
];

// ---------- quiz ----------
export interface QuizDef {
  q: string;
  options: string[];
  correct: number;
  hint: string;
  spice: Spice;
}

export const QUIZ: QuizDef[] = [
  { q: "'Appeltje eitje' means…", options: ["A fruit salad", "Piece of cake (very easy)", "Egg on your face", "Breakfast time"], correct: 1, hint: "Literally 'little apple, little egg'. Used for something super easy.", spice: 0 },
  { q: "'Nou breekt mijn klomp!' is said when you are…", options: ["Shocked or amazed", "Buying shoes", "Very hungry", "Going to bed"], correct: 0, hint: "'Now my clog breaks!', the Dutch 'well I'll be darned!'.", spice: 0 },
  { q: "'Het regent pijpenstelen' means…", options: ["Smokers are on the roof", "It's pouring with rain", "Pipes are leaking", "It's foggy"], correct: 1, hint: "Raining pipe-stems = raining cats and dogs.", spice: 0 },
  { q: "'Een kat in de zak kopen' means…", options: ["Adopt a pet", "Buy something without checking it", "Steal a gift", "Be very lucky"], correct: 1, hint: "Buying a cat in a bag. Same as buying a pig in a poke.", spice: 0 },
  { q: "'Met de deur in huis vallen' means…", options: ["Break into a house", "Get straight to the point, bluntly", "Move in with someone", "Slam a door"], correct: 1, hint: "To fall into the house with the door. Blurt it out without warm-up.", spice: 0 },
  { q: "'Dat is andere koek' means…", options: ["That's a different cake", "That's a different story entirely", "That's too sweet", "I want more"], correct: 1, hint: "Other cake = a whole other matter.", spice: 0 },
  { q: "'De kogel is door de kerk' means…", options: ["A bullet hit the church", "The decision has been made", "It's Sunday", "Someone is in trouble"], correct: 1, hint: "The die is cast: finally decided.", spice: 0 },
  { q: "'Doe maar gewoon, dan doe je al gek genoeg' means…", options: ["Act normal, that's crazy enough", "Be as wild as possible", "Act like Sinterklaas", "Just do your homework"], correct: 0, hint: "The unofficial Dutch national motto: don't stand out.", spice: 0 },
  { q: "'Zo gek als een deur' means…", options: ["Very crazy", "Very quiet", "Very tall", "Very polite"], correct: 0, hint: "Crazy as a door. Totally nuts.", spice: 0 },
  { q: "'De pineut zijn' means…", options: ["Be the one who gets the short end", "Be a pine tree", "Be the winner", "Be very rich"], correct: 0, hint: "To be the sucker who pays or suffers.", spice: 0 },
  { q: "'Tussen wal en schip vallen' means…", options: ["Fall into the canal", "Fall through the cracks", "Miss the boat on purpose", "Get seasick"], correct: 1, hint: "Falling between quay and ship: lost between two options.", spice: 0 },
  { q: "'Als de kat van huis is, dansen de muizen op tafel' means…", options: ["Mice love tables", "When the cat's away, the mice will play", "Cats hate dancing", "Always lock your house"], correct: 1, hint: "Exactly the English saying.", spice: 0 },
  { q: "'Lekker puh!' is said when…", options: ["You've eaten something good", "You gloat that someone got what they deserved", "You're sick", "You're surprised"], correct: 1, hint: "Dutch 'nyah nyah, serves you right'.", spice: 0 },
  { q: "'Sufferd' means…", options: ["A sufferer", "A dope or dummy", "A surfer", "A sugar lover"], correct: 1, hint: "A mild insult for a clumsy dummy.", spice: 1 },
  { q: "'Eikel' literally means…", options: ["Acorn (also: a jerk)", "Eagle", "Egg", "Eel"], correct: 0, hint: "An acorn, but also what you call someone annoying.", spice: 1 },
  { q: "'Tering!' is a Dutch exclamation like…", options: ["Damn!", "Hooray!", "Please!", "Cheers!"], correct: 0, hint: "From an old word for tuberculosis. Mild swear, used for surprise.", spice: 1 },
  { q: "'Verdorie!' is the Dutch version of…", options: ["Dang!", "Sorry!", "Hello!", "Yum!"], correct: 0, hint: "A polite way to say 'damn'.", spice: 1 },
  { q: "'Kolere!' is a swear that means…", options: ["Damn (lit. cholera)", "Hurray", "Cold weather", "Collar"], correct: 0, hint: "Named after the disease cholera, used as a curse.", spice: 1 },
  { q: "'Kut met peren' means…", options: ["A fruit dessert", "A total mess", "A sweet surprise", "A broken bike"], correct: 1, hint: "Rude: lit. 'c*nt with pears'. Means a messy disaster.", spice: 2 },
  { q: "'Ouwehoeren' means…", options: ["Visiting old people", "Talking utter nonsense", "Doing laundry", "Telling a story fairly"], correct: 1, hint: "Chatting rubbish / bullshitting.", spice: 2 },
  { q: "'Flikker op!' means…", options: ["Take a photo", "Piss off!", "Light a candle", "Fly high"], correct: 1, hint: "Rude: go away.", spice: 2 },
  { q: "'Oetlul' is a Dutch insult meaning…", options: ["A total muppet", "A cozy person", "A clumsy cyclist", "A winner"], correct: 0, hint: "A strong, but mostly playful, insult.", spice: 2 },
  { q: "'Godverdomme' is used to express…", options: ["Strong frustration", "Joy", "Sleepiness", "Politeness"], correct: 0, hint: "Goddamn it! The most Dutch of swears.", spice: 2 },
];

// ---------- "who is most likely" prompts ----------
export const LIKELY: { text: string; spice: Spice }[] = [
  { text: "Who would most likely fall into a canal on the way home?", spice: 0 },
  { text: "Who would cycle with three people on one bike?", spice: 0 },
  { text: "Who would steal the last pepernoot and deny it?", spice: 0 },
  { text: "Who would take 40 minutes to pick a stroopwafel?", spice: 0 },
  { text: "Who would get lost in the Jordaan with Google Maps open?", spice: 0 },
  { text: "Who would hide in the bathroom during the family party?", spice: 0 },
  { text: "Who is most likely to get a 'roe' (a birch rod) from Sinterklaas?", spice: 0 },
  { text: "Who would fall asleep during the Sinterklaas poems?", spice: 0 },
  { text: "Who would try to bargain at the Albert Cuyp for a free herring?", spice: 0 },
  { text: "Who would tell Sinterklaas to 'rot op'?", spice: 1 },
  { text: "Who would get a bike fine and argue about it for an hour?", spice: 1 },
  { text: "Who is the biggest sukkel when packing a gift?", spice: 1 },
  { text: "Who would say 'tering' loudest when stepping in a puddle?", spice: 1 },
  { text: "Who would ouwehoeren their way out of a bike fine?", spice: 2 },
  { text: "Who is the biggest klootzak when playing board games?", spice: 2 },
  { text: "Who would shout 'godverdomme' at the steamboat?", spice: 2 },
  { text: "Who would flikker the gifts into the canal if they got socks?", spice: 2 },
];

// ---------- poem prompts ({t} = target name) ----------
export const POEM_PROMPTS: { text: string; spice: Spice }[] = [
  { text: "Lieve {t}, jij bent zo ____ dat de Sint zelf ervan huilt.", spice: 0 },
  { text: "Roetveegpiet vond in de schoen van {t}: ____", spice: 0 },
  { text: "{t} valt altijd in de gracht omdat ____", spice: 0 },
  { text: "Het cadeau dat {t} écht verdient: ____", spice: 0 },
  { text: "Als {t} een stroopwafel was, dan ____", spice: 0 },
  { text: "Sinterklaas kapoentje, {t} heeft in zijn schoentje ____", spice: 0 },
  { text: "{t}, jij fietst als iemand die ____", spice: 1 },
  { text: "Tering, {t}! Niemand weet dat je stiekem ____", spice: 1 },
  { text: "{t} is een echte sukkel, want ____", spice: 1 },
  { text: "Kut, {t}! Je bent zo ____ dat zelfs de haring wegzwemt.", spice: 2 },
  { text: "{t} is zo'n klootzak, dat ____", spice: 2 },
  { text: "Flikker op {t}, want ____", spice: 2 },
];

export function allowed<T extends { spice: Spice }>(arr: T[], spice: Spice): T[] {
  return arr.filter((x) => x.spice <= spice);
}
