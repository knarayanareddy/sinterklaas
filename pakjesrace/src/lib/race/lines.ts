/**
 * Authored Dutch lines. Only these ids may ever be sent to a paid TTS provider: players
 * cannot inject their own text. Nicknames are never part of spoken text.
 * spicy: only used in "Amsterdams" (spicy) language mode.
 */
export type VoiceRole = "sint" | "piet" | "oma" | "narrator" | "meeuw";

export interface Line {
  id: string;
  role: VoiceRole;
  nl: string;
  en: string;
  spicy?: boolean;
  /** roast = may be picked by De Grote Roast; twister = tongue twister */
  tag?: "roast" | "twister" | "announce" | "reaction";
}

export const LINES: Line[] = [
  // announcer / Sinterklaas
  { id: "a_lobby", role: "sint", nl: "Hoi hoi hoi! Wie wint de pakjesrace?", en: "Hi hi hi! Who will win the gift race?", tag: "announce" },
  { id: "a_countdown", role: "narrator", nl: "Op uw plaatsen, klaar, hup!", en: "On your marks, get set, hup!", tag: "announce" },
  { id: "a_go", role: "sint", nl: "Naar de boot, hup hup hup!", en: "To the boat, hup hup hup!", tag: "announce" },
  { id: "a_finale", role: "narrator", nl: "Laatste stuk! Het wordt spannend!", en: "Final stretch! It's getting exciting!", tag: "announce" },
  { id: "a_first", role: "sint", nl: "Eén is binnen! De ander moet nog!", en: "One is home! The other still has to go!", tag: "announce" },
  { id: "a_win", role: "sint", nl: "Gefeliciteerd! Wat een kampioen!", en: "Congratulations! What a champion!", tag: "announce" },
  { id: "a_draw", role: "oma", nl: "Gelijkspel! Dat is pas gezellig.", en: "A draw! Now that is cozy.", tag: "announce" },
  { id: "a_pause", role: "piet", nl: "Wacht even, iemand is zijn klomp kwijt.", en: "Hold on, someone lost their clog.", tag: "announce" },
  { id: "enc_clean_1", role: "sint", nl: "Kom op, kampioenen! Jullie kunnen het!", en: "Come on, champions! You've got this!" },
  { id: "enc_clean_2", role: "sint", nl: "Hup hup, wat een geweldige vaart!", en: "Keep going, what fantastic speed!" },
  { id: "enc_spicy_1", role: "sint", nl: "Godverdomme, wat gaan jullie lekker! Hup hup!", en: "Damn, you're doing brilliantly! Keep going!", spicy: true },
  { id: "enc_spicy_2", role: "sint", nl: "Kom op, verdomme! Jullie zijn sterren op wielen!", en: "Come on, damn it! You're stars on wheels!", spicy: true },
  { id: "enc_spicy_3", role: "sint", nl: "Potverdorie, knallen maar, stelletje helden!", en: "Blimey, keep smashing it, you heroes!", spicy: true },
  // sabotage / defence reactions
  { id: "r_gull", role: "meeuw", nl: "Meeuwen! Pak ze!", en: "Gulls! Get them!", tag: "reaction" },
  { id: "r_slip", role: "piet", nl: "Oeps, de straat is glad!", en: "Oops, the street is slippery!", tag: "reaction" },
  { id: "r_bomb", role: "piet", nl: "Tik tak, een pakketje voor jou!", en: "Tick tock, a parcel for you!", tag: "reaction" },
  { id: "r_shield", role: "oma", nl: "Klompen op slot!", en: "Clogs locked!", tag: "reaction" },
  { id: "r_bell", role: "oma", nl: "Kring kring, alles weg!", en: "Ring ring, all gone!", tag: "reaction" },
  { id: "r_blocked", role: "piet", nl: "Ha ha, te laat!", en: "Ha ha, too late!", tag: "reaction" },
  { id: "r_defused", role: "sint", nl: "Mooi gevangen, jongen!", en: "Nicely caught, kid!", tag: "reaction" },
  // roasts (De Grote Roast)
  { id: "roast_1", role: "sint", nl: "Je loopt als een pakjesboot zonder motor.", en: "You walk like a gift boat without an engine.", tag: "roast" },
  { id: "roast_2", role: "piet", nl: "Zelfs de pepernoten lopen sneller dan jij.", en: "Even the pepernoten run faster than you.", tag: "roast" },
  { id: "roast_3", role: "oma", nl: "Heb je je fiets thuisgelaten, of is dit je tempo?", en: "Did you leave your bike at home, or is this your pace?", tag: "roast" },
  { id: "roast_4", role: "sint", nl: "Nou breekt mijn klomp, wat een slakkengang!", en: "Well, break my clog, what a snail's pace!", tag: "roast" },
  { id: "roast_5", role: "piet", nl: "Jij bent zo snel, de stroopwafel is al koud.", en: "You are so fast, the stroopwafel has gone cold.", tag: "roast" },
  { id: "roast_6", role: "oma", nl: "Ach jongen, ga maar lekker zitten met een kopje chocomel.", en: "Oh dear, just sit down with a cup of hot chocolate.", tag: "roast" },
  { id: "roast_7", role: "sint", nl: "Godverdomme, wat een sukkel. Loop eens door!", en: "Goddammit, what a dummy. Keep walking!", spicy: true, tag: "roast" },
  { id: "roast_8", role: "piet", nl: "Flikker op met die slakkengang, kutfiets!", en: "Shove off with that snail pace, you crappy bike!", spicy: true, tag: "roast" },
  { id: "roast_9", role: "oma", nl: "Tering, ik word oud van het wachten op jou!", en: "Damn, I'm ageing waiting for you!", spicy: true, tag: "roast" },
  { id: "roast_10", role: "sint", nl: "Zeg dit maar na: zeven zeemeeuwen zaten zingend in de zon.", en: "Say this one back: seven seagulls sat singing in the sun.", tag: "twister" },
  { id: "roast_11", role: "piet", nl: "Fietsenmaker Frits fietst fluitend fout, en jij ook!", en: "Bike mechanic Frits cycles whistling wrong, and so do you!", tag: "twister" },
  { id: "roast_12", role: "oma", nl: "De kat krabt de krullen van de trap. Probeer dat maar eens!", en: "The cat scratches the curls off the stairs. Try that!", tag: "twister" },
];

const BY_ID = new Map(LINES.map((l) => [l.id, l]));

export function getLine(id: string): Line | undefined {
  return BY_ID.get(id);
}

export function isLineAllowed(line: Line, spicy: boolean): boolean {
  return spicy || !line.spicy;
}

export function pickRoast(spicy: boolean, rng: () => number = Math.random, avoid?: string): Line {
  let pool = LINES.filter((l) => (l.tag === "roast" || l.tag === "twister") && isLineAllowed(l, spicy));
  if (avoid && pool.length > 1) pool = pool.filter((l) => l.id !== avoid);
  return pool[Math.floor(rng() * pool.length)];
}
