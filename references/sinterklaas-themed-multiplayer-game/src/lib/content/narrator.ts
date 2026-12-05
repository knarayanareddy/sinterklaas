// Hoofdpiet, the narrator. Every line has Dutch + English.

type Line = { nl: string; en: string };

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function fill(line: Line, vars: Record<string, string>): Line {
  const rep = (s: string) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  return { nl: rep(line.nl), en: rep(line.en) };
}

const LINES = {
  start: [
    { nl: "De stoomboot vaart uit Spanje! Iedereen aan dek!", en: "The steamboat sails from Spain! Everyone on deck!" },
    { nl: "Hoofdpiet fluit: de intocht begint, hou je hoed vast!", en: "Hoofdpiet whistles: the arrival begins, hold your hat!" },
  ],
  winner: [
    { nl: "{name} was het braafst. Pak een cadeau, kind!", en: "{name} was the nicest. Pick a present, kid!" },
    { nl: "Nou nou, {name} staat bovenaan het lijstje!", en: "Well well, {name} tops the list!" },
    { nl: "{name} krijgt een gouden pepernoot van de Sint.", en: "{name} gets a golden pepernoot from Sint." },
  ],
  loser: [
    { nl: "{name} was stout. Hoofdpiet pakt de roe...", en: "{name} was naughty. Hoofdpiet grabs the rod..." },
    { nl: "Oei, {name} krijgt de zak! Wat een {insult}.", en: "Oops, {name} gets the sack! What a {insult_en}." },
    { nl: "{name}, jij ouwe {insult}, dat ging niet best.", en: "{name}, you old {insult_en}, that did not go well." },
  ],
  blocked: [
    { nl: "Geblokkeerd! {name} heeft een Zegen van de Sint.", en: "Blocked! {name} has Sint's blessing." },
  ],
  reflected: [
    { nl: "Cruijff-draai! Het gaat terug naar {other}.", en: "Cruijff turn! It goes right back to {other}." },
  ],
  tulpWin: [
    { nl: "{name} verkoopt tulpen op het hoogste punt. Winst!", en: "{name} sells tulips at the peak. Profit!" },
  ],
  tulpLose: [
    { nl: "{name} kocht te laat. De bubbel barst. Jammer!", en: "{name} bought too late. The bubble bursts. Tough!" },
  ],
  final: [
    { nl: "Het is pakjesavond! De uitslag is bekend.", en: "It is pakjesavond! The results are in." },
  ],
  spain: [
    { nl: "{name} gaat in de zak naar Spanje. Houdoe!", en: "{name} goes in the sack to Spain. Bye!" },
  ],
};

export type NarrationKey = keyof typeof LINES;

export function narrate(key: NarrationKey, vars: Record<string, string> = {}): Line {
  return fill(pick(LINES[key] as Line[]), vars);
}
