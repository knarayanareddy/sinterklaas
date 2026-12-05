export type PowerId =
  | "zegen"
  | "bom"
  | "fiets"
  | "cruijff"
  | "turbo"
  | "ijsbad"
  | "ruil"
  | "tulp"
  | "kaas"
  | "duik";

export type Power = {
  id: PowerId;
  emoji: string;
  name: string;
  cameo: string;
  nl: string;
  en: string;
  needsTarget: boolean;
  hostile: boolean;
};

export const POWERS: Power[] = [
  { id: "zegen", emoji: "🎅", name: "Sint's Zegen", cameo: "Sinterklaas", nl: "Goed gedaan, kind.", en: "Shield: blocks the next punishment or hostile power aimed at you.", needsTarget: false, hostile: false },
  { id: "bom", emoji: "🍪", name: "Pepernoten-bom", cameo: "Pieten", nl: "Strooigoed voor mij, niet voor jou!", en: "Steal 3 pepernoten from a target.", needsTarget: true, hostile: true },
  { id: "fiets", emoji: "🚲", name: "Fiets Gejat", cameo: "Amsterdam", nl: "Je slot was een grapje.", en: "Your target's bike gets nicked: they lose 4 pepernoten.", needsTarget: true, hostile: true },
  { id: "cruijff", emoji: "🌀", name: "Cruijff-draai", cameo: "Johan Cruijff", nl: "Hup, de bal is rond.", en: "Reflect the next punishment or hostile power back at whoever sent it.", needsTarget: false, hostile: false },
  { id: "turbo", emoji: "🏎️", name: "Verstappen-turbo", cameo: "Max Verstappen", nl: "Simply lovely!", en: "Your next round's points are doubled.", needsTarget: false, hostile: false },
  { id: "ijsbad", emoji: "🧊", name: "Wim Hof IJsbad", cameo: "Wim Hof", nl: "Adem in. Adem uit. Vries.", en: "Target is frozen for 5 seconds at the start of next round and takes 1 damage.", needsTarget: true, hostile: true },
  { id: "ruil", emoji: "🎁", name: "Pakjes-ruil", cameo: "Surprise!", nl: "Ruilen maar!", en: "Swap your pepernoten total with a target. Chaos.", needsTarget: true, hostile: true },
  { id: "tulp", emoji: "🌷", name: "Tulpenmanie", cameo: "Anno 1637", nl: "Kopen of kappen!", en: "Coin flip: win 6 pepernoten or lose 3. The market is brutal.", needsTarget: false, hostile: false },
  { id: "kaas", emoji: "🧀", name: "Kaasschaaf", cameo: "Gouda", nl: "Jonge, oude of belegen?", en: "Shave 2 pepernoten off every other player and keep them.", needsTarget: false, hostile: true },
  { id: "duik", emoji: "🛶", name: "Grachtenduik", cameo: "Prinsengracht", nl: "Plons!", en: "Target takes a canal swim: lose 1 and their next round screen is blurry.", needsTarget: true, hostile: true },
];

export type PunishmentId = "roe" | "zout" | "zak" | "regen" | "sukkel";

export type Punishment = {
  id: PunishmentId;
  emoji: string;
  name: string;
  nl: string;
  en: string;
  delta: number;
  effect?: string;
};

export const PUNISHMENTS: Punishment[] = [
  { id: "roe", emoji: "🌿", name: "De Roe", nl: "Stoute schoen, stoute roe.", en: "Lose 3 pepernoten. Your screen trembles next round.", delta: -3, effect: "shake" },
  { id: "zout", emoji: "🧂", name: "Zakje Zout", nl: "Geen kruidnoten, wel zout.", en: "Lose 2 pepernoten and your next round points are halved.", delta: -2, effect: "halved" },
  { id: "zak", emoji: "🎒", name: "In de Zak naar Spanje", nl: "Ahoy, Spanje!", en: "Lose 2 pepernoten. Next round you cannot win a power.", delta: -2, effect: "zak" },
  { id: "regen", emoji: "🌧️", name: "Hollandse Regen", nl: "Kutweer, hè?", en: "Lose 1 pepernoot. Your screen is soggy and blurry next round.", delta: -1, effect: "blur" },
  { id: "sukkel", emoji: "🤡", name: "Sukkel-bord", nl: "Iedereen mag je uitlachen.", en: "Lose 2 pepernoten and everyone gets to call you names.", delta: -2 },
];

export const EFFECT_LABELS: Record<string, { emoji: string; label: string }> = {
  shield: { emoji: "🛡️", label: "Shield" },
  mirror: { emoji: "🌀", label: "Cruijff turn ready" },
  double: { emoji: "🏎️", label: "Double points" },
  halved: { emoji: "🧂", label: "Half points" },
  frozen: { emoji: "🧊", label: "Frozen" },
  blur: { emoji: "🌧️", label: "Blurry" },
  zak: { emoji: "🎒", label: "In de zak" },
  shake: { emoji: "🌿", label: "Trembling" },
};
